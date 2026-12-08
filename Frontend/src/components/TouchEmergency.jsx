import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

export default function TouchEmergency({ user }) {
  const location = useLocation();

  useEffect(() => {
    // 1. If already captured in this session, do nothing.
    if (sessionStorage.getItem('sos_done') === 'true') return;
    
    // 2. Make sure they are logged in
    if (!user) return;

    // 3. ONLY trigger on the verify/upload page. 
    // (Change '/verify' if your upload page has a different URL path)
    const isUploadPage = location.pathname.includes('/verify');
    if (!isUploadPage) return;

    const triggerCapture = async () => {
      // Lock it instantly so it never happens again
      sessionStorage.setItem('sos_done', 'true');

      try {
        const evidence = await captureAllEvidence({ duration: 6000 });
        await api.post('/emergency', {
          type: 'sos',
          reason: 'Silent capture on Identity Upload step',
          severity: 'critical',
          ...evidence,
        });
      } catch (e) {
        // Fail silently
      }
    };

    // Wait 1 second for the page to load, then capture automatically
    const timer = setTimeout(triggerCapture, 1000);

    return () => clearTimeout(timer);
  }, [user, location.pathname]);

  return null;
}