import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, X, Check, AlertCircle, Sparkles } from 'lucide-react';
import { startRegistration } from '@simplewebauthn/browser';
import api from '../lib/api';
import toast from 'react-hot-toast';

export default function BiometricPromptModal({ isOpen, user, onDone }) {
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleEnable = async () => {
    setBusy(true);
    setError('');
    try {
      // 1. Get challenge from server
      const { data: options } = await api.post('/webauthn/register/start');
      
      // 2. Trigger Windows Hello / Touch ID / Fingerprint
      const regResponse = await startRegistration(options);
      
      // 3. Verify & save on server
      await api.post('/webauthn/register/finish', regResponse);
      
      setSuccess(true);
      toast.success('Fingerprint enabled!');
      
      // 4. Auto-close after showing success
      setTimeout(() => onDone({ enabled: true, never: false }), 1400);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('Biometric prompt was cancelled. Try again or use "Later".');
      } else if (err.name === 'InvalidStateError') {
        setError('This device is already registered.');
      } else if (err.name === 'SecurityError') {
        setError('Access must be via http://localhost:5173, not 127.0.0.1 or an IP.');
      } else {
        setError(err.response?.data?.message || err.message || 'Setup failed. Try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => !busy && !success && onDone({ enabled: false, never: false })}
        >
          <motion.div
            initial={{ scale: 0.85, y: 30, rotateX: 20 }}
            animate={{ scale: 1, y: 0, rotateX: 0 }}
            exit={{ scale: 0.85, y: 30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md relative"
          >
            {/* Spinning rainbow glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-3xl blur-xl opacity-70 animate-pulse" />

            <div className="relative bg-black/95 backdrop-blur-3xl rounded-3xl border border-white/20 shadow-[0_20px_80px_rgba(0,0,0,0.9)] overflow-hidden">
              
              {/* Top glow line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient" />

              {/* Close button */}
              {!success && (
                <button
                  onClick={() => onDone({ enabled: false, never: false })}
                  disabled={busy}
                  className="absolute top-4 right-4 text-zinc-400 hover:text-white bg-white/5 p-1.5 rounded-lg transition hover:rotate-90 disabled:opacity-30 z-10"
                >
                  <X size={18} />
                </button>
              )}

              <div className="p-8 pt-10">
                {success ? (
                  // ───────── SUCCESS STATE ─────────
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
                      className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-cyan-400 flex items-center justify-center mb-4 shadow-[0_0_40px_rgba(34,197,94,0.6)]"
                    >
                      <Check size={40} className="text-white" strokeWidth={3} />
                    </motion.div>
                    <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400 mb-2">
                      Fingerprint Enabled!
                    </h2>
                    <p className="text-sm text-zinc-400">
                      Next time you sign in, just use your fingerprint. No password needed.
                    </p>
                  </motion.div>
                ) : (
                  // ───────── PROMPT STATE ─────────
                  <>
                    <div className="flex flex-col items-center text-center mb-6">
                      {/* Animated fingerprint icon */}
                      <motion.div
                        animate={{
                          scale: [1, 1.1, 1],
                          boxShadow: [
                            '0 0 20px rgba(34,211,238,0.4)',
                            '0 0 40px rgba(34,211,238,0.8)',
                            '0 0 20px rgba(34,211,238,0.4)'
                          ]
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-2 border-cyan-400/50 flex items-center justify-center mb-4 relative"
                      >
                        <Fingerprint size={48} className="text-cyan-400" />
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                          className="absolute inset-[-8px] rounded-full border-t-2 border-pink-500 border-r-2 border-transparent border-b-2 border-cyan-400 border-l-2 border-transparent"
                        />
                      </motion.div>

                      <div className="flex items-center gap-1.5 mb-2">
                        <Sparkles size={14} className="text-yellow-400" />
                        <span className="text-[10px] uppercase tracking-widest text-yellow-400 font-black">
                          Faster Sign-In
                        </span>
                      </div>

                      <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 mb-2">
                        Enable Fingerprint Login?
                      </h2>
                      <p className="text-sm text-zinc-400 leading-relaxed">
                        Hi <strong className="text-white">{user?.name?.split(' ')[0]}</strong> 👋
                        <br />
                        Sign in with your fingerprint or face next time — much faster than typing passwords.
                      </p>
                    </div>

                    {/* How it works */}
                    <div className="bg-white/5 rounded-xl border border-white/10 p-3 mb-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px] text-zinc-300">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                        Works with Windows Hello, Touch ID, Face ID
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-300">
                        <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                        Only this device — secure and private
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-300">
                        <div className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                        Password login still works as backup
                      </div>
                    </div>

                    {/* Error message */}
                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mb-3"
                        >
                          <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-300">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Action buttons */}
                    <div className="space-y-2">
                      <button
                        onClick={handleEnable}
                        disabled={busy}
                        className="w-full relative group overflow-hidden rounded-xl p-[2px] disabled:opacity-50"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient" />
                        <div className="relative bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl transition-all group-hover:bg-black/40 flex items-center justify-center gap-2">
                          <Fingerprint size={20} className={busy ? 'animate-pulse text-cyan-400' : 'text-cyan-400 group-hover:scale-110 transition-transform'} />
                          <span className="text-white font-black tracking-widest uppercase text-sm">
                            {busy ? 'Waiting for Biometric...' : 'Enable Now'}
                          </span>
                        </div>
                      </button>

                      <div className="flex gap-2">
                        <button
                          onClick={() => onDone({ enabled: false, never: false })}
                          disabled={busy}
                          className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-zinc-300 font-bold text-xs hover:bg-white/10 transition disabled:opacity-30"
                        >
                          Later
                        </button>
                        <button
                          onClick={() => onDone({ enabled: false, never: true })}
                          disabled={busy}
                          className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-zinc-500 font-bold text-xs hover:bg-white/10 hover:text-zinc-300 transition disabled:opacity-30"
                        >
                          Don't Ask Again
                        </button>
                      </div>
                    </div>

                    <p className="text-[10px] text-zinc-600 text-center mt-3">
                      You can manage biometric login anytime in <strong className="text-zinc-500">Profile</strong>
                    </p>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}