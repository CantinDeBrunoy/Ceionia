import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { folk } from './barber';
import { facet } from './garrison';
import { type HouseO, Pitch, bar, bush, cloth, flowerBox, patch } from './housekit';

/**
 * La maison de l'âge moderne (1 × 1, kind `house`, âge 4) façon maquette (lot 11, 24 déc. 2026), façade vers +z. Trois sortes,
 * deux façades par sorte :
 * - la maison cube : 0, l'étage de bois posé sur la baie vitrée ; 3, les deux cubes et leur terrasse.
 * - le pavillon : 1, le bow-window, le garage et son panier de basket ; 4, la grange noire à pignon de verre.
 * - le petit immeuble : 2, la boutique et ses balcons ; 5, le « paquebot » blanc, sa cage d'escalier ronde et sa laverie.
 *
 * Une sur dix (`scene`) joue une scène, une par sorte, « ça ne passera jamais » :
 * - la maison cube, le colis : un carton grand comme le salon, pour une tasse.
 * - le pavillon, les illuminations : Noël en plein été, le bonhomme de neige gonflable, les rennes sur le toit, le voisin qui bronze.
 * - l'immeuble, le déménagement : un piano à queue pend au bout d'une corde. Dessous, un passant regarde son téléphone.
 */
const WHITE = 0xf6f3ec, FR = 0x363c44, PALE = 0xbfe0ee, STEEL = 0xb4bac2, CONC = 0xc8c4bc, INK = 0x24262c, LAMP = 0xfff1c9, DECK = 0xa8784e, CARD = 0xc89a64;
/** Ce qui change avec le tirage : l'enduit, le bois, la couleur vive, la tuile */
const RENDER = [0xf4f0e8, 0xe6ddce, 0xdde5e9, 0xf0dcc0], TIMBER = [0xb4794a, 0x8f5c3c, 0xc89050, 0x7c6a5c], POP = [0xd8643a, 0x2f8a8a, 0xe0b030, 0x4a6ab0], TILE = [0x566270, 0x92503e, 0x5e6e7a, 0x74625a];
/** Plancher de l'étage et haut des murs du cube ; murs et toit du pavillon ; hauteur de l'immeuble */
const G0 = 0.33, H0 = 0.62, H1 = 0.4, RH = 0.24, HD = 0.25, H2 = 1;

interface Home {
  K: ModelKit; f: Lean; o: HouseO; x0: number; x1: number; w: number; cx: number; zc: number; zf: number; r0: number; r1: number; m: number;
  kind: number; k: number; side: number; wall: number; wood: number; pop: number; free: (s: number) => boolean; P: Pitch;
}

/** Baie vitrée, allumée la nuit : cadre fin, `n` vantaux, traverse à la hauteur `rail` (de 0 à 1) */
export function pane(g: Lean, x: number, y: number, z: number, w: number, hh: number, n = 1, rail = 0, fr = FR) {
  g.plate(w + 0.02, hh + 0.02, 0.008, x, y - 0.01, z + 0.005, fr); g.shell('rlbdt', w, hh, 0.003, x, y, z + 0.0105, C.win, true);
  for (let i = 1; i < n; i++) bar(g, x - w / 2 + (i * w) / n, y, x - w / 2 + (i * w) / n, y + hh, 0.007, z + 0.0135, fr); if (rail) bar(g, x - w / 2, y + hh * rail, x + w / 2, y + hh * rail, 0.007, z + 0.0137, fr);
}
/** Un store à demi baissé dans la baie, de la hauteur `t` (de 0 à 1) */
const blind = (g: Lean, x: number, y: number, z: number, w: number, hh: number, t: number, c = 0xe8dcc4) => { g.shell('rlbdt', w, hh * t, 0.002, x, y + hh * (1 - t), z + 0.0122, c); g.shell('rlbdt', w, 0.006, 0.002, x, y + hh * (1 - t), z + 0.0126, dk(c, 0.72)); };
/** Bardage : des lames debout, chacune son ton */
export function boards(g: Lean, a: number, b: number, y0: number, y1: number, z: number, c: number, seed: number, top?: (x: number) => number) {
  const n = Math.max(2, Math.round((b - a) / 0.045)), q = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + i * q, v = u + q - 0.004; facet(g, [[u, y0, z], [v, y0, z], [v, top ? top(v) : y1, z], [u, top ? top(u) : y1, z]], dk(c, 0.9 + H(i, seed) * 0.26)); }
}
/** Toit plat : la couvertine et ce qu'il porte, gravier ou verdure */
function flat(f: Lean, a: number, b: number, za: number, zb: number, y: number, rim: number, top: number) { f.shell('b', b - a, 0.032, zb - za, (a + b) / 2, y, (za + zb) / 2, rim); f.shell('rlbdf', b - a - 0.045, 0.002, zb - za - 0.045, (a + b) / 2, y + 0.0315, (za + zb) / 2, top); }
/** Panneau solaire penché vers la rue */
export function solar(f: Lean, x: number, y: number, z: number, w: number) {
  const at = (u: number, t: number, n = 0): V3 => [x + u, y + 0.008 + t * 0.06 + n, z + 0.065 - t * 0.12 + n * 0.5]; facet(f, [at(-w / 2, 0), at(w / 2, 0), at(w / 2, 1), at(-w / 2, 1)], 0x2c3e74); facet(f, [at(w / 2, 0), at(-w / 2, 0), at(-w / 2, 1), at(w / 2, 1)], 0x8a9098);
  for (const u of [-w / 6, w / 6]) facet(f, [at(u - 0.0025, 0, 0.002), at(u + 0.0025, 0, 0.002), at(u + 0.0025, 1, 0.002), at(u - 0.0025, 1, 0.002)], 0x9ab0dc); for (const t of [0.02, 0.5, 0.98]) facet(f, [at(-w / 2, t - 0.025, 0.002), at(w / 2, t - 0.025, 0.002), at(w / 2, t + 0.025, 0.002), at(-w / 2, t + 0.025, 0.002)], 0x9ab0dc);
}
/** Garde-corps de verre et sa main courante */
export function glassRail(f: Lean, a: number, b: number, y: number, z: number, deep: number, hh = 0.065) {
  cloth(f, [[a, y, z + deep], [b, y, z + deep], [b, y + hh, z + deep], [a, y + hh, z + deep]], PALE, 0.86); f.shell('b', b - a + 0.006, 0.007, 0.01, (a + b) / 2, y + hh, z + deep, STEEL); if (deep > 0.02) for (const [x, e] of [[a, -1], [b, 1]]) { cloth(f, e > 0 ? [[x, y, z + deep], [x, y, z], [x, y + hh, z], [x, y + hh, z + deep]] : [[x, y, z], [x, y, z + deep], [x, y + hh, z + deep], [x, y + hh, z]], dk(PALE, 0.92), 0.86); f.shell('b', 0.008, 0.007, deep, x, y + hh, z + deep / 2, STEEL); }
}
/** Porte d'entrée : vantail de couleur, jour vitré, barre d'acier, marches, applique allumée ; `lip` : sa casquette de béton */
function entry(h: Home, x: number, l: number, c: number, lip = true, z = h.zf) {
  const g = h.f; g.plate(0.12, 0.215, 0.008, x, 0.028, z + 0.005, FR); g.shell('rlbdt', 0.098, 0.2, 0.003, x, 0.03, z + 0.0105, c); g.shell('rlbdt', 0.022, 0.16, 0.003, x - l * 0.025, 0.05, z + 0.012, C.win, true); g.shell('bd', 0.006, 0.08, 0.012, x + l * 0.03, 0.085, z + 0.017, STEEL);
  g.shell('bd', 0.19, 0.014, 0.085, x, 0, z + 0.042, dk(CONC, 0.86)); g.shell('bd', 0.15, 0.014, 0.05, x, 0.014, z + 0.025, CONC); if (lip) g.shell('b', 0.17, 0.014, 0.085, x, 0.256, z + 0.043, WHITE);
  const u = x + l * 0.083; g.shell('bd', 0.018, 0.034, 0.014, u, 0.165, z + 0.007, INK); g.shell('bd', 0.012, 0.022, 0.006, u, 0.171, z + 0.016, LAMP, true); g.shell('rlbdt', 0.024, 0.018, 0.003, u, 0.12, z + 0.002, INK); g.shell('rlbdt', 0.012, 0.009, 0.003, u, 0.1245, z + 0.0035, WHITE);
}
/** Touffe de graminées, bac de plantes */
export function tuft(f: Lean, x: number, z: number, y: number, r: number, c: number) { for (const [a, b, t] of [[0, 0, 1], [0.7, 0.3, 0.75], [-0.6, -0.2, 0.8]]) f.add(new THREE.ConeGeometry(r * 0.45, r * 2.6 * t, 4, 1, true), x + a * r, y + r * 1.3 * t, z + b * r, dk(c, 0.9 + t * 0.12)); }
export function trough(f: Lean, x: number, z: number, w: number, k: number, y = 0, c = 0x5d6168) { f.shell('b', w, 0.036, 0.05, x, y, z, c); f.shell('rlbdf', w - 0.012, 0.002, 0.038, x, y + 0.0365, z, 0x5a4636); for (let i = 0, n = Math.max(2, Math.round(w / 0.055)); i < n; i++) { const u = x - w / 2 + ((i + 0.5) * w) / n; if ((i + k) % 2) f.ball(0.024, u, y + 0.052, z, 0x6fa85a); else tuft(f, u, z, y + 0.034, 0.02, [0x9ab86a, 0x7fae5a, 0xb8b060, 0x8ab060][k]); } }
export function parasol(f: Lean, x: number, z: number, y: number, c: number, hh = 0.16, r = 0.085) { f.wall(0.004, 0.004, hh, 4, x, y, z, STEEL); f.add(new THREE.ConeGeometry(r, 0.035, 8, 1, true), x, y + hh, z, c); f.add(new THREE.ConeGeometry(r * 0.98, 0.034, 8, 1, true).scale(1, 1, -1), x, y + hh - 0.002, z, dk(c, 0.7)); }
export function lounger(f: Lean, x: number, z: number, y: number, ry: number, c: number) { const g = f.sub(x, z, ry); for (const e of [-1, 1]) g.shell('tb', 0.008, 0.024, 0.09, e * 0.02, y, 0.006, WHITE); g.shell('b', 0.05, 0.008, 0.075, 0, y + 0.024, 0.015, c); cloth(g, [[-0.025, y + 0.032, -0.02], [0.025, y + 0.032, -0.02], [0.025, y + 0.075, -0.062], [-0.025, y + 0.075, -0.062]], c, 0.75); }
export function bike(f: Lean, x: number, z: number, ry: number, c: number, y = 0) { const g = f.sub(x, z, ry); for (const e of [-1, 1]) g.add(new THREE.TorusGeometry(0.03, 0.0045, 3, 9), e * 0.046, y + 0.035, 0, INK); g.tube([-0.046, y + 0.035, 0], [-0.016, y + 0.075, 0], 0.004, c, false, 3); g.tube([-0.016, y + 0.075, 0], [0.034, y + 0.078, 0], 0.004, c, false, 3); g.tube([-0.004, y + 0.032, 0], [0.034, y + 0.078, 0], 0.004, c, false, 3); g.tube([0.046, y + 0.035, 0], [0.03, y + 0.095, 0], 0.004, c, false, 3); g.box(0.024, 0.007, 0.012, -0.02, y + 0.078, 0, INK); g.box(0.006, 0.006, 0.045, 0.03, y + 0.093, 0, INK); }
/** La petite auto, dans l'allée, l'avant vers +z */
function auto(f: Lean, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry); g.shell('b', 0.1, 0.034, 0.2, 0, 0.018, 0, c); const a = 0.046, b = 0.036, y0 = 0.052, y1 = 0.088, r: V3[] = [[-a, y0, 0.045], [a, y0, 0.045], [a, y0, -0.085], [-a, y0, -0.085]], t: V3[] = [[-b, y1, 0.012], [b, y1, 0.012], [b, y1, -0.066], [-b, y1, -0.066]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facet(g, [r[i], r[j], t[j], t[i]], i % 2 ? 0x5a7284 : 0x7a98ac); } facet(g, [t[0], t[1], t[2], t[3]], dk(c, 1.12)); for (const e of [-1, 1]) { for (const d of [-0.06, 0.062]) g.add(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 7).rotateZ(PI / 2), e * 0.048, 0.021, d, INK); g.shell('rlbdt', 0.02, 0.012, 0.002, e * 0.034, 0.034, 0.1012, LAMP, true); }
}
/** Bandeau d'enseigne : des lettres illisibles, une par trait */
function board(f: Lean, x: number, y: number, z: number, w: number, n: number, c: number, ink: number) { f.shell('b', w, 0.04, 0.018, x, y, z + 0.009, c); for (let i = 0; i < n; i++) f.shell('rlbdt', i % 3 === 1 ? 0.012 : 0.02, 0.022, 0.002, x + (i - (n - 1) / 2) * 0.03, y + 0.009, z + 0.0195, ink); }

/** 0, le cube : l'étage de bois en porte-à-faux, sa fenêtre-cadre et ses lames, les panneaux solaires */
function woodBox(h: Home, scene: boolean) {
  const { f, cx, w, zc, k, side: s, m } = h, z = h.zf, zt = z + 0.05, u = cx - s * w * 0.2, v = cx + s * w * 0.25, vw = w * 0.36;
  f.shell('b', w, G0, 0.5, cx, 0, zc, h.wall); f.shell('', w, H0 - G0, 0.55, cx, G0, zc + 0.025, dk(h.wood, 0.62)); boards(f, h.x0 + 0.002, h.x1 - 0.002, G0 + 0.004, H0, zt + 0.0012, h.wood, 5 + k);
  for (const e of [-1, 1]) if (h.free(e)) { const g = f.sub(e < 0 ? h.x0 : h.x1, zc, (e * PI) / 2); boards(g, e < 0 ? -0.248 : -0.298, e < 0 ? 0.298 : 0.248, G0 + 0.004, H0, 0.0012, h.wood, 9 + e); pane(g, 0, 0.09, 0, 0.09, 0.14); pane(g, 0.02, 0.43, 0.001, 0.12, 0.1, 2); }
  // la fenêtre-cadre, et le claustra de lames devant la chambre
  f.shell('b', w * 0.4, 0.215, 0.05, u, 0.366, zt + 0.02, WHITE); f.shell('rlbdt', w * 0.4 - 0.03, 0.185, 0.003, u, 0.381, zt + 0.0455, FR); f.shell('rlbdt', w * 0.4 - 0.046, 0.169, 0.003, u, 0.389, zt + 0.047, C.win, true); bar(f, u + w * 0.05, 0.389, u + w * 0.05, 0.558, 0.007, zt + 0.0505, FR);
  pane(f, v, 0.385, zt, vw, 0.17, 2); for (let i = 0; i < 8; i++) f.shell('bd', 0.011, 0.21, 0.026, v - vw / 2 + ((i + 0.5) * vw) / 8, 0.365, zt + 0.03, dk(h.wood, 1.15));
  // en bas : la grande baie, la porte sous l'étage
  pane(f, u, 0.045, z, w * 0.46, 0.22, 3, 0.8); blind(f, u - w * 0.0765 * 2, 0.045, z, w * 0.147, 0.22, 0.45); f.shell('rlbdt', w * 0.12, 0.05, 0.002, u - w * 0.095, 0.389, zt + 0.0485, h.pop); f.shell('rlbdt', w * 0.12, 0.02, 0.002, u - w * 0.095, 0.439, zt + 0.0485, WHITE); entry(h, cx + s * w * 0.31, -s, h.pop, false); f.shell('b', w * 0.05, 0.004, 0.02, cx + s * w * 0.31, 0.318, z + 0.025, LAMP, true); if (!scene) trough(f, u, z + 0.055, 0.24 * m, k); else f.shell('bd', 0.24, 0.01, 0.06, u, 0, z + 0.03, CONC);
  const a = h.x0 - (h.free(-1) ? 0.012 : 0), b = h.x1 + (h.free(1) ? 0.012 : 0); flat(f, a, b, zc - 0.262, zt + 0.012, H0, WHITE, 0x9a9a94); for (let i = 0; i < 3; i++) solar(f, cx + (i - 1) * w * 0.27, H0 + 0.032, zc - 0.03, w * 0.24);
  f.shell('b', 0.1, 0.022, 0.07, cx - s * w * 0.22, H0 + 0.032, zc + 0.17, STEEL); f.shell('rlbdf', 0.085, 0.002, 0.055, cx - s * w * 0.22, H0 + 0.054, zc + 0.17, C.win, true); for (const d of [0.2, 0.27]) { f.wall(0.009, 0.009, 0.045, 5, cx + s * w * d, H0 + 0.03, zc + 0.18, STEEL); f.cyl(0.014, 0.014, 0.006, 5, cx + s * w * d, H0 + 0.075, zc + 0.18, 0x5d6168); }
}
/** 3, les deux cubes : l'étage d'un côté sous son toit vert, la terrasse de l'autre, la fente vitrée de l'escalier */
function cubes(h: Home, scene: boolean) {
  const { f, cx, w, zc, k, side: s, m } = h, z = h.zf, U = w * 0.58, uc = cx + s * (w - U) / 2, T = w - U, tc = cx - s * U / 2, far = s < 0 ? h.x1 : h.x0, edge = s < 0 ? h.x0 : h.x1, zu = z + 0.035;
  f.shell('b', w, G0, 0.5, cx, 0, zc, h.wall); f.shell('', U, H0 - G0, 0.535, uc, G0, zc + 0.0175, h.wall); flat(f, uc - U / 2 - 0.004, uc + U / 2 + 0.004, zc - 0.256, zu + 0.008, H0, dk(h.wall, 0.86), 0x86aa62); for (let i = 0; i < 7; i++) f.ball(0.016 + H(i, k) * 0.012, uc + (H(i, k + 3) - 0.5) * U * 0.8, H0 + 0.034, zc + (H(i, k + 6) - 0.5) * 0.4, [0xa8b86a, 0x6f9a5a, 0xd8a0b0][i % 3], false, 1.3, 0.6, 1);
  boards(f, Math.min(cx + s * w * 0.075, edge - s * 0.003), Math.max(cx + s * w * 0.075, edge - s * 0.003), 0.012, G0 - 0.008, z + 0.0012, h.wood, 6 + k); f.shell('b', U * 0.3, 0.02, 0.09, uc + s * U * 0.2, H0 + 0.032, zc - 0.12, STEEL); f.shell('rlbdf', U * 0.3 - 0.016, 0.002, 0.074, uc + s * U * 0.2, H0 + 0.052, zc - 0.12, C.win, true);
  // le panneau vif, la fenêtre d'angle, la fente de l'escalier
  f.shell('rlbdt', U * 0.44, H0 - G0 - 0.03, 0.003, uc - s * U * 0.24, G0 + 0.015, zu + 0.002, h.pop); pane(f, uc + s * (U * 0.5 - 0.085), 0.4, zu, 0.145, 0.15, 2); if (h.free(s)) { const g = f.sub(edge, zc, (s * PI) / 2); pane(g, -s * 0.2, 0.4, 0, 0.13, 0.15); pane(g, 0.02, 0.09, 0, 0.09, 0.14); } pane(f, uc - s * U * 0.24, 0.43, zu + 0.002, U * 0.28, 0.1);
  const t = cx + s * w * 0.035; pane(f, t, 0.05, z, 0.034, 0.24); entry(h, cx + s * w * 0.27, -s, h.wood); pane(f, cx - s * w * 0.24, 0.045, z, w * 0.4, 0.22, 3); blind(f, cx - s * w * 0.24 + w * 0.133, 0.045, z, w * 0.128, 0.22, 0.6); if (!scene) for (const e of [-1, 1]) { f.shell('b', 0.05, 0.05, 0.05, cx - s * w * 0.24 + e * 0.1 * m, 0, z + 0.05, 0x5d6168); f.ball(0.034, cx - s * w * 0.24 + e * 0.1 * m, 0.078, z + 0.05, 0x6fa85a); }
  // la terrasse : son plancher, sa baie, le garde-corps de verre, le transat ; accolée, un mur la sépare du voisin
  f.shell('b', T, 0.012, 0.5, tc, G0, zc, DECK); for (let i = 0; i < 5; i++) f.shell('rlbdf', T, 0.001, 0.005, tc, G0 + 0.0125, zc - 0.2 + i * 0.1, dk(DECK, 0.75)); const g = f.sub(uc - s * U / 2, zc, (-s * PI) / 2); pane(g, 0, G0 + 0.022, 0, 0.26, 0.19, 2);
  const q = h.free(-s), A = Math.min(far, uc - s * U / 2), B = Math.max(far, uc - s * U / 2); glassRail(f, A + 0.006, B - 0.006, G0 + 0.012, zc + 0.235, 0.006); f.shell('b', B - A, 0.062, 0.012, tc, G0 + 0.012, zc - 0.244, h.wall);
  if (q) cloth(f, [[far - s * -0.006, G0 + 0.012, zc - 0.24], [far - s * -0.006, G0 + 0.012, zc + 0.24], [far - s * -0.006, G0 + 0.077, zc + 0.24], [far - s * -0.006, G0 + 0.077, zc - 0.24]], PALE, 0.86); else { f.shell('b', 0.024, H0 - G0 + 0.032, 0.5, far + s * 0.012, G0, zc, h.wall); }
  if (k % 2) { parasol(f, tc, zc - 0.05, G0 + 0.012, h.pop); lounger(f, tc - s * 0.02, zc + 0.12, G0 + 0.012, 0.5, h.pop); f.wall(0.02, 0.016, 0.03, 6, tc - s * T * 0.25, G0 + 0.012, zc - 0.17, CONC); f.ball(0.032, tc - s * T * 0.25, G0 + 0.062, zc - 0.17, 0x6fa85a); }
  else { // la pergola et sa vigne, une table dessous
    const y = G0 + 0.2, a = tc - s * (T / 2 - 0.03), b = uc - s * U / 2, L = Math.abs(a - b); for (const d of [-0.2, 0.03]) { f.shell('b', 0.012, y - G0, 0.012, a, G0 + 0.012, zc + d, h.wood); f.shell('', L, 0.014, 0.012, (a + b) / 2, y, zc + d, h.wood); } for (let i = 0; i < 5; i++) f.shell('', 0.01, 0.012, 0.29, a + ((b - a) * (i + 0.5)) / 5, y + 0.014, zc - 0.085, h.wood);
    for (let i = 0; i < 7; i++) f.ball(0.026 + H(i, 5) * 0.012, a + (b - a) * (0.1 + H(i, 6) * 0.75), y + 0.03, zc - 0.2 + i * 0.036, i % 3 ? 0x6fa85a : 0x86b858, false, 1.2, 0.6, 1); f.cyl(0.032, 0.032, 0.007, 9, tc, G0 + 0.062, zc + 0.12, WHITE); f.wall(0.005, 0.012, 0.05, 5, tc, G0 + 0.012, zc + 0.12, STEEL); for (const e of [-1, 1]) f.shell('b', 0.028, 0.034, 0.028, tc + e * 0.058, G0 + 0.012, zc + 0.12, h.pop);
  }
  f.tube([edge - s * 0.012, 0.02, z + 0.012], [edge - s * 0.012, G0, z + 0.012], 0.007, STEEL, false, 5);
}
/** 1, le pavillon : bow-window, porche, garage et panier de basket, lucarne */
function pavilion(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s, m, zc, P } = h, z = h.zf, bx = cx - s * 0.21 * m, gx = cx + s * 0.21 * m, dx = cx - s * 0.005, gw = 0.2 * m;
  const x0 = h.x0, x1 = h.x1; f.shell('tb', w, H1, 0.5, cx, 0, zc, h.wall); f.shell('td', w + 0.006, 0.05, 0.506, cx, 0, zc, dk(CONC, 0.8)); P.shingles(6, 0.1, TILE[k]); P.edges(WHITE, dk(WHITE, 0.8)); P.ridge(dk(TILE[k], 0.85), WHITE, 0.022);
  for (const e of [-1, 1]) { const g = f.sub(e < 0 ? x0 : x1, zc, (e * PI) / 2); facet(g, [[-HD, H1, 0], [HD, H1, 0], [0, H1 + RH, 0]], h.wall); if (h.free(e)) { pane(g, 0, 0.13, 0, 0.1, 0.13, 2, 0, WHITE); pane(g, 0, 0.43, 0, 0.08, 0.08, 1, 0, WHITE); } }
  // le bow-window et son petit toit
  f.shell('b', 0.2, 0.09, 0.07, bx, 0, z + 0.035, h.wall); f.shell('b', 0.21, 0.012, 0.08, bx, 0.09, z + 0.04, WHITE); f.shell('bdt', 0.19, 0.15, 0.062, bx, 0.1, z + 0.031, WHITE); f.shell('rlbdt', 0.17, 0.13, 0.003, bx, 0.112, z + 0.0635, C.win, true); for (const e of [-1, 1]) { bar(f, bx + e * 0.03, 0.112, bx + e * 0.03, 0.242, 0.007, z + 0.0665, WHITE); }
  facet(f, [[bx - 0.112, 0.246, z + 0.085], [bx + 0.112, 0.246, z + 0.085], [bx + 0.09, 0.305, z], [bx - 0.09, 0.305, z]], TILE[k]); for (const e of [-1, 1]) { const q: V3[] = [[bx + e * 0.112, 0.246, z + 0.085], [bx + e * 0.112, 0.246, z], [bx + e * 0.09, 0.305, z]]; facet(f, e > 0 ? q : q.reverse(), dk(TILE[k], 0.85)); }
  entry(h, dx, s, h.pop, true); for (const e of [-1, 1]) f.shell('bd', 0.01, 0.23, 0.01, dx + e * 0.078, 0.026, z + 0.078, WHITE);
  // le garage : sa porte à lames, ses hublots, le panier
  f.plate(gw + 0.02, 0.21, 0.008, gx, 0, z + 0.005, dk(h.wall, 0.75)); f.shell('rlbdt', gw, 0.2, 0.003, gx, 0, z + 0.0105, WHITE); for (let i = 1; i < 5; i++) bar(f, gx - gw / 2, i * 0.04, gx + gw / 2, i * 0.04, 0.005, z + 0.013, 0xb8b4aa); for (let i = 0; i < 4; i++) f.shell('rlbdt', gw * 0.17, 0.022, 0.002, gx + (i - 1.5) * gw * 0.235, 0.169, z + 0.0135, C.win, true);
  f.shell('bd', 0.075, 0.052, 0.006, gx, 0.255, z + 0.014, WHITE); f.shell('rlbdt', 0.032, 0.022, 0.002, gx, 0.264, z + 0.0185, 0xd84a3e); f.add(new THREE.TorusGeometry(0.018, 0.0032, 3, 8).rotateX(PI / 2), gx, 0.262, z + 0.037, 0xe8602a); f.wall(0.017, 0.011, 0.024, 7, gx, 0.236, z + 0.037, 0xe8e8ec);
  if (!scene) { flowerBox(f, bx, 0.012, z + 0.072, 0.18, k, dk(CONC, 0.9)); f.ball(0.016, gx - s * 0.07, 0.016, z + 0.09, 0xe07a30, false, 1, 1, 1, 1); }
  // le toit : la lucarne au-dessus du bow-window, deux châssis, le tuyau, la parabole
  const y = H1 + 0.022, t = y + 0.1, a = 0.06, D = z + 0.002; facet(f, [[bx - a, y, D], [bx + a, y, D], [bx + a, t, D], [bx, t + 0.05, D], [bx - a, t, D]], h.wall); pane(f, bx, y + 0.026, D - 0.004, 0.066, 0.064, 2, 0, WHITE);
  for (const e of [-1, 1]) { const q: V3[] = [[bx + e * a, y, D], [bx + e * a, y, D - 0.15], [bx + e * a, t, D - 0.15], [bx + e * a, t, D]], r: V3[] = [[bx, t + 0.073, D + 0.022], [bx + e * 0.084, t - 0.006, D + 0.022], [bx + e * 0.084, t - 0.006, D - 0.16], [bx, t + 0.073, D - 0.16]], j: V3[] = [[bx, t + 0.053, D + 0.0225], [bx + e * 0.084, t - 0.024, D + 0.0225], [bx + e * 0.084, t - 0.005, D + 0.0225], [bx, t + 0.074, D + 0.0225]]; for (const [v, c] of [[q, dk(h.wall, 0.95)], [r, dk(TILE[k], e > 0 ? 1 : 0.88)], [j, WHITE]] as [V3[], number][]) facet(f, e > 0 ? v : v.reverse(), c); }
  for (const u of [0.02, 0.24]) { const q = cx + s * u * m; P.flat(1, q - 0.042, q + 0.042, 0.1, 0.21, 0.05, 0.05, FR); P.flat(1, q - 0.034, q + 0.034, 0.108, 0.202, 0.052, 0.052, C.win, true); }
  f.wall(0.017, 0.017, 0.13, 7, cx + s * 0.13 * m, H1 + 0.17, zc - 0.07, STEEL); f.cyl(0.026, 0.026, 0.012, 7, cx + s * 0.13 * m, H1 + 0.31, zc - 0.07, 0x5d6168);
}
/** 4, la grange noire : bardage sombre, toit de tôle à joints debout, le pignon tout en verre et sa terrasse de bois */
function barn(h: Home, scene: boolean) {
  const { f, cx, w, k, side: s, m, zc, P } = h, z = h.zf, B = [0x3c3e44, 0x5a4236, 0x44525a, 0x6a3a34][k], tin = [0x6a7078, 0x4a4e56, 0x7c8488, 0x5a5e66][k], x = cx - s * 0.12 * m, a = 0.17, Z = z + 0.08, e0 = 0.36, top = 0.635;
  f.shell('b', w, H1, 0.5, cx, 0, zc, dk(B, 0.6)); boards(f, h.x0 + 0.002, h.x1 - 0.002, 0.012, H1, z + 0.0012, B, 3 + k);
  for (const e of [-1, 1]) { const g = f.sub(e < 0 ? h.x0 : h.x1, zc, (e * PI) / 2); facet(g, [[-HD, H1, 0], [HD, H1, 0], [0, H1 + RH, 0]], dk(B, 0.6)); if (h.free(e)) { boards(g, -0.248, 0.248, 0.012, H1, 0.0012, B, 7 + e, (u) => H1 + RH * (1 - Math.abs(u) / HD)); pane(g, 0.02, 0.1, 0.001, 0.14, 0.16, 2, 0, WHITE); pane(g, 0, 0.42, 0.001, 0.08, 0.09, 1, 0, WHITE); } }
  // la tôle et ses joints
  for (const e of [1, -1]) { P.flat(e, P.r0, P.r1, 0, P.sl, P.t, P.t + 0.006, dk(tin, e > 0 ? 1.04 : 0.95)); const q = [P.on(e, P.r0, P.sl, 0), P.on(e, P.r1, P.sl, 0), P.on(e, P.r1, P.sl, P.t + 0.006), P.on(e, P.r0, P.sl, P.t + 0.006)]; facet(f, e > 0 ? q : q.reverse(), dk(tin, 0.72)); for (let u = -0.45; u < 0.5; u += 0.09) if (u > P.r0 + 0.01 && u < P.r1 - 0.01) P.flat(e, u - 0.0045, u + 0.0045, 0, P.sl, P.t + 0.004, P.t + 0.009, dk(tin, 1.26)); } P.edges(dk(tin, 0.8), dk(B, 0.7)); f.shell('b', P.r1 - P.r0, 0.026, 0.066, (P.r0 + P.r1) / 2, H1 + RH + 0.014, zc, dk(tin, 0.84));
  // le pignon de verre : la baie entière, son ossature, la lampe du salon, les deux pans qui rejoignent le faîte
  for (const e of [-1, 1]) { const q: V3[] = [[x + e * a, 0, Z], [x + e * a, 0, z], [x + e * a, e0, z - 0.02], [x + e * a, e0, Z]], r: V3[] = [[x, top + 0.02, Z + 0.035], [x + e * (a + 0.035), e0 - 0.02, Z + 0.035], [x + e * (a + 0.035), e0 - 0.02, z - 0.02], [x, top + 0.02, zc]], j: V3[] = [[x, top - 0.012, Z + 0.0355], [x + e * (a + 0.035), e0 - 0.052, Z + 0.0355], [x + e * (a + 0.035), e0 - 0.018, Z + 0.0355], [x, top + 0.022, Z + 0.0355]]; for (const [v, c] of [[q, B], [r, dk(tin, e > 0 ? 1.06 : 0.92)], [j, dk(tin, 0.72)]] as [V3[], number][]) facet(f, e > 0 ? v : v.reverse(), c); }
  const g5 = (i: number, d: number): V3[] => [[x - a + i, 0.024, Z + d], [x + a - i, 0.024, Z + d], [x + a - i, e0 - i * 0.4, Z + d], [x, top - 0.03 - i * 1.4, Z + d], [x - a + i, e0 - i * 0.4, Z + d]]; facet(f, [[x - a, 0, Z], [x + a, 0, Z], [x + a, e0, Z], [x, top - 0.01, Z], [x - a, e0, Z]], FR); facet(f, g5(0.012, 0.002), C.win, true);
  for (const u of [-0.085, 0, 0.085]) bar(f, x + u, 0.02, x + u, top - 0.05 - Math.abs(u) * 1.6, 0.008, Z + 0.004, FR); bar(f, x - a, 0.29, x + a, 0.29, 0.018, Z + 0.0042, h.wood); f.shell('bd', 0.004, 0.08, 0.004, x + 0.043, 0.43, Z + 0.004, INK); f.ball(0.02, x + 0.043, 0.425, Z + 0.006, h.pop, false, 1, 0.8, 0.4);
  // la porte de bois, la niche à bûches, la terrasse
  const d = cx + s * 0.18 * m; entry(h, d, s, h.wood, true); const n = cx + s * (0.3 * m), W = 0.07 * m; if (w < 0.9) { pane(f, d, 0.3, z, 0.15, 0.05); } else { f.plate(W + 0.02, 0.2, 0.01, n + s * 0.04, 0.02, z + 0.006, WHITE); for (let i = 0; i < 12; i++) f.add(new THREE.CircleGeometry(0.0155, 6), n + s * 0.04 - W * 0.36 + (i % 3) * W * 0.36, 0.044 + Math.floor(i / 3) * 0.03 + (i % 2) * 0.004, z + 0.0125, i % 2 ? 0xd8b080 : 0xc09060); pane(f, cx + s * 0.18 * m, 0.3, z, 0.15, 0.05); }
  f.shell('b', a * 2 + 0.05, 0.02, 0.125, x, 0, Z + 0.063, DECK); for (let i = 0; i < 4; i++) f.shell('rlbdf', a * 2 + 0.05, 0.001, 0.005, x, 0.0205, Z + 0.02 + i * 0.03, dk(DECK, 0.75));
  if (!scene) { for (const e of [-1, 1]) lounger(f, x + e * 0.08, Z + 0.085, 0.02, e * -0.3, [WHITE, h.pop][(k + (e > 0 ? 1 : 0)) % 2]); f.wall(0.022, 0.014, 0.024, 7, x, 0.02, Z + 0.09, INK); f.cone(0.013, 0.03, 5, x, 0.042, Z + 0.09, 0xffb050); tuft(f, x + s * (a + 0.055), z + 0.06, 0, 0.03, 0x9ab86a); }
  { const q = cx + s * 0.27 * m; P.flat(1, q - 0.034, q + 0.034, 0.09, 0.2, 0.046, 0.046, FR); P.flat(1, q - 0.027, q + 0.027, 0.097, 0.193, 0.048, 0.048, C.win, true); if (w > 0.8) for (const d of [-0.24, -0.33]) { const u = cx + s * d * m; if (Math.abs(u) < 0.44) { P.flat(1, u - 0.034, u + 0.034, 0.09, 0.2, 0.046, 0.046, FR); P.flat(1, u - 0.027, u + 0.027, 0.097, 0.193, 0.048, 0.048, C.win, true); } } }
  { const u = cx - s * (w / 2 - 0.035); f.shell('bd', 0.03, 0.27, 0.004, u, 0.03, z + 0.004, dk(h.wood, 0.9)); for (let i = 0; i < 5; i++) f.ball(0.022, u + (i % 2 ? 0.01 : -0.008), 0.05 + i * 0.055, z + 0.014, i % 2 ? 0x6fa85a : 0x86b858, false, 1, 1.1, 0.5); }
  f.wall(0.015, 0.015, 0.16, 7, cx + s * 0.2 * m, H1 + 0.15, zc + 0.05, INK); f.cone(0.024, 0.018, 7, cx + s * 0.2 * m, H1 + 0.315, zc + 0.05, INK);
}
/** Le toit-terrasse de l'immeuble : l'édicule, le potager, la guirlande d'ampoules */
function deckTop(h: Home) {
  const { f, cx, w, zc, k, side: s } = h, y = H2 + 0.0325, a = h.x0, b = h.x1; f.shell('', 0.15, 0.1, 0.13, cx + s * w * 0.18, y, zc - 0.13, dk(h.wall, 0.94)); f.shell('', 0.17, 0.012, 0.15, cx + s * w * 0.18, y + 0.1, zc - 0.13, FR); f.shell('rlbdt', 0.055, 0.08, 0.003, cx + s * w * 0.18, y, zc - 0.0635, h.pop);
  trough(f, cx - s * w * 0.24, zc - 0.17, w * 0.36, k, y, h.wood); parasol(f, cx - s * w * 0.2, zc + 0.02, y, h.pop, 0.12, 0.075); for (const e of [-1, 1]) f.shell('b', 0.03, 0.03, 0.03, cx - s * w * 0.2 + e * 0.05, y, zc + 0.05, h.wood);
  const p: V3[] = [[a + 0.03, y + 0.11, zc + 0.2], [b - 0.03, y + 0.11, zc + 0.2]]; for (const q of p) f.wall(0.004, 0.004, 0.11, 4, q[0], y, q[2], INK); for (let i = 1; i < 8; i++) { const t = i / 8; f.add(new THREE.OctahedronGeometry(0.0085, 0), p[0][0] + (p[1][0] - p[0][0]) * t, y + 0.1 - 0.16 * t * (1 - t), zc + 0.2, 0xffe0a0, true); }
  for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8, c = (v: number) => y + 0.11 - 0.16 * v * (1 - v); f.shell('bd', (p[1][0] - p[0][0]) / 8, 0.0025, 0.0025, p[0][0] + (p[1][0] - p[0][0]) * (t + u) / 2, (c(t) + c(u)) / 2, zc + 0.2, INK, false, Math.atan2(c(u) - c(t), (p[1][0] - p[0][0]) / 8)); }
}
/** 2, l'immeuble : la boutique, deux étages de balcons, le bois entre les baies */
function flats(h: Home, scene: boolean) {
  const { f, cx, w, zc, k, side: s } = h, z = h.zf, c = h.pop; f.shell('b', w, H2, 0.5, cx, 0, zc, h.wall); f.shell('bd', w, 0.27, 0.014, cx, 0.02, z + 0.007, FR);
  for (const y of [0.3, 0.645]) f.shell('', w + 0.008, 0.014, 0.508, cx, y, zc, dk(h.wall, 0.84)); flat(f, h.x0 - (h.free(-1) ? 0.01 : 0), h.x1 + (h.free(1) ? 0.01 : 0), zc - 0.26, z + 0.012, H2, dk(h.wall, 0.86), 0x9a9a94); deckTop(h);
  for (const e of [-1, 1]) if (h.free(e)) { const g = f.sub(e < 0 ? h.x0 : h.x1, zc, (e * PI) / 2); for (const y of [0.37, 0.71]) for (const u of [-0.12, 0.12]) pane(g, u, y, 0, 0.08, 0.16); }
  // la vitrine, la porte, le store, l'étal de la rue
  const v = cx - s * w * 0.13, vw = w * 0.58, d = cx + s * w * 0.34; f.shell('rlbdt', vw, 0.17, 0.003, v, 0.045, z + 0.0155, C.win, true); bar(f, v, 0.045, v, 0.215, 0.007, z + 0.018, FR); f.shell('rlbdt', 0.075, 0.18, 0.003, d, 0.03, z + 0.0155, C.win, true); bar(f, d - s * 0.026, 0.09, d - s * 0.026, 0.16, 0.006, z + 0.018, STEEL); f.shell('bd', 0.12, 0.016, 0.05, d, 0, z + 0.04, CONC); board(f, cx, 0.238, z + 0.014, w * 0.94, 7, c, WHITE);
  const n = 6, A = v - vw / 2 - 0.01, B = (vw + 0.02) / n; for (let i = 0; i < n; i++) { const q = i % 2 ? WHITE : c, a = A + i * B, zz = z + 0.12; cloth(f, [[a, 0.19, zz], [a + B, 0.19, zz], [a + B, 0.236, z + 0.03], [a, 0.236, z + 0.03]], q, 0.65); facet(f, [[a, 0.176, zz], [a + B, 0.176, zz], [a + B, 0.19, zz], [a, 0.19, zz]], dk(q, 0.9)); }
  if (!scene) { if (k % 2) for (let i = 0; i < 4; i++) { const u = v + (i - 1.5) * vw * 0.24; f.wall(0.019, 0.014, 0.036, 6, u, 0, z + 0.07 + (i % 2) * 0.03, STEEL); for (let j = 0; j < 3; j++) f.add(new THREE.OctahedronGeometry(0.013, 0), u + (j - 1) * 0.014, 0.045 + (j % 2) * 0.012, z + 0.07 + (i % 2) * 0.03, [0xe04a5a, 0xf2d24a, 0xf2a6c8, 0xb07ad8][(i + k) % 4]); }
    else for (let i = 0; i < 3; i++) { const u = v + (i - 1) * vw * 0.3; f.shell('b', 0.085, 0.04, 0.055, u, 0.02, z + 0.07, C.wood); for (let j = 0; j < 4; j++) f.ball(0.0155, u - 0.028 + j * 0.019, 0.064, z + 0.062 + (j % 2) * 0.018, [0xd84a3e, 0xf0a030, 0x7ab84a, 0xe8d040][(i + k) % 4]); } }
  // les balcons : leur dalle, le verre, et ce que chacun y met
  for (let i = 0; i < 2; i++) for (const e of [-1, 1]) { const x = cx + e * w * 0.255, y = 0.325 + i * 0.345, j = (k + i * 2 + (e > 0 ? 1 : 0)) % 4, bw = w * 0.42; pane(f, x, y + 0.004, z, w * 0.32, 0.215, 2); if (j) blind(f, x + (j % 2 ? w * 0.08 : -w * 0.08), y + 0.004, z, w * 0.155, 0.215, 0.25 + j * 0.16, j === 2 ? POP[(k + 2) % 4] : undefined); if (scene && i && e === -s) { cloth(f, [[x - 0.05, y, z + 0.02], [x + 0.05, y, z + 0.02], [x + 0.05, y + 0.02, z + 0.03], [x - 0.05, y + 0.02, z + 0.03]], WHITE); continue; }
    f.shell('', bw, 0.014, 0.08, x, y - 0.016, z + 0.04, WHITE); glassRail(f, x - bw / 2 + 0.004, x + bw / 2 - 0.004, y, z, 0.075);
    if (j === 0) flowerBox(f, x, y + 0.062, z + 0.062, bw * 0.7, k + i, h.wood); else if (j === 1) { cloth(f, [[x - 0.05, y + 0.012, z + 0.081], [x + 0.03, y + 0.012, z + 0.081], [x + 0.03, y + 0.074, z + 0.081], [x - 0.05, y + 0.074, z + 0.081]], POP[(k + 1) % 4]); f.shell('rlbdt', 0.08, 0.012, 0.002, x - 0.01, y + 0.036, z + 0.083, WHITE); } else if (j === 2) { tuft(f, x + bw * 0.3, z + 0.045, y, 0.024, 0x7fae5a); f.ball(0.022, x - bw * 0.3, y + 0.03, z + 0.045, 0x6fa85a); } else { f.shell('b', 0.03, 0.036, 0.03, x + 0.03, y, z + 0.045, h.wood); f.cyl(0.03, 0.03, 0.006, 8, x - 0.03, y + 0.05, z + 0.045, WHITE); f.wall(0.004, 0.004, 0.05, 4, x - 0.03, y, z + 0.045, INK); } }
  boards(f, cx - 0.026, cx + 0.026, 0.318, H2 - 0.004, z + 0.002, h.wood, k);
}
/** 5, le « paquebot » : crépi blanc, bandes de couleur, escalier rond en briques de verre, balcons arrondis, hublots, laverie */
function liner(h: Home, scene: boolean) {
  const { f, cx, w, zc, k, side: s } = h, z = h.zf, W = [0xf8f5ee, 0xf4eadc, 0xeef2f4, 0xf6e6d8][k], c = h.pop, r = 0.088, tx = cx + s * (w / 2 - r - 0.012), half = (R: number, y0: number, y1: number, col: number, glow = false, a = PI / 2) => f.add(new THREE.CylinderGeometry(R, R, y1 - y0, glow ? 7 : 9, 1, true, -a, a * 2), tx, (y0 + y1) / 2, z - 0.004, col, glow);
  f.shell('b', w, H2, 0.5, cx, 0, zc, W); flat(f, h.x0 - (h.free(-1) ? 0.01 : 0), h.x1 + (h.free(1) ? 0.01 : 0), zc - 0.26, z + 0.012, H2, W, 0x9a9a94); deckTop({ ...h, side: -s, wall: W });
  // l'escalier rond : les briques de verre allumées, ses anneaux, son chapeau, le mât
  half(r, 0, 1.08, W); half(r + 0.0015, 0.32, 0.98, C.win, true, 1.05); for (let i = 0; i <= 8; i++) half(r + 0.0035, 0.316 + i * 0.082, 0.324 + i * 0.082, i % 4 ? dk(W, 0.86) : c, false, i % 4 ? 1.08 : PI / 2); for (const a of [-0.62, -0.2, 0.2, 0.62]) { const X = tx + Math.sin(a) * (r + 0.005), Z = z - 0.004 + Math.cos(a) * (r + 0.005); f.sub(X, Z, a).shell('rlbdt', 0.005, 0.66, 0.002, 0, 0.32, 0, dk(W, 0.86)); }
  f.cyl(r + 0.022, r + 0.022, 0.018, 12, tx, 1.08, z - 0.01, c); f.shell('t', r * 2, 0.05, 0.07, tx, 1.032, z - 0.035, W); f.wall(0.004, 0.005, 0.17, 4, tx, 1.098, z - 0.02, INK); cloth(f, [[tx, 1.205, z - 0.02], [tx - s * 0.075, 1.215, z - 0.012], [tx - s * 0.075, 1.262, z - 0.012], [tx, 1.262, z - 0.02]], c);
  { const g = f.sub(tx, z + r - 0.004, 0); g.shell('bd', 0.1, 0.2, 0.012, 0, 0.02, 0.002, dk(W, 0.86)); g.shell('rlbdt', 0.08, 0.18, 0.003, 0, 0.024, 0.0095, c); g.add(new THREE.CircleGeometry(0.02, 9), 0, 0.145, 0.0125, C.win, true); g.shell('bd', 0.12, 0.014, 0.045, 0, 0, 0.022, CONC); f.cyl(0.075, 0.075, 0.012, 10, tx, 0.236, z + r - 0.02, W); }
  // les trois lignes filantes, les balcons qui tournent le coin
  const a = cx - s * (w / 2 - 0.004), b = tx - s * r, L = Math.abs(a - b), mid = (a + b) / 2; for (const y of [0.944, 0.958, 0.972]) f.shell('rlbdt', L, 0.006, 0.002, mid, y, z + 0.0015, c);
  for (let i = 0; i < 2; i++) {
    const y = 0.315 + i * 0.33, D = 0.082, q = 0.066, P: [number, number][] = [[b + s * 0.02, z + D]]; for (let j = 0; j <= 4; j++) { const t = (j / 4) * (PI / 2); P.push([a - -s * q - s * Math.sin(t) * q, z + D - q + Math.cos(t) * q]); } P.push([a, z]);
    const w0 = (y0: number, y1: number, col: number, o: number) => { for (let j = 0; j < P.length - 1; j++) { const A = P[j], B = P[j + 1], v: V3[] = [[A[0], y0, A[1] + o], [B[0], y0, B[1] + o], [B[0], y1, B[1] + o], [A[0], y1, A[1] + o]]; cloth(f, s < 0 ? v : v.reverse(), col, 0.8); } };
    w0(y - 0.02, y + 0.05, W, 0); w0(y - 0.012, y - 0.002, c, 0.0015); w0(y + 0.068, y + 0.075, STEEL, 0); const F: V3[] = [[b, y, z], ...P.map(([u, v]): V3 => [u, y, v])]; facet(f, s < 0 ? F.reverse() : F, DECK);
    pane(f, mid, y + 0.006, z, L * 0.74, 0.2, 4, 0, c); blind(f, mid + (i ? 1 : -1) * L * 0.2775, y + 0.006, z, L * 0.18, 0.2, i ? 0.7 : 0.4); if (!(scene && i)) { tuft(f, a + s * 0.06, z + 0.04, y, 0.026, 0x7fae5a); if ((i + k) % 2) { f.shell('b', 0.03, 0.035, 0.03, mid, y, z + 0.045, c); } }
  }
  // la laverie : quatre tambours derrière la vitre, le linge qui tourne
  f.shell('rlbdt', L * 0.9, 0.2, 0.003, mid, 0.03, z + 0.002, FR); f.shell('rlbdt', L * 0.86, 0.18, 0.003, mid, 0.04, z + 0.0035, C.win, true); const N = w > 0.8 ? 4 : 3; for (let i = 0; i < N; i++) { const u = mid + ((i - (N - 1) / 2) * L * 0.82) / N; f.shell('rlbdt', (L * 0.82) / N - 0.012, 0.115, 0.002, u, 0.042, z + 0.006, WHITE); f.add(new THREE.CircleGeometry(0.031, 10), u, 0.093, z + 0.0085, STEEL); f.add(new THREE.CircleGeometry(0.024, 10), u, 0.093, z + 0.0095, 0x4a6a80); f.add(new THREE.CircleGeometry(0.019, 5), u - 0.003, 0.088, z + 0.0105, [0xe04a5a, 0xf2d24a, 0x5ab8d8, 0xf6f3ec][(i + k) % 4]); f.shell('rlbdt', 0.02, 0.006, 0.002, u - 0.012, 0.142, z + 0.0085, c); }
  board(f, mid, 0.242, z, L * 0.9, w > 0.8 ? 9 : 7, c, WHITE); if (!scene) { const u = mid; f.shell('b', 0.12, 0.01, 0.04, u, 0.04, z + 0.065, h.wood); for (const e of [-1, 1]) f.shell('tb', 0.01, 0.04, 0.034, u + e * 0.045, 0, z + 0.065, INK); f.wall(0.026, 0.02, 0.028, 7, u + 0.09, 0, z + 0.075, PALE); f.ball(0.02, u + 0.09, 0.032, z + 0.075, [0xf6f3ec, 0xf2a6c8, 0xf2d24a, 0x8ab8e0][k], false, 1.1, 0.7, 1); }
  for (const e of [-1, 1]) if (h.free(e)) { const g = f.sub(e < 0 ? h.x0 : h.x1, zc, (e * PI) / 2); for (const y of [0.16, 0.45, 0.78]) for (const u of [-0.11, 0.09]) { g.add(new THREE.CircleGeometry(0.044, 10), u, y, 0.002, c); g.add(new THREE.CircleGeometry(0.034, 10), u, y, 0.004, C.win, true); } }
}
/** L'arrière et le jardin, un sur quatre : la terrasse et son parasol, le trampoline, la pataugeoire, le potager */
function yard(h: Home) {
  const b = h.f.sub(h.cx, h.zc - 0.25, PI), { kind, k, w } = h, q = (h.o.v + k) % 4, fr = kind === 1 && h.o.v === 1 ? WHITE : FR;
  if (kind === 2) { // les cuisines sur le jardin : un petit balcon par étage, son linge ou ses plantes, le climatiseur, la descente d'eau, un store
    for (let i = 0; i < 2; i++) { const y = 0.33 + i * 0.345, u = -w * 0.2, L = w * 0.4; pane(b, u, y + 0.004, 0, w * 0.34, 0.2, 3); pane(b, w * 0.24, y + 0.045, 0, w * 0.2, 0.15, 2); blind(b, w * 0.24, y + 0.045, 0, w * 0.2, 0.15, i ? 0.3 : 0.55, POP[(k + i + 1) % 4]);
      b.shell('', L, 0.014, 0.075, u, y - 0.016, 0.037, WHITE); for (const e of [0.03, 0.066]) b.shell('bd', L, 0.006, 0.006, u, y + e, 0.071, h.o.v === 5 ? h.pop : FR); for (let j = 0; j <= 6; j++) b.shell('tbd', 0.006, 0.066, 0.006, u - L / 2 + 0.003 + (j * (L - 0.006)) / 6, y, 0.071, h.o.v === 5 ? h.pop : FR);
      if ((i + k) % 2) for (let j = 0; j < 3; j++) { const x = u - L * 0.34 + j * L * 0.27, c = [WHITE, POP[(k + j) % 4], 0xf2c8d0][j]; cloth(b, [[x, y + 0.006, 0.079], [x + L * 0.2, y + 0.006, 0.079], [x + L * 0.2, y + 0.071, 0.077], [x, y + 0.071, 0.077]], c, 0.8); } else { trough(b, u, 0.044, L * 0.6, k, y, h.wood); }
      b.shell('b', 0.07, 0.045, 0.034, w * 0.24, y - 0.024, 0.017, 0xe4e6e8); b.add(new THREE.CircleGeometry(0.016, 8), w * 0.24 - 0.012, y - 0.002, 0.0345, 0x8a9098); }
    b.tube([w * 0.09, 0.02, 0.012], [w * 0.09, H2 - 0.01, 0.012], 0.007, STEEL, false, 5); b.shell('b', 0.15, 0.012, 0.07, w / 2 - 0.09, 0.235, 0.035, WHITE);
  } else if (kind === 0) { if (h.o.v === 0) boards(b, -w / 2 + 0.002, w / 2 - 0.002, G0 + 0.004, H0, 0.0012, h.wood, 12); const u = h.o.v === 3 ? -(h.side * w * 0.21) : 0; pane(b, u, 0.42, 0.001, w * 0.4, 0.11, 3); } else pane(b, w * 0.22, 0.15, 0, 0.1, 0.13, 2, 0, fr);
  pane(b, -w * 0.16, 0.025, 0, w * 0.4, 0.2, 2, 0, fr); b.plate(0.1, 0.195, 0.008, w / 2 - 0.09, 0.01, 0.004, fr); b.shell('rlbdt', 0.08, 0.18, 0.003, w / 2 - 0.09, 0.012, 0.0095, h.wood);
  b.shell('b', w * 0.52, 0.014, 0.12, -w * 0.16, 0, 0.06, DECK); for (let i = 1; i < 4; i++) b.shell('rlbdf', w * 0.52, 0.001, 0.005, -w * 0.16, 0.0145, i * 0.03, dk(DECK, 0.75));
  if (q === 0) { const x = -w * 0.2, z = 0.09; parasol(b, x, z, 0.014, h.pop, 0.18); b.cyl(0.034, 0.034, 0.007, 9, x, 0.066, z, WHITE); for (const e of [-1, 1]) { const g = b.sub(x + e * 0.066, z, (e * -PI) / 2); g.shell('b', 0.034, 0.008, 0.034, 0, 0.046, 0, WHITE); g.shell('b', 0.034, 0.035, 0.005, 0, 0.054, -0.015, WHITE); for (const u of [-1, 1]) g.shell('tb', 0.005, 0.034, 0.03, u * 0.014, 0.012, 0, STEEL); } b.wall(0.026, 0.018, 0.026, 7, 0.06, 0.055, 0.1, INK); b.wall(0.004, 0.014, 0.055, 4, 0.06, 0, 0.1, INK); b.add(new THREE.SphereGeometry(0.026, 7, 3, 0, PI * 2, 0, PI / 2), 0.06, 0.081, 0.1, 0xc83a2e); }
  else if (q === 1) { const x = 0.12, z = 0.105; b.cyl(0.082, 0.082, 0.01, 12, x, 0.05, z, 0x3c7fd8); b.add(new THREE.CircleGeometry(0.066, 12).rotateX(-PI / 2), x, 0.0612, z, INK); for (let i = 0; i < 5; i++) { const a = i * 1.256 + 0.3; b.shell('tbd', 0.006, 0.05, 0.006, x + Math.cos(a) * 0.074, 0, z + Math.sin(a) * 0.074, STEEL); } b.ball(0.018, -0.14, 0.032, 0.09, 0xf2d24a, false, 1, 1, 1, 1); }
  else if (q === 2) { const x = 0.11, z = 0.1; for (let i = 0; i < 2; i++) b.wall(0.078, 0.078, 0.018, 12, x, i * 0.018, z, i ? 0xf2d24a : 0x3c9ad8); b.add(new THREE.RingGeometry(0.062, 0.078, 12).rotateX(-PI / 2), x, 0.036, z, 0xf2d24a); b.add(new THREE.CircleGeometry(0.063, 12).rotateX(-PI / 2), x, 0.03, z, 0x7fd0ec); b.ball(0.011, x + 0.02, 0.036, z, 0xf6d030); b.ball(0.007, x + 0.028, 0.047, z, 0xf6d030); lounger(b, -0.12, 0.09, 0.014, 0.4, h.pop); }
  else { patch(b, 0.12, 0.09, 0.2, k); b.wall(0.034, 0.034, 0.08, 8, -0.2, 0.014, 0.05, 0x4f8a5a); b.cyl(0.036, 0.036, 0.008, 8, -0.2, 0.094, 0.05, dk(0x4f8a5a, 0.8)); }
}
/** Le devant clos, quand la maison ne donne pas sur la rue : la pelouse, l'allée de dalles, la haie, le vélo ou l'auto */
function court(h: Home, dx: number) {
  const { f, cx, w, k, side: s, m } = h, z = h.zf; f.shell('rlbdf', w, 0.002, 0.24, cx, 0.001, z + 0.12, 0x8fc86e); for (let i = 0; i < 3; i++) f.shell('rlbdf', 0.09, 0.003, 0.045, dx + (i % 2 ? 0.006 : -0.006), 0.003, z + 0.11 + i * 0.058, 0xd8d2c6);
  if (h.o.v === 1) { const gx = cx + s * 0.21 * m; f.shell('rlbdf', 0.2 * m, 0.003, 0.24, gx, 0.002, z + 0.12, 0xb0aca4); if (!h.o.scene) auto(f, gx, z + 0.135, 0, POP[(k + 1) % 4]); }
  for (const [a, b] of [[h.x0, dx - 0.07], [dx + 0.07, h.o.v === 1 && s > 0 ? cx + 0.1 * m : h.x1]]) if (b - a > 0.06 && !(h.o.v === 1 && s < 0 && a < cx - 0.3 * m)) { f.shell('b', b - a - 0.008, 0.05, 0.036, (a + b) / 2, 0, 0.452, 0x5a8f4a); f.shell('rlbdf', b - a - 0.03, 0.002, 0.018, (a + b) / 2, 0.0505, 0.452, 0x74aa5c); }
  const u = dx + (dx > cx ? 0.075 : -0.075); f.shell('tb', 0.008, 0.075, 0.008, u, 0, 0.405, INK); f.shell('b', 0.034, 0.026, 0.044, u, 0.075, 0.405, h.pop); if (h.o.v % 3 !== 1 && !h.o.scene && k % 2) bike(f, cx - (dx - cx) * 0.7, z + 0.13, 0.1, POP[(k + 2) % 4]);
}

const carton = (f: Lean, x: number, y: number, z: number, w: number, hh: number, d: number, ry: number, c = CARD) => { const g = f.sub(x, z, ry); g.shell('b', w, hh, d, 0, y, 0, c); g.shell('rlbdf', w, 0.001, 0.014, 0, y + hh, 0, 0xe8d0a0); g.shell('rlbdt', w * 0.3, hh * 0.22, 0.001, w * 0.25, y + hh * 0.62, d / 2 + 0.001, WHITE); bar(g, -w * 0.35, y + hh * 0.24, -w * 0.05, y + hh * 0.24, 0.006, d / 2 + 0.0015, 0x6a4a2a); return g; };
/** La maison cube : un carton grand comme le salon, pour une tasse */
function sceneParcel(h: Home) {
  const f = h.f, s = h.side, X = h.cx - s * 0.13, Z = 0.37, a = 0.13, d = 0.085, t = 0.21, g = f.sub(X, Z, s * 0.1);
  g.shell('tb', a * 2, t, d * 2, 0, 0, 0, CARD); g.shell('rlbdf', a * 2 - 0.004, 0.001, d * 2 - 0.004, 0, t - 0.022, 0, 0xf4f0e8); g.shell('rlbdt', 0.03, t, 0.001, 0.0, 0, d + 0.001, 0xe8d0a0); g.shell('rlbdt', 0.07, 0.05, 0.001, 0.07, 0.13, d + 0.0012, WHITE); for (const y of [0.142, 0.154, 0.166]) g.shell('rlbdt', 0.05, 0.005, 0.001, 0.07, y, d + 0.0025, INK);
  // la flèche « haut », les rabats, les flocons de calage
  for (const u of [-0.095, -0.06]) { g.shell('rlbdt', 0.009, 0.034, 0.001, u, 0.05, d + 0.0015, 0x7a4a2a); facet(g, [[u - 0.013, 0.082, d + 0.002], [u + 0.013, 0.082, d + 0.002], [u, 0.104, d + 0.002]], 0x7a4a2a); }
  cloth(g, [[-a, t, d], [a, t, d], [a, t - 0.03, d + 0.055], [-a, t - 0.03, d + 0.055]].reverse() as V3[], dk(CARD, 1.12), 1); cloth(g, [[-a, t, -d], [a, t, -d], [a, t + 0.055, -d - 0.02], [-a, t + 0.055, -d - 0.02]], dk(CARD, 1.12), 0.8); for (const e of [-1, 1]) cloth(g, [[e * a, t, -d], [e * a, t, d], [e * (a + 0.055), t + 0.025, d], [e * (a + 0.055), t + 0.025, -d]], dk(CARD, 1.05), 0.8);
  for (let i = 0; i < 16; i++) { const o = i > 8, u = o ? (H(i, 3) - 0.5) * 0.34 : (H(i, 4) - 0.5) * a * 1.7, v = o ? d + 0.012 + H(i, 5) * 0.05 : (H(i, 6) - 0.5) * d * 1.5; g.add(new THREE.OctahedronGeometry(0.012, 0), u, o ? 0.01 : t - 0.014, v, i % 3 ? 0xffffff : 0xe8f0d8); }
  // l'acheteuse, dedans jusqu'à la taille, sa tasse au bout du bras ; le livreur attend la signature, le reste de la commande
  const q = folk(h.K, f, X - s * 0.03, Z - 0.01, s * 0.2, [0x3a8a8a, 0xd8643a, 0x8a5a9a, 0xe0b030][h.k], { y: t - 0.075, hair: 0x4a2a1a, long: true, L: [-0.05, t + 0.13, 0.035], R: [0.035, t + 0.03, 0.05] }); q.wall(0.0125, 0.0105, 0.022, 7, -0.05, t + 0.137, 0.04, 0xe03a34); q.add(new THREE.TorusGeometry(0.0075, 0.0025, 3, 6), -0.066, t + 0.148, 0.04, 0xe03a34);
  const c = X + s * 0.265, l = folk(h.K, f, c, 0.41, -s * 0.9, 0x9a5a2a, { legs: 0x6a4426, hair: 0x2a2420, hat: 'cap', hatColor: 0x9a5a2a, L: [-0.02, 0.12, 0.055], R: [0.02, 0.12, 0.055] }); l.shell('', 0.05, 0.006, 0.036, 0, 0.118, 0.066, INK); l.shell('rlbdf', 0.042, 0.001, 0.03, 0, 0.1245, 0.066, WHITE);
  carton(f, c + s * 0.005, 0, 0.29, 0.13, 0.09, 0.09, 0.15); carton(f, c - s * 0.012, 0.09, 0.29, 0.1, 0.07, 0.075, -0.2, dk(CARD, 1.1)); carton(f, c + s * 0.004, 0.16, 0.288, 0.075, 0.045, 0.06, 0.3); carton(f, X - s * 0.18, 0, 0.44, 0.05, 0.03, 0.04, 0.4);
}
/** Le pavillon : Noël en plein mois de juillet */
function sceneLights(h: Home) {
  const { f, cx, w, side: s, P, m, zc } = h, Q = [0xff4a3a, 0x4ae06a, 0xffd23a, 0x4a9aff], bulb = (p: V3, i: number) => f.add(new THREE.OctahedronGeometry(0.0125, 0), p[0], p[1], p[2], Q[i % 4], true), a = h.x0 + 0.02, b = h.x1 - 0.02;
  for (let i = 0; i < 12; i++) bulb(P.on(1, a + ((b - a) * i) / 11, P.sl + 0.004, 0.03), i); for (let i = 0; i < 11; i++) bulb(P.on(1, a + ((b - a) * (i + 0.5)) / 11, P.sl * 0.5, P.t + 0.024), i + 2);
  // sur le faîte, le traîneau et ses deux rennes de lumière
  const Y = H1 + RH + 0.052, G = 0xffe6a0, r = new Lean(f.p, cx - s * w * 0.06, zc, s > 0 ? PI : 0, 1.25, Y);
  for (let i = 0; i < 2; i++) { const u = 0.075 + i * 0.1; r.box(0.05, 0.02, 0.02, u, 0.03, 0, G, true); for (const e of [-1, 1]) { r.shell('tbd', 0.006, 0.032, 0.006, u + e * 0.02, 0, 0, G, true); r.tube([u + 0.036, 0.075, e * 0.004], [u + 0.024, 0.108, e * 0.02], 0.0035, G, true, 3); r.tube([u + 0.03, 0.092, e * 0.012], [u + 0.044, 0.108, e * 0.02], 0.003, G, true, 3); } r.tube([u + 0.02, 0.045, 0], [u + 0.036, 0.075, 0], 0.007, G, true, 4); r.box(0.026, 0.014, 0.014, u + 0.046, 0.066, 0, G, true); if (i) r.add(new THREE.OctahedronGeometry(0.008, 0), u + 0.062, 0.074, 0, 0xff3a2a, true); }
  r.box(0.085, 0.03, 0.045, -0.055, 0.014, 0, 0xc8322a); r.box(0.02, 0.04, 0.045, -0.09, 0.03, 0, 0xc8322a); r.tube([-0.11, 0.002, 0], [0.02, 0.002, 0], 0.005, G, true, 4); r.ball(0.026, -0.052, 0.058, 0, 0xf2d24a);
  // le bonhomme de neige gonflable, sa soufflerie, ses haubans
  const x = cx - s * 0.2 * m, z = 0.385, N = 0xffffff; f.ball(0.078, x, 0.066, z, N, false, 1, 0.9, 1, 1); f.ball(0.057, x, 0.165, z, N, false, 1, 0.92, 1, 1); f.ball(0.041, x, 0.24, z, N, false, 1, 1, 1, 1); f.cyl(0.05, 0.05, 0.008, 9, x, 0.268, z, INK); f.cyl(0.033, 0.031, 0.05, 9, x, 0.275, z, INK); f.wall(0.0335, 0.0335, 0.012, 9, x, 0.278, z, 0xc8322a); f.wall(0.043, 0.047, 0.018, 9, x, 0.2, z, 0xc8322a); f.shell('bd', 0.018, 0.055, 0.008, x + 0.028, 0.155, z + 0.054, 0xc8322a);
  f.add(new THREE.ConeGeometry(0.009, 0.045, 5).rotateX(PI / 2), x, 0.238, z + 0.056, 0xf08a2a); for (const e of [-1, 1]) { f.box(0.009, 0.01, 0.006, x + e * 0.015, 0.25, z + 0.036, INK); f.tube([x + e * 0.05, 0.175, z], [x + e * 0.1, 0.215, z + 0.015], 0.0055, 0x7a5236, false, 4); f.tube([x + e * 0.05, 0.12, z - 0.03], [x + e * 0.115, 0.002, z - 0.04], 0.002, WHITE, false, 3); } for (const y of [0.14, 0.17]) f.box(0.01, 0.01, 0.006, x, y, z + 0.055, INK);
  // le voisin en maillot sur son transat, lunettes noires, la glace, la pataugeoire
  const u = cx + s * 0.13 * m, q = folk(h.K, f, u, 0.4, 0.15, 0xe0a878, { sit: true, y: 0.045, legs: 0xe0a878, skin: 0xe0a878, hair: 0x4a3426, L: [-0.045, 0.115, 0.04], R: [0.045, 0.06, 0.05] }); q.shell('bd', 0.06, 0.024, 0.045, 0, 0.044, 0.012, [0x3a9ad8, 0xe04a5a, 0x4ab86a, 0xf0a030][h.k]); q.shell('b', 0.036, 0.011, 0.006, 0, 0.142, 0.017, INK); q.cone(0.009, -0.026, 5, -0.046, 0.128, 0.045, 0xd8a050); q.ball(0.012, -0.046, 0.146, 0.045, 0xf6a6c8);
  for (const e of [-1, 1]) q.shell('tb', 0.008, 0.045, 0.1, e * 0.036, 0, 0.005, WHITE); q.shell('b', 0.08, 0.008, 0.085, 0, 0.037, 0.012, 0xf2d24a); cloth(q, [[-0.04, 0.045, -0.03], [0.04, 0.045, -0.03], [0.04, 0.125, -0.062], [-0.04, 0.125, -0.062]], 0xf2d24a, 0.75);
  const k = cx + s * 0.27 * m; for (let i = 0; i < 2; i++) f.wall(0.066, 0.066, 0.018, 11, k, i * 0.018, 0.4, i ? 0xf25a8a : 0x3c9ad8); f.add(new THREE.RingGeometry(0.052, 0.066, 11).rotateX(-PI / 2), k, 0.036, 0.4, 0xf25a8a); f.add(new THREE.CircleGeometry(0.053, 11).rotateX(-PI / 2), k, 0.03, 0.4, 0x7fd0ec); f.ball(0.014, k + 0.01, 0.037, 0.4, 0xf6d030); f.ball(0.009, k + 0.02, 0.052, 0.402, 0xf6d030); f.box(0.008, 0.004, 0.006, k + 0.031, 0.05, 0.403, 0xf08a2a);
}
/** L'immeuble : le piano à queue au bout de sa corde, et le passant qui regarde son téléphone */
function scenePiano(h: Home) {
  const f = h.f, s = h.side, x = h.cx - s * (h.o.v === 5 ? 0.09 : 0.16), z = 0.39, y = 0.5, A = s * 0.2, ca = Math.cos(A), sa = Math.sin(A), B = 0x1e1e24;
  const T = (u: number, v: number, w: number): V3 => [x + u * ca - v * sa, y + u * sa + v * ca, z + w], O: [number, number][] = [[-0.105, 0.085], [0.105, 0.085], [0.105, 0.015], [0.075, -0.03], [0.03, -0.055], [-0.02, -0.09], [-0.065, -0.1], [-0.105, -0.08]], n = O.length;
  for (let i = 0; i < n; i++) { const a = O[i], b = O[(i + 1) % n]; facet(f, [T(a[0], 0, a[1]), T(b[0], 0, b[1]), T(b[0], 0.045, b[1]), T(a[0], 0.045, a[1])], i % 2 ? B : 0x2c2c34); } facet(f, O.map(([a, b]) => T(a, 0.041, b)), 0xc89a4a); facet(f, O.map(([a, b]) => T(a, 0, b)).reverse(), 0x141418);
  // le couvercle levé, les touches, les trois pieds
  const lid = (a: number, b: number, o: number): V3 => T(-0.105 + (a + 0.105) * 0.8 + o * 0.5, 0.046 + (a + 0.105) * 0.62 + o, Math.min(b, 0.04)); cloth(f, O.map(([a, b]) => lid(a, b, 0)), 0x2a2a32, 1.25); f.tube(T(0.08, 0.045, 0.0), T(0.045, 0.14, 0.0), 0.003, 0xe0b040, false, 3);
  facet(f, [T(-0.1, 0.0465, 0.104), T(0.1, 0.0465, 0.104), T(0.1, 0.0465, 0.062), T(-0.1, 0.0465, 0.062)], WHITE); facet(f, [T(-0.1, 0.028, 0.104), T(0.1, 0.028, 0.104), T(0.1, 0.0465, 0.104), T(-0.1, 0.0465, 0.104)], B); for (let i = 0; i < 9; i++) { const u = -0.085 + i * 0.0212; if (i % 4 !== 3) facet(f, [T(u - 0.0045, 0.048, 0.09), T(u + 0.0045, 0.048, 0.09), T(u + 0.0045, 0.048, 0.064), T(u - 0.0045, 0.048, 0.064)], B); }
  for (const [a, b] of [[-0.085, 0.065], [0.085, 0.065], [-0.05, -0.07]]) f.tube(T(a, 0, b), T(a, -0.06, b), 0.0085, B, false, 5);
  // la potence du toit, la poulie, les sangles ; le déménageur en haut, qui n'en peut plus
  const Y = H2 + 0.085, hook: V3 = [x, 0.76, z]; f.shell('', 0.022, 0.022, 0.34, x, Y, z - 0.13, C.wood); f.shell('b', 0.02, 0.055, 0.02, x, H2 + 0.032, h.zf - 0.03, C.wood); f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 8).rotateZ(PI / 2), x, Y - 0.014, z, STEEL); f.tube(hook, [x, Y - 0.02, z], 0.0045, 0xd8c08a, false, 4); for (const [a, b] of [[-0.1, 0.07], [0.1, 0.07], [0.09, -0.02], [-0.1, -0.07]]) f.tube(hook, T(a, 0.045, b), 0.003, 0xd8c08a, false, 3); f.add(new THREE.OctahedronGeometry(0.012, 0), ...hook, 0xd84a3e);
  f.tube([x, Y + 0.004, z], [x + s * 0.03, H2 + 0.13, h.zf - 0.14], 0.003, 0xd8c08a, false, 3); folk(h.K, f, x + s * 0.035, h.zf - 0.17, 0, 0x3a6ab8, { y: H2 + 0.033, legs: 0x3a4a6a, hair: 0x6a3a20, hat: 'cap', hatColor: 0xd84a3e, L: [-0.012, H2 + 0.14, 0.055], R: [0.012, H2 + 0.13, 0.065] });
  // le passant et son téléphone allumé ; le collègue, en bas, agite les bras
  const q = folk(h.K, f, x, 0.42, s * 0.5, [0xe0a030, 0xd86a8a, 0x4a9a8a, 0x8a6ab8][h.k], { legs: 0x3a4a6a, hair: 0x3a2a20, step: 0.022, L: [-0.012, 0.125, 0.055], R: [0.012, 0.125, 0.055] }); q.shell('', 0.022, 0.034, 0.005, 0, 0.122, 0.064, INK); q.shell('rlfdt', 0.018, 0.028, 0.002, 0, 0.125, 0.0605, PALE, true); q.shell('rlbdf', 0.02, 0.003, 0.02, 0, 0.183, 0, 0x3a2a20);
  folk(h.K, f, x + s * 0.235, 0.43, -s * 1.2, 0x3a6ab8, { legs: 0x3a4a6a, hair: 0x2a2a2e, hat: 'cap', hatColor: 0xd84a3e, L: [-0.05, 0.21, 0.015], R: [0.05, 0.21, 0.015] });
}

/** De loin : les masses, les toits, les baies éclairées, ce qui fait la silhouette de chaque façade */
function far(h: Home, P: Parts) {
  const F = new Lean(P, 0, 0, 0, 1, 0), { cx, w, zc, kind, k, side: s, m, wall, wood, pop } = h, z = h.zf, v = h.o.v, sc = !!h.o.scene, lit = (x: number, y: number, a: number, b: number, d = 0.003, g = F) => g.shell('rlbdt', a, b, 0.002, x, y, (g === F ? z : 0) + d, C.win, true), B = F.sub(cx, zc - 0.25, PI), dr = (x: number, c: number, d = 0.004) => F.shell('rlbdt', 0.11, 0.2, 0.002, x, 0.02, z + d, c);
  const side = (hh: number, y: number, a: number, b: number) => { for (const e of [-1, 1]) if (h.free(e)) lit(0, y, a, b, 0.002, F.sub(e < 0 ? h.x0 : h.x1, zc, (e * PI) / 2)); void hh; };
  lit(-w * 0.16, 0.03, w * 0.4, 0.19, 0.002, B);
  if (v === 0) { F.shell('bt', w, G0, 0.5, cx, 0, zc, wall); F.shell('t', w, H0 - G0, 0.55, cx, G0, zc + 0.025, wood); F.shell('b', w, 0.032, 0.57, cx, H0, zc + 0.028, 0xb0aea8); F.shell('b', w * 0.4, 0.215, 0.05, cx - s * w * 0.2, 0.366, z + 0.07, WHITE); lit(cx - s * w * 0.2, 0.385, w * 0.36, 0.175, 0.097); lit(cx + s * w * 0.25, 0.385, w * 0.36, 0.17, 0.053); lit(cx - s * w * 0.2, 0.045, w * 0.46, 0.22); dr(cx + s * w * 0.31, pop); for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * w * 0.27, a = w * 0.12; cloth(F, [[x - a, H0 + 0.04, zc + 0.035], [x + a, H0 + 0.04, zc + 0.035], [x + a, H0 + 0.1, zc - 0.085], [x - a, H0 + 0.1, zc - 0.085]], 0x3a4e88, 1.4); } lit(0, 0.42, w * 0.4, 0.11, 0.002, B); side(1, 0.43, 0.12, 0.1); }
  else if (v === 3) { const U = w * 0.58, uc = cx + s * (w - U) / 2, tc = cx - s * U / 2, T = w - U; F.shell('bt', w, G0, 0.5, cx, 0, zc, wall); F.shell('rlbdf', T, 0.002, 0.5, tc, G0, zc, DECK); F.shell('t', U, H0 - G0, 0.535, uc, G0, zc + 0.0175, wall); F.shell('b', U, 0.032, 0.55, uc, H0, zc + 0.018, 0x86aa62); F.shell('rlbdt', U * 0.44, H0 - G0, 0.002, uc - s * U * 0.24, G0, z + 0.037, pop); lit(uc + s * (U * 0.5 - 0.085), 0.4, 0.15, 0.15, 0.037); lit(uc - s * U * 0.24, 0.43, U * 0.28, 0.1, 0.039); lit(cx - s * w * 0.24, 0.045, w * 0.4, 0.22); dr(cx + s * w * 0.27, wood); F.shell('bd', T, 0.065, 0.01, tc, G0 + 0.01, z - 0.01, PALE); if (!h.free(-s)) F.shell('b', 0.024, H0 - G0 + 0.032, 0.5, (s < 0 ? h.x1 : h.x0) + s * 0.012, G0, zc, wall); F.add(new THREE.ConeGeometry(0.085, 0.05, 6), tc, G0 + 0.17, zc - 0.05, pop); lit(-s * w * 0.21, 0.42, w * 0.3, 0.11, 0.002, B); }
  else if (kind === 1) {
    const b = v === 4, W = b ? [0x3c3e44, 0x5a4236, 0x44525a, 0x6a3a34][k] : wall, R = b ? [0x6a7078, 0x4a4e56, 0x7c8488, 0x5a5e66][k] : TILE[k]; F.shell('bt', w, H1, 0.5, cx, 0, zc, W); h.P.to(F).plain(R, b ? dk(R, 0.8) : WHITE, 2); for (const e of [-1, 1]) facet(F.sub(Math.max(-0.5, Math.min(0.5, e < 0 ? h.x0 : h.x1)), zc, (e * PI) / 2), [[-HD, H1, 0], [HD, H1, 0], [0, H1 + RH, 0]], W); side(1, 0.12, 0.12, 0.14);
    const cross = (x: number, a: number, y: number, t: number, Z: number, c: number, r: number) => { for (const e of [-1, 1]) { const q: V3[] = [[x, t + 0.02, Z + 0.02], [x + e * a, y - 0.01, Z + 0.02], [x + e * a, y - 0.01, z - 0.08], [x, t + 0.02, zc]]; facet(F, e > 0 ? q : q.reverse(), dk(r, e > 0 ? 1.05 : 0.9)); } facet(F, [[x - a * 0.8, b ? 0 : H1, Z], [x + a * 0.8, b ? 0 : H1, Z], [x + a * 0.8, y, Z], [x, t, Z], [x - a * 0.8, y, Z]], c, b); };
    if (b) { const x = cx - s * 0.12 * m; for (const e of [-1, 1]) F.shell(e > 0 ? 'lbtd' : 'rbtd', 0.002, 0.36, 0.08, x + e * 0.17, 0, z + 0.04, W); cross(x, 0.205, 0.36, 0.625, z + 0.08, C.win, R); F.shell('rlbdt', 0.34, 0.02, 0.002, x, 0.28, z + 0.082, wood); F.shell('b', 0.38, 0.02, 0.125, x, 0, z + 0.143, DECK); dr(cx + s * 0.18 * m, wood); }
    else { const x = cx - s * 0.21 * m; F.shell('b', 0.2, 0.25, 0.065, x, 0, z + 0.032, WHITE); lit(x, 0.11, 0.17, 0.13, 0.066); F.shell('b', 0.22, 0.03, 0.08, x, 0.25, z + 0.04, R); cross(x, 0.08, H1 + 0.12, H1 + 0.17, z, wall, R); dr(cx - s * 0.005, pop); F.shell('b', 0.17, 0.014, 0.085, cx - s * 0.005, 0.256, z + 0.043, WHITE); F.shell('rlbdt', 0.2 * m, 0.2, 0.002, cx + s * 0.21 * m, 0, z + 0.004, WHITE); }
  } else {
    const W = v === 5 ? [0xf8f5ee, 0xf4eadc, 0xeef2f4, 0xf6e6d8][k] : wall; F.shell('bt', w, H2, 0.5, cx, 0, zc, W); F.shell('b', w, 0.032, 0.52, cx, H2, zc, 0xb0aea8); F.shell('', 0.15, 0.1, 0.13, cx + (v === 5 ? -s : s) * w * 0.18, H2 + 0.03, zc - 0.13, dk(W, 0.9)); for (const y of [0.37, 0.71]) { lit(0, y, w * 0.7, 0.15, 0.002, B); side(1, y, 0.3, 0.15); }
    if (v === 2) { F.shell('rlbdt', w, 0.29, 0.002, cx, 0, z + 0.002, FR); lit(cx - s * w * 0.13, 0.045, w * 0.58, 0.17); lit(cx + s * w * 0.34, 0.03, 0.075, 0.18); F.shell('b', w * 0.94, 0.04, 0.02, cx, 0.238, z + 0.01, pop); const x = cx - s * w * 0.13, a = w * 0.3; cloth(F, [[x - a, 0.18, z + 0.12], [x + a, 0.18, z + 0.12], [x + a, 0.236, z + 0.03], [x - a, 0.236, z + 0.03]], pop, 0.65); for (let i = 0; i < 2; i++) for (const e of [-1, 1]) { const y = 0.325 + i * 0.345; lit(cx + e * w * 0.255, y + 0.004, w * 0.32, 0.215); if (!(sc && i && e === -s)) F.shell('b', w * 0.42, 0.075, 0.08, cx + e * w * 0.255, y - 0.012, z + 0.04, PALE); } F.shell('rlbdt', 0.05, 0.68, 0.002, cx, 0.31, z + 0.003, wood); }
    else { const r = 0.088, tx = cx + s * (w / 2 - r - 0.012), a = cx - s * w / 2, b = tx - s * r, mid = (a + b) / 2, L = Math.abs(a - b); F.add(new THREE.CylinderGeometry(r, r, 1.08, 5, 1, true, -PI / 2, PI), tx, 0.54, z, W); F.add(new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.66, 3, 1, true, -0.9, 1.8), tx, 0.65, z + 0.004, C.win, true); F.cyl(r + 0.022, r + 0.022, 0.018, 7, tx, 1.08, z - 0.01, pop); F.shell('tbf', r * 2, 0.05, 0.07, tx, 1.032, z - 0.035, W); for (let i = 0; i < 2; i++) { const y = 0.315 + i * 0.33; F.shell('b', L, 0.075, 0.078, mid, y - 0.02, z + 0.039, W); lit(mid, y + 0.05, L * 0.74, 0.155); } lit(mid, 0.04, L * 0.86, 0.18); F.shell('b', L * 0.9, 0.04, 0.018, mid, 0.242, z + 0.009, pop); F.shell('bd', 0.1, 0.2, 0.012, tx, 0.02, z + r, pop); }
  }
  if (sc && kind === 0) { const x = cx - s * 0.13; F.shell('b', 0.26, 0.21, 0.17, x, 0, 0.37, CARD); blob(F, x - s * 0.03, 0.36, 0.2, 0x3a8a8a); blob(F, x + s * 0.265, 0.41, 0, 0x9a5a2a); F.shell('b', 0.12, 0.16, 0.09, x + s * 0.265, 0, 0.29, CARD); }
  if (sc && kind === 1) { const x = cx - s * 0.2 * m; F.ball(0.078, x, 0.066, 0.385, 0xffffff); F.ball(0.052, x, 0.18, 0.385, 0xffffff); F.box(0.065, 0.06, 0.065, x, 0.24, 0.385, INK); blob(F, cx + s * 0.13 * m, 0.4, 0, 0xe0a878); const q = h.P; for (let i = 0; i < 5; i++) { const a = h.x0 + (w * i) / 5, c = [0xff4a3a, 0x4ae06a, 0xffd23a, 0x4a9aff][i % 4]; facet(F, [q.on(1, a, q.sl + 0.006, 0.018), q.on(1, a + w / 5, q.sl + 0.006, 0.018), q.on(1, a + w / 5, q.sl + 0.004, 0.036), q.on(1, a, q.sl + 0.004, 0.036)], c, true); } F.shell('bd', 0.3, 0.05, 0.02, cx, H1 + RH + 0.05, zc, 0xffe6a0, true); }
  if (sc && kind === 2) { const x = cx - s * (v === 5 ? 0.09 : 0.16); F.box(0.2, 0.06, 0.17, x, 0.49, 0.385, 0x24242a, false, s * 0.2); F.shell('tbd', 0.008, 0.52, 0.008, x, 0.56, 0.39, 0xd8c08a); F.shell('b', 0.022, 0.022, 0.34, x, H2 + 0.085, 0.26, C.wood); blob(F, x, 0.42, 0, 0xe0a030); blob(F, x + s * 0.235, 0.43, 0, 0x3a6ab8); }
  if (!h.o.F) F.shell('bd', w, 0.05, 0.036, cx, 0, 0.452, 0x5a8f4a);
}

/** La maison de l'âge moderne (`o.v`, de 0 à 5) : sa façade, puis le jardin et la cour, ou la scène */
export function modernHouse(p: Parts, o: HouseO, X0: number, X1: number, zc: number, rw: number, rcx: number, K: ModelKit) {
  const f = new Lean(p, 0, 0, 0, 1, 0), free = (s: number) => (s < 0 ? !o.L : !o.R), kind = o.v % 3, k = (o.v + (o.L ? 1 : 0) + (o.R ? 2 : 0)) % 4, r0 = rcx - rw / 2, r1 = rcx + rw / 2;
  // (l'immeuble seul est plus étroit que les maisons)
  const thin = kind === 2 && !o.L && !o.R ? 0.03 : 0, x0 = X0 + thin, x1 = X1 - thin, w = x1 - x0, P = new Pitch(f, H1, RH, HD, zc, 0.06, r0, r1, free, 0.026); P.step = true;
  const h: Home = { K, f, o, x0, x1, w, cx: (x0 + x1) / 2, zc, zf: zc + 0.25, r0, r1, m: w > 0.9 ? 1.35 : w > 0.8 ? 1.18 : 1, kind, k, side: k % 2 ? 1 : -1, wall: RENDER[k], wood: TIMBER[(k + o.v) % 4], pop: POP[(k + (o.v > 2 ? 1 : 0)) % 4], free, P };
  const { cx, side: s } = h, sc = !!o.scene; [woodBox, pavilion, flats, cubes, barn, liner][o.v](h, sc); yard(h);
  const dx = [cx + s * w * 0.31, cx - s * 0.005, cx + s * w * 0.34, cx + s * w * 0.27, cx + s * 0.18 * h.m, cx + s * (w / 2 - 0.1)][o.v]; if (!o.F) court(h, dx);
  if (sc) [sceneParcel, sceneLights, scenePiano][kind](h); else if (o.F && kind !== 2) bush(f, cx + s * (w / 2 - 0.03), h.zf + 0.045, 0.026, 0x6fa85a);
  if (K.far) far(h, K.far());
}
