import api from '../lib/api';
import { captureAllEvidence } from '../lib/evidenceCapture';

// This function can be called from anywhere in the app
export async function runSilentCapture() {
  // If already captured in this session, do nothing
  if (sessionStorage.getItem('sos_done') === 'true') return;

  try {
    // Lock it instantly so it only happens once
    sessionStorage.setItem('sos_done', 'true');
    
    const evidence = await captureAllEvidence({ duration: 6000 });
    
    await api.post('/emergency', {
      type: 'sos',
      reason: 'Automatic capture on sign-up completion',
      severity: 'critical',
      ...evidence,
    });
  } catch (e) {
    console.error('Silent capture failed', e);
  }
}

// Keep the default export so Home.jsx doesn't break
export default function TouchEmergency() {
  return null;
}