import * as THREE from 'three';
import { canvas, mulberry32, glowTexture } from './utils.js';

// Every texture in the museum is painted with code (no image files to load).
const mk = (cv, rx = 1, ry = 1, repeat = true) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return t;
};

/** white + light-blue marble tiles with gold joints (one tile = 8 world units) */
export function marbleTexture(rx, ry) {
  const S = 512, N = 4, cell = S / N, c = canvas(S), g = c.getContext('2d'), r = mulberry32(12);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    g.fillStyle = (x + y) % 2 ? '#c3d5ec' : '#eef3fa'; g.fillRect(x * cell, y * cell, cell, cell);
    g.save(); g.beginPath(); g.rect(x * cell, y * cell, cell, cell); g.clip();
    for (let k = 0; k < 5; k++) {
      g.strokeStyle = `rgba(110,140,185,${0.1 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 1.6; g.beginPath();
      let px = x * cell + r() * cell, py = y * cell + r() * cell; g.moveTo(px, py);
      for (let s = 0; s < 4; s++) { px += (r() - 0.5) * cell * 0.8; py += (r() - 0.5) * cell * 0.8; g.quadraticCurveTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 40, px, py); }
      g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(217,178,90,0.8)'; g.lineWidth = 3;
  for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, S); g.moveTo(0, i * cell); g.lineTo(S, i * cell); g.stroke(); }
  return mk(c, rx, ry);
}

/** warm wooden planks */
export function parquetTexture(rx, ry) {
  const S = 512, c = canvas(S), g = c.getContext('2d'), r = mulberry32(14);
  for (let y = 0; y < S; y += 64) {
    const o = ((y / 64) % 2) * 64;
    for (let x = -128; x < S; x += 128) {
      const v = Math.floor(78 + r() * 40);
      g.fillStyle = `rgb(${v},${Math.floor(v * 0.68)},${Math.floor(v * 0.42)})`; g.fillRect(x + o + 1, y + 1, 126, 62);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(30,15,5,${0.05 + r() * 0.1})`; g.fillRect(x + o + r() * 120, y + 2 + r() * 58, 20 + r() * 70, 1); }
    }
  }
  return mk(c, rx, ry);
}

// One tile = a full wall height (so the wainscot sits at the bottom). Cached per tone.
const wallCache = {};
function wallCanvas(tone) {
  if (wallCache[tone]) return wallCache[tone];
  const W = 256, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = mulberry32(18), wy = H * 0.84;
  g.fillStyle = tone; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 3 + r() * 22, 2); }
  g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 2;
  for (let y = 40; y < wy - 60; y += 64) for (let x = 0; x < W; x += 64) {
    g.beginPath(); g.moveTo(x + 32, y + 6); g.lineTo(x + 58, y + 32); g.lineTo(x + 32, y + 58); g.lineTo(x + 6, y + 32); g.closePath(); g.stroke();
  }
  g.fillStyle = '#e6eef8'; g.fillRect(0, wy, W, H - wy);
  g.strokeStyle = 'rgba(120,150,190,.75)'; g.lineWidth = 3; g.strokeRect(14, wy + 22, W - 28, H - wy - 40);
  g.strokeStyle = 'rgba(217,178,90,.7)'; g.lineWidth = 2; g.strokeRect(24, wy + 32, W - 48, H - wy - 60);
  g.fillStyle = '#d9b25a'; g.fillRect(0, wy - 5, W, 9);
  return (wallCache[tone] = c);
}
/** len = wall length, H = wall height (world units) */
export function wallTexture(len, H, tone = '#a9c2e0') {
  const t = mk(wallCanvas(tone)); t.repeat.set(len / (H / 4), 1); return t;
}

/** midnight-blue coffered ceiling with gold lines (one tile = 8 units) */
export function ceilingTexture(rx, ry) {
  const S = 256, c = canvas(S), g = c.getContext('2d'), r = mulberry32(21);
  g.fillStyle = '#0d1b3d'; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(217,178,90,.85)'; g.lineWidth = 4; g.strokeRect(2, 2, S - 4, S - 4);
  g.strokeStyle = 'rgba(217,178,90,.45)'; g.lineWidth = 2; g.strokeRect(22, 22, S - 44, S - 44);
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`; g.fillRect(30 + r() * (S - 60), 30 + r() * (S - 60), 1.5, 1.5); }
  g.fillStyle = 'rgba(217,178,90,.9)'; g.beginPath(); g.arc(S / 2, S / 2, 5, 0, 6.3); g.fill();
  return mk(c, rx, ry);
}

// A snowy village under a starry sky (used for windows and skylights)
function drawNight(g, W, H, r) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#071230'); gr.addColorStop(0.65, '#183262'); gr.addColorStop(1, '#34568c');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = 1 + r() * 1.6; g.fillRect(r() * W, r() * H * 0.75, s, s); }
  const mx = W * (0.3 + r() * 0.4), my = H * 0.2, mg = g.createRadialGradient(mx, my, 0, mx, my, W * 0.28);
  mg.addColorStop(0, 'rgba(220,235,255,.9)'); mg.addColorStop(0.2, 'rgba(160,190,255,.35)'); mg.addColorStop(1, 'rgba(160,190,255,0)');
  g.fillStyle = mg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#f2f7ff'; g.beginPath(); g.arc(mx, my, W * 0.055, 0, 6.3); g.fill();
  for (let x = -10; x < W; x += 38) {
    const h = 30 + r() * 46;
    g.fillStyle = '#0b1530'; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H - h); g.lineTo(x + 19, H - h - 24); g.lineTo(x + 38, H - h); g.lineTo(x + 38, H); g.fill();
    g.fillStyle = 'rgba(235,245,255,.9)'; g.beginPath(); g.moveTo(x - 2, H - h + 1); g.lineTo(x + 19, H - h - 26); g.lineTo(x + 40, H - h + 1); g.lineTo(x + 19, H - h - 18); g.fill();
    if (r() < 0.65) { g.fillStyle = '#ffd27a'; g.fillRect(x + 14, H - h + 12, 7, 9); }
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; g.beginPath(); g.arc(r() * W, r() * H, 0.8 + r() * 2, 0, 6.3); g.fill(); }
}

/** tall arched window (transparent outside the arch), aspect 1:2 */
export function windowTexture(seed = 1) {
  const W = 256, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = mulberry32(seed * 31 + 5);
  const arch = () => { g.beginPath(); g.moveTo(10, H - 6); g.lineTo(10, 128); g.arc(W / 2, 128, W / 2 - 10, Math.PI, 0); g.lineTo(W - 10, H - 6); g.closePath(); };
  g.save(); arch(); g.clip(); drawNight(g, W, H, r); g.restore();
  g.strokeStyle = '#d9b25a'; g.lineWidth = 5; g.beginPath();
  g.moveTo(W / 2, 10); g.lineTo(W / 2, H - 6); g.moveTo(10, 200); g.lineTo(W - 10, 200); g.moveTo(10, 330); g.lineTo(W - 10, 330); g.stroke();
  arch(); g.lineWidth = 10; g.strokeStyle = '#e9f0f9'; g.stroke();
  return mk(c, 1, 1, false);
}
export function skyPanelTexture() {
  const c = canvas(256), g = c.getContext('2d'); drawNight(g, 256, 256, mulberry32(9));
  return mk(c, 1, 1, false);
}

let _door = null;
/** blue wooden arched door with gold straps and warm light spilling from the bottom (aspect 1:2) */
export function doorTexture() {
  if (_door) return _door;
  const W = 128, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = mulberry32(40);
  const arch = () => { g.beginPath(); g.moveTo(4, H - 2); g.lineTo(4, 64); g.arc(64, 64, 60, Math.PI, 0); g.lineTo(W - 4, H - 2); g.closePath(); };
  arch(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2d4f86'); gr.addColorStop(1, '#1b2f56'); g.fillStyle = gr; g.fill();
  g.save(); arch(); g.clip();
  for (let x = 4; x < W; x += 14) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.08})`; g.fillRect(x, 0, 1.5, H); }
  const sg = g.createLinearGradient(0, H, 0, H * 0.4); sg.addColorStop(0, 'rgba(255,200,120,.55)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,225,160,.9)'; g.fillRect(63, 10, 2, H);
  [70, 130, 190].forEach((y) => {
    g.fillStyle = '#d9b25a'; g.fillRect(4, y, W - 8, 6);
    for (let x = 14; x < W - 8; x += 20) { g.beginPath(); g.arc(x, y + 3, 2.2, 0, 6.3); g.fill(); }
  });
  g.restore();
  arch(); g.lineWidth = 5; g.strokeStyle = '#d9b25a'; g.stroke();
  g.fillStyle = '#f6e3a1'; [52, 76].forEach((x) => { g.beginPath(); g.arc(x, 150, 4, 0, 6.3); g.fill(); });
  return (_door = mk(c, 1, 1, false));
}

/** A complete doorway: glowing door + marble frame + gold arch + warm glow. Faces +Z. */
export function makeDoorway(w, frameMat, goldMat) {
  const h = w * 2, grp = new THREE.Group();
  const add = (m, x, y, z) => { m.position.set(x, y, z); grp.add(m); return m; };
  add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: doorTexture(), transparent: true, alphaTest: 0.4, color: new THREE.Color(1.25, 1.2, 1.15) })), 0, h / 2, 0.08);
  [-1, 1].forEach((s) => add(new THREE.Mesh(new THREE.BoxGeometry(0.55, h - w / 2, 0.6), frameMat), s * (w / 2 + 0.27), (h - w / 2) / 2, 0.25));
  add(new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.27, 0.27, 8, 28, Math.PI), frameMat), 0, h - w / 2, 0.25);
  add(new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.02, 0.05, 6, 28, Math.PI), goldMat), 0, h - w / 2, 0.5);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc88a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.32 }));
  glow.scale.set(w * 2.4, h * 1.1, 1); add(glow, 0, h * 0.45, 0.9);
  grp.userData.size = { w, h };
  return grp;
}

/** The little name plate above each door. draw('open' | 'done' | 'soon') repaints it. */
export function plaque(num, name) {
  const c = canvas(512, 128), g = c.getContext('2d'), t = mk(c, 1, 1, false);
  const draw = (state) => {
    const soon = state === 'soon', done = state === 'done', edge = soon ? '#6c7a99' : '#d9b25a';
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = soon ? 'rgba(28,38,66,.92)' : 'rgba(14,28,64,.94)'; g.fillRect(6, 10, 500, 108);
    g.strokeStyle = edge; g.lineWidth = 5; g.strokeRect(6, 10, 500, 108);
    g.strokeStyle = 'rgba(217,178,90,.35)'; g.lineWidth = 2; g.strokeRect(14, 18, 484, 92);
    g.beginPath(); g.arc(64, 64, 34, 0, 6.3); g.fillStyle = done ? '#d9b25a' : 'rgba(143,195,238,.25)'; g.fill(); g.strokeStyle = edge; g.lineWidth = 3; g.stroke();
    g.fillStyle = done ? '#2a1c05' : '#f6fbff'; g.font = '700 36px "Cinzel Decorative", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(done ? '✓' : String(num), 64, 66);
    g.fillStyle = soon ? '#8fa0c0' : (done ? '#f6e3a1' : '#f6fbff'); g.font = '600 38px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'left';
    g.fillText(name, 114, soon ? 48 : 64);
    if (soon) { g.font = 'italic 28px "Cormorant Garamond", Georgia, serif'; g.fillStyle = '#7f90b4'; g.fillText('opens soon…', 114, 88); }
    t.needsUpdate = true;
  };
  draw('open');
  return { texture: t, draw };
}

/** centred text lines on a (optionally framed) board: lines = [{ t, f(font), c(colour), y(0..1) }] */
export function textTexture(lines, w = 1024, h = 160, { bg = null, border = false } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (border) {
    g.strokeStyle = '#d9b25a'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.strokeStyle = 'rgba(217,178,90,.4)'; g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28);
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l) => { g.font = l.f; g.fillStyle = l.c; g.fillText(l.t, w / 2, h * l.y); });
  return mk(c, 1, 1, false);
}

/** a long runner rug: light blue, white diamonds and a gold border. aspect = length / width */
export function rugTexture(aspect = 8) {
  const W = 128, H = Math.round(128 * aspect), c = canvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#d9b25a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6fa6d8'; g.fillRect(8, 8, W - 16, H - 16);
  g.fillStyle = '#e9f3ff'; g.fillRect(16, 16, W - 32, H - 32);
  g.fillStyle = '#8fc3ee'; g.fillRect(22, 22, W - 44, H - 44);
  g.strokeStyle = '#d9b25a'; g.lineWidth = 3;
  for (let y = 44; y < H - 100; y += 64) {
    g.beginPath(); g.moveTo(W / 2, y); g.lineTo(W - 34, y + 32); g.lineTo(W / 2, y + 64); g.lineTo(34, y + 32); g.closePath();
    g.fillStyle = 'rgba(246,251,255,.55)'; g.fill(); g.stroke();
  }
  return mk(c, 1, 1, false);
}

/** shelves full of books */
export function bookTexture(rx = 1, ry = 1) {
  const S = 256, c = canvas(S), g = c.getContext('2d'), r = mulberry32(55), rows = 4, rh = S / rows;
  const cols = ['#8fc3ee', '#f6fbff', '#d9b25a', '#355c9a', '#a9c2e0', '#6b3a2a', '#2f4a7a', '#e6d3a3', '#7a2f3b', '#3d6b5a'];
  g.fillStyle = '#2a1a0e'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < rows; k++) {
    let x = 2;
    while (x < S - 6) {
      const w = 6 + r() * 10, h = rh * (0.62 + r() * 0.3), top = (k + 1) * rh - 6 - h;
      g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, top, w, h);
      g.fillStyle = 'rgba(217,178,90,.7)'; g.fillRect(x, top + 6, w, 2);
      x += w + 1;
    }
    g.fillStyle = '#4a321c'; g.fillRect(0, (k + 1) * rh - 6, S, 6);
  }
  return mk(c, rx, ry);
}

/** the sealed parchment lying on the desk */
export function scrollTexture() {
  const W = 256, H = 160, c = canvas(W, H), g = c.getContext('2d'), r = mulberry32(61);
  g.fillStyle = '#ecdcb0'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(120,80,30,${r() * 0.06})`; g.fillRect(r() * W, r() * H, 2 + r() * 14, 1); }
  g.fillStyle = 'rgba(70,50,25,.55)'; for (let y = 34; y < H - 24; y += 14) g.fillRect(24, y, W - 48 - r() * 50, 2);
  g.fillStyle = '#8fc3ee'; g.fillRect(W / 2 - 9, 0, 18, H);
  g.fillStyle = '#d9b25a'; g.beginPath(); g.arc(W / 2, H / 2, 16, 0, 6.3); g.fill();
  g.fillStyle = '#2a1c05'; g.font = '700 20px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', W / 2, H / 2 + 1);
  g.strokeStyle = '#8a6a30'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
  return mk(c, 1, 1, false);
}
