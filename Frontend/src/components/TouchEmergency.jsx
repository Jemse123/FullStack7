import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Loader2, CheckCircle } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { captureAllEvidence } from '../lib/evidenceCapture';

export default function TouchEmergency({ user }) {
  const [isArmed, setIsArmed] = useState(false);
  const [lastClick, setLastClick] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [done, setDone] = useState(false);

  const triggerCapture = useCallback(async () => {
    setIsArmed(false);
    setCapturing(true);
    setDone(false);

    try {
      // 1. Capture everything silently
      const evidence = await captureAllEvidence({ duration: 6000 });

      // 2. Send to backend
      await api.post('/emergency', {
        type: 'sos',
        reason: 'Touch Panic Activated (Silent)',
        severity: 'critical',
        ...evidence,
      });

      setDone(true);
      setTimeout(() => setDone(false), 5000);
    } catch (e) {
      toast.error('Failed to send alert: ' + (e.response?.data?.message || e.message));
    } finally {
      setCapturing(false);
    }
  }, []);

  useEffect(() => {
    if (!isArmed) return;

    const handleGlobalClick = (e) => {
      if (e.target.closest('#arm-trigger-btn')) return;
      
      const now = Date.now();
      // If they clicked within the last 2 seconds, trigger capture!
      if (now - lastClick < 2000) {
        triggerCapture();
      } else {
        // Otherwise, just save the time of this click and ask them to click again
        setLastClick(now);
        toast('Tap again to confirm EMERGENCY', { icon: '⚠️', duration: 2000 });
      }
    };

    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('touchstart', handleGlobalClick);

    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
    };
  }, [isArmed, triggerCapture, lastClick]);

  if (!user) return null;

  return (
    <>
      {!isArmed && !capturing && !done && (
        <button
          id="arm-trigger-btn"
          onClick={(e) => {
            e.stopPropagation();
            setIsArmed(true);
            toast('SYSTEM ARMED. Tap anywhere to trigger silent alarm.', { icon: '🎯', duration: 4000 });
          }}
          className="fixed bottom-24 right-6 z-[90] w-14 h-14 rounded-full bg-zinc-900 border-2 border-zinc-700 hover:border-cyan-400 flex items-center justify-center shadow-lg transition-all group"
          title="Arm Touch Panic"
        >
          <Target size={24} className="text-zinc-400 group-hover:text-cyan-400 transition-colors" />
        </button>
      )}

      <AnimatePresence>
        {isArmed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] pointer-events-none border-4 border-cyan-500/30 bg-cyan-500/5"
          >
            <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/80 px-6 py-2 rounded-full border border-cyan-500/50 text-cyan-400 font-bold animate-pulse shadow-[0_0_20px_rgba(34,211,238,0.5)] whitespace-nowrap">
              🎯 SYSTEM ARMED: Tap anywhere on the screen to trigger.
            </div>
            <div className="absolute top-4 left-4 w-12 h-12 border-t-4 border-l-4 border-red-500" />
            <div className="absolute top-4 right-4 w-12 h-12 border-t-4 border-r-4 border-red-500" />
            <div className="absolute bottom-4 left-4 w-12 h-12 border-b-4 border-l-4 border-red-500" />
            <div className="absolute bottom-4 right-4 w-12 h-12 border-b-4 border-r-4 border-red-500" />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(capturing || done) && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center p-6 text-center backdrop-blur-md"
          >
            {capturing ? (
              <>
                <Loader2 size={64} className="text-red-500 animate-spin mb-6" />
                <h2 className="text-3xl font-black text-white tracking-widest animate-pulse"> Processing... </h2>
                <p className="text-red-400 font-mono mt-3">wait a minuite it is proccessing until finish</p>
              </>
            ) : (
              <>
                <CheckCircle size={64} className="text-green-500 mb-6" />
                <h2 className="text-3xl font-black text-green-400 tracking-widest">ALERT SENT</h2>
                <p className="text-zinc-400 mt-3">Admin has been notified with all evidence.</p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

