import * as THREE from 'three';
import { dotTexture, glowTexture, mulberry32, lerp, easeOutCubic } from './utils.js';
import { timeForU } from './path.js';

// ---- falling snow (world-space, wraps around the camera so you feel the depth) ----
export function createSnow(max = 1800) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(max * 3), vel = new Float32Array(max * 3), r = mulberry32(21);
  const HX = 30, HY = 16, HZ = 30;
  for (let i = 0; i < max; i++) {
    pos[i * 3] = (r() * 2 - 1) * HX; pos[i * 3 + 1] = (r() * 2 - 1) * HY + 4; pos[i * 3 + 2] = (r() * 2 - 1) * HZ + 70;
    vel[i * 3] = (r() - 0.5) * 0.5; vel[i * 3 + 1] = -(0.6 + r() * 0.9); vel[i * 3 + 2] = (r() - 0.5) * 0.5;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    map: dotTexture(), size: 0.28, color: 0xeef6ff, transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true, fog: false
  }));
  pts.frustumCulled = false;
  const wrap = (d, h) => ((((d + h) % (2 * h)) + 2 * h) % (2 * h)) - h;
  return {
    points: pts,
    setDensity(f) { geo.setDrawRange(0, Math.floor(max * f)); },
    update(dt, cam, t) {
      for (let i = 0; i < max; i++) {
        const i3 = i * 3;
        pos[i3] += (vel[i3] + Math.sin(t * 0.6 + i) * 0.25) * dt;
        pos[i3 + 1] += vel[i3 + 1] * dt;
        pos[i3 + 2] += (vel[i3 + 2] + Math.cos(t * 0.5 + i) * 0.2) * dt;
        pos[i3] = cam.x + wrap(pos[i3] - cam.x, HX);
        pos[i3 + 1] = (cam.y + 4) + wrap(pos[i3 + 1] - (cam.y + 4), HY);
        pos[i3 + 2] = cam.z + wrap(pos[i3 + 2] - cam.z, HZ);
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

// ---- fireflies that rise from the lake as the castle gets closer ----
export function createFireflies(curve, count = 110) {
  const r = mulberry32(55), geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), data = [];
  for (let i = 0; i < count; i++) {
    const u = 0.22 + r() * 0.75, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
    const lat = (r() < 0.5 ? -1 : 1) * (3 + r() * 24);
    data.push({ x: p.x - tan.z * lat, z: p.z + tan.x * lat, y: 0.8 + r() * 4.5, ph: r() * 6.28, sp: 0.5 + r() });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTexture(), size: 0.55, color: 0xd6ff8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    depthWrite: false, sizeAttenuation: true
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  let intensity = 0;
  return {
    points: pts,
    setIntensity(v) { intensity = v; },
    setDensity(f) { geo.setDrawRange(0, Math.floor(count * f)); },
    update(t) {
      mat.opacity = 0.9 * intensity * (0.8 + 0.2 * Math.sin(t * 3));
      pts.visible = intensity > 0.01;
      for (let i = 0; i < count; i++) {
        const d = data[i];
        pos[i * 3] = d.x + Math.sin(t * 0.4 * d.sp + d.ph) * 1.2;
        pos[i * 3 + 1] = lerp(-1.2, d.y, easeOutCubic(intensity)) + Math.sin(t * 0.9 * d.sp + d.ph) * 0.4;
        pos[i * 3 + 2] = d.z + Math.cos(t * 0.35 * d.sp + d.ph) * 1.2;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

// ---- floating candles that rise out of the water just ahead of the boat ----
export function createCandles(curve, T, count = 18) {
  const g = new THREE.Group(), r = mulberry32(33), items = [];
  const wax = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.6, emissive: 0x443322, emissiveIntensity: 0.4 });
  const geo = new THREE.CylinderGeometry(0.05, 0.055, 0.32, 10);
  for (let i = 0; i < count; i++) {
    const u = 0.3 + r() * 0.62, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
    const lat = (r() < 0.5 ? -1 : 1) * (4 + r() * 16);
    const c = new THREE.Group();
    c.add(new THREE.Mesh(geo, wax));
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc56e, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    flame.position.y = 0.3; flame.scale.set(1.1, 1.1, 1);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff3d0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    core.position.y = 0.26; core.scale.set(0.28, 0.4, 1);
    c.add(flame, core);
    c.visible = false; g.add(c);
    items.push({ c, flame, x: p.x - tan.z * lat, z: p.z + tan.x * lat, hover: 1.6 + r() * 4.5, ts: timeForU(u - 0.14, T), ph: r() * 6.28 });
  }
  return {
    group: g,
    setDensity(f) { items.forEach((it, i) => { it.off = i >= count * f; }); },
    update(t) {
      for (const it of items) {
        const k = easeOutCubic((t - it.ts) / 7);
        it.c.visible = k > 0 && !it.off;
        if (!it.c.visible) continue;
        it.c.position.set(it.x, lerp(-1.2, it.hover, k) + Math.sin(t * 0.8 + it.ph) * 0.12 * k, it.z);
        const f = 0.85 + 0.15 * Math.sin(t * 11 + it.ph) * Math.sin(t * 6.1 + it.ph);
        it.flame.scale.set(1.1 * f, 1.1 * f, 1);
      }
    }
  };
}
