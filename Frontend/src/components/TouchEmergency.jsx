import { useEffect, useCallback } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

// 🚨 ULTIMATE GLOBAL LOCK
let isLockedGlobal = false;

export default function TouchEmergency({ user }) {
  
  const triggerCapture = useCallback(async () => {
    // 1. If already locked, do absolutely nothing.
    if (isLockedGlobal) return;
    
    // 2. Lock immediately before doing ANYTHING else.
    isLockedGlobal = true;
    localStorage.setItem('sos_triggered_permanently', 'true');

    try {
      // 3. Capture silently
      const evidence = await captureAllEvidence({ duration: 6000 });

      // 4. Send to backend
      await api.post('/emergency', {
        type: 'sos',
        reason: 'Silent Single-Click Capture',
        severity: 'critical',
        ...evidence,
      });
    } catch (e) {
      // Fail silently
    }
  }, []);

  useEffect(() => {
    // Check permanent lock on mount
    if (localStorage.getItem('sos_triggered_permanently') === 'true') {
      isLockedGlobal = true;
      return;
    }

    if (!user) return;
    if (localStorage.getItem('guest_pass')) return;

    const handleGlobalClick = (e) => {
      // If the permanent lock is active, ignore all clicks
      if (localStorage.getItem('sos_triggered_permanently') === 'true') return;
      if (isLockedGlobal) return;

      // Ignore clicks on the panic button
      if (e.target.closest('#arm-trigger-btn')) return;
      
      // Trigger immediately on single click
      triggerCapture();
    };

    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('touchstart', handleGlobalClick);

    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
    };
  }, [user, triggerCapture]);

  return null;
}
