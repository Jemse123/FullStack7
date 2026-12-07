import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../lib/api';

export default function SiteLockdown() {
  const nav = useNavigate();
  const location = useLocation();
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    // 1. Check for guest pass in URL (allows bypassing the 5s timer)
    const params = new URLSearchParams(location.search);
    const passToken = params.get('pass');
    if (passToken) {
      localStorage.setItem('guest_pass', passToken);
    }

    const checkStatus = async () => {
      try {
        const storedPass = localStorage.getItem('guest_pass') || '';
        const { data } = await api.get(`/site-control/status?passToken=${storedPass}`);
        
        if (data.lockdown) setIsLocked(true);

        // If lockdown is active, they are NOT a guest, and they are on the home page
        if (data.lockdown && !data.guest) {
          
          // Only start the timer if they are on the EXACT home page "/"
          if (location.pathname === '/') {
            
            // Start the 5-second timer
            const timer = setTimeout(() => {
              // Force navigate to signin without a page refresh
              nav('/signin?lockdown=true', { replace: true });
            }, 5000);

            // Cleanup timer if they navigate away before 5 seconds
            return () => clearTimeout(timer);
          }
          
          // If they try to visit other pages while locked, kick them immediately
          if (location.pathname !== '/signin' && location.pathname !== '/signup') {
             nav('/signin?lockdown=true', { replace: true });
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
