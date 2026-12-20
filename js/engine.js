import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

const VignetteShader = {
  uniforms: { tDiffuse: { value: null }, uStrength: { value: 0.55 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uStrength; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float d = length(vUv - 0.5);
      float vig = 1.0 - uStrength * smoothstep(0.3, 0.8, d);
      gl_FragColor = vec4(c.rgb * vig, c.a);
    }`
};

// Quality presets: "high" for laptops, "low" for phones
const PRESETS = {
  high: { maxPR: 2,    bloom: 0.65, shadows: true,  msaa: 4, particles: 1 },
  low:  { maxPR: 1.25, bloom: 0.45, shadows: false, msaa: 0, particles: 0.45 }
};

export function createEngine(canvas, initialQuality = 'high') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;   // cinematic filmic look
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;      // soft shadows

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 4000);
  scene.add(camera);

  let quality = initialQuality;
  let pr = Math.min(window.devicePixelRatio || 1, PRESETS[quality].maxPR);
  const listeners = [];

  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: PRESETS[quality].msaa });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), PRESETS[quality].bloom, 0.7, 0.85); // glow for candles & windows
  composer.addPass(bloom);
  composer.addPass(new ShaderPass(VignetteShader));      // gentle vignette
  composer.addPass(new OutputPass());                    // tone mapping + sRGB

  function applySize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
  }
  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applySize();
  }
  function setSamples(n) {
    try {
      [composer.renderTarget1, composer.renderTarget2].forEach((t) => { if (t.samples !== n) { t.samples = n; t.dispose(); } });
    } catch (e) { console.warn('MSAA change failed', e); }
  }
  function setQuality(q) {
    if (!PRESETS[q]) return;
    quality = q;
    const p = PRESETS[q];
    pr = Math.min(window.devicePixelRatio || 1, p.maxPR);
    bloom.strength = p.bloom;
    setSamples(p.msaa);
    resize();
    listeners.forEach((fn) => fn(q, p));
  }
  function onQualityChange(fn) { listeners.push(fn); fn(quality, PRESETS[quality]); }

  // ---- adaptive pixel ratio: lowers resolution automatically if the phone struggles ----
  let acc = 0, frames = 0, cooldown = 6;
  function render(dt) {
    composer.render(dt);
    frames++; acc += dt;
    if (acc >= 1.5) {
      const fps = frames / acc; acc = 0; frames = 0; cooldown -= 1.5;
      if (fps < 36 && cooldown <= 0) {
        cooldown = 4;
        if (pr > 0.8) { pr = Math.max(0.75, pr - 0.25); applySize(); }
        else if (quality === 'high') setQuality('low');
      }
    }
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    const err = document.getElementById('webgl-error');
    if (err) { err.classList.remove('hidden'); err.querySelector('h2').textContent = 'The magic paused 🌙'; err.querySelector('p').textContent = 'Graphics were interrupted. Please reload the page.'; }
  });
  window.addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, composer, render, resize, setQuality, onQualityChange, getQuality: () => quality, presets: PRESETS };
}
