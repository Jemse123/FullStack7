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
  if (user.suspensionUntil && new Date(user.suspensionUntil) > new Date()) return <Navigate to="/suspended" replace />;
  if (user.blocked || user.status === 'blocked') return <Navigate to="/suspended" replace />;

  // 3. Rejected users must re-upload
  if (user.status === 'rejected') {
    if (location.pathname !== '/pending') return <Navigate to="/pending" replace />;
    return children;
  }

  // 4. Step 1: Webcam Verification
  if (!user.verificationEvidence) {
    if (location.pathname !== '/verify') return <Navigate to="/verify" replace />;
    return children;
  }

  // 5. Step 2: ID Upload and Admin Approval
  if (!user.nationalIdUrl || user.status !== 'approved') {
    if (location.pathname !== '/pending') return <Navigate to="/pending" replace />;
    return children;
  }

  // 6. Step 3: Premium Payment
  if (user.plan !== 'premium') {
    if (location.pathname !== '/premium') return <Navigate to="/premium" replace />;
    return children;
  }

  // 7. Block non-admins from admin pages
  if (admin) return <Navigate to="/dashboard" replace />;

  return children;
}
