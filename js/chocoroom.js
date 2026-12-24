import * as THREE from 'three';
import { glowTexture, mulberry32, canvas } from './utils.js';
import { createLantern } from './props.js';
import { textTexture } from './mtex.js';
import { buildShell, backDoor, createEmitter, createPill } from './roomkit.js';

// The Chocolate Room: collect floating gold-wrapped chocolates and egg-shaped surprise sweets, then enjoy a chocolate rain.
// (All sweets are generic designs: no brand names or logos.)
const HX = 12, HZ = 14, H = 10;

function stripeTexture() {
  const c = canvas(128, 256), g = c.getContext('2d');
  g.fillStyle = '#f6fbff'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#8fc3ee';
  for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(128, i * 64 + 64); g.lineTo(128, i * 64 + 96); g.lineTo(0, i * 64 + 32); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
}

export function createChocoRoom(ctx) {
  const { config, audio } = ctx, L = ctx.lum, nick = config.nickname;
  const sh = buildShell(ctx, { HX, HZ, H, floor: 'marble', tone: '#9a7863', sky: [[0, -2, 8, 10]] });
  const { g, std, put, gold, marble } = sh;
  const colliders = [], zones = [], pickables = [], lights = [], lamps = [];
  const emitter = createEmitter(g, 70), pill = createPill(), rnd = mulberry32(77), glow = glowTexture();
  const cocoa = std(0x3b1f12, { roughness: 0.15, metalness: 0.1, envMap: ctx.env, envMapIntensity: 0.9 });
  const foil = (c) => std(c, { metalness: 0.9, roughness: 0.25, emissive: c, emissiveIntensity: 0.15, envMap: ctx.env, envMapIntensity: 1 });
  const goldFoil = foil(0xf2c85a), blueFoil = foil(0x8fc3ee), whiteFoil = foil(0xf6fbff);

  // ----- chocolate fountain -----
  const FZ = -2;
  put(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.7, 32), cocoa), 0, 0.35, FZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.06, 32), std(0x2c140a, { roughness: 0.1, emissive: 0x1a0a04, emissiveIntensity: 0.5 })), 0, 0.72, FZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 2, 16), cocoa), 0, 1.7, FZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.3, 28), cocoa), 0, 2.55, FZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 28), std(0x2c140a, { roughness: 0.1 })), 0, 2.72, FZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1, 12), cocoa), 0, 3.25, FZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.25, 24), cocoa), 0, 3.8, FZ);
  put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), gold), 0, 4.1, FZ);
  put(new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 8, 40), gold), 0, 0.72, FZ).rotation.x = Math.PI / 2;
  colliders.push({ x: 0, z: FZ, r: 2.4 });
  const fl = new THREE.PointLight(0xffc27a, 90 * L, 24, 2); fl.position.set(0, 4.6, FZ); g.add(fl); lights.push({ l: fl, I: 90 });
  [[-6, 7, 5], [6, 7, 5], [0, 7.5, -9]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffe2b8, 120 * L, 30, 2); l.position.set(x, y, z); g.add(l); lights.push({ l, I: 120 }); });

  // ----- candy-cane columns, long sweet tables with jars -----
  const stripe = stripeTexture();
  [[-8, -8], [8, -8], [-8, 7], [8, 7]].forEach(([x, z]) => {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, H - 0.6, 16), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.4 })), x, H / 2, z);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.5, 16), gold), x, H - 0.25, z);
    colliders.push({ x, z, r: 0.9 });
  });
  const jarMat = new THREE.MeshStandardMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.35, roughness: 0.05 });
  [-1, 1].forEach((s) => {
    const x = s * 10.6;
    put(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 11), std(0x6b4a2e)), x, 0.5, 0);
    put(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 11.2), std(0x8fc3ee, { roughness: 0.9 })), x, 1.04, 0);
    for (let k = 0; k < 5; k++) {
      const z = -4.4 + k * 2.2;
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.8, 14), jarMat), x, 1.5, z);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14), gold), x, 1.95, z);
      for (let b = 0; b < 4; b++) put(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), b % 2 ? goldFoil : blueFoil), x + (b % 2 - 0.5) * 0.3, 1.25 + (b > 1 ? 0.28 : 0), z + ((b >> 1) - 0.5) * 0.2);
    }
    [-4.5, -1.5, 1.5, 4.5].forEach((z) => colliders.push({ x, z, r: 1.3 }));
  });

  // ----- golden pyramid of chocolates + room sign -----
  put(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1, 3.2), marble), 0, 0.5, -11.5);
  const ball = new THREE.SphereGeometry(0.45, 14, 10);
  [[3, 1.45, 0.9], [2, 2.18, 0.9], [1, 2.9, 0]].forEach(([n, y, sp]) => {
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) put(new THREE.Mesh(ball, goldFoil), (a - (n - 1) / 2) * sp, y, -11.5 + (b - (n - 1) / 2) * sp);
  });
  colliders.push({ x: 0, z: -11.5, r: 2 });
  const pg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4 })); pg.scale.set(6, 5, 1); pg.position.set(0, 2.2, -11.2); g.add(pg);
  const sign = textTexture([{ t: `${nick}'s Chocolate Room`, f: 'italic 600 64px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.5 }], 1024, 150, { bg: 'rgba(40,20,12,.92)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(8, 1.17), new THREE.MeshBasicMaterial({ map: sign })), 0, 7, -HZ + 0.08);
  [-7, 7].forEach((x) => { const lan = createLantern({ scale: 2.2 }); put(lan, x, 7.6, 0); lamps.push(lan); });

  // ----- sweets to collect -----
  const mkBall = () => { const b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), goldFoil));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.2, 16, 1, true), std(0x5a3520, { side: THREE.DoubleSide })); cup.position.y = -0.22; b.add(cup); return b; };
  const mkBon = (m) => { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), m); body.scale.x = 1.3; b.add(body);
    [-1, 1].forEach((s) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 8), m); c.rotation.z = -s * Math.PI / 2; c.position.x = s * 0.42; b.add(c); }); return b; };
  const mkEgg = () => { const e = new THREE.Group(), r = 0.34;
    const top = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x8fc3ee, { roughness: 0.3 }));
    const bot = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(0xf6fbff, { roughness: 0.3 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 6, 24), gold); ring.rotation.x = Math.PI / 2;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), std(0xf2c85a, { emissive: 0xf2c85a, emissiveIntensity: 0.5 })); dot.position.set(0, 0.16, r * 0.96);
    e.add(top, bot, ring, dot); e.scale.y = 1.3; return e; };
  const makers = [mkBall, () => mkBon(rnd() < 0.5 ? goldFoil : blueFoil), mkEgg];
  const spots = []; let guard = 0;
  while (spots.length < 22 && guard++ < 3000) {
    const x = -HX + 3 + rnd() * (2 * HX - 6), z = -HZ + 3 + rnd() * (2 * HZ - 9);
    const bad = colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.3) || spots.some((s) => Math.hypot(x - s[0], z - s[1]) < 2.0) || (Math.abs(x) < 2.2 && z > HZ - 7);
    if (!bad) spots.push([x, z]);
  }
  const total = spots.length, items = [];
  let count = 0;
  const refreshPill = () => pill.set(`🍫 Sweets ${count}/${total}`);
  function collect(it) {
    if (it.got) return;
    it.got = true; it.holder.visible = false; count++;
    const i = pickables.indexOf(it.holder); if (i >= 0) pickables.splice(i, 1);
    for (let k = 0; k < 12; k++) emitter.emit({ x: it.x, y: it.y, z: it.z, vx: (rnd() - 0.5) * 3, vy: 1 + rnd() * 2, vz: (rnd() - 0.5) * 3, g: 3, life: 1.1, size: 0.35, grow: -0.2, color: k % 2 ? 0xffe08a : 0xbfe1ff });
    audio.tone(660 + count * 40, 0.3, 'triangle', 0.08); audio.sparkle(); refreshPill();
    if (count === Math.ceil(total / 2)) ctx.toast(`Halfway there, ${nick}! 🍫`, 3000);
    if (count >= total) { ctx.toast(`Every sweet collected! Here comes a chocolate rain… 🍫✨`, 5000); setTimeout(() => { startRain(); ctx.markDone('chocolate'); }, 900); }
  }
  spots.forEach(([x, z], i) => {
    const h = new THREE.Group(), y = 1.2 + rnd() * 1.3; h.position.set(x, y, z);
    const obj = makers[i % 3](); h.add(obj);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: i % 3 === 2 ? 0xbfe1ff : 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 })); gl.scale.set(1.5, 1.5, 1); h.add(gl);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); h.add(hit);
    g.add(h);
    const it = { holder: h, obj, x, y, z, got: false, ph: rnd() * 6 }; items.push(it);
    h.userData.pick = () => collect(it); pickables.push(h);
  });

  // ----- chocolate rain -----
  const RN = 90, dummy = new THREE.Object3D();
  const rainMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), std(0xffffff, { metalness: 0.6, roughness: 0.3 }), RN);
  const palette = [new THREE.Color(0xf2c85a), new THREE.Color(0x5a2f1a), new THREE.Color(0x8fc3ee)];
  for (let i = 0; i < RN; i++) rainMesh.setColorAt(i, palette[i % 3]);
  rainMesh.frustumCulled = false; rainMesh.visible = false; g.add(rainMesh);
  const rain = { on: false, t: 0, drops: [], tick: 0 };
  const spawn = (d, top) => { d.x = -HX + 2 + rnd() * (2 * HX - 4); d.z = -HZ + 2 + rnd() * (2 * HZ - 4); d.y = top ? H + rnd() * 14 : H + rnd() * 3; d.vy = -(5 + rnd() * 4); d.r = rnd() * 6; };
  function startRain() {
    if (rain.on) return;
    rain.on = true; rain.t = 0; rain.drops = Array.from({ length: RN }, () => { const d = {}; spawn(d, true); return d; });
    rainMesh.visible = true; audio.chime(); ctx.toast('A chocolate rain! 🍫✨', 4000);
  }
  zones.push({ id: 'rain', x: 0, z: 1.0, r: 2.2, label: 'Make it rain 🍫', run: startRain });
  zones.push(backDoor(sh, ctx, 'chocolate'));

  let hinted = false, drip = 0;
  return {
    id: 'chocolate', title: 'The Chocolate Room', group: g, height: H, ambient: 1.6,
    bounds: { x: [-HX + 1.4, HX - 1.4], z: [-HZ + 1.8, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 9, yaw: 0 }; },
    onEnter() {
      refreshPill(); pill.show();
      if (!hinted) { hinted = true; setTimeout(() => ctx.toast(`Sweets are floating everywhere, ${nick}! Walk into them or tap them 🍫`, 6000), 1500); }
    },
    onLeave() { pill.hide(); },
    update(t, dt, P) {
      emitter.update(dt);
      drip += dt; if (drip > 0.07) { drip = 0; const a = rnd() * 6.28; emitter.emit({ x: Math.cos(a) * 0.85, y: 3.7, z: FZ + Math.sin(a) * 0.85, vx: Math.cos(a) * 0.7, vy: 0.2, vz: Math.sin(a) * 0.7, g: 9, life: 0.9, size: 0.2, grow: 0, color: 0x4a2412, normal: true, op: 0.9 }); }
      items.forEach((it, i) => {
        if (it.got) return;
        it.holder.position.y = it.y + Math.sin(t * 1.3 + it.ph) * 0.15; it.obj.rotation.y = t * 0.9 + it.ph; it.obj.rotation.z = Math.sin(t + it.ph) * 0.2;
        if (P && Math.hypot(P.x - it.x, P.z - it.z) < 1.5) collect(it);
      });
      if (rain.on) {
        rain.t += dt; let alive = 0;
        rain.drops.forEach((d, i) => {
          d.y += d.vy * dt;
          if (d.y < 0.15) { if (rain.t < 7) spawn(d, false); else d.y = -10; }
          if (d.y > -5) alive++;
          d.r += dt * 3; dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.r, d.r * 0.7, 0); dummy.updateMatrix(); rainMesh.setMatrixAt(i, dummy.matrix);
        });
        rainMesh.instanceMatrix.needsUpdate = true;
        rain.tick += dt; if (rain.tick > 0.12) { rain.tick = 0; audio.tone(900 + Math.random() * 1200, 0.2, 'triangle', 0.03); }
        if (rain.t > 7 && alive === 0) { rain.on = false; rainMesh.visible = false; }
      }
      lamps.forEach((l, i) => l.userData.flicker(t, i * 2));
      lights.forEach((o, i) => { o.l.intensity = o.I * L * (0.97 + 0.03 * Math.sin(t * 2.5 + i)); });
      pg.material.opacity = 0.3 + 0.12 * Math.sin(t * 1.8);
    }
  };
}
