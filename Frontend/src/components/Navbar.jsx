import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { ChevronDown, Home, User, LogIn, UserPlus, Plus, Pencil, X, Save, Trash2 , Globe } from 'lucide-react';
import MobileAlienHUD from './MobileAlienHUD';
import { getIcon, ICON_NAMES } from '../lib/iconMap';
import api from '../lib/api';
import { DEFAULT_CAPABILITIES } from '../lib/defaultCapabilities';
import toast from 'react-hot-toast';

const MENU_WIDTH = 280;
const EDGE_PADDING = 20;

const TiltButton = ({ children, className, isHot, glowColor }) => {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [15, -15]), { stiffness: 500, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-15, 15]), { stiffness: 500, damping: 30 });

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => { x.set(0); y.set(0); };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      animate={{ 
        boxShadow: isHot ? `0 0 40px 10px ${glowColor}` : '0 0 0px 0px transparent',
        scale: isHot ? 1.05 : 1
      }}
      transition={{ boxShadow: { duration: 0.2 }, scale: { type: 'spring', stiffness: 500, damping: 30 } }}
      className={`perspective-1000 rounded-xl cursor-pointer ${className}`}
    >
      {children}
    </motion.div>
  );
};

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [currentCap, setCurrentCap] = useState(null);
  const [dropdownPos, setDropdownPos] = useState({ left: 0, top: 0 });
  const [hotCap, setHotCap] = useState(null);
  const [isMobileHudOpen, setIsMobileHudOpen] = useState(false);
  const [capabilities, setCapabilities] = useState([]);
  const [showAddCap, setShowAddCap] = useState(false);
  const [editingCap, setEditingCap] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // cap to confirm delete
  const [trashItems, setTrashItems] = useState([]);
  const [showTrash, setShowTrash] = useState(false);

  const isAdmin = user?.role === 'admin';
  const [warpState, setWarpState] = useState(null);
  const closeTimeoutRef = useRef(null);
  const headerRef = useRef(null);

  const loadCapabilities = async () => {
    try {
      let { data } = await api.get('/capabilities');
      
      // ðŸ›¡ï¸ AUTO-RESEED: If DB is empty AND user is admin, seed defaults
      if (data.length === 0 && user?.role === 'admin') {
        try {
          await api.post('/capabilities/reseed');
          const { data: fresh } = await api.get('/capabilities');
          data = fresh;
        } catch {}
      }
      
      // ðŸ›¡ï¸ FALLBACK: If STILL empty (visitor before admin ever logs in), use hardcoded defaults
      setCapabilities(data.length > 0 ? data : DEFAULT_CAPABILITIES);
    } catch {
      setCapabilities(DEFAULT_CAPABILITIES);
    }
  };
  useEffect(() => { loadCapabilities(); }, [user]);

  
  useEffect(() => {
    if (warpState?.active) {
      const timer = setTimeout(() => {
        navigate(warpState.targetUrl);
        setTimeout(() => setWarpState(null), 1000); // Let the portal fade out smoothly
      }, 1800); // 1.8 seconds of pure hype
      return () => clearTimeout(timer);
    }
  }, [warpState, navigate]);

  const handleHeaderMouseMove = (e) => {
    if (headerRef.current) {
      const rect = headerRef.current.getBoundingClientRect();
      headerRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      headerRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    }
  };

  const openMenu = (cap, e) => {
    if (closeTimeoutRef.current) { clearTimeout(closeTimeoutRef.current); closeTimeoutRef.current = null; }
    if (!e) return;
    if (window.innerWidth < 1024) {
      try { e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch {}
    }
    const rect = e.currentTarget.getBoundingClientRect();
    let leftEdge = rect.left;
    if (leftEdge + MENU_WIDTH > window.innerWidth - EDGE_PADDING) leftEdge = rect.right - MENU_WIDTH;
    if (leftEdge < EDGE_PADDING) leftEdge = EDGE_PADDING;
    setDropdownPos({ left: leftEdge, top: rect.bottom + 2 });
    setCurrentCap(cap);
    setIsOpen(true);
    setHotCap(null);
  };

  const closeMenu = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setIsOpen(false);
    setHotCap(null);
  };

  const handleMouseEnter = (cap, e) => {
    if (closeTimeoutRef.current) { clearTimeout(closeTimeoutRef.current); closeTimeoutRef.current = null; }
    if (e) openMenu(cap, e);
  };

  const handleMouseLeave = (cap) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setHotCap(cap ? cap.title : null);
    closeTimeoutRef.current = setTimeout(() => closeMenu(), 400);
  };

  const openDeleteConfirm = (cap, e) => {
    e.stopPropagation();
    setConfirmDelete(cap);
  };

  const doSoftDelete = async () => {
    const cap = confirmDelete;
    if (!cap) return;
    setConfirmDelete(null);
    try {
      // If fallback default, first seed DB then delete
      if (String(cap._id).startsWith('def-')) {
        await api.post('/capabilities/reseed');
        const { data } = await api.get('/capabilities');
        const dbCap = data.find(c => c.title === cap.title);
        if (dbCap) await api.delete(`/capabilities/${dbCap._id}`);
      } else {
        await api.delete(`/capabilities/${cap._id}`);
      }
      loadCapabilities();
      toast.success(`"${cap.title}" moved to trash`);
    } catch { toast.error('Delete failed'); }
  };

  const openTrash = async () => {
    try {
      const { data } = await api.get('/capabilities/trash');
      setTrashItems(data);
      setShowTrash(true);
    } catch { toast.error('Failed to load trash'); }
  };

  const restoreFromTrash = async (id) => {
    try {
      await api.post(`/capabilities/${id}/restore`);
      setTrashItems(prev => prev.filter(t => t._id !== id));
      loadCapabilities();
      toast.success('Restored!');
    } catch { toast.error('Restore failed'); }
  };

  const purgeFromTrash = async (id, title) => {
    if (!confirm(`PERMANENTLY delete "${title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/capabilities/${id}/purge`);
      setTrashItems(prev => prev.filter(t => t._id !== id));
      toast.success('Permanently deleted');
    } catch { toast.error('Purge failed'); }
  };

  return (
    <>
      <header
        ref={headerRef}
        onMouseMove={handleHeaderMouseMove}
        className="sticky top-4 z-[100] w-full border-b border-white/5 bg-ink/90 backdrop-blur-3xl rounded-2xl"
        style={{ '--mouse-x': '50%', '--mouse-y': '50%' }}
      >
        <div className="absolute inset-0 pointer-events-none z-0 rounded-2xl" style={{ background: `radial-gradient(800px circle at var(--mouse-x) var(--mouse-y), rgba(124,92,255,0.15), transparent 40%)` }} />

        <div className="relative w-full flex items-center justify-between px-2 lg:px-4 h-20 gap-1 md:gap-2 z-10">
          <TiltButton className="shrink-0 z-50">
            <button onClick={onMenuClick} className="relative w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center p-[3px] overflow-hidden shadow-[0_0_30px_rgba(236,72,153,0.8)] group ml-1 md:ml-2 transition-all hover:scale-105 hover:shadow-[0_0_50px_rgba(34,211,238,1)]">
              <div className="absolute inset-[-50%] animate-[spin_3s_linear_infinite]" style={{ background: 'conic-gradient(from 0deg, #ff0080, #ff8c00, #40e0d0, #8a2be2, #ff0080)' }} />
              <div className="relative w-full h-full rounded-full bg-black overflow-hidden z-10 flex items-center justify-center">
                {user?.avatar ? <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" draggable="false" /> : user?.name ? <span className="font-bold text-cyan-400 text-sm md:text-base">{user.name.charAt(0).toUpperCase()}</span> : <User size={18} className="text-cyan-400" />}
              </div>
            </button>
          </TiltButton>

          <div className="flex items-center justify-start lg:justify-center flex-1 max-w-full overflow-x-auto no-scrollbar perspective-1000 mx-1 md:mx-2 py-4 snap-x snap-mandatory">
            <div className="flex items-center gap-1 bg-black/60 border border-white/10 px-2 py-1.5 rounded-2xl shadow-[inset_0_0_20px_rgba(255,255,255,0.05)] whitespace-nowrap min-w-max">
              <TiltButton className="relative h-full flex items-center snap-item">
                <Link to="/" className="nav-portal-wrapper flex items-center">
                  <div className="nav-portal-ring" />
                  <div className="relative bg-black px-2.5 md:px-4 py-1.5 md:py-2 h-full rounded-[10px] flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] 2xl:text-[13px] font-black tracking-widest uppercase text-white hover:text-cyan-300 transition-colors">
                    <Home size={12} className="text-cyan-400 md:w-[14px] md:h-[14px]" />
                    <span className="drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">Home</span>
                  </div>
                </Link>
              </TiltButton>

              {capabilities.map((cap) => {
                const Icon = getIcon(cap.iconName);
                const isActive = isOpen && currentCap?._id === cap._id;
                const isHot = hotCap === cap.title;

                return (
                  <div
                    key={cap._id}
                    className="relative h-full flex items-center snap-item py-1 px-0.5 group/cap"
                    onMouseEnter={(e) => handleMouseEnter(cap, e)}
                    onMouseLeave={() => handleMouseLeave(cap)}
                    onClick={(e) => { e.stopPropagation(); if (isActive) closeMenu(); else openMenu(cap, e); }}
                  >
                    <TiltButton isHot={isHot} glowColor={cap.glowColor}>
                      <button className="nav-portal-wrapper group relative flex items-center gap-1 text-[10px] md:text-[11px] 2xl:text-[12px] font-medium transition-all h-full">
                        <div className={`nav-portal-ring opacity-0 group-hover:opacity-100 transition-opacity duration-75 ${isActive ? 'opacity-100' : ''}`} />
                        <span className={`relative z-10 flex items-center gap-1 px-2 md:px-2.5 py-1.5 md:py-2 rounded-[10px] bg-black transition-colors duration-75 ${isActive ? 'bg-black/80 text-white' : 'text-zinc-400 group-hover:text-white'}`}>
                          <Icon size={11} className={isActive ? 'text-white' : cap.textColor} /> {cap.title}
                          <ChevronDown size={11} className={`transition-transform duration-100 ${isActive ? 'rotate-180 text-white' : ''}`} />
                        </span>
                      </button>
                    </TiltButton>

                    {isAdmin && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setEditingCap(cap); }}
                        className="absolute -top-1 -right-1 opacity-0 group-hover/cap:opacity-100 transition-opacity bg-cyan-500 text-black rounded-full p-1 hover:bg-cyan-400 z-20 shadow-lg"
                        title="Edit capability"
                      >
                        <Pencil size={10} />
                      </button>
                    )}
                  </div>
                );
              })}

              {isAdmin && (
                <>
                  <button
                    onClick={() => setShowAddCap(true)}
                    className="flex items-center gap-1 px-2 md:px-3 py-1.5 md:py-2 rounded-[10px] border border-dashed border-cyan-400/50 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400 text-[10px] md:text-[11px] font-bold transition-all shrink-0"
                    title="Add new capability"
                  >
                    <Plus size={12} /> Add
                  </button>
                  <button
                    onClick={openTrash}
                    className="flex items-center gap-1 px-2 md:px-3 py-1.5 md:py-2 rounded-[10px] border border-dashed border-red-400/50 text-red-400 hover:bg-red-500/10 hover:border-red-400 text-[10px] md:text-[11px] font-bold transition-all shrink-0 relative"
                    title="Open trash bin (restore or purge)"
                  >
                    <Trash2 size={12} /> Trash
                    {trashItems.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[8px] font-black rounded-full w-3 h-3 flex items-center justify-center">
                        {trashItems.length}
                      </span>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center shrink-0 z-50 gap-1 md:gap-2">
            <TiltButton>
              <Link to="/social-nexus" className="nav-portal-wrapper group">
                <div className="nav-portal-ring" />
                <div className="relative bg-black px-3 py-1.5 md:py-2 h-full rounded-[10px] flex items-center gap-1.5 text-[10px] md:text-[11px] font-black tracking-widest uppercase text-cyan-400 hover:text-white transition-colors">
                  <Globe size={14} /> Nexus
                </div>
              </Link>
            </TiltButton>
            {!user ? (
              <>
                <TiltButton>
                  <Link to="/signin" className="quantum-btn-wrapper group">
                    <div className="quantum-rift-layer-1 opacity-40 group-hover:opacity-100 transition-opacity duration-100" style={{ background: 'conic-gradient(from 0deg, #22d3ee, #7c5cff, #22d3ee)' }} />
                    <div className="quantum-rift-layer-2 opacity-20 group-hover:opacity-60 transition-opacity duration-100" />
                    <div className="quantum-btn-core text-[9px] sm:text-[10px] md:text-xs font-bold text-zinc-200 group-hover:text-white transition-colors px-1.5 sm:px-2 md:px-4 py-1.5 md:py-2 whitespace-nowrap">
                      <LogIn size={10} className="mr-0.5 md:mr-2 text-cyan-400 md:w-4 md:h-4" /> Sign In
                    </div>
                  </Link>
                </TiltButton>
                <TiltButton>
                  <Link to="/signup" className="quantum-btn-wrapper group">
                    <div className="quantum-rift-layer-1" />
                    <div className="quantum-rift-layer-2" />
                    <div className="quantum-btn-core text-[9px] sm:text-[10px] md:text-xs font-black text-white tracking-wider text-glow-white px-1.5 sm:px-2 md:px-4 py-1.5 md:py-2 whitespace-nowrap" style={{ background: 'linear-gradient(90deg, #050505, #1a0b2e, #050505)' }}>
                      <UserPlus size={10} className="mr-0.5 md:mr-2 text-pink-400 md:w-4 md:h-4" /> Sign Up
                    </div>
                  </Link>
                </TiltButton>
              </>
            ) : (
              null
            )}
          </div>
        </div>
      </header>

      <div style={{ position: 'fixed', left: `${dropdownPos.left}px`, top: `${dropdownPos.top}px`, zIndex: 999, pointerEvents: isOpen ? 'auto' : 'none', width: 'max-content' }}>
        <div className="relative w-full pt-2" onMouseEnter={() => handleMouseEnter(null, null)} onMouseLeave={() => handleMouseLeave(null)}>
          <AnimatePresence mode="wait">
            {currentCap && isOpen && (
              <motion.div
                key={`${currentCap._id}-${dropdownPos.left}`}
                initial={{ clipPath: 'inset(0% 0% 100% 0% round 16px)', scaleY: 0.7, opacity: 0 }}
                animate={{ clipPath: 'inset(0% 0% 0% 0% round 16px)', scaleY: 1, opacity: 1 }}
                exit={{ clipPath: 'inset(0% 0% 100% 0% round 16px)', scaleY: 0.7, opacity: 0, transition: { duration: 0.15 } }}
                transition={{ clipPath: { type: 'spring', stiffness: 200, damping: 25 }, scaleY: { type: 'spring', stiffness: 200, damping: 25 }, opacity: { duration: 0.15 } }}
                style={{ transformOrigin: 'top center' }}
                className="relative w-full"
              >
                <div className={`relative p-[2px] rounded-2xl bg-gradient-to-br ${currentCap.gradient} animate-shifting-gradient shadow-[0_20px_50px_rgba(0,0,0,0.9)]`}>
                  <div className="relative bg-black/95 backdrop-blur-3xl rounded-[14px] p-3 overflow-hidden">
                    <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.6)_50%)] bg-[length:100%_4px] opacity-20 pointer-events-none rounded-[14px]" />
                    <div className="relative z-10">
                      <div className={`text-sm md:text-base font-bold ${currentCap.textColor} flex items-center gap-2 px-2 pt-0 pb-2 border-b border-white/10 mb-1`}>
                        {(() => { const I = getIcon(currentCap.iconName); return <I size={14} />; })()}
                        <span
                          className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.15em] drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]"
                          style={{
                            background: 'linear-gradient(90deg, #22d3ee, #ec4899, #8b5cf6, #f59e0b, #22d3ee)',
                            backgroundSize: '300% 100%',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            animation: 'holo-text-slide 2s linear infinite'
                          }}
                        >
                          {currentCap.title}
                        </span>
                      </div>
                      <ul className="space-y-1 p-1">
                        {currentCap.items?.map(item => (
                          <li key={item}>
                            <InteractiveNavItem 
                              item={item} 
                              gradient={currentCap.gradient} 
                              onClick={() => { closeMenu(); setWarpState({ active: true, targetUrl: `/?capability=${encodeURIComponent(currentCap.title)}&component=${encodeURIComponent(item)}`, title: item }); }} 
                            />
                          </li>
                        ))}
                        {(!currentCap.items || currentCap.items.length === 0) && (
                          <li className="px-3 py-2 text-xs text-zinc-500 italic">No sub-components yet.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {(showAddCap || editingCap) && (
          <CapabilityEditorModal
            cap={editingCap}
            onClose={() => { setShowAddCap(false); setEditingCap(null); }}
            onSaved={() => { setShowAddCap(false); setEditingCap(null); loadCapabilities(); toast.success('Capability saved'); }}
          />
        )}
      </AnimatePresence>

      {/* ðŸ—‘ï¸ Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setConfirmDelete(null)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()} className="w-full max-w-sm relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-2xl blur-md opacity-60 animate-pulse" />
              <div className="relative bg-black/95 backdrop-blur-2xl rounded-2xl border border-red-500/30 p-6">
                <div className="flex flex-col items-center text-center gap-3 mb-5">
                  <div className="w-14 h-14 rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center">
                    <Trash2 size={24} className="text-red-400" />
                  </div>
                  <h3 className="text-lg font-black text-white">Move to Trash?</h3>
                  <p className="text-sm text-zinc-400">
                    "<span className="font-bold text-red-400">{confirmDelete.title}</span>" will be moved to trash.
                    You can restore it later.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-300 font-bold text-sm hover:bg-white/10">
                    Cancel
                  </button>
                  <button onClick={doSoftDelete} className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-sm">
                    Move to Trash
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ðŸ—‘ï¸ Trash Bin Modal */}
      <AnimatePresence>
        {showTrash && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setShowTrash(false)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()} className="w-full max-w-2xl relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 rounded-2xl blur-md opacity-60" />
              <div className="relative bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/15 p-6 max-h-[85vh] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Trash2 size={20} className="text-red-400" />
                    <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-400">
                      Trash ({trashItems.length})
                    </h2>
                  </div>
                  <button onClick={() => setShowTrash(false)} className="text-zinc-400 hover:text-white">
                    <X size={20} />
                  </button>
                </div>

                <div className="overflow-y-auto flex-1 space-y-2 pr-2">
                  {trashItems.length === 0 ? (
                    <div className="text-center py-12 text-zinc-500">
                      <Trash2 size={48} className="mx-auto mb-3 opacity-30" />
                      <p>Trash is empty</p>
                    </div>
                  ) : (
                    trashItems.map(item => (
                      <div key={item._id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className={`p-2 rounded-lg bg-gradient-to-br ${item.gradient}`}>
                          {(() => { const I = getIcon(item.iconName); return <I size={16} className="text-white" />; })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-white text-sm truncate">{item.title}</div>
                          <div className="text-[10px] text-zinc-500">
                            Deleted {item.deletedAt ? new Date(item.deletedAt).toLocaleString() : 'recently'}
                          </div>
                        </div>
                        <button onClick={() => restoreFromTrash(item._id)}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-400/40 text-cyan-300 text-xs font-bold">
                          Restore
                        </button>
                        <button onClick={() => purgeFromTrash(item._id, item.title)}
                          className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 border border-red-400/40 text-red-300 text-xs font-bold">
                          Purge
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <MobileAlienHUD
        isOpen={isMobileHudOpen}
        onClose={() => setIsMobileHudOpen(false)}
        capabilities={capabilities.map(c => ({ title: c.title, icon: getIcon(c.iconName), gradient: c.gradient, textColor: c.textColor, items: c.items }))}
        onSelect={(item) => { navigate(`/?tag=${encodeURIComponent(item)}`); setIsMobileHudOpen(false); }}
      />
    
      {/* ðŸš€ HYPER-DRIVE WARP PORTAL */}
      <AnimatePresence>
        {warpState?.active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: "blur(20px)", scale: 1.1 }}
            className="fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-center overflow-hidden pointer-events-none"
          >
            {/* Infinite Warp Rings */}
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, opacity: 1 }}
                animate={{ scale: [0, 5, 15], opacity: [1, 0.5, 0] }}
                transition={{ duration: 1.5, ease: "easeOut", delay: i * 0.2, repeat: Infinity }}
                className="absolute w-64 h-64 border-2 border-cyan-400 rounded-full shadow-[0_0_30px_#22d3ee]"
              />
            ))}

            {/* Rotating Matrix Grid */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="absolute inset-[-50%] opacity-20"
              style={{
                backgroundImage: 'linear-gradient(#7c5cff 1px, transparent 1px), linear-gradient(90deg, #7c5cff 1px, transparent 1px)',
                backgroundSize: '40px 40px',
                transform: 'perspective(500px) rotateX(60deg)'
              }}
            />

            {/* Glitching Text */}
            <motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 0.2, repeat: Infinity }}
              className="relative z-10 text-center"
            >
              <h2 className="text-[10px] md:text-sm tracking-[0.5em] text-cyan-400 font-black uppercase mb-4">
                Initializing Hyper-Drive
              </h2>
              <h1 className="text-4xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-pink-500 to-purple-500 drop-shadow-[0_0_30px_rgba(236,72,153,0.8)]">
                {warpState.title}
              </h1>
              <div className="mt-6 flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-pink-500 rounded-full animate-ping" />
                <span className="w-2 h-2 bg-cyan-400 rounded-full animate-ping" style={{ animationDelay: '0.2s' }} />
                <span className="w-2 h-2 bg-purple-500 rounded-full animate-ping" style={{ animationDelay: '0.4s' }} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
</>
  );
}

function CapabilityEditorModal({ cap, onClose, onSaved }) {
  const isEdit = !!cap;
  const [form, setForm] = useState({
    title: cap?.title || '',
    iconName: cap?.iconName || 'Sparkles',
    gradient: cap?.gradient || 'from-cyan-400 via-blue-500 to-indigo-500',
    textColor: cap?.textColor || 'text-cyan-400',
    glowColor: cap?.glowColor || 'rgba(34,211,238,0.8)',
    isPublic: cap?.isPublic ?? true,
  });
  const [items, setItems] = useState(cap?.items || []);
  const [newItem, setNewItem] = useState('');
  const [stats, setStats] = useState(cap?.stats || []);
  const [busy, setBusy] = useState(false);

  const gradients = [
    'from-pink-500 via-rose-500 to-orange-500',
    'from-red-500 via-orange-500 to-yellow-500',
    'from-cyan-400 via-blue-500 to-indigo-500',
    'from-emerald-400 via-green-500 to-teal-500',
    'from-purple-500 via-fuchsia-500 to-pink-500',
    'from-sky-400 via-blue-500 to-indigo-500',
    'from-amber-400 via-orange-500 to-red-500',
    'from-yellow-400 via-amber-500 to-orange-500',
    'from-blue-600 via-indigo-600 to-purple-600',
    'from-orange-400 via-red-500 to-pink-500',
  ];

  const addItem = () => {
    const t = newItem.trim();
    if (!t || items.includes(t)) { setNewItem(''); return; }
    setItems([...items, t]);
    setNewItem('');
  };

  const removeItem = (name) => setItems(items.filter(i => i !== name));

  const renameItem = (oldName) => {
    const n = prompt('Rename component:', oldName);
    if (!n || n === oldName || items.includes(n.trim())) return;
    setItems(items.map(i => i === oldName ? n.trim() : i));
  };

  const save = async () => {
    setBusy(true);
    try {
      const payload = { ...form, items, stats };
      // If editing a fallback default (def-*), first seed then create fresh DB record
      if (isEdit && String(cap._id).startsWith('def-')) {
        // Create new DB record (POST) - backend will handle duplicate title
        try {
          await api.post('/capabilities', payload);
        } catch (e) {
          // If title exists (seeding happened), find and update it
          if (e.response?.status === 409) {
            const { data } = await api.get('/capabilities');
            const existing = data.find(c => c.title === payload.title);
            if (existing) await api.patch(`/capabilities/${existing._id}`, payload);
          } else throw e;
        }
      } else if (isEdit) {
        await api.patch(`/capabilities/${cap._id}`, payload);
      } else {
        await api.post('/capabilities', payload);
      }
      onSaved();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setBusy(false); }
  };

  const del = async () => {
    if (!confirm(`âš ï¸ WARNING: You are about to permanently delete "${cap.title}". This will remove it for EVERYONE and cannot be undone. Are you sure?`)) return;
    await api.delete(`/capabilities/${cap._id}`);
    onSaved();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} onClick={e => e.stopPropagation()} className="w-full max-w-lg relative">
        <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-2xl blur-md opacity-70 animate-pulse" />
        <div className="relative bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/20 p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
              {isEdit ? `Edit: ${cap.title}` : 'Add Capability'}
            </h2>
            <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={20} /></button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Title</label>
              <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. 3D Animation" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Icon</label>
                <select className="input" value={form.iconName} onChange={e => setForm({ ...form, iconName: e.target.value })}>
                  {ICON_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Text Color</label>
                <select className="input" value={form.textColor} onChange={e => setForm({ ...form, textColor: e.target.value })}>
                  {['text-cyan-400','text-pink-400','text-purple-400','text-emerald-400','text-amber-400','text-orange-400','text-sky-400','text-rose-500','text-blue-400','text-yellow-400'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Gradient</label>
              <div className="grid grid-cols-5 gap-2">
                {gradients.map(g => (
                  <button key={g} type="button" onClick={() => setForm({ ...form, gradient: g })} className={`h-8 rounded-lg bg-gradient-to-r ${g} ${form.gradient === g ? 'ring-2 ring-white scale-110' : 'opacity-70'} transition-all`} />
                ))}
              </div>
            </div>

            <div>
              <label className="label">Glow Color</label>
              <input className="input" value={form.glowColor} onChange={e => setForm({ ...form, glowColor: e.target.value })} />
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer bg-white/5 p-3 rounded-xl border border-white/10">
              <input type="checkbox" checked={form.isPublic} onChange={e => setForm({ ...form, isPublic: e.target.checked })} className="w-4 h-4 accent-cyan-400" />
              <div>
                <div className="font-bold text-white text-sm">Public (visible to everyone)</div>
                <div className="text-[10px] text-zinc-400">Uncheck to keep private (admin only)</div>
              </div>
            </label>

            <div>
              <label className="label">Components ({items.length})</label>
              <div className="flex flex-wrap gap-2 mb-2 min-h-[40px] p-2 bg-white/5 rounded-xl border border-white/10">
                {items.map(item => (
                  <div key={item} className="flex items-center gap-1 bg-gradient-to-r from-cyan-500/20 to-pink-500/20 border border-cyan-400/30 rounded-full px-2 py-1">
                    <button onClick={() => renameItem(item)} className="text-xs text-white font-medium hover:text-cyan-300" title="Click to rename">
                      {item}
                    </button>
                    <button onClick={() => removeItem(item)} className="text-zinc-500 hover:text-red-400" title="Remove">
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {items.length === 0 && <span className="text-xs text-zinc-500 italic">No components yet</span>}
              </div>

              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  value={newItem}
                  onChange={e => setNewItem(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } }}
                  placeholder="Add component (press Enter)"
                />
                <button type="button" onClick={addItem} className="px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm flex items-center gap-1">
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div>
              <label className="label">Stats / Charts ({stats.length})</label>
              <div className="space-y-2 mb-2 max-h-40 overflow-y-auto pr-1">
                {stats.map((s, i) => (
                  <div key={i} className="flex gap-2 items-center bg-white/5 p-2 rounded-lg border border-white/10">
                    <input 
                      className="input flex-1 text-xs py-1" 
                      placeholder="Label" 
                      value={s.label} 
                      onChange={e => {
                        const newStats = [...stats];
                        newStats[i].label = e.target.value;
                        setStats(newStats);
                      }} 
                    />
                    <input 
                      type="number" 
                      min="0" max="100"
                      className="input w-16 text-xs py-1 text-center" 
                      value={s.value} 
                      onChange={e => {
                        const newStats = [...stats];
                        newStats[i].value = Number(e.target.value);
                        setStats(newStats);
                      }} 
                    />
                    <input 
                      type="color" 
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0" 
                      value={s.color} 
                      onChange={e => {
                        const newStats = [...stats];
                        newStats[i].color = e.target.value;
                        setStats(newStats);
                      }} 
                    />
                    <button 
                      onClick={() => setStats(stats.filter((_, idx) => idx !== i))}
                      className="text-red-400 hover:text-red-300 p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setStats([...stats, { label: 'New Skill', value: 50, color: '#22d3ee' }])}
                className="text-xs font-bold text-cyan-400 hover:text-white flex items-center gap-1"
              >
                <Plus size={12} /> Add Stat
              </button>
            </div>

            <div>
              <label className="label">Stats / Charts ({stats.length})</label>
              <div className="space-y-2 mb-2 max-h-40 overflow-y-auto pr-1">
                {stats.map((s, i) => (
                  <div key={i} className="flex gap-2 items-center bg-white/5 p-2 rounded-lg border border-white/10">
                    <input 
                      className="input flex-1 text-xs py-1" 
                      placeholder="Label" 
                      value={s.label} 
                      onChange={e => {
                        const newStats = [...stats];
                        newStats[i].label = e.target.value;
                        setStats(newStats);
                      }} 
                    />
                    <input 
                      type="number" 
                      min="0" max="100"
                      className="input w-16 text-xs py-1 text-center" 
                      value={s.value} 
                      onChange={e => {
                        const newStats = [...stats];
                        newStats[i].value = Number(e.target.value);
                        setStats(newStats);
                      }} 
                    />
                    <input 
                      type="color" 
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0" 
                      value={s.color} 
                      onChange={e => {
                        const newStats = [...stats];
                        newStats[i].color = e.target.value;
                        setStats(newStats);
                      }} 
                    />
                    <button 
                      onClick={() => setStats(stats.filter((_, idx) => idx !== i))}
                      className="text-red-400 hover:text-red-300 p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setStats([...stats, { label: 'New Skill', value: 50, color: '#22d3ee' }])}
                className="text-xs font-bold text-cyan-400 hover:text-white flex items-center gap-1"
              >
                <Plus size={12} /> Add Stat
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={save} disabled={busy || !form.title} className="flex-1 cyber-btn">
                <span className="cyber-btn-inner text-sm">{busy ? 'Saving...' : (isEdit ? 'Update' : 'Create')}</span>
              </button>
              {isEdit && (
                <button onClick={del} className="px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-400 font-bold text-sm border border-red-500/30 flex items-center gap-1">
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ðŸš€ QUANTUM MAGNETIC HOVER COMPONENT
function InteractiveNavItem({ item, gradient, onClick }) {
  const [hovered, setHovered] = useState(false);
  const [activeGradient, setActiveGradient] = useState(gradient);
  
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // ðŸ§¬ SPECTRAL HASH: Unique color composition per component
  const textGradients = [
    'linear-gradient(90deg, #22d3ee, #ec4899, #8b5cf6, #22d3ee)',
    'linear-gradient(90deg, #10b981, #3b82f6, #8b5cf6, #10b981)',
    'linear-gradient(90deg, #f59e0b, #ef4444, #ec4899, #f59e0b)',
    'linear-gradient(90deg, #8b5cf6, #d946ef, #ec4899, #8b5cf6)',
    'linear-gradient(90deg, #06b6d4, #3b82f6, #6366f1, #06b6d4)'
  ];
  const hash = item.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const textGradient = textGradients[hash % textGradients.length];

  const rotateX = useSpring(useTransform(mouseY, [-20, 20], [10, -10]), { stiffness: 300, damping: 20 });
  const rotateY = useSpring(useTransform(mouseX, [-20, 20], [-10, 10]), { stiffness: 300, damping: 20 });

  const gradients = [
    'from-cyan-400 to-blue-500',
    'from-pink-500 to-rose-500',
    'from-purple-500 to-fuchsia-500',
    'from-emerald-400 to-teal-500',
    'from-amber-400 to-orange-500',
    'from-red-500 to-pink-500',
    'from-sky-400 to-indigo-500',
    'from-lime-400 to-emerald-500',
    'from-fuchsia-500 to-purple-600',
    'from-yellow-400 to-orange-600'
  ];

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseEnter = () => {
    setHovered(true);
    let newGrad = gradients[Math.floor(Math.random() * gradients.length)];
    // Ensure the new color is actually different from the current one
    while (newGrad === activeGradient) {
      newGrad = gradients[Math.floor(Math.random() * gradients.length)];
    }
    setActiveGradient(newGrad);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setHovered(false);
  };

  return (
    <motion.button
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{ rotateX, rotateY, transformStyle: "preserve-3d", perspective: 1000 }}
      className="relative w-full text-left px-4 py-3 rounded-xl overflow-hidden group/item"
    >
      {/* Dynamic Chromatic Border */}
      <div className={`absolute inset-0 rounded-xl bg-gradient-to-r ${activeGradient} opacity-0 group-hover/item:opacity-100 transition-all duration-300 animate-shifting-gradient`} />
      
      {/* Inner Glass Content (Lifts up in 3D) */}
      <div className="absolute inset-[1px] bg-[#0a0a0f] rounded-[11px] z-0" />

      {/* Moving Plasma Orb (Follows Mouse & matches new color) */}
      {hovered && (
        <motion.div
          className={`absolute w-24 h-24 rounded-full blur-2xl opacity-40 pointer-events-none z-0 bg-gradient-to-r ${activeGradient}`}
          style={{
            x: mouseX,
            y: mouseY,
            left: '50%',
            top: '50%',
            translateX: '-50%',
            translateY: '-50%',
          }}
        />
      )}

      {/* Content Container */}
      <div className="relative z-10 flex items-center gap-3 pointer-events-none" style={{ transform: "translateZ(20px)" }}>
        <motion.span 
          animate={hovered ? { scale: [1, 1.5, 1], rotate: [0, 180, 360] } : {}}
          transition={{ duration: 0.5 }}
          className={`w-2 h-2 rounded-full bg-gradient-to-r ${activeGradient} shadow-[0_0_10px_currentColor]`} 
        />
        <span 
            className="text-[10px] md:text-[11px] font-medium tracking-wide drop-shadow-md"
            style={{
              background: textGradient,
              backgroundSize: '200% 100%',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              animation: 'holo-text-slide 3s linear infinite'
            }}
          >
            {item}
          </span>
        <motion.span 
          animate={hovered ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
          className={`ml-auto text-[10px] font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r ${activeGradient}`}
        >
        </motion.span>
      </div>
    </motion.button>
  );
}



