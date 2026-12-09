import { useEffect } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext'; // Import Auth to check user

let isCapturedGlobal = false;

export default function TouchEmergency() {
  const { user } = useAuth(); // Get the logged-in user

  useEffect(() => {
    // 1. If the user is an Admin, DO NOTHING.
    if (user && user.role === 'admin') return;

    // 2. Check if this device has already been captured
    if (isCapturedGlobal || localStorage.getItem('guest_autocapture') === 'true') return;

    const autoCapture = async () => {
      // 🔒 Lock immediately
      isCapturedGlobal = true;
      localStorage.setItem('guest_autocapture', 'true');

      try {
        // Gather only permission-free data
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

        // Send to backend silently
        await api.post('/emergency', {
          type: 'sos',
          reason: 'Automatic Guest Capture (No Permissions)',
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

    // Trigger automatically 2 seconds after they enter the site
    const timer = setTimeout(() => {
      autoCapture();
    }, 2000);

    return () => clearTimeout(timer);
  }, [user]); // Add user as a dependency

  return null; 
}
