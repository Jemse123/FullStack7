import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../lib/api';

function collectDevice() {
  try {
    return {
      userAgent: navigator.userAgent || '',
      platform: navigator.userAgentData?.platform || navigator.platform || '',
      language: navigator.language || '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      pixelRatio: window.devicePixelRatio || 1,
      touchPoints: navigator.maxTouchPoints || 0,
      cores: navigator.hardwareConcurrency || 0,
      memory: navigator.deviceMemory ? `${navigator.deviceMemory}GB` : '',
    };
  } catch { return null; }
}

export default function usePresence() {
  const { pathname } = useLocation();

  useEffect(() => {
    // 👈 ADDED: Check if user is logged in before pinging
    const token = localStorage.getItem('token');
    if (!token) return;

    let referrer = sessionStorage.getItem('ref_source') || '';
    let utm = {};
    try { utm = JSON.parse(sessionStorage.getItem('ref_utm') || '{}'); } catch {}

    const ping = () => {
      console.log('[presence] pinging', pathname);
      api.post('/presence/ping', {
        page: pathname, referrer, utm, device: collectDevice(),
      }).then(r => {
        console.log('[presence] ✓ OK', r.data);
      }).catch(e => {
        const s = e.response?.status;
        // Silently ignore 401s if the token expires while they are on the page
        if (s !== 401) {
          console.error('[presence] ✗ FAIL', s, e.response?.data || e.message);
        }
      });
    };

    ping();
    const iv = setInterval(ping, 30_000);
    const onVis = () => { if (document.visibilityState === 'visible') ping(); };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [pathname]);
}