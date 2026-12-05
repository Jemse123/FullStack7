import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, X, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function ReminderBanner() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [dismissed, setDismissed] = useState(false);

  if (!user?.reminderText || dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        className="relative mb-4"
      >
        <div className="absolute -inset-0.5 bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500 rounded-2xl blur-md opacity-60 animate-pulse" />
        <div className="relative bg-black/95 rounded-2xl border border-yellow-500/40 p-4 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-yellow-500/20 border border-yellow-500/40 shrink-0">
            <AlertCircle size={18} className="text-yellow-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase font-black text-yellow-400 mb-1 tracking-widest">
              📣 Message from Admin
            </div>
            <div className="text-sm text-zinc-200 whitespace-pre-wrap">{user.reminderText}</div>
            <div className="text-[10px] text-zinc-500 mt-1">
              Sent {user.reminderSentAt ? new Date(user.reminderSentAt).toLocaleString() : 'recently'}
            </div>
          </div>
          <div className="flex flex-col gap-1 shrink-0">
            <button onClick={() => setDismissed(true)}
              className="text-zinc-500 hover:text-white p-1 rounded">
              <X size={14} />
            </button>
            <button onClick={() => nav('/pending')}
              className="bg-yellow-500 hover:bg-yellow-400 text-black px-3 py-1 rounded-lg text-[10px] font-black flex items-center gap-1">
              <Send size={10} /> Fix
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}