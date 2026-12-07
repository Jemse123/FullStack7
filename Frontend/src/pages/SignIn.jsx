import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Mail, ArrowRight, Fingerprint, ShieldCheck } from 'lucide-react';
import { startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import BiometricPromptModal from '../components/BiometricPromptModal';

export default function SignIn() {
  const { login, setUser } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('password');
  const [bioBusy, setBioBusy] = useState(false);
  const [supportsWebAuthn] = useState(() => browserSupportsWebAuthn());

  // ðŸ†• Prompt state for after-login fingerprint enrollment
  const [showBioPrompt, setShowBioPrompt] = useState(false);
  const [pendingUser, setPendingUser] = useState(null);

  // Navigate based on user's role & status
  const navigateUser = (u) => { console.log('NAVIGATING USER WITH STATUS:', u.status);
    if (u.suspensionUntil && new Date(u.suspensionUntil) > new Date()) { nav('/suspended'); return; }
    if (u.status === 'blocked' || u.status === 'rejected') { nav('/signin'); return; }
    if (u.role === 'admin') { nav('/admin'); return; }
    if (!u.verificationEvidence) { nav('/verify'); return; }
    if (!u.nationalIdUrl || u.status !== 'approved') { nav('/pending'); return; }
    if (u.plan !== 'premium') { nav('/premium'); return; }
    window.location.href = '/dashboard';
  };

  // ðŸŽ¯ Check if we should show the biometric prompt after login
  const shouldPromptBiometric = (u) => {
    // Must be eligible (premium or admin)
    if (u.plan !== 'premium' && u.role !== 'admin') return false;
    // Must not already have fingerprint enabled
    if (u.webauthnEnabled) return false;
    // Browser must support
    if (!browserSupportsWebAuthn()) return false;
    // Must be secure context (localhost or https)
    if (!window.isSecureContext) return false;
    // User must not have dismissed "never" before
    if (localStorage.getItem('bioPromptNever') === 'true') return false;
    // User must not have dismissed "later" this session
    if (sessionStorage.getItem('bioPromptDismissed') === 'true') return false;
    return true;
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const loggedInUser = await login(email, password);

      // ðŸ†• Show biometric enrollment prompt if eligible
      if (shouldPromptBiometric(loggedInUser)) {
        setPendingUser(loggedInUser);
        setShowBioPrompt(true);
        // Navigation happens after user responds to the prompt
      } else {
        navigateUser(loggedInUser);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  // ðŸ†• Handle biometric prompt response
  const handleBioPromptDone = async ({ enabled, never }) => {
    setShowBioPrompt(false);

    if (never) {
      localStorage.setItem('bioPromptNever', 'true');
    } else if (!enabled) {
      // "Later" â€” dismiss for this session
      sessionStorage.setItem('bioPromptDismissed', 'true');
    } else {
      // Successfully enabled â€” refresh user data so webauthnEnabled is up to date
      try {
        const { data: fresh } = await api.get('/auth/me');
        setUser(fresh);
      } catch {}
    }

    // Navigate the pending user
    if (pendingUser) navigateUser(pendingUser);
    setPendingUser(null);
  };

  const handleFingerprintLogin = async () => {
    if (!supportsWebAuthn) {
      toast.error('Your device/browser does not support biometric login');
      return;
    }
    if (!email.trim()) {
      toast.error('Enter your email first');
      return;
    }
    setBioBusy(true);
    try {
      const { data: options } = await api.post('/webauthn/auth/start', { email: email.trim() });
      const authResponse = await startAuthentication(options);
      const { data } = await api.post('/webauthn/auth/finish', {
        userId: options.userId,
        ...authResponse,
      });

      localStorage.setItem('token', data.token);
      setUser(data.user);
      navigateUser(data.user);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        toast.error('Biometric prompt cancelled');
      } else if (err.response?.status === 400 && String(err.response?.data?.message).includes('not enabled')) {
        toast.error('No fingerprint registered yet. Go to Profile â†’ Biometric Login to enroll this device first.', { duration: 6000 });
      } else if (err.name === 'SecurityError') {
        toast.error('Access this site via http://localhost:5173 (not 127.0.0.1 or an IP)');
      } else {
        toast.error(err.response?.data?.message || err.message || 'Fingerprint login failed');
      }
    } finally {
      setBioBusy(false);
    }
  };

  return (
    <>
      <div className="min-h-[80vh] flex items-center justify-center relative z-10 perspective-1000 px-4">
        <motion.div
          initial={{ opacity: 0, y: 50, rotateX: 20 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.8, type: 'spring' }}
          className="relative w-full max-w-md"
        >
          <div className="glowing-conic-border" />
          <div className="relative bg-black/85 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden z-10">

            <div className="absolute top-[-50px] left-[-50px] w-40 h-40 bg-cyan-500/20 blur-3xl rounded-full pointer-events-none" />
            <div className="absolute bottom-[-50px] right-[-50px] w-40 h-40 bg-pink-500/20 blur-3xl rounded-full pointer-events-none" />

            <div className="text-center mb-6 relative z-10">
              <motion.h1
                animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
              >
                Welcome Back
              </motion.h1>
              <p className="text-zinc-400 text-xs mt-2 uppercase tracking-widest font-bold flex items-center justify-center gap-2">
                <ShieldCheck size={12} className="text-cyan-400" /> Secure Login
              </p>
            </div>

            {/* Toggle Mode */}
            <div className="flex gap-2 mb-5 p-1 bg-black/50 rounded-2xl border border-white/10 relative z-10">
              <button
                onClick={() => setMode('password')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${mode === 'password' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <Mail size={12} /> Password
              </button>
              <button
                onClick={() => setMode('fingerprint')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${mode === 'fingerprint' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <Fingerprint size={12} /> Fingerprint
              </button>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'password' ? (
                <motion.form
                  key="password"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={submit}
                  className="space-y-4 relative z-10"
                >
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail size={18} className="text-cyan-400 group-focus-within:animate-pulse" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      placeholder="Email Address"
                      className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
                    />
                  </div>

                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock size={18} className="text-pink-400 group-focus-within:animate-pulse" />
                    </div>
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      placeholder="Password"
                      className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
                    />
                  </div>

                  <button className="w-full relative group overflow-hidden rounded-xl p-[2px] mt-4" disabled={busy}>
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient" />
                    <div className="relative bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl transition-all group-hover:bg-transparent flex items-center justify-center gap-2">
                      <span className="text-white font-black tracking-widest uppercase">{busy ? 'Authenticating...' : 'Sign In'}</span>
                      {!busy && <ArrowRight size={18} className="text-white group-hover:translate-x-2 transition-transform" />}
                    </div>
                  </button>
                </motion.form>
              ) : (
                <motion.div
                  key="fingerprint"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 relative z-10"
                >
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail size={18} className="text-cyan-400" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      placeholder="Your email address"
                      className="neon-input w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-zinc-500 font-medium"
                    />
                  </div>

                  {!supportsWebAuthn ? (
                    <div className="text-xs text-red-400 text-center p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
                      This device or browser does not support biometric login.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFingerprintLogin}
                      disabled={bioBusy || !email.trim()}
                      className="w-full relative group overflow-hidden rounded-xl p-[2px] mt-4 disabled:opacity-50"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 animate-shifting-gradient" />
                      <div className="relative bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl transition-all group-hover:bg-transparent flex items-center justify-center gap-2">
                        <Fingerprint size={22} className={`text-cyan-400 ${bioBusy ? 'animate-pulse' : 'group-hover:scale-110'} transition-transform`} />
                        <span className="text-white font-black tracking-widest uppercase">{bioBusy ? 'Scanning...' : 'Sign In with Fingerprint'}</span>
                      </div>
                    </button>
                  )}

                  <p className="text-[10px] text-zinc-500 text-center">
                    Uses Windows Hello, Touch ID, or your device's biometric sensor.
                    <br />
                    <strong className="text-cyan-400">First time?</strong> Go to your <strong>Profile</strong> page â†’ Biometric Login â†’ Register This Device.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-sm text-zinc-400 text-center mt-6 relative z-10">
              No account? <Link to="/signup" className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500 font-bold hover:underline">Create one now</Link>
            </p>
          {/* Guest encrypted teaser â€” ENCRYPTED_PREVIEW_INSERTED */}
          <div className="mt-4 encrypted-card p-3">
            <div className="bio-scan-line" />
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/20 border border-red-500/40">
                <Lock size={14} className="text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="encrypted-text text-[10px] font-bold text-red-400 tracking-widest uppercase">
                  Encrypted Content
                </div>
                <div className="text-[10px] text-zinc-500">Sign in to unlock premium data</div>
              </div>
            </div>
          </div>
          </div>
        </motion.div>
      </div>

      {/* ðŸŽ¯ AUTO-PROMPT after password login */}
      <BiometricPromptModal
        isOpen={showBioPrompt}
        user={pendingUser}
        onDone={handleBioPromptDone}
      />
    </>
  );
}




