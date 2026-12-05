import { useState, useEffect } from 'react';
import usePresence from '../hooks/usePresence';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Upload, ShieldAlert, Clock, CheckCircle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Pending() {
  usePresence();
  const { user, setUser, loading } = useAuth();
  const nav = useNavigate();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);

  // Auto-redirect when user becomes approved or is rejected
  useEffect(() => {
    if (loading) return;
    if (!user) { nav('/signin'); return; }
    if (user.role !== 'admin' && !user.verificationEvidence) { nav('/verify'); return; }

    if (user.role === 'admin') { nav('/admin'); return; }
    
    if (user.suspensionUntil && new Date(user.suspensionUntil) > new Date()) {
      nav('/suspended');
      return;
    }

    if (user.status === 'approved') {
      if (user.plan === 'premium') nav('/dashboard');
      else nav('/premium');
    }
  }, [user, nav, loading]);

  // Auto-poll every 15s to detect admin approval without manual refresh
  useEffect(() => {
    if (!user || user.status !== 'pending') return;
    const t = setInterval(async () => {
      try {
        const { data } = await api.get('/auth/me');
        setUser(data);
      } catch {}
    }, 15000);
    return () => clearInterval(t);
  }, [user, setUser]);

  // Handles uploading a new ID (works for both new users and rejected users)
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select your ID image');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/uploads', fd);
      
      // Update the user with the new ID URL
      const res = await api.patch('/auth/me', { nationalIdUrl: data.url });
      setUser(res.data);
      
      toast.success('ID submitted! Please wait for admin approval.');
      setFile(null);
    } catch (err) {
      toast.error('Upload failed');
    } finally { 
      setBusy(false); 
    }
  };

  if (loading) return <div className="p-10 text-center text-zinc-400">Loading...</div>;
  if (!user) return null;

  // ─── REJECTED (Allows Re-upload) ─────────────────────
  if (user.status === 'rejected') {
    return (
      <div className="max-w-md mx-auto glass p-8 text-center space-y-4 mt-10 border-red-500/30">
        <ShieldAlert size={48} className="mx-auto text-red-500" />
        <h1 className="text-2xl font-bold text-red-400">ID Rejected</h1>
        
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-sm text-red-200">
          <p className="font-bold mb-1">Admin Reason:</p>
          <p className="italic">"{user.rejectionReason || 'The uploaded ID was unclear or invalid.'}"</p>
        </div>

        <p className="text-zinc-400">Please upload a clear photo of your National ID to try again.</p>

        <form onSubmit={handleUpload} className="space-y-4 mt-4">
          <label className="flex flex-col items-center gap-2 px-4 py-8 rounded-xl border border-dashed border-white/20 cursor-pointer hover:border-accent transition bg-white/5">
            <Upload size={24} className="text-accent" />
            <span className="text-sm text-zinc-300">{file ? file.name : 'Click to upload New National ID'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={e => setFile(e.target.files?.[0])} />
          </label>

          <button className="btn-primary w-full" disabled={busy || !file}>
            {busy ? 'Uploading...' : 'Submit New ID for Review'}
          </button>
        </form>
      </div>
    );
  }

  // ─── WAITING FOR APPROVAL (ID uploaded) ─────────────────────
  if (user.nationalIdUrl) {
    const checkNow = async () => {
      setChecking(true);
      try {
        const { data } = await api.get('/auth/me');
        setUser(data);
        if (data.status === 'approved') {
          toast.success('🎉 Approved! Redirecting...');
        } else {
          toast('Still pending admin approval', { icon: '⏳' });
        }
      } catch { toast.error('Failed to check'); }
      finally { setChecking(false); }
    };

    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto glass p-8 text-center space-y-4 mt-10"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="w-20 h-20 mx-auto rounded-full bg-yellow-500/20 border-2 border-yellow-500 flex items-center justify-center mb-4"
        >
          <Clock size={40} className="text-yellow-400" />
        </motion.div>
        <h1 className="text-2xl font-bold">Waiting for Approval</h1>
        <p className="text-zinc-400">Your National ID has been submitted. An admin will review your account shortly.</p>
        
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 text-xs text-yellow-300">
          💡 This page auto-refreshes every 15 seconds. You'll be redirected the moment you're approved.
        </div>

        <button
          onClick={checkNow}
          disabled={checking}
          className="btn-ghost w-full flex items-center justify-center gap-2"
        >
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
          {checking ? 'Checking...' : 'Check Status Now'}
        </button>
      </motion.div>
    );
  }

  // ─── UPLOAD FORM (no ID yet) ─────────────────────
  return (
    <div className="max-w-md mx-auto glass p-6 space-y-6 text-center mt-10">
      <ShieldAlert size={48} className="mx-auto text-accent" />
      <div>
        <h1 className="text-2xl font-semibold">Verify Your Identity</h1>
        <p className="text-sm text-zinc-400 mt-2">
          To proceed, please upload a clear photo of your National ID. An admin will review it shortly.
        </p>
      </div>
      
      <form onSubmit={handleUpload} className="space-y-4">
        <label className="flex flex-col items-center gap-2 px-4 py-8 rounded-xl border border-dashed border-white/20 cursor-pointer hover:border-accent transition bg-white/5">
          <Upload size={24} className="text-accent" />
          <span className="text-sm text-zinc-300">{file ? file.name : 'Click to upload National ID'}</span>
          <input type="file" accept="image/*" className="hidden" onChange={e => setFile(e.target.files?.[0])} />
        </label>
        
        <button className="btn-primary w-full" disabled={busy || !file}>
          {busy ? 'Uploading...' : 'Submit for Review'}
        </button>
      </form>
    </div>
  );
}