import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, X, Camera } from 'lucide-react';

/**
 * Blur overlay shown when webcam guard detects suspicious activity.
 */
export default function SecurityOverlay({ suspicious, reason, onDismiss }) {
  return (
    <AnimatePresence>
      {suspicious && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[500] backdrop-blur-3xl bg-red-950/60 flex items-center justify-center p-4"
          style={{ backdropFilter: 'blur(40px) saturate(0.5)' }}
        >
          {/* Animated warning rings */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-96 h-96 rounded-full border-4 border-red-500/40"
            />
            <motion.div
              animate={{ scale: [1, 2, 1], opacity: [0.2, 0, 0.2] }}
              transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
              className="absolute w-96 h-96 rounded-full border-4 border-red-500/20"
            />
          </div>

          <motion.div
            initial={{ scale: 0.85, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.85, y: 30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative max-w-md w-full"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-3xl blur-xl opacity-70 animate-pulse" />
            <div className="relative bg-black/95 backdrop-blur-3xl rounded-3xl border-2 border-red-500/50 p-8 text-center overflow-hidden">

              {/* Diagonal warning stripes */}
              <div className="absolute inset-0 opacity-10 pointer-events-none"
                style={{
                  backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #ef4444 10px, #ef4444 20px)',
                }}
              />

              <div className="relative z-10">
                <motion.div
                  animate={{ rotate: [-5, 5, -5], scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="w-24 h-24 mx-auto rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center mb-4"
                >
                  <ShieldAlert size={48} className="text-red-400" />
                </motion.div>

                <h2 className="text-2xl font-black text-red-400 mb-3">
                  ⚠️ Recording Blocked
                </h2>

                <p className="text-sm text-zinc-300 mb-4 leading-relaxed">
                  {reason || 'Suspicious activity detected. Screen has been blurred for your security.'}
                </p>

                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-5 text-xs text-red-300 text-left space-y-1">
                  <div className="flex items-center gap-2">
                    <Camera size={12} /> This site monitors your webcam for recording attempts.
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldAlert size={12} /> Move all phones and other people out of the camera.
                  </div>
                </div>

                <button
                  onClick={onDismiss}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm transition-all"
                >
                  I understand — retry
                </button>

                <p className="text-[10px] text-zinc-600 mt-3">
                  The screen will re-blur if the activity is detected again
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}