import * as THREE from 'three';
import { Parts, type Glow } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import type { ModelOpts } from '../../../models';
import { Lean, H } from '../../../maquette';
import { P0, P1, dark } from '../kit';
import { cocotier, facet, soup, stone } from '../pieces';

/**
 * Les pièces des maisons mahina (kinds `house` et `garrisonHouse`, lot 12h, 24 déc. 2026). Une maison est le bâtiment le plus
 * nombreux du jeu : rien n'y bouge, 3 200 triangles de près et 250 de loin au plus. Un village mahina n'est pas une rue de
 * maisons accolées : chaque fare est seul dans son jardin. Les options de voisinage (`L`, `R`) ne servent donc qu'à varier,
 * sauf au Futur, où une passerelle relie la tour à sa voisine
 */
const PI = Math.PI;

/** `k` (0 à 3) : le tirage du jardin et des couleurs, d'après la place dans la rangée ; `s` : le côté où penche la composition */
export interface Home { K: ModelKit; f: Lean; v: number; k: number; s: number; scene: boolean; road: boolean; row: number; tier: number }
/** Le vrai tirage est dans `o.v` : la variante que reçoivent les autres dessins est ramenée à trois (`mahinaModel`) */
export function home(p: Lean['p'], K: ModelKit, o: ModelOpts): Home { const v = o.v, k = +!!o.L + 2 * +!!o.R; return { K, f: new Lean(p), v, k, s: (v + k) % 2 ? 1 : -1, scene: !!o.scene, road: !!o.F, row: o.row ?? 0, tier: o.tier ?? 0 }; }

export const FLOWERS = [0xd8484a, 0xf4f0e8, 0xf0b83a, 0xe88aa8, 0xe8743a];
const flat = (a: V3, b: V3) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-5;
const tri = (pos: number[], a: V3, b: V3, c: V3) => { if (!flat(a, b) && !flat(b, c) && !flat(a, c)) pos.push(...a, ...b, ...c); };
/** Coins d'un pan vus de dehors : bas gauche, bas droite, haut droite, haut gauche (les deux du haut peuvent se confondre) */
export type Quad = [V3, V3, V3, V3];
/** Un point du pan : `u` en travers, `w` en montant (0 à 1), `n` au-dessus */
export function plane([a, b, c, d]: Quad) {
  const at = (u: number, w: number, n = 0): V3 => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - w) + (d[i] * (1 - u) + c[i] * u) * w + N[i] * n) as V3;
  const e = [0, 1, 2].map((i) => b[i] - a[i]), g = [0, 1, 2].map((i) => (c[i] + d[i]) / 2 - (a[i] + b[i]) / 2), N = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], L = Math.hypot(...N) || 1; for (let i = 0; i < 3; i++) N[i] /= L;
  return at;
}
/**
 * Pan de palmes ou de roseaux : `rows` rangs de `n` bottes inégales qui se recouvrent, l'égout effiloché, le dessous sombre.
 * 2 triangles par botte, 2 de plus au bord. Pour tout toit à pans droits, là où `palmRoof` fait les bouts ronds
 */
export function thatch(f: Lean, q: Quad, rows: number, n: number, c: number, seed = 1, o: { lift?: number; light?: number } = {}) {
  const at = plane(q), lift = o.lift ?? 0.013, tints = [c, dark(c, 0.88), new THREE.Color(c).lerp(new THREE.Color(o.light ?? P0.thatchL), 0.45).getHex(), dark(c, 0.95)], T: number[][] = tints.map(() => []), lip: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const r = (k: number) => H(i * 7 + k, seed + j * 5), u0 = i / n, u1 = (i + 1) / n, w0 = j / rows - (j ? 0.12 : 0.03) / rows - r(1) * 0.16 / rows, w1 = (j + 1) / rows, l = lift * (0.8 + r(2) * 0.5);
    const a = at(u0, w0, l), b = at(u1, w0, l), d = at(u1, w1, 0.001), e = at(u0, w1, 0.001), k = T[Math.floor(r(3) * 4)]; tri(k, a, b, d); tri(k, a, d, e);
    if (!j) { const a2 = at(u0, w0, -0.004), b2 = at(u1, w0, -0.004); tri(lip, a2, b2, b); tri(lip, a2, b, a); }
  }
  T.forEach((t, i) => soup(f, t, 0, 0, 0, tints[i])); soup(f, lip, 0, 0, 0, dark(c, 0.55)); facet(f, [at(0, 0, -0.004), at(0, 1, -0.004), at(1, 1, -0.004), at(1, 0, -0.004)], dark(c, 0.5));
}
/** Pan de tôle peinte : une feuille sur deux plus sombre, une rouillée de temps en temps, le bord, le dessous. 4 triangles par feuille */
export function tin(f: Lean, q: Quad, n: number, c: number, seed = 1, rust = 0.08) {
  const at = plane(q), tones: number[][] = [[], [], []], lip: number[] = [];
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, h = i % 2 ? 0.009 : 0.005, k = tones[H(i, seed) < rust ? 2 : i % 2], a = at(u0, -0.01, h), b = at(u1, -0.01, h), d = at(u1, 1, h), e = at(u0, 1, h); tri(k, a, b, d); tri(k, a, d, e); const a2 = at(u0, -0.01, -0.005), b2 = at(u1, -0.01, -0.005); tri(lip, a2, b2, b); tri(lip, a2, b, a); }
  soup(f, tones[0], 0, 0, 0, c); soup(f, tones[1], 0, 0, 0, dark(c, 0.86)); soup(f, tones[2], 0, 0, 0, new THREE.Color(c).lerp(new THREE.Color(0x9a5a3c), 0.6).getHex()); soup(f, lip, 0, 0, 0, dark(c, 0.6)); facet(f, flat(at(0, 1), at(1, 1)) ? [at(0, 0, 0.003), at(1, 0, 0.003), at(1, 1, 0.003)] : [at(0, 0, 0.003), at(1, 0, 0.003), at(1, 1, 0.003), at(0, 1, 0.003)], dark(c, 0.8)); facet(f, [at(0, 0, -0.005), at(0, 1, -0.005), at(1, 1, -0.005), at(1, 0, -0.005)], dark(c, 0.5));
}
/** Pan uni, pour la version de loin (visible des deux côtés) */
export function plain(f: Lean, q: Quad, c: number) { facet(f, flat(q[2], q[3]) ? [q[0], q[1], q[2]] : q, c, true); }
/** Les deux pans d'un toit droit : faîte le long de z si `ry` vaut 0 (pignon sur la rue), de z0 à z1, demi-largeur `w`, de l'égout `y` au faîte `y + h`. `rise` : ce que le faîte monte vers l'avant */
export function pans(x: number, y: number, z0: number, z1: number, w: number, h: number, rise = 0): [Quad, Quad] {
  return [[[x + w, y, z1], [x + w, y, z0], [x, y + h, z0], [x, y + h + rise, z1]], [[x - w, y, z0], [x - w, y, z1], [x, y + h + rise, z1], [x, y + h, z0]]];
}
/** Les quatre pans d'un toit en pavillon : demi-largeurs à l'égout (`w`, `d`) et au faîte (`rw`, `rd`). Devant, droite, derrière, gauche */
export function hips(x: number, y: number, z: number, w: number, d: number, h: number, rw = 0, rd = 0): [Quad, Quad, Quad, Quad] {
  const e = (a: number, b: number): V3 => [x + a * w, y, z + b * d], r = (a: number, b: number): V3 => [x + a * rw, y + h, z + b * rd];
  return [[e(-1, 1), e(1, 1), r(1, 1), r(-1, 1)], [e(1, 1), e(1, -1), r(1, -1), r(1, 1)], [e(1, -1), e(-1, -1), r(-1, -1), r(1, -1)], [e(-1, -1), e(-1, 1), r(-1, 1), r(-1, -1)]];
}
/** Perche entre deux points. 8 triangles */
export function rod(f: Lean, a: V3, b: V3, r = 0.007, c: number = P0.postD, glow: Glow = false) { f.tube(a, b, r, c, glow, 4); }
/** Étoffe vue des deux côtés. 4 triangles */
export function sheetOf(f: Lean, q: V3[], c: number, back = 0.8) { facet(f, q, c); facet(f, [...q].reverse(), dark(c, back)); }

/**
 * Façade de roseaux ou de bambous, face à +z tourné de `ry` : le fond, `n` montants, la lumière qui passe entre eux (`gaps`), la
 * porte ouverte (`door` : son centre, `dw` sa largeur) et son store relevé. 4 + 4 par montant + 2 par jour + 14 pour la porte
 */
export function reeds(f: Lean, x: number, y: number, z: number, w: number, h: number, ry: number, n: number, o: { c?: number; post?: number; gaps?: number; door?: number; dw?: number; glow?: number; screen?: number } = {}) {
  const g = f.sub(x, z, ry), c = o.c ?? P1.mat, dw = o.dw ?? 0.09; g.shell('dtblr', w, h, 0.004, 0, y, 0, c); for (let i = 0; i <= n; i++) { const u = -w / 2 + (i * w) / n; if (o.door !== undefined && Math.abs(u - o.door) < dw / 2) continue; g.plate(0.009, h, 0.008, u, y, 0.004, i % 2 ? dark(c, 0.7) : o.post ?? P0.post); }
  for (let i = 0; i < (o.gaps ?? 0); i++) { const u = -w / 2 + ((i * 2 + 1.5) * w) / n; if (o.door !== undefined && Math.abs(u - o.door) < dw / 2 + 0.02) continue; g.shell('rlbdt', Math.min(0.022, (w / n) * 0.4), h * 0.5, 0.001, u, y + h * 0.28, 0.0035, o.glow ?? 0xffb868, true); }
  if (o.door === undefined) return; g.shell('rlbdt', dw, h * 0.88, 0.001, o.door, y, 0.004, 0x2a201a); g.shell('rlbdt', dw * 0.72, h * 0.6, 0.001, o.door, y + 0.002, 0.0055, o.glow ?? 0xffa85a, true); g.shell('b', dw + 0.02, 0.05, 0.004, o.door, y + h * 0.8, 0.014, o.screen ?? P0.thatchL);
}

/** Dessine à part, puis penche le tout : `a` radians autour de z et `b` autour de x, au point `o`, monté de `dy` */
export function tilted(f: Lean, o: V3, a: number, b: number, dy: number, draw: (g: Lean) => void) {
  const q = new Parts(), [x, y, z] = f.w(...o); draw(new Lean(q, f.x0, f.z0, f.ry, f.k, f.base));
  const M = new THREE.Matrix4().makeTranslation(x, y + dy, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(b, 0, a))).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z)); for (const g of q.body) f.p.body.push(g.applyMatrix4(M)); for (const g of q.glow) f.p.glow.push(g.applyMatrix4(M));
}

// ---------- Le jardin ----------

/** Cocotier du jardin : il penche vers la case, pour que son bouquet n'en sorte pas. 126 triangles, 26 de loin */
export function palm(f: Lean, x: number, z: number, h: number, seed: number, o: { leaf?: number; crown?: number; far?: boolean; nuts?: boolean } = {}) { const S = o.crown ?? 0.185, m = 0.5 - S * 1.18, c = (u: number) => Math.max(-m, Math.min(m, u)), dx = c(x) - x, dz = c(z) - z; cocotier(f, x, z, h, seed, { ...o, crown: S, lean: Math.hypot(dx, dz), ry: Math.atan2(-dz, dx) }); }

/** Four de terre : l'anneau de pierres, les feuilles et la braise dessous. 60 triangles */
export function umu(f: Lean, x: number, z: number, seed = 1) { for (let i = 0; i < 6; i++) { const a = i * 1.05; stone(f, x + Math.cos(a) * 0.052, 0, z + Math.sin(a) * 0.052, 0.02, i % 2 ? P0.basalt : P0.basaltL, seed + i); } f.cone(0.046, 0.034, 6, x, 0.004, z, 0x6f8a3e); f.add(new THREE.CircleGeometry(0.05, 6).rotateX(-PI / 2), x, 0.006, z, 0xe8602a, true); }
/** Bananier : le tronc, six feuilles pliées. 46 triangles */
export function banana(f: Lean, x: number, z: number, h: number, seed: number, c = 0x6fa03e) {
  f.wall(0.012, 0.017, h, 5, x, 0, z, 0x9aa05a); const A: number[] = [], B: number[] = [];
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + H(k, seed) * 0.5, l = h * (0.42 + H(k, seed + 1) * 0.16), ca = Math.cos(a), sa = Math.sin(a), w = 0.03 + h * 0.05, P: V3 = [x, h - 0.01, z], M = (v: number): V3 => [x + ca * l * 0.5 - sa * v, h + 0.07 - Math.abs(v) * 0.7, z + sa * l * 0.5 + ca * v], E: V3 = [x + ca * l, h * 0.86, z + sa * l], T = k % 2 ? A : B; for (const [p, q] of [[M(w), M(-w)], [M(-w), M(w)]]) { tri(T, P, p, q); tri(T, q, p, E); } }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, dark(c, 0.85));
}
/** Carré de taros : la terre (ou l'eau sombre), les grandes feuilles en cœur sur leur tige. 10 + 8 par plant */
export function taros(f: Lean, x: number, z: number, w: number, d: number, n: number, seed: number, wet = false) {
  f.shell('b', w, 0.014, d, x, 0, z, wet ? P0.basalt : 0x7a5a42); if (wet) f.shell('rlbdf', w - 0.03, 0.001, d - 0.03, x, 0.0145, z, 0x4a6a78);
  const A: number[] = [], B: number[] = [], m = Math.max(1, Math.round(Math.sqrt((n * w) / d)));
  for (let i = 0; i < n; i++) { const u = x - w / 2 + (((i % m) + 0.5) * w) / m, q = z - d / 2 + ((Math.floor(i / m) + 0.5) * d) / Math.ceil(n / m), h = 0.05 + H(i, seed) * 0.035, a = H(i, seed + 1) * 6.3, ca = Math.cos(a), sa = Math.sin(a), at = (l: number, v: number, y: number): V3 => [u + ca * l - sa * v, y, q + sa * l + ca * v], T = i % 2 ? A : B; rod(f, [u, 0.01, q], [u, h, q], 0.0028, 0x8a5a4a); const e = at(0.05, 0, h - 0.018), b = at(-0.024, 0, h + 0.004), l = at(-0.012, 0.032, h + 0.008), r = at(-0.012, -0.032, h + 0.008); tri(T, b, l, e); tri(T, b, e, r); tri(T, b, e, l); tri(T, b, r, e); }
  soup(f, A, 0, 0, 0, 0x5f9a48); soup(f, B, 0, 0, 0, 0x4f8a3e);
}
/** Rangs de patates douces : les buttes et leurs feuilles. 13 triangles par butte */
export function mounds(f: Lean, x: number, z: number, n: number, m: number, seed: number, ry = 0) { const g = f.sub(x, z, ry), A: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = (i - (n - 1) / 2) * 0.062, w = (j - (m - 1) / 2) * 0.06; g.cone(0.028, 0.024, 5, u, 0, w, 0x7a5a42); for (let k = 0; k < 4; k++) { const a = k * 1.57 + H(i * 3 + j, seed) * 2, c = Math.cos(a), s = Math.sin(a); tri(A, [u, 0.024, w], [u + c * 0.026 - s * 0.011, 0.034, w + s * 0.026 + c * 0.011], [u + c * 0.03 + s * 0.011, 0.022, w + s * 0.03 - c * 0.011]); tri(A, [u, 0.024, w], [u + c * 0.03 + s * 0.011, 0.022, w + s * 0.03 - c * 0.011], [u + c * 0.026 - s * 0.011, 0.034, w + s * 0.026 + c * 0.011]); } } soup(g, A, 0, 0, 0, 0x5f9040); }
/** Pieux pointus en ligne, de `a` à `b` au sol, liés par une lisse. 8 par pieu */
export function stakes(f: Lean, a: [number, number], b: [number, number], n: number, h: number, seed: number, c: number = P0.postD) { for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = h * (0.86 + H(i, seed) * 0.28); f.wall(0.011, 0.012, y, 4, x, 0, z, i % 2 ? c : dark(c, 0.86)); f.cone(0.0115, 0.03, 4, x, y, z, dark(c, 1.25)); } rod(f, [a[0], h * 0.6, a[1]], [b[0], h * 0.6, b[1]], 0.006, dark(c, 0.75)); }
/** Hibiscus ou tiaré : la boule de feuilles et ses fleurs. 52 triangles */
export function hibiscus(f: Lean, x: number, z: number, r: number, c: number) { f.ball(r, x, r * 0.75, z, 0x5a9446, false, 1, 0.9, 1); for (let i = 0; i < 4; i++) { const a = i * 1.7 + x * 9; f.add(new THREE.OctahedronGeometry(r * 0.26), x + Math.cos(a) * r * 0.75, r * (1.0 + (i % 2) * 0.45), z + Math.sin(a) * r * 0.75, c); } }
/** Linge et étoffes sur une corde, le long de x tourné de `ry` : `cols`, une couleur par pièce. 24 + 4 par pièce */
export function laundry(f: Lean, x: number, z: number, w: number, ry: number, cols: number[], y = 0.2, post: number = P0.postD) {
  const g = f.sub(x, z, ry), n = cols.length; for (const e of [-1, 1]) rod(g, [(e * w) / 2, 0, 0], [(e * w) / 2 - e * 0.006, y + 0.02, 0], 0.006, post); g.shell('bd', w, 0.003, 0.003, 0, y, 0, P0.sennit);
  cols.forEach((c, i) => { const a = -w / 2 + ((i + 0.12) * w) / n, b = -w / 2 + ((i + 0.88) * w) / n, h = y * (0.45 + H(i, 7) * 0.25), d = (i % 2 ? -1 : 1) * 0.012; sheetOf(g, [[a, y - h, d], [b, y - h, -d * 0.4], [b, y + 0.002, 0], [a, y + 0.002, 0]], c, 0.86); });
}
/** Séchoir à poissons : deux fourches, la perche, les poissons fendus. 32 + 8 par poisson */
export function fishes(f: Lean, x: number, z: number, w: number, ry: number, n = 5, y = 0.17) { const g = f.sub(x, z, ry); for (const e of [-1, 1]) for (const t of [-1, 1]) rod(g, [(e * w) / 2, 0, t * 0.03], [(e * w) / 2, y + 0.02, -t * 0.006], 0.005, P0.postD); rod(g, [-w / 2 - 0.02, y, 0], [w / 2 + 0.02, y, 0], 0.005, P0.bamboo); for (let i = 0; i < n; i++) g.add(new THREE.OctahedronGeometry(0.02).scale(0.5, 1.5, 0.32), -w / 2 + ((i + 0.5) * w) / n, y - 0.034, 0, [0xb8a890, 0xc88a6a, 0x9aa0a4][i % 3], false, 0, 0, 0.3); }
/** Filet pendu, ses mailles et ses flotteurs. 40 triangles */
export function net(f: Lean, x: number, z: number, w: number, ry: number, y = 0.19, c = 0xb0a488) {
  const g = f.sub(x, z, ry), B: number[] = []; for (const e of [-1, 1]) rod(g, [(e * w) / 2, 0, 0], [(e * w) / 2, y + 0.02, 0], 0.006, P0.postD);
  sheetOf(g, [[-w / 2, 0.03, 0.012], [0, 0.012, 0.02], [w / 2, 0.03, 0.012], [w / 2, y, 0], [0, y - 0.035, 0], [-w / 2, y, 0]], c); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const u = -w * 0.42 + i * w * 0.17, q = u + e * w * 0.16; tri(B, [u - 0.0025, 0.035, 0.0165], [u + 0.0025, 0.035, 0.0165], [Math.max(-w / 2, Math.min(w / 2, q)), y - 0.034, 0.003]); }
  soup(g, B, 0, 0, 0, dark(c, 0.6)); for (let i = 0; i < 3; i++) g.add(new THREE.OctahedronGeometry(0.012), -w * 0.3 + i * w * 0.3, y - 0.012 - (i === 1 ? 0.016 : 0), 0.006, 0x8a5a34);
}
/** Cadre où sèche un tapa peint : deux perches, l'étoffe, ses dents. 40 triangles environ */
export function tapaFrame(f: Lean, x: number, z: number, w: number, ry: number, y = 0.22, k = 0) {
  const g = f.sub(x, z, ry), A: number[] = [], B: number[] = [], h = y - 0.045; for (const e of [-1, 1]) rod(g, [(e * (w + 0.02)) / 2, 0, 0], [(e * (w + 0.02)) / 2, y + 0.012, 0], 0.006, P0.postD); rod(g, [-w / 2 - 0.02, y, 0], [w / 2 + 0.02, y, 0], 0.005, P0.post);
  sheetOf(g, [[-w / 2, 0.045, 0.004], [w / 2, 0.045, 0.004], [w / 2, y, 0.004], [-w / 2, y, 0.004]], P0.tapa, 0.9); const n = 4, d = w / n;
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * d, v = 0.045 + ((r + 0.5) * h) / 3, t = h * 0.12, q = r % 2 ? A : B, e = (i + r + k) % 2 ? 1 : -1; if (e > 0) tri(q, [u - d * 0.4, v - t, 0.006], [u + d * 0.4, v - t, 0.006], [u, v + t, 0.006]); else tri(q, [u - d * 0.4, v + t, 0.006], [u, v - t, 0.006], [u + d * 0.4, v + t, 0.006]); }
  soup(g, A, 0, 0, 0, P0.tapaBrown); soup(g, B, 0, 0, 0, P0.tapaBlack);
}
/** Nattes roulées. 16 triangles l'une */
export function rolls(f: Lean, x: number, z: number, ry: number, n = 3, y = 0) { const g = f.sub(x, z, ry); for (let i = 0; i < n; i++) { const w = i === 2 ? 0 : (i - 0.5) * 0.034, h = y + (i === 2 ? 0.046 : 0.017); g.tube([-0.07, h, w], [0.07, h, w], 0.0165, i % 2 ? P1.mat : P0.thatchL, false, 6); for (const e of [-1, 1]) g.add(new THREE.CircleGeometry(0.0155, 4).rotateY((e * PI) / 2), e * 0.0702, h, w, dark(P1.mat, 0.65)); } }
/** Échelle de perches, d'un pied à un appui. 8 par montant, 8 par barreau */
export function ladder(f: Lean, a: V3, b: V3, n: number, w = 0.045, c: number = P0.post) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, u = (-(b[2] - a[2]) / L) * w / 2, q = ((b[0] - a[0]) / L) * w / 2; for (const e of [-1, 1]) rod(f, [a[0] + e * u, a[1], a[2] + e * q], [b[0] + e * u, b[1], b[2] + e * q], 0.005, c); for (let i = 1; i <= n; i++) { const t = i / (n + 1), p = (e: number): V3 => [a[0] + (b[0] - a[0]) * t + e * u, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + e * q]; rod(f, p(-1), p(1), 0.004, dark(c, 0.85)); } }
/** Enfant ou adulte de loin : le corps et la tête. 12 triangles */
export function dot(f: Lean, x: number, y: number, z: number, h: number, c: number) { f.shell('bd', 0.055, h * 0.68, 0.045, x, y, z, c); f.shell('bd', 0.034, h * 0.32, 0.034, x, y + h * 0.68, z, 0x6a4632); }
