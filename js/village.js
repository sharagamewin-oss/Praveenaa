import * as THREE from 'three';
import { clamp, lerp } from './utils.js';
import { heightAt } from './scenery.js';
import { DOCK } from './path.js';
import { woodTexture } from './props.js';
import { createCharacter } from './character.js';
import { createDog } from './dog.js';
import { createGrounds } from './grounds.js';

const CSS = `
#joy{position:fixed;left:max(1.2rem,env(safe-area-inset-left));bottom:max(1.6rem,env(safe-area-inset-bottom));width:120px;height:120px;border-radius:50%;
  background:rgba(10,20,44,.35);border:2px solid rgba(191,225,255,.4);z-index:20;touch-action:none}
#joy-knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;
  background:rgba(191,225,255,.55);box-shadow:0 0 16px rgba(143,195,238,.7);pointer-events:none}
#act-btn{position:fixed;left:0;right:0;margin:0 auto;width:fit-content;bottom:max(2rem,env(safe-area-inset-bottom));z-index:21;font-size:1rem;padding:.8rem 1.6rem}
.heart{position:fixed;z-index:30;pointer-events:none;animation:floatUp 2s ease-out forwards}
@keyframes floatUp{0%{opacity:0;transform:translateY(0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translateY(-120px) scale(1.2)}}`;

const turn = (a, b, k) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

// Walking mode: player, dog, camera, controls, trigger zones.
export function createVillage({ engine, world, config, audio, ui }) {
  const { scene, camera } = engine, canvasEl = engine.renderer.domElement;
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));

  // ---------- build ----------
  const grounds = createGrounds(config);
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  group.add(grounds.group);
  const tex = woodTexture(); tex.repeat.set(1, 5);                                   // boardwalk from the pier to the shore
  const walk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  walk.position.set(DOCK.x, 0.45, DOCK.z - DOCK.length / 2 - 6); group.add(walk);

  const hero = createCharacter(config), dog = createDog(config);
  hero.rotation.order = 'YXZ'; dog.rotation.order = 'YXZ';
  [hero, dog].forEach((o) => o.traverse((m) => { if (m.isMesh) m.castShadow = true; }));
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 64;
  const tg = tc.getContext('2d'); tg.font = '600 34px "Cormorant Garamond", Georgia, serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  tg.shadowColor = '#000'; tg.shadowBlur = 8; tg.fillStyle = '#f6fbff'; tg.fillText(config.character.name, 128, 32);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tc), transparent: true, depthWrite: false, fog: false }));
  tag.scale.set(1.5, 0.375, 1); tag.position.y = 1.4; hero.add(tag);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbfe1ff, transparent: true, opacity: 0.8, depthWrite: false }));
  marker.visible = false;
  group.add(hero, dog, marker);

  // ---------- ground, collisions ----------
  const onPier = (x, z) => Math.abs(x - DOCK.x) < 1.25 && z > DOCK.z - DOCK.length / 2 - 12 && z < DOCK.z + DOCK.length / 2;
  const groundAt = (x, z) => { let h = heightAt(x, z); if (onPier(x, z)) h = Math.max(h, 0.58); return h; };
  function blocked(x, z) {
    if (Math.abs(x) > 120 || z < -463.5) return true;                               // castle wall + outer limits
    if (z < -362 && Math.abs(x) > 78) return true;                                  // edge of the plateau
    if (groundAt(x, z) < 0.25) return true;                                         // water
    for (const c of grounds.colliders) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + 0.35) ** 2) return true; }
    return false;
  }
  function tryMove(o, dx, dz) {                                                     // slides along obstacles
    const ok = (nx, nz) => { const l = Math.hypot(nx - o.x, nz - o.z); return l < 1e-6 || (!blocked(nx, nz) && (groundAt(nx, nz) - groundAt(o.x, o.z)) / l <= 1.6); };
    if (ok(o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; return true; }
    if (ok(o.x + dx, o.z)) { o.x += dx; return true; }
    if (ok(o.x, o.z + dz)) { o.z += dz; return true; }
    return false;
  }

  // ---------- state ----------
  const P = { x: DOCK.x, z: DOCK.z + 8, y: 0.6, yaw: 0, speed: 0 };
  const D = { x: DOCK.x, z: DOCK.z + 11, y: 0.6, yaw: 0, speed: 0, hop: 0 };
  let active = false, camYaw = 0, camPitch = 0.28, camDist = coarse ? 8 : 6.5, tIn = 0, stuck = 0, target = null, currentZone = null, entering = false;
  const keys = new Set(), seen = new Set(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3(), ray = new THREE.Raycaster();
  let jx = 0, jy = 0, joyId = null;

  // ---------- DOM: joystick + action button ----------
  const joy = document.createElement('div'); joy.id = 'joy'; joy.className = 'hidden'; joy.innerHTML = '<div id="joy-knob"></div>';
  const knob = joy.firstChild;
  const actBtn = document.createElement('button'); actBtn.id = 'act-btn'; actBtn.type = 'button'; actBtn.className = 'gold-btn hidden';
  actBtn.textContent = 'Enter the castle ✨';
  document.body.append(joy, actBtn);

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

  // ---------- keyboard, mouse, touch ----------
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    const k = e.key.toLowerCase(); keys.add(k);
    if ((k === 'e' || k === 'enter') && currentZone === 'gate') enterCastle();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvasEl.addEventListener('wheel', (e) => { if (active) camDist = clamp(camDist + e.deltaY * 0.005, 3.5, 12); }, { passive: true });

  let down = null;
  canvasEl.addEventListener('pointerdown', (e) => { if (active) down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false }; });
  canvasEl.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (down.moved) { camYaw -= (e.clientX - down.lx) * 0.0055; camPitch = clamp(camPitch + (e.clientY - down.ly) * 0.004, 0.05, 1.15); }
    down.lx = e.clientX; down.ly = e.clientY;
  });
  const up = (e) => { if (down && e.pointerId === down.id) { if (!down.moved && performance.now() - down.t < 600) tap(e); down = null; } };
  canvasEl.addEventListener('pointerup', up); canvasEl.addEventListener('pointercancel', () => { down = null; });

  function tap(e) {
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
    if (ray.intersectObject(dog, true).length) { petDog(); return; }
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -P.y), tmp) && Math.hypot(tmp.x - P.x, tmp.z - P.z) < 90) {
      target = { x: tmp.x, z: tmp.z }; marker.position.set(tmp.x, groundAt(tmp.x, tmp.z) + 0.1, tmp.z); marker.visible = true;
    }
  }

  // ---------- hearts, dog, zones ----------
  function hearts(obj, n = 6) {
    obj.getWorldPosition(tmp); tmp.y += 1; tmp.project(camera); if (tmp.z > 1) return;
    const x = (tmp.x * 0.5 + 0.5) * innerWidth, y = (-tmp.y * 0.5 + 0.5) * innerHeight;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.className = 'heart'; s.textContent = ['💙', '🤍', '💖'][i % 3];
      s.style.left = x + (Math.random() * 60 - 30) + 'px'; s.style.top = y + 'px'; s.style.fontSize = 18 + Math.random() * 14 + 'px'; s.style.animationDelay = i * 0.08 + 's';
      document.body.appendChild(s); setTimeout(() => s.remove(), 2300);
    }
  }
  function petDog() { audio.bark(); hearts(dog, 6); D.hop = 0.6; }

  const dogName = config.dog.name;
  const msgs = {
    fountain: config.village?.fountainText ?? 'A frozen fountain, sparkling under the moon… even the water stopped to look at you, Praveenaa.',
    dogpark: config.village?.dogParkText ?? `Welcome to the dog park! ${dogName} has been dreaming about this corner.`,
    gate: config.village?.gateText ?? 'The great doors are glowing… something wonderful waits inside.'
  };
  function checkZones() {
    let z = null;
    for (const zn of grounds.zones) if (Math.hypot(P.x - zn.x, P.z - zn.z) < zn.r) { z = zn.id; break; }
    if (z === currentZone) return;
    currentZone = z; actBtn.classList.toggle('hidden', z !== 'gate');
    if (z && !seen.has(z)) { seen.add(z); ui.toast(msgs[z], 5500); audio.sparkle(); hearts(dog, 5); D.hop = 0.6; }
  }
  function enterCastle() {
    if (entering) return; entering = true;
    audio.chime(); hearts(hero, 8);
    window.dispatchEvent(new CustomEvent('praveenaa:enter-castle'));              // main.js hands over to the museum
  }
  actBtn.onclick = () => { actBtn.blur(); enterCastle(); };

  // ---------- start / suspend / resume ----------
  function start() {
    if (active) return;
    active = true; group.visible = true; world.girl.visible = false; world.dog.visible = false;   // she steps off the boat
    P.y = groundAt(P.x, P.z) + 0.03; D.y = P.y; tIn = 0;
    camera.getWorldDirection(tmp); camLook.copy(camera.position).addScaledVector(tmp, 12);
    engine.scene.fog.density = 0.0022;
    if (coarse) joy.classList.remove('hidden');
    setTimeout(() => ui.toast(coarse ? 'Joystick to walk · drag to look · tap the dog 🐶' : 'WASD to walk · Shift to run · drag to look · click to walk · click the dog 🐶', 6500), 3500);
  }
  /** she walks into the castle: stop reacting to input and hide the village controls */
  function suspend() {
    active = false; keys.clear(); target = null; marker.visible = false; down = null; jx = jy = 0; joyId = null;
    joy.classList.add('hidden'); actBtn.classList.add('hidden');
  }
  /** she comes back out of the castle gate, looking at the village */
  function resume() {
    P.x = 0; P.z = -446.5; P.yaw = Math.PI; P.speed = 0; P.y = groundAt(P.x, P.z) + 0.03;
    D.x = 2; D.z = -443; D.y = P.y; D.yaw = Math.PI; D.speed = 0;
    camYaw = Math.PI; camPitch = 0.28; target = null; stuck = 0; currentZone = null; entering = false; tIn = 2;
    camera.position.set(P.x + Math.sin(camYaw) * camDist * 0.96, P.y + 1.3 + Math.sin(camPitch) * camDist, P.z + Math.cos(camYaw) * camDist * 0.96);
    camLook.set(P.x, P.y + 1.2, P.z); camera.lookAt(camLook);
    active = true; if (coarse) joy.classList.remove('hidden');
  }

  function update(dt, t) {
    if (!active) return hero.position;
    tIn += dt;

    // --- input (camera-relative) ---
    let ix = jx, iz = jy;
    if (keys.has('w') || keys.has('arrowup')) iz += 1;
    if (keys.has('s') || keys.has('arrowdown')) iz -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    const mag = Math.hypot(ix, iz), sy = Math.sin(camYaw), cy = Math.cos(camYaw);
    let mx = 0, mz = 0, speed = 0;
    if (mag > 0.08) {
      mx = (-sy * iz + cy * ix) / mag; mz = (-cy * iz - sy * ix) / mag;
      const run = keys.has('shift') || (joyId !== null && mag > 0.85);
      speed = (run ? 6.5 : 3.4) * clamp(mag, 0.45, 1);
      target = null; marker.visible = false;
    } else if (target) {
      const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz);
      if (d < 0.35) { target = null; marker.visible = false; } else { mx = dx / d; mz = dz / d; speed = d > 30 ? 6.5 : 3.6; }
    }

    // --- move her ---
    const ox = P.x, oz = P.z;
    if (speed > 0) { tryMove(P, mx * speed * dt, mz * speed * dt); P.yaw = turn(P.yaw, Math.atan2(-mx, -mz), 1 - Math.exp(-dt * 12)); }
    const moved = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, 1e-4);
    P.speed = lerp(P.speed, moved, 1 - Math.exp(-dt * 10));
    if (target && speed > 0 && moved < speed * 0.2) { stuck += dt; if (stuck > 0.6) { target = null; marker.visible = false; stuck = 0; } } else stuck = 0;
    P.y = lerp(P.y, groundAt(P.x, P.z) + 0.03, 1 - Math.exp(-dt * 18));

    const sp = clamp(P.speed / 6.5, 0, 1);
    hero.position.set(P.x, P.y + (P.speed > 0.3 ? Math.abs(Math.sin(t * (7 + sp * 5))) * 0.05 : 0), P.z);
    hero.rotation.set(-0.12 * sp, P.yaw, 0);
    hero.userData.update(t);
    hero.userData.cloak.rotation.x = 0.18 * sp;

    // --- the dog follows ---
      // --- the dog follows ---
    const dx = P.x - D.x, dz = P.z - D.z, dist = Math.hypot(dx, dz);
    let dsp = 0;
    if (dist > 14) { D.x = P.x + Math.sin(P.yaw) * 1.6; D.z = P.z + Math.cos(P.yaw) * 1.6; if (blocked(D.x, D.z)) { D.x = P.x; D.z = P.z; } }
    else if (dist > 2.7) {
      const ex = P.x + Math.sin(P.yaw) * 1.5 - D.x, ez = P.z + Math.cos(P.yaw) * 1.5 - D.z, ed = Math.hypot(ex, ez) || 1;
      dsp = Math.min(7.5, 2 + dist * 1.4);
      if (!tryMove(D, (ex / ed) * dsp * dt, (ez / ed) * dsp * dt)) dsp = 0;
      D.yaw = turn(D.yaw, Math.atan2(-ex, -ez), 1 - Math.exp(-dt * 10));
    } else D.yaw = turn(D.yaw, Math.atan2(-dx, -dz), 1 - Math.exp(-dt * 3));
    D.speed = lerp(D.speed, dsp, 1 - Math.exp(-dt * 8));
    D.y = lerp(D.y, groundAt(D.x, D.z) + 0.03, 1 - Math.exp(-dt * 18));
    D.hop = Math.max(0, D.hop - dt);
    const hop = D.hop > 0 ? Math.sin((1 - D.hop / 0.6) * Math.PI) * 0.35 : 0, dm = clamp(D.speed / 4, 0, 1);
    dog.position.set(D.x, D.y + hop + Math.abs(Math.sin(t * 16)) * 0.06 * dm, D.z);
    dog.rotation.set(-0.12 * dm, D.yaw, 0);
    dog.userData.update(t);

    // --- zones, marker, scenery ---
    checkZones();
    if (marker.visible) marker.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
    grounds.update(t);

    // --- third-person camera ---
    const pc = Math.cos(camPitch), ps = Math.sin(camPitch);
    const wx = P.x + Math.sin(camYaw) * pc * camDist, wz = P.z + Math.cos(camYaw) * pc * camDist;
    const wy = Math.max(P.y + 1.3 + ps * camDist, groundAt(wx, wz) + 0.8, 0.9);
    const blend = Math.min(1, tIn / 2);                                              // eases out of the cinematic camera
    camera.position.lerp(tmp.set(wx, wy, wz), 1 - Math.exp(-dt * lerp(2.2, 7, blend)));
    camLook.lerp(tmp.set(P.x, P.y + 1.2, P.z), 1 - Math.exp(-dt * lerp(2.2, 9, blend)));
    camera.lookAt(camLook);
    const fov = camera.aspect < 1 ? 64 : 56;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = lerp(camera.fov, fov, 1 - Math.exp(-dt * 2)); camera.updateProjectionMatrix(); }
    return hero.position;
  }

  return { start, update, suspend, resume, isActive: () => active };
}
