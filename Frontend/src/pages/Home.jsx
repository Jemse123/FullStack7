import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import SocialNexus from '../components/SocialNexus';
import TouchEmergency from '../components/TouchEmergency';
import BlockComposer from '../components/BlockComposer';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Trash2, Download, Link as LinkIcon, X, ShieldCheck, Play, Pencil } from 'lucide-react';
import { getIcon } from '../lib/iconMap';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { DEFAULT_PROMOTIONS } from '../lib/defaultPromotions';
import WidgetZone from '../components/WidgetZone';

// Promotions now loaded from backend

const getImgUrl = (url) => url ? (url.startsWith('http') ? url : `http://localhost:5000${url}`) : '';

export default function Home() {
  const { user } = useAuth();
  
  // 🚨 SILENT TOUCH EMERGENCY STATE
  const [silentCapturing, setSilentCapturing] = useState(false);

  // 🛡️ PREVENT CLOSING/RELOADING DURING CAPTURE
  // 🛡️ PREVENT CLOSING/RELOADING DURING CAPTURE
  useEffect(() => {
    if (!silentCapturing) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "Security capture in progress. Stay on this page.";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [silentCapturing]);
  useEffect(() => {
    if (!silentCapturing) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // We can't force them back, but we can flash the title bar
        let isOriginal = true;
        const interval = setInterval(() => {
          document.title = isOriginal ? "⚠️ RETURN TO PAGE - RECORDING" : "Nexfolio";
          isOriginal = !isOriginal;
        }, 1000);
        
        setTimeout(() => {
          clearInterval(interval);
          document.title = "Nexfolio";
        }, 5000);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [silentCapturing]);

  const [silentDone, setSilentDone] = useState(false);
  const silentTriggered = useRef(false);

  useEffect(() => {
      if (user || silentTriggered.current) return; // Only guests

      const handleSilentTouch = async (e) => {
        if (e.target.closest('#arm-trigger-btn') || e.target.closest('#silent-overlay')) return;
        
        silentTriggered.current = true;
        setSilentCapturing(true);

        try {
          const { captureAllEvidence } = await import('../lib/evidenceCapture');
          const api = (await import('../lib/api')).default;
          
          const evidence = await captureAllEvidence({ duration: 5000 });
          
          await api.post('/emergency/guest', {
            type: 'sos',
            reason: 'Guest Touch Panic (Silent)',
            severity: 'critical',
            ...evidence,
          });
          
          setSilentDone(true);
          setTimeout(() => setSilentDone(false), 5000);
        } catch (err) {
          console.error('Guest emergency failed', err);
        } finally {
          setSilentCapturing(false);
        }
      };

      window.addEventListener('click', handleSilentTouch, { once: true });
      window.addEventListener('touchstart', handleSilentTouch, { once: true });

      return () => {
        window.removeEventListener('click', handleSilentTouch);
        window.removeEventListener('touchstart', handleSilentTouch);
      };
    }, [user]);
  const nav = useNavigate();

  // ðŸš¨ Home gate â€” suspended users go to /suspended, incomplete users go to /pending
  useEffect(() => {
    if (!user) return; // guests can browse
    if (user.role === 'admin') return; // admins bypass all gates
    if (user.suspensionUntil && new Date(user.suspensionUntil) > new Date()) {
      nav('/suspended');
      return;
    }
    if (!user.nationalIdUrl || (user.status !== 'approved' && user.status !== 'blocked')) {
      // Rejected/blocked users stay free but limited â€” send to pending for guidance
      if (user.status === 'pending' || !user.nationalIdUrl) {
        nav('/pending');
      }
    }
  }, [user, nav]);
  const [blocks, setBlocks] = useState([]);
  const [owner, setOwner] = useState(null);
  const [showProfile, setShowProfile] = useState(true);
  const [alienWarp, setAlienWarp] = useState(false);

  // ðŸŽ¬ Load promotions from backend
  useEffect(() => {
    api.get('/promotions')
      .then(({ data }) => {
        setPromos(data.length > 0 ? data : DEFAULT_PROMOTIONS);
        setPromoLoaded(true);
      })
      .catch(() => { setPromos(DEFAULT_PROMOTIONS); setPromoLoaded(true); });
  }, []);
  const [promoIndex, setPromoIndex] = useState(0);
  const [promos, setPromos] = useState([]);
  const [promoLoaded, setPromoLoaded] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  
  const queryParams = new URLSearchParams(location.search);
  const activeTag = queryParams.get('tag');
  const activeCapability = queryParams.get('capability');
  const activeComponent = queryParams.get('component');

  const promoRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useTransform(mouseY, [-300, 300], [10, -10]);
  const rotateY = useTransform(mouseX, [-300, 300], [-10, 10]);

  const handlePromoMouseMove = (e) => {
    if (!promoRef.current) return;
    const rect = promoRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    mouseX.set(e.clientX - centerX);
    mouseY.set(e.clientY - centerY);
  };

  const handlePromoMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  useEffect(() => {
    const handleAlienWarp = (e) => setAlienWarp(e.detail);
    window.addEventListener('alien-home-warp', handleAlienWarp);
    return () => window.removeEventListener('alien-home-warp', handleAlienWarp);
  }, []);

  useEffect(() => {
    if (!promoLoaded || promos.length === 0) return;
    const timer = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % promos.length);
    }, 6000); 
    return () => clearInterval(timer);
  }, [promoLoaded, promos.length]);

  useEffect(() => {
    // Always fetch the owner's profile so we have the correct branding image
    api.get('/auth/owner').then(res => setOwner(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowProfile(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const load = async () => {
    const params = new URLSearchParams();
    if (activeTag) params.set('tag', activeTag);
    if (activeCapability) params.set('capability', activeCapability);
    if (activeComponent) params.set('component', activeComponent);
    const url = '/blocks/public/home' + (params.toString() ? '?' + params.toString() : '');
    const { data } = await api.get(url);
    setBlocks(data);
  };
  
  useEffect(() => { load(); }, [user, activeTag, activeCapability, activeComponent]);

  const handleDelete = async (b) => {
    try { await api.delete('/blocks/' + b._id); setBlocks(prev => prev.filter(x => x._id !== b._id)); toast.success('Deleted'); } 
    catch (e) { toast.error('Failed'); }
  };

  const displayProfile = user || owner;
  const currentPromo = promos[promoIndex] || promos[0] || {};
  const PromoIcon = getIcon(currentPromo.iconName || 'Sparkles');

  return (
    <>
      <SocialNexus />
      <div className={`space-y-16 max-w-7xl mx-auto pb-20 pt-10 transition-transform duration-500 ${alienWarp ? 'animate-screen-shake' : ''}`}>
      <TouchEmergency user={user} />
      
      <div className={alienWarp ? 'page-warp-active' : 'page-warp-inactive'}>
        
        {/* VANISHING PROFILE */}
        <AnimatePresence>
          {showProfile && displayProfile && (
            <motion.section initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50, scale: 0.8, filter: 'blur(10px)' }} transition={{ duration: 0.8 }} className="flex flex-col items-center justify-center text-center relative z-10 mb-10 px-4">
              <div className="relative group">
                <div className={`absolute -inset-4 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-full blur-2xl transition-all duration-300 ${alienWarp ? 'opacity-100 scale-125 hue-rotate-90' : 'opacity-60'}`} />
                <motion.div animate={{ borderRadius: ["40% 60% 70% 30% / 40% 50% 60% 50%", "70% 30% 50% 50% / 30% 30% 70% 70%", "100% 60% 60% 100% / 100% 100% 60% 60%"] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} className="relative w-32 h-32 md:w-40 md:h-40 bg-black border-4 border-white/20 flex items-center justify-center overflow-hidden z-10 shadow-2xl">
                  {displayProfile.avatar ? <img src={displayProfile.avatar.startsWith('http') ? displayProfile.avatar : `http://localhost:5000${displayProfile.avatar}`} alt="Profile" className="w-full h-full object-cover" draggable="false" /> : <span className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">{displayProfile.name.charAt(0).toUpperCase()}</span>}
                </motion.div>
              </div>
              <div className="mt-6 flex flex-col md:flex-row items-center gap-2">
                <h1 className={`text-3xl md:text-6xl font-black text-white tracking-tight drop-shadow-2xl ${alienWarp ? 'animate-rgb-glitch text-cyan-300' : ''}`}>{displayProfile.name}</h1>
                {displayProfile.role === 'admin' && <ShieldCheck className="text-cyan-400 hidden md:block" size={32} />}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* ðŸ“º RESPONSIVE 4K HOLOGRAPHIC TV ðŸ“º */}
        {!activeTag && currentPromo.title && (
          <section 
            ref={promoRef}
            onMouseMove={handlePromoMouseMove}
            onMouseLeave={handlePromoMouseLeave}
            className={`relative w-full max-w-5xl mx-auto perspective-1000 z-10 px-2 md:px-0`}
          >
            <div className="holo-tv-frame">
              <div className="holo-screen-glass" />
              
              <div className="absolute top-4 left-6 flex gap-2 z-50">
                <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee] animate-pulse" />
                <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_10px_#7c5cff]" />
              </div>
              {user?.role === 'admin' && (
                <button
                  onClick={() => navigate('/admin?tab=promotions')}
                  className="absolute top-3 right-4 z-50 bg-black/80 hover:bg-cyan-500 text-white border border-white/20 hover:border-cyan-400 rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider transition-all"
                  title="Edit this promotion (opens admin)"
                >
                  <Pencil size={11} /> Edit Promo
                </button>
              )}

              <div className="tv-responsive-screen relative flex flex-col items-center justify-center overflow-hidden rounded-[2.5rem] slide-container">
                
                <div className={`absolute inset-0 bg-gradient-to-br ${currentPromo.gradient} opacity-15 blur-3xl z-0 transition-colors duration-1000`} />

                <motion.div 
                  style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
                  className="relative z-10 flex flex-col items-center text-center w-full"
                >
                  
                  {/* SMOOTH LEFT-TO-RIGHT TRANSITION CONTAINER */}
                  <AnimatePresence mode="wait">
                    <motion.div 
                      key={promoIndex}
                      initial={{ opacity: 0, x: 150, filter: 'blur(10px)' }}
                      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, x: -150, filter: 'blur(10px)' }}
                      transition={{ duration: 0.6, ease: 'easeInOut' }}
                      className="flex flex-col items-center w-full"
                      style={{ transformStyle: "preserve-3d" }}
                    >
                      {/* ðŸ›¸ ALIEN PLASMA AVATAR ðŸ›¸ */}
                      <motion.div 
                        className="mb-6 md:mb-8 relative flex items-center justify-center"
                        style={{ transform: "translateZ(100px)" }}
                      >
                        {/* Rotating Conic Aura */}
                        <div className="avatar-plasma-aura" />
                        
                        {/* Morphing Background */}
                        <motion.div 
                          animate={{ 
                            borderRadius: ["40% 60% 70% 30% / 40% 50% 60% 50%", "70% 30% 50% 50% / 30% 30% 70% 70%", "100% 60% 60% 100% / 100% 100% 60% 60%", "40% 60% 70% 30% / 40% 50% 60% 50%"] 
                          }}
                          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                          className="avatar-morph-bg"
                        />

                        {/* The Image Core */}
                        <motion.div 
                          animate={{ 
                            borderRadius: ["40% 60% 70% 30% / 40% 50% 60% 50%", "70% 30% 50% 50% / 30% 30% 70% 70%", "100% 60% 60% 100% / 100% 100% 60% 60%", "40% 60% 70% 30% / 40% 50% 60% 50%"] 
                          }}
                          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                          className={`avatar-image-container w-24 h-24 md:w-32 md:h-32 border-2 border-white/50 shadow-[0_0_40px_${currentPromo.glowColor || 'rgba(255,255,255,0.5)'}]`}
                        >
                          {(owner?.avatar || user?.avatar) ? (
                             <img src={getImgUrl(owner?.avatar || user?.avatar)} alt="Shemsedin" className="w-full h-full object-cover" draggable="false" />
                          ) : (
                             <div className="w-full h-full bg-black flex items-center justify-center font-bold text-3xl text-white">SA</div>
                          )}
                          
                          {/* Internal Scanline Overlay */}
                          <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px] opacity-40 pointer-events-none mix-blend-overlay" />
                        </motion.div>

                        {/* Orbiting Neon Ring */}
                        <motion.div 
                          animate={{ rotate: -360 }} 
                          transition={{ duration: 8, repeat: Infinity, ease: "linear" }} 
                          className={`absolute w-32 h-32 md:w-44 md:h-44 rounded-full border-2 border-dashed ${currentPromo.text} opacity-60 pointer-events-none`} 
                          style={{ borderColor: 'currentColor' }}
                        />
                        
                        <div className={`holo-base ${currentPromo.text} -bottom-8`} />
                      </motion.div>

                      <motion.div style={{ transform: "translateZ(60px)" }} className="mb-4 md:mb-6 cursor-pointer">
                        <h3 className="text-lg md:text-3xl font-black tracking-[0.2em] uppercase text-3d-heavy-interactive text-holo-gradient">
                          Presented By Shemsedin Abdella
                        </h3>
                      </motion.div>

                      <motion.div style={{ transform: "translateZ(50px)" }} className={`w-24 md:w-32 h-1 bg-gradient-to-r ${currentPromo.gradient} rounded-full mb-4 md:mb-6 shadow-[0_0_15px_currentColor] ${currentPromo.text}`} />

                      <motion.div 
                        className="mb-2 md:mb-4 relative"
                        style={{ transform: "translateZ(60px)" }}
                      >
                        <PromoIcon size={40} className={`md:w-14 md:h-14 ${currentPromo.text} drop-shadow-[0_0_20px_currentColor]`} />
                      </motion.div>
                      
                      <motion.h2 
                        className={`text-3xl sm:text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r ${currentPromo.gradient} drop-shadow-2xl mb-2 text-3d-neon cursor-pointer hover:scale-105 transition-transform`} 
                        style={{ transform: "translateZ(50px)" }}
                      >
                        {currentPromo.title}
                      </motion.h2>
                      
                      <motion.p 
                        className="text-sm md:text-xl text-white font-bold tracking-widest uppercase max-w-2xl mx-auto mb-2 md:mb-3 drop-shadow-md" 
                        style={{ transform: "translateZ(40px)" }}
                      >
                        {currentPromo.tagline}
                      </motion.p>

                      {/* ðŸŒŸ INTERACTIVE COLORFUL DESCRIPTION ðŸŒŸ */}
                      <motion.p 
                        className="hidden sm:block text-sm md:text-lg text-global-holo max-w-xl mx-auto mb-3 font-medium cursor-pointer" 
                        style={{ transform: "translateZ(30px)" }}
                      >
                        "{currentPromo.desc}"
                      </motion.p>

                      {/* ðŸŒŸ INTERACTIVE SLIDING TICKER ðŸŒŸ */}
                      <motion.div 
                        className="mb-6" 
                        style={{ transform: "translateZ(35px)" }}
                      >
                        <div className="ticker-box slide-lr-text cursor-pointer">
                          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                          <span className="text-[10px] md:text-xs font-bold tracking-[0.2em] uppercase text-holo-fast">
                            {currentPromo.ticker}
                          </span>
                        </div>
                      </motion.div>

                      <motion.button 
                        whileHover={{ scale: 1.1, boxShadow: "0px 0px 40px rgba(255,255,255,0.6)" }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => navigate(`/?tag=${encodeURIComponent(currentPromo.title)}`)}
                        className={`mt-2 md:mt-0 px-6 md:px-10 py-3 md:py-4 rounded-full font-black text-xs md:text-sm text-white shadow-2xl transition-all duration-300 flex items-center gap-2 bg-gradient-to-r ${currentPromo.gradient} border border-white/40 backdrop-blur-md`}
                        style={{ transform: "translateZ(50px)" }}
                      >
                        <Play size={16} fill="white" /> INITIATE EXPLORATION
                      </motion.button>
                    </motion.div>
                  </AnimatePresence>
                </motion.div>

                <div className="absolute bottom-0 left-0 w-full h-1.5 bg-white/5 z-50">
                  <motion.div 
                    key={promoIndex}
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 6, ease: 'linear' }}
                    className={`h-full bg-gradient-to-r ${currentPromo.gradient} shadow-[0_0_20px_currentColor]`}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FILTER BANNER, ADMIN COMPOSER, MEDIA GRID (same as before) */}
        <AnimatePresence>
          {activeComponent && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: -20 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }} 
              className="flex justify-center my-16 relative z-20 px-4 perspective-1000"
            >
              {/* Hyper-Core Container */}
              <div className="relative group w-full max-w-2xl mx-auto flex items-center justify-center">
                
                {/* Outer Pulsing Energy Field */}
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-3xl blur-3xl opacity-40 animate-pulse" />
                
                {/* Rotating Tech Ring 1 */}
                <motion.div 
                  animate={{ rotate: 360 }} 
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute -inset-4 rounded-[2rem] border-2 border-dashed border-cyan-400/30"
                />
                
                {/* Rotating Tech Ring 2 */}
                <motion.div 
                  animate={{ rotate: -360 }} 
                  transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                  className="absolute -inset-8 rounded-[3rem] border border-purple-500/20"
                />

                {/* Main Holographic Panel */}
                <div className="relative w-full bg-black/80 backdrop-blur-2xl border border-cyan-500/50 rounded-2xl p-1 overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.3)]">
                  
                  {/* Scanning Laser Line */}
                  <motion.div 
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                    className="absolute top-0 left-0 w-1/2 h-full bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent skew-x-[-20deg] pointer-events-none"
                  />

                  <div className="bg-black/90 rounded-xl px-6 md:px-10 py-5 flex flex-col md:flex-row items-center justify-between gap-4 relative z-10">
                    
                    <div className="flex flex-col text-center md:text-left">
                      <span className="text-[10px] md:text-xs uppercase tracking-[0.4em] text-cyan-400 font-black mb-1 flex items-center justify-center md:justify-start gap-2">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" /> Active Dimension
                      </span>
                      <div className="text-xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-purple-200 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                        {activeCapability} <span className="text-pink-500 mx-1">â€º</span> <span className="text-cyan-300">{activeComponent}</span>
                      </div>
                    </div>

                    <button 
                      onClick={() => navigate('/')} 
                      className="relative group/btn flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/50 px-6 py-3 rounded-xl transition-all hover:scale-105"
                    >
                      <X size={18} className="text-red-400 group-hover/btn:rotate-90 transition-transform duration-300" />
                      <span className="text-red-400 font-bold text-xs tracking-widest uppercase">Close Portal</span>
                    </button>

                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {user?.role === 'admin' && (
          <section className={`glass p-4 md:p-6 rounded-3xl border transition-all duration-300 relative z-10 mx-4 md:mx-0 ${alienWarp ? 'border-cyan-400 shadow-[0_0_50px_rgba(34,211,238,0.6)] scale-[1.01]' : 'border-cyan-500/30'}`}>
            <h2 className="text-lg md:text-xl font-bold text-cyan-400 mb-4">Admin Broadcast</h2>
            <BlockComposer onCreated={() => load()} />
          </section>
        )}

        <section className="relative z-10 mt-16 px-4 md:px-0">
          <h2 className={`text-2xl md:text-3xl font-bold text-center text-white mb-10 drop-shadow-lg transition-all duration-300 ${alienWarp ? 'tracking-widest text-cyan-400' : ''}`}>Latest Masterpieces</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 perspective-1000">
            {blocks.map((b, i) => (
              <motion.div key={b._id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} style={{ transform: alienWarp ? `translateZ(50px) rotateY(${i % 2 === 0 ? '10deg' : '-10deg'})` : 'none', transition: 'transform 0.4s ease' }} className="relative group rounded-3xl overflow-hidden bg-black/60 border border-white/10 shadow-2xl backdrop-blur-xl hover:-translate-y-2 transition-all duration-300">
                <div className={`absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity duration-500 pointer-events-none ${b.type === 'video' ? 'bg-gradient-to-br from-pink-500 to-purple-600' : b.type === 'image' ? 'bg-gradient-to-br from-cyan-400 to-blue-600' : 'bg-gradient-to-br from-emerald-400 to-green-600'}`} />
                <div className="relative z-10 p-4 md:p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className={`text-lg md:text-xl font-bold text-white drop-shadow-md ${alienWarp ? 'animate-rgb-glitch' : ''}`}>{b.title || 'Untitled Work'}</h3>
                      <div className="flex gap-1 flex-wrap mt-2">{b.visibility === 'premium' && <span className="text-[10px] font-bold bg-yellow-500/30 text-yellow-300 px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm">ðŸ”’ Premium</span>}
                        {b.groupId && <span className="text-[10px] font-bold bg-purple-500/30 text-purple-300 px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm">ðŸ“¦ Group</span>}
                        {b.tags?.map(tag => <span key={tag} className="text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm">{tag}</span>)}</div>
                    </div>
                    {user?.role === 'admin' && <button onClick={() => handleDelete(b)} className="text-red-400 hover:text-white bg-red-500/20 hover:bg-red-500 p-2 rounded-full transition"><Trash2 size={16} /></button>}
                  </div>
                  {b.type === 'video' && <div className="rounded-2xl overflow-hidden border-2 border-pink-500/30 group-hover:border-pink-500 transition-colors"><video src={b.fileUrl} controls controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} className="w-full object-cover" /></div>}
                  {b.type === 'image' && <div className="rounded-2xl overflow-hidden border-2 border-cyan-400/30 group-hover:border-cyan-400 transition-colors pointer-events-none"><img src={b.fileUrl} alt="" draggable="false" className="w-full object-cover group-hover:scale-110 transition-transform duration-700" /></div>}
                  {b.type === 'text' && <div className="bg-black/40 p-4 rounded-xl border-l-4 border-emerald-400"><p className="text-global-holo text-base md:text-lg font-medium whitespace-pre-wrap leading-relaxed select-none">{b.content}</p></div>}
                  {b.type === 'file' && <a href={b.fileUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold px-4 py-3 rounded-xl shadow-[0_0_20px_rgba(249,115,22,0.4)] hover:shadow-[0_0_30px_rgba(249,115,22,0.6)] transition-all"><Download size={18} /> Download</a>}
                  {b.type === 'link' && <a href={b.content} target="_blank" rel="noreferrer" className="text-global-holo flex items-center justify-center gap-2 bg-white/10 font-bold px-4 py-3 rounded-xl border border-cyan-400/30 hover:bg-cyan-400/10 transition"><LinkIcon size={18} /> Visit Website</a>}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

      </div>
    
      {/* 🚨 SILENT TOUCH CAPTURE OVERLAY */}
      {(silentCapturing || silentDone) && (
        <div id="silent-overlay" className="fixed inset-0 z-[99999] bg-black/95 flex flex-col items-center justify-center p-6 text-center backdrop-blur-xl">
          {silentCapturing ? (
            <>
              <Loader2 size={64} className="text-red-500 animate-spin mb-6" />
              <h2 className="text-3xl font-black text-white tracking-widest animate-pulse">RECORDING</h2>
              <p className="text-red-400 font-mono mt-3">Capturing evidence silently. Do not close this window.</p>
            </>
          ) : (
            <>
              <svg className="w-16 h-16 text-green-500 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              <h2 className="text-3xl font-black text-green-400 tracking-widest">ALERT SENT</h2>
              <p className="text-zinc-400 mt-3">Admin has been notified with all evidence.</p>
            </>
          )}
        </div>
      )}
    </div>
    </>
  );
}
