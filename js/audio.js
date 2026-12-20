import { clamp, lerp } from './utils.js';

// Music element + WebAudio effects. Nothing plays until the user clicks.
export function createAudio(config, store) {
  let ctx = null, master = null, music = null, pad = null, ambience = null;
  let volume = store.state.settings.volume ?? 0.7;
  let muted = !!store.state.settings.muted;
  let fade = 1;
  const level = () => (muted ? 0 : volume);

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = level();
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { console.warn('Audio unavailable', e); }
  }

  function apply() {
    if (master) master.gain.value = level();
    if (music) music.volume = clamp(level() * 0.8 * fade, 0, 1);
    if (pad) pad.gain.gain.value = 0.9 * fade;
  }

  function fadeTo(target, ms) {
    const start = fade, t0 = performance.now();
    (function step() {
      const k = clamp((performance.now() - t0) / ms, 0, 1);
      fade = lerp(start, target, k); apply();
      if (k < 1) requestAnimationFrame(step);
    })();
  }

  // ---- tiny sound effects (no files needed) ----
  function tone(freq, dur = 0.5, type = 'sine', vol = 0.15, delay = 0) {
    if (!ctx || !master) return;
    try {
      const t0 = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) { /* ignore */ }
  }
  const chime = () => { unlock(); [659.25, 880, 1318.5].forEach((f, i) => tone(f, 1.4, 'sine', 0.12, i * 0.11)); };
  const sparkle = () => { unlock(); [1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.35, 'triangle', 0.08, i * 0.06)); };
  function bark() {
    unlock(); if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t0); o.frequency.exponentialRampToValueAtTime(150, t0 + 0.16);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.25);
    } catch (e) { /* ignore */ }
  }

  // ---- very soft wind bed (starts on first tap, if any) ----
  function startAmbience() {
    unlock(); if (!ctx || ambience) return;
    try {
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      const g = ctx.createGain(); g.gain.value = 0.05;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.03;
      lfo.connect(lg); lg.connect(g.gain); lfo.start();
      src.connect(lp); lp.connect(g); g.connect(master); src.start();
      ambience = { g };
    } catch (e) { /* ignore */ }
  }

  // ---- fallback melody: soft pad + gentle sparkles, used only if assets/music.mp3 is missing ----
  function startFallback() {
    unlock(); if (!ctx || pad) return;
    try {
      const gain = ctx.createGain(); gain.gain.value = 0.9 * fade; gain.connect(master);
      const chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
      let i = 0;
      const playChord = () => {
        const t0 = ctx.currentTime, c = chords[i++ % chords.length];
        c.forEach((f) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.05, t0 + 1.8);
          g.gain.linearRampToValueAtTime(0.0001, t0 + 6.4);
          o.connect(g); g.connect(gain); o.start(t0); o.stop(t0 + 6.6);
        });
      };
      const arp = () => {
        const c = chords[(i - 1 + chords.length) % chords.length];
        const f = c[Math.floor(Math.random() * 3)] * 2;
        const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.03, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        o.connect(g); g.connect(gain); o.start(t0); o.stop(t0 + 1.7);
      };
      playChord();
      pad = { gain: { gain }, t1: setInterval(playChord, 6000), t2: setInterval(arp, 1100) };
    } catch (e) { console.warn('Fallback music failed', e); }
  }

  function startMusic() {
    unlock();
    if (music || pad) return;
    try {
      music = new Audio(config.musicFile);
      music.loop = true; music.preload = 'auto';
      fade = 0; apply();
      const fail = () => { music = null; startFallback(); fadeTo(1, 4000); };
      music.addEventListener('error', fail, { once: true });
      const p = music.play();
      if (p && p.catch) p.catch(fail);
      fadeTo(1, 4000);
    } catch (e) { startFallback(); fadeTo(1, 4000); }
  }

  return {
    unlock, startMusic, startAmbience, chime, sparkle, bark, tone,
    setVolume(v) { volume = clamp(v, 0, 1); store.setting('volume', volume); apply(); },
    getVolume: () => volume,
    toggleMute() { muted = !muted; store.setting('muted', muted); apply(); return muted; },
    isMuted: () => muted,
    pause() { try { if (music) music.pause(); if (ctx) ctx.suspend(); } catch (e) { /* ignore */ } },
    resume() { try { if (ctx) ctx.resume(); if (music && music.paused) music.play().catch(() => {}); } catch (e) { /* ignore */ } }
  };
}
