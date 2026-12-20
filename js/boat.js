import * as THREE from 'three';
import { woodTexture, createLantern } from './props.js';

// Gives the hull its pointed bow (-Z) and slightly raised stern (+Z)
function deform(x, y, z) {
  const t = Math.min(1, Math.abs(z) / 2.2);
  if (z < 0) { x *= 1 - 0.88 * t * t; y += 0.38 * t * t * t; }
  else { x *= 1 - 0.4 * t * t; y += 0.12 * t * t; }
  return [x, y, z];
}

export function createBoat({ lights = true, tint = 0xffffff } = {}) {
  const boat = new THREE.Group();
  boat.rotation.order = 'YXZ';
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), color: tint, roughness: 0.75, side: THREE.DoubleSide });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2716, roughness: 0.8 });

  // hull: a lathe bowl, stretched and pinched into a boat shape
  const prof = [[0, -0.42], [0.45, -0.40], [0.80, -0.24], [0.97, 0.08], [1.0, 0.38]].map((p) => new THREE.Vector2(p[0], p[1]));
  const geo = new THREE.LatheGeometry(prof, 28);
  const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const [x, y, z] = deform(pa.getX(i) * 0.78, pa.getY(i), pa.getZ(i) * 2.2);
    pa.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  boat.add(new THREE.Mesh(geo, wood));

  // gunwale (the rim)
  const rim = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; rim.push(new THREE.Vector3(...deform(Math.sin(a) * 0.78, 0.38, Math.cos(a) * 2.2))); }
  boat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 96, 0.045, 6, true), darkWood));

  // seats (thwarts)
  [0.62, -0.35].forEach((z) => { const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.3), wood); s.position.set(0, 0.09, z); boat.add(s); });

  // lantern posts: bow (front) and stern (back)
  const post = (x, z, h) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, h, 8), darkWood); p.position.set(x, 0.45 + h / 2, z); boat.add(p); };
  post(0, -1.9, 1.1); post(0.5, 1.5, 0.85);
  const bow = createLantern({ light: lights, intensity: 5, scale: 1.5 }); bow.position.set(0, 1.05, -1.9); boat.add(bow);
  const stern = createLantern({ light: lights, intensity: 5, scale: 1.3 }); stern.position.set(0.5, 0.85, 1.5); boat.add(stern);
  boat.userData.lanterns = [bow, stern];
  return boat;
}

// A quiet hooded passenger for the other boats (dark silhouette)
export function createFigure(color = 0x26304f) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 12), m); body.position.y = 0.55; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), m); head.position.y = 1.08; g.add(head);
  return g;
}
