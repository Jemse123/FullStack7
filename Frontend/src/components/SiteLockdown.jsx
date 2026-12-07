import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function SiteLockdown() {
  const nav = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 1. If they have a guest pass in the URL, save it
    const params = new URLSearchParams(location.search);
    const passToken = params.get('pass');
    if (passToken) {
      localStorage.setItem('guest_pass', passToken);
    }

    const checkAccess = () => {
      // 2. Check if they are logged in (have a token)
      const isLoggedIn = !!localStorage.getItem('token');
      
      // 3. Check if they have a valid guest pass
      const hasGuestPass = !!localStorage.getItem('guest_pass');

      // 4. If they are logged in OR have a guest pass, DO NOT redirect.
      if (isLoggedIn || hasGuestPass) return;

      // 5. If they are on the Home page and NOT logged in, start the 5s timer
      if (location.pathname === '/') {
        const timer = setTimeout(() => {
          nav('/signin?lockdown=true', { replace: true });
        }, 5000);
        return () => clearTimeout(timer);
      }

      // 6. If they try to visit any other page (without logging in), kick them immediately
      if (location.pathname !== '/signin' && location.pathname !== '/signup') {
        nav('/signin?lockdown=true', { replace: true });
      }
    };

    checkAccess();
  }, [location.pathname, nav]);

  return null;
}
