import { useEffect, useState, useRef } from 'react';
import api from '../lib/api';

export default function useSystemBroadcast() {
  const [broadcast, setBroadcast] = useState(null);
  const [lockdown, setLockdown] = useState(null);
  const sinceRef = useRef(Date.now());

  useEffect(() => {
    // 👈 Check if the user is logged in before polling
    const token = localStorage.getItem('token');
    
    let alive = true;

    const poll = async () => {
      // If there's no token, don't even try to fetch
      if (!token) return;

      try {
        const [b, l] = await Promise.allSettled([
          api.get('/master/broadcast/pending?since=' + sinceRef.current),
          api.get('/master/lockdown'),
        ]);
        if (!alive) return;
        
        if (b.status === 'fulfilled' && b.value.data.broadcasts?.length) {
          setBroadcast(b.value.data.broadcasts[b.value.data.broadcasts.length - 1]);
          sinceRef.current = b.value.data.now;
        }
        if (l.status === 'fulfilled') setLockdown(l.value.data);
      } catch (error) {
        // Silently ignore errors so it doesn't fill the console
      }
    };

    // Run immediately if logged in
    poll();

    // Only set the interval if logged in
    let iv;
    if (token) {
      iv = setInterval(poll, 20_000);
    }

    return () => { 
      alive = false; 
      if (iv) clearInterval(iv); 
    };
  }, []); // We only run this once on mount. If the user logs in later, the page will refresh.

  return { broadcast, lockdown, dismiss: () => setBroadcast(null) };
}