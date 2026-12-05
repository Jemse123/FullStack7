import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, X } from 'lucide-react';

export default function BroadcastBanner({ broadcast, onClose }) {
  if (!broadcast) return null;
  const T = {
    info:     'from-cyan-500 to-cyan-400',
    warn:     'from-amber-500 to-amber-400',
    critical: 'from-red-500 to-red-400',
  }[broadcast.level] || 'from-cyan-500 to-cyan-400';

  return (
    <AnimatePresence>
      <motion.div initial={{ y: -100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -100, opacity: 0 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[800] w-[92%] max-w-2xl">
        <div className={`bg-gradient-to-r ${T} p-px rounded-xl shadow-2xl`}>
          <div className="bg-zinc-950 rounded-xl p-4 flex items-start gap-3">
            <Megaphone size={22} className="text-white shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="text-[9px] text-zinc-500 uppercase tracking-widest">
                {broadcast.level} broadcast · from {broadcast.by}
              </div>
              <div className="text-sm font-black text-white mt-0.5">{broadcast.title}</div>
              {broadcast.body && <div className="text-xs text-zinc-300 mt-1">{broadcast.body}</div>}
            </div>
            <button onClick={onClose} className="text-zinc-400 hover:text-white shrink-0">
              <X size={16} />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}