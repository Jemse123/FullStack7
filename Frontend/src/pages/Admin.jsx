import { useState, useEffect, useRef } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { 
  Users, Activity, CreditCard, Settings, Globe, ShieldAlert, 
  Key, Trash2, Eye, CheckCircle, XCircle, Clock, Zap, 
  BarChart3, Film, Plus, X, FileText, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TABS = [
  { key: 'overview',    label: 'Overview',    icon: Activity,    color: 'from-cyan-400 to-blue-500' },
  { key: 'users',       label: 'Users',       icon: Users,       color: 'from-emerald-400 to-teal-500' },
  { key: 'payments',    label: 'Payments',    icon: CreditCard,  color: 'from-yellow-400 to-orange-500' },
  { key: 'premium-settings', label: 'Payment Settings', icon: Settings, color: 'from-teal-400 to-emerald-500' },
  { key: 'social-nexus', label: 'Social Nexus', icon: Globe, color: 'from-blue-400 to-indigo-500' },
  { key: 'emergency',   label: 'Emergency',   icon: ShieldAlert, color: 'from-red-500 to-pink-500' },
];

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const [s, u, p] = await Promise.all([
        api.get('/masterstats'),
        api.get('/admin/users'),
        api.get('/admin/payments')
      ]);
      setStats(s.data);
      setUsers(u.data);
      setPayments(p.data);
    } catch (e) {
      console.error(e);
    }
  };

  const updateUserStatus = async (id, status) => {
    await api.patch(`/admin/users/${id}/status`, { status });
    load(); toast.success(`User ${status}`);
  };

  const updatePaymentStatus = async (id, status) => {
    await api.patch(`/admin/payments/${id}/status`, { status });
    load(); toast.success(`Payment ${status}`);
  };

  return (
    <div className="min-h-screen bg-[#05050a] p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
            ADMIN CENTER
          </h1>
          <button onClick={load} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 border border-white/10 transition">
            Refresh Data
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto gap-2 pb-2 no-scrollbar">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${
                tab === t.key 
                  ? `bg-gradient-to-r ${t.color} text-black shadow-lg` 
                  : 'bg-white/5 text-zinc-400 hover:text-white border border-white/10'
              }`}
            >
              <t.icon size={16} />
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="glass rounded-2xl p-6 border border-white/10">
          
          {tab === 'overview' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Users" value={stats.users} icon={Users} color="from-cyan-400 to-blue-500" />
              <StatCard label="Pending IDs" value={stats.pendingUsers} icon={Clock} color="from-yellow-400 to-amber-500" />
              <StatCard label="Pending Payments" value={stats.pendingPayments} icon={CreditCard} color="from-orange-400 to-red-500" />
              <StatCard label="Capabilities" value={stats.capabilities} icon={Zap} color="from-purple-500 to-pink-500" />
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-3">
              <h2 className="text-xl font-black text-white mb-4">User Management</h2>
              {users.map(u => (
                <div key={u._id} className="bg-white/5 p-4 rounded-xl flex items-center gap-4 border border-white/10">
                  <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center font-bold text-cyan-400 overflow-hidden">
                    {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : u.name[0]}
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-white">{u.name}</div>
                    <div className="text-xs text-zinc-400">{u.email} · {u.status}</div>
                  </div>
                  <div className="flex gap-2">
                    {u.status !== 'approved' && (
                      <button onClick={() => updateUserStatus(u._id, 'approved')} className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-xs font-bold hover:bg-green-500/30">Approve</button>
                    )}
                    {u.status !== 'rejected' && (
                      <button onClick={() => updateUserStatus(u._id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs font-bold hover:bg-red-500/30">Reject</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-3">
              <h2 className="text-xl font-black text-white mb-4">Payment Approvals</h2>
              {payments.map(p => (
                <div key={p._id} className="bg-white/5 p-4 rounded-xl flex items-center gap-4 border border-white/10">
                  <div className="flex-1">
                    <div className="font-bold text-white">{p.user?.name || 'Unknown'}</div>
                    <div className="text-xs text-zinc-400">{p.amount} via {p.method}</div>
                  </div>
                  <a href={p.screenshotUrl} target="_blank" rel="noreferrer" className="text-cyan-400 text-xs font-bold hover:underline">View Proof</a>
                  <div className="flex gap-2 ml-4">
                    {p.status === 'pending' && (
                      <>
                        <button onClick={() => updatePaymentStatus(p._id, 'approved')} className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-xs font-bold hover:bg-green-500/30">Approve</button>
                        <button onClick={() => updatePaymentStatus(p._id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs font-bold hover:bg-red-500/30">Reject</button>
                      </>
                    )}
                    {p.status !== 'pending' && (
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-lg ${p.status === 'approved' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>{p.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {(tab === 'premium-settings' || tab === 'social-nexus' || tab === 'emergency') && (
            <div className="text-center py-20 text-zinc-500">
              <Settings size={48} className="mx-auto mb-4 opacity-50" />
              <p>This section is currently being optimized.</p>
              <p className="text-sm mt-2">Please use the Master Control Center for advanced settings.</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="bg-black/40 border border-white/10 rounded-xl p-4 relative overflow-hidden">
      <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${color} opacity-10 rounded-bl-full`} />
      <Icon size={20} className={`text-transparent bg-clip-text bg-gradient-to-r ${color} mb-2`} />
      <div className="text-2xl font-black text-white">{value || 0}</div>
      <div className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mt-1">{label}</div>
    </div>
  );
}
