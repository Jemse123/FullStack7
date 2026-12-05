import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BACKGROUNDS = [
  'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2064&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1557672172-298e090bd0f1?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1534972195531-d756b9bfa9f2?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=2070&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?q=80&w=2072&auto=format&fit=crop',
];

export default function BackgroundSlider() {
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BACKGROUNDS.length);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    // 🎨 BRIGHT base gradient instead of near-black bg-ink
    <div className="fixed inset-0 z-0 pointer-events-none" 
         style={{
           background: 'radial-gradient(circle at 20% 30%, #1e1b4b 0%, #0b0d12 50%, #1a0b2e 100%)'
         }}>
      
      {/* Layer 1: Current image (fully opaque transition, no double-fade) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={bgIndex}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 0.55, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${BACKGROUNDS[bgIndex]})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      </AnimatePresence>

      {/* Layer 2: Persistent colorful gradient overlay (always visible) */}
      <div 
        className="absolute inset-0 opacity-40"
        style={{
          background: 'radial-gradient(circle at 30% 20%, rgba(124,92,255,0.5) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(236,72,153,0.4) 0%, transparent 50%), radial-gradient(circle at 50% 50%, rgba(34,211,238,0.3) 0%, transparent 60%)'
        }}
      />

      {/* Layer 3: Subtle animated color mesh that never goes dark */}
      <motion.div
        animate={{ 
          backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 opacity-20"
        style={{
          background: 'linear-gradient(45deg, #22d3ee, #7c5cff, #ec4899, #f59e0b, #22d3ee)',
          backgroundSize: '400% 400%',
          mixBlendMode: 'overlay',
        }}
      />
    </div>
  );
}