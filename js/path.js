import * as THREE from 'three';
import { clamp } from './utils.js';

// Boat route across the lake (x, y, z). The boat ends beside the pier.
export const BOAT_PATH = [
  [0, 0, 70], [-5, 0, 12], [6, 0, -70], [-3, 0, -150], [5, 0, -215], [1.2, 0, -255], [0.6, 0, -267]
];
export const makeBoatCurve = () =>
  new THREE.CatmullRomCurve3(BOAT_PATH.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);

/** the boat starts quick and gently slows to the dock. x = time/duration (0..1) → u = distance fraction */
export const boatProgress = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 1.7);
/** inverse: at what second does the boat reach distance fraction u? */
export const timeForU = (u, T) => T * (1 - Math.pow(1 - clamp(u, 0, 1), 1 / 1.7));

export const DOCK = { x: 3.6, z: -277, length: 30 };
export const SHORE_Z = -292;
export const PLATEAU_Y = 32;
export const CASTLE = { x: 0, z: -500, scale: 0.8 };
