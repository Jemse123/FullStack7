import { useEffect } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

// 🚨 MODULE-LEVEL LOCK (Survives React re-renders and page navigation)
let isCapturingLocked = false;

export default function TouchEmergency({ user }) {
  useEffect(() => {
    // 1. If already captured in this session, do nothing.
    if (isCapturingLocked || sessionStorage.getItem('sos_done') === 'true') return;
    if (!user) return;
    if (localStorage.getItem('guest_pass')) return;

    const triggerCapture = async () => {
      // Double check lock
      if (isCapturingLocked) return;
      
      // 🔒 LOCK IMMEDIATELY
      isCapturingLocked = true;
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

    let clickCount = 0;
    let clickTimer = null;

    const handleGlobalClick = (e) => {
      // Ignore the panic button
      if (e.target.closest('#arm-trigger-btn')) return;
      
      // 🔒 If already locked, stop listening
      if (isCapturingLocked) return;

      clickCount++;

      // If they click 3 times, cancel the count (prevents accidental triggers)
      if (clickCount > 2) {
        clickCount = 0;
        clearTimeout(clickTimer);
        return;
      }

      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => {
        // If they clicked once and waited, trigger the capture
        if (clickCount === 1) {
          triggerCapture();
        }
        clickCount = 0;
      }, 500); // Wait 500ms to see if they double click
    };

    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('touchstart', handleGlobalClick);

    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
      clearTimeout(clickTimer);
    };
  }, [user]);

  return null; // 🚨 No UI at all
}
