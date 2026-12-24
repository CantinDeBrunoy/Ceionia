import * as THREE from 'three';
import type { Glow } from '../../parts';
import type { ModelKit, V3 } from '../../frame';
import { Lean, H } from '../../maquette';
import { P0, P1, P2, P3, P4, P5, dark, perim } from './kit';

/**
 * Les pièces communes des bâtiments mahina façon maquette (lots 12, 24 déc. 2026) : les formes signatures de `kit.ts`,
 * redessinées dans le repère `Lean`, sans faces cachées. Toutes prennent un repère `f`, puis leur place (x, y, z) : y = 0 au
 * sol, façade vers +z. Le nombre de triangles est écrit au-dessus de chacune. Une grande masse a aussi sa version de loin :
 * la même fonction, avec `far: true`, à dessiner dans `K.far()`.
 * On ajoute des pièces et des options, on ne change plus une signature : huit lots s'en servent
 */
const PI = Math.PI;
type Pt = [number, number];

// ---------- Les aides ----------

/** Le même repère, monté de `y` (dessiner sur une terrasse, un plancher) */
export function up(f: Lean, y: number): Lean { return new Lean(f.p, f.x0, f.z0, f.ry, f.k, f.base + y * f.k); }

/** Triangles donnés en vrac (positions locales à la suite), posés en (x, y, z) et tournés de `ry` */
export function soup(f: Lean, pos: number[], x: number, y: number, z: number, color: number, glow: Glow = false, ry = 0) {
  if (!pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  f.add(g, x, y, z, color, glow, 0, 0, ry);
}

/** Facette plane et convexe (toile, planche, fanion), vue du côté où ses points tournent à l'envers des aiguilles ; `both` : des deux côtés */
export function facet(f: Lean, pts: V3[], color: number, both = false, glow: Glow = false) {
  const pos: number[] = [];
  for (let i = 1; i + 1 < pts.length; i++) { pos.push(...pts[0], ...pts[i], ...pts[i + 1]); if (both) pos.push(...pts[0], ...pts[i + 1], ...pts[i]); }
  soup(f, pos, 0, 0, 0, color, glow);
}

/**
 * Coque en stade : un profil [rayon, hauteur] tourné autour d'un faîte de longueur `m` (le long de x). Le profil se lit de bas
 * en haut, vu du dehors ; écrit de haut en bas, on le voit du dedans (dessous d'un avant-toit, fond d'une coque).
 * 2 × (points du tour) par anneau, moitié moins pour un anneau qui finit à 0
 */
export function pod(f: Lean, x: number, y: number, z: number, m: number, prof: Pt[], color: number, o: { segs?: number; ry?: number; glow?: Glow; cap?: boolean } = {}) {
  const rings = prof.map(([r, h]) => ends(m, r, o.segs ?? 4).map(([a, b]): V3 => [a, h, b])), pos: number[] = [];
  for (let k = 0; k + 1 < rings.length; k++) wrap(pos, rings[k], rings[k + 1]);
  if (o.cap) lid(pos, rings[rings.length - 1]);
  soup(f, pos, x, y, z, color, o.glow, o.ry);
}
/** Le tour d'un stade, sans recouper les côtés droits */
function ends(m: number, r: number, segs: number): Pt[] {
  const out: Pt[] = [];
  for (const s of [1, -1]) for (let i = 0; i <= segs; i++) { if (m < 1e-3 && i === segs) continue; const a = (s > 0 ? -PI / 2 : PI / 2) + (i / segs) * PI; out.push([(s * m) / 2 + r * Math.cos(a), r * Math.sin(a)]); }
  return out;
}
/** Le tour d'un stade, les côtés droits recoupés tous les 11 cm (`perim` de kit.ts : tous les 8) */
function rim(m: number, r: number, segs: number): Pt[] {
  const out: Pt[] = [], ns = m > 0.01 ? Math.max(1, Math.round(m / 0.11)) : 1;
  for (const s of [1, -1]) {
    for (let i = 0; i <= segs; i++) { const a = (s > 0 ? -PI / 2 : PI / 2) + (i / segs) * PI; out.push([(s * m) / 2 + r * Math.cos(a), r * Math.sin(a)]); }
    for (let k = 1; k < ns; k++) out.push([s * (m / 2 - (k * m) / ns), s * r]);
  }
  return out;
}
const flat = (a: V3, b: V3) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-5;
const tri = (pos: number[], a: V3, b: V3, c: V3) => { if (!flat(a, b) && !flat(b, c) && !flat(a, c)) pos.push(...a, ...b, ...c); };
/** Une bande entre deux anneaux de même nombre de points */
function wrap(pos: number[], A: V3[], B: V3[]) { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; tri(pos, A[i], B[i], A[j]); tri(pos, A[j], B[i], B[j]); } }
function lid(pos: number[], R: V3[]) { const c: V3 = [0, R[0][1], 0]; for (let i = 0; i < R.length; i++) tri(pos, c, R[(i + 1) % R.length], R[i]); }

/** Ligature de fibre autour d'une perche de rayon `r` qui va de `a` à `b`, à la fraction `t` : noire et rouge, ou de sennit. 24 triangles */
export function lash(f: Lean, a: V3, b: V3, t: number, r: number, cols: number[] = [P2.lashBlack, P2.lashRed, P2.lashBlack], w = 0.009) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, at = (s: number): V3 => [a[0] + (d[0] * s) / L, a[1] + (d[1] * s) / L, a[2] + (d[2] * s) / L];
  cols.forEach((c, i) => { const s = t * L + (i - cols.length / 2) * w; f.tube(at(s), at(s + w), r * 1.3, c, false, 4); });
}

// ---------- La pierre et le bois ----------

/**
 * Paepae : la plateforme de basalte. Bloc sombre, dalle du dessus, assises de pierres claires sur la façade et les côtés,
 * marche devant. 80 à 150 triangles, 10 de loin. `top` : la dalle (basalte clair, corail…) ; `body` : la pierre
 */
export function paepae(f: Lean, x: number, z: number, w: number, d: number, h: number, seed: number, o: { top?: number; body?: number; step?: number | false; far?: boolean } = {}) {
  const body = o.body ?? P0.basalt, top = o.top ?? P0.basaltL;
  if (o.far) { f.shell('bt', w, h, d, x, 0, z, body); f.shell('bfdrl', w, h, d, x, 0, z, top); return; }
  f.shell('bt', w, h, d, x, 0, z, body);
  f.shell('b', w + 0.012, 0.012, d + 0.012, x, h, z, top);
  const stones = (g: Lean, len: number, out: number) => {
    const n = Math.max(2, Math.round(len / 0.1));
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + ((i + 0.5) * len) / n, hh = h * (0.42 + H(i, seed) * 0.4);
      g.plate(len / n - 0.014, hh, 0.012, u, (h - hh) * H(i, seed + 1), out, i % 2 ? dark(body, 1.35) : dark(body, 0.8));
    }
  };
  stones(f.sub(x, z), w, d / 2);
  for (const s of [-1, 1]) stones(f.sub(x, z, (s * PI) / 2), d, w / 2);
  if (o.step !== false) f.shell('bd', o.step ?? 0.18, h * 0.5, 0.06, x, 0, z + d / 2 + 0.03, dark(top, 1.1));
}

/** Poteau de bois sculpté : fût, trois entailles claires, tête en chevrons. 60 triangles. Un gardien sobre, jamais grimaçant : `face` ajoute deux yeux de nacre (4) */
export function carvedPost(f: Lean, x: number, y: number, z: number, h: number, r = 0.016, o: { c?: number; face?: boolean; top?: boolean } = {}) {
  const c = o.c ?? P1.carved, d = dark(c, 0.68);
  f.wall(r, r * 1.1, h, 6, x, y, z, c);
  for (const t of [0.26, 0.52, 0.78]) f.wall(r * 1.2, r * 1.2, 0.014, 5, x, y + h * t, z, d);
  if (o.top === false) return;
  f.wall(r * 1.5, r * 1.05, 0.036, 5, x, y + h, z, d); f.cone(r * 1.5, 0.03, 5, x, y + h + 0.036, z, c);
  if (o.face) for (const s of [-1, 1]) f.shell('btrld', 0.008, 0.008, 0.002, x + s * r * 0.5, y + h + 0.016, z + r * 1.35, P1.nacre);
}

/** Rang de poteaux autour d'un stade (fare ouvert, pilotis) : 10 triangles par poteau */
export function posts(f: Lean, x: number, y: number, z: number, m: number, r: number, h: number, o: { n?: number; t?: number; c?: number; skip?: (a: number, b: number) => boolean } = {}) {
  const pts = perim(m, r, o.n ?? 3), t = o.t ?? 0.011;
  for (const [a, b] of pts) if (!o.skip?.(a, b)) f.wall(t, t * 1.15, h, 5, x + a, y, z + b, o.c ?? P0.post);
}

/**
 * Frise de tapa sur une façade droite : bande crème et dents brunes et noires tête-bêche (ou des losanges). Le dos est vide.
 * 4 triangles, et 1 par dent (2 par losange)
 */
export function tapaBand(f: Lean, x: number, y: number, z: number, len: number, h = 0.03, o: { ry?: number; kind?: 'dents' | 'losanges'; base?: number; a?: number; b?: number } = {}) {
  const g = f.sub(x, z, o.ry ?? 0), n = Math.max(2, Math.round(len / (h * 1.15))), w = len / n, A: number[] = [], B: number[] = [];
  g.plate(len, h, 0.006, 0, y, 0, o.base ?? P0.tapa);
  for (let i = 0; i < n; i++) {
    const u = -len / 2 + (i + 0.5) * w, k = w * 0.42, t = h * 0.4, q = i % 2 ? A : B, z1 = 0.0045;
    if (o.kind === 'losanges') q.push(u - k, 0, z1, u, -t, z1, u + k, 0, z1, u - k, 0, z1, u + k, 0, z1, u, t, z1);
    else if (i % 2) q.push(u - k, -t, z1, u + k, -t, z1, u, t, z1); else q.push(u - k, t, z1, u, -t, z1, u + k, t, z1);
  }
  soup(g, A, 0, y + h / 2, 0, o.a ?? P0.tapaBrown); soup(g, B, 0, y + h / 2, 0, o.b ?? P0.tapaBlack);
}
/** Frise de tapa autour d'un mur arrondi (stade de longueur `m`, rayon `r`) : 3 triangles par pan */
export function tapaRing(f: Lean, x: number, y: number, z: number, m: number, r: number, h = 0.03, o: { segs?: number; ry?: number; base?: number; a?: number; b?: number } = {}) {
  const segs = o.segs ?? 8, lo = perim(m, r + 0.003, segs), hi = perim(m, r + 0.0045, segs), A: number[] = [], B: number[] = [], C: number[] = [];
  wrap(C, lo.map(([a, b]): V3 => [a, 0, b]), lo.map(([a, b]): V3 => [a, h, b]));
  hi.forEach((a, i) => {
    const b = hi[(i + 1) % hi.length], mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lx = (t: number): Pt => [mid[0] + (a[0] - mid[0]) * t, mid[1] + (a[1] - mid[1]) * t], p = lx(0.84), q = lx(-0.84), y0 = h * 0.1, y1 = h * 0.9;
    if (i % 2) A.push(p[0], y0, p[1], mid[0], y1, mid[1], q[0], y0, q[1]); else B.push(p[0], y1, p[1], q[0], y1, q[1], mid[0], y0, mid[1]);
  });
  soup(f, C, x, y, z, o.base ?? P0.tapa, false, o.ry); soup(f, A, x, y, z, o.a ?? P0.tapaBrown, false, o.ry); soup(f, B, x, y, z, o.b ?? P0.tapaBlack, false, o.ry);
}

// ---------- Les toits ----------

/**
 * Le grand toit de palmes arrondi aux deux bouts : `m` longueur du faîte, `R` rayon à l'égout, `h` hauteur. Rangs de bottes
 * inégales qui se chevauchent, égout effiloché, boudin de faîte et perche liée qui se relève aux deux bouts. 340 à 610
 * triangles, 26 de loin. `lash` : couleurs des ligatures du faîte (noires et rouges au Médiéval)
 */
export function palmRoof(f: Lean, x: number, y: number, z: number, m: number, R: number, h: number, o: { c?: number; ry?: number; lash?: number[]; rows?: number; segs?: number; ridge?: boolean; far?: boolean } = {}) {
  const c = o.c ?? P0.thatch, g = up(f.sub(x, z, o.ry ?? 0), y);
  if (o.far) { pod(g, 0, 0, 0, m, [[R, -0.02], [R * 0.52, h * 0.48], [0, h]], c, { segs: 3 }); return; }
  const rows = o.rows ?? (h > 0.2 ? 5 : h > 0.1 ? 4 : 3), segs = o.segs ?? 7, seed = Math.round((R * 97 + h * 131 + m * 53) * 100);
  const light = new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.5).getHex(), tints = [c, dark(c, 0.88), light, dark(c, 0.95)], tops: number[][] = tints.map(() => []), lips: number[] = [];
  const push = (q: Pt, d: number, y1: number): V3 => { const cx = Math.max(-m / 2, Math.min(m / 2, q[0])), dx = q[0] - cx, l = Math.hypot(dx, q[1]) || 1; return [q[0] + (dx / l) * d, y1, q[1] + (q[1] / l) * d]; };
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows - (j ? 0.03 : 0), t1 = (j + 1) / rows, lo = rim(m, R * (1 - t0), segs), hi = rim(m, R * (1 - t1), segs);
    lo.forEach((a, k) => {
      const k2 = (k + 1) % lo.length, r = (q: number) => H(k * 7 + q, seed + j * 5), drop = (j ? 0.003 : 0.012) + r(1) * (j ? 0.01 : 0.022), out = 0.02 - j * 0.002 + r(2) * 0.007;
      const b0 = push(a, out, h * t0 - drop), b1 = push(lo[k2], out, h * t0 - drop), c0 = push(hi[k], 0.002, h * t1), c1 = push(hi[k2], 0.002, h * t1), i0 = push(a, 0, h * t0 - drop * 0.6), i1 = push(lo[k2], 0, h * t0 - drop * 0.6);
      const T = tops[Math.floor(r(3) * tints.length)];
      tri(T, b0, c0, b1); tri(T, b1, c0, c1); tri(lips, i0, b0, i1); tri(lips, i1, b0, b1);
    });
  }
  // (un fond sombre sous les bottes : on ne voit pas le ciel entre deux)
  pod(g, 0, 0, 0, m, [[R - 0.004, -0.004], [0.004, h - 0.006]], dark(c, 0.62), { segs: 5 });
  tops.forEach((t, i) => soup(g, t, 0, 0, 0, tints[i])); soup(g, lips, 0, 0, 0, dark(c, 0.55));
  if (m < 0.02) { g.cone(0.034, 0.06, 6, 0, h - 0.018, 0, dark(c, 0.74)); return; }
  g.tube([-m / 2 - 0.02, h, 0], [m / 2 + 0.02, h, 0], 0.021, dark(c, 0.76), false, 6);
  if (o.ridge === false) return;
  const L = m / 2 + 0.05, w = P0.postD, yr = h + 0.026, lh = o.lash ?? [P0.sennit], n = Math.max(2, Math.round(m / 0.12));
  g.tube([-L, yr, 0], [L, yr, 0], 0.01, w, false, 4);
  for (const s of [-1, 1]) g.tube([s * L, yr, 0], [s * (L + 0.05), yr + 0.055, 0], 0.0085, w, false, 4);
  for (let i = 0; i <= n; i++) { const u = -m / 2 + (i * m) / n; g.tube([u - 0.007, yr - 0.006, 0], [u + 0.007, yr - 0.006, 0], 0.024, lh[i % lh.length], false, 5); }
}

/**
 * Le même toit en tôle peinte (Industriel) : pente cassée, une feuille sur deux plus sombre, quelques feuilles rouillées,
 * bandeau d'égout, faîtière. 130 à 200 triangles, 26 de loin
 */
export function tinRoof(f: Lean, x: number, y: number, z: number, m: number, R: number, h: number, c: number, o: { ry?: number; segs?: number; rust?: number; far?: boolean } = {}) {
  const g = up(f.sub(x, z, o.ry ?? 0), y);
  if (o.far) { pod(g, 0, 0, 0, m, [[R, 0], [R * 0.46, h * 0.64], [0, h]], c, { segs: 3 }); return; }
  const segs = o.segs ?? 8, seed = Math.round((m * 71 + R * 113) * 100), A = perim(m, R, segs), B = perim(m, R * 0.46, segs), T = perim(m, 0, segs), tones: number[][] = [[], [], []];
  A.forEach((a, k) => {
    const j = (k + 1) % A.length, rust = H(k, seed) < (o.rust ?? 0.1), q = tones[rust ? 2 : k % 2], a0: V3 = [a[0], 0, a[1]], a1: V3 = [A[j][0], 0, A[j][1]], b0: V3 = [B[k][0], h * 0.64, B[k][1]], b1: V3 = [B[j][0], h * 0.64, B[j][1]], t0: V3 = [T[k][0], h, T[k][1]], t1: V3 = [T[j][0], h, T[j][1]];
    tri(q, a0, b0, a1); tri(q, a1, b0, b1); const u = tones[k % 2]; tri(u, b0, t0, b1); tri(u, b1, t0, t1);
  });
  soup(g, tones[0], 0, 0, 0, c); soup(g, tones[1], 0, 0, 0, dark(c, 0.86)); soup(g, tones[2], 0, 0, 0, P3.ironRust);
  pod(g, 0, 0, 0, m, [[R - 0.004, -0.016], [R + 0.008, -0.014], [R + 0.006, 0.004]], dark(c, 0.6), { segs: 4 });
  if (m > 0.02) g.tube([-m / 2 - 0.015, h, 0], [m / 2 + 0.015, h, 0], 0.012, dark(c, 0.66), false, 5); else g.cone(0.03, 0.045, 6, 0, h - 0.012, 0, dark(c, 0.66));
}

/** Toit en coque du Moderne (béton blanc, ou bois lamellé), bombé, son égout plus sombre. 160 triangles, 26 de loin */
export function hullRoof(f: Lean, x: number, y: number, z: number, m: number, R: number, h: number, o: { c?: number; edge?: number; ry?: number; segs?: number; far?: boolean } = {}) {
  const c = o.c ?? P4.concrete, segs = o.segs ?? 6;
  if (o.far) { pod(f, x, y, z, m, [[R, 0], [R * 0.7, h * 0.66], [0, h]], c, { segs: 3, ry: o.ry }); return; }
  pod(f, x, y, z, m, [[R, 0], [R * 0.93, h * 0.3], [R * 0.66, h * 0.7], [R * 0.3, h * 0.93], [0, h]], c, { segs, ry: o.ry });
  pod(f, x, y, z, m, [[R - 0.02, -0.018], [R + 0.01, -0.016], [R + 0.004, 0.004]], o.edge ?? P4.concreteD, { segs, ry: o.ry });
}

/**
 * Côtes de bois lamellé dressées en arc de cercle, bombées, à la façon d'une case inachevée, et leurs lattes. Centre (x, z),
 * rayon `r` au sol, hauteur `h`, de l'angle `a0` à `a1` (0 = +x, PI / 2 = +z), la hauteur croît d'un bout à l'autre.
 * 24 triangles par côte et 6 par latte entre deux côtes (460 pour neuf côtes à cinq lattes), 4 par pan de loin
 */
export function ribs(f: Lean, x: number, y: number, z: number, r: number, h: number, a0: number, a1: number, n: number, o: { c?: number; slats?: number; rise?: number; far?: boolean } = {}) {
  const c = o.c ?? P4.glulam, d = dark(c, 0.78), rise = o.rise ?? 0.3, prof: Pt[] = [[1, 0], [1.13, 0.36], [1.06, 0.72], [0.82, 1]];
  const at = (i: number, t: number): V3 => { const a = a0 + ((a1 - a0) * i) / (n - 1), H1 = h * (1 - rise + (rise * i) / (n - 1)), k = Math.min(2.999, t * 3), j = Math.floor(k), u = k - j, R = r * (prof[j][0] + (prof[j + 1][0] - prof[j][0]) * u); return [x + Math.cos(a) * R, y + H1 * (prof[j][1] + (prof[j + 1][1] - prof[j][1]) * u), z + Math.sin(a) * R]; };
  if (o.far) { const m = Math.max(2, Math.ceil(n / 3)); for (let i = 0; i < m; i++) { const u = (i * (n - 1)) / m, v = ((i + 1) * (n - 1)) / m; facet(f, [at(u, 0), at(v, 0), at(v, 1), at(u, 1)], c, true); } return; }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) f.tube(at(i, j / 3), at(i, (j + 1) / 3), 0.011 - j * 0.002, i % 2 ? c : d, false, 4);
  const m = o.slats ?? 5;
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < m; k++) { const t = 0.12 + (k / m) * 0.84; f.tube(at(i, t), at(i + 1, t), 0.0045, k % 2 ? c : d, false, 3); }
}

/**
 * Coque nacrée tressée des cités-récifs : une lentille en stade aux brins croisés (deux nacres très proches), sa bande de verre
 * perle qui luit, un liseré violet. 250 à 370 triangles, 58 de loin. `win: false` : sans verre ; `neon: false` : sans liseré
 */
export function nacreShell(f: Lean, x: number, y: number, z: number, m: number, R: number, h: number, o: { c?: number; c2?: number; ry?: number; win?: boolean; neon?: boolean; segs?: number; far?: boolean } = {}) {
  const c = o.c ?? P5.shell, prof: Pt[] = [[R * 0.78, 0], [R, h * 0.3], [R * 0.99, h * 0.5], [R * 0.86, h * 0.76], [R * 0.5, h * 0.95], [0, h]], g = up(f.sub(x, z, o.ry ?? 0), y);
  if (o.far) { pod(g, 0, 0, 0, m, [prof[0], prof[1], prof[3], prof[5]], c, { segs: 3 }); if (o.win !== false) pod(g, 0, h * 0.33, 0, m, [[R + 0.004, 0], [R + 0.004, h * 0.15]], P5.pearlGlass, { segs: 3, glow: true }); return; }
  const segs = o.segs ?? 7, warp: number[] = [], weft: number[] = [], rg = prof.map(([r, q]) => perim(m, r, segs).map(([a, b]): V3 => [a, q, b]));
  for (let k = 0; k + 1 < rg.length; k++) rg[k].forEach((a, i) => {
    const j = (i + 1) % rg[k].length, A = a, B = rg[k][j], C = rg[k + 1][i], D = rg[k + 1][j];
    if ((i + k) % 2) { tri(warp, A, C, B); tri(weft, B, C, D); } else { tri(warp, A, D, B); tri(weft, A, C, D); }
  });
  soup(g, warp, 0, 0, 0, c); soup(g, weft, 0, 0, 0, o.c2 ?? P5.nacre);
  if (o.win !== false) pod(g, 0, h * 0.31, 0, m, [[R + 0.006, 0], [R + 0.006, h * 0.18]], P5.pearlGlass, { segs: 5, glow: true });
  if (o.neon !== false) pod(g, 0, h * 0.53, 0, m, [[R + 0.006, 0], [R + 0.002, 0.009]], P5.neon, { segs: 5, glow: 'neon' });
}

// ---------- La mer et le ciel ----------

/**
 * Voile en pince de crabe : la pointe en bas, deux vergues courbes, le haut échancré. `h` hauteur, elle s'ouvre dans le plan
 * de x local tourné de `ry`, creusée vers +z. 60 triangles, 4 de loin
 */
export function clawSail(f: Lean, x: number, y: number, z: number, h: number, o: { ry?: number; c?: number; c2?: number; spar?: number; open?: number; far?: boolean } = {}) {
  const c = o.c ?? P2.sail, c2 = o.c2 ?? dark(c, 0.86), g = up(f.sub(x, z, o.ry ?? 0), y), w = (o.open ?? 0.62) * h, spar = o.spar ?? P0.postD;
  const L = (t: number): V3 => [-0.12 * h * Math.sin(t * PI * 0.8), h * t, 0], R = (t: number): V3 => [w * Math.pow(t, 0.8), h * 0.86 * Math.pow(t, 1.35), 0], M = (t: number): V3 => { const a = L(t), b = R(t); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h * 0.12 * t * t, h * 0.07 * Math.sin(t * PI * 0.7)]; };
  if (o.far) { facet(g, [L(0), M(1), L(1)], c, true); facet(g, [L(0), R(1), M(1)], c2, true); return; }
  const T = [0, 0.36, 0.7, 1];
  for (let k = 0; k < 3; k++) { const q = k % 2 ? c2 : c; facet(g, [L(T[k]), M(T[k]), M(T[k + 1]), L(T[k + 1])], q, true); facet(g, [M(T[k]), R(T[k]), R(T[k + 1]), M(T[k + 1])], q, true); }
  for (const S of [L, R]) for (let k = 0; k < 3; k++) g.tube(S(T[k]), S(T[k + 1]), 0.0055, spar, false, 3);
}
/** Voile solaire du Futur : la même voile de pirogue en cellules bleu de nuit, sur son mât de nacre. 70 triangles, 12 de loin */
export function solarSail(f: Lean, x: number, y: number, z: number, h: number, o: { ry?: number; c?: number; mast?: number; far?: boolean } = {}) {
  const c = o.c ?? P4.solar, m = o.mast ?? h * 0.35;
  f.wall(0.007, 0.011, m + 0.02, o.far ? 4 : 5, x, y, z, P5.shellD);
  clawSail(f, x, y + m, z, h, { ry: o.ry, c, c2: 0x3e5276, spar: P5.shell, far: o.far });
}

/** Coque de pirogue taillée, le long de x, posée en y : longueur `len`, demi-largeur `w`, creux `d`, bouts relevés. 86 triangles, 18 de loin */
export function canoeHull(f: Lean, x: number, y: number, z: number, len: number, w: number, d: number, c: number, o: { ry?: number; inside?: number; sheer?: number; far?: boolean } = {}) {
  const st = o.far ? [-1, 0, 1] : [-1, -0.62, 0, 0.62, 1], sheer = o.sheer ?? d * 0.55, g = up(f.sub(x, z, o.ry ?? 0), y), side: number[] = [], keel: number[] = [], bed: number[] = [];
  const S = st.map((s): V3[] => { const q = Math.pow(1 - s * s, 0.62), u = (s * len) / 2, r = d * 0.6 * s * s, t = d + sheer * s * s * s * s; return [[u, t, -w * q], [u * 0.94, r + (t - r) * 0.34, -w * 0.72 * q], [u * 0.88, r, 0], [u * 0.94, r + (t - r) * 0.34, w * 0.72 * q], [u, t, w * q]]; });
  for (let k = 0; k + 1 < S.length; k++) {
    const A = S[k], B = S[k + 1];
    for (let i = 0; i < 4; i++) { const q = i === 0 || i === 3 ? side : keel; tri(q, A[i], A[i + 1], B[i]); tri(q, A[i + 1], B[i + 1], B[i]); }
    const lo = (v: V3): V3 => [v[0], v[1] - d * 0.14, v[2] * 0.84];
    tri(bed, lo(A[0]), lo(A[4]), lo(B[0])); tri(bed, lo(A[4]), lo(B[4]), lo(B[0]));
  }
  // (l'intérieur et les flancs se lisent du dessus : le plat-bord garde son épaisseur en clair)
  soup(g, side, 0, 0, 0, c); soup(g, keel, 0, 0, 0, dark(c, 0.8)); soup(g, bed, 0, 0, 0, o.inside ?? dark(c, 0.5));
  if (!o.far) for (const s of [-1, 1]) for (let k = 0; k + 1 < S.length; k++) { const A = S[k][s < 0 ? 0 : 4], B = S[k + 1][s < 0 ? 0 : 4]; g.tube(A, B, 0.0035, dark(c, 1.25), false, 3); }
}
/**
 * Va'a : la pirogue à balancier, le long de x, posée en y, tournée de `ry` ; flotteur du côté +z, bras liés, pagaie. 170
 * triangles, 24 de loin. `sail` : hauteur de sa voile (60 de plus) ; `float: false` : la coque seule ; `lash` : couleurs des ligatures
 */
export function vaa(f: Lean, x: number, y: number, z: number, len: number, o: { ry?: number; c?: number; sail?: number; sailC?: number; float?: boolean; lash?: number[]; paddle?: boolean; far?: boolean } = {}) {
  const c = o.c ?? P0.post, g = up(f.sub(x, z, o.ry ?? 0), y), w = len * 0.075, d = len * 0.12, out = len * 0.36;
  canoeHull(g, 0, 0, 0, len, w, d, c, { far: o.far });
  if (o.sail) clawSail(g, len * 0.04, d, 0, o.sail, { c: o.sailC, far: o.far });
  if (o.float === false) return;
  if (o.far) { g.tube([-len * 0.3, 0.012, out], [len * 0.3, 0.012, out], 0.011, P0.bamboo, false, 3); return; }
  g.tube([-len * 0.32, 0.012, out], [len * 0.28, 0.012, out], 0.011, P0.bamboo, false, 5);
  g.add(new THREE.ConeGeometry(0.011, 0.05, 5, 1, true).rotateZ(-PI / 2), len * 0.28 + 0.025, 0.016, out, P0.bamboo);
  for (const s of [-1, 1]) {
    const u = s * len * 0.17;
    g.tube([u, d + 0.006, -w * 1.2], [u, d + 0.012, out * 0.6], 0.0055, P0.postD, false, 4); g.tube([u, d + 0.012, out * 0.6], [u, 0.018, out], 0.0055, P0.postD, false, 4);
    lash(g, [u, d + 0.006, -w], [u, d + 0.006, w], 0.5, 0.007, o.lash ?? [P0.sennit]);
  }
  if (o.paddle !== false) { g.tube([-len * 0.12, d + 0.004, w * 0.3], [len * 0.12, d + 0.01, -w * 0.4], 0.0035, P0.bamboo, false, 3); g.box(0.045, 0.003, 0.018, len * 0.15, d + 0.008, -w * 0.5, P0.bamboo); }
}

/**
 * Cocotier : tronc courbe annelé, neuf palmes pliées qui retombent, trois noix. `h` : hauteur du bouquet ; `lean` : ce qu'il
 * penche vers +x local tourné de `ry`. 126 triangles, 26 de loin. `crown` : rayon du bouquet ; `nuts: false` : sans noix
 */
export function cocotier(f: Lean, x: number, z: number, h: number, seed: number, o: { lean?: number; ry?: number; y?: number; nuts?: boolean; leaf?: number; crown?: number; far?: boolean } = {}) {
  const g = up(f.sub(x, z, o.ry ?? H(seed, 1) * 6.3), o.y ?? 0), L = o.lean ?? 0.08 + H(seed, 2) * 0.08, leaf = o.leaf ?? 0x5f9440, bark = 0x8a7458, n = o.far ? 1 : 4;
  const at = (t: number): V3 => [L * t * t, h * t, 0], r = 0.013 + h * 0.012;
  for (let k = 0; k < n; k++) g.tube(at(Math.max(0, k / n - 0.012)), at((k + 1) / n), r * (1.15 - (k / n) * 0.45), k % 2 ? dark(bark, 0.86) : bark, false, o.far ? 3 : 6);
  const m = o.far ? 5 : 9, top = at(1), S = o.crown ?? 0.17 + h * 0.13, A: number[] = [], B: number[] = [], D: number[] = [];
  for (let k = 0; k < m; k++) {
    const a = (k / m) * PI * 2 + H(k, seed) * 0.4, s = S * (0.85 + H(k, seed + 3) * 0.3), hi = 0.05 + H(k, seed + 5) * 0.05, lo = -0.03 - H(k, seed + 7) * 0.1, ca = Math.cos(a), sa = Math.sin(a), w = s * 0.17;
    const at2 = (u: number, y: number, v: number): V3 => [top[0] + ca * u - sa * v, top[1] + y, sa * u + ca * v];
    const P: V3 = [top[0], top[1] + 0.01, 0], M = at2(s * 0.52, hi, 0), E = at2(s, lo, 0), l = at2(s * 0.56, hi - w * 0.7, -w), q = at2(s * 0.56, hi - w * 0.7, w), T = k % 2 ? A : B;
    if (o.far) { tri(A, P, q, l); tri(A, l, q, E); tri(D, P, l, q); tri(D, l, E, q); continue; }
    tri(T, P, M, l); tri(T, l, M, E); tri(T, P, q, M); tri(T, M, q, E); tri(D, P, l, q); tri(D, l, E, q);
  }
  soup(g, A, 0, 0, 0, leaf); soup(g, B, 0, 0, 0, dark(leaf, 0.86)); soup(g, D, 0, 0, 0, dark(leaf, 0.62));
  if (o.far || o.nuts === false) return;
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + seed; g.add(new THREE.OctahedronGeometry(0.02), top[0] + Math.cos(a) * 0.026, top[1] - 0.02, Math.sin(a) * 0.026, k % 2 ? 0x7a8a3e : 0x6a4a2a); }
}
/** Palme coupée, posée à plat en (x, y, z), longueur `len`. 4 triangles */
export function frond(f: Lean, x: number, y: number, z: number, len: number, ry: number, c = 0x6f8a3e) {
  const w = len * 0.13, g = up(f.sub(x, z, ry), y);
  soup(g, [-len / 2, 0.004, 0, 0, 0.016, 0, 0, 0.003, -w, 0, 0.003, -w, 0, 0.016, 0, len / 2, 0.003, 0], 0, 0, 0, c);
  soup(g, [-len / 2, 0.004, 0, 0, 0.003, w, 0, 0.016, 0, 0, 0.016, 0, 0, 0.003, w, len / 2, 0.003, 0], 0, 0, 0, dark(c, 0.84));
}

/** Compas d'étoiles : l'anneau de néon violet, ses huit rayons vers le centre, et la maison du nord plus longue. À plat, ou dressé (`stand`) face à +z tourné de `ry`. 144 triangles, 32 de loin */
export function starRing(f: Lean, x: number, y: number, z: number, r: number, o: { stand?: boolean; ry?: number; c?: number; t?: number; ticks?: boolean; far?: boolean } = {}) {
  const c = o.c ?? P5.neon, t = o.t ?? 0.006, turn = (g: THREE.BufferGeometry) => (o.stand ? g : g.rotateX(-PI / 2));
  f.add(turn(new THREE.TorusGeometry(r, t, o.far ? 2 : 3, o.far ? 8 : 20)), x, y, z, c, 'neon', 0, 0, o.ry ?? 0);
  if (o.far || o.ticks === false) return;
  for (let k = 0; k < 8; k++) { const l = k ? (k % 2 ? 0.14 : 0.24) * r : 0.5 * r; f.add(turn(new THREE.ConeGeometry(t * 1.6, l, 3, 1, true).rotateZ(PI).translate(0, r - l / 2, 0).rotateZ((k * PI) / 4)), x, y, z, k % 2 ? c : P5.neon2, 'neon', 0, 0, o.ry ?? 0); }
}

// ---------- Le sol, les tas et les bêtes ----------

/** Taches de terre battue, de sable ou de copeaux sous les pas : [x, z, rayon], au contour irrégulier. 9 triangles chacune */
export function soil(f: Lean, spots: [number, number, number][], c: number, seed: number) {
  spots.forEach(([x, z, r], i) => {
    const pos: number[] = [], P = Array.from({ length: 9 }, (_, k): V3 => { const a = -(k / 9) * PI * 2, q = r * (0.78 + H(k, seed + i) * 0.36); return [Math.cos(a) * q * 1.12, 0, Math.sin(a) * q * 0.94]; });
    for (let k = 0; k < 9; k++) pos.push(0, 0, 0, ...P[k], ...P[(k + 1) % 9]);
    soup(f, pos, x, -0.0085 + i * 0.0007, z, i % 3 === 2 ? dark(c, 0.93) : c);
  });
}
/** Copeaux, éclats ou coquilles épars autour de (x, z). 1 triangle chacun */
export function chips(f: Lean, x: number, z: number, r: number, n: number, c: number, seed: number, s = 0.014) {
  const A: number[] = [], B: number[] = [];
  for (let k = 0; k < n; k++) { const a = H(k, seed) * 6.3, d = r * Math.sqrt(H(k, seed + 1)), u = x + Math.cos(a) * d, w = z + Math.sin(a) * d, b = H(k, seed + 2) * 6.3, q = s * (0.6 + H(k, seed + 3) * 0.8), at = (t: number, l: number, h: number): V3 => [u + Math.cos(b - t) * l, h, w + Math.sin(b - t) * l]; (k % 2 ? A : B).push(...at(0, q, 0.004), ...at(1.9, q * 0.6, 0.001), ...at(4.4, q * 0.6, 0.007)); }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, dark(c, 0.8));
}
/** Fougère ou touffe de feuilles. 24 triangles */
export function fern(f: Lean, x: number, z: number, s: number, seed: number, c = 0x5e8f3e) {
  const A: number[] = [], B: number[] = [];
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + H(k, seed), l = s * (0.8 + H(k, seed + 1) * 0.5), h = s * (0.5 + H(k, seed + 2) * 0.5), ca = Math.cos(a), sa = Math.sin(a), w = s * 0.16, M: V3 = [ca * l * 0.55, h, sa * l * 0.55], E: V3 = [ca * l, h * 0.45, sa * l], u: V3 = [M[0] - sa * w, h * 0.92, M[2] + ca * w], v: V3 = [M[0] + sa * w, h * 0.92, M[2] - ca * w], O: V3 = [0, 0, 0], T = k % 2 ? A : B; tri(T, O, v, u); tri(T, O, u, v); tri(T, u, v, E); tri(T, u, E, v); }
  soup(f, A, x, 0, z, c); soup(f, B, x, 0, z, dark(c, 0.84));
}
/** Pierre anguleuse. 8 triangles */
export function stone(f: Lean, x: number, y: number, z: number, r: number, c: number, seed: number, sy = 0.7) { f.add(new THREE.OctahedronGeometry(r).scale(1.1 + H(seed, 1) * 0.3, sy, 0.8 + H(seed, 2) * 0.3), x, y + r * sy * 0.5, z, c, false, (H(seed, 3) - 0.5) * 0.7, 0, H(seed, 4) * 6); }
/** Bille de bois, d'un point à un autre, ses deux coupes claires. 28 triangles */
export function log(f: Lean, a: V3, b: V3, r: number, c = 0x8a7458, cut = 0xd8b88a) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  f.tube(a, b, r, c, false, 7);
  for (const s of [0, 1]) { const e = new THREE.CircleGeometry(r * 0.99, 7).rotateX(s ? -PI / 2 : PI / 2).rotateY(PI / 2).applyQuaternion(q), t = s ? 1 + 0.0005 / L : -0.0005 / L; f.add(e, a[0] + d.x * t, a[1] + d.y * t, a[2] + d.z * t, cut); }
}
/** Souche et sa coupe claire. 21 triangles */
export function stump(f: Lean, x: number, z: number, r: number, h: number, c = 0x8a7458) { f.wall(r * 0.92, r * 1.2, h, 7, x, 0, z, c); f.add(new THREE.CircleGeometry(r * 0.92, 7).rotateX(-PI / 2), x, h, z, 0xd8b88a); }
/** Tas de noix de coco. 8 triangles chacune */
export function nuts(f: Lean, x: number, z: number, n: number, seed: number, y = 0) { for (let k = 0; k < n; k++) { const top = k >= n * 0.7, a = k * 2.4 + seed, d = top ? 0.012 : 0.018 + 0.01 * Math.sqrt(k); f.add(new THREE.OctahedronGeometry(0.0175).scale(1, 1.1, 1), x + Math.cos(a) * d, y + (top ? 0.036 : 0.013), z + Math.sin(a) * d, k % 3 ? 0x6a4a2a : 0x8a7a3e, false, a, 0, a); } }
/** Panier de palmes tressées et ce qu'il contient. 21 triangles */
export function basket(f: Lean, x: number, y: number, z: number, r: number, fill: number, c = P1.mat) { f.wall(r, r * 0.78, r * 1.1, 7, x, y, z, c); f.add(new THREE.CircleGeometry(r * 0.94, 7).rotateX(-PI / 2), x, y + r * 0.94, z, fill); }
/** Herminette : le manche, la lame de basalte (ou de fer) liée au bout. Posée en (x, y, z), couchée le long de x tourné de `ry`. 28 triangles */
export function adze(f: Lean, x: number, y: number, z: number, ry: number, blade = P0.basalt, s = 1) { const g = up(f.sub(x, z, ry, s), y); g.tube([-0.045, 0.006, 0], [0.035, 0.008, 0], 0.0042, P0.post, false, 4); g.box(0.014, 0.012, 0.034, 0.036, 0.004, 0.006, blade); g.box(0.012, 0.014, 0.01, 0.036, 0.002, 0, P0.sennit); }
/** Crabe de cocotier, gros comme un chat, tourné vers +z tourné de `ry`, pinces levées. 90 triangles */
export function coconutCrab(f: Lean, x: number, z: number, ry: number, c = 0xa8503a) {
  const g = f.sub(x, z, ry), d = dark(c, 0.72);
  g.add(new THREE.IcosahedronGeometry(0.026, 0).scale(1.15, 0.62, 1), 0, 0.022, 0, c); g.add(new THREE.OctahedronGeometry(0.024).scale(1, 0.75, 1.1), 0, 0.02, -0.03, d);
  for (const s of [-1, 1]) {
    for (const k of [-1, 0, 1]) g.tube([s * 0.018, 0.02, k * 0.013], [s * 0.05, 0.001, k * 0.026], 0.0045, d, false, 3);
    g.tube([s * 0.018, 0.022, 0.018], [s * 0.034, 0.034, 0.042], 0.007, c, false, 4); g.add(new THREE.OctahedronGeometry(0.017).scale(0.75, 1, 1.35), s * 0.031, 0.04, 0.054, c);
    g.box(0.005, 0.014, 0.005, s * 0.008, 0.032, 0.02, 0x1a1816);
  }
}
/** Poule qui picore, tournée vers +x local tourné de `ry`. 34 triangles */
export function hen(f: Lean, x: number, z: number, ry: number, c = 0xa8603a) {
  const g = f.sub(x, z, ry);
  g.add(new THREE.OctahedronGeometry(0.019).scale(1.25, 0.85, 0.8), 0, 0.025, 0, c); g.add(new THREE.ConeGeometry(0.012, 0.03, 4, 1, true).rotateZ(0.9), -0.024, 0.036, 0, dark(c, 0.55));
  g.add(new THREE.OctahedronGeometry(0.0095), 0.023, 0.04, 0, c); g.box(0.008, 0.007, 0.003, 0.024, 0.048, 0, 0xc83a2a); for (const s of [-1, 1]) g.tube([0.002, 0, s * 0.006], [0, 0.014, s * 0.006], 0.0017, 0xd8a040, false, 3);
}
/** Calebasse (ou jarre) à goulot. 26 triangles */
export function gourd(f: Lean, x: number, y: number, z: number, s = 1, c = 0xb0783a) { f.add(new THREE.OctahedronGeometry(0.024 * s, 0).scale(1, 0.95, 1), x, y + 0.021 * s, z, c, false, 0, 0, x * 9); f.wall(0.007 * s, 0.012 * s, 0.022 * s, 5, x, y + 0.036 * s, z, dark(c, 0.8)); f.wall(0.009 * s, 0.009 * s, 0.005 * s, 4, x, y + 0.056 * s, z, P0.sennit); }
/** Cernes d'écorce sur une bille couchée de `a` à `b`. 14 triangles l'un */
export function bark(f: Lean, a: V3, b: V3, r: number, n: number, c = 0x6a5842) { for (let i = 0; i < n; i++) { const t = (i + 0.6) / n, at = (q: number): V3 => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; f.tube(at(t), at(t + 0.012), r * 1.06, c, false, 7); } }

/** Petit cochon noir du village, tourné vers +x local tourné de `ry`. 76 triangles */
export function pig(f: Lean, x: number, y: number, z: number, ry: number, c = 0x4a3c36, s = 1) {
  const g = up(f.sub(x, z, ry, s), y);
  g.shell('b', 0.085, 0.042, 0.044, 0, 0.022, 0, c); g.shell('l', 0.036, 0.034, 0.034, 0.056, 0.026, 0, c); g.shell('l', 0.012, 0.016, 0.018, 0.078, 0.028, 0, 0xc08a7a);
  for (const t of [-1, 1]) { g.box(0.008, 0.014, 0.012, 0.05, 0.057, t * 0.012, dark(c, 0.75)); for (const u of [-0.03, 0.03]) g.shell('tb', 0.012, 0.024, 0.012, u, 0, t * 0.014, dark(c, 0.8)); }
  g.tube([-0.042, 0.054, 0], [-0.056, 0.064, 0.006], 0.0025, c, false, 3);
}

// ---------- Les lumières ----------

/** Torche de bambou plantée : mât lié, coupe, flamme qui vacille la nuit. 46 triangles */
export function torch(f: Lean, x: number, y: number, z: number, h = 0.3) {
  f.wall(0.0075, 0.01, h, 5, x, y, z, P0.bamboo); f.wall(0.011, 0.011, 0.008, 4, x, y + h * 0.5, z, P0.postD);
  f.wall(0.02, 0.009, 0.03, 5, x, y + h - 0.004, z, P0.postD);
  f.cone(0.016, 0.056, 5, x, y + h + 0.016, z, P0.fire, true); f.cone(0.009, 0.034, 4, x + 0.008, y + h + 0.018, z + 0.007, 0xffd08a, true);
}
/** Lampe à huile de coco : une demi-noix et sa mèche allumée ; `cord` : pendue à une corde de cette longueur (y : le bas de la noix). 32 triangles */
export function cocoLamp(f: Lean, x: number, y: number, z: number, cord = 0) {
  f.cup(0.019, 0.01, 0.017, 6, x, y, z, 0x5a3a22); f.cone(0.01, 0.028, 4, x, y + 0.016, z, P0.fire, true);
  if (cord) f.tube([x, y + 0.02, z], [x, y + cord, z], 0.0018, P0.sennit, false, 3);
}

/** Fumée au point (x, y, z) du repère (1 : foyer, 2 : cheminée). Quatre au plus par modèle */
export function smokeAt(K: ModelKit, f: Lean, x: number, y: number, z: number, kind = 1) { const [a, b, c] = f.w(x, y, z); K.smoke(a, b, c, kind); }
