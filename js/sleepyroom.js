import * as THREE from 'three';
import { glowTexture, mulberry32, canvas } from './utils.js';
import { createDog } from './dog.js';
import { parquetTexture, windowTexture, skyPanelTexture, rugTexture, textTexture } from './mtex.js';
import { buildShell, backDoor, makeLock } from './roomkit.js';

// The Sleepy Room: fireplace, bed, "Do Not Disturb" sign, and the Sleep-till-night moment.
const HX = 9, HZ = 11, H = 8;

const CSS = `
.sl-ov{position:fixed;inset:0;z-index:38;background:rgba(2,6,18,0);transition:background 3s ease;display:flex;align-items:center;justify-content:center;overflow:hidden}
.sl-ov.on{background:rgba(2,6,18,.95)}
.sl-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sl-msg{position:relative;z-index:2;font-family:var(--serif);font-style:italic;font-size:clamp(1.5rem,5vw,2.6rem);color:#e8f1ff;text-align:center;padding:0 1.5rem;text-shadow:0 0 24px rgba(143,195,238,.8);opacity:0;transition:opacity 1.2s}
.sl-msg.show{opacity:1}
.sl-msg.gold{color:#f6e3a1;font-family:var(--display);font-style:normal;text-shadow:0 0 30px rgba(230,195,106,.9)}
.sl-sign{position:absolute;top:max(1.2rem,env(safe-area-inset-top));left:0;right:0;text-align:center;font-family:var(--display);font-size:clamp(.8rem,2.6vw,1.1rem);color:#8fa8d0;letter-spacing:.06em;z-index:2;opacity:0;transition:opacity 2s}
.sl-ov.on .sl-sign{opacity:.9}
.sl-wake{position:absolute;bottom:max(1.4rem,env(safe-area-inset-bottom));z-index:3}
.sl-z{position:absolute;bottom:30%;z-index:2;font-family:var(--serif);color:#bfe1ff;pointer-events:none;animation:slUp 4.5s ease-out forwards}
@keyframes slUp{0%{opacity:0;transform:translate(0,0) scale(.6)}20%{opacity:.9}100%{opacity:0;transform:translate(40px,-240px) scale(1.5)}}`;
let cssDone = false;

// A soft, original lullaby phrase (notes only, no existing song): [frequency, seconds from phrase start]
const MEL = [[392, 0], [330, 1.2], [262, 2.4], [330, 3.6], [392, 4.8], [523, 6], [440, 7.8], [392, 9], [330, 10.2], [294, 11.4], [262, 12.6]];

export function createSleepyRoom(ctx) {
  const { config, audio, overlays } = ctx, L = ctx.lum, nick = config.nickname;
  if (!cssDone) { cssDone = true; document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); }
  const sh = buildShell(ctx, { HX, HZ, H, floor: 'parquet', tone: '#7d8fb8' });
  const { g, std, put, gold, marble } = sh;
  const colliders = [], zones = [], pickables = [], rnd = mulberry32(13), lock = makeLock(overlays);
  const glow = glowTexture();
  const addGlow = (x, y, z, s, color, op, p = g) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); p.add(sp); return sp; };

  // rug
  put(new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5.2), new THREE.MeshStandardMaterial({ map: rugTexture(0.8), roughness: 0.95 })), 0.5, 0.03, -6).rotation.x = -Math.PI / 2;

  // ----- fireplace (back wall) -----
  const BZ = -HZ, stone = std(0xb9c6dc, { roughness: 0.9 }), wood = std(0x6b4a2e, { roughness: 0.6 });
  put(new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 1.4), stone), 0, 2.6, BZ + 0.7);
  put(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.8), new THREE.MeshBasicMaterial({ color: 0x0a0705 })), 0, 1.4, BZ + 1.41);
  put(new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.4, 1.9), wood), 0, 5.3, BZ + 0.95);
  [-0.5, 0.5].forEach((s) => { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.4, 10), std(0x4a2d18)); lg.rotation.z = Math.PI / 2; lg.position.set(0, 0.28 + (s > 0 ? 0.3 : 0), BZ + 1.7 + s * 0.25); g.add(lg); });
  const fireSprites = [-0.9, -0.3, 0.3, 0.9, 0].map((x, i) => addGlow(x, 0.9 + (i % 2) * 0.4, BZ + 1.55, 1.8 + (i % 3) * 0.3, i % 2 ? 0xffc04a : 0xff8a2a, 0.85));
  const fireCore = addGlow(0, 0.7, BZ + 1.6, 2.4, 0xfff0b0, 0.7);
  const fireLight = new THREE.PointLight(0xff9a50, 150 * L, 30, 2); fireLight.position.set(0, 1.6, BZ + 3); g.add(fireLight);
  addGlow(0, 0.06, BZ + 4, 9, 0xff9a50, 0.25).rotation.x = 0;
  const floorPool = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: glow, color: 0xff9a50, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  floorPool.rotation.x = -Math.PI / 2; put(floorPool, 0, 0.05, BZ + 4);
  const mflames = [];
  [-2.6, 0, 2.6].forEach((x) => {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.55, 10), std(0xf4ecd8)), x, 5.75, BZ + 0.95);
    mflames.push(addGlow(x, 6.2, BZ + 0.95, 1, 0xffc56e, 0.9));
  });
  put(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9), new THREE.MeshBasicMaterial({ map: skyPanelTexture(), color: new THREE.Color(1.2, 1.2, 1.4) })), 0, 7, BZ + 0.06);
  put(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.15, 0.1), gold), 0, 5.98, BZ + 0.1); put(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.15, 0.1), gold), 0, 8.0 - 0.05, BZ + 0.1);
  colliders.push({ x: 0, z: BZ + 1, r: 3.4 });

  // ----- the bed (left wall) -----
  const bed = new THREE.Group(); bed.position.set(-6, 0, -1); g.add(bed);
  put(new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 3.4), wood), 0, 0.5, 0, bed);
  put(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 3.2), std(0xf6fbff, { roughness: 0.9 })), 0, 1.0, 0, bed);
  put(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 3.3), std(0x8fc3ee, { roughness: 0.9 })), 0.7, 1.3, 0, bed);
  put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 3.3), std(0xf6fbff, { roughness: 0.9 })), -0.65, 1.31, 0, bed);
  put(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 3.34), gold), 2.22, 1.3, 0, bed);
  [-0.8, 0.8].forEach((z) => { const p = put(new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), std(0xffffff, { roughness: 0.95 })), -1.6, 1.4, z, bed); p.scale.set(0.8, 0.4, 1.0); });
  put(new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 3.6), wood), -2.4, 1.4, 0, bed);
  [-1.7, 1.7].forEach((z) => put(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), gold), -2.4, 2.7, z, bed));
  put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 3.6), wood), 2.4, 0.9, 0, bed);
  [-7.4, -5.8, -4.2].forEach((x) => colliders.push({ x, z: -1, r: 1.8 }));
  const signTex = textTexture([
    { t: 'Do Not Disturb', f: '400 62px "Cinzel Decorative", Georgia, serif', c: '#bfe1ff', y: 0.33 },
    { t: 'Birthday Sleep Mode: ON ☾', f: 'italic 600 58px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.72 }
  ], 1024, 250, { bg: 'rgba(12,26,60,.94)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.37), new THREE.MeshBasicMaterial({ map: signTex })), -HX + 0.06, 5.5, -1).rotation.y = Math.PI / 2;

  // nightstand with a little pyramid of chocolates and a surprise egg
  put(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), wood), -7.2, 0.55, -3.9); colliders.push({ x: -7.2, z: -3.9, r: 0.9 });
  const gb = new THREE.MeshStandardMaterial({ color: 0xf2c85a, metalness: 0.9, roughness: 0.25, emissive: 0xf2c85a, emissiveIntensity: 0.15 }), sg = new THREE.SphereGeometry(0.2, 12, 10);
  [[-0.3, -0.3], [0.1, -0.3], [-0.3, 0.1], [0.1, 0.1]].forEach(([dx, dz]) => put(new THREE.Mesh(sg, gb), -7.2 + dx, 1.3, -3.9 + dz));
  put(new THREE.Mesh(sg, gb), -7.1, 1.65, -3.8);
  const egg = put(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), std(0x8fc3ee, { roughness: 0.3 })), -6.75, 1.4, -4.2); egg.scale.y = 1.3;

  // ----- window, garlands, sleepy dog -----
  [-3, 3.5].forEach((z, i) => put(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.8), new THREE.MeshBasicMaterial({ map: windowTexture(i + 3), transparent: true, alphaTest: 0.5, color: new THREE.Color(1.5, 1.5, 1.7) })), HX - 0.04, 3.9, z).rotation.y = -Math.PI / 2);
  const moonLight = new THREE.PointLight(0x8fb4ff, 60 * L, 22, 2); moonLight.position.set(HX - 2.5, 5, 0); g.add(moonLight);
  const roomLight = new THREE.PointLight(0xffd7a0, 70 * L, 22, 2); roomLight.position.set(0, 6.2, 2); g.add(roomLight);
  const gp = []; [-1.5, 5].forEach((z) => { for (let i = 0; i <= 14; i++) { const u = i / 14; gp.push(-HX + 0.4 + u * (2 * HX - 0.8), 7.2 - Math.sin(u * Math.PI) * 0.7, z); } });
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  const gmat = new THREE.PointsMaterial({ map: glow, size: 0.5, color: 0xffe2a8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const garland = new THREE.Points(gg, gmat); garland.frustumCulled = false; g.add(garland);

  put(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.3, 28), std(0x8fc3ee, { roughness: 0.95 })), 3.8, 0.15, -6);
  put(new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 10, 28), std(0xf6fbff, { roughness: 0.9 })), 3.8, 0.32, -6).rotation.x = Math.PI / 2;
  const dog = createDog(config); dog.scale.setScalar(1.5); dog.position.set(3.8, 0.3, -6); dog.rotation.y = -0.5; g.add(dog);
  colliders.push({ x: 3.8, z: -6, r: 1.5 });
  const zc = canvas(128, 64), zg = zc.getContext('2d'); zg.fillStyle = '#e8f1ff'; zg.font = 'italic 700 44px Georgia'; zg.textAlign = 'center'; zg.textBaseline = 'middle'; zg.fillText('z Z z', 64, 34);
  const zTex = new THREE.CanvasTexture(zc); zTex.colorSpace = THREE.SRGBColorSpace;
  const zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); zzz.scale.set(1.6, 0.8, 1); zzz.position.set(3.8, 2.8, -6); g.add(zzz);

  // ----- sleeping: dim screen, twinkling stars, lullaby, floating Zzz, then "Wake up, birthday girl!" -----
  let sl = null;
  const clear = (id) => { clearTimeout(id); clearInterval(id); };
  function cleanup() {
    if (!sl) return;
    sl.timers.forEach(clear); cancelAnimationFrame(sl.raf); document.removeEventListener('keydown', sl.onKey);
    sl.el.remove(); lock.off(); sl = null;
  }
  function startSleep() {
    if (sl) return;
    audio.unlock(); lock.on();
    const el = document.createElement('div'); el.className = 'sl-ov';
    el.innerHTML = '<canvas class="sl-cv"></canvas><div class="sl-sign">🌙 Do Not Disturb · Birthday Sleep Mode ON</div><div class="sl-msg"></div><button type="button" class="pill sl-wake">☀️ Wake up</button>';
    document.body.appendChild(el);
    const cv = el.querySelector('canvas'), c2 = cv.getContext('2d'), msg = el.querySelector('.sl-msg');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5); let W = innerWidth, Hh = innerHeight; cv.width = W * dpr; cv.height = Hh * dpr;
    const starsList = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random() * 0.85, r: 0.6 + Math.random() * 1.8, p: Math.random() * 6 }));
    const s = { el, timers: [], raf: 0, waking: false, t0: performance.now() };
    sl = s;
    const say = (text, gold_) => { msg.classList.remove('show'); setTimeout(() => { msg.textContent = text; msg.classList.toggle('gold', !!gold_); msg.classList.add('show'); }, 450); };
    const later = (fn, ms) => { const id = setTimeout(fn, ms); s.timers.push(id); return id; };
    const draw = (now) => {
      s.raf = requestAnimationFrame(draw);
      const T = (now - s.t0) / 1000, vis = Math.min(1, T / 3.5);
      c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, W, Hh);
      starsList.forEach((st) => { c2.fillStyle = `rgba(255,255,255,${vis * (0.25 + 0.65 * Math.abs(Math.sin(T * 1.1 + st.p)))})`; c2.beginPath(); c2.arc(st.x * W, st.y * Hh, st.r, 0, 6.3); c2.fill(); });
      const mg = c2.createRadialGradient(W * 0.82, Hh * 0.2, 0, W * 0.82, Hh * 0.2, 90); mg.addColorStop(0, `rgba(235,244,255,${vis})`); mg.addColorStop(0.3, `rgba(160,190,255,${vis * 0.3})`); mg.addColorStop(1, 'rgba(160,190,255,0)');
      c2.fillStyle = mg; c2.fillRect(W * 0.82 - 100, Hh * 0.2 - 100, 200, 200);
    };
    s.raf = requestAnimationFrame(draw);
    setTimeout(() => el.classList.add('on'), 30);

    const phrase = () => MEL.forEach(([f, d]) => { audio.tone(f, 1.5, 'sine', 0.06, d); audio.tone(f / 2, 2.2, 'sine', 0.03, d); });
    later(() => { phrase(); s.timers.push(setInterval(phrase, 14500)); }, 1200);
    s.timers.push(setInterval(() => { if (s.waking) return; const z = document.createElement('span'); z.className = 'sl-z'; z.textContent = Math.random() < 0.5 ? 'Z' : 'z'; z.style.left = 40 + Math.random() * 20 + '%'; z.style.fontSize = 22 + Math.random() * 28 + 'px'; el.appendChild(z); setTimeout(() => z.remove(), 4600); }, 1500));
    say('Shhh… Birthday Sleep Mode is ON 🌙');
    later(() => say(`Sleeping peacefully, ${nick}… 💙`), 4200);
    const wake = () => {
      if (s.waking) return; s.waking = true;
      s.timers.forEach(clear); s.timers = [];
      const w = el.querySelector('.sl-wake'); if (w) w.remove();
      say('Wake up, birthday girl! 🎂', true); audio.chime(); audio.sparkle();
      later(() => el.classList.remove('on'), 3200);
      later(() => { cleanup(); ctx.markDone('sleepy'); ctx.toast(`Rested and ready, ${nick}! 💙`, 4000); }, 6200);
    };
    el.querySelector('.sl-wake').onclick = wake;
    s.onKey = (e) => { if (e.key === 'Escape') wake(); }; document.addEventListener('keydown', s.onKey);
    later(wake, (config.sleepSeconds ?? 17) * 1000);
  }

  zones.push({ id: 'sleep', x: -1.7, z: -1, r: 2.0, label: 'Sleep till night 🌙', run: startSleep });
  zones.push({ id: 'fire', x: 0.5, z: -7.6, r: 2.1, label: 'Warm your hands by the fire 🔥', run: () => ctx.toast(`Crackle, crackle… the fire has been burning just for you, ${nick} 🔥`, 4500) });
  zones.push({ id: 'choc', x: -5.4, z: -5.0, r: 1.7, label: 'Take a little chocolate 🍫', run: () => ctx.toast('Sleep mode works better with chocolate. A tiny nibble… 🍫', 4000) });
  zones.push(backDoor(sh, ctx, 'sleepy', 3.2));

  let hinted = false;
  return {
    id: 'sleepy', title: 'The Sleepy Room', group: g, height: H, ambient: 1.5,
    bounds: { x: [-HX + 1.4, HX - 1.4], z: [-HZ + 1.6, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 5, yaw: 0 }; },
    onEnter() { if (!hinted) { hinted = true; setTimeout(() => ctx.toast(`Your perfect birthday: a warm bed, a fire and chocolate. Welcome, ${nick} 🌙`, 6000), 1500); } },
    onLeave() { cleanup(); },
    update(t) {
      const f = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
      fireSprites.forEach((s, i) => { const k = 0.85 + 0.2 * Math.sin(t * (8 + i) + i * 2) * Math.sin(t * 5 + i); s.scale.set((1.8 + (i % 3) * 0.3) * k, (1.8 + (i % 3) * 0.3) * k * 1.15, 1); s.material.opacity = 0.7 + 0.2 * k; });
      fireCore.material.opacity = 0.5 + 0.25 * f;
      fireLight.intensity = 150 * L * f; floorPool.material.opacity = 0.16 + 0.08 * f;
      mflames.forEach((m, i) => { const s = 0.9 + 0.15 * Math.sin(t * 10 + i * 2); m.scale.set(s, s, 1); });
      gmat.opacity = 0.65 + 0.3 * Math.sin(t * 2.2);
      dog.userData.update(t * 0.25);
      zzz.position.y = 2.8 + Math.sin(t * 1.2) * 0.15; zzz.material.opacity = 0.6 + 0.4 * Math.sin(t * 1.6);
    }
  };
}
