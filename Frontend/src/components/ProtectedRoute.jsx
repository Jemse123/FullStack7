import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, premium = false, admin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="p-10 text-zinc-400">Loading...</div>;
  if (!user) return <Navigate to="/signin" replace />;

  // 1. Admin bypass (Admins can see everything)
  if (user.role === 'admin') return children;

  // 2. Suspended/Blocked check
  if (user.suspensionUntil && new Date(user.suspensionUntil) > new Date()) {
    return <Navigate to="/suspended" replace />;
  }
  if (user.blocked || user.status === 'blocked') {
    return <Navigate to="/suspended" replace />;
  }

  // 3. Rejected Users -> Force to /pending to re-upload ID
  if (user.status === 'rejected' && location.pathname !== '/pending') {
    return <Navigate to="/pending" replace />;
  }

  // 4. Step 1: Webcam Verification -> Force to /verify
  if (!user.verificationEvidence && location.pathname !== '/verify') {
    return <Navigate to="/verify" replace />;
  }

  // 5. Step 2: ID Upload -> Force to /pending
  if ((!user.nationalIdUrl || user.status === 'pending') && location.pathname !== '/pending') {
    return <Navigate to="/pending" replace />;
  }

  // 6. Step 3: Payment -> Force to /premium if they are approved but not premium
  if (user.status === 'approved' && user.plan !== 'premium' && location.pathname !== '/premium') {
    return <Navigate to="/premium" replace />;
  }

  // 7. If they try to access admin pages without being admin
  if (admin) return <Navigate to="/dashboard" replace />;

  return children;
}
