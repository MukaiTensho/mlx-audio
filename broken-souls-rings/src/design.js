// ===== design core: one shared joint surface, two rings =====
// Units: millimetres. Ring axis = +y. Men's ring bottom at y = 0, women's top at y = H.
// Angle θ (deg) around the axis: 0 = front (her stone), 90 = right side (the two faces), 180 = back (his stone).
// Joint surface: y = J(θ), a single-valued height field over the annulus.
//   women's ring occupies y >= J(θ); men's ring occupies y <= J(θ).
//   => contact faces are the same surface, and pure axial motion separates them (no undercut is possible).

export const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export function pchip(xs, ys) {
  const n = xs.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] > x) hi = mid; else lo = mid; }
    const t = (x - xs[lo]) / h[lo], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h[lo] * m[lo] + (-2 * t3 + 3 * t2) * ys[lo + 1] + (t3 - t2) * h[lo] * m[lo + 1];
  };
}

// Face profiles in millimetres: u runs from the forehead (0) to under the chin; v = relief off the joint baseline.
// Each face is read with its nose pointing into the other ring. Her face hangs down from her ring, his rises from his.
export const HER_FACE = [
  [0.00, 0.00], [0.20, 0.45], [0.55, 0.80], [1.10, 1.00], [1.70, 1.10], [2.10, 1.16], [2.32, 1.12],
  [2.62, 0.86], [2.82, 0.88], [3.40, 1.40], [3.95, 1.95], [4.15, 2.12], [4.30, 2.08], [4.58, 1.72],
  [4.92, 1.24], [5.12, 1.02], [5.32, 1.12], [5.50, 1.34], [5.64, 1.36], [5.82, 1.08], [5.98, 1.24],
  [6.12, 1.26], [6.42, 0.86], [6.80, 1.14], [7.05, 1.16], [7.30, 0.92], [7.45, 0.72],
];
export const HIS_FACE = [
  [0.00, 0.00], [0.20, 0.48], [0.60, 0.86], [1.20, 1.06], [1.80, 1.20], [2.15, 1.34], [2.40, 1.36],
  [2.74, 0.90], [2.94, 0.93], [3.30, 1.20], [3.55, 1.44], [3.75, 1.50], [4.25, 2.12], [4.45, 2.36],
  [4.60, 2.32], [4.90, 1.90], [5.22, 1.40], [5.40, 1.12], [5.62, 1.24], [5.78, 1.34], [5.94, 1.10],
  [6.10, 1.28], [6.40, 0.90], [6.82, 1.36], [7.27, 1.42], [7.52, 1.16], [7.72, 0.96],
];

export const DESIGN = {
  womenCirc: 52.0,     // inner circumference, mm (women's ring)
  menCirc: 59.0,       // inner circumference, mm (men's ring)
  H: 7.8,              // stacked height
  Rref: 10.6,          // radius used to convert arc length <-> angle
  smoothMM: 0.07,      // edge softening of the joint line (gaussian sigma, mm)
  // slow baseline of the joint (deg, y); features ride on it
  baseline: [[0, 4.05], [30, 4.25], [53, 4.32], [73, 4.34], [102.6, 3.86], [124, 3.95], [150, 4.3], [180, 4.6], [240, 5.0], [285, 4.75], [330, 4.45]],
  // outer surface of the stacked pair: one surface of revolution R(y) shared by both rings
  profile: [[0, 10.98], [0.5, 11.22], [1.2, 11.38], [2.2, 11.42], [3.5, 11.22], [4.8, 10.88], [6.2, 10.46], [7.8, 10.05]],
  herCap: { inner: 0.5, outer: 0.75 },
  hisCap: { inner: 0.55, outer: 0.8 },
  herInnerRound: [0.70, 0.80],  // her inner edge at the joint (radial, axial) - not a contact zone
  hisInnerRound: 0.20,          // his inner edge at the joint
  seamBevel: 0.05,              // hairline break on both outer seam edges
  faceJunction: 88,             // where the two faces share their jaw line (deg)
  bridgeMM: 0.5,
  faceSlant: 0.16,
  features: [
    { kind: 'poly', id: 'front', owner: 'her', pts: [[-27, 0], [-7, -1.55], [2, -1.7], [10, -1.25], [12.5, -1.0], [14.5, -1.1], [26, 0]] },
    { kind: 'face', id: 'herFace', owner: 'her', crown: 52, sign: -1, dir: 1, scale: 0.82, pts: HER_FACE },
    { kind: 'face', id: 'hisFace', owner: 'his', crown: 123.7, sign: 1, dir: -1, scale: 0.82, pts: HIS_FACE },
    { kind: 'poly', id: 'back', owner: 'his', pts: [[154, 0], [163, 0.55], [165.5, 1.15], [183, 1.4], [192, 1.2], [195, 0.7], [199, 0.8], [207, 0]] },
    { kind: 'poly', id: 'leftA', owner: 'her', pts: [[220, 0], [236, -0.55], [241, -1.3], [244.5, -0.45], [248, -0.3], [253, 0]] },
    { kind: 'poly', id: 'leftB', owner: 'his', pts: [[265, 0], [270, 0.85], [284, 1.0], [287.5, 0.4], [294, 0.55], [300, 0]] },
  ],
  herStone: { theta: 0, y: 5.2, d: 3.8 },
  hisStone: { theta: 180, y: 2.85, d: 3.3 },
};

function featureValue(f, deg) {
  if (f.kind === 'poly') {
    const p = f.pts, a0 = p[0][0], a1 = p[p.length - 1][0];
    for (const off of [0, -360, 360]) {
      const a = deg + off;
      if (a >= a0 && a <= a1) {
        for (let i = 0; i < p.length - 1; i++) {
          if (a >= p[i][0] && a <= p[i + 1][0]) {
            const t = (a - p[i][0]) / (p[i + 1][0] - p[i][0]);
            return p[i][1] + t * (p[i + 1][1] - p[i][1]);
          }
        }
      }
    }
    return 0;
  }
  if (f.kind === 'face') {
    let u = (deg - f.crown) * f.dir;
    u = ((u % 360) + 360) % 360;
    const sm = u * DEG * f._Rref;               // arc length from the crown, mm
    const X = f._X, V = f._V;
    if (sm > X[X.length - 1]) return 0;
    let lo = 0, hi = X.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (X[mid] > sm) hi = mid; else lo = mid; }
    const t = (sm - X[lo]) / (X[hi] - X[lo] || 1);
    return f.sign * (V[lo] + t * (V[hi] - V[lo]));
  }
  return 0;
}

export function buildModel(D = DESIGN) {
  const rw = D.womenCirc / TAU, rm = D.menCirc / TAU;
  const faces = [];
  for (const f of D.features) {
    if (f.kind !== 'face') continue;
    f._fn = pchip(f.pts.map((q) => q[0]), f.pts.map((q) => q[1]));
    f._uEnd = f.pts[f.pts.length - 1][0];
    f._Rref = D.Rref;
    // slant: features lean toward the other face (u' = u*scale + k*v); must stay monotone (no undercut)
    const NS = 3000, X = new Float64Array(NS + 1), V = new Float64Array(NS + 1);
    let noseX = 0, noseV = -1;
    for (let i = 0; i <= NS; i++) {
      const u = (f._uEnd * i) / NS, v = f._fn(u);
      X[i] = u * f.scale + D.faceSlant * v; V[i] = v;
      if (i && X[i] <= X[i - 1]) throw new Error('face profile folds over: reduce faceSlant');
      if (v > noseV) { noseV = v; noseX = X[i]; }
    }
    f._X = X; f._V = V;
    const len = X[NS];
    // place the pair around the shared jaw line
    const half = (D.bridgeMM / 2 + len) / D.Rref / DEG;
    f.crown = D.faceJunction - f.dir * half;
    const endDeg = f.crown + f.dir * (len / D.Rref) / DEG;
    f._noseDeg = f.crown + f.dir * (noseX / D.Rref) / DEG;
    faces.push({ id: f.id, owner: f.owner, crown: f.crown, end: endDeg, nose: f._noseDeg, endV: f.sign * f.pts[f.pts.length - 1][1], sign: f.sign, dir: f.dir, pts: f.pts });
  }
  // the two faces share one jaw line: a straight bridge from her chin to his chin
  const fh = faces.find((q) => q.id === 'herFace'), fm = faces.find((q) => q.id === 'hisFace');
  const bridge = { kind: 'poly', id: 'jaw', owner: 'both', pts: [[fh.end, fh.endV], [fm.end, fm.endV]] };
  const feats = [...D.features, bridge];
  // periodic baseline
  const bl = D.baseline, bx = [], by = [];
  for (const off of [-360, 0, 360]) for (const [d, y] of bl) { bx.push(d + off); by.push(y); }
  const baseFn = pchip(bx, by);

  // raw joint, dense sampling
  const N = 7200, raw = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const deg = (i / N) * 360;
    let v = baseFn(deg);
    for (const f of feats) v += featureValue(f, deg);
    raw[i] = v;
  }
  // gaussian softening (circular)
  const sigDeg = (D.smoothMM / D.Rref) / DEG, step = 360 / N;
  const half = Math.ceil((3 * sigDeg) / step), w = [];
  let ws = 0;
  for (let k = -half; k <= half; k++) { const g = Math.exp(-0.5 * ((k * step) / sigDeg) ** 2); w.push(g); ws += g; }
  const Jd = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let k = -half; k <= half; k++) s += w[k + half] * raw[(i + k + N) % N];
    Jd[i] = s / ws;
  }
  const J = (thRad) => {
    let u = (thRad / TAU) * N; u = ((u % N) + N) % N;
    const i0 = Math.floor(u), t = u - i0;
    return Jd[i0] * (1 - t) + Jd[(i0 + 1) % N] * t;
  };
  const Jdeg = (deg) => J(deg * DEG);
  const R = pchip(D.profile.map((p) => p[0]), D.profile.map((p) => p[1]));
  const dR = (y) => (R(y + 1e-4) - R(y - 1e-4)) / 2e-4;
  return { D, rw, rm, N, Jd, J, Jdeg, R, dR, faces, baseFn, features: feats };
}

// ---------- 2D helpers ----------
function arcPts(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}
// fillet between incoming direction d1 and outgoing d2 at corner C (left turn), radius rho
function fillet(C, d1, d2, rho, n) {
  const n1 = [-d1[1], d1[0]];
  const cross = d1[0] * d2[1] - d1[1] * d2[0], dot = d1[0] * d2[0] + d1[1] * d2[1];
  const turn = Math.atan2(cross, dot);
  const t = rho * Math.tan(turn / 2);
  const T1 = [C[0] - d1[0] * t, C[1] - d1[1] * t];
  const ctr = [T1[0] + n1[0] * rho, T1[1] + n1[1] * rho];
  const a0 = Math.atan2(T1[1] - ctr[1], T1[0] - ctr[0]);
  return arcPts(ctr[0], ctr[1], rho, a0, a0 + turn, n);
}
function norm2(v) { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }

// ---------- cross sections (CCW in the (r, y) half-plane) ----------
// Each section is a list of patches; each patch is an array of [r, y] (same count for every θ).
export function makeSections(M) {
  const { D, rw, rm, R, dR } = M;
  const H = D.H, b = D.seamBevel;
  // her cap (fixed): outer wall going up -> top going left -> inner wall going down
  const hc = D.herCap;
  const yo = H; const dOut = norm2([dR(H - 0.3), 1]);
  const Cout = [R(H), H];
  const capHer = [];
  const f1 = fillet(Cout, dOut, [-1, 0], hc.outer, 10);
  const f2 = fillet([rw, H], [-1, 0], [0, -1], hc.inner, 9);
  capHer.push(...f1, ...f2);
  const herCapStartY = capHer[0][1], herCapEndY = capHer[capHer.length - 1][1];
  // his cap (fixed): inner wall going down -> bottom going right -> outer wall going up
  const mc = D.hisCap;
  const g1 = fillet([rm, 0], [0, -1], [1, 0], mc.inner, 9);
  const g2 = fillet([R(0), 0], [1, 0], norm2([dR(0.3), 1]), mc.outer, 10);
  const capHis = [...g1, ...g2];
  const hisCapStartY = capHis[0][1], hisCapEndY = capHis[capHis.length - 1][1];
  const NOW = 16, NIW = 9, NRND = 7;

  function her(Jv) {
    const [ra, rv] = D.herInnerRound, RJ = R(Jv);
    const joint = [[rw + ra, Jv], [(rw + ra + RJ - b) / 2, Jv], [RJ - b, Jv]];
    const bevel = [[RJ - b, Jv], [R(Jv + b), Jv + b]];
    const shell = [];
    for (let i = 0; i < NOW; i++) { const y = Jv + b + ((capHer[0][1] - Jv - b) * i) / NOW; shell.push([R(y), y]); }
    shell.push(...capHer);
    for (let i = 1; i <= NIW; i++) { const y = herCapEndY + ((Jv + rv - herCapEndY) * i) / NIW; shell.push([rw, y]); }
    const round = [];
    for (let i = 0; i <= NRND; i++) { const a = Math.PI + (0.5 * Math.PI * i) / NRND; round.push([rw + ra + ra * Math.cos(a), Jv + rv + rv * Math.sin(a)]); }
    return { joint, bevel, shell, round };
  }
  function his(Jv) {
    const rt = D.hisInnerRound, RJ = R(Jv);
    const shell = [];
    for (let i = 0; i < NIW; i++) { const y = Jv - rt + ((hisCapStartY - (Jv - rt)) * i) / NIW; shell.push([rm, y]); }
    shell.push(...capHis);
    for (let i = 1; i <= NOW; i++) { const y = hisCapEndY + ((Jv - b - hisCapEndY) * i) / NOW; shell.push([R(y), y]); }
    const bevel = [[R(Jv - b), Jv - b], [RJ - b, Jv]];
    const joint = [[RJ - b, Jv], [(RJ - b + rm + rt) / 2, Jv], [rm + rt, Jv]];
    const round = arcPts(rm + rt, Jv - rt, rt, 0.5 * Math.PI, Math.PI, NRND);
    return { shell, bevel, joint, round };
  }
  return { her, his, capHer, capHis };
}

// ---------- mesh building (plain arrays) ----------
function loftPatch(sectionsByTheta, thetas, analyticNormals) {
  const N = thetas.length, K = sectionsByTheta[0].length;
  const pos = new Float32Array(N * K * 3), nor = new Float32Array(N * K * 3);
  for (let i = 0; i < N; i++) {
    const th = thetas[i], s = Math.sin(th), c = Math.cos(th), sec = sectionsByTheta[i];
    for (let k = 0; k < K; k++) {
      const [r, y] = sec[k], o = (i * K + k) * 3;
      pos[o] = r * s; pos[o + 1] = y; pos[o + 2] = r * c;
      if (analyticNormals) {
        const a = sec[Math.max(0, k - 1)], bb = sec[Math.min(K - 1, k + 1)];
        const tr = bb[0] - a[0], ty = bb[1] - a[1];
        const l = Math.hypot(tr, ty) || 1;
        const nr = ty / l, ny = -tr / l;
        nor[o] = nr * s; nor[o + 1] = ny; nor[o + 2] = nr * c;
      }
    }
  }
  const idx = new Uint32Array(N * (K - 1) * 6);
  let q = 0;
  for (let i = 0; i < N; i++) {
    const i1 = (i + 1) % N;
    for (let k = 0; k < K - 1; k++) {
      const a = i * K + k, b = i * K + k + 1, c = i1 * K + k + 1, d = i1 * K + k;
      idx[q++] = a; idx[q++] = d; idx[q++] = b;
      idx[q++] = b; idx[q++] = d; idx[q++] = c;
    }
  }
  if (!analyticNormals) computeNormals(pos, idx, nor);
  return { pos, nor, idx };
}

export function computeNormals(pos, idx, nor) {
  nor.fill(0);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) { nor[o] += nx; nor[o + 1] += ny; nor[o + 2] += nz; }
  }
  for (let o = 0; o < nor.length; o += 3) {
    const l = Math.hypot(nor[o], nor[o + 1], nor[o + 2]) || 1;
    nor[o] /= l; nor[o + 1] /= l; nor[o + 2] /= l;
  }
}

export function mergeMeshes(list) {
  let nv = 0, ni = 0;
  for (const m of list) { nv += m.pos.length; ni += m.idx.length; }
  const pos = new Float32Array(nv), nor = new Float32Array(nv), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const m of list) {
    pos.set(m.pos, ov); nor.set(m.nor, ov);
    const base = ov / 3;
    for (let i = 0; i < m.idx.length; i++) idx[oi + i] = m.idx[i] + base;
    ov += m.pos.length; oi += m.idx.length;
  }
  return { pos, nor, idx };
}

export function buildRingMeshes(M, which, Ntheta = 1800) {
  const S = makeSections(M);
  const thetas = [], secs = { joint: [], bevel: [], shell: [], round: [] };
  for (let i = 0; i < Ntheta; i++) {
    const th = (i / Ntheta) * TAU; thetas.push(th);
    const s = which === 'her' ? S.her(M.J(th)) : S.his(M.J(th));
    for (const k in secs) secs[k].push(s[k]);
  }
  return {
    shell: loftPatch(secs.shell, thetas, true),
    joint: loftPatch(secs.joint, thetas, false),
    bevel: loftPatch(secs.bevel, thetas, false),
    round: loftPatch(secs.round, thetas, false),
  };
}

// ---------- lathe (for settings / stones), placed on the ring ----------
// profile: closed CCW list of [rho, h] in the lathe's half-plane (rho >= 0), h along the local axis
export function latheMesh(profile, seg = 96, closedProfile = true) {
  const K = profile.length + (closedProfile ? 1 : 0);
  const prof = closedProfile ? [...profile, profile[0]] : profile;
  const pos = new Float32Array(seg * K * 3), nor = new Float32Array(seg * K * 3);
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < K; k++) {
      const [rho, h] = prof[k], o = (i * K + k) * 3;
      pos[o] = rho * ca; pos[o + 1] = h; pos[o + 2] = rho * sa;
    }
  }
  const idx = [];
  for (let i = 0; i < seg; i++) {
    const i1 = (i + 1) % seg;
    for (let k = 0; k < K - 1; k++) {
      const a = i * K + k, b = i * K + k + 1, c = i1 * K + k + 1, d = i1 * K + k;
      idx.push(a, b, d, b, c, d);
    }
  }
  const m = { pos, nor, idx: Uint32Array.from(idx) };
  computeNormals(m.pos, m.idx, m.nor);
  return m;
}

// local frame on the outer surface: axis follows the surface normal of R(y)
export function surfaceFrame(M, thetaDeg, y) {
  const th = thetaDeg * DEG, s = Math.sin(th), c = Math.cos(th);
  const r0 = M.R(y), slope = M.dR(y);
  let ax = [1, -slope]; const l = Math.hypot(ax[0], ax[1]); ax = [ax[0] / l, ax[1] / l];
  const axis = [ax[0] * s, ax[1], ax[0] * c];          // outward, tilted with the surface
  const tang = [c, 0, -s];                               // around the ring
  const up = [axis[1] * tang[2] - axis[2] * tang[1], axis[2] * tang[0] - axis[0] * tang[2], axis[0] * tang[1] - axis[1] * tang[0]];
  const origin = [r0 * s, y, r0 * c];
  return { origin, axis, tang, up };
}
// map lathe-local (x, h, z) -> world, where lathe axis is local +y (h)
export function placeMesh(m, F) {
  const pos = new Float32Array(m.pos.length), nor = new Float32Array(m.nor.length);
  for (let o = 0; o < m.pos.length; o += 3) {
    const x = m.pos[o], h = m.pos[o + 1], z = m.pos[o + 2];
    for (let j = 0; j < 3; j++) pos[o + j] = F.origin[j] + F.axis[j] * h + F.up[j] * x + F.tang[j] * z;
    const nx = m.nor[o], nh = m.nor[o + 1], nz = m.nor[o + 2];
    for (let j = 0; j < 3; j++) nor[o + j] = F.axis[j] * nh + F.up[j] * nx + F.tang[j] * nz;
  }
  return { pos, nor, idx: m.idx };
}

export function signedVolume(m) {
  let v = 0; const p = m.pos, I = m.idx;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return v / 6;
}

// bezel profile (closed, CCW in (rho, h)); h = 0 at the surface reference, stone girdle at hg
export function bezelProfile(dStone, kind) {
  const rs = dStone / 2;
  if (kind === 'cup') {
    const hg = 0.72, lipTop = hg + 0.24;
    return [
      [rs - 0.32, -0.7], [rs + 0.50, -0.7], [rs + 0.50, -0.35], [rs + 0.42, 0.05], [rs + 0.36, hg - 0.2],
      [rs + 0.35, lipTop - 0.08], [rs + 0.30, lipTop - 0.01], [rs + 0.22, lipTop], [rs - 0.04, lipTop - 0.02],
      [rs - 0.10, lipTop - 0.08], [rs - 0.10, hg + 0.06], [rs - 0.01, hg + 0.01], [rs - 0.01, hg - 0.04],
      [rs - 0.32, hg - 0.30],
    ];
  }
  // low collar (near flush) for his stone
  const hg = 0.06, lipTop = hg + 0.2;
  return [
    [rs - 0.3, -0.75], [rs + 0.36, -0.75], [rs + 0.34, -0.1], [rs + 0.30, lipTop - 0.08], [rs + 0.25, lipTop - 0.01],
    [rs + 0.16, lipTop], [rs - 0.03, lipTop - 0.02], [rs - 0.08, lipTop - 0.07], [rs - 0.08, hg + 0.05],
    [rs - 0.01, hg + 0.01], [rs - 0.01, hg - 0.04], [rs - 0.3, hg - 0.3],
  ];
}
export function bezelGirdleH(kind) { return kind === 'cup' ? 0.72 : 0.06; }

// round brilliant, girdle top at h = 0, axis +h; diameter D
export function brilliant(Dm) {
  const r = Dm / 2, hc = 0.162 * Dm, hp = 0.431 * Dm, tg = 0.025 * Dm, rt = 0.28 * Dm;
  const P = (rho, a, h) => [rho * Math.cos(a), h, rho * Math.sin(a)];
  const tris = [];
  const T = [], S = [], G = [], Gb = [], L = [];
  const crownH = (rho) => hc * (r - rho) / (r - rt);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    T.push(P(rt, a, hc));
    const rsS = rt + 0.52 * (r - rt);
    S.push(P(rsS, a + Math.PI / 8, crownH(rsS) * 0.98));
    const rl = 0.24 * r;
    L.push(P(rl, a + Math.PI / 8, -tg - hp * (1 - 0.24)));
  }
  for (let j = 0; j < 16; j++) { const a = (j * Math.PI) / 8; G.push(P(r, a, 0)); Gb.push(P(r, a, -tg)); }
  const C = [0, -tg - hp, 0];
  const tc = [0, hc, 0];
  for (let k = 0; k < 8; k++) {
    const k1 = (k + 1) % 8, km = (k + 7) % 8;
    tris.push([tc, T[k1], T[k]]);                                  // table
    tris.push([T[k], T[k1], S[k]]);                               // star
    tris.push([T[k], S[k], G[2 * k]]); tris.push([T[k], G[2 * k], S[km]]); // bezel kite
    tris.push([S[k], G[2 * k + 1], G[2 * k]]); tris.push([S[k], G[(2 * k + 2) % 16], G[2 * k + 1]]); // upper girdle
    tris.push([C, L[km], Gb[2 * k]]); tris.push([C, Gb[2 * k], L[k]]); // pavilion main
    tris.push([L[k], Gb[2 * k], Gb[2 * k + 1]]); tris.push([L[k], Gb[2 * k + 1], Gb[(2 * k + 2) % 16]]); // lower girdle
  }
  for (let j = 0; j < 16; j++) {
    const j1 = (j + 1) % 16;
    tris.push([G[j], G[j1], Gb[j1]]); tris.push([G[j], Gb[j1], Gb[j]]);
  }
  const pos = new Float32Array(tris.length * 9), nor = new Float32Array(tris.length * 9), idx = new Uint32Array(tris.length * 3);
  tris.forEach((t, i) => {
    t.forEach((p, j) => { pos.set(p, i * 9 + j * 3); idx[i * 3 + j] = i * 3 + j; });
  });
  const m = { pos, nor, idx };
  // orient outward: flip triangles whose normal points toward the axis centroid
  for (let i = 0; i < tris.length; i++) {
    const o = i * 9;
    const ax = pos[o], ay = pos[o + 1], az = pos[o + 2], bx = pos[o + 3], by = pos[o + 4], bz = pos[o + 5], cx = pos[o + 6], cy = pos[o + 7], cz = pos[o + 8];
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3 - (hc - hp) / 2, mz = (az + bz + cz) / 3;
    if (nx * mx + ny * my + nz * mz < 0) { // swap b,c
      pos[o + 3] = cx; pos[o + 4] = cy; pos[o + 5] = cz; pos[o + 6] = bx; pos[o + 7] = by; pos[o + 8] = bz;
    }
  }
  computeNormals(pos, idx, nor);
  return m;
}

export function buildSettings(M) {
  const D = M.D;
  const out = {};
  for (const [who, st, kind] of [['her', D.herStone, 'cup'], ['his', D.hisStone, 'collar']]) {
    const F = surfaceFrame(M, st.theta, st.y);
    let bez = latheMesh(bezelProfile(st.d, kind), 120, true);
    if (signedVolume(bez) < 0) { const I = bez.idx; for (let t = 0; t < I.length; t += 3) { const tmp = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = tmp; } computeNormals(bez.pos, bez.idx, bez.nor); }
    const stone = brilliant(st.d);
    const hg = bezelGirdleH(kind);
    // lift stone so girdle top sits at hg
    for (let o = 0; o < stone.pos.length; o += 3) stone.pos[o + 1] += hg;
    out[who] = { bezel: placeMesh(bez, F), stone: placeMesh(stone, F), frame: F };
  }
  return out;
}

// ---------- checks ----------
export function analyse(M, settings) {
  const { D, rw, rm, R, J } = M;
  const b = D.seamBevel;
  let minHer = 1e9, minHis = 1e9, minContact = 1e9, maxHerWall = 0, minHerWallJ = 1e9, maxSlope = 0, jMin = 1e9, jMax = -1e9;
  const n = 7200;
  for (let i = 0; i < n; i++) {
    const th = (i / n) * TAU, y = J(th);
    jMin = Math.min(jMin, y); jMax = Math.max(jMax, y);
    minHer = Math.min(minHer, D.H - y);
    minHis = Math.min(minHis, y);
    minContact = Math.min(minContact, R(y) - b - (rm + D.hisInnerRound));
    maxHerWall = Math.max(maxHerWall, R(y) - rw);
    minHerWallJ = Math.min(minHerWallJ, R(y) - rw);
    const y2 = J(th + TAU / n), ds = (TAU / n) * R(y);
    maxSlope = Math.max(maxSlope, Math.abs(Math.atan2(y2 - y, ds)) * 180 / Math.PI);
  }
  // setting clearance: her parts must stay above J, his below J
  const clr = {};
  for (const who of ['her', 'his']) {
    let m = 1e9;
    for (const part of ['bezel', 'stone']) {
      const p = settings[who][part].pos;
      for (let o = 0; o < p.length; o += 3) {
        const th = Math.atan2(p[o], p[o + 2]), y = p[o + 1];
        const d = who === 'her' ? y - J(th) : J(th) - y;
        m = Math.min(m, d);
      }
    }
    clr[who] = m;
  }
  return {
    rw, rm, herInnerDia: 2 * rw, hisInnerDia: 2 * rm,
    herTopWall: R(D.H) - rw, hisBodyWall: R(1.0) - rm,
    herMinHeight: minHer, hisMinHeight: minHis, jMin, jMax,
    minContactWidth: minContact, herWallAtSeam: [minHerWallJ, maxHerWall],
    maxSeamSlopeDeg: maxSlope, settingClearance: clr,
  };
}
