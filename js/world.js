import * as THREE from 'three';
import { createSky, MOON_DIR } from './sky.js';
import { createLake, createWake, createMist } from './lake.js';
import { createTerrain, createDock, createPathLights } from './scenery.js';
import { createCastle } from './castle.js';
import { createBoat, createFigure } from './boat.js';
import { createCharacter } from './character.js';
import { createDog } from './dog.js';
import { createSnow, createFireflies, createCandles } from './particles.js';
import { makeBoatCurve, CASTLE } from './path.js';
import { glowTexture, pause } from './utils.js';

/** Builds the whole world step by step (so the loading bar can move). */
export async function buildWorld({ engine, config, onStep }) {
  const { scene, camera } = engine;
  const T = config.cinematic.duration;
  const world = { curve: makeBoatCurve(), otherBoats: [] };
  const fogColor = new THREE.Color(0x1d3158);
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(fogColor, 0.0026);

  const steps = [
    ['Lighting the moon…', () => {
      scene.add(new THREE.HemisphereLight(0x6f93c9, 0x1b2a45, 1.1));
      const moon = new THREE.DirectionalLight(0xbcd0ff, 3.0);
      moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
      Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 140 });
      moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
      const fill = new THREE.DirectionalLight(0x6f8fc8, 0.8);          // cool fill so the boat isn't a silhouette
      scene.add(moon, moon.target, fill, fill.target);
      world.moon = moon; world.fill = fill;
    }],
    ['Painting the night sky…', () => { world.sky = createSky(fogColor); scene.add(world.sky.mesh); }],
    ['Filling the lake…', () => { world.lake = createLake(engine.getQuality()); scene.add(world.lake.mesh); world.wake = createWake(scene); world.mist = createMist(scene); }],
    ['Raising the cliffs…', () => { scene.add(createTerrain()); }],
    ['Building the castle…', () => {
      world.castle = createCastle();
      world.castle.position.set(CASTLE.x, 32, CASTLE.z); world.castle.scale.setScalar(CASTLE.scale);
      scene.add(world.castle);
    }],
    ['Lighting the lanterns…', () => {
      world.dock = createDock(); world.pathLights = createPathLights(); scene.add(world.dock, world.pathLights);
    }],
    ['Preparing the boat…', () => {
      const boat = createBoat();
      const girl = createCharacter(config); girl.position.set(0, 0.12, 0.62);
      const dog = createDog(config); dog.position.set(0, -0.32, -0.95);
      boat.add(girl, dog);
      boat.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(boat);
      Object.assign(world, { boat, girl, dog });
    }],
    ['Launching the other lanterns…', () => {
      const tints = [0xffffff, 0xd9c6b0, 0xc9b7a2, 0xe8dccb, 0xbfa88f, 0xf0e4d2];
      const ds = [0.045, 0.07, 0.1, 0.13, 0.17, 0.21];
      ds.forEach((d, i) => {
        const b = createBoat({ lights: false, tint: tints[i] });
        const fig = createFigure([0x26304f, 0x2f2a45, 0x1f3a4a][i % 3]); fig.position.set(0, 0.12, 0.62); b.add(fig);
        b.scale.setScalar(0.92); scene.add(b);
        world.otherBoats.push({ group: b, d, max: 0.9 + i * 0.012, side: i % 2 ? 1 : -1, lat: 5 + (i % 3) * 3, spread: 14 + i * 3 });
      });
    }],
    ['Gathering snow, candles and fireflies…', () => {
      world.snow = createSnow(); scene.add(world.snow.points);
      world.fireflies = createFireflies(world.curve); scene.add(world.fireflies.points);
      world.candles = createCandles(world.curve, T); scene.add(world.candles.group);
      // a faint "cold breath" cloud that sits in front of the camera
      world.breath = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xcfe2ff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
      world.breath.position.set(0, -0.5, -2.5); world.breath.scale.set(7, 5, 1); world.breath.renderOrder = 999;
      camera.add(world.breath);
    }]
  ];

  for (let i = 0; i < steps.length; i++) {
    await onStep(steps[i][0], i / steps.length);
    await pause();
    steps[i][1]();
  }

  // quality changes → shadows and particle density
  engine.onQualityChange((q, p) => {
    world.moon.castShadow = p.shadows;
    world.snow.setDensity(p.particles); world.fireflies.setDensity(p.particles); world.candles.setDensity(p.particles);
  });

  // everything that animates by itself (the cinematic moves boat & camera)
  const lamps = () => [...world.pathLights.userData.lanterns, ...world.dock.userData.lanterns];
  world.update = (t, dt, focus) => {
    world.sky.update(t, camera.position);
    world.lake.update(dt); world.mist.update(t, dt);
    world.snow.update(dt, camera.position, t); world.fireflies.update(t); world.candles.update(t);
    world.girl.userData.update(t); world.dog.userData.update(t);
    world.boat.userData.lanterns.forEach((l, i) => l.userData.flicker(t, i * 3.1));
    lamps().forEach((l, i) => l.userData.flicker(t, i * 1.7));
    world.moon.position.copy(focus).addScaledVector(MOON_DIR, 60); world.moon.target.position.copy(focus);
    world.fill.position.set(focus.x + 6, focus.y + 8, focus.z + 20); world.fill.target.position.copy(focus);
  };

  await onStep('Ready', 1);
  return world;
}
