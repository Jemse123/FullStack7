import { motion, AnimatePresence } from 'framer-motion';
import { Camera, ShieldAlert, Fingerprint } from 'lucide-react';

/**
 * Shown to non-admin users once — asks them to enable camera monitoring.
 * If they deny, they'll get a warning but can still browse (grace mode).
 */
export default function CameraPermissionModal({ isOpen, onAccept, onDecline }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-md relative"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-3xl blur-xl opacity-70 animate-pulse" />
            <div className="relative bg-black/95 backdrop-blur-3xl rounded-3xl border border-white/20 p-8 text-center">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient rounded-t-3xl" />

              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  boxShadow: ['0 0 20px rgba(34,211,238,0.4)', '0 0 40px rgba(34,211,238,0.8)', '0 0 20px rgba(34,211,238,0.4)']
                }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-2 border-cyan-400/50 flex items-center justify-center mb-5"
              >
                <Camera size={36} className="text-cyan-400" />
              </motion.div>

              <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 mb-3">
                Camera Monitoring
              </h2>

              <p className="text-sm text-zinc-400 mb-5 leading-relaxed">
                To protect premium content from being recorded, we monitor your webcam for phones and other cameras.
                Nothing is uploaded or saved — detection happens <strong className="text-white">entirely in your browser</strong>.
              </p>

              <div className="bg-white/5 rounded-xl border border-white/10 p-3 mb-5 text-left space-y-2">
                <div className="flex items-center gap-2 text-[11px] text-zinc-300">
                  <ShieldAlert size={12} className="text-cyan-400 shrink-0" />
                  Detects phones and multiple people in frame
                </div>
                <div className="flex items-center gap-2 text-[11px] text-zinc-300">
                  <Fingerprint size={12} className="text-purple-400 shrink-0" />
                  Runs locally — nothing sent to any server
                </div>
                <div className="flex items-center gap-2 text-[11px] text-zinc-300">
                  <Camera size={12} className="text-pink-400 shrink-0" />
                  You can turn this off anytime in Profile
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={onAccept}
                  className="w-full relative group overflow-hidden rounded-xl p-[2px]"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient" />
                  <div className="relative bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl transition-all group-hover:bg-black/40 flex items-center justify-center gap-2">
                    <Camera size={18} className="text-cyan-400" />
                    <span className="text-white font-black tracking-widest uppercase text-sm">Enable Camera Guard</span>
                  </div>
                </button>

                <button
                  onClick={onDecline}
                  className="w-full px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-zinc-400 font-bold text-xs hover:bg-white/10 transition"
                >
                  Not now — I understand content is protected
                </button>
              </div>

              <p className="text-[10px] text-zinc-600 mt-4">
                Browser will ask for camera permission. This cannot capture audio.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}