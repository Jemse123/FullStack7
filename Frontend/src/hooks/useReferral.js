import { useEffect } from 'react';

export default function useReferral() {
  useEffect(() => {
    if (sessionStorage.getItem('ref_source')) return;
    const ref = document.referrer || '';
    const host = (() => { try { return ref ? new URL(ref).hostname : ''; } catch { return ''; } })();
    const utm = {};
    const p = new URLSearchParams(window.location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(k => {
      if (p.get(k)) utm[k] = p.get(k);
    });
    sessionStorage.setItem('ref_source', host || ref || 'direct');
    sessionStorage.setItem('ref_utm', JSON.stringify(utm));
  }, []);
}