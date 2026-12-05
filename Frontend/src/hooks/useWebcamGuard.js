import { useEffect, useRef, useState, useCallback } from 'react';

export function useWebcamGuard(active) {
  const [status, setStatus] = useState('idle');
  const [suspicious, setSuspicious] = useState(false);
  const [reason, setReason] = useState('');
  const [lastEvent, setLastEvent] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const modelRef = useRef(null);
  const intervalRef = useRef(null);
  const stoppingRef = useRef(false);

  const cleanup = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setSuspicious(false);
    setReason('');
    setLastEvent('');
  }, []);

  const stop = useCallback(() => {
    stoppingRef.current = true;
    cleanup();
    setStatus('idle');
    console.log('[Webcam] Stopped');
  }, [cleanup]);

  const start = useCallback(async () => {
    if (streamRef.current) {
      console.log('[Webcam] Already running');
      return;
    }
    stoppingRef.current = false;
    setStatus('requesting');
    setLastEvent('Requesting camera...');
    console.log('[Webcam] Requesting camera permission...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      if (stoppingRef.current) { stream.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = stream;
      console.log('[Webcam] ✅ Camera granted');

      // Attach to video
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
          console.log('[Webcam] ✅ Video playing');
        } catch (e) {
          console.warn('[Webcam] Play error:', e.message);
        }
      } else {
        console.warn('[Webcam] ⚠️ videoRef not attached yet — waiting for next render');
      }

      setStatus('loading');
      setLastEvent('Loading detection model (~3s)...');
      console.log('[Webcam] Loading COCO-SSD model...');

      const tf = await import('@tensorflow/tfjs');
      const cocoSsd = await import('@tensorflow-models/coco-ssd');
      await tf.ready();
      if (!modelRef.current) {
        modelRef.current = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
      }
      if (stoppingRef.current) return;

      console.log('[Webcam] ✅ Model loaded');
      setStatus('running');
      setLastEvent('Monitoring active');

      intervalRef.current = setInterval(async () => {
        if (stoppingRef.current) return;
        if (!videoRef.current || !modelRef.current) return;
        if (videoRef.current.readyState < 2) return;

        try {
          const predictions = await modelRef.current.detect(videoRef.current, 10, 0.45);
          const phones = predictions.filter(p => p.class === 'cell phone' && p.score > 0.55);
          const persons = predictions.filter(p => p.class === 'person' && p.score > 0.5);

          if (phones.length > 0) {
            setSuspicious(true);
            setReason('📱 Phone detected in camera — recording prohibited');
            setLastEvent('📱 Phone detected!');
            return;
          }
          if (persons.length >= 2) {
            setSuspicious(true);
            setReason('👥 Multiple people detected');
            setLastEvent('👥 Multiple people!');
            return;
          }
          setSuspicious(false);
          setReason('');
          setLastEvent('✅ Clear');
        } catch { /* ignore frame errors */ }
      }, 700);
    } catch (err) {
      console.error('[Webcam] Error:', err.name, err.message);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setStatus('denied');
        setLastEvent('❌ Permission denied');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setStatus('error');
        setReason('No camera found');
        setLastEvent('❌ No camera');
      } else {
        setStatus('error');
        setReason(err.message);
        setLastEvent(`❌ ${err.message}`);
      }
    }
  }, []);

  // Auto-start when active becomes true — with a small delay to let video ref attach
  useEffect(() => {
    if (active) {
      // Wait for video element to be in DOM
      const t = setTimeout(() => start(), 100);
      return () => { clearTimeout(t); stop(); };
    } else {
      stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return { status, suspicious, reason, lastEvent, start, stop, videoRef };
}