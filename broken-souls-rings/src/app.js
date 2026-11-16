// ===== viewer =====
const M = buildModel(DESIGN);
const SET = buildSettings(M);
const REPORT = analyse(M, SET);
const H = DESIGN.H;

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function geom(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.computeBoundingSphere();
  return g;
}

// ---------- geometry ----------
const NTH = matchMedia('(pointer: coarse)').matches ? 1200 : 1800;
const herM = buildRingMeshes(M, 'her', NTH), hisM = buildRingMeshes(M, 'his', NTH);
const G = {
  herPol: geom(mergeMeshes([herM.shell, herM.bevel, herM.round])),
  herSat: geom(herM.joint),
  hisPol: geom(mergeMeshes([hisM.shell, hisM.bevel, hisM.round])),
  hisSat: geom(hisM.joint),
  herBez: geom(SET.her.bezel), hisBez: geom(SET.his.bezel),
  herStone: geom(SET.her.stone), hisStone: geom(SET.his.stone),
};
const VOL = {
  her: signedVolume(mergeMeshes([herM.shell, herM.bevel, herM.round, herM.joint])),
  his: signedVolume(mergeMeshes([hisM.shell, hisM.bevel, hisM.round, hisM.joint])),
};

// ---------- materials ----------
const METAL = { rose: '#eab7a2', plat: '#d9d8d4', yellow: '#f0cb84' };
const SCHEME = { duo: ['rose', 'plat'], plat: ['plat', 'plat'], gold: ['yellow', 'yellow'] };
const pbr = {
  herPol: new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.14 }),
  herSat: new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.36 }),
  hisPol: new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.14 }),
  hisSat: new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.36 }),
  stone: new THREE.MeshPhysicalMaterial({
    color: '#f4f7fb', metalness: 1, roughness: 0.02, envMapIntensity: 1.35, flatShading: true,
    iridescence: 0.55, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 700], clearcoat: 1, clearcoatRoughness: 0,
  }),};
const flat = {
  herPol: new THREE.MeshBasicMaterial({ color: '#e5a28c' }),
  herSat: new THREE.MeshBasicMaterial({ color: '#c47d6a' }),
  hisPol: new THREE.MeshBasicMaterial({ color: '#9fb3c6' }),
  hisSat: new THREE.MeshBasicMaterial({ color: '#7489a0' }),
  stone: new THREE.MeshBasicMaterial({ color: '#e9f2f8' }),
};
function applyScheme(key) {
  const [a, b] = SCHEME[key];
  pbr.herPol.color.set(METAL[a]); pbr.herSat.color.set(METAL[a]);
  pbr.hisPol.color.set(METAL[b]); pbr.hisSat.color.set(METAL[b]);
  const sk = key === 'duo' ? ['#e5a28c', '#c47d6a', '#9fb3c6', '#7489a0'] : key === 'plat' ? ['#b9c4cf', '#8d9aa8', '#a9b5c1', '#7d8a98'] : ['#ebc477', '#c99c4c', '#e2b867', '#bf923f'];
  flat.herPol.color.set(sk[0]); flat.herSat.color.set(sk[1]); flat.hisPol.color.set(sk[2]); flat.hisSat.color.set(sk[3]);
}

// ---------- scene ----------
const scene = new THREE.Scene();
const herG = new THREE.Group(), hisG = new THREE.Group();
scene.add(herG, hisG);
function addMesh(group, g, key) {
  const m = new THREE.Mesh(g, pbr[key]);
  m.userData.key = key;
  group.add(m);
  return m;
}
addMesh(herG, G.herPol, 'herPol'); addMesh(herG, G.herSat, 'herSat'); addMesh(herG, G.herBez, 'herPol'); addMesh(herG, G.herStone, 'stone');
addMesh(hisG, G.hisPol, 'hisPol'); addMesh(hisG, G.hisSat, 'hisSat'); addMesh(hisG, G.hisBez, 'hisPol'); addMesh(hisG, G.hisStone, 'stone');
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-30, 60, 50); scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 0.7); rim.position.set(40, 20, -50); scene.add(rim);

// construction lines (sketch only): ring axis + top/bottom guide circles
const guides = new THREE.Group();
{
  const mat = new THREE.LineDashedMaterial({ color: '#6d6f73', dashSize: 1.2, gapSize: 0.8 });
  const ax = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -9, 0), new THREE.Vector3(0, H + 9, 0)]);
  const l = new THREE.Line(ax, mat); l.computeLineDistances(); guides.add(l);
  const mk = (y, r) => {
    const pts = []; for (let i = 0; i <= 128; i++) { const a = (i / 128) * TAU; pts.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a))); }
    const c = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#8d8f93' }));
    return c;
  };
  guides.userData.circles = [mk(0, M.R(0) + 1.2), mk(H, M.R(H) + 1.2)];
  guides.add(...guides.userData.circles);
}
guides.visible = false;
scene.add(guides);

// ---------- camera + panels ----------
const camera = new THREE.PerspectiveCamera(26, 1, 2, 400);
const target = new THREE.Vector3(0, H / 2, 0);
const state = { style: 'render', scheme: 'duo', sep: 5, spin: false, tags: true, dirty: true };

function sph(az, el, dist) {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist);
}
const R0 = M.R(4.2);
const faceMid = (M.faces[0].end + M.faces[1].end) / 2;
const PRESETS = {
  front: { az: 18, el: 9, dist: 64, t: [0, H / 2, 0] },
  faces: { az: faceMid, el: 4, dist: 64, t: [0, H / 2, 0] },
  back: { az: 196, el: 9, dist: 64, t: [0, H / 2, 0] },
  left: { az: 262, el: 7, dist: 64, t: [0, H / 2, 0] },
  top: { az: 70, el: 48, dist: 64, t: [0, H / 2, 0] },
  under: { az: 70, el: -38, dist: 64, t: [0, H / 2, 0] },
  close: { az: faceMid, el: 2, dist: 30, t: [R0 * 0.82 * Math.sin((faceMid * Math.PI) / 180), 4.3, R0 * 0.82 * Math.cos((faceMid * Math.PI) / 180)] },
};
camera.position.copy(target).add(sph(PRESETS.faces.az - 24, 9, 64));

class Panel {
  constructor(el, kind) {
    this.el = el; this.kind = kind;
    this.canvas = el.querySelector('canvas');
    this.labels = el.querySelector('.labels');
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.toneMappingExposure = 1.05;
    const pm = new THREE.PMREMGenerator(this.r);
    this.env = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    pm.dispose();
    this.controls = new OrbitControls(camera, this.canvas);
    this.controls.target = target;
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 18; this.controls.maxDistance = 160;
    this.controls.enablePan = true;
    this.controls.addEventListener('start', () => stopTween());
    this.controls.addEventListener('change', () => { state.dirty = true; });
    this.w = 1; this.h = 1;
    this.sk = null;
    this.makeLabels();
  }
  sep() { return this.kind === 'apart' ? state.sep : 0; }
  resize(w, h) {
    this.w = w; this.h = h;
    this.r.setSize(w, h, false);
    if (this.sk) { this.sk.dispose(); this.sk = null; }
    state.dirty = true;
  }
  makeLabels() {
    const fh = M.faces.find((f) => f.id === 'herFace'), fm = M.faces.find((f) => f.id === 'hisFace');
    const onSeam = (deg, who) => {
      const th = (deg * Math.PI) / 180, y = M.J(th), r = M.R(y) + 0.1;
      return { who, p: new THREE.Vector3(r * Math.sin(th), y, r * Math.cos(th)), n: new THREE.Vector3(Math.sin(th), 0, Math.cos(th)) };
    };
    const stone = (S, who) => {
      const F = S.frame, h = 1.0;
      return { who, p: new THREE.Vector3(F.origin[0] + F.axis[0] * h, F.origin[1] + F.axis[1] * h, F.origin[2] + F.axis[2] * h), n: new THREE.Vector3(F.axis[0], 0, F.axis[2]).normalize() };
    };
    this.anchors = [
      { text: '她的侧脸', side: 'l', ...onSeam(fh.nose, 'her') },
      { text: '他的侧脸', side: 'r', ...onSeam(fm.nose, 'his') },
    ];
    for (const a of this.anchors) {
      const d = document.createElement('div');
      d.className = 'tag tag-' + a.who + ' tag-' + a.side;
      d.innerHTML = '<i></i><span>' + a.text + '</span>';
      this.labels.appendChild(d);
      a.el = d;
    }
  }
  placeLabels() {
    const show = state.tags;
    const s = this.sep();
    const v = new THREE.Vector3(), toCam = new THREE.Vector3();
    for (const a of this.anchors) {
      v.copy(a.p); v.y += a.who === 'her' ? s / 2 : -s / 2;
      toCam.copy(camera.position).sub(v).normalize();
      const facing = a.n.dot(toCam);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * this.w, y = (-v.y * 0.5 + 0.5) * this.h;
      const vis = show && facing > 0.12 && v.z < 1 && x > 8 && x < this.w - 8 && y > 8 && y < this.h - 8;
      a.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${a.side === 'l' ? '-100%' : '0'}, -50%)`;
      a.el.style.opacity = vis ? Math.min(1, (facing - 0.12) * 4).toFixed(2) : '0';
    }
  }
  render() {
    const s = this.sep();
    herG.position.y = s / 2; hisG.position.y = -s / 2;
    guides.position.y = 0;
    guides.userData.circles[0].position.y = -s / 2;
    guides.userData.circles[1].position.y = s / 2;
    if (state.style === 'sketch') this.renderSketch();
    else {
      scene.environment = this.env;
      scene.background = new THREE.Color(css('--stage') || '#e9ecef');
      this.r.setRenderTarget(null);
      this.r.render(scene, camera);
    }
    this.placeLabels();
  }
  ensureSketch() {
    if (this.sk) return this.sk;
    const pr = this.r.getPixelRatio(), W = Math.max(2, Math.floor(this.w * pr)), Hh = Math.max(2, Math.floor(this.h * pr));
    const color = new THREE.WebGLRenderTarget(W, Hh, { samples: 4 });
    const depthRT = new THREE.WebGLRenderTarget(W, Hh);
    depthRT.depthTexture = new THREE.DepthTexture(W, Hh);
    const normal = depthRT;
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: color.texture }, tNormal: { value: normal.texture }, tDepth: { value: depthRT.depthTexture },
        res: { value: new THREE.Vector2(W, Hh) }, dpr: { value: pr }, cnear: { value: camera.near }, cfar: { value: camera.far },
        paper: { value: new THREE.Color('#f6f4ef') }, ink: { value: new THREE.Color('#2b2a2c') },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: SKETCH_FRAG, depthTest: false, depthWrite: false,
    }));
    const oscene = new THREE.Scene(); oscene.add(quad);
    const ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.sk = { color, normal, depthRT, quad, oscene, ocam, dispose() { color.dispose(); depthRT.dispose(); quad.geometry.dispose(); quad.material.dispose(); } };
    return this.sk;
  }
  renderSketch() {
    const sk = this.ensureSketch();
    const r = this.r;
    scene.environment = null; scene.background = null;
    // pass 1: flat washes + construction lines
    scene.traverse((o) => { if (o.isMesh && o.userData.key) o.material = flat[o.userData.key]; });
    guides.visible = true;
    r.setRenderTarget(sk.color); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, camera);
    // pass 2: normals + depth
    guides.visible = false;
    scene.overrideMaterial = normalMat;
    r.setRenderTarget(sk.depthRT); r.setClearColor(0x8080ff, 1); r.clear(); r.render(scene, camera);
    scene.overrideMaterial = null;
    scene.traverse((o) => { if (o.isMesh && o.userData.key) o.material = pbr[o.userData.key]; });
    r.setRenderTarget(null); r.setClearColor(0x000000, 1);
    r.render(sk.oscene, sk.ocam);
  }
}
const normalMat = new THREE.MeshNormalMaterial();

const SKETCH_FRAG = `
uniform sampler2D tColor; uniform sampler2D tNormal; uniform sampler2D tDepth;
uniform vec2 res; uniform float dpr; uniform float cnear; uniform float cfar; uniform vec3 paper; uniform vec3 ink;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1.,0.)), u.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a*noise(p); p *= 2.03; a *= .5; } return v; }
float lin(vec2 uv){ float z = texture2D(tDepth, uv).x; float n = z*2.-1.; return (2.*cnear*cfar)/(cfar+cnear-n*(cfar-cnear)); }
float edgeAt(vec2 uv, float s){
  vec2 px = s / res;
  float d0 = lin(uv); vec3 n0 = texture2D(tNormal, uv).xyz;
  float e = 0.;
  vec2 o[4]; o[0] = vec2(px.x,0.); o[1] = vec2(-px.x,0.); o[2] = vec2(0.,px.y); o[3] = vec2(0.,-px.y);
  for (int i = 0; i < 4; i++){
    float d = lin(uv+o[i]); vec3 n = texture2D(tNormal, uv+o[i]).xyz;
    e = max(e, smoothstep(0.012, 0.035, abs(d-d0)/max(d0,1.)));
    e = max(e, smoothstep(0.22, 0.5, length(n-n0)));
  }
  return e;
}
void main(){
  vec2 fc = gl_FragCoord.xy / dpr;
  vec2 wob = (vec2(fbm(fc/70.), fbm(fc/70. + 9.1)) - .5) * 2.2 * dpr / res;
  float e1 = edgeAt(vUv + wob, dpr);
  float e2 = edgeAt(vUv - wob*1.6 + vec2(0.6, -0.4)*dpr/res, dpr*1.4);
  vec2 bleed = (vec2(fbm(vUv*5.), fbm(vUv*5.+3.7)) - .5) * 0.018;
  vec4 wash = texture2D(tColor, vUv + bleed);
  vec4 base = texture2D(tColor, vUv);
  float grain = fbm(fc/2.2);
  vec3 col = paper * (0.965 + 0.05*grain);
  vec3 n = normalize(texture2D(tNormal, vUv).xyz * 2. - 1.);
  float lam = dot(n, normalize(vec3(-0.45, 0.55, 0.7)));
  float lit = clamp(lam * 0.5 + 0.5, 0., 1.);
  float strength = mix(1.0, 0.55, smoothstep(0.2, 0.95, lit));
  strength *= 1.0 - 0.6 * smoothstep(0.9, 0.99, lit);           // paper left white as a highlight
  float wa = wash.a * strength * (0.82 + 0.35*fbm(vUv*9. + 2.));
  vec3 tint = wash.a > 0.001 ? wash.rgb / max(wash.a, 0.001) : vec3(1.);
  col = mix(col, col * pow(tint, vec3(1.35)), clamp(wa, 0., 1.));
  // pencil shading from view normals
  float shade = base.a * smoothstep(0.25, -0.45, lam);
  float hatch = smoothstep(0.16, 0.0, abs(fract((fc.x*0.7 + fc.y)/4.2) - .5)) * shade;
  float hatch2 = smoothstep(0.14, 0.0, abs(fract((fc.x*0.7 - fc.y)/4.6) - .5)) * smoothstep(0.55, 0.9, shade);
  col = mix(col, ink, (hatch * 0.42 + hatch2 * 0.3) * (0.6 + 0.6*grain));
  float lines = max(e1, e2 * 0.4);
  col = mix(col, ink, lines * (0.85 + 0.15*grain));
  // construction lines (drawn into the wash pass as dark, low alpha)
  gl_FragColor = linearToOutputTexel(vec4(col, 1.));
}`;

// ---------- tween ----------
let tween = null;
function stopTween() { tween = null; }
function goPreset(name, instant) {
  const p = PRESETS[name];
  const toT = new THREE.Vector3(...p.t);
  const toP = toT.clone().add(sph(p.az, p.el, p.dist));
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    target.copy(toT); camera.position.copy(toP); camera.lookAt(target); state.dirty = true; return;
  }
  const fromT = target.clone();
  const off = camera.position.clone().sub(target);
  const fromS = new THREE.Spherical().setFromVector3(off);
  const toS = new THREE.Spherical().setFromVector3(toP.clone().sub(toT));
  let dth = toS.theta - fromS.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
  tween = { t0: performance.now(), dur: 750, fromT, toT, fromS, toS, dth };
}
function stepTween(now) {
  if (!tween) return false;
  let k = Math.min(1, (now - tween.t0) / tween.dur); const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  target.lerpVectors(tween.fromT, tween.toT, e);
  const s = new THREE.Spherical(
    tween.fromS.radius + (tween.toS.radius - tween.fromS.radius) * e,
    tween.fromS.phi + (tween.toS.phi - tween.fromS.phi) * e,
    tween.fromS.theta + tween.dth * e,
  );
  camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(s));
  camera.lookAt(target);
  if (k >= 1) tween = null;
  return true;
}

// ---------- boot ----------
const panels = [new Panel(document.getElementById('viewA'), 'apart'), new Panel(document.getElementById('viewB'), 'joined')];
applyScheme(state.scheme);
const ro = new ResizeObserver(() => {
  for (const p of panels) { const b = p.el.querySelector('.cv').getBoundingClientRect(); p.resize(Math.max(2, Math.round(b.width)), Math.max(2, Math.round(b.height))); }
  const p0 = panels[0];
  camera.aspect = p0.w / p0.h; camera.updateProjectionMatrix();
});
for (const p of panels) ro.observe(p.el.querySelector('.cv'));
camera.lookAt(target);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let moved = stepTween(now);
  if (state.spin && !tween) {
    const off = camera.position.clone().sub(target);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.35);
    camera.position.copy(target).add(off); camera.lookAt(target); moved = true;
  }
  for (const p of panels) if (p.controls.update()) moved = true;
  if (moved || state.dirty) { for (const p of panels) p.render(); state.dirty = false; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__app = { camera, target, state, panels, goPreset, M };

// ---------- UI ----------
function seg(groupId, onPick) {
  const g = document.getElementById(groupId);
  g.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    for (const x of g.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
    onPick(b.dataset.v);
  });
}
seg('presetGroup', (v) => { goPreset(v); });
seg('styleGroup', (v) => { state.style = v; document.body.dataset.style = v; state.dirty = true; });
seg('schemeGroup', (v) => { state.scheme = v; applyScheme(v); state.dirty = true; });
document.getElementById('sepRange').addEventListener('input', (e) => { state.sep = +e.target.value; document.getElementById('sepOut').textContent = state.sep.toFixed(1) + ' mm'; state.dirty = true; });
document.getElementById('spin').addEventListener('change', (e) => { state.spin = e.target.checked; });
document.getElementById('tags').addEventListener('change', (e) => { state.tags = e.target.checked; state.dirty = true; });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { state.dirty = true; });
new MutationObserver(() => { state.dirty = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ---------- unrolled seam ----------
(function drawStrip() {
  const svg = document.getElementById('strip');
  const sc = 11, a0 = -30, Ltot = TAU * DESIGN.Rref, gap = 1.4, padL = 34, padT = 44;
  const X = (deg) => padL + ((deg - a0) / 360) * Ltot * sc;
  const Y = (y) => padT + (H + gap - y) * sc;
  const W = X(a0 + 360) + 16, Hh = Y(0) + 46;
  svg.setAttribute('viewBox', `0 0 ${W.toFixed(0)} ${Hh.toFixed(0)}`);
  const pts = [];
  for (let i = 0; i <= 2400; i++) { const d = a0 + (360 * i) / 2400; pts.push([X(d), M.Jdeg(d)]); }
  const top = 'M' + pts.map(([x, y]) => `${x.toFixed(2)},${Y(y + gap).toFixed(2)}`).join('L');
  const bot = 'M' + pts.map(([x, y]) => `${x.toFixed(2)},${Y(y).toFixed(2)}`).join('L');
  const xe = pts[pts.length - 1][0], xs = pts[0][0];
  let s = '';
  s += `<path class="s-her" d="${top}L${xe},${Y(H + gap)}L${xs},${Y(H + gap)}Z"/>`;
  s += `<path class="s-his" d="${bot}L${xe},${Y(0)}L${xs},${Y(0)}Z"/>`;
  s += `<path class="s-edge" d="${top}"/><path class="s-edge" d="${bot}"/>`;
  // stones as seen on the unrolled outer surface
  const stoneAt = {};
  for (const [st, who, lift] of [[DESIGN.herStone, 'her', gap], [DESIGN.hisStone, 'his', 0]]) {
    let d = st.theta; if (d >= a0 + 360) d -= 360; if (d < a0) d += 360;
    const cx = X(d), cy = Y(st.y + lift), r = (st.d / 2) * sc;
    stoneAt[who] = { d, y: st.y + lift, r: st.d / 2 };
    s += `<circle class="s-stone" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>`;
  }
  // axis
  for (let d = -30; d <= 330; d += 15) {
    const x = X(d), major = d % 90 === 0;
    s += `<line class="s-tick" x1="${x}" x2="${x}" y1="${Y(0)}" y2="${Y(0) + (major ? 8 : 4)}"/>`;
    if (major) s += `<text class="s-num" x="${x}" y="${Y(0) + 21}" text-anchor="middle">${d}°</text>`;
  }
  const dirs = [[0, '正面'], [90, '右侧'], [180, '背面'], [270, '左侧']];
  for (const [d, t] of dirs) s += `<text class="s-dir" x="${X(d)}" y="${Y(0) + 36}" text-anchor="middle">${t}</text>`;
  const fh = M.faces.find((f) => f.id === 'herFace'), fm = M.faces.find((f) => f.id === 'hisFace');
  const lab = (deg, y, txt, cls) => `<text class="s-lab ${cls}" x="${X(deg).toFixed(1)}" y="${Y(y).toFixed(1)}" text-anchor="middle">${txt}</text>`;
  // one row of labels above the strip, each with a leader to the feature it names
  const callouts = [
    [stoneAt.her.d, Y(stoneAt.her.y + stoneAt.her.r), '女戒主石', 'on-her'],
    [fh.nose, Y(M.Jdeg(fh.nose) + gap), '她的侧脸', 'on-her'],
    [fm.nose, Y(M.Jdeg(fm.nose)), '他的侧脸', 'on-his'],
    [stoneAt.his.d, Y(stoneAt.his.y + stoneAt.his.r), '男戒主石', 'on-his'],
    [241, Y(M.Jdeg(241) + gap), '断口', 'on-her'],
    [284, Y(M.Jdeg(284)), '断口', 'on-his'],
  ];
  const rowY = padT - 20;
  for (const [d, py, txt, cls] of callouts) {
    const x = X(d);
    s += `<line class="s-lead" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${rowY + 5}" y2="${(py - 2).toFixed(1)}"/><circle class="s-dot ${cls}" cx="${x.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2"/>`;
    s += `<text class="s-lab ${cls}" x="${x.toFixed(1)}" y="${rowY}" text-anchor="middle">${txt}</text>`;
  }
  s += `<text class="s-side" x="${padL - 8}" y="${Y(H + gap - 1.2)}" text-anchor="end">女</text><text class="s-side" x="${padL - 8}" y="${Y(1.2)}" text-anchor="end">男</text>`;
  svg.innerHTML = s;
})();

// ---------- numbers ----------
(function fillNumbers() {
  const f = (v, d = 2) => v.toFixed(d);
  const R = REPORT;
  const rows = [
    ['女戒内周 / 内径', `${f(DESIGN.womenCirc, 1)} / ${f(R.herInnerDia)} mm`],
    ['男戒内周 / 内径', `${f(DESIGN.menCirc, 1)} / ${f(R.hisInnerDia)} mm`],
    ['合拢总高', `${f(H, 1)} mm`],
    ['女戒戒圈高度', `${f(R.herMinHeight)} – ${f(H - R.jMin)} mm`],
    ['男戒戒圈高度', `${f(R.hisMinHeight)} – ${f(R.jMax)} mm`],
    ['女戒壁厚（上沿 / 接合处）', `${f(R.herTopWall)} / ${f(R.herWallAtSeam[0])}–${f(R.herWallAtSeam[1])} mm`],
    ['男戒戒身壁厚', `${f(R.hisBodyWall)} mm`],
    ['接合面最窄接触宽度', `${f(R.minContactWidth)} mm`],
    ['接合线最陡处', `${f(R.maxSeamSlopeDeg, 0)}°（小于 90°，无倒扣）`],
    ['主石', `女 ${f(DESIGN.herStone.d, 1)} mm（约 0.2 ct）· 男 ${f(DESIGN.hisStone.d, 1)} mm（约 0.13 ct）`],
    ['镶口离接合面', `女 ${f(R.settingClearance.her)} mm · 男 ${f(R.settingClearance.his)} mm`],
    ['金属体积（不含镶口）', `女 ${f(VOL.her / 1000, 3)} cm³ · 男 ${f(VOL.his / 1000, 3)} cm³`],
    ['估算重量', `女 约 ${f((VOL.her / 1000) * 15.1, 1)} g（18K 玫瑰金）· 男 约 ${f((VOL.his / 1000) * 20.7, 1)} g（Pt950）`],
  ];
  document.getElementById('nums').innerHTML = rows.map(([k, v]) => `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
})();
