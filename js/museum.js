import * as THREE from 'three';
import { clamp, lerp, glowTexture } from './utils.js';
import { createCharacter } from './character.js';
import { createDog } from './dog.js';
import { createOverlays } from './overlays.js';
import { createHall } from './hall.js';
import { ROOMS } from './rooms.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// The museum floats far above the lake (y = 1000) and every room sits at its own x offset, so nothing overlaps.
const MY = 1000;
const OFFSET = { hall: 0 };
ROOMS.forEach((r, i) => { OFFSET[r.id] = (i + 1) * 200; });
const turn = (a, b, k) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

const CSS = `
#tracker{position:fixed;top:max(.8rem,env(safe-area-inset-top));left:max(.8rem,env(safe-area-inset-left));z-index:20;padding:.45rem .8rem;border-radius:16px;
  background:rgba(8,18,40,.7);border:1px solid rgba(230,195,106,.4);backdrop-filter:blur(6px);font-family:var(--serif);color:var(--ice)}
.tr-title{font-size:1.05rem;letter-spacing:.04em}
.tr-dots{display:flex;gap:.3rem;margin-top:.2rem;font-size:1rem}
.tr-dots span{opacity:.35;filter:grayscale(1)}
.tr-dots span.done{opacity:1;filter:none;text-shadow:0 0 8px rgba(230,195,106,.9)}
#mu-joy{position:fixed;left:max(1.2rem,env(safe-area-inset-left));bottom:max(1.6rem,env(safe-area-inset-bottom));width:120px;height:120px;border-radius:50%;
  background:rgba(10,20,44,.35);border:2px solid rgba(191,225,255,.4);z-index:20;touch-action:none}
#mu-knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(191,225,255,.55);box-shadow:0 0 16px rgba(143,195,238,.7);pointer-events:none}
#mu-act{position:fixed;left:0;right:0;margin:0 auto;width:fit-content;max-width:90vw;bottom:max(2rem,env(safe-area-inset-bottom));z-index:21;font-size:1rem;padding:.8rem 1.6rem}
.mu-heart{position:fixed;z-index:30;pointer-events:none;animation:muFloat 2s ease-out forwards}
@keyframes muFloat{0%{opacity:0;transform:translateY(0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translateY(-120px) scale(1.2)}}
#mu-title{position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:22;width:90vw;text-align:center;font-family:var(--display);font-size:clamp(1.2rem,4vw,2rem);
  color:var(--ice);text-shadow:0 0 20px rgba(143,195,238,.8);pointer-events:none;opacity:0;transition:opacity 1.2s}
#mu-title.show{opacity:1}`;

export function createMuseum({ engine, world, config, audio, ui, store, onLeave }) {
  const { scene, camera, renderer } = engine, canvasEl = renderer.domElement;
  const coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const mcfg = config.museum || {}, B = mcfg.brightness ?? 1;          // config.museum.brightness lets you tune the light
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const overlays = createOverlays();
  try { if (document.fonts && document.fonts.load) { document.fonts.load('600 36px "Cormorant Garamond"'); document.fonts.load('700 36px "Cinzel Decorative"'); } } catch (e) { /* ignore */ }

  // ---------- 3D objects ----------
  const root = new THREE.Group(); root.position.y = MY; root.visible = false; scene.add(root);
  const hemi = new THREE.HemisphereLight(0xdbe7ff, 0x8a7860, 1.8 * B); root.add(hemi);
  const hero = createCharacter(config), dog = createDog(config);
  hero.rotation.order = 'YXZ'; dog.rotation.order = 'YXZ';
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 64;
  const tg = tc.getContext('2d'); tg.font = '600 34px "Cormorant Garamond", Georgia, serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  tg.shadowColor = '#000'; tg.shadowBlur = 8; tg.fillStyle = '#f6fbff'; tg.fillText(config.character.name, 128, 32);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tc), transparent: true, depthWrite: false, fog: false }));
  tag.scale.set(1.5, 0.375, 1); tag.position.y = 1.4; hero.add(tag);
  const blob = (r) => new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
  const heroBlob = blob(0.9), dogBlob = blob(0.6);                       // soft fake shadows
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbfe1ff, transparent: true, opacity: 0.8, depthWrite: false }));
  marker.visible = false;
  root.add(hero, dog, heroBlob, dogBlob, marker);

  // ---------- DOM ----------
  const mkEl = (tag, id, cls = '') => { const e = document.createElement(tag); e.id = id; if (cls) e.className = cls; document.body.appendChild(e); return e; };
  const tracker = mkEl('div', 'tracker', 'hidden'), titleEl = mkEl('div', 'mu-title');
  const joy = mkEl('div', 'mu-joy', 'hidden'); joy.innerHTML = '<div id="mu-knob"></div>'; const knob = joy.firstChild;
  const actBtn = mkEl('button', 'mu-act', 'gold-btn hidden'); actBtn.type = 'button';

  function updateTracker() {
    const done = ROOMS.filter((r) => store.state.rooms[r.id]).length;
    tracker.innerHTML = `<div class="tr-title">✦ Rooms ${done}/${ROOMS.length}</div><div class="tr-dots">${ROOMS.map((r) => `<span class="${store.state.rooms[r.id] ? 'done' : ''}" title="${r.name}">${r.icon}</span>`).join('')}</div>`;
  }
  let titleT = 0;
  function showTitle(text) { titleEl.textContent = text; titleEl.classList.add('show'); clearTimeout(titleT); titleT = setTimeout(() => titleEl.classList.remove('show'), 3200); }
  function hearts(obj, n = 6) {
    obj.getWorldPosition(tmp); tmp.y += 1; tmp.project(camera); if (tmp.z > 1) return;
    const x = (tmp.x * 0.5 + 0.5) * innerWidth, y = (-tmp.y * 0.5 + 0.5) * innerHeight;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.className = 'mu-heart'; s.textContent = ['💙', '🤍', '💖'][i % 3];
      s.style.left = x + (Math.random() * 60 - 30) + 'px'; s.style.top = y + 'px'; s.style.fontSize = 18 + Math.random() * 14 + 'px'; s.style.animationDelay = i * 0.08 + 's';
      document.body.appendChild(s); setTimeout(() => s.remove(), 2300);
    }
  }

  // ---------- state ----------
  const P = { x: 0, z: 0, yaw: 0, speed: 0 }, D = { x: 0, z: 0, yaw: 0, speed: 0, hop: 0 };
  const tmp = new THREE.Vector3(), goal = new THREE.Vector3(), camLook = new THREE.Vector3(), ray = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MY);
  const keys = new Set(), built = {}, hidden = [];
  let active = false, busy = false, cur = null, curZone = null, camYaw = 0, camPitch = 0.3, camDist = coarse ? 7.2 : 6, introT = 99, target = null, stuck = 0;
  let jx = 0, jy = 0, joyId = null, fadeA = 0, welcomed = false, env = null, envTried = false, saved = null;

  // ---------- context handed to every room ----------
  const ctx = {
    config, audio, ui, store, overlays, rooms: ROOMS, env: null, lum: B,
    isDone: (id) => !!store.state.rooms[id],
    hasRoom: (id) => !!(ROOMS.find((r) => r.id === id) || {}).load,
    openRoom, exitTo: (id, from) => goto(id, from), leave: () => leave(), markDone,
    toast: (m, ms) => ui.toast(m, ms)
  };
  function openRoom(id) {
    const def = ROOMS.find((r) => r.id === id);
    if (!def) return;
    if (!def.load) { audio.sparkle(); ui.toast(`${def.name} is still being prepared… come back soon, ${config.nickname} ✨`, 4000); return; }
    goto(id, 'hall');
  }
  function markDone(id) {
    if (store.state.rooms[id]) return;
    store.set('rooms', { ...store.state.rooms, [id]: true });
    updateTracker(); if (built.hall) built.hall.refresh();
    const def = ROOMS.find((r) => r.id === id), n = ROOMS.filter((r) => store.state.rooms[r.id]).length;
    audio.chime(); ui.toast(`✨ ${def ? def.name : 'Room'} complete!  (${n}/${ROOMS.length})`, 5000); hearts(dog, 8);
  }

  // ---------- environment map (soft marble reflections), created on first visit ----------
  function getEnv() {
    if (envTried) return env; envTried = true;
    try { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
    catch (e) { console.warn('Environment map unavailable, using flat lighting.', e); }
    return env;
  }

  // ---------- fades ----------
  function fade(to, ms) {
    return new Promise((res) => {
      const from = fadeA, t0 = performance.now();
      (function step() {
        const k = clamp((performance.now() - t0) / ms, 0, 1);
        fadeA = lerp(from, to, k); ui.setFade(fadeA);
        if (k < 1) requestAnimationFrame(step); else res();
      })();
    });
  }

  // ---------- hide / show the snowy world ----------
  function hideOutdoors() {
    hidden.length = 0;
    scene.children.forEach((o) => { if (o !== root && o !== camera && o.visible) { hidden.push(o); o.visible = false; } });
    saved = { fog: scene.fog.density, bg: scene.background };
    scene.fog.density = 0.0006; scene.background = new THREE.Color(0x05080f);
    world.fireflies.setIntensity(0);
  }
  function showOutdoors() {
    hidden.forEach((o) => { o.visible = true; });
    if (saved) { scene.fog.density = saved.fog; scene.background = saved.bg; }
    world.fireflies.setIntensity(1);
  }

  // ---------- rooms ----------
  async function buildRoom(id) {
    if (built[id]) return built[id];
    let room;
    if (id === 'hall') room = createHall(ctx);
    else { const def = ROOMS.find((r) => r.id === id); const make = await def.load(); room = make(ctx); }
    room.group.position.x = OFFSET[id]; room.group.visible = false; root.add(room.group);
    return (built[id] = room);
  }
  function blocked(x, z) {
    const b = cur.bounds;
    if (x < b.x[0] || x > b.x[1] || z < b.z[0] || z > b.z[1]) return true;
    for (const c of cur.colliders) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + 0.35) ** 2) return true; }
    return false;
  }
  function tryMove(o, dx, dz) {
    if (!blocked(o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; return true; }
    if (!blocked(o.x + dx, o.z)) { o.x += dx; return true; }
    if (!blocked(o.x, o.z + dz)) { o.z += dz; return true; }
    return false;
  }
  function camGoal(out) {
    const pc = Math.cos(camPitch), ps = Math.sin(camPitch), b = cur.bounds;
    const lx = clamp(P.x + Math.sin(camYaw) * pc * camDist, b.x[0] - 0.6, b.x[1] + 0.6);   // the camera never leaves the room
    const lz = clamp(P.z + Math.cos(camYaw) * pc * camDist, b.z[0] - 0.6, b.z[1] + 0.6);
    const ly = clamp(1.3 + ps * camDist, 0.9, cur.height - 0.8);
    return out.set(cur.group.position.x + lx, MY + ly, lz);
  }

  async function goto(id, from, opts = {}) {
    if (busy) return;
    busy = true; keys.clear(); target = null; marker.visible = false; jx = jy = 0; actBtn.classList.add('hidden');
    try {
      if (!opts.black) await fade(1, 450);
      const room = await buildRoom(id);
      if (cur) { cur.group.visible = false; if (cur.onLeave) cur.onLeave(); }
      cur = room; room.group.visible = true; hemi.intensity = (room.ambient ?? 1.8) * B;
      const s = room.spawn(from), ox = room.group.position.x;
      P.x = s.x; P.z = s.z; P.yaw = s.yaw; P.speed = 0; camYaw = s.yaw; camPitch = 0.3;
      D.x = s.x + Math.sin(s.yaw) * 2.4; D.z = s.z + Math.cos(s.yaw) * 2.4; D.yaw = s.yaw; D.speed = 0;
      if (blocked(D.x, D.z)) { D.x = P.x; D.z = P.z; }
      camera.fov = camera.aspect < 1 ? 66 : 58; camera.updateProjectionMatrix();
      camGoal(goal); camera.position.copy(goal); camLook.set(ox + P.x, MY + 1.3, P.z);
      if (opts.intro) { camera.position.set(ox, MY + 12, 29); camLook.set(ox, MY + 6, -18); introT = 0; } else introT = 99;
      camera.lookAt(camLook);
      curZone = null;
      if (room.onEnter) room.onEnter(from);
      updateTracker(); showTitle(room.title);
      try { renderer.compile(scene, camera); } catch (e) { /* ignore */ }
      await fade(0, 800);
      if (opts.intro && !welcomed) {
        welcomed = true;
        setTimeout(() => { ui.toast(mcfg.welcomeText ?? `Welcome to your Magical Birthday Museum, ${config.nickname} ✨ Seven doors, seven surprises…`, 7000); audio.sparkle(); hearts(dog, 5); }, 1800);
      }
    } catch (err) {
      console.error('Room failed to open:', err);
      ui.toast('Oh no, this room could not open. Please try again 💙', 5000);
      if (!cur) { busy = false; await leave(); return; }
      await fade(0, 500);
    }
    busy = false;
  }

  async function enter(startRoom) {
    if (active || busy) return;
    active = true; busy = true;
    await fade(1, 600);
    ctx.env = getEnv();
    hideOutdoors(); root.visible = true; tracker.classList.remove('hidden'); updateTracker();
    if (coarse) joy.classList.remove('hidden');
    busy = false;
    const ok = startRoom && ROOMS.some((r) => r.id === startRoom && r.load);
    await goto(ok ? startRoom : 'hall', ok ? 'hall' : 'courtyard', { black: true, intro: !ok });
  }

  async function leave() {
    if (!active) return;
    busy = true; actBtn.classList.add('hidden'); overlays.close();
    await fade(1, 500);
    if (cur) { cur.group.visible = false; if (cur.onLeave) cur.onLeave(); cur = null; }
    root.visible = false; showOutdoors();
    tracker.classList.add('hidden'); joy.classList.add('hidden'); curZone = null; active = false;
    if (onLeave) onLeave();                                              // main.js switches back to the village
    await fade(0, 800);
    busy = false;
  }

  // ---------- action button + zones ----------
  const labelOf = (z) => (typeof z.label === 'function' ? z.label() : z.label);
  function act() { if (curZone && !busy && !overlays.isOpen()) { audio.sparkle(); curZone.run(); } }
  actBtn.onclick = () => { actBtn.blur(); act(); };
  function checkZones() {
    let hit = null;
    for (const z of cur.zones) if (Math.hypot(P.x - z.x, P.z - z.z) < z.r) { hit = z; break; }
    if (hit !== curZone) { curZone = hit; if (hit) actBtn.textContent = labelOf(hit); }
    actBtn.classList.toggle('hidden', !curZone || busy || overlays.isOpen());
  }
  function petDog() { audio.bark(); hearts(dog, 6); D.hop = 0.6; }

  // ---------- input ----------
  function moveKnob(e) {
    const r = joy.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const m = Math.min(1, Math.hypot(dx, dy) / (r.width / 2)), a = Math.atan2(dy, dx);
    jx = m < 0.1 ? 0 : Math.cos(a) * m; jy = m < 0.1 ? 0 : -Math.sin(a) * m;
    knob.style.transform = `translate(${Math.cos(a) * m * 40}px, ${Math.sin(a) * m * 40}px)`;
  }
  const joyEnd = (e) => { if (e.pointerId !== joyId) return; joyId = null; jx = jy = 0; knob.style.transform = 'translate(0,0)'; };
  joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); moveKnob(e); e.preventDefault(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) moveKnob(e); });
  joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);

  window.addEventListener('keydown', (e) => {
    if (!active || overlays.isOpen()) return;
    const k = e.key.toLowerCase(); keys.add(k);
    if (k === 'e' || k === 'enter') act();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvasEl.addEventListener('wheel', (e) => { if (active) camDist = clamp(camDist + e.deltaY * 0.005, 3.5, 11); }, { passive: true });

  let down = null;
  canvasEl.addEventListener('pointerdown', (e) => { if (active) down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false }; });
  canvasEl.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (down.moved) { camYaw -= (e.clientX - down.lx) * 0.0055; camPitch = clamp(camPitch + (e.clientY - down.ly) * 0.004, 0.05, 1.1); }
    down.lx = e.clientX; down.ly = e.clientY;
  });
  canvasEl.addEventListener('pointerup', (e) => { if (down && e.pointerId === down.id) { if (!down.moved && performance.now() - down.t < 600) tap(e); down = null; } });
  canvasEl.addEventListener('pointercancel', () => { down = null; });

  function tap(e) {
    if (!cur || busy || overlays.isOpen()) return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
    const hits = ray.intersectObjects(cur.pickables || [], true);
    if (hits.length) {                                                    // photo frames, the book, the letter…
      let o = hits[0].object; while (o && !(o.userData && o.userData.pick)) o = o.parent;
      if (o) { audio.sparkle(); o.userData.pick(); return; }
    }
    if (ray.intersectObject(dog, true).length) { petDog(); return; }
    if (ray.ray.intersectPlane(groundPlane, tmp)) {
      const lx = tmp.x - cur.group.position.x, lz = tmp.z;
      if (!blocked(lx, lz) && Math.hypot(lx - P.x, lz - P.z) < 60) { target = { x: lx, z: lz }; marker.position.set(tmp.x, 0.06, tmp.z); marker.visible = true; }
    }
  }

  // ---------- per-frame ----------
  function update(dt, t) {
    if (!active || !cur) return hero.position;
    introT += dt;
    const locked = busy || overlays.isOpen();
    let ix = locked ? 0 : jx, iz = locked ? 0 : jy;
    if (!locked) {
      if (keys.has('w') || keys.has('arrowup')) iz += 1;
      if (keys.has('s') || keys.has('arrowdown')) iz -= 1;
      if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    }
    const mag = Math.hypot(ix, iz), sy = Math.sin(camYaw), cy = Math.cos(camYaw);
    let mx = 0, mz = 0, speed = 0;
    if (mag > 0.08) {
      mx = (-sy * iz + cy * ix) / mag; mz = (-cy * iz - sy * ix) / mag;
      speed = ((keys.has('shift') || (joyId !== null && mag > 0.85)) ? 6 : 3.4) * clamp(mag, 0.45, 1);
      target = null; marker.visible = false;
    } else if (target && !locked) {
      const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz);
      if (d < 0.35) { target = null; marker.visible = false; } else { mx = dx / d; mz = dz / d; speed = d > 25 ? 6 : 3.6; }
    }

    const ox0 = P.x, oz0 = P.z;
    if (speed > 0) { tryMove(P, mx * speed * dt, mz * speed * dt); P.yaw = turn(P.yaw, Math.atan2(-mx, -mz), 1 - Math.exp(-dt * 12)); }
    const moved = Math.hypot(P.x - ox0, P.z - oz0) / Math.max(dt, 1e-4);
    P.speed = lerp(P.speed, moved, 1 - Math.exp(-dt * 10));
    if (target && speed > 0 && moved < speed * 0.2) { stuck += dt; if (stuck > 0.6) { target = null; marker.visible = false; stuck = 0; } } else stuck = 0;

    const ox = cur.group.position.x, sp = clamp(P.speed / 6, 0, 1);
    hero.position.set(ox + P.x, P.speed > 0.3 ? Math.abs(Math.sin(t * (7 + sp * 5))) * 0.05 : 0, P.z);
    hero.rotation.set(-0.12 * sp, P.yaw, 0);
    hero.userData.update(t); hero.userData.cloak.rotation.x = 0.18 * sp;
    heroBlob.position.set(ox + P.x, 0.05, P.z);

    // the dog follows
    const dx = P.x - D.x, dz = P.z - D.z, dist = Math.hypot(dx, dz);
    let dsp = 0;
    if (dist > 14) { D.x = P.x + Math.sin(P.yaw) * 1.6; D.z = P.z + Math.cos(P.yaw) * 1.6; if (blocked(D.x, D.z)) { D.x = P.x; D.z = P.z; } }
    else if (dist > 2.7) {
      const ex = P.x + Math.sin(P.yaw) * 1.5 - D.x, ez = P.z + Math.cos(P.yaw) * 1.5 - D.z, ed = Math.hypot(ex, ez) || 1;
      dsp = Math.min(7, 2 + dist * 1.4);
      if (!tryMove(D, (ex / ed) * dsp * dt, (ez / ed) * dsp * dt)) dsp = 0;
      D.yaw = turn(D.yaw, Math.atan2(-ex, -ez), 1 - Math.exp(-dt * 10));
    } else D.yaw = turn(D.yaw, Math.atan2(-dx, -dz), 1 - Math.exp(-dt * 3));
    D.speed = lerp(D.speed, dsp, 1 - Math.exp(-dt * 8));
    D.hop = Math.max(0, D.hop - dt);
    const hop = D.hop > 0 ? Math.sin((1 - D.hop / 0.6) * Math.PI) * 0.35 : 0, dm = clamp(D.speed / 4, 0, 1);
    dog.position.set(ox + D.x, hop + Math.abs(Math.sin(t * 16)) * 0.06 * dm, D.z);
    dog.rotation.set(-0.12 * dm, D.yaw, 0); dog.userData.update(t);
    dogBlob.position.set(ox + D.x, 0.05, D.z);

    checkZones();
    if (cur.update) cur.update(t, dt, P);
    if (marker.visible) marker.scale.setScalar(1 + Math.sin(t * 6) * 0.12);

    // third-person camera (a slow sweep down on the very first arrival)
    camGoal(goal);
    const slow = introT < 3.2;
    camera.position.lerp(goal, 1 - Math.exp(-dt * (slow ? 1.5 : 7)));
    camLook.lerp(tmp.set(ox + P.x, MY + 1.3, P.z), 1 - Math.exp(-dt * (slow ? 2.2 : 9)));
    camera.lookAt(camLook);
    return hero.position;
  }

  return { enter, update, isActive: () => active };
}
