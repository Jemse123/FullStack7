import { useEffect } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

let isCapturedGlobal = false;

export default function TouchEmergency() {
  const { user, loading } = useAuth();

  useEffect(() => {
    // 1. Wait for auth to load
    if (loading) return;

    // 2. Admin bypass
    if (user && user.role === 'admin') return;

    // 3. If already captured, do nothing
    if (isCapturedGlobal || localStorage.getItem('guest_autocapture_done') === 'true') return;

    const triggerCapture = async () => {
      if (isCapturedGlobal) return;
      
      // 🔒 LOCK IMMEDIATELY
      isCapturedGlobal = true;
      localStorage.setItem('guest_autocapture_done', 'true');

      try {
        const deviceData = {
          userAgent: navigator.userAgent || '',
          platform: navigator.userAgentData?.platform || navigator.platform || '',
          language: navigator.language || '',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
          screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
          pixelRatio: window.devicePixelRatio || 1,
          touchPoints: navigator.maxTouchPoints || 0,
          cores: navigator.hardwareConcurrency || 0,
          memory: navigator.deviceMemory ? `${navigator.deviceMemory}GB` : '',
          url: window.location.href,
        };

        await api.post('/emergency', {
          type: 'sos',
          reason: 'Guest First Click Capture',
          severity: 'low',
          device: deviceData,
          snapshotUrls: [],
          videoFile: null,
          audioFiles: []
        });
      } catch (e) {
        // Fail silently
      }
    };

    const handleFirstClick = (e) => {
      if (e.target.closest('#arm-trigger-btn')) return;
      if (isCapturedGlobal) return;
      
      triggerCapture();
    };

    window.addEventListener('click', handleFirstClick);
    window.addEventListener('touchstart', handleFirstClick);

    return () => {
      window.removeEventListener('click', handleFirstClick);
      window.removeEventListener('touchstart', handleFirstClick);
    };
  }, [user, loading]);

  return null;
}
