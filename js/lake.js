import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { MOON_DIR } from './sky.js';
import { mistTexture, mulberry32, lerp, clamp } from './utils.js';

// A tileable water normal map drawn with maths (no image file needed)
function makeWaterNormals(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  const waves = [[1, 2, 0.9, 0.3], [3, 1, 0.6, 1.7], [2, 5, 0.4, 2.9], [6, 3, 0.3, 4.1], [5, 7, 0.2, 5.2], [9, 4, 0.15, 0.8]];
  const TAU = Math.PI * 2, k = 0.07;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let dx = 0, dy = 0;
      for (const [fx, fy, a, ph] of waves) {
        const arg = TAU * (fx * x / size + fy * y / size) + ph;
        const cs = Math.cos(arg) * a * TAU;
        dx += cs * fx; dy += cs * fy;
      }
      let nx = -dx * k, ny = -dy * k, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function createLake(quality = 'high') {
  const res = quality === 'high' ? 512 : 256;
  const water = new Water(new THREE.PlaneGeometry(6000, 6000), {
    textureWidth: res, textureHeight: res,
    waterNormals: makeWaterNormals(),
    sunDirection: MOON_DIR.clone(),          // the moon makes the glitter path
    sunColor: 0xbcd4ff,
    waterColor: 0x0a1f3a,
    distortionScale: 2.4,
    fog: true
  });
  water.rotation.x = -Math.PI / 2;
  water.material.uniforms.size.value = 2.5;
  return { mesh: water, update(dt) { water.material.uniforms.time.value += dt * 0.55; } };
}

// Expanding ripple rings left behind the boat
export function createWake(scene) {
  const geo = new THREE.RingGeometry(0.85, 1, 40); geo.rotateX(-Math.PI / 2);
  const rings = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.position.y = 0.06; scene.add(m);
    rings.push({ m, age: 99, life: 3.2 });
  }
  let acc = 0, idx = 0;
  return {
    update(dt, pos, speed) {
      acc += dt * (0.4 + speed * 0.3);
      if (acc >= 1) {
        acc = 0;
        const r = rings[idx++ % rings.length];
        r.age = 0; r.m.position.set(pos.x, 0.06, pos.z); r.m.visible = true;
      }
      for (const r of rings) {
        if (r.age > r.life) { r.m.visible = false; continue; }
        r.age += dt;
        const k = clamp(r.age / r.life, 0, 1);
        const s = lerp(0.6, 5.5, k);
        r.m.scale.set(s * 1.15, 1, s);
        r.m.material.opacity = 0.32 * (1 - k) * (1 - k);
      }
    }
  };
}

// Drifting banks of mist floating above the water
export function createMist(scene, count = 40) {
  const tex = mistTexture(), r = mulberry32(7), items = [];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: 0x9fb8dd, transparent: true, opacity: 0.18 + r() * 0.2, depthWrite: false, fog: false
    }));
    const w = 28 + r() * 40, h = 9 + r() * 8;
    const side = r() < 0.5 ? -1 : 1;
    s.scale.set(w, h, 1);
    s.position.set(side * (12 + r() * 70), h * 0.5 + 0.3, 70 - r() * 340);
    scene.add(s);
    items.push({ s, speed: 0.2 + r() * 0.5, ph: r() * 6 });
  }
  return {
    update(t, dt) { for (const it of items) { it.s.position.x += Math.sin(t * 0.07 + it.ph) * it.speed * dt; } }
  };
}
