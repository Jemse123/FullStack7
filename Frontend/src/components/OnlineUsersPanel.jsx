import { useEffect, useState } from 'react';
import api from '../lib/api';

const chime = () => {
  // normal-volume notification — NOT punishment
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = 660;
  g.gain.value = 0.05;        // quiet — audible but not startling
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.15);
};

export default function OnlineUsersPanel() {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState({ title: '', body: '' });

  const load = async () => {
    try {
      const { data } = await api.get('/presence/online');
      setUsers(data);
    } catch {}
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 15_000);
    return () => clearInterval(iv);
  }, []);

  const sendNotice = async () => {
    if (!selected || !msg.title.trim()) return;
    await api.post(`/presence/notify/${selected._id}`, msg);
    chime();
    setMsg({ title: '', body: '' });
    setSelected(null);
  };

  const toggleBlock = async (u) => {
    const reason = u.blocked ? '' : prompt('Reason for block?') || '';
    if (!u.blocked && !reason) return;
    await api.patch(`/presence/block/${u._id}`, { blocked: !u.blocked, reason });
    load();
  };

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="font-black text-white mb-3">
        🟢 Online now ({users.length})
      </h3>

      {users.length === 0 && <div className="text-xs text-zinc-500">Nobody online.</div>}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {users.map(u => (
          <div key={u._id} className={`bg-black/40 rounded-lg p-2 flex items-center gap-2 ${u.blocked ? 'border border-red-500/40' : ''}`}>
            <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-700 shrink-0">
              {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> :
                <div className="w-full h-full flex items-center justify-center text-xs font-bold">{(u.name || '?')[0]}</div>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-white truncate">{u.name}</div>
              <div className="text-[10px] text-zinc-500 truncate">
                on <span className="text-cyan-400 font-mono">{u.currentPage || '/'}</span>
                {u.lastReferrer && <> · from <span className="text-emerald-400">{u.lastReferrer}</span></>}
              </div>
            </div>
            <button
              onClick={() => setSelected(u)}
              className="text-[10px] px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 font-bold"
            >Notify</button>
            <button
              onClick={() => toggleBlock(u)}
              className={`text-[10px] px-2 py-1 rounded font-bold ${
                u.blocked
                  ? 'bg-green-500/20 hover:bg-green-500/40 text-green-300'
                  : 'bg-red-500/20 hover:bg-red-500/40 text-red-300'}`}
            >{u.blocked ? 'Unblock' : 'Block'}</button>
          </div>
        ))}
      </div>

      {selected && (
        <div className="mt-3 bg-black/60 rounded-lg p-3 border border-cyan-500/30">
          <div className="text-xs text-zinc-400 mb-1">Send to <b className="text-white">{selected.name}</b></div>
          <input
            className="w-full bg-zinc-900 rounded px-2 py-1 text-xs text-white mb-1"
            placeholder="Title" value={msg.title}
            onChange={e => setMsg(m => ({ ...m, title: e.target.value }))}
          />
          <textarea
            className="w-full bg-zinc-900 rounded px-2 py-1 text-xs text-white mb-2" rows={2}
            placeholder="Message" value={msg.body}
            onChange={e => setMsg(m => ({ ...m, body: e.target.value }))}
          />
          <div className="flex gap-2">
            <button onClick={sendNotice} className="text-xs bg-cyan-500 text-black px-3 py-1 rounded font-bold">Send</button>
            <button onClick={() => setSelected(null)} className="text-xs text-zinc-400 px-2">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}