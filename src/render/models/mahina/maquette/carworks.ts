import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P3, P4, P5, cloth, dark } from '../kit';
import { cocotier, facet, fern, hen, nacreShell, smokeAt, soil, soup, starRing, tapaBand, tinRoof, up } from '../pieces';
import { post } from './workshop';
import { BLACK, BRASS, COPPER, LIT, WOOD, disc, gasLamp, kid, lamp4, lamp5, rope } from './frontForge';

/**
 * L'usine automobile des Mahina (2 × 2) façon maquette (lot 13j, 25 déc. 2026), âges 3 à 5. Les Septi en font leur fabrique aux
 * âges 4 et 5 (`septiKin`). Comme à la raffinerie, la machine vient de la cuisine.
 * - L'Âge de la Vapeur, le gaufrier : on glisse une tôle, on ferme, une automobile. Le premier jour, une poule dormait dans le
 *   moule : depuis, toutes les voitures ont une poule sur le capot. Les chutes de tôle, trouées, font la clôture.
 * - Le Temps des Lagons, le grille-pain : la tôle se vend en miche, on la coupe en tranches, et les autos sautent toutes
 *   chaudes. On les rattrape dans une natte, on les tartine de confiture. Celle du patron est restée trop longtemps.
 * - Les Cités-Récifs, les nuages en neige : pour qu'une voiture vole, il faut du nuage dedans. On les ramène en laisse, un
 *   fouet géant les monte en neige, on remplit à la poche à douille. Le chef vérifie comme à la cuisine : le bol à l'envers
 *   sur la tête de l'apprenti.
 */
const PI = Math.PI, IRONC = 0x45474e, HOT = 0xff9a3c;

// ---------- L'Âge de la Vapeur : le gaufrier ----------

/** Profil d'une automobile, le nez vers +x, la poule sur le capot : c'est la forme du moule. `k` : sa taille */
function profile(k = 1): THREE.Shape {
  const P: [number, number][] = [[-0.27, 0.055], [-0.215, 0.055], [-0.2, 0.005], [-0.14, 0.005], [-0.12, 0.055], [0.1, 0.055], [0.12, 0.005], [0.18, 0.005], [0.2, 0.055], [0.25, 0.06], [0.25, 0.15], [0.2, 0.16], [0.215, 0.2], [0.235, 0.21], [0.21, 0.235], [0.19, 0.215], [0.17, 0.19], [0.14, 0.215], [0.15, 0.162], [0.05, 0.168], [0.045, 0.27], [0.08, 0.285], [-0.24, 0.285], [-0.22, 0.27], [-0.235, 0.16], [-0.28, 0.15]];
  const s = new THREE.Shape(); P.forEach(([x, y], i) => (i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k))); return s;
}
/** Gaufre de tôle : la forme de la voiture, épaisse de `d`, debout, face à +z, son quadrillage en creux */
function wafer(f: Lean, x: number, y: number, z: number, k: number, d: number, c: number, glow = false) {
  f.add(new THREE.ExtrudeGeometry(profile(k), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, c, glow);
  for (const u of [-0.16, -0.08, 0.0, 0.1, 0.18]) { const h = u < 0.04 ? 0.19 : 0.08; f.plate(0.012 * k, h * k, 0.004, x + u * k, y + 0.07 * k, z + d / 2 + 0.001, dark(c, glow ? 0.86 : 0.75), glow); } for (const h of [0.1, 0.2]) f.plate((h > 0.15 ? 0.26 : 0.47) * k, 0.012 * k, 0.004, x + (h > 0.15 ? -0.095 : -0.01) * k, y + h * k, z + d / 2 + 0.001, dark(c, glow ? 0.86 : 0.75), glow);
}
/** Automobile de l'âge, longue de 0,5, le nez vers +x ; `roof` : sa capote, ou aucune */
function auto(f: Lean, x: number, z: number, ry: number, c: number, o: { y?: number; roof?: number | false; k?: number } = {}) {
  const g = up(f.sub(x, z, ry, o.k ?? 0.86), (o.y ?? 0) / (o.k ?? 0.86)), d = dark(c, 0.72);
  g.box(0.5, 0.028, 0.17, -0.01, 0.055, 0, d); g.box(0.21, 0.09, 0.13, 0.135, 0.075, 0, c); g.shell('b', 0.3, 0.085, 0.18, -0.115, 0.08, 0, c); g.box(0.012, 0.095, 0.12, 0.246, 0.075, 0, BRASS);
  if (o.roof !== false) { g.box(0.33, 0.016, 0.2, -0.09, 0.27, 0, o.roof ?? 0x2f2a28); for (const s of [-1, 1]) for (const u of [-0.23, 0.045]) g.shell('tb', 0.012, 0.11, 0.012, u, 0.162, s * 0.084, d); } else tilted(g, -0.27, 0.165, 0, 0, 0.5, (h) => { for (let i = 0; i < 3; i++) h.box(0.03, 0.05 - i * 0.008, 0.18, -0.015 - i * 0.03, 0, 0, 0x2f2a28); });
  for (const s of [-1, 1]) { g.box(0.09, 0.02, 0.05, -0.17, 0.115, s * 0.112, d); g.box(0.09, 0.02, 0.05, 0.155, 0.115, s * 0.1, d); g.box(0.2, 0.012, 0.04, -0.01, 0.045, s * 0.11, WOOD); }
  for (const u of [-0.17, 0.155]) for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.058, 0.058, 0.026, 9, 1, true).rotateX(PI / 2), u, 0.058, s * 0.1, 0x2a2624); g.add(new THREE.CircleGeometry(0.058, 9).rotateY(s > 0 ? 0 : PI), u, 0.058, s * 0.113, 0x2a2624); g.add(new THREE.CircleGeometry(0.034, 6).rotateY(s > 0 ? 0 : PI), u, 0.058, s * 0.1145, 0xe8d8a8); }
  for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.014, 0.02, 6).rotateZ(-PI / 2), 0.262, 0.14, s * 0.055, 0xffe8a8, true); g.shell('tb', 0.004, 0.08, 0.13, 0.05, 0.165, 0, 0xb8d0dc); for (const u of [-0.08, -0.2]) g.box(0.05, 0.05, 0.14, u, 0.13, 0, 0x7a4a2a);
  // la poule du premier jour, coulée avec
  { const h = up(g.sub(0.175, 0, 0, 1.5), 0.163 / 1.5); hen(h, 0, 0, 0, BRASS); }
}
/** Chute de tôle : un panneau percé d'une forme de voiture, `w` × `h`, posé debout. Vu des deux côtés */
function offcut(f: Lean, x: number, z: number, ry: number, c: number, w = 0.32, h = 0.24, k = 0.5) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); const o = profile(k).getPoints().map((p) => new THREE.Vector2(p.x, p.y + h * 0.22)).reverse(); s.holes.push(new THREE.Path(o));
  const g = f.sub(x, z, ry), geo = new THREE.ShapeGeometry(s); g.add(geo, 0, 0.012, 0, c); const b = geo.clone(), ix = Array.from(b.index!.array); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; b.setIndex(ix); b.attributes.normal = b.attributes.normal.clone(); const nn = b.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < nn.count; i++) nn.setZ(i, -1); g.add(b, 0, 0.012, -0.002, dark(c, 0.8));
}

const GX = 0.16, GZ = -0.5, PY = 0.24;

function waffle(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TIN = [0x4f8f66, 0xa8553a, 0x3f7f86][v], PAINT = [0xc8483a, 0x3f6f9a, 0xe0a03a][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], SHEET = 0xb4bcc0;
  soil(f, [[0.1, 0.25, 0.7], [-0.45, 0.35, 0.52], [0.6, 0.4, 0.4], [-0.45, -0.55, 0.4], [0.5, -0.55, 0.42]], 0xc8b088, 1321);
  // le moule du bas sur son massif de basalte : la plaque gaufrée, la voiture toute chaude dans son lit
  f.box(0.92, 0.12, 0.66, GX, 0, GZ + 0.33, P0.basalt); for (let i = 0; i < 7; i++) f.plate(0.125, 0.045 + (i % 2) * 0.02, 0.006, GX - 0.39 + i * 0.13, 0.02 + (i % 3) * 0.012, GZ + 0.661, i % 2 ? P0.basaltL : dark(P0.basalt, 1.3));
  f.box(0.84, 0.1, 0.58, GX, 0.12, GZ + 0.32, IRONC); f.plate(0.3, 0.035, 0.006, GX, 0.15, GZ + 0.611, HOT, true);
  const grid = (g: Lean, y0: number, D: number, W: number) => { for (let i = 0; i < 8; i++) g.box(0.016, D, 0.016, -W / 2 + 0.012 + (i * (W - 0.024)) / 7, y0, 0.004, dark(IRONC, 1.5)); for (let j = 0; j < 6; j++) g.box(W, 0.016, 0.016, 0, y0 + (j * (D - 0.016)) / 5, 0.0035, dark(IRONC, 1.5)); };
  tilted(f, GX, PY - 0.02, GZ + 0.61, -PI / 2, PI / 2, (h) => { const q = h.sub(0, 0, PI / 2); grid(q, 0.02, 0.54, 0.82); q.add(new THREE.ShapeGeometry(profile(1.3)), 0.01, 0.08, 0.0215, 0xc8481c, true); });
  tilted(f, GX, PY - 0.02, GZ + 0.61, -PI / 2, PI / 2, (h) => wafer(h.sub(0, 0, PI / 2), 0.01, 0.1, 0.07, 1.2, 0.09, 0xffb04c, true));

  // la mâchoire du haut, levée, la même forme en creux qui rougeoie, ses deux poignées de bois
  { const pv = f.w(GX, PY + 0.03, GZ), s = f.on((K.swing ?? K.sway)(pv, [1, 0, 0], 0.045, 0.2), pv); tilted(s, GX, PY + 0.03, GZ, -PI / 2, 0.12, (h) => { const q = h.sub(0, 0, PI / 2); q.box(0.84, 0.6, 0.1, 0, 0.03, -0.06, IRONC); grid(q, 0.05, 0.56, 0.82); q.add(new THREE.ShapeGeometry(profile(1.4)), 0.01, 0.125, 0.014, HOT, true);
      for (const x of [-0.3, 0.3]) q.box(0.07, 0.46, 0.03, x, 0.1, -0.122, dark(IRONC, 0.75)); for (const x of [-0.24, 0.24]) { q.box(0.05, 0.1, 0.05, x, 0.62, -0.06, IRONC); q.tube([x, 0.7, -0.035], [x, 0.94, -0.035], 0.028, PAINT, false, 6); } q.tube([-0.3, 0.9, -0.035], [0.3, 0.9, -0.035], 0.02, WOOD, false, 5); hen(up(q, 0.63), 0.02, -0.06, 0.9, 0xf0e8dc); }); }
  for (const s of [-1, 1]) { f.box(0.07, 0.2, 0.1, GX + s * 0.46, 0.12, GZ + 0.02, IRONC); f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8).rotateZ(PI / 2), GX + s * 0.46, PY + 0.06, GZ, BRASS); }
  // ceux qui tirent pour refermer
  { const top: V3 = [GX - 0.28, PY + 0.93, GZ - 0.06], a: V3 = [-0.4, 0.2, 0.4]; rope(f, top, a, 0.02, 0.006); for (const [k, c, dy] of [[0.0, 1, 0], [0.17, 4, 0], [0.38, 2, 0.13]]) { const x = a[0] + (top[0] - a[0]) * k * 0.9, y = a[1] + (top[1] - a[1]) * k * 0.9, z = a[2] + (top[2] - a[2]) * k * 0.9; if (dy) folk(K, f, x, z + 0.01, 2.6, cloth(3, c), { y: y - 0.23, L: [-0.012, y, 0.01], R: [0.012, y + 0.025, 0.01], step: 0.03 }); else folk(K, f, x - 0.02 - k * 0.1, z + 0.02, 2.4, cloth(3, c), { step: 0.05, L: [-0.015, Math.min(0.24, y), 0.05], R: [0.02, Math.min(0.24, y) + 0.01, 0.06] }); } }

  // la chaufferie : chaux, tôle, la cheminée, le tuyau de cuivre qui chauffe les plaques
  { const h = f.sub(-0.62, -0.66); h.box(0.6, 0.05, 0.46, 0, 0, 0, P0.basalt); h.shell('bt', 0.52, 0.3, 0.38, 0, 0.05, 0, P3.lime); tapaBand(h, 0, 0.27, 0.192, 0.52, 0.04); tinRoof(h, 0, 0.35, 0, 0.12, 0.27, 0.17, TIN); h.plate(0.13, 0.13, 0.006, -0.12, 0.05, 0.192, 0x2a2420); h.plate(0.1, 0.09, 0.006, -0.12, 0.06, 0.196, 0xff8a3a, true); h.plate(0.1, 0.1, 0.006, 0.12, 0.13, 0.192, LIT, true); for (const s of [-1, 1]) h.plate(0.04, 0.11, 0.008, 0.12 + s * 0.075, 0.125, 0.193, TIN); h.plate(0.1, 0.1, 0.006, -0.262, 0.13, 0, LIT, true, 0, -PI / 2); h.plate(0.1, 0.1, 0.006, 0, 0.13, -0.192, LIT, true, 0, PI);
    h.wall(0.04, 0.055, 0.66, 8, -0.13, 0.42, -0.06, P3.lime); h.wall(0.047, 0.047, 0.05, 8, -0.13, 1.0, -0.06, BLACK); smokeAt(K, h, -0.13, 1.1, -0.06, 1); f.tube([-0.36, 0.3, -0.62], [-0.3, 0.3, -0.35], 0.022, COPPER, false, 6); f.tube([-0.3, 0.3, -0.35], [-0.28, 0.17, -0.3], 0.022, COPPER, false, 6); }
  // les tôles neuves : la pile, et deux porteurs qui amènent la suivante
  { const g = f.sub(-0.74, -0.14, 0.1); for (let i = 0; i < 6; i++) g.box(0.36, 0.014, 0.24, (i % 2) * 0.012, i * 0.017, 0, i % 2 ? SHEET : dark(SHEET, 0.86)); const c = f.sub(-0.66, 0.2, 0.2); for (const [x, k] of [[-0.17, 3], [0.17, 0]]) folk(K, c, x, 0, PI / 2, cloth(3, k), { step: 0.045, L: [-0.045, 0.215, 0], R: [0.045, 0.215, 0] }); c.box(0.44, 0.012, 0.26, 0, 0.22, 0, SHEET); for (let i = 0; i < 5; i++) c.box(0.02, 0.006, 0.26, -0.18 + i * 0.09, 0.232, 0, dark(SHEET, 1.12)); }

  // les voitures finies, une poule sur chaque capot ; le patron, lunettes et écharpe, dans la première
  auto(f, 0.62, 0.58, -0.5, PAINT, { roof: false }); auto(f, 0.8, -0.04, -1.0, [0x3f6f9a, 0xe0a03a, 0x4f8f66][v], { roof: P3.lime });
  { const g = f.sub(0.62, 0.58, -0.5); folk(K, g, -0.075, 0, PI / 2, 0xf0e4c8, { sit: true, y: 0.115, hat: 'cap', hatColor: 0x7a4a2a, L: [-0.04, 0.17, 0.06], R: [0.09, 0.26, 0.03], look: { amp: 0.3, freq: 0.5 }, work: { s: 1, amp: 0.35, freq: 1.4, tool: () => undefined } }); g.box(0.1, 0.02, 0.012, -0.13, 0.18, 0.02, 0xd84a3e); }
  // l'héroïne sur son coussin, sa médaille ; l'artiste qui peint, celui qui pose les roues
  { const g = f.sub(0.12, 0.62, 0.63); g.box(0.12, 0.12, 0.12, 0, 0, 0, P3.lime); tapaBand(g, 0, 0.05, 0.062, 0.12, 0.03); g.box(0.13, 0.03, 0.13, 0, 0.12, 0, 0xb83a4a); hen(up(g, 0.15), 0, 0, 0.2, 0xd8783a); g.box(0.012, 0.016, 0.004, 0.012, 0.165, 0.02, 0xffd860); kid(K, f, 0.04, 0.8, 2.6, cloth(3, 5), { L: [-0.03, 0.2, 0.06], R: [0.03, 0.2, 0.06] }); folk(K, f, 0.42, 0.44, 0.9, cloth(3, 2), { apron: P3.lime, L: [-0.03, 0.11, 0.05], R: [0.03, 0.15, 0.07], work: { s: 1, amp: 0.4, freq: 1.1, tool: (h, a) => { h.tube(a, [a[0], a[1] + 0.01, a[2] + 0.05], 0.004, WOOD, false, 3); h.box(0.018, 0.014, 0.018, a[0], a[1], a[2] + 0.055, PAINT); } } }); }
  // la grille où refroidissent les gaufres : de l'or au gris, et celui qui s'est brûlé les doigts
  { const g = f.sub(-0.46, 0.56, 0.3); for (const s of [-1, 1]) { g.box(0.56, 0.014, 0.014, 0, 0.06, s * 0.1, IRONC); for (const u of [-0.25, 0.25]) g.box(0.014, 0.06, 0.014, u, 0, s * 0.1, IRONC); } for (let i = 0; i < 8; i++) g.box(0.01, 0.01, 0.22, -0.25 + i * 0.0715, 0.068, 0, IRONC); [0xb0b6ba, 0xc89a68, 0xf0a040].forEach((c, i) => wafer(g, 0.0, 0.078, -0.075 + i * 0.075, 0.82, 0.04, c, i > 1));
    folk(K, f, -0.12, 0.66, -1.3, cloth(3, 0), { apron: P3.lime, L: [-0.05, 0.13, 0.05], R: [0.01, 0.165, 0.045], work: { s: 1, amp: 0.3, freq: 3, tool: () => undefined } }); }
  // la clôture : les chutes de tôle, trouées en forme de voiture, et l'enfant qui passe la tête
  for (let i = 0; i < 3; i++) { const x = -0.8 + i * 0.335; if (i < 2) offcut(f, x, 0.93, 0, i % 2 ? SHEET : dark(SHEET, 0.9)); f.box(0.018, 0.28, 0.018, x - 0.168, 0, 0.93, WOOD); } for (let i = 0; i < 2; i++) { offcut(f, -0.95, 0.75 - i * 0.335, PI / 2, i % 2 ? SHEET : dark(SHEET, 0.9)); f.box(0.018, 0.28, 0.018, -0.95, 0, 0.58 - i * 0.335, WOOD); }
  kid(K, f, -0.44, 0.84, 0.4, cloth(3, 1), { L: [-0.03, 0.12, 0.06], R: [0.03, 0.12, 0.06] }); hen(f, -0.1, 0.86, 2.0, 0x4a3a34);
  for (const [x, z] of [[-0.93, 0.0], [0.24, 0.94], [0.93, -0.42]]) gasLamp(f, x, z, 0.32); cocotier(f, 0.88, -0.86, 0.74, 1322, { leaf, lean: 0.05, ry: 0.9 }); for (const [x, z, s] of [[-0.93, -0.3, 0.06], [0.3, -0.93, 0.07], [0.93, 0.2, 0.06], [0.55, 0.94, 0.05]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.75, 9).rotateX(-PI / 2).scale(1.15, 1, 0.8), 0.12, 0.003, 0.15, 0xc8b088); q.shell('b', 0.92, 0.12, 0.66, GX, 0, GZ + 0.33, P0.basalt); q.shell('b', 0.84, 0.1, 0.58, GX, 0.12, GZ + 0.32, IRONC); for (const s of [-1, 1]) q.shell('b', 0.07, 0.2, 0.1, GX + s * 0.46, 0.12, GZ + 0.02, IRONC);
  tilted(q, GX, PY - 0.016, GZ + 0.55, -PI / 2, PI / 2, (h) => { const g = h.sub(0, 0, PI / 2); g.add(new THREE.ShapeGeometry(profile(1.2)), 0.01, 0.1, 0.09, 0xffb04c, true); });
  { const g = q.sub(-0.46, 0.56, 0.3); g.box(0.44, 0.12, 0.2, 0, 0.09, 0, 0xc89a68); g.box(0.26, 0.09, 0.2, -0.07, 0.21, 0, 0xc89a68); post(q, -0.12, 0.66, cloth(3, 0)); }
  { const h = q.sub(-0.62, -0.66); h.shell('b', 0.56, 0.35, 0.42, 0, 0, 0, P3.lime); h.shell('bt', 0.565, 0.04, 0.425, 0, 0.27, 0, P1.tapaBrown); tinRoof(h, 0, 0.35, 0, 0.12, 0.27, 0.17, TIN, { far: true }); h.plate(0.11, 0.1, 0.006, -0.12, 0.06, 0.216, 0xff8a3a, true); h.plate(0.1, 0.1, 0.006, 0.12, 0.13, 0.216, LIT, true); h.wall(0.042, 0.055, 0.66, 5, -0.13, 0.42, -0.06, P3.lime); }
  for (const [x, z, a, c] of [[0.62, 0.58, -0.5, PAINT], [0.8, -0.04, -1.0, [0x3f6f9a, 0xe0a03a, 0x4f8f66][v]]]) { const g = q.sub(x, z, a, 0.86); g.box(0.5, 0.1, 0.17, 0, 0.065, 0, c); g.shell('b', 0.44, 0.06, 0.2, 0, 0.005, 0, 0x2a2624); g.box(0.33, 0.016, 0.2, -0.09, 0.27, 0, 0x2f2a28); g.shell('tb', 0.28, 0.11, 0.15, -0.1, 0.165, 0, dark(c, 0.7)); g.box(0.03, 0.05, 0.03, 0.17, 0.165, 0, BRASS); }
  q.box(0.36, 0.1, 0.24, -0.74, 0, -0.14, SHEET); q.box(0.44, 0.016, 0.26, -0.66, 0.22, 0.2, SHEET, false, 0, 0.2); for (const [x, z, c, y] of [[-0.8, 0.23, 3, 0], [-0.5, 0.17, 0, 0], [-0.42, 0.42, 1, 0], [-0.38, 0.3, 4, 0], [0.42, 0.44, 2, 0], [0.58, 0.6, 0, 0.12]]) post(q, x, z, cloth(3, c), y, y ? 0.12 : 0.17); q.box(0.12, 0.2, 0.12, 0.12, 0, 0.62, P3.lime);
  for (let i = 0; i < 2; i++) q.shell('bt', 0.3, 0.24, 0.008, -0.8 + i * 0.335, 0.012, 0.93, i % 2 ? SHEET : dark(SHEET, 0.9)); for (let i = 0; i < 2; i++) q.shell('bt', 0.008, 0.24, 0.3, -0.95, 0.012, 0.75 - i * 0.335, i % 2 ? SHEET : dark(SHEET, 0.9));
  for (const [x, z] of [[-0.93, 0.0], [0.24, 0.94], [0.93, -0.42]]) { q.wall(0.009, 0.013, 0.32, 3, x, 0, z, BLACK); q.box(0.042, 0.05, 0.042, x, 0.32, z, LIT, true); } cocotier(q, 0.86, -0.84, 0.74, 1322, { leaf, lean: 0.03, ry: 0.9, far: true, crown: 0.14 });
}

// ---------- Le Temps des Lagons : le grille-pain ----------

/** Boîte aux coins ronds, vue du dessus un rectangle de demi-côtés `a` × `b` ; `rings` : [hauteur, retrait] de bas en haut, puis le dessus fermé */
function rounded(f: Lean, x: number, z: number, a: number, b: number, r: number, rings: [number, number][], c: number, top = c) {
  const ring = (y: number, d: number): V3[] => { const P: V3[] = []; for (let q = 0; q < 4; q++) for (let i = 0; i < 3; i++) { const t = (q + i / 2) * (PI / 2), sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; P.push([sx * (a - r) + Math.cos(t) * (r - d), y, sz * (b - r) + Math.sin(t) * (r - d)]); } return P; };
  const S: number[] = []; for (let j = 0; j + 1 < rings.length; j++) { const p = ring(...rings[j]), q = ring(...rings[j + 1]); for (let i = 0; i < 12; i++) { const k = (i + 1) % 12; S.push(...p[i], ...q[i], ...p[k], ...p[k], ...q[i], ...q[k]); } } soup(f, S, x, 0, z, c);
  const q = ring(...rings[rings.length - 1]), T: number[] = []; for (let i = 1; i < 11; i++) T.push(...q[0], ...q[i + 1], ...q[i]); soup(f, T, x, 0, z, top);
}
const REAR: [number, number][] = [[-0.21, 0.045], [0, 0.045], [0, 0.217], [-0.12, 0.22], [-0.2, 0.15], [-0.215, 0.13]], FRONT: [number, number][] = [[0, 0.045], [0.21, 0.045], [0.215, 0.11], [0.2, 0.125], [0.09, 0.14], [0.04, 0.215], [0, 0.217]];
/** Petite auto ronde, longue de 0,43, le nez vers +x : `c` l'arrière, `c2` l'avant ; `glass` : ses vitres ; `bars` : les traces du gril */
function runabout(f: Lean, x: number, z: number, ry: number, c: number, o: { c2?: number; y?: number; glass?: number; tire?: number; bars?: number } = {}) {
  const g = up(f.sub(x, z, ry), o.y ?? 0), c2 = o.c2 ?? c, glass = o.glass ?? 0x9db4c6, tire = o.tire ?? 0x2a2a2e;
  for (const [P, k, w] of [[REAR, c, 0.17], [FRONT, c2, c2 === c ? 0.17 : 0.178]] as [[number, number][], number, number][]) { const s = new THREE.Shape(); P.forEach(([u, y], i) => (i ? s.lineTo(u, y) : s.moveTo(u, y))); g.add(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), 0, 0, 0, k); }
  for (const s of [-1, 1]) { const Z = s * 0.0905, F = (P: V3[]) => facet(g, s > 0 ? P : P.reverse(), glass); F([[-0.11, 0.145, Z], [-0.015, 0.145, Z], [-0.015, 0.2, Z], [-0.1, 0.203, Z]]); F([[0.005, 0.145, Z], [0.065, 0.145, Z], [0.03, 0.2, Z], [0.005, 0.2, Z]]); g.box(0.012, 0.022, 0.03, 0.214, 0.09, s * 0.055, 0xffe8b0, true); }
  facet(g, [[0.094, 0.143, 0.07], [0.094, 0.143, -0.07], [0.047, 0.21, -0.07], [0.047, 0.21, 0.07]], glass); facet(g, [[-0.196, 0.158, -0.065], [-0.196, 0.158, 0.065], [-0.13, 0.213, 0.065], [-0.13, 0.213, -0.065]], glass);
  for (const u of [-0.13, 0.13]) for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 8, 1, true).rotateX(PI / 2), u, 0.046, s * 0.08, tire); g.add(new THREE.CircleGeometry(0.046, 8).rotateY(s > 0 ? 0 : PI), u, 0.046, s * 0.0955, tire); g.add(new THREE.CircleGeometry(0.022, 6).rotateY(s > 0 ? 0 : PI), u, 0.046, s * 0.097, dark(c, 1.25)); }
  if (o.bars) { for (const u of [-0.1, -0.05, 0.0]) g.box(0.018, 0.004, 0.15, u, 0.2185, 0, o.bars); for (const u of [0.125, 0.17]) g.box(0.016, 0.004, 0.15, u, 0.133, 0, o.bars); for (const s of [-1, 1]) for (const u of [-0.17, -0.06, 0.05, 0.19]) g.box(0.014, 0.05, 0.004, u, 0.09, s * 0.0905, o.bars); }
  return g;
}
/** Tranche de tôle, en forme de tranche de pain, debout, face à +z, épaisse de `d` */
function slice(f: Lean, x: number, y: number, z: number, d = 0.03, k = 1) {
  const s = new THREE.Shape(); ([[-0.13, 0], [0.13, 0], [0.13, 0.15], [0.16, 0.19], [0.145, 0.245], [0.08, 0.27], [-0.08, 0.27], [-0.145, 0.245], [-0.16, 0.19], [-0.13, 0.15]] as [number, number][]).forEach(([a, b], i) => (i ? s.lineTo(a * k, b * k) : s.moveTo(a * k, b * k)));
  f.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, 0x6a7a88); f.add(new THREE.ShapeGeometry(s).scale(0.86, 0.88, 1), x, y + 0.016 * k, z + d / 2 + 0.002, 0xc4ccd0);
}

const TX = 0.02, TZ = -0.5, TT = 0.6;

function toaster(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ENAMEL = [0xf2e6cc, 0xe08a5a, 0x8aa86a][v], TRIM = [0xd8603a, 0xf2e6cc, 0xf2e6cc][v], JAM = [0xb8405a, 0x6a4a8a, 0x4a78b0][v], TOAST = 0xe0a354, CRUST = 0x9a5a2a, leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], CHROME = 0xb8c2c8, COAL = 0x231c1a;
  soil(f, [[0.1, 0.1, 0.72], [-0.5, 0.45, 0.46], [0.55, 0.45, 0.46], [-0.6, -0.45, 0.36], [0.72, -0.5, 0.3]], 0xc8c0ae, 1331);

  // le grille-pain : émail aux coins ronds, base de chrome, deux fentes qui rougeoient
  rounded(f, TX, TZ, 0.5, 0.33, 0.12, [[0.03, 0], [0.1, 0]], CHROME); rounded(f, TX, TZ, 0.475, 0.305, 0.12, [[0.1, 0], [0.48, 0], [0.565, 0.03], [TT, 0.085]], ENAMEL); for (const [a, b] of [[-0.4, 0.24], [0.4, 0.24], [0.4, -0.24], [-0.4, -0.24]]) f.box(0.07, 0.03, 0.07, TX + a, 0, TZ + b, BLACK);
  for (const s of [-1, 1]) { f.box(0.7, 0.012, 0.2, TX, TT, TZ + s * 0.12, CHROME); f.box(0.64, 0.008, 0.15, TX, TT + 0.008, TZ + s * 0.12, 0x5a2a18); f.box(0.62, 0.006, 0.1, TX, TT + 0.013, TZ + s * 0.12, HOT, true); }
  for (const [ry, len, x, z] of [[0, 0.7, TX, TZ + 0.307], [PI / 2, 0.36, TX + 0.477, TZ], [PI, 0.7, TX, TZ - 0.307], [-PI / 2, 0.36, TX - 0.477, TZ]]) tapaBand(f, x, 0.4, z, len, 0.06, { ry, base: TRIM === 0xf2e6cc ? TRIM : P0.tapa, a: ENAMEL === 0xf2e6cc ? TRIM : P0.tapaBrown });
  // la façade : la molette au plus fort, le témoin, les fentes où l'on voit le feu, le tiroir aux miettes
  { const g = f.sub(TX, TZ + 0.307); g.add(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 12).rotateX(PI / 2), -0.27, 0.25, 0.012, CHROME); disc(g, -0.27, 0.25, 0.028, 0.055, 12, BLACK); g.box(0.012, 0.05, 0.008, -0.248, 0.23, 0.03, TRIM, false, -0.8); for (let i = 0; i < 7; i++) { const a = -2.2 + i * 0.73, r = 0.1; g.add(new THREE.CircleGeometry(0.008 + i * 0.0016, 5), -0.27 + Math.sin(a) * r, 0.25 + Math.cos(a) * r, 0.004, i > 4 ? 0xe8542a : 0x6a5a4a); }
    for (let i = 0; i < 4; i++) g.plate(0.2, 0.02, 0.004, 0.02, 0.17 + i * 0.045, 0.003, HOT, true); disc(g, -0.12, 0.3, 0.004, 0.014, 7, 0xffd060, true);
    g.box(0.36, 0.045, 0.16, -0.05, 0.04, 0.05, dark(CHROME, 0.8)); g.box(0.33, 0.006, 0.13, -0.05, 0.082, 0.055, 0x8a6a48); for (let i = 0; i < 9; i++) g.box(0.022, 0.014, 0.018, -0.18 + i * 0.033, 0.086, 0.03 + H(i, 5) * 0.06, i % 3 ? CRUST : 0xc8ccd0, false, 0, i);
    // la manette, et celui qui s'y pend de tout son poids
    g.plate(0.03, 0.3, 0.006, 0.3, 0.14, 0.002, BLACK); g.box(0.13, 0.04, 0.09, 0.3, 0.31, 0.045, BLACK); g.box(0.135, 0.01, 0.094, 0.3, 0.327, 0.045, TRIM); folk(K, g, 0.3, 0.045, 0.5, cloth(4, 1), { y: 0.075, L: [-0.035, 0.3, 0], R: [0.035, 0.3, 0], step: 0.035, look: { amp: 0.4, freq: 0.7 } }); }

  // au dos : la porte des gens, sa fenêtre, la plaque du fabricant
  { const g = f.sub(TX, TZ - 0.307, PI); g.plate(0.12, 0.2, 0.008, 0.2, 0.1, 0, TRIM); g.plate(0.08, 0.06, 0.004, 0.2, 0.21, 0.005, LIT, true); g.box(0.16, 0.05, 0.08, 0.2, 0, 0.04, CHROME); for (const x of [-0.22, -0.06]) g.plate(0.11, 0.1, 0.004, x, 0.2, 0.001, LIT, true); }
  // les autos : l'une dans la fente, l'autre en plein vol, la troisième qui tombe dans la natte
  tilted(f, TX + 0.04, 0.53, TZ - 0.12, 0, 0.16, (h) => runabout(h, 0, 0, 0, TOAST, { bars: CRUST, glass: 0xf2cc88 }));
  tilted(f, -0.16, 0.94, -0.1, PI + 0.55, 0.45, (h) => runabout(h, 0, 0, 0, TOAST, { bars: CRUST, glass: 0xf2cc88 }));
  for (const [x, z, h] of [[-0.05, -0.32, 0.2], [0.03, -0.24, 0.26], [-0.13, -0.22, 0.17]]) f.box(0.012, h, 0.012, x, 0.66, z, 0xfff0d0, 'neon');
  { const draw = (g: Lean) => tilted(g, -0.5, 0.25, 0.42, PI + 0.6, -0.22, (h) => runabout(h, 0, 0, 0, TOAST, { bars: CRUST, glass: 0xf2cc88 })); if (K.fan) K.fan((q) => draw(f.on(q, [0, 0, 0])), f.w(-0.5, 0.3, 0.42), [1, 0, 0], 0.12, 0.45, 0, 0.2); else draw(f); }
  { const c: V3 = [-0.5, 0.13, 0.42], R = 0.27, P: V3[] = [0, 1, 2, 3].map((i) => { const a = 0.45 + i * (PI / 2); return [c[0] + Math.sin(a) * R, 0.24, c[2] + Math.cos(a) * R]; }); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; facet(f, [c, a, b], i % 2 ? P1.mat : dark(P1.mat, 0.88), true); f.tube(a, b, 0.007, P1.tapaBrown, false, 3); }
    P.forEach((q, i) => { const a = 0.45 + i * (PI / 2), k = 1.17; folk(K, f, c[0] + Math.sin(a) * R * k, c[2] + Math.cos(a) * R * k, a + PI, cloth(4, [0, 3, 5, 2][i]), { step: 0.035, L: [-0.02, 0.24, 0.045], R: [0.02, 0.24, 0.045] }); }); }

  // le pain de tôle : la miche entamée sur sa planche, le couteau, la tranche qu'on hisse
  { const g = f.sub(0.79, -0.58, 0.06); g.box(0.36, 0.025, 0.72, 0, 0, 0, 0xb08850); slice(g, 0, 0.025, -0.2, 0.28); for (const [z, a] of [[0.02, 0], [0.09, 0.03], [0.17, 0.08]]) { void a; slice(g, z * 0.1, 0.025, z, 0.03); } tilted(g, 0, 0.05, 0.31, 0, 0, (h) => { const q = h.sub(0, 0, 0); q.add(new THREE.BoxGeometry(0.29, 0.03, 0.27), 0, 0, -0.01, 0x6a7a88); q.add(new THREE.BoxGeometry(0.24, 0.006, 0.22), 0, 0.016, -0.01, 0xc4ccd0); });
    g.box(0.006, 0.05, 0.4, -0.1, 0.33, -0.1, 0xd8dcde); g.box(0.022, 0.055, 0.15, -0.1, 0.33, 0.17, 0x6a4028); }
  { const x = TX + 0.54, z = TZ + 0.06; const g = f.sub(x, z, PI / 2); slice(g, 0, 0.27, 0, 0.028, 0.9); rope(f, [x, 0.51, z], [x - 0.07, 0.8, z], 0, 0.004); folk(K, f, TX + 0.4, z, PI / 2, cloth(4, 4), { y: TT - 0.01, L: [-0.02, 0.77, 0.06], R: [0.02, 0.8, 0.07], step: 0.03 }); folk(K, f, x + 0.03, z + 0.09, PI, cloth(4, 0), { L: [-0.03, 0.27, 0.05], R: [0.03, 0.27, 0.05] }); }

  // la confiture : on tartine l'auto encore tiède, dans son assiette
  f.wall(0.29, 0.2, 0.022, 14, 0.66, 0, 0.22, 0xf4f0e8); for (const [r, y, c] of [[0.29, 0.022, P3.paintBlue], [0.27, 0.0235, 0xf4f0e8], [0.2, 0.025, 0xe4ded2]]) f.add(new THREE.CircleGeometry(r, 14).rotateX(-PI / 2), 0.66, y, 0.22, c);
  runabout(f, 0.66, 0.22, 0.42, TOAST, { c2: JAM, y: 0.025 }); { const g = f.sub(0.66, 0.22, 0.42); for (const [u, w] of [[-0.02, 0.05], [-0.045, 0.03], [-0.03, 0.045]]) g.box(0.03, 0.008, w, u, 0.243, w - 0.05, JAM); }
  folk(K, f, 0.4, 0.36, 2.0, cloth(4, 5), { apron: P0.tapa, L: [-0.03, 0.12, 0.05], R: [0.02, 0.21, 0.06], work: { s: 1, amp: 0.35, freq: 0.9, tool: (h, a) => { h.box(0.016, 0.012, 0.05, a[0], a[1], a[2], 0x6a4028); h.box(0.022, 0.005, 0.1, a[0], a[1] + 0.003, a[2] + 0.07, CHROME); h.box(0.024, 0.01, 0.04, a[0], a[1] + 0.005, a[2] + 0.1, JAM); } } });
  [JAM, 0xe0922a, 0x5a8a4a].forEach((c, i) => { const x = 0.88 - i * 0.05, z = 0.53 + i * 0.11; f.wall(0.045, 0.045, 0.08, 8, x, 0, z, c === JAM && i ? 0x3e5f86 : c); f.wall(0.047, 0.05, 0.02, 8, x, 0.08, z, 0xf4ecd8); f.box(0.05, 0.035, 0.004, x, 0.02, z + 0.045, 0xf4ecd8); if (i) f.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), x, 0.1, z, [0, 0xd8603a, 0x4a78b0][i]); else f.add(new THREE.CircleGeometry(0.043, 8).rotateX(-PI / 2), x, 0.094, z, c); });

  // celle du patron, oubliée dedans : toute noire, on la gratte au couteau
  runabout(f, 0.32, 0.76, 0.3, COAL, { glass: 0x4a3a32, tire: 0x1a1614 }); { const g = f.sub(0.32, 0.76, 0.3); for (const [u, y, z] of [[0.12, 0.139, 0.02], [-0.06, 0.22, -0.03], [-0.1, 0.22, 0.04], [0.17, 0.133, -0.04]]) g.box(0.012, 0.004, 0.03, u, y, z, 0xc8481c, true, 0, u * 9); const [a, b, c] = g.w(0.02, 0.26, 0); K.smoke(a, b, c, 0); }
  folk(K, f, 0.02, 0.74, 1.5, 0xf4ecdc, { hat: 'brim', hatColor: 0x3a3430, legs: 0x3a4a5a, L: [0.03, 0.125, 0.045], R: [-0.03, 0.135, 0.045] }); kid(K, f, 0.44, 0.92, PI + 0.2, cloth(4, 3), { L: [-0.03, 0.11, 0.05], R: [0.02, 0.2, 0.06], work: { s: 1, amp: 0.5, freq: 2.2, tool: (h, a) => h.box(0.016, 0.004, 0.09, a[0], a[1], a[2] + 0.04, CHROME) } }); for (let i = 0; i < 9; i++) f.box(0.016, 0.008, 0.014, 0.3 + H(i, 2) * 0.24, 0.004, 0.9 + H(i, 8) * 0.07, COAL, false, 0, i);

  // le courant : la grosse prise, le fil qui serpente, les panneaux du toit
  { const h = f.sub(-0.74, -0.66); h.box(0.42, 0.03, 0.36, 0, 0, 0, P4.concreteD); h.shell('b', 0.36, 0.36, 0.3, 0, 0.03, 0, P4.concrete); h.box(0.42, 0.025, 0.36, 0, 0.39, 0, P4.glulam); tapaBand(h, 0, 0.345, 0.152, 0.36, 0.035); for (const s of [-1, 1]) tilted(h, s * 0.1, 0.44, 0, 0, 0, (q) => { q.add(new THREE.BoxGeometry(0.18, 0.012, 0.3).rotateX(0.32), 0, 0.035, 0, 0x2c4a72); q.add(new THREE.BoxGeometry(0.004, 0.004, 0.3).rotateX(0.32), 0, 0.044, 0, 0x9ab0c4); });
    h.box(0.2, 0.2, 0.012, 0, 0.11, 0.155, 0xf6f2ea); disc(h, 0, 0.21, 0.163, 0.078, 10, 0xd8d0c4); h.add(new THREE.CylinderGeometry(0.062, 0.05, 0.05, 9).rotateX(PI / 2), 0, 0.21, 0.188, TRIM); h.plate(0.08, 0.09, 0.005, 0.181, 0.2, 0, LIT, true, 0, PI / 2); h.plate(0.09, 0.2, 0.005, -0.06, 0.03, -0.151, P4.glulam, false, 0, PI); h.plate(0.08, 0.08, 0.005, 0.09, 0.17, -0.151, LIT, true, 0, PI); h.plate(0.12, 0.08, 0.005, -0.181, 0.17, 0, LIT, true, 0, -PI / 2);
    const C: V3[] = [[-0.74, 0.21, -0.45], [-0.73, 0.13, -0.38], [-0.7, 0.015, -0.33], [-0.6, 0.015, -0.24], [-0.5, 0.015, -0.27], [-0.47, 0.015, -0.4], [-0.45, 0.06, -0.48]]; for (let i = 0; i + 1 < C.length; i++) f.tube(C[i], C[i + 1], 0.016, TRIM, false, 5); }
  hen(f, -0.16, 0.0, 2.4, 0x8a4a2a); hen(f, 0.12, 0.06, -2.6, 0xf0e8dc); kid(K, f, -0.12, 0.72, 0.6, cloth(4, 2), { L: [-0.03, 0.26, 0.02], R: [0.03, 0.27, 0.02] }); void K;
  lamp4(f, -0.92, 0.1, 0.6, 0.34); lamp4(f, 0.93, 0.02, -2.4, 0.34); lamp4(f, -0.1, 0.94, 3.0, 0.3); cocotier(f, -0.9, -0.22, 0.6, 1332, { leaf, lean: 0.05, ry: 2.4 }); cocotier(f, 0.4, -0.92, 0.78, 1333, { leaf, lean: 0.04, ry: 0.6 }); for (const [x, z, s] of [[-0.93, 0.82, 0.06], [-0.4, -0.93, 0.07], [0.92, 0.86, 0.06], [0.93, -0.12, 0.05]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.75, 9).rotateX(-PI / 2).scale(1.2, 1, 0.8), 0.05, 0.003, 0.2, 0xc8c0ae);
  q.shell('b', 0.96, 0.07, 0.64, TX, 0.03, TZ, CHROME); q.shell('b', 0.93, 0.4, 0.6, TX, 0.1, TZ, ENAMEL); q.shell('b', 0.85, 0.1, 0.52, TX, 0.5, TZ, ENAMEL); q.shell('bt', 0.94, 0.05, 0.61, TX, 0.41, TZ, TRIM); for (const s of [-1, 1]) q.plate(0.64, 0.02, 0.14, TX, TT - 0.012, TZ + s * 0.12, HOT, true); q.plate(0.2, 0.15, 0.004, TX + 0.02, 0.17, TZ + 0.303, HOT, true); q.box(0.13, 0.04, 0.09, TX + 0.3, 0.31, TZ + 0.34, BLACK); q.box(0.36, 0.045, 0.14, TX - 0.05, 0.03, TZ + 0.37, CRUST);
  const mini = (h: Lean, c: number, c2 = c) => { h.shell('b', 0.42, 0.09, 0.17, 0, 0.03, 0, c); h.shell('b', 0.22, 0.09, 0.15, -0.06, 0.12, 0, c); if (c2 !== c) h.shell('b', 0.21, 0.094, 0.176, 0.107, 0.03, 0, c2); };
  tilted(q, TX + 0.04, 0.53, TZ - 0.12, 0, 0.16, (h) => mini(h, TOAST)); tilted(q, -0.16, 0.94, -0.1, PI + 0.55, 0.45, (h) => mini(h, TOAST)); tilted(q, -0.5, 0.3, 0.42, PI + 0.6, -0.22, (h) => mini(h, TOAST)); q.add(new THREE.CircleGeometry(0.29, 8).rotateX(-PI / 2), 0.66, 0.02, 0.22, 0xf4f0e8); mini(q.sub(0.66, 0.22, 0.42), TOAST, JAM); mini(q.sub(0.32, 0.76, 0.3), COAL);
  q.plate(0.38, 0.01, 0.38, -0.5, 0.18, 0.42, P1.mat, false, 0, 0.45 + PI / 4); for (let i = 0; i < 4; i++) { const a = 0.45 + i * (PI / 2); post(q, -0.5 + Math.sin(a) * 0.31, 0.42 + Math.cos(a) * 0.31, cloth(4, [0, 3, 5, 2][i])); } for (const [x, z, c, y] of [[0.4, 0.36, 5, 0], [0.02, 0.74, 1, 0], [0.44, 0.92, 3, 0], [TX + 0.3, TZ + 0.36, 1, 0.09], [TX + 0.4, -0.44, 4, TT]]) post(q, x, z, cloth(4, c), y);
  q.shell('b', 0.29, 0.27, 0.42, 0.79, 0.02, -0.68, 0x6a7a88); q.shell('b', 0.29, 0.04, 0.27, 0.79, 0.02, -0.3, 0xc4ccd0); q.box(0.03, 0.24, 0.27, TX + 0.54, 0.27, -0.44, 0x9aa6ae); q.shell('b', 0.4, 0.4, 0.34, -0.74, 0, -0.66, P4.concrete); q.plate(0.38, 0.02, 0.3, -0.74, 0.45, -0.66, 0x2c4a72); q.box(0.12, 0.12, 0.05, -0.74, 0.15, -0.48, TRIM);
  for (const [x, z] of [[-0.92, 0.1], [0.93, 0.02], [-0.1, 0.94]]) { q.wall(0.009, 0.011, 0.32, 3, x, 0, z, P4.glulam); q.box(0.06, 0.02, 0.03, x, 0.32, z, LIT, true); } cocotier(q, -0.88, -0.22, 0.6, 1332, { leaf, lean: 0.03, ry: 2.4, far: true, crown: 0.13 }); cocotier(q, 0.4, -0.83, 0.78, 1333, { leaf, lean: 0.03, ry: 0.6, far: true, crown: 0.14 });
}

// ---------- Les Cités-Récifs : les nuages en neige ----------

const CLOUD = 0xf4f4fa, SHADE = 0xdcdeec;
/** Nuage : cinq boules aplaties, le dessous plat et gris. `s` : sa demi-longueur ; il luit doucement la nuit */
function cloud(f: Lean, x: number, y: number, z: number, s: number, ry = 0, c = CLOUD, low = SHADE, glow = true) {
  const g = up(f.sub(x, z, ry, s), y / s), G = glow ? 'neon' : false; ([[0, 0.1, 0, 0.5, 0.42], [-0.52, 0, 0.05, 0.36, 0.3], [0.52, 0.02, -0.03, 0.38, 0.32], [0.2, 0.3, -0.05, 0.36, 0.34], [-0.24, 0.26, 0.1, 0.3, 0.28]] as number[][]).forEach(([a, b, d, r, h], i) => g.ball(r, a, b, d, i > 2 ? c : i ? dark(c, 0.97) : c, G, 1, h / r, 0.8, i ? 0 : 1)); g.ball(0.6, 0, -0.1, 0, low, false, 1.15, 0.25, 0.6);
}
/** Pointe de neige bien ferme, le bout recourbé, 24 triangles ; `s` à -1 : elle pend */
function peak(f: Lean, x: number, y: number, z: number, r: number, h: number, a: number, s = 1) {
  const P: number[] = [], R: [number, number, number][] = [[r, 0, 0], [r * 0.52, h * 0.5, h * 0.06], [0, h, h * 0.3]], at = (k: number, i: number): V3 => { const [q, y1, o] = R[k], t = (i / 6) * PI * 2 + k * 0.4; return [Math.cos(t) * q + Math.cos(a) * o, y1 * s, Math.sin(t) * q + Math.sin(a) * o]; };
  for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const A = at(k, i), B = at(k, i + 1), C = at(k + 1, i), D = at(k + 1, i + 1); if (s > 0) { P.push(...A, ...C, ...B); if (!k) P.push(...B, ...C, ...D); } else { P.push(...A, ...B, ...C); if (!k) P.push(...B, ...D, ...C); } } soup(f, P, x, y, z, CLOUD, 'neon');
}
/** Voiture volante, longue de 0,42, le nez vers +x : une petite pirogue de nacre, sa bulle, son balancier. `fill` : 0 à plat et vide, 1 pleine de nuage */
function skiff(f: Lean, x: number, y: number, z: number, ry: number, c: number, fill = 1, crew?: (g: Lean) => void) {
  const g = up(f.sub(x, z, ry), y), h = 0.35 + 0.65 * fill, W = 0.1;
  const S: [number, number, number][] = [[-0.21, 0.03, 0.3], [-0.13, 0.09, 0.9], [0.02, 0.1, 1], [0.14, 0.08, 0.8], [0.23, 0.045, 0.15]], T: number[] = [], B: number[] = [];
  const at = (i: number, k: number): V3 => { const [u, t, w] = S[i], a = (k / 6) * PI * 2; return [u, 0.05 + Math.max(-0.05, Math.sin(a) * t * 0.62 * (Math.sin(a) > 0 ? h : 0.7)) + (i === 0 ? 0.03 : 0) * h, Math.cos(a) * W * w]; };
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const a = at(i, k), b = at(i + 1, k), d = at(i, k + 1), e = at(i + 1, k + 1); (k < 3 ? T : B).push(...a, ...b, ...e, ...a, ...e, ...d); } soup(g, T, 0, 0, 0, c); soup(g, B, 0, 0, 0, P5.shell);
  g.tube([-0.13, 0.05 + 0.03 * h, 0], [-0.12, 0.035, 0.17], 0.007, P5.weave, false, 4); g.tube([0.1, 0.05 + 0.03 * h, 0], [0.09, 0.035, 0.17], 0.007, P5.weave, false, 4); g.ball(0.024, -0.015, 0.032, 0.17, P5.shell, false, 6, 0.8, 0.9);
  for (const s of [-1, 1]) g.box(0.016, 0.016, 0.02, 0.2, 0.06, s * 0.024, 0xfff0c0, true);
  if (fill > 0.8) { if (crew) crew(g); else g.ball(0.062, 0.05, 0.1, 0, P5.pearlGlass, true, 1.15, 0.8, 0.85); for (const [u, r] of [[-0.24, 0.035], [-0.29, 0.026], [-0.33, 0.017]]) g.ball(r, u, 0.075, 0.01, CLOUD, 'neon'); f.add(new THREE.TorusGeometry(0.075, 0.006, 3, 12).rotateX(-PI / 2).scale(1.7, 1, 0.8), x, y - 0.012, z, P5.neon, 'neon', 0, 0, ry); }
}

const BX = -0.12, BZ = -0.4;

function snow(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), C1 = [0xe07a5a, 0x7ab0a0, 0xe0b04a][v], C2 = [0x8ab060, 0xd8705a, 0x9a78c0][v], C3 = [0xe8b84a, 0x8a7ac8, 0x6aa870][v], leaf = [0x4f9a5a, 0x5a9a48, 0x3f8f66][v], WHISK = 0xb8b4c4;
  soil(f, [[0.05, 0.3, 0.7], [-0.55, 0.45, 0.42], [0.6, 0.1, 0.42], [-0.1, -0.5, 0.6]], 0xd8ccc0, 1341);

  // le bol de nacre, son anneau, sa frise, la neige qui monte et déborde d'un côté
  f.wall(0.24, 0.27, 0.05, 14, BX, 0, BZ, P5.weave); f.wall(0.4, 0.22, 0.18, 14, BX, 0.05, BZ, P5.shellD); f.wall(0.475, 0.4, 0.2, 14, BX, 0.23, BZ, P5.shell); f.add(new THREE.TorusGeometry(0.475, 0.014, 4, 20).rotateX(-PI / 2), BX, 0.43, BZ, P5.neon, 'neon'); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2, r = 0.445; f.add(new THREE.CircleGeometry(0.04, 3).rotateZ(PI / 2).rotateX(-0.36), BX + Math.sin(a) * r, 0.33, BZ + Math.cos(a) * r, i % 2 ? P1.tapaBrown : C1, false, 0, 0, a); }
  f.add(new THREE.CircleGeometry(0.46, 14).rotateX(-PI / 2), BX, 0.42, BZ, CLOUD, 'neon');
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = 0.33; f.ball(0.13, BX + Math.sin(a) * r, 0.44, BZ + Math.cos(a) * r, i % 2 ? CLOUD : SHADE, 'neon', 1, 0.75, 1); peak(f, BX + Math.sin(a) * r, 0.5, BZ + Math.cos(a) * r, 0.085, 0.13 + H(i, 3) * 0.07, a + 1.8); }
  for (const [a, y, r] of [[0.75, 0.42, 0.1], [0.78, 0.33, 0.085], [0.72, 0.24, 0.07], [0.8, 0.12, 0.06], [0.74, 0.03, 0.085], [0.95, 0.02, 0.06]]) f.ball(r, BX + Math.sin(a) * (0.33 + y * 0.36 + (y < 0.05 ? 0.06 : 0)), y, BZ + Math.cos(a) * (0.33 + y * 0.36 + (y < 0.05 ? 0.06 : 0)), CLOUD, 'neon', 1, 0.9, 1);

  // le fouet : quatre boucles d'argent qui tournent, leur manche ligaturé, le bras tressé qui les tient
  { const top: V3 = [BX, 1.36, BZ], pv = f.w(BX, 1, BZ), q = f.on(K.turn(pv, [0, 1, 0], 1.7), pv), tip = 0.1; const at = (t: number, r: number, a: number): V3 => { const y = 1.36 - t * 0.98, o = tip * t; return [BX + o + Math.sin(a) * r, y, BZ + Math.cos(a) * r]; };
    for (let k = 0; k < 4; k++) { const a = (k / 4) * PI; const W = [[0.42, 0.02], [0.55, 0.1], [0.7, 0.17], [0.86, 0.17], [0.97, 0.09], [1, 0]]; for (const s of [-1, 1]) for (let i = 0; i + 1 < W.length; i++) q.tube(at(W[i][0], W[i][1] * s, a), at(W[i + 1][0], W[i + 1][1] * s, a), 0.0095, WHISK, false, 3); }
    q.tube(top, at(0.43, 0, 0), 0.036, P5.weave, false, 7); for (const [t, c] of [[0.1, C1], [0.36, C1], [0.42, P5.shellD]]) q.tube(at(t, 0, 0), at(t + 0.035, 0, 0), 0.043, c, false, 7);
    const A: V3[] = [[BX - 0.12, 0, -0.95], [BX - 0.1, 0.5, -0.99], [BX - 0.06, 1.02, -0.92], [BX - 0.02, 1.34, -0.72], [BX, 1.46, BZ]]; for (let i = 0; i < 4; i++) f.tube(A[i], A[i + 1], 0.05 - i * 0.006, i % 2 ? P5.shell : P5.shellD, false, 6); f.ball(0.085, BX, 1.45, BZ, P5.shell, false, 1, 0.8, 1, 1); starRing(f, BX, 1.45, BZ, 0.11, { ticks: false }); f.wall(0.08, 0.12, 0.05, 8, BX - 0.12, 0, -0.93, P5.weave); }

  // l'échelle, et celle qui pousse un nuage par-dessus le bord ; les autres arrivent en laisse
  { const g = f.sub(-0.64, -0.22, -0.5); for (let i = 0; i < 4; i++) g.box(0.2, 0.035, 0.08, 0, 0.06 + i * 0.08, 0.12 - i * 0.07, P5.weave); for (const s of [-1, 1]) g.tube([s * 0.1, 0, 0.17], [s * 0.1, 0.34, -0.12], 0.01, P5.shellD, false, 4); folk(K, g, 0, -0.09, PI - 0.3, cloth(5, 2), { y: 0.335, L: [-0.05, 0.5, 0.05], R: [0.05, 0.5, 0.05], step: 0.04 }); } cloud(f, -0.52, 0.62, -0.36, 0.17, 0.6);
  { const hand: V3 = [-0.72, 0.13, 0.2]; folk(K, f, -0.74, 0.14, 2.6, cloth(5, 0), { L: [-0.02, 0.12, 0.05], R: [0.02, 0.13, 0.06], step: 0.045 }); for (const [x, y, z, s] of [[-0.86, 0.36, 0.44, 0.12], [-0.58, 0.3, 0.38, 0.1]]) { cloud(f, x, y, z, s, 0.6); rope(f, hand, [x, y - 0.03, z], 0.01, 0.003); } }
  // le petit nuage mal élevé, au pied du lampadaire
  { folk(K, f, -0.38, 0.53, 0.2, cloth(5, 4), { hat: 'brim', R: [-0.05, 0.14, 0.03], L: [0.02, 0.1, 0.04], look: { amp: 0.6, freq: 0.3, phase: 1 } }); cloud(f, -0.55, 0.17, 0.72, 0.1, 0.3, 0xb8bcd0, 0x8a90ac, false); rope(f, [-0.42, 0.135, 0.56], [-0.5, 0.17, 0.69], 0.01, 0.003); for (let i = 0; i < 7; i++) f.box(0.004, 0.04, 0.004, -0.62 + (i % 4) * 0.035, 0.025 + H(i, 2) * 0.06, 0.7 + (i % 3) * 0.02, 0x6a9ac0); f.add(new THREE.CircleGeometry(0.07, 8).rotateX(-PI / 2).scale(1.4, 1, 0.8), -0.6, 0.009, 0.74, 0x5a8ab0); lamp5(f, -0.7, 0.76, 0.32); }

  // le chef vérifie : le bol à l'envers sur la tête de l'apprenti ; pour l'autre, elle n'était pas assez ferme
  { const g = f.sub(0.11, 0.68, 0.63); folk(K, g, 0.02, 0, 0, cloth(5, 3), { L: [-0.045, 0.07, 0.01], R: [0.045, 0.07, 0.01] }); g.wall(0.055, 0.092, 0.07, 9, 0.02, 0.25, 0, P5.shell); g.add(new THREE.CircleGeometry(0.055, 9).rotateX(-PI / 2), 0.02, 0.32, 0, P5.nacre); g.add(new THREE.TorusGeometry(0.092, 0.007, 3, 12).rotateX(-PI / 2), 0.02, 0.25, 0, C1); g.add(new THREE.CircleGeometry(0.09, 9).rotateX(PI / 2), 0.02, 0.252, 0, SHADE); for (let i = 0; i < 5; i++) { const a = i * 1.26; peak(g, 0.02 + Math.sin(a) * 0.058, 0.255, Math.cos(a) * 0.058, 0.034, 0.07, a, -1); }
    g.wall(0.055, 0.065, 0.09, 7, -0.15, 0, 0, P5.weave); g.add(new THREE.CircleGeometry(0.055, 7).rotateX(-PI / 2), -0.15, 0.09, 0, P5.nacre); folk(K, g, -0.15, 0, PI / 2, 0xf4f0f4, { y: 0.09, apron: C1, L: [-0.05, 0.28, 0.08], R: [0.05, 0.28, 0.08] }); g.wall(0.024, 0.018, 0.03, 7, -0.15, 0.27, 0, 0xffffff); g.ball(0.03, -0.15, 0.31, 0, 0xffffff, false, 1, 0.7, 1);
    const w = g.sub(0.3, 0.02, -0.1); folk(K, w, 0, 0, 0, CLOUD, { legs: CLOUD, hair: CLOUD, L: [-0.075, 0.09, 0.01], R: [0.075, 0.09, 0.01] }); w.ball(0.042, 0, 0.185, -0.005, CLOUD, 'neon', 1.1, 0.7, 1); peak(w, 0, 0.2, 0, 0.03, 0.06, 0.4); for (const [x, y, z, r] of [[-0.035, 0.145, 0.005, 0.025], [0.04, 0.14, 0, 0.028], [0, 0.1, 0.02, 0.026], [-0.04, 0.0, 0.03, 0.04], [0.05, 0.0, 0.0, 0.045], [0.0, 0.0, -0.04, 0.04]]) w.ball(r, x, y, z, CLOUD, 'neon', 1.1, 0.7, 1); }

  // on remplit : à plat, à moitié, puis elle monte toute seule
  skiff(f, 0.7, 0, 0.62, 0.5, C3, 0); skiff(f, 0.62, 0.02, 0.2, 0.55, C2, 0.7);
  { const P: V3 = [0.5, 0.13, 0.26]; folk(K, f, 0.33, 0.29, 1.7, cloth(5, 5), { apron: P5.shell, step: 0.045, L: [-0.03, 0.13, 0.07], R: [0.03, 0.17, 0.05] }); const a: V3 = [0.32, 0.27, 0.27]; for (const [t0, t1, r0, r1, c] of [[0, 0.55, 0.075, 0.058, P5.shell], [0.55, 0.88, 0.058, 0.018, P5.shellD], [0.88, 1, 0.017, 0.01, 0xc8a040]]) { const L = new THREE.Vector3(P[0] - a[0], P[1] - a[1], P[2] - a[2]), g = new THREE.CylinderGeometry(r1, r0, L.length() * (t1 - t0), 8, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), L.clone().normalize())), m = (t0 + t1) / 2; f.add(g, a[0] + L.x * m, a[1] + L.y * m, a[2] + L.z * m, c); } f.ball(0.07, a[0] - 0.01, a[1] + 0.03, a[2], CLOUD, 'neon'); f.ball(0.04, 0.52, 0.12, 0.25, CLOUD, 'neon'); }
  { const pv = f.w(0.82, 0.3, -0.14), s = f.on(K.sway(pv, [0, 0, 1], 0.06, 0.25), pv); skiff(s, 0.78, 0.3, -0.16, 0.6, C1, 1); } rope(f, [0.8, 0.3, -0.15], [0.9, 0.02, 0.02], 0.02, 0.004); f.box(0.05, 0.03, 0.05, 0.9, 0, 0.02, P5.weave);
  skiff(f, 0.56, 0.84, -0.66, 0.75, C2, 1, (g) => { for (const [u, c] of [[-0.04, 1], [0.07, 3]]) folk(K, g, u, 0, PI / 2, cloth(5, c), { sit: true, y: 0.07, L: [-0.05, 0.24, 0.02], R: [0.05, 0.25, 0.02] }); });
  // la réserve, une coque de nacre ; les plantes
  nacreShell(f, 0.5, 0, -0.78, 0.04, 0.2, 0.26); f.box(0.11, 0.16, 0.02, 0.5, 0, -0.56, P5.shellD); f.plate(0.08, 0.13, 0.004, 0.5, 0.01, -0.548, 0xe8f0ff, true);
  lamp5(f, 0.94, 0.3, 0.32); lamp5(f, -0.28, 0.95, 0.28); lamp5(f, -0.93, -0.3, 0.32); cocotier(f, -0.9, -0.42, 0.56, 1342, { leaf, lean: 0.04, ry: 2.6 }); for (const [x, z, s] of [[-0.92, 0.88, 0.07], [0.93, 0.9, 0.06], [0.1, -0.94, 0.07], [0.92, -0.72, 0.06]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.78, 9).rotateX(-PI / 2).scale(1.1, 1, 0.85), 0.05, 0.003, 0.18, 0xd8ccc0);
  q.wall(0.4, 0.22, 0.23, 8, BX, 0, BZ, P5.shellD); q.wall(0.475, 0.4, 0.2, 8, BX, 0.23, BZ, P5.shell); q.add(new THREE.TorusGeometry(0.475, 0.014, 2, 8).rotateX(-PI / 2), BX, 0.43, BZ, P5.neon, 'neon'); q.add(new THREE.CircleGeometry(0.46, 8).rotateX(-PI / 2), BX, 0.42, BZ, CLOUD, 'neon'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.2, r = 0.31; q.cone(0.15, 0.24, 5, BX + Math.sin(a) * r, 0.42, BZ + Math.cos(a) * r, i % 2 ? CLOUD : SHADE, 'neon'); } q.ball(0.1, BX + 0.3, 0.3, BZ + 0.33, CLOUD, 'neon'); q.ball(0.12, BX + 0.28, 0.05, BZ + 0.31, CLOUD, 'neon');
  { const A: V3[] = [[BX - 0.12, 0, -0.95], [BX - 0.06, 1.02, -0.92], [BX, 1.46, BZ]]; for (let i = 0; i < 2; i++) q.tube(A[i], A[i + 1], 0.045, P5.shell, false, 4); q.ball(0.085, BX, 1.45, BZ, P5.shell); }
  for (const [x, y, z, s, c] of [[-0.52, 0.65, -0.36, 0.16, CLOUD], [-0.86, 0.38, 0.44, 0.12, CLOUD], [-0.58, 0.32, 0.38, 0.1, CLOUD], [-0.55, 0.18, 0.72, 0.1, 0xb8bcd0]] as number[][]) q.ball(s, x, y, z, c, c === CLOUD ? 'neon' : false, 1, 0.55, 0.7);
  for (const [x, y, z, a, c, h] of [[0.7, 0, 0.62, 0.5, C3, 0.05], [0.62, 0.02, 0.2, 0.55, C2, 0.09], [0.56, 0.84, -0.66, 0.75, C2, 0.1]]) { const g = up(q.sub(x, z, a), y); g.ball(0.1, 0, 0.05, 0, c, false, 2.1, h * 6, 0.95); g.box(0.24, 0.03, 0.04, 0, 0.02, 0.17, P5.shell); }
  for (const [x, z, c, y] of [[-0.74, 0.14, 0, 0], [-0.38, 0.53, 4, 0], [0.13, 0.67, 3, 0], [0.33, 0.29, 5, 0], [-0.62, -0.28, 2, 0.33]]) post(q, x, z, cloth(5, c), y); post(q, -0.01, 0.77, 0xf4f0f4, 0.09); post(q, 0.3, 0.47, CLOUD); q.wall(0.055, 0.092, 0.07, 5, 0.13, 0.25, 0.67, P5.shell); q.box(0.2, 0.3, 0.1, -0.66, 0, -0.2, P5.weave);
  nacreShell(q, 0.5, 0, -0.78, 0.04, 0.2, 0.26, { far: true }); for (const [x, z] of [[-0.7, 0.76], [0.94, 0.3], [-0.28, 0.95], [-0.93, -0.3]]) { q.wall(0.007, 0.012, 0.3, 3, x, 0, z, P5.shellD); q.ball(0.022, x, 0.32, z, P5.neon2, true); } cocotier(q, -0.86, -0.42, 0.56, 1342, { leaf, lean: 0.03, ry: 2.6, far: true, crown: 0.13 });
}

export const MODELS: MahinaMaquettes = { carworks: { size: 2, ages: { 3: waffle, 4: toaster, 5: snow } } };
