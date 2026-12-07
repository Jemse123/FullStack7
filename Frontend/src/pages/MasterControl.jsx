import { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, AlertTriangle, ShieldAlert, Ban, Bell, Search, Send, Lock, Unlock,
  Eye, RefreshCw, X, Radio, Monitor, Smartphone, Tablet, Cpu, Clock,
  Power, Siren, Megaphone, Shield, Activity, Zap, Wifi,
} from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

// ---------- helpers ----------
function hash(s = '') { let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return Math.abs(h); }
function timeAgo(date) {
  if (!date) return 'â€”';
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 5) return 'now';
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  return Math.floor(s / 3600) + 'h';
}
function fmtUptime(s) {
  if (!s) return '0s';
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}
function chime(freq = 880, dur = 0.12, vol = 0.05) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = freq; g.gain.value = vol;
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch {}
}
function alertBeep() {
  chime(880, 0.12, 0.06);
  setTimeout(() => chime(660, 0.12, 0.06), 150);
  setTimeout(() => chime(880, 0.18, 0.06), 300);
}
function deviceIcon(d = {}) {
  const ua = (d.userAgent || '').toLowerCase();
  if (/ipad|tablet/.test(ua)) return Tablet;
  if (/mobile|android|iphone/.test(ua)) return Smartphone;
  return Monitor;
}
function deviceLabel(d = {}) {
  const ua = d.userAgent || '';
  if (/edg\//i.test(ua)) return 'Edge';
  if (/chrome/i.test(ua)) return 'Chrome';
  if (/firefox/i.test(ua)) return 'Firefox';
  if (/safari/i.test(ua)) return 'Safari';
  return d.platform || 'Unknown';
}

// ---------- atoms ----------
function StatPill({ icon: Icon, value, label, tone = 'cyan', live }) {
  const T = {
    cyan:  { bar: 'from-cyan-500/40',  text: 'text-cyan-400',  dot: 'bg-cyan-400'   },
    green: { bar: 'from-green-500/40', text: 'text-green-400', dot: 'bg-green-400'  },
    amber: { bar: 'from-amber-500/40', text: 'text-amber-400', dot: 'bg-amber-400'  },
    red:   { bar: 'from-red-500/40',   text: 'text-red-400',   dot: 'bg-red-400'    },
    purple:{ bar: 'from-purple-500/40',text: 'text-purple-400',dot: 'bg-purple-400' },
  }[tone];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="relative glass rounded-xl border border-white/10 overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${T.bar} via-transparent to-transparent`} />
      <div className="p-3 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-black/50 border border-white/10">
          <Icon size={18} className={T.text} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-white font-mono leading-none">{value ?? 'â€”'}</span>
            {live && (
              <span className="relative flex h-1.5 w-1.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${T.dot} opacity-75`} />
                <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${T.dot}`} />
              </span>
            )}
          </div>
          <div className="text-[9px] text-zinc-500 uppercase tracking-widest mt-1">{label}</div>
        </div>
      </div>
    </motion.div>
  );
}

function ThreatGauge({ value = 0 }) {
  const tone = value > 70 ? 'red' : value > 40 ? 'amber' : 'green';
  const T = {
    red:   { stroke: '#ef4444', glow: 'shadow-red-500/50',   label: 'CRITICAL', text: 'text-red-400' },
    amber: { stroke: '#f59e0b', glow: 'shadow-amber-500/50', label: 'ELEVATED', text: 'text-amber-400' },
    green: { stroke: '#22c55e', glow: 'shadow-green-500/50', label: 'NOMINAL',  text: 'text-green-400' },
  }[tone];
  const pct = Math.min(100, Math.max(0, value));
  const dash = (pct / 100) * 251; // 2Ï€r where r=40
  return (
    <div className="relative flex flex-col items-center">
      <svg width="120" height="120" viewBox="0 0 100 100" className={'-rotate-90 ' + T.glow}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <motion.circle cx="50" cy="50" r="40" fill="none" stroke={T.stroke} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={`${dash} 251`}
          initial={{ strokeDasharray: '0 251' }}
          animate={{ strokeDasharray: `${dash} 251` }}
          transition={{ duration: 1 }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div className={`text-2xl font-black font-mono ${T.text}`}>{pct}</div>
        <div className={`text-[8px] font-black tracking-widest ${T.text}`}>{T.label}</div>
      </div>
    </div>
  );
}

function Radar({ users }) {
  const dots = users.slice(0, 24).map((u, i) => {
    const h = hash(u._id);
    const angle = ((h * 137) % 360) * Math.PI / 180;
    const dist = 18 + (h % 28);
    return { x: 50 + Math.cos(angle) * dist, y: 50 + Math.sin(angle) * dist, key: u._id, blocked: u.blocked };
  });
  return (
    <div className="relative aspect-square rounded-2xl bg-black border border-cyan-500/20 overflow-hidden">
      <div className="absolute inset-0 opacity-[0.25]" style={{
        backgroundImage: 'radial-gradient(circle at center, transparent 0%, transparent 19%, rgba(6,182,212,0.5) 19.5%, transparent 20%), radial-gradient(circle at center, transparent 0%, transparent 39%, rgba(6,182,212,0.5) 39.5%, transparent 40%), radial-gradient(circle at center, transparent 0%, transparent 59%, rgba(6,182,212,0.5) 59.5%, transparent 60%), linear-gradient(rgba(6,182,212,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.4) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 100% 100%, 20% 20%, 20% 20%',
      }} />
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 origin-center"
        style={{ background: 'conic-gradient(from 0deg, transparent 0%, transparent 82%, rgba(6,182,212,0.35) 94%, rgba(6,182,212,0.9) 100%)' }} />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-full h-px bg-cyan-500/30" />
      </div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="h-full w-px bg-cyan-500/30" />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.8)]" />
      </div>
      {dots.map(d => (
        <motion.div key={d.key}
          initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}
          className={'absolute w-1.5 h-1.5 rounded-full ' + (d.blocked ? 'bg-red-500' : 'bg-green-400')}
          style={{ left: `${d.x}%`, top: `${d.y}%`, boxShadow: d.blocked ? '0 0 8px #ef4444' : '0 0 8px #22c55e' }} />
      ))}
      <div className="absolute top-2 left-2 text-[8px] font-mono text-cyan-500/70 uppercase tracking-widest">
        SYSTEM RADAR Â· LIVE
      </div>
      <div className="absolute bottom-2 right-2 text-[8px] font-mono text-cyan-500/70">
        {users.length} SIGNAL{users.length === 1 ? '' : 'S'}
      </div>
    </div>
  );
}

function UserRow({ user, onNotify, onBlock, onView }) {
  const Dev = deviceIcon(user.device);
  return (
    <motion.div layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
      className={'group relative flex items-center gap-3 p-2.5 rounded-lg border transition-all ' +
        (user.blocked ? 'bg-red-500/5 border-red-500/30' : 'bg-white/[0.02] border-white/5 hover:border-cyan-500/40 hover:bg-cyan-500/5')}>
      <div className="relative shrink-0">
        <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-white font-black text-sm">
          {user.avatar
            ? <img src={user.avatar} alt="" className="w-full h-full object-cover" />
            : (user.name || '?')[0].toUpperCase()}
        </div>
        {!user.blocked && (
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-zinc-950">
            <span className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-75" />
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-white truncate">{user.name}</span>
          {user.blocked && <span className="text-[7px] px-1 py-0.5 rounded bg-red-500 text-white font-black">BLOCKED</span>}
          <Dev size={10} className="text-zinc-500 shrink-0" />
          <span className="text-[9px] text-zinc-500 truncate">{deviceLabel(user.device)}</span>
        </div>
        <div className="text-[10px] text-zinc-500 truncate flex items-center gap-1">
          <span className="text-cyan-400 font-mono">{user.currentPage || '/'}</span>
          {user.lastReferrer && <>
            <span className="text-zinc-700">Â·</span>
            <span className="text-emerald-400">{user.lastReferrer}</span>
          </>}
          <span className="text-zinc-700">Â·</span>
          <span className="font-mono text-[9px]">{timeAgo(user.lastSeen)}</span>
        </div>
      </div>
      <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onNotify(user)} title="Notify"
          className="p-1.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300"><Bell size={11} /></button>
        <button onClick={() => onView(user)} title="Details"
          className="p-1.5 rounded-md bg-purple-500/20 hover:bg-purple-500/40 text-purple-300"><Eye size={11} /></button>
        <button onClick={() => onBlock(user)} title={user.blocked ? 'Unblock' : 'Block'}
          className={'p-1.5 rounded-md ' + (user.blocked
            ? 'bg-green-500/20 hover:bg-green-500/40 text-green-300'
            : 'bg-red-500/20 hover:bg-red-500/40 text-red-300')}>
          {user.blocked ? <Unlock size={11} /> : <Lock size={11} />}
        </button>
      </div>
    </motion.div>
  );
}

function AlertRow({ e, onClick }) {
  const S = {
    critical: 'border-red-500/60 bg-red-500/10 text-red-400',
    high:     'border-orange-500/60 bg-orange-500/10 text-orange-400',
    medium:   'border-yellow-500/60 bg-yellow-500/10 text-yellow-400',
    low:      'border-green-500/60 bg-green-500/10 text-green-400',
  }[e.severity] || 'border-zinc-500/60 bg-zinc-500/10 text-zinc-400';
  return (
    <motion.div layout onClick={onClick}
      className={'relative cursor-pointer rounded-lg p-2.5 border-l-4 ' + S + ' hover:brightness-125 transition-all'}>
      <div className="flex items-center gap-2">
        <ShieldAlert size={12} className={S.split(' ').pop()} />
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-bold text-white truncate">{e.user?.name || 'Guest Visitor'}</div>
          <div className="text-[9px] text-zinc-400 truncate">{e.reason || e.type} Â· {timeAgo(e.createdAt)}</div>
        </div>
        <span className={'text-[8px] px-1.5 py-0.5 rounded font-black uppercase ' +
          (e.status === 'new' ? 'bg-red-500 text-white animate-pulse' :
           e.status === 'acknowledged' ? 'bg-yellow-500 text-black' : 'bg-green-500 text-black')}>
          {e.status}
        </span>
      </div>
    </motion.div>
  );
}

function Terminal({ events }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [events.length]);
  return (
    <div ref={ref} className="font-mono text-[10px] leading-relaxed space-y-0.5 max-h-56 overflow-y-auto pr-2">
      {events.length === 0 && <div className="text-zinc-600">// awaiting events</div>}
      {events.map((e, i) => (
        <div key={i} className="flex gap-2 py-0.5 border-b border-white/5">
          <span className="text-cyan-500 shrink-0">{new Date(e.t || e.ts || Date.now()).toLocaleTimeString('en-GB', { hour12: false })}</span>
          <span className="text-zinc-600 shrink-0">â–¸</span>
          <span className={
            e.type === 'alert' ? 'text-red-400' :
            e.type === 'broadcast' ? 'text-amber-400' :
            e.type === 'lockdown' ? 'text-purple-400' :
            e.type === 'block' ? 'text-red-300' :
            'text-zinc-300'
          }>{e.text}</span>
        </div>
      ))}
    </div>
  );
}

function OverrideButton({ icon: Icon, label, sub, tone = 'red', onClick, armed }) {
  const T = {
    red:    { base: 'border-red-500/40 bg-red-500/5 hover:bg-red-500/15 text-red-400', glow: 'shadow-red-500/30' },
    amber:  { base: 'border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/15 text-amber-400', glow: 'shadow-amber-500/30' },
    purple: { base: 'border-purple-500/40 bg-purple-500/5 hover:bg-purple-500/15 text-purple-400', glow: 'shadow-purple-500/30' },
    green:  { base: 'border-green-500/40 bg-green-500/5 hover:bg-green-500/15 text-green-400', glow: 'shadow-green-500/30' },
  }[tone];
  return (
    <button onClick={onClick}
      className={'group relative w-full flex items-center gap-2 p-2.5 rounded-lg border transition-all text-left ' + T.base + ' ' + (armed ? 'shadow-lg ' + T.glow + ' animate-pulse' : '')}>
      <Icon size={16} className="shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-black uppercase tracking-wider leading-none">{label}</div>
        {sub && <div className="text-[8px] text-zinc-500 mt-0.5 font-normal normal-case tracking-normal">{sub}</div>}
      </div>
    </button>
  );
}

// ---------- modals ----------
function NotifyModal({ user, onClose, onSend }) {
  const [title, setTitle] = useState('Message from admin');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const send = async () => {
    if (!title.trim()) return;
    setSending(true);
    try { await onSend(user._id, { title: title.trim(), body: body.trim() }); onClose(); }
    finally { setSending(false); }
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[600] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className="glass rounded-2xl p-5 max-w-md w-full border border-cyan-500/30">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-sm font-black text-white">Send Notification</div>
            <div className="text-[10px] text-zinc-500">to {user.name}</div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={18} /></button>
        </div>
        <input value={title} onChange={e => setTitle(e.target.value)}
          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white mb-2 focus:border-cyan-500/50 outline-none" />
        <textarea value={body} onChange={e => setBody(e.target.value)} rows={3}
          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white mb-3 focus:border-cyan-500/50 outline-none resize-none" />
        <div className="flex gap-2">
          <button onClick={send} disabled={sending || !title.trim()}
            className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-black py-2 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
            <Send size={14} /> {sending ? 'Sendingâ€¦' : 'Send'}
          </button>
          <button onClick={onClose} className="px-4 py-2 text-zinc-400 hover:text-white text-sm">Cancel</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function BroadcastModal({ onClose, onSend }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [level, setLevel] = useState('info');
  const [sending, setSending] = useState(false);
  const send = async () => {
    if (!title.trim()) return;
    setSending(true);
    try { await onSend({ title: title.trim(), body: body.trim(), level }); onClose(); }
    finally { setSending(false); }
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[600] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className="glass rounded-2xl p-5 max-w-md w-full border border-amber-500/30">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-sm font-black text-white flex items-center gap-2">
              <Megaphone size={16} className="text-amber-400" /> Broadcast to ALL
            </div>
            <div className="text-[10px] text-zinc-500">every online user sees this</div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="flex gap-1.5 mb-2">
          {['info', 'warn', 'critical'].map(l => (
            <button key={l} onClick={() => setLevel(l)}
              className={'flex-1 text-[10px] font-black uppercase py-1.5 rounded border transition-all ' +
                (level === l
                  ? l === 'critical' ? 'bg-red-500 text-white border-red-500'
                    : l === 'warn' ? 'bg-amber-500 text-black border-amber-500'
                    : 'bg-cyan-500 text-black border-cyan-500'
                  : 'bg-black/30 border-white/10 text-zinc-400')}>
              {l}
            </button>
          ))}
        </div>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Headline"
          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white mb-2 focus:border-amber-500/50 outline-none" />
        <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Detailsâ€¦" rows={3}
          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white mb-3 focus:border-amber-500/50 outline-none resize-none" />
        <div className="flex gap-2">
          <button onClick={send} disabled={sending || !title.trim()}
            className="flex-1 bg-amber-500 hover:bg-amber-400 text-black font-black py-2 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
            <Megaphone size={14} /> {sending ? 'Broadcastingâ€¦' : 'Broadcast'}
          </button>
          <button onClick={onClose} className="px-4 py-2 text-zinc-400 hover:text-white text-sm">Cancel</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ConfirmModal({ title, message, confirmLabel = 'Confirm', tone = 'red', onConfirm, onClose }) {
  const T = tone === 'red' ? 'bg-red-500 hover:bg-red-400 text-white' :
    tone === 'amber' ? 'bg-amber-500 hover:bg-amber-400 text-black' :
    'bg-purple-500 hover:bg-purple-400 text-white';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[700] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}
        onClick={e => e.stopPropagation()}
        className="glass rounded-2xl p-5 max-w-sm w-full border border-white/20">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle size={22} className="text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-black text-white">{title}</div>
            <div className="text-[11px] text-zinc-400 mt-1">{message}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { onConfirm(); onClose(); }}
            className={'flex-1 font-black py-2 rounded-lg ' + T}>{confirmLabel}</button>
          <button onClick={onClose} className="px-4 py-2 text-zinc-400 hover:text-white text-sm">Cancel</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function UserDetailModal({ user, onClose, onBlock, onNotify }) {
  if (!user) return null;
  const d = user.device || {};
  const Dev = deviceIcon(d);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[600] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
        className="glass rounded-2xl p-6 max-w-lg w-full border border-cyan-500/30">
        <div className="flex items-start gap-4 mb-4">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-white font-black text-2xl">
            {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" />
              : (user.name || '?')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-lg font-black text-white truncate">{user.name}</div>
            <div className="text-xs text-zinc-400 truncate">{user.email}</div>
            <div className="text-[10px] text-zinc-500 mt-1 uppercase">
              {user.plan || 'free'} Â· {user.blocked ? 'BLOCKED' : 'ONLINE'}
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {[
            ['Page', user.currentPage || '/'],
            ['Referrer', user.lastReferrer || 'direct'],
            ['Last seen', timeAgo(user.lastSeen) + ' ago'],
            ['Session', user.blocked ? 'blocked' : 'live'],
          ].map(([k, v]) => (
            <div key={k} className="bg-black/40 rounded-lg p-2">
              <div className="text-[9px] text-zinc-500 uppercase">{k}</div>
              <div className="text-xs text-white truncate">{v}</div>
            </div>
          ))}
        </div>
        <WelfareStatus userId={user._id} />
        <div className="bg-black/40 rounded-lg p-3 mb-3">
          <div className="text-[10px] text-zinc-500 uppercase mb-2 flex items-center gap-1">
            <Dev size={11} /> Device
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div><span className="text-zinc-500">Browser:</span> <span className="text-white">{deviceLabel(d)}</span></div>
            <div><span className="text-zinc-500">Platform:</span> <span className="text-white">{d.platform || 'â€”'}</span></div>
            <div><span className="text-zinc-500">Screen:</span> <span className="text-white font-mono">{d.screen || 'â€”'}</span></div>
            <div><span className="text-zinc-500">Cores:</span> <span className="text-white font-mono">{d.cores || 'â€”'}</span></div>
            <div><span className="text-zinc-500">Memory:</span> <span className="text-white font-mono">{d.memory || 'â€”'}</span></div>
            <div><span className="text-zinc-500">TZ:</span> <span className="text-white truncate">{d.timezone || 'â€”'}</span></div>
          </div>
          <div className="text-[9px] text-zinc-600 mt-2 break-all font-mono">{d.userAgent || 'no UA recorded'}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { onNotify(user); onClose(); }}
            className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 rounded-lg flex items-center justify-center gap-2">
            <Bell size={14} /> Notify
          </button>
          <button onClick={() => { onBlock(user); onClose(); }}
            className={'flex-1 font-bold py-2 rounded-lg flex items-center justify-center gap-2 ' +
              (user.blocked ? 'bg-green-500 hover:bg-green-400 text-black'
                : 'bg-red-500 hover:bg-red-400 text-white')}>
            {user.blocked ? <Unlock size={14} /> : <Lock size={14} />}
            {user.blocked ? 'Unblock' : 'Block'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---------- main ----------
function DebugPanel() {
  const [state, setState] = useState({
    status: 'idle', data: null, count: 0, error: null,
    lastCheck: null, pingStatus: null,
  });
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const checkOnline = async () => {
    setLoading(true);
    try {
      const r = await api.get('/presence/online');
      setState(s => ({
        ...s, status: 'ok',
        data: r.data,
        count: Array.isArray(r.data) ? r.data.length : 0,
        error: null, lastCheck: new Date(),
      }));
    } catch (e) {
      console.error('Presence API Error:', e);
      setState(s => ({
        ...s, status: 'error',
        error: (e.response?.status || 'network') + ' Â· ' + (e.response?.data?.message || e.message),
        lastCheck: new Date(),
      }));
    } finally {
      setLoading(false);
    }
  };

  const forcePing = async () => {
    try {
      const r = await api.post('/presence/ping', {
        page: '/master',
        device: { userAgent: navigator.userAgent },
      });
      setState(s => ({ ...s, pingStatus: r.data }));
      await checkOnline();
    } catch (e) {
      setState(s => ({
        ...s,
        pingStatus: { error: (e.response?.status || 'net') + ' Â· ' + (e.response?.data?.message || e.message) },
      }));
    }
  };

  useEffect(() => {
    checkOnline();
    const iv = setInterval(checkOnline, 5000);
    return () => clearInterval(iv);
  }, []);

  const tone = state.status === 'ok'
    ? (state.count > 0 ? 'green' : 'amber')
    : 'red';

  const T = {
    green: { pill: 'bg-green-500/20 border-green-500 text-green-300', dot: '#22c55e' },
    amber: { pill: 'bg-amber-500/20 border-amber-500 text-amber-300', dot: '#f59e0b' },
    red:   { pill: 'bg-red-500/20 border-red-500 text-red-300',       dot: '#ef4444' },
  }[tone];

  return (
    <div className="fixed bottom-4 right-4 z-[900] font-mono">
      {!expanded && (
        <button onClick={() => setExpanded(true)}
          className={`flex items-center gap-2 px-3 py-2 rounded-full border text-xs shadow-xl ${T.pill}`}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: T.dot }} />
          DBG Â· {state.status === 'ok' ? state.count + ' online' : state.status}
        </button>
      )}
      {expanded && (
        <div className="w-[420px] bg-zinc-950 border border-white/20 rounded-xl shadow-2xl p-3 text-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <span className="font-black text-white">ðŸ”¬ DEBUG PANEL</span>
            <button onClick={() => setExpanded(false)} className="text-zinc-500 hover:text-white">âœ•</button>
          </div>

          <div className="space-y-1 mb-3">
            <div className="flex justify-between">
              <span className="text-zinc-500">GET /presence/online</span>
              <span className={state.status === 'ok' ? 'text-green-400' : 'text-red-400'}>
                {state.status} Â· {state.count}
              </span>
            </div>
            {state.error && <div className="text-red-400 break-all">âš  {state.error}</div>}
            {state.lastCheck && <div className="text-zinc-600">checked {state.lastCheck.toLocaleTimeString()}</div>}
            {state.pingStatus && (
              <div className={state.pingStatus.error ? 'text-red-400' : 'text-green-400'}>
                POST /presence/ping â†’ {JSON.stringify(state.pingStatus)}
              </div>
            )}
          </div>

          {state.data && Array.isArray(state.data) && state.data.length > 0 && (
            <div className="max-h-40 overflow-y-auto bg-black/60 rounded p-2 mb-2 border border-white/10">
              {state.data.map(u => (
                <div key={u._id} className="text-zinc-300 py-0.5 truncate">
                  <span className="text-cyan-400">â—</span> {u.name} Â· {u.currentPage || '/'} Â· {u.blocked ? 'ðŸš«' : 'âœ“'}
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={checkOnline}
              className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1.5 rounded">
              âŸ³ Refresh
            </button>
            <button onClick={forcePing}
              className="flex-1 bg-purple-500 hover:bg-purple-400 text-white font-bold py-1.5 rounded">
              âš¡ Force Ping
            </button>
          </div>

          <div className="mt-2 text-[10px] text-zinc-600 leading-tight">
            Force Ping sends your current session as "online". If count goes 0â†’1 after clicking it, backend is healthy and the real user just needs to load their page.
          </div>
        </div>
      )}
    </div>
  );
}
function WelfareStatus({ userId }) {
  const [s, setS] = useState(null);
  useEffect(() => {
    const load = async () => {
      try { const { data } = await api.get('/welfare/status/' + userId); setS(data); } catch {}
    };
    load();
    const iv = setInterval(load, 3000);
    return () => clearInterval(iv);
  }, [userId]);
  if (!s) return null;

  const pending = s.pending;
  const onCd = s.cooldownMs > 0 && !pending;
  const recent = (s.history || []).slice(0, 4);

  return (
    <div className="bg-black/40 rounded-lg p-2 mt-2 border border-white/10">
      <div className="text-[9px] text-zinc-500 uppercase mb-1.5">Check-in status</div>
      {pending ? (
        <div className="text-[11px] text-amber-400 mb-1.5">
          â³ Pending â€” sent {Math.floor((Date.now() - new Date(pending.sentAt).getTime()) / 1000)}s ago
        </div>
      ) : onCd ? (
        <div className="text-[11px] text-zinc-400 mb-1.5">
          ðŸ•’ Cooldown: {Math.ceil(s.cooldownMs / 1000)}s
        </div>
      ) : (
        <div className="text-[11px] text-green-400 mb-1.5">âœ“ Ready to send</div>
      )}
      {recent.length > 0 && (
        <div className="space-y-0.5">
          {recent.map((h, i) => (
            <div key={i} className="flex justify-between text-[9px] text-zinc-500">
              <span className={
                h.type === 'allowed' ? 'text-green-400' :
                h.type === 'dismissed' ? 'text-zinc-400' :
                h.type === 'expired' ? 'text-zinc-600' :
                'text-cyan-400'
              }>{h.type}</span>
              <span>{new Date(h.respondedAt || h.sentAt).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export default function MasterControl() {
  const [users, setUsers] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [serverActivity, setServerActivity] = useState([]);
  const [search, setSearch] = useState('');
  const [clock, setClock] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [sound, setSound] = useState(true);
  const [lastAlertId, setLastAlertId] = useState(null);

  const [notifyTarget, setNotifyTarget] = useState(null);
  const [detailUser, setDetailUser] = useState(null);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const loadAll = async () => {
    setRefreshing(true);
    try {
      const [a, b, c, d] = await Promise.allSettled([
        api.get('/presence/online'),
        api.get('/emergency'),
        api.get('/master/metrics'),
        api.get('/master/activity'),
      ]);
      if (a.status === 'fulfilled') setUsers(a.value.data);
      if (b.status === 'fulfilled') {
        const list = b.value.data;
        setEmergencies(list);
        // detect new critical alert -> beep
        const newest = list.find(e => e.status === 'new' && e.severity === 'critical');
        if (newest && newest._id !== lastAlertId) {
          if (sound && lastAlertId !== null) alertBeep();
          setLastAlertId(newest._id);
        }
      }
      if (c.status === 'fulfilled') setMetrics(c.value.data);
      if (d.status === 'fulfilled') setServerActivity(d.value.data);
    } finally { setRefreshing(false); }
  };

  useEffect(() => {
    loadAll();
    const iv1 = setInterval(loadAll, 8000);
    const iv2 = setInterval(() => setClock(new Date()), 1000);
    return () => { clearInterval(iv1); clearInterval(iv2); };
  }, [sound, lastAlertId]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(u =>
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.currentPage || '').toLowerCase().includes(q) ||
      (u.lastReferrer || '').toLowerCase().includes(q));
  }, [users, search]);

  // synthesize live activity from current state + server log
  const activity = useMemo(() => {
    const events = [...serverActivity];
    users.slice(0, 5).forEach(u => {
      events.push({ t: u.lastSeen, type: 'presence', text: `${u.name} @ ${u.currentPage || '/'}` });
    });
    emergencies.slice(0, 5).forEach(e => {
      events.push({ t: e.createdAt, type: 'alert', text: `${e.severity.toUpperCase()} Â· ${e.user?.name || 'GUEST'} Â· ${e.reason || e.type}` });
    });
    return events
      .filter(e => e.t)
      .sort((a, b) => new Date(b.t) - new Date(a.t))
      .slice(0, 40);
  }, [serverActivity, users, emergencies]);

  const onlineCount = users.length;
  const blockedCount = users.filter(u => u.blocked).length;
  const newAlerts = emergencies.filter(e => e.status === 'new').length;
  const criticalCount = emergencies.filter(e => e.severity === 'critical' && e.status !== 'resolved').length;
  const threat = metrics?.threat ?? Math.min(100, newAlerts * 8 + criticalCount * 20 + blockedCount * 2);
  const lockdown = metrics?.lockdown || false;

  const handleNotify = async (id, payload) => {
    await api.post('/presence/notify/' + id, payload);
    if (sound) chime(880, 0.12, 0.05);
  };
  const handleBlock = async (u) => {
    const reason = u.blocked ? '' : prompt('Reason for blocking ' + u.name + '?');
    if (!u.blocked && !reason) return;
    await api.patch('/presence/block/' + u._id, { blocked: !u.blocked, reason });
    loadAll();
  };
  const sendBroadcast = async (payload) => {
    await api.post('/master/broadcast', payload);
    if (sound) chime(660, 0.18, 0.06);
    loadAll();
  };
  const toggleLockdown = () => {
    setConfirmAction({
      title: lockdown ? 'Lift lockdown?' : 'Activate lockdown?',
      message: lockdown
        ? 'All users will regain access immediately.'
        : 'All non-admin users will be blocked from every protected page until you lift it.',
      confirmLabel: lockdown ? 'Lift Lockdown' : 'Engage Lockdown',
      tone: lockdown ? 'green' : 'red',
      onConfirm: async () => {
        await api.post('/master/lockdown', { enabled: !lockdown, reason: lockdown ? '' : 'Admin activation' });
        loadAll();
      },
    });
  };
  const testSiren = () => {
    if (!sound) { alert('Sound is muted. Enable it first.'); return; }
    alertBeep();
    setTimeout(alertBeep, 500);
  };
  const purgeAlerts = () => {
    setConfirmAction({
      title: 'Delete all alerts?',
      message: `This will permanently remove all ${emergencies.length} emergency records. Cannot be undone.`,
      confirmLabel: 'Delete All',
      tone: 'red',
      onConfirm: async () => {
        await Promise.all(emergencies.map(e => api.delete('/emergency/' + e._id).catch(() => {})));
        loadAll();
      },
    });
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* ambient backgrounds */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage: 'linear-gradient(#06b6d4 1px, transparent 1px), linear-gradient(90deg, #06b6d4 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
      <div className="fixed top-0 left-1/3 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-500/8 rounded-full blur-3xl pointer-events-none" />
      {/* scan line */}
      <motion.div animate={{ y: ['0vh', '100vh'] }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        className="fixed left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none z-10" />

      <div className="relative max-w-[1800px] mx-auto p-3 md:p-5">
        {/* HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 shadow-lg shadow-cyan-500/40">
                <Radio size={24} className="text-white" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
              </span>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tighter bg-gradient-to-r from-cyan-300 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                MASTERÂ·CONTROL
              </h1>
              <div className="text-[9px] text-zinc-500 uppercase tracking-[0.4em] font-bold">
                Command Center Â· v2 Â· Live
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {lockdown && (
              <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                className="px-3 py-1.5 rounded-lg bg-red-500/30 border border-red-500 text-red-300 text-xs font-black uppercase flex items-center gap-1">
                <Shield size={12} /> LOCKDOWN
              </motion.div>
            )}
            <div className="glass rounded-lg px-3 py-1.5 border border-white/10">
              <div className="text-[8px] text-zinc-500 uppercase tracking-widest">Local</div>
              <div className="text-xs font-mono font-bold text-white">{clock.toLocaleTimeString('en-GB', { hour12: false })}</div>
            </div>
            <button onClick={() => setSound(s => !s)}
              className={'glass rounded-lg px-2.5 py-1.5 border text-xs font-bold flex items-center gap-1 ' +
                (sound ? 'border-cyan-500/40 text-cyan-400' : 'border-white/10 text-zinc-500')}>
              {sound ? 'ðŸ”Š' : 'ðŸ”‡'} {sound ? 'AUDIO' : 'MUTED'}
            </button>
            <button onClick={loadAll} disabled={refreshing}
              className="glass rounded-lg px-3 py-1.5 border border-cyan-500/30 hover:border-cyan-500/60 text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> REFRESH
            </button>
          </div>
        </div>

        {/* STAT STRIP */}
        {/* ═══ LOCKDOWN CONTROLS ═══ */}
          <div className={elative mb-8 p-6 rounded-3xl border transition-all duration-500 overflow-hidden }>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
              <div>
                <h3 className="text-xl font-black flex items-center gap-2">
                  <ShieldAlert className={lockdown ? 'text-red-500 animate-pulse' : 'text-zinc-500'} /> 
                  <span className={lockdown ? 'text-red-400' : 'text-white'}>SITE ACCESS CONTROL</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  {lockdown ? "🚨 LOCKDOWN ACTIVE. Public users are redirected to sign in after 5 seconds." : "System secure. Public access is currently allowed."}
                </p>
              </div>
              <button onClick={toggleLockdown} disabled={lockdownBusy} className={px-6 py-3 rounded-xl font-black transition-all }>
                {lockdown ? 'DISENGAGE LOCKDOWN' : 'ENGAGE LOCKDOWN'}
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 relative z-10">
               <div className="flex flex-col sm:flex-row gap-2">
                  <input className="input flex-1 bg-black/50" placeholder="Guest Email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} />
                  <select className="input w-32 bg-black/50" value={guestHours} onChange={e => setGuestHours(e.target.value)}>
                    <option value={1}>1 Hour</option>
                    <option value={24}>24 Hours</option>
                    <option value={72}>3 Days</option>
                  </select>
                  <button onClick={generateGuestPass} className="bg-cyan-500 text-black px-6 rounded-xl font-bold">Generate</button>
               </div>
               {guestLink && <div className="mt-2 text-xs text-cyan-300 break-all bg-cyan-950/50 p-2 rounded">{guestLink}</div>}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <StatPill icon={Users} value={onlineCount} label="Online" tone="green" live />
          <StatPill icon={AlertTriangle} value={newAlerts} label="New alerts" tone="amber" live={newAlerts > 0} />
          <StatPill icon={ShieldAlert} value={criticalCount} label="Critical" tone="red" live={criticalCount > 0} />
          <StatPill icon={Ban} value={blockedCount} label="Blocked" tone="purple" />
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* LEFT COLUMN (2/3) */}
          <div className="lg:col-span-2 space-y-4">
            {/* RADAR + THREAT */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Radar users={users} />
              </div>
              <div className="glass rounded-2xl border border-white/10 p-3 flex flex-col items-center justify-between">
                <div className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Threat Level</div>
                <ThreatGauge value={threat} />
                <div className="w-full text-center">
                  <div className="text-[8px] text-zinc-600 uppercase">Uptime</div>
                  <div className="text-xs font-mono font-bold text-cyan-400">{fmtUptime(metrics?.uptime || 0)}</div>
                </div>
              </div>
            </div>

            {/* USERS */}
            <div className="glass rounded-2xl border border-white/10 overflow-hidden">
              <div className="p-3 border-b border-white/10 flex items-center gap-2 flex-wrap">
                <Activity size={14} className="text-green-400" />
                <h2 className="text-xs font-black uppercase tracking-wider">Live Users</h2>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400 font-bold border border-green-500/30">
                  {filteredUsers.length}
                </span>
                <div className="flex-1" />
                <div className="relative">
                  <Search size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="searchâ€¦"
                    className="bg-black/50 border border-white/10 rounded-lg pl-7 pr-2 py-1 text-[11px] text-white w-48 focus:border-cyan-500/50 outline-none" />
                </div>
              </div>
              <div className="p-2 space-y-1 max-h-[420px] overflow-y-auto">
                <AnimatePresence mode="popLayout">
                  {filteredUsers.length === 0
                    ? <div className="text-center py-10 text-zinc-600 text-xs">No users online</div>
                    : filteredUsers.map(u => (
                      <UserRow key={u._id} user={u} onNotify={setNotifyTarget}
                        onView={setDetailUser} onBlock={handleBlock} />
                    ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (1/3) */}
          <div className="space-y-4">
            {/* OVERRIDES */}
            <div className="glass rounded-2xl border border-white/10 overflow-hidden">
              <div className="p-3 border-b border-white/10 flex items-center gap-2">
                <Zap size={14} className="text-red-400" />
                <h2 className="text-xs font-black uppercase tracking-wider">Overrides</h2>
              </div>
              <div className="p-2 space-y-1.5">
                <OverrideButton icon={Siren} label="Siren Test" sub="audio test Â· not punishment"
                  tone="red" onClick={testSiren} />
                <OverrideButton icon={Megaphone} label="Broadcast All" sub="message every user"
                  tone="amber" onClick={() => setBroadcastOpen(true)} />
                <OverrideButton icon={Shield} label={lockdown ? 'Lift Lockdown' : 'Engage Lockdown'}
                  sub={lockdown ? 'restore access' : 'block non-admin access'}
                  tone={lockdown ? 'green' : 'purple'} onClick={toggleLockdown} armed={lockdown} />
                <OverrideButton icon={Power} label="Purge Alerts"
                  sub={`delete all ${emergencies.length} records`}
                  tone="red" onClick={purgeAlerts} />
              </div>
            </div>

            {/* ALERTS */}
            <div className="glass rounded-2xl border border-white/10 overflow-hidden">
              <div className="p-3 border-b border-white/10 flex items-center gap-2">
                <ShieldAlert size={14} className="text-red-400" />
                <h2 className="text-xs font-black uppercase tracking-wider">Alerts</h2>
                {newAlerts > 0 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-500 text-white font-black animate-pulse">
                    {newAlerts} NEW
                  </span>
                )}
              </div>
              <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
                <AnimatePresence mode="popLayout">
                  {emergencies.length === 0
                    ? <div className="text-center py-8 text-zinc-600 text-xs">No alerts</div>
                    : emergencies.slice(0, 20).map(e => (
                      <AlertRow key={e._id} e={e}
                        onClick={() => window.open('/admin?alert=' + e._id, '_blank')} />
                    ))}
                </AnimatePresence>
              </div>
            </div>

            {/* ACTIVITY TERMINAL */}
            <div className="glass rounded-2xl border border-white/10 overflow-hidden">
              <div className="p-3 border-b border-white/10 flex items-center gap-2">
                <Cpu size={14} className="text-cyan-400" />
                <h2 className="text-xs font-black uppercase tracking-wider">Live Terminal</h2>
                <span className="relative flex h-1.5 w-1.5 ml-auto">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500" />
                </span>
              </div>
              <div className="p-2 bg-black/50">
                <Terminal events={activity} />
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER TICKER */}
        <div className="mt-4 glass rounded-lg border border-white/10 px-3 py-1.5 overflow-hidden">
          <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-500">
            <span className="flex items-center gap-1 text-green-400">
              <span className="w-1 h-1 rounded-full bg-green-500 animate-pulse" />
              LIVE
            </span>
            <span>poll 8s</span>
            <span className="text-zinc-700">Â·</span>
            <span>MEM {(metrics?.memory?.rss ? (metrics.memory.rss / 1048576).toFixed(0) + 'MB' : 'â€”')}</span>
            <span className="text-zinc-700">Â·</span>
            <span>NODE {metrics?.node || 'â€”'}</span>
            <div className="flex-1 overflow-hidden whitespace-nowrap">
              <motion.div animate={{ x: [0, -1000] }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                className="inline-block pl-4">
                {activity.slice(0, 8).map((e, i) => (
                  <span key={i} className="mr-8 text-zinc-600">
                    â–¸ {new Date(e.t).toLocaleTimeString('en-GB', { hour12: false })} {e.text}
                  </span>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* MODALS */}
      <DebugPanel />

      <AnimatePresence>
        {detailUser && <UserDetailModal user={detailUser} onClose={() => setDetailUser(null)}
          onBlock={handleBlock} onNotify={setNotifyTarget} />}
        {notifyTarget && <NotifyModal user={notifyTarget} onClose={() => setNotifyTarget(null)}
          onSend={handleNotify} />}
        {broadcastOpen && <BroadcastModal onClose={() => setBroadcastOpen(false)}
          onSend={sendBroadcast} />}
        {confirmAction && <ConfirmModal {...confirmAction} onClose={() => setConfirmAction(null)} />}
      </AnimatePresence>
    </div>
  );
}

