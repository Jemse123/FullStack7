import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import toast from 'react-hot-toast';
import {
  Shield, Radio, User, LogOut, X, Plus, Hash, CreditCard, Lock,
  Fingerprint, LogIn, Trash2, Pencil, LayoutGrid,
  Home, LayoutDashboard, Folder, BarChart2, FileText, Star,
  Zap, Music, Image, Video, Code, Globe, Book, Cpu, Settings, FolderOpen
} from 'lucide-react';
import { getIcon } from '../lib/iconMap';
import SidebarLinkEditor from './SidebarLinkEditor';
import WidgetZone from './WidgetZone';

// Icons used for projects based on title hash
const PROJECT_ICONS = [Folder, FileText, Star, Zap, Music, Image, Video, Code, Globe, Book, Shield, Cpu, Settings];
const getProjectIcon = (title) => {
  const hash = (title || '').split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  return PROJECT_ICONS[hash % PROJECT_ICONS.length];
};

const MagneticLink = ({ children, className, onClick }) => {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const { clientX, clientY } = e;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    setPosition({ x: (clientX - (left + width / 2)) * 0.1, y: (clientY - (top + height / 2)) * 0.2 });
  };
  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPosition({ x: 0, y: 0 })}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: 'spring', stiffness: 250, damping: 20, mass: 0.1 }}
      whileTap={{ scale: 0.95 }}
      className={className}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
};

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const [sidebarLinks, setSidebarLinks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [trashProjects, setTrashProjects] = useState([]);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showTrash, setShowTrash] = useState(false);

  const [editingLink, setEditingLink] = useState(null);
  const [showAddLink, setShowAddLink] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(null);

  const isAdmin = user?.role === 'admin';
  const isPremiumOrAdmin = user?.plan === 'premium' || user?.role === 'admin';
  const isApproved = user?.status === 'approved' || user?.role === 'admin';
  const hasId = !!user?.nationalIdUrl;

  // ─── LOAD DATA ────────────────────────────────────
  const loadSidebar = async () => {
    try {
      const { data } = await api.get('/sidebar');
      setSidebarLinks(data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    loadSidebar();
  }, []);

  useEffect(() => {
    if (isOpen && user && isPremiumOrAdmin) {
      api.get('/projects').then(r => setProjects(r.data)).catch(() => {});
    }
  }, [isOpen, user, isPremiumOrAdmin]);

  const forceRedirectToNextStep = () => {
    onClose();
    if (!hasId || !isApproved) {
      toast.error('🔒 Access Denied: Please complete your ID verification.');
      nav('/pending');
    } else if (!isPremiumOrAdmin) {
      toast.error('🔒 Access Denied: Please complete your payment to unlock.');
      nav('/premium');
    }
  };

  const handleCreateSpace = async (e) => {
    e.preventDefault();
    if (!newSpaceName.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post('/projects', { title: newSpaceName, description: 'Custom Workspace' });
      setProjects([data, ...projects]);
      setNewSpaceName('');
      setIsAdding(false);
      toast.success('Space created!');
      nav(`/projects/${data._id}`);
      onClose();
    } catch {
      toast.error('Failed to create space');
    } finally { setBusy(false); }
  };

  const saveEditProject = async () => {
    if (!editingProject) return;
    try {
      await api.patch(`/projects/${editingProject._id}`, {
        title: editingProject.title,
        description: editingProject.description,
      });
      setProjects(prev => prev.map(p => p._id === editingProject._id ? editingProject : p));
      setEditingProject(null);
      toast.success('Updated');
    } catch { toast.error('Update failed'); }
  };

  const doDeleteProject = async () => {
    const p = confirmDeleteProject;
    if (!p) return;
    setConfirmDeleteProject(null);
    try {
      await api.delete(`/projects/${p._id}`);
      setProjects(prev => prev.filter(x => x._id !== p._id));
      toast.success(`"${p.title}" moved to trash`);
    } catch { toast.error('Delete failed'); }
  };

  const openTrash = async () => {
    try {
      const { data } = await api.get('/projects/trash');
      setTrashProjects(data);
      setShowTrash(true);
    } catch { toast.error('Failed to load trash'); }
  };

  const restoreProject = async (id) => {
    try {
      const { data } = await api.post(`/projects/${id}/restore`);
      setTrashProjects(prev => prev.filter(t => t._id !== id));
      setProjects(prev => [data, ...prev]);
      toast.success('Restored!');
    } catch { toast.error('Restore failed'); }
  };

  const purgeProject = async (id, title) => {
    if (!confirm(`PERMANENTLY delete "${title}"? Cannot be undone.`)) return;
    try {
      await api.delete(`/projects/${id}/purge`);
      setTrashProjects(prev => prev.filter(t => t._id !== id));
      toast.success('Permanently deleted');
    } catch { toast.error('Purge failed'); }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110]"
          />

          <motion.aside
            initial={{ x: '-100%', scale: 0.9 }}
            animate={{ x: 0, scale: 1 }}
            exit={{ x: '-100%', scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="fixed top-4 left-4 bottom-4 w-[85vw] max-w-[320px] z-[120] flex flex-col overflow-hidden rounded-2xl bg-black/90 backdrop-blur-3xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 via-transparent to-purple-500/10 pointer-events-none" />

            {/* ═══ HEADER ═══ */}
            <div className="p-5 border-b border-white/10 flex flex-col items-center relative z-10 shrink-0">
              <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-white bg-white/5 p-1.5 rounded-lg transition hover:rotate-90">
                <X size={20} />
              </button>

              <div className="relative mb-3">
                <div className="absolute -inset-3 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-full blur-xl opacity-60 animate-pulse" />
                <div className="relative w-24 h-24 rounded-full flex items-center justify-center p-[4px] overflow-hidden shadow-[0_0_40px_rgba(236,72,153,0.8)]">
                  <div className="absolute inset-[-50%] animate-[spin_4s_linear_infinite]" style={{ background: 'conic-gradient(from 0deg, #00f2fe, #4facfe, #ff0080, #8a2be2, #00f2fe)' }} />
                  <div className="relative w-full h-full rounded-full bg-black overflow-hidden z-10 flex items-center justify-center">
                    {user?.avatar
                      ? <img src={user.avatar.startsWith('http') ? user.avatar : `http://localhost:5000${user.avatar}`} alt="Avatar" className="w-full h-full object-cover" />
                      : <span className="text-2xl font-black text-cyan-400">{user?.name?.charAt(0).toUpperCase() || 'V'}</span>
                    }
                  </div>
                </div>
              </div>

              <h2 
                  className="text-xl font-black uppercase tracking-widest drop-shadow-[0_0_12px_rgba(236,72,153,0.9)]"
                  style={{
                    background: 'linear-gradient(90deg, #22d3ee, #ec4899, #8b5cf6, #f59e0b, #22d3ee)',
                    backgroundSize: '300% 100%',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    animation: 'holo-text-slide 3s linear infinite'
                  }}
                >
                  {user?.name || 'Visitor'}
                </h2>
              <div className="text-[10px] font-black tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500 px-3 py-1 rounded-full mt-2 border border-cyan-500/30 bg-cyan-500/10">
                {user?.role === 'admin' ? '🛡️ System Admin' : user?.plan === 'premium' ? '⭐ Premium' : user ? 'Free Plan' : 'Guest'}
              </div>
            </div>

            {/* ═══ NAVIGATION ═══ */}
            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-4 relative z-10 no-scrollbar">

              {/* ── DYNAMIC LINKS FROM DB ── */}
              <div className="space-y-2">
                {sidebarLinks.map((link) => {
                  const isLocked = link.isPremium && !isPremiumOrAdmin;
                  const Icon = getIcon(link.iconName);

                  return (
                    <div
                      key={link._id}
                      className="relative w-full group"
                      onClick={(e) => {
                        if (e.target.closest('button')) return; // don't trigger nav when clicking pencil
                        if (isLocked) { forceRedirectToNextStep(); }
                        else { nav(link.url); onClose(); }
                      }}
                    >
                      <div className={`nav-portal-wrapper flex items-center w-full cursor-pointer h-[48px] transition-all duration-300 group/link ${isLocked ? 'opacity-70' : ''}`}>
                        {/* Permanent Glowing Border for Sidebar Links */}
                        <div className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 opacity-20 group-hover/link:opacity-100 blur-sm group-hover/link:blur-md transition-all duration-500" />
                        {!isLocked && <div className="nav-portal-ring opacity-0 group-hover:opacity-100 transition-opacity duration-300" />}
                        <div className={`relative z-10 flex items-center gap-3 px-3 py-3 rounded-[10px] bg-black/80 w-full h-full transition-colors ${isLocked ? 'text-zinc-500' : 'text-zinc-300 group-hover:text-white'}`}>
                          <Icon size={16} className={isLocked ? 'text-zinc-600' : 'text-cyan-400'} />
                          <span className="font-bold tracking-wide text-sm flex-1 truncate">{link.label}</span>

                          {/* Admin pencil button — always visible on hover */}
                          {isAdmin && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setEditingLink(link); }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity bg-cyan-500 hover:bg-cyan-400 text-black rounded-full p-1"
                              title="Edit this link"
                            >
                              <Pencil size={10} />
                            </button>
                          )}
                          {isLocked && <Lock size={14} className="text-red-500/70" />}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* ── ADMIN: Add Sidebar Item button ── */}
                {isAdmin && (
                  <button
                    onClick={() => setShowAddLink(true)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-cyan-400/50 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400 transition-all text-xs font-bold"
                  >
                    <Plus size={14} /> Add Sidebar Item
                  </button>
                )}

                {/* ── ADMIN CENTER (separate, always for admins) ── */}
                {isAdmin && (
                  <div
                    className="relative w-full group cursor-pointer mt-2"
                    onClick={() => { nav('/admin'); onClose(); }}
                  >
                    <div className="nav-portal-wrapper flex items-center w-full h-[48px]">
                      <div className="nav-portal-ring opacity-100" style={{ background: 'conic-gradient(from 0deg, #f59e0b, #ef4444, #f59e0b)' }} />
                      <div className="relative z-10 flex items-center gap-3 px-3 py-3 rounded-[10px] bg-black/90 w-full h-full text-yellow-400 hover:bg-yellow-500/10 transition-colors">
                        <Shield size={16} className="animate-pulse" />
                        <span className="font-bold tracking-wide text-sm flex-1">Admin Review Center</span>
                      </div>
                    </div>
                  </div>
                )}
                {isAdmin && (
                  <div
                    className="relative w-full group cursor-pointer mt-2"
                    onClick={() => { nav('/master'); onClose(); }}
                  >
                    <div className="nav-portal-wrapper flex items-center w-full h-[48px]">
                      <div className="nav-portal-ring opacity-100" style={{ background: 'conic-gradient(from 0deg, #f59e0b, #ef4444, #f59e0b)' }} />
                      <div className="relative z-10 flex items-center gap-3 px-3 py-3 rounded-[10px] bg-black/90 w-full h-full text-yellow-400 hover:bg-yellow-500/10 transition-colors">
                        <Radio size={16} className="animate-pulse" />
                        <span className="font-bold tracking-wide text-sm flex-1">Master Control</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ── MY SPACES ── */}
              <div className="pt-2 border-t border-white/10">
                <div className="flex items-center justify-between px-2 mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">My Spaces</h3>
                    {!isPremiumOrAdmin && <Lock size={10} className="text-red-500/70" />}
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setIsAdding(!isAdding)}
                        className="text-cyan-400 hover:text-white bg-cyan-500/10 p-1 rounded-md hover:rotate-90 duration-300"
                        title="Add Space"
                      >
                        <Plus size={12} />
                      </button>
                      <button
                        onClick={openTrash}
                        className="text-red-400 hover:text-white bg-red-500/10 p-1 rounded-md relative"
                        title="Trash"
                      >
                        <Trash2 size={12} />
                        {trashProjects.length > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <AnimatePresence>
                  {isAdding && isAdmin && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleCreateSpace}
                      className="px-2 mb-3 overflow-hidden"
                    >
                      <div className="flex gap-2">
                        <input
                          className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-cyan-400 text-white placeholder-zinc-500"
                          placeholder="Space name..."
                          value={newSpaceName}
                          onChange={(e) => setNewSpaceName(e.target.value)}
                          autoFocus
                        />
                        <button type="submit" disabled={busy} className="bg-cyan-500 text-black font-bold px-3 rounded-lg text-xs hover:bg-cyan-400">
                          Add
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <div className="space-y-1">
                  {!isPremiumOrAdmin ? (
                    <div onClick={forceRedirectToNextStep} className="encrypted-card p-3 cursor-pointer flex items-center justify-between group mt-2">
                      <div className="bio-scan-line" />
                      <div className="flex items-center gap-2">
                        <Fingerprint size={20} className="text-red-500/70 group-hover:text-red-500" />
                        <div>
                          <div className="encrypted-text text-[10px] font-bold text-red-400 tracking-widest uppercase">Encrypted Data</div>
                          <div className="text-[9px] text-zinc-500">Premium Required</div>
                        </div>
                      </div>
                      <Lock size={14} className="text-red-500/50" />
                    </div>
                  ) : projects.length === 0 && !isAdding ? (
                    <div className="px-2 text-[10px] text-zinc-600 italic">No spaces yet.</div>
                  ) : (
                    projects.map((p) => {
                      const PIcon = getProjectIcon(p.title);
                      return (
                        <div key={p._id} className="relative group">
                          <div
                            className="flex items-center gap-2 px-2 py-2 rounded-xl transition-all text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10 cursor-pointer"
                            onClick={() => { nav(`/projects/${p._id}`); onClose(); }}
                          >
                            <div className="p-1.5 rounded-lg bg-gradient-to-br from-cyan-500/20 to-pink-500/20 border border-cyan-400/30">
                              <PIcon size={12} className="text-cyan-300" />
                            </div>
                            <span className="truncate flex-1">{p.title}</span>
                            {isAdmin && (
                              <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                                <button
                                  onClick={(e) => { e.stopPropagation(); setEditingProject({ ...p }); }}
                                  className="text-cyan-400 hover:text-cyan-300 p-0.5"
                                >
                                  <Pencil size={11} />
                                </button>
                                <button
                                  onClick={(e) => { e.stopPropagation(); setConfirmDeleteProject(p); }}
                                  className="text-red-400 hover:text-red-300 p-0.5"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

                          <div className="px-3 pb-2">
                <WidgetZone zone="sidebar_bottom" layout="single" />
              </div>

            {/* ═══ FOOTER (Interactive) ═══ */}
            <div className="p-3 border-t border-white/10 space-y-2 relative z-10 bg-black/40 shrink-0">

              {/* Upgrade button — Quantum Rift */}
              {!isPremiumOrAdmin && (
                <MagneticLink className="w-full mb-1">
                  <div onClick={forceRedirectToNextStep} className="quantum-btn-wrapper w-full group flex justify-center">
                    <div className="quantum-rift-layer-1" />
                    <div className="quantum-rift-layer-2" />
                    <div className="quantum-btn-core w-full text-[10px] font-black text-white tracking-widest text-glow-white py-2.5" style={{ background: 'linear-gradient(90deg, #050505, #1a0b2e, #050505)' }}>
                      <CreditCard size={14} className="mr-2 text-pink-400 group-hover:rotate-12 transition-transform inline" />
                      UPGRADE TO PREMIUM
                    </div>
                  </div>
                </MagneticLink>
              )}

              {user ? (
                <>
                  {/* Edit Profile — glowing cyan portal */}
                  <MagneticLink className="w-full">
                    <div onClick={() => { nav('/profile'); onClose(); }} className="nav-portal-wrapper flex items-center w-full cursor-pointer h-[48px] group">
                      <div className="nav-portal-ring opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="relative z-10 flex items-center gap-3 w-full px-4 py-3 rounded-[10px] bg-black/80 text-sm font-bold text-zinc-400 group-hover:text-cyan-300 transition-colors">
                        <User size={18} className="group-hover:animate-pulse" /> Edit Profile
                      </div>
                    </div>
                  </MagneticLink>

                  {/* Logout — red portal with icon slide */}
                  <MagneticLink className="w-full">
                    <button onClick={() => { logout(); nav('/'); onClose(); }} className="nav-portal-wrapper flex items-center w-full cursor-pointer h-[48px] group">
                      <div className="nav-portal-ring opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ background: 'conic-gradient(from 0deg, #ef4444, #f97316, #ef4444)' }} />
                      <div className="relative z-10 flex items-center gap-3 w-full px-4 py-3 rounded-[10px] bg-black/80 text-sm font-bold text-red-400 group-hover:text-red-300 transition-colors">
                        <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" /> Logout
                      </div>
                    </button>
                  </MagneticLink>
                </>
              ) : (
                /* Guest Sign In — Quantum Rift */
                <MagneticLink className="w-full">
                  <div onClick={() => { nav('/signin'); onClose(); }} className="quantum-btn-wrapper w-full group flex justify-center">
                    <div className="quantum-rift-layer-1" />
                    <div className="quantum-rift-layer-2" />
                    <div className="quantum-btn-core w-full text-[10px] font-black text-white tracking-widest text-glow-white py-2.5" style={{ background: 'linear-gradient(90deg, #050505, #1a0b2e, #050505)' }}>
                      <LogIn size={14} className="mr-2 text-cyan-400 group-hover:animate-pulse inline" />
                      SIGN IN / REGISTER
                    </div>
                  </div>
                </MagneticLink>
              )}
            </div>
</motion.aside>

          {/* ═══ MODALS ═══ */}
          <AnimatePresence>
            {(editingLink || showAddLink) && (
              <SidebarLinkEditor
                link={editingLink}
                onClose={() => { setEditingLink(null); setShowAddLink(false); }}
                onSaved={() => { setEditingLink(null); setShowAddLink(false); loadSidebar(); }}
              />
            )}

            {editingProject && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
                onClick={() => setEditingProject(null)}
              >
                <motion.div
                  initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/20 p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
                      Edit Space
                    </h3>
                    <button onClick={() => setEditingProject(null)} className="text-zinc-400 hover:text-white"><X size={18} /></button>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="label">Title</label>
                      <input
                        className="input"
                        value={editingProject.title}
                        onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label">Description</label>
                      <textarea
                        className="input"
                        rows={3}
                        value={editingProject.description || ''}
                        onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setEditingProject(null)} className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-300 font-bold text-sm">
                        Cancel
                      </button>
                      <button onClick={saveEditProject} className="flex-1 px-4 py-2.5 rounded-xl bg-cyan-500 text-black font-bold text-sm">
                        Save
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {confirmDeleteProject && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
                onClick={() => setConfirmDeleteProject(null)}
              >
                <motion.div
                  initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm bg-black/95 backdrop-blur-2xl rounded-2xl border border-red-500/30 p-6 text-center"
                >
                  <Trash2 size={40} className="mx-auto text-red-400 mb-3" />
                  <h3 className="text-lg font-black text-white mb-2">Move to Trash?</h3>
                  <p className="text-sm text-zinc-400 mb-5">
                    "<span className="font-bold text-red-400">{confirmDeleteProject.title}</span>" will be moved to trash.
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmDeleteProject(null)} className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 text-zinc-300 font-bold text-sm">
                      Cancel
                    </button>
                    <button onClick={doDeleteProject} className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm">
                      Move to Trash
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {showTrash && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
                onClick={() => setShowTrash(false)}
              >
                <motion.div
                  initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/15 p-6 max-h-[80vh] flex flex-col"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-black text-red-400">Trash ({trashProjects.length})</h3>
                    <button onClick={() => setShowTrash(false)} className="text-zinc-400 hover:text-white"><X size={20} /></button>
                  </div>
                  <div className="overflow-y-auto space-y-2">
                    {trashProjects.length === 0 ? (
                      <div className="text-center py-8 text-zinc-500 text-sm">Trash is empty</div>
                    ) : trashProjects.map((item) => (
                      <div key={item._id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-white text-sm truncate">{item.title}</div>
                        </div>
                        <button onClick={() => restoreProject(item._id)} className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-400/40 text-cyan-300 text-xs font-bold">
                          Restore
                        </button>
                        <button onClick={() => purgeProject(item._id, item.title)} className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 border border-red-400/40 text-red-300 text-xs font-bold">
                          Purge
                        </button>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}