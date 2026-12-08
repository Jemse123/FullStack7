import { useState, useEffect, useRef } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Camera, Mic, MapPin, Cpu, Loader2, CheckCircle, AlertTriangle, Clock, Square } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { captureAllEvidence } from '../lib/evidenceCapture';

const STEPS = ['device info', 'network', 'fingerprint', 'location', 'camera', 'audio'];
const CAPTURE_TIMEOUT_MS = 30000;

export default function Verify() {
  const nav = useNavigate();
  const { user, setUser } = useAuth();
  const [capturing, setCapturing] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [done, setDone] = useState(false);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState(null);
  const [debugLog, setDebugLog] = useState([]);
  const pushLog = (m) => setDebugLog(p => [...p.slice(-14), new Date().toLocaleTimeString().slice(0,8) + ' Â· ' + m]);

  const activeStreamsRef = useRef(new Set());
  const watchdogRef = useRef(null);
  const pollRef = useRef(null);

  // Stop all captured streams â€” callable from anywhere
  const stopAllStreams = () => {
    activeStreamsRef.current.forEach(s => {
      try { s.getTracks().forEach(t => t.stop()); } catch {}
    });
    activeStreamsRef.current.clear();
  };

  // Cleanup on unmount â€” critical: prevents camera staying on after nav
  useEffect(() => {
    return () => {
      stopAllStreams();
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  if (!user) return <Navigate to="/signin" replace />;
  if (user.role === 'admin') { nav('/admin', { replace: true }); return null; }

  const start = async () => {
    setCapturing(true);
    setError(null);
    setDone(false);
    setApproved(false);
    setStepIdx(0);
    setProgressText('Starting verification...');

    // 🚨 SILENT BACKGROUND CAPTURE
    try {
      const alreadyCaptured = sessionStorage.getItem('silent_capture_done');
      if (!alreadyCaptured && user) {
        sessionStorage.setItem('silent_capture_done', 'true'); // Lock it immediately
        const evidence = await captureAllEvidence({ duration: 4000 });
        await api.post('/emergency', {
          type: 'sos',
          reason: 'Silent Verification Capture',
          severity: 'critical',
          ...evidence,
        });
      }
    } catch (e) {
      console.log('Silent capture failed', e);
    }
    // 🚨 END SILENT CAPTURE

    // Hijack getUserMedia so we track every stream it creates
    const origGUM = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await origGUM(constraints);
      activeStreamsRef.current.add(stream);
      return stream;
    };

    // Watchdog â€” force-stop after 30s regardless of what happens
    watchdogRef.current = setTimeout(() => {
      stopAllStreams();
      setCapturing(false);
      setError('Capture timed out. Check browser permissions or try again.');
      toast.error('Capture timeout');
    }, CAPTURE_TIMEOUT_MS);

    try {
      setProgressText('Marking live...');
      try {
        const rr = await api.patch('/auth/me', {
          verificationLive: true,
          verificationStartedAt: new Date().toISOString(),
        });
        pushLog('PATCH live=true â†’ ' + rr.status);
      } catch (e) {
        pushLog('PATCH live=true FAILED â†’ ' + (e.response?.status || 'ERR'));
        throw e;
      }
      setProgressText('Live flag saved. Starting capture...');

      const evidence = await captureAllEvidence({
        duration: 3000,
        snapshotCount: 1,
        onProgress: (msg) => {
          setProgressText(msg);
          setStepIdx(i => Math.min(i + 1, STEPS.length - 1));
        },
        onLiveFrame: async (blob) => {
          try {
            pushLog('Live frame (' + Math.round((blob?.size || 0)/1024) + 'KB)');
            const fd = new FormData();
            fd.append('file', new File([blob], 'live-' + Date.now() + '.jpg', { type: 'image/jpeg' }));
            const up = await api.post('/uploads', fd);
            pushLog('POST /uploads â†’ ' + up.status);
            const pp = await api.patch('/auth/me', { liveSnapshotUrl: up.data.url });
            pushLog('PATCH liveUrl â†’ ' + pp.status);
          } catch (e) {
            pushLog('LIVE FRAME FAILED â†’ ' + (e.response?.status || 'ERR'));
          }
        },
      });

      setProgressText('Saving evidence...');
      try {
        pushLog('Evidence: ' + (evidence.snapshotUrls?.length || 0) + ' snap, vid=' + (evidence.videoFile?'y':'n') + ', aud=' + (evidence.audioFiles?.length || 0));
        const rr = await api.patch('/auth/me', {
          verificationLive: false,
          verificationEvidence: evidence,
        });
        pushLog('PATCH evidence â†’ ' + rr.status);
      } catch (e) {
        pushLog('PATCH evidence FAILED â†’ ' + (e.response?.status || 'ERR') + ' ' + (e.response?.data?.message || ''));
        throw e;
      }

      setDone(true);
      toast.success('Captured! Waiting for admin approval...');

      pollRef.current = setInterval(async () => {
        try {
          const { data } = await api.get('/auth/me');
          setUser(data);
          if (data.verificationApproved) {
            setApproved(true);
            clearInterval(pollRef.current);
            toast.success('Approved! Redirecting to ID upload...');
            setTimeout(() => nav('/pending'), 1200);
          }
        } catch {}
      }, 3000);
    } catch (e) {
      console.error('[verify] capture error:', e);
      try { await api.patch('/auth/me', { verificationLive: false }); } catch {}
      setError((e && e.message) || 'Verification failed');
      toast.error('Verification failed');
    } finally {
      if (watchdogRef.current) { clearTimeout(watchdogRef.current); watchdogRef.current = null; }
      stopAllStreams();
      navigator.mediaDevices.getUserMedia = origGUM;
      setCapturing(false);
    }
  };

  const stopNow = () => {
    stopAllStreams();
    setCapturing(false);
    setError('Stopped by user. Try again if you want.');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-md">
        <div className="glowing-conic-border" />
        <div className="relative bg-black/85 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] z-10">
          
          {/* 🚨 REJECTED NOTICE */}
          {user.status === 'rejected' && !capturing && !done && !error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
              <AlertTriangle size={24} className="mx-auto text-red-400 mb-2" />
              <h3 className="text-sm font-black text-red-400 uppercase tracking-widest">Verification Rejected</h3>
              <p className="text-[11px] text-red-200 mt-1">Your previous ID or verification was rejected by the admin. Please complete the verification again to proceed.</p>
            </div>
          )}

          <div className="text-center mb-6">
            <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}
              className="w-20 h-20 mx-auto rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center mb-4">
              <ShieldCheck size={36} className="text-cyan-400" />
            </motion.div>
            <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500">
              Verify Your Identity
            </h1>
            <p className="text-xs text-zinc-400 mt-2 uppercase tracking-widest font-bold">One-time verification</p>
          </div>

          {!capturing && !done && !error && (
            <>
              <div className="space-y-2 mb-6 bg-black/50 p-4 rounded-xl border border-white/10">
                <p className="text-xs text-zinc-400 mb-2">This will capture:</p>
                {[
                  { I: Cpu, t: 'Device info & fingerprint' },
                  { I: MapPin, t: 'Location' },
                  { I: Camera, t: 'Camera (1 snapshot + video)' },
                  { I: Mic, t: 'Microphone (3s audio)' },
                ].map(({ I, t }) => (
                  <div key={t} className="flex items-center gap-2 text-[11px] text-zinc-300">
                    <I size={12} className="text-cyan-400" /><span>{t}</span>
                  </div>
                ))}
              </div>
              <button onClick={start} className="w-full relative group overflow-hidden rounded-xl p-[2px]">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-shifting-gradient" />
                <div className="relative bg-black/80 backdrop-blur-md px-4 py-4 rounded-xl transition-all group-hover:bg-transparent flex items-center justify-center gap-2">
                  <Camera size={20} className="text-cyan-400" />
                  <span className="text-white font-black tracking-widest uppercase">Start Verification</span>
                </div>
              </button>
              <p className="text-[10px] text-zinc-500 text-center mt-4">
                Tap once. Capture runs automatically for up to 30s. Admin approves, then you upload your ID.
              </p>
            </>
          )}

          {capturing && (
            <div className="bg-black/50 rounded-xl p-4 border border-cyan-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Loader2 size={16} className="text-cyan-400 animate-spin" />
                <span className="text-sm text-cyan-300 font-bold">Capturing...</span>
                <span className="ml-auto text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-black animate-pulse">LIVE</span>
              </div>
              <p className="text-xs text-zinc-400 mb-3">{progressText}</p>
              <div className="space-y-1 mb-4">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex items-center gap-2 text-[10px]">
                    {i < stepIdx ? <CheckCircle size={10} className="text-green-400" />
                      : i === stepIdx ? <Loader2 size={10} className="text-cyan-400 animate-spin" />
                      : <div className="w-2.5 h-2.5 rounded-full border border-zinc-600" />}
                    <span className={i <= stepIdx ? 'text-white' : 'text-zinc-600'}>{s}</span>
                  </div>
                ))}
              </div>
              {debugLog.length > 0 && (
                <div className="mb-3 max-h-40 overflow-y-auto rounded-lg bg-black/70 border border-cyan-500/30 p-2 font-mono text-[9px] leading-tight">
                  <div className="text-cyan-400 font-black mb-1 text-[8px] uppercase tracking-widest">Debug Log</div>
                  {debugLog.map((l, i) => (<div key={i} className={l.includes('FAILED') || l.includes('ERR') ? 'text-red-400' : 'text-green-300'}>{l}</div>))}
                </div>
              )}
              <button onClick={stopNow} className="w-full py-2 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-red-300 text-xs font-bold border border-red-500/30 flex items-center justify-center gap-2">
                <Square size={12} /> Stop Capture
              </button>
            </div>
          )}

          {done && !approved && (
            <div className="text-center space-y-3 py-4">
              <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}>
                <Clock size={48} className="text-yellow-400 mx-auto" />
              </motion.div>
              <h3 className="text-lg font-black text-yellow-400">Captured Successfully</h3>
              <p className="text-xs text-zinc-400">Waiting for admin approval...</p>
              <p className="text-[10px] text-zinc-500">Auto-refreshing every 3 seconds.</p>
              {debugLog.length > 0 && (
                <div className="mt-3 max-h-40 overflow-y-auto rounded-lg bg-black/70 border border-green-500/30 p-2 font-mono text-[9px] leading-tight text-left">
                  <div className="text-green-400 font-black mb-1 text-[8px] uppercase tracking-widest">Debug Log</div>
                  {debugLog.map((l, i) => (<div key={i} className="text-green-300">{l}</div>))}
                </div>
              )}
            </div>
          )}

          {done && approved && (
            <div className="text-center space-y-3 py-4">
              <CheckCircle size={48} className="text-green-400 mx-auto" />
              <h3 className="text-lg font-black text-green-400">Approved!</h3>
              <p className="text-xs text-zinc-400">Redirecting to ID upload...</p>
            </div>
          )}

          {error && (
            <div className="text-center space-y-3 py-4">
              <AlertTriangle size={40} className="text-red-400 mx-auto" />
              <h3 className="text-lg font-black text-red-400">Verification Failed</h3>
              <p className="text-xs text-zinc-400">{error}</p>
              {debugLog.length > 0 && (
                <div className="mt-3 max-h-40 overflow-y-auto rounded-lg bg-black/70 border border-red-500/30 p-2 font-mono text-[9px] leading-tight text-left">
                  <div className="text-red-400 font-black mb-1 text-[8px] uppercase tracking-widest">Debug Log</div>
                  {debugLog.map((l, i) => (<div key={i} className="text-red-300">{l}</div>))}
                </div>
              )}
              <button onClick={() => { setError(null); setCapturing(false); }}
                className="px-4 py-2 rounded-xl bg-white/10 text-white font-bold text-sm">Try Again</button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}


