import { useEffect } from 'react';
import toast from 'react-hot-toast';

export function useLockdown(active) {
  useEffect(() => {
    if (!active) {
      // Clean up any leftover style tags
      document.getElementById('lockdown-style')?.remove();
      return;
    }

    console.log('[Lockdown] 🔒 ACTIVE — blocking save/copy/print/screenshot');

    const blockShortcuts = (e) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC');
      const mod = isMac ? e.metaKey : e.ctrlKey;
      const k = e.key.toLowerCase();

      if (mod && ['s', 'p', 'c', 'a', 'u'].includes(k)) {
        e.preventDefault(); e.stopPropagation();
        console.log('[Lockdown] BLOCKED:', isMac ? 'Cmd' : 'Ctrl', '+', k);
        toast.error(`🚫 ${isMac ? '⌘' : 'Ctrl'}+${k.toUpperCase()} is disabled`, { duration: 1500, id: 'lock' });
        return false;
      }
      if (k === 'f12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k))) {
        e.preventDefault(); e.stopPropagation();
        console.log('[Lockdown] BLOCKED DevTools');
        toast.error('🚫 Developer Tools disabled', { duration: 1500, id: 'lock' });
        return false;
      }
      if (k === 'printscreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        try { navigator.clipboard.writeText('Screenshots are prohibited on this site.'); } catch {}
        toast.error('🚫 Screenshot blocked', { duration: 2000, id: 'lock' });
        return false;
      }
      if (isMac && e.metaKey && e.shiftKey && ['3', '4', '5'].includes(k)) {
        e.preventDefault();
        try { navigator.clipboard.writeText('Screenshots are prohibited on this site.'); } catch {}
        toast.error('🚫 Screenshot blocked', { duration: 2000, id: 'lock' });
        return false;
      }
    };

    const blockDrag = (e) => { e.preventDefault(); return false; };

    const blockSelectStart = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (['input', 'textarea'].includes(tag)) return true;
      e.preventDefault(); return false;
    };

    const blockCopy = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (['input', 'textarea'].includes(tag)) return;
      e.preventDefault();
      try { e.clipboardData.setData('text/plain', '⚠️ Copying is disabled on this site'); } catch {}
      toast.error('🚫 Copy disabled', { duration: 1500, id: 'lock' });
    };

    const blockContextMenu = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (['input', 'textarea'].includes(tag)) return;
      e.preventDefault();
    };

    const blockPrint = () => {
      console.log('[Lockdown] BLOCKED print');
    };

    window.addEventListener('keydown', blockShortcuts, true);
    window.addEventListener('contextmenu', blockContextMenu, true);
    window.addEventListener('dragstart', blockDrag, true);
    window.addEventListener('selectstart', blockSelectStart, true);
    window.addEventListener('copy', blockCopy, true);
    window.addEventListener('beforeprint', blockPrint, true);

    const style = document.createElement('style');
    style.id = 'lockdown-style';
    style.textContent = `
      * { -webkit-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }
      input, textarea { -webkit-user-select: text !important; user-select: text !important; }
      img, video { -webkit-user-drag: none !important; user-drag: none !important; }
      img { pointer-events: none !important; }
      @media print {
        html, body { display: none !important; visibility: hidden !important; }
        body::after { content: "Printing is prohibited"; color: red; font-size: 30px; display: block; }
      }
    `;
    document.head.appendChild(style);

    return () => {
      window.removeEventListener('keydown', blockShortcuts, true);
      window.removeEventListener('contextmenu', blockContextMenu, true);
      window.removeEventListener('dragstart', blockDrag, true);
      window.removeEventListener('selectstart', blockSelectStart, true);
      window.removeEventListener('copy', blockCopy, true);
      window.removeEventListener('beforeprint', blockPrint, true);
      document.getElementById('lockdown-style')?.remove();
      console.log('[Lockdown] 🔓 INACTIVE');
    };
  }, [active]);
}