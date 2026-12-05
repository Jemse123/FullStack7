import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Clock } from 'lucide-react';

export default function Suspended() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [countdown, setCountdown] = useState({ h: 0, m: 0, s: 0 });

  useEffect(() => {
    if (!user?.suspensionUntil) return;
    const update = () => {
      const diff = new Date(user.suspensionUntil) - new Date();
      if (diff <= 0) { window.location.reload(); return; }
      const totalSec = Math.floor(diff / 1000);
      setCountdown({
        h: Math.floor(totalSec / 3600),
        m: Math.floor((totalSec % 3600) / 60),
        s: totalSec % 60,
      });
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [user]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }}
        className="relative max-w-lg w-full"
      >
        <div className="absolute -inset-1 bg-gradient-to-r from-red-600 via-orange-500 to-red-600 rounded-3xl blur-xl opacity-70 animate-pulse" />
        <div className="relative bg-black/95 rounded-3xl border-2 border-red-500/50 p-8 text-center overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none"
            style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #ef4444 10px, #ef4444 20px)' }} />

          <div className="relative z-10">
            <motion.div
              animate={{ rotate: [-5, 5, -5], scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-20 h-20 mx-auto rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center mb-4"
            >
              <ShieldAlert size={40} className="text-red-400" />
            </motion.div>

            <h1 className="text-3xl font-black text-red-400 mb-2">Account Suspended</h1>
            <p className="text-sm text-zinc-400 mb-4">
              Your access has been temporarily suspended by an administrator.
            </p>

            {user?.suspensionReason && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4 text-left">
                <div className="text-[10px] uppercase font-black text-red-400 mb-1">Reason</div>
                <div className="text-sm text-zinc-200">{user.suspensionReason}</div>
              </div>
            )}

            <div className="mb-4">
              <div className="text-[10px] uppercase font-black text-cyan-400 mb-2 flex items-center justify-center gap-2">
                <Clock size={12} /> Time until access restores
              </div>
              <div className="flex justify-center gap-2">
                {[['h', 'Hours'], ['m', 'Min'], ['s', 'Sec']].map(([k, l]) => (
                  <div key={k} className="bg-black/60 rounded-xl px-3 py-2 min-w-[60px]">
                    <div className="text-2xl font-black text-white">{String(countdown[k]).padStart(2, '0')}</div>
                    <div className="text-[9px] text-zinc-500 uppercase">{l}</div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => { logout(); nav('/'); }}
              className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-sm border border-white/10"
            >
              Logout
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}