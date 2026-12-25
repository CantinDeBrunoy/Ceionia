import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts, Glow } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, dog, neonWord } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { sector } from '../../../senate';
import { discWater } from '../../../buildingWater';
import { TEAM_BANNER, TEAM_FLAG } from '../../../teamPaint';
import { tilted } from '../../../stable';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, clawSail, cocoLamp, cocotier, coconutCrab, facet, fern, frond, gourd, hen, hullRoof, lash, log, nuts, paepae, palmRoof, pig, smokeAt, soil, solarSail, soup, starRing, stone, tapaBand, torch, up, vaa } from '../pieces';
import { Leaves } from './farm';
import { gableRoof, lick, stakes } from './fire';
import { sitDog } from './temple';
import { gasLamp, kid, lamp4, lamp5, nut, rope, still } from './frontForge';

/**
 * La place du village des Mahina (3 × 3) façon maquette, à chaque âge, de -1,5 à 1,5 (âges 4 et 5 : lot 12d, 24 déc. 2026 ;
 * âges 0 à 3 : lot 13g, 25 déc. 2026).
 * - Âge 0, la fumée choisit toujours le même : le premier soir, la grande pirogue est tirée au sec et tout le village est au
 *   chaud autour du feu. La fumée, elle, court après l'oncle : cinq sièges déjà essayés, le sixième sous le bras.
 * - Âge 1, le grand oiseau : vu d'en haut, la troupe est une frégate, ses plumes de tapa au bout des bras, un tambour rouge
 *   pour gorge. Les petits font le poussin. Une vraie frégate, sur son poteau, est tombée amoureuse.
 * - Âge 2, où a-t-on enterré le repas ? Personne n'a marqué le four : la cour est pleine de trous, les invités attendent devant
 *   leur feuille vide, et la grand-mère trouve sa natte bien chaude.
 * - Âge 3, on a vendu le toit : le marché couvert a tout vendu, même ses tôles et ses dalles. Les clients s'en vont en file, un
 *   morceau de marché sur la tête ; tout porte une étiquette, même le chien.
 * - Âge 4, la plus grande natte du monde : les tisseuses, sous le pavillon aux côtes de bois lamellé, ne se sont pas arrêtées. La
 *   natte a recouvert la place, la statue, le banc et ceux qui y étaient assis, la voiture (phares allumés dessous) ; une bosse
 *   s'y promène, on la poursuit au balai. On a laissé ses savates au bord, et l'homme des records n'a plus assez de mètre.
 * - Âge 5, l'anémone qui donne la parole : une anémone de mer géante tend ses micros, et tout le monde parle en même temps. Un
 *   grand sablier compte : qui parle trop longtemps est avalé (il n'en dépasse que les jambes, et il parle encore). Les gradins
 *   du fond se bouchent les oreilles.
 * Restent libres : le feu de l'âge 0 au milieu exact (la fête l'avive), l'anneau de 0,86 à 1,06 où l'on danse les jours de fête (`festivities.ts`), les places des trophées
 * (`MAHINA_SLOTS`, `SLOTS` de trophies.ts : rien de plus haut que 0,3) et du bâton du fondateur (`STAFF_SLOTS`). Les Septi en font
 * leur marché (`septiKin`), sous 7 500 triangles (`villeSepti.test.ts`)
 */
const PI = Math.PI;
/** Point de l'angle `a` (0 vers +z, compté vers +x) au rayon `r` */
const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

// ---------- Âge 0 : la fumée choisit toujours le même ----------

/** La fumée : de grosses bouffées en chapelet le long de P ([x, y, z, rayon]), roussies par le feu à leur pied, blanches ensuite. 20 triangles par bouffée, 80 pour une grosse sur deux */
function puffs(f: Lean, P: [number, number, number, number][], n: number, seed: number, hot = true) {
  const V = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), q = V.getPoint(t), i = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), u = t * (P.length - 1) - i, r = (P[i][3] * (1 - u) + P[i + 1][3] * u) * (0.88 + H(k, seed) * 0.3);
    f.add(new THREE.IcosahedronGeometry(r, r > 0.1 && k % 2 ? 1 : 0).scale(1.08, 0.92, 1.08), q.x + (H(k, seed + 1) - 0.5) * r * 0.7, q.y + (H(k, seed + 2) - 0.5) * r * 0.5, q.z + (H(k, seed + 3) - 0.5) * r * 0.7, hot && k < 2 ? 0xf0a868 : hot && k < 4 ? 0xe0c8b0 : [0xf4f0e8, 0xe6e1d8, 0xeeeae2][k % 3], hot && k < 2, H(k, seed + 4) * 3, H(k, seed + 5) * 3, H(k, seed + 6) * 6);
  }
}
/** Rondin qui sert de siège, couché en travers du rayon. 28 triangles */
const seatLog = (f: Lean, a: number, r: number, w = 0.13) => { const g = f.sub(...at(a, r), a); log(g, [-w / 2, 0.02, 0], [w / 2, 0.02, 0], 0.021); };

function firstNight(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), SAND = [0xe2d3ae, 0xdccaa4, 0xe6d9ba][v], SAIL = [0xdcc79a, 0xe6d4b0, 0xd2b88a][v], INK = [P0.tapaBrown, P1.nightBlue, 0x8a4a2a][v], HULL = [0x8a5f3e, 0x7a5238, 0x946a44][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v];
  // le sable du rivage, plus sombre autour du feu, là où tout le monde s'assoit
  soil(f, [[0, 0, 0.98], [-0.72, -0.98, 0.5], [0.5, -1.0, 0.5], [-0.98, 0.62, 0.42], [0.95, 0.72, 0.4], [0.05, 1.12, 0.36], [1.1, -0.35, 0.32], [-1.16, -0.2, 0.28]], SAND, 1100); f.add(new THREE.CircleGeometry(0.62, 15).rotateX(-PI / 2), 0, 0.0005, 0, dark(SAND, 0.92)); f.add(new THREE.CircleGeometry(0.29, 12).rotateX(-PI / 2), 0, 0.003, 0, dark(SAND, 0.74));

  // le feu : ses pierres, ses bûches en faisceau, sa braise et ses flammes (la fête l'avive : il reste au milieu exact)
  for (let k = 0; k < 11; k++) { const [x, z] = at((k / 11) * PI * 2, 0.185); stone(f, x, 0, z, 0.036, k % 2 ? P0.basalt : P0.basaltL, k + 3); }
  f.add(new THREE.CircleGeometry(0.155, 10).rotateX(-PI / 2), 0, 0.006, 0, 0xd8542a, true); for (let k = 0; k < 7; k++) { const [x, z] = at(k * 0.9, 0.135); limb(f, [x, 0.01, z], [x * -0.1, 0.17, z * -0.1], 0.018, 0.013, k % 2 ? P0.postD : 0x3a2c22, 5); }
  lick(f, [[0, 0.02, 0, 0.075], [0.012, 0.11, 0.004, 0.088], [-0.014, 0.22, 0.006, 0.06], [0.012, 0.33, 0, 0.032], [0.03, 0.43, -0.004, 0.003]]);
  for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.5, h = [0.25, 0.17, 0.28, 0.2, 0.15][k], q = (r: number, y: number, w: number): [number, number, number, number] => { const [x, z] = at(a + (k % 2 ? 0.5 : -0.5) * y, r); return [x, 0.015 + y, z, w]; }; lick(f, [q(0.085, 0, 0.034), q(0.1, h * 0.35, 0.036), q(0.075, h * 0.7, 0.02), q(0.088, h, 0.002)], 1 + (k % 2), 5); }

  for (const [a, c] of [[0.3, 0xa8b4b8], [0.55, 0xc88a5a], [5.9, 0xa8b4b8]]) { const [x, z] = at(a, 0.26), [u, w] = at(a, 0.17); f.tube([x, 0, z], [u, 0.13, w], 0.004, P0.bamboo, false, 3); f.add(new THREE.OctahedronGeometry(0.026).scale(0.55, 1.35, 0.8), (x + u * 3) / 4, 0.105, (z + w * 3) / 4, c); } for (const [a, r0] of [[1.7, 0.255], [2.0, 0.262]]) { const [x, z] = at(a, r0); f.add(new THREE.OctahedronGeometry(0.03), x, 0.024, z, 0x6a7a3a); }
  // tout le monde autour, bien au chaud, sur ses rondins ; il reste cinq sièges vides : ceux que l'oncle a déjà essayés
  const R = 0.475, WAY = -0.98; type Q = [number, number, V3?, V3?, boolean?, number?];
  const SIT: Q[] = [[0.1, 1, [-0.03, 0.09, 0.07], [0.03, 0.1, 0.07]], [0.72, 3, [-0.05, 0.12, 0.05], [0.02, 0.155, 0.05], true], [1.34, 0, undefined, [0.07, 0.17, 0.06]], [1.96, 5, [-0.03, 0.1, 0.07], [0.03, 0.09, 0.07]], [2.5, 2, undefined, undefined, true, 0xd8d2c8], [3.06, 4, [-0.06, 0.18, 0.02], [0.06, 0.18, 0.02]], [3.62, 1, [-0.02, 0.11, 0.06], [0.03, 0.1, 0.07], true]];
  for (const [a, c, L, Rr, long, hair] of SIT) { seatLog(f, a, R); folk(K, f, ...at(a, R - 0.005), a + PI, cloth(0, c + v), { sit: true, y: 0.042, L, R: Rr, long, hair, look: c % 2 ? undefined : { amp: 0.32, freq: 0.6, phase: c } }); }
  for (const a of [0.42, 1.65, 2.8]) seatLog(f, a, 0.66, 0.11); for (const a of [-0.22, 4.12]) seatLog(f, a, R, 0.12);
  // l'aïeule raconte, un petit dort contre elle ; celui qui montre l'oncle du doigt ; la gamine à la palme, dont on se demande si elle y est pour quelque chose
  kid(K, f, ...at(2.76, R + 0.0), 2.76 + PI, cloth(0, 3), { sit: true, y: 0.055, L: [-0.03, 0.08, 0.08], R: [0.03, 0.08, 0.08] }); kid(K, f, ...at(1.02, R + 0.01), 1.02 + PI, cloth(0, 2), { sit: true, y: 0.055, R: [0.06, 0.22, 0.05] });
  { const a = 2.18, g = kid(K, f, ...at(a, 0.3), a + PI, cloth(0, 5), { L: [-0.02, 0.15, 0.09], R: [0.03, 0.14, 0.09], work: { s: 1, amp: 0.45, freq: 2.2, tool: (h, q) => { h.tube([q[0], q[1] - 0.03, q[2]], [q[0], q[1] + 0.06, q[2] + 0.02], 0.005, P0.bamboo, false, 3); facet(h, [[q[0], q[1] + 0.05, q[2] + 0.02], [q[0] + 0.075, q[1] + 0.13, q[2] + 0.03], [q[0], q[1] + 0.21, q[2] + 0.05], [q[0] - 0.075, q[1] + 0.13, q[2] + 0.03]], leaf, true); } } }); void g; }
  // les pas de l'oncle : tout le tour du feu, d'un siège à l'autre
  for (let k = 0; k < 34; k++) { const a = 5.0 - k * 0.133, g = f.sub(...at(a, 0.725 + (k % 2 ? 0.022 : -0.022)), a - PI / 2); g.plate(0.016, 0.0015, 0.032, 0, 0.0035, 0, dark(SAND, 0.68)); }

  // l'oncle, son siège sous le bras, et la fumée au-dessus des têtes, qui ne lâche que lui : tout tourne ensemble autour du feu
  { const pv = f.w(0, 0, 0), T = f.on(K.sway(pv, [0, 1, 0], 0.42, 0.55), pv), g = T.sub(0, 0, WAY); // vers +z de g : l'oncle
    const k0 = still(K), h = folk(k0, g, 0.0, 0.76, PI / 2 + 0.5, cloth(0, 4), { step: 0.045, L: [-0.03, 0.205, 0.045], R: [0.062, 0.115, 0.015], beard: [0x3a302a, 0.022] }); log(h, [0.07, 0.105, -0.08], [0.07, 0.105, 0.08], 0.023);
    puffs(g, [[0.01, 0.42, -0.02, 0.045], [-0.05, 0.55, -0.1, 0.07], [-0.03, 0.72, -0.09, 0.095], [0.03, 0.87, 0.1, 0.115], [0.02, 0.89, 0.36, 0.12], [-0.03, 0.75, 0.6, 0.108], [0.02, 0.52, 0.7, 0.084], [0.08, 0.36, 0.72, 0.06], [0.085, 0.245, 0.76, 0.036]], 25, 7);
    puffs(g, [[0.09, 0.2, 0.79, 0.03], [0.0, 0.175, 0.86, 0.026], [-0.08, 0.2, 0.8, 0.022]], 4, 19, false); }

  // la grande pirogue double, tirée au sec derrière : ses deux coques, son pont, sa cabane, sa voile encore dressée
  { const g = f.sub(0.02, -1.27, 0.03), L = 2.3; for (const s of [-1, 1]) { canoeHull(g, 0, 0.03, s * 0.115, L, 0.062, 0.12, s < 0 ? dark(HULL, 0.88) : HULL, { inside: 0x3a2c22, sheer: 0.13 }); for (const u of [-1, 1]) { facet(g, [[u * L * 0.5, 0.27, s * 0.115], [u * (L * 0.5 + 0.05), 0.35, s * 0.115], [u * (L * 0.5 - 0.03), 0.3, s * 0.115]], INK, true); } for (let k = 0; k < 11; k++) { const x = -0.72 + k * 0.144; facet(g, [[x - 0.05, 0.142, s * 0.115 + 0.0615], [x + 0.05, 0.142, s * 0.115 + 0.0615], [x, 0.098, s * 0.115 + 0.056]], P0.tapa); } }
    for (const x of [-0.9, -0.5, -0.1, 0.3, 0.7]) g.tube([x, 0.16, -0.2], [x, 0.16, 0.2], 0.0085, P0.postD, false, 4); g.shell('bf', 1.32, 0.012, 0.21, -0.1, 0.165, 0, P0.bamboo); for (let k = 0; k < 9; k++) g.plate(0.005, 0.002, 0.21, -0.68 + k * 0.145, 0.1775, 0, dark(P0.bamboo, 0.72));
    for (const x of [-0.5, 0.3]) for (const s of [-1, 1]) lash(g, [x, 0.16, s * 0.115 - 0.05], [x, 0.16, s * 0.115 + 0.05], 0.5, 0.012, [P0.sennit]); for (const x of [-0.98, 1.0]) for (const s of [-1, 1]) { log(g, [x - 0.02, 0.02, s * 0.115 - 0.12], [x + 0.02, 0.02, s * 0.115 + 0.12], 0.024); }
    palmRoof(g, -0.42, 0.275, 0, 0.2, 0.135, 0.13, { segs: 3, rows: 2, ridge: false }); for (const x of [-0.6, -0.24]) for (const s of [-1, 1]) g.tube([x, 0.17, s * 0.075], [x, 0.29, s * 0.075], 0.007, P0.post, false, 4);
    g.wall(0.012, 0.018, 1.0, 6, 0.12, 0.17, 0, P0.post); clawSail(g, 0.13, 0.27, 0.02, 0.94, { ry: 0.12, c: SAIL, c2: dark(SAIL, 0.93), open: 0.72 });
    // sur la voile, le soleil et la houle, peints ; les haubans
    { const q = up(g.sub(0.13, 0.02, 0.12), 0.27); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, c0 = [0.24, 0.56, 0.082] as V3, r0 = 0.05, r1 = 0.098; facet(q, [[c0[0] + Math.cos(a - 0.3) * r0, c0[1] + Math.sin(a - 0.3) * r0, c0[2]], [c0[0] + Math.cos(a + 0.3) * r0, c0[1] + Math.sin(a + 0.3) * r0, c0[2]], [c0[0] + Math.cos(a) * r1, c0[1] + Math.sin(a) * r1, c0[2]]], INK, true); } q.add(new THREE.CircleGeometry(0.036, 8), 0.24, 0.56, 0.084, INK);
      for (let j = 0; j < 2; j++) for (let k = 0; k < 5 - j; k++) { const x = 0.03 + j * 0.02 + k * 0.05, y = 0.3 - j * 0.06; facet(q, [[x, y, 0.075], [x + 0.05, y, 0.075], [x + 0.025, y + 0.034, 0.075]], j ? P0.tapaBlack : INK, true); } }
    for (const [x, s] of [[-0.62, 1], [-0.62, -1], [0.86, 1]]) rope(g, [0.12, 1.1, 0], [x, 0.17, s * 0.13], 0, 0.003);
    // la grand-mère est restée à bord, au cas où, sa poule sur les genoux ; le pilote range sa pagaie ; les lampes
    folk(K, g, 0.42, 0.02, 0.15, cloth(0, 2), { sit: true, y: 0.18, long: true, hair: 0xd8d2c8, L: [-0.02, 0.215, 0.06], R: [0.02, 0.215, 0.06] }); hen(up(g, 0.2), 0.425, 0.075, 0.9, 0xa8603a); for (const x of [-0.64, 0.62]) { g.tube([x, 0.17, 0.09], [x, 0.33, 0.09], 0.006, P0.bamboo, false, 4); f.add(new THREE.OctahedronGeometry(0.022), ...((): V3 => { const w = g.w(x, 0.345, 0.09); return [w[0], w[1], w[2]]; })(), 0xffc870, true); } }

  // on décharge, chacun ce qu'il a apporté de l'autre île : le petit arbre à pain, le cochon, la pierre du marae ; l'oncle Tane, lui, une noix de coco
  { const g = folk(K, f, -1.06, -0.86, 0.5, cloth(0, 1), { L: [-0.03, 0.12, 0.06], R: [0.03, 0.12, 0.06], step: 0.04 }); g.wall(0.03, 0.022, 0.035, 6, 0, 0.1, 0.07, P1.mat); g.tube([0, 0.13, 0.07], [0.005, 0.24, 0.07], 0.005, P0.postD, false, 4); fern(up(g, 0.2), 0, 0.07, 0.065, 1105, 0x4f8a3e); }
  { const g = folk(K, f, -1.32, -0.62, 0.9, cloth(0, 4), { L: [-0.055, 0.215, 0.0], R: [0.055, 0.215, 0.0], step: 0.04 }); pig(g, 0, 0.19, 0, PI / 2, 0xc89a84, 1.15); }
  { const g = folk(K, f, 0.86, -0.93, -0.5, cloth(0, 0), { L: [-0.05, 0.13, 0.06], R: [0.05, 0.13, 0.06] }); for (const [x, y, z] of [[0, 0.115, 0.07]]) g.add(new THREE.OctahedronGeometry(0.026), x, y + 0.02, z, 0x6a4a2a); }

  // les coins : le séchoir à poissons, la petite pirogue des enfants, les noix, le four de terre qui fume, le crabe qui emporte une savate
  { const g = f.sub(1.16, 1.06, 0.5); for (const s of [-1, 1]) { g.tube([s * 0.19, 0, -0.03], [s * 0.18, 0.25, 0], 0.008, P0.bamboo, false, 4); g.tube([s * 0.19, 0, 0.06], [s * 0.18, 0.25, 0], 0.008, P0.bamboo, false, 4); } for (const y of [0.24, 0.15]) g.tube([-0.21, y, 0], [0.21, y, 0], 0.005, P0.bamboo, false, 3); for (let k = 0; k < 9; k++) { const x = -0.16 + (k % 5) * 0.08, y = k < 5 ? 0.232 : 0.142, c = [0xb8c0c4, 0xd8a878, 0x9aa8b0][k % 3]; facet(g, [[x, y, 0.006], [x - 0.016, y - 0.026, 0.006], [x, y - 0.056, 0.006], [x + 0.016, y - 0.026, 0.006]], c, true); facet(g, [[x, y - 0.05, 0.006], [x - 0.014, y - 0.075, 0.006], [x + 0.014, y - 0.075, 0.006]], c, true); } }
  vaa(f, -1.16, 0.0, 1.14, 0.44, { ry: 0.75, c: 0x9a6a44 }); kid(K, f, -1.12, 0.92, 2.4, cloth(0, 0), { step: 0.03, L: [-0.05, 0.12, 0.05] }); kid(K, f, -1.3, 1.26, 1.2, cloth(0, 5), { sit: true, y: 0.02, R: [0.05, 0.16, 0.05] });
  { const x = 1.22, z = 0.44; f.wall(0.075, 0.12, 0.035, 9, x, 0, z, 0x9a8260); f.add(new THREE.CircleGeometry(0.075, 9).rotateX(-PI / 2), x, 0.035, z, 0x4a3a2c); for (let k = 0; k < 4; k++) frond(f, x, 0.036 + k * 0.004, z, 0.17, k * 0.8, k % 2 ? leaf : dark(leaf, 0.85)); smokeAt(K, f, x, 0.07, z, 1); folk(K, f, x + 0.02, z - 0.17, 0.1, cloth(0, 3), { L: [-0.03, 0.09, 0.07], R: [0.03, 0.1, 0.07], long: true }); }
  nuts(f, -1.3, 0.3, 9, 5); nuts(f, 0.5, 1.32, 7, 2); coconutCrab(f, 0.66, 1.2, 0.6); gourd(f, 1.38, 0.32, 0, 1.2); gourd(f, 1.42, 0.38, 0, 0.9, 0x9a6a34); basket(f, -1.36, 0, -0.32, 0.045, 0xc88a4a); dog(f, 0.6, 0.18, -PI / 2 - 0.3, 0xc8a070);
  for (const [x, z, h] of [[-0.55, 1.3, 0.3], [0.86, 1.24, 0.3], [1.36, -0.98, 0.3]]) torch(f, x, 0, z, h);
  for (const [x, z, h, s] of [[-1.38, -1.0, 0.92, 1], [1.38, -1.32, 1.0, 2], [1.42, 0.0, 0.72, 3], [-1.4, 0.66, 0.8, 4]]) cocotier(f, x, z, h, 1100 + s, { lean: 0.08, ry: Math.atan2(z, -x) + 0.3, leaf }); for (const [x, z, s] of [[-1.4, -1.36, 0.1], [1.36, 1.36, 0.1], [0.1, 1.42, 0.07], [-1.42, 0.06, 0.08], [1.42, -0.42, 0.08], [-0.78, 1.4, 0.08]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[-0.72, -0.95, 0.46], [0.5, -0.95, 0.46], [-0.92, 0.62, 0.42], [0.9, 0.7, 0.4]], SAND, 1100); q.add(new THREE.CircleGeometry(0.9, 11).rotateX(-PI / 2), 0, 0.001, 0, SAND); q.add(new THREE.CircleGeometry(0.26, 8).rotateX(-PI / 2), 0, 0.004, 0, dark(SAND, 0.7)); q.wall(0, 0.13, 0.42, 5, 0, 0.0, 0, 0xffa03a, true); for (const a of [0.8, 2.9, 5]) q.wall(0, 0.05, 0.22, 4, ...((): V3 => { const [x, z] = at(a, 0.09); return [x, 0.01, z]; })(), 0xe0602a, true);
  for (const [a, c] of SIT) { const g = q.sub(...at(a, R), a); g.shell('b', 0.055, 0.15, 0.05, 0, 0.02, 0, cloth(0, c + v)); }
  { const g = q.sub(0.02, -1.27, 0.03); for (const s of [-1, 1]) canoeHull(g, 0, 0.03, s * 0.115, 2.3, 0.062, 0.12, HULL, { far: true, sheer: 0.13 }); g.plate(1.32, 0.004, 0.21, -0.1, 0.177, 0, P0.bamboo); palmRoof(g, -0.42, 0.275, 0, 0.2, 0.135, 0.13, { far: true }); clawSail(g, 0.13, 0.27, 0.02, 0.94, { ry: 0.12, c: SAIL, c2: dark(SAIL, 0.93), open: 0.72, far: true }); g.add(new THREE.CircleGeometry(0.075, 6), 0.4, 0.83, 0.075, INK); g.wall(0.012, 0.016, 1.0, 3, 0.12, 0.17, 0, P0.post); }
  { const g = q.sub(1.16, 1.06, 0.5); g.plate(0.38, 0.18, 0.004, 0, 0.06, 0, 0xb0b0a8); } for (const [x, z, c] of [[-1.06, -0.86, 1], [-1.3, -0.62, 4], [0.86, -0.93, 0], [1.24, 0.27, 3]]) q.shell('b', 0.055, 0.18, 0.045, x, 0, z, cloth(0, c)); canoeHull(q, -1.12, 0, 1.1, 0.44, 0.033, 0.053, 0x9a6a44, { ry: 0.75, far: true });
  for (const [x, z, h, s] of [[-1.3, -1.0, 0.92, 1], [1.3, -1.28, 1.0, 2], [1.3, 0.0, 0.72, 3], [-1.3, 0.66, 0.8, 4]]) cocotier(q, x, z, h, 1100 + s, { lean: 0.04, ry: Math.atan2(z, -x), leaf, far: true, crown: 0.17 });
}

// ---------- Âge 1 : le grand oiseau ----------

/** Une frégate, la vraie, tournée vers +z : les ailes ouvertes en M, la queue en fourche, la gorge gonflée comme un ballon. 40 triangles */
function frigate(f: Lean, x: number, y: number, z: number, ry: number, s = 1, puff = true) {
  const g = up(f, y).sub(x, z, ry, s), B = 0x2a2a30; g.add(new THREE.OctahedronGeometry(0.035).scale(0.75, 0.8, 1.7), 0, 0, 0, B); g.ball(0.018, 0, 0.03, 0.055, B); g.add(new THREE.ConeGeometry(0.007, 0.06, 3).rotateX(PI / 2), 0, 0.028, 0.098, 0xd8cdb8);
  for (const q of [-1, 1]) { facet(g, [[q * 0.015, 0.01, 0.03], [q * 0.1, 0.05, 0.055], [q * 0.09, 0.04, 0.005], [q * 0.015, 0.01, -0.02]], B, true); facet(g, [[q * 0.1, 0.05, 0.055], [q * 0.22, 0.03, -0.045], [q * 0.09, 0.04, 0.005]], 0x3a3a42, true); facet(g, [[0, 0.0, -0.045], [q * 0.012, 0, -0.045], [q * 0.035, -0.01, -0.13]], B, true); }
  if (puff) g.add(new THREE.IcosahedronGeometry(0.03, 0), 0, 0.002, 0.066, 0xb8402e);
}
/** Les meneurs de plumes d'une aile : où chacun se tient, et le bout de sa plume (repère de l'oiseau, l'aile droite, la tête vers +z) */
const PLUMES: [number, number, number, number][] = [[0.13, 0.17, 0.135, -0.2], [0.21, 0.235, 0.235, -0.19], [0.29, 0.28, 0.345, -0.16], [0.37, 0.305, 0.465, -0.14], [0.45, 0.3, 0.59, -0.14], [0.53, 0.265, 0.705, -0.17], [0.6, 0.2, 0.79, -0.24]];
/** Une longue plume de tapa, de la main au bout : le plat noir, la barre crème, la pointe. 12 triangles, 2 de loin */
function plume(f: Lean, [x0, z0, x1, z1]: number[], s: number, w: number, c: number, tip: number, far = false) {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, P = (t: number, v: number): V3 => [s * (x0 + ux * L * t - uz * v * w), 0.262 + Math.sin(t * 2.4) * 0.035 + t * 0.115 - Math.abs(v) * 0.004, z0 + uz * L * t + ux * v * w];
  if (far) { facet(f, [P(0, -0.7), P(0, 0.7), P(0.8, 1), P(1, 0), P(0.8, -1)], c, true); return; }
  facet(f, [P(0, -0.35), P(0, 0.35), P(0.3, 0.95), P(0.3, -0.95)], c, true); facet(f, [P(0.3, -0.95), P(0.3, 0.95), P(0.68, 1), P(0.68, -1)], dark(c, 1.25), true); facet(f, [P(0.68, -1), P(0.68, 1), P(0.78, 0.95), P(0.78, -0.95)], tip, true); facet(f, [P(0.78, -0.95), P(0.78, 0.95), P(1, 0)], c, true);
}
/** Le dos de l'oiseau : une grande étoffe en toit, de la nuque à la queue, ses chevrons. 40 triangles */
function birdBack(f: Lean, c: number, ink: number, far = false) {
  const S: [number, number, number, number][] = [[0.34, 0.03, 0.31, 0.28], [0.2, 0.12, 0.315, 0.225], [-0.02, 0.13, 0.325, 0.225], [-0.2, 0.09, 0.32, 0.24], [-0.32, 0.035, 0.3, 0.27]];
  for (let i = 0; i + 1 < S.length; i += far ? 2 : 1) { const [z0, w0, h0, e0] = S[i], [z1, w1, h1, e1] = S[Math.min(S.length - 1, i + (far ? 2 : 1))]; for (const s of [-1, 1]) { const q: V3[] = [[0, h0, z0], [0, h1, z1], [s * w1, e1, z1], [s * w0, e0, z0]]; facet(f, q, i % 2 ? dark(c, 1.2) : c, true); } }
  if (!far) for (let k = 0; k < 5; k++) { const z = 0.2 - k * 0.1; for (const s of [-1, 1]) facet(f, [[0, 0.324, z], [0, 0.327, z - 0.035], [s * 0.075, 0.274, z - 0.07], [s * 0.075, 0.27, z - 0.035]], ink, true); }
}
function greatBird(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), k0 = still(K), BLACK1 = [0x2e2a2c, 0x2a3044, 0x3a2a24][v], CREAM = [0xf0e6cc, 0xf4ecd8, 0xecdcb8][v], RED = [0xb04030, 0xb8482c, 0xa83a3a][v], STONE = [P1.coral, 0xe2d8c2, 0xd4ccba][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v];
  soil(f, [[1.2, 1.14, 0.3], [-1.18, 0.98, 0.3], [0, 1.24, 0.28], [-1.2, -0.3, 0.3], [1.22, -0.1, 0.28]], P0.sand, 1120);
  // la place ronde : ses dalles de corail en couronnes, son bord de basalte, les pierres dressées aux quatre entrées
  const TINT = [STONE, dark(STONE, 0.94), dark(STONE, 1.04), dark(STONE, 0.9)]; f.add(new THREE.CircleGeometry(0.34, 10).rotateX(-PI / 2), 0, 0.014, 0, TINT[1]); for (const [r0, r1, n] of [[0.35, 0.6, 9], [0.61, 0.85, 13], [0.86, 1.08, 17]]) for (let k = 0; k < n; k++) { const w = (PI * 2) / n, a = k * w + r0; f.add(sector(r0, r1, 0, 0.014, a + 0.012, a + w - 0.012, 1, 't'), 0, 0, 0, TINT[(k * 3 + n) % 4]); }
  f.add(sector(1.08, 1.14, 0, 0.03, 0, PI * 2, 26, 'to'), 0, 0, 0, P0.basalt); for (let k = 0; k < 20; k++) { const a = (k + 0.5) * (PI / 10); if (Math.abs(Math.sin(a * 2)) < 0.35) continue; const [x, z] = at(a, 1.12); f.shell('b', 0.06, 0.07 + H(k, 3) * 0.05, 0.04, x, 0.02, z, k % 2 ? P0.basaltL : STONE, false, 0, a); }

  // l'oiseau : à chaque aile sept danseurs, une plume chacun ; l'oiseau vire, les deux ailes d'un seul tenant (`sway`, dessiné aussi de loin)
  const B = f.sub(0, -0.02, 0.42), Y = 0.014, pv = B.w(0, 0.27, 0), W = f.on(K.sway(pv, [Math.sin(0.42), 0, Math.cos(0.42)], 0.075, 0.42), pv).sub(0, -0.02, 0.42);
  for (const s of [-1, 1]) {
    PLUMES.forEach(([x, z], i) => { const g = folk(k0, B, s * x, z + 0.035, s * 0.12, cloth(1, 2), { y: Y, L: [-0.045, 0.24, -0.015], R: [0.045, 0.24, -0.015], step: i % 2 ? 0.02 : -0.02 }); g.plate(0.037, 0.01, 0.004, 0, 0.176, 0.0185, RED); facet(g, [[-0.013, 0.195, 0], [0.013, 0.195, 0], [0, 0.262, -0.012]], i % 2 ? CREAM : BLACK1, true); });
    PLUMES.forEach((P, i) => plume(W, P, s, 0.056, i % 2 ? BLACK1 : dark(BLACK1, 1.3), CREAM));
    for (let i = 0; i < 6; i++) { const [x, z] = PLUMES[i], [x2, z2] = PLUMES[i + 1], y = 0.274, d = 0.125; facet(W, [[s * x, y, z], [s * x2, y, z2], [s * (x2 + 0.012), y + 0.064, z2 - d], [s * (x + 0.012), y + 0.064, z - d]], i % 2 ? CREAM : dark(CREAM, 0.9), true); facet(W, [[s * (x + 0.012), y + 0.063, z - d], [s * (x2 + 0.012), y + 0.063, z2 - d], [s * ((x + x2) / 2 + 0.016), y + 0.078, (z + z2) / 2 - d - 0.055]], RED, true); }
  }
  // le corps : l'étoffe sur trois porteurs ; la queue, deux longues plumes tenues au bout
  birdBack(B, BLACK1, CREAM); for (const z of [0.16, -0.02, -0.2]) folk(k0, B, 0, z, 0, cloth(1, 1), { y: Y, step: 0.025, L: [-0.045, 0.2, 0], R: [0.045, 0.2, 0] });
  for (const s of [-1, 1]) { plume(B, [0.02, -0.28, 0.15, -0.76], s, 0.042, BLACK1, CREAM); folk(k0, B, s * 0.1, -0.56, 0.1 * s, cloth(1, 1), { y: Y, L: [-0.03, 0.17, 0.03], R: [0.03, 0.17, 0.03], step: 0.03 }); }
  // la tête, au bout de sa perche, le long bec crochu, la gorge : un grand tambour de tapa rouge, une lampe dedans
  { const g = folk(k0, B, 0, 0.42, 0, cloth(1, 4), { y: Y, L: [-0.035, 0.2, 0.05], R: [0.035, 0.2, 0.05], step: 0.04 }); g.tube([0, 0.18, 0.04], [0, 0.36, 0.05], 0.008, P1.carved, false, 5); const h = up(B.sub(0, 0.46), 0.37); h.ball(0.062, 0, 0, 0.0, BLACK1, false, 0.85, 0.85, 1.25); for (const s of [-1, 1]) { h.ball(0.013, s * 0.047, 0.012, 0.03, P1.nacre); h.ball(0.007, s * 0.056, 0.013, 0.035, 0x1a1a1e); } h.tube([0, -0.004, 0.06], [0, -0.008, 0.19], 0.012, 0xd8cdb0, false, 5); h.tube([0, -0.006, 0.185], [0, -0.04, 0.215], 0.009, 0xc8b890, false, 4); facet(h, [[0, 0.045, 0.02], [0, 0.09, -0.06], [0, 0.03, -0.07]], CREAM, true); facet(B, [[-0.03, 0.36, 0.43], [0.03, 0.36, 0.43], [0.06, 0.255, 0.28], [-0.06, 0.255, 0.28]], BLACK1, true);
    const n = B.w(0, 0.25, 0.545); f.add(new THREE.IcosahedronGeometry(0.088, 1).scale(1, 1.05, 0.95), n[0], n[1], n[2], RED); B.add(new THREE.CircleGeometry(0.05, 9), 0, 0.25, 0.632, 0xff8a5a, true); for (const s of [-1, 1]) B.add(new THREE.CircleGeometry(0.045, 8).rotateY((s * PI) / 2), s * 0.09, 0.25, 0.545, 0xff8a5a, true); }

  // au coin, les petits font le poussin : deux feuilles de taro, un bec de bambou, une calebasse rouge ; la poule suit le mouvement
  { const g = f.sub(1.19, 1.13, 0.42); const TL = (h: Lean, s: number) => facet(h, [[s * 0.03, 0.21, 0], [s * 0.1, 0.24, 0.05], [s * 0.2, 0.2, 0], [s * 0.12, 0.2, -0.08], [s * 0.03, 0.2, -0.05]], s > 0 ? leaf : dark(leaf, 0.9), true);
    for (const s of [-1, 1]) TL(kid(k0, g, s * 0.085, 0.0, s * 0.2, cloth(1, 3 + s), { step: 0.03, L: [-0.05, 0.2, 0], R: [0.05, 0.2, 0] }), s); const h = kid(K, g, 0, 0.075, 0, cloth(1, 5), { L: [-0.02, 0.13, 0.06], R: [0.02, 0.13, 0.06], step: 0.03 }); h.ball(0.034, 0, 0.12, 0.075, RED); h.add(new THREE.ConeGeometry(0.012, 0.06, 4).rotateX(PI / 2), 0, 0.16, 0.05, 0xe0c070); kid(k0, g, 0.01, -0.13, 0.2, cloth(1, 0), { L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }); hen(g, -0.02, -0.25, PI / 2 * -1, 0xb8683a); }
  // sur son poteau, la vraie frégate : les ailes ouvertes, la gorge gonflée, éperdue
  carvedPost(f, -1.2, 0, 1.0, 0.42, 0.024, { face: true }); frigate(f, -1.2, 0.52, 1.0, 1.75, 1.35); kid(K, f, -1.02, 1.2, -2.5, cloth(1, 2), { R: [0.05, 0.22, 0.04] });

  // au fond, les anciens sur leur paepae, sous le toit de palmes ; à gauche, les tambours et la flûte
  paepae(f, 0, -1.29, 1.1, 0.36, 0.1, 1123, { top: STONE, step: false }); { const g = up(f, 0.112); for (const [x, z] of [[-0.38, -1.17], [0, -1.17], [0.38, -1.17], [-0.38, -1.41], [0.38, -1.41]]) g.wall(0.012, 0.014, 0.27, 5, x, 0, z, P1.carved); tapaBand(g, 0, 0.235, -1.155, 0.8, 0.034); palmRoof(g, 0, 0.27, -1.29, 0.52, 0.2, 0.26); g.box(0.86, 0.006, 0.2, 0, 0, -1.27, P1.mat); for (const [x, c, h] of [[-0.27, 0, 0xd8d2c8], [-0.09, 3, 0x2a221e], [0.1, 1, 0xd8d2c8], [0.28, 4, 0xb8b2a8]]) folk(K, g, x, -1.27, 0, cloth(1, c), { sit: true, y: 0.02, hair: h, long: c === 3, L: [-0.03, 0.06, 0.06], R: [0.03, 0.06, 0.06], look: { amp: 0.25, freq: 0.7, phase: x * 9 } }); for (const s of [-1, 1]) cocoLamp(g, s * 0.2, 0.2, -1.16, 0.04); }
  for (let k = 0; k < 3; k++) { const z = -0.5 + k * 0.2, h = 0.17 - k * 0.025, g = f.sub(-1.27, z, PI / 2); g.wall(0.04, 0.034, h, 8, 0, 0, 0.09, k % 2 ? P1.carvedD : P1.carved); g.add(new THREE.CircleGeometry(0.04, 8).rotateX(-PI / 2), 0, h, 0.09, P0.tapa); g.wall(0.042, 0.042, 0.012, 8, 0, h - 0.03, 0.09, P0.sennit); folk(K, g, 0, 0, 0, cloth(1, k), { L: [-0.03, h + 0.02, 0.08], R: [0.03, h + 0.05, 0.08], work: { s: 1, amp: 0.35, freq: 3.4, phase: k * 1.2 } }); }
  folk(K, f, -1.26, 0.16, PI / 2, cloth(1, 5), { long: true, L: [-0.02, 0.155, 0.045], R: [0.05, 0.15, 0.05], look: { amp: 0.15, freq: 1.7 } }).tube([-0.02, 0.158, 0.03], [0.09, 0.15, 0.06], 0.005, P0.bamboo, false, 4);
  // le public, assis dans l'herbe ; un père dont le petit est monté sur les épaules
  ([[1.28, 1.22, 0], [1.46, 1.25, 1], [1.64, 1.21, 2], [1.84, 1.25, 3], [2.02, 1.21, 4], [1.55, 1.4, 5], [1.76, 1.41, 1]] as [number, number, number][]).forEach(([a, d, c]) => folk(K, f, ...at(a, d), a + PI + H(c, 5) * 0.3, cloth(1, c + 2), { sit: true, y: 0.012, long: c % 2 === 0, ...(c === 1 ? { L: [-0.05, 0.17, 0.03] as V3, R: [0.05, 0.17, 0.03] as V3 } : c === 3 ? { R: [0.06, 0.14, 0.06] as V3 } : {}) }));
  { const g = folk(k0, f, -0.62, 1.22, 2.7, cloth(1, 3), { L: [-0.026, 0.15, 0.04], R: [0.026, 0.15, 0.04] }); kid(k0, g, 0, -0.012, 0, cloth(1, 0), { sit: true, y: 0.24, L: [-0.06, 0.32, 0.02], R: [0.06, 0.32, 0.02] }); }

  for (const [x, z, h] of [[-0.78, -1.12, 0.34], [0.78, -1.12, 0.34], [0.5, 1.24, 0.3], [-1.3, 0.62, 0.3]]) torch(f, x, 0, z, h);
  gourd(f, 0.7, 0, -1.34, 1.2); gourd(f, 0.76, 0, -1.28, 0.9, 0x9a6a34); basket(f, -0.72, 0, -1.34, 0.04, 0xf4f0e8); nuts(f, 1.36, -0.62, 6, 3); dog(f, 1.34, 0.72, -2.4, 0xc8a070);
  for (const [x, z, h, s] of [[-1.36, -1.3, 0.94, 1], [1.36, -1.34, 1.0, 2], [-1.4, 1.36, 0.7, 4]]) cocotier(f, x, z, h, 1120 + s, { lean: 0.08, ry: Math.atan2(z, -x) + 0.3, leaf }); for (const [x, z, s] of [[1.42, 0.98, 0.08], [1.4, 1.4, 0.07], [-1.42, -0.8, 0.09], [0.16, 1.44, 0.07], [-0.9, 1.42, 0.09], [1.42, -0.98, 0.08], [-1.44, 0.4, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()), Q = q.sub(0, -0.02, 0.42); q.add(new THREE.CircleGeometry(1.08, 16).rotateX(-PI / 2), 0, 0.01, 0, STONE); q.add(sector(1.07, 1.14, 0, 0.03, 0, PI * 2, 14, 'to'), 0, 0, 0, P0.basalt);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i += 2) { const [x, z] = PLUMES[i], [x2, z2] = PLUMES[i + 2]; Q.sub(s * (x + x2) / 2, (z + z2) / 2 + 0.035).shell('b', 0.15, 0.19, 0.04, 0, 0.014, 0, 0x8a5a3c); } plume(Q, [0.02, -0.28, 0.15, -0.76], s, 0.042, BLACK1, CREAM, true); }
  birdBack(Q, BLACK1, CREAM, true); Q.shell('b', 0.06, 0.18, 0.4, 0, 0.014, 0, 0x7a4f34); Q.add(new THREE.OctahedronGeometry(0.066).scale(0.9, 0.9, 1.3), 0, 0.37, 0.46, BLACK1); Q.tube([0, 0.366, 0.5], [0, 0.35, 0.67], 0.013, 0xd8cdb0, false, 3); Q.add(new THREE.OctahedronGeometry(0.09), 0, 0.25, 0.545, RED); Q.add(new THREE.CircleGeometry(0.045, 5), 0, 0.25, 0.63, 0xff8a5a, true);
  paepae(q, 0, -1.29, 1.1, 0.36, 0.1, 1123, { top: STONE, far: true }); palmRoof(q, 0, 0.382, -1.29, 0.52, 0.2, 0.26, { far: true }); for (const x of [-0.38, 0.38]) q.wall(0.013, 0.015, 0.27, 3, x, 0.11, -1.17, P1.carved); q.shell('b', 0.7, 0.13, 0.05, 0, 0.112, -1.27, cloth(1, 3)); q.shell('b', 0.06, 0.18, 0.5, -1.28, 0, -0.3, cloth(1, 0)); for (const a of [1.36, 1.6, 1.86]) { const [x, z] = at(a, 1.24); q.shell('b', 0.05, 0.13, 0.14, x, 0, z, cloth(1, Math.round(a * 7))); } q.wall(0.024, 0.026, 0.46, 4, -1.2, 0, 1.0, P1.carved); q.shell('b', 0.2, 0.14, 0.06, 1.19, 0, 1.13, cloth(1, 4));
  for (const [x, z, h, s] of [[-1.3, -1.28, 0.94, 1], [1.3, -1.3, 1.0, 2], [-1.32, 1.3, 0.7, 4]]) cocotier(q, x, z, h, 1120 + s, { lean: 0.04, ry: Math.atan2(z, -x), leaf, far: true, crown: 0.17 });
}

// ---------- Âge 2 : où a-t-on enterré le repas ? ----------

/** Un trou : son bourrelet de terre, le noir du fond, et le tas de déblais à côté, vers `a` */
function hole(f: Lean, L: Leaves, x: number, z: number, r: number, a: number, earth: number) {
  f.add(sector(r, r * 1.24, 0, 0.014, 0, PI * 2, 9, 'to'), x, 0, z, dark(earth, 1.12)); f.add(new THREE.CircleGeometry(r * 1.02, 9).rotateX(-PI / 2), x, 0.006, z, 0x4a3524); f.add(new THREE.CircleGeometry(r * 0.72, 8).rotateX(-PI / 2), x - r * 0.1, 0.0075, z - r * 0.1, 0x2c1e14);
  const [u, w] = at(a, r * 1.85); L.mound(dark(earth, 0.88), x + u, 0, z + w, r * 0.82, r * 0.72, 7); L.mound(dark(earth, 1.05), x + u * 1.3 + 0.02, 0, z + w * 1.3 - 0.03, r * 0.5, r * 0.4, 5);
}
/** Le bâton à fouir, dans les deux mains, qui pioche */
const digStick = (c: number) => (h: Lean, q: V3) => { h.tube([q[0], q[1] + 0.08, q[2] - 0.03], [q[0], q[1] - 0.12, q[2] + 0.035], 0.0065, c, false, 4); h.tube([q[0] - 0.022, q[1] - 0.075, q[2] + 0.02], [q[0] + 0.022, q[1] - 0.075, q[2] + 0.02], 0.005, P0.sennit, false, 3); };

function buriedFeast(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), L = new Leaves(), k0 = still(K), EARTH = [0x9c7a54, 0x8e6e4c, 0xaa8860][v], TH = [0xa8885a, 0x967a4e, 0xb4945e][v], RED = [0x9c3e28, 0xa4482a, 0x8e3a30][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v];
  soil(f, [[0, 0.1, 1.06], [-0.95, 0.3, 0.46], [0.95, 0.25, 0.46], [0, 1.2, 0.3], [-1.05, 1.08, 0.32], [1.08, 1.08, 0.3], [0, -1.1, 0.4]], EARTH, 1140);

  // la grande maison, au fond : son pignon rouge, ses planches de rive, sa porte et sa fenêtre éclairées
  { const Z = -1.28, X = 0, h = 0.21, g = up(f, 0.05); f.shell('b', 1.2, 0.05, 0.5, X, 0, Z + 0.02, dark(EARTH, 0.82)); f.shell('b', 0.4, 0.025, 0.06, X, 0, Z + 0.295, P0.basaltL);
    for (const s of [-1, 1]) g.shell('b', 0.03, h, 0.38, X + s * 0.42, 0, Z, 0x6e4a34); g.shell('b', 0.82, h, 0.02, X, 0, Z + 0.09, RED); for (let k = 0; k < 9; k++) g.plate(0.012, h, 0.004, X - 0.36 + k * 0.09, 0, Z + 0.102, dark(RED, k % 2 ? 0.66 : 1.25));
    g.plate(0.13, 0.165, 0.008, X - 0.1, 0, Z + 0.104, 0xffc870, true); g.plate(0.12, 0.09, 0.008, X + 0.18, 0.07, Z + 0.104, 0xffc870, true); for (const s of [-1, 1]) g.shell('b', 0.016, 0.175, 0.012, X - 0.1 + s * 0.072, 0, Z + 0.108, P1.nacre); g.shell('b', 0.17, 0.018, 0.014, X - 0.1, 0.168, Z + 0.108, P1.nacre);
    gableRoof(f.sub(X, Z, PI / 2), 0, 0.26, 0, 0.44, 1.02, 0.36, TH);
    // le pignon : rouge, ses rangs de chevrons blancs et noirs, le gardien au faîte
    { const q = up(f.sub(X, Z + 0.222), 0.262); facet(q, [[-0.475, 0.0, 0], [0.475, 0.0, 0], [0, 0.346, 0]], RED); for (let j = 0; j < 3; j++) { const n = 5 - j * 2, y = 0.035 + j * 0.082; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.125; facet(q, [[x - 0.05, y, 0.004], [x + 0.05, y, 0.004], [x, y + 0.06, 0.004]], k % 2 ? P2.lashBlack : P1.nacre); facet(q, [[x - 0.022, y + 0.008, 0.007], [x + 0.022, y + 0.008, 0.007], [x, y + 0.036, 0.007]], RED); } } }
    for (const s of [-1, 1]) carvedPost(f, X + s * 0.45, 0.05, Z + 0.215, 0.2, 0.02, { c: RED }); carvedPost(f, X, 0.625, Z + 0.225, 0.075, 0.015, { c: RED, face: true }); for (const s of [-1, 1]) cocoLamp(f, X + s * 0.3, 0.2, Z + 0.215, 0.05); }

  // les trous : partout, et dans chacun quelqu'un de sûr de lui
  const HOLES: [number, number, number, number][] = [[-0.14, -0.4, 0.13, 3.4], [-0.56, 0.0, 0.105, 4.4], [-0.1, 0.26, 0.11, 3.9], [0.56, -0.3, 0.115, 2.0], [0.12, 0.7, 0.1, 5.2], [-0.44, 0.52, 0.09, 4.6], [1.2, 0.98, 0.11, 0.8], [-1.16, 1.12, 0.12, 5.4], [0.22, -0.12, 0.07, 2.9]];
  for (const [x, z, r, a] of HOLES) hole(f, L, x, z, r, a, EARTH);
  const dig = (x: number, z: number, ry: number, c: number, y: number, ph: number) => folk(K, f, x, z, ry, cloth(2, c), { y, L: [-0.012, y + 0.15, 0.06], R: [0.02, y + 0.13, 0.065], work: { s: 1, amp: 0.42, freq: 2.3, phase: ph, tool: digStick(P0.postD) } });
  dig(-0.18, -0.42, 0.6, 1, -0.07, 0); dig(-0.09, -0.36, -1.2, 4, -0.075, 2); dig(-0.56, 0.0, 1.1, 2, -0.09, 1); dig(0.56, -0.28, 0.4, 5, -0.05, 3); dig(-1.14, 1.1, 1.4, 0, -0.08, 1.6); dig(0.11, 0.68, 1.2, 3, -0.06, 4);
  // celui qui a plongé tout entier : il n'en dépasse que les jambes ; le petit qu'on a replanté là ; celui qui n'a trouvé qu'une patate, ravi
  { const g = f.sub(-0.1, 0.26, 0.5); for (const s of [-1, 1]) { g.tube([s * 0.022, 0.0, 0], [s * 0.034, 0.095, s * 0.03], 0.013, 0x9a6a48, false, 5); g.box(0.022, 0.012, 0.04, s * 0.035, 0.092, s * 0.03 + 0.008, 0x8a5c3e); } g.shell('b', 0.062, 0.035, 0.04, 0, 0, 0, cloth(2, 1)); }
  kid(K, f, -0.44, 0.52, 0.9, cloth(2, 5), { y: -0.09, L: [-0.05, 0.0, 0.05], R: [0.05, 0.0, 0.05] }); { const g = folk(K, f, 1.2, 0.98, -2.0, cloth(2, 2), { y: -0.05, L: [-0.05, 0.1, 0.05], R: [0.05, 0.2, 0.03] }); g.add(new THREE.OctahedronGeometry(0.03).scale(1.5, 0.8, 0.8), 0.05, 0.225, 0.03, 0xb05a6a); }
  chips(f, 0.0, 0.1, 0.8, 30, dark(EARTH, 0.72), 1144, 0.013); for (const [x, y, z] of [[-0.24, 0.2, -0.5], [-0.62, 0.17, -0.12], [0.66, 0.19, -0.36], [-0.2, 0.25, -0.54], [0.03, 0.17, 0.6]] as V3[]) f.add(new THREE.OctahedronGeometry(0.015), x, y, z, dark(EARTH, 0.7));
  // là, on a déjà cherché : rebouché, une croix dessus
  for (const [x, z] of [[-0.3, -0.12], [0.78, 0.08], [0.52, 0.72]]) { L.mound(dark(EARTH, 0.94), x, 0, z, 0.07, 0.022, 7); for (const s of [-1, 1]) f.tube([x - s * 0.035, 0.02, z + 0.01], [x + s * 0.035, 0.1, z + 0.01], 0.0055, P0.bamboo, false, 3); }

  // la grand-mère, sur sa natte, trouve la terre bien chaude ce soir : la vapeur sort tout autour, les feuilles du four dépassent
  { const g = f.sub(0.44, 0.3, 0.72), n = 9; f.wall(0.17, 0.235, 0.034, 11, 0.44, 0, 0.3, dark(EARTH, 0.9)); g.add(sector(0.09, 0.2, 0, 0.0345, 0, PI * 2, 11, 't'), 0, 0, 0, 0xff8a3a, true); for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + 0.2, [x, z] = at(a, 0.12), [x1, z1] = at(a, 0.215), [px, pz] = at(a + PI / 2, 0.034); facet(g, [[x - px, 0.037, z - pz], [(x + x1) / 2 - px, 0.041, (z + z1) / 2 - pz], [x1, 0.028, z1], [(x + x1) / 2 + px, 0.041, (z + z1) / 2 + pz], [x + px, 0.037, z + pz]], k % 2 ? leaf : dark(leaf, 0.84), true); }
    g.box(0.24, 0.007, 0.2, 0, 0.042, 0, P1.mat); for (const s of [-1, 1]) g.plate(0.016, 0.0005, 0.2, s * 0.095, 0.0495, 0, P0.tapaBrown);
    const h = folk(K, g, 0, -0.02, 0, cloth(2, 3), { sit: true, y: 0.058, hair: 0xe0dad0, long: true, L: [-0.03, 0.115, 0.06], R: [0.055, 0.2, 0.05], work: { s: 1, amp: 0.4, freq: 1.6, axis: [0, 1, 0], tool: (q, a) => { facet(q, [[a[0], a[1] - 0.01, a[2]], [a[0] + 0.045, a[1] + 0.03, a[2]], [a[0] + 0.02, a[1] + 0.07, a[2]], [a[0] - 0.02, a[1] + 0.07, a[2]], [a[0] - 0.045, a[1] + 0.03, a[2]]], 0xd8b878, true); } } }); h.cup(0.018, 0.01, 0.013, 6, -0.03, 0.118, 0.066, 0x5a3a22);
    for (const [a, d, n] of [[2.5, 1, 6], [4.1, -1, 5], [5.6, 1, 6], [0.8, -1, 3]]) for (let k = 0; k < n; k++) { const u = k / 5, [x, z] = at(a + d * u * 0.55, 0.205 + Math.sin(u * 5) * 0.022); g.add(new THREE.IcosahedronGeometry(0.017 + u * 0.022, 0), x, 0.046 + u * 0.24, z, k % 2 ? 0xf6f4ee : 0xe8e6e0, false, k, a, k * 2); }
    for (const a of [0.9, 3.0, 5.1]) { const [x, z] = at(a, 0.2); smokeAt(K, g, x, 0.06, z, 1); } }
  // le chien, lui, sait ; il l'a dit, on ne l'écoute pas
  sitDog(f, 0.74, 0.42, -2.0, 0xc8a070);
  // le cuisinier se gratte la tête ; le chef et sa femme, sur le seuil, attendent
  folk(K, f, 0.3, -0.62, 0.5, cloth(2, 0), { L: [-0.055, 0.1, 0.02], R: [0.03, 0.195, 0.02], apron: P0.tapa, look: { amp: 0.7, freq: 0.5 } }); folk(K, f, 0.34, -1.02, 0.2, cloth(2, 4), { y: 0.0, beard: [0xd8d2c8, 0.03], hair: 0xd8d2c8, L: [-0.03, 0.09, 0.05], R: [0.055, 0.12, 0.04] }).tube([0.055, 0, 0.045], [0.055, 0.25, 0.045], 0.007, P1.carved, false, 4);

  // les invités, assis en rang, leur feuille vide devant eux ; l'un s'en est fait un chapeau, un petit grignote la sienne
  const empty = (g: Lean, x: number, y: number, z: number, c: number) => { facet(g, [[x - 0.045, y, z - 0.012], [x - 0.02, y + 0.004, z + 0.035], [x + 0.03, y + 0.004, z + 0.035], [x + 0.05, y, z], [x + 0.02, y + 0.003, z - 0.035], [x - 0.03, y + 0.003, z - 0.035]], c, true); };
  [-0.62, -0.42, -0.22, -0.02, 0.18, 0.38, 0.58].forEach((z, i) => { const o = { sit: true, y: 0.012, long: i % 3 === 1, look: i % 2 ? { amp: 0.5, freq: 0.4, phase: i } : undefined }, g = i === 4 ? kid(K, f, -1.24, z, PI / 2, cloth(2, i), { sit: true, y: 0.016, L: [-0.012, 0.155, 0.045], R: [0.012, 0.155, 0.045] }) : folk(K, f, -1.24, z, PI / 2, cloth(2, i + 1), { ...o, L: [-0.045, 0.06, 0.06], R: [0.045, i === 2 ? 0.16 : 0.06, i === 2 ? 0.03 : 0.06] }); if (i === 5) empty(g, 0, 0.16, 0, leaf); else if (i === 4) empty(g, 0, 0.155, 0.055, leaf); else empty(g, 0, 0.02, 0.13, i % 2 ? leaf : dark(leaf, 0.88)); });
  [-0.66, -0.46, -0.26].forEach((z, i) => empty(folk(K, f, 1.24, z, -PI / 2, cloth(2, i + 3), { sit: true, y: 0.012, long: i === 1, L: [-0.045, 0.06, 0.06], R: [0.045, 0.06, 0.06] }), 0, 0.02, 0.13, leaf));
  // d'autres arrivent encore, en pirogue, avec un très grand plat
  vaa(f, 1.235, 0, 0.42, 0.72, { ry: PI / 2 + 0.06, c: 0x6e4630, lash: [P2.lashRed, P1.nacre] }); for (const [x, z, a] of [[1.105, 0.2, -1.8], [1.105, 0.52, -1.5]]) folk(k0, f, x, z, -PI / 2, cloth(2, Math.round(a * -4)), { L: [-0.04, 0.12, 0.05], R: [0.04, 0.12, 0.05], step: 0.03 }); { const g = f.sub(1.055, 0.36, PI / 2); g.wall(0.055, 0.035, 0.028, 8, 0, 0.115, 0, 0x7a5238); g.add(new THREE.CircleGeometry(0.052, 8).rotateX(-PI / 2).scale(1, 1, 1), 0, 0.141, 0, 0x5a3a26); g.shell('b', 0.27, 0.012, 0.03, 0, 0.115, 0, 0x7a5238); }
  // le cochon a compris le premier : il s'en va, sans se presser, par la porte
  pig(f, -0.02, 0, 1.36, 0.1, 0xc89a84, 1.15); pig(f, -0.14, 0, 1.24, 0.1, 0x4a3c36, 0.7); pig(f, 0.08, 0, 1.2, -0.1, 0x4a3c36, 0.7);

  // la porte rouge, son linteau, ses deux gardiens ; la palissade ; l'étendard du chef
  for (const s of [-1, 1]) { f.box(0.055, 0.5, 0.05, s * 0.27, 0, 1.42, RED); for (const y of [0.12, 0.3]) f.box(0.062, 0.02, 0.057, s * 0.27, y, 1.42, P1.nacre); f.ball(0.036, s * 0.27, 0.53, 1.42, dark(RED, 0.8)); for (const u of [-1, 1]) f.plate(0.012, 0.01, 0.004, s * 0.27 + u * 0.012, 0.528, 1.455, P1.nacre); torch(f, s * 0.4, 0, 1.4, 0.26); } f.box(0.66, 0.045, 0.04, 0, 0.42, 1.42, dark(RED, 0.8)); { const q = f.sub(0, 1.443); for (let k = 0; k < 7; k++) { const x = -0.21 + k * 0.07; facet(q, [[x - 0.028, 0.426, 0], [x + 0.028, 0.426, 0], [x, 0.46, 0]], k % 2 ? P1.nacre : P2.lashBlack); } }
  for (const [a, b, h] of [[[-1.42, -1.42], [-0.66, -1.44], 0.24], [[0.66, -1.44], [1.42, -1.42], 0.24], [[-1.44, -1.34], [-1.44, -0.76], 0.22], [[-1.42, 1.42], [-0.5, 1.44], 0.15], [[0.5, 1.44], [1.42, 1.42], 0.13]] as [[number, number], [number, number], number][]) stakes(f, L, a, b, h, Math.round(a[0] * 50 + b[1] * 9) + 90);
  { const x = -0.84, z = -1.2; f.wall(0.011, 0.014, 0.74, 5, x, 0, z, P1.carved); f.ball(0.02, x, 0.755, z, P1.nacre); const pv = f.w(x, 0.72, z), q = f.on(K.sway(pv, [0, 1, 0], 0.35, 0.7), pv); q.box(0.17, 0.26, 0.006, x + 0.1, 0.44, z, TEAM_BANNER); q.box(0.19, 0.014, 0.014, x + 0.1, 0.7, z, P1.carved); }
  // le reste du repas, prêt depuis longtemps : les calebasses, le kava, le grenier sur ses pieds
  { const g = f.sub(1.04, -1.14, -0.3); for (const [x, z] of [[-0.09, -0.07], [0.09, -0.07], [-0.09, 0.07], [0.09, 0.07]]) g.wall(0.01, 0.012, 0.16, 5, x, 0, z, P1.carved); g.shell('', 0.25, 0.12, 0.19, 0, 0.16, 0, RED); g.plate(0.07, 0.075, 0.006, 0, 0.18, 0.098, 0x2a1c16); gableRoof(g.sub(0, 0, PI / 2), 0, 0.28, 0, 0.23, 0.32, 0.13, TH); }
  gourd(f, 0.62, 0, -0.9, 1.4); gourd(f, 0.7, 0, -0.86, 1.1, 0x9a6a34); gourd(f, 0.67, 0, -0.95, 1.1); f.wall(0.05, 0.03, 0.03, 8, -0.62, 0.012, -0.86, 0x5a3a22); f.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), -0.62, 0.038, -0.86, 0x9a8a6a); basket(f, -0.76, 0, -0.92, 0.042, 0xb05a6a); hen(f, 0.32, 1.18, 2, 0xa8603a); hen(f, -0.74, 1.2, 0.6, 0xe8e0d0);
  L.flush(f); for (const [x, z, h, s] of [[-1.34, -1.16, 0.86, 1], [1.38, -1.18, 0.94, 2], [-1.42, 0.3, 0.66, 4]]) cocotier(f, x, z, h, 1140 + s, { lean: 0.08, ry: Math.atan2(z, -x) + 0.3, leaf }); for (const [x, z, s] of [[1.4, 1.3, 0.08], [-1.3, 1.36, 0.08], [1.42, -0.8, 0.09], [-1.42, -0.62, 0.08], [0.86, -1.36, 0.08], [-1.42, 0.7, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[-0.95, 0.3, 0.44], [0.95, 0.25, 0.44], [0, 1.2, 0.26]], EARTH, 1140); q.add(new THREE.CircleGeometry(0.98, 11).rotateX(-PI / 2), 0, 0.003, 0.08, EARTH); q.shell('b', 1.2, 0.05, 0.5, 0, 0, -1.26, dark(EARTH, 0.82)); q.shell('b', 0.84, 0.21, 0.3, 0, 0.05, -1.34, RED); q.plate(0.13, 0.165, 0.006, -0.1, 0.05, -1.185, 0xffc870, true); q.plate(0.12, 0.09, 0.006, 0.18, 0.12, -1.185, 0xffc870, true); gableRoof(q.sub(0, -1.28, PI / 2), 0, 0.26, 0, 0.44, 1.02, 0.36, TH, true); facet(up(q.sub(0, -1.05), 0.262), [[-0.44, 0.0, 0], [0.44, 0.0, 0], [0, 0.325, 0]], RED); for (const s of [-1, 1]) q.tube([s * 0.51, 0.25, -1.045], [0, 0.63, -1.045], 0.014, P2.lashRed, false, 3);
  for (const [x, z, r, a] of HOLES) { q.add(new THREE.CircleGeometry(r * 1.1, 6).rotateX(-PI / 2), x, 0.006, z, 0x35251a); const [u, w] = at(a, r * 1.85); q.wall(0, r * 0.85, r * 0.75, 5, x + u, 0, z + w, dark(EARTH, 0.88)); } q.wall(0.12, 0.235, 0.034, 7, 0.44, 0, 0.3, leaf); q.add(new THREE.CircleGeometry(0.13, 7).rotateX(-PI / 2), 0.44, 0.036, 0.3, 0xff9a4a, true); q.shell('b', 0.06, 0.15, 0.06, 0.44, 0.04, 0.3, cloth(2, 3)); for (const [y, r, a] of [[0.1, 0.045, 2], [0.2, 0.05, 4], [0.3, 0.045, 5.6]]) { const [x, z] = at(a, 0.16); q.add(new THREE.OctahedronGeometry(r), 0.44 + x, y, 0.3 + z, 0xf2f0ea); }
  for (const [x, z, c] of [[-0.14, -0.4, 1], [-0.56, 0, 2], [0.56, -0.28, 5], [0.11, 0.68, 3]]) q.shell('b', 0.055, 0.11, 0.045, x, 0, z, cloth(2, c)); for (const z of [-0.5, -0.1, 0.38]) q.shell('b', 0.05, 0.13, 0.26, -1.24, 0, z, cloth(2, Math.round(z * 10 + 8))); q.shell('b', 0.05, 0.13, 0.45, 1.24, 0, -0.46, cloth(2, 4)); canoeHull(q, 1.235, 0, 0.42, 0.72, 0.054, 0.086, 0x6e4630, { ry: PI / 2 + 0.06, far: true });
  for (const s of [-1, 1]) q.shell('b', 0.055, 0.55, 0.05, s * 0.27, 0, 1.42, RED); q.box(0.66, 0.045, 0.04, 0, 0.42, 1.42, dark(RED, 0.8)); for (const [x, z, w, h] of [[-1.04, -1.43, 0.76, 0.24], [1.04, -1.43, 0.76, 0.24], [-0.96, 1.43, 0.92, 0.15], [0.96, 1.43, 0.92, 0.13]]) q.shell('b', w, h, 0.02, x, 0, z, P2.palisade); q.shell('b', 0.22, 0.25, 0.18, 1.04, 0.1, -1.14, RED); q.wall(0.012, 0.014, 0.74, 3, -0.84, 0, -1.2, P1.carved);
  for (const [x, z, h, s] of [[-1.28, -1.14, 0.86, 1], [1.3, -1.16, 0.94, 2], [-1.32, 0.3, 0.66, 4]]) cocotier(q, x, z, h, 1140 + s, { lean: 0.04, ry: Math.atan2(z, -x), leaf, far: true, crown: 0.17 });
}

// ---------- Âge 3 : on a vendu le toit ----------

/** Une tôle ondulée à plat, centrée : `w` en x, `l` en z, les ondes en long. 4 triangles par onde */
function tin(f: Lean, x: number, y: number, z: number, w: number, l: number, c: number, n = 6) {
  for (let i = 0; i < n; i++) { const a = x - w / 2 + (i * w) / n, b = a + w / n, m = (a + b) / 2; facet(f, [[a, y, z - l / 2], [a, y, z + l / 2], [m, y + 0.01, z + l / 2], [m, y + 0.01, z - l / 2]], c, true); facet(f, [[m, y + 0.01, z - l / 2], [m, y + 0.01, z + l / 2], [b, y, z + l / 2], [b, y, z - l / 2]], dark(c, 0.84), true); }
}
/** L'étiquette du prix, pendue à son fil : carton blanc, point rouge */
function tag(f: Lean, x: number, y: number, z: number, ry: number, s = 1) { const g = up(f, y).sub(x, z, ry, s); g.tube([0, 0.002, 0], [0, 0.03, 0], 0.0018, 0x3a3230, false, 3); g.box(0.042, 0.05, 0.004, 0, -0.048, 0, 0xfbf7ee); g.plate(0.022, 0.022, 0.001, 0, -0.03, 0.003, 0xc8482e); }

function soldRoof(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), k0 = still(K), WHITE = [0xf4f0e6, 0xeef0ec, 0xf6ecd8][v], TIN = [0x4f8f66, 0x3f7f86, 0xa8553a][v], FLOOR = [0xd8ccb0, 0xd2c8b4, 0xdccba6][v], leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], AWN = [0xd8a03c, 0xc8663c, 0x4a7a9a][v];
  soil(f, [[0, 1.26, 0.28], [-0.7, 1.24, 0.3], [0.7, 1.24, 0.3], [1.19, 1.18, 0.25], [-1.18, 1.18, 0.25], [0, -1.12, 0.36]], 0xcdb88e, 1160);
  // le carrelage du marché : on en a vendu aussi, il manque des dalles
  { const nx = 10, nz = 6, w = 0.25, d = 0.24, GONE = new Set([13, 14, 27, 38, 44, 52]); f.shell('bt', 2.54, 0.012, 1.48, 0, 0, 0, dark(FLOOR, 0.7)); f.plate(2.54, 0.0005, 1.48, 0, 0.0115, 0, 0x8a7050); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const n = k * nx + i; if (GONE.has(n)) continue; f.plate(w - 0.008, 0.001, d - 0.008, (i - 4.5) * w, 0.013, (k - 2.5) * d, (i + k) % 2 ? FLOOR : dark(FLOOR, 0.9)); } }

  // la halle, ou ce qu'il en reste : ses arches blanches, son faîte, ses pannes
  const X = [-1.16, -0.5, 0.5, 1.16], Z = 0.56, E = 0.56, R = 0.86;
  for (const x of X) { for (const s of [-1, 1]) { f.box(0.034, E, 0.034, x, 0, s * Z, WHITE); f.box(0.05, 0.03, 0.05, x, 0, s * Z, dark(WHITE, 0.8)); f.tube([x, E, s * (Z + 0.05)], [x, R, 0], 0.012, WHITE, false, 4); }
    const A = Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 8) * PI; return [x, 0.4 + Math.sin(a) * 0.34, Math.cos(a) * (Z - 0.017)]; }); for (let k = 0; k < 8; k++) f.tube(A[k], A[k + 1], 0.0105, WHITE, false, 4); }
  for (const s of [-1, 1]) { f.box(2.42, 0.026, 0.026, 0, E - 0.005, s * Z, WHITE); f.box(2.42, 0.016, 0.016, 0, (E + R) / 2 + 0.008, s * Z * 0.52, dark(WHITE, 0.92)); } f.box(2.46, 0.03, 0.03, 0, R - 0.005, 0, WHITE);
  // la dentelle de bois sous la sablière du devant, tant qu'on ne l'a pas achetée : il en manque déjà un bout
  { const q = f.sub(0, Z + 0.016); for (let k = 0; k < 28; k++) { const x = -1.1 + k * 0.082; if (k > 9 && k < 18) continue; facet(q, [[x - 0.034, E - 0.004, 0], [x, E - 0.05, 0], [x + 0.034, E - 0.004, 0]], WHITE, true); } }
  // les trois dernières tôles : deux sur le versant du fond, et celle que le marchand décroche
  const slope = (f2: Lean, x: number, s: number, lift = 0, c = TIN) => { const n = 6, w = 0.4, U = (a: number, t: number, o: number): V3 => [a, E + 0.02 + (R - E) * t + o + lift, s * (Z + 0.07) * (1 - t)]; for (let i = 0; i < n; i++) { const a = x - w / 2 + (i * w) / n, b = a + w / n, m = (a + b) / 2; facet(f2, [U(a, 0, 0), U(m, 0, 0.012), U(m, 1, 0.012), U(a, 1, 0)], c, true); facet(f2, [U(m, 0, 0.012), U(b, 0, 0), U(b, 1, 0), U(m, 1, 0.012)], dark(c, 0.84), true); } };
  slope(f, -0.82, -1); slope(f, 0.9, -1); tilted(f, -0.54, E + 0.17, 0.3, -PI / 2, -0.62, (g) => tin(g.sub(0, 0, PI / 2), 0, 0, 0, 0.4, 0.62, TIN)); tag(f, -0.82, E - 0.02, -0.54, 0.5); tag(f, 0.9, E - 0.02, -0.54, 0.5); tag(f, -0.62, E + 0.01, 0.64, 0.4, 1.2);
  { const a: V3 = [-0.4, 0, 0.75], b: V3 = [-0.4, 0.6, 0.6]; for (const s of [-1, 1]) f.tube([a[0] + s * 0.045, a[1], a[2]], [b[0] + s * 0.045, b[1], b[2]], 0.0075, 0xa07a4a, false, 4); for (let k = 1; k < 8; k++) { const t = k / 8.3; f.tube([-0.445, 0.6 * t, 0.75 - 0.15 * t], [-0.355, 0.6 * t, 0.75 - 0.15 * t], 0.0055, 0xa07a4a, false, 3); } folk(K, f, -0.4, 0.725, PI, cloth(3, 1), { y: 0.3, L: [-0.04, 0.52, 0.06], R: [0.04, 0.52, 0.06], hat: 'brim', hatColor: 0xe0cc98, apron: 0xf4efe2, step: 0.03 }); }

  // sous les arches, plus d'ombre : les marchandes ont sorti leur parapluie ; il ne reste presque rien sur les tables
  const stall = (x: number, z: number, ry: number, c: number, um: number, goods: (g: Lean) => void) => { const g = f.sub(x, z, ry); g.shell('b', 0.3, 0.016, 0.13, 0, 0.085, 0, 0xa8794a); for (const s of [-1, 1]) g.shell('b', 0.02, 0.085, 0.11, s * 0.12, 0, 0, 0x8a6038); g.plate(0.3, 0.04, 0.004, 0, 0.058, 0.066, um); goods(up(g, 0.101)); g.wall(0.011, 0.014, 0.03, 5, 0.075, 0.101, -0.04, 0xffc870, true); g.cone(0.018, 0.014, 5, 0.075, 0.131, -0.04, 0x3a4a44); const h = folk(K, g, 0, -0.13, 0, cloth(3, c), { long: true, skirt: cloth(3, c + 2), L: [-0.03, 0.12, 0.06], R: [0.05, 0.17, 0.03], look: { amp: 0.4, freq: 0.5, phase: c } }); h.tube([0.05, 0.13, 0.03], [0.02, 0.33, 0.0], 0.0045, 0x4a3a30, false, 3); const q = up(g.sub(0.02, -0.13), 0.29); for (let k = 0; k < 8; k++) { const [x0, z0] = at((k / 8) * PI * 2, 0.135), [x1, z1] = at(((k + 1) / 8) * PI * 2, 0.135); facet(q, [[x0, 0, z0], [x1, 0, z1], [0, 0.06, 0]], k % 2 ? um : 0xf6f0e2, true); } };
  stall(-0.1, 0.0, 0.5, 2, AWN, (g) => { for (let k = 0; k < 4; k++) g.add(new THREE.OctahedronGeometry(0.02), -0.1 + k * 0.045, 0.016, (k % 2) * 0.03 - 0.01, 0xe0a040); tag(g, 0.11, 0.05, 0.05, 0); }); stall(0.42, -0.16, 0.6, 4, 0xb8503c, (g) => { g.box(0.07, 0.04, 0.05, -0.08, 0, 0, 0x4a7a9a); g.box(0.05, 0.03, 0.05, -0.075, 0.04, 0, 0xd8b04a); }); stall(-0.62, -0.34, 0.6, 0, 0x5a8a5a, (g) => { for (let k = 0; k < 3; k++) g.add(new THREE.IcosahedronGeometry(0.024, 0), -0.08 + k * 0.06, 0.02, 0, 0x6a9a4a); });
  // le patron compte sa caisse, assis sur la dernière chaise ; quelqu'un descelle une dalle ; les étiquettes, partout, même sur le chien
  { const g = f.sub(0.52, 0.24, 0.75); g.shell('b', 0.2, 0.014, 0.12, 0, 0.09, 0.02, 0x8a6038); for (const s of [-1, 1]) g.shell('b', 0.014, 0.09, 0.1, s * 0.09, 0, 0.02, 0x74502e); g.box(0.06, 0.03, 0.04, -0.05, 0.104, 0.02, P3.iron); for (let k = 0; k < 5; k++) g.wall(0.012, 0.012, 0.012 + k * 0.008, 6, 0.0 + (k % 3) * 0.028, 0.104, 0.0 + Math.floor(k / 3) * 0.03, 0xe8c050); folk(K, g, 0, -0.09, 0, cloth(3, 5), { sit: true, y: 0.05, hat: 'top', hatColor: 0x3a342e, beard: [0x3a302a, 0.02], L: [-0.03, 0.125, 0.07], R: [0.03, 0.135, 0.07], look: { amp: 0.2, freq: 0.8 } }); }
  { const g = folk(K, f, 0.24, 0.42, 2.4, cloth(3, 3), { L: [-0.02, 0.07, 0.07], R: [0.03, 0.06, 0.075], sit: true, y: 0.012, work: { s: 1, amp: 0.3, freq: 2.2, tool: (h, q) => h.tube([q[0], q[1] + 0.03, q[2] - 0.02], [q[0], q[1] - 0.045, q[2] + 0.05], 0.005, P3.iron, false, 3) } }); void g; f.plate(0.24, 0.01, 0.23, 0.22, 0.02, 0.33, dark(FLOOR, 1.05)); }
  for (const [x, z, a] of [[1.16, 0.6, 0.6], [0.5, 0.6, 0.6], [-1.16, 0.6, 0.6]]) tag(f, x, 0.36, z + 0.02, a, 1.25); { const g = f.sub(-0.68, 0.2, 0.9); dog(g, 0, 0, 0, 0xc8a070); tag(g, 0.03, 0.06, 0.05, 0.2, 0.9); }

  // la file des clients s'en va, chacun son morceau de marché
  const Zf = 1.26, go = (x: number, c: number, o: Parameters<typeof folk>[6] = {}, z = Zf) => folk(K, f, x, z, -PI / 2, cloth(3, c), { step: c % 2 ? 0.045 : -0.045, ...o }), up2 = (h: number): { L: V3; R: V3 } => ({ L: [-0.05, h, 0.0], R: [0.05, h, 0.0] });
  go(-1.2, 1, { ...up2(0.2), hat: 'brim' }); tilted(f, -1.19, 0.215, Zf, 0, 0.08, (g) => tin(g, 0, 0, 0, 0.36, 0.26, TIN)); tag(f, -1.13, 0.17, Zf + 0.13, 0.2);
  go(-0.8, 2, up2(0.2)); go(-0.42, 5, up2(0.2)); tilted(f, -0.61, 0.215, Zf, 0, 0, (g) => tin(g, 0, 0, 0, 0.62, 0.28, dark(TIN, 1.12), 8)); { const g = f.sub(-0.61, Zf); kid(k0, up(g, 0.22), 0.0, 0, -PI / 2 + 0.6, cloth(3, 3), { sit: true, y: 0.006, R: [0.055, 0.22, 0.04] }); }
  { const g = go(-0.08, 3, { L: [-0.06, 0.14, 0.02], R: [0.06, 0.14, 0.02] }); void g; const h = up(f.sub(-0.08, Zf + 0.045), 0.14); h.add(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12).rotateX(PI / 2), 0, 0, 0, 0x3a4a44); h.add(new THREE.CircleGeometry(0.073, 12), 0, 0, 0.017, 0xfff0c8, true); h.tube([0, 0, 0.02], [0, 0.05, 0.02], 0.005, 0x2a2422, false, 3); h.tube([0, 0, 0.02], [0.034, -0.014, 0.02], 0.005, 0x2a2422, false, 3); tag(f, 0.02, 0.09, Zf + 0.07, 0.3); }
  { go(0.26, 4, { L: [-0.035, 0.18, 0.02], R: [0.05, 0.17, 0.03], hat: 'cap', hatColor: 0x4a5a6a }); tilted(f, 0.26, 0.19, Zf + 0.055, 0, 0.1, (g) => { g.box(0.62, 0.032, 0.032, 0, -0.016, 0, WHITE); g.box(0.03, 0.05, 0.05, -0.3, -0.025, 0, dark(WHITE, 0.85)); }); tag(f, 0.52, 0.17, Zf + 0.08, 0.3); }
  { const g = go(0.66, 0, { long: true, skirt: cloth(3, 1), L: [-0.045, 0.12, 0.06], R: [0.045, 0.12, 0.06] }); for (let k = 0; k < 3; k++) g.box(0.12, 0.014, 0.09, 0, 0.1 + k * 0.016, 0.075, k % 2 ? FLOOR : dark(FLOOR, 0.9)); }
  { const g = kid(K, f, 0.92, Zf + 0.02, -PI / 2, cloth(3, 5), { L: [-0.02, 0.17, 0.05], R: [0.03, 0.2, 0.05], step: 0.03 }); g.tube([0.005, 0.12, 0.05], [0.005, 0.38, 0.05], 0.005, P3.iron, false, 4); facet(g, [[0.005, 0.35, 0.0], [0.005, 0.42, -0.02], [0.005, 0.385, 0.04], [0.005, 0.44, 0.085], [0.005, 0.385, 0.12], [0.005, 0.35, 0.09]], 0xd8a83c, true); facet(g, [[0.005, 0.43, 0.07], [0.005, 0.46, 0.09], [0.005, 0.43, 0.11]], 0xc8482e, true); }
  go(1.2, 2, { hat: 'brim', hatColor: 0xe0cc98, L: [-0.04, 0.12, 0.06], R: [0.055, 0.2, 0.04] }, Zf - 0.04); { const g = f.sub(1.2, Zf - 0.04, -PI / 2); for (let k = 0; k < 6; k++) { const a = -1.5 + k * 0.6, b = a + 0.6; facet(g, [[Math.sin(a) * 0.045, 0.145, -Math.cos(a) * 0.035], [Math.sin(b) * 0.045, 0.145, -Math.cos(b) * 0.035], [Math.sin(b) * 0.085, 0.02, -Math.cos(b) * 0.09], [Math.sin(a) * 0.085, 0.02, -Math.cos(a) * 0.09]], k % 2 ? AWN : 0xf6f0e2, true); } }

  // au fond, ce qui reste à vendre, et une affiche : tout doit disparaître
  { const g = f.sub(0.02, -1.24, 0); g.shell('b', 0.9, 0.12, 0.2, 0, 0, 0, 0xa8794a); g.plate(0.86, 0.025, 0.004, 0, 0.09, 0.102, AWN); for (let k = 0; k < 7; k++) g.wall(0.032, 0.036, 0.05 + H(k, 4) * 0.05, 7, -0.36 + k * 0.12, 0.12, (k % 2) * 0.05 - 0.02, [0xb0563a, P1.mat, 0x4a7a9a][k % 3]); for (const s of [-1, 1]) g.box(0.026, 0.46, 0.026, s * 0.47, 0, -0.06, WHITE); g.box(1.1, 0.13, 0.02, 0, 0.42, -0.06, WHITE); for (let k = 0; k < 9; k++) facet(g, [[-0.46 + k * 0.115 - 0.05, 0.435, -0.048], [-0.46 + k * 0.115 + 0.05, 0.435, -0.048], [-0.46 + k * 0.115, 0.53, -0.048]], k % 2 ? 0xc8482e : AWN); folk(K, g, -0.2, -0.17, 0, cloth(3, 2), { hat: 'brim', R: [0.06, 0.2, 0.04] }); folk(K, g, 0.62, 0.02, -1.2, cloth(3, 4), { long: true, skirt: cloth(3, 0), L: [-0.03, 0.1, 0.06] }); }
  // les lampes à pétrole au faîte, les réverbères aux coins, le drapeau
  for (const x of [-0.8, 0, 0.8]) { f.tube([x, R, 0], [x, R - 0.16, 0], 0.003, 0x3a3230, false, 3); f.wall(0.022, 0.03, 0.045, 6, x, R - 0.215, 0, 0xffc870, true); f.cone(0.042, 0.03, 6, x, R - 0.17, 0, 0x3a4a44); } for (const [x, z] of [[1.4, 0.86], [-1.4, 0.8], [-0.72, -1.4]]) gasLamp(f, x, z, 0.36);
  { const x = 1.16; f.wall(0.007, 0.009, 0.34, 4, x, R, 0, WHITE); const pv = f.w(x, R + 0.3, 0), q = f.on(K.sway(pv, [0, 1, 0], 0.45, 0.8), pv); q.box(0.2, 0.12, 0.005, x + 0.11, R + 0.2, 0, TEAM_FLAG); }
  basket(f, 0.74, 0.013, 0.36, 0.045, 0xe0a040); basket(f, -1.12, 0.013, -0.4, 0.045, 0x6a9a4a); hen(f, 0.72, 0.04, 2.2, 0xe8e0d0); hen(f, -0.2, -0.46, 0.4, 0xa8603a); crate3(f, 1.09, -0.36, 0.3); crate3(f, 1.02, -0.52, 0.9);
  for (const [x, z, h, s] of [[-1.4, -0.72, 0.9, 1], [1.42, -0.66, 1.0, 2]]) { cocotier(f, x, z, h, 1160 + s, { lean: 0.04, ry: Math.atan2(z, -x) + 0.3, leaf }); tag(f, x + 0.03, 0.3, z + 0.03, 0.5, 1.2); } for (const [x, z, s] of [[-1.42, 0.3, 0.09], [1.42, 0.2, 0.09], [-1.36, -1.36, 0.08], [1.36, -1.4, 0.09], [1.42, -0.2, 0.08], [-1.42, -0.3, 0.07], [-0.2, 1.46, 0.05]]) fern(f, x, z, s, Math.round(x * 40 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()); q.shell('b', 2.54, 0.012, 1.48, 0, 0, 0, FLOOR); q.shell('b', 2.6, 0.004, 0.34, 0, 0, 1.24, 0xcdb88e); for (const x of X) for (const s of [-1, 1]) { q.shell('b', 0.036, E, 0.036, x, 0, s * Z, WHITE); q.tube([x, E, s * (Z + 0.05)], [x, R, 0], 0.014, WHITE, false, 3); } for (const s of [-1, 1]) q.shell('', 2.42, 0.028, 0.026, 0, E - 0.005, s * Z, WHITE); q.shell('', 2.46, 0.03, 0.03, 0, R - 0.005, 0, WHITE);
  const flat = (x: number, s: number) => facet(q, [[x - 0.2, E + 0.026, s * 0.63], [x + 0.2, E + 0.026, s * 0.63], [x + 0.2, R + 0.02, 0], [x - 0.2, R + 0.02, 0]], TIN, true); flat(-0.82, -1); flat(0.9, -1); facet(q, [[-0.74, E - 0.02, 0.6], [-0.34, E - 0.02, 0.6], [-0.34, E + 0.36, 0.1], [-0.74, E + 0.36, 0.1]], TIN, true); q.shell('b', 0.1, 0.5, 0.05, -0.4, 0, 0.7, cloth(3, 1));
  for (const [x, z, c] of [[-0.1, 0, AWN], [0.42, -0.16, 0xb8503c], [-0.62, -0.34, 0x5a8a5a]] as [number, number, number][]) { q.shell('b', 0.24, 0.1, 0.18, x, 0, z, 0xa8794a); q.wall(0, 0.13, 0.06, 6, x, 0.29, z - 0.1, c); } for (const [x, c] of [[-1.2, 1], [-0.8, 2], [-0.42, 5], [-0.08, 3], [0.26, 4], [0.66, 0], [0.94, 5], [1.2, 2]]) q.shell('b', 0.045, 0.18, 0.055, x, 0, Zf, cloth(3, c)); q.plate(0.36, 0.006, 0.26, -1.19, 0.215, Zf, TIN); q.plate(0.62, 0.006, 0.28, -0.61, 0.215, Zf, dark(TIN, 1.12)); q.add(new THREE.CircleGeometry(0.08, 7), -0.08, 0.14, Zf + 0.06, 0xfff0c8, true); q.shell('', 0.62, 0.032, 0.032, 0.26, 0.18, Zf + 0.055, WHITE);
  q.shell('b', 0.9, 0.17, 0.2, 0.02, 0, -1.24, 0xa8794a); q.shell('b', 1.1, 0.13, 0.02, 0.02, 0.42, -1.3, AWN); for (const x of [-0.8, 0, 0.8]) q.wall(0.024, 0.03, 0.05, 4, x, R - 0.215, 0, 0xffc870, true); for (const [x, z] of [[1.4, 0.86], [-1.4, 0.8], [-0.72, -1.4]]) { q.wall(0.01, 0.014, 0.36, 3, x, 0, z, 0x3a4a44); q.box(0.042, 0.05, 0.042, x, 0.36, z, 0xffc870, true); }
  for (const [x, z, h, s] of [[-1.31, -0.72, 0.9, 1], [1.32, -0.66, 1.0, 2]]) cocotier(q, x, z, h, 1160 + s, { lean: 0.04, ry: Math.atan2(z, -x), leaf, far: true, crown: 0.17 });
}
/** Une caisse de bois, presque vide */
const crate3 = (f: Lean, x: number, z: number, ry: number) => { const g = f.sub(x, z, ry); g.shell('t', 0.12, 0.07, 0.09, 0, 0.013, 0, 0xb08a58); g.plate(0.105, 0.001, 0.075, 0, 0.05, 0, 0x5a4028); };

// ---------- Âge 4 : la plus grande natte du monde ----------

/** L'étendue de la natte, et sa hauteur en (x, z) : posée à plat, elle monte sur la statue du milieu et se relève à un coin */
const MX = 1.2, Z0 = -0.72, Z1 = 1.1;
function matY(x: number, z: number) {
  const r = Math.hypot(x, z), c = Math.max(0, 1 - Math.hypot(x + MX, z - Z1) / 0.42);
  return 0.012 + (r < 0.3 ? 0.075 * Math.pow(1 - r / 0.3, 1.5) : 0) + 0.15 * c * c + 0.004 * Math.sin(x * 9 + z * 4) * Math.sin(z * 7);
}
/** Quelqu'un (ou quelque chose) sous la natte : une cloche d'étoffe, la bosse de la tête, un bras levé ou non. 40 à 60 triangles */
function under(f: Lean, x: number, z: number, h: number, r: number, c: number, o: { y?: number; arm?: number; frieze?: number } = {}) {
  const y = o.y ?? 0.012, g = f.sub(x, z), d = dark(c, 0.9);
  const n = Math.max(0.03, h * 0.088); g.wall(r * 0.5, r, h * 0.7, 8, 0, y, 0, c); g.wall(n * 0.8, r * 0.5, h * 0.08, 8, 0, y + h * 0.7, 0, d); g.add(new THREE.IcosahedronGeometry(n, h > 0.4 ? 1 : 0), 0, y + h * 0.78 + n * 0.8, 0, c);
  if (o.arm !== undefined) { const a = o.arm, l = 0.06 + h * 0.2; limb(g, [Math.sin(a) * 0.02, y + h * 0.68, Math.cos(a) * 0.02], [Math.sin(a) * l, y + h * 1.0, Math.cos(a) * l], h * 0.07 + 0.012, 0.017, d, 5); g.add(new THREE.OctahedronGeometry(0.02), Math.sin(a) * l, y + h * 1.0, Math.cos(a) * l, c); }
  if (o.frieze !== undefined) for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, b = a + 0.5, q = (u: number, t: number): V3 => { const rr = r * (1 - 0.5 * t) + 0.003; return [Math.sin(u) * rr, y + h * 0.7 * t, Math.cos(u) * rr]; }; facet(g, [q(a, 0.12), q(b, 0.12), q((a + b) / 2, 0.42)], o.frieze); }
}
/** Rouleau de lanières de pandanus, couché le long de x local */
function coil(f: Lean, x: number, y: number, z: number, r: number, w: number, c: number, ry = 0) { const g = up(f.sub(x, z, ry), y); g.add(new THREE.CylinderGeometry(r, r, w, 9, 1, true).rotateZ(PI / 2), 0, r, 0, c); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(r, 9).rotateY((s * PI) / 2), (s * w) / 2, r, 0, dark(c, 0.82)); g.add(new THREE.RingGeometry(r * 0.35, r * 0.6, 9).rotateY((s * PI) / 2), s * (w / 2 + 0.001), r, 0, dark(c, 0.6)); } }
/** Paire de savates laissées au bord de la natte. 8 triangles */
function flips(f: Lean, x: number, z: number, ry: number, c: number) { const g = f.sub(x, z, ry); for (const s of [-1, 1]) { g.plate(0.014, 0.005, 0.034, s * 0.0095, 0.002, 0, c); g.plate(0.014, 0.004, 0.006, s * 0.0095, 0.007, 0.006, dark(c, 0.55)); } }

/** Le grand peigne du pavillon : onze côtes de lamellé dressées derrière la scène, plus hautes au milieu, leurs lattes. 330 triangles, 22 de loin */
function palisade(f: Lean, c: number, far = false) {
  const n = 11, at2 = (k: number, t: number): V3 => { const u = (k / (n - 1)) * 2 - 1, h = 0.62 + 0.36 * Math.cos(u * 1.5); return [u * (0.8 + 0.08 * t), h * t, -1.41 - 0.07 * Math.sin(t * PI * 0.9) + 0.16 * t * t]; };
  for (let k = 0; k < n; k++) { if (far) { const a = at2(k, 0), b = at2(k, 1); facet(f, [[a[0] - 0.02, 0, a[2]], [a[0] + 0.02, 0, a[2]], [b[0], b[1], b[2]]], c, true); continue; } for (let i = 0; i < 3; i++) f.tube(at2(k, i / 3), at2(k, (i + 1) / 3), 0.014 - i * 0.003, k % 2 ? c : dark(c, 0.88), false, 4); }
  if (!far) for (const t of [0.4, 0.58, 0.76]) for (let k = 0; k + 1 < n; k += 2) f.tube(at2(k, t), at2(k + 2, t), 0.006, dark(c, 0.8), false, 3);
}
function greatMat(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), CR = [0xeadcb8, 0xe8dcc4, 0xe6d6b0][v], INK = [P0.tapaBrown, P1.nightBlue, 0x8a4a2a][v], INK2 = [P0.tapaBlack, 0x7a3f22, 0x2a2624][v], PAND = 0xd0b87a;
  // le parvis de béton clair sous la natte : ses bords, en dalles, et les allées qui y mènent
  for (let k = 0; k < 9; k++) { const u = -1.2 + k * 0.3; for (const [x, z] of [[u, 1.3], [u, -0.86]]) f.shell('b', 0.29, 0.007, z > 0 ? 0.3 : 0.24, x, 0, z, k % 2 ? P4.concrete : dark(P4.concrete, 0.95)); } for (let k = 0; k < 6; k++) for (const s of [-1, 1]) f.shell('b', 0.24, 0.007, 0.29, s * 1.33, 0, -0.59 + k * 0.3, k % 2 ? P4.concrete : dark(P4.concrete, 0.95));
  // la natte : un tressage de deux crèmes très proches, sa grande étoile au milieu, une seule frise tout autour, ses franges
  { const nx = 16, nz = 12, T: number[][] = [[], []], q = (i: number, j: number): V3 => { const x = -MX + (2 * MX * i) / nx, z = Z0 + ((Z1 - Z0) * j) / nz; return [x, matY(x, z), z]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = q(i, j), b = q(i, j + 1), c = q(i + 1, j + 1), d = q(i + 1, j); T[(i + j) % 2].push(...a, ...b, ...c, ...a, ...c, ...d); }
    soup(f, T[0], 0, 0, 0, CR); soup(f, T[1], 0, 0, 0, dark(CR, 0.95));
    const on = (x: number, z: number, d = 0.003): V3 => [x, matY(x, z) + d, z], A: number[] = [], B: number[] = [], edge = (n: number, P: (t: number, w: number) => [number, number]) => { for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, m = (t0 + t1) / 2; A.push(...on(...P(t0, 0.03)), ...on(...P(t1, 0.03)), ...on(...P(m, 0.13))); B.push(...on(...P(t0, 0.155)), ...on(...P(t1, 0.155)), ...on(...P(t0, 0.175))); B.push(...on(...P(t1, 0.155)), ...on(...P(t1, 0.175)), ...on(...P(t0, 0.175))); } };
    edge(18, (t, w) => [-MX + 2 * MX * t, Z1 - w]); edge(18, (t, w) => [MX - 2 * MX * t, Z0 + w]); edge(14, (t, w) => [MX - w, Z1 - (Z1 - Z0) * t]); edge(14, (t, w) => [-MX + w, Z0 + (Z1 - Z0) * t]);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, h = PI / 16, big = k % 2 === 0, r1 = big ? 0.64 : 0.5, P0a = at(a + h, 0.34), P1a = at(a - h, 0.34), P2a = at(a, r1); (big ? A : B).push(...on(...P0a), ...on(...P1a), ...on(...P2a)); }
    soup(f, A, 0, 0, 0, INK); soup(f, B, 0, 0, 0, INK2); f.add(sector(0.7, 0.725, 0, 0, 0, PI * 2, 28, 't'), 0, 0.02, 0, INK);
    const F: number[] = []; for (let k = 0; k < 34; k++) { const x = -MX + 0.05 + k * 0.0695, y = matY(x, Z1); F.push(x - 0.008, y, Z1, x, 0.008, Z1 + 0.035, x + 0.008, y, Z1); } soup(f, F, 0, 0, 0, dark(CR, 0.86)); }
  // sous la natte : la statue du fondateur au milieu, trois personnes sur leur banc, celui qui a fait un trou pour sa tête
  under(f, 0, 0, 0.5, 0.15, CR, { y: 0.07, arm: 0.7, frieze: INK });
  { const g = f.sub(0.44, -0.4, -0.83); [[-0.1, 0.23, 2.4], [0, 0.21], [0.1, 0.235, -1.6]].forEach(([x, h, a], i) => under(g, x, 0, h, 0.085, i === 1 ? dark(CR, 0.95) : CR, { arm: a, frieze: i === 1 ? INK2 : undefined })); g.shell('bf', 0.4, 0.075, 0.06, 0, 0.01, 0.01, dark(CR, 0.92)); }
  { const g = f.sub(-0.3, 0.42, 0.5); g.wall(0.028, 0.075, 0.075, 8, 0, 0.012, 0, CR); g.add(new THREE.RingGeometry(0.018, 0.03, 8).rotateX(-PI / 2), 0, 0.088, 0, dark(CR, 0.7)); g.shell('tb', 0.032, 0.034, 0.032, 0, 0.088, 0, 0xa8744e); g.shell('b', 0.035, 0.013, 0.035, 0, 0.12, 0, 0x241e1a); g.tube([0.05, 0.03, 0.02], [0.09, 0.13, 0.03], 0.008, 0xa8744e, false, 4); }
  // la voiture, ses phares qui luisent à travers la natte, le rétroviseur ; son conducteur la cherche
  { const g = f.sub(0.98, 0.9, 0.62), S: [number, number, number][] = [[-0.24, 0.05, 0.02], [-0.2, 0.095, 0.1], [-0.13, 0.1, 0.12], [-0.07, 0.085, 0.2], [0.07, 0.085, 0.2], [0.13, 0.1, 0.125], [0.21, 0.095, 0.105], [0.25, 0.05, 0.02]], A: number[] = [], B: number[] = [];
    for (let i = 0; i + 1 < S.length; i++) { const [z0, w0, h0] = S[i], [z1, w1, h1] = S[i + 1], a: V3 = [-w0, h0, z0], b: V3 = [w0, h0, z0], c: V3 = [-w1, h1, z1], d: V3 = [w1, h1, z1], e = 0.045; A.push(...a, ...c, ...b, ...b, ...c, ...d); for (const s of [-1, 1]) { const p0: V3 = [s * w0, h0, z0], p1: V3 = [s * w1, h1, z1], g0: V3 = [s * (w0 + e), 0.012, z0], g1: V3 = [s * (w1 + e), 0.012, z1]; if (s > 0) B.push(...p0, ...p1, ...g0, ...p1, ...g1, ...g0); else B.push(...p0, ...g0, ...p1, ...p1, ...g0, ...g1); } }
    soup(g, A, 0, 0, 0, CR); soup(g, B, 0, 0, 0, dark(CR, 0.93)); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.024, 7).rotateX(-0.35), s * 0.062, 0.085, 0.232, 0xffe2a0, true); for (let k = 0; k < 5; k++) facet(g, [[0.1012, 0.2 - 0.1, -0.17 + k * 0.075], [0.1262, 0.05, -0.2 + k * 0.075], [0.1262, 0.05, -0.14 + k * 0.075]].map(([a, b, c]): V3 => [a + 0.012, b, c]).reverse() as V3[], k % 2 ? INK : INK2, true); }
  folk(K, f, 1.33, 0.62, -2.6, cloth(4, 3), { L: [-0.045, 0.2, 0.0], R: [0.045, 0.2, 0.0], hat: 'brim' }); f.box(0.014, 0.004, 0.03, 1.36, 0.115, 0.6, P4.steel);
  // la bosse qui se promène dessous, et celle qui la suit au balai ; l'homme à l'aspirateur, et son fil
  { const pv = f.w(0, 0, 0), F = f.on(K.turn(pv, [0, 1, 0], 0.32), pv), g = F.sub(0, 0.46); g.add(new THREE.SphereGeometry(0.075, 7, 3, 0, PI * 2, 0, PI / 2).scale(1.3, 0.95, 1), 0, 0.008, 0, CR); for (const s of [-1, 1]) g.cone(0.016, 0.034, 4, 0.04, 0.066, s * 0.026, dark(CR, 0.93)); g.tube([-0.07, 0.04, 0], [-0.12, 0.09, 0], 0.012, dark(CR, 0.93), false, 4); const h = F.sub(-0.2, 0.41, 0); folk({ ...K, fan: undefined }, h, 0, 0, PI / 2 - 0.4, cloth(4, 1), { y: 0.014, step: 0.03, L: [-0.02, 0.17, 0.06], R: [0.03, 0.2, 0.03], long: true }); h.tube([-0.03, 0.24, -0.02], [0.13, 0.06, 0.04], 0.0045, P0.bamboo, false, 4); h.box(0.03, 0.02, 0.06, 0.14, 0.05, 0.045, 0xb8583a); }
  { const g = folk(K, f, 0.62, 0.3, 0.7, 0xf0ece2, { y: 0.014, hat: 'cap', hatColor: 0x3a5a8a, L: [-0.03, 0.13, 0.05], R: [0.035, 0.12, 0.06], work: { s: 1, amp: 0.25, freq: 0.9 } }); g.tube([0.03, 0.125, 0.06], [0.05, 0.025, 0.16], 0.006, P4.steel, false, 4); g.box(0.07, 0.014, 0.025, 0.05, 0.012, 0.165, 0x3a3a40); g.box(0.05, 0.05, 0.07, -0.1, 0.014, -0.03, 0xd8503a); rope(g, [-0.08, 0.05, 0.0], [0.03, 0.12, 0.05], 0.03, 0.006, 0x3a3a40); }
  // au coin levé : deux qui regardent dessous, à la lampe
  for (const [x, z, r, c] of [[-1.36, 1.02, 1.1, 2], [-1.1, 1.29, 2.5, 5]]) kid(K, f, x, z, r, cloth(4, c), { L: [-0.05, 0.16, 0.06], R: [0.05, 0.17, 0.06] }); f.box(0.02, 0.02, 0.05, -1.2, 0.05, 1.12, 0xf2c84b); f.add(new THREE.CircleGeometry(0.012, 6).rotateY(PI + 0.6), -1.2, 0.06, 1.09, 0xffe2a0, true);
  // les savates au bord, celui qui ne retrouve pas les siennes ; l'homme des records, son mètre déroulé, son carnet
  for (let k = 0; k < 24; k++) flips(f, -0.62 + (k % 12) * 0.112 + H(k, 31) * 0.03, 1.215 + Math.floor(k / 12) * 0.065 + H(k, 32) * 0.02, (H(k, 33) - 0.5) * 1.1, [0xd8503a, 0x3a6a9a, 0xe8b84a, 0x4a4a52, 0xe8e0d0, 0x5a8a4a][k % 6]);
  { const g = folk(K, f, 0.22, 1.4, PI, cloth(4, 0), { L: [-0.05, 0.13, 0.05], R: [0.03, 0.2, 0.01] }); flips(up(g, 0.13), -0.05, 0.065, 0, 0xe8b84a); }
  f.box(1.66, 0.004, 0.022, -0.02, 0.02, 1.145, 0xf2c23a); for (let k = 0; k < 14; k++) f.plate(0.004, 0.002, 0.014, -0.8 + k * 0.12, 0.0245, 1.145, 0x2a2624); { const g = folk(K, f, -0.9, 1.24, 1.9, 0x2e3a52, { hat: 'cap', hatColor: 0x2e3a52, L: [-0.04, 0.12, 0.06], R: [0.03, 0.14, 0.06] }); g.box(0.05, 0.07, 0.006, -0.02, 0.1, 0.068, 0xf4f0e6, false, 0, 0); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8).rotateX(PI / 2), 0.035, 0.135, 0.075, 0xf2c23a); }

  // le pavillon : sa scène de bois, sa coque de bois lamellé, les côtes dressées derrière (gardées de l'ancien parc)
  const zb = -1.1; f.shell('b', 1.5, 0.06, 0.52, 0, 0, zb, P4.concreteD); f.shell('b', 1.44, 0.012, 0.46, 0, 0.06, zb, P4.glulam); for (let k = 0; k < 7; k++) f.plate(1.44, 0.002, 0.005, 0, 0.0725, zb - 0.2 + k * 0.066, P4.glulamD);
  palisade(f, [P4.glulam, 0xb88a5a, 0xd0a878][v]);
  for (const [x, z] of [[-0.62, -0.9], [0.62, -0.9], [-0.62, -1.3], [0.62, -1.3]]) f.tube([x, 0.07, z], [x * 0.92, 0.46, z * 0.98], 0.014, P4.glulamD, false, 5); hullRoof(f, 0, 0.45, -1.1, 0.86, 0.33, 0.17, { c: P4.concrete, edge: P4.glulam });
  f.box(0.62, 0.012, 0.03, 0, 0.455, -0.76, P4.glulamD); f.box(0.6, 0.1, 0.008, 0, 0.465, -0.768, P4.glulamD); neonWord(f, 'RECORD', 0, 0.475, -0.755, 1.15, 0xffd890, 0xff9a6a);
  // la natte descend de la scène ; les tisseuses au travail tout le long, leurs lanières, leurs bobines ; le maire et ses ciseaux
  { const w = 0.56, P: [number, number][] = [[0.076, -1.02], [0.076, -0.85], [0.07, -0.83], [0.02, -0.74], [0.018, -0.66]]; for (let i = 0; i + 1 < P.length; i++) facet(f, [[-w, P[i][0], P[i][1]], [-w, P[i + 1][0], P[i + 1][1]], [w, P[i + 1][0], P[i + 1][1]], [w, P[i][0], P[i][1]]], i % 2 ? CR : dark(CR, 0.95)); const S: number[] = []; for (let k = 0; k < 22; k++) { const x = -w + 0.02 + k * 0.0515, l = 0.05 + H(k, 41) * 0.07; S.push(x - 0.009, 0.08, -1.02, x + 0.009, 0.08, -1.02, x + (H(k, 42) - 0.5) * 0.04, 0.084, -1.02 - l); } soup(f, S, 0, 0, 0, PAND); }
  for (let k = 0; k < 6; k++) { const x = -0.48 + k * 0.192; folk(K, f, x, -1.12, 0, cloth(4, k + v), { sit: true, y: 0.1, long: k % 2 === 0, L: [-0.03, 0.15, 0.07], R: [0.03, 0.15, 0.07], hair: k === 2 ? 0xd8d2c8 : undefined, work: k % 3 === 1 ? { s: 1, amp: 0.3, freq: 1.3, phase: k } : undefined }); }
  { const g = folk(still(K), f, -0.72, -0.72, 1.2, 0xf4f0e6, { L: [-0.02, 0.12, 0.09], R: [0.03, 0.13, 0.09] }); facet(g, [[-0.03, 0.175, 0.0195], [0.02, 0.175, 0.0195], [0.03, 0.085, 0.0195], [0.015, 0.085, 0.0195]], 0x3a5a8a); for (const s of [-1, 1]) { g.add(new THREE.TorusGeometry(0.022, 0.006, 3, 7), s * 0.024, 0.118, 0.1, 0xd8503a); g.tube([s * 0.012, 0.13, 0.11], [-s * 0.03, 0.16, 0.28], 0.007, P4.steel, false, 3); } }
  // à droite, le camion des îles qui apporte encore du pandanus ; à gauche, les lanières qui sèchent, les rouleaux
  { const g = f.sub(1.16, -1.06, 0.3), c = [0x3e6a8a, 0xb8583a, 0x4f7a5a][v]; for (const [x, z] of [[-0.075, 0.13], [0.075, 0.13], [-0.075, -0.13], [0.075, -0.13]]) g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.026, 8).rotateZ(PI / 2), x, 0.034, z, 0x26262a); g.box(0.17, 0.02, 0.44, 0, 0.045, -0.02, 0x3a3a40); g.box(0.16, 0.11, 0.13, 0, 0.065, 0.14, c); g.shell('b', 0.14, 0.05, 0.11, 0, 0.175, 0.135, c); g.plate(0.12, 0.04, 0.003, 0, 0.178, 0.191, P4.glass); for (const s of [-1, 1]) { g.box(0.003, 0.038, 0.08, s * 0.071, 0.18, 0.135, P4.glass); g.plate(0.026, 0.018, 0.003, s * 0.055, 0.1, 0.206, 0xffe2a0, true); g.box(0.006, 0.05, 0.26, s * 0.08, 0.065, -0.1, dark(c, 0.8)); } g.box(0.16, 0.05, 0.006, 0, 0.065, -0.235, dark(c, 0.8)); for (const [x, y, z] of [[0, 0.068, 0.0], [0, 0.068, -0.09], [0, 0.068, -0.18], [0, 0.135, -0.05], [0, 0.135, -0.14]]) coil(g, x, y, z, 0.043, 0.14, y > 0.1 ? PAND : dark(PAND, 0.93)); }
  { const g = folk(K, f, 0.86, -0.82, -1.2, cloth(4, 2), { step: 0.03, L: [-0.05, 0.19, 0.02], R: [0.05, 0.19, 0.02], hat: 'brim' }); coil(up(g, 0.2), 0, 0, 0, 0.036, 0.13, PAND); }
  { const g = f.sub(-1.17, -1.12, 0.35); for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) g.tube([s * 0.17, 0, z], [s * 0.17, 0.26, 0], 0.008, P0.bamboo, false, 4); g.tube([-0.2, 0.26, 0], [0.2, 0.26, 0], 0.008, P0.bamboo, false, 4); for (let k = 0; k < 9; k++) facet(g, [[-0.16 + k * 0.038, 0.262, 0.01], [-0.132 + k * 0.038, 0.262, 0.01], [-0.136 + k * 0.038, 0.06 + H(k, 51) * 0.04, 0.03], [-0.156 + k * 0.038, 0.05, 0.03]].reverse() as V3[], [PAND, 0x9ab05a, dark(PAND, 0.88)][k % 3], true); coil(g, -0.05, 0, 0.2, 0.05, 0.1, PAND, 0.3); coil(g, 0.09, 0, 0.19, 0.04, 0.09, 0x9ab05a, -0.2); }
  { const [a, b] = [-1.28, -0.7]; for (const [x, z, c] of [[a, b, INK], [a + 0.1, b + 0.05, 0xb8583a]] as [number, number, number][]) { f.cup(0.04, 0.03, 0.05, 7, x, 0, z, 0x5a4a40); f.add(new THREE.CircleGeometry(0.036, 7).rotateX(-PI / 2), x, 0.045, z, c); } folk(K, f, a + 0.03, b - 0.12, 0.2, cloth(4, 4), { R: [0.04, 0.1, 0.08], long: true, apron: 0xe8dcc0 }); }

  // les promeneurs du bord, l'enfant qui glisse sur la natte, la poule et ses petits qui l'ont adoptée
  kid(K, f, -0.62, 0.72, 0.9, cloth(4, 0), { y: 0.016, step: 0.045, L: [-0.09, 0.14, 0.02], R: [0.09, 0.15, 0.0] }); kid(K, f, -0.5, -0.16, -0.6, cloth(4, 5), { sit: true, y: 0.03 }); kid(K, f, -0.62, -0.06, 2.0, cloth(4, 1), { sit: true, y: 0.03 }); { const g = up(f, 0.012); hen(g, 0.42, 0.72, 0.6, 0xb8683a); for (const [x, z] of [[0.35, 0.74], [0.33, 0.68]]) g.add(new THREE.OctahedronGeometry(0.009), x, 0.01, z, 0xf2d060); }
  folk(K, f, 1.36, 0.1, -PI / 2, cloth(4, 2), { L: [-0.03, 0.13, 0.05] }); folk(K, f, 1.37, -0.02, -1.3, cloth(4, 4), { long: true, R: [0.05, 0.2, 0.05] }); folk(K, f, -1.37, 0.12, 1.4, cloth(4, 1), { L: [-0.05, 0.2, 0.0], R: [0.05, 0.2, 0.0] });
  // les lampes de bois, les bacs, les cocotiers des coins, les fougères
  for (const [x, z, r] of [[-1.36, 0.36, PI / 2], [1.38, 0.44, -PI / 2], [-0.86, -0.78, 0.4], [0.82, 1.4, PI], [-0.62, 1.42, PI]]) lamp4(f, x, z, r, 0.4);
  for (const [x, z, h, s, r] of [[-1.36, -1.36, 0.86, 1, 2.2], [1.4, 0.2, 0.72, 2, 0.3], [-1.36, -0.32, 0.7, 3, 3.0], [0.98, -1.38, 0.9, 4, 1.9]]) cocotier(f, x, z, h, 1700 + s, { lean: 0.07, ry: r }); for (const [x, z, s] of [[-1.4, 0.62, 0.07], [1.4, 1.38, 0.08], [1.4, -0.42, 0.07], [-0.86, -1.36, 0.09], [0.72, -1.4, 0.08], [-1.38, -0.94, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 90));

  if (!K.far) return;
  const q = new Lean(K.far()); q.shell('b', 2.86, 0.008, 2.3, 0, 0, 0.3, P4.concrete); q.shell('b', 2 * MX, 0.014, Z1 - Z0, 0, 0, (Z0 + Z1) / 2, CR); for (const s of [-1, 1]) { q.plate(0.09, 0.003, Z1 - Z0 - 0.06, s * (MX - 0.08), 0.0145, (Z0 + Z1) / 2, INK); q.plate(2 * MX - 0.06, 0.003, 0.09, 0, 0.0145, (Z0 + Z1) / 2 + s * ((Z1 - Z0) / 2 - 0.08), INK); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, A = at(a + 0.22, 0.3), B = at(a - 0.22, 0.3), T = at(a, 0.64); facet(q, [[A[0], 0.018, A[1]], [B[0], 0.018, B[1]], [T[0], 0.018, T[1]]], INK); } q.wall(0.02, 0.19, 0.56, 6, 0, 0.01, 0, CR); for (const x of [-0.07, 0.07]) q.wall(0.02, 0.08, 0.22, 5, 0.44 + x * 0.7, 0.01, -0.4 + x * 0.7, CR); { const g = q.sub(0.98, 0.9, 0.62); g.shell('b', 0.24, 0.11, 0.46, 0, 0.01, 0, CR); g.shell('b', 0.17, 0.09, 0.17, 0, 0.12, 0, CR); for (const s of [-1, 1]) g.plate(0.045, 0.045, 0.003, s * 0.062, 0.06, 0.231, 0xffe2a0, true); }
  q.shell('b', 1.5, 0.072, 0.52, 0, 0, zb, P4.glulam); palisade(q, P4.glulam, true); hullRoof(q, 0, 0.45, -1.1, 0.86, 0.33, 0.17, { far: true }); for (const x of [-0.6, 0.6]) q.shell('tb', 0.03, 0.4, 0.03, x, 0.07, -0.92, P4.glulamD); q.box(0.6, 0.09, 0.02, 0, 0.475, -0.76, 0xffd890, 'neon'); for (let k = 0; k < 5; k++) q.shell('b', 0.06, 0.13, 0.05, -0.44 + k * 0.22, 0.07, -1.1, cloth(4, k + v));
  { const g = q.sub(1.16, -1.06, 0.3); g.shell('b', 0.17, 0.12, 0.44, 0, 0.03, -0.02, [0x3e6a8a, 0xb8583a, 0x4f7a5a][v]); g.shell('b', 0.14, 0.07, 0.2, 0, 0.15, -0.1, PAND); g.shell('b', 0.14, 0.05, 0.11, 0, 0.15, 0.13, P4.glass); } for (const [x, z, c] of [[-0.9, 1.24, 0], [1.33, 0.62, 3], [0.62, 0.3, 1], [-0.72, -0.72, 2], [0.86, -0.82, 4]]) q.shell('b', 0.055, 0.17, 0.045, x, 0, z, cloth(4, c)); q.shell('b', 0.36, 0.2, 0.04, -1.17, 0.05, -1.12, PAND);
  for (const [x, z, h, s, r] of [[-1.26, -1.26, 0.86, 1, 2.2], [1.26, 0.2, 0.72, 2, 0.3], [-1.26, -0.32, 0.7, 3, 3.0], [0.98, -1.26, 0.9, 4, 1.9]]) cocotier(q, x, z, h, 1700 + s, { far: true, lean: 0.03, ry: r, crown: 0.17 });
}

// ---------- Âge 5 : l'anémone qui donne la parole ----------

/** Un long tentacule : une ligne de points, du corps au bout, qui s'amincit ; ses perles de lumière sur le dessus. 10 triangles par tronçon, 8 par perle */
function arm(f: Lean, P: V3[], r0: number, r1: number, c: number, spots: number, far = false) {
  const n = P.length - 1; for (let i = 0; i < n; i++) limb(f, P[i], P[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, i % 2 ? c : dark(c, 0.95), far ? 3 : 5);
  if (!far) for (let i = 1; i < n; i++) { const r = r0 + ((r1 - r0) * i) / n; f.add(new THREE.OctahedronGeometry(r * 0.55), P[i][0], P[i][1] + r * 0.85, P[i][2], spots, 'neon'); }
}
/** Micro : la tige et la boule. 14 triangles */
function mic(f: Lean, a: V3, b: V3, s = 1) { f.tube(a, b, 0.006 * s, 0x3a3648, false, 4); f.add(new THREE.OctahedronGeometry(0.015 * s), b[0], b[1], b[2], P5.nacre); }
/** Ce que dit chacun, en lumière au-dessus de lui : poisson, noix, maison, cœur, éclair, étoile, vague, point d'interrogation. Une ligne brisée ou un aplat, vu des deux côtés */
const WORDS: [number, number][][][] = [
  [[[-0.05, 0], [-0.01, -0.024], [0.03, 0], [-0.01, 0.024]], [[0.025, 0], [0.055, -0.022], [0.055, 0.022]]], [[[-0.03, 0], [-0.015, -0.028], [0.015, -0.028], [0.03, 0], [0.015, 0.028], [-0.015, 0.028]]], [[[-0.03, -0.03], [0.03, -0.03], [0.03, 0.006], [-0.03, 0.006]], [[-0.042, 0.006], [0.042, 0.006], [0, 0.044]]],
  [[[0, -0.038], [0.04, 0.008], [0.022, 0.03], [0, 0.014], [-0.022, 0.03], [-0.04, 0.008]]], [[[0.012, 0.042], [-0.026, -0.002], [0.002, -0.002]], [[-0.012, -0.042], [0.026, 0.004], [-0.002, 0.004]]], [[[0, 0.045], [-0.011, 0.011], [-0.045, 0], [-0.011, -0.011], [0, -0.045], [0.011, -0.011], [0.045, 0], [0.011, 0.011]]],
  [[[-0.045, -0.02], [-0.02, 0.02], [0.0, -0.02]], [[0.0, -0.02], [0.025, 0.02], [0.05, -0.02]]], [[[-0.008, -0.036], [0.008, -0.036], [0.008, -0.02], [-0.008, -0.02]], [[-0.008, -0.012], [0.008, -0.012], [0.026, 0.016], [0.012, 0.04], [-0.016, 0.04], [-0.026, 0.018], [0.004, 0.018]]],
];
function word(f: Lean, x: number, y: number, z: number, ry: number, k: number, c: number, s = 1) {
  const g = up(f.sub(x, z, ry), y); for (const P of WORDS[k % 8]) { const m = P.reduce((a, b) => [a[0] + b[0] / P.length, a[1] + b[1] / P.length], [0, 0]), o: number[] = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; for (const [u, w] of [[a, b], [b, a]]) o.push(m[0] * s, m[1] * s, 0, u[0] * s, u[1] * s, 0, w[0] * s, w[1] * s, 0); } soup(g, o, 0, 0, 0, c, 'neon' as Glow); }
}

/** Poisson-clown : le corps orange, ses deux bandes blanches, la queue. 24 triangles. Nage vers +x local */
function clown(f: Lean, x: number, y: number, z: number, ry: number, s = 1) { const g = up(f.sub(x, z, ry, s), y / s); g.add(new THREE.OctahedronGeometry(0.024).scale(1.5, 0.85, 0.5), 0, 0, 0, 0xe8853a); for (const [u, h] of [[0.013, 0.016], [-0.012, 0.018]]) g.shell('tb', 0.007, h * 1.7, 0.02, u, -h * 0.85, 0, 0xf8f4ec); facet(g, [[-0.028, 0, 0], [-0.054, 0.018, 0], [-0.054, -0.018, 0]], 0xe8853a, true); }

function anemone(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), SK = [0xe6a496, 0xe8c08a, 0xb4c88e][v], SK2 = dark(SK, 0.82), TIP = [0xffe0c8, 0xfff0c0, 0xf0ffd0][v], sh = [P5.shell, 0xf2ece2, 0xece8f2][v], neon = P5.neon, pearl = P5.neon2, TALK = [pearl, 0xffb8a0, 0xffe08a, 0xd8c8ff], still5 = still(K);
  // le sol : trois couronnes de dalles de nacre, le compas d'étoiles au bord de l'anneau des danses, les quatre allées
  f.add(new THREE.CircleGeometry(1.1, 28).rotateX(-PI / 2), 0, 0.002, 0, dark(P5.shellD, 0.8)); for (const s of [-1, 1]) soil(f, [[s * 1.2, 1.2, 0.27]], P5.shellD, 1810 + s); for (let k = 0; k < 18; k++) { const a = (k / 18) * PI * 2, b = ((k + 1) / 18) * PI * 2 - 0.02; f.add(sector(0.36, 0.8, 0, 0, a, b, 1, 't'), 0, 0.004, 0, k % 2 ? sh : dark(sh, 0.95)); f.add(sector(0.815, 1.08, 0, 0, a, b, 1, 't'), 0, 0.003, 0, k % 2 ? P5.shellD : dark(P5.shellD, 0.94)); }
  f.add(new THREE.CircleGeometry(0.35, 14).rotateX(-PI / 2), 0, 0.005, 0, P5.pearlGlass); starRing(f, 0, 0.008, 0, 1.1, { t: 0.007, ticks: false }); for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, b = k % 4 === 0, l = b ? 0.09 : k % 2 === 0 ? 0.06 : 0.03, g = f.sub(...at(a, 1.08 - l / 2), a); g.plate(b ? 0.02 : 0.009, 0.003, l, 0, 0.004, 0, k % 2 ? neon : pearl, 'neon'); }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) { const g = f.sub(...at((k * PI) / 2, 1.18 + i * 0.125), (k * PI) / 2); g.shell('b', 0.42, 0.006, 0.115, 0, 0, 0, i % 2 ? sh : P5.shellD); }

  // l'anémone : le pied, la colonne, la lèvre, le disque et la bouche ; deux couronnes de tentacules au bout allumé
  { const prof: [number, number][] = [[0.3, 0.012], [0.225, 0.08], [0.19, 0.2], [0.215, 0.31], [0.275, 0.375]]; for (let i = 0; i < 4; i++) f.wall(prof[i + 1][0], prof[i][0], prof[i + 1][1] - prof[i][1], 14, 0, prof[i][1], 0, i % 2 ? SK2 : SK); f.add(new THREE.CylinderGeometry(0.275, 0.1, 0.035, 14, 1, true).scale(-1, 1, 1), 0, 0.3575, 0, dark(SK, 0.74)); f.add(new THREE.TorusGeometry(0.1, 0.022, 5, 12).rotateX(PI / 2), 0, 0.352, 0, TIP); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2 + 0.2, [x, z] = at(a, k % 2 ? 0.2 : 0.232); f.add(new THREE.OctahedronGeometry(0.015), x, k % 2 ? 0.245 : 0.09, z, k % 2 ? TIP : pearl, 'neon'); } }
  for (const [n, r0, out, h, w] of [[9, 0.16, 0.06, 0.13, 0.026], [16, 0.235, 0.12, 0.17, 0.026]]) for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + r0, d = (H(k, n) - 0.5) * 0.5, q = h * (0.8 + H(k, n + 1) * 0.45), P = (r: number, y: number, e: number): V3 => { const [x, z] = at(a + e, r); return [x, y, z]; }, A0 = P(r0, 0.362, 0), B0 = P(r0 + out * 0.75, 0.362 + q * 0.6, d * 0.3), C0 = P(r0 + out, 0.362 + q, d); limb(f, A0, B0, w, w * 0.8, k % 2 ? SK : dark(SK, 1.08), 5); limb(f, B0, C0, w * 0.8, w * 0.55, k % 2 ? SK : dark(SK, 1.08), 5); f.add(new THREE.OctahedronGeometry(w * 0.85), ...C0, TIP, 'neon'); }
  // celui qui a parlé trop longtemps : avalé, les jambes en l'air ; il parle encore, son micro dépasse
  { const legs = (q: Lean, s: number) => { const c = s > 0 ? 0xa8744c : 0xf4efe4; limb(q, [s * 0.03, 0.35, 0], [s * 0.07, 0.6, 0.03], 0.04, 0.032, 0xf4efe4, 6); limb(q, [s * 0.07, 0.6, 0.03], [s * 0.075, 0.76, -0.05], 0.03, 0.024, c, 6); q.shell('', 0.046, 0.032, 0.1, s * 0.075, 0.755, -0.022, s > 0 ? 0xa8744c : 0x4a3f7a); }; for (const s of [-1, 1]) { if (K.fan) K.fan((q) => legs(f.on(q, [0, 0, 0]), s), f.w(s * 0.026, 0.37, 0), [1, 0, 0], 0.22, 2.6, s * 1.5); else legs(f, s); } limb(f, [-0.06, 0.35, 0.04], [-0.1, 0.5, 0.09], 0.016, 0.012, 0xf0e2c0, 4); mic(f, [-0.1, 0.49, 0.09], [-0.1, 0.55, 0.11], 1.6); word(f, 0.02, 0.96, 0, 0.6, 4, 0xffb8a0, 2.1); f.shell('', 0.046, 0.032, 0.1, 0.2, 0.82, 0.1, 0x4a3f7a, false, 0.7, 0.8); }
  // les longs tentacules, chacun son micro tendu à son orateur, chacun sa parole en l'air au-dessus de lui
  const A = [0.4, 1.12, 1.95, 2.7, 3.56, 4.3, 5.05, 5.85], POSE: { L?: V3; R?: V3 }[] = [{ L: [-0.1, 0.18, 0.02], R: [0.1, 0.2, 0.02] }, { R: [0.06, 0.24, 0.03] }, { L: [-0.05, 0.14, 0.05], R: [0.05, 0.14, 0.05] }, { L: [-0.07, 0.23, 0.02], R: [0.07, 0.23, 0.02] }, { R: [0.03, 0.18, 0.07] }, { L: [-0.09, 0.12, 0.05] }, { L: [-0.03, 0.12, 0.05], R: [0.1, 0.16, 0.03] }, { L: [-0.06, 0.23, 0.02], R: [0.05, 0.11, 0.05] }];
  A.forEach((a, k) => {
    const hi = 0.3 + (k % 3) * 0.07, w = (k % 2 ? 1 : -1) * 0.13, pt = (r: number, y: number, d: number): V3 => { const [x, z] = at(a + d, r); return [x, y, z]; };
    arm(f, Array.from({ length: 6 }, (_, i) => { const t = i / 5; return pt(0.25 + 0.32 * t, (1 - t) * (1 - t) * 0.37 + 2 * t * (1 - t) * (0.64 + hi * 0.45) + t * t * 0.235, w * Math.sin(PI * t) * 0.8); }), 0.034, 0.012, k % 2 ? SK : dark(SK, 1.08), k % 2 ? TIP : pearl);
    const [x, z] = at(a, 0.68), g = f.sub(x, z, a + PI), P = POSE[k]; g.wall(0.055, 0.065, 0.045, 8, 0, 0, 0, sh); g.add(new THREE.CircleGeometry(0.055, 8).rotateX(-PI / 2), 0, 0.0455, 0, P5.weave); g.wall(0.0665, 0.0665, 0.006, 8, 0, 0.012, 0, TALK[k % 4], 'neon');
    mic(f, pt(0.565, 0.24, 0), pt(0.628, 0.2, 0)); folk(k % 3 ? still5 : K, g, 0, 0, 0, cloth(5, k + v), { y: 0.046, long: k % 2 === 1, L: P.L && [P.L[0], P.L[1] + 0.046, P.L[2]], R: P.R && [P.R[0], P.R[1] + 0.046, P.R[2]], hair: k === 5 ? 0xd8d2c8 : undefined, work: k % 3 === 0 ? { s: 1, amp: 0.35, freq: 1.1, phase: k } : undefined });
    word(f, ...((): [number, number, number] => { const [u, w2] = at(a, 0.74); return [u, 0.39 + (k % 2) * 0.07, w2]; })(), 0.6, k, TALK[k % 4], 1.7);
  });
  // les poissons-clowns, chez eux : la ronde autour de la couronne, et ceux qui regardent entre les tentacules
  { const pv = f.w(0, 0.66, 0), F = f.on(K.turn(pv, [0, 1, 0], 0.4), pv); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2, [x, z] = at(a, 0.4 + (k % 3) * 0.03); clown(F, x, 0.62 + (k % 2) * 0.06, z, a, k ? 1 : 1.5); } } clown(f, 0.12, 0.45, 0.2, -1.2, 1.2); clown(f, -0.19, 0.44, 0.12, -2.2, 1);

  // devant, le grand sablier de nacre, presque vide ; la greffière le montre du doigt, et le suivant déchire la moitié de son discours
  { const [x, z] = at(0.02, 0.5), g = f.sub(x, z, 0.1); g.cup(0.075, 0.085, 0.03, 10, 0, 0, 0, sh); g.cup(0.075, 0.075, 0.02, 10, 0, 0.28, 0, sh); for (let k = 0; k < 3; k++) { const [u, w] = at(k * 2.1 + 0.5, 0.066); g.wall(0.007, 0.007, 0.25, 4, u, 0.03, w, P5.nacre); } g.wall(0.012, 0.055, 0.125, 10, 0, 0.03, 0, P5.pearlGlass); g.wall(0.055, 0.012, 0.125, 10, 0, 0.155, 0, P5.pearlGlass); g.cone(0.0585, 0.075, 10, 0, 0.03, 0, pearl, 'neon'); g.wall(0.0345, 0.0255, 0.025, 10, 0, 0.187, 0, pearl, 'neon'); g.add(new THREE.TorusGeometry(0.077, 0.005, 3, 12).rotateX(PI / 2), 0, 0.302, 0, neon, 'neon');
    folk(K, f, x - 0.14, z - 0.02, 0.5, 0x4a3f7a, { long: true, R: [0.1, 0.17, 0.03], L: [-0.04, 0.23, 0.05], work: { s: -1, amp: 0.4, freq: 1.6 } }); const h = folk(still5, f, x + 0.03, z + 0.29, PI - 0.2, cloth(5, 6), { L: [-0.05, 0.14, 0.06], R: [0.05, 0.16, 0.06] }); for (const s of [-1, 1]) facet(h, [[s * 0.012, 0.12, 0.075], [s * 0.07, 0.11, 0.065], [s * 0.078, 0.2, 0.065], [s * 0.03, 0.205, 0.075]], 0xf6f2ea, true); for (const [u, w, a] of [[0.05, 0.1, 0.4], [-0.09, 0.08, 1.2], [0.1, -0.02, 2.2]]) h.add(new THREE.PlaneGeometry(0.045, 0.034).rotateX(-PI / 2), u, 0.011, w, 0xf6f2ea, false, 0, 0, a); }

  // les gradins du fond, en deux arcs : on s'y bouche les oreilles, on y dort, une vieille dame note tout
  const rows: [number, number][] = [[1.95, 2.86], [3.42, 4.33]]; for (const [a0, a1] of rows) { f.add(sector(1.16, 1.46, 0, 0.05, a0, a1, 6, 'toi'), 0, 0, 0, sh); f.add(sector(1.31, 1.46, 0.05, 0.1, a0, a1, 6, 'toi'), 0, 0, 0, P5.weave); f.add(sector(1.157, 1.163, 0.03, 0.036, a0, a1, 6, 'ti'), 0, 0, 0, neon, 'neon'); for (const a of [a0, a1]) for (const r of [1.235, 1.385]) { const [x, z] = at(a, r); f.shell('b', 0.05, r > 1.3 ? 0.13 : 0.08, 0.13, x, 0, z, sh, false, 0, a); } }
  const SEAT: [number, number, number, V3?, V3?][] = [[2.06, 0, 0, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [2.22, 0, 1], [2.62, 0, 3, [-0.05, 0.2, 0.02], [0.05, 0.2, 0.02]], [2.1, 1, 4], [2.32, 1, 5, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [2.74, 1, 7, undefined, [0.05, 0.2, 0.03]], [3.52, 0, 8, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [4.22, 0, 10, [-0.02, 0.07, 0.06], [0.03, 0.08, 0.06]], [4.1, 1, 12, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [4.25, 1, 13]];
  for (const [a, up1, i, L, R] of SEAT) { const y = up1 ? 0.102 : 0.052, [x, z] = at(a, up1 ? 1.375 : 1.225), add = (q?: V3): V3 | undefined => q && [q[0], q[1] + y, q[2]]; folk(still5, f, x, z, a + PI, cloth(5, i + v), { sit: true, y: y + 0.012, L: add(L), R: add(R), long: i % 3 === 0, hair: i === 10 ? 0xd8d2c8 : undefined }); } { const g = f.sub(...at(4.22, 1.225), 4.22 + PI); g.box(0.05, 0.004, 0.036, 0, 0.125, 0.07, 0xf6f2ea); }
  // le dormeur du premier rang, sa conque sur l'oreille
  { const [x, z] = at(3.68, 1.24), g = f.sub(x, z, 3.68 + PI / 2); g.shell('b', 0.05, 0.034, 0.1, 0, 0.052, 0, cloth(5, 3)); for (const s of [-1, 1]) g.shell('b', 0.02, 0.022, 0.09, s * 0.014, 0.052, 0.09, 0x4a4a52); g.shell('b', 0.034, 0.034, 0.034, 0, 0.056, -0.068, 0x9a6a44); g.add(new THREE.ConeGeometry(0.018, 0.05, 6).rotateZ(PI / 2), 0.012, 0.1, -0.068, P5.nacre); }

  // devant : deux jardins bas, taros et algues autour de leur bassin, des enfants qui ont trouvé mieux à faire
  for (const s of [-1, 1]) { const x = s * 1.2, z = 1.2; f.wall(0.2, 0.215, 0.035, 12, x, 0, z, sh); f.add(new THREE.RingGeometry(0.17, 0.2, 12).rotateX(-PI / 2), x, 0.035, z, sh); f.add(discWater(0.172, 12), x, 0.027, z, 0x5f8fa8); f.add(new THREE.TorusGeometry(0.202, 0.005, 3, 14).rotateX(PI / 2), x, 0.03, z, neon, 'neon'); for (let k = 0; k < 5; k++) { const a = k * 1.25 + s, [u, w] = at(a, 0.11); f.add(new THREE.CircleGeometry(0.03, 6).rotateX(-PI / 2), x + u, 0.031, z + w, k % 2 ? P5.algae : 0x7aa860); if (k % 2) f.add(new THREE.OctahedronGeometry(0.012), x + u, 0.04, z + w, 0xf4d8e4); } for (let k = 0; k < 4; k++) { const [u, w] = at(k * 1.4 + 0.5, 0.265); fern(f, x + u, z + w, 0.055, k + 5, k % 2 ? P5.algae : 0x4f8a3e); } }
  kid(K, f, -0.86, 1.3, 1.9, cloth(5, 2), { R: [0.04, 0.17, 0.07], work: { s: 1, amp: 0.4, freq: 1.2 } }); kid(K, f, 0.72, 1.32, -0.6, cloth(5, 4), { sit: true, y: 0.02 }); { const g = f.sub(0.63, 1.38, 0.6); for (let k = 0; k < 3; k++) nut(g, k * 0.05 - 0.05, 0, (k % 2) * 0.03); } folk(K, f, -0.52, 1.36, 0.9, cloth(5, 1), { L: [-0.03, 0.18, 0.0], R: [0.03, 0.18, 0.0], step: 0.03 }); folk(K, f, 0.14, 1.32, PI, cloth(5, 3), { L: [-0.05, 0.13, 0.04], long: true });
  { const g = f.sub(1.38, 0.24); gourd(g, 0, 0, 0, 1.2); gourd(g, 0.05, 0, 0.05, 0.9, 0x9a6a34); }
  // les deux voiles solaires, les cocotiers du fond, les lampes de perle, un peu de sable au pied
  soil(f, [[-1.34, -0.34, 0.11], [1.34, -0.34, 0.11]], P5.shellD, 1805); solarSail(f, -1.34, 0, -0.34, 0.72, { ry: 0.5, mast: 0.3 }); solarSail(f, 1.34, 0, -0.34, 0.72, { ry: PI - 0.5, mast: 0.3 });
  for (const [x, z, h, s, r] of [[-1.38, -1.36, 0.88, 1, 2.4], [1.38, -1.38, 0.94, 2, 1.7]]) cocotier(f, x, z, h, 1800 + s, { lean: 0.05, ry: r }); for (const [x, z] of [[-1.38, 0.42], [1.38, 0.42], [-0.34, 1.42], [0.36, 1.42], [-0.36, -1.42], [0.36, -1.42]]) lamp5(f, x, z, 0.24);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(sector(0, 1.1, 0, 0, 0, PI * 2, 14, 't'), 0, 0.004, 0, sh); q.add(sector(1.08, 1.11, 0, 0.008, 0, PI * 2, 14, 't'), 0, 0, 0, neon, 'neon'); for (let k = 0; k < 4; k++) { const g = q.sub(...at((k * PI) / 2, 1.28), (k * PI) / 2); g.shell('b', 0.42, 0.006, 0.38, 0, 0, 0, P5.shellD); }
  q.wall(0.19, 0.3, 0.2, 7, 0, 0.01, 0, SK2); q.wall(0.275, 0.19, 0.165, 7, 0, 0.21, 0, SK); q.add(new THREE.CircleGeometry(0.27, 7).rotateX(-PI / 2), 0, 0.37, 0, dark(SK, 0.74)); for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2, [x, z] = at(a, 0.22), [x2, z2] = at(a, 0.33); q.tube([x, 0.36, z], [x2, 0.56, z2], 0.026, SK, false, 3); q.add(new THREE.OctahedronGeometry(0.03), x2, 0.56, z2, TIP, 'neon'); } for (const s of [-1, 1]) q.tube([s * 0.03, 0.35, 0], [s * 0.075, 0.76, 0], 0.032, 0xf4efe4, false, 3); q.wall(0.06, 0.07, 0.3, 6, 0.01, 0, 0.5, pearl, 'neon');
  A.forEach((a, k) => { const hi = 0.3 + (k % 3) * 0.07, w = (k % 2 ? 1 : -1) * 0.13, pt = (r: number, y: number, d: number): V3 => { const [x, z] = at(a + d, r); return [x, y, z]; }; arm(q, [pt(0.255, 0.375, 0), pt(0.42, 0.4 + hi * 0.4, w * 0.9), pt(0.6, 0.22, 0)], 0.036, 0.016, SK, neon, true); const [x, z] = at(a, 0.68); q.shell('b', 0.055, 0.2, 0.045, x, 0.01, z, cloth(5, k + v)); if (k % 2) q.box(0.09, 0.06, 0.006, ...at3(a, 0.74, 0.4), TALK[k % 4], 'neon'); });
  for (const [a0, a1] of rows) { q.add(sector(1.16, 1.46, 0, 0.05, a0, a1, 4, 'toi'), 0, 0, 0, sh); q.add(sector(1.31, 1.46, 0.05, 0.1, a0, a1, 4, 'toi'), 0, 0, 0, P5.weave); } for (const [a, u, i] of SEAT) if (i % 2 === 0) { const [x, z] = at(a, u ? 1.375 : 1.225); q.shell('b', 0.055, 0.14, 0.05, x, u ? 0.1 : 0.05, z, cloth(5, i + v)); }
  for (const s of [-1, 1]) { q.wall(0.2, 0.215, 0.035, 8, s * 1.2, 0, 1.2, sh); q.add(new THREE.CircleGeometry(0.2, 8).rotateX(-PI / 2), s * 1.2, 0.034, 1.2, 0x5f8fa8); solarSail(q, s * 1.24, 0, -0.34, 0.68, { ry: s < 0 ? 0.5 : PI - 0.5, mast: 0.3, far: true }); } cocotier(q, -1.26, -1.26, 0.88, 1801, { far: true, lean: 0.03, ry: 2.4, crown: 0.17 }); cocotier(q, 1.26, -1.26, 0.94, 1802, { far: true, lean: 0.03, ry: 1.7, crown: 0.17 });
}
const at3 = (a: number, r: number, y: number): V3 => { const [x, z] = at(a, r); return [x, y, z]; };

export const MODELS: MahinaMaquettes = { gather: { size: 3, ages: { 0: firstNight, 1: greatBird, 2: buriedFeast, 3: soldRoof, 4: greatMat, 5: anemone } } };
