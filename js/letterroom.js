import * as THREE from 'three';
import { glowTexture } from './utils.js';
import { createLantern } from './props.js';
import { parquetTexture, wallTexture, ceilingTexture, skyPanelTexture, makeDoorway, rugTexture, bookTexture, scrollTexture, textTexture } from './mtex.js';

// The Letter Room: a cosy study. Walk to the desk and the letter writes itself.
const HX = 9, HZ = 11, H = 9;

export function createLetterRoom(ctx) {
  const { config, overlays, env } = ctx, L = ctx.lum;
  const g = new THREE.Group(), colliders = [], zones = [], pickables = [], flames = [], lights = [], lamps = [];
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const put = (m, x, y, z, p = g) => { m.position.set(x, y, z); p.add(m); return m; };
  const gold = std(0xd9b25a, { metalness: 0.8, roughness: 0.35, emissive: 0x6a4a10, emissiveIntensity: 0.35, envMap: env, envMapIntensity: 0.8 });
  const wood = std(0x6b4a2e, { roughness: 0.6 }), marble = std(0xdfe8f5, { roughness: 0.4 });

  // ----- shell -----
  const floor = put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: parquetTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.55 })), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  const rug = put(new THREE.Mesh(new THREE.PlaneGeometry(6, 9), new THREE.MeshStandardMaterial({ map: rugTexture(1.5), roughness: 0.95 })), 0, 0.03, -1.5);
  rug.rotation.x = -Math.PI / 2;
  const wall = (len, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H), new THREE.MeshStandardMaterial({ map: wallTexture(len, H, '#8aa7cf'), roughness: 0.9 }));
    m.rotation.y = ry; return put(m, x, H / 2, z);
  };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);
  const ceil = put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: ceilingTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.9 })), 0, H, 0);
  ceil.rotation.x = Math.PI / 2;

  // ----- bookshelves along both side walls -----
  const shelf = (side, z) => {
    const sg = new THREE.Group(); sg.position.set(side * (HX - 0.5), 0, z); sg.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(sg);
    put(new THREE.Mesh(new THREE.BoxGeometry(7, 6.6, 0.9), wood), 0, 3.3, 0, sg);
    put(new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.0), new THREE.MeshStandardMaterial({ map: bookTexture(2.2, 1.5), roughness: 0.8 })), 0, 3.3, 0.46, sg);
  };
  [-1, 1].forEach((s) => { shelf(s, -3.5); shelf(s, 4.5); });

  // ----- round moonlit window -----
  put(new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), new THREE.MeshBasicMaterial({ map: skyPanelTexture(), color: new THREE.Color(1.4, 1.4, 1.6) })), 0, 5.8, -HZ + 0.05);
  put(new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 8, 40), gold), 0, 5.8, -HZ + 0.08);
  put(new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.1, 0.1), gold), 0, 5.8, -HZ + 0.1);
  put(new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.7, 0.1), gold), 0, 5.8, -HZ + 0.1);

  // ----- the desk, parchment, candles, quill -----
  const deskZ = -8.4;
  put(new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 1.9), wood), 0, 0.75, deskZ);
  put(new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.16, 2.2), std(0x7a5634)), 0, 1.58, deskZ);
  colliders.push({ x: 0, z: deskZ, r: 2.3 });

  const sTex = scrollTexture();
  const parch = new THREE.Group(); parch.position.set(0, 1.68, deskZ + 0.15); g.add(parch);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.25), new THREE.MeshStandardMaterial({ map: sTex, emissive: 0xffe2a8, emissiveMap: sTex, emissiveIntensity: 0.35, roughness: 0.9 }));
  sheet.rotation.x = -Math.PI / 2; parch.add(sheet);
  const pGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
  pGlow.scale.set(3, 3, 1); pGlow.position.y = 0.5; parch.add(pGlow);

  const candleSpots = [[-1.8, deskZ - 0.2], [1.8, deskZ - 0.2]];
  candleSpots.forEach(([x, z]) => {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.55, 10), std(0xf4ecd8)), x, 1.94, z);
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc56e, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    f.scale.set(1.1, 1.1, 1); f.position.set(x, 2.5, z); g.add(f); flames.push(f);
  });
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 12), std(0x111827, { roughness: 0.3 })), 1.15, 1.76, deskZ + 0.55);   // inkwell
  const quill = put(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 1.1, 6), std(0xf6efe0)), 1.3, 2.0, deskZ + 0.5); quill.rotation.z = -0.9;
  put(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.7, 6), std(0x8fc3ee)), 1.7, 2.35, deskZ + 0.5).rotation.z = -0.9;

  // ----- globe, dog bed, central lantern -----
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.15, 16), gold), -5.4, 0.08, deskZ);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8), gold), -5.4, 0.75, deskZ);
  put(new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 18), std(0x6fa6d8, { roughness: 0.4, emissive: 0x1a3a66, emissiveIntensity: 0.4 })), -5.4, 1.95, deskZ);
  put(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 6, 32), gold), -5.4, 1.95, deskZ).rotation.set(0.4, 0.3, 0);
  colliders.push({ x: -5.4, z: deskZ, r: 0.8 });
  put(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.28, 28), std(0x8fc3ee, { roughness: 0.95 })), 5.2, 0.14, 6.6);
  put(new THREE.Mesh(new THREE.TorusGeometry(1, 0.17, 10, 28), std(0xf6fbff, { roughness: 0.9 })), 5.2, 0.3, 6.6).rotation.x = Math.PI / 2;
  colliders.push({ x: 5.2, z: 6.6, r: 1.0 });
  const lan = createLantern({ scale: 2.2 }); put(lan, 0, 6.3, 0); lamps.push(lan);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, H - 6.9, 6), gold), 0, 6.9 + (H - 6.9) / 2, 0);

  // ----- three real lights: window moon, desk candles, central lantern -----
  const mkLight = (color, I, d, x, y, z) => { const l = new THREE.PointLight(color, I * L, d, 2); l.position.set(x, y, z); g.add(l); lights.push({ l, I }); };
  mkLight(0x8fb4ff, 70, 24, 0, 5.5, -8.5);
  mkLight(0xffc27a, 75, 18, 0, 2.6, deskZ + 0.9);
  mkLight(0xffd7a0, 130, 26, 0, 5.8, 0);

  // ----- way back -----
  const dw = makeDoorway(3.2, marble, gold); dw.position.set(0, 0, HZ - 0.06); dw.rotation.y = Math.PI; g.add(dw);
  const back = textTexture([{ t: 'Back to the Great Hall', f: 'italic 600 44px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.5 }], 768, 96, { bg: 'rgba(14,26,58,.92)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.53), new THREE.MeshBasicMaterial({ map: back })), 0, 7.3, HZ - 0.08).rotation.y = Math.PI;

  // ----- reading the letter -----
  let finished = false;
  function readLetter() {
    overlays.openReader({
      title: `A letter for ${config.nickname}`, text: config.birthdayLetter, typewriter: true,
      onDone: () => { finished = true; ctx.audio.sparkle(); },
      onClose: () => { if (finished) { ctx.markDone('letter'); ctx.toast(`The letter is yours to keep, ${config.nickname} 💌`, 4500); } }
    });
  }
  parch.userData.pick = readLetter; pickables.push(parch);
  zones.push({ id: 'desk', x: 0, z: deskZ + 3.6, r: 2.6, label: 'Open the letter 💌', run: readLetter });
  zones.push({ id: 'exit', x: 0, z: HZ - 3.4, r: 2.6, label: 'Back to the Great Hall', run: () => ctx.exitTo('hall', 'letter') });

  let hinted = false;
  return {
    id: 'letter', title: 'The Letter Room', group: g, height: H, ambient: 1.6,
    bounds: { x: [-HX + 1.8, HX - 1.8], z: [-HZ + 1.5, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 3.5, yaw: 0 }; },
    onEnter() { if (!hinted) { hinted = true; setTimeout(() => ctx.toast(`Your letter is waiting on the desk, ${config.nickname} 💌`, 5000), 1500); } },
    update(t) {
      flames.forEach((f, i) => { const s = 1 + 0.14 * Math.sin(t * 11 + i * 2) * Math.sin(t * 6.1 + i); f.scale.set(1.1 * s, 1.1 * s, 1); });
      lights.forEach((o, i) => { o.l.intensity = o.I * L * (0.95 + 0.05 * Math.sin(t * 7 + i * 3)); });
      lamps.forEach((l) => l.userData.flicker(t, 1.3));
      pGlow.material.opacity = 0.45 + 0.2 * Math.sin(t * 2.2);
    }
  };
}
