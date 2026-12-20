import * as THREE from 'three';
import { fbm, noise2, smoothstep, lerp, mulberry32, canvas, glowTexture } from './utils.js';
import { SHORE_Z, PLATEAU_Y, DOCK } from './path.js';
import { woodTexture, createLantern } from './props.js';

/** Height of the land at (x,z). Lake bed ≈ -6 (hidden under the water at y=0). */
export function heightAt(x, z) {
  const ax = Math.abs(x);
  const cliff = Math.pow(smoothstep(SHORE_Z + 2, -350, z), 0.6);           // steep rise from the far shore
  const rough = (fbm(x * 0.02, z * 0.02, 4) - 0.45) * 26 + (fbm(x * 0.1, z * 0.1, 3) - 0.4) * 6;
  const land = -6 + (PLATEAU_Y + 6) * cliff + rough * cliff;
  const side = smoothstep(230, 520, ax) * (80 + fbm(x * 0.01 + 3, z * 0.01, 4) * 130);
  const back = smoothstep(-600, -900, z) * (90 + fbm(x * 0.012, z * 0.012 + 5, 4) * 140);
  const front = smoothstep(140, 330, z) * (60 + fbm(x * 0.01, z * 0.01 + 9, 4) * 110);
  const h = Math.max(land, -6 + side, -6 + back, -6 + front);
  const mask = (1 - smoothstep(80, 125, ax)) * smoothstep(-335, -362, z) * (1 - smoothstep(-590, -625, z));
  return lerp(h, PLATEAU_Y, mask);                                           // flat plateau for the castle
}

export function createTerrain() {
  const group = new THREE.Group();
  const W = 1800, D = 1400, SX = 240, SZ = 190;
  const geo = new THREE.PlaneGeometry(W, D, SX, SZ);
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -300);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {                                      // rock + moonlit snow, by slope
    const y = pos.getY(i), n = noise2(pos.getX(i) * 0.05, pos.getZ(i) * 0.05);
    const snow = smoothstep(0.62, 0.82, nrm.getY(i)) * smoothstep(-1, 5, y);
    col[i * 3] = lerp(lerp(0.03, 0.07, n), 0.55, snow);
    col[i * 3 + 1] = lerp(lerp(0.045, 0.09, n), 0.68, snow);
    col[i * 3 + 2] = lerp(lerp(0.07, 0.13, n), 0.85, snow);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));

  // snowy pine trees (instanced = fast)
  const rnd = mulberry32(5), spots = [];
  for (let k = 0; k < 6000 && spots.length < 900; k++) {
    const x = (rnd() - 0.5) * 1600, z = 300 - rnd() * 1100, y = heightAt(x, z);
    if (y < 1.5) continue;
    if (Math.abs(x) < 125 && z < -330 && z > -625) continue;                 // castle plateau
    if (Math.abs(x) < 28 && z < -285 && z > -480) continue;                  // the path
    if (Math.abs(heightAt(x + 3, z) - y) > 3 || Math.abs(heightAt(x, z + 3) - y) > 3) continue;
    spots.push([x, y, z, 0.8 + rnd() * 0.9]);
  }
  const treeGeo = new THREE.ConeGeometry(2.4, 8, 7); treeGeo.translate(0, 4, 0);
  const capGeo = new THREE.ConeGeometry(1.3, 4.2, 7); capGeo.translate(0, 6.05, 0);
  const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ color: 0x0f2a2e, roughness: 1 }), spots.length);
  const caps = new THREE.InstancedMesh(capGeo, new THREE.MeshStandardMaterial({ color: 0xdce9f8, roughness: 1, emissive: 0x112233, emissiveIntensity: 0.3 }), spots.length);
  const d = new THREE.Object3D();
  spots.forEach(([x, y, z, s], i) => { d.position.set(x, y, z); d.scale.setScalar(s); d.rotation.y = i; d.updateMatrix(); trees.setMatrixAt(i, d.matrix); caps.setMatrixAt(i, d.matrix); });
  group.add(trees, caps);
  return group;
}

// Wooden pier where the boat arrives, with lantern posts
export function createDock() {
  const g = new THREE.Group();
  const tex = woodTexture(); tex.repeat.set(1, 10);
  const planks = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, DOCK.length), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  planks.position.set(0, 0.45, 0); g.add(planks);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3b2716, roughness: 0.9 });
  for (let z = -DOCK.length / 2 + 1; z <= DOCK.length / 2; z += 6) {
    [-1.2, 1.2].forEach((s) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 8), postMat); p.position.set(s, 0.2, z); g.add(p); });
  }
  [-12, 0, 12].forEach((z, i) => {
    const l = createLantern({ light: i === 2, intensity: 22, scale: 2, distance: 40 });
    l.position.set(1.2, 1.9, z); g.add(l); g.userData.lanterns = (g.userData.lanterns || []).concat(l);
  });
  g.position.set(DOCK.x, 0, DOCK.z);
  return g;
}

// A zig-zag line of glowing lanterns up the cliff to the castle gate
export function createPathLights() {
  const g = new THREE.Group(), lanterns = [];
  const pts = [[4, -292], [-8, -306], [10, -322], [-6, -338], [8, -354], [-4, -372], [6, -392], [-5, -412], [5, -432], [-5, -450], [5, -462]];
  pts.forEach(([x, z]) => {
    const y = heightAt(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x20180f }));
    post.position.set(x, y + 1.1, z); g.add(post);
    const l = createLantern({ scale: 2.2 }); l.position.set(x, y + 2.5, z); g.add(l); lanterns.push(l);
  });
  g.userData.lanterns = lanterns;
  return g;
}
