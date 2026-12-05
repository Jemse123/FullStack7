import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function MobileAlienHUD({ isOpen, onClose, capabilities, onSelect }) {
  const [activeCat, setActiveCat] = useState(null);

  useEffect(() => {
    if (!isOpen) setActiveCat(null);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      animate={{ opacity: 1, backdropFilter: 'blur(30px)' }}
      exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      className="fixed inset-0 z-[100] bg-black/90 overflow-hidden flex items-center justify-center perspective-1000"
    >
      {/* Alien Radar Background with pulsing colors */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <motion.div animate={{ rotate: 360, borderColor: ['rgba(34,211,238,0.2)', 'rgba(236,72,153,0.4)', 'rgba(124,92,255,0.2)'] }} transition={{ duration: 15, repeat: Infinity, ease: "linear" }} className="w-[140vw] h-[140vw] border-2 rounded-full border-dashed" />
        <motion.div animate={{ rotate: -360, borderColor: ['rgba(124,92,255,0.2)', 'rgba(34,211,238,0.4)', 'rgba(236,72,153,0.2)'] }} transition={{ duration: 25, repeat: Infinity, ease: "linear" }} className="absolute w-[90vw] h-[90vw] border-2 rounded-full" />
        <motion.div animate={{ rotate: 360, borderColor: ['rgba(236,72,153,0.2)', 'rgba(124,92,255,0.4)', 'rgba(34,211,238,0.2)'] }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }} className="absolute w-[40vw] h-[40vw] border-2 rounded-full border-dotted" />
      </div>

      {/* Header */}
      <div className="absolute top-8 left-0 w-full px-6 flex justify-between items-center z-50">
        <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 tracking-widest uppercase drop-shadow-[0_0_15px_rgba(34,211,238,0.8)] animate-pulse">
          {activeCat ? activeCat.title : 'Nexus HUD'}
        </h2>
        <motion.button whileTap={{ scale: 0.8, rotate: 90 }} onClick={activeCat ? () => setActiveCat(null) : onClose} className="p-3 bg-white/10 rounded-full text-white border border-white/30 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
          {activeCat ? <ChevronLeft size={24} /> : <X size={24} />}
        </motion.button>
      </div>

      {/* RADIAL MENU */}
      {!activeCat && (
        <div className="relative w-full h-full flex items-center justify-center">
          
          {/* Center Liquid Core - Highly Reactive */}
          <motion.div animate={{ scale: [1, 1.3, 1], rotate: [0, 90, 180, 270, 360], backgroundColor: ['#22d3ee', '#ec4899', '#7c5cff', '#22d3ee'] }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }} className="absolute w-40 h-40 blur-2xl opacity-50 z-0 rounded-full" />
          <motion.div animate={{ borderRadius: ["40% 60% 70% 30% / 40% 50% 60% 50%", "70% 30% 50% 50% / 30% 30% 70% 70%", "100% 60% 60% 100% / 100% 100% 60% 60%"], rotate: [0, -90, -180, -270, -360] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} className="absolute w-24 h-24 bg-black border-2 border-white/50 flex items-center justify-center z-10 shadow-[0_0_40px_rgba(255,255,255,0.3)]">
            <Sparkles className="text-white drop-shadow-[0_0_15px_#fff] animate-spin-slow" size={32} />
          </motion.div>

          {/* Orbiting Nodes - Hyper Sensitive */}
          {capabilities.map((cap, i) => {
            const isInner = i < 6;
            const radius = isInner ? 120 : 210;
            const count = isInner ? 6 : 5;
            const index = isInner ? i : i - 6;
            const angleOffset = isInner ? 0 : Math.PI / 5; 
            const angle = (index / count) * Math.PI * 2 - Math.PI / 2 + angleOffset;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            return (
              <motion.button
                key={cap.title}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
                animate={{ x, y, opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 250, damping: 15, delay: i * 0.04 }}
                whileHover={{ scale: 1.3, rotate: 10 }}
                whileTap={{ scale: 0.8, rotate: -15 }}
                onClick={() => setActiveCat(cap)}
                className={`plasma-node absolute w-16 h-16 rounded-full flex flex-col items-center justify-center border border-white/30 bg-black/70 backdrop-blur-md z-20 overflow-hidden`}
              >
                {/* Dynamic Shifting Gradient Background inside the node */}
                <div className={`absolute inset-0 bg-gradient-to-br ${cap.gradient} opacity-40 animate-shifting-gradient`} />
                <div className="absolute inset-0 bg-black/40 mix-blend-overlay" />
                <cap.icon size={24} className="text-white z-10 drop-shadow-md" />
              </motion.button>
            );
          })}
        </div>
      )}

      {/* SUB-COMPONENTS VIEW (3D FLIP IN with liquid colors) */}
      <AnimatePresence>
        {activeCat && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.6, rotateY: -90 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotateY: 90 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="relative w-[90%] max-w-sm flex flex-col gap-3 z-20 max-h-[70vh] overflow-y-auto no-scrollbar pb-10 px-2"
          >
            {activeCat.items.map((item, idx) => (
              <motion.button
                key={item}
                initial={{ opacity: 0, x: -50, filter: 'blur(10px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                transition={{ delay: idx * 0.06, type: 'spring' }}
                onClick={() => onSelect(item)}
                className={`sub-item-plasma relative w-full py-5 rounded-2xl bg-white/5 border border-white/10 overflow-hidden group flex items-center justify-center`}
              >
                {/* The background gradient that shifts on hover/touch */}
                <div className={`absolute inset-0 bg-gradient-to-r ${activeCat.gradient} opacity-20 group-hover:opacity-60 transition-opacity duration-300`} />
                <div className={`absolute inset-0 bg-gradient-to-r ${activeCat.gradient} opacity-0 group-active:opacity-100 transition-opacity duration-100`} />
                <span className="relative z-10 text-white font-black text-xl tracking-[0.2em] uppercase drop-shadow-lg group-hover:text-white transition-colors">{item}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}