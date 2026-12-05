import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Upload, Camera, Fingerprint, ShieldCheck, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      let avatarUrl = user?.avatar;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const { data } = await api.post('/uploads', fd);
        avatarUrl = data.url;
      }
      const { data } = await api.patch('/auth/me', { name, bio, avatar: avatarUrl });
      setUser(data);
      toast.success('Profile updated successfully');
      setFile(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setBusy(false);
    }
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) setFile(e.target.files[0]);
  };

  const previewUrl = file ? URL.createObjectURL(file) : user?.avatar;

  return (
    <div className="max-w-2xl mx-auto space-y-8 mt-10 relative">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, rotateX: 20 }}
        animate={{ opacity: 1, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.8, type: 'spring' }}
        className="relative"
      >
        <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-3xl blur-md opacity-70 animate-pulse" />
        <div className="relative bg-panel/90 backdrop-blur-2xl p-8 rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
          <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />

          <div className="relative z-10 flex flex-col items-center mb-8">
            <div className="relative group cursor-pointer">
              <div className="absolute inset-0 bg-gradient-to-tr from-cyan-400 to-pink-500 rounded-full blur-lg opacity-60 group-hover:opacity-100 transition duration-500" />
              <motion.div
                animate={{ borderRadius: ["40% 60% 70% 30% / 40% 50% 60% 50%", "70% 30% 50% 50% / 30% 30% 70% 70%", "100% 60% 60% 100% / 100% 100% 60% 60%"] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-32 h-32 bg-ink border-4 border-white/20 flex items-center justify-center overflow-hidden z-10"
              >
                {previewUrl ? (
                  <img src={previewUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                )}
                <label className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer">
                  <Camera size={24} className="text-white mb-2" />
                  <span className="text-xs text-white font-bold">CHANGE</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </label>
              </motion.div>
            </div>

            <h1 className="text-3xl font-black text-white mt-6">{user?.name}</h1>
            <p className="text-cyan-400 font-medium tracking-widest uppercase text-xs mt-2">
              {user?.role === 'admin' ? 'System Administrator' : user?.plan === 'premium' ? 'Premium Member' : 'Free Member'}
            </p>
          </div>

          <form onSubmit={handleSave} className="relative z-10 space-y-6">
            <div>
              <label className="label text-cyan-400 font-bold">Display Name</label>
              <input
                className="input bg-black/50 border-white/10 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all font-medium"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label text-purple-400 font-bold">Biography</label>
              <textarea
                rows={4}
                className="input bg-black/50 border-white/10 focus:border-purple-400 focus:ring-1 focus:ring-purple-400 transition-all font-medium"
                placeholder="Tell the world who you are..."
                value={bio}
                onChange={e => setBio(e.target.value)}
              />
            </div>

            <button
              className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 text-white font-black text-lg shadow-[0_0_30px_rgba(124,92,255,0.4)] hover:shadow-[0_0_50px_rgba(34,211,238,0.6)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              disabled={busy}
            >
              {busy ? 'UPDATING IDENTITY...' : 'SAVE IDENTITY'}
            </button>
          </form>
        </div>
      </motion.div>

      {/* 🔐 BIOMETRIC LOGIN SECTION */}
      <BiometricSection user={user} />
    </div>
  );
}

function BiometricSection({ user }) {
  const [devices, setDevices] = useState([]);
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(false);
  const [origin, setOrigin] = useState('');
  const [secure, setSecure] = useState(false);

  const isEligible = user?.plan === 'premium' || user?.role === 'admin';

  useEffect(() => {
    // Check WebAuthn support and security context
    try {
      setSupported(browserSupportsWebAuthn());
      setOrigin(window.location.origin);
      setSecure(window.isSecureContext);
    } catch (e) {
      setSupported(false);
    }
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      const { data } = await api.get('/webauthn/devices');
      setDevices(data);
    } catch {}
  };

  const enableFingerprint = async () => {
    if (!supported) {
      toast.error('Your browser does not support WebAuthn');
      return;
    }
    if (!secure) {
      toast.error('Biometric requires HTTPS or localhost');
      return;
    }
    setBusy(true);
    try {
      // 1. Get challenge from backend
      const { data: options } = await api.post('/webauthn/register/start');

      // 2. Trigger native biometric (Windows Hello / Touch ID / Face ID)
      const regResponse = await startRegistration(options);

      // 3. Send response back to backend
      await api.post('/webauthn/register/finish', regResponse);

      toast.success('Fingerprint registered! You can now sign in with it.');
      loadDevices();
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        toast.error('Cancelled — no biometric given');
      } else if (err.name === 'InvalidStateError') {
        toast.error('This device is already registered');
      } else if (err.name === 'SecurityError') {
        toast.error('Security error — check that you opened via http://localhost:5173 (not 127.0.0.1 or an IP)');
      } else {
        toast.error(err.response?.data?.message || err.message || 'Setup failed');
      }
    } finally {
      setBusy(false);
    }
  };

  const removeDevice = async (id) => {
    if (!confirm('Remove this device from biometric login?')) return;
    try {
      await api.delete(`/webauthn/devices/${id}`);
      toast.success('Device removed');
      loadDevices();
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="relative">
      <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl blur-md opacity-40" />
      <div className="relative bg-black/90 backdrop-blur-xl p-6 rounded-2xl border border-white/10">

        <div className="flex items-center gap-2 mb-3">
          <Fingerprint className="text-cyan-400" size={22} />
          <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500">
            Biometric Login
          </h2>
        </div>

        <p className="text-sm text-zinc-400 mb-4">
          Sign in with your fingerprint or face — no password needed.
          {!isEligible && (
            <span className="block text-xs text-red-400 mt-2">
              ⚠️ Premium or Admin required to enable biometric login
            </span>
          )}
        </p>

        {/* Diagnostics */}
        <div className="mb-4 text-[10px] font-mono bg-white/5 rounded-lg p-3 space-y-1 border border-white/10">
          <div className="flex justify-between"><span className="text-zinc-500">Browser supports WebAuthn:</span><span className={supported ? 'text-green-400' : 'text-red-400'}>{supported ? '✅ yes' : '❌ no'}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Secure context (HTTPS/localhost):</span><span className={secure ? 'text-green-400' : 'text-red-400'}>{secure ? '✅ yes' : '❌ no'}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Current origin:</span><span className="text-cyan-400 truncate ml-2">{origin}</span></div>
          {origin && !origin.includes('localhost') && (
            <div className="text-red-400 mt-2">⚠️ You must access via <strong>http://localhost:5173</strong>, not 127.0.0.1 or an IP</div>
          )}
        </div>

        {!supported ? (
          <div className="text-xs text-red-400 p-3 bg-red-500/10 border border-red-500/30 rounded-xl mb-3">
            Your browser/device does not support WebAuthn biometric login.
            Try Chrome, Edge, Safari, or Firefox on a modern OS.
          </div>
        ) : !secure ? (
          <div className="text-xs text-red-400 p-3 bg-red-500/10 border border-red-500/30 rounded-xl mb-3">
            Biometric login requires HTTPS or localhost. You're on an insecure origin.
          </div>
        ) : (
          <button
            onClick={enableFingerprint}
            disabled={busy || !isEligible}
            className="w-full relative group overflow-hidden rounded-xl p-[2px] disabled:opacity-50 mb-3"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 animate-shifting-gradient" />
            <div className="relative bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl transition-all group-hover:bg-transparent flex items-center justify-center gap-2">
              <Fingerprint size={18} className={busy ? 'animate-pulse text-cyan-400' : 'text-cyan-400'} />
              <span className="text-white font-black tracking-widest uppercase text-sm">
                {busy ? 'Waiting for biometric...' : 'Register This Device'}
              </span>
            </div>
          </button>
        )}

        {devices.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold">
              Registered Devices ({devices.length})
            </p>
            {devices.map(d => (
              <div key={d._id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <ShieldCheck size={16} className="text-green-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-white truncate">{d.deviceLabel || 'Unknown device'}</div>
                  <div className="text-[10px] text-zinc-500">Added {new Date(d.createdAt).toLocaleDateString()}</div>
                </div>
                <button onClick={() => removeDevice(d._id)} className="text-red-400 hover:text-red-300 p-1">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {devices.length === 0 && supported && secure && isEligible && (
          <p className="text-[10px] text-zinc-500 text-center mt-2">
            No devices registered yet. Click the button above to enroll.
          </p>
        )}
      </div>
    </div>
  );
}