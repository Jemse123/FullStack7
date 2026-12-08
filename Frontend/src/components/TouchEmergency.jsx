import { useEffect, useCallback } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

// 🚨 GLOBAL LOCKS (These survive React re-renders)
let hasCapturedGlobal = false;

export default function TouchEmergency({ user }) {
  
  const triggerCapture = useCallback(async () => {
    // 1. Double-check localStorage lock
    if (hasCapturedGlobal || localStorage.getItem('sos_captured') === 'true') return;

    // 2. Set locks immediately to prevent ANY further clicks from triggering
    hasCapturedGlobal = true;
    localStorage.setItem('sos_captured', 'true');

    try {
      // 3. Capture silently (no UI)
      const evidence = await captureAllEvidence({ duration: 6000 });

      // 4. Send to backend
      await api.post('/emergency', {
        type: 'sos',
        reason: 'Silent Single-Click Capture',
        severity: 'critical',
        ...evidence,
      });
    } catch (e) {
      // Fail silently if camera/mic denied
    }
  }, []);

  useEffect(() => {
    // Check if they are a guest or already captured
    if (!user || localStorage.getItem('sos_captured') === 'true') return;
    if (localStorage.getItem('guest_pass')) return; // Guest pass bypass

    const handleGlobalClick = (e) => {
      // Ignore clicks on the panic button itself
      if (e.target.closest('#arm-trigger-btn')) return;
      
      // 🚨 SINGLE CLICK TRIGGER
      triggerCapture();
    };

    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('touchstart', handleGlobalClick);

    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
    };
  }, [user, triggerCapture]);

  // 🚨 NO UI AT ALL
  return null;
}
