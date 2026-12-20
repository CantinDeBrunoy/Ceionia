import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, tubeW, person, type ModelKit, type V3, PI } from './frame';
import { hash2 } from '../core/rng';

/**
 * La carrière, façon maquette (chantier des bâtiments détaillés, 20 déc. 2026 : variante A, front en gradins). Une case : de -0,5 à 0,5, façade vers +z.
 * Les aides du moteur de modèles (pièces qui tournent, personnages animés, fumée) arrivent par `ModelKit`, pour ne pas
 * importer models.ts. Les couleurs reprennent celles de la palette `C` de models.ts (même valeur : la recoloration d'un
 * autre peuple les reconnaît)
 */
const C = {
  wood: 0xb08968, darkwood: 0x7a6355, darkstone: 0x9d9890, metal: 0x9aa3ad, white: 0xf7f3ec, red: 0xd8786c,
  terracotta: 0xe39a86, thatch: 0xdcc080, slate: 0x8e9bb4, gold: 0xe8c66a, green: 0x9ccf92, darkgreen: 0x7fb87f,
};
const ROCK = 0xa8a296, CUT = 0xc8c2b4, CUTW = 0xd6d0c2, STRATA = 0xb9ad98, DUST = 0xb0a890, GRASS = 0x8fb06a, GRASSD = 0x739a50;
const ROPE = 0xcdb98a, IRON = 0x4a4a50, LEAF = 0x6a9a48;
const H = (i: number, k: number) => hash2(i, k, 523);
const dk = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();

/** Plaquette w × h × d centrée réduite à ses faces vues (devant, dessus, et les côtés si `sides`) */
function slab(w: number, h: number, d: number, sides = false): THREE.BufferGeometry {
  const q: number[][][] = [
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
    [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
  ];
  if (sides) q.push([[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]);
  const pos: number[] = [];
  for (const f of q) for (const k of [0, 1, 2, 0, 2, 3]) pos.push((f[k][0] * w) / 2, (f[k][1] * h) / 2, (f[k][2] * d) / 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** Rocher brut anguleux */
function rock(p: Parts, x: number, y: number, z: number, r: number, color: number, seed: number, sy = 0.85, sz = 0.8) {
  p.add(new THREE.DodecahedronGeometry(r, 0).scale(1, sy, sz), x, y, z, color, H(seed, 1) * 3, false, (H(seed, 2) - 0.5) * 0.6);
}
/** Poutre de section carrée t entre deux points */
function beam(p: Parts, a: V3, b: V3, t: number, color: number) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  const g = new THREE.BoxGeometry(t, L, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  p.add(g, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2, color);
}

/**
 * Front de taille en gradins : chaque gradin est monté lit par lit de blocs (face avant et dessus seulement), un lit sur deux
 * plus ocre (les strates) ; `tiers` : [avant, arrière, hauteur] de chaque gradin, du plus bas au plus haut ; x de `x0` à `x1`
 */
function face(p: Parts, tiers: [number, number, number][], x0: number, x1: number, seed: number, lit = 0.055) {
  tiers.forEach(([zf, zb, h], k) => {
    const xa = x0 + k * 0.025, xb = x1 - k * 0.03;
    for (let y = 0, row = 0; y < h - 0.001; y += lit, row++) {
      let x = xa + H(seed + row, k) * 0.02;
      for (let i = 0; x < xb - 0.01; i++) {
        const w = Math.min(0.07 + H(seed + row * 13 + i, k + 7) * 0.09, xb - x), hh = Math.min(lit, h - y);
        const col = dk(row % 2 ? STRATA : CUT, 0.9 + H(i, seed + row + k * 31) * 0.14);
        const last = x + w >= xb - 0.012;
        p.add(slab(w - 0.004, hh - 0.003, zf - zb, i === 0 || last), x + w / 2, 0.012 + y + hh / 2, (zf + zb) / 2 + (H(i, row + 50) - 0.5) * 0.008, col, (H(i, row + 60) - 0.5) * 0.03);
        x += w;
      }
    }
  });
}
/** Dessus herbu du front (une bande bossue), touffes, un arbuste */
function grassTop(p: Parts, x0: number, x1: number, y: number, zf: number, zb: number, seed: number, tree?: [number, number]) {
  p.box(x1 - x0, 0.03, zf - zb, (x0 + x1) / 2, y, (zf + zb) / 2, GRASS);
  for (let i = 0; i < 12; i++) p.sphere(0.016 + H(i, seed) * 0.014, x0 + 0.02 + H(i, seed + 1) * (x1 - x0 - 0.04), y + 0.03, zf - 0.01 - H(i, seed + 2) * 0.03, H(i, seed + 3) < 0.5 ? GRASS : GRASSD, 0, 0.7);
  if (tree) {
    const [tx, tz] = tree;
    p.cyl(0.01, 0.014, 0.1, 5, tx, y + 0.03, tz, C.darkwood);
    for (let i = 0; i < 4; i++) p.add(new THREE.DodecahedronGeometry(0.045 + H(i, seed + 5) * 0.02, 0), tx + (H(i, seed + 6) - 0.5) * 0.06, y + 0.15 + H(i, seed + 7) * 0.04, tz + (H(i, seed + 8) - 0.5) * 0.05, i % 2 ? LEAF : GRASSD, i);
  }
}
/** Le carreau : sol de poussière de pierre en taches irrégulières, éclats et cailloux */
function yard(p: Parts, seed: number, r = 0.46, disc = true) {
  // (à l'Antiquité, pas de disque : le carreau se perd dans le pré en taches de poussière)
  if (disc) p.cyl(r, r + 0.01, 0.012, 16, 0, 0, 0, DUST);
  for (let i = 0; i < 7; i++) {
    const a = H(i, seed) * PI * 2, d = H(i, seed + 1) * r * 0.7;
    p.cyl(0.05 + H(i, seed + 2) * 0.06, 0.06 + H(i, seed + 2) * 0.06, 0.003, 7, Math.cos(a) * d, 0.012, Math.sin(a) * d, dk(DUST, 0.88 + H(i, seed + 3) * 0.16));
  }
  for (let i = 0; i < 22; i++) p.add(new THREE.IcosahedronGeometry(0.007 + H(i, seed + 4) * 0.01, 0), -0.4 + H(i, seed + 5) * 0.8, 0.016, -0.08 + H(i, seed + 6) * 0.5, H(i, seed + 7) < 0.6 ? CUT : dk(ROCK, 0.85));
  // herbes au bord du carreau
  for (let i = 0; i < 12; i++) {
    const a = H(i, seed + 8) * PI * 2, d = r - 0.02 + H(i, seed + 9) * 0.03;
    if (Math.sin(a) < -0.3) continue;
    p.sphere(0.012 + H(i, seed + 10) * 0.012, Math.cos(a) * d, 0.012, Math.sin(a) * d, H(i, seed + 11) < 0.5 ? GRASS : GRASSD, 0, 0.7);
  }
}
/** Tas de gravats au pied du front */
function rubble(p: Parts, x: number, z: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) rock(p, x + (H(i, seed) - 0.5) * 0.1, 0.018 + H(i, seed + 1) * 0.02, z + (H(i, seed + 2) - 0.5) * 0.07, 0.016 + H(i, seed + 3) * 0.02, H(i, seed + 4) < 0.5 ? ROCK : CUT, seed + i);
}
/** Pile de blocs taillés en pyramide sur deux madriers */
function stack(p: Parts, x0: number, z0: number, n: number, ry: number, seed: number) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u: number, w: number): [number, number] => [x0 + u * c + w * s, z0 - u * s + w * c];
  for (const u of [-0.05, 0.05]) { const [x, z] = P(0, u); p.box((n * 0.08) + 0.02, 0.014, 0.018, x, 0.012, z, C.darkwood, ry); }
  for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) {
    const [x, z] = P(-(n - row - 1) * 0.04 + i * 0.08, (H(i, seed + row) - 0.5) * 0.01);
    p.add(slab(0.074, 0.052, 0.088, true), x, 0.026 + 0.026 + row * 0.054, z, dk(H(i + row, seed) < 0.5 ? CUT : CUTW, 0.95 + H(i, seed + 9) * 0.08), ry + (H(i, seed + row + 3) - 0.5) * 0.06);
  }
}
/** Échelle appuyée de (a) à (b), `n` barreaux */
function ladder(p: Parts, a: V3, b: V3, n: number, color = C.wood) {
  const dx = 0.02;
  for (const s of [-1, 1]) beam(p, [a[0] + s * dx, a[1], a[2]], [b[0] + s * dx, b[1], b[2]], 0.007, color);
  for (let i = 1; i <= n; i++) { const t = i / (n + 1); p.box(dx * 2, 0.005, 0.005, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, color); }
}
/** Charrette à deux roues chargée de moellons, orientée selon `ry` (timon vers +x local) */
function cart(p: Parts, x: number, z: number, ry: number, seed: number) {
  const f = new Fr(p, x, z, ry);
  f.box(0.2, 0.018, 0.12, 0, 0.065, 0, C.wood);
  for (const s of [-1, 1]) { f.box(0.2, 0.035, 0.01, 0, 0.083, s * 0.06, dk(C.wood, 0.9)); f.box(0.01, 0.035, 0.12, s * 0.1, 0.083, 0, dk(C.wood, 0.9)); }
  for (const s of [-1, 1]) {
    f.add(new THREE.TorusGeometry(0.052, 0.008, 4, 12), 0.01, 0.052, s * 0.075, C.darkwood);
    for (let k = 0; k < 3; k++) f.add(new THREE.BoxGeometry(0.006, 0.1, 0.006), 0.01, 0.052, s * 0.075, C.darkwood, false, k * PI / 3);
  }
  for (const s of [-1, 1]) f.tube([0.1, 0.07, s * 0.035], [0.26, 0.024, s * 0.025], 0.006, C.wood);
  for (let i = 0; i < 5; i++) f.ball(0.024 + H(i, seed) * 0.012, (H(i, seed + 1) - 0.5) * 0.13, 0.1 + H(i, seed + 2) * 0.02, (H(i, seed + 3) - 0.5) * 0.07, H(i, seed + 4) < 0.5 ? CUT : ROCK);
}
/**
 * Tailleur au travail : corps figé, le bras qui tient le maillet bat la mesure (personnage animé du kit, à défaut figé) ;
 * `ry` : il regarde vers +z local tourné de ry
 */
function mason(K: ModelKit, f: Fr, x: number, z: number, ry: number, body: number, phase: number, y = 0, hat: 'cap' | 'brim' | 'none' | 'helmet' = 'cap', hatColor = 0x8a6a48) {
  person(f, x, z, ry, body, { y, arms: 'one', hat, hatColor });
  const g = f.sub(x, z, ry), sh = g.w(-0.037, y + 0.13, 0);
  const draw = (q: Parts) => {
    const h = g.on(q, [0, 0, 0]);
    h.box(0.016, 0.016, 0.05, -0.037, y + 0.122, 0.03, body);
    h.box(0.004, 0.004, 0.05, -0.037, y + 0.125, 0.07, C.darkwood);
    h.box(0.02, 0.016, 0.016, -0.037, y + 0.12, 0.094, IRON);
  };
  if (K.fan) K.fan(draw, sh, [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)], 0.55, 1.6, phase);
  else draw(f.p);
}

/**
 * Toit à deux pans (faîtage le long de x local, tourné de `ry`), couvert de rangs de tuiles ou de lauzes un peu décalés :
 * pignons pleins (`wall`), débord `ov` à l'égout et aux rives, faîtage en boudin
 */
function tiledRoof(p: Parts, x: number, y: number, z: number, w: number, d: number, h: number, color: number, wall: number, ry = 0, rows = 5, ov = 0.025) {
  p.gable(w, h, d, x, y, z, wall, ry);
  const a = Math.atan2(h, d / 2), sl = Math.hypot(d / 2, h) + ov, rl = sl / rows;
  for (const s of [-1, 1]) for (let k = 0; k < rows; k++) {
    // le rang k, compté depuis le faîte, posé sur le pan un peu au-dessus du précédent
    const u = (k + 0.5) * rl, g = new THREE.BoxGeometry(w + ov * 2, 0.01, rl + 0.006)
      .translate(0, 0.006 + (k % 2) * 0.002, s * u).rotateX(s * a).translate(0, h, 0).rotateY(ry);
    p.add(g, x, y, z, dk(color, 0.86 + ((k + (s > 0 ? 0 : 1)) % 2) * 0.1 + hash2(k, s + 2, 9) * 0.05));
  }
  p.add(new THREE.CylinderGeometry(0.011, 0.011, w + ov * 2, 6).rotateZ(PI / 2).translate(0, h + 0.008, 0).rotateY(ry), x, y, z, dk(color, 0.78));
}


/** Bœuf de trait, tourné vers +x local */
function ox(f: Fr) {
  const hide = 0xc8b8a0;
  f.box(0.14, 0.07, 0.07, -0.02, 0.06, 0, hide); f.box(0.05, 0.05, 0.05, 0.08, 0.09, 0, hide);
  f.box(0.02, 0.02, 0.03, 0.11, 0.09, 0, dk(hide, 0.75));
  for (const s of [-1, 1]) {
    f.box(0.006, 0.03, 0.006, 0.08, 0.14, s * 0.025, 0xe8e0c8, false, -s * 0.4);
    for (const dx of [-0.07, 0.03]) f.box(0.016, 0.05, 0.016, dx, 0.012, s * 0.025, dk(hide, 0.8));
  }
  f.box(0.012, 0.012, 0.012, -0.095, 0.08, 0, dk(hide, 0.7));
  f.box(0.016, 0.016, 0.1, 0.06, 0.13, 0, C.darkwood);
}
/** Lanterne pendue (une flamme qui vacille la nuit) */
function lantern(p: Parts, x: number, y: number, z: number) {
  p.box(0.004, 0.02, 0.004, x, y, z, IRON);
  p.box(0.024, 0.03, 0.024, x, y - 0.03, z, 0xffc070, 0, true);
  p.box(0.022, 0.005, 0.022, x, y - 0.002, z, IRON);
}
/** Voie étroite de la carrière (le long de z, de z0 à z1) : traverses et deux rails */
function rails(p: Parts, x: number, z0: number, z1: number) {
  for (let z = z0; z <= z1; z += 0.06) p.box(0.1, 0.008, 0.02, x, 0.012, z, C.darkwood);
  for (const s of [-1, 1]) p.box(0.008, 0.01, z1 - z0 + 0.03, x + s * 0.03, 0.02, (z0 + z1) / 2, 0x6a6a70);
}
/** Wagonnet de fer chargé de moellons, sur la voie */
function wagon(p: Parts, x: number, z: number, seed: number) {
  p.box(0.075, 0.045, 0.1, x, 0.04, z, 0x5a4a3c);
  for (const s of [-1, 1]) p.box(0.08, 0.012, 0.012, x, 0.08, z + s * 0.05, 0x3c3c40);
  for (const dz of [-0.03, 0.03]) for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 8).rotateZ(PI / 2), x + s * 0.03, 0.036, z + dz, 0x2a2a2e);
  for (let i = 0; i < 4; i++) rock(p, x + (H(i, seed) - 0.5) * 0.04, 0.095, z + (H(i, seed + 1) - 0.5) * 0.06, 0.02, H(i, seed + 2) < 0.5 ? CUT : ROCK, seed + i);
}

/** Tenue des ouvriers selon l'âge : couleurs du buste et coiffe */
const CREW: { body: number[]; hat: 'none' | 'cap' | 'brim' | 'helmet'; hatColor: number }[] = [
  { body: [0xb89470], hat: 'none', hatColor: 0 },
  { body: [0xe8dcc0, 0xc8a070, 0xa8624a], hat: 'none', hatColor: 0 },
  { body: [0x6a7a8a, 0x7a5a3a, 0x5a6a48, 0x8a5a44], hat: 'cap', hatColor: 0x8a6a48 },
  { body: [0x3a4a6a, 0x5a5a60, 0x6a4a3a, 0x4a5a48], hat: 'cap', hatColor: 0x2a2a30 },
  { body: [0xf28a3c, 0xf2c84b, 0xf28a3c, 0x3a5a8a], hat: 'helmet', hatColor: 0xf2c84b },
];

/**
 * Carrière façon maquette, âges 1 à 4 (le futur reçoit le modèle moderne et ses ajouts) : un front de taille en trois gradins
 * au fond, dessus herbu, rochers bruts aux côtés, gravats ; l'engin de levage de l'âge à gauche (chèvre et treuil à bras,
 * grue à roue, grue derrick et treuil à vapeur, pelleteuse), l'abri des tailleurs devant à gauche, les blocs empilés à droite
 * et ce qui les emporte devant (charrette et bœuf, wagonnets, tombereau). `v` : variante de la case (graines, arbuste, toit)
 */
function quarryNear(p: Parts, age: number, K: ModelKit, v: number) {
  const f = new Fr(p), s0 = v * 17, crew = CREW[age], wear = (i: number) => crew.body[i % crew.body.length];
  const hat = crew.hat, modern = age >= 4;
  yard(p, 11 + s0, 0.46, age >= 2);
  // le front : trois gradins qui montent vers le fond (lits plus épais et plus gris à l'âge moderne, coupés à la scie)
  face(p, [[-0.14, -0.25, 0.1], [-0.25, -0.35, 0.2], [-0.35, -0.46, 0.3]], -0.44, 0.44, 40 + s0, modern ? 0.075 : 0.055);
  grassTop(p, -0.43, 0.42, 0.312, -0.36, -0.46, 70 + s0, v % 2 ? [-0.3, -0.42] : [0.32, -0.42]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) rock(p, s * (0.42 - i * 0.012), 0.05 + i * 0.08, -0.2 - i * 0.08, 0.06 + H(i, s + 3 + s0) * 0.02, i % 2 ? ROCK : dk(ROCK, 0.86), 80 + i + s * 5 + s0, 0.9, 0.7);
  // les marques de l'outil sur le premier gradin : rainures de coin, puis trous de barre à mine à l'âge industriel
  if (age >= 3) for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) p.add(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 5).rotateX(PI / 2), -0.36 + i * 0.1, 0.04 + j * 0.04, -0.139, 0x3a3630);
  else for (let i = 0; i < 9; i++) p.box(0.004, 0.08, 0.004, -0.38 + i * 0.09, 0.02, -0.138, dk(ROCK, 0.78));
  // un bloc à moitié détaché et ses coins de bois (ou de fer)
  p.add(slab(0.11, 0.07, 0.08, true), -0.1, 0.112 + 0.035, -0.21, CUTW, 0.08);
  for (let i = 0; i < 3; i++) p.box(0.01, 0.026, 0.016, -0.14 + i * 0.035, 0.18, -0.21, age >= 3 ? IRON : C.wood, 0, false, 0.12);
  // un tailleur sur le front : sur l'échafaudage (Moyen Âge, âge industriel) ou sur le gradin
  if (age === 2 || age === 3) {
    for (const x of [0.16, 0.3]) for (const z of [-0.08, -0.16]) beam(p, [x, 0.012, z], [x, 0.3, z], 0.012, age === 3 ? 0x5a5a60 : C.darkwood);
    for (const y of [0.11, 0.21]) { p.box(0.17, 0.008, 0.1, 0.23, y, -0.12, C.wood); for (const z of [-0.08, -0.16]) p.box(0.16, 0.008, 0.008, 0.23, y + 0.05, z, C.darkwood); }
    beam(p, [0.16, 0.012, -0.08], [0.3, 0.21, -0.08], 0.007, C.darkwood);
    mason(K, f, 0.24, -0.12, PI, wear(0), 0.3, 0.218, hat, crew.hatColor);
  } else mason(K, f, 0.22, -0.3, 0, wear(0), 0.3, 0.212, hat, crew.hatColor);
  if (!modern) ladder(p, [0.08, 0.012, -0.04], [0.12, 0.22, -0.1], 6);
  else {
    // l'escalier de chantier à garde-corps jaune qui monte au gradin
    for (let i = 0; i < 6; i++) p.box(0.07, 0.01, 0.03, 0.08, 0.012 + i * 0.035, -0.02 - i * 0.022, 0x8a8a90);
    for (const s of [-1, 1]) beam(p, [0.08 + s * 0.035, 0.07, -0.02], [0.08 + s * 0.035, 0.26, -0.13], 0.006, 0xf2c84b);
  }

  // ---- l'engin de levage de l'âge ----
  const cx = -0.24, cz = 0.04;
  if (age === 1) {
    // la chèvre : trois perches liées en haut, la poulie, le bloc levé ; le treuil à bras au pied, deux hommes aux leviers
    const top: V3 = [cx + 0.04, 0.46, cz - 0.02];
    for (const [dx, dz] of [[-0.12, -0.08], [0.12, -0.08], [0.02, 0.13]]) tubeW(p, [cx + dx, 0.012, cz + dz], top, 0.011, C.darkwood, false, 6);
    p.add(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 8).rotateX(PI / 2), top[0], top[1] - 0.03, top[2], C.wood);
    tubeW(p, [top[0], top[1] - 0.03, top[2]], [top[0], 0.18, top[2]], 0.003, ROPE, false, 4);
    p.add(slab(0.09, 0.065, 0.075, true), top[0], 0.135, top[2], CUTW, 0.2);
    for (const s of [-1, 1]) p.box(0.012, 0.07, 0.012, cx - 0.02 + s * 0.06, 0.012, cz + 0.1, C.darkwood);
    const drum = K.turn([cx - 0.02, 0.07, cz + 0.1], [1, 0, 0], 0.12);
    drum.add(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 8).rotateZ(PI / 2), 0, 0, 0, C.wood);
    for (const s of [-1, 1]) for (const r of [0, PI / 2]) drum.add(new THREE.BoxGeometry(0.008, 0.1, 0.008), s * 0.045, 0, 0, C.darkwood, 0, false, 0, r);
    tubeW(p, [cx - 0.02, 0.08, cz + 0.1], [top[0], top[1] - 0.03, top[2]], 0.003, ROPE, false, 4);
    for (const s of [-1, 1]) person(f, cx - 0.02 + s * 0.1, cz + 0.12, s * PI / 2, wear(s + 1), { arms: 'front', hat: 'none' });
    // les tambours d'une colonne, couchés sur des cales
    for (let i = 0; i < 3; i++) { p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10).rotateZ(PI / 2), -0.08 + i * 0.06, 0.047, -0.02, CUTW); p.box(0.012, 0.012, 0.05, -0.08 + i * 0.06, 0.012, -0.02, C.darkwood); }
  } else if (age === 2) {
    // la grue à roue : bâti, roue qui tourne lentement (le marcheur dedans), flèche haubanée, corde, bloc suspendu
    const cy = 0.19, R = 0.15;
    p.box(0.2, 0.018, 0.15, cx, 0.012, cz, C.darkwood);
    for (const s of [-1, 1]) for (const d of [-1, 1]) beam(p, [cx + d * 0.08, 0.03, cz + s * 0.06], [cx, cy, cz + s * 0.06], 0.013, C.wood);
    p.add(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 6).rotateX(PI / 2), cx, cy, cz, IRON);
    const wheel = K.turn([cx, cy, cz], [0, 0, 1], -0.06);
    for (const dz of [-0.032, 0.032]) {
      wheel.add(new THREE.TorusGeometry(R, 0.01, 4, 20), 0, 0, dz, C.wood);
      for (let k = 0; k < 6; k++) wheel.add(new THREE.BoxGeometry(0.007, R * 2, 0.007), 0, 0, dz, C.darkwood, 0, false, (k * PI) / 6);
    }
    for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2; wheel.add(new THREE.BoxGeometry(0.014, 0.008, 0.07), Math.cos(a) * (R - 0.004), Math.sin(a) * (R - 0.004), 0, dk(C.wood, 0.92), 0, false, a + PI / 2); }
    person(f, cx, cz, PI / 2, wear(1), { y: cy - R + 0.004, arms: 'front', hat: 'none' });
    const top: V3 = [-0.02, 0.44, 0.08];
    beam(p, [cx + 0.06, 0.03, cz], top, 0.016, C.darkwood);
    tubeW(p, [cx - 0.06, 0.3, cz], top, 0.004, ROPE);
    tubeW(p, [cx, cy, cz], [top[0], top[1] - 0.02, top[2]], 0.003, ROPE);
    p.add(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 8).rotateX(PI / 2), top[0], top[1] - 0.012, top[2], C.darkwood);
    tubeW(p, [top[0], top[1] - 0.02, top[2]], [top[0], 0.17, top[2]], 0.003, ROPE, false, 4);
    p.box(0.05, 0.012, 0.012, top[0], 0.16, top[2], IRON);
    p.add(slab(0.09, 0.065, 0.075, true), top[0], 0.125, top[2], CUTW, 0.3);
  } else if (age === 3) {
    // la grue derrick : mât de fer en treillis haubané, flèche, crochet et bloc ; le treuil à vapeur à son pied, qui fume
    const mx = cx - 0.05, mz = cz - 0.02, mh = 0.46;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(p, [mx + a * 0.025, 0.012, mz + b * 0.025], [mx + a * 0.01, mh, mz + b * 0.01], 0.008, 0x4a4a52);
    for (let y = 0.08; y < mh; y += 0.08) { const w = 0.05 - (y / mh) * 0.03; p.box(w + 0.01, 0.005, 0.005, mx, y, mz - w / 2, 0x4a4a52); p.box(w + 0.01, 0.005, 0.005, mx, y, mz + w / 2, 0x4a4a52); p.box(0.005, 0.005, w + 0.01, mx - w / 2, y, mz, 0x4a4a52); p.box(0.005, 0.005, w + 0.01, mx + w / 2, y, mz, 0x4a4a52); }
    const tip: V3 = [0.02, 0.4, 0.09];
    beam(p, [mx, 0.08, mz], tip, 0.012, 0x4a4a52);
    tubeW(p, [mx, mh, mz], tip, 0.003, ROPE, false, 4);
    for (const [dx, dz] of [[-0.2, 0.35], [-0.2, -0.3]]) tubeW(p, [mx, mh - 0.01, mz], [mx + dx, 0.015, mz + dz], 0.0025, 0x3a3a3a, false, 3);
    tubeW(p, [tip[0], tip[1], tip[2]], [tip[0], 0.18, tip[2]], 0.003, 0x3a3a3a, false, 4);
    p.box(0.012, 0.02, 0.012, tip[0], 0.16, tip[2], IRON);
    p.add(slab(0.09, 0.065, 0.075, true), tip[0], 0.125, tip[2], CUTW, 0.3);
    const bx = cx + 0.02, bz = cz + 0.14;
    p.box(0.13, 0.012, 0.1, bx, 0.012, bz, C.darkwood);
    p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10).rotateZ(PI / 2), bx - 0.01, 0.06, bz, 0x2e2e34);
    p.cyl(0.012, 0.014, 0.14, 7, bx - 0.05, 0.06, bz, 0x2e2e34); p.cyl(0.018, 0.012, 0.015, 7, bx - 0.05, 0.2, bz, 0x2e2e34);
    smoke(K, bx - 0.05, 0.22, bz);
    p.add(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 12).rotateX(PI / 2), bx + 0.05, 0.065, bz + 0.055, 0xb83a2e);
    p.add(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 8).rotateZ(PI / 2), bx + 0.05, 0.065, bz, 0x6a6a70);
    p.box(0.012, 0.018, 0.012, bx - 0.01, 0.025, bz - 0.06, 0xd8b04a);
    person(f, bx + 0.02, bz + 0.1, PI, wear(1), { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  } else {
    // la pelleteuse au pied du front : chenilles, tourelle, cabine vitrée, flèche, bras et godet tendus vers les gradins
    const yel = 0xf2c84b, dkc = 0x2a2a2e, ex = cx + 0.02, ez = cz - 0.02;
    for (const s of [-1, 1]) { p.box(0.07, 0.04, 0.2, ex + s * 0.055, 0.012, ez, dkc); for (let k = 0; k < 5; k++) p.box(0.072, 0.006, 0.012, ex + s * 0.055, 0.05, ez - 0.08 + k * 0.04, 0x3c3c40); }
    p.box(0.14, 0.06, 0.13, ex, 0.052, ez + 0.01, yel);
    p.box(0.06, 0.07, 0.06, ex + 0.035, 0.112, ez + 0.03, 0x9fd0e4); p.box(0.064, 0.006, 0.064, ex + 0.035, 0.182, ez + 0.03, yel);
    p.box(0.06, 0.04, 0.05, ex - 0.03, 0.112, ez + 0.04, 0x5d6878);
    p.add(new THREE.BoxGeometry(0.03, 0.03, 0.22).translate(0, 0, -0.11), ex - 0.01, 0.13, ez - 0.03, yel, 0, false, 0, 0.6);
    p.add(new THREE.BoxGeometry(0.024, 0.024, 0.14).translate(0, 0, -0.07), ex - 0.01, 0.25, ez - 0.2, yel, 0, false, 0, -0.9);
    p.box(0.07, 0.045, 0.05, ex - 0.01, 0.14, ez - 0.3, 0x5d6878);
    person(f, ex + 0.035, ez + 0.03, 0, wear(0), { y: 0.06, arms: 'front', hat: 'helmet', hatColor: 0xf2c84b });
    // le tapis roulant vers le tas de gravier, la trémie
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(0.01, 0.08, 0.01, -0.06 + x * 0.035, 0.012, 0.0 + z * 0.035, 0x5d6878);
    p.add(new THREE.ConeGeometry(0.07, 0.07, 4).rotateX(PI).rotateY(PI / 4), -0.06, 0.125, 0.0, yel);
    p.add(new THREE.BoxGeometry(0.3, 0.018, 0.05), -0.06 + 0.12, 0.18, 0.0, 0x3c3c3c, 0, false, 0.35);
  }

  // ---- les blocs taillés empilés, les dalles ----
  stack(p, 0.3, 0.17, 3 - (v % 3 === 2 ? 1 : 0), 0.1, 90 + s0);
  stack(p, 0.34, 0.36, 2, -0.25, 95 + s0);
  for (let i = 0; i < 3; i++) p.add(slab(0.11, 0.013, 0.085, true), 0.12, 0.018 + i * 0.014, 0.38, dk(CUT, 0.95 + i * 0.03), (H(i, 7) - 0.5) * 0.2);

  // ---- ce qui emporte la pierre, devant ----
  if (age <= 2) {
    cart(p, 0.04, 0.24, -0.5, 100 + s0);
    if (age === 1) ox(new Fr(p, 0.04 + Math.cos(-0.5) * 0.34, 0.24 - Math.sin(-0.5) * 0.34, -0.5));
    person(f, 0.17, 0.28, -0.6, wear(2), { arms: 'front', hat: age === 2 ? 'brim' : 'none', hatColor: 0x9a7a48 });
  } else if (age === 3) {
    rails(p, 0.08, -0.12, 0.44);
    wagon(p, 0.08, 0.06, 150 + s0); wagon(p, 0.08, 0.2, 160 + s0);
    person(f, 0.17, 0.3, -PI / 2, wear(2), { arms: 'front', hat: 'cap', hatColor: 0x2a2a30 });
  } else {
    // le tombereau chargé, le tas de gravier sous le tapis
    const yel = 0xf2c84b, dkc = 0x2a2a2e, tx = 0.06, tz = 0.3;
    p.box(0.22, 0.03, 0.11, tx, 0.04, tz, dkc);
    p.box(0.14, 0.07, 0.12, tx - 0.03, 0.07, tz, yel); p.sphere(0.05, tx - 0.03, 0.14, tz, 0x9a9488, 0, 0.6);
    p.box(0.06, 0.08, 0.1, tx + 0.09, 0.07, tz, yel); p.box(0.004, 0.04, 0.08, tx + 0.122, 0.11, tz, 0x9fd0e4);
    for (const x of [-0.06, 0.08]) for (const sd of [-1, 1]) p.add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10).rotateX(PI / 2), tx + x, 0.035, tz + sd * 0.065, dkc);
    p.cone(0.1, 0.1, 8, 0.18, 0.012, 0.0, 0xa8a090);
    for (const [x, z] of [[0.2, 0.46], [0.27, 0.45], [-0.12, 0.44]]) { p.cone(0.014, 0.04, 6, x, 0.012, z, 0xf28a3c); p.cyl(0.011, 0.011, 0.005, 6, x, 0.026, z, C.white); }
    person(f, 0.24, 0.24, -0.8, wear(1), { arms: 'one', hat: 'helmet', hatColor: 0xffffff });
  }

  // ---- l'abri des tailleurs, devant à gauche ----
  const ax = -0.3, az = 0.3;
  if (age <= 2) {
    // appentis de bois au toit de tuiles (tuiles, bardeaux ou ardoises selon la case au Moyen Âge), établi et outils
    for (const [dx, dz] of [[-0.09, -0.07], [0.09, -0.07], [-0.09, 0.07], [0.09, 0.07]]) p.box(0.016, 0.17, 0.016, ax + dx, 0.012, az + dz, C.darkwood);
    for (const dz of [-0.07, 0.07]) p.box(0.21, 0.014, 0.014, ax, 0.18, az + dz, C.darkwood);
    const rc = age === 1 ? C.terracotta : [C.terracotta, 0x8a6a50, C.slate][v % 3];
    tiledRoof(p, ax, 0.19, az, 0.16, 0.22, 0.08, rc, age === 1 ? 0xe8dcc0 : C.wood, PI / 2, 4);
    if (age === 2) {
      // le pan du fond fermé de planches, une bâche rouge tendue de côté
      for (let i = 0; i < 5; i++) p.box(0.035, 0.16, 0.008, ax - 0.07 + i * 0.035, 0.012, az - 0.075, dk(C.wood, 0.85 + (i % 2) * 0.1));
      p.add(new THREE.BoxGeometry(0.11, 0.004, 0.09), ax + 0.15, 0.13, az - 0.03, 0xb8463d, 0, false, -0.25, 0.2);
      tubeW(p, [ax + 0.2, 0.012, az - 0.07], [ax + 0.2, 0.13, az - 0.07], 0.004, C.darkwood);
    } else for (let i = 0; i < 2; i++) p.cyl(0.02, 0.012, 0.07, 7, ax - 0.07 + i * 0.035, 0.012, az - 0.06, 0xc87850);
    lantern(p, ax + 0.09, 0.17, az + 0.08);
    // le brasero des tailleurs : trépied de fer, coupe, braises et flammes qui vacillent la nuit
    const fx = ax + 0.2, fz = az - 0.12;
    for (let k = 0; k < 3; k++) { const a = k * 2.1; tubeW(p, [fx + Math.cos(a) * 0.03, 0.012, fz + Math.sin(a) * 0.03], [fx, 0.06, fz], 0.004, IRON, false, 4); }
    p.cyl(0.03, 0.018, 0.02, 8, fx, 0.06, fz, IRON);
    p.cyl(0.026, 0.026, 0.006, 8, fx, 0.074, fz, 0xd8582e, true);
    for (const [dx, dz, h] of [[0, 0, 0.05], [0.012, 0.008, 0.035], [-0.01, -0.006, 0.03]]) p.cone(0.012, h, 5, fx + dx, 0.078, fz + dz, 0xffb15c, true);
  } else if (age === 3) {
    // la baraque de brique au toit d'ardoises, sa fenêtre éclairée, sa porte ; le réverbère
    p.box(0.2, 0.13, 0.15, ax, 0.012, az - 0.01, 0xb4685c);
    for (let y = 0.04; y < 0.14; y += 0.03) p.box(0.202, 0.003, 0.152, ax, y, az - 0.01, dk(0xb4685c, 0.85));
    tiledRoof(p, ax, 0.142, az - 0.01, 0.22, 0.17, 0.07, C.slate, 0xb4685c, 0, 4, 0.02);
    p.box(0.05, 0.05, 0.006, ax - 0.05, 0.06, az + 0.068, 0xffe2a0, 0, true); p.box(0.056, 0.008, 0.008, ax - 0.05, 0.11, az + 0.07, 0xf4e8d0);
    p.box(0.04, 0.09, 0.006, ax + 0.05, 0.012, az + 0.068, 0x3f5a4a);
    p.cyl(0.012, 0.014, 0.06, 6, ax + 0.06, 0.2, az - 0.04, 0xb4685c);
    p.cyl(0.006, 0.008, 0.26, 5, ax + 0.16, 0.012, az + 0.12, 0x3c4a44); p.box(0.03, 0.035, 0.03, ax + 0.16, 0.27, az + 0.12, 0xffe2a0, 0, true);
    p.box(0.04, 0.008, 0.04, ax + 0.16, 0.305, az + 0.12, 0x3c4a44);
  } else {
    // la baraque de chantier blanche, sa fenêtre éclairée ; le mât des projecteurs
    p.box(0.22, 0.1, 0.13, ax, 0.012, az - 0.01, C.white); p.box(0.23, 0.012, 0.14, ax, 0.112, az - 0.01, 0x5d6878);
    for (const x of [-0.06, 0.02]) p.box(0.05, 0.035, 0.004, ax + x, 0.05, az + 0.057, 0xffe2a0, 0, true);
    p.box(0.035, 0.075, 0.004, ax + 0.08, 0.012, az + 0.057, 0x3c4a8a);
    p.cyl(0.006, 0.008, 0.36, 5, ax + 0.15, 0.012, az - 0.06, 0x8a8a90);
    for (const s of [-1, 1]) p.box(0.035, 0.025, 0.012, ax + 0.15 + s * 0.022, 0.36, az - 0.055, 0xfff4d0, 0, true);
    for (let k = 0; k < 4; k++) p.box(0.035, 0.018, 0.01, -0.1 + k * 0.032, 0.06, 0.46, k % 2 ? C.white : 0xd84a3e);
    for (const x of [-0.12, 0.0]) p.box(0.008, 0.06, 0.008, x, 0.012, 0.46, 0x5d6878);
  }
  // le tailleur à l'établi devant l'abri (au marteau pneumatique à l'âge moderne, toujours le même geste)
  if (age <= 2) {
    p.box(0.14, 0.012, 0.06, ax, 0.07, az - 0.01, C.wood);
    for (const s of [-1, 1]) p.box(0.01, 0.06, 0.05, ax + s * 0.06, 0.012, az - 0.01, C.darkwood);
    p.add(slab(0.05, 0.035, 0.04, true), ax - 0.03, 0.082 + 0.018, az - 0.01, CUTW);
    p.cyl(0.016, 0.022, 0.036, 8, ax + 0.03, 0.082, az - 0.01, CUTW);
    mason(K, f, ax, az + 0.06, PI, wear(1), 1.1, 0, hat, crew.hatColor);
    for (let i = 0; i < 4; i++) { p.box(0.006, 0.09, 0.006, ax - 0.06 + i * 0.03, 0.012, az + 0.08, C.wood, 0, false, -0.1); p.box(0.028, 0.01, 0.01, ax - 0.06 + i * 0.03, 0.095, az + 0.085, IRON); }
    p.cyl(0.032, 0.032, 0.075, 9, ax + 0.14, 0.012, az + 0.07, C.wood);
    for (const y of [0.025, 0.07]) p.cyl(0.034, 0.034, 0.006, 9, ax + 0.14, y, az + 0.07, IRON);
    p.cyl(0.028, 0.028, 0.003, 9, ax + 0.14, 0.086, az + 0.07, 0x5f8fa8);
  } else {
    p.add(slab(0.1, 0.06, 0.08, true), ax - 0.02, 0.012 + 0.03, az + 0.13, CUTW, 0.2);
    mason(K, f, ax + 0.06, az + 0.14, -PI / 2, wear(3), 1.1, 0, hat, crew.hatColor);
  }
  // seconde passe : ce qui traîne sur le carreau, selon l'âge
  if (age === 1) {
    // le contremaître et sa tablette de cire, une amphore couchée
    person(f, -0.04, 0.4, 0.3, 0xa8624a, { arms: 'front', hat: 'none' });
    p.box(0.03, 0.022, 0.004, -0.035, 0.125, 0.43, 0x8a6a48, 0.3);
    p.add(new THREE.CylinderGeometry(0.014, 0.02, 0.06, 7).rotateZ(PI / 2), -0.12, 0.03, 0.44, 0xc87850, 0.5);
  } else if (age === 2) {
    // le traîneau de bois et son bloc, un seau, des coins de bois en tas
    p.box(0.1, 0.012, 0.07, -0.06, 0.012, 0.42, C.darkwood, 0.2);
    for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.12, 0.012, 0.01), -0.06 + Math.sin(0.2) * s * 0.03, 0.006, 0.42 + Math.cos(0.2) * s * 0.03, dk(C.darkwood, 0.8), 0.2);
    p.add(slab(0.07, 0.05, 0.055, true), -0.06, 0.024 + 0.025, 0.42, CUT, 0.2);
    p.cyl(0.016, 0.013, 0.026, 7, 0.0, 0.012, -0.05, C.wood);
    for (let i = 0; i < 5; i++) p.box(0.012, 0.008, 0.03, 0.04 + (i % 3) * 0.014, 0.012 + Math.floor(i / 3) * 0.008, -0.05, C.wood, i * 0.4);
  } else if (age === 3) {
    // les barils de poudre à l'écart et leur fanion rouge qui flotte : on va faire sauter
    for (const [x, z] of [[0.43, 0.24], [0.43, 0.3], [0.4, 0.27]]) { p.cyl(0.018, 0.018, 0.04, 8, x, 0.012, z, 0x6a4a30); p.cyl(0.019, 0.019, 0.005, 8, x, 0.03, z, IRON); }
    p.box(0.006, 0.16, 0.006, 0.45, 0.012, 0.35, C.darkwood);
    const flag = K.sway([0.45, 0.17, 0.35], [0, 1, 0], 0.4, 0.8);
    flag.box(0.05, 0.03, 0.003, 0.026, -0.015, 0, 0xd8392e);
  } else {
    // la cabine de toilettes bleue, le panneau du chantier, les plots
    p.box(0.05, 0.11, 0.05, -0.43, 0.012, 0.1, 0x3c6ab8); p.box(0.054, 0.008, 0.054, -0.43, 0.122, 0.1, 0x2a4a8a);
    p.box(0.004, 0.08, 0.035, -0.404, 0.02, 0.1, 0x2a4a8a);
    p.box(0.006, 0.1, 0.006, -0.18, 0.012, 0.44, 0x8a8a90); p.box(0.08, 0.05, 0.004, -0.18, 0.11, 0.445, C.white);
    p.box(0.06, 0.01, 0.005, -0.18, 0.14, 0.448, 0x3c6ab8); p.box(0.05, 0.006, 0.005, -0.18, 0.125, 0.448, 0xf28a3c);
  }
  // quelques fleurs des champs au bord du carreau, une fougère
  for (let i = 0; i < 5; i++) {
    const a = 0.3 + i * 0.5 + H(i, s0 + 300) * 0.3, r = 0.45;
    p.box(0.003, 0.025, 0.003, Math.cos(a) * r, 0.012, Math.sin(a) * r, GRASSD);
    p.sphere(0.008, Math.cos(a) * r, 0.04, Math.sin(a) * r, [0xf2d04a, 0xe8e0f0, 0xd85a6a][i % 3]);
  }
  // gravats au pied du front, brouette, herbes
  rubble(p, -0.38, -0.08, 8, 120 + s0); rubble(p, 0.42, -0.04, 6, 130 + s0); rubble(p, 0.0, -0.1, 5, 140 + s0);
  if (age <= 3) {
    const wb = new Fr(p, 0.42, 0.1, 0.7);
    wb.box(0.07, 0.03, 0.05, 0, 0.03, 0, age === 3 ? 0x5a5a60 : C.wood); wb.add(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8).rotateX(PI / 2), 0.045, 0.02, 0, C.darkwood);
    for (const s of [-1, 1]) wb.tube([-0.03, 0.05, s * 0.02], [-0.1, 0.03, s * 0.025], 0.004, C.wood);
  }
}
function smoke(K: ModelKit, x: number, y: number, z: number) { K.smoke(x, y, z, 2); }

/**
 * La même carrière vue de loin : les mêmes masses en pièces simples (gradins pleins, une boule par rocher, l'engin en
 * quelques barres), environ dix fois moins de triangles. Le jeu la prend au-delà de la distance des arbres détaillés
 */
function quarryFar(q: Parts, age: number, v: number) {
  const modern = age >= 4;
  q.cyl(0.46, 0.47, 0.012, 12, 0, 0, 0, DUST);
  [[-0.14, -0.25, 0.1], [-0.25, -0.35, 0.2], [-0.35, -0.46, 0.3]].forEach(([zf, zb, h], k) => {
    const xa = -0.44 + k * 0.025, xb = 0.44 - k * 0.03, n = modern ? 2 : 3;
    for (let j = 0; j < n; j++) q.box(xb - xa, h / n, zf - zb, (xa + xb) / 2, 0.012 + (h / n) * j, (zf + zb) / 2, j % 2 ? STRATA : CUT);
  });
  q.box(0.85, 0.03, 0.1, -0.005, 0.312, -0.41, GRASS);
  const tx = v % 2 ? -0.3 : 0.32;
  q.cyl(0.01, 0.014, 0.1, 4, tx, 0.34, -0.42, C.darkwood); q.sphere(0.07, tx, 0.47, -0.42, LEAF);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) q.add(new THREE.IcosahedronGeometry(0.07, 0).scale(1, 0.9, 0.7), s * 0.42, 0.06 + i * 0.12, -0.2 - i * 0.12, i ? ROCK : dk(ROCK, 0.86));
  const cx = -0.24, cz = 0.04;
  if (age === 1) for (const [dx, dz] of [[-0.12, -0.08], [0.12, -0.08], [0.02, 0.13]]) tubeW(q, [cx + dx, 0.012, cz + dz], [cx + 0.04, 0.46, cz - 0.02], 0.011, C.darkwood, false, 4);
  else if (age === 2) {
    q.box(0.2, 0.018, 0.15, cx, 0.012, cz, C.darkwood);
    for (const dz of [-0.032, 0.032]) q.add(new THREE.TorusGeometry(0.15, 0.012, 3, 10), cx, 0.19, cz + dz, C.wood);
    beam(q, [cx + 0.06, 0.03, cz], [-0.02, 0.44, 0.08], 0.016, C.darkwood);
  } else if (age === 3) {
    q.box(0.04, 0.46, 0.04, cx - 0.05, 0.012, cz - 0.02, 0x4a4a52);
    beam(q, [cx - 0.05, 0.08, cz - 0.02], [0.02, 0.4, 0.09], 0.012, 0x4a4a52);
    q.box(0.12, 0.07, 0.08, cx + 0.02, 0.012, cz + 0.14, 0x2e2e34);
  } else {
    q.box(0.14, 0.1, 0.2, cx + 0.02, 0.012, cz - 0.02, 0xf2c84b);
    beam(q, [cx + 0.01, 0.13, cz - 0.05], [cx + 0.01, 0.3, cz - 0.22], 0.03, 0xf2c84b);
    q.box(0.22, 0.09, 0.11, 0.06, 0.02, 0.3, 0xf2c84b); q.cone(0.1, 0.1, 6, 0.18, 0.012, 0.0, 0xa8a090);
  }
  q.box(0.22, 0.1, 0.12, 0.3, 0.012, 0.17, CUT, 0.1); q.box(0.14, 0.06, 0.1, 0.34, 0.012, 0.36, CUTW, -0.25);
  if (age <= 2) {
    q.box(0.2, 0.06, 0.12, 0.04, 0.05, 0.24, C.wood, -0.5);
    for (const [dx, dz] of [[-0.09, -0.07], [0.09, -0.07], [-0.09, 0.07], [0.09, 0.07]]) q.box(0.016, 0.17, 0.016, -0.3 + dx, 0.012, 0.3 + dz, C.darkwood);
    q.gable(0.16, 0.09, 0.24, -0.3, 0.19, 0.3, age === 1 ? C.terracotta : [C.terracotta, 0x8a6a50, C.slate][v % 3], PI / 2);
  } else {
    q.box(0.2, age === 3 ? 0.13 : 0.1, 0.15, -0.3, 0.012, 0.29, age === 3 ? 0xb4685c : C.white);
    if (age === 3) q.gable(0.22, 0.07, 0.17, -0.3, 0.142, 0.29, C.slate);
    else q.box(0.23, 0.012, 0.14, -0.3, 0.112, 0.29, 0x5d6878);
    if (age === 3) q.box(0.1, 0.03, 0.56, 0.08, 0.012, 0.16, 0x6a5a4a);
  }
}

/** La carrière des âges 1 à 4 (la Préhistoire garde son pierrier, dans models.ts) et sa version de loin si le kit la prend */
export function quarryModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(4, Math.max(1, age)), vv = ((v % 3) + 3) % 3;
  quarryNear(p, a, K, vv);
  if (K.far) quarryFar(K.far(), a, vv);
}
