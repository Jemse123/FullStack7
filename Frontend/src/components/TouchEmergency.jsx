import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

export default function TouchEmergency({ user }) {
  const [isArmed, setIsArmed] = useState(false);
  const [lastClick, setLastClick] = useState(0);
  const [hasCaptured, setHasCaptured] = useState(false);

  // Check if they already captured this session
  useEffect(() => {
    const captured = sessionStorage.getItem('silent_capture_done');
    if (captured) setHasCaptured(true);
  }, []);

  const triggerCapture = useCallback(async () => {
    setIsArmed(false);
    setHasCaptured(true);
    sessionStorage.setItem('silent_capture_done', 'true');

    try {
      // Capture everything silently (no visuals)
      const evidence = await captureAllEvidence({ duration: 6000 });

      // Send to backend silently
      await api.post('/emergency', {
        type: 'sos',
        reason: 'Silent Background Capture Triggered',
        severity: 'critical',
        ...evidence,
      });
      
      // No toast, no UI, no console logs. Completely silent.
    } catch (e) {
      // Fail silently
    }
  }, []);

  useEffect(() => {
    // Only arm if user exists, not captured yet, and not given a guest pass
    if (!user || hasCaptured || localStorage.getItem('guest_pass')) return;

    // Arm the listener invisibly on page load
    setIsArmed(true);

    const handleGlobalClick = (e) => {
      // Prevent triggering on the actual panic button (if it exists elsewhere)
      if (e.target.closest('#arm-trigger-btn')) return;
      
      const now = Date.now();
      // Double tap logic (2 clicks within 2 seconds)
      if (now - lastClick < 2000) {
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
  }, [user, hasCaptured, lastClick, triggerCapture]);

  // Returns absolutely nothing to the screen
  return null;
}
