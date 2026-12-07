import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../lib/api';

export default function SiteLockdown() {
  const nav = useNavigate();
  const location = useLocation();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Check if they have a guest pass in the URL
    const params = new URLSearchParams(location.search);
    const passToken = params.get('pass');
    if (passToken) {
      localStorage.setItem('guest_pass', passToken);
    }

    const checkStatus = async () => {
      try {
        const storedPass = localStorage.getItem('guest_pass') || '';
        const { data } = await api.get(`/site-control/status?passToken=${storedPass}`);
        
        // If site is locked AND they are not a guest
        if (data.lockdown) {
          // Allow them to see /signin and /signup
          if (location.pathname !== '/signin' && location.pathname !== '/signup') {
            nav('/signin?lockdown=true');
          }
        }
      } catch (err) {
        console.error('Lockdown check failed:', err);
      } finally {
        setChecking(false);
      }
    };

    checkStatus();
  }, [location.pathname, nav]);

  if (checking) return null; // Render nothing while checking
  return null;
}
