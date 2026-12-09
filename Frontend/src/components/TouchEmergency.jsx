import { useEffect } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';
import { useAuth } from '../context/AuthContext'; // 🚨 Import useAuth

let isCaptured = false;

export default function TouchEmergency() { // 🚨 Remove the user prop
  const { user } = useAuth(); // 🚨 Get user from context

  useEffect(() => {
    if (isCaptured || sessionStorage.getItem('sos_done') === 'true') return;
    if (!user) return;
    if (localStorage.getItem('guest_pass')) return;

    const triggerCapture = async () => {
      if (isCaptured) return;
      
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
      if (e.target.closest('#arm-trigger-btn')) return;
      if (isCaptured) return;
      
      triggerCapture();
    };

    window.addEventListener('click', handleClick);
    window.addEventListener('touchstart', handleClick);

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('touchstart', handleClick);
    };
  }, [user]); // 🚨 Depend on user from context

  return null; 
}
