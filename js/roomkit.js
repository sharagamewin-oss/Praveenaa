import * as THREE from 'three';
import { glowTexture, mistTexture } from './utils.js';
import { parquetTexture, marbleTexture, wallTexture, ceilingTexture, skyPanelTexture, makeDoorway, textTexture } from './mtex.js';

// Shared helpers for the Phase 5 rooms.
const CSS = `
.rk-pill{position:fixed;top:max(.8rem,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:20;padding:.4rem 1rem;border-radius:999px;
  background:rgba(8,18,40,.75);border:1px solid rgba(230,195,106,.45);font-family:var(--serif);font-size:1.15rem;color:#f6e3a1;backdrop-filter:blur(6px);white-space:nowrap}`;
let cssDone = false;

/** A small counter pill at the top centre (e.g. "Treasures 2/6"). */
export function createPill() {
  if (!cssDone) { cssDone = true; document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); }
  const el = document.createElement('div'); el.className = 'rk-pill hidden'; document.body.appendChild(el);
  return { set(html) { el.innerHTML = html; }, show() { el.classList.remove('hidden'); }, hide() { el.classList.add('hidden'); } };
}

/** Pauses walking while one of our own pop-ups is open (the museum asks overlays.isOpen()). on()/off() are safe to repeat. */
export function makeLock(overlays) {
  if (overlays.__locks === undefined) {
    overlays.__locks = 0;
    const orig = overlays.isOpen;
    overlays.isOpen = () => orig() || overlays.__locks > 0;
  }
  let held = false;
  return {
    on() { if (!held) { held = true; overlays.__locks++; } },
    off() { if (held) { held = false; overlays.__locks = Math.max(0, overlays.__locks - 1); } },
    isOn: () => held
  };
}

/** floor + 4 walls + ceiling. Returns the group and handy material helpers. */
export function buildShell(ctx, { HX, HZ, H, floor = 'parquet', tone = '#8aa7cf', sky = [] }) {
  const { env } = ctx;
  const g = new THREE.Group();
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const put = (m, x, y, z, p = g) => { m.position.set(x, y, z); p.add(m); return m; };
  const gold = std(0xd9b25a, { metalness: 0.8, roughness: 0.35, emissive: 0x6a4a10, emissiveIntensity: 0.4, envMap: env, envMapIntensity: 0.8 });
  const marble = std(0xdfe8f5, { roughness: 0.3, envMap: env, envMapIntensity: 0.5 });

  const fm = floor === 'marble'
    ? new THREE.MeshStandardMaterial({ map: marbleTexture(HX * 2 / 8, HZ * 2 / 8), color: 0xb4c0d4, roughness: 0.22, envMap: env, envMapIntensity: 0.6 })
    : new THREE.MeshStandardMaterial({ map: parquetTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.5, envMap: env, envMapIntensity: 0.3 });
  put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), fm), 0, 0, 0).rotation.x = -Math.PI / 2;

  const wall = (len, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H), new THREE.MeshStandardMaterial({ map: wallTexture(len, H, tone), roughness: 0.9 }));
    m.rotation.y = ry; return put(m, x, H / 2, z);
  };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);

  put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: ceilingTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.9 })), 0, H, 0).rotation.x = Math.PI / 2;
  sky.forEach(([x, z, w, d]) => {
    put(new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: skyPanelTexture(), color: new THREE.Color(1.3, 1.3, 1.5) })), x, H - 0.03, z).rotation.x = Math.PI / 2;
  });
  return { g, std, put, gold, marble, HX, HZ, H };
}

/** The door back to the Great Hall (south wall). Returns the zone to add to your zones list. */
export function backDoor(sh, ctx, fromId, w = 3.8) {
  const { g, put, marble, gold, HZ } = sh;
  const dw = makeDoorway(w, marble, gold); dw.position.set(0, 0, HZ - 0.06); dw.rotation.y = Math.PI; g.add(dw);
  const tex = textTexture([{ t: 'Back to the Great Hall', f: 'italic 600 44px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.5 }], 768, 96, { bg: 'rgba(14,26,58,.92)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.58), new THREE.MeshBasicMaterial({ map: tex })), 0, w * 2 + 0.8, HZ - 0.08).rotation.y = Math.PI;
  return { id: 'exit', x: 0, z: HZ - 3.6, r: 2.8, label: 'Back to the Great Hall', run: () => ctx.exitTo('hall', fromId) };
}

/** A pool of sprites for sparkles, smoke and drips. emit({x,y,z,vx,vy,vz,g,life,size,grow,color,op,smoke,normal}) */
export function createEmitter(parent, max = 64) {
  const glow = glowTexture(), mist = mistTexture(), pool = [];
  for (let i = 0; i < max; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; parent.add(s);
    pool.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, size: 1, grow: 0, op: 1 });
  }
  let idx = 0;
  return {
    emit(o) {
      const p = pool[idx++ % max], m = p.s.material;
      m.map = o.smoke ? mist : glow;
      m.blending = (o.smoke || o.normal) ? THREE.NormalBlending : THREE.AdditiveBlending;
      m.color.set(o.color ?? 0xffffff);
      p.s.position.set(o.x, o.y, o.z);
      p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.g = o.g || 0;
      p.life = p.max = o.life || 1.5; p.size = o.size || 0.4; p.grow = o.grow || 0; p.op = o.op ?? 1;
      p.s.visible = true;
    },
    update(dt) {
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) { p.s.visible = false; continue; }
        const k = 1 - p.life / p.max;
        p.vy -= p.g * dt;
        p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
        const sz = Math.max(0.02, p.size + p.grow * k); p.s.scale.set(sz, sz, 1);
        p.s.material.opacity = p.op * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      }
    }
  };
}
