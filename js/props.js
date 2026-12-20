import * as THREE from 'three';
import { canvas, mulberry32, glowTexture } from './utils.js';

// Painted wooden planks
export function woodTexture() {
  const c = canvas(256), g = c.getContext('2d'), r = mulberry32(9);
  g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const y = i * 32, v = Math.floor(95 + r() * 45);
    g.fillStyle = `rgb(${v},${Math.floor(v * 0.7)},${Math.floor(v * 0.45)})`;
    g.fillRect(0, y + 1, 256, 30);
    for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(40,25,10,${0.08 + r() * 0.1})`; g.fillRect(r() * 256, y + 2 + r() * 28, 30 + r() * 90, 1); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** A little lantern: metal frame, glowing glass, halo sprite and (optionally) a real light. */
export function createLantern({ light = false, intensity = 6, scale = 1, distance = 18 } = {}) {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x2b2118, metalness: 0.6, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb347, emissiveIntensity: 3, roughness: 0.3 });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 10), glassMat);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 10), frame); cap.position.y = 0.19;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), frame); base.position.y = -0.15;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 12), frame); ring.position.y = 0.3;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: 0xffc27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9
  }));
  halo.scale.set(1.7, 1.7, 1);
  g.add(glass, cap, base, ring, halo);
  let pl = null;
  if (light) { pl = new THREE.PointLight(0xffb36b, intensity, distance, 2); pl.position.y = 0.05; g.add(pl); }
  g.scale.setScalar(scale);
  g.userData.flicker = (t, seed = 0) => {
    const f = 0.86 + 0.14 * Math.sin(t * 9 + seed) * Math.sin(t * 5.3 + seed * 2.0);
    if (pl) pl.intensity = intensity * f;
    halo.material.opacity = 0.7 + 0.3 * f;
    glassMat.emissiveIntensity = 2.4 + f;
  };
  return g;
}
