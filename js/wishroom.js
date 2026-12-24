import * as THREE from 'three';
import { glowTexture, mulberry32 } from './utils.js';
import { buildShell, backDoor, createEmitter, makeLock } from './roomkit.js';

// The Wish Room: a golden lamp, three wishes saved in localStorage, and a lectern to read them again.
const HX = 10, HZ = 12, H = 11, LAMP_Y = 2.15, LZ = -3;

const CSS = `
.ws-ov{position:fixed;inset:0;z-index:42;display:flex;padding:1rem;background:rgba(3,6,16,.78);overflow:auto;animation:muIn .5s ease both}
.ws-card{margin:auto;width:min(94vw,520px);text-align:center;padding:1.5rem 1.4rem 1.6rem;border-radius:22px;
  background:linear-gradient(180deg,rgba(14,28,64,.96),rgba(8,16,38,.97));border:1px solid rgba(230,195,106,.55);box-shadow:0 0 50px rgba(230,195,106,.25)}
.ws-card h2{margin:.1rem 0 .5rem;font-family:var(--display);font-weight:400;font-size:clamp(1.15rem,4vw,1.6rem);color:var(--ice)}
.ws-p{font-family:var(--serif);font-size:clamp(1.1rem,3.6vw,1.4rem);color:#f6fbff;line-height:1.4;min-height:3.4em;white-space:pre-line}
.ws-stars{font-size:1.6rem;letter-spacing:.4rem;margin:.3rem 0 .8rem;color:#f6e3a1}
.ws-in{width:100%;padding:.9rem 1rem;border-radius:14px;border:1px solid rgba(191,225,255,.45);background:rgba(8,16,38,.9);color:#fff;font-family:var(--serif);font-size:1.25rem;outline:none}
.ws-in:focus{border-color:#f6e3a1;box-shadow:0 0 18px rgba(230,195,106,.4)}
.ws-list{text-align:left;margin:.4rem 0 0;padding:0;list-style:none;font-family:'Dancing Script','Segoe Script','Brush Script MT',cursive;font-size:clamp(1.25rem,4vw,1.6rem);color:#f6e3a1;line-height:1.5}
.ws-list li{margin:.5rem 0;padding-left:1.6rem;position:relative}
.ws-list li::before{content:'✦';position:absolute;left:0;color:#bfe1ff}
.ws-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem;margin-top:1.1rem}
.ws-btns .gold-btn{padding:.8rem 1.6rem;font-size:1rem}
.ws-btns .pill{font-size:1rem;padding:.7rem 1.3rem}`;
let cssDone = false;

function makeLamp(gold) {
  const mat = gold.clone(); mat.side = THREE.DoubleSide;
  const lamp = new THREE.Group();
  const prof = [[0.001, 0], [0.35, 0.02], [0.62, 0.18], [0.78, 0.45], [0.7, 0.72], [0.45, 0.92], [0.28, 1.02], [0.3, 1.12], [0.001, 1.15]].map((p) => new THREE.Vector2(p[0], p[1]));
  lamp.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), mat));
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.12, 24), mat); foot.position.y = -0.03; lamp.add(foot);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mat); knob.position.y = 1.22; lamp.add(knob);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.6, 0.4, 0), new THREE.Vector3(-1.0, 0.5, 0), new THREE.Vector3(-1.3, 0.8, 0), new THREE.Vector3(-1.55, 1.1, 0)]);
  lamp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.09, 8), mat));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 20, Math.PI * 1.2), mat);
  handle.position.set(0.72, 0.6, 0); handle.rotation.z = -Math.PI * 0.6; lamp.add(handle);
  return lamp;
}

export function createWishRoom(ctx) {
  const { config, audio, store, overlays } = ctx, L = ctx.lum, nick = config.nickname;
  if (!cssDone) { cssDone = true; document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); }
  const sh = buildShell(ctx, { HX, HZ, H, floor: 'marble', tone: '#4a679c', sky: [[0, -2, 10, 14]] });
  const { g, std, put, gold, marble } = sh;
  const colliders = [], zones = [], pickables = [], lights = [], rnd = mulberry32(9);
  const lock = makeLock(overlays), emitter = createEmitter(g, 70);

  // round rug with a gold ring
  put(new THREE.Mesh(new THREE.CircleGeometry(6.5, 48), std(0x23467f, { roughness: 0.95 })), 0, 0.03, LZ).rotation.x = -Math.PI / 2;
  put(new THREE.Mesh(new THREE.RingGeometry(5.6, 6.1, 48), std(0xd9b25a, { emissive: 0x6a4a10, emissiveIntensity: 0.3 })), 0, 0.035, LZ).rotation.x = -Math.PI / 2;

  // pedestal + lamp
  put(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.25, 32), marble), 0, 0.125, LZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.6, 0.25, 32), marble), 0, 0.375, LZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 1.4, 24), marble), 0, 1.2, LZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.1, 0.2, 24), gold), 0, 2.0, LZ);
  colliders.push({ x: 0, z: LZ, r: 3.3 });
  const lamp = makeLamp(gold); lamp.scale.setScalar(1.5); put(lamp, 0, LAMP_Y, LZ);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 }));
  lampGlow.scale.set(3.4, 3.4, 1); lampGlow.position.set(0, LAMP_Y + 1.0, LZ); g.add(lampGlow);
  const lampLight = new THREE.PointLight(0xffc873, 45 * L, 22, 2); lampLight.position.set(0, LAMP_Y + 1.2, LZ + 0.5); g.add(lampLight);

  // room lights
  [[-6, 7.5, 2], [6, 7.5, 2]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xdfe8ff, 150 * L, 34, 2); l.position.set(x, y, z); g.add(l); lights.push(l); });

  // lectern with the book of wishes
  const lect = new THREE.Group(); lect.position.set(6.8, 0, LZ); g.add(lect);
  put(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.9), marble), 0, 0.6, 0, lect);
  [-1, 1].forEach((s) => {
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshStandardMaterial({ color: 0xf3e6c4, emissive: 0x806030, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
    pg.position.set(s * 0.32, 1.32, 0); pg.rotation.set(-Math.PI / 2 + 0.5, 0, s * -0.12); lect.add(pg);
  });
  const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe0a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 }));
  lg.scale.set(2.4, 2.4, 1); lg.position.y = 1.6; lect.add(lg);
  colliders.push({ x: 6.8, z: LZ, r: 1.0 });

  // floating candles
  const wax = std(0xf4ecd8, { roughness: 0.6 }), flameMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc56e, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const candles = [];
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group(), a = rnd() * 6.28, r = 4 + rnd() * 5;
    c.position.set(Math.cos(a) * r, 2.6 + rnd() * 4.5, LZ + Math.sin(a) * r * 0.8);
    c.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.5, 8), wax));
    const f = new THREE.Sprite(flameMat); f.scale.set(0.9, 0.9, 1); f.position.y = 0.45; c.add(f);
    g.add(c); candles.push({ c, f, y: c.position.y, ph: rnd() * 6 });
  }
  // twinkling stars drifting under the skylight
  const N = 140, sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { sp[i * 3] = (rnd() - 0.5) * 2 * (HX - 1); sp[i * 3 + 1] = 5 + rnd() * 5.6; sp[i * 3 + 2] = (rnd() - 0.5) * 2 * (HZ - 1); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ map: glowTexture(), size: 0.45, color: 0xdfeeff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const stars = new THREE.Points(sg, starMat); stars.frustumCulled = false; g.add(stars);

  // ----- wishes -----
  let glowK = 0, wisp = 0;
  const wishes = () => (Array.isArray(store.state.wishes) ? store.state.wishes : []);
  function wishFX() {
    glowK = 1.6; audio.chime(); audio.sparkle();
    for (let i = 0; i < 12; i++) emitter.emit({ x: (rnd() - 0.5) * 0.5, y: LAMP_Y + 2.4, z: LZ + (rnd() - 0.5) * 0.5, vx: (rnd() - 0.5) * 0.8, vy: 1 + rnd(), vz: (rnd() - 0.5) * 0.8, life: 2.8, size: 0.7, grow: 1.6, color: 0xcfe0ff, op: 0.5, smoke: true });
    for (let i = 0; i < 28; i++) emitter.emit({ x: (rnd() - 0.5) * 2, y: LAMP_Y + 1.6, z: LZ + (rnd() - 0.5) * 2, vx: (rnd() - 0.5) * 1.4, vy: 1.6 + rnd() * 2.4, vz: (rnd() - 0.5) * 1.4, life: 3.6, size: 0.45, grow: -0.25, color: [0xffe08a, 0xffffff, 0xbfe1ff][i % 3] });
  }

  let modal = null;
  function closeModal() {
    if (!modal) return;
    document.removeEventListener('keydown', modal.onKey); modal.el.remove(); lock.off(); modal = null;
  }
  function openModal() {
    closeModal(); lock.on();
    const el = document.createElement('div'); el.className = 'ws-ov';
    el.innerHTML = '<div class="ws-card"><h2>The Wish Lamp</h2><div class="ws-p"></div><div class="ws-stars"></div><div class="ws-body"></div><div class="ws-btns"></div></div>';
    document.body.appendChild(el);
    const m = { el, p: el.querySelector('.ws-p'), stars: el.querySelector('.ws-stars'), body: el.querySelector('.ws-body'), btns: el.querySelector('.ws-btns'), busy: false };
    m.onKey = (e) => { if (e.key === 'Escape' && !m.busy) closeModal(); };
    document.addEventListener('keydown', m.onKey);
    el.addEventListener('click', (e) => { if (e.target === el && !m.busy) closeModal(); });
    modal = m; return m;
  }
  const setBtns = (m, list) => {
    m.btns.innerHTML = '';
    list.forEach(([label, fn, gold_]) => { const b = document.createElement('button'); b.type = 'button'; b.className = gold_ ? 'gold-btn' : 'pill'; b.textContent = label; b.onclick = fn; m.btns.appendChild(b); });
  };
  const setStars = (m, n) => { m.stars.textContent = '✦'.repeat(n) + '✧'.repeat(3 - n); };

  function showList(m, final) {
    m.busy = false; m.body.innerHTML = '';
    m.p.textContent = final ? 'Your three wishes are safe with the lamp:' : 'Your wishes, kept safe by the lamp:';
    setStars(m, Math.min(3, wishes().length));
    const ul = document.createElement('ul'); ul.className = 'ws-list';
    wishes().forEach((w) => { const li = document.createElement('li'); li.textContent = w; ul.appendChild(li); });
    m.body.appendChild(ul);
    const list = [['Close', closeModal, true]];
    if (!final) list.push(['Make new wishes ✨', () => { store.set('wishes', []); wishing(m); }, false]);
    setBtns(m, list);
  }
  function wishing(m) {
    const n = wishes().length;
    m.busy = false;
    m.p.textContent = n === 0 ? `Every birthday deserves a little magic. Make three wishes, ${nick}.` : `Wish number ${n + 1}… whisper it to the lamp.`;
    setStars(m, n);
    m.body.innerHTML = '';
    const input = document.createElement('input'); input.className = 'ws-in'; input.maxLength = 140; input.placeholder = 'Type your wish…'; input.autocomplete = 'off';
    m.body.appendChild(input);
    const submit = () => {
      const v = input.value.trim().slice(0, 140);
      if (!v) { input.placeholder = 'Whisper something to the lamp…'; input.focus(); return; }
      const arr = [...wishes(), v]; store.set('wishes', arr);
      m.busy = true; input.disabled = true; wishFX(); setStars(m, arr.length); setBtns(m, []);
      if (arr.length < 3) {
        m.p.textContent = 'May your wishes find their way to reality.';
        setTimeout(() => { if (modal === m) wishing(m); }, 2800);
      } else {
        m.p.textContent = 'May your wishes find their way to reality.\nThe magic of your birthday is just beginning!';
        setTimeout(() => { if (modal === m) showList(m, true); ctx.markDone('wish'); }, 3200);
      }
    };
    input.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
    setBtns(m, [['Make my wish ✨', submit, true], ['Close', closeModal, false]]);
    setTimeout(() => { try { input.focus(); } catch (e) { /* ignore */ } }, 120);
  }
  function openWish() { const m = openModal(); if (wishes().length >= 3) showList(m, false); else wishing(m); }
  function readWishes() {
    if (!wishes().length) { ctx.toast(`You haven't made any wishes yet, ${nick}. Rub the golden lamp ✨`, 4000); return; }
    showList(openModal(), false);
  }
  lamp.userData.pick = openWish; pickables.push(lamp);
  lect.userData.pick = readWishes; pickables.push(lect);
  zones.push({ id: 'lamp', x: 0, z: 0.7, r: 2.2, label: 'Rub the golden lamp 🪔', run: openWish });
  zones.push({ id: 'wishes', x: 4.9, z: LZ, r: 1.7, label: 'Read my wishes 📜', run: readWishes });
  zones.push(backDoor(sh, ctx, 'wish'));

  let hinted = false;
  return {
    id: 'wish', title: 'The Wish Room', group: g, height: H, ambient: 1.6,
    bounds: { x: [-HX + 1.5, HX - 1.5], z: [-HZ + 1.8, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 7, yaw: 0 }; },
    onEnter() { if (!hinted) { hinted = true; setTimeout(() => ctx.toast(`Rub the golden lamp, ${nick}… three wishes are waiting 🪔`, 5500), 1500); } },
    onLeave() { closeModal(); },
    update(t, dt) {
      emitter.update(dt);
      glowK = Math.max(0, glowK - dt * 0.55); const k = Math.min(1, glowK);
      lampLight.intensity = (45 + glowK * 240) * L;
      lampGlow.material.opacity = 0.45 + 0.45 * k + 0.08 * Math.sin(t * 2.4); lampGlow.scale.setScalar(3.4 + glowK * 2.6);
      lamp.rotation.y = Math.sin(t * 0.4) * 0.15; lamp.position.y = LAMP_Y + Math.sin(t * 1.2) * 0.04;
      wisp += dt; if (wisp > 0.5) { wisp = 0; emitter.emit({ x: -0.4, y: LAMP_Y + 1.9, z: LZ, vx: 0.1, vy: 0.5, vz: 0, life: 2.4, size: 0.4, grow: 1.0, color: 0xcfe0ff, op: 0.25, smoke: true }); }
      candles.forEach((o, i) => { o.c.position.y = o.y + Math.sin(t * 0.8 + o.ph) * 0.2; const s = 0.9 + 0.12 * Math.sin(t * 10 + i * 2); o.f.scale.set(s, s, 1); });
      starMat.opacity = 0.7 + 0.25 * Math.sin(t * 1.7);
      lg.material.opacity = 0.4 + 0.15 * Math.sin(t * 2);
      lights.forEach((l, i) => { l.intensity = 150 * L * (0.97 + 0.03 * Math.sin(t * 2 + i)); });
    }
  };
}
