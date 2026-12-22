import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { createEngine, webglAvailable } from './engine.js';
import { createStore } from './storage.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';
import { buildWorld } from './world.js';
import { createCinematic } from './cinematic.js';
import { createVillage } from './village.js';
import { createMuseum } from './museum.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  if (!webglAvailable()) { $('loader').classList.add('hidden'); $('webgl-error').classList.remove('hidden'); return; }

  const store = createStore();
  const audio = createAudio(CONFIG, store);
  const ui = createUI(CONFIG);

  // phones start on Low graphics; her saved choice (or ?low=1) wins
  const params = new URLSearchParams(location.search);
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const initialQ = params.get('low') === '1' ? 'low' : (store.state.settings.quality || (coarse ? 'low' : 'high'));
  const engine = createEngine($('scene'), initialQ);

  // ---- settings panel ----
  const qBtn = $('quality-btn'), mBtn = $('mute-btn');
  const labelQ = (q) => { qBtn.textContent = `Graphics: ${q === 'high' ? 'High' : 'Low'}`; };
  engine.onQualityChange((q) => labelQ(q));
  qBtn.onclick = () => { const q = engine.getQuality() === 'high' ? 'low' : 'high'; engine.setQuality(q); store.setting('quality', q); };
  $('settings-btn').onclick = () => $('settings-panel').classList.toggle('hidden');
  mBtn.textContent = audio.isMuted() ? '🔇' : '🔊';
  mBtn.onclick = () => { audio.unlock(); mBtn.textContent = audio.toggleMute() ? '🔇' : '🔊'; };
  $('volume').value = audio.getVolume();
  $('volume').oninput = (e) => { audio.unlock(); audio.setVolume(parseFloat(e.target.value)); };
  $('reset-btn').onclick = () => {
    if (confirm('Reset all saved progress (rooms, wishes, scores)?')) { store.reset(); location.reload(); }
  };

  // very quiet wind starts on the first tap/key (if she touches the screen before the dock)
  const firstGesture = () => audio.startAmbience();
  window.addEventListener('pointerdown', firstGesture, { once: true });
  window.addEventListener('keydown', firstGesture, { once: true });

  // ---- build the world with a progress bar ----
  let world;
  try {
    world = await buildWorld({ engine, config: CONFIG, onStep: (label, f) => ui.setProgress(f, label) });
  } catch (err) {
    console.error(err);
    ui.setProgress(0, 'Something went wrong while building the world. Please reload, or check the browser console (F12).');
    return;
  }

  const cinematic = createCinematic({
    config: CONFIG, world, engine, ui, audio, store,
    onEnterWorld: () => window.dispatchEvent(new CustomEvent('praveenaa:enter-world'))
  });
  ui.onEnter(() => cinematic.enter());
  ui.onSkip(() => cinematic.skip());
  window.addEventListener('keydown', (e) => { if (e.key === 's' || e.key === 'S') cinematic.skip(); });
  cinematic.prime();

  // ---- Phase 2: walking mode (castle grounds, character, dog) ----
  let village = null, museum = null, mode = 'cinematic';
  try { village = createVillage({ engine, world, config: CONFIG, audio, ui }); }
  catch (err) { console.error('Village failed to build:', err); }
  window.addEventListener('praveenaa:enter-world', () => { if (village) { mode = 'village'; village.start(); } });

  // ---- Phase 3: the museum inside the castle ----
  try {
    museum = createMuseum({
      engine, world, config: CONFIG, audio, ui, store,
      onLeave: () => { mode = 'village'; if (village) village.resume(); }       // she walks back out of the gate
    });
  } catch (err) { console.error('Museum failed to build:', err); }

  let testRoom = params.get('room');                                             // ?room=gallery or ?room=letter (testing)
  window.addEventListener('praveenaa:enter-castle', () => {
    if (!village || mode === 'museum') return;
    if (!museum) { ui.toast('The museum could not open. Please reload 💙', 5000); village.resume(); return; }
    mode = 'museum'; village.suspend();
    const r = testRoom; testRoom = null;
    museum.enter(r || undefined);
  });

  // ---- main loop (paused when the tab is hidden) ----
  let last = performance.now(), elapsed = 0, raf = 0;
  const focus = new THREE.Vector3();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now; elapsed += dt;
    focus.copy(mode === 'museum' ? museum.update(dt, elapsed) : mode === 'village' ? village.update(dt, elapsed) : cinematic.update(dt));
    world.update(elapsed, dt, focus);
    engine.render(dt);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); audio.pause(); }
    else { last = performance.now(); raf = requestAnimationFrame(frame); audio.resume(); }
  });
  raf = requestAnimationFrame(frame);

  // ---- start ----
  ui.setProgress(1, 'Ready ✨');
  const go = () => {
    ui.hideLoader(); cinematic.start();
    const toHall = params.get('hall') === '1' || !!params.get('room');
    if (params.get('walk') === '1' || toHall) {                                  // testing shortcuts
      cinematic.skip(); setTimeout(() => cinematic.enter(), 1500);
      if (toHall) setTimeout(() => window.dispatchEvent(new CustomEvent('praveenaa:enter-castle')), 4500);
    }
  };
  if (CONFIG.cinematic.startMode === 'begin') {
    ui.showBegin(() => { audio.startMusic(); go(); });
  } else {
    setTimeout(go, 700);
  }
}

boot().catch((e) => {
  console.error(e);
  const t = $('loader-text'); if (t) t.textContent = 'Could not start. Are you opening it via a local server (not file://)? See the test notes.';
});
