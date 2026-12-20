import * as THREE from 'three';

// A small, friendly dog sitting and facing -Z (forward). Colours come from config.js → dog.
export function createDog(config) {
  const d = config.dog;
  const root = new THREE.Group();
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const fur = M(d.color), cream = M(d.bellyColor), earM = M(d.earColor), dark = M(0x16110e, { roughness: 0.4 }), scarf = M(d.scarfColor, { roughness: 0.6 });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  add(root, new THREE.SphereGeometry(0.2, 16, 12), fur, 0, 0.19, 0.12).scale.set(1, 0.9, 1.1);              // haunches
  const chest = add(root, new THREE.CapsuleGeometry(0.15, 0.22, 6, 12), fur, 0, 0.38, -0.05); chest.rotation.x = -0.25;
  add(root, new THREE.SphereGeometry(0.11, 12, 10), cream, 0, 0.35, -0.15).scale.set(1, 1.2, 0.6);          // belly patch

  // head (looks around)
  const head = new THREE.Group(); head.position.set(0, 0.66, -0.1); root.add(head);
  add(head, new THREE.SphereGeometry(0.14, 18, 14), fur);
  add(head, new THREE.SphereGeometry(0.07, 12, 10), cream, 0, -0.03, -0.14).scale.set(1, 0.8, 1.3);          // snout
  add(head, new THREE.SphereGeometry(0.026, 8, 8), dark, 0, -0.005, -0.215);                                 // nose
  [-1, 1].forEach((s) => add(head, new THREE.SphereGeometry(0.022, 8, 8), dark, s * 0.06, 0.03, -0.115));    // eyes
  const ears = [-1, 1].map((s) => {
    const e = add(head, new THREE.SphereGeometry(0.07, 10, 10), earM, s * 0.12, 0.08, 0.0);
    e.scale.set(0.6, 1.2, 0.9); e.rotation.z = -s * 0.5; return e;
  });

  // light-blue scarf (her colour!)
  const sc = add(root, new THREE.TorusGeometry(0.13, 0.03, 8, 20), scarf, 0, 0.52, -0.08); sc.rotation.x = Math.PI / 2;
  add(root, new THREE.SphereGeometry(0.04, 8, 8), scarf, 0.06, 0.5, -0.19);

  // front legs + paws
  [-1, 1].forEach((s) => {
    add(root, new THREE.CylinderGeometry(0.035, 0.04, 0.28, 8), fur, s * 0.075, 0.15, -0.14);
    add(root, new THREE.SphereGeometry(0.045, 8, 8), cream, s * 0.075, 0.025, -0.155).scale.set(1, 0.6, 1.3);
  });

  // tail (wags)
  const tail = new THREE.Group(); tail.position.set(0, 0.1, 0.3); root.add(tail);
  const tm = add(tail, new THREE.CapsuleGeometry(0.025, 0.22, 4, 8), fur, 0, 0.1, 0.06); tm.rotation.x = 0.9;

  root.userData.update = (t) => {
    head.rotation.y = Math.sin(t * 0.5) * 0.45;
    head.rotation.x = Math.sin(t * 0.9) * 0.06;
    tail.rotation.y = Math.sin(t * 11) * 0.5;
    ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 1.4 + i) * 0.06; });
    chest.scale.y = 1 + Math.sin(t * 2.2) * 0.015;
  };
  return root;
}
