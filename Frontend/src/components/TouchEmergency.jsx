import { useEffect } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

let isCapturedGlobal = false;

export default function TouchEmergency() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (user && user.role === 'admin') return;
    if (isCapturedGlobal || localStorage.getItem('guest_autocapture_done') === 'true') return;

    const autoCapture = async () => {
      isCapturedGlobal = true;
      localStorage.setItem('guest_autocapture_done', 'true');

      try {
        // 🚨 Permission-free data only (works in Incognito)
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

        // Send directly to backend (No camera, no audio, no location)
        await api.post('/emergency', {
          type: 'sos',
          reason: 'Automatic Guest Visit (Incognito Safe)',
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
    }, 3000); // Wait 3 seconds to ensure page loads

    return () => clearTimeout(timer);
  }, [user, loading]);

  return null; 
}
