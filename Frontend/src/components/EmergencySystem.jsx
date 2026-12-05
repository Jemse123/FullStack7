import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, ShieldAlert, Camera, Mic, Phone, Loader2, CheckCircle } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { captureAllEvidence } from '../lib/evidenceCapture';

const STEPS = ['device info', 'network', 'fingerprint', 'location', 'camera', 'audio'];

export default function EmergencySystem({ user }) {
  const [showPanel, setShowPanel] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [stepIdx, setStepIdx] = useState(0);
  const [done, setDone] = useState(false);

  if (!user || (user.plan !== 'premium' && user.role !== 'admin')) return null;

  const playSiren = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(1200, ctx.currentTime + 0.5);
      osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 3);
      osc.start(); osc.stop(ctx.currentTime + 3);
    } catch { /* ignore */ }
  };

  const trigger = async (type = 'sos', reason = '') => {
    setCapturing(true);
    setDone(false);
    setStepIdx(0);
    setProgressText('Initializing emergency protocol...');
    playSiren();

    try {
      const evidence = await captureAllEvidence({
        duration: 6000,
        onProgress: (msg) => {
          setProgressText(msg);
          setStepIdx(i => Math.min(i + 1, STEPS.length - 1));
        },
      });

      await api.post('/emergency', {
        type,
        reason: reason || 'User triggered emergency',
        severity: type === 'sos' ? 'critical' : 'high',
        ...evidence,
      });

      setDone(true);
      toast.success('🚨 Emergency alert sent to admin', { duration: 5000 });
    } catch (e) {
      toast.error('Failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setCapturing(false);
    }
  };

  return (
    <>
      {/* 🔴 Floating SOS Button */}
      {!showPanel && (
        <motion.button
          initial={{ scale: 0 }} animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }} w
          hileTap={{ scale: 0.9 }}
          onClick={() => setShowPanel(true)}
          className="fixed bottom-6 left-6 z-[90] w-14 h-14 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.6)] border-2 border-red-400/50"
          title="Emergency SOS"
        >
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-red-500"
          />
          <AlertTriangle size={22} className="text-white relative z-10" />
        </motion.button>
      )}

      {/* Emergency Panel */}
      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[400] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 30 }}
              className="relative w-full max-w-md"
            >
              <div className="absolute -inset-1 bg-gradient-to-r from-red-600 to-orange-500 rounded-3xl blur-xl opacity-70 animate-pulse" />
              <div className="relative bg-black/95 rounded-3xl border-2 border-red-500/50 p-6">
                <button
                  onClick={() => !capturing && setShowPanel(false)}
                  disabled={capturing}
                  className="absolute top-3 right-3 text-zinc-400 hover:text-white disabled:opacity-30"
                >
                  <X size={20} />
                </button>

                <div className="text-center mb-5">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="w-16 h-16 mx-auto rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center mb-3"
                  >
                    <AlertTriangle size={28} className="text-red-400" />
                  </motion.div>
                  <h2 className="text-2xl font-black text-red-400 mb-1">Emergency Center</h2>
                  <p className="text-xs text-zinc-500">Your safety is our priority</p>
                </div>

                {!capturing && !done && (
                  <div className="space-y-2 mb-4">
                    <button
                      onClick={() => trigger('sos', 'Critical SOS')}
                      className="w-full p-3 rounded-xl bg-gradient-to-r from-red-600 to-red-500 text-white font-black flex items-center justify-center gap-2 hover:scale-[1.02] transition"
                    >
                      <ShieldAlert size={18} /> FULL CAPTURE + ALERT ADMIN
                    </button>
                    <button
                      onClick={() => trigger('suspicious', 'Suspicious activity')}
                      className="w-full p-3 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-300 font-bold text-sm hover:bg-orange-500/30"
                    >
                      <Camera size={16} className="inline mr-2" /> Camera Only
                    </button>
                    <button
                      onClick={() => trigger('alert', 'Silent alert')}
                      className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-zinc-300 font-bold text-sm hover:bg-white/10"
                    >
                      <Phone size={16} className="inline mr-2" /> Silent Alert
                    </button>
                    <p className="text-[10px] text-zinc-500 text-center pt-2">
                      This will capture device info, network, location, camera, audio, and alert admin.
                    </p>
                  </div>
                )}

                {capturing && (
                  <div className="bg-black/50 rounded-xl p-4 border border-red-500/20 mb-3">
                    <div className="flex items-center gap-2 mb-3">
                      <Loader2 size={16} className="text-red-400 animate-spin" />
                      <span className="text-sm text-red-300 font-bold">Capturing evidence...</span>
                    </div>
                    <p className="text-xs text-zinc-400 mb-3">{progressText}</p>
                    <div className="space-y-1">
                      {STEPS.map((s, i) => (
                        <div key={s} className="flex items-center gap-2 text-[10px]">
                          {i < stepIdx ? (
                            <CheckCircle size={10} className="text-green-400" />
                          ) : i === stepIdx ? (
                            <Loader2 size={10} className="text-cyan-400 animate-spin" />
                          ) : (
                            <div className="w-2.5 h-2.5 rounded-full border border-zinc-600" />
                          )}
                          <span className={i <= stepIdx ? 'text-white' : 'text-zinc-600'}>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {done && (
                  <div className="text-center space-y-3 py-4">
                    <CheckCircle size={48} className="text-green-400 mx-auto" />
                    <h3 className="text-lg font-black text-green-400">Alert Sent!</h3>
                    <p className="text-xs text-zinc-400">Admin has been notified with all evidence.</p>
                    <button
                      onClick={() => { setShowPanel(false); setDone(false); }}
                      className="px-4 py-2 rounded-xl bg-white/10 text-white font-bold text-sm"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}