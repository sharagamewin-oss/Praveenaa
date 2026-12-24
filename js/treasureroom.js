import * as THREE from 'three';
import { glowTexture, easeOutCubic, mulberry32 } from './utils.js';
import { createLantern } from './props.js';
import { buildShell, backDoor, createEmitter, createPill } from './roomkit.js';

// The Treasure Room: find 6 hidden treasures, then open the golden chest.
const HX = 11, HZ = 14, H = 10;

export function createTreasureRoom(ctx) {
  const { config, audio, store, overlays } = ctx, L = ctx.lum, nick = config.nickname;
  const sh = buildShell(ctx, { HX, HZ, H, floor: 'marble', tone: '#5b78a8', sky: [[0, 0, 8, 10]] });
  const { g, std, put, gold, marble } = sh;
  const colliders = [], zones = [], pickables = [], lights = [], lamps = [];
  const emitter = createEmitter(g, 70), pill = createPill(), rnd = mulberry32(31);
  const sc = () => (store.state.scores = store.state.scores || {});
  const found = new Set(sc().treasureFound || []);
  const wood = std(0x5a3a22, { roughness: 0.75 }), dark = std(0x4b2f1a, { roughness: 0.7 });
  const gm = (c, ds = false) => std(c, { metalness: 0.8, roughness: 0.3, emissive: c, emissiveIntensity: 0.3, side: ds ? THREE.DoubleSide : THREE.FrontSide });

  // ----- props: columns, crate, pedestal, shelf, table, coins -----
  [[-6, 5], [6, 5], [-6, -5], [6, -5]].forEach(([x, z]) => {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, H, 18), marble), x, H / 2, z);
    put(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 2.1), gold), x, H - 0.3, z);
    put(new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 2), marble), x, 0.2, z);
    colliders.push({ x, z, r: 1.0 });
  });
  put(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), wood), -8.2, 1, -10.5); colliders.push({ x: -8.2, z: -10.5, r: 1.5 });
  put(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), wood), -6.4, 0.7, -11.6); colliders.push({ x: -6.4, z: -11.6, r: 1.0 });
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 1.8, 20), marble), 8, 0.9, -9.5); colliders.push({ x: 8, z: -9.5, r: 1.2 });
  put(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 3.2), dark), -HX + 0.5, 2.95, 2);
  [-1.2, 1.2].forEach((dz) => put(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.1), gold), -HX + 0.5, 2.8, 2 + dz));
  put(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.4), wood), 6.6, 1.15, 6);
  [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]].forEach(([a, b]) => put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), dark), 6.6 + a, 0.55, 6 + b));
  colliders.push({ x: 6.6, z: 6, r: 1.4 });
  const coinG = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10), coins = new THREE.InstancedMesh(coinG, gm(0xf2c85a), 70), d = new THREE.Object3D();
  for (let i = 0; i < 70; i++) {
    const a = rnd() * 6.28, r = rnd() * 1.5, y = Math.max(0.05, 0.7 - r * 0.45) * rnd();
    d.position.set(3.4 + Math.cos(a) * r, y, -11 + Math.sin(a) * r); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.updateMatrix(); coins.setMatrixAt(i, d.matrix);
  }
  g.add(coins);
  [[-10.2, 4, -6], [10.2, 4, -6], [-10.2, 4, 7], [10.2, 4, 7]].forEach(([x, y, z], i) => { const l = createLantern({ scale: 2.2 }); put(l, x, y, z); lamps.push(l); });
  [[-6, 7, 4], [6, 7, 4], [0, 7, -8]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffd7a0, 120 * L, 30, 2); l.position.set(x, y, z); g.add(l); lights.push(l); });

  // ----- the six treasures -----
  const mkKey = () => { const k = new THREE.Group(), m = gm(0xf2c85a);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), m); bow.position.y = 0.55; k.add(bow);
    const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), m); sh2.position.y = 0.05; k.add(sh2);
    [-0.2, -0.05].forEach((y) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.07), m); t.position.set(0.12, y, 0); k.add(t); });
    return k; };
  const mkCrown = () => { const c = new THREE.Group(), m = gm(0xf2c85a, true);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.22, 14, 1, true), m); band.position.y = 0.11; c.add(band);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28, p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), m); p.position.set(Math.cos(a) * 0.32, 0.36, Math.sin(a) * 0.32); c.add(p);
      const j = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), gm(0x8fc3ee)); j.position.set(Math.cos(a) * 0.32, 0.54, Math.sin(a) * 0.32); c.add(j); }
    return c; };
  const mkGem = () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), std(0x8fd0ff, { emissive: 0x3a86d8, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.2 })); m.scale.y = 1.4; m.position.y = 0.2; return m; };
  const mkCompass = () => { const c = new THREE.Group(), m = gm(0xd9b25a);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 24), m); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; c.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), std(0x16305c, { emissive: 0x16305c, emissiveIntensity: 0.4 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; c.add(disc);
    const nd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.4), std(0xff6a5a, { emissive: 0x802010 })); nd.position.y = 0.1; nd.rotation.y = 0.6; c.add(nd);
    return c; };
  const mkLocket = () => { const l = new THREE.Group(), m = gm(0xdfe8f5);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), m); body.scale.z = 0.35; body.position.y = 0.28; l.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), m); ring.position.y = 0.58; l.add(ring);
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 6, 28), m); chain.position.y = 0.96; l.add(chain);
    return l; };
  const mkStar = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 0.17 : 0.4; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); geo.translate(0, 0, -0.05);
    return new THREE.Mesh(geo, std(0xffd45e, { emissive: 0xffa930, emissiveIntensity: 1.1, metalness: 0.5, roughness: 0.3 })); };

  const defs = [
    { id: 'key', name: 'the Golden Key', x: -8.2, y: 2.05, z: -10.5, make: mkKey },
    { id: 'crown', name: 'the Tiny Crown', x: 8, y: 1.85, z: -9.5, make: mkCrown },
    { id: 'gem', name: 'the Blue Gem', x: -6.4, y: 0.25, z: 3.4, make: mkGem },
    { id: 'compass', name: 'the Old Compass', x: -10.4, y: 3.05, z: 2, make: mkCompass },
    { id: 'locket', name: 'the Silver Locket', x: 6.6, y: 1.22, z: 6, make: mkLocket },
    { id: 'star', name: 'the Fallen Star', x: 3, y: 5.2, z: 0, make: mkStar }
  ];
  const N = defs.length;
  const sparkTex = glowTexture();
  function collect(it) {
    if (it.found) return;
    it.found = true; found.add(it.id); it.holder.visible = false;
    const i = pickables.indexOf(it.holder); if (i >= 0) pickables.splice(i, 1);
    sc().treasureFound = [...found]; store.save();
    for (let k = 0; k < 16; k++) emitter.emit({ x: it.x, y: it.y + 0.3, z: it.z, vx: (rnd() - 0.5) * 3, vy: 1 + rnd() * 2, vz: (rnd() - 0.5) * 3, g: 2, life: 1.4, size: 0.4, grow: -0.2, color: k % 2 ? 0xffe08a : 0xffffff });
    audio.chime(); refreshPill();
    if (found.size >= N) unlock(); else ctx.toast(`You found ${it.name}! (${found.size}/${N})`, 3500);
  }
  const refreshPill = () => pill.set(`🗝️ Treasures ${found.size}/${N}`);
  defs.forEach((it) => {
    const h = new THREE.Group(); h.position.set(it.x, it.y, it.z);
    it.obj = it.make(); h.add(it.obj);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xfff0b0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
    gl.scale.set(1.8, 1.8, 1); gl.position.y = 0.3; h.add(gl); it.glow = gl;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.y = 0.3; h.add(hit);
    it.holder = h; it.found = found.has(it.id); h.visible = !it.found; g.add(h);
    h.userData.pick = () => collect(it);
    if (!it.found) pickables.push(h);
  });

  // ----- the golden chest -----
  const chest = new THREE.Group(); chest.position.set(0, 0, -11); g.add(chest);
  put(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 2), dark), 0, 0.75, 0, chest);
  [-1.2, 0, 1.2].forEach((x) => put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.52, 2.06), gold), x, 0.76, 0, chest));
  put(new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.15, 2.1), gold), 0, 0.08, 0, chest);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 1.5, -1); chest.add(lidPivot);
  const lg = new THREE.CylinderGeometry(1, 1, 3.2, 20, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2);
  const lid = new THREE.Mesh(lg, dark); lid.position.z = 1; lidPivot.add(lid);
  [-1.2, 0, 1.2].forEach((x) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.2, 20, 1, false, 0, Math.PI), gold); b.geometry.rotateZ(Math.PI / 2); b.position.set(x, 0, 1); lidPivot.add(b); });
  put(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.15), gold), 0, 1.35, 1.05, chest);
  const lockGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xff7a6a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 }));
  lockGlow.scale.set(1.6, 1.6, 1); lockGlow.position.set(0, 1.35, 1.2); chest.add(lockGlow);
  const inner = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  inner.scale.set(4.5, 3, 1); inner.position.set(0, 1.7, 0); chest.add(inner);
  const chestLight = new THREE.PointLight(0xffc873, 0, 18, 2); chestLight.position.set(0, 2.2, -9.6); g.add(chestLight);
  colliders.push({ x: 0, z: -11, r: 2.2 });

  let unlocked = found.size >= N, openT = sc().treasureOpened ? 10 : -1, auto = openT >= 0;
  function unlock() {
    unlocked = true; lockGlow.material.color.set(0xffd45e);
    ctx.toast(`All ${N} treasures found! The golden chest is awake, ${nick} ✨`, 6000); audio.sparkle();
  }
  if (unlocked) lockGlow.material.color.set(0xffd45e);
  const reward = config.treasureReward ?? `Inside the golden chest, resting on light-blue silk, lies a tiny note:\n\n"The greatest treasures are found by those who keep looking. And you, ${nick}, are the greatest treasure of all.\n\nHappy Birthday! 💙"`;
  function showReward() { overlays.openReader({ title: 'The Golden Chest', text: reward, typewriter: true, onClose: () => ctx.markDone('treasure') }); }
  function openChest() {
    if (!unlocked) { audio.tone(180, 0.3, 'sine', 0.1); ctx.toast(`The chest is locked. ${found.size} of ${N} treasures found. Look for the twinkling lights, ${nick} ✨`, 4500); return; }
    if (openT < 0) {
      openT = 0; sc().treasureOpened = true; store.save(); audio.chime(); audio.sparkle();
      for (let k = 0; k < 30; k++) emitter.emit({ x: 0, y: 2, z: -11, vx: (rnd() - 0.5) * 4, vy: 2 + rnd() * 3, vz: (rnd() - 0.5) * 4, g: 3, life: 2, size: 0.5, grow: -0.2, color: k % 2 ? 0xffe08a : 0xbfe1ff });
    } else if (openT > 1.4) showReward();
  }
  chest.userData.pick = openChest; pickables.push(chest);
  zones.push({ id: 'chest', x: 0, z: -7.5, r: 2.4, label: () => (unlocked ? (openT >= 0 ? 'Look inside again 🧰' : 'Open the golden chest ✨') : `The chest is locked (${found.size}/${N})`), run: openChest });
  zones.push(backDoor(sh, ctx, 'treasure'));

  let hinted = false, sparkT = 0;
  return {
    id: 'treasure', title: 'The Treasure Room', group: g, height: H, ambient: 1.35,
    bounds: { x: [-HX + 1.4, HX - 1.4], z: [-HZ + 1.8, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 9, yaw: 0 }; },
    onEnter() {
      refreshPill(); pill.show();
      if (!hinted) { hinted = true; setTimeout(() => ctx.toast(`${N} treasures are hiding in this vault, ${nick}. Follow the twinkles, tap them or walk close ✨`, 6500), 1500); }
    },
    onLeave() { pill.hide(); },
    update(t, dt, P) {
      emitter.update(dt);
      sparkT += dt;
      defs.forEach((it, i) => {
        if (it.found) return;
        it.obj.rotation.y = t * 0.8 + i; if (it.id === 'star') it.holder.position.y = it.y + Math.sin(t * 1.3) * 0.2;
        it.glow.material.opacity = 0.35 + 0.35 * Math.abs(Math.sin(t * 1.6 + i * 1.3));
        if (P && Math.hypot(P.x - it.x, P.z - it.z) < 1.9) collect(it);
        if (sparkT > 1.2 && i === Math.floor(t) % N) emitter.emit({ x: it.x + (rnd() - 0.5) * 0.6, y: it.y + 0.5, z: it.z + (rnd() - 0.5) * 0.6, vy: 0.5, life: 1.2, size: 0.3, grow: -0.1, color: 0xfff0b0 });
      });
      if (sparkT > 1.2) sparkT = 0;
      if (openT >= 0) {
        openT += dt;
        lidPivot.rotation.x = -1.9 * easeOutCubic(Math.min(1, openT / 1.2));
        inner.material.opacity = 0.5 + 0.2 * Math.sin(t * 3); chestLight.intensity = 60 * L;
        if (!auto && openT > 1.4) { auto = true; showReward(); }
      } else {
        lockGlow.material.opacity = 0.45 + 0.3 * Math.sin(t * 3);
        if (unlocked) chestLight.intensity = (30 + 15 * Math.sin(t * 3)) * L;
      }
      lamps.forEach((l, i) => l.userData.flicker(t, i * 1.7));
      lights.forEach((l, i) => { l.intensity = 120 * L * (0.96 + 0.04 * Math.sin(t * 3 + i)); });
    }
  };
}
