import { useEffect } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

let isCapturedGlobal = false;

export default function TouchEmergency() {
  // 🚨 GRAB 'loading' FROM AUTH CONTEXT
  const { user, loading } = useAuth();

  useEffect(() => {
    // 1. If Auth is still loading, DO NOTHING. Wait.
    if (loading) return;

    // 2. If user exists and is an admin, DO NOTHING.
    if (user && user.role === 'admin') return;

    // 3. Check if this device has already been captured
    if (isCapturedGlobal || localStorage.getItem('guest_autocapture_done') === 'true') return;

    const autoCapture = async () => {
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

    const timer = setTimeout(() => {
      autoCapture();
    }, 2000);

    return () => clearTimeout(timer);
  }, [user, loading]); // 🚨 Now it waits for loading to finish

  return null; 
}
