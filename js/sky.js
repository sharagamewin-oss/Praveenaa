import * as THREE from 'three';

// Direction of the moon in the sky (behind the castle, slightly to the left)
export const MOON_DIR = new THREE.Vector3(-0.32, 0.40, -0.86).normalize();

// A procedural night sky: twinkling stars, Milky Way band, a big moon, faint aurora.
export function createSky(horizonColor) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uTime: { value: 0 },
      uMoon: { value: MOON_DIR.clone() },
      uHorizon: { value: horizonColor.clone() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uMoon; uniform vec3 uHorizon; varying vec3 vDir;
      float h31(vec3 p){ p = fract(p*0.3183099 + vec3(0.1,0.2,0.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){
        vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x), f.y),
                   mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x), f.y), f.z);
      }
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        vec3 zenith = uHorizon*0.08 + vec3(0.0,0.003,0.02);
        vec3 col = mix(uHorizon, zenith, pow(y, 0.45));
        float vis = smoothstep(0.02, 0.25, d.y);

        // stars (cells on a sphere, each with a random twinkle)
        vec3 p = d*160.0; vec3 ip = floor(p); vec3 fp = fract(p);
        float rnd = h31(ip);
        vec3 off = vec3(h31(ip+7.1), h31(ip+13.3), h31(ip+21.7))*0.6 + 0.2;
        float dd = length(fp - off);
        float star = smoothstep(0.25, 0.0, dd) * step(0.97, rnd);
        float tw = 0.55 + 0.45*sin(uTime*(1.0+rnd*4.0) + rnd*100.0);
        float bright = mix(1.2, 4.5, fract(rnd*37.0));
        col += vec3(0.75,0.88,1.0) * star * tw * bright * vis;

        // Milky Way band
        vec3 bn = normalize(vec3(0.35,0.55,-0.75));
        float band = exp(-pow(dot(d,bn)*5.0, 2.0)) * (0.4 + 0.6*n3(d*9.0)) * 0.14;
        col += vec3(0.5,0.62,0.95) * band * vis;

        // the big moon
        float md = dot(d, uMoon);
        float disc = smoothstep(0.99870, 0.99882, md);
        float maria = n3(d*55.0)*0.55 + n3(d*140.0)*0.3;
        vec3 moonCol = mix(vec3(0.78,0.85,0.97), vec3(0.42,0.5,0.64), maria*0.9) * 2.4;
        col = mix(col, moonCol, disc);
        float m = max(md, 0.0);
        col += vec3(0.5,0.65,1.0) * (pow(m,400.0)*0.7 + pow(m,45.0)*0.14 + pow(m,8.0)*0.035);

        // faint northern lights (over the castle side)
        float north = smoothstep(-0.2, 0.7, -d.z);
        float ay = smoothstep(0.08, 0.3, d.y) * smoothstep(0.75, 0.35, d.y);
        float wave = sin(d.x*7.0 + n3(vec3(d.x*3.0, d.y*5.0, uTime*0.05))*4.0 + uTime*0.12);
        float curtain = smoothstep(0.2, 1.0, wave*0.5+0.5);
        float rays = 0.6 + 0.4*n3(vec3(d.x*40.0, d.y*2.0, uTime*0.2));
        vec3 acol = mix(vec3(0.15,0.9,0.7), vec3(0.35,0.55,1.0), smoothstep(0.1,0.6,d.y));
        col += acol * curtain * rays * ay * north * 0.16;

        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;   // drawn first, behind everything
  return {
    mesh,
    update(t, camPos) { mat.uniforms.uTime.value = t; mesh.position.copy(camPos); }
  };
}
