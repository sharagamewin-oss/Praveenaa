import * as THREE from 'three';

// Procedural young adventurer in a light-blue & white cloak with gold trim.
// Faces -Z (forward). Colours come from config.js → character.
export function createCharacter(config) {
  const c = config.character;
  const root = new THREE.Group();
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const skin = M(c.skinColor), hairM = M(c.hairColor, { roughness: 0.5 });
  const white = M(c.liningColor), blue = M(c.cloakColor);
  const gold = M(c.trimColor, { metalness: 0.8, roughness: 0.35, emissive: c.trimColor, emissiveIntensity: 0.25 });
  const dark = M(0x15100d, { roughness: 0.4 }), boot = M(0x4a3426);
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); root.add(m); return m; };

  // body, head, hair
  mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 16), white, 0, 0.48, 0);
  mesh(new THREE.SphereGeometry(0.13, 20, 16), skin, 0, 0.97, 0).scale.y = 1.05;
  const cap = mesh(new THREE.SphereGeometry(0.142, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairM, 0, 0.98, 0.005);
  cap.rotation.x = 0.35;
  mesh(new THREE.SphereGeometry(0.135, 16, 12), hairM, 0, 0.95, 0.04).scale.set(1, 1, 0.85);
  [-1, 1].forEach((s) => mesh(new THREE.SphereGeometry(0.017, 8, 8), dark, s * 0.045, 0.975, -0.118)); // eyes

  // ponytail (sways)
  const tail = new THREE.Group(); tail.position.set(0, 1.0, 0.14); root.add(tail);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 4, 10), hairM);
  tailMesh.position.set(0, -0.14, 0.05); tailMesh.rotation.x = 0.25; tail.add(tailMesh);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14), gold); tie.rotation.x = Math.PI / 2; tail.add(tie);

  // shoulder capelet + hood + gold trim
  const cape = mesh(new THREE.SphereGeometry(0.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), blue, 0, 0.8, 0);
  cape.scale.y = 0.55;
  const trim = mesh(new THREE.TorusGeometry(0.25, 0.012, 6, 28), gold, 0, 0.8, 0); trim.rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.11, 12, 10), blue, 0, 0.86, 0.12).scale.set(1, 0.7, 0.8);

  // arms
  [-1, 1].forEach((s) => {
    const arm = new THREE.Group(); arm.position.set(s * 0.27, 0.76, -0.02); arm.rotation.x = 1.15; root.add(arm);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 8), blue); a.position.y = -0.14; arm.add(a);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skin); h.position.y = -0.29; arm.add(h);
    mesh(new THREE.BoxGeometry(0.09, 0.07, 0.15), boot, s * 0.1, 0.06, -0.28);       // boots
  });

  // the flowing cloak: open cylinder with vertex colours (blue → white → gold hem) that sways
  const RAD = 28, ROWS = 10;
  const cg = new THREE.CylinderGeometry(0.21, 0.46, 0.85, RAD, ROWS, true);
  const base = cg.attributes.position.array.slice();
  const cols = new Float32Array(cg.attributes.position.count * 3);
  const cB = new THREE.Color(c.cloakColor), cW = new THREE.Color(c.liningColor), cG = new THREE.Color(c.trimColor), tmp = new THREE.Color();
  for (let i = 0; i < cg.attributes.position.count; i++) {
    const row = Math.floor(i / (RAD + 1));
    if (row <= 7) tmp.copy(cB).lerp(cW, (1 - row / 7) * 0.15);
    else if (row <= 9) tmp.copy(cW);
    else tmp.copy(cG);
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  cg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const cloak = mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), 0, 0.43, 0);

  function update(t) {
    const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2];
      const f = (0.425 - by) / 0.85, w = f * f;                         // 0 at the neck → 1 at the hem
      const wave = Math.sin(t * 2.2 + by * 5 + Math.atan2(bz, bx) * 2) * 0.025 * w;
      const wind = bz > 0 ? w * 0.05 * (0.7 + 0.3 * Math.sin(t * 1.7 + by * 3)) : 0; // blows backwards
      p.setXYZ(i, bx * (1 + wave * 3), by, bz * (1 + wave * 3) + wind);
    }
    p.needsUpdate = true; cg.computeVertexNormals();
    tail.rotation.x = Math.sin(t * 1.9) * 0.08; tail.rotation.z = Math.sin(t * 1.3 + 1) * 0.12;
    root.position.y += 0;                                                // (placement is controlled by the parent)
  }
  root.userData.update = update;
  root.userData.cloak = cloak;
  return root;
}
