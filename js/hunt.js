import { openShell } from './gameshell.js';
import { mulberry32 } from './utils.js';

const SW = 1280, SH = 800;
// The 8 hidden treasures (positions are in the 1280×800 painted room)
const ITEMS = [
  { id: 'key',   e: '🗝️', n: 'Golden key',     x: 160,  y: 625, s: 30 },
  { id: 'crown', e: '👑', n: 'Tiny crown',     x: 1100, y: 218, s: 30 },
  { id: 'choc',  e: '🍫', n: 'Gold chocolate', x: 640,  y: 725, s: 30 },
  { id: 'bone',  e: '🦴', n: "Dog's bone",     x: 860,  y: 742, s: 28 },
  { id: 'star',  e: '⭐', n: 'Fallen star',    x: 525,  y: 235, s: 26 },
  { id: 'quill', e: '🪶', n: 'Magic quill',    x: 1090, y: 640, s: 30 },
  { id: 'ball',  e: '🔮', n: 'Crystal ball',   x: 790,  y: 282, s: 28 },
  { id: 'gem',   e: '💎', n: 'Blue gem',       x: 105,  y: 300, s: 28 }
];

// Paints the whole palace room once (it is reused every frame)
function paintRoom() {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d'), r = mulberry32(5);
  let gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, '#1b3868'); gr.addColorStop(1, '#6c90c6'); g.fillStyle = gr; g.fillRect(0, 0, SW, 560);
  g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < SW; x += 64) for (let y = 20; y < 420; y += 64) { g.beginPath(); g.moveTo(x + 32, y); g.lineTo(x + 58, y + 26); g.lineTo(x + 32, y + 52); g.lineTo(x + 6, y + 26); g.fill(); }
  g.fillStyle = '#e6eef8'; g.fillRect(0, 430, SW, 130); g.fillStyle = '#d9b25a'; g.fillRect(0, 426, SW, 8);
  g.strokeStyle = 'rgba(120,150,190,.7)'; g.lineWidth = 3; for (let x = 20; x < SW; x += 160) g.strokeRect(x, 452, 130, 90);
  gr = g.createLinearGradient(0, 560, 0, SH); gr.addColorStop(0, '#9fb4d4'); gr.addColorStop(1, '#dbe6f6'); g.fillStyle = gr; g.fillRect(0, 560, SW, SH - 560);
  g.strokeStyle = 'rgba(217,178,90,.5)'; g.lineWidth = 2;
  for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(SW / 2 + i * 60, 560); g.lineTo(SW / 2 + i * 190, SH); g.stroke(); }
  [600, 650, 715, 790].forEach((y) => { g.beginPath(); g.moveTo(0, y); g.lineTo(SW, y); g.stroke(); });
  // snowy-night windows
  [[230, 150], [450, 150]].forEach(([x, w], k) => {
    g.save(); g.beginPath(); g.moveTo(x, 400); g.lineTo(x, 190); g.arc(x + w / 2, 190, w / 2, Math.PI, 0); g.lineTo(x + w, 400); g.closePath(); g.clip();
    const sg = g.createLinearGradient(0, 100, 0, 400); sg.addColorStop(0, '#071230'); sg.addColorStop(1, '#3d62a0'); g.fillStyle = sg; g.fillRect(x, 100, w, 300);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(x + r() * w, 110 + r() * 220, 2, 2); }
    g.fillStyle = '#f2f7ff'; g.beginPath(); g.arc(x + w * (k ? 0.7 : 0.3), 170, 16, 0, 6.3); g.fill();
    g.fillStyle = '#0b1530'; for (let i = 0; i < 5; i++) { const hx = x + i * 32 - 6, hh = 30 + r() * 40; g.fillRect(hx, 400 - hh, 30, hh); }
    g.restore();
    g.strokeStyle = '#e9f0f9'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, 400); g.lineTo(x, 190); g.arc(x + w / 2, 190, w / 2, Math.PI, 0); g.lineTo(x + w, 400); g.closePath(); g.stroke();
    g.strokeStyle = '#d9b25a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w / 2, 115); g.lineTo(x + w / 2, 400); g.moveTo(x, 290); g.lineTo(x + w, 290); g.stroke();
  });
  // tapestry
  g.fillStyle = '#d9b25a'; g.fillRect(42, 96, 128, 330); g.fillStyle = '#3d68a8'; g.fillRect(50, 104, 112, 314);
  g.fillStyle = '#e9f3ff'; g.beginPath(); g.moveTo(106, 180); g.lineTo(146, 260); g.lineTo(106, 340); g.lineTo(66, 260); g.fill();
  g.fillStyle = '#d9b25a'; g.beginPath(); g.arc(106, 260, 16, 0, 6.3); g.fill();
  // fireplace + fire
  g.fillStyle = '#c3d1e6'; g.fillRect(690, 290, 200, 14); g.fillRect(700, 304, 180, 256);
  g.fillStyle = '#14100d'; g.beginPath(); g.moveTo(726, 560); g.lineTo(726, 400); g.arc(790, 400, 64, Math.PI, 0); g.lineTo(854, 560); g.fill();
  gr = g.createRadialGradient(790, 520, 4, 790, 500, 80); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.4, '#ff9e44'); gr.addColorStop(1, 'rgba(255,100,30,0)'); g.fillStyle = gr; g.fillRect(710, 430, 160, 130);
  // paintings over the mantel
  [[720, 110, 100, 130], [840, 130, 60, 100]].forEach(([x, y, w, h]) => { g.fillStyle = '#d9b25a'; g.fillRect(x, y, w, h); g.fillStyle = '#243f73'; g.fillRect(x + 8, y + 8, w - 16, h - 16); g.fillStyle = '#e9f3ff'; g.beginPath(); g.arc(x + w / 2, y + h * 0.4, w * 0.14, 0, 6.3); g.fill(); });
  // bookshelf
  g.fillStyle = '#3b2716'; g.fillRect(950, 110, 290, 450);
  const cols = ['#8fc3ee', '#f6fbff', '#d9b25a', '#355c9a', '#a9c2e0', '#6b3a2a', '#e6d3a3'];
  for (let k = 0; k < 4; k++) {
    let x = 960; const base = 110 + (k + 1) * 108;
    while (x < 1228) { const w = 9 + r() * 12, h = 56 + r() * 40; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, base - 8 - h, w, h); x += w + 2; }
    g.fillStyle = '#6b4a2e'; g.fillRect(950, base - 8, 290, 8);
  }
  // chandelier
  g.strokeStyle = '#d9b25a'; g.lineWidth = 4; g.beginPath(); g.moveTo(640, 0); g.lineTo(640, 70); g.stroke();
  g.beginPath(); g.ellipse(640, 90, 80, 16, 0, 0, 6.3); g.stroke();
  for (let i = -3; i <= 3; i++) { g.fillStyle = '#f4ecd8'; g.fillRect(640 + i * 24 - 3, 62, 6, 22); g.fillStyle = '#ffc56e'; g.beginPath(); g.arc(640 + i * 24, 58, 5, 0, 6.3); g.fill(); }
  // carpet runner, sofa, table with a vase
  g.fillStyle = '#d9b25a'; g.beginPath(); g.moveTo(510, 800); g.lineTo(770, 800); g.lineTo(700, 565); g.lineTo(580, 565); g.fill();
  g.fillStyle = '#8fc3ee'; g.beginPath(); g.moveTo(530, 800); g.lineTo(750, 800); g.lineTo(690, 572); g.lineTo(590, 572); g.fill();
  g.fillStyle = '#4a77b5'; g.beginPath(); g.roundRect(80, 560, 310, 130, 22); g.fill();
  g.fillStyle = '#6fa0d8'; g.beginPath(); g.roundRect(100, 590, 130, 80, 14); g.fill(); g.beginPath(); g.roundRect(240, 590, 130, 80, 14); g.fill();
  g.fillStyle = '#6b4a2e'; g.fillRect(1000, 650, 200, 16); g.fillRect(1010, 666, 14, 60); g.fillRect(1176, 666, 14, 60);
  g.fillStyle = '#e9f3ff'; g.beginPath(); g.ellipse(1150, 620, 22, 30, 0, 0, 6.3); g.fill();
  g.fillStyle = '#8fc3ee'; g.fillRect(1146, 580, 8, 20);
  return c;
}

/** Game 2: Hidden Treasure Hunt. Find all 8 objects to unlock the chest. */
export function playHunt(ctx, { onResult, onClose }) {
  const { config, audio } = ctx, nick = config.nickname;
  const shell = openShell({ title: 'Hidden Treasure Hunt', onClose });
  const cv = document.createElement('canvas'); cv.className = 'gm-cv'; shell.body.appendChild(cv);
  const g = cv.getContext('2d'), room = paintRoom();
  const bar = document.createElement('div'); bar.className = 'gm-bar';
  bar.innerHTML = '<button type="button" class="pill">💡 Hint</button>'; shell.body.appendChild(bar);
  const hintBtn = bar.firstChild;

  let W = 1, H = 1, dpr = 1, sc = 1, ox = 0, oy = 0, T = 0, raf = 0, last = performance.now(), playing = false, hint = null, hintCool = 0;
  const found = new Map(), ripples = [];
  function resize() {
    const r = shell.body.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = W * dpr; cv.height = H * dpr;
    sc = Math.min(W / SW, H / SH); ox = (W - SW * sc) / 2; oy = (H - SH * sc) / 2;
  }
  resize(); window.addEventListener('resize', resize);
  shell.onDispose(() => { window.removeEventListener('resize', resize); cancelAnimationFrame(raf); });

  const hud = () => shell.setHud(ITEMS.map((it) => `<span class="${found.has(it.id) ? '' : 'off'}" title="${it.n}">${it.e}</span>`).join(''));

  cv.addEventListener('pointerdown', (e) => {
    if (!playing) return;
    const rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left - ox) / sc, y = (e.clientY - rc.top - oy) / sc;
    let best = null, bd = 1e9;
    ITEMS.forEach((it) => { if (found.has(it.id)) return; const d = Math.hypot(it.x - x, it.y - y); if (d < bd) { bd = d; best = it; } });
    if (best && bd < Math.max(46, 36 / sc)) {
      found.set(best.id, T); audio.chime(); hud();
      if (found.size === ITEMS.length) setTimeout(win, 900);
    } else ripples.push({ x, y, t: 0 });
  });
  hintBtn.onclick = () => {
    if (!playing || hintCool > 0) return;
    const left = ITEMS.filter((it) => !found.has(it.id)); if (!left.length) return;
    const it = left[Math.floor(Math.random() * left.length)];
    hint = { x: it.x + (Math.random() - 0.5) * 90, y: it.y + (Math.random() - 0.5) * 90, t: 3 }; hintCool = 4; audio.sparkle();
  };

  function start() { shell.hideCard(); playing = true; hud(); }
  function win() {
    playing = false; onResult({ found: ITEMS.length });
    const txt = shell.card({
      title: 'You found them all!',
      html: `<div class="gm-big">🔒🧰</div>Every treasure is back where it belongs, ${nick}. The golden chest is ready to open…`,
      buttons: [{
        label: 'Open the chest ✨', primary: true, onClick: () => {
          audio.chime(); audio.sparkle();
          txt.innerHTML = `<div class="gm-big">🔓🧰✨</div>${config.games?.huntReward ?? `Inside the chest there is a golden note: <b>"Hidden treasures always find their way to the one who keeps looking. Happy Birthday, ${nick}!"</b>`}`;
          const b = txt.parentElement.querySelector('.gm-btns'); b.innerHTML = '';
          [['Play again', () => { found.clear(); start(); }, false], ['Close', shell.close, true]].forEach(([l, f, p]) => { const el = document.createElement('button'); el.type = 'button'; el.className = p ? 'gold-btn' : 'pill'; el.textContent = l; el.onclick = f; b.appendChild(el); });
        }
      }]
    });
  }
  shell.card({
    title: 'Hidden Treasure Hunt',
    html: `Eight treasures are hiding in this royal palace room, ${nick}. Look closely, they twinkle now and then ✨<br>Tap one to find it. Stuck? Press <b>Hint</b>.`,
    buttons: [{ label: 'Start searching', primary: true, onClick: start }, { label: 'Not now', onClick: shell.close }]
  });
  hud();

  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    hintCool = Math.max(0, hintCool - dt); if (hint) { hint.t -= dt; if (hint.t <= 0) hint = null; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#03060f'; g.fillRect(0, 0, W, H);
    g.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy); g.drawImage(room, 0, 0);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    ITEMS.forEach((it, i) => {
      const f = found.get(it.id);
      if (f === undefined) {
        g.globalAlpha = 0.5; g.font = `${it.s}px serif`; g.fillText(it.e, it.x, it.y); g.globalAlpha = 1;
        const ph = (T * 0.8 + i * 1.1) % 6;                                      // a twinkle every few seconds
        if (playing && ph < 0.7) { const k = Math.sin((ph / 0.7) * Math.PI); g.fillStyle = `rgba(255,244,190,${k})`; g.beginPath(); g.arc(it.x + 8, it.y - 8, 3 + 7 * k, 0, 6.3); g.fill(); }
      } else {
        const k = Math.min(1, (T - f) / 1.1);
        g.globalAlpha = 1 - k; g.font = `${it.s * (1 + k * 1.6)}px serif`; g.fillText(it.e, it.x, it.y - k * 30);
        g.strokeStyle = `rgba(255,224,140,${1 - k})`; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 20 + k * 60, 0, 6.3); g.stroke(); g.globalAlpha = 1;
      }
    });
    if (hint) { g.strokeStyle = `rgba(191,225,255,${0.4 + 0.4 * Math.sin(T * 8)})`; g.lineWidth = 5; g.beginPath(); g.arc(hint.x, hint.y, 120, 0, 6.3); g.stroke(); }
    for (let i = ripples.length - 1; i >= 0; i--) { const p = ripples[i]; p.t += dt * 2; if (p.t >= 1) { ripples.splice(i, 1); continue; } g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p.t)})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 8 + p.t * 30, 0, 6.3); g.stroke(); }
  }
  raf = requestAnimationFrame(loop);
}
