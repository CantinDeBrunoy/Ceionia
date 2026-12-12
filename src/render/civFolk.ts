import * as THREE from 'three';
import type { Parts } from './parts';
import type { Face, FolkKit, Wear } from './folk';

/**
 * Les habitants des Mahina (vague 9, bible `docs/civ-polynesiens.md` section 10) : `folk.ts` demande ici le buste, la coiffe
 * et la tenue des champs quand la partie est mahina. Les poses, les outils des métiers et le reste du corps ne changent pas.
 * Aux premiers âges, le pareu et les étoffes de tapa (crème, brun, ocre, noir), pieds nus : pagne et pareu noué, puis le
 * poncho de tapa à motifs (tiputa), puis le manteau de lin à bordure tressée des pā. À l'Industriel, chemises et robes
 * mission, sulu et chapeau tressé de pandanus ; au Moderne, chemises à grandes fleurs, sulu, puletasi et tongs ; au
 * Futuriste, des tenues à motifs tressés de nacre au liseré violet. Les couronnes de fleurs restent rares (plus souvent les
 * jours de fête). Rien du cliché : ni jupe d'herbe, ni cape de plumes, ni tatouage recopié
 */

/** Teints des Mahina, du plus clair au plus foncé */
export const MAHINA_FOLK_SKINS = [0xd8a07a, 0xcc966e, 0xc08a62, 0xb47e58, 0xa8744e, 0x9a6a44, 0x8a5a3a];
/** Leurs cheveux : noirs ou bruns très sombres */
export const MAHINA_HAIRS = [0x1a1614, 0x120e0c, 0x2a1e16, 0x1e1a1c, 0x3a2618];

const TAPA = 0xe9dcc0, TAPA_B = 0x7a3f22, TAPA_K = 0x2a2624, OCHRE = 0xb0683a, SENNIT = 0xc8a878, NACRE = 0xece6e2;
const FLAX = 0x9a7a48, JADE = 0x4a8a5a, LASH = 0x8e3a24, MAT = 0xcdb27a, PANDANUS = 0xd8c49a, NIGHT = 0x24466e;
const WHITE = 0xf2ece0, NEON = 0x9a8cff, NEON2 = 0xfff0d8;
/** Fleurs : tiare blanche, frangipanier jaune, hibiscus rouge ; et leur feuillage */
const FLOWERS = [0xf6f2e6, 0xf2c84a, 0xd8503a, 0xf6f2e6, 0xe88aa0];
const LEAF = 0x4e8a3e;
/**
 * Étoffes de tapa : le fond (crème, beige, sable, rouge d'ocre, noir fumé) et ses encres (brun, noir) ; les fonds clairs
 * d'abord, pour que l'étoffe se détache de la peau
 */
const TAPAS = [TAPA, TAPA, 0xdcc8a0, 0xe0c898, 0xb8583a, 0x3a2a22];
const INKS = [TAPA_B, TAPA_K, TAPA_B, 0x5a2a1a];
/** L'encre d'une étoffe : claire sur le noir fumé et le rouge d'ocre */
const inkOn = (cloth: number, ink: number) => (cloth === 0x3a2a22 ? TAPA : cloth === 0xb8583a ? TAPA_K : ink);
/** Le lin des manteaux, doré et clair */
const FLAXES = [0xc8aa70, 0xb89a60, 0xd8c090];

/**
 * La rangée de motifs d'une frise de tapa (dents, chevrons) sur l'avant (et l'arrière) d'une pièce de largeur `w` à `z` ;
 * `round` : sur une jupe ronde de ce rayon, chaque dent posée sur sa courbe
 */
function teeth(p: Parts, n: number, w: number, y: number, z: number, c: number, back = true, round = 0) {
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + (k + 0.5) * (w / n), zz = round ? Math.sqrt(Math.max(0, round * round - x * x)) * 0.97 + 0.0015 : z, a = round ? Math.asin(x / round) : 0;
    p.add(new THREE.BoxGeometry(0.008, 0.008, 0.003).rotateZ(Math.PI / 4), x, y, zz, c, a);
    if (back) p.add(new THREE.BoxGeometry(0.008, 0.008, 0.003).rotateZ(Math.PI / 4), x, y, -zz, c, -a);
  }
}

/** Le buste nu et ses épaules */
function bare(K: FolkKit, p: Parts, skin: number) {
  K.slab(p, 0.076, 0.13, 0.052, 0, 0.07, 0, skin, 1.06, 1.04);
  p.box(0.078, 0.022, 0.052, 0, 0.188, 0, skin);
}

/** Le pagne ou le pareu d'homme noué aux hanches, jusqu'au genou (`long` : jusqu'au mollet), sa frise et son nœud */
function loinWrap(K: FolkKit, p: Parts, c: number, ink: number, long = false) {
  const h = long ? 0.1 : 0.06, y = 0.125 - h;
  p.cyl(0.046, long ? 0.052 : 0.05, h, 8, 0, y, 0, c);
  p.cyl(0.047, 0.047, 0.008, 8, 0, 0.118, 0, ink);
  if (!long) teeth(p, 4, 0.06, y + 0.012, 0, ink, true, 0.049);
  p.box(0.014, 0.03, 0.006, 0.026, 0.1, 0.044, K.dark(c, 0.88));
}

/** Le pareu de femme noué sous les bras, jusqu'au mollet : le haut sur le buste, la jupe évasée, sa frise, le nœud */
function chestWrap(K: FolkKit, p: Parts, c: number, ink: number, motif: boolean) {
  K.slab(p, 0.078, 0.09, 0.054, 0, 0.08, 0, c, 1.02, 1.02);
  p.cyl(0.042, 0.056, 0.085, 8, 0, 0.0, 0, c);
  p.box(0.08, 0.008, 0.056, 0, 0.166, 0, ink);
  if (motif) { teeth(p, 5, 0.07, 0.02, 0, ink, true, 0.054); p.cyl(0.0565, 0.0565, 0.006, 8, 0, 0.0, 0, ink); }
  p.box(0.012, 0.024, 0.008, 0.024, 0.146, 0.03, K.dark(c, 0.86));
}

/** La ceinture de fibre de coco tressée */
function sennitBelt(p: Parts, y = 0.122) {
  p.box(0.084, 0.008, 0.058, 0, y, 0, SENNIT);
  p.box(0.006, 0.02, 0.004, -0.018, y - 0.012, 0.03, SENNIT);
}

/** Collier : coquillages blancs, graines brunes, ou pendentif de nacre (ou de pierre verte) sur un cordon */
function necklace(K: FolkKit, p: Parts, v: number, kind: number) {
  p.box(0.046, 0.004, 0.044, 0, 0.197, 0.002, SENNIT);
  if (kind === 0) for (let k = 0; k < 5; k++) p.box(0.006, 0.008, 0.004, -0.016 + k * 0.008, 0.19 - Math.abs(k - 2) * 0.002, 0.0265, k % 2 ? WHITE : K.of([0xd8c8a8, 0x8a5a3a], v, 50));
  else if (kind === 1) for (let k = 0; k < 3; k++) p.sphere(0.0045, -0.01 + k * 0.01, 0.19, 0.027, K.of([0x5a3a24, TAPA_K, 0xb0683a], v, 51 + k));
  else { p.box(0.003, 0.016, 0.003, 0, 0.186, 0.027, SENNIT); p.box(0.012, 0.014, 0.004, 0, 0.172, 0.028, kind === 2 ? NACRE : JADE); }
}

/** Le poncho de tapa (tiputa) : deux pans, devant et derrière, la fente du cou, rangées de motifs bruns ou noirs */
function tiputa(K: FolkKit, p: Parts, c: number, ink: number) {
  for (const s of [-1, 1]) K.slab(p, 0.09, 0.1, 0.008, 0, 0.095, s * 0.029, c, 1.08, 1);
  p.box(0.09, 0.012, 0.064, 0, 0.19, 0, c);
  p.box(0.024, 0.004, 0.004, 0, 0.19, 0.033, K.dark(c, 0.7));
  for (const y of [0.11, 0.15]) teeth(p, 5, 0.08, y, 0.034, ink);
  p.box(0.092, 0.006, 0.0085, 0, 0.098, 0.029, ink); p.box(0.092, 0.006, 0.0085, 0, 0.098, -0.029, ink);
}

/** Le manteau de lin des pā (kākahu) sur les épaules, sa bordure tressée de dents noires, rouges et blanches (tāniko) */
function flaxCloak(K: FolkKit, p: Parts, c: number) {
  K.slab(p, 0.096, 0.12, 0.014, 0, 0.075, -0.032, c, 1.04, 1);
  for (const s of [-1, 1]) K.slab(p, 0.026, 0.12, 0.06, s * 0.038, 0.075, 0, c, 1.04, 1);
  p.box(0.098, 0.018, 0.066, 0, 0.184, 0, c);
  for (let k = 0; k < 8; k++) p.box(0.012, 0.012, 0.004, -0.042 + k * 0.012, 0.081, -0.04, [TAPA_K, LASH, WHITE][k % 3]);
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) p.box(0.012, 0.012, 0.004, s * (0.032 + k * 0.012), 0.081, 0.031, [TAPA_K, LASH][k]);
  for (let k = 0; k < 6; k++) p.box(0.004, 0.012, 0.004, -0.03 + k * 0.012, 0.07, -0.04, K.dark(c, 0.7));
}

/**
 * Les motifs d'une chemise ou d'une robe : petites fleurs semées (Industriel), ou grandes fleurs à pétales et leurs feuilles
 * (Moderne), devant et derrière
 */
function prints(K: FolkKit, p: Parts, v: number, base: number, big: boolean) {
  const light = new THREE.Color(base).getHSL({ h: 0, s: 0, l: 0 }).l > 0.55;
  const petal = K.of(light ? [0xd8503a, NIGHT, 0x2a7a5a] : [WHITE, 0xf2c84a, 0xf2a8b8, WHITE], v, 60), heart = K.of([0xf2c84a, 0xd8503a], v, 61), leaf = K.mix(base, LEAF, 0.6);
  const spots = big ? [[-0.017, 0.162, 0.016], [0.018, 0.122, 0.015], [-0.01, 0.1, 0.012], [0.016, 0.178, 0.011]] : [[-0.02, 0.17, 0.006], [0.0, 0.15, 0.006], [0.02, 0.165, 0.006], [-0.012, 0.125, 0.006], [0.016, 0.115, 0.006]];
  for (const z of [0.0272, -0.0272]) spots.forEach(([x, y, s], k) => {
    const xx = z > 0 ? x : -x;
    if (!big) { p.add(new THREE.BoxGeometry(s, s, 0.003).rotateZ(Math.PI / 4), xx, y, z, k % 2 ? K.mix(base, WHITE, 0.5) : petal); return; }
    // la feuille d'abord, puis les pétales en étoile et le cœur
    p.add(new THREE.BoxGeometry(s * 1.3, s * 0.45, 0.003).rotateZ(0.6), xx + s * 0.45, y - s * 0.35, z, leaf);
    for (const a of [0, Math.PI / 4]) p.add(new THREE.BoxGeometry(s * 0.72, s * 0.72, 0.0035).rotateZ(a), xx, y, z, petal);
    p.add(new THREE.BoxGeometry(s * 0.28, s * 0.28, 0.004), xx, y, z, heart);
  });
}

/** Le sulu (jupe droite des îles), du bas du buste au mollet, sa ceinture et son pli sur le côté */
function sulu(K: FolkKit, p: Parts, c: number, belt: number) {
  p.cyl(0.044, 0.048, 0.1, 8, 0, 0.01, 0, c);
  p.box(0.082, 0.008, 0.056, 0, 0.104, 0, belt);
  p.box(0.004, 0.09, 0.003, 0.02, 0.015, 0.045, K.dark(c, 0.8));
}

/** Le motif tressé du Futuriste : bandes en chevrons croisés de nacre sur le buste, devant et derrière */
function weave(K: FolkKit, p: Parts, a: number, b: number, y0: number, rows: number) {
  for (let r = 0; r < rows; r++) for (const z of [0.0272, -0.0272]) {
    p.add(new THREE.BoxGeometry(0.03, 0.006, 0.003).rotateZ(0.5), -0.017, y0 + r * 0.018, z, r % 2 ? a : b);
    p.add(new THREE.BoxGeometry(0.03, 0.006, 0.003).rotateZ(-0.5), 0.017, y0 + r * 0.018, z, r % 2 ? b : a);
  }
  void K;
}

/** Buste mahina à la mode de l'âge, et ce qu'il porte autour ; renvoie les couleurs du reste */
export function mahinaWear(K: FolkKit, p: Parts, era: number, v: number, woman: boolean, child: boolean, skin: number, face: Face, old: boolean): Wear {
  const { of, one, hv, dark } = K;
  const w: Wear = { leg: skin, boot: skin, shoe: 'bare', arm: skin, hand: skin, skin, hair: true };
  const cloth = of(TAPAS, v, 10), ink = inkOn(cloth, of(INKS, v, 11));
  if (era === 0) {
    // pagne de tapa pour les hommes, pareu noué sous les bras pour les femmes ; ceinture de coco ; colliers de coquillages ou
    // de graines ; un vieux sous une pèlerine de tapa
    if (woman) { bare(K, p, skin); chestWrap(K, p, cloth, ink, one(v, 12, 2)); }
    else {
      bare(K, p, skin); loinWrap(K, p, cloth, ink); sennitBelt(p);
      if (old || one(v, 13, 5)) { K.slab(p, 0.094, 0.04, 0.064, 0, 0.16, 0, of([TAPA, 0xdcc8a0], v, 14), 0.7, 0.7); teeth(p, 5, 0.08, 0.166, 0.032, ink); }
    }
    if (!child || one(v, 15, 2)) necklace(K, p, v, hv(v, 16) % 2);
    if (one(v, 17, 3)) w.band = SENNIT;
    return w;
  }
  if (era === 1) {
    // le pareu de tapa imprimé de dents et de chevrons, le poncho de tapa (tiputa) pour certains, la ceinture tressée ;
    // pendentif de nacre ou collier de coquillages
    const cut = hv(v, 12) % 3;
    if (woman) {
      bare(K, p, skin); chestWrap(K, p, cloth, ink, true);
      if (cut === 0) tiputa(K, p, of([TAPA, 0xdcc8a0], v, 13), ink);
    } else {
      bare(K, p, skin); loinWrap(K, p, cloth, ink, cut === 2); sennitBelt(p);
      if (cut === 0) tiputa(K, p, of([TAPA, 0xdcc8a0, 0xc89a68], v, 13), ink);
      else if (cut === 1) { p.add(new THREE.BoxGeometry(0.014, 0.13, 0.004), 0, 0.14, 0.0285, MAT, 0, false, 0.6); p.add(new THREE.BoxGeometry(0.014, 0.13, 0.004), 0, 0.14, -0.0285, MAT, 0, false, -0.6); }
    }
    necklace(K, p, v, one(v, 14, 2) ? 2 : 0);
    if (one(v, 15, 3)) w.band = of([SENNIT, TAPA_K], v, 16);
    return w;
  }
  if (era === 2) {
    // les grands voyages et les pā : pareu ocre, brun ou noir, manteau de lin à bordure tressée pour beaucoup, pendentif de
    // pierre verte ou de nacre ; sandales de lin tressé pour certains
    const wrap = of([0xb8583a, 0x3a2a22, TAPA, 0xe0c898, TAPA_K], v, 12), inkc = wrap === TAPA || wrap === 0xe0c898 ? of([TAPA_B, LASH], v, 13) : of([TAPA, 0xe0c898], v, 13);
    bare(K, p, skin);
    if (woman) chestWrap(K, p, wrap, inkc, true);
    else { loinWrap(K, p, wrap, inkc, one(v, 14, 2)); sennitBelt(p); }
    if (!child && hv(v, 15) % 3) flaxCloak(K, p, of(FLAXES, v, 16));
    else if (child) teeth(p, 3, 0.04, 0.17, 0.0272, inkc, false);
    necklace(K, p, v, one(v, 17, 2) ? 3 : 2);
    if (one(v, 18, 2)) { w.shoe = 'wrap'; w.boot = FLAX; w.strap = dark(FLAX, 0.7); }
    return w;
  }
  if (era === 3) {
    if (woman) {
      // la robe mission : longue, empiècement sur la poitrine, col et volant blancs, manches bouffantes ; pieds nus ou sandales
      const robe = of([0xe8dcc8, 0x9ab8d8, 0xe8b8b0, 0xd8d0a0, 0x8a4a3a, 0x4a6a8a, 0xb8d0b0], v, 10);
      K.slab(p, 0.078, 0.12, 0.054, 0, 0.08, 0, robe, 1.06, 1.04);
      p.cyl(0.042, 0.064, 0.13, 8, 0, -0.005, 0, robe);
      p.cyl(0.0645, 0.0645, 0.012, 8, 0, -0.005, 0, WHITE);
      p.box(0.06, 0.03, 0.004, 0, 0.165, 0.028, K.mix(robe, WHITE, 0.4));
      p.box(0.03, 0.008, 0.03, 0, 0.196, 0.002, WHITE);
      if (one(v, 11, 2)) prints(K, p, v, robe, false);
      w.arm = robe; w.cuff = WHITE; w.leg = robe;
    } else {
      // chemise claire ou à petits motifs, col ouvert, manches retroussées pour certains ; sulu ou pareu au mollet, ou
      // pantalon ; ceinture
      const shirt = of([0xece4d4, 0xd8d0c0, 0xc8d4e0, 0xe8d8b8, 0x9ab8d8], v, 10);
      K.slab(p, 0.074, 0.11, 0.05, 0, 0.095, 0, shirt, 1.1, 1.06);
      for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.012, 0.008, 0.004), s * 0.008, 0.192, 0.0265, shirt, 0, false, s * 0.5);
      p.box(0.012, 0.012, 0.004, 0, 0.186, 0.0262, skin);
      if (one(v, 11, 2)) prints(K, p, v, shirt, false);
      const pants = hv(v, 12) % 3;
      if (pants < 2) sulu(K, p, of([NIGHT, 0x5a4a3a, TAPA_B, 0x4a4a52, 0xe8dcc8], v, 13), of([0x3a2a20, SENNIT], v, 14));
      w.arm = shirt;
      if (one(v, 15, 2)) { w.fore = skin; w.cuff = shirt; }
      w.leg = pants < 2 ? skin : of([0xd8d0c0, 0x5a5a5e, 0x6a5a48], v, 16);
      if (pants === 2) { p.box(0.08, 0.03, 0.056, 0, 0.074, 0, w.leg as number); p.box(0.082, 0.007, 0.058, 0, 0.1, 0, 0x3a2a20); }
    }
    if (one(v, 17, 3)) { w.shoe = 'sandal'; w.boot = 0x8a5a34; }
    if (!woman && child) { w.leg = skin; }
    return w;
  }
  if (era === 4) {
    if (woman && hv(v, 10) % 3 !== 2) {
      // le puletasi : tunique et longue jupe droite dans la même étoffe imprimée de grandes fleurs ; ou robe-pareu sur une épaule
      const c = of([0xc83a4a, NIGHT, 0x2a7a5a, 0xd8803a, 0x6a3a7a, 0x3c7fd8, 0xe8dcc8], v, 11);
      if (one(v, 12, 2)) {
        K.slab(p, 0.078, 0.12, 0.054, 0, 0.08, 0, c, 1.06, 1.04);
        p.cyl(0.044, 0.05, 0.12, 8, 0, -0.005, 0, c);
        prints(K, p, v, c, true);
        teeth(p, 6, 0.08, 0.03, 0, K.mix(c, WHITE, 0.6), true, 0.048);
        w.arm = c; w.fore = skin; w.cuff = c;
      } else {
        bare(K, p, skin); chestWrap(K, p, c, K.mix(c, WHITE, 0.6), true); prints(K, p, v, c, true);
        p.add(new THREE.BoxGeometry(0.014, 0.05, 0.056), -0.024, 0.19, 0, c, 0, false, 0.4);
      }
      w.leg = skin;
    } else {
      // la chemise à grandes fleurs, ou le tee-shirt ; sulu sombre et ceinture, short ou jean ; tongs
      const c = of([0xc83a4a, NIGHT, 0x2a7a5a, 0xd8803a, 0x3c7fd8, 0xf2c23a, 0xece4d4, 0x2a2a2e], v, 11), tee = one(v, 12, 3);
      K.slab(p, 0.074, 0.1, 0.05, 0, 0.1, 0, c, 1.1, 1.06);
      if (!tee) {
        prints(K, p, v, c, true);
        for (const s of [-1, 1]) p.add(new THREE.BoxGeometry(0.012, 0.008, 0.004), s * 0.008, 0.192, 0.0265, c, 0, false, s * 0.5);
        p.box(0.002, 0.09, 0.003, 0, 0.1, 0.0272, K.dark(c, 0.8));
      } else p.box(0.024, 0.022, 0.004, 0, 0.15, 0.027, of([WHITE, TAPA_K, 0xf2c23a], v, 13));
      const low = hv(v, 14) % 3;
      if (low === 0 && !child) { sulu(K, p, of([NIGHT, 0x3a3a42, 0x5a5a5e, 0x2a2a2e], v, 15), 0x2a2a2e); w.leg = skin; }
      else {
        const sh = of([0x3a5a8a, 0x2a3a5a, 0x8a7a5a, 0xd8803a, 0x2a7a5a], v, 15);
        p.box(0.08, 0.02, 0.056, 0, 0.082, 0, sh); p.box(0.082, 0.006, 0.058, 0, 0.098, 0, 0x3a2a20);
        w.leg = sh; if (low === 1 || child) w.shin = skin;
      }
      w.arm = c; w.fore = skin; w.cuff = c;
      if (woman) { w.arm = c; }
      if (woman && one(v, 16, 2)) p.cyl(0.04, 0.05, 0.05, 8, 0, 0.055, 0, of([c, WHITE, 0x2a2a3a], v, 17));
    }
    w.shoe = 'flip'; w.boot = of([0x2a2a2e, 0xd84a3e, 0x3c7fd8, 0xf2c23a, 0xf2f2f2], v, 20); w.strap = of([0x2a2a2e, WHITE, 0xd84a3e], v, 21);
    if (child && hv(v, 22) % 5 < 3) K.backpack(p, of([0xd84a3e, 0x3c7fd8, 0xf2c23a, 0x4fa860, 0x2a2a2e], v, 23));
    if (!child && one(v, 24, 3)) w.watch = of([TAPA_K, 0xb8bcc2], v, 25);
    if (!child && one(v, 26, 4)) face.glasses = of([TAPA_K, 0x6a3a2a], v, 27);
    if (one(v, 28, 7)) face.phones = of([0x2a2a2e, 0xd84a3e, 0xf2f2f2], v, 29);
    if (!child && one(v, 30, 3)) necklace(K, p, v, one(v, 31, 2) ? 2 : 0);
    return w;
  }
  // les Cités-Récifs : combinaison aux motifs tressés de nacre, empiècement tressé sur les épaules, liseré violet ; pan de
  // sulu ou longue jupe-pareu de tissu souple ; pendentif de nacre qui luit ; bottes souples
  const suit = of([0xf4f0ee, 0xe2d6c6, 0xc8d2e0, 0x2c3a52, 0xd8d0d4, NIGHT], v, 10), wv = K.mix(suit, suit === 0x2c3a52 || suit === NIGHT ? NACRE : 0xa89880, 0.45);
  K.slab(p, 0.074, 0.11, 0.05, 0, 0.095, 0, suit, 1.1, 1.06);
  p.box(0.08, 0.03, 0.056, 0, 0.078, 0, suit);
  weave(K, p, wv, K.mix(suit, WHITE, 0.3), 0.11, 4);
  for (const s of [-1, 1]) p.box(0.03, 0.014, 0.058, s * 0.032, 0.196, 0, wv);
  p.box(0.028, 0.012, 0.028, 0, 0.192, 0, dark(suit, 0.9));
  p.box(0.082, 0.006, 0.056, 0, 0.104, 0, NEON, 0, 'neon');
  p.box(0.01, 0.01, 0.004, 0, 0.172, 0.029, NEON2, 0, 'neon');
  if (woman && hv(v, 13) % 2) { p.cyl(0.042, 0.058, 0.09, 8, 0, 0.012, 0, wv); p.cyl(0.0585, 0.0585, 0.006, 8, 0, 0.012, 0, NEON, 'neon'); }
  else if (!child && one(v, 14, 2)) { p.box(0.05, 0.08, 0.006, 0.012, 0.03, 0.03, wv); p.box(0.004, 0.08, 0.007, 0.036, 0.03, 0.03, NEON, 0, 'neon'); }
  const boot = of([0xf4f0ee, 0x2c3a52, 0xd8d0d4], v, 16);
  w.arm = suit; w.leg = suit; w.boot = boot; w.shin = boot; w.shoe = 'boot'; w.sole = dark(NEON, 0.75); w.cuff = wv;
  if (one(v, 15, 2)) w.knee = wv;
  if (!child) w.watch = NEON;
  if (one(v, 18, 3)) face.ears = NACRE;
  return w;
}

/** Couronne de fleurs (hei) : des fleurs blanches, jaunes, rouges entre des feuilles, tout autour de la tête */
function crown(p: Parts, v: number, K: FolkKit) {
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, x = Math.sin(a) * 0.026, z = Math.cos(a) * 0.026;
    p.box(k % 2 ? 0.01 : 0.012, 0.01, k % 2 ? 0.01 : 0.012, x, 0.246, z, k % 2 ? LEAF : K.of(FLOWERS, v, 70 + k), a);
  }
}

/** Une fleur derrière l'oreille (tiare ou hibiscus) */
function earFlower(p: Parts, v: number, K: FolkKit) {
  const s = K.one(v, 72, 2) ? 1 : -1, c = K.of(FLOWERS, v, 73);
  p.box(0.014, 0.005, 0.014, s * 0.027, 0.232, 0.004, c, Math.PI / 4);
  p.box(0.005, 0.005, 0.005, s * 0.03, 0.234, 0.004, 0xf2c84a);
}

/** Le chapeau tressé de pandanus (pāpale) : bord large, calotte, ruban ; sa trame en deux tons */
function papale(p: Parts, v: number, K: FolkKit, brim = 0.058) {
  const c = K.of([PANDANUS, 0xe0d0a8, 0xc8b080], v, 74);
  p.cyl(brim, brim, 0.005, 10, 0, 0.25, 0, c);
  p.cyl(brim * 0.75, brim * 0.75, 0.0055, 10, 0, 0.25, 0, K.dark(c, 0.86));
  p.cyl(0.026, 0.028, 0.024, 10, 0, 0.252, 0, c);
  p.cyl(0.0285, 0.0285, 0.007, 10, 0, 0.254, 0, K.of([TAPA_K, LASH, NIGHT, TAPA_B], v, 75));
}

/** Coiffe mahina de l'âge (ou rien) ; `festive` : un jour de fête (couronnes de fleurs plus nombreuses) ; vrai si elle cache les cheveux */
export function mahinaHat(K: FolkKit, p: Parts, era: number, v: number, woman: boolean, festive: boolean): boolean {
  const r = K.hv(v, 20) % 8;
  // la couronne de fleurs : rare (une sur douze), une sur trois les jours de fête ; jamais sous un chapeau du Futuriste
  if (era <= 4 && (festive ? K.one(v, 76, 3) : K.one(v, 76, 12))) { crown(p, v, K); return false; }
  if (era <= 4 && woman && K.one(v, 77, 7)) earFlower(p, v, K);
  if (era === 0) {
    if (r < 2) p.box(0.05, 0.008, 0.05, 0, 0.244, 0, K.of([TAPA, OCHRE, TAPA_B], v, 21));
    return false;
  }
  if (era === 1) {
    // bandeau de tapa ocre ou feuilles de tī nouées
    if (r < 2) p.box(0.05, 0.008, 0.05, 0, 0.244, 0, K.of([OCHRE, TAPA, TAPA_K], v, 21));
    else if (r === 2) { p.box(0.05, 0.006, 0.05, 0, 0.244, 0, LEAF); p.add(new THREE.BoxGeometry(0.008, 0.03, 0.004), 0.014, 0.23, -0.027, LEAF, 0, false, 0.3); }
    return false;
  }
  if (era === 2) {
    // peigne de bois sculpté planté dans le chignon, ou bandeau de lin
    if (!woman && r < 3) { p.box(0.022, 0.012, 0.005, 0, 0.27, -0.008, 0x5a3a24); for (const x of [-0.007, 0, 0.007]) p.box(0.003, 0.006, 0.005, x, 0.282, -0.008, 0x5a3a24); p.box(0.024, 0.003, 0.006, 0, 0.272, -0.008, LASH); }
    else if (r < 5) p.box(0.05, 0.007, 0.05, 0, 0.244, 0, K.of([FLAX, TAPA_K, LASH], v, 21));
    return false;
  }
  if (era === 3) {
    // le chapeau tressé de pandanus, pour beaucoup
    if (r < 4) { papale(p, v, K); if (woman && K.one(v, 78, 3)) for (let k = 0; k < 3; k++) p.box(0.009, 0.009, 0.009, -0.022 + k * 0.007, 0.258, 0.016 - k * 0.006, K.of(FLOWERS, v, 79 + k)); return true; }
    return false;
  }
  if (era === 4) {
    if (r === 0) { papale(p, v, K, 0.052); return true; }
    if (!woman && r === 1) { const c = K.of([NIGHT, 0xd84a3e, 0x2a2a2e, 0xf2f2f2], v, 25); p.sphere(0.026, 0, 0.25, 0, c, 1, 0.6); p.box(0.04, 0.004, 0.026, 0, 0.252, 0.028, c); return true; }
    return false;
  }
  // bandeau tressé de nacre au liseré violet, ou visière perle
  if (r < 3) { p.box(0.05, 0.009, 0.05, 0, 0.244, 0, NACRE); p.box(0.051, 0.003, 0.051, 0, 0.244, 0, NEON, 0, 'neon'); }
  else if (r === 3) p.box(0.05, 0.01, 0.008, 0, 0.222, 0.023, 0xc8d2e0, 0, 'neon');
  return false;
}

/**
 * Tenue des champs mahina, par-dessus celle de l'âge : tablier de natte de pandanus aux premiers âges (les tarodières), pareu
 * retroussé et manches roulées à la Vapeur, short et bottes de caoutchouc au Moderne
 */
export function mahinaFarm(K: FolkKit, p: Parts, era: number, v: number, woman: boolean, w: Wear) {
  if (era === 1 || era === 2) {
    // la natte de pandanus nouée par-dessus le pareu, ses rangs de tressage
    const r = woman ? 0.054 : 0.053;
    p.cyl(r, r + 0.004, 0.04, 8, 0, 0.078, 0, MAT);
    for (const y of [0.088, 0.104]) p.cyl(r + 0.0015, r + 0.0015, 0.003, 8, 0, y, 0, K.dark(MAT, 0.78));
    w.fore = w.skin; return;
  }
  if (era === 3) { w.fore = w.skin; w.cuff = typeof w.arm === 'number' ? w.arm : undefined; w.shin = w.skin; return; }
  if (era === 4) { w.boot = K.of([0x2e4a2e, 0x26262a, NIGHT], v, 41); w.shin = w.boot; w.shoe = 'boot'; w.sole = K.dark(w.boot, 0.6); }
}

/** Coiffe des champs mahina : chapeau tressé à large bord aux tarodières, pāpale ensuite ; vrai si elle cache les cheveux */
export function mahinaFarmHat(K: FolkKit, p: Parts, era: number, v: number, woman: boolean): boolean {
  if (era === 0 || era >= 5) return mahinaHat(K, p, era, v, woman, false);
  if (era <= 2) { const c = K.of([PANDANUS, MAT], v, 42); p.cyl(0.066, 0.066, 0.005, 10, 0, 0.25, 0, c); p.cone(0.03, 0.032, 8, 0, 0.255, 0, c); p.cyl(0.05, 0.05, 0.0055, 10, 0, 0.25, 0, K.dark(c, 0.85)); return true; }
  papale(p, v, K, era === 3 ? 0.062 : 0.056); return true;
}

/** Le tambour des fêtes mahina : buste nu, pareu de tapa à frise noire, ceinture de coco, collier de dents, bandeau */
export function mahinaDrummer(K: FolkKit, p: Parts, v: number, skin: number): Wear {
  bare(K, p, skin); loinWrap(K, p, TAPA, TAPA_K); sennitBelt(p);
  necklace(K, p, v, 0);
  p.box(0.05, 0.008, 0.05, 0, 0.244, 0, OCHRE);
  return { leg: skin, boot: skin, shoe: 'bare', arm: skin, hand: skin, skin, hair: true, band: SENNIT };
}

/**
 * Le pêcheur des barques mahina : buste nu, pagne de tapa, ceinture de coco et chapeau de pandanus jusqu'aux chefferies ;
 * puis la chemise claire ou à fleurs sur le sulu, et toujours le pāpale (à la place du ciré jaune et du suroît)
 */
export function mahinaFisher(K: FolkKit, p: Parts, era: number, v: number, skin: number): Wear {
  if (era <= 2) {
    bare(K, p, skin); loinWrap(K, p, K.of(TAPAS, v, 76), TAPA_B); sennitBelt(p);
    papale(p, v, K, 0.064);
    return { leg: skin, boot: skin, shoe: 'bare', arm: skin, hand: skin, skin, hair: false };
  }
  const shirt = K.of(era >= 4 ? [0xd8503a, NIGHT, 0x2a7a5a, 0xf2c84a] : [WHITE, 0xe8dcc8, 0x8aa0b8], v, 77);
  K.slab(p, 0.076, 0.11, 0.052, 0, 0.1, 0, shirt, 1.06, 1.04);
  if (era >= 4) prints(K, p, v, shirt, true);
  sulu(K, p, K.of([NIGHT, TAPA_B, 0x3a5a4a], v, 78), LASH);
  papale(p, v, K, 0.062);
  return { leg: skin, boot: skin, shoe: era >= 4 ? 'sandal' : 'bare', arm: shirt, fore: skin, cuff: shirt, hand: skin, skin, hair: false };
}
