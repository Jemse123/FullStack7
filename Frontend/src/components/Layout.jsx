import { useState, useEffect } from 'react';
import useSystemBroadcast from '../hooks/useSystemBroadcast';
import BroadcastBanner from './BroadcastBanner';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import BackgroundSlider from './BackgroundSlider';
import SecurityOverlay from './SecurityOverlay';
import CameraPermissionModal from './CameraPermissionModal';
import SecurityStatusPanel from './SecurityStatusPanel';
import ReminderBanner from './ReminderBanner';
import EmergencySystem from './EmergencySystem';
import { useAuth } from '../context/AuthContext';
import { useLockdown } from '../hooks/useLockdown';
import usePresence from '../hooks/usePresence';
import { useWebcamGuard } from '../hooks/useWebcamGuard';
import { useDevToolsDetector } from '../hooks/useDevToolsDetector';
import { Toaster } from 'react-hot-toast';
import AmbientEffects from './AmbientEffects';

export default function Layout({ children }) {
  usePresence();
  const broadcastHook = useSystemBroadcast();
  const { user, loading } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showCamModal, setShowCamModal] = useState(false);
  const [camGuardEnabled, setCamGuardEnabled] = useState(false);

  // ðŸš¦ GLOBAL GATE â€” runs on EVERY page navigation
  const location = useLocation();
  const navigate = useNavigate();
  
  useEffect(() => {
    if (loading || !user) return; // guests are fine
    
    const path = location.pathname;
    // These paths are ALWAYS accessible (the "fulfillment" pages)
    const publicPaths = ['/signin', '/signup', '/suspended'];
    if (publicPaths.some(p => path === p || path.startsWith(p + '/'))) return;
    
    // Admin bypasses ALL gates
    if (user.role === 'admin') return;
    
    // 1. Suspended â†’ /suspended (highest priority)
    if (user.suspensionUntil && new Date(user.suspensionUntil) > new Date()) {
      navigate('/suspended', { replace: true });
      return;
    }
    
    // 2. Pending ID / rejected / no ID â†’ /pending
    if (user.status === 'pending' || user.status === 'rejected' || !user.nationalIdUrl) {
      navigate('/pending', { replace: true });
      return;
    }
    
    // 3. Not approved (defensive) â†’ /pending
    if (user.status !== 'approved') {
      navigate('/pending', { replace: true });
      return;
    }
    
    // 4. Approved non-premium â†’ /premium (except profile page)
    if (user.plan !== 'premium' && path !== '/profile') {
      navigate('/premium', { replace: true });
      return;
    }
  }, [user, loading, location.pathname, navigate]);

  const isAdmin = user?.role === 'admin';
  const isLoggedIn = !!user;

  // Load saved camera decision
  useEffect(() => {
    const saved = sessionStorage.getItem('camGuardDecision');
    if (saved === 'accepted') setCamGuardEnabled(true);
  }, []);

  // Show permission modal on first login for non-admin
  useEffect(() => {
    if (loading || !isLoggedIn || isAdmin) return;
    if (!sessionStorage.getItem('camGuardDecision')) {
      setShowCamModal(true);
    }
  }, [loading, isLoggedIn, isAdmin]);

  const lockdownActive = !loading && isLoggedIn && !isAdmin;
  const webcamActive = !loading && isLoggedIn && !isAdmin && camGuardEnabled;

  useLockdown(lockdownActive);

  // âš ï¸ Order matters: hook must come BEFORE any variable that uses its return
  const { status: camStatus, suspicious, reason, lastEvent: camLastEvent, videoRef } = useWebcamGuard(webcamActive);
  const devtoolsOpen = useDevToolsDetector(lockdownActive);

  // Now it's safe to compute derived values
  const blurActive = isAdmin ? false : (suspicious || devtoolsOpen);
  const blurReason = devtoolsOpen
    ? 'ðŸ› ï¸ Developer Tools detected â€” close them to continue'
    : reason;

  // Debug log AFTER everything is declared
  useEffect(() => {
    console.log('[Security]', {
      isAdmin,
      isLoggedIn,
      lockdownActive,
      webcamActive,
      camStatus,
      suspicious,
      devtoolsOpen,
      blurActive,
    });
  }, [isAdmin, isLoggedIn, lockdownActive, webcamActive, camStatus, suspicious, devtoolsOpen, blurActive]);

  const handleCamAccept = () => {
    sessionStorage.setItem('camGuardDecision', 'accepted');
    setShowCamModal(false);
    setCamGuardEnabled(true);
  };

  const handleCamDecline = () => {
    sessionStorage.setItem('camGuardDecision', 'declined');
    setShowCamModal(false);
    setCamGuardEnabled(false);
  };

  const handleMouseMove = (e) => {
    if (e.clientX < 30 && !isSidebarOpen) setIsSidebarOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col w-full relative" onMouseMove={handleMouseMove}>
      <AmbientEffects />
      <BroadcastBanner broadcast={broadcastHook.broadcast} onClose={broadcastHook.dismiss} />
      <div className="cyber-screen-border" />
      <BackgroundSlider />
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="insane-blob w-96 h-96 bg-cyan-500 top-[-10%] left-[-10%]" />
        <div className="insane-blob w-96 h-96 bg-purple-600 bottom-[-10%] right-[-10%]" style={{ animationDelay: '2s' }} />
        <div className="insane-blob w-72 h-72 bg-pink-500 top-[40%] left-[60%]" style={{ animationDelay: '4s' }} />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen p-4">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        <ReminderBanner />

        <main className="flex-1 w-full min-w-0 py-2">
          {children}
        </main>
        <footer className="text-center text-xs text-zinc-600 py-4 relative z-10">
          Nexfolio &middot; your private universe of work
        </footer>
      </div>

      <video
        ref={videoRef}
        className="fixed opacity-0 pointer-events-none"
        style={{ width: 320, height: 240, top: -9999, left: -9999 }}
        muted
        playsInline
      />

      <SecurityOverlay
        suspicious={blurActive}
        reason={blurReason}
        onDismiss={() => {}}
      />

      <CameraPermissionModal
        isOpen={showCamModal}
        onAccept={handleCamAccept}
        onDecline={handleCamDecline}
      />

      <EmergencySystem user={user} />

      {isLoggedIn && (
        <SecurityStatusPanel
          lockdownActive={lockdownActive}
          camStatus={camStatus}
          camLastEvent={camLastEvent}
          devtoolsOpen={devtoolsOpen}
        />
      )}

      <Toaster position="bottom-right" toastOptions={{
        style: { background: '#12151d', color: '#e5e7eb', border: '1px solid #ffffff22' }
      }} />
    </div>
  );
}

