import * as THREE from 'three';
import { glowTexture, canvas, mulberry32 } from './utils.js';
import { createLantern } from './props.js';
import { parquetTexture, wallTexture, ceilingTexture, skyPanelTexture, makeDoorway, rugTexture, textTexture } from './mtex.js';

// The Memory Gallery: photos from config.photos hang on both walls.
const HX = 12, HZ = 30, H = 12;

// A pretty painted stand-in, used when a photo file is missing so nothing ever looks broken
function placeholderPhoto(i, caption, src) {
  const W = 800, Hh = 600, c = canvas(W, Hh), g = c.getContext('2d'), r = mulberry32(100 + i);
  const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#0b1a3d'); gr.addColorStop(0.6, '#3f6aa8'); gr.addColorStop(1, '#dbeaff');
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * Hh * 0.55, 1 + r() * 2, 1 + r() * 2); }
  g.fillStyle = '#eef5ff'; g.beginPath(); g.arc(150 + r() * 500, 110, 36, 0, 6.3); g.fill();
  [['#9db8dd', 380], ['#e9f2ff', 450]].forEach(([col, base]) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, Hh);
    for (let x = 0; x <= W; x += 80) g.lineTo(x, base + r() * 70 - 40);
    g.lineTo(W, Hh); g.fill();
  });
  g.fillStyle = 'rgba(8,16,40,.6)'; g.fillRect(0, 430, W, 170);
  g.fillStyle = '#f6e3a1'; g.textAlign = 'center'; g.font = 'italic 44px Georgia, serif'; g.fillText(caption || 'A beautiful memory', W / 2, 492);
  g.fillStyle = '#bfe1ff'; g.font = '26px Georgia, serif'; g.fillText(`(add your photo: ${src})`, W / 2, 544);
  return c;
}

export function createGallery(ctx) {
  const { config, overlays, store, env } = ctx, L = ctx.lum;
  const g = new THREE.Group(), colliders = [], zones = [], pickables = [], lamps = [], lights = [];
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const put = (m, x, y, z, p = g) => { m.position.set(x, y, z); p.add(m); return m; };
  const gold = std(0xd9b25a, { metalness: 0.8, roughness: 0.35, emissive: 0x6a4a10, emissiveIntensity: 0.35, envMap: env, envMapIntensity: 0.8 });
  const marble = std(0xdfe8f5, { roughness: 0.3, envMap: env, envMapIntensity: 0.5 });

  // ----- shell -----
  const floor = put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: parquetTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.45, envMap: env, envMapIntensity: 0.35 })), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  const rug = put(new THREE.Mesh(new THREE.PlaneGeometry(6.5, 52), new THREE.MeshStandardMaterial({ map: rugTexture(8), roughness: 0.95 })), 0, 0.03, 0);
  rug.rotation.x = -Math.PI / 2;
  const wall = (len, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H), new THREE.MeshStandardMaterial({ map: wallTexture(len, H, '#7f9fc9'), roughness: 0.9 }));
    m.rotation.y = ry; return put(m, x, H / 2, z);
  };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);
  const ceil = put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: ceilingTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.9 })), 0, H, 0);
  ceil.rotation.x = Math.PI / 2;
  [10, -12].forEach((z) => {                                           // two skylights showing the snowy night
    const s = put(new THREE.Mesh(new THREE.PlaneGeometry(7, 12), new THREE.MeshBasicMaterial({ map: skyPanelTexture(), color: new THREE.Color(1.3, 1.3, 1.5) })), 0, H - 0.03, z);
    s.rotation.x = Math.PI / 2;
  });

  // ----- lanterns (each carries one real light) -----
  [18, -2, -22].forEach((z, k) => {
    const lan = createLantern({ scale: 2.4 }); put(lan, 0, 9.2, z); lamps.push(lan);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, H - 9.9, 6), gold), 0, 9.9 + (H - 9.9) / 2, z);
    const pl = new THREE.PointLight(0xffd7a0, 230 * L, 42, 2); pl.position.set(0, 8.6, z); g.add(pl); lights.push(pl);
  });

  // ----- benches -----
  [10, -6].forEach((z) => {
    const b = new THREE.Group(); g.add(b); b.position.set(0, 0, z);
    put(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1), std(0x6b4a2e)), 0, 0.55, 0, b);
    put(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 0.8), std(0x8fc3ee, { roughness: 0.9 })), 0, 0.68, 0, b);
    [-1.4, 1.4].forEach((x) => put(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.55, 0.9), std(0x4a321c)), x, 0.27, 0, b));
    colliders.push({ x: 0, z, r: 1.6 });
  });

  // ----- the framed photos -----
  const photos = (config.photos || []).slice(0, 12);
  const items = photos.map((p, i) => ({ src: p.src, caption: p.caption || '', fallback: () => placeholderPhoto(i, p.caption, p.src).toDataURL('image/jpeg', 0.85) }));
  const loader = new THREE.TextureLoader();
  const fit = (aspect) => { let w = 3.6, h = w / aspect; if (h > 2.7) { h = 2.7; w = h * aspect; } return [w, h]; };
  const viewed = new Set((store.state.scores && store.state.scores.galleryViewed) || []);

  photos.forEach((p, i) => {
    const side = i % 2 === 0 ? -1 : 1, row = Math.floor(i / 2), z = 20 - row * 8;
    const fg = new THREE.Group(); fg.position.set(side * (HX - 0.06), 4.9, z); fg.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(fg);
    const outer = put(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.16), gold), 0, 0, 0.08, fg);
    const matte = put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), std(0xf3ecdc, { roughness: 0.9 })), 0, 0, 0.165, fg);
    const pic = put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x15213f })), 0, 0, 0.175, fg);
    const layout = (w, h) => { outer.scale.set(w + 0.7, h + 0.7, 1); matte.scale.set(w + 0.3, h + 0.3, 1); pic.scale.set(w, h, 1); };
    layout(...fit(4 / 3));
    loader.load(p.src, (tx) => {
      tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
      pic.material.map = tx; pic.material.color.set(0xffffff); pic.material.needsUpdate = true;
      layout(...fit(tx.image.width / tx.image.height));
    }, undefined, () => {
      const t = new THREE.CanvasTexture(placeholderPhoto(i, p.caption, p.src)); t.colorSpace = THREE.SRGBColorSpace;
      pic.material.map = t; pic.material.color.set(0xffffff); pic.material.needsUpdate = true;
    });
    // little brass picture light + caption plate
    put(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.18), gold), 0, 1.95, 0.3, fg);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 }));
    gl.scale.set(4.2, 2.2, 1); gl.position.set(0, 1.6, 0.5); fg.add(gl);
    let cap = p.caption || ''; if (cap.length > 40) cap = cap.slice(0, 39) + '…';
    const ct = textTexture([{ t: cap, f: 'italic 600 40px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.52 }], 768, 96, { bg: 'rgba(14,26,58,.92)', border: true });
    put(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.43), new THREE.MeshBasicMaterial({ map: ct })), 0, -2.25, 0.12, fg);
    fg.userData.pick = () => openPhoto(i);
    pickables.push(fg);
  });

  function openPhoto(i) {
    overlays.openPhoto(items, i, {
      onView: (k) => { viewed.add(k); store.state.scores.galleryViewed = [...viewed]; store.save(); },
      onClose: () => {
        if (viewed.size >= items.length) ctx.markDone('gallery');
        else ctx.toast(`${viewed.size} of ${items.length} memories seen. Keep exploring, ${config.nickname} ✨`, 3500);
      }
    });
  }

  // ----- the favourite-memory book on its pedestal -----
  const mem = config.favouriteMemory || {};
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.2, 24), marble), 0, 0.6, -23);
  put(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.15, 24), gold), 0, 0.08, -23);
  const book = new THREE.Group(); book.position.set(0, 1.3, -23); g.add(book);
  const page = (s) => {
    const pg = new THREE.Group(); pg.rotation.z = s * 0.22; book.add(pg);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.95), new THREE.MeshStandardMaterial({ color: 0xf3e6c4, roughness: 0.9, emissive: 0x806030, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.x = s * 0.65; pg.add(m);
  };
  page(-1); page(1);
  const bookGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe0a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
  bookGlow.scale.set(3.2, 3.2, 1); bookGlow.position.y = 0.5; book.add(bookGlow);
  colliders.push({ x: 0, z: -23, r: 1.5 });
  const readStory = () => overlays.openReader({ title: mem.title || 'My favourite memory of us', text: mem.story || '(Write your favourite memory in config.js)', typewriter: true });
  book.userData.pick = readStory; pickables.push(book);
  const sign = textTexture([{ t: mem.title || 'Our favourite memory', f: 'italic 600 44px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.5 }], 768, 96, { bg: 'rgba(14,26,58,.92)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(4, 0.5), new THREE.MeshBasicMaterial({ map: sign })), 0, 3.4, -HZ + 0.08);
  zones.push({ id: 'story', x: 0, z: -19.8, r: 3.2, label: `Read: ${mem.title || 'Our favourite memory'}`, run: readStory });

  // ----- way back -----
  const dw = makeDoorway(3.8, marble, gold); dw.position.set(0, 0, HZ - 0.06); dw.rotation.y = Math.PI; g.add(dw);
  const back = textTexture([{ t: 'Back to the Great Hall', f: 'italic 600 44px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.5 }], 768, 96, { bg: 'rgba(14,26,58,.92)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.58), new THREE.MeshBasicMaterial({ map: back })), 0, 8.4, HZ - 0.08).rotation.y = Math.PI;
  zones.push({ id: 'exit', x: 0, z: HZ - 3.8, r: 3.0, label: 'Back to the Great Hall', run: () => ctx.exitTo('hall', 'gallery') });

  let hinted = false;
  return {
    id: 'gallery', title: 'The Memory Gallery', group: g, height: H, ambient: 1.7,
    bounds: { x: [-HX + 1.4, HX - 1.4], z: [-HZ + 1.5, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 23, yaw: 0 }; },
    onEnter() {
      if (!photos.length) ctx.markDone('gallery');
      if (!hinted) { hinted = true; setTimeout(() => ctx.toast(config.museum?.galleryHint ?? 'Tap or click any frame to look closer ✨', 5000), 1500); }
    },
    update(t) {
      lamps.forEach((l, i) => l.userData.flicker(t, i * 2.1));
      bookGlow.material.opacity = 0.45 + 0.2 * Math.sin(t * 2);
      book.position.y = 1.3 + Math.sin(t * 1.4) * 0.04;
    }
  };
}
