import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Navigate } from 'react-router-dom';
import api from '../lib/api';
import PayPalButton from '../components/PayPalButton';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, Upload, CheckCircle, RefreshCw, ExternalLink, Globe, Zap, Copy, ShieldCheck, Box } from 'lucide-react';

export default function Premium() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const [methods, setMethods] = useState([]);
  const [activeMethod, setActiveMethod] = useState(null);
  const [amount, setAmount] = useState('500');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [myPayments, setMyPayments] = useState([]);
  const [copied, setCopied] = useState('');

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(''), 2000);
  };

  const checkStatus = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      if (data.plan === 'premium') {
        toast.success('Quantum Access Granted! Welcome to Premium.');
        nav('/dashboard');
      } else {
        toast.error('Still pending admin verification...');
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (user) {
      api.get('/payments').then(res => setMyPayments(res.data)).catch(() => {});
    }
    api.get('/premium-config').then(res => {
      const safeMethods = res.data.methods || [];
      setMethods(safeMethods);
      if (safeMethods.length > 0) {
        setActiveMethod(safeMethods[0]);
        setAmount(safeMethods[0].category === 'international' ? '10' : '500');
      }
    }).catch(() => {});
  }, [user]);

  const handleMethodSelect = (m) => {
    setActiveMethod(m);
    setAmount(m.amount ? String(m.amount) : (m.category === 'international' ? '10' : '500'));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return nav('/signin');
    if (!file) return toast.error('Please upload the payment screenshot');
    if (!activeMethod) return;

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const uploadRes = await api.post('/uploads', fd);
      await api.post('/payments', {
        method: activeMethod.name,
        amount: Number(amount),
        screenshotUrl: uploadRes.data.url
      });
      toast.success('Payment proof submitted for review!');
      setFile(null);
      const pRes = await api.get('/payments');
      setMyPayments(pRes.data);
    } catch (err) {
      toast.error('Failed to submit payment');
    } finally {
      setBusy(false);
    }
  };

  if (!user) return <Navigate to="/signin" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (!user.nationalIdUrl || user.status !== 'approved') return <Navigate to="/pending" replace />;

  if (user.plan === 'premium') {
    return (
      <div className="max-w-md mx-auto glass p-8 text-center space-y-4 mt-10 border-cyan-500/50 shadow-[0_0_50px_rgba(34,211,238,0.3)]">
        <CheckCircle size={64} className="mx-auto text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.8)]" />
        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">Quantum Access Granted</h1>
        <p className="text-zinc-400">Your account is fully upgraded.</p>
        <button onClick={() => nav('/dashboard')} className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-black uppercase tracking-widest transition-all">Enter Dashboard</button>
      </div>
    );
  }

  const pendingPayment = myPayments.find(p => p.status === 'pending');

  if (pendingPayment) {
    return (
      <div className="max-w-md mx-auto glass p-8 text-center space-y-4 mt-10 border-yellow-500/50 shadow-[0_0_50px_rgba(234,179,8,0.2)]">
        <div className="w-20 h-20 bg-yellow-500/10 text-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-yellow-500/30">
          <RefreshCw size={32} className="animate-spin" />
        </div>
        <h1 className="text-2xl font-black text-white">Verifying Transaction</h1>
        <p className="text-zinc-400 text-sm">Your payment of <strong className="text-white">{pendingPayment.amount} {pendingPayment.method === 'Payoneer' ? 'USD' : 'ETB'}</strong> via {pendingPayment.method} is being processed by the network.</p>
        <button onClick={checkStatus} className="mt-4 px-6 py-2 rounded-lg bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 font-bold hover:bg-yellow-500/30 transition-all inline-flex items-center gap-2">
          <RefreshCw size={16} /> Sync Status
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-20 px-4">
      <div className="text-center mb-10 mt-6 relative">
        <div className="absolute inset-0 bg-cyan-500/20 blur-3xl rounded-full" />
        <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_30px_rgba(236,72,153,0.4)]">
          THE QUANTUM VAULT
        </h1>
        <p className="text-zinc-400 mt-2 uppercase tracking-[0.3em] font-bold text-xs flex items-center justify-center gap-2">
          <ShieldCheck size={14} className="text-cyan-400" /> Secure Premium Access Node
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="text-cyan-400" size={20} />
            <h2 className="text-xl font-black text-white tracking-widest">SELECT GATEWAY</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {methods.map((m) => (
              <div
                key={m.id}
                onClick={() => handleMethodSelect(m)}
                className={`relative cursor-pointer p-4 rounded-xl border-2 transition-all duration-300 ${activeMethod?.id === m.id ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_30px_rgba(34,211,238,0.3)]' : 'border-white/10 bg-black/50 hover:border-white/30'}`}
              >
                {m.category === 'international' && (
                  <div className="absolute -top-2 -right-2 bg-pink-500 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(236,72,153,0.8)]">
                    Global
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${activeMethod?.id === m.id ? 'bg-cyan-400 text-black' : 'bg-white/10 text-zinc-400'}`}>
                    {m.category === 'international' ? <Globe size={20} /> : <Zap size={20} />}
                  </div>
                  <div>
                    <div className="font-black text-white">{m.name}</div>
                    <div className="text-[10px] text-zinc-500 uppercase">{m.category}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeMethod && (
              <motion.div
                key={activeMethod.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 border border-cyan-500/30 rounded-xl bg-black/80 backdrop-blur-xl overflow-hidden relative"
              >
                <div className="bg-cyan-500/10 px-4 py-2 border-b border-cyan-500/30 flex items-center justify-between">
                  <span className="text-xs font-black text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                    <Box size={14} /> Transfer Destination
                  </span>
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                </div>

                <div className="p-5 space-y-4 relative z-10">
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Account Name</div>
                    <div className="font-bold text-white text-lg">{activeMethod.accountName}</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Account Number / ID</div>
                    <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-lg p-3">
                      <span className="font-mono text-cyan-300 text-xl select-all">{activeMethod.accountNumber}</span>
                      <button onClick={() => handleCopy(activeMethod.accountNumber)} className="p-2 bg-cyan-500/20 hover:bg-cyan-500/40 rounded-md text-cyan-300 transition-all">
                        {copied === activeMethod.accountNumber ? <CheckCircle size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                  </div>

                  {activeMethod.note && <p className="text-xs text-zinc-400 italic">"{activeMethod.note}"</p>}

                  <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3 text-center my-3">
                    <div className="text-[10px] text-cyan-400 uppercase tracking-widest font-bold mb-1">Required Amount</div>
                    <div className="text-2xl font-black text-white">{activeMethod.amount || 500} {activeMethod.currency || 'ETB'}</div>
                  </div>

                  {activeMethod.link && (
                    <a href={activeMethod.link} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all border border-white/10">
                      Launch {activeMethod.name} App <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          <div className="sticky top-24 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Globe className="text-blue-400" size={20} />
                <h2 className="text-xl font-black text-white tracking-widest">PAY WITH PAYPAL</h2>
              </div>
              <div onClick={async () => {
                try {
                  await api.post('/payments', {
                    method: 'PayPal',
                    amount: 5,
                    screenshotUrl: 'Pending-PayPal-' + Date.now()
                  });
                  toast.success('Redirecting to PayPal...');
                } catch (e) {}
              }}>
                <PayPalButton amount={5} currency="USD" />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-px bg-white/10 flex-1"></div>
              <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">OR MANUAL TRANSFER</span>
              <div className="h-px bg-white/10 flex-1"></div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-4">
                <Upload className="text-purple-400" size={20} />
                <h2 className="text-xl font-black text-white tracking-widest">VERIFY TRANSACTION</h2>
              </div>

              <form onSubmit={handleSubmit} className="border border-purple-500/30 rounded-2xl bg-gradient-to-b from-black/80 to-purple-900/20 backdrop-blur-xl p-6 shadow-[0_0_40px_rgba(124,92,255,0.15)]">
                <div className="mb-4">
                  <label className="text-[10px] font-black text-purple-400 uppercase tracking-widest block mb-2">Amount Sent ({activeMethod?.currency || 'ETB'})</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-400" size={18} />
                    <input type="number" className="w-full bg-black/50 border border-purple-500/30 rounded-xl py-3 pl-10 pr-4 text-white font-mono text-xl focus:outline-none focus:border-purple-400" value={amount} onChange={e => setAmount(e.target.value)} required />
                  </div>
                </div>

                <div className="mb-6">
                  <label className="text-[10px] font-black text-purple-400 uppercase tracking-widest block mb-2">Upload Proof of Payment</label>
                  <label className="relative flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-purple-500/40 rounded-xl cursor-pointer bg-purple-500/5 hover:bg-purple-500/10 hover:border-purple-400 transition-all group overflow-hidden">
                    <Upload size={32} className="text-purple-400 mb-2" />
                    <span className="text-sm font-bold text-white z-10">{file ? file.name : 'Click to select screenshot'}</span>
                    <span className="text-[10px] text-zinc-500 mt-1 z-10">PNG, JPG up to 5MB</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => setFile(e.target.files?.[0])} />
                  </label>
                </div>

                <button disabled={busy || !file} className="w-full relative group overflow-hidden rounded-xl p-[2px] disabled:opacity-50">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500" />
                  <div className="relative bg-black px-4 py-3 rounded-xl transition-all group-hover:bg-transparent flex items-center justify-center gap-2">
                    <ShieldCheck size={18} className="text-white" />
                    <span className="text-white font-black uppercase tracking-widest text-sm">{busy ? 'Transmitting...' : 'Transmit Proof'}</span>
                  </div>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

