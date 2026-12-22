import * as THREE from 'three';
import { glowTexture } from './utils.js';
import { createDog } from './dog.js';
import { marbleTexture, wallTexture, ceilingTexture, windowTexture, makeDoorway, plaque, rugTexture, textTexture } from './mtex.js';

// The Great Hall: a royal marble hall with seven doors. Coordinates are local (hall centre = 0,0).
const HX = 22, HZ = 32, H = 20;
// door slots: 3 on the left wall, 3 on the right wall, 1 grand door at the far end
const SLOTS = [[-HX + 0.06, 18, Math.PI / 2], [-HX + 0.06, 0, Math.PI / 2], [-HX + 0.06, -18, Math.PI / 2],
               [HX - 0.06, 18, -Math.PI / 2], [HX - 0.06, 0, -Math.PI / 2], [HX - 0.06, -18, -Math.PI / 2], [0, -HZ + 0.06, 0]];

export function createHall(ctx) {
  const { config, rooms, env } = ctx, L = ctx.lum;
  const g = new THREE.Group(), colliders = [], zones = [], doors = {}, plaques = {}, flames = [], lights = [];
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const place = (obj, x, y, z, parent = g) => { obj.position.set(x, y, z); parent.add(obj); return obj; };
  const gold = std(0xd9b25a, { metalness: 0.8, roughness: 0.35, emissive: 0x6a4a10, emissiveIntensity: 0.35, envMap: env, envMapIntensity: 0.8 });
  const marble = std(0xcdd8ea, { roughness: 0.25, metalness: 0.05, envMap: env, envMapIntensity: 0.6 });

  // ----- floor, carpet, walls, ceiling -----
  const floor = place(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2),
    new THREE.MeshStandardMaterial({ map: marbleTexture(HX * 2 / 8, HZ * 2 / 8), color: 0xb4c0d4, roughness: 0.2, metalness: 0.05, envMap: env, envMapIntensity: 0.6 })), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  const rug = place(new THREE.Mesh(new THREE.PlaneGeometry(7.5, 60), new THREE.MeshStandardMaterial({ map: rugTexture(8), roughness: 0.95 })), 0, 0.03, 0);
  rug.rotation.x = -Math.PI / 2;
  const wall = (len, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H), new THREE.MeshStandardMaterial({ map: wallTexture(len, H), roughness: 0.9 }));
    m.rotation.y = ry; return place(m, x, H / 2, z);
  };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);
  const ceil = place(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: ceilingTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.9 })), 0, H, 0);
  ceil.rotation.x = Math.PI / 2;
  const trim = (x, z, w, d) => place(new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), gold), x, H - 0.3, z);
  trim(0, -HZ + 0.2, HX * 2, 0.4); trim(0, HZ - 0.2, HX * 2, 0.4); trim(-HX + 0.2, 0, 0.4, HZ * 2); trim(HX - 0.2, 0, 0.4, HZ * 2);
  [-27, -9, 9, 27].forEach((z) => place(new THREE.Mesh(new THREE.BoxGeometry(HX * 2, 0.9, 1.1), std(0xdfe8f5, { roughness: 0.7 })), 0, H - 0.45, z));

  // ----- marble columns with gold capitals -----
  const column = (x, z) => {
    place(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 2.3), marble), x, 0.25, z);
    place(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 18.2, 20), marble), x, 9.6, z);
    place(new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.3, 2.5), gold), x, 19.35, z);
    place(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 24), gold), x, 1.0, z).rotation.x = Math.PI / 2;
    colliders.push({ x, z, r: 1.2 });
  };
  [-27, -9, 9, 27].forEach((z) => [-14, 14].forEach((x) => column(x, z)));

  // ----- tall snowy-night windows between the doors -----
  const win = (x, z, ry, seed) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 8.8), new THREE.MeshBasicMaterial({ map: windowTexture(seed), transparent: true, alphaTest: 0.5, color: new THREE.Color(1.5, 1.5, 1.7) }));
    m.rotation.y = ry; place(m, x, 9.0, z);
  };
  [-27, -9, 9, 27].forEach((z, i) => { win(-HX + 0.04, z, Math.PI / 2, i + 1); win(HX - 0.04, z, -Math.PI / 2, i + 5); });
  [-12, 12].forEach((x, i) => { win(x, -HZ + 0.04, 0, i + 9); win(x, HZ - 0.04, Math.PI, i + 11); });

  // ----- the seven doors + name plates -----
  rooms.forEach((r, i) => {
    if (!SLOTS[i]) return;
    const [x, z, ry] = SLOTS[i], big = i === 6, w = big ? 6.4 : 4.4, h = w * 2;
    const dw = makeDoorway(w, marble, gold); dw.position.set(x, 0, z); dw.rotation.y = ry; g.add(dw);
    const pl = plaque(i + 1, r.name); plaques[r.id] = pl;
    const pw = big ? 7.6 : 5.0;
    place(new THREE.Mesh(new THREE.PlaneGeometry(pw, pw / 4), new THREE.MeshBasicMaterial({ map: pl.texture, transparent: true })), 0, h + (big ? 1.3 : 0.95), 0.2, dw);
    doors[r.id] = { x, z, ry, big };
    const d = big ? 5.8 : 4.4;
    zones.push({
      id: 'door-' + r.id, x: x + Math.sin(ry) * d, z: z + Math.cos(ry) * d, r: 3.0,
      label: ctx.hasRoom(r.id) ? `Enter: ${r.name}` : `${r.name} (opens soon)`,
      run: () => ctx.openRoom(r.id)
    });
  });

  // the entrance back to the snowy courtyard (south wall)
  { const dw = makeDoorway(6.4, marble, gold); dw.position.set(0, 0, HZ - 0.06); dw.rotation.y = Math.PI; g.add(dw);
    const pl = plaque('↩', 'The snowy courtyard'); pl.draw('open');
    place(new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: pl.texture, transparent: true })), 0, 14.1, 0.2, dw);
    zones.push({ id: 'exit', x: 0, z: HZ - 5.8, r: 3.2, label: 'Return to the snowy courtyard', run: () => ctx.leave() }); }

  // ----- welcome banner over the grand door -----
  const banner = textTexture([
    { t: 'THE MAGICAL BIRTHDAY MUSEUM', f: '400 46px "Cinzel Decorative", Georgia, serif', c: '#bfe1ff', y: 0.3 },
    { t: `Welcome, Princess ${config.nickname}`, f: 'italic 600 72px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.7 }
  ], 1024, 200, { bg: 'rgba(10,22,52,.92)', border: true });
  place(new THREE.Mesh(new THREE.PlaneGeometry(16, 3.1), new THREE.MeshBasicMaterial({ map: banner, transparent: true })), 0, 17.4, -HZ + 0.08);

  // ----- marble dog statues by the entrance (for a dog lover) -----
  const stoneCfg = { dog: { color: 0xdfe8f5, bellyColor: 0xcdd8ea, earColor: 0xc3d1e6, scarfColor: 0xd9b25a } };
  [-9, 9].forEach((x) => {
    place(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.8), marble), x, 0.6, 25);
    const s = createDog(stoneCfg); s.scale.setScalar(1.7); s.rotation.y = x < 0 ? -0.5 : 0.5; place(s, x, 1.2, 25);
    colliders.push({ x, z: 25, r: 1.3 });
  });

  // ----- three candle chandeliers (each carries one real light) -----
  const flameMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc56e, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const wax = std(0xf4ecd8), crystal = new THREE.MeshStandardMaterial({ color: 0xcfe9ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.8, emissive: 0x5a86b8, emissiveIntensity: 0.6 });
  [18, 0, -18].forEach((z) => {
    const c = new THREE.Group(); c.position.set(0, 14.2, z); g.add(c);
    place(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, H - 14.2, 6), gold), 0, (H - 14.2) / 2, 0, c);
    place(new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 8, 40), gold), 0, 0, 0, c).rotation.x = Math.PI / 2;
    place(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.09, 8, 32), gold), 0, 0.5, 0, c).rotation.x = Math.PI / 2;
    place(new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), gold), 0, -0.2, 0, c);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, cx = Math.cos(a) * 2.1, cz = Math.sin(a) * 2.1;
      place(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.45, 8), wax), cx, 0.3, cz, c);
      const f = new THREE.Sprite(flameMat); f.scale.set(1, 1, 1); f.position.set(cx, 0.78, cz); c.add(f); flames.push(f);
      if (i % 2 === 0) place(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), crystal), cx * 0.9, -0.55, cz * 0.9, c).scale.y = 1.8;
    }
    const pl = new THREE.PointLight(0xffd7a0, 300 * L, 55, 2); pl.position.set(0, -1.2, 0); c.add(pl); lights.push(pl);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffd9a0, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; place(pool, 0, 0.06, z);          // a warm pool of light on the marble
  });

  // ----- room state (plates show ✓ when done) -----
  const stateOf = (r) => (ctx.isDone(r.id) ? 'done' : ctx.hasRoom(r.id) ? 'open' : 'soon');
  const refresh = () => rooms.forEach((r) => plaques[r.id] && plaques[r.id].draw(stateOf(r)));
  refresh();

  return {
    id: 'hall', title: 'The Great Hall', group: g, height: H, ambient: 1.8,
    bounds: { x: [-HX + 1.4, HX - 1.4], z: [-HZ + 1.4, HZ - 1.4] },
    colliders, zones, pickables: [], refresh,
    spawn(from) {
      const d = doors[from];
      if (d) { const k = d.big ? 9.2 : 8; return { x: d.x + Math.sin(d.ry) * k, z: d.z + Math.cos(d.ry) * k, yaw: d.ry + Math.PI }; }
      return { x: 0, z: 21, yaw: 0 };                                  // arriving from the courtyard
    },
    onEnter() { refresh(); },
    update(t) {
      flames.forEach((f, i) => { const s = 0.9 + 0.15 * Math.sin(t * 10 + i * 1.7) * Math.sin(t * 6.3 + i); f.scale.set(s, s, 1); });
      lights.forEach((l, k) => { l.intensity = 300 * L * (0.96 + 0.04 * Math.sin(t * 3 + k * 2)); });
    }
  };
}
