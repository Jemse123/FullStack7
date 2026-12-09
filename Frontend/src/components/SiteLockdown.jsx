import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function SiteLockdown() {
  const nav = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 1. Guest pass bypass
    const params = new URLSearchParams(location.search);
    const passToken = params.get('pass');
    if (passToken) {
      localStorage.setItem('guest_pass', passToken);
    }

    const isLoggedIn = !!localStorage.getItem('token');
    const hasGuestPass = !!localStorage.getItem('guest_pass');

    // If logged in or has pass, they are safe.
    if (isLoggedIn || hasGuestPass) return;

    // 2. Check if a timer already exists in storage
    let visitStartTime = localStorage.getItem('guest_visit_start');
    
    if (!visitStartTime) {
      // First time visiting, set the start time
      visitStartTime = Date.now().toString();
      localStorage.setItem('guest_visit_start', visitStartTime);
    }

    const timePassed = Date.now() - parseInt(visitStartTime);
    const THREE_MINUTES = 3 * 60 * 1000; // 180,000 milliseconds

    // 3. If 3 minutes have already passed, kick them immediately
    if (timePassed >= THREE_MINUTES) {
      if (location.pathname !== '/signin' && location.pathname !== '/signup') {
        nav('/signin?lockdown=true', { replace: true });
      }
      return;
    }

    // 4. If time is remaining, set a timer to kick them when it hits 0
    const remainingTime = THREE_MINUTES - timePassed;
    const timer = setTimeout(() => {
      if (!localStorage.getItem('token')) {
        nav('/signin?lockdown=true', { replace: true });
      }
    }, remainingTime);

    return () => clearTimeout(timer);
  }, [location.pathname, nav]);

  return null;
}
