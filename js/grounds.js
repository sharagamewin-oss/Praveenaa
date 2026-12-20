import * as THREE from 'three';
import { canvas, mulberry32 } from './utils.js';
import { PLATEAU_Y as Y } from './path.js';
import { createLantern } from './props.js';

// ---------- small canvas textures (no image files) ----------
const finish = (cv, rx, ry) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(rx, ry);
  return t;
};
function cobbleTexture(rx, ry) {
  const S = 256, c = canvas(S), g = c.getContext('2d'), r = mulberry32(4);
  g.fillStyle = '#232c40'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) {
    const o = ((y / 32) % 2) * 16;
    for (let x = -16; x < S; x += 32) {
      const v = Math.floor(62 + r() * 34);
      g.fillStyle = `rgb(${v},${v + 8},${v + 26})`; g.fillRect(x + o + 2, y + 2, 28, 28);
    }
  }
  for (let i = 0; i < 260; i++) {                                   // light snow dusting
    g.fillStyle = `rgba(235,245,255,${0.05 + r() * 0.18})`;
    g.beginPath(); g.arc(r() * S, r() * S, 1 + r() * 4, 0, 6.3); g.fill();
  }
  return finish(c, rx, ry);
}
function snowTexture(rx, ry) {
  const S = 128, c = canvas(S), g = c.getContext('2d'), r = mulberry32(8);
  g.fillStyle = '#c4d6ee'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.25})`; g.fillRect(r() * S, r() * S, 2, 2); }
  return finish(c, rx, ry);
}
function signTexture(text) {
  const c = canvas(512, 160), g = c.getContext('2d');
  g.fillStyle = '#4a321c'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#d9b25a'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 144);
  g.fillStyle = '#f6e3a1'; g.font = 'italic 38px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Builds the castle grounds. Everything sits on the flat plateau (y = PLATEAU_Y).
export function createGrounds(config) {
  const g = new THREE.Group(), colliders = [], lamps = [], lights = [];
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });
  const put = (mesh, x, y, z, parent = g) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const flat = (geo, mat, x, y, z) => { const m = put(new THREE.Mesh(geo, mat), x, y, z); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };

  // ----- snowy ground, cobbled avenue and fountain plaza -----
  flat(new THREE.PlaneGeometry(170, 102), new THREE.MeshStandardMaterial({ map: snowTexture(30, 20), roughness: 1 }), 0, Y + 0.02, -417);
  flat(new THREE.PlaneGeometry(18, 100), new THREE.MeshStandardMaterial({ map: cobbleTexture(6, 34), roughness: 0.85 }), 0, Y + 0.04, -416);
  flat(new THREE.CircleGeometry(10, 40), new THREE.MeshStandardMaterial({ map: cobbleTexture(7, 7), roughness: 0.85 }), 0, Y + 0.06, -405);

  // ----- snowy cottages facing the avenue -----
  const wall = std(0x4d5d7e), roofM = std(0x27416e, { roughness: 0.55 }), snowM = std(0xe4eefb, { roughness: 1, emissive: 0x112233, emissiveIntensity: 0.3 });
  const woodM = std(0x3b2716), winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.4, 0.8) });
  function house(x, z, w, d, h) {
    const hg = new THREE.Group();
    put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall), 0, h / 2, 0, hg);
    const roof = put(new THREE.Mesh(new THREE.ConeGeometry(1, h * 0.65, 4), roofM), 0, h + h * 0.325, 0, hg);
    roof.rotation.y = Math.PI / 4; roof.scale.set(w * 0.8, 1, d * 0.8);
    const snow = put(new THREE.Mesh(new THREE.ConeGeometry(1, h * 0.65, 4), snowM), 0, h + h * 0.325 + 0.12, 0, hg);
    snow.rotation.y = Math.PI / 4; snow.scale.set(w * 0.74, 1, d * 0.74);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.9, h * 0.5, 0.9), wall), w * 0.25, h + h * 0.3, -d * 0.2, hg);   // chimney
    [-1, 1].forEach((k) => put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), winM), k * w * 0.3, h * 0.55, d / 2 + 0.03, hg));
    put(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), woodM), 0, 1.1, d / 2 + 0.03, hg);
    [-1, 1].forEach((k) => { const s = put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), winM), k * (w / 2 + 0.03), h * 0.55, 0, hg); s.rotation.y = k * Math.PI / 2; });
    hg.position.set(x, Y, z); hg.rotation.y = Math.atan2(-x, -417 - z);       // door faces the avenue
    g.add(hg); colliders.push({ x, z, r: Math.max(w, d) * 0.62 });
  }
  [[-30, -385, 9, 8, 6], [-48, -398, 10, 9, 7], [-34, -420, 8, 8, 6], [-52, -434, 11, 9, 7.5], [-27, -447, 9, 7, 6],
   [31, -388, 8, 8, 6.5], [50, -402, 10, 9, 7], [36, -424, 9, 8, 6], [54, -438, 11, 9, 7.5], [28, -449, 8, 7, 5.5]].forEach((a) => house(...a));

  // ----- lampposts along the avenue -----
  [-374, -392, -410, -428, -446, -458].forEach((z) => [-11, 11].forEach((x) => {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.6, 6), std(0x20180f)), x, Y + 1.3, z);
    const l = createLantern({ scale: 2.2 }); put(l, x, Y + 2.9, z); lamps.push(l);
  }));

  // ----- frozen fountain -----
  const fx = 0, fz = -405, stone = std(0x55627f), ice = std(0xcfe9ff, { roughness: 0.12, emissive: 0x335577, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  put(new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.9, 32), stone), fx, Y + 0.45, fz);
  put(new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.1, 32), ice), fx, Y + 0.88, fz);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 2.4, 14), stone), fx, Y + 1.8, fz);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.0, 0.5, 24), stone), fx, Y + 3.1, fz);
  put(new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.2, 8, 40), snowM), fx, Y + 0.92, fz).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) {                                                // frozen water spikes
    const a = (i / 10) * Math.PI * 2, s = put(new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5 + (i % 3) * 0.4, 6), ice), fx + Math.cos(a) * 1.4, Y + 3.9, fz + Math.sin(a) * 1.4);
    s.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
  }
  put(new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.8, 8), ice), fx, Y + 4.7, fz);
  colliders.push({ x: fx, z: fz, r: 5.1 });
  const fl = new THREE.PointLight(0x9fd0ff, 70, 30, 2); fl.position.set(fx, Y + 5, fz); g.add(fl); lights.push(fl);

  // ----- dog-park corner (fence, kennel, ball and bone) -----
  const px = -64, pz = -375, N = 28, post = std(0x6b4a2e);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 1.1, 0.2), post, N), o = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2; if (Math.cos(a) > 0.93) continue;           // gap facing the avenue
    o.position.set(px + Math.cos(a) * 9, Y + 0.55, pz + Math.sin(a) * 9); o.updateMatrix(); posts.setMatrixAt(n++, o.matrix);
  }
  posts.count = n; g.add(posts);
  [0.5, 0.9].forEach((h) => {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(9, 0.05, 6, 64, Math.PI * 2 * 0.88), post);
    rail.rotation.set(-Math.PI / 2, 0, Math.PI * 2 * 0.06); put(rail, px, Y + h, pz);
  });
  const kennel = new THREE.Group();
  put(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.8), std(0x7a5634)), 0, 0.65, 0, kennel);
  const kr = put(new THREE.Mesh(new THREE.ConeGeometry(1, 0.9, 4), roofM), 0, 1.75, 0, kennel); kr.rotation.y = Math.PI / 4; kr.scale.set(1.45, 1, 1.45);
  put(new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), std(0x0a0806)), 0, 0.45, 0.91, kennel);
  kennel.position.set(px - 4, Y, pz - 3); kennel.rotation.y = 0.6; g.add(kennel); colliders.push({ x: px - 4, z: pz - 3, r: 1.5 });
  put(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), std(0x8fc3ee, { roughness: 0.5 })), px + 2, Y + 0.22, pz + 2);
  const bone = put(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), std(0xf6efe0)), px + 1, Y + 0.1, pz - 2); bone.rotation.z = Math.PI / 2;
  const pl = new THREE.PointLight(0xffc48a, 50, 26, 2); pl.position.set(px, Y + 4, pz); g.add(pl); lights.push(pl);

  // ----- signpost and glowing gate light -----
  const sx = -14, sz = -452;
  [-1.3, 1.3].forEach((k) => put(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3, 6), woodM), sx + k, Y + 1.5, sz));
  const sign = put(new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.9), new THREE.MeshBasicMaterial({ map: signTexture(`${config.nickname}'s Birthday Museum`), color: 0xcccccc })), sx, Y + 2.5, sz + 0.1);
  sign.rotation.y = 0.35;
  const gl = new THREE.PointLight(0xffb86b, 120, 40, 2); gl.position.set(0, Y + 4, -458); g.add(gl); lights.push(gl);

  // trigger zones (village.js adds the behaviour)
  const zones = [{ id: 'gate', x: 0, z: -458, r: 9 }, { id: 'fountain', x: fx, z: fz, r: 11 }, { id: 'dogpark', x: px, z: pz, r: 10 }];

  return { group: g, colliders, zones, update(t) { lamps.forEach((l, i) => l.userData.flicker(t, i * 1.3)); } };
}
