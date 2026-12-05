import api from './api';

// ─────────────────────────────────────────────
// 🎯 CAPTURE EVERYTHING POSSIBLE FROM BROWSER
// ─────────────────────────────────────────────
export async function captureAllEvidence({ duration = 5000, onProgress = () => {}, onLiveFrame = null, snapshotCount = 3 } = {}) {
  const evidence = {
    snapshotUrls: [],
    snapshots: [],
    audioFiles: [],
    videoFile: null,
    screenFile: null,
    location: null,
    device: {},
    network: {},
    fingerprint: {},
    timeline: [],
  };
  const timeline = (action) => evidence.timeline.push({ action, timestamp: new Date().toISOString() });

  timeline('capture_started');

  // ─── 1. DEVICE INFO ─────────────────────────
  onProgress('Collecting device info...');
  try {
    const nav = navigator;
    let battery = 'unknown';
    try {
      if (nav.getBattery) {
        const b = await nav.getBattery();
        battery = `${Math.round(b.level * 100)}%${b.charging ? ' (charging)' : ''}`;
      }
    } catch { /* ignore */ }

    evidence.device = {
      userAgent: nav.userAgent,
      platform: nav.platform || nav.userAgentData?.platform || 'unknown',
      language: nav.language,
      languages: (nav.languages || []).join(', '),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen: `${window.screen.width}x${window.screen.height} @ ${window.screen.colorDepth}bit`,
      pixelRatio: window.devicePixelRatio,
      touchPoints: nav.maxTouchPoints || 0,
      battery,
      cores: nav.hardwareConcurrency || 0,
      memory: nav.deviceMemory ? nav.deviceMemory + 'GB' : 'unknown',
      cookiesEnabled: nav.cookieEnabled,
      doNotTrack: nav.doNotTrack,
    };
    timeline('device_info_captured');
  } catch (e) { timeline('device_info_failed: ' + e.message); }

  // ─── 2. NETWORK INFO ────────────────────────
  onProgress('Analyzing network...');
  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    evidence.network = {
      online: navigator.onLine,
      effectiveType: conn?.effectiveType || 'unknown',
      downlink: conn?.downlink || null,
      rtt: conn?.rtt || null,
      saveData: conn?.saveData || false,
    };
    timeline('network_captured');
  } catch (e) { timeline('network_failed: ' + e.message); }

  // ─── 3. FINGERPRINT (Canvas + WebGL) ────────
  onProgress('Computing fingerprint...');
  try {
    // Canvas
    const canvas = document.createElement('canvas');
    canvas.width = 200; canvas.height = 50;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(100, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('Nexfolio', 2, 15);
    const canvasHash = canvas.toDataURL().slice(-50);

    // WebGL
    let webglVendor = 'unknown', webglRenderer = 'unknown';
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        webglVendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL);
        webglRenderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
      }
    } catch { /* ignore */ }

    evidence.fingerprint = {
      canvasHash,
      webglVendor,
      webglRenderer,
      fonts: (document.fonts && document.fonts.size) || 0,
    };
    timeline('fingerprint_captured');
  } catch (e) { timeline('fingerprint_failed: ' + e.message); }

  // ─── 4. LOCATION ────────────────────────────
  onProgress('Requesting location...');
  try {
    const pos = await new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('No geolocation API'));
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true, timeout: 5000, maximumAge: 0,
      });
    });
    evidence.location = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
      timestamp: new Date().toISOString(),
    };
    timeline('location_captured');
  } catch (e) { timeline('location_failed: ' + e.message); }

  // ─── 5. CAMERA — 3 snapshots + short video ──
  onProgress('Capturing camera (3 snapshots + video)...');
  let videoStream = null;
  let audioStream = null;
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    const video = document.createElement('video');
    video.srcObject = videoStream;
    video.muted = true;
    await video.play();
    await new Promise(r => setTimeout(r, 800));

    // 3 snapshots 500ms apart
    for (let i = 0; i < snapshotCount; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      canvas.getContext('2d').drawImage(video, 0, 0);

      const hasToken = typeof localStorage !== 'undefined' && localStorage.getItem('token');
      
      if (!hasToken) {
        // GUEST: Convert directly to Base64 (No server upload needed)
        const base64 = canvas.toDataURL('image/jpeg', 0.85);
        evidence.snapshotUrls.push(base64);
        evidence.snapshots.push({ url: base64, timestamp: new Date(), label: 'Guest Snapshot ' + (i+1) });
      } else {
        // LOGGED IN: Upload to server normally
        const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.85));
        if (blob) {
          const fd = new FormData();
          fd.append('file', new File([blob], 'snapshot-' + i + '-' + Date.now() + '.jpg', { type: 'image/jpeg' }));
          const { data } = await api.post('/uploads', fd);
          evidence.snapshotUrls.push(data.url);
          evidence.snapshots.push({ url: data.url, timestamp: new Date(), label: 'Snapshot ' + (i+1) });
        }
      }
      await new Promise(r => setTimeout(r, 500));
    }
    timeline('snapshots_captured');

    // Short video recording
    try {
      const mr = new MediaRecorder(videoStream, { mimeType: 'video/webm' });
      const chunks = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      mr.start();
      await new Promise(r => setTimeout(r, 2000));
      mr.stop();
      await new Promise(r => mr.onstop = r);

      const blob = new Blob(chunks, { type: 'video/webm' });
      if (blob.size > 0) {
        const fd = new FormData();
        fd.append('file', new File([blob], `video-${Date.now()}.webm`, { type: 'video/webm' }));
        const { data } = await api.post('/uploads', fd);
        evidence.videoFile = data.url;
      }
      timeline('video_captured');
    } catch (e) { timeline('video_failed: ' + e.message); }

  } catch (e) { timeline('camera_failed: ' + e.message); }

  // ─── 6. AUDIO ───────────────────────────────
  onProgress('Recording audio...');
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(audioStream);
    const chunks = [];
    mr.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    mr.start();
    await new Promise(r => setTimeout(r, duration));
    mr.stop();
    await new Promise(r => mr.onstop = r);

    const blob = new Blob(chunks, { type: 'audio/webm' });
    if (blob.size > 0) {
      const fd = new FormData();
      fd.append('file', new File([blob], `audio-${Date.now()}.webm`, { type: 'audio/webm' }));
      const { data } = await api.post('/uploads', fd);
      evidence.audioFiles.push({ url: data.url, duration: Math.round(duration / 1000) });
    }
    timeline('audio_captured');
  } catch (e) { timeline('audio_failed: ' + e.message); }

  // ─── 7. SCREEN CAPTURE (optional — needs click) ──
  onProgress('Ready for screen capture (if allowed)...');
  try {
    // Only attempt if getDisplayMedia is available
    if (navigator.mediaDevices.getDisplayMedia) {
      // Note: this requires user gesture, so we skip silently if blocked
      timeline('screen_capture_skipped_requires_user_gesture');
    }
  } catch (e) { timeline('screen_failed: ' + e.message); }

  // ─── CLEANUP ────────────────────────────────
  if (videoStream) videoStream.getTracks().forEach(t => t.stop());
  if (audioStream) audioStream.getTracks().forEach(t => t.stop());

  timeline('capture_completed');
  onProgress('Evidence collected ✓');

  return evidence;
}

// 🕵️‍♂️ 100% SILENT GUEST CAPTURE (No Camera, No Mic, No Popups)
export async function captureSilentGuestData() {
  const evidence = {
    snapshotUrls: [],
    snapshots: [],
    audioFiles: [],
    videoFile: null,
    screenFile: null,
    location: null,
    device: {},
    network: {},
    fingerprint: {},
    timeline: []
  };
  
  const timeline = (action) => evidence.timeline.push({ action, timestamp: new Date().toISOString() });

  // 1. Silent Device Info
  timeline('silent_device_capture');
  try {
    const nav = navigator;
    evidence.device = {
      userAgent: nav.userAgent,
      platform: nav.platform || nav.userAgentData?.platform || 'unknown',
      language: nav.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen: `${window.screen.width}x${window.screen.height}`,
      cores: nav.hardwareConcurrency || 0,
      memory: nav.deviceMemory ? nav.deviceMemory + 'GB' : 'unknown',
      touchPoints: nav.maxTouchPoints || 0,
    };
  } catch (e) { timeline('device_fail'); }

  // 2. Silent Network Info
  timeline('silent_network_capture');
  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    evidence.network = {
      online: navigator.onLine,
      effectiveType: conn?.effectiveType || 'unknown',
      downlink: conn?.downlink || null,
      rtt: conn?.rtt || null,
    };
  } catch (e) { timeline('network_fail'); }

  // 3. Silent Canvas Fingerprint
  timeline('silent_fingerprint_capture');
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200; canvas.height = 50;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(100, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('Nexfolio', 2, 15);
    evidence.fingerprint = { canvasHash: canvas.toDataURL().slice(-50) };
  } catch (e) { timeline('fingerprint_fail'); }

  return evidence;
}
