// ============================================================
//  main.js — world, rooms, games, boat, celebration.
//  Sections are marked with // ===== headings.
// ============================================================
import * as THREE from 'three';
import { CONFIG as C } from './config.js';

const $ = s => document.querySelector(s), rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

// ===== Save / load (localStorage, safe) =====
const KEY = 'pmj-magic-v1';
let S = { done: {}, wishes: [], g: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const total = () => (S.g.stars || 0) + (S.g.quiz > 0 ? S.g.quiz * 10 : 0);

// ===== Audio: WebAudio effects + mp3 music =====
let AC;
const tone = (f, d = .25, type = 'sine', v = .07, at = 0) => { try {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); } catch (e) {} };
const chime = () => [880, 1175, 1568].forEach((f, i) => tone(f, .4, 'sine', .06, i * .08));
const bark = () => { tone(190, .12, 'sawtooth', .1); tone(140, .16, 'sawtooth', .1, .15); };
let music, cele, cur;
try { music = new Audio(C.musicFile); cele = new Audio(C.celebrationFile); music.loop = cele.loop = true; music.volume = .5; cele.volume = C.celebrationVolume; } catch (e) {}
const playTrack = a => { try { if (cur) cur.pause(); cur = a; a.play().catch(() => {}); } catch (e) {} };

// ===== Small UI helpers =====
let busy = true, stop = null;
const msgEl = $('#msg'); let mt;
function toast(t, ms = 4500) { msgEl.textContent = t; msgEl.classList.add('on'); clearTimeout(mt); mt = setTimeout(() => msgEl.classList.remove('on'), ms); }
function open(html = '') { const p = $('#panel'); p.innerHTML = `<div class="card"><button class="x">✕</button><div class="body">${html}</div></div>`; p.classList.remove('hidden'); busy = true; p.querySelector('.x').onclick = close; return p.querySelector('.body'); }
function close() { if (stop) { stop(); stop = null; } $('#panel').classList.add('hidden'); $('#panel').innerHTML = ''; busy = false; refresh(); }
function floatFx(txt, x, y) { const e = document.createElement('div'); e.className = 'fx'; e.textContent = txt; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 2400); }
function burstFx(txt, n = 10) { for (let i = 0; i < n; i++) floatFx(txt, rnd(innerWidth * .2, innerWidth * .8), rnd(innerHeight * .4, innerHeight * .8)); }
let lastSp = 0;
addEventListener('pointermove', e => { const n = performance.now(); if (n - lastSp < 40) return; lastSp = n; const s = document.createElement('div'); s.className = 'sp'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; document.body.appendChild(s); setTimeout(() => s.remove(), 800); });

// ===== Three.js basics =====
const R = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false });
R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x070d24); scene.fog = new THREE.FogExp2(0x0b1536, .011);
const cam = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, .1, 500); cam.rotation.order = 'YXZ'; cam.position.set(0, 1.7, 18);
scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x2a3a66, 1));
const moonL = new THREE.DirectionalLight(0xcfe0ff, .8); moonL.position.set(-30, 40, -20); scene.add(moonL);
addEventListener('resize', () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

const Lm = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const Bm = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, side: THREE.DoubleSide });
const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); (p || scene).add(o); return o; };
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function points(n, size, color, fn, vc) { const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(fn(i), i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, color, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: !!vc })); scene.add(p); return p; }
function glowSprite(color, size, x, y, z, parent) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); (parent || scene).add(s); return s; }
function label(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.userData.c = c; s.scale.set(6, 1.125, 1); setLabel(s, text); return s; }
function setLabel(s, t) { const c = s.userData.c, x = c.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = 'bold 38px Cormorant Garamond, serif'; x.textAlign = 'center'; x.shadowColor = '#e9c46a'; x.shadowBlur = 12; x.fillStyle = '#fff'; x.fillText(t, 256, 58); s.material.map.needsUpdate = true; }

// ===== The world =====
const ground = mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), Lm(0xe3eeff));
const lake = mesh(new THREE.CircleGeometry(24, 40).rotateX(-Math.PI / 2), Bm(0x2a6fd0), 38, .05, 0);
const stars = points(500, 1.4, 0xffffff, () => { const a = rnd(0, 6.28), b = rnd(.15, 1.3), r = 220; return [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r]; }); stars.material.fog = false;
const moon = glowSprite(0xdfeaff, 60, -50, 70, -150); moon.material.fog = false; mesh(new THREE.SphereGeometry(8, 16, 12), Bm(0xf4f8ff), -50, 70, -149).material.fog = false;
const auroraC = document.createElement('canvas'); auroraC.width = 8; auroraC.height = 128; { const x = auroraC.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(120,255,220,0)'); g.addColorStop(.5, 'rgba(120,200,255,.6)'); g.addColorStop(1, 'rgba(180,120,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }
const aurora = mesh(new THREE.PlaneGeometry(260, 60), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(auroraC), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 55, -170);
const snow = points(500, .35, 0xffffff, () => [rnd(-50, 80), rnd(0, 28), rnd(-50, 40)]);
const fireflies = points(70, .5, 0xffe9a0, () => [rnd(-20, 60), rnd(.5, 4), rnd(-25, 20)]);
const lotus = points(45, .9, 0xffd6f0, () => [rnd(20, 56), .2, rnd(-16, 10)]);
const lanterns = points(25, 1.1, 0xffb347, () => [rnd(18, 58), rnd(3, 9), rnd(-18, 8)]);
const sky = label('💙 you are the brightest star 💙'); sky.scale.set(40, 7.5, 1); sky.position.set(40, 28, -45); sky.material.fog = false; scene.add(sky);

// Palace-castle (primitives only)
const castle = new THREE.Group(); castle.position.set(0, 0, -36); scene.add(castle);
mesh(new THREE.BoxGeometry(26, 14, 10), Lm(0xb9d0ee), 0, 7, 0, castle);
mesh(new THREE.BoxGeometry(8, 26, 8), Lm(0xc6d9f2), 0, 13, -1, castle);
mesh(new THREE.ConeGeometry(6, 9, 8), Lm(0x3a5ca8), 0, 30.5, -1, castle);
[[-14, 0], [14, 0], [-9, 6], [9, 6]].forEach(([x, z], i) => { const h = 18 + i * 2; mesh(new THREE.CylinderGeometry(2.6, 3, h, 10), Lm(0xaec6e6), x, h / 2, z, castle); mesh(new THREE.ConeGeometry(3.4, 6, 10), Lm(0x2e4c94), x, h + 3, z, castle); });
const winM = Bm(0xffd27a);
for (let i = 0; i < 28; i++) mesh(new THREE.PlaneGeometry(.9, 1.5), winM, -11 + (i % 7) * 3.6, 4 + Math.floor(i / 7) * 3.4, 5.1, castle);
mesh(new THREE.PlaneGeometry(3.5, 5), Bm(0xffe7a8), 0, 2.5, 5.2, castle);
glowSprite(0xffd27a, 60, 0, 6, 8, castle);

// Village: cosy houses + snowy trees
const hg = new THREE.BoxGeometry(5, 3.5, 5), rg = new THREE.ConeGeometry(4.4, 2.6, 4).rotateY(Math.PI / 4);
for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * rnd(15, 32), z = i < 5 ? rnd(-26, -16) : rnd(-8, 14); if (x > 0 && z > -8) continue;
  mesh(hg, Lm(0xd7c4a3), x, 1.75, z); mesh(rg, Lm(0xf4f8ff), x, 4.7, z); mesh(new THREE.PlaneGeometry(1, 1), winM, x, 2, z + 2.55); glowSprite(0xffc261, 4, x, 2, z + 3); }
const tg = new THREE.ConeGeometry(1.6, 5, 7);
for (let i = 0; i < 26; i++) { const x = -rnd(12, 45), z = rnd(-32, 22); mesh(tg, Lm(0x2e5a58), x, 2.5, z); mesh(new THREE.ConeGeometry(1.1, 2, 7), Lm(0xf4f8ff), x, 4.6, z); }
// Floating candles
const candles = []; for (let i = 0; i < 22; i++) { const c = new THREE.Group(); mesh(new THREE.CylinderGeometry(.1, .1, .5, 6), Bm(0xfff3d6), 0, 0, 0, c); glowSprite(0xffb347, 1, 0, .45, 0, c); c.position.set(rnd(-14, 14), rnd(3, 7), rnd(-6, 14)); c.userData.b = i; scene.add(c); candles.push(c); }
// Icy cave on the lake shore (boat journey surprise)
mesh(new THREE.SphereGeometry(3.5, 14, 8, 0, 6.28, 0, 1.57), Bm(0xbfe4ff, .6), 44, 0, -17);
glowSprite(0x9fe0ff, 8, 44, 1.5, -17);

// Friendly dog (primitives)
const dog = new THREE.Group(); dog.position.set(3, 0, 14); scene.add(dog);
const fur = Lm(0xfff4e0); mesh(new THREE.BoxGeometry(.5, .5, 1), fur, 0, .7, 0, dog); mesh(new THREE.BoxGeometry(.4, .4, .4), fur, 0, 1.05, .6, dog);
mesh(new THREE.BoxGeometry(.18, .25, .1), Lm(0x8a6a4a), -.22, 1.2, .6, dog); mesh(new THREE.BoxGeometry(.18, .25, .1), Lm(0x8a6a4a), .22, 1.2, .6, dog);
mesh(new THREE.BoxGeometry(.2, .15, .2), Lm(0x222222), 0, 1, .85, dog);
[[-.18, .4], [.18, .4], [-.18, -.4], [.18, -.4]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(.14, .45, .14), fur, x, .22, z, dog));
const tail = mesh(new THREE.BoxGeometry(.1, .1, .45), fur, 0, .95, -.65, dog);
dog.scale.setScalar(1.6);
const pickables = []; dog.userData.act = () => { bark(); const v = dog.position.clone(); v.y = 1.5; v.project(cam); for (let i = 0; i < 5; i++) floatFx('💖', (v.x * .5 + .5) * innerWidth + rnd(-30, 30), (-v.y * .5 + .5) * innerHeight); }; pickables.push(dog);

// Doors (the museum rooms) in an arc in front of the palace
const ROOMS = [
  { id: 'gallery', n: 'Memory Gallery', i: '📸', f: gallery }, { id: 'letter', n: 'Letter Room', i: '💌', f: letter },
  { id: 'games', n: 'Adventure Games', i: '🎮', f: games }, { id: 'wish', n: 'Wish Room', i: '🪔', f: wish },
  { id: 'treasure', n: 'Treasure Room', i: '🎁', f: treasure }, { id: 'sleep', n: 'Sleepy Room', i: '🛏️', f: sleepy },
  { id: 'choc', n: 'Chocolate Room', i: '🍫', f: choc }, { id: 'final', n: 'Grand Celebration', i: '🎆', f: tryFinal }];
const doors = ROOMS.map((r, i) => { const a = -1.15 + i * (2.3 / 7), g = new THREE.Group(); g.position.set(Math.sin(a) * 12, 2, 4 - Math.cos(a) * 12);
  mesh(new THREE.BoxGeometry(2.6, 3.6, .3), Bm(0x9fd3ff, .55), 0, 0, 0, g); mesh(new THREE.PlaneGeometry(2, 3.1), Bm(0xffd98a, .45), 0, 0, .17, g); glowSprite(0xffd98a, 6, 0, 0, .3, g);
  const l = label(''); l.position.y = 2.7; g.add(l); g.lookAt(0, 2, 30); Object.assign(g.userData, { id: r.id, n: r.n, i: r.i, lab: l, act: r.f, y: 2 }); scene.add(g); pickables.push(g); return g; });

// Boat + island
const boat = new THREE.Group(); boat.position.set(16, .25, 6); scene.add(boat);
mesh(new THREE.BoxGeometry(1.2, .5, 2.6), Lm(0xc9a36a), 0, .25, 0, boat); mesh(new THREE.ConeGeometry(.6, 1, 4).rotateX(Math.PI / 2), Lm(0xc9a36a), 0, .25, 1.7, boat);
mesh(new THREE.SphereGeometry(.2, 8, 6), Bm(0xffd98a), 0, 1.2, 0, boat); glowSprite(0xffd98a, 3, 0, 1.2, 0, boat);
const bl = label('🚤 Magic Boat'); bl.position.y = 3; boat.add(bl); boat.userData.act = boatPanel; pickables.push(boat);
mesh(new THREE.CylinderGeometry(4, 4.5, .4, 16), Lm(0xf4f8ff), 54, .1, -9); const chest = mesh(new THREE.BoxGeometry(1, .7, .7), Lm(0xd9a441, 0x553300), 54, .65, -9); glowSprite(0xffd98a, 6, 54, 1, -9);
const curve = new THREE.CatmullRomCurve3([[16, .25, 6], [24, .25, 0], [32, .25, -7], [40, .25, 2], [48, .25, -6], [52.5, .25, -8.5]].map(a => new THREE.Vector3(...a)));

// ===== Controls: drag-look, WASD, tap-to-move =====
let yaw = 0, pitch = 0, target = null; const P = cam.position, keys = {}, rc = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
addEventListener('keydown', e => keys[e.key.toLowerCase()] = 1); addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0);
let down = null;
$('#c').addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, ly: e.clientY, moved: 0 }; });
addEventListener('pointermove', e => { if (!down || busy) return; yaw -= (e.clientX - down.lx) * .005; pitch = Math.max(-1, Math.min(1, pitch - (e.clientY - down.ly) * .004)); down.moved += Math.abs(e.clientX - down.lx) + Math.abs(e.clientY - down.ly); down.lx = e.clientX; down.ly = e.clientY; });
addEventListener('pointerup', e => { if (!down) return; const d = down; down = null; if (busy || d.moved > 10 || performance.now() - d.t > 450) return;
  rc.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam);
  for (const h of rc.intersectObjects(pickables, true)) { let n = h.object; while (n && !n.userData.act) n = n.parent; if (n) { n.userData.act(); return; } }
  const v = new THREE.Vector3(); if (rc.ray.intersectPlane(plane, v)) target = v; });

// ===== Progress / hints =====
const ITEMS = [...ROOMS.slice(0, 7), { id: 'boat', n: 'Boat', i: '🚤' }];
const ready = () => ['boat', 'wish', 'games', 'letter'].every(k => S.done[k]);
const treasureReady = () => ['gallery', 'letter', 'games', 'wish'].every(k => S.done[k]);
function refresh() { save();
  $('#prog').innerHTML = ITEMS.map(r => `<b class="${S.done[r.id] ? 'ok' : ''}" title="${r.n}">${r.i}</b>`).join('') + `<b class="${ready() ? 'ok' : ''}" title="Grand Celebration">🎆</b>`;
  doors.forEach(d => setLabel(d.userData.lab, (S.done[d.userData.id] ? '✓ ' : '') + d.userData.i + ' ' + d.userData.n + (d.userData.id === 'final' && !ready() ? ' 🔒' : ''))); }
$('#hintBtn').onclick = () => { const order = ['boat', 'letter', 'games', 'wish', 'gallery', 'treasure', 'final']; const k = order.find(k => k === 'final' ? true : !S.done[k]); toast('💡 ' + (C.hints[k] || '')); };
$('#resetBtn').onclick = () => { if (confirm('Reset all progress, wishes and scores?')) { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); } };
$('#playBtn').onclick = () => { try { cur && (cur.paused ? cur.play() : cur.pause()); } catch (e) {} };
$('#vol').oninput = e => { try { music.volume = +e.target.value; cele.volume = Math.min(1, +e.target.value + .3); } catch (x) {} };

// ===== ROOMS =====
function gallery(b) { b = b || open(); b.innerHTML = '<h2>📸 Memory Gallery</h2><div class="grid"></div><p class="small">Tap a frame to see it bigger</p>';
  const g = b.querySelector('.grid'); C.photos.forEach(p => { const f = document.createElement('figure'); f.innerHTML = `<img src="${p.src}" alt=""><figcaption>${p.caption}</figcaption>`;
    f.querySelector('img').onerror = e => { e.target.outerHTML = '<div class="ph">✨🖼️</div>'; };
    f.onclick = () => { b.innerHTML = `<div class="big"><img src="${p.src}" onerror="this.outerHTML='<div class=ph>✨🖼️</div>'"></div><p>${p.caption}</p><button id="bk">← Back</button>`; b.querySelector('#bk').onclick = () => gallery(b); };
    g.appendChild(f); }); S.done.gallery = 1; }

function letter() { const b = open('<h2>💌 Letter Room</h2><div class="parch" id="lt"></div><button id="sk">Skip ▸</button>'); const el = b.querySelector('#lt'), txt = C.birthdayLetter; let i = 0;
  const iv = setInterval(() => { el.textContent = txt.slice(0, ++i); if (i % 3 == 0) tone(1200 + rnd(0, 300), .03, 'triangle', .02); if (i >= txt.length) fin(); }, 35);
  function fin() { clearInterval(iv); el.textContent = txt; S.done.letter = 1; save(); } stop = () => clearInterval(iv); b.querySelector('#sk').onclick = fin; }

function games(b) { b = b || open(); const g = S.g, rw = total() >= C.rewardScore ? `<p>${C.rewardMessage}</p>` : '';
  b.innerHTML = `<h2>🎮 Adventure Game Room</h2><p>Total score: <b>${total()}</b></p>
  <button data-g="stars">⭐ Catch the Golden Stars ${g.stars != null ? '✓' : ''}</button><button data-g="hunt">🔎 Hidden Treasure Hunt ${g.hunt ? '✓' : ''}</button><button data-g="quiz">💗 Praveenaa Quiz ${g.quiz != null ? '✓' : ''}</button>${rw}`;
  b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => ({ stars, hunt, quiz })[x.dataset.g](b));
  if (g.stars != null && g.hunt && g.quiz != null) S.done.games = 1; save(); }

function stars(b) { b.innerHTML = '<h3>Catch the Golden Stars</h3><p>⏱ <span id="t">45</span>s &nbsp; ⭐ <span id="s">0</span></p><canvas id="g" width="360" height="440"></canvas><p class="small">Tap the stars! The golden ball is worth 5.</p>';
  const cn = b.querySelector('#g'), x = cn.getContext('2d'); let o = [], sc = 0, t = 45, last = performance.now(), run = true, sp = 0;
  cn.onpointerdown = e => { const r = cn.getBoundingClientRect(), px = (e.clientX - r.left) * 360 / r.width, py = (e.clientY - r.top) * 440 / r.height;
    for (const s of o) if (Math.hypot(s.x - px, s.y - py) < 36) { s.d = 1; sc += s.b ? 5 : 1; chime(); break; } };
  stop = () => run = false;
  (function f(n) { if (!run) return; const dt = Math.min((n - last) / 1000, .1); last = n; t -= dt; sp -= dt;
    if (sp <= 0) { sp = .45; o.push({ x: rnd(25, 335), y: -20, v: rnd(90, 180), b: Math.random() < .12 }); }
    x.fillStyle = '#0b1a40'; x.fillRect(0, 0, 360, 440); o = o.filter(s => !s.d && s.y < 460);
    for (const s of o) { s.y += s.v * dt; if (s.b) { s.x += Math.sin(s.y / 15) * 3; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(s.x - 14, s.y - 6, 12, 4, -.5, 0, 6.3); x.ellipse(s.x + 14, s.y - 6, 12, 4, .5, 0, 6.3); x.fill(); x.fillStyle = '#e9c46a'; x.beginPath(); x.arc(s.x, s.y, 10, 0, 6.3); x.fill(); } else { x.font = '30px serif'; x.fillText('⭐', s.x - 15, s.y + 10); } }
    b.querySelector('#t').textContent = Math.max(0, Math.ceil(t)); b.querySelector('#s').textContent = sc;
    if (t <= 0) { run = false; S.g.stars = Math.max(S.g.stars || 0, sc); stop = null; b.innerHTML = `<h2>Time's up! ⭐ ${sc}</h2><p>Best: ${S.g.stars}</p><button id="bk">Back</button>`; b.querySelector('#bk').onclick = () => games(b); chime(); save(); return; }
    requestAnimationFrame(f); })(last); }

function hunt(b) { const items = ['🗝️', '👑', '📜', '🔮', '🪶', '💎']; let f = 0;
  b.innerHTML = `<h3>Find the Hidden Treasure</h3><p>Found <span id="n">0</span>/6 — tap the faint glints in the palace room!</p><div class="room">${items.map(e => `<i class="hid" style="left:${rnd(4, 90)}%;top:${rnd(6, 86)}%">${e}</i>`).join('')}</div><div id="ch"></div>`;
  b.querySelectorAll('.hid').forEach(el => el.onclick = () => { el.classList.add('found'); chime(); b.querySelector('#n').textContent = ++f;
    if (f == 6) { b.querySelector('#ch').innerHTML = '<button id="oc">🧰 Open the chest</button>'; b.querySelector('#oc').onclick = () => { S.g.hunt = 1; save(); b.innerHTML = `<h2>🧰 Unlocked!</h2><p>${C.huntReward}</p><button id="bk">Back</button>`; b.querySelector('#bk').onclick = () => games(b); chime(); burstFx('✨'); }; } }); }

function quiz(b) { const Q = shuffle(C.quizQuestions); let i = 0, sc = 0;
  (function ask() { if (i >= Q.length) { S.g.quiz = sc; save(); const pct = sc / Q.length; b.innerHTML = `<h2>Score: ${sc}/${Q.length}</h2><p>${pct > .8 ? '🏆 Legend! You know everything!' : pct > .5 ? '✨ Well done, adventurer!' : '💙 Cute effort — you still win!'}</p><p>Quiz points: ${sc * 10}</p>${total() >= C.rewardScore ? `<p>${C.rewardMessage}</p>` : ''}<button id="bk">Back</button>`; b.querySelector('#bk').onclick = () => games(b); chime(); return; }
    const q = Q[i], correct = q.options[q.answer]; b.innerHTML = `<p class="small">Question ${i + 1}/${Q.length}</p><h3>${q.question}</h3><div id="o"></div><p id="nt"></p>`;
    shuffle(q.options).forEach(op => { const k = document.createElement('button'); k.className = 'opt'; k.textContent = op; k.onclick = () => { const ok = op === correct; if (ok) { sc++; chime(); } else tone(180, .3, 'square', .05);
      b.querySelectorAll('.opt').forEach(z => { z.disabled = true; if (z.textContent === correct) z.style.background = '#9be59b'; else if (z === k) z.style.background = '#f19c9c'; });
      b.querySelector('#nt').innerHTML = (q.note ? q.note + '<br>' : '') + '<button id="nx">Next ▸</button>'; b.querySelector('#nx').onclick = () => { i++; ask(); }; }; b.querySelector('#o').appendChild(k); }); })(); }

function wish(b) { b = b || open(); const n = S.wishes.length;
  if (n >= 3) { b.innerHTML = `<h2>🪔 Your Three Wishes</h2>${S.wishes.map((w, i) => `<p>✨ ${i + 1}. ${w.replace(/</g, '&lt;')}</p>`).join('')}<p>The magic of your birthday is just beginning!</p><button id="again">Make new wishes</button>`; b.querySelector('#again').onclick = () => { S.wishes = []; save(); wish(b); }; S.done.wish = 1; return; }
  b.innerHTML = `<div class="lamp" id="lamp">🪔</div><h3>${n ? '' : 'Every birthday deserves a little magic. Make three wishes, ' + C.nickname + '.'}</h3><p>Wish ${n + 1} of 3</p><input type="text" id="w" maxlength="120" placeholder="Type your wish…"><button id="mk">Make the wish ✨</button><p id="wm"></p>`;
  b.querySelector('#mk').onclick = () => { const v = b.querySelector('#w').value.trim(); if (!v) return toast('Type a wish first 💙', 2000); S.wishes.push(v); save(); b.querySelector('#lamp').classList.add('on'); burstFx('⭐', 12); burstFx('💨', 4); [660, 880, 1100, 1320].forEach((f, i) => tone(f, .5, 'sine', .05, i * .12));
    b.querySelector('#wm').textContent = S.wishes.length < 3 ? 'May your wishes find their way to reality.' : 'The magic of your birthday is just beginning!'; b.querySelector('#mk').remove(); b.querySelector('#w').remove();
    const nb = document.createElement('button'); nb.textContent = S.wishes.length < 3 ? 'Next wish ▸' : 'See my wishes'; nb.onclick = () => wish(b); b.appendChild(nb); if (S.wishes.length >= 3) { S.done.wish = 1; save(); } }; }

function treasure() { const b = open('<h2>🎁 Treasure Room</h2>');
  if (!treasureReady()) { b.innerHTML += '<div class="lamp">🔒</div><p>The chest stays locked until you finish the Memory Gallery, Letter Room, Game Room and Wish Room.</p>'; return; }
  b.innerHTML += '<button id="oc" style="font-size:2em">🧰 Open the chest</button>'; b.querySelector('#oc').onclick = () => { b.innerHTML = `<h2>🎁 Treasure!</h2><p>${C.treasureMessage}</p><h3>Our favourite memory</h3><p>${C.ourFavouriteMemory}</p>`; S.done.treasure = 1; save(); chime(); burstFx('💎'); }; }

function sleepy() { const b = open(`<h2>🛏️ The Sleepy Room</h2><p style="font-size:60px">🛏️🔥</p><p style="border:2px dashed #e9c46a;padding:8px">Do Not Disturb: Birthday Sleep Mode ON</p><button id="sl">😴 Sleep till night</button>`);
  b.querySelector('#sl').onclick = () => { const k = $('#black'); k.innerHTML = '💤<small>Shhh… dreaming of chocolate…</small>'; k.classList.add('on'); [392, 440, 523, 440, 392, 330, 392].forEach((f, i) => tone(f, 1, 'sine', .04, i * .7));
    setTimeout(() => { k.innerHTML = '<span style="font-size:.25em">Wake up, birthday girl! 🎂</span>'; chime(); }, 5200); setTimeout(() => { k.classList.remove('on'); S.done.sleep = 1; close(); }, 7800); }; }

function choc() { const b = open('<h2>🍫 The Chocolate Room</h2><p>Collected: <b id="cc">0</b>/15</p><div class="room" id="cr"></div>'); const r = b.querySelector('#cr'); let n = 0;
  for (let i = 0; i < 15; i++) { const e = document.createElement('span'); e.className = 'choc'; e.textContent = i % 3 ? '🍫' : '🥚'; e.style.cssText = `left:${rnd(3, 88)}%;top:${rnd(5, 85)}%;animation-delay:${rnd(0, 2)}s`;
    e.onclick = () => { e.remove(); b.querySelector('#cc').textContent = ++n; chime(); if (n == 15) { S.done.choc = 1; toast('All chocolates collected! 🍫💙'); } }; r.appendChild(e); } }

// ===== Boat journey =====
let J = null;
function boatPanel() { const b = open('<h2>🚤 The Magic Boat</h2><p>Sit back and enjoy the ride across the glowing lake.</p><button id="go">Start Journey ✨</button>'); b.querySelector('#go').onclick = () => { close(); busy = true; J = { t: 0, k: 0 }; $('#hud').classList.add('hidden'); chime(); }; }
function endJourney() { J = null; cam.position.set(14, 1.7, 8); yaw = .9; pitch = 0; chest.rotation.x = -.5;
  const b = open(`<h2>🏝️ The Island Chest</h2><p>${C.boatChestMessage}</p><button id="ok">Return to shore</button>`); S.done.boat = 1; chime(); burstFx('✨');
  b.querySelector('#ok').onclick = () => { $('#hud').classList.remove('hidden'); boat.position.set(16, .25, 6); boat.rotation.set(0, 0, 0); close(); }; }

// ===== Grand celebration =====
const FWN = 900, FW = points(FWN, 1.4, 0xffffff, () => [0, -99, 0], true), fwV = new Float32Array(FWN * 3), fwL = new Float32Array(FWN);
FW.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FWN * 3), 3)); let fwOn = false, fwI = 0;
function launch() { const ox = rnd(-16, 16), oy = rnd(8, 18), oz = rnd(-34, -16), col = new THREE.Color().setHSL(Math.random(), 1, .65), p = FW.geometry.attributes.position, c = FW.geometry.attributes.color;
  for (let k = 0; k < 30; k++) { const i = (fwI++) % FWN, v = new THREE.Vector3().randomDirection().multiplyScalar(rnd(3, 8)); p.setXYZ(i, ox, oy, oz); c.setXYZ(i, col.r, col.g, col.b); fwV.set([v.x, v.y, v.z], i * 3); fwL[i] = 2; }
  tone(rnd(100, 200), .3, 'sawtooth', .05); c.needsUpdate = true; }
const cake = new THREE.Group(); cake.position.set(0, .7, 8); cake.visible = false; scene.add(cake); const flames = [];
mesh(new THREE.CylinderGeometry(2, 2.2, .3, 20), Lm(0xd4af6a), 0, -.45, 0, cake);
[[1.4, .8, 0xa8d8ff, -.2], [1.05, .7, 0xffffff, .6], [.7, .6, 0xa8d8ff, 1.25]].forEach(([r, h, c, y]) => mesh(new THREE.CylinderGeometry(r, r, h, 20), Lm(c), 0, y, 0, cake));
for (let i = 0; i < 5; i++) { const a = i * 1.256, x = Math.cos(a) * .4, z = Math.sin(a) * .4; mesh(new THREE.CylinderGeometry(.05, .05, .4, 6), Lm(0xffe0e0), x, 1.75, z, cake); flames.push(glowSprite(0xffb347, .5, x, 2.1, z, cake)); }
cake.userData.act = () => blow(); pickables.push(cake); let blown = false;
function blow() { if (blown) return; blown = true; flames.forEach(f => f.visible = false); [523, 659, 784, 1047].forEach((f, i) => tone(f, .6, 'triangle', .07, i * .15)); for (let i = 0; i < 5; i++) setTimeout(launch, i * 150);
  $('#fm').textContent = C.finalMessage; $('#micBtn').classList.add('hidden'); $('#celbtn').classList.remove('hidden'); }
async function mic() { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); AC = AC || new AudioContext(); const a = AC.createAnalyser(), d = new Uint8Array(a.fftSize); AC.createMediaStreamSource(st).connect(a); toast('Blow towards your microphone! 🎤');
  const iv = setInterval(() => { a.getByteTimeDomainData(d); let m = 0; d.forEach(v => m = Math.max(m, Math.abs(v - 128))); if (m > 70 || blown) { clearInterval(iv); st.getTracks().forEach(t => t.stop()); blow(); } }, 100); } catch (e) { toast('No microphone — just tap the cake! 🎂'); } }
$('#micBtn').onclick = mic;
function tryFinal() { if (!ready()) { const miss = [['boat', 'the Boat Journey'], ['wish', 'the Wish Lamp'], ['games', 'all 3 Games'], ['letter', 'the Letter']].filter(([k]) => !S.done[k]).map(a => a[1]); toast('🔒 Still to do: ' + miss.join(', ')); return; } celebrate(); }
function celebrate() { busy = true; fwOn = false; blown = false; $('#hud').classList.add('hidden'); $('#cel').classList.add('hidden'); const k = $('#black'); k.classList.add('on'); let n = 3; k.textContent = n; playTrack(cele);
  const iv = setInterval(() => { n--; if (n > 0) { k.textContent = n; tone(440, .2); } else { clearInterval(iv); k.textContent = ''; k.classList.remove('on'); P.set(0, 1.7, 14); yaw = 0; pitch = .12; cake.visible = true; flames.forEach(f => f.visible = true);
    $('#cel').classList.remove('hidden'); $('#fm').textContent = ''; $('#celbtn').classList.add('hidden'); $('#micBtn').classList.remove('hidden'); fwOn = true; for (let i = 0; i < 4; i++) setTimeout(launch, i * 250); chime(); } }, 1200); k.textContent = 3; tone(440, .2); }
$('#gift').onclick = () => { const b = open('<h2>🎁</h2><button id="og" style="font-size:2em">Open the gift</button>'); b.querySelector('#og').onclick = () => { b.innerHTML = `<h2>💌</h2><p style="font-size:1.3em">${C.giftLine}</p>`; chime(); burstFx('💙'); }; };
$('#replay').onclick = celebrate;

// ===== Main loop =====
const clock = new THREE.Clock(), up = new THREE.Vector3();
function loop() { requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;
  const sp = snow.geometry.attributes.position; for (let i = 0; i < sp.count; i++) { let y = sp.getY(i) - dt * (1.2 + (i % 5) * .3); if (y < 0) y = 28; sp.setY(i, y); sp.setX(i, sp.getX(i) + Math.sin(t + i) * dt * .3); } sp.needsUpdate = true;
  fireflies.position.y = Math.sin(t) * .4; fireflies.rotation.y = Math.sin(t * .1) * .05; lanterns.position.y = Math.sin(t * .5) * 1.5; lake.material.color.setHSL(.6, .7, .38 + Math.sin(t) * .05); aurora.material.opacity = .6 + Math.sin(t * .4) * .3;
  candles.forEach(c => c.position.y += Math.sin(t * 1.3 + c.userData.b) * .004); doors.forEach((d, i) => d.position.y = 2 + Math.sin(t * 1.5 + i) * .1);
  if (!busy) { const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0); yaw -= ((keys.arrowleft ? 1 : 0) - (keys.arrowright ? 1 : 0)) * dt * 1.8;
    if (f || s) { target = null; P.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * dt * 6; P.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * dt * 6; }
    else if (target) { const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz); if (d < .3) target = null; else { P.x += dx / d * dt * 6; P.z += dz / d * dt * 6; } }
    P.x = Math.max(-45, Math.min(12, P.x)); P.z = Math.max(-20, Math.min(30, P.z)); }
  const dx = P.x - dog.position.x, dz = P.z - dog.position.z, dd = Math.hypot(dx, dz); if (dd > 3.5) { dog.position.x += dx / dd * dt * 4.5; dog.position.z += dz / dd * dt * 4.5; dog.rotation.y = Math.atan2(dx, dz); } tail.rotation.y = Math.sin(t * 12) * .6;
  if (J) { J.t += dt / 40; const u = Math.min(J.t, 1), pos = curve.getPoint(u), tan = curve.getTangent(u); boat.position.copy(pos); boat.position.y = .25 + Math.sin(t * 2) * .05; boat.lookAt(pos.x + tan.x, pos.y, pos.z + tan.z);
    cam.position.set(pos.x - tan.x * 5, 2.6, pos.z - tan.z * 5); cam.lookAt(pos.x + tan.x * 8, 1.4, pos.z + tan.z * 8); yaw = cam.rotation.y; pitch = cam.rotation.x;
    if (J.k < C.boatMessages.length && u > (J.k + .5) / (C.boatMessages.length + .5) * .95) toast(C.boatMessages[J.k++], 6000); if (u >= 1) endJourney(); }
  else cam.rotation.set(pitch, yaw, 0);
  if (fwOn) { if (Math.random() < .03) launch(); const p = FW.geometry.attributes.position; for (let i = 0; i < FWN; i++) if (fwL[i] > 0) { fwL[i] -= dt; fwV[i * 3 + 1] -= 3 * dt; p.setXYZ(i, p.getX(i) + fwV[i * 3] * dt, p.getY(i) + fwV[i * 3 + 1] * dt, p.getZ(i) + fwV[i * 3 + 2] * dt); if (fwL[i] <= 0) p.setY(i, -99); } p.needsUpdate = true; }
  cake.rotation.y += dt * .3; flames.forEach((f, i) => f.scale.setScalar(.45 + Math.sin(t * 9 + i) * .08));
  R.render(scene, cam); }

// ===== Start-up: loading → welcome → world =====
$('#wn').textContent = C.nickname; $('#title').textContent = `HAPPY BIRTHDAY, ${C.nickname.toUpperCase()}!`; refresh(); loop();
{ const t0 = new Date(C.birthdayDate).getTime(); if (t0 > Date.now()) { const tick = () => { const d = Math.max(0, t0 - Date.now()); $('#cd').textContent = `✨ ${Math.floor(d / 864e5)}d ${Math.floor(d / 36e5) % 24}h ${Math.floor(d / 6e4) % 60}m ${Math.floor(d / 1e3) % 60}s until your ${C.age}th birthday ✨`; }; tick(); setInterval(tick, 1000); $('#fool').textContent = C.aprilFoolLine; } }
let pr = 0; const lv = setInterval(() => { pr += 20; $('#lb').style.width = pr + '%'; if (pr >= 100) { clearInterval(lv); $('#loading').classList.add('hidden'); $('#welcome').classList.remove('hidden'); } }, 250);
$('#enter').onclick = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} playTrack(music); chime();
  $('#welcome').classList.add('hidden'); $('#hud').classList.remove('hidden'); busy = false; toast(`Welcome, ${C.nickname}! Walk to the glowing doorways ✨`, 6000); };
