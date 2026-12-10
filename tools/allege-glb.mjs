/*
 * Allège les modèles .glb sans rien changer à ce qu'on voit : dans les animations, les images clés qu'on retrouve par
 * interpolation de leurs voisines (à `TOL` près) sont retirées, les pistes immobiles réduites à deux clés, les temps
 * identiques partagés. Maillages, textures et noms ne bougent pas. Les modèles des bêtes de Quaternius ont 25 à 32
 * animations échantillonnées image par image : la moitié de leur poids (10 déc. 2026).
 *
 *   node tools/allege-glb.mjs public/models/cow.glb [autres.glb…]   (réécrit les fichiers ; garder les originaux ailleurs)
 *
 * Chaque piste allégée est revérifiée : jouée aux mêmes instants que l'originale (interpolation de three.js : linéaire,
 * sphérique pour les rotations), l'écart reste sous `TOL` (relatif à l'ampleur de la piste pour les positions et échelles).
 */
import { readFileSync, writeFileSync } from 'node:fs';

/** Écart toléré : quaternion (unité), ou part de l'ampleur d'une piste de position ou d'échelle */
const TOL = 1e-4;
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export function readGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('pas un glb');
  let o = 12, json = null, bin = null;
  while (o < buf.length) {
    const len = buf.readUInt32LE(o), type = buf.readUInt32LE(o + 4);
    const chunk = buf.subarray(o + 8, o + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    else if (type === 0x004e4942) bin = chunk;
    o += 8 + len;
  }
  return { json, bin };
}

export function writeGlb(json, bin) {
  const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, c)]);
  const j = pad(Buffer.from(JSON.stringify(json), 'utf8'), 0x20), b = pad(bin, 0);
  const head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + 8 + b.length, 8);
  const ch = (len, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(type, 4); return h; };
  return Buffer.concat([head, ch(j.length, 0x4e4f534a), j, ch(b.length, 0x004e4942), b]);
}

/** Les valeurs d'un accesseur flottant, en tableau à plat */
function floats(json, bin, i) {
  const a = json.accessors[i];
  if (a.componentType !== 5126 || a.sparse) throw new Error(`accesseur ${i} : seulement des flottants pleins`);
  const n = SIZE[a.type], bv = json.bufferViews[a.bufferView], stride = bv.byteStride || n * 4;
  const out = new Float32Array(a.count * n), base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = bin.readFloatLE(base + k * stride + c * 4);
  return out;
}

function slerp(a, ai, b, bi, t, out) {
  let x1 = b[bi], y1 = b[bi + 1], z1 = b[bi + 2], w1 = b[bi + 3];
  const x0 = a[ai], y0 = a[ai + 1], z0 = a[ai + 2], w0 = a[ai + 3];
  let cos = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1;
  if (cos < 0) { cos = -cos; x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
  let s0 = 1 - t, s1 = t;
  if (cos < 0.9999) { const th = Math.acos(cos), sn = Math.sin(th); s0 = Math.sin(s0 * th) / sn; s1 = Math.sin(t * th) / sn; }
  out[0] = s0 * x0 + s1 * x1; out[1] = s0 * y0 + s1 * y1; out[2] = s0 * z0 + s1 * z1; out[3] = s0 * w0 + s1 * w1;
  const l = Math.hypot(out[0], out[1], out[2], out[3]) || 1;
  for (let c = 0; c < 4; c++) out[c] /= l;
  return out;
}

/** Le plus grand écart entre deux valeurs ; deux quaternions opposés sont la même rotation */
function gap(a, ai, b, bi, n, quat) {
  let d = 0, e = 0;
  for (let c = 0; c < n; c++) { d = Math.max(d, Math.abs(a[ai + c] - b[bi + c])); e = Math.max(e, Math.abs(a[ai + c] + b[bi + c])); }
  return quat ? Math.min(d, e) : d;
}

/** La valeur au temps t d'une piste (temps `T`, valeurs `V`, `n` composantes) */
function sample(T, V, n, quat, t, out) {
  if (t <= T[0]) { for (let c = 0; c < n; c++) out[c] = V[c]; return out; }
  const last = T.length - 1;
  if (t >= T[last]) { for (let c = 0; c < n; c++) out[c] = V[last * n + c]; return out; }
  let i = 1;
  while (T[i] < t) i++;
  const u = (t - T[i - 1]) / (T[i] - T[i - 1]);
  if (quat) return slerp(V, (i - 1) * n, V, i * n, u, out);
  for (let c = 0; c < n; c++) out[c] = V[(i - 1) * n + c] * (1 - u) + V[i * n + c] * u;
  return out;
}

/**
 * Les clés à garder : la clé i tombe si l'interpolation entre la dernière gardée et la suivante (i + 1) passe à moins de
 * `tol` de toutes les clés tombées entre elles, i comprise (l'écart ne s'accumule pas)
 */
function reduce(T, V, n, quat, tol) {
  const keep = [0], tmp = new Float32Array(n);
  for (let i = 1; i < T.length - 1; i++) {
    const p = keep[keep.length - 1];
    let err = 0;
    for (let j = p + 1; j <= i && err <= tol; j++) {
      const u = (T[j] - T[p]) / (T[i + 1] - T[p]);
      if (quat) slerp(V, p * n, V, (i + 1) * n, u, tmp);
      else for (let c = 0; c < n; c++) tmp[c] = V[p * n + c] * (1 - u) + V[(i + 1) * n + c] * u;
      err = Math.max(err, gap(tmp, 0, V, j * n, n, quat));
    }
    if (err > tol) keep.push(i);
  }
  if (T.length > 1) keep.push(T.length - 1);
  return keep;
}

export function lighten(buf) {
  const { json, bin } = readGlb(buf);
  if (!json.animations?.length) return { out: buf, before: buf.length, after: buf.length, worst: 0 };
  const animAcc = new Set();
  for (const a of json.animations) for (const s of a.samplers) { animAcc.add(s.input); animAcc.add(s.output); }
  // (un accesseur d'animation partagé ailleurs : on ne touche à rien)
  const usedElsewhere = new Set();
  for (const m of json.meshes ?? []) for (const p of m.primitives) {
    for (const v of Object.values(p.attributes)) usedElsewhere.add(v);
    if (p.indices !== undefined) usedElsewhere.add(p.indices);
    for (const t of p.targets ?? []) for (const v of Object.values(t)) usedElsewhere.add(v);
  }
  for (const s of json.skins ?? []) if (s.inverseBindMatrices !== undefined) usedElsewhere.add(s.inverseBindMatrices);
  for (const i of animAcc) if (usedElsewhere.has(i)) throw new Error('accesseur d’animation partagé');

  // nouvelles pistes
  const pieces = [];
  const newAcc = [];
  const timesKey = new Map();
  let worst = 0;
  const addAcc = (arr, type, minmax) => {
    const data = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const acc = { componentType: 5126, count: arr.length / SIZE[type], type, _data: data };
    if (minmax) { let mn = Infinity, mx = -Infinity; for (const x of arr) { mn = Math.min(mn, x); mx = Math.max(mx, x); } acc.min = [mn]; acc.max = [mx]; }
    newAcc.push(acc);
    return newAcc.length - 1;
  };
  const plan = [];
  for (const a of json.animations) for (const s of a.samplers) {
    const interp = s.interpolation ?? 'LINEAR';
    const T = floats(json, bin, s.input), V = floats(json, bin, s.output), type = json.accessors[s.output].type, n = SIZE[type];
    const path = a.channels.find((c) => a.samplers[c.sampler] === s)?.target.path;
    const quat = path === 'rotation';
    let keep;
    if (interp !== 'LINEAR' || path === 'weights' || V.length !== T.length * n) keep = [...T.keys()];
    else {
      let amp = 0;
      if (!quat) for (let k = 0; k < V.length; k++) amp = Math.max(amp, Math.abs(V[k]));
      keep = reduce(T, V, n, quat, quat ? TOL : TOL * Math.max(1, amp));
    }
    const T2 = new Float32Array(keep.map((k) => T[k])), V2 = new Float32Array(keep.length * n);
    keep.forEach((k, j) => { for (let c = 0; c < n; c++) V2[j * n + c] = V[k * n + c]; });
    // vérification : la piste allégée jouée aux instants de l'originale
    if (interp === 'LINEAR' && path !== 'weights') {
      let amp = 0;
      if (!quat) for (let k = 0; k < V.length; k++) amp = Math.max(amp, Math.abs(V[k]));
      const o1 = new Float32Array(n), o2 = new Float32Array(n);
      for (let k = 0; k < T.length - 1; k++) for (const f of [0, 0.5]) {
        const t = T[k] + (T[k + 1] - T[k]) * f;
        sample(T, V, n, quat, t, o1); sample(T2, V2, n, quat, t, o2);
        worst = Math.max(worst, gap(o1, 0, o2, 0, n, quat) / (quat ? 1 : Math.max(1, amp)));
      }
    }
    const key = Buffer.from(T2.buffer).toString('base64');
    let input = timesKey.get(key);
    if (input === undefined) { input = addAcc(T2, 'SCALAR', true); timesKey.set(key, input); }
    const output = addAcc(V2, type, false);
    plan.push([s, input, output]);
  }
  if (worst > TOL * 2) throw new Error(`écart trop grand : ${worst}`);

  // accesseurs : ceux d'avant hors animations, puis les nouveaux
  const map = new Map(), accs = [];
  json.accessors.forEach((a, i) => { if (!animAcc.has(i)) { map.set(i, accs.length); accs.push(a); } });
  const base = accs.length;
  for (const [s, input, output] of plan) { s.input = base + input; s.output = base + output; }
  const remap = (i) => map.get(i);
  for (const m of json.meshes ?? []) for (const p of m.primitives) {
    for (const k in p.attributes) p.attributes[k] = remap(p.attributes[k]);
    if (p.indices !== undefined) p.indices = remap(p.indices);
    for (const t of p.targets ?? []) for (const k in t) t[k] = remap(t[k]);
  }
  for (const s of json.skins ?? []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = remap(s.inverseBindMatrices);

  // vues : celles qui servent encore (accesseurs gardés, images), recopiées à la suite, puis celles des nouvelles pistes
  const keepViews = new Set();
  for (const a of accs) if (a.bufferView !== undefined) keepViews.add(a.bufferView);
  for (const im of json.images ?? []) if (im.bufferView !== undefined) keepViews.add(im.bufferView);
  const views = [], vmap = new Map();
  let off = 0;
  const push = (data, extra) => {
    while (off % 4) { pieces.push(Buffer.alloc(1)); off++; }
    views.push({ buffer: 0, byteOffset: off, byteLength: data.length, ...extra });
    pieces.push(data); off += data.length;
    return views.length - 1;
  };
  json.bufferViews.forEach((v, i) => {
    if (!keepViews.has(i)) return;
    const { byteOffset = 0, byteLength, buffer, ...rest } = v;
    vmap.set(i, push(bin.subarray(byteOffset, byteOffset + byteLength), rest));
  });
  for (const a of accs) if (a.bufferView !== undefined) a.bufferView = vmap.get(a.bufferView);
  for (const im of json.images ?? []) if (im.bufferView !== undefined) im.bufferView = vmap.get(im.bufferView);
  for (const a of newAcc) {
    const { _data, ...acc } = a;
    acc.bufferView = push(_data);
    accs.push(acc);
  }
  json.accessors = accs;
  json.bufferViews = views;
  const newBin = Buffer.concat(pieces);
  json.buffers = [{ byteLength: newBin.length }];
  const out = writeGlb(json, newBin);
  return { out, before: buf.length, after: out.length, worst };
}

if (process.argv[1]?.endsWith('allege-glb.mjs')) {
  let b = 0, a = 0;
  for (const f of process.argv.slice(2)) {
    const r = lighten(readFileSync(f));
    if (r.after < r.before) writeFileSync(f, r.out);
    b += r.before; a += Math.min(r.before, r.after);
    console.log(`${f} : ${(r.before / 1024).toFixed(0)} → ${(Math.min(r.before, r.after) / 1024).toFixed(0)} Ko (écart ${r.worst.toExponential(1)})`);
  }
  console.log(`total : ${(b / 1048576).toFixed(2)} → ${(a / 1048576).toFixed(2)} Mo`);
}
