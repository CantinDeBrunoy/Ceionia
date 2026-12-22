import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, tubeW, type ModelKit, PI } from './frame';
import { C, GRASSD, LEAF, H, dk, mason } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * Les bureaux (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 1a, 22 déc. 2026), de -1 à 1, façade vers +z.
 * Dessinés à leur taille : ils échappent à l'agrandissement `UPSCALE` des autres âges de l'atelier.
 * - Âge moderne : la tour de verre de six étages sur son socle, les fenêtres allumées au hasard, la nacelle du laveur de
 *   vitres qui se balance, le toit-terrasse de la cafétéria et ses parasols ; sur le parvis, la fontaine et ses bancs, le
 *   camion de restauration et sa file, l'arrêt de bus, les vélos, les mâts aux couleurs du village.
 * - Futur, la tour de bureaux : les étages qui tournent un peu l'un sur l'autre en s'affinant, les jardins suspendus tous
 *   les six étages, l'anneau de lumière, la flèche et l'enseigne qui tourne au sommet, le drone qui fait sa ronde, la
 *   plate-forme du taxi volant sur le socle, le parvis planté et la navette autonome. Le nombre d'étages suit le rang de la
 *   tour dans la ligne d'horizon (`tier`, voir skylineTier) : les plus hautes au centre d'affaires
 */
const GLASS4 = [0x6a8aa8, 0x5a8a8a, 0x7a8aa0], ACC4 = [0xf28a3c, 0x2ab0b0, 0xd84a3e];
const GLASS5 = [0x5a8aa8, 0x4a8a9a, 0x6a88a8], NEON5 = [0x5ae0f0, 0xf05ab8, 0x7af0b0];
const PAVE = 0xc4c0b8, BAND = 0xd8dce2, LIT = 0xfff1c9, WHITE = 0xf4f6f8, STEEL = 0x8a8f96, WATER = 0x6ab0d8;

/** Arbre en bac : tronc, houppier rond */
function treeBox(f: Fr, x: number, z: number, k = 1, leaf = LEAF) {
  f.box(0.1 * k, 0.05, 0.1 * k, x, 0, z, 0x9a9690);
  f.cyl(0.008, 0.012, 0.12 * k, 5, x, 0.05, z, 0x6a4a30);
  f.ball(0.07 * k, x, 0.05 + 0.15 * k, z, leaf, false, 1, 1.1, 1);
}
/** Banc de parc, tourné de `ry` (on s'y assoit face à +z local) */
function bench(f: Fr, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry);
  g.box(0.12, 0.01, 0.035, 0, 0.04, 0, C.wood); g.box(0.12, 0.03, 0.008, 0, 0.05, -0.016, C.wood);
  for (const s of [-1, 1]) g.box(0.008, 0.04, 0.03, s * 0.05, 0, 0, 0x3c3c40);
}

/** Âge moderne : l'immeuble de bureaux */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), glass = GLASS4[v], accent = ACC4[v];
  // le parvis dallé, ses joints, la pelouse en bordure
  f.box(1.84, 0.006, 1.1, 0, -0.002, 0.36, PAVE);
  for (let i = 0; i < 10; i++) f.box(0.004, 0.004, 1.1, -0.82 + i * 0.18, 0.002, 0.36, dk(PAVE, 0.9));
  for (let j = 0; j < 5; j++) f.box(1.84, 0.004, 0.004, 0, 0.002, -0.1 + j * 0.22, dk(PAVE, 0.9));
  // le socle : hall vitré allumé, auvent, porte à tambour, et l'aile de la cafétéria à droite
  const tx = -0.18, tz = -0.55, TW = 0.8, TD = 0.6, PH = 0.24, FH = 0.2, N = 6;
  f.box(TW, PH, TD, tx, 0, tz, 0x3a4048); f.box(TW - 0.02, PH - 0.04, TD + 0.004, tx, 0.02, tz, 0xbfe0ee, true);
  for (let k = 0; k <= 8; k++) f.box(0.01, PH - 0.02, TD + 0.008, tx - TW / 2 + k * TW / 8, 0.01, tz, 0x3a4048);
  f.box(0.36, 0.014, 0.16, tx, PH - 0.02, tz + TD / 2 + 0.07, 0x3a4048);
  for (const s of [-1, 1]) f.box(0.01, PH - 0.02, 0.01, tx + s * 0.16, 0, tz + TD / 2 + 0.14, STEEL);
  f.cyl(0.05, 0.05, 0.15, 10, tx, 0, tz + TD / 2 + 0.02, 0xbfe0ee, true); f.cyl(0.054, 0.054, 0.01, 10, tx, 0.15, tz + TD / 2 + 0.02, 0x3a4048);
  f.box(0.3, 0.05, 0.012, tx, PH + 0.01, tz + TD / 2 + 0.15, accent); for (let k = 0; k < 6; k++) f.box(0.03, 0.026, 0.004, tx - 0.11 + k * 0.044, PH + 0.022, tz + TD / 2 + 0.158, C.white, true);
  const ax = 0.56, aw = 0.6;
  f.box(aw, PH, 0.5, ax, 0, -0.6, 0xe8eaee); f.box(aw - 0.04, 0.12, 0.004, ax, 0.06, -0.348, 0xbfe0ee, true);
  for (let k = 0; k <= 5; k++) f.box(0.012, 0.14, 0.008, ax - aw / 2 + 0.02 + k * (aw - 0.04) / 5, 0.05, -0.345, 0xd8dde2);
  f.box(aw + 0.01, 0.02, 0.51, ax, PH, -0.6, BAND);
  // le toit-terrasse de la cafétéria : garde-corps de verre, parasols, tables, les employés à la pause, les bacs plantés
  f.box(aw - 0.02, 0.04, 0.004, ax, PH + 0.02, -0.352, 0xcfeaf4);
  for (const [x, z, c] of [[0.42, -0.52, accent], [0.66, -0.66, C.white], [0.7, -0.44, accent]] as [number, number, number][]) {
    f.cyl(0.004, 0.004, 0.12, 4, x, PH + 0.02, z, STEEL); f.cone(0.07, 0.035, 8, x, PH + 0.13, z, c);
    f.cyl(0.03, 0.03, 0.006, 8, x, PH + 0.06, z, C.white);
  }
  person(f, 0.48, -0.46, PI * 0.8, 0x3a3a48, { y: PH + 0.02, hat: 'none' }); person(f, 0.62, -0.58, -PI * 0.3, 0x8a4a5a, { y: PH + 0.02, hat: 'none', arms: 'front' });
  for (let k = 0; k < 4; k++) { f.box(0.08, 0.04, 0.05, 0.32 + k * 0.15, PH + 0.02, -0.8, 0x9a9690); f.ball(0.035, 0.32 + k * 0.15, PH + 0.08, -0.8, dk(LEAF, 0.9 + H(k, 3) * 0.2), false, 1.2, 0.8, 1); }
  // la tour : six étages de verre, bandeaux de planchers, montants, fenêtres allumées au hasard, l'arête de couleur
  const TT = PH + N * FH;
  f.box(TW, N * FH, TD, tx, PH, tz, glass);
  for (let i = 0; i <= N; i++) f.box(TW + 0.008, 0.016, TD + 0.008, tx, PH + i * FH - 0.008, tz, BAND);
  for (let k = 1; k < 10; k++) { const x = tx - TW / 2 + k * TW / 10; f.box(0.008, N * FH, 0.008, x, PH, tz + TD / 2, BAND); }
  for (let k = 1; k < 8; k++) { const z = tz - TD / 2 + k * TD / 8; f.box(0.008, N * FH, 0.008, tx + TW / 2, PH, z, BAND); f.box(0.008, N * FH, 0.008, tx - TW / 2, PH, z, BAND); }
  for (let i = 0; i < N; i++) for (let k = 0; k < 10; k++) {
    const y = PH + i * FH + 0.04, h = H(i * 13 + k, 7 + v);
    if (h < 0.3) f.box(TW / 10 - 0.02, FH - 0.07, 0.004, tx - TW / 2 + (k + 0.5) * TW / 10, y, tz + TD / 2 + 0.002, LIT, true);
    if (k < 8 && H(i * 7 + k, 9 + v) < 0.25) f.box(0.004, FH - 0.07, TD / 8 - 0.02, tx + TW / 2 + 0.002, y, tz - TD / 2 + (k + 0.5) * TD / 8, LIT, true);
  }
  f.box(0.05, N * FH, 0.05, tx + TW / 2 - 0.025, PH, tz + TD / 2 - 0.025, accent);
  // le couronnement : acrotère, local technique à ventelles, enseigne, antenne à feu rouge, le bras du laveur de vitres
  f.box(TW + 0.03, 0.05, TD + 0.03, tx, TT, tz, BAND);
  f.box(0.3, 0.1, 0.24, tx + 0.15, TT + 0.05, tz - 0.1, 0xb8bcc2); for (let k = 0; k < 5; k++) f.box(0.004, 0.08, 0.242, tx + 0.03 + k * 0.06, TT + 0.06, tz - 0.1, STEEL);
  f.cyl(0.05, 0.05, 0.016, 10, tx + 0.15, TT + 0.15, tz - 0.1, 0x5d6168);
  f.box(0.4, 0.07, 0.014, tx - 0.12, TT + 0.05, tz + TD / 2 - 0.01, accent); for (let k = 0; k < 7; k++) f.box(0.034, 0.036, 0.004, tx - 0.26 + k * 0.047, TT + 0.067, tz + TD / 2, C.white, true);
  f.cyl(0.006, 0.006, 0.3, 4, tx - 0.3, TT + 0.05, tz - 0.18, STEEL); f.box(0.016, 0.016, 0.016, tx - 0.3, TT + 0.35, tz - 0.18, 0xff4a3a, true);
  const nx = tx + 0.12, nz = tz + TD / 2 + 0.05;
  f.box(0.02, 0.08, 0.02, nx, TT + 0.05, nz - 0.07, 0x5d6168); f.box(0.02, 0.02, 0.1, nx, TT + 0.12, nz - 0.03, 0x5d6168);
  // la nacelle du laveur de vitres, pendue à ses câbles, qui se balance devant le quatrième étage
  { const pv = f.w(nx, TT + 0.12, nz), g = f.on(K.sway(pv, [1, 0, 0], 0.04, 0.35), pv), ny = PH + 3.4 * FH;
    for (const s of [-1, 1]) tubeW(g.p, g.w(nx + s * 0.06, TT + 0.12, nz), g.w(nx + s * 0.06, ny + 0.06, nz), 0.002, 0x2a2a2a, false, 3);
    g.box(0.16, 0.012, 0.05, nx, ny, nz, 0x5d6168); g.box(0.16, 0.05, 0.004, nx, ny, nz + 0.023, 0xf2c23a);
    person(g, nx + 0.03, nz - 0.005, PI, 0x3a5a8a, { y: ny + 0.01, arms: 'front', hat: 'helmet', hatColor: 0xf2c23a });
    g.box(0.006, 0.006, 0.05, nx + 0.03, ny + 0.12, nz - 0.03, C.wood); }
  // la fontaine ronde et ses jets, les bancs autour ; les mâts aux couleurs du village
  const fx = -0.2, fz = 0.28;
  f.cyl(0.18, 0.19, 0.05, 16, fx, 0, fz, 0xd8d4cc); f.cyl(0.16, 0.16, 0.004, 16, fx, 0.046, fz, WATER);
  f.cyl(0.03, 0.04, 0.09, 8, fx, 0.04, fz, 0xd8d4cc); f.cyl(0.06, 0.05, 0.016, 10, fx, 0.13, fz, 0xd8d4cc);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; tubeW(p, f.w(fx + Math.cos(a) * 0.05, 0.15, fz + Math.sin(a) * 0.05), f.w(fx + Math.cos(a) * 0.12, 0.06, fz + Math.sin(a) * 0.12), 0.004, 0xcfeaf4, false, 3); }
  f.cone(0.012, 0.08, 5, fx, 0.15, fz, 0xcfeaf4);
  for (const a of [0.6, 2.5, -0.9]) bench(f, fx + Math.sin(a) * 0.3, fz + Math.cos(a) * 0.3, a + PI);
  person(f, fx + Math.sin(0.6) * 0.31, fz + Math.cos(0.6) * 0.31, 0.6, 0x2a2a30, { hat: 'none' });
  for (let k = 0; k < 3; k++) {
    const x = -0.72 + k * 0.08, z = 0.02;
    f.cyl(0.004, 0.005, 0.5, 4, x, 0, z, 0xc4cad2);
    // (drapeaux immobiles : quatre pièces qui bougent par bâtiment coûtaient trop, de loin, dans une rue de bureaux)
    f.box(0.08, 0.05, 0.004, x + 0.042, 0.42, z, TEAM_FLAG);
  }
  // le camion de restauration, son auvent et sa file ; l'arrêt de bus et son abri ; les vélos ; les arbres en bac
  { const g = f.sub(0.56, 0.36, 0);
    g.box(0.3, 0.14, 0.13, 0, 0.03, 0, [0xf2c23a, 0xe86a5a, 0x7ac0a0][v]); g.box(0.07, 0.1, 0.13, 0.17, 0.03, 0, 0xf4f2ee); g.box(0.04, 0.04, 0.134, 0.19, 0.09, 0, 0x3a4a5a);
    for (const u of [-0.1, 0.12]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 8).rotateX(PI / 2), u, 0.026, s * 0.065, 0x1e1e22);
    g.box(0.16, 0.06, 0.006, -0.03, 0.08, 0.066, 0x3a3030); g.box(0.15, 0.05, 0.004, -0.03, 0.085, 0.069, LIT, true);
    g.add(new THREE.BoxGeometry(0.2, 0.006, 0.08), -0.03, 0.17, 0.1, C.red, false, 0, -0.3);
    g.box(0.06, 0.03, 0.006, -0.03, 0.18, 0.066, C.white); }
  for (const [x, z, c] of [[0.5, 0.56, 0x3a5a8a], [0.6, 0.62, 0x8a4a9a], [0.42, 0.66, 0x4a7a4a]] as [number, number, number][]) person(f, x, z, PI, c, { hat: 'none', arms: x === 0.5 ? 'front' : 'down' });
  const bx = 0.74, bz = 0.86;
  f.box(0.26, 0.006, 0.08, bx, 0, bz, 0x9a9690);
  for (const s of [-1, 1]) f.box(0.01, 0.16, 0.01, bx + s * 0.12, 0, bz - 0.03, STEEL);
  f.box(0.26, 0.012, 0.09, bx, 0.16, bz, 0x3a4048); f.box(0.24, 0.12, 0.004, bx, 0.03, bz - 0.035, 0xcfeaf4); f.box(0.06, 0.08, 0.004, bx + 0.08, 0.05, bz - 0.032, 0xfff1c9, true);
  f.box(0.18, 0.01, 0.03, bx - 0.02, 0.04, bz - 0.015, STEEL);
  f.cyl(0.005, 0.005, 0.22, 4, bx - 0.16, 0, bz, STEEL); f.cyl(0.03, 0.03, 0.006, 10, bx - 0.16, 0.22, bz, 0x2a8a4a); f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 10).rotateX(PI / 2), bx - 0.16, 0.22, bz, 0x2a8a4a);
  person(f, bx + 0.02, bz - 0.005, 0, 0xd8a84a, { hat: 'none' });
  for (let k = 0; k < 4; k++) {
    const g = f.sub(-0.82 + k * 0.05, 0.66, PI / 2);
    for (const u of [-0.03, 0.03]) g.add(new THREE.TorusGeometry(0.018, 0.003, 3, 8), u, 0.02, 0, 0x2a2a2e);
    g.box(0.06, 0.004, 0.004, 0, 0.035, 0, [0xd8553c, 0x3c7fd8, 0x4fa860, 0xf2c23a][(k + v) % 4]);
  }
  f.box(0.24, 0.006, 0.006, -0.745, 0.01, 0.66, STEEL);
  for (const [x, z] of [[-0.86, 0.24], [0.1, -0.02], [0.86, 0.04], [-0.48, 0.86]]) treeBox(f, x, z, 1, dk(LEAF, 0.92 + H(Math.round(x * 10), 4) * 0.16));
  // seconde passe : lampadaires, le coursier à vélo, la livraison de fontaines à eau, la plaque de la société
  for (const [x, z] of [[0.18, 0.5], [-0.62, 0.42], [0.2, 0.92]]) { f.cyl(0.005, 0.007, 0.34, 5, x, 0, z, STEEL); f.box(0.07, 0.01, 0.024, x - 0.025, 0.34, z, 0x5d6168); f.box(0.06, 0.004, 0.02, x - 0.025, 0.336, z, LIT, true); }
  { const g = f.sub(-0.02, 0.62, -0.4); for (const u of [-0.035, 0.035]) g.add(new THREE.TorusGeometry(0.024, 0.004, 3, 8), u, 0.026, 0, 0x2a2a2e); g.box(0.07, 0.006, 0.006, 0, 0.05, 0, 0xd84a3e); g.box(0.04, 0.035, 0.035, -0.04, 0.07, 0, 0xf2c23a);
    person(g, 0, 0, PI / 2, 0xf2c23a, { y: 0.03, arms: 'front', hat: 'helmet', hatColor: 0x2a2a2e }); }
  for (let k = 0; k < 3; k++) f.cyl(0.018, 0.018, 0.05, 7, 0.16 + k * 0.04, 0, -0.18, 0x6ab0e8);
  mason(K, f, 0.24, -0.16, PI / 2, 0x5a5a60, 0.4, 0, 'cap', 0x3a5a8a);
  f.box(0.12, 0.16, 0.03, tx - 0.32, 0, tz + TD / 2 + 0.16, 0x3a4048); f.box(0.1, 0.04, 0.032, tx - 0.32, 0.1, tz + TD / 2 + 0.16, accent);
  for (let i = 0; i < 12; i++) { const x = -0.94 + H(i, 60) * 0.12, z = -0.3 + H(i, 61) * 0.5; f.cone(0.016, 0.04, 4, x, 0, z, GRASSD); f.box(0.012, 0.012, 0.012, x, 0.04, z, [0xd88ab8, 0xf2e27a, 0xf2f2ee][i % 3]); }
}

/** Futur : la tour de bureaux, haute selon son rang (`tier`) */
function age5(p: Parts, K: ModelKit, v: number, tier: number) {
  const f = new Fr(p), glass = GLASS5[v], neon = NEON5[v];
  const n = [14, 17, 20, 22][tier] + v, FH = 0.2;
  // le parvis clair, ses liserés de lumière, les pelouses
  f.box(1.84, 0.006, 1.84, 0, -0.002, 0, 0xd8dde2);
  for (let i = 0; i < 6; i++) f.box(0.003, 0.004, 1.84, -0.75 + i * 0.3, 0.002, 0, 0xc4cad2);
  for (const s of [-1, 1]) f.box(1.7, 0.004, 0.012, 0, 0.003, 0.5 + s * 0.06, neon, 'neon');
  for (const [x, z] of [[-0.7, 0.72], [0.7, 0.72]]) f.box(0.42, 0.012, 0.3, x, 0, z, 0x7ab06a);
  // le socle : hall vitré sous son auvent courbe, la porte à tambour, l'enseigne de lumière
  const tx = -0.1, tz = -0.22, PW = 1.2, PD = 0.9, PH = 0.26;
  f.box(PW, PH, PD, tx, 0, tz, 0x3a4250); f.box(PW - 0.02, PH - 0.04, PD + 0.004, tx, 0.02, tz, 0xcfeaf4, true);
  for (let k = 0; k <= 10; k++) f.box(0.008, PH - 0.02, PD + 0.008, tx - PW / 2 + k * PW / 10, 0.01, tz, WHITE);
  f.box(PW + 0.02, 0.025, PD + 0.02, tx, PH, tz, WHITE);
  f.add(new THREE.CylinderGeometry(0.3, 0.3, 0.016, 16, 1, false, -PI / 2, PI), tx, PH - 0.04, tz + PD / 2, WHITE);
  f.add(new THREE.CylinderGeometry(0.302, 0.302, 0.006, 16, 1, true, -PI / 2, PI), tx, PH - 0.04, tz + PD / 2, neon, 'neon');
  f.cyl(0.06, 0.06, 0.16, 12, tx, 0, tz + PD / 2 + 0.03, 0xcfeaf4, true); f.cyl(0.064, 0.064, 0.01, 12, tx, 0.16, tz + PD / 2 + 0.03, WHITE);
  // sur le socle : la plate-forme du taxi volant (cercle de lumière, taxi posé), le jardin, la passerelle
  const lx = tx + 0.36, lz = tz + 0.18;
  f.cyl(0.16, 0.16, 0.012, 16, lx, PH + 0.025, lz, 0x3a4250); f.add(new THREE.TorusGeometry(0.13, 0.006, 3, 18).rotateX(PI / 2), lx, PH + 0.04, lz, neon, 'neon');
  f.add(new THREE.SphereGeometry(0.06, 10, 6).scale(1.5, 0.45, 0.8), lx, PH + 0.065, lz, WHITE);
  f.add(new THREE.SphereGeometry(0.04, 8, 5).scale(1.2, 0.7, 0.75), lx + 0.01, PH + 0.08, lz, 0x2a3a4a);
  for (const s of [-1, 1]) f.box(0.16, 0.008, 0.012, lx, PH + 0.075, lz + s * 0.05, dk(WHITE, 0.85));
  for (let k = 0; k < 5; k++) f.ball(0.04, tx - 0.5 + k * 0.08, PH + 0.06, tz + 0.36, dk(LEAF, 0.85 + H(k, 21) * 0.2), false, 1, 0.9, 1);
  // la tour : étages de verre qui tournent en s'affinant, nez de dalle blancs, fenêtres allumées, montants un étage sur deux,
  // un jardin suspendu tous les six étages
  const cx = tx - 0.12, cz = tz - 0.1;
  let y = PH + 0.025;
  for (let i = 0; i < n; i++) {
    const s = 0.62 - (i / n) * 0.2, ry = i * 0.05, garden = i > 0 && i % 6 === 0;
    f.box(s, FH - 0.02, s, cx, y, cz, garden ? 0x3a4a3a : glass, false, 0, ry);
    f.box(s + 0.03, 0.02, s + 0.03, cx, y + FH - 0.02, cz, WHITE, false, 0, ry);
    for (let k = 0; k < 4; k++) {
      const a = ry + (k * PI) / 2, ox = Math.sin(a) * (s / 2 + 0.003), oz = Math.cos(a) * (s / 2 + 0.003);
      if (garden) { f.ball(0.06, cx + ox * 0.85, y + 0.05, cz + oz * 0.85, dk(LEAF, 0.9 + H(i, k) * 0.2), false, 1.4, 0.7, 1.4); continue; }
      const h = H(i * 4 + k, 31 + v), w = s * (0.3 + h * 0.4);
      if (h < 0.75) f.box(w, FH - 0.08, 0.004, cx + ox + Math.cos(a) * (h - 0.5) * s * 0.3, y + 0.04, cz + oz - Math.sin(a) * (h - 0.5) * s * 0.3, LIT, true, 0, a);
      if (i % 2 === 0) for (let j = 1; j < 4; j++) { const u = -s / 2 + (j * s) / 4; f.box(0.008, FH - 0.02, 0.008, cx + ox * 1.01 + Math.cos(a) * u, y, cz + oz * 1.01 - Math.sin(a) * u, 0x2a3040, false, 0, a); }
    }
    y += FH;
  }
  // le sommet : couronne blanche, anneau de lumière, enseigne qui tourne, flèche et son feu
  const top = y;
  f.cyl(0.24, 0.3, 0.08, 4, cx, top, cz, WHITE, false);
  f.add(new THREE.TorusGeometry(0.32, 0.01, 3, 24).rotateX(PI / 2), cx, top + 0.02, cz, neon, 'neon');
  const R = K.turn(f.w(cx, top + 0.2, cz), [0, 1, 0], 0.15), r = f.on(R, f.w(cx, top + 0.2, cz));
  for (const s of [-1, 1]) { r.box(0.2, 0.09, 0.008, cx + s * 0.16, top + 0.15, cz, neon, 'neon', 0, PI / 2); r.box(0.21, 0.1, 0.006, cx + s * 0.155, top + 0.145, cz, 0x2a3040, false, 0, PI / 2); }
  f.cyl(0.008, 0.03, 0.6, 6, cx, top + 0.08, cz, 0xc4cad2); f.ball(0.02, cx, top + 0.7, cz, 0xff4a3a, true);
  // le drone qui fait sa ronde autour de la tour, à mi-hauteur
  const dr = K.turn(f.w(cx, top * 0.55, cz), [0, 1, 0], 0.3);
  dr.box(0.06, 0.016, 0.06, 0.6, 0, 0, 0x3a3f48); dr.box(0.02, 0.012, 0.02, 0.6, -0.014, 0, 0xbff0ff, 0, true);
  for (const [u, w] of [[-0.035, -0.035], [0.035, -0.035], [-0.035, 0.035], [0.035, 0.035]]) dr.cyl(0.02, 0.02, 0.003, 8, 0.6 + u, 0.014, w, 0x9aa3ad);
  // le parvis : arbres, bancs courbes, bornes lumineuses, l'arrêt de la navette autonome, le robot livreur, les passants
  for (const [x, z] of [[-0.84, 0.3], [0.8, 0.3], [-0.84, -0.6], [0.82, -0.5]]) { f.cyl(0.01, 0.014, 0.14, 5, x, 0, z, 0x6a4a30); f.ball(0.09, x, 0.2, z, dk(LEAF, 0.9 + H(Math.round(x * 10), Math.round(z * 10)) * 0.2), false, 1, 1.1, 1); f.cyl(0.08, 0.08, 0.01, 10, x, 0, z, 0x9a9690); }
  for (const x of [-0.5, 0.3]) { f.add(new THREE.TorusGeometry(0.12, 0.016, 3, 12, PI).rotateX(PI / 2), x, 0.04, 0.62, WHITE); f.cyl(0.012, 0.012, 0.03, 5, x, 0, 0.62, 0xc4cad2); }
  for (const x of [-0.3, 0.1, 0.5]) { f.cyl(0.01, 0.012, 0.06, 6, x, 0, 0.36, WHITE); f.cyl(0.011, 0.011, 0.008, 6, x, 0.06, 0.36, neon, 'neon'); }
  { const g = f.sub(0.55, 0.88, 0);
    g.add(new THREE.CapsuleGeometry(0.06, 0.18, 3, 8).rotateZ(PI / 2), 0, 0.08, 0, WHITE);
    g.box(0.2, 0.04, 0.122, 0, 0.08, 0, 0x2a3a4a); g.box(0.24, 0.006, 0.124, 0, 0.03, 0, neon, 'neon');
    for (const u of [-0.08, 0.08]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), u, 0.022, s * 0.058, 0x2a2a2e); }
  f.box(0.012, 0.2, 0.012, 0.22, 0, 0.84, WHITE); f.box(0.08, 0.06, 0.006, 0.22, 0.17, 0.846, neon, 'neon');
  { const g = f.sub(-0.3, 0.12, 0.8); g.box(0.05, 0.04, 0.04, 0, 0.012, 0, WHITE); g.box(0.04, 0.012, 0.034, 0, 0.052, 0, neon, 'neon'); for (const s of [-1, 1]) g.cyl(0.012, 0.012, 0.006, 6, 0, 0.0, s * 0.02, 0x2a2a2e); }
  for (const [x, z, c, ry] of [[0.16, 0.5, 0xd84a8a, PI], [0.0, 0.62, 0x3a5a8a, -2.6], [-0.62, 0.44, 0xf2c23a, 0.6], [0.68, 0.84, 0x7a4a9a, -PI / 2], [0.4, 0.84, 0x2a8a8a, PI / 2]] as [number, number, number, number][]) person(f, x, z, ry, c, { hat: 'none', arms: x === 0 ? 'front' : 'down' });
  mason(K, f, -0.66, 0.2, PI * 0.4, 0xeef0f2, 0.2, 0, 'helmet', neon);
}

/** Version de loin : socle, tour en quelques blocs (même hauteur), sommet */
function far(q: Parts, age: number, v: number, tier: number) {
  const f = new Fr(q);
  if (age === 4) {
    f.box(1.84, 0.006, 1.1, 0, -0.002, 0.36, PAVE);
    f.box(0.8, 1.44, 0.6, -0.18, 0, -0.55, GLASS4[v]);
    for (let i = 1; i <= 6; i += 2) f.box(0.81, 0.02, 0.61, -0.18, 0.24 + i * 0.2, -0.55, BAND);
    f.box(0.83, 0.05, 0.63, -0.18, 1.44, -0.55, BAND); f.box(0.3, 0.1, 0.24, -0.03, 1.49, -0.65, 0xb8bcc2);
    f.box(0.6, 0.26, 0.5, 0.56, 0, -0.6, 0xe8eaee);
    f.cyl(0.18, 0.19, 0.05, 8, -0.2, 0, 0.28, 0xd8d4cc);
    f.box(0.3, 0.17, 0.13, 0.56, 0, 0.36, [0xf2c23a, 0xe86a5a, 0x7ac0a0][v]);
  } else {
    const n = [14, 17, 20, 22][tier] + v, cx = -0.22, cz = -0.32, h = n * 0.2;
    f.box(1.84, 0.006, 1.84, 0, -0.002, 0, 0xd8dde2);
    f.box(1.2, 0.27, 0.9, -0.1, 0, -0.22, 0xa8d4e4); f.box(1.22, 0.025, 0.92, -0.1, 0.26, -0.22, WHITE);
    for (let k = 0; k < 3; k++) {
      const s = 0.62 - (k / 3) * 0.17, y = 0.285 + (k * h) / 3;
      f.box(s, h / 3, s, cx, y, cz, GLASS5[v], false, 0, k * n * 0.017);
      f.box(s + 0.02, 0.03, s + 0.02, cx, y + h / 3 - 0.03, cz, WHITE, false, 0, k * n * 0.017);
    }
    f.cyl(0.24, 0.3, 0.08, 4, cx, 0.285 + h, cz, WHITE);
    f.cyl(0.008, 0.03, 0.6, 4, cx, 0.365 + h, cz, 0xc4cad2);
  }
}

/** Les bureaux de l'âge moderne ou la tour de bureaux du futur (`tier` : son rang dans la ligne d'horizon), et leur version de loin */
export function officeModel(p: Parts, age: number, K: ModelKit, v = 0, tier = 1) {
  const a = age >= 5 ? 5 : 4, vv = ((v % 3) + 3) % 3, t = Math.min(3, Math.max(0, tier | 0));
  if (a === 4) age4(p, K, vv); else age5(p, K, vv, t);
  if (K.far) far(K.far(), a, vv, t);
}
