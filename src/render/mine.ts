import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, tubeW, type ModelKit, type V3, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, ROPE, H, dk, beam, ladder, tiledRoof, CREW, rock, slab, lantern, brazier, mason } from './maquette';

/**
 * La mine (2 × 2) façon maquette (chantier des bâtiments détaillés, 20 déc. 2026), de -1 à 1, façade vers +z.
 * Âge industriel, la mine de charbon : le chevalement d'acier et ses molettes qui tournent, la recette de brique à son pied,
 * la salle des machines et sa haute cheminée, la chaufferie et son tas de charbon, le triage sur pilotis qui remplit un
 * wagon, le terril, les berlines sur leurs rails, la lampisterie et la relève des mineurs.
 * Futur, la mine robotisée : le puits sous sa coupole cerclée de lumière, le tube de verre où file le minerai jusqu'aux silos,
 * le bras robot qui charge les navettes autonomes, la tour de contrôle, l'ancien terril reboisé.
 * Moyen Âge (lot 1a, 22 déc. 2026), la mine d'argent : la galerie boisée qui s'enfonce dans la colline, sa lanterne et la
 * niche de sainte Barbe, le chariot sur ses rails de planches, le puits et son chevalet de bois, le manège à cheval qui
 * tourne et remonte le seau, l'abri du tri et le lavoir, la loge des mineurs, la forge des pics, les mulets qui partent.
 * Âge moderne, la carrière de granulats : le front de taille en gradins et sa foreuse, la chargeuse, la trémie et le
 * camion-benne, la tour de criblage et son crible qui tourne, les tapis radiaux et leurs trois tas, le pont-bascule, le
 * bureau, la barrière du portail
 */
const COAL = 0x2e2a28, COALD = 0x221f1d, STEEL = 0x4a5560, STEELD = 0x3c4650, COBBLE = 0x9a948a;
const BRICK = 0xa85e50, BAND = 0xe2d8c4, GLASS = 0xa8d8e8, NEON = 0x5ae0f0, ORE = 0xf2a03a;
const ORE2 = 0xb87a4a, GRAVEL = 0x9a9690, STAVE2 = 0x8a6040;

/** Berline de mine chargée de charbon (ou de minerai), tournée de `ry` (le long de x local) */
function tub(f: Fr, x: number, z: number, ry: number, load = COAL) {
  const g = f.sub(x, z, ry);
  g.box(0.13, 0.065, 0.08, 0, 0.03, 0, 0x5a4a3c); g.box(0.134, 0.01, 0.084, 0, 0.09, 0, IRON);
  for (const u of [-0.04, 0.04]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 6).rotateX(PI / 2), u, 0.022, s * 0.042, IRON);
  for (let k = 0; k < 3; k++) g.ball(0.026, -0.035 + k * 0.035, 0.095 + (k % 2) * 0.01, (k % 3 - 1) * 0.015, load, false, 1, 0.7, 1);
}
/** Voie de mine de (x0, z0) à (x1, z1) : traverses et deux rails */
function track(p: Parts, x0: number, z0: number, x1: number, z1: number, gauge = 0.04) {
  const len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(len / 0.06));
  for (let i = 0; i <= n; i++) p.box(0.022, 0.008, gauge * 3, x0 + ((x1 - x0) * i) / n, 0.012, z0 + ((z1 - z0) * i) / n, 0x5a4a3c, ry);
  for (const s of [-1, 1]) p.box(len, 0.01, 0.008, (x0 + x1) / 2 - Math.sin(ry) * s * gauge, 0.02, (z0 + z1) / 2 - Math.cos(ry) * s * gauge, IRON, ry);
}
/** Bec de gaz sur sa colonne de fonte */
function gasLamp(f: Fr, x: number, z: number) {
  f.cyl(0.006, 0.01, 0.26, 6, x, 0, z, 0x2e3a3a); f.box(0.028, 0.032, 0.028, x, 0.26, z, 0xffe0a0, true); f.cone(0.024, 0.02, 4, x, 0.292, z, 0x2e3a3a);
}
/** Mineur : bleu de travail, casque de cuir et sa lampe qui luit ; `arms` : pose */
function miner(f: Fr, x: number, z: number, ry: number, body: number, arms: 'down' | 'front' | 'one' = 'down', lamp = true) {
  person(f, x, z, ry, body, { arms, hat: 'cap', hatColor: 0x2a2a30 });
  if (lamp) { const g = f.sub(x, z, ry); g.box(0.012, 0.016, 0.012, 0.04, 0.05, 0.012, 0xffd27a, true); }
}

/** Âge industriel : la mine de charbon */
function coal(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  // le carreau : terre noircie de poussière de charbon, pavés devant, flaques de cendre
  for (let i = 0; i < 6; i++) f.cyl(0.12 + H(i, 1) * 0.12, 0.14 + H(i, 1) * 0.12, 0.004, 7, -0.7 + H(i, 2) * 1.4, -0.006, -0.5 + H(i, 3) * 1.3, dk(i % 3 ? 0x6a645c : 0x4a4642, 0.95 + H(i, 4) * 0.1));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) f.box(0.2, 0.006, 0.15, -0.84 + i * 0.208, -0.002, 0.72 + j * 0.156, dk(COBBLE, 0.86 + H(i, j + 5) * 0.16));

  // le chevalement : quatre montants qui s'amincissent, entretoises en croix, jambes de force vers la salle des machines
  const hx = -0.32, hz = -0.12, top = 1.24, b0 = 0.18, b1 = 0.09;
  const leg = (sx: number, sz: number, y: number): [number, number, number] => { const r = b0 + (b1 - b0) * (y / top); return [hx + sx * r, 0.012 + y, hz + sz * r]; };
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(p, leg(sx, sz, 0), leg(sx, sz, top), 0.03, STEEL);
  for (let k = 0; k < 5; k++) {
    const y0 = 0.16 + k * 0.22, y1 = y0 + 0.22;
    for (const [a, b] of [[[-1, -1], [1, -1]], [[-1, 1], [1, 1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]] as [number, number][][]) {
      beam(p, leg(a[0], a[1], y0), leg(b[0], b[1], y0), 0.014, STEELD);
      if (y1 <= top && a[1] === b[1]) { beam(p, leg(a[0], a[1], y0), leg(b[0], b[1], y1), 0.008, STEELD); beam(p, leg(b[0], b[1], y0), leg(a[0], a[1], y1), 0.008, STEELD); }
    }
  }
  for (const s of [-1, 1]) beam(p, [hx + 0.62, 0.012, hz + s * 0.12], [hx + b1, 0.012 + top - 0.06, hz + s * 0.05], 0.026, STEEL);
  beam(p, [hx + 0.36, 0.012 + 0.5, hz - 0.1], [hx + 0.36, 0.012 + 0.5, hz + 0.1], 0.012, STEELD);
  f.box(b1 * 2 + 0.12, 0.022, b1 * 2 + 0.08, hx, top, hz, STEELD);
  for (const s of [-1, 1]) { f.box(b1 * 2 + 0.12, 0.04, 0.006, hx, top + 0.022, hz + s * (b1 + 0.04), 0x6a7480); f.box(0.014, 0.1, 0.014, hx, top + 0.022, hz + s * 0.07, STEEL); }
  ladder(p, [hx - b0 - 0.02, 0.012, hz + 0.05], [hx - b1 - 0.02, top, hz + 0.05], 18, STEELD);
  f.box(0.02, 0.02, 0.02, hx + 0.12, top + 0.02, hz + b1 + 0.04, 0xff4a3a, true);
  // les deux molettes qui tournent en sens contraire, sur leur axe
  for (const [dz, sp] of [[-0.045, 1.4], [0.045, -1.4]]) {
    const w = K.turn(f.w(hx, top + 0.13, hz + dz), [0, 0, 1], sp);
    w.add(new THREE.TorusGeometry(0.1, 0.01, 4, 18), 0, 0, 0, 0xc84a3e);
    for (let k = 0; k < 4; k++) w.add(new THREE.BoxGeometry(0.008, 0.2, 0.008).rotateZ((k * PI) / 4), 0, 0, 0, 0xc84a3e);
    w.add(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8).rotateX(PI / 2), 0, 0, 0, IRON);
  }
  // les câbles des molettes à la salle des machines, et ceux qui descendent dans le puits
  const ex = 0.46, ez = -0.56;
  for (const dz of [-0.045, 0.045]) {
    tubeW(p, f.w(hx + 0.1, top + 0.13, hz + dz), f.w(ex - 0.2, 0.36, ez + 0.2 + dz), 0.004, 0x2a2a2a, false, 3);
    tubeW(p, f.w(hx - 0.1, top + 0.13, hz + dz), f.w(hx - 0.1, 0.3, hz + dz), 0.003, 0x2a2a2a, false, 3);
  }
  // la recette au pied du chevalement : brique, bandeau, grande porte cintrée d'où sortent les rails, toit d'ardoise
  f.box(0.42, 0.26, 0.36, hx, 0, hz, BRICK);
  f.box(0.432, 0.016, 0.372, hx, 0.18, hz, BAND);
  f.box(0.14, 0.17, 0.006, hx, 0, hz + 0.183, 0x2a2420);
  f.add(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 10, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), hx, 0.17, hz + 0.184, 0x2a2420);
  f.box(0.16, 0.014, 0.01, hx, 0.24, hz + 0.184, BAND);
  for (const s of [-1, 1]) { f.box(0.05, 0.07, 0.006, hx + s * 0.14, 0.07, hz + 0.183, 0xffd890, true); f.box(0.06, 0.01, 0.01, hx + s * 0.14, 0.065, hz + 0.186, BAND); }
  tiledRoof(p, hx, 0.272, hz, 0.44, 0.38, 0.1, C.slate, BRICK, 0, 4, 0.02);
  // la salle des machines : haute nef de brique, fenêtres cintrées allumées, lanterneau, pilastres
  const W = 0.46, D = 0.34, Hh = 0.38;
  f.box(W, Hh, D, ex, 0, ez, BRICK);
  for (const s of [-1, 0, 1]) f.box(0.03, Hh, 0.012, ex + s * (W / 2 - 0.015), 0, ez + D / 2, dk(BRICK, 0.86));
  for (const s of [-1, 1]) {
    f.box(0.08, 0.16, 0.006, ex + s * 0.11, 0.1, ez + D / 2 + 0.002, 0xffd890, true);
    f.add(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 10, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), ex + s * 0.11, 0.26, ez + D / 2 + 0.003, 0xffd890, true);
    f.box(0.004, 0.2, 0.01, ex + s * 0.11, 0.1, ez + D / 2 + 0.008, 0x4a3a30);
    f.box(0.1, 0.012, 0.014, ex + s * 0.11, 0.095, ez + D / 2 + 0.008, BAND);
  }
  f.box(W + 0.012, 0.018, D + 0.012, ex, Hh - 0.03, ez, BAND);
  tiledRoof(p, ex, Hh, ez, W, D, 0.12, C.slate, BRICK, 0, 4, 0.02);
  f.box(0.2, 0.05, 0.1, ex, Hh + 0.11, ez, 0xd8dce2); f.box(0.22, 0.012, 0.12, ex, Hh + 0.16, ez, C.slate);
  f.box(0.22, 0.04, 0.008, ex, Hh - 0.1, ez + D / 2 + 0.006, 0x2a3a5a); f.box(0.18, 0.016, 0.008, ex, Hh - 0.09, ez + D / 2 + 0.01, C.gold);
  // la haute cheminée cerclée de fer et la chaufferie : chaudière, porte du foyer qui rougeoie, tas de charbon
  const cx = 0.84, cz = -0.84;
  f.box(0.12, 0.1, 0.12, cx, 0, cz, dk(BRICK, 0.9));
  f.cyl(0.04, 0.06, 1.3, 10, cx, 0.1, cz, BRICK);
  for (const y of [0.4, 0.75, 1.1]) f.cyl(0.054 - y * 0.013, 0.054 - y * 0.013, 0.014, 10, cx, y, cz, IRON);
  f.cyl(0.05, 0.045, 0.04, 10, cx, 1.4, cz, dk(BRICK, 0.8));
  K.smoke(...f.w(cx, 1.46, cz), 2);
  f.box(0.24, 0.2, 0.22, 0.82, 0, -0.5, dk(BRICK, 0.95)); f.add(new THREE.BoxGeometry(0.26, 0.014, 0.24), 0.82, 0.2, -0.5, 0x6a7480, false, 0, 0.15);
  f.box(0.06, 0.05, 0.006, 0.76, 0.03, -0.388, 0xff7a2a, true);
  f.add(new THREE.ConeGeometry(0.14, 0.12, 8), 0.82, 0.06, -0.24, COAL); f.add(new THREE.ConeGeometry(0.09, 0.07, 7), 0.7, 0.035, -0.26, COALD);
  miner(f, 0.66, -0.2, -2.2, wear(1), 'front', false);
  f.box(0.006, 0.1, 0.006, 0.62, 0.06, -0.16, C.wood); f.box(0.03, 0.006, 0.03, 0.6, 0.03, -0.14, IRON);

  // le terril, derrière à gauche : cône strié, quelques touffes, voie qui y grimpe et sa berline
  const tx = -0.74, tz = -0.34;
  f.cone(0.24, 0.42, 9, tx, 0, tz, 0x3a3634);
  for (const [y, r] of [[0.1, 0.18], [0.21, 0.125], [0.3, 0.07]]) f.cyl(r - 0.02, r + 0.006, 0.02, 9, tx, y, tz, 0x4a4440);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, r = 0.15 + H(i, 7) * 0.05; f.ball(0.02, tx + Math.cos(a) * r, 0.04 + H(i, 8) * 0.04, tz + Math.sin(a) * r, i % 2 ? GRASSD : GRASS, false, 1, 0.6, 1); }
  beam(p, [tx + 0.04, 0.012, tz + 0.34], [tx + 0.01, 0.012 + 0.36, tz + 0.04], 0.02, 0x5a4a3c);
  tub(f, tx + 0.03, tz + 0.24, -PI / 2 + 0.1);

  // le triage sur pilotis, devant à droite : caisse de bois, trémies, le grand wagon dessous sur la voie ferrée
  const sx = 0.46, sz = 0.26;
  for (const [dx, dz] of [[-0.16, -0.1], [0.16, -0.1], [-0.16, 0.1], [0.16, 0.1]]) f.box(0.022, 0.24, 0.022, sx + dx, 0, sz + dz, STEEL);
  f.box(0.4, 0.18, 0.26, sx, 0.24, sz, 0x8a6a4a);
  for (let k = 0; k < 5; k++) f.box(0.004, 0.18, 0.004, sx - 0.16 + k * 0.08, 0.24, sz + 0.131, dk(0x8a6a4a, 0.8));
  for (const s of [-1, 1]) f.box(0.05, 0.04, 0.006, sx + s * 0.1, 0.33, sz + 0.132, 0xffd890, true);
  f.add(new THREE.BoxGeometry(0.44, 0.012, 0.3), sx, 0.43, sz, 0x6a7480, false, 0, 0.1);
  for (const s of [-1, 1]) { f.add(new THREE.ConeGeometry(0.06, 0.08, 4).rotateX(PI), sx + s * 0.1, 0.2, sz, 0x6a6a70); }
  // la bande transporteuse couverte, de la recette au triage
  { const a: [number, number, number] = f.w(hx + 0.2, 0.2, hz + 0.12), b: [number, number, number] = f.w(sx - 0.2, 0.4, sz - 0.04);
    tubeW(p, a, b, 0.035, 0x7a6a5a, false, 4); for (const t of [0.35, 0.7]) f.box(0.016, 0.2 + t * 0.2, 0.016, a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t, STEEL); }
  track(p, 0.08, sz, 0.96, sz, 0.05);
  { const g = f.sub(sx, sz, 0);
    g.box(0.32, 0.1, 0.13, 0, 0.04, 0, 0x5a3a30); g.box(0.324, 0.012, 0.134, 0, 0.13, 0, 0x3a2a24);
    for (const u of [-0.11, 0.11]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 8).rotateX(PI / 2), u, 0.026, s * 0.06, IRON);
    for (let k = 0; k < 5; k++) g.ball(0.04, -0.11 + k * 0.055, 0.14, (k % 2 - 0.5) * 0.03, COAL, false, 1, 0.6, 1); }

  // les rails de la recette vers l'avant et le triage, les berlines, le herscheur qui pousse
  track(p, hx, hz + 0.2, hx, 0.96);
  track(p, hx + 0.02, 0.42, sx - 0.2, 0.42);
  tub(f, hx, 0.3, PI / 2); tub(f, 0.0, 0.42, 0);
  miner(f, hx, 0.76, PI, wear(0), 'front');
  miner(f, -0.12, 0.44, -PI / 2, wear(2), 'front');

  // la lampisterie, devant à gauche : petite maison de brique, guichet allumé, la relève des mineurs qui attend sa lampe
  const lx = -0.74, lz = 0.36;
  f.box(0.26, 0.18, 0.2, lx, 0, lz, BRICK);
  tiledRoof(p, lx, 0.18, lz, 0.28, 0.22, 0.08, C.slate, BRICK, 0, 3, 0.02);
  f.box(0.1, 0.06, 0.006, lx + 0.03, 0.08, lz + 0.102, 0xffd890, true); f.box(0.12, 0.01, 0.03, lx + 0.03, 0.075, lz + 0.11, C.wood);
  f.box(0.05, 0.12, 0.006, lx - 0.08, 0, lz + 0.102, C.door);
  for (let k = 0; k < 3; k++) f.box(0.006, 0.02, 0.006, lx - 0.05 + k * 0.035, 0.12, lz + 0.104, 0xffd27a, true);
  for (let k = 0; k < 3; k++) miner(f, lx + 0.04 + (k % 2) * 0.05, lz + 0.2 + k * 0.09, PI + (k - 1.5) * 0.3, wear(k), k === 0 ? 'one' : 'down', k > 0);
  // la grille d'entrée et ses piliers de brique, le panneau de la compagnie, deux becs de gaz, la loge du gardien
  for (const x of [-0.5, -0.18]) { f.box(0.05, 0.18, 0.05, x, 0, 0.96, BRICK); f.box(0.06, 0.016, 0.06, x, 0.18, 0.96, BAND); }
  for (let k = 0; k < 7; k++) f.box(0.006, 0.14, 0.006, -0.84 + k * 0.05, 0, 0.96, IRON);
  f.box(0.34, 0.008, 0.008, -0.68, 0.12, 0.96, IRON);
  f.box(0.24, 0.07, 0.01, -0.34, 0.2, 0.96, 0x2a3a5a); f.box(0.2, 0.02, 0.012, -0.34, 0.23, 0.961, C.gold);
  gasLamp(f, 0.12, 0.62); gasLamp(f, -0.08, -0.32);
  // seconde passe : bois de mine empilés, cheval de mine à l'abreuvoir, brouette, tonneaux d'huile, la cloche de la relève
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6).rotateX(PI / 2), 0.02 + k * 0.038 + r * 0.019, 0.02 + r * 0.032, -0.72, 0xb08a5a);
  { const g = f.sub(0.82, 0.62, -PI / 2), hide = 0x5a4434;
    g.box(0.14, 0.07, 0.06, 0, 0.06, 0, hide); g.box(0.04, 0.06, 0.05, 0.08, 0.1, 0, hide); g.box(0.05, 0.03, 0.04, 0.11, 0.12, 0, hide);
    for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) g.box(0.016, 0.06, 0.016, dx, 0, s * 0.02, dk(hide, 0.8));
    g.box(0.01, 0.04, 0.012, -0.075, 0.07, 0, 0x2a2420); }
  f.box(0.04, 0.03, 0.16, 0.76, 0, 0.78, C.darkwood);
  for (const [x, z] of [[0.86, -0.08], [0.92, 0.0]]) { f.cyl(0.03, 0.03, 0.08, 8, x, 0, z, 0x3a4a3a); f.cyl(0.032, 0.032, 0.006, 8, x, 0.04, z, IRON); }
  f.box(0.006, 0.22, 0.006, 0.2, 0, 0.02, IRON); f.box(0.06, 0.006, 0.006, 0.22, 0.22, 0.02, IRON); f.cone(0.02, 0.028, 7, 0.24, 0.18, 0.02, C.gold);
  f.box(0.1, 0.04, 0.06, -0.06, 0.03, 0.12, 0x6a5a48); f.add(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 7).rotateZ(PI / 2), -0.0, 0.022, 0.12, IRON);
  for (let k = 0; k < 4; k++) f.ball(0.018, -0.08 + k * 0.016, 0.075, 0.12, COAL, false, 1, 0.7, 1);
}

/** Futur : la mine robotisée */
function robotic(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), tint = [NEON, 0x7af07a, 0xc08af0][v];
  // le sol : dalles claires, pistes des navettes balisées de lumière, pelouse sur les bords
  f.box(1.5, 0.006, 1.3, 0.12, -0.002, 0.18, 0xd4d6d8);
  for (let i = 0; i < 7; i++) f.box(0.003, 0.004, 1.28, -0.6 + i * 0.24, 0.002, 0.18, 0xbfc2c6);
  for (const z of [0.42, 0.7]) f.box(1.4, 0.004, 0.012, 0.15, 0.003, z, tint, 'neon');
  // l'ancien terril reboisé, derrière à gauche : butte verte, jeunes arbres, sentier
  const tx = -0.66, tz = -0.66;
  f.cone(0.32, 0.36, 10, tx, 0, tz, 0x6a9a50);
  for (const [y, r] of [[0.1, 0.25], [0.22, 0.15]]) f.cyl(r - 0.02, r + 0.006, 0.016, 10, tx, y, tz, 0x7aaa5a);
  for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 0.14 + (i % 2) * 0.08; const y = 0.36 * (1 - r / 0.32); f.cyl(0.006, 0.008, 0.06, 4, tx + Math.cos(a) * r, y, tz + Math.sin(a) * r, 0x6a4a30); f.ball(0.04, tx + Math.cos(a) * r, y + 0.08, tz + Math.sin(a) * r, dk(LEAF, 0.9 + H(i, 3) * 0.2)); }
  // le puits sous sa coupole blanche, cerclée de lumière, sa tour d'extraction fine et sa cabine
  const hx = -0.22, hz = -0.24;
  f.cyl(0.26, 0.28, 0.08, 16, hx, 0, hz, 0xe8eaec);
  f.add(new THREE.SphereGeometry(0.25, 16, 6, 0, PI * 2, 0, PI / 2).scale(1, 0.75, 1), hx, 0.08, hz, 0xf2f4f6);
  f.cyl(0.262, 0.262, 0.014, 16, hx, 0.08, hz, tint, 'neon');
  f.add(new THREE.TorusGeometry(0.2, 0.008, 4, 20).rotateX(PI / 2), hx, 0.2, hz, tint, 'neon');
  f.box(0.12, 0.1, 0.006, hx, 0.08, hz + 0.25, 0x2a3a4a);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(p, [hx + sx * 0.08, 0.2, hz + sz * 0.08], [hx + sx * 0.04, 1.15, hz + sz * 0.04], 0.018, 0xe8eaec);
  for (let y = 0.4; y < 1.15; y += 0.25) f.cyl(0.07 - y * 0.02, 0.07 - y * 0.02, 0.012, 8, hx, y, hz, tint, 'neon');
  f.box(0.08, 0.07, 0.08, hx, 0.62, hz, 0x2a3a5a); f.box(0.084, 0.03, 0.084, hx, 0.64, hz, 0xbff0ff, true);
  f.cyl(0.05, 0.05, 0.03, 8, hx, 1.15, hz, 0xe8eaec); f.cyl(0.004, 0.004, 0.2, 4, hx, 1.18, hz, 0x9aa3ad); f.box(0.014, 0.014, 0.014, hx, 1.38, hz, 0xff4a3a, true);
  // le tube de verre où file le minerai, de la coupole aux silos ; le minerai qui y brille
  const s0: [number, number, number] = f.w(hx + 0.2, 0.3, hz - 0.08), s1: [number, number, number] = f.w(0.42, 0.62, -0.62);
  tubeW(p, s0, s1, 0.035, GLASS, false, 8);
  for (let k = 1; k < 8; k++) { const t = k / 8; f.ball(0.016, s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t - 0.012 - 0.012, s0[2] + (s1[2] - s0[2]) * t, ORE, 'neon'); }
  for (const t of [0.3, 0.65]) f.box(0.02, s0[1] + (s1[1] - s0[1]) * t - 0.03, 0.02, s0[0] + (s1[0] - s0[0]) * t, 0, s0[2] + (s1[2] - s0[2]) * t, 0xc4cad2);
  // les trois silos à minerai, leurs bandes de lumière et la passerelle du haut
  for (let k = 0; k < 3; k++) {
    const x = 0.42 + k * 0.2, z = -0.7;
    f.cyl(0.085, 0.085, 0.62, 14, x, 0, z, 0xeef0f2);
    f.cone(0.085, 0.07, 14, x, 0.62, z, 0xd8dce2);
    for (const y of [0.15, 0.4]) f.cyl(0.087, 0.087, 0.012, 14, x, y, z, k === 1 ? ORE : tint, 'neon');
    f.box(0.03, 0.04, 0.006, x, 0.25, z + 0.086, 0x2a3a4a);
  }
  f.box(0.5, 0.012, 0.06, 0.62, 0.64, -0.7, 0xc4cad2); f.box(0.5, 0.03, 0.004, 0.62, 0.652, -0.67, GLASS);
  // le bras robot qui charge une navette, sa base qui tourne ; les navettes autonomes sur leurs pistes
  const rx = 0.5, rz = -0.32;
  f.cyl(0.06, 0.07, 0.05, 12, rx, 0, rz, 0x3a3f48);
  const arm = K.turn(f.w(rx, 0.05, rz), [0, 1, 0], 0.5);
  arm.add(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 10), 0, 0.03, 0, 0xf2b21a);
  arm.add(new THREE.BoxGeometry(0.03, 0.22, 0.04).translate(0, 0.11, 0).rotateZ(-0.5), 0, 0.06, 0, 0xf2b21a);
  arm.add(new THREE.BoxGeometry(0.025, 0.18, 0.03).translate(0, 0.09, 0).rotateZ(1.6), 0.11, 0.25, 0, 0xf2b21a);
  arm.add(new THREE.BoxGeometry(0.06, 0.03, 0.06), 0.28, 0.24, 0, 0x3a3f48);
  arm.add(new THREE.BoxGeometry(0.03, 0.012, 0.03), 0.28, 0.22, 0, ORE, 0, 'neon');
  const pod = (x: number, z: number, ry: number, load: boolean) => {
    const g = f.sub(x, z, ry);
    g.add(new THREE.BoxGeometry(0.24, 0.07, 0.13), 0, 0.05, 0, 0xeef0f2);
    g.box(0.25, 0.008, 0.14, 0, 0.03, 0, tint, 'neon');
    for (const u of [-0.08, 0.08]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 10).rotateX(PI / 2), u, 0.026, s * 0.065, 0x2a2a2e);
    g.box(0.18, 0.05, 0.11, -0.02, 0.085, 0, 0x6a7480);
    if (load) for (let k = 0; k < 6; k++) g.ball(0.026, -0.08 + (k % 3) * 0.04, 0.14, (Math.floor(k / 3) - 0.5) * 0.04, k % 2 ? ORE : 0x8a7a68, k % 2 ? 'neon' : false, 1, 0.7, 1);
    g.box(0.02, 0.02, 0.1, 0.12, 0.06, 0, 0xbff0ff, true);
  };
  pod(0.78, -0.3, PI / 2, false); pod(0.2, 0.42, 0, true); pod(-0.42, 0.7, PI, true);
  // la tour de contrôle, devant à gauche : fût, cabine de verre allumée, l'opératrice, le toit solaire
  const cx = -0.66, cz = 0.2;
  f.cyl(0.04, 0.05, 0.42, 10, cx, 0, cz, 0xe8eaec);
  f.cyl(0.12, 0.08, 0.04, 12, cx, 0.42, cz, 0xe8eaec);
  f.cyl(0.115, 0.115, 0.1, 12, cx, 0.46, cz, 0xbfe8f4, true);
  person(f, cx, cz + 0.04, PI * 0.2, 0xeef0f2, { y: 0.46, arms: 'front', hat: 'none' });
  f.cyl(0.13, 0.13, 0.016, 12, cx, 0.56, cz, 0x1f3a6a); f.cyl(0.132, 0.132, 0.006, 12, cx, 0.575, cz, tint, 'neon');
  // l'abri des visiteurs et la borne de recharge, les techniciens et une visite
  for (const x of [0.1, 0.5]) f.box(0.016, 0.2, 0.016, x, 0, 0.88, 0xc4cad2);
  f.add(new THREE.BoxGeometry(0.5, 0.012, 0.16), 0.3, 0.2, 0.84, 0x1f3a6a, false, 0, -0.1);
  f.box(0.38, 0.012, 0.04, 0.3, 0.05, 0.8, 0xeef0f2);
  f.box(0.04, 0.12, 0.03, 0.62, 0, 0.84, 0xeef0f2); f.box(0.03, 0.03, 0.004, 0.62, 0.07, 0.856, 0x7af07a, 'neon');
  person(f, 0.36, 0.2, PI * 0.8, 0xeef0f2, { arms: 'front', hat: 'helmet', hatColor: tint });
  person(f, -0.06, 0.12, -PI * 0.4, 0x3a5a8a, { arms: 'one', hat: 'helmet', hatColor: 0xf2f2ee });
  for (const [x, z, c] of [[0.22, 0.8, 0x8a4a9a], [0.34, 0.8, 0x2a8a8a], [0.46, 0.84, 0xd8a84a]] as [number, number, number][]) person(f, x, z, PI, c, { y: x === 0.46 ? 0 : -0.01, hat: 'none' });
  // le drone d'inspection qui tourne autour de la tour
  const dr = K.turn(f.w(hx, 0.9, hz), [0, 1, 0], 0.8);
  dr.box(0.05, 0.014, 0.05, 0.3, 0, 0, 0x3a3f48); dr.box(0.016, 0.01, 0.016, 0.3, -0.012, 0, 0xbff0ff, 0, true);
  for (const [u, w] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) dr.cyl(0.018, 0.018, 0.003, 8, 0.3 + u, 0.012, w, 0x9aa3ad);
  // lisière : haie fleurie à droite, bacs plantés, fleurs
  for (let i = 0; i < 9; i++) f.add(new THREE.DodecahedronGeometry(0.045 + H(i, 9) * 0.02, 0), 0.94, 0.04, -0.36 + i * 0.1, dk(LEAF, 0.85 + H(i, 10) * 0.2));
  for (let i = 0; i < 14; i++) { const x = -0.95 + H(i, 11) * 0.3, z = -0.2 + H(i, 12) * 1.1; if (Math.hypot(x - cx, z - cz) < 0.16) continue; f.cone(0.012, 0.045, 4, x, 0, z, GRASSD); f.box(0.012, 0.012, 0.012, x, 0.045, z, [0xd88ab8, 0xf2e27a, 0xb9a6e6][i % 3]); }
}

/** Mulet bâté, tourné vers +x local : deux paniers de minerai */
function mule(f: Fr, hide = 0x7a6a5a) {
  f.box(0.11, 0.05, 0.045, 0, 0.05, 0, hide); f.box(0.03, 0.05, 0.035, 0.065, 0.075, 0, hide); f.box(0.045, 0.022, 0.026, 0.09, 0.11, 0, hide);
  for (const s of [-1, 1]) { f.box(0.008, 0.03, 0.006, 0.07, 0.13, s * 0.01, dk(hide, 0.7)); f.box(0.05, 0.04, 0.03, 0, 0.06, s * 0.04, 0x8a6a3a); f.ball(0.016, 0, 0.1, s * 0.04, COAL, false, 1.4, 0.6, 1); }
  for (const dx of [-0.04, 0.04]) for (const s of [-1, 1]) f.box(0.012, 0.05, 0.012, dx, 0, s * 0.015, dk(hide, 0.8));
}
/** Chariot de mine en bois (« chien de mine ») sur ses rails de planches, le long de x local */
function hunt(f: Fr, x: number, z: number, ry: number) {
  const g = f.sub(x, z, ry);
  g.box(0.11, 0.06, 0.08, 0, 0.025, 0, 0x7a5a3a); g.box(0.114, 0.008, 0.084, 0, 0.08, 0, IRON);
  for (const u of [-0.035, 0.035]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 6).rotateX(PI / 2), u, 0.018, s * 0.04, C.darkwood);
  for (let k = 0; k < 3; k++) g.ball(0.022, -0.03 + k * 0.03, 0.085 + (k % 2) * 0.008, (k % 2 - 0.5) * 0.02, k === 1 ? ORE2 : 0x6a625a, false, 1, 0.7, 1);
}
/** Lourd camion-benne de carrière, le long de x local (cabine vers +x) */
function dumper(f: Fr, x: number, z: number, ry: number, color: number, load = true) {
  const g = f.sub(x, z, ry);
  g.box(0.3, 0.04, 0.13, 0, 0.05, 0, 0x3a3a3e);
  for (const u of [-0.1, 0.0, 0.11]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 8).rotateX(PI / 2), u, 0.04, s * 0.065, 0x2a2a2e);
  g.box(0.09, 0.08, 0.13, 0.11, 0.09, 0, color); g.box(0.04, 0.05, 0.134, 0.13, 0.12, 0, 0x3a4a5a);
  g.add(new THREE.BoxGeometry(0.22, 0.09, 0.15), -0.05, 0.14, 0, color, false, 0.06);
  if (load) for (let k = 0; k < 5; k++) g.ball(0.035, -0.12 + k * 0.035, 0.19 + (k % 2) * 0.01, ((k * 7) % 3 - 1) * 0.03, GRAVEL, false, 1, 0.6, 1);
  g.box(0.006, 0.014, 0.03, 0.156, 0.1, 0.04, 0xfff2c8, true); g.box(0.006, 0.014, 0.03, 0.156, 0.1, -0.04, 0xfff2c8, true);
}
/** Tapis roulant incliné de (a) à (b) (repère du modèle) : bande sombre, gravier dessus, pieds */
function conveyor(p: Parts, f: Fr, a: V3, b: V3, load: number, legs = 2) {
  const A = f.w(...a), B = f.w(...b);
  tubeW(p, A, B, 0.016, 0x4a4a50, false, 4);
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(len / 0.12));
  for (let k = 1; k < n; k++) { const t = k / n; f.ball(0.013, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.018, a[2] + (b[2] - a[2]) * t, load, false, 1, 0.6, 1); }
  for (let k = 1; k <= legs; k++) { const t = k / (legs + 1), y = a[1] + (b[1] - a[1]) * t; f.box(0.012, y, 0.012, a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t, STEEL); }
}

/** Moyen Âge : la mine d'argent dans sa colline */
function medieval(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[2], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const ROOF = [C.terracotta, 0x8a6a50, C.slate][v], WALL = C.cream, TIMBER = 0x6a4a34;
  // le carreau : terre battue, chemins tassés, taches de minerai
  for (let i = 0; i < 8; i++) f.cyl(0.1 + H(i, 1) * 0.1, 0.12 + H(i, 1) * 0.1, 0.004, 7, -0.7 + H(i, 2) * 1.4, -0.006, -0.1 + H(i, 3) * 1.0, dk(0xb39d7a, 0.88 + H(i, 4) * 0.12));
  // la colline : grands rochers, dessus herbu, buissons ; la galerie qui s'y enfonce, son cadre de bois et sa lanterne
  for (const [x, y, z, r, sy, s] of [[-0.5, 0.06, -0.58, 0.4, 0.95, 1], [-0.74, 0.03, -0.44, 0.22, 0.9, 2], [-0.1, 0.02, -0.74, 0.24, 0.85, 3], [-0.78, 0.02, -0.8, 0.2, 1.1, 4], [-0.32, 0.02, -0.86, 0.14, 0.9, 5]]) rock(p, x, y + 0.012, z, r, dk(0x8a8278, 0.9 + H(s, 7) * 0.15), 40 + s, sy, 0.75);
  for (const [x, y, z, r] of [[-0.5, 0.4, -0.62, 0.22], [-0.75, 0.21, -0.46, 0.11], [-0.12, 0.2, -0.76, 0.12]]) f.ball(r, x, y, z, GRASSD, false, 1, 0.3, 0.8);
  for (let i = 0; i < 5; i++) f.ball(0.045 + H(i, 11) * 0.02, -0.7 + i * 0.16, 0.36 + H(i, 12) * 0.1, -0.74 + H(i, 13) * 0.1, dk(LEAF, 0.85 + H(i, 14) * 0.2));
  const gx = -0.32, gz = -0.2;
  f.box(0.17, 0.2, 0.08, gx, 0, gz - 0.04, 0x1a1612);
  for (const s of [-1, 1]) { f.box(0.032, 0.22, 0.032, gx + s * 0.1, 0, gz, TIMBER); f.box(0.024, 0.2, 0.024, gx + s * 0.07, 0, gz - 0.06, dk(TIMBER, 0.8)); }
  f.box(0.26, 0.035, 0.045, gx, 0.22, gz, TIMBER); f.box(0.2, 0.024, 0.03, gx, 0.2, gz - 0.06, dk(TIMBER, 0.8));
  lantern(p, ...f.w(gx + 0.06, 0.215, gz + 0.03));
  // la niche de sainte Barbe, patronne des mineurs : pilier de pierre, statuette, la bougie qui veille
  f.box(0.05, 0.14, 0.04, gx + 0.2, 0, gz + 0.02, C.darkstone); f.box(0.06, 0.016, 0.05, gx + 0.2, 0.14, gz + 0.02, dk(C.darkstone, 0.85));
  f.box(0.014, 0.04, 0.012, gx + 0.2, 0.156, gz + 0.03, 0x3a5a8a); f.box(0.012, 0.012, 0.012, gx + 0.2, 0.196, gz + 0.03, C.cream);
  f.box(0.006, 0.014, 0.006, gx + 0.215, 0.156, gz + 0.045, 0xffd890, true);
  // les rails de planches de la galerie au tas de minerai, le chariot que pousse le herscheur
  for (let i = 0; i < 9; i++) f.box(0.12, 0.008, 0.02, gx, 0.0, gz + 0.06 + i * 0.065, C.darkwood);
  for (const s of [-1, 1]) f.box(0.014, 0.012, 0.58, gx + s * 0.035, 0.008, gz + 0.32, C.wood);
  hunt(f, gx, 0.08, PI / 2);
  person(f, gx, -0.01, 0, wear(0), { arms: 'front', hat: crew.hat, hatColor: crew.hatColor });
  for (let k = 0; k < 7; k++) f.ball(0.04 + H(k, 21) * 0.02, gx + 0.02 + (H(k, 22) - 0.5) * 0.14, 0.02, 0.48 + (H(k, 23) - 0.5) * 0.1, k % 3 ? 0x6a625a : ORE2, false, 1, 0.7, 1);
  // le puits d'extraction, derrière à droite : margelle, chevalet de bois, poulie, seau de minerai
  const sx = 0.18, sz = -0.66;
  f.cyl(0.1, 0.11, 0.06, 10, sx, 0, sz, C.darkstone); f.cyl(0.08, 0.08, 0.004, 10, sx, 0.06, sz, 0x1a1612);
  for (const s of [-1, 1]) { beam(p, f.w(sx + s * 0.13, 0, sz - 0.05), f.w(sx + s * 0.03, 0.42, sz), 0.022, TIMBER); beam(p, f.w(sx + s * 0.13, 0, sz + 0.05), f.w(sx + s * 0.03, 0.42, sz), 0.022, TIMBER); }
  f.box(0.1, 0.03, 0.03, sx, 0.42, sz, TIMBER);
  f.add(new THREE.TorusGeometry(0.035, 0.008, 4, 10), sx, 0.44, sz, C.darkwood);
  tubeW(p, f.w(sx, 0.4, sz), f.w(sx, 0.16, sz), 0.003, ROPE, false, 3);
  f.cyl(0.03, 0.025, 0.04, 7, sx, 0.12, sz, 0x6f5640); f.ball(0.02, sx, 0.165, sz, ORE2, false, 1, 0.7, 1);
  // le manège à cheval (le baritel) qui tourne : poteau, tambour, bras, le cheval qui marche en rond ; la piste tassée
  const bx = 0.58, bz = -0.44, br = 0.24;
  f.add(new THREE.RingGeometry(br - 0.05, br + 0.05, 20).rotateX(-PI / 2), bx, 0.002, bz, dk(0xb39d7a, 0.78));
  f.cyl(0.02, 0.025, 0.34, 6, bx, 0, bz, TIMBER);
  const G = K.turn(f.w(bx, 0.24, bz), [0, 1, 0], -0.12), g = f.on(G, f.w(bx, 0.24, bz));
  g.cyl(0.06, 0.06, 0.08, 10, bx, 0.18, bz, C.wood);
  for (const s of [-1, 1]) g.cyl(0.075, 0.075, 0.01, 10, bx, 0.18 + (s > 0 ? 0.08 : -0.01), bz, TIMBER);
  g.box(br + 0.04, 0.024, 0.024, bx + (br + 0.04) / 2, 0.14, bz, TIMBER);
  beam(G, g.w(bx, 0.26, bz), g.w(bx + br - 0.02, 0.15, bz), 0.012, TIMBER);
  { const h = g.sub(bx + br, bz, -PI / 2); const hide = [0x6a4a36, 0x8a6a4a, 0x4a3a30][v];
    h.box(0.14, 0.07, 0.06, 0, 0.06, 0, hide); h.box(0.04, 0.06, 0.05, 0.08, 0.1, 0, hide); h.box(0.05, 0.03, 0.04, 0.11, 0.12, 0, hide);
    for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) h.box(0.016, 0.06, 0.016, dx, 0, s * 0.02, dk(hide, 0.8));
    h.box(0.01, 0.04, 0.012, -0.075, 0.07, 0, dk(hide, 0.5)); h.box(0.02, 0.012, 0.07, 0.0, 0.13, 0, C.darkwood); }
  tubeW(p, f.w(bx, 0.44, bz), f.w(sx + 0.02, 0.44, sz), 0.003, ROPE, false, 3);
  person(f, bx - 0.04, bz + 0.34, PI * 0.9, wear(1), { arms: 'one', hat: crew.hat, hatColor: crew.hatColor });
  // l'abri du tri, à droite : poteaux, toit de tuiles, table aux paniers, les trieuses ; le lavoir et sa rigole
  const tx = 0.6, tz = 0.06;
  for (const [dx, dz] of [[-0.19, -0.12], [0.19, -0.12], [-0.19, 0.12], [0.19, 0.12]]) f.box(0.022, 0.2, 0.022, tx + dx, 0, tz + dz, TIMBER);
  tiledRoof(p, tx, 0.2 + 0.012, tz, 0.44, 0.3, 0.1, ROOF, TIMBER, 0, 4, 0.02);
  f.box(0.3, 0.012, 0.1, tx, 0.08, tz - 0.02, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.08, 0.08, tx + s * 0.13, 0, tz - 0.02, C.darkwood);
  for (const d of [-0.09, 0.0, 0.09]) { f.cyl(0.028, 0.02, 0.035, 7, tx + d, 0.092, tz - 0.02, 0xb08a5a); f.ball(0.018, tx + d, 0.128, tz - 0.02, d ? 0x6a625a : ORE2, false, 1, 0.6, 1); }
  for (const [d, i] of [[-0.06, 2], [0.08, 3]]) person(f, tx + d, tz + 0.07, PI, [0xa8624a, 0x8a6a8a, 0x6a7a5a][(i + v) % 3], { arms: 'front', hat: 'none' });
  const wz = 0.38;
  f.box(0.42, 0.06, 0.1, tx - 0.02, 0, wz, C.darkwood); f.box(0.38, 0.004, 0.07, tx - 0.02, 0.058, wz, 0x6a9ab8);
  f.box(0.02, 0.1, 0.02, tx + 0.22, 0, wz - 0.05, TIMBER); f.box(0.16, 0.02, 0.03, tx + 0.28, 0.1, wz - 0.05, C.wood, false, 0.25);
  f.cyl(0.04, 0.04, 0.1, 8, 0.9, 0, wz - 0.18, STAVE2); f.cyl(0.042, 0.042, 0.008, 8, 0.9, 0.06, wz - 0.18, IRON);
  person(f, tx - 0.05, wz + 0.11, PI, wear(2), { arms: 'front', hat: 'none' });
  f.cyl(0.03, 0.02, 0.012, 8, tx - 0.05, 0.1, wz + 0.06, IRON);
  // la loge des mineurs, à gauche : colombages, toit de tuiles, fenêtre allumée, la cheminée qui fume
  const lx = -0.74, lz = 0.08;
  f.box(0.3, 0.2, 0.24, lx, 0, lz, WALL);
  for (const d of [-0.14, 0, 0.14]) f.box(0.016, 0.2, 0.006, lx + d, 0, lz + 0.122, TIMBER);
  f.box(0.3, 0.016, 0.006, lx, 0.1, lz + 0.122, TIMBER); f.add(new THREE.BoxGeometry(0.012, 0.13, 0.006), lx - 0.07, 0.15, lz + 0.123, TIMBER, false, 0.6);
  tiledRoof(p, lx, 0.2 + 0.012, lz, 0.32, 0.26, 0.12, ROOF, WALL, 0, 4, 0.02);
  f.box(0.06, 0.12, 0.008, lx + 0.07, 0, lz + 0.122, C.door);
  f.box(0.05, 0.04, 0.008, lx - 0.07, 0.05, lz + 0.122, 0xffd890, true);
  f.box(0.04, 0.12, 0.04, lx - 0.1, 0.24, lz - 0.05, C.darkstone); K.smoke(...f.w(lx - 0.1, 0.38, lz - 0.05), 0);
  f.box(0.12, 0.012, 0.04, lx, 0.04, lz + 0.16, C.wood); for (const s of [-1, 1]) f.box(0.012, 0.04, 0.03, lx + s * 0.05, 0, lz + 0.16, C.darkwood);
  person(f, lx - 0.02, lz + 0.18, 0.2, wear(3), { y: 0.0, arms: 'down', hat: 'none' });
  // la forge des pics, devant à gauche : appentis, foyer de pierre qui rougeoie, soufflet, enclume, le forgeron qui frappe
  const fx = -0.6, fz = 0.56;
  for (const [dx, dz] of [[-0.17, -0.12], [0.17, -0.12], [-0.17, 0.12], [0.17, 0.12]]) f.box(0.022, 0.22, 0.022, fx + dx, 0, fz + dz, TIMBER);
  tiledRoof(p, fx, 0.22 + 0.012, fz, 0.4, 0.3, 0.1, ROOF, TIMBER, 0, 4, 0.02);
  f.box(0.14, 0.08, 0.1, fx - 0.08, 0, fz - 0.05, C.darkstone); f.box(0.09, 0.012, 0.06, fx - 0.08, 0.08, fz - 0.05, 0xff7a2a, true);
  f.cyl(0.02, 0.05, 0.08, 4, fx - 0.08, 0.15, fz - 0.07, C.darkstone); K.smoke(...f.w(fx - 0.08, 0.36, fz - 0.07), 1);
  f.add(new THREE.BoxGeometry(0.08, 0.025, 0.06), fx - 0.2, 0.09, fz - 0.05, 0x6a4a36, false, 0.2);
  f.cyl(0.03, 0.035, 0.06, 7, fx + 0.06, 0, fz + 0.02, C.wood); f.box(0.06, 0.03, 0.025, fx + 0.06, 0.06, fz + 0.02, IRON);
  mason(K, f, fx + 0.06, fz + 0.1, PI, wear(1), 0.3, 0, crew.hat, crew.hatColor);
  for (const [d, a] of [[0, 0.12], [0.03, -0.1], [0.06, 0.05]]) f.add(new THREE.BoxGeometry(0.006, 0.16, 0.006), fx + 0.18, 0.08, fz - 0.04 + d, C.wood, false, a);
  f.add(new THREE.BoxGeometry(0.006, 0.006, 0.06), fx + 0.18, 0.155, fz - 0.04, IRON, false, 0.1);
  brazier(p, ...([gx + 0.17, gz + 0.18] as [number, number]));
  // devant : le muletier qui emmène le minerai, deux mulets bâtés ; le chemin vers la route
  for (let i = 0; i < 7; i++) f.box(0.16, 0.003, 0.12, -0.05 + (i % 2) * 0.02, -0.001, 0.32 + i * 0.1, dk(0xb39d7a, 0.82));
  mule(f.sub(0.0, 0.64, -PI / 2)); mule(f.sub(0.02, 0.42, -PI / 2), 0x8a7a68);
  person(f, 0.06, 0.82, 0.1, wear(0), { arms: 'one', hat: 'brim', hatColor: 0x6a5a3a });
  // seconde passe : étais empilés, paniers, pics, tonneau, poules, fleurs au bord du chemin, la croix du carrefour
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) f.add(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6).rotateX(PI / 2), 0.04 + k * 0.034 + r * 0.017, 0.018 + r * 0.028, -0.22, 0xb08a5a);
  for (const [x, z] of [[0.3, 0.2], [0.33, 0.25]]) { f.cyl(0.03, 0.022, 0.05, 7, x, 0, z, 0xb08a5a); f.ball(0.02, x, 0.05, z, ORE2, false, 1, 0.6, 1); }
  for (const [x, z, c] of [[0.3, 0.62, 0xf2f2ee], [0.34, 0.66, 0xc87a3a], [0.27, 0.7, 0xf2f2ee]] as [number, number, number][]) { f.box(0.024, 0.024, 0.036, x, 0.01, z, c); f.box(0.01, 0.012, 0.01, x, 0.03, z + 0.02, 0xd84a3e); }
  for (let i = 0; i < 16; i++) { const z = 0.3 + H(i, 41) * 0.62, x = (i % 2 ? 0.14 : -0.22) + (H(i, 42) - 0.5) * 0.08; f.cone(0.012, 0.035, 4, x, 0, z, GRASSD); f.box(0.012, 0.012, 0.012, x, 0.035, z, [0xd88ab8, 0xf2e27a, 0xf2f2ee][i % 3]); }
  f.box(0.02, 0.24, 0.02, 0.34, 0, 0.88, TIMBER); f.box(0.12, 0.02, 0.02, 0.34, 0.18, 0.88, TIMBER);
}

/** Âge moderne : la carrière de granulats, son concasseur et ses tas */
function quarryPlant(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[4], ROCKC = [0xb0a898, 0xb8a890, 0xa8a8a4][v], MACH = [0xf2c84b, 0xe8a83a, 0xf2c84b][v];
  // le carreau : gravier clair, ornières, la piste qui mène au portail
  for (let i = 0; i < 7; i++) f.cyl(0.12 + H(i, 1) * 0.14, 0.14 + H(i, 1) * 0.14, 0.004, 8, -0.7 + H(i, 2) * 1.4, -0.006, -0.3 + H(i, 3) * 1.1, dk(0xc8c2b4, 0.88 + H(i, 4) * 0.1));
  for (const s of [-1, 1]) f.box(0.024, 0.003, 1.2, -0.08 + s * 0.06, -0.001, 0.34, dk(0xc8c2b4, 0.78));
  // le front de taille en trois gradins (plaquettes de roche, strates), dessus herbu, les blocs abattus au pied
  const benches: [number, number, number, number][] = [[-0.36, 1.24, 0.0, 0.2], [-0.44, 1.0, 0.2, 0.17], [-0.5, 0.7, 0.37, 0.15]];
  benches.forEach(([x, w, y, h], k) => {
    const zf = -0.48 - k * 0.16;
    f.box(w, h, 0.98 + zf, x, y, (zf - 0.98) / 2, dk(ROCKC, 0.96 - k * 0.04));
    for (let i = 0; i < Math.round(w / 0.1); i++) p.add(slab(0.1, h - 0.01, 0.02, i === 0), ...f.w(x - w / 2 + 0.05 + i * 0.1, y + h / 2, zf + 0.005 + (H(i, k + 30) - 0.5) * 0.01), dk(ROCKC, 0.86 + H(i, k + 31) * 0.14 - ((i + k) % 2) * 0.05));
    f.box(w, 0.012, 0.02, x, y + h * 0.45, zf + 0.012, dk(ROCKC, 0.72));
  });
  f.box(0.7, 0.03, 0.34, -0.5, 0.52, -0.8, GRASSD);
  for (let i = 0; i < 4; i++) f.ball(0.05 + H(i, 5) * 0.02, -0.76 + i * 0.16, 0.58, -0.84 + H(i, 6) * 0.08, dk(LEAF, 0.85 + H(i, 7) * 0.2));
  for (let i = 0; i < 9; i++) rock(p, ...f.w(-0.78 + H(i, 8) * 0.34, 0.03, -0.38 + H(i, 9) * 0.14), 0.035 + H(i, 10) * 0.035, dk(ROCKC, 0.88 + H(i, 11) * 0.12), 60 + i);
  // la foreuse sur le gradin du haut : chenilles, cabine, mât incliné et sa tige ; le foreur
  { const g = f.sub(-0.3, -0.86, 0);
    for (const s of [-1, 1]) g.box(0.14, 0.03, 0.025, 0, 0.37, s * 0.04, 0x2a2a2a);
    g.box(0.12, 0.06, 0.08, 0, 0.4, 0, MACH); g.box(0.05, 0.05, 0.06, -0.035, 0.46, 0, 0x3c4a54);
    g.add(new THREE.BoxGeometry(0.03, 0.34, 0.03).translate(0, 0.17, 0), 0.05, 0.41, 0, 0xe8a83a, false, -0.15);
    g.add(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 4).translate(0, 0.18, 0), 0.07, 0.37, 0, C.metal, false, -0.15); }
  person(f, -0.12, -0.86, -PI / 2, crew.body[0], { y: 0.37, hat: 'helmet', hatColor: crew.hatColor });
  // la chargeuse qui reprend les blocs abattus, son godet qui monte et descend
  { const lx = -0.42, lz = -0.22, g = f.sub(lx, lz, PI);
    g.box(0.2, 0.06, 0.12, 0, 0.04, 0, MACH); g.box(0.08, 0.08, 0.1, -0.03, 0.1, 0, MACH); g.box(0.07, 0.06, 0.104, -0.03, 0.12, 0, 0x3a4a5a);
    for (const u of [-0.06, 0.06]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 8).rotateX(PI / 2), u, 0.036, s * 0.065, 0x2a2a2e);
    g.box(0.04, 0.05, 0.11, -0.12, 0.06, 0, dk(MACH, 0.8));
    const pv = g.w(0.08, 0.1, 0), arm = g.on((K.swing ?? K.sway)(pv, [0, 0, -1], 0.25, 0.4), pv);
    for (const s of [-1, 1]) arm.add(new THREE.BoxGeometry(0.14, 0.016, 0.014), 0.15, 0.1, s * 0.045, MACH, false, -0.35);
    arm.box(0.05, 0.05, 0.13, 0.22, 0.03, 0, 0x4a4a4e); arm.ball(0.02, 0.22, 0.08, 0, ROCKC, false, 1.5, 0.6, 1.4); }
  // la trémie et le concasseur primaire : mur de béton, trémie d'acier, le camion-benne qui y vide sa charge
  const hx = 0.02, hz = -0.5;
  f.box(0.3, 0.16, 0.22, hx, 0, hz, 0xc4c0b8);
  f.add(new THREE.CylinderGeometry(0.16, 0.08, 0.1, 4, 1, true).rotateY(PI / 4), hx, 0.21, hz, 0x6a7480);
  f.box(0.1, 0.08, 0.1, hx + 0.12, 0.06, hz + 0.12, 0x5a6470); f.cyl(0.05, 0.05, 0.03, 8, hx + 0.12, 0.14, hz + 0.12, IRON);
  dumper(f, hx - 0.06, hz + 0.32, -PI / 2, MACH);
  // le tapis vers la tour de criblage, la tour sur ses pieds d'acier, son crible rotatif qui tourne, l'escalier
  const cx = 0.56, cz = -0.42, CT = 0.52;
  conveyor(p, f, [hx + 0.16, 0.14, hz + 0.08], [cx - 0.1, CT + 0.06, cz], GRAVEL);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.02, CT, 0.02, cx + dx * 0.12, 0, cz + dz * 0.1, STEEL);
  for (const y of [0.18, 0.36]) f.box(0.26, 0.012, 0.22, cx, y, cz, STEELD);
  f.box(0.3, 0.02, 0.26, cx, CT, cz, STEELD);
  f.box(0.26, 0.1, 0.2, cx, CT + 0.02, cz, 0x4fa860); f.box(0.27, 0.014, 0.21, cx, CT + 0.12, cz, dk(0x4fa860, 0.8));
  for (const s of [-1, 1]) f.box(0.3, 0.05, 0.004, cx, CT + 0.02, cz + s * 0.13, 0xf2c23a);
  const T = K.turn(f.w(cx, CT - 0.08, cz), [0, 0, 1], 0.5);
  T.add(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8).rotateX(PI / 2), 0, 0, 0, 0x8a8f96);
  for (let k = 0; k < 4; k++) T.add(new THREE.BoxGeometry(0.004, 0.124, 0.204).rotateZ((k * PI) / 4), 0, 0, 0, 0x5a5e66);
  ladder(p, f.w(cx + 0.16, 0, cz + 0.12), f.w(cx + 0.13, CT, cz + 0.1), 10, STEEL);
  person(f, cx - 0.05, cz + 0.06, PI * 0.3, crew.body[1], { y: CT + 0.02 - 0.0, hat: 'helmet', hatColor: C.white, arms: 'one' });
  // les trois tapis radiaux et leurs tas : sable, gravillons, ballast
  const piles: [number, number, number, number][] = [[0.86, -0.08, 0.17, 0xd8c08a], [0.52, 0.2, 0.2, 0x9a9690], [0.82, 0.48, 0.15, 0xb07a5a]];
  for (const [x, z, r, c] of piles) {
    f.cone(r, r * 1.15, 9, x, 0, z, c); f.cone(r * 0.4, r * 0.4, 7, x + r * 0.5, 0, z + r * 0.4, dk(c, 0.92));
    conveyor(p, f, [cx + (x - cx) * 0.18, CT - 0.04, cz + (z - cz) * 0.18], [x, r * 1.15 + 0.05, z], c, 1);
  }
  // le pont-bascule et son camion, le bureau de la carrière (deux bungalows), l'escalier, l'enseigne
  f.box(0.34, 0.02, 0.16, -0.3, 0, 0.6, 0x8a8f96); for (let k = 0; k < 4; k++) f.box(0.004, 0.022, 0.16, -0.44 + k * 0.09, 0, 0.6, 0x6a6e74);
  dumper(f, -0.3, 0.6, PI / 2, [0xf4f2ee, 0x3a6ab8, 0xd84a3e][v], false);
  const ox = -0.76, oz = 0.32;
  f.box(0.3, 0.15, 0.16, ox, 0, oz, C.white); f.box(0.3, 0.15, 0.16, ox, 0.15, oz, 0x3a6ab8); f.box(0.31, 0.012, 0.17, ox, 0.3, oz, 0x2c4a7a);
  for (const y of [0.04, 0.19]) f.box(0.16, 0.06, 0.006, ox - 0.04, y + 0.02, oz + 0.082, 0xfff1c9, true);
  f.box(0.05, 0.11, 0.006, ox + 0.1, 0, oz + 0.082, 0x5d6878); f.box(0.05, 0.11, 0.006, ox + 0.1, 0.15, oz + 0.082, 0x5d6878);
  f.add(new THREE.BoxGeometry(0.22, 0.01, 0.05), ox + 0.19, 0.08, oz + 0.04, 0x8a8f96, false, 0, 0, PI / 2 - 0.72);
  f.box(0.2, 0.05, 0.006, ox, 0.31, oz + 0.08, 0xf4f2ee); for (let k = 0; k < 5; k++) f.box(0.024, 0.024, 0.004, ox - 0.07 + k * 0.035, 0.32, oz + 0.084, 0x2c4a7a);
  f.box(0.08, 0.04, 0.06, ox + 0.04, 0.312, oz - 0.03, 0xb8bcc2);
  // le portail et sa barrière levée, la clôture grillagée, les panneaux, les projecteurs, le château d'eau d'arrosage
  for (const [x0, x1] of [[-0.96, -0.24], [0.14, 0.96]]) {
    const n = Math.round((x1 - x0) / 0.2);
    for (let k = 0; k <= n; k++) f.box(0.012, 0.15, 0.012, x0 + ((x1 - x0) * k) / n, 0, 0.94, 0x5d6878);
    f.box(x1 - x0, 0.12, 0.003, (x0 + x1) / 2, 0.02, 0.94, 0x9aa3ad); f.box(x1 - x0, 0.008, 0.008, (x0 + x1) / 2, 0.15, 0.94, 0x5d6878);
  }
  f.box(0.04, 0.1, 0.04, 0.1, 0, 0.9, 0xd84a3e);
  { const bp = f.w(0.1, 0.09, 0.9), bar = f.on(K.sway(bp, [0, 0, 1], 0.03, 0.2), bp); bar.add(new THREE.BoxGeometry(0.3, 0.014, 0.014).translate(-0.15, 0, 0), 0.1, 0.09, 0.9, C.white, false, -1.2); }
  for (const [x, c] of [[-0.7, 0xf2c23a], [-0.5, 0xd84a3e], [0.7, 0xf2c23a]] as [number, number][]) { f.box(0.07, 0.07, 0.004, x, 0.06, 0.946, C.white); f.box(0.05, 0.05, 0.004, x, 0.07, 0.949, c); }
  for (const [x, z] of [[-0.94, -0.3], [0.94, 0.2]]) { f.cyl(0.006, 0.01, 0.6, 5, x, 0, z, 0x8a8f96); f.box(0.1, 0.03, 0.03, x, 0.6, z, 0x3a3f48); f.box(0.09, 0.02, 0.004, x, 0.603, z + 0.016, 0xfff2c8, true); }
  f.cyl(0.07, 0.07, 0.12, 10, 0.3, 0.2, 0.78, 0xd8dce2); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.01, 0.2, 0.01, 0.3 + dx * 0.05, 0, 0.78 + dz * 0.05, STEEL);
  // les ouvriers en gilet orange, le chef au talkie, la cabine de toilettes, le pick-up, les blocs tombés
  person(f, -0.05, 0.4, PI * 0.8, crew.body[0], { hat: 'helmet', hatColor: C.white, arms: 'one' });
  person(f, 0.28, 0.42, -PI * 0.3, crew.body[2], { hat: 'helmet', hatColor: crew.hatColor, arms: 'front' });
  person(f, -0.52, 0.12, PI * 0.4, crew.body[3], { hat: 'helmet', hatColor: crew.hatColor });
  f.box(0.08, 0.17, 0.08, -0.88, 0, 0.62, 0x4fa860); f.box(0.09, 0.012, 0.09, -0.88, 0.17, 0.62, C.white); f.box(0.04, 0.12, 0.004, -0.88, 0.02, 0.662, 0x3c8a50);
  { const g = f.sub(0.62, 0.78, 0), body = 0xe8e4dc;
    g.box(0.22, 0.05, 0.1, 0, 0.03, 0, body); g.box(0.09, 0.045, 0.094, 0.03, 0.08, 0, 0x3a4a5a); g.box(0.1, 0.012, 0.1, -0.06, 0.08, 0, dk(body, 0.8));
    for (const u of [-0.07, 0.07]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 8).rotateX(PI / 2), u, 0.022, s * 0.046, 0x2a2a2e);
    g.box(0.03, 0.012, 0.09, 0.03, 0.128, 0, 0xf28a3c, true); }
}

/** Version de loin : les grandes masses (chevalement ou tour, bâtiments, terril, silos), sans les détails */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q);
  if (age === 2) {
    for (const [x, y, z, r, sy] of [[-0.5, 0.06, -0.58, 0.4, 0.95], [-0.74, 0.03, -0.44, 0.22, 0.9], [-0.1, 0.02, -0.74, 0.24, 0.85]]) f.add(new THREE.DodecahedronGeometry(r, 0).scale(1, sy, 0.75), x, y, z, 0x8a8278);
    f.box(0.17, 0.2, 0.06, -0.32, 0, -0.18, 0x6a4a34);
    const roof = [C.terracotta, 0x8a6a50, C.slate][v];
    for (const [x, z, w, d, h] of [[0.6, 0.06, 0.44, 0.3, 0.2], [-0.74, 0.08, 0.3, 0.24, 0.2], [-0.6, 0.56, 0.4, 0.3, 0.22]]) { f.box(w - 0.06, h, d - 0.06, x, 0, z, x > 0 || z > 0.3 ? 0x6a4a34 : C.cream); f.gable(w, 0.1, d, x, h, z, roof); }
    f.add(new THREE.ConeGeometry(0.15, 0.44, 4, 1, true).rotateY(PI / 4).scale(1, 1, 0.5).translate(0, 0.22, 0), 0.18, 0, -0.66, 0x6a4a34);
    for (const [x, z, r] of [[-0.5, -0.62, 0.22], [-0.75, -0.46, 0.11]]) f.ball(r, x, 0.4 * r / 0.22, z, GRASSD, false, 1, 0.3, 0.8);
    f.cyl(0.3, 0.3, 0.004, 10, 0.58, 0, -0.44, 0x9a8668); f.cyl(0.06, 0.06, 0.34, 6, 0.58, 0, -0.44, C.wood);
    f.box(0.42, 0.06, 0.1, 0.58, 0, 0.38, C.darkwood);
  } else if (age === 4) {
    const rc = [0xb0a898, 0xb8a890, 0xa8a8a4][v];
    f.box(1.24, 0.2, 0.5, -0.36, 0, -0.73, rc); f.box(1.0, 0.17, 0.34, -0.44, 0.2, -0.81, dk(rc, 0.92)); f.box(0.7, 0.18, 0.18, -0.5, 0.37, -0.89, dk(rc, 0.86));
    f.box(0.24, 0.52, 0.2, 0.56, 0, -0.42, 0x3c4650); f.box(0.3, 0.12, 0.24, 0.56, 0.52, -0.42, 0x4fa860);
    f.box(0.7, 0.03, 0.34, -0.5, 0.52, -0.8, GRASSD);
    f.box(0.3, 0.2, 0.22, 0.02, 0, -0.5, 0xc4c0b8);
    for (const [x, z, r, c] of [[0.86, -0.08, 0.17, 0xd8c08a], [0.52, 0.2, 0.2, 0x9a9690], [0.82, 0.48, 0.15, 0xb07a5a]] as number[][]) f.cone(r, r * 1.15, 6, x, 0, z, c);
    f.box(0.3, 0.3, 0.16, -0.76, 0, 0.32, 0x3a6ab8);
    f.box(0.3, 0.14, 0.13, -0.3, 0.02, 0.6, 0xf4f2ee); f.box(0.3, 0.18, 0.13, -0.08, 0.02, -0.18, 0xf2c84b);
  } else if (age === 3) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.03, 1.24, 0.03, -0.32 + sx * 0.12, 0, -0.12 + sz * 0.12, 0x4a5560);
    f.box(0.3, 0.03, 0.3, -0.32, 1.22, -0.12, 0x3c4650);
    f.box(0.42, 0.34, 0.36, -0.32, 0, -0.12, BRICK);
    f.box(0.46, 0.38, 0.34, 0.46, 0, -0.56, BRICK); f.gable(0.46, 0.12, 0.38, 0.46, 0.38, -0.56, C.slate);
    f.cyl(0.04, 0.06, 1.4, 6, 0.84, 0, -0.84, BRICK);
    f.cone(0.24, 0.42, 7, -0.74, 0, -0.34, 0x3a3634);
    f.box(0.4, 0.42, 0.26, 0.46, 0, 0.26, 0x8a6a4a);
    f.box(0.26, 0.24, 0.2, -0.74, 0, 0.36, BRICK);
    f.box(1.8, 0.004, 0.32, 0, -0.002, 0.8, COBBLE);
  } else {
    f.cone(0.32, 0.36, 7, -0.66, 0, -0.66, 0x6a9a50);
    f.cyl(0.26, 0.28, 0.26, 8, -0.22, 0, -0.24, 0xf2f4f6);
    f.box(0.1, 1.15, 0.1, -0.22, 0.2, -0.24, 0xe8eaec);
    for (let k = 0; k < 3; k++) f.cyl(0.085, 0.085, 0.69, 6, 0.42 + k * 0.2, 0, -0.7, 0xeef0f2);
    f.box(1.5, 0.006, 1.3, 0.12, -0.002, 0.18, 0xd4d6d8);
    f.cyl(0.1, 0.08, 0.58, 6, -0.66, 0, 0.2, 0xe8eaec);
    f.box(0.5, 0.2, 0.16, 0.3, 0, 0.84, 0x1f3a6a);
  }
}

/** La mine des âges 2 à 5 (Moyen Âge, charbon, carrière moderne, robotisée), et sa version de loin si le kit la prend */
export function mineModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(2, age)), vv = ((v % 3) + 3) % 3;
  if (a === 2) medieval(p, K, vv); else if (a === 3) coal(p, K, vv); else if (a === 4) quarryPlant(p, K, vv); else robotic(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
