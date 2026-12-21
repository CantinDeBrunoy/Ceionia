import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { GRASS, GRASSD, LEAF, H, dk } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le campus numérique (kind `school` en 2 × 2, âge futuriste) façon maquette (chantier des bâtiments détaillés, déc. 2026),
 * de -1 à 1, façade vers +z. Au fond, le grand bâtiment courbe à deux étages, ses bandeaux vitrés allumés, son toit
 * végétalisé et solaire ; derrière à droite, la tour de verre et son écran (elle garde la silhouette de l'ancien campus, deux
 * fois plus haute que l'université) ; devant à gauche, l'amphithéâtre en plein air et son globe holographique qui tourne ;
 * devant à droite, la bibliothèque sous sa coupole de verre ; au milieu, le jardin, l'arbre, les bancs, les étudiants et
 * leurs tablettes, le robot jardinier, l'aire des drones, les trottinettes, l'auvent solaire
 */
const WHITE = 0xf2f4f6, PEARL = 0xe2e8ec, GLASS = 0x7aa8c0, GLASSL = 0xbfe8f4, DARK = 0x2e3640, STEEL = 0x8a929c;
const SLAB = 0xd8dde0, SOLAR = 0x1f3a6a, WARM = 0xfff1c9;
const TINTS = [0x5af0ff, 0xff5ad8, 0x7affc0];
const SHIRTS = [0x9fe8f0, 0xd8c8f4, 0xf4f6f8, 0xffc87a, 0x8ad8a8, 0xf28aa8];

/** Étudiant ; `pad` : il tient sa tablette qui luit */
function student(f: Fr, x: number, z: number, ry: number, k: number, o: { y?: number; pad?: boolean; arms?: 'down' | 'up' | 'out' | 'one' | 'front' } = {}) {
  person(f, x, z, ry, SHIRTS[k % SHIRTS.length], { y: o.y, arms: o.arms ?? (o.pad ? 'front' : 'down'), hat: 'none', legs: k % 2 ? 0x3a4a6a : 0x4a4a52 });
  if (o.pad) { const g = f.sub(x, z, ry); g.box(0.03, 0.004, 0.022, 0, (o.y ?? 0) + 0.075, 0.03, 0xbff0ff, 'neon'); }
}

/** Arbre rond du campus */
function tree(f: Fr, x: number, z: number, s: number, seed: number) {
  f.cyl(0.012 * s, 0.018 * s, 0.18 * s, 5, x, 0, z, 0x6a4a30);
  f.ball(0.11 * s, x, 0.24 * s, z, dk(LEAF, 0.95 + H(1, seed) * 0.15));
  for (let i = 0; i < 3; i++) { const a = seed + i * 2.1; f.ball(0.07 * s, x + Math.cos(a) * 0.07 * s, 0.2 * s, z + Math.sin(a) * 0.07 * s, dk(LEAF, 0.85 + H(i, seed) * 0.2)); }
}

/** Le grand bâtiment courbe : un arc de façades autour du centre (cx, cz), de l'angle a0 à a1, rayon r, deux étages */
function crescent(f: Fr, cx: number, cz: number, r: number, a0: number, a1: number, n: number, tint: number) {
  const step = (a1 - a0) / n, w = 2 * r * Math.sin(step / 2) + 0.004, D = 0.3, HH = 0.48;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * step, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, ry = -PI / 2 - a;
    const s = f.sub(x, z, ry);
    s.box(w, HH, D, 0, 0, 0, WHITE);
    // les deux bandeaux vitrés, allumés une travée sur deux ; les montants
    for (const [y, h] of [[0.05, 0.15], [0.27, 0.15]]) { s.box(w - 0.02, h, 0.006, 0, y, D / 2 + 0.002, (i + Math.round(y * 10)) % 3 ? GLASS : GLASSL, (i + Math.round(y * 10)) % 3 ? false : true); }
    s.box(0.01, HH - 0.04, 0.012, -w / 2 + 0.005, 0.02, D / 2 + 0.004, PEARL);
    s.box(w, 0.012, 0.03, 0, 0.23, D / 2 + 0.012, PEARL);
    // le toit végétalisé ou ses panneaux solaires
    s.box(w, 0.02, D + 0.02, 0, HH, 0, PEARL);
    if (i % 2) s.box(w - 0.03, 0.014, D - 0.06, 0, HH + 0.02, 0, 0x6fb860);
    else s.add(new THREE.BoxGeometry(w - 0.04, 0.008, D - 0.08), 0, HH + 0.04, 0, SOLAR, false, 0, -0.3);
  }
  // le bandeau de lumière sous l'acrotère, en arc
  f.add(new THREE.TorusGeometry(r - 0.152, 0.005, 3, Math.round(n * 2), a1 - a0).rotateX(PI / 2).rotateY(-a0), cx, HH - 0.004, cz, tint, 'neon');
}

/** Version de loin : l'arc en quelques blocs, la tour, la coupole, l'amphithéâtre, le jardin */
function far(q: Parts, tint: number) {
  const f = new Fr(q);
  f.box(1.96, 0.006, 1.96, 0, -0.002, 0, SLAB);
  for (let i = 0; i < 4; i++) { const a = PI * 0.95 + (i + 0.5) * (PI * 0.75 / 4), x = 0.05 + Math.cos(a) * 0.78, z = 0.1 + Math.sin(a) * 0.78; f.sub(x, z, PI / 2 - a).box(0.62, 0.5, 0.32, 0, 0, 0, WHITE); }
  f.box(0.34, 2.0, 0.34, 0.78, 0, -0.36, GLASS); f.box(0.36, 0.04, 0.36, 0.78, 2.0, -0.36, WHITE); f.box(0.26, 0.16, 0.01, 0.78, 1.66, -0.185, tint, 'neon');
  f.add(new THREE.SphereGeometry(0.26, 8, 4, 0, PI * 2, 0, PI / 2), 0.58, 0.05, 0.58, GLASSL);
  f.cyl(0.36, 0.4, 0.06, 8, -0.55, 0, 0.55, PEARL);
  f.cyl(0.3, 0.3, 0.014, 8, 0.0, 0, 0.0, 0x7ac86a);
}

export function campusModel(p: Parts, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, tint = TINTS[vv], f = new Fr(p);
  // le sol : dalles claires et leurs joints, l'allée centrale balisée de lumière
  f.box(1.96, 0.006, 1.96, 0, -0.002, 0, SLAB);
  for (let i = 0; i < 8; i++) f.box(0.003, 0.004, 1.94, -0.84 + i * 0.24, 0.002, 0, 0xc6cbd0);
  f.box(0.2, 0.004, 0.8, 0.0, 0.003, 0.6, 0xc8cdd2);
  for (const s of [-1, 1]) f.box(0.006, 0.005, 0.8, s * 0.1, 0.004, 0.6, tint, 'neon');
  // le grand bâtiment courbe, au fond, autour du jardin ; son entrée vitrée et son enseigne
  crescent(f, 0.05, 0.1, 0.78, PI, PI * 1.6, 8, tint);
  { const e = f.sub(-0.14, -0.47, PI * 0.1); e.box(0.24, 0.2, 0.06, 0, 0, 0.0, GLASSL, true); e.box(0.28, 0.02, 0.12, 0, 0.2, 0.02, PEARL);
    e.box(0.2, 0.035, 0.006, 0, 0.24, 0.05, DARK); for (let k = 0; k < 5; k++) e.box(0.024, 0.018, 0.004, -0.07 + k * 0.035, 0.248, 0.054, tint, 'neon'); }
  // la tour de verre, à droite : planchers blancs, fenêtres allumées, l'écran qui montre un cours, l'antenne
  // (à droite, devant le clocheton que `schoolSignParts` ajoute à toutes les écoles en 0,68 ; -0,78)
  const tx = 0.78, tz = -0.36, TH = 2.0;
  f.box(0.3, TH, 0.3, tx, 0, tz, GLASS);
  for (let y = 0.16; y < TH; y += 0.16) f.box(0.312, 0.014, 0.312, tx, y, tz, WHITE);
  for (let k = 0; k < 10; k++) for (const s of [0, 1]) if (H(k, s + 9) > 0.45) f.box(0.05, 0.08, 0.004, tx - 0.09 + s * 0.18 - (H(k, 4) > 0.5 ? 0.04 : 0), 0.05 + k * 0.16, tz + 0.152, WARM, true);
  for (const sx of [-1, 1]) f.box(0.014, TH, 0.014, tx + sx * 0.15, 0, tz + 0.15, WHITE);
  f.box(0.34, 0.05, 0.34, tx, TH, tz, WHITE);
  f.box(0.24, 0.15, 0.008, tx, TH - 0.36, tz + 0.158, DARK); f.box(0.22, 0.13, 0.004, tx, TH - 0.35, tz + 0.163, tint, 'neon');
  f.box(0.1, 0.012, 0.004, tx - 0.04, TH - 0.28, tz + 0.166, WHITE, 'neon'); f.box(0.06, 0.06, 0.004, tx + 0.05, TH - 0.33, tz + 0.166, 0xffd25a, 'neon');
  f.cyl(0.005, 0.01, 0.3, 4, tx, TH + 0.05, tz, STEEL); f.box(0.016, 0.016, 0.016, tx, TH + 0.36, tz, 0xff4a3a, true);
  f.cyl(0.13, 0.13, 0.006, 12, tx, TH + 0.05, tz, tint, 'neon');
  // l'amphithéâtre en plein air, devant à gauche : gradins blancs en demi-cercle, l'estrade, le globe holographique qui tourne
  const ax = -0.5, az = 0.56, A0 = 0.75, A1 = 3.85;
  for (let r = 0; r < 3; r++) { const R = 0.2 + r * 0.08, h = 0.03 + r * 0.035, n = 5 + r;
    for (let k = 0; k < n; k++) { const a = A0 + (k + 0.5) * ((A1 - A0) / n), w = 2 * R * Math.sin((A1 - A0) / n / 2) + 0.006;
      f.sub(ax + Math.cos(a) * R, az + Math.sin(a) * R, Math.atan2(-Math.cos(a), -Math.sin(a))).box(w, h, 0.08, 0, 0, 0, r % 2 ? PEARL : WHITE); } }
  f.cyl(0.16, 0.16, 0.012, 12, ax, 0, az, 0x7ac86a);
  f.cyl(0.08, 0.09, 0.03, 10, ax + 0.04, 0, az - 0.04, PEARL);
  { const g = K.turn(f.w(ax + 0.04, 0.2, az - 0.04), [0, 1, 0], 0.4);
    g.add(new THREE.IcosahedronGeometry(0.07, 1), 0, 0, 0, tint, 0, 'neon');
    g.add(new THREE.TorusGeometry(0.09, 0.004, 3, 16).rotateX(PI / 2 - 0.4), 0, 0, 0, WHITE, 0, 'neon'); }
  f.cone(0.05, 0.08, 8, ax + 0.04, 0.03, az - 0.04, tint, 'neon');
  person(f, ax + 0.16, az - 0.12, -PI * 0.25, 0xf4f6f8, { arms: 'one', hat: 'none', legs: 0x2e3640 });
  for (let k = 0; k < 7; k++) { const row = k % 3, a = A0 + 0.3 + k * ((A1 - A0 - 0.6) / 6), r = 0.2 + row * 0.08; student(f, ax + Math.cos(a) * r, az + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)), k, { y: 0.03 + row * 0.035 - 0.035, pad: k % 2 === 0 }); }
  // la bibliothèque sous sa coupole de verre, devant à droite : rayonnages allumés, lecteurs, socle et porte
  const lx = 0.58, lz = 0.58;
  f.cyl(0.27, 0.28, 0.06, 14, lx, 0, lz, WHITE);
  f.add(new THREE.SphereGeometry(0.26, 14, 6, 0, PI * 2, 0, PI / 2), lx, 0.06, lz, GLASSL, true);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; f.add(new THREE.TorusGeometry(0.262, 0.005, 3, 12, PI).rotateY(a), lx, 0.06, lz, WHITE); }
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; f.box(0.1, 0.12, 0.02, lx + Math.cos(a) * 0.15, 0.06, lz + Math.sin(a) * 0.15, [0xd84a3e, 0x3a6ab8, 0xf2c23a, 0x4a8a5a][k], false, 0, PI / 2 - a); }
  f.cyl(0.07, 0.07, 0.05, 10, lx, 0.06, lz, PEARL); student(f, lx - 0.06, lz + 0.06, PI * 0.8, 4, { y: 0.06, pad: true });
  f.box(0.08, 0.1, 0.02, lx - 0.16, 0.06, lz + 0.2, DARK, false, 0, -0.7);
  f.cyl(0.262, 0.262, 0.008, 14, lx, 0.064, lz, tint, 'neon');
  // le jardin au milieu : pelouse ronde, grand arbre, massifs, bancs courbes, les étudiants qui discutent
  f.cyl(0.3, 0.3, 0.014, 16, 0.02, 0, 0.02, 0x7ac86a);
  tree(f, 0.06, -0.02, 1.5, 2); tree(f, -0.16, 0.12, 0.9, 5);
  for (let k = 0; k < 6; k++) { const a = k * 1.05; f.ball(0.035, 0.02 + Math.cos(a) * 0.26, 0.02, 0.02 + Math.sin(a) * 0.26, k % 2 ? 0x6fc87a : 0xf28aa8, false, 1, 0.7, 1); }
  for (const a of [0.6, 2.4]) { f.add(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 10, 1, true, a, 0.6).translate(0, 0.05, 0), 0.02, 0, 0.02, WHITE); f.add(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 10, 1, true, a, 0.6), 0.02, 0, 0.02, PEARL); }
  student(f, 0.28, 0.22, -PI * 0.7, 1, { pad: true }); student(f, 0.34, 0.12, -PI * 0.4, 2, { arms: 'one' }); student(f, -0.3, -0.12, 0.5, 3);
  student(f, 0.05, 0.42, PI, 5, { pad: true }); student(f, -0.04, 0.78, PI, 0); student(f, 0.08, 0.86, 0.2, 2, { pad: true });
  // le robot jardinier qui taille un massif
  { const r = f.sub(-0.26, 0.24, 0.8); r.cyl(0.03, 0.035, 0.05, 8, 0, 0, 0, WHITE); r.ball(0.026, 0, 0.07, 0, PEARL); r.box(0.03, 0.008, 0.004, 0, 0.075, 0.024, tint, 'neon');
    r.box(0.06, 0.008, 0.008, 0.03, 0.05, 0.02, STEEL, false, -0.4); }
  // l'aire des drones (le drone livre un colis) et la borne, à droite du jardin
  const dx = 0.5, dz = 0.05;
  f.cyl(0.11, 0.11, 0.008, 12, dx, 0, dz, DARK); f.add(new THREE.TorusGeometry(0.09, 0.006, 3, 16).rotateX(PI / 2), dx, 0.01, dz, tint, 'neon');
  f.box(0.06, 0.006, 0.014, dx, 0.01, dz, WHITE); f.box(0.014, 0.006, 0.06, dx - 0.02, 0.01, dz, WHITE);
  { const d = f.sub(dx, dz, 0.3); d.box(0.06, 0.02, 0.06, 0, 0.24, 0, WHITE); d.box(0.03, 0.03, 0.03, 0, 0.2, 0, 0xc89a5a);
    for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { d.box(0.05, 0.006, 0.006, u * 0.03, 0.25, w * 0.03, STEEL, false, 0, (u * w > 0 ? 1 : -1) * PI / 4); d.cyl(0.024, 0.024, 0.003, 8, u * 0.05, 0.258, w * 0.05, 0xd8e4ea); } }
  f.box(0.04, 0.12, 0.03, dx + 0.16, 0, dz - 0.06, WHITE); f.box(0.03, 0.03, 0.004, dx + 0.16, 0.08, dz - 0.044, 0x7af07a, 'neon');
  // l'auvent solaire sur l'allée, les trottinettes à leur borne, les lampadaires
  for (const s of [-1, 1]) for (const z of [0.42, 0.8]) f.cyl(0.008, 0.008, 0.3, 5, s * 0.16, 0, z, WHITE);
  f.add(new THREE.BoxGeometry(0.4, 0.01, 0.46), 0, 0.3, 0.61, SOLAR, false, 0, 0.08);
  for (const sx of [-1, 1]) f.box(0.006, 0.006, 0.46, sx * 0.2, 0.3, 0.61, tint, 'neon');
  for (let k = 0; k < 4; k++) { const s = f.sub(0.22 + k * 0.05, 0.9, 0.1); s.box(0.012, 0.004, 0.07, 0, 0.015, 0, k % 2 ? tint : WHITE); s.box(0.004, 0.07, 0.004, 0, 0.015, 0.032, STEEL); s.box(0.03, 0.004, 0.004, 0, 0.085, 0.032, STEEL); }
  for (const [x, z] of [[-0.2, 0.92], [0.24, 0.3], [-0.84, -0.1], [0.92, -0.12]]) { f.cyl(0.005, 0.007, 0.28, 5, x, 0, z, WHITE); f.box(0.05, 0.01, 0.02, x, 0.28, z, WARM, true); }
  // le mât aux couleurs du village, au bout de l'allée
  f.cyl(0.004, 0.005, 0.5, 4, -0.14, 0, 0.96, STEEL);
  K.sway(f.w(-0.14, 0.48, 0.96), [0, 1, 0], 0.4, 1.1).box(0.1, 0.06, 0.004, 0.05, -0.03, 0, TEAM_FLAG);
  // les bordures plantées, les touffes
  for (let i = 0; i < 18; i++) {
    const t = i / 18, x = -0.95 + t * 1.9, z = 0.96;
    if (Math.abs(x + 0.14) < 0.16 || Math.abs(x) < 0.12) continue;
    f.ball(0.03, x, 0.012, z, dk(GRASSD, 0.9 + H(i, 7) * 0.2), false, 1, 0.7, 1);
  }
  for (let i = 0; i < 8; i++) f.cone(0.012, 0.04, 4, 0.9 - H(i, 11) * 0.1, 0, 0.2 + H(i, 12) * 0.2, GRASS);
  if (K.far) far(K.far(), tint);
}
