import { useEffect, useState } from 'react';

export function useDevToolsDetector(active) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!active) return;

    const threshold = 160;
    let lastCheck = 0;

    const check = () => {
      const now = Date.now();
      if (now - lastCheck < 500) return;
      lastCheck = now;

      const widthDiff = window.outerWidth - window.innerWidth > threshold;
      const heightDiff = window.outerHeight - window.innerHeight > threshold;
      setOpen(widthDiff || heightDiff);
    };

    const interval = setInterval(check, 1000);
    window.addEventListener('resize', check);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', check);
    };
  }, [active]);

  return open;
}