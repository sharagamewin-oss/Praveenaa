import * as THREE from 'three';
import { glowTexture, canvas } from './utils.js';
import { createLantern } from './props.js';
import { parquetTexture, wallTexture, ceilingTexture, skyPanelTexture, makeDoorway, rugTexture, textTexture } from './mtex.js';

// The Adventure Game Room: three glowing stations (stars, treasure hunt, quiz) and a scoreboard.
const HX = 13, HZ = 13, H = 10;

export function createGamesRoom(ctx) {
  const { config, overlays, store, env } = ctx, L = ctx.lum, nick = config.nickname;
  const g = new THREE.Group(), colliders = [], zones = [], pickables = [], lights = [], spinners = [], lamps = [];
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const put = (m, x, y, z, p = g) => { m.position.set(x, y, z); p.add(m); return m; };
  const gold = std(0xd9b25a, { metalness: 0.8, roughness: 0.35, emissive: 0x6a4a10, emissiveIntensity: 0.4, envMap: env, envMapIntensity: 0.8 });
  const marble = std(0xdfe8f5, { roughness: 0.3, envMap: env, envMapIntensity: 0.5 });
  const glowMat = (color, op = 0.6) => new THREE.SpriteMaterial({ map: glowTexture(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op });

  // ----- shell -----
  const floor = put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: parquetTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.45, envMap: env, envMapIntensity: 0.3 })), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  const rug = put(new THREE.Mesh(new THREE.PlaneGeometry(8, 16), new THREE.MeshStandardMaterial({ map: rugTexture(2), roughness: 0.95 })), 0, 0.03, -1);
  rug.rotation.x = -Math.PI / 2;
  const wall = (len, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H), new THREE.MeshStandardMaterial({ map: wallTexture(len, H, '#7390bd'), roughness: 0.9 })); m.rotation.y = ry; return put(m, x, H / 2, z); };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);
  const ceil = put(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: ceilingTexture(HX * 2 / 8, HZ * 2 / 8), roughness: 0.9 })), 0, H, 0);
  ceil.rotation.x = Math.PI / 2;
  put(new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: skyPanelTexture(), color: new THREE.Color(1.3, 1.3, 1.5) })), 0, H - 0.03, -2).rotation.x = Math.PI / 2;

  // ----- lights -----
  [[-7, 6, -4], [0, 7, -3], [7, 6, -4], [0, 6, 7]].forEach(([x, y, z]) => {
    const l = new THREE.PointLight(0xffd7a0, 130 * L, 28, 2); l.position.set(x, y, z); g.add(l); lights.push(l);
  });
  [-7, 7].forEach((x) => { const lan = createLantern({ scale: 2.2 }); put(lan, x, 7.2, 4); lamps.push(lan); put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, H - 7.8, 6), gold), x, 7.8 + (H - 7.8) / 2, 4); });

  // ----- scoreboard (left wall) -----
  const bc = canvas(1024, 576), bg = bc.getContext('2d'), boardTex = new THREE.CanvasTexture(bc); boardTex.colorSpace = THREE.SRGBColorSpace;
  put(new THREE.Mesh(new THREE.PlaneGeometry(7, 3.94), new THREE.MeshBasicMaterial({ map: boardTex })), -HX + 0.06, 5.2, 0).rotation.y = Math.PI / 2;
  const scores = () => (store.state.scores = store.state.scores || {});
  const played = () => (scores().gamesPlayed = scores().gamesPlayed || {});
  function refreshBoard() {
    const s = scores(), p = played();
    bg.fillStyle = '#0e1c40'; bg.fillRect(0, 0, 1024, 576);
    bg.strokeStyle = '#d9b25a'; bg.lineWidth = 8; bg.strokeRect(8, 8, 1008, 560); bg.strokeStyle = 'rgba(217,178,90,.4)'; bg.lineWidth = 3; bg.strokeRect(22, 22, 980, 532);
    bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillStyle = '#bfe1ff'; bg.font = '400 46px "Cinzel Decorative", Georgia, serif'; bg.fillText('Adventure Scores', 512, 90);
    const rows = [['⭐ Golden Stars', s.stars ? `${s.stars} pts` : '—', p.stars], ['🗝️ Treasure Hunt', s.huntDone ? 'All found!' : '—', p.hunt], [`🏆 ${nick} Quiz`, s.quizBest !== undefined ? `${s.quizBest} / ${s.quizMax}` : '—', p.quiz]];
    rows.forEach(([name, val, ok], k) => {
      const y = 215 + k * 110; bg.textAlign = 'left'; bg.fillStyle = ok ? '#f6e3a1' : '#f6fbff'; bg.font = '600 46px "Cormorant Garamond", Georgia, serif'; bg.fillText(name, 80, y);
      bg.textAlign = 'right'; bg.fillText(val + (ok ? '  ✓' : ''), 944, y);
    });
    boardTex.needsUpdate = true;
  }

  // ----- the game launcher (also tells the museum that a game window is open, so walking is paused) -----
  let gameOpen = false;
  if (!overlays.__gamePatch) { const orig = overlays.isOpen; overlays.isOpen = () => orig() || gameOpen; overlays.__gamePatch = true; }
  function note(id) {
    played()[id] = true; store.save(); refreshBoard();
    if (['stars', 'hunt', 'quiz'].every((k) => played()[k])) ctx.markDone('games');
  }
  async function play(id) {
    if (gameOpen) return; gameOpen = true;
    const opts = {
      onClose: () => { gameOpen = false; refreshBoard(); },
      onResult: (r) => {
        const s = scores();
        if (id === 'stars') s.stars = Math.max(s.stars || 0, r.score);
        if (id === 'hunt') s.huntDone = true;
        if (id === 'quiz') { s.quizBest = Math.max(s.quizBest || 0, r.score); s.quizMax = r.max; }
        note(id);
      }
    };
    try {
      if (id === 'stars') (await import('./stargame.js')).playStars(ctx, opts);
      else if (id === 'hunt') (await import('./hunt.js')).playHunt(ctx, opts);
      else (await import('./quiz.js')).playQuiz(ctx, opts);
    } catch (err) { console.error('Game failed to start:', err); gameOpen = false; ctx.toast('This game could not start. Please try again 💙', 4000); }
  }

  // ----- the three stations -----
  const qTex = (() => { const c = canvas(128); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '700 110px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 70); const t = new THREE.CanvasTexture(c); return t; })();
  function station(x, id, title, sub, label, icon) {
    const sg = new THREE.Group(); sg.position.set(x, 0, -8); g.add(sg);
    put(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 1.1, 28), marble), 0, 0.55, 0, sg);
    put(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.16, 28), gold), 0, 0.08, 0, sg);
    put(new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.06, 8, 40), gold), 0, 1.12, 0, sg).rotation.x = Math.PI / 2;
    icon.position.set(0, 2.9, 0); sg.add(icon);
    const gl = new THREE.Sprite(glowMat(0xbfe1ff, 0.55)); gl.scale.set(5, 5, 1); gl.position.set(0, 2.9, 0); sg.add(gl);
    spinners.push({ icon, gl, ph: x });
    icon.userData.pick = () => play(id); pickables.push(icon);
    colliders.push({ x, z: -8, r: 1.9 });
    const sign = textTexture([
      { t: title, f: '400 40px "Cinzel Decorative", Georgia, serif', c: '#bfe1ff', y: 0.36 },
      { t: sub, f: 'italic 600 40px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.74 }
    ], 1024, 190, { bg: 'rgba(12,26,60,.94)', border: true });
    put(new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.04), new THREE.MeshBasicMaterial({ map: sign })), x, 6.2, -HZ + 0.08);
    zones.push({ id: 'play-' + id, x, z: -4.2, r: 2.7, label, run: () => play(id) });
  }
  const starIcon = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), std(0xffd45e, { emissive: 0xffa930, emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.3 })); starIcon.scale.y = 1.4;
  const lens = new THREE.Group();
  lens.add(new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 10, 32), gold));
  lens.add(new THREE.Mesh(new THREE.CircleGeometry(0.66, 32), new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.45, emissive: 0x4a7ab8, emissiveIntensity: 0.8 })));
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.95, 10), gold); handle.position.set(0.75, -0.75, 0); handle.rotation.z = Math.PI / 4; lens.add(handle);
  const quizIcon = new THREE.Group();
  quizIcon.add(new THREE.Mesh(new THREE.SphereGeometry(0.85, 28, 20), std(0x9fd0ff, { emissive: 0x4a86d0, emissiveIntensity: 0.9, roughness: 0.15, transparent: true, opacity: 0.85 })));
  const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false })); q.scale.set(1.2, 1.2, 1); quizIcon.add(q);
  station(-7, 'stars', 'Catch the Golden Stars', '45 seconds of sparkle', 'Play: Catch the Golden Stars ⭐', starIcon);
  station(0, 'hunt', 'Hidden Treasure Hunt', 'Find all eight', 'Play: Hidden Treasure Hunt 🗝️', lens);
  station(7, 'quiz', `The ${nick} Quiz`, 'Win a reward chest', `Play: The ${nick} Quiz 🏆`, quizIcon);

  // ----- way back -----
  const dw = makeDoorway(3.8, marble, gold); dw.position.set(0, 0, HZ - 0.06); dw.rotation.y = Math.PI; g.add(dw);
  const back = textTexture([{ t: 'Back to the Great Hall', f: 'italic 600 44px "Cormorant Garamond", Georgia, serif', c: '#f6e3a1', y: 0.5 }], 768, 96, { bg: 'rgba(14,26,58,.92)', border: true });
  put(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.58), new THREE.MeshBasicMaterial({ map: back })), 0, 8.4, HZ - 0.08).rotation.y = Math.PI;
  zones.push({ id: 'exit', x: 0, z: HZ - 3.6, r: 2.8, label: 'Back to the Great Hall', run: () => ctx.exitTo('hall', 'games') });

  refreshBoard();
  let hinted = false;
  return {
    id: 'games', title: 'The Adventure Game Room', group: g, height: H, ambient: 1.7,
    bounds: { x: [-HX + 1.5, HX - 1.5], z: [-HZ + 1.8, HZ - 1.4] },
    colliders, zones, pickables,
    spawn() { return { x: 0, z: 8, yaw: 0 }; },
    onEnter() {
      refreshBoard();
      if (!hinted) { hinted = true; setTimeout(() => ctx.toast(`Three adventures await, ${nick}! Walk up to a glowing pedestal ✨`, 5500), 1500); }
    },
    update(t) {
      spinners.forEach((s) => { s.icon.rotation.y = t * 0.9 + s.ph; s.icon.position.y = 2.9 + Math.sin(t * 1.5 + s.ph) * 0.15; s.gl.material.opacity = 0.45 + 0.15 * Math.sin(t * 2 + s.ph); });
      lamps.forEach((l, i) => l.userData.flicker(t, i * 2));
    }
  };
}
