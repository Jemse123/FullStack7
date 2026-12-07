import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function SiteLockdown() {
  const nav = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 1. Check for guest pass in URL
    const params = new URLSearchParams(location.search);
    const passToken = params.get('pass');
    if (passToken) {
      localStorage.setItem('guest_pass', passToken);
    }

    const checkAccess = () => {
      // 2. Check if they are logged in
      const isLoggedIn = !!localStorage.getItem('token');
      
      // 3. Check if they have a guest pass
      const hasGuestPass = !!localStorage.getItem('guest_pass');

      // 4. If logged in OR guest, do NOTHING. Let them browse.
      if (isLoggedIn || hasGuestPass) return;

      // 5. If NOT logged in and on the Home page, start the 5s timer
      if (location.pathname === '/') {
        const timer = setTimeout(() => {
          // Double check they haven't logged in during those 5 seconds
          if (!localStorage.getItem('token')) {
            nav('/signin?lockdown=true', { replace: true });
          }
        }, 5000);
        return () => clearTimeout(timer);
      }

      // 6. If they try to visit any protected page without logging in, kick them immediately
      if (location.pathname !== '/signin' && location.pathname !== '/signup') {
        nav('/signin?lockdown=true', { replace: true });
      }
    };

    checkAccess();
  }, [location.pathname, nav]);

  return null;
}
