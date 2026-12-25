import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import type { ModelOpts } from '../../../models';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { P0, P1, P5, dark } from '../kit';
import { basket, cocotier, facet, fern, gourd, hen, pig, pod, smokeAt, soil, solarSail, stone } from '../pieces';
import { half, kid, lamp5, still } from './frontForge';
import { elder, sitDog } from './temple';

/**
 * L'arcologie-récif mahina (3 × 3) façon maquette, de -1,5 à 1,5, âge 5 (lot 13i, 25 déc. 2026). Tout un peuple sur une forêt de
 * coraux-tables. Dans un récif, personne ne cuisine : on tend les bras et le repas passe. Autour des plateaux coule donc une
 * rivière en anneau, en l'air, basse devant et haute derrière (`riverY`), et le dîner est dessus (`turn`). À chaque bord, des
 * centaines de mains, des bols, des épuisettes ; les plateaux du haut pêchent à la ligne.
 * - L'oncle a trouvé plus simple de s'installer dans le plat. Le chat aussi.
 * - Devant, à droite, la cuisine qui remplit la rivière ; à gauche, la pile de vaisselle, haute comme un corail, et son laveur.
 * - Sous la rivière, on sort avec un parapluie, et deux cochons attendent, le nez en l'air.
 */
const PI = Math.PI, SKIN = [0xc98d5e, 0xa8724c, 0x8e5e40], HAIR = 0x2a2220;
/** La rivière : son rayon, la hauteur de son centre, sa pente (elle descend vers la rue) */
const RR = 1.345, CY = 0.86, TILT = 0.28;
const riverY = (z: number) => CY - Math.tan(TILT) * z;
const river = (a: number, r = RR): V3 => [Math.sin(a) * r, CY - Math.sin(TILT) * Math.cos(a) * r, Math.cos(a) * r * Math.cos(TILT)];

/** Un plateau de corail : son centre, le dessus, son rayon, son pied, sa couleur ; `rim` : la foule (moitié d'ouverture), `homes` : ses maisons */
interface Table { x: number; z: number; y: number; r: number; stem: number; c: number; rim: number; homes: [number, number, number][] }
const TABLES: Table[] = [
  { x: 0, z: 0.7, y: 0.41, r: 0.43, stem: 0.17, c: 0, rim: 1.5, homes: [[-0.14, -0.1, 0.085], [0.15, -0.12, 0.075]] },
  { x: -0.68, z: 0.4, y: 0.6, r: 0.48, stem: 0.15, c: 1, rim: 1.55, homes: [[0.12, 0.08, 0.085], [0.2, -0.12, 0.075]] },
  { x: 0.69, z: 0.36, y: 0.63, r: 0.47, stem: 0.15, c: 2, rim: 1.55, homes: [[-0.16, 0.02, 0.09], [-0.04, -0.14, 0.07]] },
  { x: -0.76, z: -0.34, y: 0.92, r: 0.44, stem: 0.13, c: 2, rim: 1.6, homes: [[0.12, 0.1, 0.08], [0.1, -0.1, 0.07]] },
  { x: 0.77, z: -0.38, y: 0.95, r: 0.43, stem: 0.13, c: 1, rim: 1.6, homes: [[-0.12, 0.1, 0.085], [-0.08, -0.12, 0.07]] },
  { x: -0.34, z: -0.86, y: 1.12, r: 0.38, stem: 0.12, c: 0, rim: 1.5, homes: [[0.02, 0.12, 0.075]] },
  { x: 0.4, z: -0.88, y: 1.14, r: 0.36, stem: 0.12, c: 2, rim: 1.5, homes: [[-0.04, 0.1, 0.07]] },
  { x: -0.36, z: 0.0, y: 1.3, r: 0.36, stem: 0.12, c: 1, rim: 0, homes: [[0.06, -0.06, 0.08]] },
  { x: 0.38, z: -0.06, y: 1.44, r: 0.34, stem: 0.12, c: 0, rim: 0, homes: [[-0.02, -0.08, 0.08]] },
  { x: 0, z: -0.34, y: 1.66, r: 0.46, stem: 0.16, c: 2, rim: 0, homes: [[-0.16, -0.06, 0.09], [0.16, -0.1, 0.08]] },
];
/** Le bord d'un plateau, irrégulier comme un corail */
const edge = (i: number, t: Table, k: number, n: number) => t.r * (0.9 + H(((k % n) + n) % n, 40 + i) * 0.14);

/** Un plateau : le dessous qui s'évase depuis le pied, le bord et sa ligne de lumière, le jardin. 112 triangles, 40 de loin */
function table(f: Lean, i: number, t: Table, c: number, lod = false) {
  const n = lod ? 7 : 13, P = (k: number, m: number, y: number): V3 => { const a = (k / n) * PI * 2, r = m < 0 ? t.stem : edge(i, t, lod ? k * 2 : k, 13) * m; return [t.x + Math.sin(a) * r, y, t.z + Math.cos(a) * r]; }, under = t.y - 0.05 - t.r * 0.32;
  for (let k = 0; k < n; k++) {
    facet(f, [P(k, 1, t.y), [t.x, t.y, t.z], P(k + 1, 1, t.y)].reverse() as V3[], 0xe8dcc4);
    facet(f, [P(k, 0.97, t.y - 0.045), P(k + 1, 0.97, t.y - 0.045), P(k + 1, 1, t.y), P(k, 1, t.y)], c); if (lod && k % 2) continue;
    facet(f, [P(k, -1, under), P(k + 1, -1, under), P(k + 1, 0.97, t.y - 0.045), P(k, 0.97, t.y - 0.045)], k % 2 && !lod ? dark(c, 0.8) : dark(c, 0.88));
    if (!lod) facet(f, [P(k, 1.012, t.y - 0.03), P(k + 1, 1.012, t.y - 0.03), P(k + 1, 1.012, t.y - 0.018), P(k, 1.012, t.y - 0.018)], P5.neon, false, 'neon');
  }
  // le pied : une tour habitée, ses étages de verre perle allumés
  f.wall(t.stem, t.stem * 1.25, under + 0.01, lod ? 5 : 9, t.x, 0, t.z, dark(c, 0.94));
  const floors = Math.max(1, Math.round((under - 0.1) / 0.17)), m = lod ? 5 : 9; for (let k = 0; k < floors; k++) { const y = 0.07 + k * 0.17, R = (h: number) => t.stem * (1.25 - 0.25 * h / under) * Math.cos(PI / m) + 0.007; if (y + 0.1 > under) continue; for (let j = k % 2; j < m - (m % 2 && k % 2 === 0 ? 1 : 0); j += 2) { const a = ((j + 0.5) / m) * PI * 2, w = t.stem * (lod ? 0.36 : 0.33), W = (u: number, h: number): V3 => [t.x + Math.sin(a) * R(y + h) + Math.cos(a) * u, y + h, t.z + Math.cos(a) * R(y + h) - Math.sin(a) * u]; if (lod) { if (j < 4) facet(f, [W(-w, 0), W(w, 0), W(w, 0.1), W(-w, 0.1)], 0xffe2b0, false, true); } else facet(f, [W(0, -0.012), W(w, 0.05), W(0, 0.112), W(-w, 0.05)], (j + k) % 3 ? 0xffe2b0 : P5.pearlGlass, false, true); } }
  f.add(new THREE.CircleGeometry(t.r * 0.62, lod ? 5 : 9).rotateX(-PI / 2), t.x, t.y + 0.004, t.z, i % 2 ? 0x7fae5e : 0x6f9e56);
}

/** Un habitant au bord : le buste, la tête, les deux bras tendus vers le dîner. 22 triangles */
function guest(f: Lean, x: number, y: number, z: number, ry: number, c: number, sk: number, reach: number) {
  const g = new Lean(f.p, x, z, ry, 1, y); g.shell('bt', 0.05, 0.09, 0.034, 0, 0, 0, c); g.shell('bt', 0.034, 0.036, 0.034, 0, 0.09, 0, sk); facet(g, [[-0.019, 0.127, 0.019], [0.019, 0.127, 0.019], [0.019, 0.127, -0.019], [-0.019, 0.127, -0.019]], HAIR);
  for (const s of [-1, 1]) facet(g, [[s * 0.026 - 0.007, 0.078, 0.01], [s * 0.026 + 0.007, 0.078, 0.01], [s * 0.018 + 0.006, 0.09 + reach, 0.075], [s * 0.018 - 0.006, 0.09 + reach, 0.075]], sk);
}
/** Une maison de nacre : une coque, sa bande de lumière. 42 triangles */
function pearl(f: Lean, x: number, y: number, z: number, r: number, ry: number, c: number) {
  const g = new Lean(f.p, x, z, ry, 1, y); pod(g, 0, 0, 0, 0, [[r * 0.86, 0], [r, r * 0.55], [r * 0.62, r * 1.25], [0, r * 1.5]], c, { segs: 3 }); pod(g, 0, r * 0.42, 0, 0, [[r * 0.985 + 0.004, 0], [r * 0.985 + 0.004, r * 0.26]], 0xffe2b0, { segs: 3, glow: true });
}
/** Corail branchu. 30 triangles */
function branchy(f: Lean, x: number, y: number, z: number, s: number, c: number, seed: number) { for (let k = 0; k < 5; k++) { const a = k * 1.257 + seed, l = s * (0.7 + H(k, seed) * 0.5); f.tube([x, y, z], [x + Math.sin(a) * l * 0.5, y + l, z + Math.cos(a) * l * 0.5], s * 0.09, k % 2 ? c : dark(c, 0.88), false, 3); } }

/** La rivière et tout ce qu'elle porte, à plat autour de l'origine ; l'appelant la penche */
function dinner(f: Lean) {
  const n = 24, P = (k: number, r: number, y = 0): V3 => [Math.sin((k / n) * PI * 2) * r, y, Math.cos((k / n) * PI * 2) * r];
  for (let k = 0; k < n; k++) { facet(f, [P(k, RR - 0.07), P(k + 1, RR - 0.07), P(k + 1, RR + 0.07), P(k, RR + 0.07)].reverse() as V3[], k % 2 ? 0x58c4d8 : 0x6ad0e0, true, 'neon'); if (k % 4 === 0) facet(f, [P(k, RR + 0.03, 0.004), P(k + 1.4, RR + 0.04, 0.004), P(k + 1.4, RR + 0.052, 0.004), P(k, RR + 0.046, 0.004)].reverse() as V3[], 0xf4fafa); }
  const M = 12; for (let k = 0; k < M; k++) {
    const a = (k / M) * PI * 2, g = new Lean(f.p, Math.sin(a) * RR, Math.cos(a) * RR, a, 1, 0.004);
    if (k === 1) { // l'oncle, dans le grand plat, et sa brochette
      g.wall(0.1, 0.075, 0.03, 8, 0, 0, 0, 0xf4f0ee); g.add(new THREE.CircleGeometry(0.095, 8).rotateX(-PI / 2), 0, 0.024, 0, 0x7fae5e); g.shell('b', 0.07, 0.06, 0.06, -0.012, 0.024, 0, SKIN[1]); g.shell('b', 0.075, 0.025, 0.062, 0.03, 0.024, 0, 0xc8402a); g.shell('b', 0.04, 0.042, 0.04, -0.03, 0.084, 0, SKIN[1]); g.shell('b', 0.044, 0.014, 0.044, -0.032, 0.12, 0, HAIR); g.tube([0, 0.07, 0.03], [0.05, 0.13, 0.05], 0.008, SKIN[1], false, 3); g.tube([0.035, 0.12, 0.05], [0.09, 0.17, 0.05], 0.003, P0.bamboo, false, 3); g.add(new THREE.OctahedronGeometry(0.018), 0.07, 0.155, 0.05, 0xc87a3a);
    } else if (k === 10) { // le chat, dans la soupière
      g.wall(0.06, 0.04, 0.045, 7, 0, 0, 0, P5.shell); g.shell('b', 0.045, 0.05, 0.035, 0, 0.03, 0, 0xe0933a); g.shell('b', 0.036, 0.03, 0.03, 0, 0.078, 0.012, 0xe0933a); for (const s of [-1, 1]) g.cone(0.008, 0.016, 3, s * 0.012, 0.106, 0.012, 0xc87a2a);
    } else {
      const r = 0.055 + (k % 3) * 0.006; g.wall(r, r * 0.7, 0.018, 5, 0, 0, 0, [0xf4f0ee, 0x9a6a3a, 0xe8c0c8][k % 3]); g.add(new THREE.CircleGeometry(r * 0.95, 5).rotateX(-PI / 2), 0, 0.014, 0, [0x7fae5e, 0xf0e2c0, 0xf4f0ee][k % 3]);
      if (k % 4 === 0) { g.add(new THREE.OctahedronGeometry(0.03).scale(1.7, 0.7, 0.8), 0, 0.034, 0, 0xe07a4a); facet(g, [[-0.045, 0.034, 0], [-0.075, 0.056, 0], [-0.075, 0.014, 0]], 0xc8603a, true); } // un poisson
      else if (k % 4 === 1) { g.add(new THREE.OctahedronGeometry(0.03).scale(0.8, 1.1, 0.8), 0, 0.045, 0, 0xe8a83a); g.cone(0.02, 0.04, 4, 0, 0.07, 0, 0x5f9440); } // un ananas
      else if (k % 4 === 2) for (let j = 0; j < 3; j++) g.add(new THREE.OctahedronGeometry(0.02), Math.cos(j * 2.1) * 0.024, 0.032, Math.sin(j * 2.1) * 0.024, [0xd8404a, 0xf0c040, 0x8a5ab0][j]);
      else g.add(new THREE.OctahedronGeometry(0.036).scale(1, 0.75, 1), 0, 0.03, 0, 0xd8a86a);
    }
  }
}

/** Âge 5, le courant du dîner */
function dinnerCurrent(p: Parts, K: ModelKit, v: number, _o: ModelOpts) {
  const f = new Lean(p), S = still(K), CORAL = [[0xe88a8a, 0xe8b070, 0xb890d0], [0xf0a070, 0xe88aa0, 0x7ab8c0], [0xc890c8, 0xe89a80, 0x90b0e0]][v], WEAR = [P5.shell, 0xe8c0d0, 0x8a7ab8, 0xf0c860, 0x7ac0b8, 0xe87a5a];
  soil(f, [[0, 0.15, 1.06], [0.95, 1.12, 0.4], [-1.02, 1.12, 0.36], [0.4, -0.95, 0.5], [-0.5, -0.9, 0.5]], P0.sand, 2000 + v);
  for (const [x, z, r] of [[-0.34, 0.98, 0.13], [0.4, 0.99, 0.11], [-1.2, 0.02, 0.16], [1.2, -0.02, 0.15], [0.02, -1.24, 0.17]]) { f.add(new THREE.CircleGeometry(r * 1.16, 9).rotateX(-PI / 2), x, 0.008, z, 0xf4ecd8); f.add(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2), x, 0.012, z, 0x58b8c8); }
  // les plateaux, leurs jardins, leurs maisons
  TABLES.forEach((t, i) => {
    table(f, i, t, CORAL[t.c]);
    for (const [dx, dz, r] of t.homes) pearl(f, t.x + dx, t.y, t.z + dz, r, i, i % 2 ? P5.shell : 0xf0e4dc);
    for (let k = 0; k < 5; k++) { const a = k * 1.3 + i, r = t.r * (0.3 + H(k, i + 60) * 0.28); const h = 0.07 + H(k, i + 61) * 0.035; f.add(new THREE.ConeGeometry(0.03, h, 4, 1, true), t.x + Math.sin(a) * r, t.y + h / 2, t.z + Math.cos(a) * r, k % 2 ? 0x5f8f3e : 0x4f8a4a, false, 0, 0, a); }
    // la foule du bord : tout le monde tend les bras, et sautille quand un plat passe
    const out = Math.atan2(t.x, t.z), y0 = t.y;
    if (t.rim) {
      const n = Math.round((t.r * 0.9 * 2 * t.rim) / 0.088);
      for (let j = 0; j < 3; j++) { const draw = (q: Parts) => { const g = new Lean(q); for (let k = j; k < n; k += 3) { const a = out + ((k + 0.5) / n * 2 - 1) * t.rim, s = H(k, i + 70), r = t.r * 0.86 - (s > 0.75 ? 0.05 : 0), x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, w = Math.atan2(x, z), sk = SKIN[(k + i) % 3], c = WEAR[(k * 5 + i * 3) % WEAR.length]; guest(g, x, y0, z, (a + w) / 2, c, sk, Math.max(-0.02, Math.min(0.05, riverY(z * 1.15) - y0 - 0.06))); if (k % 5 === 2) { const h = new Lean(q, x, z, (a + w) / 2, 1, y0); h.tube([0.02, 0.09, 0.06], [0.0, 0.15, 0.17], 0.004, P0.bamboo, false, 3); facet(h, [[-0.03, 0.15, 0.16], [0.03, 0.15, 0.16], [0.024, 0.155, 0.22], [-0.024, 0.155, 0.22]], 0xf4f0ee, true); } else if (k % 5 === 4) { const h = new Lean(q, x, z, (a + w) / 2, 1, y0); h.cone(0.024, 0.02, 5, 0, 0.088, 0.085, 0x9a6a3a); } } };
        if (K.fan) K.fan(draw, [t.x, y0, t.z], [Math.cos(out), 0, -Math.sin(out)], 0.012, 0.9, i * 1.3 + j * 2.1, 0.02); else draw(p); }
    }
  });
  // ceux du haut n'atteignent pas la rivière : ils pêchent leur dîner à la ligne ; l'un a pris un chapeau
  const RODS: [number, number, number, number][] = [[7, -1.25, 0.24, 0], [7, -0.35, 0.3, 1], [8, 0.9, 0.24, 2], [9, 0.25, 0.4, 3], [9, 2.2, 0.38, 0], [9, -2.0, 0.38, 1], [8, 1.75, 0.26, 3]];
  RODS.forEach(([i, a, r, w], k) => {
    const t = TABLES[i], x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, b = Math.atan2(x, z) * 0.35 + a * 0.65, e = river(b), g = new Lean(p, x, z, b, 1, t.y); guest(f, x, t.y, z, b, WEAR[(k * 2 + 1) % 6], SKIN[k % 3], 0.0);
    const h = g.w(0, 0.095, 0.07), m: V3 = [(h[0] * 0.5 + e[0] * 0.5), h[1] + 0.17, (h[2] * 0.5 + e[2] * 0.5)], tip: V3 = [e[0] * 0.96, Math.max(h[1] + 0.13, e[1] + 0.3), e[2] * 0.96]; limb(f, h, m, 0.008, 0.006, P0.bamboo, 3); limb(f, m, tip, 0.006, 0.003, P0.bamboo, 3); f.tube(tip, [tip[0], e[1] + 0.1, tip[2]], 0.002, 0xf4f0ee, false, 3);
    if (w === 3) { f.cone(0.045, 0.035, 6, tip[0], e[1] + 0.075, tip[2], 0xe0c060); } else f.add(new THREE.OctahedronGeometry(0.02), tip[0], e[1] + 0.09, tip[2], w ? 0xe05a4a : 0xf0c040);
  });
  // tout en haut : les voiles solaires, un cocotier, et le grand coquillage qui appelle à table
  { const t = TABLES[9]; solarSail(f, t.x - 0.2, t.y, t.z - 0.24, 0.56, { ry: 0.5 }); solarSail(f, t.x + 0.24, t.y, t.z - 0.22, 0.46, { ry: -0.4 }); cocotier(f, t.x + 0.02, t.z - 0.1, 0.42, 2041, { y: t.y, crown: 0.2, lean: 0.04 }); folk(S, new Lean(p, t.x - 0.14, t.z + 0.28, 0, 1, t.y), 0, 0, -0.2, 0xf0c860, { L: [-0.03, 0.15, 0.07], R: [0.03, 0.15, 0.09] }); { const g = new Lean(p, t.x - 0.14, t.z + 0.28, -0.2, 1, t.y); g.add(new THREE.ConeGeometry(0.05, 0.13, 6, 1, true).rotateX(-PI / 2 + 0.25), 0, 0.175, 0.13, 0xf0b8a0); g.add(new THREE.CircleGeometry(0.046, 6).rotateX(-0.25), 0, 0.19, 0.192, 0xc85a6a); } }
  for (const [i, dx, dz, h, s] of [[3, 0.02, -0.14, 0.42, 2043], [6, 0.06, -0.06, 0.36, 2045]] as number[][]) cocotier(f, TABLES[i].x + dx, TABLES[i].z + dz, h, s, { y: TABLES[i].y, crown: 0.15, lean: 0.05 });
  // les anneaux de nacre qui tiennent la rivière en l'air, chacun sur son pied
  for (const a of [0.66, -0.66, 1.62, -1.62, 2.62, -2.62]) { const c = river(a); f.add(new THREE.TorusGeometry(0.125, 0.014, 3, 10).rotateY(a + PI / 2), c[0], c[1] + 0.02, c[2], P5.shell); f.add(new THREE.TorusGeometry(0.108, 0.006, 3, 7).rotateY(a + PI / 2), c[0], c[1] + 0.02, c[2], P5.neon, 'neon'); f.wall(0.01, 0.024, c[1] - 0.1, 5, c[0], 0, c[2], P5.shellD); }

  // la rivière du dîner, penchée, qui tourne
  { const q = K.turn([0, CY, 0], [0, Math.cos(TILT), Math.sin(TILT)], 0.1), t = new Parts(); dinner(new Lean(t)); for (const g of t.body) q.body.push(g.rotateX(TILT)); for (const g of t.glow) q.glow.push(g.rotateX(TILT)); }

  // devant, à droite : la cuisine qui remplit la rivière. Le four de pierres chaudes, la pile de plats prêts, le cuisinier sur son tabouret
  { const g = f.sub(0.98, 1.2, -0.3); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; stone(g, -0.26 + Math.sin(a) * 0.12, 0, Math.cos(a) * 0.1, 0.034, k % 2 ? P0.basaltL : P0.basalt, 2060 + k); } g.add(new THREE.CircleGeometry(0.1, 8).rotateX(-PI / 2), -0.26, 0.02, 0, 0xff8a3a, true); g.add(new THREE.OctahedronGeometry(0.05).scale(1.5, 0.6, 0.8), -0.26, 0.05, 0, 0xc87a3a); smokeAt(K, g, -0.26, 0.08, 0, 1);
    g.shell('b', 0.32, 0.1, 0.12, 0.12, 0, 0.1, P5.shell); facet(g, [[-0.04, 0.05, 0.161], [0.28, 0.05, 0.161], [0.28, 0.062, 0.161], [-0.04, 0.062, 0.161]], P5.neon, false, 'neon'); for (let k = 0; k < 3; k++) { half(g, 0.02 + k * 0.09, 0.105, 0.1, 1.4); g.add(new THREE.OctahedronGeometry(0.022), 0.02 + k * 0.09, 0.14, 0.1, [0xd8404a, 0xf0c040, 0x7fae5e][k]); }
    g.cyl(0.05, 0.06, 0.12, 6, 0.06, 0, -0.07, P1.coral); const c = folk(K, new Lean(p, g.X(0.06, -0.07), g.Z(0.06, -0.07), PI - 0.3, 1, 0.12), 0, 0, 0, P5.shell, { L: [-0.045, 0.23, 0.05], R: [0.045, 0.23, 0.05], work: { s: 1, amp: 0.15, freq: 1.2 } }); c.wall(0.07, 0.05, 0.016, 7, 0, 0.235, 0.055, 0xf4f0ee); c.add(new THREE.OctahedronGeometry(0.035).scale(1.6, 0.7, 0.8), 0, 0.262, 0.055, 0xe07a4a); c.wall(0.028, 0.024, 0.05, 6, 0, 0.19, 0, 0xffffff);
    folk(K, g, -0.12, 0.13, PI + 0.5, 0xf0c860, { long: true, L: [-0.03, 0.09, 0.06], R: [0.03, 0.12, 0.07], work: { s: 1, amp: 0.4, freq: 2 } }); basket(g, 0.32, 0, -0.04, 0.045, 0xe8a83a); }
  // devant, à gauche : la vaisselle de tout le monde. La pile est haute comme un corail ; le laveur commence par le bas
  { const g = f.sub(-1.06, 1.18, 0.35); const bowl = (x: number, y: number, z: number, k: number) => { const c = [0xf4f0ee, 0x9a6a3a, 0xe8c0c8, 0xf4f0ee, 0x8ac0c8][k % 5]; g.wall(0.06, 0.044, 0.044, 6, x, y, z, c); g.add(new THREE.CircleGeometry(0.06, 6).rotateX(-PI / 2), x, y + 0.044, z, dark(c, 0.85)); };
    for (let k = 0; k < 16; k++) bowl(Math.sin(k * 0.55) * 0.02 + k * k * 0.0002, k * 0.046, 0, k); for (let k = 0; k < 5; k++) bowl(-0.17 + (k % 2) * 0.012, k * 0.046, -0.06, k + 1); g.wall(0.1, 0.08, 0.06, 8, 0.12, 0, 0.14, P5.shellD); g.add(new THREE.CircleGeometry(0.095, 8).rotateX(-PI / 2), 0.12, 0.05, 0.14, 0xe8f4fa); for (let k = 0; k < 5; k++) g.add(new THREE.OctahedronGeometry(0.018 + H(k, 90) * 0.012), 0.12 + (H(k, 91) - 0.5) * 0.14, 0.066, 0.14 + (H(k, 92) - 0.5) * 0.12, 0xffffff);
    folk(K, g, -0.03, 0.17, PI - 0.5, 0x7ac0b8, { L: [-0.035, 0.09, 0.05], R: [0.05, 0.17, 0.0], look: { amp: 0.2, freq: 0.6 } }); }
  // sous la rivière : on sort avec un parapluie ; deux cochons et le chien attendent, le nez en l'air ; la grand-mère a déjà fini
  { const g = folk(K, f, 0.1, 1.3, 0.2, 0xe87a5a, { step: 0.05, R: [0.03, 0.14, 0.04], L: [-0.05, 0.09, 0.0] }); g.tube([0.03, 0.12, 0.04], [0.02, 0.29, 0.02], 0.004, P5.shellD, false, 3); g.cone(0.11, 0.06, 8, 0.02, 0.27, 0.02, P5.neon); }
  pig(f, -0.52, 0, 1.26, -2.2, 0x4a3c36, 1.15); pig(f, 0.5, 0, 1.24, 1.9, 0xc89080, 1.0); sitDog(f, -0.22, 1.2, 2.8); hen(f, 1.32, 0.72, 1.0);
  { const t = TABLES[0]; elder(S, new Lean(p, t.x + 0.02, t.z + 0.12, 0.1, 1, t.y), 0, 0, 0, 0xf4f0e4, { sit: true, y: 0.02, L: [-0.03, 0.05, 0.04], R: [0.03, 0.05, 0.04] }); for (let k = 0; k < 4; k++) f.wall(0.03, 0.018, 0.016, 6, t.x + 0.1, t.y + k * 0.016, t.z + 0.12, k % 2 ? 0x9a6a3a : 0xf4f0ee); }
  // l'allée, la porte du premier corail, les lampes, les coraux et les plantes au pied
  for (let k = 0; k < 7; k++) f.add(new THREE.CircleGeometry(0.055 + H(k, 95) * 0.02, 6, H(k, 96) * 3).rotateX(-PI / 2), (H(k, 97) - 0.5) * 0.1, 0.01, 0.98 + k * 0.075, k % 2 ? P5.shell : P5.shellD);
  f.shell('b', 0.15, 0.17, 0.03, 0, 0, 0.9, P5.shell); facet(f, [[-0.05, 0.004, 0.917], [0.05, 0.004, 0.917], [0.05, 0.14, 0.917], [-0.05, 0.14, 0.917]], 0xffe2b0, false, true); for (const s of [-1, 1]) lamp5(f, s * 0.24, 1.42, 0.24);
  [[-0.5, 0.86, 0.14], [0.36, 0.72, 0.12], [-1.26, -0.5, 0.16], [1.28, -0.5, 0.15], [-0.86, -1.16, 0.15], [0.9, -1.12, 0.16], [1.3, 0.3, 0.12], [-1.3, 0.44, 0.13]].forEach(([x, z, s], k) => branchy(f, x, 0, z, s, CORAL[k % 3], k * 1.7));
  for (const [x, z, s] of [[-1.38, -1.3, 0.12], [1.36, -1.32, 0.12], [1.4, 1.38, 0.09], [-1.4, 0.86, 0.09]]) fern(f, x, z, s, Math.round(x * 30)); gourd(f, 1.36, 0, 1.08, 1.2); kid(K, f, -0.72, 1.36, 2.6, 0xe8c0d0, { L: [-0.045, 0.2, 0.03], R: [0.045, 0.2, 0.03], step: 0.04 });

  if (!K.far) return;
  const q = new Lean(K.far());
  TABLES.forEach((t, i) => { table(q, i, t, CORAL[t.c], true); const out = Math.atan2(t.x, t.z); if (t.rim) for (let k = 0; k < 6; k++) { const a = out + (k / 5 * 2 - 1) * t.rim * 0.88; q.wall(0.03, 0.036, 0.13, 3, t.x + Math.sin(a) * t.r * 0.84, t.y, t.z + Math.cos(a) * t.r * 0.84, WEAR[(k * 5 + i) % 6]); } const [dx, dz, r] = t.homes[0]; q.add(new THREE.ConeGeometry(r, r * 1.5, 5, 1, true), t.x + dx, t.y + r * 0.75, t.z + dz, P5.shell); });
  { const t = TABLES[9]; solarSail(q, t.x - 0.2, t.y, t.z - 0.24, 0.56, { ry: 0.5, far: true }); solarSail(q, t.x + 0.24, t.y, t.z - 0.22, 0.46, { ry: -0.4, far: true }); }
  q.wall(0.055, 0.04, 0.7, 4, -1.06, 0, 1.18, 0xf4f0ee); q.shell('b', 0.32, 0.1, 0.12, 1.05, 0, 1.28, P5.shell); q.add(new THREE.CircleGeometry(1.0, 9).rotateX(-PI / 2), 0, 0.006, 0.1, P0.sand);
}

export const MODELS: MahinaMaquettes = { arcology: { size: 3, ages: { 5: dinnerCurrent } } };
