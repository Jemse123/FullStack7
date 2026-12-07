import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../lib/api';

export default function SiteLockdown() {
  const nav = useNavigate();
  const location = useLocation();
  const [isLocked, setIsLocked] = useState(false);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    // 1. Check for guest pass in URL
    const params = new URLSearchParams(location.search);
    const passToken = params.get('pass');
    if (passToken) {
      localStorage.setItem('guest_pass', passToken);
    }

    // 2. Fetch the current lockdown status from backend
    const checkStatus = async () => {
      try {
        const storedPass = localStorage.getItem('guest_pass') || '';
        const { data } = await api.get(`/site-control/status?passToken=${storedPass}`);
        
        if (data.lockdown) setIsLocked(true);
        if (data.guest) setIsGuest(true);

        // If they are locked and NOT a guest, start the 5-second timer
        if (data.lockdown && !data.guest) {
          if (location.pathname !== '/signin' && location.pathname !== '/signup') {
            
            // THE 5 SECOND TIMER
            const timer = setTimeout(() => {
              nav('/signin?lockdown=true');
            }, 5000);

            return () => clearTimeout(timer);
          }
        }
      } catch (err) {
        console.error('Lockdown check failed:', err);
      }
    };

    checkStatus();
  }, [location.pathname, nav]);

  return null;
}
