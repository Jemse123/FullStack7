import { useEffect, useState, useRef } from 'react';
import api from '../lib/api';

export default function useSystemBroadcast() {
  const [broadcast, setBroadcast] = useState(null);
  const [lockdown, setLockdown] = useState(null);
  const sinceRef = useRef(Date.now());

  useEffect(() => {
    let alive = true;
    const poll = async () => {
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
      } catch {}
    };
    poll();
    const iv = setInterval(poll, 20_000);
    return () => { alive = false; clearInterval(iv); };
  }, []);

  return { broadcast, lockdown, dismiss: () => setBroadcast(null) };
}