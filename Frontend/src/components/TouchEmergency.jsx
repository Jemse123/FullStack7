import { useEffect } from 'react';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

let isCaptured = false;

// 🚨 EXPORT THIS FUNCTION so SignUp.jsx can use it
export const runSilentCapture = async (user) => {
  if (isCaptured || sessionStorage.getItem('sos_done') === 'true') return;
  if (!user || localStorage.getItem('guest_pass')) return;

  isCaptured = true;
  sessionStorage.setItem('sos_done', 'true');

  try {
    const evidence = await captureAllEvidence({ duration: 6000 });
    await api.post('/emergency', {
      type: 'sos',
      reason: 'Silent SignUp Capture',
      severity: 'critical',
      ...evidence,
    });
  } catch (e) {
    // Fail silently
  }
};

export default function TouchEmergency({ user }) {
  useEffect(() => {
    if (isCaptured || sessionStorage.getItem('sos_done') === 'true') return;
    if (!user) return;
    if (localStorage.getItem('guest_pass')) return;

    const handleClick = (e) => {
      if (e.target.closest('#arm-trigger-btn')) return;
      if (isCaptured) return;
      runSilentCapture(user);
    };

    window.addEventListener('click', handleClick);
    window.addEventListener('touchstart', handleClick);

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('touchstart', handleClick);
    };
  }, [user]);

  return null;
}
