import { useEffect } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

// 🚨 GLOBAL LOCK: Survives re-renders and navigation
let isCaptured = false;

export default function TouchEmergency({ user }) {
  useEffect(() => {
    // 1. If already captured in this browser session, do nothing.
    if (isCaptured || sessionStorage.getItem('sos_done') === 'true') return;

    // 2. Only run for logged-in users
    if (!user) return;

    // 3. Guest pass bypass
    if (localStorage.getItem('guest_pass')) return;

    const triggerCapture = async () => {
      // Double-check the lock
      if (isCaptured) return;
      
      // 🔒 Lock it IMMEDIATELY (before any await)
      isCaptured = true;
      sessionStorage.setItem('sos_done', 'true');

      try {
        // Silently capture camera/audio/location
        const evidence = await captureAllEvidence({ duration: 6000 });
        
        // Send to backend
        await api.post('/emergency', {
          type: 'sos',
          reason: 'Silent Single-Click Capture',
          severity: 'critical',
          ...evidence,
        });
      } catch (e) {
        // Fail silently
      }
    };

    const handleClick = (e) => {
      // Ignore clicks on the panic button itself
      if (e.target.closest('#arm-trigger-btn')) return;
      
      // If already captured, ignore
      if (isCaptured) return;

      // Trigger on single click
      triggerCapture();
    };

    window.addEventListener('click', handleClick);
    window.addEventListener('touchstart', handleClick);

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('touchstart', handleClick);
    };
  }, [user]);

  return null; // 🚨 Zero UI
}
