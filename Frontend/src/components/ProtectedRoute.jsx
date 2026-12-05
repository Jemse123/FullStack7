import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, premium = false, admin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="p-10 text-zinc-400">Loading...</div>;
  if (!user) return <Navigate to="/signin" replace />;

  // 1. Admin bypass
  if (user.role === 'admin') return children;

  // 2. Suspended/Blocked check
  if (user.suspensionUntil && new Date(user.suspensionUntil) > new Date()) {
    return <Navigate to="/suspended" replace />;
  }
  if (user.blocked || user.status === 'blocked') {
    return <Navigate to="/suspended" replace />;
  }

  // 3. REJECTED USERS: Force them to /pending and keep them there
  if (user.status === 'rejected') {
    if (location.pathname !== '/pending') {
      return <Navigate to="/pending" replace />;
    }
    return children; // Let them see the /pending page
  }

  // 4. STEP 1: Verification (Webcam/Liveness)
  if (!user.verificationEvidence) {
    if (location.pathname !== '/verify') {
      return <Navigate to="/verify" replace />;
    }
    return children;
  }

  // 5. STEP 2: ID Upload (National ID)
  if (!user.nationalIdUrl && location.pathname !== '/pending') {
    return <Navigate to="/pending" replace />;
  }

  // If pending approval, keep them on /pending
  if (user.status === 'pending' && location.pathname !== '/pending') {
    return <Navigate to="/pending" replace />;
  }

  // 6. STEP 3: Premium Check
  if (premium && user.plan !== 'premium' && user.status === 'approved') {
    return <Navigate to="/premium" replace />;
  }

  // 7. Block non-admins from admin
  if (admin) return <Navigate to="/dashboard" replace />;

  return children;
}
