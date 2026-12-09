import { useEffect } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

// 🚨 DOUBLE LOCK (Survives everything)
let isCapturedGlobal = false;

export default function TouchEmergency() {
  const { user } = useAuth();

  useEffect(() => {
    // 1. If Admin, NEVER capture.
    if (user && user.role === 'admin') return;

    // 2. Check Global Lock & Local Storage
    if (isCapturedGlobal) return;
    if (localStorage.getItem('guest_autocapture_done') === 'true') return;

    const autoCapture = async () => {
      // 🔒 Lock IMMEDIATELY before doing anything else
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
          reason: 'Automatic Guest Visit',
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

    // Trigger 2 seconds after they land on the site
    const timer = setTimeout(() => {
      autoCapture();
    }, 2000);

    return () => clearTimeout(timer);
  }, [user]);

  return null; 
}
