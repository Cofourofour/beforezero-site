// Before Zero: the visitor flies the Drifter from world to world by scrolling. Loaded only after the first touch, scroll or mouse move.
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt.js';
import { makeWorlds, WORLDS } from './worlds.js';

const $ = (q) => document.querySelector(q), V = (x, y, z) => new THREE.Vector3(x, y, z), C = (x) => new THREE.Color(x);
const phone = Math.min(screen.width, screen.height) < 700, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep, part = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const canvas = $('#view'), fly = $('#fly'), secs = [...fly.querySelectorAll('section')];

// What the visitor sees at each stop, in front of the camera: ship (place, turn), sun, colour of space. Right-hand side on a wide screen, upper half on a phone.
const STOPS = [
  { s: V(9, -2.0, -38), r: [.10, 2.62, .22], sun: V(-.55, .55, .75), sky: '#1a2a6a' },
  { s: V(7, -6.2, -44), r: [.02, 2.60, -.10], sun: V(.30, .62, .72), sky: '#123a3a', p: V(74, 6, -215) },
  { s: V(9, 2.5, -48), r: [.06, 3.66, .22], sun: V(-.25, -.30, -.92), sky: '#0b2f4a', p: V(36, -112, -176) },
  { s: V(7, -6.0, -42), r: [.10, 2.52, -.24], sun: V(-.15, .88, -.12), sky: '#2c1452', p: V(84, 2, -214) },
  { s: V(4, -4.5, -50), r: [-.02, 2.75, .05], sun: V(-.50, .55, .66), sky: '#2a3350', p: V(66, -84, -262) },
  { s: V(3, -1.0, -44), r: [.05, 3.62, .20], sun: V(.86, .42, .10), sky: '#33200f', p: V(66, -106, -196) },
  { s: V(8, -6.2, -44), r: [.08, 2.55, -.18], sun: V(-.45, .55, .55), sky: '#3c0d0a', p: V(82, 2, -218) },
  { s: V(0, -1.5, -60), r: [.0, 3.14159, 0], sun: V(0, .2, -1), sky: '#3a1020' },
];
// on a phone: how high each world hangs
const TALL = [62, 18, 62, 8, 14, 62];
const END = STOPS.length - 1;

export async function start({ bar, onready }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .5, 9000), SUN = V(0, 1, 0), space = new THREE.Group(); scene.add(space);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---- deep space: clouds of gas (one picture on the inside of a ball), stars with depth, the galaxy of the film
  const gas = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { a: { value: C('#1a2a6a') }, dim: { value: 1 }, k: { value: 1 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a;uniform float dim,k;float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fb(vec3 p){float s=0.,g=.5;for(int i=0;i<5;i++){s+=g*n(p);g*=.5;p=p*2.05+5.3;}return s;}
    void main(){vec3 v=normalize(d);vec3 w=v*2.2+vec3(fb(v*2.+3.),fb(v*2.+8.),fb(v*2.+1.))*1.5;float f=smoothstep(.42,.86,fb(w)),g=smoothstep(.45,.80,fb(w*1.7+9.));vec3 c=a*(.045+.60*f*f)+a.brg*.30*g*f;c*=1.-.75*smoothstep(.50,.72,fb(w*2.6+2.))*f;
      gl_FragColor=vec4(c*dim*k+(h(v*911.)-.5)/300.,1.);
      #include <colorspace_fragment>
    }` });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 24), gas); ball.renderOrder = -10; space.add(ball);
  const env = (() => { const s = new THREE.Scene(), m = gas.clone(); m.uniforms.k.value = 9; m.uniforms.a.value = C('#39456e'); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), m)); const lamp = (x, y, z, r, c, k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) })); b.position.set(x, y, z); s.add(b); }; lamp(-20, 26, 16, 9, '#fff1dc', 9); lamp(30, -4, -14, 12, '#6f8fd0', 1.6); lamp(0, -36, 6, 14, '#3a2a30', 1.4); const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t; })();
  scene.environment = env;
  const starMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 800 }, c: { value: 0 }, mid: { value: V(0, 0, -1) } },
    vertexShader: 'attribute vec2 k;attribute vec3 tint;varying vec3 q;uniform float h,c;uniform vec3 mid;void main(){vec3 d=normalize(mix(normalize(position),mid,c*(.55+.45*k.y)*step(.0001,c)));vec4 v=modelViewMatrix*vec4(d*3000.,1.);q=tint*(.35+k.x)*(1.+c*1.5);gl_PointSize=max(1.,h*.0019*(.55+k.x*1.5));gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying vec3 q;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(q*pow(max(1.-d,0.),1.6),1.);\n#include <colorspace_fragment>\n}' });
  { const N = phone ? 2600 : 5200, p = new Float32Array(N * 3), k = new Float32Array(N * 2), t = new Float32Array(N * 3), T = ['#ffffff', '#cfe0ff', '#ffe3c2', '#ffc9a8', '#b9ceff'].map(C); for (let i = 0; i < N; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z); p.set([r * Math.cos(a), z, r * Math.sin(a)], i * 3); k.set([Math.pow(rnd(), 7) * 1.9, rnd()], i * 2); const c = T[Math.floor(rnd() * 5)]; t.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2)); g.setAttribute('tint', new THREE.BufferAttribute(t, 3)); const m = new THREE.Points(g, starMat); m.frustumCulled = false; m.renderOrder = -8; space.add(m); }
  // dust that rushes past: short lines along the way of flight, longer when faster
  const rush = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { go: { value: 0 }, v: { value: 0 }, tint: { value: C('#cfe0ff') } },
    vertexShader: 'attribute float e;varying float a;uniform float go,v;void main(){vec3 p=position;float z=mod(p.z+go,620.);float y=z-e*(.6+v*58.);a=(1.-e*.92)*smoothstep(0.,150.,z)*(.10+v)*.9;gl_Position=projectionMatrix*viewMatrix*vec4(p.xy,y-600.,1.);}',
    fragmentShader: 'varying float a;uniform vec3 tint;void main(){gl_FragColor=vec4(tint*a,1.);\n#include <colorspace_fragment>\n}' });
  { const N = phone ? 260 : 620, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = rnd() * 6.2832, r = 14 + Math.pow(rnd(), .6) * 190, z = rnd() * 620; p.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z], i * 6); e[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); const m = new THREE.LineSegments(g, rush); m.frustumCulled = false; scene.add(m); }

  const worlds = makeWorlds(renderer, SUN, starMat.uniforms.h); worlds.list.forEach((w) => scene.add(w.g));

  // ---- lights on the ship: the sun, and the light that the world throws back
  const sun = new THREE.DirectionalLight('#fff1dc', 5); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90 });
  const back = new THREE.DirectionalLight('#88aaff', 0); scene.add(sun, sun.target, back, back.target);

  const ship = new THREE.Group(); scene.add(ship);
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#dbeaff'); g.addColorStop(.36, '#4a86e8'); g.addColorStop(.62, '#12306b'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const flames = [-1, 1].map((s) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, p: { value: 1 } },
      vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec3 n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);e=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
      fragmentShader: 'varying vec2 u;varying float e;uniform float t,p;void main(){float y=1.-u.y;float a=pow(1.-y,2.)*pow(e,1.5);a*=.86+.14*sin(y*34.-t*42.)*sin(t*23.);vec3 c=mix(vec3(.16,.42,1.),vec3(.85,.95,1.),pow(1.-y,6.)*.8);gl_FragColor=vec4(c*a*p,1.);}' });
    const g = new THREE.CylinderGeometry(.86, .10, 5.2, 40, 12, true); g.translate(0, -2.6, 0); g.rotateX(Math.PI / 2); const f = new THREE.Mesh(g, m); f.position.set(2.1 * s, -.09, -7.2); ship.add(f);
    const l = new THREE.PointLight('#6ea6ff', 0, 16, 1.8); l.position.set(2.1 * s, -.1, -8.6); ship.add(l); 
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#8fc0ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); c.position.set(2.1 * s, -.09, -7.7); ship.add(c); return { m, l, f, c }; });
  // the point where everything ends
  const spark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { k: { value: 0 }, asp: { value: 1 }, c: { value: V(0, 0, 0) } }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform float k,asp;uniform vec3 c;void main(){vec2 q=u-c.xy;q.x*=asp;float d=length(q);float a=atan(q.y,q.x);float core=exp(-d*d/(.00003+.05*pow(k,5.)))+.5*exp(-d/(.006+.55*k*k*k))*(.9+.1*sin(a*6.)*sin(a*17.+1.));float ray=exp(-abs(q.y)*(220.-170.*k))*exp(-abs(q.x)*(5.-4.*k))*.8;float f=clamp((core+ray)*smoothstep(0.,.25,k),0.,1.);f=mix(f,1.,smoothstep(.80,1.,k));vec3 col=mix(vec3(1.,.42,.20),vec3(1.,.968,.952),smoothstep(.15,.75,f));gl_FragColor=vec4(col,f);}` }));
  spark.frustumCulled = false; spark.renderOrder = 20; spark.visible = false; scene.add(spark);

  // ---- loading, with real progress
  const B = './ship/', s = '-s'; let got = 0; const want = 2632696;
  async function bytes(u) { const r = await ((window.__pre && window.__pre[u]) || fetch(u)); if (window.__pre) delete window.__pre[u]; if (!r.ok) throw new Error(u + ' ' + r.status); const a = [], d = r.body.getReader(); for (;;) { const { done, value } = await d.read(); if (done) break; a.push(value); got += value.length; bar(Math.min(1, got / want)); } return new Blob(a); }
  async function tex(u, srgb) { const b = await bytes(u), t = new THREE.Texture(await createImageBitmap(b.slice(0, b.size, 'image/webp'))); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; }
  const first = worlds.load(0, bytes, true); first.catch(() => {});
  const [blob, color, orm, normal, gal, st] = await Promise.all([bytes(B + 'ship.glb'), tex(`${B}color${s}.webp`, true), tex(`${B}orm${s}.webp`), tex(`${B}normal${s}.webp`), tex('./img/galaxy.webp', true), bytes('./img/stars.txt')]);
  const galaxy = new THREE.Group(); { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { m: { value: gal }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D m;uniform float k;void main(){vec3 c=texture2D(m,u).rgb;gl_FragColor=vec4(c*c*1.0*k+c*.10*k,1.);\n#include <colorspace_fragment>\n}' });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); p.rotation.x = Math.PI / 2; galaxy.add(p); const a = new Int16Array(Uint8Array.from(atob(await st.text()), (c) => c.charCodeAt(0)).buffer), N = a.length / 4, pos = new Float32Array(N * 3), k = new Float32Array(N); for (let i = 0; i < N; i++) { pos.set([a[i * 4] / 32767, a[i * 4 + 1] / 32767, a[i * 4 + 2] / 32767], i * 3); k[i] = a[i * 4 + 3] > 0 ? 1 : 0; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1)); const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: m.uniforms.k, h: starMat.uniforms.h, z: { value: 1 } }, vertexShader: 'attribute float k;varying vec3 q;uniform float h;void main(){q=mix(vec3(1.,.78,.52),vec3(.66,.80,1.),k);vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(h*2.2/-v.z,1.,3.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 q;uniform float k;void main(){gl_FragColor=vec4(q*.34*k,1.);\n#include <colorspace_fragment>\n}' });
    const q = new THREE.Points(g, pm); galaxy.add(q); galaxy.userData = { m, p, q }; } scene.add(galaxy);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await blob.arrayBuffer(), '');
  const hull = new THREE.MeshStandardMaterial({ map: color, normalMap: normal, roughnessMap: orm, metalnessMap: orm, aoMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1.7 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#16242e', roughness: .06, metalness: 0, transparent: true, opacity: .28, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false });
  g.scene.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; o.castShadow = o.receiveShadow = true; if (n === 'Hull') o.material = hull; else if (n === 'Glass') { o.material = glass; o.castShadow = false; o.renderOrder = 2; } else if (n === 'DarkGlass' || n === 'Lens') o.material = new THREE.MeshStandardMaterial({ color: '#0b1116', roughness: .08, metalness: .2, envMapIntensity: 1.4 }); else o.material.emissiveIntensity = Math.min(o.material.emissiveIntensity, 5); });
  ship.add(g.scene); { const m = new THREE.AnimationMixer(g.scene); g.animations.forEach((c) => m.clipAction(c).play()); m.setTime(0); }

  // ---- scroll, drag, landing
  let goal = 0, now = -1, yaw = 0, yawTo = 0, pit = 0, pitTo = 0, drag = null, gapWas = false, seen = true, dive = 0, diveTo = 0, diveDone = null, time = 0, land = null;
  const read = () => { const y = scrollY, top = fly.getBoundingClientRect().top + y; let k = 0; for (let i = 0; i < secs.length; i++) { if (!secs[i].offsetHeight) continue; const a = secs[i].offsetTop + top, b = a + secs[i].offsetHeight; if (y >= a) k = i + clamp((y - a) / (b - a), 0, 1); } goal = Math.min(k, END); if (now < 0) now = goal; };
  addEventListener('scroll', () => { read(); yawTo *= .9; pitTo *= .9; }, { passive: true });
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 1.6)); renderer.setSize(w, h, false); cam.aspect = w / h; starMat.uniforms.h.value = h * renderer.getPixelRatio(); spark.material.uniforms.asp.value = w / h; read(); };
  addEventListener('resize', size); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '10%' }).observe(fly);
  fly.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button,dialog')) return; drag = { x: e.clientX, y: e.clientY, a: yawTo, b: pitTo }; });
  addEventListener('pointermove', (e) => { if (!drag) return; yawTo = drag.a - (e.clientX - drag.x) / innerWidth * 4; if (e.pointerType === 'mouse') pitTo = clamp(drag.b - (e.clientY - drag.y) / innerHeight * 1.6, -.9, .9); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });

  const A = V(0, 0, 0), P = V(0, 0, 0), e0 = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), ca = C('#000'), cb = C('#000'), flashes = WORLDS.map(() => ({ t: 0 }));
  const wide = () => sm(cam.aspect, .75, 1.35);
  function place(o, st) { const w = wide(); return o.copy(st).setX(mix(0, st.x, w)); }
  // a world comes from far ahead, stands still while its words are read, and goes past the window
  function worldAt(i, k, out) { const st = STOPS[i + 1].p, w = wide(), u = k - (i + 1), sx = mix(st.x * .10, st.x, w), sy = mix(TALL[i], st.y, w), sz = mix(-385, st.z, w);
    if (u <= 0) { const f = Math.pow(-u, 1.7), far = 1 + 26 * f; out.set(mix(sx, 60 * (i % 2 ? 1 : -1), Math.min(1, -u * 1.1)) * (1 + 3 * f), mix(sy, 40, Math.min(1, -u)) * (1 + f), sz * far); } else { const f = Math.pow(u, 1.6); out.set(sx + f * 330, sy + f * (i % 2 ? 110 : -90), sz + f * 760); }
    return out; }
  let last = performance.now();
  function frame(tms) {
    const dt = Math.min((tms - last) / 1000, .05); last = tms; if (!seen && !window.__hold) return; if (document.hidden) return;
    time += calm ? 0 : dt; const f0 = 1 - Math.exp(-dt * 4.2), was = now; now += (goal - now) * f0; yaw += (yawTo - yaw) * f0 * 1.3; pit += (pitTo - pit) * f0 * 1.3; dive += (diveTo - dive) * (1 - Math.exp(-dt * 3.4));
    draw(now, Math.abs(now - was) / Math.max(dt, .001)); if (diveDone && Math.abs(diveTo - dive) < .035) { const d = diveDone; diveDone = null; d(); }
  }
  let speed = 0, way = 0;
  function draw(k, vel) {
    const i = Math.min(Math.floor(k), END - 1), f = part(k - i, .30, .92), a = STOPS[i], b = STOPS[i + 1], K = i + f, w = wide(), hop = Math.sin(f * Math.PI), D = part(dive, 0, 1);
    speed += (clamp(hop * .55 + vel * .35, 0, 1) - speed) * .12; way += .35 + speed * 9; rush.uniforms.go.value = (way + k * 900) % 620; rush.uniforms.v.value = Math.max(speed, D * .5) * (1 - part(k, 6.5, 6.9));
    SUN.copy(a.sun).lerp(b.sun, f).normalize(); ca.set(a.sky); cb.set(b.sky); gas.uniforms.a.value.copy(ca).lerp(cb, f); gas.uniforms.dim.value = (1 - .9 * part(k, 6.1, 6.7));
    space.rotation.set(-.05 * Math.sin(K), -K * .46 - time * .002, .04 * Math.sin(K * 2));
    // ship
    place(A, a.s); place(P, b.s); A.lerp(P, f); const tall = 1 - w; A.y = mix(A.y, mix(9.5, -5.5, part(k, .15, .9)), tall); A.z *= mix(1.45, 1, w); A.z -= hop * 9 + D * 120; A.y += hop * 1.6 + (calm ? 0 : Math.sin(time * 1.1) * .18); A.x += hop * (b.r[1] < Math.PI ? 2.4 : -2.4) * w;
    const end = part(k, 6.25, 6.95); A.z -= end * end * 420; ship.position.copy(A); ship.visible = end < .98 && D < .97;
    q0.setFromEuler(e0.set(a.r[0], a.r[1], a.r[2], 'YXZ')); q1.setFromEuler(e0.set(b.r[0], b.r[1], b.r[2], 'YXZ')); q0.slerp(q1, f); ship.quaternion.copy(q0); ship.rotateZ(Math.sin(f * 6.2832) * .28 + (calm ? 0 : Math.sin(time * .8) * .02)); if (D > 0) { q1.setFromEuler(e0.set(.05, Math.PI, 0, 'YXZ')); ship.quaternion.slerp(q1, D); }
    const th = .42 + .58 * Math.max(speed, D, end); for (const fl of flames) { fl.m.uniforms.t.value = time; fl.m.uniforms.p.value = th; fl.f.scale.set(1, 1, .55 + 1.05 * th); fl.l.intensity = 46 * th; fl.c.scale.setScalar(2.5 + 2.4 * th + (calm ? 0 : Math.sin(time * 31) * .06)); fl.c.material.opacity = .55 + .45 * th; }
    // worlds
    let gap = false; back.intensity = 0; worlds.list.forEach((o, n) => { const u = k - (n + 1), hit = u > -.86 && u < 1, on = o.ready && hit; if (hit && !o.ready && u > -.5 && u < .5) gap = true; o.g.visible = on; if (!on) return; const near = part(u, -1, -.55); worldAt(n, n + 1 + (u < 0 ? -(1 - part(1 + u, .25, .92)) : part(u, .30, 1)), P); if (land === n && D > 0) P.lerp(V(0, -o.w.r * .25, -o.w.r * 1.10), D); o.g.position.copy(P); o.un.t.value = time + n * 50;
      if (n === 3 || n === 4) { const q = P.clone().negate().normalize(), sw = calm ? 0 : Math.sin(time * .08) * .05; q.multiplyScalar(n === 3 ? .34 : .16).add(n === 3 ? V(.10 + sw, .94, 0) : V(-.10 + sw * .5, 1, 0)).normalize(); o.g.quaternion.setFromUnitVectors(V(0, 0, 1), q); if (n === 3) o.g.rotateZ(4.45); } else o.g.rotation.set(.28 * Math.sin(n * 2.4) + .12, n * 1.3 + time * o.w.spin + u * .5, .22 * Math.cos(n * 1.7)); if (n === 1) o.g.rotation.set(-.06, .4 + time * .006, .10, 'ZXY');
      if (n === 2) { const fl = flashes[n]; if (time > fl.t) { fl.t = time + .8 + rnd() * 2.2; fl.a = time; const z = rnd() * 1.2 - .6, t = rnd() * 6.28; fl.v = V(Math.cos(t) * Math.sqrt(1 - z * z), z, Math.sin(t) * Math.sqrt(1 - z * z)); const c = o.g.worldToLocal(cam.position.clone()).normalize(); if (fl.v.dot(c) < .3) fl.v.add(c.multiplyScalar(1.1)).normalize(); } const q = time - fl.a, on2 = Math.exp(-q * 5) * (Math.sin(q * 70) > -.3 ? 1 : .2); o.un.flash.value.set(fl.v.x, fl.v.y, fl.v.z, calm ? .6 : on2); }
      if (near > back.intensity) { back.intensity = near * 1.3 * (1 - part(u, .3, .8)); back.color.set(o.w.back); back.position.copy(P); back.target.position.copy(A); } });
    if (gap !== gapWas) fly.classList.toggle('gap', gapWas = gap); // this world is not there yet: its picture stays
    sun.target.position.copy(A); sun.position.copy(A).addScaledVector(SUN, 45); sun.intensity = k > 1.5 && k < 2.5 ? mix(5, 2.2, Math.sin((k - 1.5) * Math.PI)) : 5;
    // galaxy: behind the first stop, and everything that falls into one point at the last
    const gk = 1 - part(k, .35, .95); galaxy.visible = gk > .01; galaxy.userData.m.uniforms.k.value = gk * mix(.55, .95, w); if (galaxy.visible) { const z = 1 + part(k, .2, 1) * .9, G = mix(620, 900, w) * z; galaxy.scale.setScalar(G); galaxy.position.set(mix(60, 430, w), mix(420, 170, w), -1500); galaxy.rotation.set(.62, .5 + time * .006, -.42, 'ZXY'); }
    const c = part(k, 6.0, 6.95); starMat.uniforms.c.value = c * c; if (c > 0) { const m = starMat.uniforms.mid.value.set(0, .02, -1).normalize(); m.applyQuaternion(q1.setFromEuler(space.rotation).invert()); } spark.visible = c > .01; spark.material.uniforms.k.value = part(k, 6.2, 7); spark.material.uniforms.c.value.set(0, .03, 0);
    // camera: stands still, a drag swings it round the ship
    const R = -A.z * (1 - D) * (1 - end); cam.fov = mix(52, 40, w) + speed * 7 + D * 8; cam.rotation.set(-pit * (1 - D), yaw * (1 - D), 0, 'YXZ'); cam.position.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(-R).add(V(0, 0, -R)); cam.updateProjectionMatrix();
    space.position.copy(cam.position);
    renderer.render(scene, cam); window.__info = renderer.info.render;
  }
  await renderer.compileAsync(scene, cam);
  // the first two worlds are ready before the page switches over, the rest follows while the visitor looks at the opening
  await first; const rest = (async () => { const todo = [1, 2, 3, 4, 5]; while (todo.length) { const n = todo.sort((a, b) => Math.abs(a + 1 - goal) - Math.abs(b + 1 - goal)).shift(); await worlds.load(n, bytes, true).catch(() => {}); } if (phone) return;
    // now the sharp ones, the ship first
    for (const [k, f, srgb] of [['color', 'map', true], ['normal', 'normalMap'], ['orm', 'roughnessMap']]) await tex(`${B}${k}.webp`, srgb).then((t) => { renderer.initTexture(t); const was = hull[f]; hull[f] = t; if (k === 'orm') hull.metalnessMap = hull.aoMap = t; was.dispose(); }).catch(() => {});
    for (let n = 0; n < 6; n++) await worlds.load(n, bytes).catch(() => {}); window.__sharp = true; })(); if (window.__hold) await rest;
  read(); renderer.setAnimationLoop(window.__hold ? null : frame);
  window.__go = (k, d = 0, n = null, t = 4) => { goal = now = k; dive = diveTo = d; land = n; time = t; speed = 0; for (let j = 0; j < 30; j++) speed += (Math.sin(part(k % 1, .3, .92) * Math.PI) * .55 - speed) * .12; draw(k, 0); };
  if (!window.__hold) draw(now, 0); window.__ready = true; onready();
  return { land(n, done) { land = n; yawTo = pitTo = 0; goal = n + 1; diveTo = 1; diveDone = done; }, leave() { diveTo = 0; diveDone = () => { if (!diveTo) land = null; }; } };
}
