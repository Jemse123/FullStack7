import { useEffect, useState, useRef } from 'react';
import api from '../lib/api';

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 880; g.gain.value = 0.06;
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.12);
    setTimeout(() => {
      const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
      o2.frequency.value = 1100; g2.gain.value = 0.06;
      o2.connect(g2).connect(ctx.destination);
      o2.start(); o2.stop(ctx.currentTime + 0.12);
    }, 160);
  } catch {}
}

export default function useWelfareCheck() {
  const [request, setRequest] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState(null);
  const seenIds = useRef(new Set());

  useEffect(() => {
    const poll = async () => {
      try {
        const { data } = await api.get('/welfare/pending');
        if (data.request && !seenIds.current.has(data.request.id)) {
          seenIds.current.add(data.request.id);
          setRequest(data.request);
          chime();
        }
      } catch {}
    };
    poll();
    const iv = setInterval(poll, 6000);
    return () => clearInterval(iv);
  }, []);

  const capture = async (allowCamera) => {
    if (!allowCamera) {
      await api.post('/welfare/dismiss').catch(() => {});
      setRequest(null);
      return;
    }
    setCapturing(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      await new Promise(r => setTimeout(r, 900));

      const canvas = document.createElement('canvas');
      canvas.width  = video.videoWidth  || 640;
      canvas.height = video.videoHeight || 480;
      canvas.getContext('2d').drawImage(video, 0, 0);
      stream.getTracks().forEach(t => t.stop());

      const snapshotUrl = canvas.toDataURL('image/jpeg', 0.7);

      let location = null;
      try {
        const pos = await new Promise((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 })
        );
        location = {
          lat: pos.coords.latitude, lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy, timestamp: new Date(),
        };
      } catch {}

      await api.post('/welfare/submit', { snapshotUrl, location, note: request?.title });
      setRequest(null);
    } catch (e) {
      const msg = e?.name === 'NotAllowedError' ? 'Camera permission denied'
        : e?.name === 'NotFoundError' ? 'No camera found'
        : e?.response?.data?.message || e.message || 'Capture failed';
      setError(msg);
    } finally {
      setCapturing(false);
    }
  };

  return { request, capturing, error, capture };
}