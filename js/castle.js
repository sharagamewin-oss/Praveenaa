import * as THREE from 'three';
import { canvas, mulberry32 } from './utils.js';

// Seamless stone texture with a 4x4 grid of arched windows (some lit, some dark)
function makeWallTextures() {
  const S = 512, N = 4, cell = S / N, r = mulberry32(3);
  const a = canvas(S), e = canvas(S), g = a.getContext('2d'), h = e.getContext('2d');
  g.fillStyle = '#2e3a55'; g.fillRect(0, 0, S, S);
  h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) {                       // stone blocks
    const off = ((y / 32) % 2) * 32;
    for (let x = -64; x < S; x += 64) {
      const v = Math.floor(40 + r() * 22);
      g.fillStyle = `rgb(${v},${v + 10},${v + 32})`; g.fillRect(x + off + 1, y + 1, 62, 30);
    }
  }
  const arch = (ctx, x, y, w, hh) => {
    ctx.beginPath(); ctx.moveTo(x - w / 2, y + hh / 2); ctx.lineTo(x - w / 2, y - hh / 2 + w / 2);
    ctx.arc(x, y - hh / 2 + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y + hh / 2); ctx.closePath();
  };
  const warm = ['#ffd98a', '#ffc46b', '#ffe8b0'];
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    const x = (cx + 0.5) * cell, y = (cy + 0.5) * cell, w = 38, hh = 74, lit = r() < 0.72;
    g.fillStyle = '#46536f'; g.fillRect(x - w / 2 - 5, y + hh / 2, w + 10, 7);             // sill
    arch(g, x, y, w, hh); g.fillStyle = lit ? '#5a4020' : '#0b1020'; g.fill();
    if (lit) {
      arch(h, x, y, w, hh);
      const gr = h.createLinearGradient(0, y - hh / 2, 0, y + hh / 2);
      gr.addColorStop(0, warm[Math.floor(r() * 3)]); gr.addColorStop(1, '#ff9e44');
      h.fillStyle = gr; h.fill();
      h.strokeStyle = '#000'; h.lineWidth = 3; h.beginPath();
      h.moveTo(x, y - hh / 2); h.lineTo(x, y + hh / 2); h.moveTo(x - w / 2, y + 4); h.lineTo(x + w / 2, y + 4); h.stroke();
    }
  }
  const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  return { map: mk(a), emis: mk(e) };
}

// Big glowing arched window/door picture (transparent outside the arch)
function makeArchTexture(withDoor = false) {
  const c = canvas(128, 256), g = c.getContext('2d');
  const path = () => { g.beginPath(); g.moveTo(8, 250); g.lineTo(8, 64); g.arc(64, 64, 56, Math.PI, 0); g.lineTo(120, 250); g.closePath(); };
  path(); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#fff0b8'); gr.addColorStop(1, withDoor ? '#ffb55a' : '#ff9c40'); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(40,25,10,.85)'; g.lineWidth = 5; g.beginPath();
  g.moveTo(64, 8); g.lineTo(64, 250); g.moveTo(8, 120); g.lineTo(120, 120); if (withDoor) { g.moveTo(8, 190); g.lineTo(120, 190); } g.stroke();
  path(); g.lineWidth = 8; g.strokeStyle = '#1a2236'; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// An ORIGINAL castle: central keep, great hall, many towers, covered bridges, a walled gatehouse.
export function createCastle() {
  const g = new THREE.Group();
  const { map, emis } = makeWallTextures();
  const stone = new THREE.MeshStandardMaterial({ color: 0x35415c, roughness: 0.95 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x27416e, roughness: 0.55, metalness: 0.15 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xcfe0f5, roughness: 1, emissive: 0x112233, emissiveIntensity: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b25a, emissive: 0xaa7a20, emissiveIntensity: 0.8, metalness: 0.8, roughness: 0.35 });

  const wallMat = (w, h) => {
    const rx = Math.max(1, Math.round(w / 26)), ry = Math.max(1, Math.round(h / 26));
    const m = map.clone(); m.repeat.set(rx, ry); m.needsUpdate = true;
    const e = emis.clone(); e.repeat.set(rx, ry); e.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: m, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 1.8, roughness: 0.92 });
  };
  const put = (mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };

  function tower(x, z, r, h, roofH) {
    const body = put(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 20), wallMat(2 * Math.PI * r, h)), x, h / 2, z);
    put(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.1, 1.6, 20), stone), x, h + 0.8, z);
    const roofR = r * 1.28, apex = h + 1.6 + roofH;
    put(new THREE.Mesh(new THREE.ConeGeometry(roofR, roofH, 20), roofMat), x, h + 1.6 + roofH / 2, z);
    const capH = roofH * 0.5;                                                              // snow on the roof tip
    put(new THREE.Mesh(new THREE.ConeGeometry(roofR * 0.5 * 1.05, capH, 20), snowMat), x, apex - capH / 2 + 0.1, z);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 6), goldMat), x, apex + 1.2, z);   // gold finial
    put(new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), goldMat), x, apex + 2.9, z);
    return body;
  }
  function bridge(ax, az, bx, bz, y) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    const b = put(new THREE.Mesh(new THREE.BoxGeometry(2.8, 3, len), wallMat(len, 6)), (ax + bx) / 2, y, (az + bz) / 2); b.rotation.y = ang;
    const r = put(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, len + 0.6), roofMat), (ax + bx) / 2, y + 1.8, (az + bz) / 2); r.rotation.y = ang;
  }

  // central keep with pyramid roof
  put(new THREE.Mesh(new THREE.BoxGeometry(30, 66, 30), wallMat(30, 66)), 0, 33, -4);
  const kr = put(new THREE.Mesh(new THREE.ConeGeometry(15 * Math.SQRT2 * 1.08, 26, 4), roofMat), 0, 66 + 13, -4); kr.rotation.y = Math.PI / 4;
  put(new THREE.Mesh(new THREE.ConeGeometry(15 * Math.SQRT2 * 0.5, 13, 4), snowMat), 0, 66 + 26 - 6.4, -4).rotation.y = Math.PI / 4;
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 6), goldMat), 0, 95, -4);

  // great hall (front) with gabled roof + tall glowing windows
  put(new THREE.Mesh(new THREE.BoxGeometry(88, 30, 28), wallMat(88, 30)), 0, 15, 16);
  const sh = new THREE.Shape(); sh.moveTo(-17, 0); sh.lineTo(17, 0); sh.lineTo(0, 15); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 92, bevelEnabled: false }); rg.translate(0, 0, -46); rg.rotateY(Math.PI / 2);
  put(new THREE.Mesh(rg, roofMat), 0, 30, 16);
  const winTex = makeArchTexture(false), doorTex = makeArchTexture(true);
  const glowMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, color: new THREE.Color(1.8, 1.5, 1.0) });
  [-34, -24, -14, 14, 24, 34].forEach((x) => put(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 11), glowMat(winTex)), x, 17.5, 30.2));
  put(new THREE.Mesh(new THREE.PlaneGeometry(7, 17), glowMat(winTex)), 0, 20, 30.2);

  // towers: x, z, radius, height, roof height
  [[-46, 22, 6.5, 50, 20], [46, 22, 6.5, 50, 20], [-44, -4, 8.5, 76, 28], [36, -6, 9, 70, 28], [-24, -16, 6.5, 100, 34],
   [54, -20, 6, 90, 30], [4, -30, 10, 98, 38], [-70, -12, 5.5, 54, 20], [72, 2, 5.5, 48, 19]].forEach((a) => tower(...a));

  // covered bridges between towers
  bridge(-44, -4, -24, -16, 48); bridge(36, -6, 54, -20, 40); bridge(0, -4, 4, -30, 62); bridge(-70, -12, -44, -4, 30); bridge(-24, -16, 4, -30, 70);

  // curtain wall with battlements + gatehouse towers + glowing gate
  const segs = [[-74, -6], [6, 74]], merlons = [];
  segs.forEach(([x0, x1]) => {
    put(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 12, 3.5), wallMat(x1 - x0, 12)), (x0 + x1) / 2, 6, 42);
    for (let x = x0 + 1.6; x < x1 - 1; x += 3.2) merlons.push(x);
  });
  const mer = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.6, 1.3), stone, merlons.length), d = new THREE.Object3D();
  merlons.forEach((x, i) => { d.position.set(x, 12.8, 42); d.updateMatrix(); mer.setMatrixAt(i, d.matrix); });
  g.add(mer);
  tower(-8, 42, 4.2, 22, 9); tower(8, 42, 4.2, 22, 9);
  put(new THREE.Mesh(new THREE.PlaneGeometry(9.5, 11.5), glowMat(doorTex)), 0, 6.2, 41.6);

  return g;
}
