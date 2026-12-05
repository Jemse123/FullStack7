import { useState } from 'react';
import { Lock, Camera, Eye, Shield, ChevronDown, ChevronUp } from 'lucide-react';

export default function SecurityStatusPanel({ lockdownActive, camStatus, camLastEvent, devtoolsOpen }) {
  const [expanded, setExpanded] = useState(false);

  const getCamIcon = () => {
    if (camStatus === 'running') return '🟢';
    if (camStatus === 'loading') return '🟡';
    if (camStatus === 'requesting') return '🟡';
    if (camStatus === 'denied') return '🔴';
    if (camStatus === 'error') return '🔴';
    return '⚪';
  };

  const getCamLabel = () => {
    switch (camStatus) {
      case 'running': return 'Monitoring';
      case 'loading': return 'Loading model...';
      case 'requesting': return 'Requesting...';
      case 'denied': return 'Denied';
      case 'error': return 'Error';
      default: return 'Off';
    }
  };

  return (
    <div className="fixed bottom-2 right-2 z-[150] font-mono text-[10px] select-none">
      <button
        onClick={() => setExpanded(!expanded)}
        className="bg-black/90 backdrop-blur-xl border border-white/20 rounded-xl px-3 py-2 flex items-center gap-2 hover:border-cyan-400/50 transition"
      >
        <Shield size={12} className="text-cyan-400" />
        <span className="text-zinc-400">Security</span>
        {expanded ? <ChevronDown size={10} /> : <ChevronUp size={10} />}
      </button>

      {expanded && (
        <div className="mt-1 bg-black/95 backdrop-blur-xl border border-white/20 rounded-xl p-3 w-64 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <Lock size={10} /> Lockdown:
            </span>
            <span className={lockdownActive ? 'text-green-400' : 'text-red-400'}>
              {lockdownActive ? '✅ Active' : '❌ Off'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <Camera size={10} /> Camera:
            </span>
            <span className="text-cyan-400">{getCamIcon()} {getCamLabel()}</span>
          </div>
          {camLastEvent && (
            <div className="text-[9px] text-zinc-500 bg-white/5 rounded p-1.5 break-words">
              {camLastEvent}
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <Eye size={10} /> DevTools:
            </span>
            <span className={devtoolsOpen ? 'text-red-400' : 'text-green-400'}>
              {devtoolsOpen ? '⚠️ Open' : '✅ Closed'}
            </span>
          </div>
          <div className="text-[8px] text-zinc-600 pt-1 border-t border-white/10">
            Admins bypass all security. Log in as a non-admin to test.
          </div>
        </div>
      )}
    </div>
  );
}