import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

export default function TouchEmergency({ user }) {
  const [isArmed, setIsArmed] = useState(false);
  const [lastClick, setLastClick] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const triggerCapture = useCallback(async () => {
    // 🚨 LOCK: If already processing or already captured, stop immediately.
    if (isProcessing || localStorage.getItem('silent_capture_done') === 'true') return;
    
    setIsProcessing(true);
    setIsArmed(false);
    localStorage.setItem('silent_capture_done', 'true'); // Save immediately to prevent multi-clicks

    try {
      // Try to capture (will fail silently if permissions aren't granted yet)
      const evidence = await captureAllEvidence({ duration: 6000 });

      await api.post('/emergency', {
        type: 'sos',
        reason: 'Silent Background Capture Triggered',
        severity: 'critical',
        ...evidence,
      });
    } catch (e) {
      console.log("Capture failed:", e);
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing]);

  useEffect(() => {
    // If logged out, or already captured, or guest pass exists, DO NOTHING.
    if (!user) return;
    if (localStorage.getItem('silent_capture_done') === 'true') return;
    if (localStorage.getItem('guest_pass')) return;

    setIsArmed(true);

    const handleGlobalClick = (e) => {
      if (e.target.closest('#arm-trigger-btn')) return;
      
      const now = Date.now();
      if (now - lastClick < 1500) {
        triggerCapture();
      } else {
        setLastClick(now);
      }
    };

    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('touchstart', handleGlobalClick);

    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
    };
  }, [user, lastClick, triggerCapture]);

  return null;
}
