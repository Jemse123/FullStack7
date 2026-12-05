import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Camera, X, AlertTriangle, CheckCircle } from 'lucide-react';

export default function WelfareCheckModal({ request, capturing, error, onCapture, onDismiss }) {
  if (!request) return null;
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[900] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
          className="glass rounded-2xl p-6 max-w-md w-full border border-cyan-500/30">
          <div className="flex items-start gap-3 mb-4">
            <ShieldCheck size={28} className="text-cyan-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="text-sm font-black text-white">{request.title}</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest mt-0.5">
                check-in from {request.requestedBy}
              </div>
            </div>
            <button onClick={onDismiss} className="text-zinc-500 hover:text-white"><X size={18} /></button>
          </div>

          <p className="text-xs text-zinc-300 mb-4 leading-relaxed">{request.body}</p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2 mb-3 text-[11px] text-red-300 flex items-start gap-2">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" /> {error}
            </div>
          )}

          <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-lg p-3 mb-4 text-[11px] text-zinc-400">
            <b className="text-white">Allow check</b> captures one photo + your location and sends it to the admin team. Click <b className="text-white">I'm safe</b> to dismiss without sharing.
          </div>

          <div className="flex gap-2">
            <button onClick={() => onCapture(true)} disabled={capturing}
              className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-black py-2 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
              <Camera size={14} /> {capturing ? 'Capturing…' : 'Allow check'}
            </button>
            <button onClick={() => onCapture(false)} disabled={capturing}
              className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-300 font-bold py-2 rounded-lg flex items-center justify-center gap-2">
              <CheckCircle size={14} /> I'm safe
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}