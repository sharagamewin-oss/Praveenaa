import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './utils.js';
import { boatProgress, CASTLE } from './path.js';

// The opening boat cinematic: black → title → night lake → castle → dock.
export function createCinematic({ config, world, engine, ui, audio, store, onEnterWorld }) {
  const cc = config.cinematic, T = cc.duration;
  const { camera, scene } = engine;
  const params = new URLSearchParams(location.search);

  let t = 0, playing = false, primed = false, docked = false, snap = true;
  const boatPos = new THREE.Vector3(), tan = new THREE.Vector3(), tan2 = new THREE.Vector3(), tmp = new THREE.Vector3();
  const ahead = new THREE.Vector3(), camTarget = new THREE.Vector3(), lookTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), stern = new THREE.Vector3(), prevStern = new THREE.Vector3();
  const castleLook = new THREE.Vector3(CASTLE.x, 60, CASTLE.z);
  let sternInit = false;

  function applyFrame(dt) {
    const p = clamp(t / T, 0, 1), u = boatProgress(p);

    // ---- our boat ----
    world.curve.getPointAt(u, boatPos); world.curve.getTangentAt(u, tan);
    const yaw = Math.atan2(-tan.x, -tan.z);
    const boat = world.boat;
    boat.position.set(boatPos.x, 0.25 + Math.sin(t * 1.1) * 0.03, boatPos.z);
    boat.rotation.set(Math.sin(t * 0.7 + 1) * 0.012, yaw, Math.sin(t * 0.9) * 0.02);

    // ---- the lantern boats ahead ----
    world.otherBoats.forEach((o, i) => {
      const uu = Math.min(u + o.d, o.max);
      world.curve.getPointAt(uu, tmp); world.curve.getTangentAt(uu, tan2);
      const lat = o.side * (o.lat + o.spread * smoothstep(0.55, 0.95, uu));
      o.group.position.set(tmp.x - tan2.z * lat, 0.22 + Math.sin(t + i * 2) * 0.03, tmp.z + tan2.x * lat);
      o.group.rotation.set(0, Math.atan2(-tan2.x, -tan2.z), Math.sin(t * 0.8 + i) * 0.02);
      o.group.userData.lanterns = o.group.userData.lanterns || o.group.userData.lanterns;
      o.group.userData.lanterns.forEach((l, k) => l.userData.flicker(t, i * 2 + k));
    });

    // ---- wake ripples behind the boat ----
    stern.set(0, 0, 2.2); boat.localToWorld(stern); stern.y = 0;
    const speed = sternInit && dt > 0 ? stern.distanceTo(prevStern) / dt : 0;
    prevStern.copy(stern); sternInit = true;
    world.wake.update(dt, stern, speed);

    // ---- cinematic camera (dolly from behind, rising, with handheld sway) ----
    const e = smoothstep(0, 1, p);
    const lx = lerp(2.4, 0.6, e) + Math.sin(t * 0.11) * 0.35;
    const ly = lerp(1.7, 3.0, smoothstep(0, 0.75, p)) + 1.0 * smoothstep(0.82, 1, p);
    const lz = lerp(8.5, 6.5, smoothstep(0, 0.7, p)) + 3.0 * smoothstep(0.82, 1, p);
    const s = Math.sin(yaw), c = Math.cos(yaw);
    camTarget.set(boat.position.x + lx * c + lz * s, boat.position.y + ly, boat.position.z - lx * s + lz * c);
    ahead.set(boat.position.x - s * 9, 2.6, boat.position.z - c * 9);
    const wl = smoothstep(0.05, 0.65, p) * 0.5 + smoothstep(0.75, 1, p) * 0.2;   // gradually look up at the castle
    lookTarget.copy(ahead).lerp(castleLook, wl);
    const k = snap ? 1 : 1 - Math.exp(-dt * 2.6);
    camPos.lerp(camTarget, k); camLook.lerp(lookTarget, k); snap = false;

    camera.position.set(camPos.x + Math.sin(t * 0.9) * 0.04 + Math.sin(t * 2.3) * 0.015, camPos.y + Math.sin(t * 1.3) * 0.03, camPos.z);
    camera.lookAt(camLook);
    camera.rotateZ(Math.sin(t * 0.5) * 0.01);
    const fov = lerp(55, 68, smoothstep(0.4, 1, p)) * (camera.aspect < 1 ? 1.15 : 1);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = Math.min(fov, 85); camera.updateProjectionMatrix(); }

    // ---- atmosphere events (all driven by time, so skipping always looks right) ----
    scene.fog.density = lerp(0.0028, 0.0017, smoothstep(0.1, 0.85, p));
    world.fireflies.setIntensity(smoothstep(0.25 * T, 0.5 * T, t));
    const b = 0.34 * T;                                                           // "a cold breath of mist"
    world.breath.material.opacity = smoothstep(b, b + 1.2, t) * (1 - smoothstep(b + 1.6, b + 4.5, t)) * 0.3;

    // ---- black screen, title, subtitles ----
    ui.setFade(1 - smoothstep(5, 9, t));
    ui.setTitle(smoothstep(0.6, 2.0, t) * (1 - smoothstep(4, 5, t)));
    const sub = cc.subtitles.find((x) => t >= x.t && t < x.t + x.d);
    ui.setSubtitle(sub ? sub.text : '');

    // ---- arrival at the dock ----
    if (playing && !docked && t >= T - 2.5) {
      docked = true; ui.showDock(); ui.showSkip(false);
      store.set('introSeen', true);
    }
    return boat.position;
  }

  return {
    /** put the camera in its first pose while the loader is still visible */
    prime() { primed = true; snap = true; t = 0; applyFrame(0); },
    start() {
      playing = true; snap = true; t = 0;
      const s = parseFloat(params.get('start'));                                  // ?start=40 jumps ahead (testing)
      if (!Number.isNaN(s)) t = clamp(s, 0, T);
      const seen = store.state.introSeen || params.get('skip') === '1';
      ui.showSkip(cc.skipVisibleFirstTime || seen);
      if (params.get('skip') === '1') t = T;
    },
    skip() { if (playing && !docked) { t = T; snap = true; } },
    /** called every frame; returns the boat position (moon light follows it) */
    update(dt) {
      if (!primed) return tmp.set(0, 0, 0);
      if (playing) t += dt;
      return applyFrame(dt);
    },
    enter() {
      if (!docked) return;
      audio.startMusic(); audio.chime();                                          // music starts on her click
      ui.hideDock(); ui.toast(cc.afterEnterText, 5000);
      if (onEnterWorld) onEnterWorld();
    }
  };
}
