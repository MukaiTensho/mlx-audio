import { buildModel, buildSettings, buildRingMeshes, mergeMeshes, signedVolume, analyse } from './src/design.js';
import fs from 'fs';
const M = buildModel(), S = buildSettings(M);
function writeSTL(file, m, name) {
  const nt = m.idx.length / 3, buf = Buffer.alloc(84 + nt * 50);
  buf.write(name.padEnd(80, ' ').slice(0, 80), 0, 'ascii'); buf.writeUInt32LE(nt, 80);
  let o = 84; const p = m.pos;
  for (let t = 0; t < nt; t++) {
    const a = m.idx[3 * t] * 3, b = m.idx[3 * t + 1] * 3, c = m.idx[3 * t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    // STL convention: Z up. model is Y up -> (x, -z, y)
    const conv = (i) => [p[i], -p[i + 2], p[i + 1]];
    for (const v of [[nx / l, -nz / l, ny / l], conv(a), conv(b), conv(c)]) { buf.writeFloatLE(v[0], o); buf.writeFloatLE(v[1], o + 4); buf.writeFloatLE(v[2], o + 8); o += 12; }
    buf.writeUInt16LE(0, o); o += 2;
  }
  fs.writeFileSync(file, buf);
}
function boundaryEdges(m) {
  const key = (i) => `${Math.round(m.pos[3 * i] * 1e4)},${Math.round(m.pos[3 * i + 1] * 1e4)},${Math.round(m.pos[3 * i + 2] * 1e4)}`;
  const ids = new Map(), vid = new Int32Array(m.pos.length / 3);
  for (let i = 0; i < vid.length; i++) { const k = key(i); if (!ids.has(k)) ids.set(k, ids.size); vid[i] = ids.get(k); }
  const E = new Map();
  for (let t = 0; t < m.idx.length; t += 3) for (let j = 0; j < 3; j++) {
    const a = vid[m.idx[t + j]], b = vid[m.idx[t + (j + 1) % 3]]; if (a === b) continue;
    const k = a < b ? a + ',' + b : b + ',' + a; E.set(k, (E.get(k) || 0) + 1);
  }
  let open = 0, over = 0; for (const c of E.values()) { if (c === 1) open++; if (c > 2) over++; }
  return { open, over };
}
fs.mkdirSync('stl', { recursive: true });
for (const w of ['her', 'his']) {
  const p = buildRingMeshes(M, w, 1440);
  const body = mergeMeshes([p.shell, p.bevel, p.round, p.joint]);
  console.log(w, 'body volume', signedVolume(body).toFixed(1), 'mm3', 'edges', JSON.stringify(boundaryEdges(body)), 'bezel', JSON.stringify(boundaryEdges(S[w].bezel)), signedVolume(S[w].bezel).toFixed(1));
  writeSTL(`stl/${w === 'her' ? 'women_ring_top' : 'men_ring_bottom'}.stl`, mergeMeshes([body, S[w].bezel]), `broken-souls ${w} ring, mm, Z up`);
  writeSTL(`stl/${w === 'her' ? 'women_stone_3.8mm' : 'men_stone_3.3mm'}.stl`, S[w].stone, `broken-souls ${w} stone, mm`);
}
console.log(JSON.stringify(analyse(M, S)));
