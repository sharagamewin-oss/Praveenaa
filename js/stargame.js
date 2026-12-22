import { openShell } from './gameshell.js';
import { mulberry32 } from './utils.js';

const DURATION = 45;
function starPath(g, x, y, r, rot) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}

/** Game 1: Catch the Golden Stars (45 seconds). */
export function playStars(ctx, { onResult, onClose }) {
  const { config, audio, store } = ctx, nick = config.nickname;
  const shell = openShell({ title: 'Catch the Golden Stars', onClose });
  const cv = document.createElement('canvas'); cv.className = 'gm-cv'; shell.body.appendChild(cv);
  const g = cv.getContext('2d');
  let W = 1, H = 1, S = 1, dpr = 1;
  function resize() {
    const r = shell.body.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = W * dpr; cv.height = H * dpr;
    S = Math.max(0.7, Math.min(1.3, Math.min(W, H * 1.3) / 700));
  }
  resize(); window.addEventListener('resize', resize); shell.onDispose(() => window.removeEventListener('resize', resize));

  const rnd = mulberry32(Date.now() & 0xffff), R = Math.random;
  const bgStars = Array.from({ length: 70 }, () => ({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.6, p: rnd() * 6 }));
  let state = 'ready', time = DURATION, score = 0, caught = 0, acc = 0, px = W / 2, tx = W / 2, T = 0, raf = 0, last = performance.now();
  const stars = [], parts = [], texts = [], keys = new Set();

  const move = (e) => { const r = cv.getBoundingClientRect(); tx = e.clientX - r.left; };
  cv.addEventListener('pointerdown', move); cv.addEventListener('pointermove', move);
  const kd = (e) => { keys.add(e.key.toLowerCase()); }, ku = (e) => { keys.delete(e.key.toLowerCase()); };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  shell.onDispose(() => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); cancelAnimationFrame(raf); });

  function start() {
    shell.hideCard(); state = 'run'; time = DURATION; score = 0; caught = 0; acc = 0; stars.length = 0; parts.length = 0; texts.length = 0;
    px = tx = W / 2; audio.sparkle();
  }
  function end() {
    state = 'over';
    const best = Math.max((store.state.scores && store.state.scores.stars) || 0, score);
    const msg = score >= 60 ? 'Absolutely stellar!' : score >= 35 ? 'The sky is sparkling for you!' : 'A lovely start, try again for more stars!';
    onResult({ score });
    shell.card({
      title: `${msg}`, html: `<div class="gm-big">⭐</div>You caught <b>${caught}</b> stars and scored <b>${score}</b> points, ${nick}!<br>Best score: <b>${best}</b>`,
      buttons: [{ label: 'Play again', primary: true, onClick: start }, { label: 'Close', onClick: shell.close }]
    });
  }
  shell.card({
    title: 'Catch the Golden Stars',
    html: `Stars are falling for you, ${nick}! Catch them with your lantern.<br><b>Move</b> with your finger, mouse or ← → keys.<br>Golden balls are fast, but worth <b>5 points</b>. You have ${DURATION} seconds.`,
    buttons: [{ label: 'Start ✨', primary: true, onClick: start }, { label: 'Not now', onClick: shell.close }]
  });

  const catchY = () => H - 30 * S - 118 * S;
  function burst(x, y, gold) {
    for (let i = 0; i < (gold ? 18 : 9); i++) { const a = R() * 6.28, v = 60 + R() * 160; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.7, gold }); }
  }
  function step(dt) {
    if (state !== 'run') return;
    time -= dt; if (time <= 0) { time = 0; draw(); end(); return; }
    if (keys.has('arrowleft') || keys.has('a')) tx -= 560 * dt;
    if (keys.has('arrowright') || keys.has('d')) tx += 560 * dt;
    tx = Math.max(30, Math.min(W - 30, tx)); px += (tx - px) * (1 - Math.exp(-dt * 14));
    const prog = 1 - time / DURATION;
    acc += dt;
    if (acc > 0.8 - 0.45 * prog) {
      acc = 0; const gold = R() < 0.13;
      stars.push({ x: 30 + R() * (W - 60), y: -30, vy: (gold ? 380 : 120 + R() * 70) * S * (1 + prog * 0.6), r: (gold ? 17 : 14) * S, gold, rot: R() * 6 });
    }
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i]; s.y += s.vy * dt; s.rot += dt * (s.gold ? 6 : 1.5);
      if (Math.abs(s.x - px) < 52 * S + s.r && s.y > catchY() - 34 * S && s.y < catchY() + 60 * S) {
        const pts = s.gold ? 5 : 1; score += pts; caught++; burst(s.x, s.y, s.gold); texts.push({ x: s.x, y: s.y, t: 0.9, txt: '+' + pts, gold: s.gold });
        audio.tone(s.gold ? 1568 : 1046 + R() * 300, 0.25, 'triangle', 0.07); stars.splice(i, 1);
      } else if (s.y > H + 40) stars.splice(i, 1);
    }
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#050c22'); gr.addColorStop(0.7, '#14305f'); gr.addColorStop(1, '#3a5f98');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    bgStars.forEach((b) => { g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(T * 1.2 + b.p))})`; g.beginPath(); g.arc(b.x * W, b.y * H * 0.9, b.r, 0, 6.3); g.fill(); });
    g.fillStyle = '#e9f2ff'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 60; x += 60) g.lineTo(x, H - 18 * S - 10 * Math.sin(x * 0.02)); g.lineTo(W, H); g.fill();
    // falling stars
    stars.forEach((s) => {
      if (s.gold) { const tr = g.createLinearGradient(s.x, s.y - 70 * S, s.x, s.y); tr.addColorStop(0, 'rgba(255,210,90,0)'); tr.addColorStop(1, 'rgba(255,210,90,.6)'); g.fillStyle = tr; g.fillRect(s.x - s.r * 0.5, s.y - 70 * S, s.r, 70 * S); }
      g.shadowColor = s.gold ? '#ffcf5a' : '#bfe1ff'; g.shadowBlur = 18; g.fillStyle = s.gold ? '#ffd45e' : '#e9f6ff';
      starPath(g, s.x, s.y, s.r * 1.3, s.rot); g.fill(); g.shadowBlur = 0;
    });
    // her, in the light-blue cloak, holding up a lantern
    const bx = px, by = H - 30 * S, c = config.character;
    const hex = (n) => '#' + n.toString(16).padStart(6, '0');
    g.save(); g.translate(bx, by); g.scale(S, S);
    const sway = Math.sin(T * 3) * 3;
    g.fillStyle = hex(c.hairColor); g.beginPath(); g.ellipse(14 + sway, -84, 6, 17, 0.5, 0, 6.3); g.fill();
    const cl = g.createLinearGradient(0, -64, 0, 0); cl.addColorStop(0, hex(c.cloakColor)); cl.addColorStop(0.8, '#e9f3ff'); cl.addColorStop(1, hex(c.liningColor));
    g.fillStyle = cl; g.beginPath(); g.moveTo(-16, -62); g.lineTo(16, -62); g.lineTo(38 + sway * 0.5, 0); g.lineTo(-38 + sway * 0.5, 0); g.closePath(); g.fill();
    g.strokeStyle = hex(c.trimColor); g.lineWidth = 4; g.beginPath(); g.moveTo(-38 + sway * 0.5, -2); g.lineTo(38 + sway * 0.5, -2); g.stroke();
    g.strokeStyle = hex(c.cloakColor); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, -58); g.lineTo(-8, -108); g.moveTo(14, -58); g.lineTo(8, -108); g.stroke();
    g.fillStyle = hex(c.skinColor); g.beginPath(); g.arc(0, -76, 13, 0, 6.3); g.fill();
    g.fillStyle = hex(c.hairColor); g.beginPath(); g.arc(0, -79, 13.5, Math.PI, 0); g.fill();
    g.fillStyle = '#15100d'; g.fillRect(-6, -76, 3, 3); g.fillRect(3, -76, 3, 3);
    g.restore();
    const ly = catchY(), gl = g.createRadialGradient(bx, ly, 0, bx, ly, 70 * S);
    gl.addColorStop(0, 'rgba(255,220,150,.9)'); gl.addColorStop(0.3, 'rgba(255,190,100,.35)'); gl.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = gl; g.fillRect(bx - 80 * S, ly - 80 * S, 160 * S, 160 * S);
    g.fillStyle = '#ffe2a8'; g.strokeStyle = '#d9b25a'; g.lineWidth = 3; g.beginPath(); g.roundRect(bx - 9 * S, ly - 14 * S, 18 * S, 28 * S, 4); g.fill(); g.stroke();
    parts.forEach((p) => { g.fillStyle = p.gold ? `rgba(255,214,100,${p.life})` : `rgba(210,235,255,${p.life})`; g.fillRect(p.x, p.y, 3, 3); });
    texts.forEach((t) => { g.globalAlpha = Math.min(1, t.t * 1.6); g.fillStyle = t.gold ? '#ffd45e' : '#fff'; g.font = `700 ${22 * S}px Georgia, serif`; g.textAlign = 'center'; g.fillText(t.txt, t.x, t.y - (1 - t.t) * 40); g.globalAlpha = 1; });
    shell.setHud(`<span>⭐ ${score}</span><span>⏱ ${Math.ceil(time)}s</span>`);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; if (p.life <= 0) parts.splice(i, 1); }
    for (let i = texts.length - 1; i >= 0; i--) { texts[i].t -= dt; if (texts[i].t <= 0) texts.splice(i, 1); }
    step(dt); if (state !== 'over' || true) draw();
  }
  raf = requestAnimationFrame(loop);
}
