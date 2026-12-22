import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, tubeW, type ModelKit, type V3, PI } from './frame';
import { C, GRASS, GRASSD, LEAF, IRON, H, dk, beam, ladder, mason, lantern, CREW } from './maquette';

/**
 * Le puits de pétrole (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 1a, 22 déc. 2026), de -0,5 à 0,5,
 * façade vers +z. Trois âges, trois machines :
 * - âge industriel : le derrick de bois au-dessus du puits, le balancier de forage au câble sur son poteau, la grande roue
 *   à courroie et la chaudière qui fume ; devant, la cuve de bois cerclée, le remplissage des barils et la charrette ;
 * - âge moderne : le chevalet de pompage (balancier jaune, tête de cheval, manivelle et contrepoids qui tournent) sur son
 *   massif de béton, la tête de puits et ses vannes, le séparateur et les deux cuves à passerelle, le pick-up, la clôture ;
 * - futur, le forage automatisé : le mât de forage blanc cerclé de lumière et sa tête qui tourne, le module de pompage,
 *   la sphère de stockage, les panneaux solaires qui suivent le soleil, le robot inspecteur et le drone.
 * Le balancier (`swing`) est l'âme du lieu : il garde son va-et-vient aux deux premiers âges
 */
const OIL = 0x1c1814, EARTH = 0xb39d7a, STAVE = 0x8a6040, CONCRETE = 0xbdb8ae, STEEL = 0x5d6878, WHITE = 0xeef0f2, GLASS = 0xa8d8e8;

/** Tonneau debout (deux cercles de fer) */
function barrel(f: Fr, x: number, z: number, c = STAVE, y = 0) {
  f.cyl(0.026, 0.024, 0.07, 8, x, y, z, c);
  for (const h of [0.014, 0.052]) f.cyl(0.027, 0.027, 0.006, 8, x, y + h, z, IRON);
}
/** Tonneau couché le long de x local */
function barrelLying(f: Fr, x: number, y: number, z: number, ry = 0) {
  const g = f.sub(x, z, ry);
  g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 8).rotateZ(PI / 2), 0, y, 0, STAVE);
  for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.027, 0.027, 0.006, 8).rotateZ(PI / 2), s * 0.02, y, 0, IRON);
}
/** Cheval de trait, tourné vers +x local */
function horse(f: Fr, hide: number) {
  f.box(0.13, 0.06, 0.055, 0, 0.06, 0, hide); f.box(0.035, 0.06, 0.04, 0.075, 0.09, 0, hide); f.box(0.05, 0.025, 0.032, 0.1, 0.13, 0, hide);
  f.box(0.012, 0.05, 0.034, 0.065, 0.12, 0, dk(hide, 0.6));
  for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) f.box(0.014, 0.06, 0.014, dx, 0, s * 0.018, dk(hide, 0.8));
  f.box(0.01, 0.04, 0.012, -0.07, 0.07, 0, dk(hide, 0.5));
}

/** Âge industriel : le derrick de bois et le forage au câble */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[3], wear = (i: number) => crew.body[(i + v) % crew.body.length];
  const DW = [0x9a7a58, 0x8a6a4a, 0xa88a62][v], DWD = dk(DW, 0.78);
  const swing = K.swing ?? K.sway;
  // le sol : terre battue, ornières, la tache de brut autour du puits
  for (let i = 0; i < 6; i++) f.cyl(0.1 + H(i, 1) * 0.07, 0.11 + H(i, 1) * 0.07, 0.004, 7, -0.36 + H(i, 2) * 0.72, -0.006, -0.36 + H(i, 3) * 0.72, dk(EARTH, 0.9 + H(i, 4) * 0.12));
  const wx = -0.2, wz = -0.12;
  f.add(new THREE.CircleGeometry(0.1, 9).rotateX(-PI / 2).scale(1.5, 1, 1.1), wx + 0.06, 0.003, wz + 0.2, OIL);
  for (const s of [-1, 1]) f.box(0.02, 0.003, 0.5, 0.2 + s * 0.05, -0.001, 0.24, dk(EARTH, 0.78));

  // le derrick : plancher de planches, quatre montants qui s'amincissent, moises et croix de Saint-André, moufle au sommet
  const top = 1.0, b0 = 0.15, b1 = 0.035;
  f.box(0.38, 0.04, 0.38, wx, 0, wz, DWD);
  for (let k = 0; k < 6; k++) f.box(0.06, 0.004, 0.37, wx - 0.155 + k * 0.062, 0.04, wz, dk(DW, 0.86 + (k % 2) * 0.1));
  const leg = (sx: number, sz: number, y: number): V3 => { const r = b0 + (b1 - b0) * (y / top); return f.w(wx + sx * r, 0.04 + y, wz + sz * r); };
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(p, leg(sx, sz, 0), leg(sx, sz, top), 0.022, DW);
  const sides: [number, number][][] = [[[-1, -1], [1, -1]], [[-1, 1], [1, 1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]];
  for (let k = 1; k <= 4; k++) {
    const y0 = k * 0.2, y1 = y0 - 0.2;
    for (const [a, b] of sides) {
      beam(p, leg(a[0], a[1], y0), leg(b[0], b[1], y0), 0.012, DWD);
      // la face avant reste ouverte en bas (on y entre), les autres ont leur croix
      if (!(a[1] === 1 && b[1] === 1 && k <= 1)) { beam(p, leg(a[0], a[1], y1), leg(b[0], b[1], y0), 0.007, DWD); beam(p, leg(b[0], b[1], y1), leg(a[0], a[1], y0), 0.007, DWD); }
    }
  }
  f.box(0.11, 0.025, 0.11, wx, 0.04 + top, wz, DWD);
  f.add(new THREE.TorusGeometry(0.03, 0.007, 4, 10), wx, 0.04 + top + 0.05, wz, IRON);
  f.box(0.004, 0.06, 0.004, wx + 0.035, 0.04 + top, wz + 0.03, DW);
  ladder(p, f.w(wx - b0 - 0.012, 0.04, wz + 0.06), f.w(wx - b1 - 0.012, 0.04 + top - 0.04, wz + 0.02), 16, DW);
  // la tête de puits : tubage de fer, collier, le câble qui monte à la moufle et la tige de forage qui plonge
  f.cyl(0.03, 0.034, 0.08, 8, wx, 0.04, wz, IRON); f.cyl(0.04, 0.04, 0.012, 8, wx, 0.09, wz, 0x6a5a48);
  tubeW(p, f.w(wx, 0.12, wz), f.w(wx, 0.04 + top + 0.05, wz), 0.003, 0x2a2a2a, false, 3);
  // le treuil du câble au pied du derrick (tambour, flasques, frein), du côté de la roue
  f.add(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8).rotateX(PI / 2), wx + 0.08, 0.1, wz - 0.02, DW);
  for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.008, 10).rotateX(PI / 2), wx + 0.08, 0.1, wz - 0.02 + s * 0.07, DWD);
  for (const s of [-1, 1]) f.box(0.02, 0.08, 0.02, wx + 0.08, 0.04, wz - 0.02 + s * 0.085, DWD);
  // le foreur sur le plancher, la main au câble, chapeau melon ; une lanterne au montant
  person(f, wx + 0.06, wz + 0.1, -PI * 0.75, wear(0), { y: 0.04, arms: 'front', hat: 'brim', hatColor: 0x2a2420 });
  lantern(p, ...f.w(wx + b0 - 0.02, 0.36, wz + b0 - 0.01));

  // le balancier de forage : poteau de chêne, la poutre qui va et vient, la tige qui frappe au fond du puits
  const sx = 0.06, sy = 0.3;
  for (const s of [-1, 1]) f.box(0.03, sy, 0.03, sx, 0, wz + s * 0.03, DWD);
  for (const s of [-1, 1]) beam(p, f.w(sx - 0.12, 0, wz + s * 0.03), f.w(sx, sy - 0.05, wz + s * 0.03), 0.014, DWD);
  f.box(0.05, 0.02, 0.1, sx, sy - 0.02, wz, IRON);
  const pv = f.w(sx, sy + 0.01, wz), WB = swing(pv, [0, 0, 1], 0.1, 0.35), b = f.on(WB, pv);
  b.box(0.52, 0.03, 0.035, sx + 0.0, sy - 0.005, wz, DW);
  b.box(0.5, 0.006, 0.038, sx, sy + 0.025, wz, DWD);
  // au bout du derrick : la vis de réglage et la tige ; à l'autre bout : la bielle qui descend vers la manivelle
  b.box(0.012, 0.06, 0.012, wx + 0.0, sy - 0.06, wz, IRON);
  b.box(0.006, 0.12, 0.006, wx, sy - 0.18, wz, 0x2a2a2a);
  b.box(0.018, 0.2, 0.014, 0.3, sy - 0.2, wz, DWD);

  // la grande roue à courroie qui tourne, son arbre sur deux paliers ; la courroie vers la machine
  const rwx = 0.31, rwy = 0.13, rwz = wz - 0.07;
  for (const s of [-1, 1]) f.box(0.03, rwy, 0.03, rwx, 0, rwz + s * 0.06, DWD);
  const W = K.turn(f.w(rwx, rwy, rwz), [0, 0, 1], -0.35);
  W.add(new THREE.TorusGeometry(0.1, 0.012, 4, 16), 0, 0, 0, DW);
  for (let k = 0; k < 3; k++) W.add(new THREE.BoxGeometry(0.01, 0.2, 0.01).rotateZ((k * PI) / 3), 0, 0, 0, DWD);
  W.add(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6).rotateX(PI / 2), 0, 0, 0, IRON);
  W.add(new THREE.BoxGeometry(0.012, 0.012, 0.03), 0.0, -0.06, 0.03, IRON);
  for (const s of [-1, 1]) beam(p, f.w(rwx + 0.02, rwy + s * 0.09, rwz - 0.05), f.w(rwx + 0.03, 0.1 + s * 0.03, -0.3), 0.006, 0x3a2a22);

  // la machine à vapeur sous son appentis, derrière : murs de planches, toit de bardeaux, la cheminée qui fume
  const ex = 0.3, ez = -0.36;
  f.box(0.3, 0.18, 0.18, ex, 0, ez, DW);
  for (let k = 0; k < 7; k++) f.box(0.004, 0.18, 0.004, ex - 0.13 + k * 0.043, 0, ez + 0.091, DWD);
  f.add(new THREE.BoxGeometry(0.34, 0.014, 0.24), ex, 0.22, ez + 0.01, 0x6a5a4a, false, 0, -0.28);
  for (let k = 0; k < 4; k++) f.add(new THREE.BoxGeometry(0.34, 0.006, 0.05), ex, 0.205 + k * 0.013, ez + 0.1 - k * 0.05, dk(0x6a5a4a, 0.85 + (k % 2) * 0.12), false, 0, -0.28);
  f.box(0.08, 0.06, 0.006, ex - 0.06, 0.07, ez + 0.092, 0xffc070, true);
  // la chaudière couchée devant l'appentis, sa porte de foyer qui rougeoie, la haute cheminée de tôle
  const bx = 0.36, bz = 0.02;
  f.add(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10).rotateX(PI / 2), bx, 0.075, bz, 0x4a4a50);
  for (const d of [-0.06, 0.0, 0.06]) f.add(new THREE.CylinderGeometry(0.058, 0.058, 0.008, 10).rotateX(PI / 2), bx, 0.075, bz + d, IRON);
  f.box(0.12, 0.03, 0.18, bx, 0, bz, dk(C.brick, 0.8));
  f.box(0.04, 0.035, 0.006, bx, 0.05, bz + 0.102, 0xff7a2a, true);
  f.cyl(0.018, 0.022, 0.48, 7, bx, 0.12, bz - 0.06, 0x3a3a3e);
  f.cyl(0.026, 0.02, 0.02, 7, bx, 0.6, bz - 0.06, IRON);
  for (const s of [-1, 1]) tubeW(p, f.w(bx, 0.62, bz - 0.06), f.w(bx + s * 0.12, 0.012, bz - 0.06 + s * 0.04), 0.0015, 0x2a2a2a, false, 3);
  K.smoke(...f.w(bx, 0.64, bz - 0.06), 2);
  tubeW(p, f.w(bx - 0.03, 0.12, bz - 0.06), f.w(ex - 0.02, 0.12, ez + 0.09), 0.008, 0x6a6a70, false, 5);
  // le chauffeur qui enfourne le bois ; la pile de bûches
  mason(K, f, bx + 0.02, bz + 0.18, PI, wear(1), 1.2, 0, 'cap', 0x2a2a30);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 3 - r; k++) f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 5).rotateX(PI / 2), 0.44 + r * 0.014 - k * 0.028 + 0.02, 0.016 + r * 0.025, 0.16, 0x7a5636);

  // la cuve de bois cerclée, devant à gauche : douelles, cercles, toit en cône ; la conduite du puits ; le robinet
  const tx = -0.32, tz = 0.22;
  f.cyl(0.11, 0.115, 0.18, 12, tx, 0, tz, STAVE);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; f.box(0.004, 0.18, 0.004, tx + Math.sin(a) * 0.114, 0, tz + Math.cos(a) * 0.114, dk(STAVE, 0.8), false, 0, a); }
  for (const y of [0.03, 0.09, 0.15]) f.cyl(0.117, 0.117, 0.008, 12, tx, y, tz, IRON);
  f.cone(0.125, 0.06, 12, tx, 0.18, tz, 0x6a5a4a);
  ladder(p, f.w(tx + 0.13, 0, tz - 0.02), f.w(tx + 0.1, 0.18, tz - 0.02), 5, C.darkwood);
  tubeW(p, f.w(wx, 0.07, wz + 0.04), f.w(wx, 0.03, wz + 0.22), 0.009, 0x5a5a60, false, 5);
  tubeW(p, f.w(wx, 0.03, wz + 0.22), f.w(tx + 0.1, 0.16, tz - 0.05), 0.009, 0x5a5a60, false, 5);
  f.box(0.06, 0.01, 0.01, tx + 0.13, 0.08, tz + 0.04, IRON); f.box(0.008, 0.02, 0.008, tx + 0.16, 0.06, tz + 0.04, IRON);
  // le remplissage : un baril sous le robinet, le tonnelier qui le surveille ; les barils pleins en pyramide
  barrel(f, tx + 0.16, tz + 0.04);
  person(f, tx + 0.24, tz + 0.1, -PI * 0.6, wear(2), { arms: 'front', hat: 'cap', hatColor: 0x5a4a3a });
  for (const [x, y, z] of [[-0.06, 0.026, 0.2], [-0.06, 0.026, 0.255], [-0.06, 0.072, 0.228]]) barrelLying(f, x, y, z, 0);

  // la charrette et son cheval, devant : deux barils debout, le charretier
  { const g = f.sub(0.24, 0.4, 0);
    g.box(0.18, 0.02, 0.1, 0.03, 0.05, 0, C.wood);
    for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 10).rotateX(PI / 2), 0.03, 0.04, s * 0.055, C.darkwood); g.box(0.12, 0.006, 0.006, -0.12, 0.07, s * 0.03, C.wood); }
    barrel(g, 0.0, -0.02, STAVE, 0.07); barrel(g, 0.065, 0.02, STAVE, 0.07);
    horse(g.sub(-0.22, 0, PI), [0x6a4a36, 0x8a6a4a, 0x4a3a30][v]); }
  person(f, 0.44, 0.24, -PI * 0.3, wear(3), { hat: 'brim', hatColor: 0x6a5a3a });

  // seconde passe : l'enseigne de la compagnie, le réverbère à huile, la pompe à main, les outils, le chien, l'herbe aux bords
  for (const x of [-0.46, -0.24]) f.box(0.014, 0.16, 0.014, x, 0, 0.46, C.darkwood);
  f.box(0.24, 0.06, 0.012, -0.35, 0.12, 0.46, C.cream); f.box(0.2, 0.018, 0.014, -0.35, 0.14, 0.462, 0x2a3a5a);
  f.box(0.06, 0.012, 0.014, -0.35, 0.124, 0.462, C.gold);
  f.box(0.012, 0.3, 0.012, -0.46, 0, -0.02, 0x2e3a3a); f.box(0.06, 0.008, 0.008, -0.44, 0.3, -0.02, 0x2e3a3a);
  lantern(p, ...f.w(-0.415, 0.3, -0.02));
  for (const [d, a] of [[0, 0.15], [0.025, -0.1]]) f.box(0.006, 0.14, 0.006, wx - 0.2 + d, 0, wz + 0.22, C.wood, false, a);
  f.box(0.06, 0.012, 0.008, wx - 0.19, 0.13, wz + 0.22, IRON);
  { const g = f.sub(0.18, 0.2, 0.6), fur = [0xc8a070, 0x4a3a30, 0xe8dcc0][v]; g.box(0.06, 0.025, 0.022, 0, 0.025, 0, fur); g.box(0.022, 0.022, 0.022, 0.035, 0.045, 0, fur); for (const dx of [-0.02, 0.02]) g.box(0.008, 0.025, 0.018, dx, 0, 0, fur); }
  for (let i = 0; i < 12; i++) { const a = H(i, 20) * PI * 2, r = 0.42 + H(i, 21) * 0.06, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 0.48 || Math.abs(z) > 0.48) continue; f.cone(0.018, 0.04, 4, x, 0, z, i % 2 ? GRASS : GRASSD); }
}

/** Âge moderne : le chevalet de pompage électrique */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), crew = CREW[4], swing = K.swing ?? K.sway;
  const BEAM = [0xf2b23a, 0x3a7ab8, 0x5a9a5a][v], HEAD = [0xd84a3e, 0xf2f2ee, 0xf2b23a][v], TANK = [0xeceae4, 0xd8dce2, 0xe8e0cc][v];
  // le sol : gravier clair de la plate-forme, massif de béton, la petite tache de brut, l'herbe rase autour
  f.box(0.92, 0.006, 0.86, 0, -0.002, -0.02, 0xc8c2b4);
  for (let i = 0; i < 18; i++) f.box(0.02 + H(i, 1) * 0.02, 0.004, 0.02, -0.44 + H(i, 2) * 0.88, 0.002, -0.44 + H(i, 3) * 0.86, dk(0xc8c2b4, 0.85 + H(i, 4) * 0.1));
  f.box(0.76, 0.03, 0.3, -0.02, 0, 0.0, CONCRETE);
  f.box(0.72, 0.026, 0.1, -0.02, 0.03, 0.0, STEEL);
  const base = 0.056, px = -0.04, legH = 0.46, top = base + legH * Math.cos(0.21);
  // le chevalet en A et sa jambe de force, le palier
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.024, legH, 0.024).translate(0, legH / 2, 0), px, base, s * 0.095, STEEL, false, 0, -s * 0.21);
  f.add(new THREE.BoxGeometry(0.02, 0.48, 0.02).translate(0, 0.24, 0), px - 0.2, base, 0, STEEL, false, -0.42);
  f.box(0.05, 0.03, 0.07, px, top - 0.02, 0, IRON);
  ladder(p, f.w(px + 0.05, base, 0.1), f.w(px + 0.02, top - 0.06, 0.1), 7, STEEL);
  // le balancier qui hoche sa tête de cheval, la bride et la tige polie ; les bielles vers la manivelle
  const hx = 0.33, rx = -0.29, rod = hx + 0.05, pv = f.w(px, top + 0.012, 0);
  const B = f.on(swing(pv, [0, 0, 1], 0.18, 0.32), pv);
  B.box(0.68, 0.045, 0.04, px + 0.03, top - 0.01, 0, BEAM);
  B.box(0.66, 0.008, 0.044, px + 0.03, top + 0.03, 0, dk(BEAM, 0.8));
  B.box(0.06, 0.025, 0.06, px, top - 0.03, 0, IRON);
  B.add(new THREE.BoxGeometry(0.06, 0.24, 0.052), px + hx, top - 0.03, 0, HEAD, false, 0.12);
  B.add(new THREE.CylinderGeometry(0.04, 0.04, 0.054, 10).rotateX(PI / 2), px + hx + 0.028, top - 0.14, 0, HEAD);
  for (const s of [-1, 1]) B.box(0.005, 0.08, 0.005, px + rod, top - 0.34, s * 0.012, 0x2a2a2e);
  B.box(0.05, 0.012, 0.034, px + rod, top - 0.35, 0, IRON);
  B.box(0.009, 0.2, 0.009, px + rod, top - 0.55, 0, 0xd8dde2);
  B.box(0.08, 0.03, 0.1, px + rx, top - 0.04, 0, IRON);
  for (const s of [-1, 1]) B.box(0.014, 0.27, 0.012, px + rx, top - 0.31, s * 0.06, dk(STEEL, 0.9));
  // le réducteur, le moteur électrique et le carter de courroie ; la manivelle et ses contrepoids qui tournent
  const cx = px + rx, cy = base + 0.16;
  f.box(0.12, 0.11, 0.1, cx, base, 0, STEEL);
  f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10).rotateX(PI / 2), cx, cy, 0, dk(STEEL, 0.85));
  f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8).rotateZ(PI / 2), cx - 0.13, base + 0.04, 0.06, 0x3a6ab8);
  f.box(0.1, 0.07, 0.02, cx - 0.07, base + 0.02, 0.1, 0x9aa3ad);
  const T = K.turn(f.w(cx, cy, 0), [0, 0, 1], 0.32);
  T.add(new THREE.CylinderGeometry(0.016, 0.016, 0.17, 8).rotateX(PI / 2), 0, 0, 0, IRON);
  for (const s of [-1, 1]) { T.box(0.04, 0.19, 0.014, 0, -0.1, s * 0.072, 0x8a8f96); T.box(0.1, 0.05, 0.026, 0, -0.1, s * 0.072, 0x2a2a2e); T.box(0.096, 0.012, 0.028, 0, -0.06, s * 0.072, BEAM); }
  // la tête de puits : tubage, croix de vannes aux volants rouges, manomètre ; la conduite vers le séparateur
  const wx = px + rod;
  f.add(new THREE.CircleGeometry(0.07, 9).rotateX(-PI / 2).scale(1.4, 1, 1), wx, 0.032, 0.06, OIL);
  f.cyl(0.03, 0.034, 0.04, 8, wx, base, 0, 0x8a8f96); f.cyl(0.016, 0.016, 0.06, 8, wx, base + 0.04, 0, 0x9aa3ad);
  f.add(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6).rotateX(PI / 2), wx, base + 0.075, 0, 0x9aa3ad);
  for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.016, 0.005, 4, 8), wx, base + 0.075, s * 0.052, 0xd84a3e);
  f.ball(0.012, wx - 0.03, base + 0.09, 0, C.white);
  const pipe: V3[] = [f.w(wx, base + 0.075, -0.05), f.w(wx, 0.03, -0.16), f.w(0.2, 0.03, -0.22)];
  for (let i = 1; i < pipe.length; i++) tubeW(p, pipe[i - 1], pipe[i], 0.01, 0x6a6e74, false, 6);

  // derrière : le séparateur couché sur ses selles, les deux cuves de stockage et leur passerelle, l'escalier
  f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10).rotateZ(PI / 2), 0.25, 0.09, -0.27, 0xd8dce2);
  for (const s of [-1, 1]) { f.ball(0.05, 0.25 + s * 0.11, 0.09, -0.27, 0xd8dce2, false, 0.4, 1, 1); f.box(0.03, 0.05, 0.07, 0.25 + s * 0.07, 0, -0.27, STEEL); }
  f.box(0.02, 0.04, 0.012, 0.22, 0.13, -0.27, 0xf2c23a);
  for (const [x, c] of [[-0.34, TANK], [-0.12, TANK]] as [number, number][]) {
    f.cyl(0.09, 0.09, 0.32, 12, x, 0, -0.36, c);
    f.cyl(0.092, 0.092, 0.014, 12, x, 0.06, -0.36, dk(c, 0.82)); f.cyl(0.07, 0.092, 0.02, 12, x, 0.32, -0.36, dk(c, 0.9));
    f.box(0.05, 0.05, 0.004, x, 0.15, -0.268, 0x2a3a5a); f.box(0.03, 0.008, 0.004, x, 0.165, -0.266, C.gold);
  }
  f.box(0.24, 0.008, 0.05, -0.23, 0.33, -0.36, STEEL);
  for (const s of [-1, 1]) f.box(0.24, 0.04, 0.004, -0.23, 0.338, -0.36 + s * 0.024, 0xf2c23a);
  ladder(p, f.w(-0.44, 0, -0.27), f.w(-0.43, 0.33, -0.3), 8, STEEL);
  tubeW(p, f.w(0.14, 0.06, -0.27), f.w(-0.04, 0.06, -0.36), 0.008, 0x6a6e74, false, 5);
  // l'armoire de commande (voyant vert), son câble ; le mât d'éclairage du site
  f.box(0.07, 0.12, 0.05, 0.36, 0, 0.18, 0xb8bcc2); f.box(0.06, 0.012, 0.004, 0.36, 0.1, 0.206, 0x7af07a, true); f.box(0.008, 0.008, 0.004, 0.345, 0.08, 0.206, 0xff4a3a, true);
  f.box(0.07, 0.006, 0.06, 0.36, 0.12, 0.18, 0x8a8f96);
  f.cyl(0.006, 0.009, 0.56, 5, -0.44, 0, 0.2, 0x8a8f96); f.box(0.08, 0.03, 0.03, -0.42, 0.55, 0.2, 0x3a3f48); f.box(0.07, 0.02, 0.004, -0.42, 0.553, 0.216, 0xfff2c8, true);
  // devant : le pick-up blanc de la compagnie, le technicien et sa tablette, le collègue au manomètre
  { const g = f.sub(-0.16, 0.33, 0), body = [0xf2f2ee, 0xd84a3e, 0x3a5a8a][v];
    g.box(0.24, 0.05, 0.11, 0, 0.03, 0, body); g.box(0.1, 0.05, 0.1, 0.04, 0.08, 0, body); g.box(0.09, 0.035, 0.104, 0.045, 0.085, 0, 0x3a4a5a);
    g.box(0.12, 0.012, 0.1, -0.06, 0.08, 0, dk(body, 0.8));
    for (const u of [-0.08, 0.08]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 8).rotateX(PI / 2), u, 0.024, s * 0.05, 0x2a2a2e);
    g.box(0.006, 0.014, 0.03, 0.121, 0.05, 0.03, 0xfff2c8, true); g.box(0.006, 0.014, 0.03, 0.121, 0.05, -0.03, 0xfff2c8, true);
    g.box(0.05, 0.03, 0.06, -0.08, 0.09, 0, 0x3a6ab8); }
  person(f, 0.2, 0.2, -PI * 0.75, crew.body[v % 2], { arms: 'front', hat: 'helmet', hatColor: 0xf2f2ee });
  f.box(0.026, 0.034, 0.004, 0.18, 0.115, 0.19, 0xbff0ff, true);
  person(f, wx + 0.05, 0.12, -PI * 0.85, crew.body[2], { arms: 'one', hat: 'helmet', hatColor: 0xf2c84b });
  // la clôture grillagée sur la rue (le portail ouvert), le panneau de danger, les bornes de la canalisation
  for (const [x0, x1] of [[-0.48, -0.3], [0.04, 0.48]]) {
    const n = Math.max(1, Math.round((x1 - x0) / 0.15));
    for (let k = 0; k <= n; k++) f.box(0.01, 0.14, 0.01, x0 + ((x1 - x0) * k) / n, 0, 0.47, 0x5d6878);
    f.box(x1 - x0, 0.11, 0.003, (x0 + x1) / 2, 0.02, 0.47, 0x9aa3ad); f.box(x1 - x0, 0.008, 0.008, (x0 + x1) / 2, 0.14, 0.47, 0x5d6878);
  }
  f.box(0.14, 0.11, 0.004, 0.06, 0.02, 0.42, 0x9aa3ad, false, 0, 0.9);
  f.box(0.06, 0.06, 0.004, 0.2, 0.05, 0.474, C.white); f.box(0.045, 0.045, 0.004, 0.2, 0.057, 0.477, 0xf2c23a);
  for (const z of [-0.12, 0.1]) { f.cyl(0.008, 0.008, 0.08, 6, 0.46, 0, z, 0xf2c23a); f.cyl(0.009, 0.009, 0.012, 6, 0.46, 0.07, z, 0xd84a3e); }
  // la manche à air qui flotte au vent, le panneau solaire de l'armoire, le tableau des manomètres
  f.cyl(0.005, 0.006, 0.4, 5, 0.44, 0, -0.44, 0x8a8f96);
  { const wp = f.w(0.44, 0.39, -0.44), w = f.on(K.sway(wp, [0, 0, 1], 0.25, 0.6), wp);
    w.add(new THREE.CylinderGeometry(0.018, 0.01, 0.1, 6).rotateZ(PI / 2), 0.49, 0.39, -0.44, 0xf28a3c);
    for (const d of [0.02, 0.06]) w.add(new THREE.CylinderGeometry(0.017 - d * 0.1, 0.017 - d * 0.1, 0.014, 6).rotateZ(PI / 2), 0.44 + d + 0.01, 0.39, -0.44, C.white); }
  f.add(new THREE.BoxGeometry(0.09, 0.006, 0.07), 0.36, 0.17, 0.17, 0x1f3a6a, false, 0, 0.4); f.box(0.006, 0.05, 0.006, 0.36, 0.12, 0.15, 0x8a8f96);
  for (const s of [-1, 1]) f.box(0.01, 0.12, 0.01, 0.04 + s * 0.05, 0, -0.42, STEEL);
  f.box(0.12, 0.07, 0.01, 0.04, 0.06, -0.42, 0xd8dce2);
  for (let k = 0; k < 3; k++) { f.add(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 8).rotateX(PI / 2), 0.0 + k * 0.04, 0.095, -0.414, C.white); f.box(0.002, 0.01, 0.002, 0.0 + k * 0.04, 0.095, -0.41, 0xd84a3e); }
  // seconde passe : fûts bleus et rouge, extincteur, touffes d'herbe, la corneille sur la cuve
  for (const [x, z, c] of [[0.42, 0.34, 0x3a6ab8], [0.36, 0.38, 0xd84a3e], [0.42, 0.42, 0x3a6ab8]] as [number, number, number][]) { f.cyl(0.026, 0.026, 0.07, 8, x, 0, z, c); f.cyl(0.027, 0.027, 0.006, 8, x, 0.065, z, dk(c, 0.7)); }
  f.cyl(0.012, 0.012, 0.05, 6, 0.42, 0, 0.12, 0xd84a3e); f.box(0.008, 0.012, 0.008, 0.42, 0.05, 0.12, IRON);
  { const g = f.sub(-0.12, -0.36, 0.8); g.box(0.04, 0.02, 0.018, 0, 0.34, 0, 0x2a2a2e); g.box(0.016, 0.016, 0.016, 0.026, 0.355, 0, 0x2a2a2e); g.box(0.012, 0.004, 0.006, 0.04, 0.355, 0, 0xc8a050); }
  for (let i = 0; i < 14; i++) { const x = -0.46 + H(i, 30) * 0.92, z = 0.24 + H(i, 31) * 0.2; if (Math.abs(x + 0.16) < 0.16 && z < 0.42) continue; f.cone(0.014, 0.035, 4, x, 0, z, i % 2 ? GRASS : GRASSD); }
}

/** Futur : le forage automatisé */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), tint = [0x5ae0f0, 0x7af07a, 0xc08af0][v], swing = K.swing ?? K.sway;
  // le sol : dalle claire, liserés lumineux, pelouse et massifs aux bords
  f.box(0.84, 0.006, 0.7, 0, -0.002, -0.06, 0xd4d6d8);
  for (let i = 0; i < 5; i++) f.box(0.003, 0.004, 0.68, -0.34 + i * 0.17, 0.002, -0.06, 0xbfc2c6);
  f.box(0.82, 0.004, 0.01, 0, 0.003, 0.29, tint, 'neon');
  // le mât de forage : quatre tubes blancs, anneaux de lumière, la tête qui tourne au sommet, le feu rouge
  const mx = -0.16, mz = -0.16, MT = 0.98;
  f.cyl(0.13, 0.15, 0.05, 12, mx, 0, mz, WHITE);
  f.cyl(0.152, 0.152, 0.01, 12, mx, 0.045, mz, tint, 'neon');
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tubeW(p, f.w(mx + sx * 0.07, 0.05, mz + sz * 0.07), f.w(mx + sx * 0.025, MT, mz + sz * 0.025), 0.008, WHITE, false, 5);
  for (let k = 1; k <= 4; k++) { const y = 0.05 + k * 0.18, r = 0.07 - (y / MT) * 0.045 + 0.01; f.add(new THREE.TorusGeometry(r, 0.005, 3, 12).rotateX(PI / 2), mx, y, mz, k % 2 ? tint : WHITE, k % 2 ? 'neon' : false); }
  f.cyl(0.006, 0.006, MT - 0.05, 5, mx, 0.05, mz, 0x9aa3ad);
  const hd = K.turn(f.w(mx, MT, mz), [0, 1, 0], 0.4);
  hd.add(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 10), 0, 0.025, 0, WHITE);
  hd.add(new THREE.BoxGeometry(0.16, 0.014, 0.024), 0, 0.03, 0, 0x3a3f48);
  for (const s of [-1, 1]) hd.add(new THREE.BoxGeometry(0.014, 0.014, 0.014), s * 0.08, 0.03, 0, tint, 0, 'neon');
  f.cyl(0.004, 0.004, 0.12, 4, mx, MT + 0.05, mz, 0x9aa3ad); f.box(0.014, 0.014, 0.014, mx, MT + 0.17, mz, 0xff4a3a, true);
  // le module de pompage à son pied : capsule blanche, hublot allumé, le piston qui monte et descend
  const ux = mx + 0.2, uz = mz + 0.06;
  f.cyl(0.07, 0.075, 0.14, 12, ux, 0, uz, WHITE);
  f.add(new THREE.SphereGeometry(0.07, 12, 5, 0, PI * 2, 0, PI / 2), ux, 0.14, uz, WHITE);
  f.cyl(0.076, 0.076, 0.012, 12, ux, 0.08, uz, tint, 'neon');
  f.box(0.04, 0.03, 0.004, ux, 0.04, uz + 0.074, 0x2a3a4a); f.box(0.03, 0.012, 0.004, ux, 0.05, uz + 0.077, 0xbff0ff, true);
  const pv = f.w(ux - 0.12, 0.22, uz), pis = f.on(swing(pv, [0, 0, 1], 0.12, 0.45), pv);
  pis.box(0.16, 0.016, 0.03, ux - 0.04, 0.212, uz, 0x3a3f48); pis.box(0.012, 0.05, 0.012, ux + 0.03, 0.17, uz, 0x9aa3ad);
  f.box(0.02, 0.22, 0.02, ux - 0.12, 0, uz, 0xc4cad2);
  // la sphère de stockage sur ses pieds, son anneau de lumière ; le tube de verre où file le brut
  const sx = 0.26, sz = -0.28;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(0.012, 0.1, 0.012, sx + dx * 0.07, 0, sz + dz * 0.07, 0xc4cad2);
  f.ball(0.13, sx, 0.21, sz, WHITE, false, 1, 1, 1, 1);
  f.add(new THREE.TorusGeometry(0.131, 0.006, 3, 16).rotateX(PI / 2), sx, 0.21, sz, tint, 'neon');
  f.box(0.05, 0.03, 0.004, sx, 0.22, sz + 0.13, 0x2a3a4a);
  const s0 = f.w(ux + 0.07, 0.07, uz), s1 = f.w(sx - 0.08, 0.14, sz + 0.06);
  tubeW(p, s0, s1, 0.018, GLASS, false, 6);
  for (let k = 1; k < 5; k++) { const t = k / 5; f.ball(0.008, s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t - 0.017, s0[2] + (s1[2] - s0[2]) * t, tint, 'neon'); }
  // les panneaux solaires qui suivent le soleil, sur leurs pieds
  for (let k = 0; k < 2; k++) {
    const x = -0.34 + k * 0.17, z = 0.12;
    f.box(0.014, 0.1, 0.014, x, 0, z, 0xc4cad2);
    const pp = f.w(x, 0.1, z), pan = f.on(swing(pp, [1, 0, 0], 0.18, 0.08), pp);
    pan.box(0.15, 0.008, 0.1, x, 0.1, z, 0x1f3a6a); pan.box(0.005, 0.009, 0.1, x, 0.1, z, 0x8a9ab8); pan.box(0.15, 0.009, 0.004, x, 0.1, z, 0x8a9ab8);
  }
  // le robot inspecteur sur ses chenilles, la caméra allumée ; la navette-citerne à sa borne
  { const g = f.sub(0.08, 0.14, -0.6);
    for (const s of [-1, 1]) g.box(0.07, 0.02, 0.014, 0, 0, s * 0.026, 0x2a2a2e);
    g.box(0.06, 0.035, 0.045, 0, 0.02, 0, WHITE); g.box(0.008, 0.06, 0.008, -0.01, 0.055, 0, 0x9aa3ad); g.box(0.024, 0.016, 0.02, -0.01, 0.115, 0, 0x3a3f48); g.box(0.004, 0.01, 0.012, 0.003, 0.118, 0, tint, 'neon'); }
  { const g = f.sub(0.24, 0.0, PI / 2);
    g.box(0.2, 0.05, 0.1, 0, 0.025, 0, WHITE); g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.15, 10).rotateZ(PI / 2), -0.01, 0.09, 0, 0xd8dce2);
    g.box(0.205, 0.006, 0.104, 0, 0.026, 0, tint, 'neon');
    for (const u of [-0.06, 0.06]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 8).rotateX(PI / 2), u, 0.022, s * 0.05, 0x2a2a2e);
    g.box(0.014, 0.02, 0.07, 0.1, 0.05, 0, 0xbff0ff, true); }
  f.box(0.04, 0.12, 0.03, 0.4, 0, 0.06, WHITE); f.box(0.03, 0.03, 0.004, 0.4, 0.08, 0.076, tint, 'neon');
  // la technicienne et sa tablette, un visiteur ; le drone d'inspection qui tourne autour du mât
  person(f, 0.04, 0.0, -PI * 0.7, WHITE, { arms: 'front', hat: 'helmet', hatColor: tint });
  f.box(0.026, 0.034, 0.004, 0.02, 0.115, -0.01, 0xbff0ff, true);
  person(f, -0.06, 0.38, PI * 0.9, [0x8a4a9a, 0x2a8a8a, 0xd8a84a][v], { hat: 'none' });
  const dr = K.turn(f.w(mx, 0.62, mz), [0, 1, 0], 0.7);
  dr.box(0.05, 0.014, 0.05, 0.24, 0, 0, 0x3a3f48); dr.box(0.016, 0.01, 0.016, 0.24, -0.012, 0, 0xbff0ff, 0, true);
  for (const [u, w] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]]) dr.cyl(0.018, 0.018, 0.003, 8, 0.24 + u, 0.012, w, 0x9aa3ad);
  // le kiosque de contrôle vitré, devant à droite : l'opérateur à son pupitre, le toit cerclé de lumière
  const kx = 0.36, kz = 0.3;
  f.cyl(0.075, 0.08, 0.02, 12, kx, 0, kz, 0xc4cad2);
  f.cyl(0.07, 0.07, 0.14, 12, kx, 0.02, kz, 0xbfe8f4, true);
  f.cyl(0.085, 0.085, 0.016, 12, kx, 0.16, kz, WHITE); f.cyl(0.086, 0.086, 0.005, 12, kx, 0.17, kz, tint, 'neon');
  f.box(0.06, 0.04, 0.03, kx, 0.02, kz - 0.03, 0x3a3f48);
  person(f, kx, kz + 0.01, PI, 0x3a5a8a, { y: 0.02, hat: 'none', arms: 'front' });
  // les têtes de puits voisines du champ, derrière à gauche : capsules blanches et leurs anneaux
  for (const [x, z] of [[-0.4, -0.38], [-0.4, -0.18]]) {
    f.cyl(0.03, 0.035, 0.012, 8, x, 0, z, 0xc4cad2); f.cyl(0.018, 0.022, 0.08, 8, x, 0.012, z, WHITE);
    f.cyl(0.023, 0.023, 0.006, 8, x, 0.06, z, tint, 'neon'); f.ball(0.02, x, 0.09, z, WHITE, false, 1, 0.7, 1);
    tubeW(p, f.w(x + 0.02, 0.03, z), f.w(mx - 0.13, 0.03, mz + (z + 0.28) * 0.3), 0.006, 0xc4cad2, false, 4);
  }
  // lisière : haie taillée derrière, bacs plantés et fleurs devant, deux bornes lumineuses, banc
  for (let i = 0; i < 6; i++) f.add(new THREE.DodecahedronGeometry(0.04 + H(i, 9) * 0.015, 0), -0.2 + i * 0.1, 0.03, -0.45, dk(LEAF, 0.85 + H(i, 10) * 0.2));
  for (const x of [-0.38]) { f.box(0.14, 0.04, 0.06, x, 0, 0.42, 0xc4cad2); for (let k = 0; k < 4; k++) f.box(0.012, 0.012, 0.012, x - 0.045 + k * 0.03, 0.05, 0.42, [0xd88ab8, 0xf2e27a, 0xb9a6e6, 0xf2f2ee][k]); f.ball(0.03, x, 0.06, 0.42, LEAF, false, 1.6, 0.6, 0.8); }
  for (const x of [-0.2, 0.2]) { f.cyl(0.01, 0.012, 0.06, 6, x, 0, 0.44, WHITE); f.cyl(0.011, 0.011, 0.008, 6, x, 0.06, 0.44, tint, 'neon'); }
  f.box(0.14, 0.012, 0.04, 0.06, 0.04, 0.44, WHITE); for (const s of [-1, 1]) f.box(0.012, 0.04, 0.03, 0.06 + s * 0.06, 0, 0.44, 0xc4cad2);
}

/** Version de loin : les grandes masses (derrick, chevalet ou mât, cuves, machine), sans les détails */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q);
  if (age === 3) {
    const DW = [0x9a7a58, 0x8a6a4a, 0xa88a62][v];
    f.box(0.38, 0.04, 0.38, -0.2, 0, -0.12, dk(DW, 0.78));
    f.add(new THREE.ConeGeometry(0.2, 1.0, 4, 1, true).rotateY(PI / 4).translate(0, 0.5, 0), -0.2, 0.04, -0.12, DW);
    f.box(0.52, 0.03, 0.035, 0.06, 0.29, -0.12, DW);
    f.box(0.3, 0.2, 0.18, 0.3, 0, -0.36, DW); f.gable(0.32, 0.06, 0.22, 0.3, 0.2, -0.36, 0x6a5a4a);
    f.cyl(0.02, 0.02, 0.6, 5, 0.36, 0, -0.04, 0x3a3a3e);
    f.cyl(0.11, 0.115, 0.24, 7, -0.32, 0, 0.22, STAVE);
    f.box(0.3, 0.1, 0.12, 0.25, 0, 0.38, C.wood);
  } else if (age === 4) {
    f.box(0.76, 0.056, 0.3, -0.02, 0, 0, CONCRETE);
    f.box(0.06, 0.44, 0.06, -0.04, 0.05, 0, STEEL);
    f.box(0.7, 0.05, 0.04, -0.03, 0.47, 0, [0xf2b23a, 0x3a7ab8, 0x5a9a5a][v]);
    f.box(0.06, 0.22, 0.05, 0.29, 0.32, 0, [0xd84a3e, 0xf2f2ee, 0xf2b23a][v]);
    f.box(0.12, 0.2, 0.1, -0.33, 0.05, 0, STEEL);
    for (const x of [-0.34, -0.12]) f.cyl(0.09, 0.09, 0.34, 7, x, 0, -0.36, 0xeceae4);
    f.box(0.24, 0.1, 0.1, 0.25, 0.04, -0.27, 0xd8dce2);
    f.box(0.24, 0.1, 0.11, -0.16, 0, 0.33, [0xf2f2ee, 0xd84a3e, 0x3a5a8a][v]);
  } else {
    f.box(0.84, 0.006, 0.7, 0, -0.002, -0.06, 0xd4d6d8);
    f.cyl(0.03, 0.12, 0.98, 4, -0.16, 0, -0.16, WHITE);
    f.cyl(0.075, 0.075, 0.2, 7, 0.04, 0, -0.1, WHITE);
    f.ball(0.13, 0.26, 0.21, -0.28, WHITE); f.box(0.16, 0.1, 0.16, 0.26, 0, -0.28, 0xc4cad2);
    f.box(0.32, 0.012, 0.1, -0.26, 0.1, 0.12, 0x1f3a6a);
    f.box(0.1, 0.1, 0.2, 0.24, 0, 0.0, WHITE);
  }
}

/** Le puits de pétrole des âges 3 à 5, et sa version de loin si le kit la prend */
export function oilwellModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(3, age)), vv = ((v % 3) + 3) % 3;
  if (a === 3) age3(p, K, vv); else if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
