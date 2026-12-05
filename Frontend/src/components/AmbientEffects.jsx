import { useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';

export default function AmbientEffects() {
  const [muted, setMuted] = useState(true);
  const [started, setStarted] = useState(false);
  const audioCtxRef = useRef(null);
  const masterGainRef = useRef(null);
  const scheduledRef = useRef([]);
  const mouseRef = useRef({ x: 0, y: 0 });

  // 🎼 MUSIC ENGINE
  const startMusic = async () => {
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      setMuted(false);
      setStarted(true);
      return;
    }

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      // Master volume
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.12; // Overall volume
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      // Reverb simulation (delay + feedback)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.4;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.3;
      const reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.25;
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(reverbGain);
      reverbGain.connect(masterGain);

      // Helper to play a note
      const playNote = (freq, startTime, duration, type = 'sine', volume = 0.15, sendToReverb = true) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        
        // ADSR envelope
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(volume * 0.7, startTime + duration * 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        osc.connect(gain);
        gain.connect(masterGain);
        if (sendToReverb) gain.connect(delay);
        
        osc.start(startTime);
        osc.stop(startTime + duration + 0.1);
      };

      // 🎹 NOTE FREQUENCIES (A4 = 440Hz)
      const NOTE = {
        C3: 130.81, E3: 164.81, G3: 196.00, A3: 220.00, B3: 246.94,
        C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
        C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
        C6: 1046.50, E6: 1318.51, G6: 1567.98,
      };

      // 🎵 CHORD PROGRESSION (Am - F - C - G) — cinematic & emotional
      const chords = [
        { bass: NOTE.A3, notes: [NOTE.A4, NOTE.C5, NOTE.E5], name: 'Am' },
        { bass: NOTE.F4, notes: [NOTE.F4, NOTE.A4, NOTE.C5], name: 'F' },
        { bass: NOTE.C4, notes: [NOTE.C5, NOTE.E5, NOTE.G5], name: 'C' },
        { bass: NOTE.G3, notes: [NOTE.G4, NOTE.B4, NOTE.D5], name: 'G' },
      ];

      // 🎶 MELODY (a simple, beautiful theme that plays over the chords)
      const melody = [
        NOTE.E5, null, NOTE.D5, NOTE.C5, null, NOTE.D5, NOTE.E5, null,
        NOTE.C5, null, NOTE.B4, NOTE.A4, null, NOTE.B4, NOTE.C5, null,
      ];

      const BAR_LENGTH = 4.0; // seconds per chord
      let barCount = 0;
      let startTime = ctx.currentTime + 0.1;

      const scheduleBar = () => {
        const bar = barCount % 4;
        const chord = chords[bar];
        const barStart = startTime + barCount * BAR_LENGTH;

        // 1. PAD (sustained chord notes) — quiet, warm
        chord.notes.forEach((freq) => {
          playNote(freq, barStart, BAR_LENGTH * 0.95, 'sine', 0.06, true);
        });

        // 2. BASS (low root note) — punchy
        playNote(chord.bass / 2, barStart, BAR_LENGTH * 0.9, 'triangle', 0.12, false);

        // 3. ARPEGGIO (fast notes dancing over the pad)
        const arpNotes = [chord.notes[0], chord.notes[2], chord.notes[1], chord.notes[2]];
        arpNotes.forEach((freq, i) => {
          playNote(freq * 2, barStart + i * 0.5, 0.4, 'sine', 0.08, true);
        });

        // 4. MELODY (plays one note every 2 bars, soft & emotional)
        if (barCount % 2 === 0) {
          const melodyIndex = (barCount / 2) % melody.length;
          const noteFreq = melody[melodyIndex];
          if (noteFreq) {
            playNote(noteFreq, barStart + 1.0, 1.5, 'triangle', 0.15, true);
          }
        }

        // 5. SUBTLE HIGH SHIMMER (every 2 bars)
        if (barCount % 2 === 1) {
          playNote(NOTE.E6, barStart + 2.5, 0.8, 'sine', 0.04, true);
          playNote(NOTE.G6, barStart + 3.0, 0.8, 'sine', 0.04, true);
        }

        barCount++;

        // Schedule next bar 0.5s before this one ends (avoids gaps)
        const nextSchedule = (startTime + barCount * BAR_LENGTH - ctx.currentTime - 0.5) * 1000;
        const timeout = setTimeout(scheduleBar, Math.max(100, nextSchedule));
        scheduledRef.current.push(timeout);
      };

      scheduleBar();
      setMuted(false);
      setStarted(true);

    } catch (e) {
      console.error('Audio setup failed:', e);
    }
  };

  const toggleMute = () => {
    if (!audioCtxRef.current) {
      startMusic();
      return;
    }
    if (muted) {
      audioCtxRef.current.resume();
      setMuted(false);
    } else {
      audioCtxRef.current.suspend();
      setMuted(true);
    }
  };

  // 🎵 AUTO-START on first click anywhere
  useEffect(() => {
    const handleFirstClick = () => {
      if (!started) startMusic();
    };
    window.addEventListener('click', handleFirstClick, { once: true });
    return () => window.removeEventListener('click', handleFirstClick);
  }, [started]);

  // 🌌 MOUSE TRACKING for background
  useEffect(() => {
    const handleMouseMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
      const blobs = document.querySelectorAll('.ambient-blob');
      blobs.forEach((blob, i) => {
        const speed = (i + 1) * 0.02;
        const x = (e.clientX / window.innerWidth - 0.5) * 100 * speed;
        const y = (e.clientY / window.innerHeight - 0.5) * 100 * speed;
        blob.style.transform = `translate(${x}px, ${y}px)`;
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      scheduledRef.current.forEach(t => clearTimeout(t));
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  return (
    <>
      {/* 🌌 DYNAMIC BACKGROUND WALLPAPER */}
      <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden bg-[#05050a]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/20 via-black to-black" />

        <div className="ambient-blob absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-purple-600/20 rounded-full blur-[120px] transition-transform duration-1000 ease-out" />
        <div className="ambient-blob absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] bg-cyan-600/20 rounded-full blur-[120px] transition-transform duration-1000 ease-out" />
        <div className="ambient-blob absolute top-[40%] left-[30%] w-[40vw] h-[40vw] bg-pink-600/10 rounded-full blur-[100px] transition-transform duration-1000 ease-out" />

        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      </div>

      {/* 🎵 MUSIC TOGGLE */}
      <button
        onClick={toggleMute}
        className={`fixed bottom-6 right-6 z-[100] px-4 py-3 rounded-full backdrop-blur-md border flex items-center gap-2 transition-all shadow-lg ${
          muted
            ? 'bg-black/60 border-white/20 text-zinc-400 hover:text-white'
            : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300 hover:text-white shadow-[0_0_20px_rgba(34,211,238,0.4)]'
        }`}
        title={muted ? 'Play ambient music' : 'Mute'}
      >
        {muted ? (
          <>
            <Music size={16} />
            <span className="text-xs font-bold uppercase tracking-widest">Play Music</span>
          </>
        ) : (
          <>
            <VolumeX size={16} className="animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-widest">Mute</span>
          </>
        )}
      </button>
    </>
  );
}
