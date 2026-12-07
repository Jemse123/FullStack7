import { useEffect, useState, useRef } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, Upload, X, Pencil, Check, Loader2,
  Users, CreditCard, Film, Zap, Sparkles, ShieldAlert, Bot,
  LayoutGrid, FileUp, Play, AlertTriangle, ChevronRight, Eye,
  Ban, CheckCircle, ShieldCheck, Clock, TrendingUp, Activity, Database, Server,
  Puzzle, RefreshCw
, Settings , Globe } from 'lucide-react';
import { getIcon } from '../lib/iconMap';
import PromotionEditorModal from '../components/PromotionEditor';
import ComponentContentManager from '../components/ComponentContentManager';
import DocumentPreviewModal from '../components/DocumentPreviewModal';
import ImageLightbox from '../components/ImageLightbox';
import WidgetEditor from '../components/WidgetEditor';
import SidebarLinkEditor from '../components/SidebarLinkEditor';

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Tab definitions â€” each with unique color
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const TABS = [
  { key: 'overview',    label: 'Overview',    icon: Activity,    color: 'from-cyan-400 to-blue-500' },
  { key: 'users',       label: 'Users',       icon: Users,       color: 'from-emerald-400 to-teal-500' },
  { key: 'payments',    label: 'Payments',    icon: CreditCard,  color: 'from-yellow-400 to-orange-500' },
  { key: 'premium-settings', label: 'Payment Settings', icon: Settings, color: 'from-teal-400 to-emerald-500' },
  { key: 'social-nexus', label: 'Social Nexus', icon: Globe, color: 'from-blue-400 to-indigo-500' },
  { key: 'emergency',   label: 'Emergency',   icon: ShieldAlert, color: 'from-red-500 to-pink-500' },
  { key: 'capabilities',label: 'Capabilities',icon: Zap,         color: 'from-purple-500 to-fuchsia-500' },
  { key: 'promotions',  label: 'Promotions',  icon: Film,        color: 'from-pink-500 to-rose-500' },
  { key: 'sidebar',     label: 'Sidebar',     icon: LayoutGrid,  color: 'from-indigo-500 to-purple-500' },
  { key: 'showcase',    label: 'Showcase',    icon: Sparkles,    color: 'from-amber-400 to-orange-500' },
  { key: 'widgets',     label: 'Widgets',     icon: Puzzle,      color: 'from-violet-500 to-purple-500' },
  { key: 'ai',          label: 'AI Center',   icon: Bot,         color: 'from-sky-400 to-cyan-500' },
];

export default function Admin() {
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [lockdown, setLockdown] = useState(false);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestHours, setGuestHours] = useState(24);
  const [guestLink, setGuestLink] = useState('');
  const [lockdownBusy, setLockdownBusy] = useState(false);
  const [lockdown, setLockdown] = useState(false);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestHours, setGuestHours] = useState(24);
  const [guestLink, setGuestLink] = useState('');
  const [lockdownBusy, setLockdownBusy] = useState(false);
  const [capabilities, setCapabilities] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [showcases, setShowcases] = useState([]);
  const [widgets, setWidgets] = useState([]);
  const [editingWidget, setEditingWidget] = useState(null);
  const [tab, setTab] = useState('overview');

  const [editingPromo, setEditingPromo] = useState(null);
  const [managingCap, setManagingCap] = useState(null);
  const [expandedEmergency, setExpandedEmergency] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [lightboxImages, setLightboxImages] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const [showcaseForm, setShowcaseForm] = useState({ title: '', url: '', type: 'website', isFile: false });
  const [showcaseFile, setShowcaseFile] = useState(null);
  const [showcaseBusy, setShowcaseBusy] = useState(false);
  const [premiumConfig, setPremiumConfig] = useState(null);
  const [configBusy, setConfigBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [socialLinks, setSocialLinks] = useState([]);
  const [savingSocial, setSavingSocial] = useState(false);

  const load = async () => {
    try {
      fetchLockdownStatus();
      const [s, u, p, c, pr, em, sh, sl] = await Promise.all([
        api.get('/masterstats'),
        api.get('/admin/users'),
        api.get('/admin/payments'),
        api.get('/capabilities'),
        api.get('/promotions'),
        api.get('/emergency'),
        api.get('/showcases'),
        api.get('/sociallinks'),
      ]);
      setStats(s.data);
      setUsers(u.data);
      setPayments(p.data);
      setCapabilities(c.data);
      setPromotions(pr.data);
      setEmergencies(em.data);
      setShowcases(sh.data);
      setSocialLinks(sl.data);
      const wg = await api.get('/widgets');
      setWidgets(wg.data);
      const pc = await api.get('/premium-config');
      fetchLockdownStatus();
      setPremiumConfig(pc.data);
    } catch { /* ignore */ }
  };
  useEffect(() => { load(); }, []);

  // Auto-refresh emergency every 15s
  useEffect(() => {
    if (tab !== 'emergency') return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [tab]);

  // ADMIN_LIVE_FEATURE_V1 â€” live polling + chirp
  const anyLive = users.some(u => u.verificationLive);
  useEffect(() => {
    if (!anyLive) return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [anyLive]);

  const prevLiveRef = useRef(new Set());
  useEffect(() => {
    const current = new Set(users.filter(u => u.verificationLive).map(u => u._id));
    const hasNew = [...current].some(id => !prevLiveRef.current.has(id));
    if (hasNew) {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.value = 880; g.gain.value = 0.08;
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.15);
      } catch {}
    }
    prevLiveRef.current = current;
  }, [users]);

  const fetchLockdownStatus = async () => {
    try {
      const { data } = await api.get('/site-control/status');
      setLockdown(data.lockdown);
    } catch (e) {}
  };

  const toggleLockdown = async () => {
    setLockdownBusy(true);
    try {
      await api.patch('/site-control/toggle-lockdown', { lockdown: !lockdown });
      setLockdown(!lockdown);
      toast.success('Lockdown ' + (!lockdown ? 'ENABLED' : 'DISABLED'));
    } catch (e) {
      toast.error('Failed to toggle lockdown');
    } finally {
      setLockdownBusy(false);
    }
  };

  const generateGuestPass = async () => {
    if (!guestEmail) return toast.error('Enter an email');
    try {
      const { data } = await api.post('/site-control/guest-pass', { email: guestEmail, hours: guestHours });
      setGuestLink(data.guestLink);
      toast.success('Guest pass generated!');
    } catch (e) {
      toast.error('Failed to generate pass');
    }
  };

  const updateUserStatus = async (id, status) => {
    await api.patch(`/admin/users/${id}/status`, { status });
    load(); toast.success(`User ${status}`);
  };

  const fetchLockdownStatus = async () => {
    try {
      const { data } = await api.get('/site-control/status');
      setLockdown(data.lockdown);
    } catch (e) {}
  };

  const toggleLockdown = async () => {
    setLockdownBusy(true);
    try {
      await api.patch('/site-control/toggle-lockdown', { lockdown: !lockdown });
      setLockdown(!lockdown);
      toast.success(Lockdown );
    } catch (e) {
      toast.error('Failed to toggle lockdown');
    } finally {
      setLockdownBusy(false);
    }
  };

  const generateGuestPass = async () => {
    if (!guestEmail) return toast.error('Enter an email');
    try {
      const { data } = await api.post('/site-control/guest-pass', { email: guestEmail, hours: guestHours });
      setGuestLink(data.guestLink);
      toast.success('Guest pass generated!');
    } catch (e) {
      toast.error('Failed to generate pass');
    }
  };

  const updatePaymentStatus = async (id, status) => {
    await api.patch(`/admin/payments/${id}/status`, { status });
    load(); toast.success(`Payment ${status}`);
  };

  const updateEmergency = async (id, body) => {
    await api.patch(`/emergency/${id}`, body);
    load(); toast.success('Updated');
  };

  const handleAddShowcase = async (e) => {
    e.preventDefault();
    setShowcaseBusy(true);
    try {
      let finalUrl = showcaseForm.url;
      if (showcaseForm.isFile && showcaseFile) {
        const fd = new FormData();
        fd.append('file', showcaseFile);
        const r = await api.post('/uploads', fd);
        finalUrl = r.data.url;
      }
      await api.post('/showcases', { title: showcaseForm.title, url: finalUrl, type: showcaseForm.type });
      setShowcaseForm({ title: '', url: '', type: 'website', isFile: false });
      setShowcaseFile(null);
      load(); toast.success('Added!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setShowcaseBusy(false); }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-20">

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* HEADER â€” mind-blowing gradient title */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-pink-500/20 blur-3xl rounded-full" />
        <div className="relative flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_25px_rgba(236,72,153,0.4)]">
              MASTER CONTROL CENTER
            </h1>
            <p className="text-zinc-400 text-sm mt-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Full project control Â· {stats.users || 0} users Â· {stats.blocks || 0} blocks
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={refreshing} className="cyber-btn disabled:opacity-50">
              <span className="cyber-btn-inner text-xs flex items-center gap-2">
                <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
                {refreshing ? 'Refreshing...' : 'Refresh All'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* TAB STRIP â€” colorful pills */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
        {TABS.map(({ key, label, icon: Icon, color }) => {
          const isActive = tab === key;
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`relative px-4 py-2.5 rounded-2xl whitespace-nowrap font-bold text-sm transition-all shrink-0 flex items-center gap-2 ${
                isActive
                  ? `bg-gradient-to-r ${color} text-white shadow-[0_0_25px_rgba(34,211,238,0.5)] scale-105`
                  : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon size={16} />
              {label}
              {key === 'emergency' && stats.newEmergencies > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                  {stats.newEmergencies}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* CONTENT */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
        >

          {/* â•â•â• OVERVIEW â•â•â• */}
                    {/* ═══ LOCKDOWN CONTROLS ═══ */}
          {tab === 'overview' && (
            <div className={elative mb-8 p-6 rounded-3xl border transition-all duration-500 overflow-hidden }>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
                <div>
                  <h3 className="text-xl font-black flex items-center gap-2">
                    <ShieldAlert className={lockdown ? 'text-red-500 animate-pulse' : 'text-zinc-500'} /> 
                    <span className={lockdown ? 'text-red-400' : 'text-white'}>SITE ACCESS CONTROL</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    {lockdown ? "🚨 LOCKDOWN ACTIVE. Unregistered users are redirected after 5s." : "System secure. Public access is allowed."}
                  </p>
                </div>
                <button onClick={toggleLockdown} disabled={lockdownBusy} className={px-6 py-3 rounded-xl font-black transition-all }>
                  {lockdown ? 'DISENGAGE LOCKDOWN' : 'ENGAGE LOCKDOWN'}
                </button>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 relative z-10">
                 <div className="flex flex-col sm:flex-row gap-2">
                    <input className="input flex-1 bg-black/50 border-white/10" placeholder="Guest Email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} />
                    <select className="input w-32 bg-black/50 border-white/10 text-white" value={guestHours} onChange={e => setGuestHours(e.target.value)}>
                      <option value={1}>1 Hour</option>
                      <option value={24}>24 Hours</option>
                      <option value={72}>3 Days</option>
                    </select>
                    <button onClick={generateGuestPass} className="bg-cyan-500 hover:bg-cyan-400 text-black px-6 rounded-xl font-bold transition-all">Generate</button>
                 </div>
                 {guestLink && <div className="mt-2 text-xs text-cyan-300 break-all bg-cyan-950/50 p-2 rounded border border-cyan-500/30">{guestLink}</div>}
              </div>
            </div>
          )}

          {/* ═══ STATS OVERVIEW ═══ */}
          {tab === 'overview' && (
            <div className={elative mb-10 p-8 rounded-[2rem] border transition-all duration-700 overflow-hidden }>
              
              {lockdown && <div className="absolute top-0 left-0 w-full h-[2px] bg-red-500 shadow-[0_0_10px_red] animate-[scan_2s_ease-in-out_infinite]" />}

              <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <h3 className="text-2xl font-black flex items-center gap-3">
                    <ShieldAlert className={lockdown ? 'text-red-500 animate-bounce' : 'text-zinc-500'} size={32} /> 
                    <span className={lockdown ? 'text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]' : 'text-white'}>
                      SITE ACCESS CONTROL
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-2 max-w-md">
                    {lockdown ? "🚨 EMERGENCY PROTOCOL ACTIVE. Unregistered guests get 5 seconds before being forced to sign in." : "System secure. The public website is visible to all visitors."}
                  </p>
                </div>

                <button onClick={toggleLockdown} disabled={lockdownBusy} 
                  className={elative group px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 overflow-hidden }>
                  <span className="relative z-10 flex items-center gap-2">
                    {lockdown ? '🔴 DISENGAGE LOCKDOWN' : '🟢 ENGAGE LOCKDOWN'}
                  </span>
                </button>
              </div>

              <div className={elative z-10 mt-8 pt-6 border-t transition-colors duration-500 }>
                <h4 className="text-sm font-black text-white mb-3 flex items-center gap-2 uppercase tracking-widest">
                  <Key size={16} className={lockdown ? 'text-red-400' : 'text-cyan-400'} /> Generate Temporary Guest Pass
                </h4>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input className="input flex-1 bg-black/50 border-white/10 focus:border-cyan-400" placeholder="Guest Email Address" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} />
                  <select className="input w-full sm:w-40 bg-black/50 border-white/10 focus:border-cyan-400 text-white" value={guestHours} onChange={e => setGuestHours(e.target.value)}>
                    <option value={1}>1 Hour</option>
                    <option value={24}>24 Hours</option>
                    <option value={72}>3 Days</option>
                    <option value={168}>7 Days</option>
                  </select>
                  <button onClick={generateGuestPass} className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black px-8 py-3 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.4)] transition-all">
                    GENERATE
                  </button>
                </div>

                {guestLink && (
                  <div className="mt-4 p-4 bg-cyan-950/40 border border-cyan-500/50 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <code className="text-cyan-300 text-xs sm:text-sm break-all font-mono select-all">{guestLink}</code>
                    <button onClick={() => { navigator.clipboard.writeText(guestLink); toast.success('Copied!'); }} className="whitespace-nowrap bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/40 hover:text-white px-4 py-2 rounded-lg text-xs font-bold transition-all border border-cyan-500/30">
                      Copy Link
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Total Users" value={stats.users} icon={Users} color="from-emerald-400 to-teal-500" sub={`${stats.premiumUsers} premium`} />
                <StatCard label="Blocks" value={stats.blocks} icon={Database} color="from-cyan-400 to-blue-500" sub={`${stats.projects} projects`} />
                <StatCard label="Emergencies" value={stats.emergencies} icon={ShieldAlert} color="from-red-500 to-pink-500" sub={`${stats.newEmergencies} new`} urgent={stats.newEmergencies > 0} />
                <StatCard label="Uptime" value={`${Math.floor((stats.uptime || 0) / 60)}m`} icon={Server} color="from-purple-500 to-fuchsia-500" sub={`${stats.memory || 0}MB RAM`} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Pending IDs" value={stats.pendingUsers} icon={Clock} color="from-yellow-400 to-amber-500" />
                <StatCard label="Pending Payments" value={stats.pendingPayments} icon={CreditCard} color="from-orange-400 to-red-500" />
                <StatCard label="Capabilities" value={stats.capabilities} icon={Zap} color="from-purple-500 to-pink-500" />
                <StatCard label="Promotions" value={stats.promotions} icon={Film} color="from-pink-500 to-rose-500" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <BigActionButton label="Manage Users" icon={Users} color="from-emerald-400 to-teal-500" onClick={() => setTab('users')} />
                <BigActionButton label="Review Emergencies" icon={ShieldAlert} color="from-red-500 to-pink-500" onClick={() => setTab('emergency')} badge={stats.newEmergencies} />
                <BigActionButton label="AI Assistant" icon={Bot} color="from-sky-400 to-cyan-500" onClick={() => setTab('ai')} />
              </div>
            </div>
          )}

          {/* â•â•â• USERS â•â•â• */}
          {tab === 'users' && (
            <div className="space-y-3">
              <SectionHeader icon={Users} title="User Management" count={users.length} color="from-emerald-400 to-teal-500" />
              <div className="space-y-2">
                {users.map(u => (
                  <UserRow key={u._id} user={u} onUpdate={updateUserStatus} onPreview={setPreviewDoc} onRefresh={load} onOpenLightbox={(images, index) => { setLightboxImages(images); setLightboxIndex(index); }} />
                ))}
              </div>
            </div>
          )}

          {/* â•â•â• PAYMENTS â•â•â• */}
          {tab === 'payments' && (
            <div className="space-y-3">
              <SectionHeader icon={CreditCard} title="Payment Approvals" count={payments.length} color="from-yellow-400 to-orange-500" />
              <div className="space-y-2">
                {payments.map(p => (
                  <PaymentRow key={p._id} payment={p} onUpdate={updatePaymentStatus} onPreview={setPreviewDoc} />
                ))}
              </div>
            </div>
          )}

          {/* â•â•â• EMERGENCY â•â•â• */}
          {tab === 'emergency' && (
            <div className="space-y-3">
              <SectionHeader icon={ShieldAlert} title="Emergency Center" count={emergencies.length} color="from-red-500 to-pink-500" />
              <div className="space-y-2">
                {emergencies.length === 0 && (
                  <div className="glass p-12 text-center text-zinc-500">
                    <CheckCircle size={48} className="mx-auto mb-3 text-green-400/50" />
                    <p>No emergencies. All clear.</p>
                  </div>
                )}
                {emergencies.map(em => (
                  <EmergencyRow
                    key={em._id}
                    emergency={em}
                    expanded={expandedEmergency === em._id}
                    onExpand={() => setExpandedEmergency(expandedEmergency === em._id ? null : em._id)}
                    onUpdate={updateEmergency}
                    onOpenLightbox={(images, index) => { setLightboxImages(images); setLightboxIndex(index); }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* â•â•â• CAPABILITIES â•â•â• */}
          {tab === 'capabilities' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <SectionHeader icon={Zap} title="Capabilities" count={capabilities.length} color="from-purple-500 to-fuchsia-500" inline />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {capabilities.map(cap => (
                  <CapabilityCard key={cap._id} cap={cap} onManage={() => setManagingCap(cap)} />
                ))}
              </div>
            </div>
          )}

          {/* â•â•â• PROMOTIONS â•â•â• */}
          {tab === 'promotions' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <SectionHeader icon={Film} title="Promotions" count={promotions.length} color="from-pink-500 to-rose-500" inline />
                <button onClick={() => setEditingPromo({})} className="cyber-btn">
                  <span className="cyber-btn-inner text-xs"><Plus size={14} /> New Promotion</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {promotions.map((p, i) => (
                  <PromotionCard key={p._id} promo={p} index={i} onEdit={() => setEditingPromo(p)} />
                ))}
              </div>
            </div>
          )}

          {/* â•â•â• SIDEBAR â•â•â• */}
          {tab === 'sidebar' && (
            <SidebarTab onChanged={load} />
          )}

          {/* â•â•â• SHOWCASE â•â•â• */}
          {tab === 'social-nexus' && (
            <div className="space-y-6 max-w-4xl">
              <SectionHeader icon={Globe} title="Social Nexus Links" color="from-blue-400 to-indigo-500" />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {socialLinks.map((link, idx) => (
                  <div key={link._id} className="glass p-4 rounded-xl border border-blue-500/30 space-y-3 relative group">
                    <button onClick={async () => {
                      if(confirm('Delete this link?')) {
                        await api.delete('/sociallinks/' + link._id);
                        setSocialLinks(socialLinks.filter(l => l._id !== link._id));
                      }
                    }} className="absolute top-2 right-2 text-red-400 hover:text-white bg-red-500/20 hover:bg-red-500 p-1.5 rounded-lg border border-red-500/40 transition-all">
                      <Trash2 size={16} />
                    </button>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="label">Platform Name</label>
                        <select className="input mb-2" onChange={(e) => {
                          const val = e.target.value;
                          const presets = {
                            youtube: { platform: 'YouTube', iconName: 'Youtube', color: 'from-red-500 to-red-700' },
                            tiktok: { platform: 'TikTok', iconName: 'Music', color: 'from-zinc-800 to-black' },
                            instagram: { platform: 'Instagram', iconName: 'Instagram', color: 'from-pink-500 to-purple-500' },
                            telegram: { platform: 'Telegram', iconName: 'Send', color: 'from-sky-400 to-blue-500' },
                            email: { platform: 'Email', iconName: 'Mail', color: 'from-emerald-400 to-teal-500' },
                            custom: { platform: '', iconName: 'Link', color: 'from-cyan-400 to-blue-500' }
                          };
                          if (presets[val]) {
                            const nl = [...socialLinks];
                            nl[idx] = { ...nl[idx], ...presets[val] };
                            setSocialLinks(nl);
                          }
                        }} value={
                          link.platform === 'YouTube' ? 'youtube' :
                          link.platform === 'TikTok' ? 'tiktok' :
                          link.platform === 'Instagram' ? 'instagram' :
                          link.platform === 'Telegram' ? 'telegram' :
                          link.platform === 'Email' ? 'email' : 'custom'
                        }>
                          <option value="custom">Custom / Type below</option>
                          <option value="youtube">YouTube</option>
                          <option value="tiktok">TikTok</option>
                          <option value="instagram">Instagram</option>
                          <option value="telegram">Telegram</option>
                          <option value="email">Email</option>
                        </select>
                        <input className="input" placeholder="e.g. YouTube" value={link.platform} onChange={e => {
                          const nl = [...socialLinks]; nl[idx].platform = e.target.value; setSocialLinks(nl);
                        }} />
                      </div>
                      <div>
                        <label className="label">Icon Name (Lucide)</label>
                        <input className="input" value={link.iconName} onChange={e => {
                          const nl = [...socialLinks]; nl[idx].iconName = e.target.value; setSocialLinks(nl);
                        }} />
                      </div>
                    </div>
                    
                    <div>
                      <label className="label">Redirect URL</label>
                      <input className="input" value={link.url} onChange={e => {
                        const nl = [...socialLinks]; nl[idx].url = e.target.value; setSocialLinks(nl);
                      }} />
                    </div>

                    <div className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-white/10">
                      <span className="text-xs font-bold text-zinc-300">Private (Premium Only)</span>
                      <input type="checkbox" checked={link.isPrivate} onChange={e => {
                        const nl = [...socialLinks]; nl[idx].isPrivate = e.target.checked; setSocialLinks(nl);
                      }} className="w-4 h-4 accent-cyan-400" />
                    </div>

                    <div>
                      <label className="label">Profile Picture URL</label>
                      <input className="input" placeholder="https://... (leave blank for icon only)" value={link.profilePic || ''} onChange={e => {
                        const nl = [...socialLinks]; nl[idx].profilePic = e.target.value; setSocialLinks(nl);
                      }} />
                    </div>

                    <div>
                      <label className="label">Bio / Description</label>
                      <textarea className="input" rows={2} placeholder="Short description shown on the Nexus page" value={link.bio || ''} onChange={e => {
                        const nl = [...socialLinks]; nl[idx].bio = e.target.value; setSocialLinks(nl);
                      }} />
                    </div>
                  </div>
                ))}
              </div>

              <button onClick={() => {
                setSocialLinks([...socialLinks, { platform: 'New Link', url: 'https://', iconName: 'Link', isPrivate: false }]);
              }} className="w-full py-4 rounded-xl border-2 border-dashed border-blue-500/50 bg-blue-500/5 hover:bg-blue-500/10 text-blue-400 font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2">
                <Plus size={20} /> Add Social Node
              </button>

              <button onClick={async () => {
                setSavingSocial(true);
                try {
                  const existingIds = socialLinks.map(l => l._id).filter(Boolean);
                  const res = await api.get('/sociallinks');
                  const deletedIds = res.data.map(l => l._id).filter(id => !existingIds.includes(id));
                  
                  // Delete removed (allSettled so one fail doesn't break)
                  await Promise.allSettled(deletedIds.map(id => api.delete('/sociallinks/' + id)));
                  
                  // Save/Update (allSettled â€” collect errors)
                  const results = await Promise.allSettled(socialLinks.map((l, i) => {
                    const payload = { platform: l.platform, url: l.url, iconName: l.iconName, color: l.color, isPrivate: l.isPrivate, profilePic: l.profilePic, bio: l.bio, order: i };
                    if (l._id) return api.patch('/sociallinks/' + l._id, payload);
                    return api.post('/sociallinks', payload);
                  }));
                  
                  const failed = results.filter(r => r.status === 'rejected');
                  if (failed.length > 0) {
                    console.error('Failed saves:', failed.map(f => f.reason?.response?.data || f.reason?.message));
                    toast.error(failed.length + ' links failed to save: ' + (failed[0].reason?.response?.data?.message || failed[0].reason?.message));
                  }
                  
                  toast.success('Social Nexus updated!');
                  load();
                } catch { toast.error('Failed to save'); }
                finally { setSavingSocial(false); }
              }} disabled={savingSocial} className="w-full py-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-black font-black uppercase tracking-widest disabled:opacity-50">
                {savingSocial ? 'Syncing...' : 'Sync Social Links'}
              </button>
            </div>
          )}

          {tab === 'premium-settings' && premiumConfig && (
            <div className="space-y-6 max-w-5xl relative">
              
              {/* Futuristic Background Effect */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none rounded-3xl" />

              <div className="relative z-10 flex items-center justify-between flex-wrap gap-4 bg-black/60 p-4 rounded-2xl border border-teal-500/30 backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-teal-500/20 rounded-xl border border-teal-500/50 shadow-[0_0_20px_rgba(20,184,166,0.3)]">
                    <Settings size={24} className="text-teal-400 animate-spin-slow" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-cyan-400 tracking-widest uppercase">
                      Currency Nodes Editor
                    </h2>
                    <p className="text-[10px] text-teal-500/70 uppercase tracking-widest font-mono">
                      Modify active vault connections
                    </p>
                  </div>
                </div>
                <button onClick={async () => {
                  setConfigBusy(true);
                  try {
                    await api.patch('/premium-config', premiumConfig);
                    toast.success('All vault nodes synced successfully!');
                    load();
                  } catch { toast.error('Sync failed'); }
                  finally { setConfigBusy(false); }
                }} disabled={configBusy} className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-black font-black uppercase tracking-widest disabled:opacity-50 shadow-[0_0_20px_rgba(20,184,166,0.4)] transition-all flex items-center gap-2">
                  <Zap size={16} /> {configBusy ? 'Syncing...' : 'Save All Changes'}
                </button>
              </div>

              <div className="relative z-10 glass p-4 rounded-2xl border border-white/10">
                <label className="text-[10px] font-black text-teal-400 uppercase tracking-widest block mb-2">Global Instructions (Shown on Premium Page)</label>
                <textarea className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-sm text-teal-100 placeholder-teal-900 focus:outline-none focus:border-teal-500/50 focus:shadow-[0_0_15px_rgba(20,184,166,0.2)] font-mono" rows={2} value={premiumConfig.instructions} onChange={e => setPremiumConfig({...premiumConfig, instructions: e.target.value})} />
              </div>

              <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6">
                {premiumConfig.methods.map((m, idx) => (
                  <motion.div 
                    key={idx}
                    whileHover={{ scale: 1.01, y: -2 }}
                    className="relative glass p-5 rounded-2xl border border-white/10 space-y-4 group overflow-hidden bg-black/40 backdrop-blur-3xl"
                  >
                    {/* Animated Corner Glow */}
                    <div className={`absolute -top-10 -right-10 w-32 h-32 blur-3xl opacity-30 rounded-full ${m.category === 'international' ? 'bg-pink-500' : 'bg-cyan-500'}`} />
                    
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 relative z-10">
                      <div className="flex items-center gap-2">
                        {m.category === 'international' ? <Globe size={18} className="text-pink-400" /> : <Zap size={18} className="text-cyan-400" />}
                        <span className="text-xs font-black text-white uppercase tracking-widest">Node #{idx + 1}</span>
                      </div>
                      <button onClick={() => {
                        const newMethods = [...premiumConfig.methods];
                        newMethods.splice(idx, 1);
                        setPremiumConfig({...premiumConfig, methods: newMethods});
                      }} className="text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500/30 p-2 rounded-lg border border-red-500/30 transition-all">
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 relative z-10">
                      <div>
                        <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Gateway Name</label>
                        <input className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-white focus:border-cyan-400 outline-none font-bold" value={m.name} onChange={e => {
                          const nm = [...premiumConfig.methods]; nm[idx].name = e.target.value; setPremiumConfig({...premiumConfig, methods: nm});
                        }} />
                      </div>
                      <div>
                        <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Region</label>
                        <select className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-white focus:border-cyan-400 outline-none font-bold" value={m.category} onChange={e => {
                          const nm = [...premiumConfig.methods]; nm[idx].category = e.target.value; setPremiumConfig({...premiumConfig, methods: nm});
                        }}>
                          <option value="local">Local (ETB)</option>
                          <option value="international">Global (USD)</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 relative z-10 mt-3">
                      <div>
                        <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Required Amount</label>
                        <input type="number" className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-white focus:border-cyan-400 outline-none font-bold" value={m.amount || 500} onChange={e => {
                          const nm = [...premiumConfig.methods]; nm[idx].amount = Number(e.target.value); setPremiumConfig({...premiumConfig, methods: nm});
                        }} />
                      </div>
                      <div>
                        <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Currency (e.g. ETB, USD)</label>
                        <input className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-cyan-300 focus:border-cyan-400 outline-none font-bold uppercase" value={m.currency || 'ETB'} onChange={e => {
                          const nm = [...premiumConfig.methods]; nm[idx].currency = e.target.value; setPremiumConfig({...premiumConfig, methods: nm});
                        }} />
                      </div>
                    </div>

                    <div className="relative z-10">
                      <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Account Name</label>
                      <input className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-white focus:border-cyan-400 outline-none font-mono" value={m.accountName} onChange={e => {
                        const nm = [...premiumConfig.methods]; nm[idx].accountName = e.target.value; setPremiumConfig({...premiumConfig, methods: nm});
                      }} />
                    </div>

                    <div className="relative z-10">
                      <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Account Number / Wallet ID</label>
                      <input className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-cyan-300 focus:border-cyan-400 outline-none font-mono text-lg tracking-wider" value={m.accountNumber} onChange={e => {
                        const nm = [...premiumConfig.methods]; nm[idx].accountNumber = e.target.value; setPremiumConfig({...premiumConfig, methods: nm});
                      }} />
                    </div>

                    <div className="relative z-10">
                      <label className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 block">Payment Link (Optional)</label>
                      <input className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-xs text-zinc-400 focus:border-cyan-400 outline-none font-mono" value={m.link || ''} onChange={e => {
                        const nm = [...premiumConfig.methods]; nm[idx].link = e.target.value; setPremiumConfig({...premiumConfig, methods: nm});
                      }} />
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="relative z-10 pt-4">
                <button onClick={() => {
                  setPremiumConfig({...premiumConfig, methods: [...premiumConfig.methods, { id: 'new' + Date.now(), name: 'New Currency', category: 'local', accountName: 'Shemsedin Abdella Adem', accountNumber: '', link: '', note: '' }]});
                }} className="w-full py-4 rounded-xl border-2 border-dashed border-teal-500/50 bg-teal-500/5 hover:bg-teal-500/10 text-teal-400 font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 group">
                  <Plus size={20} className="group-hover:rotate-90 transition-transform" /> Initialize New Currency Node
                </button>
              </div>
            </div>
          )}

                    {tab === 'showcase' && (
            <div className="space-y-4">
              <SectionHeader icon={Sparkles} title="Showcase Manager" count={showcases.length} color="from-amber-400 to-orange-500" />
              <form onSubmit={handleAddShowcase} className="glass p-5 rounded-2xl space-y-3 border border-amber-400/20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input className="input" placeholder="Title" value={showcaseForm.title} onChange={e => setShowcaseForm({ ...showcaseForm, title: e.target.value })} required />
                  <select className="input" value={showcaseForm.type} onChange={e => setShowcaseForm({ ...showcaseForm, type: e.target.value })}>
                    <option value="website">Website</option>
                    <option value="app">App</option>
                    <option value="pdf">PDF / Book</option>
                    <option value="video">Video / Media</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input type="radio" checked={!showcaseForm.isFile} onChange={() => setShowcaseForm({ ...showcaseForm, isFile: false })} /> URL
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input type="radio" checked={showcaseForm.isFile} onChange={() => setShowcaseForm({ ...showcaseForm, isFile: true })} /> Upload
                  </label>
                </div>
                {!showcaseForm.isFile ? (
                  <input className="input" placeholder="https://..." value={showcaseForm.url} onChange={e => setShowcaseForm({ ...showcaseForm, url: e.target.value })} />
                ) : (
                  <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-amber-400/40 cursor-pointer hover:border-amber-400 bg-white/5">
                    <Upload size={18} className="text-amber-400" />
                    <span className="text-sm">{showcaseFile ? showcaseFile.name : 'Choose file'}</span>
                    <input type="file" className="hidden" onChange={e => setShowcaseFile(e.target.files?.[0])} />
                  </label>
                )}
                <button className="cyber-btn" disabled={showcaseBusy}>
                  <span className="cyber-btn-inner text-xs"><Plus size={14} /> Add Item</span>
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {showcases.map(item => (
                  <div key={item._id} className="glass p-4 rounded-xl border border-amber-400/20 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white">{item.title}</div>
                      <div className="text-xs text-amber-400 uppercase">{item.type}</div>
                      <a href={item.url} target="_blank" rel="noreferrer" className="text-xs text-cyan-400 hover:underline">Open â†’</a>
                    </div>
                    <button onClick={async () => { if(confirm('Delete?')) { await api.delete(`/showcases/${item._id}`); load(); } }} className="text-red-400 hover:text-red-300">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* â•â•â• AI â•â•â• */}
          {tab === 'widgets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <SectionHeader icon={Puzzle} title="Widgets" count={widgets.length} color="from-violet-500 to-purple-500" inline />
                <button onClick={() => setEditingWidget({})} className="cyber-btn">
                  <span className="cyber-btn-inner text-xs"><Plus size={14} /> Add Widget</span>
                </button>
              </div>
              <p className="text-xs text-zinc-400">
                Widgets appear in zones (Home top, Dashboard, Sidebar, etc.). Drag-free ordering by zone.
              </p>
              {Object.entries(
                widgets.reduce((acc, w) => { (acc[w.zone] = acc[w.zone] || []).push(w); return acc; }, {})
              ).map(([zone, list]) => (
                <div key={zone} className="space-y-2">
                  <div className="text-xs font-black text-violet-400 uppercase tracking-widest flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-violet-400" /> {zone}
                  </div>
                  {list.map(w => (
                    <div key={w._id} className="glass p-3 rounded-xl flex items-center gap-2 border-l-4 border-violet-400/50">
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-white text-sm truncate">{w.title || '(untitled)'} <span className="text-[10px] text-violet-400 uppercase ml-1">{w.type}</span></div>
                        <div className="text-[10px] text-zinc-500">Visible to: {w.minRole}</div>
                      </div>
                      <button onClick={() => setEditingWidget(w)} className="text-cyan-400 hover:text-cyan-300 p-1"><Pencil size={14} /></button>
                      <button onClick={async () => { if(confirm('Delete?')) { await api.delete(`/widgets/${w._id}`); load(); } }} className="text-red-400 hover:text-red-300 p-1"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              ))}
              {widgets.length === 0 && (
                <div className="glass p-12 text-center text-zinc-500">
                  No widgets yet. Click "Add Widget" to create one.
                </div>
              )}
            </div>
          )}

          {tab === 'ai' && (
            <div className="space-y-3">
              <SectionHeader icon={Bot} title="DeepSeek AI Assistant" color="from-sky-400 to-cyan-500" />
              <div className="glass rounded-2xl overflow-hidden border border-sky-400/20" style={{ height: 'calc(100vh - 400px)' }}>
                <iframe src="/ai" className="w-full h-full border-0" title="AI Center" />
              </div>
            </div>
          )}

        </motion.div>
      </AnimatePresence>

      {/* â”€â”€â”€ Modals â”€â”€â”€ */}
      <AnimatePresence>
        {editingPromo && (
          <PromotionEditorModal
            promo={editingPromo._id ? editingPromo : null}
            onClose={() => setEditingPromo(null)}
            onSaved={() => { setEditingPromo(null); load(); }}
          />
        )}
        {managingCap && (
          <ComponentContentManager capability={managingCap} onClose={() => setManagingCap(null)} />
        )}
        {editingWidget && (
          <WidgetEditor widget={editingWidget._id ? editingWidget : null} onClose={() => setEditingWidget(null)} onSaved={() => { setEditingWidget(null); load(); }} />
        )}
        {previewDoc && (
          <DocumentPreviewModal
            isOpen={true}
            onClose={() => setPreviewDoc(null)}
            docUrl={previewDoc.url}
            docTitle={previewDoc.title}
            user={previewDoc.user}
            type={previewDoc.type}
            onApproved={load}
          />
        )}
      </AnimatePresence>

      {/* ðŸ–¼ï¸ Image Lightbox */}
      {lightboxImages && (
        <ImageLightbox
          images={lightboxImages}
          index={lightboxIndex}
          onClose={() => setLightboxImages(null)}
          onPrev={() => setLightboxIndex((lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length)}
          onNext={() => setLightboxIndex((lightboxIndex + 1) % lightboxImages.length)}
        />
      )}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// SUB COMPONENTS
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function StatCard({ label, value, icon: Icon, color, sub, urgent }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      className={`relative glass p-4 rounded-2xl overflow-hidden border ${urgent ? 'border-red-500/50' : 'border-white/10'}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-10`} />
      <div className="relative flex items-center justify-between mb-2">
        <div className={`p-2 rounded-lg bg-gradient-to-br ${color}`}>
          <Icon size={16} className="text-white" />
        </div>
        {urgent && <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />}
      </div>
      <div className="relative">
        <div className="text-2xl font-black text-white">{value}</div>
        <div className="text-[10px] text-zinc-400 uppercase tracking-widest">{label}</div>
        {sub && <div className="text-[10px] text-cyan-400 mt-1">{sub}</div>}
      </div>
    </motion.div>
  );
}

function BigActionButton({ label, icon: Icon, color, onClick, badge }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="relative glass p-4 rounded-2xl border border-white/10 hover:border-white/30 transition-all overflow-hidden group"
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-20 group-hover:opacity-40 transition-opacity`} />
      <div className="relative flex items-center gap-3">
        <div className={`p-2.5 rounded-xl bg-gradient-to-br ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
        <span className="font-black text-white">{label}</span>
        {badge > 0 && (
          <span className="ml-auto bg-red-500 text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center">
            {badge}
          </span>
        )}
        <ChevronRight size={16} className="text-zinc-400 group-hover:text-white group-hover:translate-x-1 transition-all" />
      </div>
    </motion.button>
  );
}

function SectionHeader({ icon: Icon, title, count, color, inline }) {
  return (
    <div className={`flex items-center gap-3 ${inline ? '' : 'mb-3'}`}>
      <div className={`p-2 rounded-lg bg-gradient-to-br ${color}`}>
        <Icon size={18} className="text-white" />
      </div>
      <h2 className="text-xl font-black text-white">{title}</h2>
      {count !== undefined && (
        <span className={`text-xs px-2 py-0.5 rounded-full bg-gradient-to-r ${color} text-white font-bold`}>
          {count}
        </span>
      )}
    </div>
  );
}

function UserRow({ user, onUpdate, onPreview, onRefresh, onOpenLightbox }) {
  const [expanded, setExpanded] = useState(false);
  const [reminderText, setReminderText] = useState('');
  const [suspendHours, setSuspendHours] = useState(24);
  const [suspendReason, setSuspendReason] = useState('');
  const [busy, setBusy] = useState(false);

  // ðŸ‘‘ Admin special handling
  const isAdminUser = user.role === 'admin';
  const isExempt = user.isAdminExempt || isAdminUser;

  const statusColors = {
    approved: 'bg-green-500/20 text-green-400 border-green-500/30',
    pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
    blocked: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  };

  const handleRemind = async () => {
    if (!reminderText.trim()) return toast.error('Type a message first');
    setBusy(true);
    try {
      await api.post(`/admin/users/${user._id}/remind`, { text: reminderText });
      toast.success('Reminder sent!');
      setReminderText('');
      onRefresh?.();
    } catch { toast.error('Failed'); }
    finally { setBusy(false); }
  };

  const handleSuspend = async () => {
    if (isAdminUser) return toast.error('Cannot suspend an admin');
    if (!confirm(`Suspend "${user.name}" for ${suspendHours} hours?`)) return;
    setBusy(true);
    try {
      await api.patch(`/admin/users/${user._id}/suspend`, { hours: suspendHours, reason: suspendReason });
      toast.success(`Suspended for ${suspendHours}h`);
      setSuspendReason('');
      onRefresh?.();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setBusy(false); }
  };

  const handleUnsuspend = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/users/${user._id}/unsuspend`);
      toast.success('Suspension lifted');
      onRefresh?.();
    } catch { toast.error('Failed'); }
    finally { setBusy(false); }
  };

  const handleVerifyApprove = async (approved) => {
    setBusy(true);
    try {
      await api.patch(`/admin/users/${user._id}/verification`, { approved });
      toast.success(approved ? 'Verification approved' : 'Verification rejected');
      onRefresh?.();
    } catch { toast.error('Failed'); }
    finally { setBusy(false); }
  };

  const handleClearReminder = async () => {
    setBusy(true);
    try {
      await api.delete(`/admin/users/${user._id}/reminder`);
      toast.success('Reminder cleared');
      onRefresh?.();
    } catch { toast.error('Failed'); }
    finally { setBusy(false); }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass rounded-2xl overflow-hidden border-l-4 transition-all ${
        isAdminUser ? 'border-yellow-400' :
        user.isSuspended ? 'border-red-500' :
        user.status === 'pending' ? 'border-yellow-500' :
        user.status === 'approved' ? 'border-green-500' : 'border-zinc-500'
      }`}
    >
      {/* HEADER ROW */}
      <div
        className="p-4 flex flex-wrap items-center gap-3 cursor-pointer hover:bg-white/5 transition"
        onClick={() => setExpanded(!expanded)}
      >
        <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white font-black shrink-0 overflow-hidden shadow-lg bg-gradient-to-br ${
          isAdminUser ? 'from-yellow-400 to-orange-500' : 'from-emerald-400 to-teal-500'
        }`}>
          {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name?.charAt(0).toUpperCase()}
        </div>

        <div className="flex-1 min-w-[200px]">
          <div className="font-bold text-white flex items-center gap-2 flex-wrap">
            {user.name}

            {/* ðŸ‘‘ Admin badge â€” replaces "missing docs" warning */}
            {isAdminUser && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-500/30 to-orange-500/30 text-yellow-300 border border-yellow-500/40">
                ðŸ‘‘ ADMIN Â· EXEMPT
              </span>
            )}

            {user.verificationLive && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-red-500 text-white animate-pulse">
                LIVE NOW
              </span>
            )}

            {/* Missing docs warning â€” only for non-admin */}
            {!isAdminUser && !user.docsComplete && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-yellow-500/30 text-yellow-300 border border-yellow-500/40">
                âš ï¸ {user.missingDocs?.length || 0} missing
              </span>
            )}

            {/* Suspended badge â€” only for non-admin */}
            {!isAdminUser && user.isSuspended && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-red-500 text-white animate-pulse">
                ðŸš« SUSPENDED
              </span>
            )}

            {/* Reminder sent badge */}
            {user.reminderText && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-orange-500/30 text-orange-300">
                ðŸ“£ Reminder sent
              </span>
            )}
          </div>
          <div className="text-xs text-zinc-400">{user.email} Â· {user.phone || 'no phone'}</div>
        </div>

        {user.verificationLive && user.liveSnapshotUrl && (
          <img src={user.liveSnapshotUrl} alt="live" className="w-12 h-12 rounded-lg object-cover border-2 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)] shrink-0" />
        )}
        <span className={`text-[10px] font-black px-2 py-1 rounded-full uppercase ${statusColors[user.status] || ''}`}>
          {user.status}
        </span>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase ${
          isAdminUser ? 'bg-yellow-500/20 text-yellow-400' : 'bg-purple-500/20 text-purple-400'
        }`}>
          {user.plan}
        </span>

        <ChevronRight size={16} className={`text-zinc-400 transition-transform ${expanded ? 'rotate-90' : ''}`} />
      </div>

      {/* EXPANDED PANEL */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-white/10 overflow-hidden"
          >
            <div className="p-4 space-y-4">

              {/* ðŸ‘‘ ADMIN EXEMPT NOTICE (instead of document checklist) */}
              {isExempt ? (
                <div className="relative rounded-xl p-[1px] bg-gradient-to-br from-yellow-400 via-orange-500 to-yellow-400 overflow-hidden">
                  <div className="bg-black/90 rounded-[11px] p-4 flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-yellow-500/20 border border-yellow-500/40 shrink-0">
                      <CheckCircle size={18} className="text-yellow-400" />
                    </div>
                    <div>
                      <div className="text-sm font-black text-yellow-400 mb-1">ðŸ‘‘ Administrator Account</div>
                      <div className="text-xs text-zinc-300 leading-relaxed">
                        This account is the site administrator. It is <strong className="text-white">exempt from all document requirements</strong>, verification, payment, and suspension rules.
                        Admins have full bypass access to every feature of the platform.
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-[10px] font-black text-cyan-400 uppercase tracking-widest mb-2">ðŸ“‹ Required Documents</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[
                      { label: 'National ID', ok: !!user.nationalIdUrl },
                      { label: 'Phone Number', ok: !!user.phone },
                      { label: 'Full Name', ok: user.name && user.name.length >= 2 },
                      { label: 'Email', ok: !!user.email },
                    ].map((doc) => (
                      <div key={doc.label} className={`rounded-lg p-2 flex items-center gap-2 ${doc.ok ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30 animate-pulse'}`}>
                        {doc.ok ? <CheckCircle size={14} className="text-green-400 shrink-0" /> : <AlertTriangle size={14} className="text-red-400 shrink-0" />}
                        <span className={`text-xs font-bold ${doc.ok ? 'text-green-300' : 'text-red-300'}`}>{doc.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PREVIEW ID â€” hidden for admin (they have no ID requirement) */}
              {!isAdminUser && user.nationalIdUrl && (
                <button
                  onClick={() => onPreview?.({ url: user.nationalIdUrl, title: 'Document Â· ' + user.name, user, type: 'user' })}
                  className="w-full py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 font-bold text-sm flex items-center justify-center gap-2 border border-cyan-500/30"
                >
                  <Eye size={16} /> Preview Document & Approve/Reject
                </button>
              )}

              {/* VERIFICATION_EVIDENCE_BLOCK â€” captured during /verify */}
              {user.verificationEvidence && (
                <div className="space-y-3 p-3 rounded-xl bg-gradient-to-br from-cyan-500/5 to-purple-500/5 border border-cyan-500/20">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-cyan-400" />
                    <div className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">
                      ðŸ” Identity Verification Evidence
                    </div>
                  </div>

                  {/* SNAPSHOTS */}
                  {(user.verificationEvidence.snapshotUrls || []).length > 0 && (
                    <div>
                      <div className="text-[10px] font-black text-cyan-400 mb-1.5">
                        ðŸ“· Camera Snapshots ({user.verificationEvidence.snapshotUrls.length})
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {user.verificationEvidence.snapshotUrls.map((url, i) => (
                          <button
                            key={i}
                            onClick={() => onOpenLightbox?.(
                              user.verificationEvidence.snapshotUrls.map((u2, j) => ({ url: u2, label: 'Snapshot ' + (j + 1) })),
                              i
                            )}
                            className="relative rounded-lg overflow-hidden border-2 border-cyan-400/30 hover:border-cyan-400 transition-all aspect-video bg-black group"
                          >
                            <img src={url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* VIDEO */}
                  {user.verificationEvidence.videoFile && (
                    <div>
                      <div className="text-[10px] font-black text-pink-400 mb-1.5">ðŸŽ¥ Video Capture</div>
                      <video src={user.verificationEvidence.videoFile} controls controlsList="nodownload"
                        className="w-full max-w-sm rounded-lg border border-pink-400/30 bg-black" />
                    </div>
                  )}

                  {/* AUDIO */}
                  {(user.verificationEvidence.audioFiles || []).length > 0 && (
                    <div>
                      <div className="text-[10px] font-black text-purple-400 mb-1.5">
                        ðŸŽ¤ Audio ({user.verificationEvidence.audioFiles.length})
                      </div>
                      <div className="space-y-1">
                        {user.verificationEvidence.audioFiles.map((a, i) => (
                          <audio key={i} src={a.url} controls className="w-full" preload="metadata" />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* LOCATION */}
                  {user.verificationEvidence.location?.lat && (
                    <div className="bg-black/40 rounded-lg p-2 border border-green-400/20">
                      <div className="text-[10px] font-black text-green-400 mb-1">ðŸ“ Location</div>
                      <div className="text-[10px] text-white font-mono mb-1">
                        {Number(user.verificationEvidence.location.lat).toFixed(5)}, {Number(user.verificationEvidence.location.lng).toFixed(5)}
                        {' '}(Â±{Math.round(user.verificationEvidence.location.accuracy || 0)}m)
                      </div>
                      <a href={`https://www.google.com/maps?q=${user.verificationEvidence.location.lat},${user.verificationEvidence.location.lng}`}
                        target="_blank" rel="noreferrer"
                        className="text-[9px] bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 px-2 py-1 rounded border border-cyan-500/30 font-bold inline-block">
                        ðŸ—ºï¸ Open in Google Maps
                      </a>
                    </div>
                  )}

                  {/* DEVICE / NETWORK */}
                  {user.verificationEvidence.device && Object.keys(user.verificationEvidence.device).length > 0 && (
                    <EvidenceBox title="ðŸ’» Device" color="text-emerald-400" data={user.verificationEvidence.device} />
                  )}
                  {user.verificationEvidence.network && Object.keys(user.verificationEvidence.network).length > 0 && (
                    <EvidenceBox title="ðŸŒ Network" color="text-cyan-400" data={user.verificationEvidence.network} />
                  )}
                </div>
              )}

              {/* ADMIN_LIVE_FEATURE_V1 â€” verification approve/reject */}
              {!isAdminUser && user.verificationEvidence && !user.verificationApproved && (
                <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/30">
                  <div className="col-span-2 text-[10px] font-black text-purple-400 uppercase tracking-widest">
                    Verification Approval Required
                  </div>
                  <button onClick={() => handleVerifyApprove(true)} disabled={busy} className="py-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 text-white font-black text-xs disabled:opacity-50">
                    Approve Verification
                  </button>
                  <button onClick={() => handleVerifyApprove(false)} disabled={busy} className="py-2 rounded-lg bg-gradient-to-r from-red-500 to-rose-500 text-white font-black text-xs disabled:opacity-50">
                    Reject Verification
                  </button>
                </div>
              )}
              {user.verificationApproved && (
                <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30 text-green-300 text-xs font-bold">
                  Verification approved{user.verificationApprovedAt ? ' at ' + new Date(user.verificationApprovedAt).toLocaleString() : ''}
                </div>
              )}

              {/* APPROVAL NOTE */}
              {user.approvalNote && (
                <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3">
                  <div className="text-[10px] font-black text-cyan-400 mb-1">Admin Note</div>
                  <div className="text-sm text-zinc-300">{user.approvalNote}</div>
                </div>
              )}

              {/* SEND REMINDER â€” only for non-admin (admin doesn't need reminders) */}
              {!isAdminUser && (
                <div>
                  <div className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-2">ðŸ“£ Send Reminder (shows on user's page)</div>
                  <div className="flex gap-2">
                    <input
                      className="input flex-1 text-sm"
                      placeholder="e.g. Please upload a clearer National ID..."
                      value={reminderText}
                      onChange={e => setReminderText(e.target.value)}
                    />
                    <button
                      onClick={handleRemind}
                      disabled={busy || !reminderText.trim()}
                      className="px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-black font-bold text-sm disabled:opacity-50"
                    >
                      Send
                    </button>
                    {user.reminderText && (
                      <button
                        onClick={handleClearReminder}
                        disabled={busy}
                        className="px-3 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-300 text-xs border border-red-500/30"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {user.reminderText && (
                    <div className="mt-2 text-[11px] text-orange-300/70 italic">Current: "{user.reminderText}"</div>
                  )}
                </div>
              )}

              {/* SUSPENSION â€” hidden for admin */}
              {!isAdminUser && (
                <div>
                  <div className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-2">
                    {user.isSuspended ? 'ðŸš« Suspended Until ' + new Date(user.suspensionUntil).toLocaleString() : 'ðŸš« Suspend This User'}
                  </div>
                  {user.isSuspended ? (
                    <div className="space-y-2">
                      {user.suspensionReason && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2 text-xs text-red-300">
                          <strong>Reason:</strong> {user.suspensionReason}
                        </div>
                      )}
                      <button
                        onClick={handleUnsuspend}
                        disabled={busy}
                        className="w-full py-2 rounded-xl bg-green-500 hover:bg-green-400 text-black font-black text-sm disabled:opacity-50"
                      >
                        âœ… Lift Suspension Now
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2 flex-wrap">
                        {[1, 6, 24, 72, 168, 720].map(h => (
                          <button
                            key={h}
                            onClick={() => setSuspendHours(h)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${suspendHours === h ? 'bg-red-500 text-white' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
                          >
                            {h < 24 ? h + 'h' : h === 168 ? '1wk' : h === 720 ? '30d' : (h / 24) + 'd'}
                          </button>
                        ))}
                      </div>
                      <input
                        className="input text-sm"
                        placeholder="Reason for suspension (optional)"
                        value={suspendReason}
                        onChange={e => setSuspendReason(e.target.value)}
                      />
                      <button
                        onClick={handleSuspend}
                        disabled={busy}
                        className="w-full py-2 rounded-xl bg-red-500 hover:bg-red-400 text-white font-black text-sm disabled:opacity-50"
                      >
                        ðŸš« Suspend for {suspendHours}h
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* APPROVE / REJECT â€” hidden for admin (already approved) */}
              {!isAdminUser && user.status === 'pending' && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                  <button
                    onClick={() => onUpdate(user._id, 'approved')}
                    disabled={busy}
                    className="py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-black text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={16} /> Approve
                  </button>
                  <button
                    onClick={() => onUpdate(user._id, 'rejected')}
                    disabled={busy}
                    className="py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 text-white font-black text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Ban size={16} /> Reject
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
function PaymentRow({ payment, onUpdate, onPreview }) {
  return (
    <div className="glass p-4 rounded-xl flex flex-wrap items-center gap-3 border-l-4 border-yellow-400/50">
      <div className="flex-1 min-w-[200px]">
        <div className="font-bold text-white">{payment.user?.name || 'Unknown'}</div>
        <div className="text-xs text-zinc-400">{payment.amount} {payment.method === 'Payoneer' ? 'USD' : 'ETB'} via {payment.method}</div>
      </div>
      <span className={`text-[10px] font-black px-2 py-1 rounded-full uppercase ${
        payment.status === 'approved' ? 'bg-green-500/20 text-green-400' :
        payment.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
        {payment.status}
      </span>
      <a href={payment.screenshotUrl} target="_blank" rel="noreferrer" className="text-xs text-cyan-400 hover:underline">View Proof</a>
      <div className="flex gap-1 ml-auto">
        {payment.screenshotUrl && (
          <button onClick={() => onPreview?.({ url: payment.screenshotUrl, title: 'Payment Proof Â· ' + (payment.user?.name || ''), user: { ...payment.user, _id: payment._id }, type: 'payment' })} className="px-2 py-1 rounded bg-yellow-500/20 hover:bg-yellow-500/40 text-yellow-400 text-xs font-bold flex items-center gap-1">
            <Eye size={12} /> Review
          </button>
        )}
      </div>
    </div>
  );
}

function EvidenceBox({ title, color = 'text-cyan-400', data }) {
  if (!data || typeof data !== 'object') return null;
  const entries = Object.entries(data).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (!entries.length) return null;
  return (
    <div>
      <div className={`text-xs font-black uppercase mb-2 ${color}`}>{title}</div>
      <div className="bg-black/40 rounded-lg p-3 border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
        {entries.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2 text-[10px] py-0.5 border-b border-white/5">
            <span className="text-zinc-500 uppercase">{k}</span>
            <span className="text-white font-mono truncate text-right">
              {typeof v === 'object' ? JSON.stringify(v) : String(v)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
function EmergencyRow({ emergency: em, expanded, onExpand, onUpdate, onOpenLightbox }) {
  const sevColors = {
    critical: 'border-red-500 bg-red-500/10',
    high: 'border-orange-500 bg-orange-500/10',
    medium: 'border-yellow-500 bg-yellow-500/10',
    low: 'border-green-500 bg-green-500/10',
  };
  const ev = em.evidence || {};
  const snapshots = ev.snapshots || [];
  const audioFiles = ev.audioFiles || [];
  const hasEvidence = snapshots.length > 0 || audioFiles.length > 0 || ev.videoFile || ev.location || Object.keys(ev.device || {}).length > 0;

  return (
    <div className={`glass rounded-xl border-l-4 overflow-hidden ${sevColors[em.severity] || 'border-zinc-500'}`}>
      {/* HEADER */}
      <div className="p-4 flex flex-wrap items-center gap-3 cursor-pointer" onClick={onExpand}>
        <ShieldAlert size={20} className="text-red-400 shrink-0" />
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-400 to-orange-500 flex items-center justify-center text-white font-black shrink-0 overflow-hidden shadow-lg">
          {em.user?.avatar ? <img src={em.user.avatar} alt="" className="w-full h-full object-cover" /> : (em.user?.name || 'G').charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="font-bold text-white flex items-center gap-2 flex-wrap">
            {em.user?.name || 'Guest Visitor'}
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
              em.status === 'new' ? 'bg-red-500 text-white animate-pulse' :
              em.status === 'acknowledged' ? 'bg-yellow-500 text-black' : 'bg-green-500 text-black'}`}>
              {em.status.toUpperCase()}
            </span>
            {hasEvidence && (
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                <Eye size={10} /> {snapshots.length}ðŸ“· {audioFiles.length > 0 && `${audioFiles.length}ðŸŽ¤`} {ev.videoFile && 'ðŸŽ¥'} {ev.location && 'ðŸ“'}
              </span>
            )}
          </div>
          <div className="text-xs text-zinc-400">{em.reason} Â· {new Date(em.createdAt).toLocaleString()}</div>
        </div>
        <span className="text-[10px] font-black px-2 py-1 rounded-full uppercase bg-black/50">
          {em.severity}
        </span>
        <ChevronRight size={16} className={`text-zinc-400 transition-transform ${expanded ? 'rotate-90' : ''}`} />
      </div>

      {/* EXPANDED EVIDENCE VIEW */}
      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="border-t border-white/10"
        >
          <div className="p-4 space-y-5">

            {/* USER INFO STRIP */}
            {/* ðŸš¨ USER INFO STRIP (Handles Guests) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <div className="bg-black/40 rounded-lg p-2 border border-white/5">
                <div className="text-[9px] text-zinc-500 uppercase">Identity</div>
                <div className="text-xs text-white font-bold">{em.user?.name || 'Guest Visitor'}</div>
              </div>
              <div className="bg-black/40 rounded-lg p-2 border border-white/5">
                <div className="text-[9px] text-zinc-500 uppercase">Email</div>
                <div className="text-xs text-white font-bold truncate">{em.user?.email || 'Not Logged In'}</div>
              </div>
              <div className="bg-black/40 rounded-lg p-2 border border-white/5">
                <div className="text-[9px] text-zinc-500 uppercase">Phone</div>
                <div className="text-xs text-white font-bold">{em.user?.phone || 'â€”'}</div>
              </div>
              <div className="bg-black/40 rounded-lg p-2 border border-white/5">
                <div className="text-[9px] text-zinc-500 uppercase">Plan</div>
                <div className="text-xs text-white font-bold uppercase">{em.user?.plan || 'Guest'} Â· {em.user?.status || 'Anonymous'}</div>
              </div>
            </div>

            {/* ðŸ“· CAMERA SNAPSHOTS GALLERY */}
            {snapshots.length > 0 && (
              <div>
                <div className="text-xs font-black text-cyan-400 uppercase mb-2 flex items-center gap-2">
                  ðŸ“· Camera Snapshots ({snapshots.length})
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {snapshots.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => onOpenLightbox?.(snapshots, i)}
                      className="relative group rounded-lg overflow-hidden border-2 border-cyan-400/30 hover:border-cyan-400 transition-all aspect-video bg-black"
                    >
                      <img
                        src={s.url}
                        alt={s.label || 'Snapshot'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                        <span className="text-[9px] text-white font-bold">
                          Click to enlarge Â· #{i + 1}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ðŸŽ¥ VIDEO */}
            {ev.videoFile && (
              <div>
                <div className="text-xs font-black text-pink-400 uppercase mb-2">ðŸŽ¥ Video Capture</div>
                <video
                  src={ev.videoFile}
                  controls
                  controlsList="nodownload"
                  className="w-full max-w-lg rounded-lg border border-pink-400/30 bg-black"
                />
                <a href={ev.videoFile} download className="text-[10px] text-green-400 hover:underline mt-1 inline-block">
                  â¬‡ Download video
                </a>
              </div>
            )}

            {/* ðŸŽ¤ AUDIO */}
            {audioFiles.length > 0 && (
              <div>
                <div className="text-xs font-black text-purple-400 uppercase mb-2">
                  ðŸŽ¤ Audio Recordings ({audioFiles.length})
                </div>
                <div className="space-y-2">
                  {audioFiles.map((a, i) => (
                    <div key={i} className="bg-black/40 rounded-lg p-3 border border-purple-400/20">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] text-purple-300 font-bold">
                          Recording #{i + 1} {a.duration ? `Â· ${a.duration}s` : ''}
                        </span>
                        <a href={a.url} download className="text-[10px] text-green-400 hover:underline">â¬‡ Download</a>
                      </div>
                      <audio src={a.url} controls className="w-full" preload="metadata" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ðŸ“ LOCATION */}
            {ev.location && ev.location.lat && (
              <div>
                <div className="text-xs font-black text-green-400 uppercase mb-2">ðŸ“ Location</div>
                <div className="bg-black/40 rounded-lg p-3 border border-green-400/20">
                  <div className="grid grid-cols-2 gap-2 mb-2 text-xs">
                    <div>
                      <span className="text-zinc-500">Latitude:</span>{' '}
                      <span className="text-white font-mono">{Number(ev.location.lat).toFixed(6)}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Longitude:</span>{' '}
                      <span className="text-white font-mono">{Number(ev.location.lng).toFixed(6)}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Accuracy:</span>{' '}
                      <span className="text-white">Â±{Math.round(ev.location.accuracy || 0)}m</span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Captured:</span>{' '}
                      <span className="text-white">{ev.location.timestamp ? new Date(ev.location.timestamp).toLocaleTimeString() : 'â€”'}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <a href={`https://www.google.com/maps?q=${ev.location.lat},${ev.location.lng}`}
                      target="_blank" rel="noreferrer"
                      className="text-xs bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 px-3 py-1.5 rounded-lg border border-cyan-500/30 font-bold">
                      ðŸ—ºï¸ Google Maps
                    </a>
                    <a href={`https://www.openstreetmap.org/?mlat=${ev.location.lat}&mlon=${ev.location.lng}#map=15/${ev.location.lat}/${ev.location.lng}`}
                      target="_blank" rel="noreferrer"
                      className="text-xs bg-green-500/20 hover:bg-green-500/40 text-green-300 px-3 py-1.5 rounded-lg border border-green-500/30 font-bold">
                      ðŸ—ºï¸ OpenStreetMap
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* ðŸ’» NETWORK */}
            {ev.network && Object.keys(ev.network).length > 0 && (
              <EvidenceBox title="ðŸŒ Network" color="text-cyan-400" data={ev.network} />
            )}

            {/* ðŸ’» DEVICE */}
            {ev.device && Object.keys(ev.device).length > 0 && (
              <EvidenceBox title="ðŸ’» Device Fingerprint" color="text-emerald-400" data={ev.device} />
            )}

            {/* ðŸ” FINGERPRINT */}
            {ev.fingerprint && Object.keys(ev.fingerprint).length > 0 && (
              <EvidenceBox title="ðŸ” Browser Fingerprint" color="text-purple-400" data={ev.fingerprint} />
            )}

            {/* â± TIMELINE */}
            {ev.timeline && ev.timeline.length > 0 && (
              <div>
                <div className="text-xs font-black text-yellow-400 uppercase mb-2">â± Event Timeline</div>
                <div className="bg-black/40 rounded-lg p-2 border border-yellow-400/20 max-h-40 overflow-y-auto">
                  {ev.timeline.map((t, i) => (
                    <div key={i} className="flex gap-2 text-[10px] py-1 border-b border-white/5 last:border-0">
                      <span className="text-yellow-400 font-mono shrink-0">
                        {t.timestamp ? new Date(t.timestamp).toLocaleTimeString() : 'â€”'}
                      </span>
                      <span className="text-zinc-300">{t.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ACTIONS */}
            <div className="flex gap-2 pt-2 border-t border-white/10 flex-wrap">
              {em.status === 'new' && (
                <button
                  onClick={() => onUpdate(em._id, { status: 'acknowledged' })}
                  className="px-3 py-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/40 text-yellow-400 text-xs font-bold border border-yellow-500/30"
                >
                  âœ” Acknowledge
                </button>
              )}
              {em.status !== 'resolved' && (
                <button
                  onClick={() => onUpdate(em._id, { status: 'resolved' })}
                  className="px-3 py-1.5 rounded-lg bg-green-500/20 hover:bg-green-500/40 text-green-400 text-xs font-bold border border-green-500/30"
                >
                  âœ… Resolve
                </button>
              )}
              <button
                onClick={async () => {
                  if (!confirm('Delete this alert and all its evidence?')) return;
                  await api.delete(`/emergency/${em._id}`);
                  window.location.reload();
                }}
                className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-red-400 text-xs font-bold border border-red-500/30 ml-auto"
              >
                ðŸ—‘ï¸ Delete Alert
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
function CapabilityCard({ cap, onManage }) {
  const Icon = getIcon(cap.iconName);
  return (
    <div className="relative glass p-4 rounded-xl overflow-hidden border border-purple-500/20">
      <div className={`absolute inset-0 bg-gradient-to-br ${cap.gradient} opacity-10`} />
      <div className="relative flex items-center gap-2 mb-2">
        <div className={`p-2 rounded-lg bg-gradient-to-br ${cap.gradient}`}>
          <Icon size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white truncate">{cap.title}</div>
          <div className="text-[10px] text-zinc-500">{cap.items?.length || 0} components Â· {cap.isPublic ? 'public' : 'private'}</div>
        </div>
      </div>
      <div className="relative flex flex-wrap gap-1 mb-2">
        {cap.items?.slice(0, 3).map(i => (
          <span key={i} className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded text-zinc-300">{i}</span>
        ))}
        {(cap.items?.length || 0) > 3 && <span className="text-[9px] text-zinc-500">+{cap.items.length - 3}</span>}
      </div>
      <button onClick={onManage} className="relative w-full py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/40 text-purple-300 text-xs font-bold flex items-center justify-center gap-1">
        <LayoutGrid size={12} /> Manage Content
      </button>
    </div>
  );
}

function PromotionCard({ promo, index, onEdit }) {
  return (
    <div className="relative glass p-4 rounded-xl overflow-hidden border border-pink-500/20">
      <div className={`absolute inset-0 bg-gradient-to-br ${promo.gradient} opacity-10`} />
      <div className="relative flex items-center gap-2 mb-2">
        <span className="text-xs font-black text-pink-400">#{index + 1}</span>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white truncate">{promo.title}</div>
          <div className="text-[10px] text-zinc-500 truncate">{promo.tagline}</div>
        </div>
      </div>
      <div className="relative flex gap-2">
        <button onClick={onEdit} className="flex-1 py-1.5 rounded-lg bg-pink-500/20 hover:bg-pink-500/40 text-pink-300 text-xs font-bold flex items-center justify-center gap-1">
          <Pencil size={12} /> Edit
        </button>
      </div>
    </div>
  );
}

function SidebarTab({ onChanged }) {
  const [links, setLinks] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const load = () => api.get('/sidebar').then(r => setLinks(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <SectionHeader icon={LayoutGrid} title="Sidebar Links" count={links.length} color="from-indigo-500 to-purple-500" inline />
        <button onClick={() => setShowAdd(true)} className="cyber-btn">
          <span className="cyber-btn-inner text-xs"><Plus size={14} /> Add Link</span>
        </button>
      </div>
      <div className="space-y-2">
        {links.map(link => {
          const Icon = getIcon(link.iconName);
          return (
            <div key={link._id} className="glass p-3 rounded-xl flex items-center gap-3 border-l-4 border-indigo-400/50">
              <div className={`p-2 rounded-lg bg-gradient-to-br ${link.gradient}`}>
                <Icon size={16} className="text-white" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-white">{link.label}</div>
                <div className="text-xs text-zinc-400">{link.url} {link.isPremium && 'Â· ðŸ”’ premium'}</div>
              </div>
              <button onClick={() => setEditing(link)} className="text-cyan-400 hover:text-cyan-300 p-1">
                <Pencil size={14} />
              </button>
              <button onClick={async () => {
                if (!confirm(`Delete "${link.label}"?`)) return;
                await api.delete(`/sidebar/${link._id}`);
                load(); onChanged?.();
              }} className="text-red-400 hover:text-red-300 p-1">
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      {(editing || showAdd) && (
        <SidebarLinkEditorWrapper
          link={editing}
          onClose={() => { setEditing(null); setShowAdd(false); }}
          onSaved={() => { setEditing(null); setShowAdd(false); load(); onChanged?.(); }}
        />
      )}
    </div>
  );
}

// Lazy wrapper so file doesn't need to exist yet
function SidebarLinkEditorWrapper({ link, onClose, onSaved }) {
  const [Editor, setEditor] = useState(null);
  useEffect(() => {
    import('../components/SidebarLinkEditor').then(m => setEditor(() => m.default)).catch(() => setEditor(() => null));
  }, []);
  if (!Editor) return null;
  return <Editor link={link} onClose={onClose} onSaved={onSaved} />;
}







