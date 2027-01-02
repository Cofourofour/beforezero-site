// The six worlds. Their surfaces were calculated once by src/bake.cjs and packed by src/pack.py into world/: c colour, n slope, m special + clouds.
// Never calculate them in the browser: Windows needs minutes to translate that code and the whole browser stops (1 Jan 2027).
import * as THREE from 'three';
export const WORLDS = [
  { r: 100, air: '#9fe0b4', airK: .9, cloud: '#e9f5e6', light: '#fff0d2', amb: '#16331f', glow: '#7fe3a0', k: 2.3, back: '#5f9f80', spin: .010 },
  { r: 100, air: '#58d8ff', airK: .75, cloud: '#bfe9ff', light: '#8fc4ff', amb: '#123246', glow: '#35ffb0', k: 1.2, back: '#2f9f9a', spin: .006 },
  { r: 100, air: '#b06cff', airK: 1, cloud: '#d6b4ff', light: '#e6c8ff', amb: '#482a86', glow: '#c79bff', k: 2.0, back: '#9a5cff', spin: .016 },
  { r: 100, air: '#a9d4ff', airK: .9, cloud: '#ffffff', light: '#fff3e0', amb: '#22304a', glow: '#ffc0d6', k: 1.4, back: '#9fc4ff', spin: .0 },
  { r: 100, air: '#e9b47a', airK: .55, cloud: '#ffe3bd', light: '#ffe2b8', amb: '#2a1a10', glow: '#8a4dff', k: 1.7, back: '#d9a468', spin: .006 },
  { r: 100, air: '#ff6a3a', airK: .8, cloud: '#8a5a4c', light: '#ffc9a0', amb: '#3a0f08', glow: '#ff5a18', k: 1.5, back: '#ff6a2a', spin: .008 },
];
const NOISE = `
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int n){float a=.5,s=0.,t=0.;for(int i=0;i<n;i++){s+=a*vn(p);t+=a;a*=.52;p=M*p*2.03+7.1;}return s/t;}
float rid(vec3 p,int n){float a=.5,s=0.,t=0.;for(int i=0;i<n;i++){float v=1.-abs(vn(p)*2.-1.);s+=a*v*v;t+=a;a*=.52;p=M*p*2.07+3.3;}return s/t;}
vec3 warp(vec3 p,float k){return p+k*(vec3(fbm(p+1.7,4),fbm(p+9.2,4),fbm(p+4.4,4))-.5);}
float edge(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h3(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
`;
export function makeWorlds(renderer, sun, H) {
  const ball = new THREE.SphereGeometry(1, 128, 80);
  const list = WORLDS.map((w, id) => {
    const C = (x) => new THREE.Color(x);
    const un = { A: { value: null }, B: { value: null }, S: { value: null }, W: { value: null }, sun: { value: sun }, t: { value: 0 }, id: { value: id }, air: { value: C(w.air) }, airK: { value: w.airK }, kk: { value: w.k }, cl: { value: C(w.cloud) }, li: { value: C(w.light) }, am: { value: C(w.amb) }, gl: { value: C(w.glow) }, flash: { value: new THREE.Vector4(0, 0, 1, 0) }, h: H };
    const g = new THREE.Group(), vs = 'varying vec3 d,n,v;void main(){d=position;n=normalize(mat3(modelMatrix)*position);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
    const body = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs + '', fragmentShader: `varying vec3 d,n,v;uniform samplerCube A,B,S,W;uniform vec3 sun,air,cl,li,am,gl;uniform float t,airK,kk;uniform int id;uniform vec4 flash;uniform mat4 modelMatrix;${NOISE}
      vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
      void main(){vec3 o=normalize(d),N0=normalize(n),V=normalize(v);vec4 a=vec4(textureCube(A,o).rgb,textureCube(S,o).r),b=textureCube(B,o);mat3 R=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
        vec3 N=normalize(R*(b.rgb*2.-1.)),c=a.rgb*a.rgb;float fine=vn(o*210.)*.55+vn(o*470.)*.45;c*=.89+.22*fine;
        vec3 oc=ry(o,t*.012),ls=transpose(R)*sun;float cloud=textureCube(W,oc).r,sh=textureCube(W,ry(normalize(o+ls*.022),t*.012)).r;
        float day=smoothstep(-.10,.30,dot(N0,sun)),l=max(dot(N,sun),0.)*day;float nv=max(dot(N0,V),0.);vec3 H=normalize(sun+V);
        vec3 col=c*(li*l*kk*(1.-.55*sh)+am*.55);
        if(id==0||id==3)col+=li*pow(max(dot(N,H),0.),60.)*a.a*day*.35*(1.-cloud);
        if(id==1){float pole=pow(max(o.y,0.),3.);col+=c*mix(vec3(.08,.15,.24),vec3(.06,.42,.34),pole)*(.25+.95*pow(max(dot(N,N0)*.5+dot(N,normalize(vec3(-.4,.8,.3)))*.6,0.),2.));col+=vec3(.02,.30,.62)*a.a*(.20+.10*sin(t*.5+o.x*9.));}
        float cd=max(dot(normalize(N0+(N-N0)*.4),sun),0.)*day;col=mix(col,cl*(li*cd*kk*.85+am*.5),cloud*(id==2?.55:.86));
        if(id==2){float f=exp(-pow(distance(o,flash.xyz)*5.5,2.))*flash.w;float br=pow(1.-abs(fbm(o*9.+flash.xyz*31.,5)*2.-1.),22.);col+=gl*f*(1.1*(.25+cloud)+11.*br);}
        if(id==4)col+=gl*a.a*2.6*(.75+.25*sin(t*1.1));
        if(id==5){float p=.72+.28*sin(t*.7+fbm(o*7.,3)*16.);vec3 hot=mix(vec3(1.,.09,.01),vec3(1.,.62,.16),a.a*a.a);col+=hot*pow(a.a,1.5)*3.0*p*(1.-cloud*.7);col+=vec3(.55,.07,.01)*textureLod(S,o,4.).r*.9*p;}
        float rim=pow(1.-nv,2.6);col=mix(col,air*(day*1.15+.05)*(id==1?.5:1.),clamp(rim*airK*.85,0.,1.));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    const halo = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: un, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vs,
      fragmentShader: `varying vec3 d,n,v;uniform vec3 sun,air;uniform float airK;uniform int id;void main(){float e=max(-dot(normalize(n),normalize(v)),0.);float day=smoothstep(-.35,.45,dot(normalize(n),sun));float a=pow(smoothstep(0.,.36,e),2.4)*airK;gl_FragColor=vec4(air*a*(day*1.25+(id==1?.35:.03)),1.);
      #include <colorspace_fragment>
      }` })); halo.scale.setScalar(1.07);
    g.add(body, halo); g.scale.setScalar(w.r); g.visible = false;
    if (id === 1) g.add(aurora(un)); if (id === 3) g.add(tree(un)); if (id === 4) g.add(tower(un));
    return { g, un, w, id, ready: false };
  });
  // one world: three pictures, cut into the six sides; load(n, get) with get(url) -> blob
  async function load(n, get, small) {
    const size = small ? 384 : 768;
    const o = list[n], [c, s, m] = await Promise.all(['c', 'n', 'm'].map((k) => get(`./world/${n}${k}${small ? '-s' : ''}.webp`)));
    const cube = async (b, row) => { b = b.slice(0, b.size, 'image/webp'); const t = new THREE.CubeTexture(await Promise.all([0, 1, 2, 3, 4, 5].map((i) => createImageBitmap(b, (i % 3) * size, (Math.floor(i / 3) + row) * size, size, size, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })))); t.needsUpdate = true; renderer.initTexture(t); await new Promise((r) => setTimeout(r)); return t; };
    const t = [await cube(c, 0), await cube(s, 0), await cube(m, 0), await cube(m, 2)], was = ['A', 'B', 'S', 'W'].map((k) => o.un[k].value); ['A', 'B', 'S', 'W'].forEach((k, i) => { o.un[k].value = t[i]; }); was.forEach((x) => x && x.dispose()); o.ready = true;
  }
  return { list, load };
}
function aurora(un) {
  const g = new THREE.Group();
  for (const [a, r, h, s] of [[.34, 1.015, .15, 3], [.52, 1.015, .10, 11], [.20, 1.015, .17, 23]]) {
    const N = 260, pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), ix = [];
    for (let i = 0; i <= N; i++) { const t = i / N * 6.28318, b = a + .07 * Math.sin(t * 3 + s) + .035 * Math.sin(t * 7 + s * 2), x = Math.sin(b) * Math.cos(t), z = Math.sin(b) * Math.sin(t), y = Math.cos(b); pos.set([x * r, y * r, z * r, x * (r + h), y * (r + h), z * (r + h)], i * 6); uv.set([i / N, 0, i / N, 1], i * 4); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setIndex(ix);
    g.add(new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { t: un.t, s: { value: s } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(normalMatrix*vec3(position.x,0.,position.z));vec4 q=modelViewMatrix*vec4(position,1.);w=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader: `varying vec2 u;varying vec3 n,w;uniform float t,s;${NOISE}void main(){float x=u.x*6.28318;vec3 p=vec3(cos(x),sin(x),0.);float r=.35+.65*vn(vec3(p.xy*70.+s,t*.35)),b=smoothstep(.32,.72,vn(vec3(p.xy*2.6+s,t*.10)));float y=u.y;float a=(.25+.75*b)*r*r*pow(1.-y,1.5)*smoothstep(0.,.16,y)*smoothstep(.03,.55,abs(dot(normalize(n),normalize(w))));vec3 c=mix(vec3(.10,1.,.55),vec3(.45,.25,1.),smoothstep(.25,.85,y));gl_FragColor=vec4(c*a*.75,1.);
      #include <colorspace_fragment>
      }` })));
  }
  return g;
}

const LIT = `vec3 lit(vec3 c,vec3 N,vec3 sun,vec3 li,vec3 am){return c*(li*max(dot(N,sun)*.75+.25,0.)*1.9+am*.7);}`;
const VS = 'attribute vec3 tint;varying vec3 c,n,v,p;void main(){c=tint;p=position;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
// Sundrift: the tower of black glass, twisted, with light in its seams. Stands on +z
function tower(un) {
  const G = new THREE.Group(); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const one = (x, y, h, r, lean) => { const g = new THREE.CylinderGeometry(1, 1, 1, 72, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), q = Math.hypot(p.getX(i), p.getZ(i)); const w = r * (Math.pow(1 - t, 1.5) * .95 + .05 * (1 - t) + 1.5 * Math.pow(Math.max(0, .16 - t) / .16, 2)) * (1 + .20 * Math.cos(a * 5 + t * 5) + .10 * Math.cos(a * 11 - t * 8)); p.setXYZ(i, x + Math.cos(a + t * 1.1) * w * q + lean * t * t * x, y + Math.sin(a + t * 1.1) * w * q + lean * t * t * y, .985 + t * h); } g.computeVertexNormals(); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => i % 3 === 1 ? p.getZ(Math.floor(i / 3)) : rnd()), 3)); G.add(new THREE.Mesh(g, m)); };
  const m = new THREE.ShaderMaterial({ uniforms: un, side: THREE.DoubleSide, vertexShader: 'varying vec2 q;' + VS.replace('c=tint;', 'c=tint;q=uv;'), fragmentShader: `varying vec2 q;varying vec3 c,n,v,p;uniform vec3 sun,gl,am;uniform float t;void main(){vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;float e=pow(1.-max(dot(N,normalize(v)),0.),3.);float seam=pow(abs(sin(q.x*15.708+q.y*.4)),60.);vec3 col=vec3(.010,.008,.016)+am*e*1.2+vec3(1.,.86,.66)*pow(max(dot(reflect(-sun,N),normalize(v)),0.),24.)*.8+vec3(1.,.8,.55)*max(dot(N,sun),0.)*.05;col+=gl*seam*(1.-q.y*.6)*(1.3+.5*sin(t*1.2-q.y*14.));gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  one(0, 0, .46, .060, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd() * .5, d = .075 + rnd() * .11; one(Math.cos(a) * d, Math.sin(a) * d, .05 + rnd() * .12, .010 + rnd() * .010, .5); } return G;
}
// Quarrel: the one tree where the four seasons meet. Stands on +z, each quarter of the crown has its own season
function tree(un) {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const P = [], N = [], T = [], ix = [], L = [], LC = [], LS = [];
  const sea = (x, y) => Math.floor(((Math.atan2(y, x) / 6.28318 + .125 + 1) % 1) * 4);
  const BARK = [[.50, .52, .56], [.20, .12, .10], [.13, .09, .05], [.20, .11, .05]], LEAF = [[.86, .92, 1], [.95, .46, .62], [.16, .34, .05], [.92, .40, .05]];
  const limb = (a, b, r0, r1) => { const d = b.clone().sub(a).normalize(), u = Math.abs(d.z) < .9 ? V(0, 0, 1).cross(d).normalize() : V(1, 0, 0).cross(d).normalize(), w = d.clone().cross(u), o = P.length / 3, K = 7; for (const [c, r] of [[a, r0], [b, r1]]) for (let i = 0; i <= K; i++) { const t = i / K * 6.28318, n = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)), q = c.clone().addScaledVector(n, r); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); T.push(...BARK[sea(c.x + n.x * .004, c.y + n.y * .004)]); } for (let i = 0; i < K; i++) ix.push(o + i, o + i + 1, o + i + K + 1, o + i + 1, o + i + K + 2, o + i + K + 1); };
  const grow = (a, d, len, r, n) => { let p = a; const st = 3; for (let i = 0; i < st; i++) { const q = p.clone().addScaledVector(d, len / st); d = d.clone().add(V(rnd() - .5, rnd() - .5, rnd() - .35).multiplyScalar(.34)).normalize(); limb(p, q, r * (1 - i * .12), r * (1 - (i + 1) * .12)); p = q; if (n <= 2) for (let j = 0; j < (n === 0 ? 12 : 4); j++) { const c = p.clone().add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.060)), k = sea(c.x, c.y); if (k === 0 && rnd() > .22) continue; const f = .62 + rnd() * .6; L.push(c.x, c.y, c.z); LC.push(LEAF[k][0] * f, LEAF[k][1] * f, LEAF[k][2] * f); LS.push(k === 0 ? .30 : .36 + rnd() * .34); } }
    if (n > 0) { const c = n > 3 ? 3 : 3; for (let i = 0; i < c; i++) { const t = i / c * 6.283 + rnd() * 1.4, u = V(Math.cos(t), Math.sin(t), 0), k = d.clone().add(u.addScaledVector(d, -u.dot(d)).normalize().multiplyScalar(.62 + rnd() * .35)).normalize(); k.z += .05; grow(p, k.normalize(), len * (.70 + rnd() * .12), r * .60, n - 1); } } };
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; limb(V(Math.cos(a) * .085, Math.sin(a) * .085, .982), V(Math.cos(a) * .016, Math.sin(a) * .016, 1.06), .009, .018); }
  limb(V(0, 0, .99), V(0, 0, 1.15), .036, .026); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2, k = V(Math.cos(a), Math.sin(a), .55 + (i % 3) * .55).normalize(); grow(V(0, 0, 1.125 + (i % 3) * .012), k, .105, .0155, 4); }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['tint', T]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); const G = new THREE.Group();
  G.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: un, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `varying vec3 c,n,v,p;uniform vec3 sun,li,am;${NOISE}${LIT}void main(){float b=vn(vec3(p.xy*260.,p.z*46.))*.6+vn(vec3(p.xy*700.,p.z*120.))*.4;gl_FragColor=vec4(lit(c*(.45+.95*b),normalize(n),sun,li,am),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })));
  const l = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', L, 3], ['tint', LC, 3], ['s', LS, 1]]) l.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  const pts = new THREE.Points(l, new THREE.ShaderMaterial({ uniforms: { ...un, h: un.h }, vertexShader: 'attribute vec3 tint;attribute float s;varying vec3 c;varying float k;uniform float h;uniform vec3 sun;void main(){c=tint;vec3 o=position-vec3(0.,0.,1.22);k=.42+.75*max(dot(normalize(mat3(modelMatrix)*o),sun),0.)*min(1.,length(o)*4.5);vec4 w=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.5,h*s*1.45/-w.z);gl_Position=projectionMatrix*w;}', fragmentShader: `varying vec3 c;varying float k;uniform vec3 li;void main(){vec2 q=gl_PointCoord-.5;if(length(q)>.5-.14*sin(atan(q.y,q.x)*5.))discard;gl_FragColor=vec4(c*li*k*(1.25-gl_PointCoord.y*.6),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); pts.frustumCulled = false; G.add(pts); return G;
}
