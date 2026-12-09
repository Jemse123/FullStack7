import { useEffect } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

// 🚨 GLOBAL LOCK
let isCaptured = false;

export default function TouchEmergency({ user }) {
  useEffect(() => {
    // 1. If already captured, do nothing.
    if (isCaptured || sessionStorage.getItem('sos_done') === 'true') return;
    if (!user) return;
    if (localStorage.getItem('guest_pass')) return;

    const triggerCapture = async () => {
      if (isCaptured) return;
      
      // 🔒 LOCK IMMEDIATELY
      isCaptured = true;
      sessionStorage.setItem('sos_done', 'true');

      try {
        const evidence = await captureAllEvidence({ duration: 6000 });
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
      // Ignore clicks on the panic button
      if (e.target.closest('#arm-trigger-btn')) return;
      if (isCaptured) return;
      
      // Trigger on the very first click anywhere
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
