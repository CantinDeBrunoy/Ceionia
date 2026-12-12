import * as THREE from 'three';
import { type Parts, setKinTint } from '../parts';
import { TEAM_FLAG } from '../teamPaint';
import { Fr, P0, P1, P2, P3, P4, dark, tapa, carvedPost, paepae, hullRoof, LAMP } from './mahina/kit';
import { S, SEPTI_TINT, sunDisc, sunBanner, sunCanoe } from './septi';

/**
 * Les lots de la campagne du nouveau monde chez les Septi, nos alliés de l'île des pirates (`docs/histoire-pirates-mahina.md`,
 * les mêmes sortes que `townWar.ts`) : le bastion et la batterie du quai, la casemate, le canon côtier, les barbelés, la tour
 * du radar, le ponton et le poste de garde, le pont, l'avenue éclairée, le mât aux trois drapeaux, nos drapeaux. Leur allure :
 * le pā des Mahina (talus de terre, palissade, poteaux sculptés, toits de palmes) jusqu'au Médiéval, puis la chaux de corail
 * et le béton, aux couleurs des Septi (ocre rouge, jaune curcuma, blanc de corail) et au soleil des îles. Dessinés avec le
 * kit des Mahina, sous la recoloration des Septi (`SEPTI_TINT`, posée par `townModels.ts`) ; rien n'appelle le kit prêté par
 * `models.ts` (personnages, fumées, flammes). Mêmes conventions et mêmes emprises que `townWar.ts` : origine au centre du lot,
 * façade (vers l'extérieur de la ville) vers +z, 1 = une case
 */

const PI = Math.PI;
/** La toile des sacs de pandanus, la fonte des canons, le gris des tubes, la peau et les cheveux, le vert des palmes */
const SACK = 0xbf9f62, IRON = 0x2e2f33, GUN = 0x3a3e42, SKIN = 0x8a5a3c, HAIR = 0x2a221e;
const FROND = [0x5f9442, 0x4f8436, 0x6f8a3a];
/**
 * La recoloration des Septi, qui laisse leurs propres couleurs telles quelles : sans elle, l'ocre rouge, trop proche de l'ocre
 * des Mahina, tournerait au curcuma, et le blanc de corail au sable
 */
/** La terre battue du pā, un brun sombre que la recoloration laisse tel quel */
const EARTH = 0x6e5238, EARTH_D = 0x58402c;
const OWN = new Set<number>([...Object.values(S), EARTH, EARTH_D]);
const TINT = { get: (c: number) => (OWN.has(c) ? c : SEPTI_TINT.get(c)) };

/** Torche de bambou plantée et sa flamme (un cône allumé) */
function torch(F: Fr, u: number, w: number, h = 0.3, v = 0) {
  F.cyl(0.008, 0.01, h, 4, u, v, w, P0.bamboo);
  F.cyl(0.011, 0.011, 0.008, 4, u, v + h * 0.7, w, P0.postD);
  F.add(new THREE.ConeGeometry(0.018, 0.05, 5).translate(0, 0.025, 0), u, v + h, w, 0xffb15c, 0, true);
}
/** Un canon sur son affût de bois, tourné vers +z (tourné de ry), posé à la hauteur v */
function cannon(F: Fr, u: number, w: number, ry: number, v = 0) {
  const G = F.sub(u, v, w, ry);
  G.box(0.16, 0.06, 0.22, 0, 0, 0, P0.post);
  for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 8).rotateZ(PI / 2), s * 0.09, 0.05, 0, P0.postD);
  G.add(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 8).rotateX(PI / 2 - 0.12), 0, 0.1, 0.08, IRON);
}
/** Un sac de pandanus bourré de sable (un coussin aplati) */
const sack = (F: Fr, u: number, v: number, w: number, ry: number, c = SACK) => F.add(new THREE.SphereGeometry(0.07, 6, 3).scale(1.4, 0.55, 0.9), u, v + 0.035, w, c, ry);
/** Un rang de sacs le long de x, à partir de u0, sur n places et rows hauteurs */
function sacks(F: Fr, u0: number, w: number, n: number, rows: number) {
  for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) sack(F, u0 + i * 0.18 + (r % 2) * 0.09, r * 0.07, w, 0, r % 2 ? SACK : dark(SACK, 0.9));
}
/** Un Septi debout : le pāreu d'ocre, le torse, la tête, les cheveux noués, et sa lance s'il monte la garde */
function warrior(F: Fr, u: number, w: number, spear = true) {
  F.box(0.06, 0.1, 0.05, u, 0, w, S.ochre);
  F.box(0.07, 0.1, 0.05, u, 0.1, w, SKIN);
  F.box(0.045, 0.045, 0.045, u, 0.2, w, SKIN);
  F.box(0.05, 0.02, 0.05, u, 0.245, w, HAIR);
  if (spear) F.cyl(0.004, 0.004, 0.36, 4, u + 0.045, 0, w, P0.postD);
}
/** Cocotier léger : tronc, cinq palmes qui retombent, une noix */
function palm(F: Fr, u: number, w: number, h: number, seed: number, v = 0) {
  F.cyl(0.013, 0.02, h, 4, u, v, w, 0x8a7458);
  for (let i = 0; i < 5; i++) F.add(new THREE.BoxGeometry(0.05, 0.006, 0.24).translate(0, 0, 0.12).rotateX(0.55 + (i % 2) * 0.2), u, v + h, w, FROND[i % 2], (i / 5) * PI * 2 + seed);
  F.sphere(0.018, u + 0.02, v + h - 0.03, w, 0x6a4a2a);
}
/** Le toit de palmes à deux pans d'un abri (un prisme le long de x, `wd` de long, `d` de profondeur, `h` de haut), sa perche de faîte */
function thatch(F: Fr, wd: number, d: number, h: number, u: number, v: number, w: number, c = P0.thatch) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.03, 0), new THREE.Vector2(d / 2 + 0.03, 0), new THREE.Vector2(0, h)]);
  F.add(new THREE.ExtrudeGeometry(s, { depth: wd + 0.06, bevelEnabled: false }).translate(0, 0, -(wd + 0.06) / 2).rotateY(PI / 2), u, v, w, c);
  F.rod(0.01, wd + 0.1, u, v + h, w, P0.postD);
}
/** Nos drapeaux : la hampe et sa pomme dorée, la toile à nos couleurs (hors de la recoloration des Septi, qui la ferait curcuma) */
function ourFlag(F: Fr, u: number, w: number, h: number, v = 0, k = 1) {
  F.cyl(0.012, 0.016, h, 5, u, v, w, 0xdedad2);
  F.sphere(0.022, u, v + h + 0.01, w, 0xd9b24a);
  setKinTint(null);
  try { F.box(0.32 * k, 0.2 * k, 0.008, u + 0.16 * k, v + h - 0.12 * k, w, TEAM_FLAG); } finally { setKinTint(TINT); }
}
/** Le pavillon des Écumeurs (nos ennemis d'hier) : la toile noire, la tête de mort et ses os en croix */
function pirateFlag(F: Fr, u: number, w: number, h: number, v = 0) {
  F.cyl(0.012, 0.016, h, 5, u, v, w, 0xdedad2);
  F.box(0.32, 0.2, 0.008, u + 0.16, v + h - 0.12, w, 0x1e1c1c);
  F.sphere(0.028, u + 0.16, v + h - 0.02, w + 0.006, 0xf2ece0, 0.9);
  for (const r of [0.6, -0.6]) F.box(0.12, 0.016, 0.004, u + 0.16, v + h - 0.08, w + 0.006, 0xf2ece0, 0, false, r);
}
/** La pierre d'un âge : la terre du pā au Médiéval, la chaux de corail à l'Industriel, le béton ensuite ; et son ombre */
const stone = (age: number) => (age <= 2 ? EARTH : age === 3 ? P3.lime : P4.concrete);
const stoneD = (age: number) => (age <= 2 ? EARTH_D : age === 3 ? P3.limeD : P4.concreteD);

/**
 * Le bastion (Industriel, chez le rival en guerre, devant la porte du port) : un saillant en pointe vers +z sur son talus ;
 * au Médiéval la terre du pā et sa palissade, ensuite la chaux de corail et ses merlons ocre et curcuma ; la frise de tapa
 * des flancs, deux canons, la poudrière sous son toit de palmes, la guérite ronde à la pointe, les torches, la bannière
 */
function bastion(p: Parts, age: number) {
  const F = new Fr(p), h = 0.42;
  const shape = new THREE.Shape([new THREE.Vector2(-0.9, -0.7), new THREE.Vector2(0.9, -0.7), new THREE.Vector2(0.9, 0.2), new THREE.Vector2(0, 0.9), new THREE.Vector2(-0.9, 0.2)]);
  F.add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), 0, 0, 0, stone(age));
  const talus = new THREE.Shape([new THREE.Vector2(-1, -0.72), new THREE.Vector2(1, -0.72), new THREE.Vector2(1, 0.24), new THREE.Vector2(0, 1.0), new THREE.Vector2(-1, 0.24)]);
  F.add(new THREE.ExtrudeGeometry(talus, { depth: 0.08, bevelEnabled: false }).rotateX(-PI / 2), 0, 0, 0, age <= 2 ? EARTH_D : 0x6f8a4a);
  // le cordon, puis la palissade du pā ou les merlons de corail aux couleurs des Septi
  for (const [a, b] of [[[-0.9, 0.2], [0, 0.9]], [[0, 0.9], [0.9, 0.2]], [[-0.9, -0.7], [-0.9, 0.2]], [[0.9, -0.7], [0.9, 0.2]]] as [number, number][][]) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz) - PI / 2;
    F.box(L, 0.03, 0.08, (a[0] + b[0]) / 2, h, (a[1] + b[1]) / 2, stoneD(age), ry);
    if (age <= 2) {
      const n = Math.max(3, Math.round(L / 0.11));
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; F.cyl(0.016, 0.018, 0.2, 4, a[0] + dx * t, h + 0.03, a[1] + dz * t, P2.palisade); }
      F.rod(0.008, L, (a[0] + b[0]) / 2, h + 0.15, (a[1] + b[1]) / 2, P0.post, ry);
    } else {
      const n = Math.max(2, Math.round(L / 0.24));
      for (let i = 0; i < n; i += 2) { const t = (i + 0.5) / n; F.box(0.14, 0.12, 0.07, a[0] + dx * t, h + 0.03, a[1] + dz * t, i % 4 === 0 ? S.ochre : S.turmeric, ry); }
    }
  }
  // la frise de tapa sur les deux flancs
  for (const s of [-1, 1]) tapa(F, s * 0.902, h - 0.08, -0.25, 0.86, 0.05, s * PI / 2);
  // la plate-forme, les canons, la poudrière, la guérite de la pointe
  F.box(1.5, 0.02, 1.0, 0, h, -0.15, age <= 2 ? P0.post : stoneD(age));
  cannon(F, -0.35, 0.25, -0.6, h + 0.02); cannon(F, 0.35, 0.25, 0.6, h + 0.02);
  F.box(0.36, 0.2, 0.26, 0, h, -0.45, age <= 2 ? P1.mat : P3.lime);
  F.box(0.1, 0.14, 0.01, 0, h, -0.315, S.ochre);
  thatch(F, 0.36, 0.26, 0.16, 0, h + 0.2, -0.45);
  F.cyl(0.08, 0.08, 0.22, 8, 0, h, 0.8, age <= 2 ? P2.palisade : stone(age));
  F.cyl(0.085, 0.085, 0.025, 8, 0, h + 0.12, 0.8, S.turmeric);
  F.add(new THREE.ConeGeometry(0.12, 0.13, 8).translate(0, 0.065, 0), 0, h + 0.22, 0.8, P0.thatch);
  // les boulets, un panier, les torches, la bannière
  for (let i = 0; i < 3; i++) F.sphere(0.03, -0.62 + i * 0.065, h + 0.045, -0.4, IRON);
  F.sphere(0.03, -0.59, h + 0.1, -0.4, IRON);
  F.cyl(0.05, 0.04, 0.1, 7, 0.6, h, -0.42, P1.mat);
  for (const s of [-1, 1]) torch(F, s * 0.55, -0.62, 0.26, h);
  for (const [x, z] of [[-0.62, 0.05], [0.5, -0.1]]) warrior(F.sub(0, h + 0.02, 0), x, z);
  sunBanner(F.sub(0, h, 0), 0.4, -0.55, 0.62);
}

/** La batterie du quai (Industriel) : une plate-forme de basalte au bord de l'eau, son parapet ocre, sa frise de tapa, trois canons, les paniers, la torche, la bannière */
function quayBattery(p: Parts, age: number) {
  const F = new Fr(p), top = 0.16;
  paepae(F, 0, 0, 1.8, 1.0, top, 17, age <= 2 ? P0.basaltL : stoneD(age), false);
  for (let i = 0; i < 7; i += 2) F.box(0.22, 0.14, 0.12, -0.8 + i * 0.267, top, 0.44, i % 4 === 0 ? S.ochre : age <= 2 ? P0.basaltL : stone(age));
  tapa(F, 0, top - 0.06, 0.503, 1.7, 0.045);
  for (const x of [-0.55, 0, 0.55]) cannon(F, x, 0.12, 0, top);
  for (const x of [-0.75, 0.75]) { F.cyl(0.07, 0.06, 0.1, 7, x, top, -0.35, P1.mat); F.cyl(0.072, 0.072, 0.01, 7, x, top + 0.1, -0.35, P0.postD); }
  for (let i = 0; i < 4; i++) F.sphere(0.03, -0.3 + i * 0.07, top + 0.03, -0.38, IRON);
  torch(F, 0.82, 0.38, 0.3, top);
  warrior(F.sub(0, top, 0), -0.25, -0.15, false); warrior(F.sub(0, top, 0), 0.3, -0.12);
  sunBanner(F.sub(0, top, 0), -0.82, -0.4, 0.55, 0, 0.8);
}

/**
 * La casemate (Moderne) : un bloc de béton aux angles cassés, la fente de tir et son canon, la toiture de terre et d'herbe,
 * le camouflage de palmes de cocotier, le bandeau curcuma et sa frise de tapa, la porte blindée ocre au soleil, les sacs, le
 * périscope ; un liseré d'or au Futuriste
 */
function casemate(p: Parts, age: number) {
  const F = new Fr(p), con = stone(Math.max(4, age)), conD = stoneD(Math.max(4, age));
  F.box(1.2, 0.34, 1.0, 0, 0, 0, con);
  for (const s of [-1, 1]) F.add(new THREE.BoxGeometry(0.2, 0.34, 0.2).translate(0, 0.17, 0), s * 0.58, 0, 0.42, conD, PI / 4);
  F.box(1.28, 0.06, 1.06, 0, 0.34, 0, conD);
  F.add(new THREE.SphereGeometry(0.62, 10, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.24, 0.84), 0, 0.4, 0, 0x6f8a4a);
  F.box(0.62, 0.07, 0.04, 0, 0.18, 0.5, 0x1e1e20);
  F.box(0.22, 0.16, 0.06, 0, 0.12, 0.51, GUN);
  F.add(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 8).rotateX(PI / 2), 0, 0.2, 0.74, GUN);
  // le camouflage : des palmes de cocotier couchées sur la terre
  for (let i = 0; i < 8; i++) F.add(new THREE.BoxGeometry(0.07, 0.008, 0.46).rotateX(0.12), -0.42 + (i % 4) * 0.28, 0.46 + (i % 2) * 0.02, -0.18 + Math.floor(i / 4) * 0.34, FROND[i % 3], 0.6 + i * 0.9);
  // le bandeau des Septi, la porte blindée, les sacs, le périscope
  F.box(1.22, 0.05, 0.02, 0, 0.28, 0.5, S.turmeric);
  tapa(F, 0, 0.02, 0.512, 1.1, 0.045);
  F.box(0.3, 0.26, 0.04, 0.3, 0, -0.51, S.ochre);
  sunDisc(F, 0.3, 0.14, -0.535, 0.04, S.turmeric, 0, 0.002);
  sacks(F, -0.6, 0.62, 4, 2);
  sacks(F, 0.1, 0.62, 4, 2);
  F.cyl(0.015, 0.015, 0.2, 5, -0.35, 0.44, -0.2, GUN); F.box(0.05, 0.03, 0.04, -0.35, 0.64, -0.2, GUN);
  warrior(F, 0.62, -0.6);
  if (age >= 5) F.box(0.6, 0.02, 0.02, 0, 0.25, 0.52, S.gold, 0, 'neon');
}

/** Le canon côtier (Moderne) : une tourelle peinte d'ocre sur son anneau de béton ceint de curcuma, le long tube, le télémètre, le soleil, les sacs autour, les paniers d'obus, la bannière */
function coastGun(p: Parts, age: number) {
  const F = new Fr(p), con = stone(Math.max(4, age)), conD = stoneD(Math.max(4, age));
  F.cyl(0.7, 0.78, 0.18, 14, 0, 0, 0, con);
  F.cyl(0.6, 0.6, 0.02, 14, 0, 0.18, 0, conD);
  F.cyl(0.71, 0.71, 0.03, 14, 0, 0.12, 0, S.turmeric);
  F.add(new THREE.SphereGeometry(0.42, 12, 5, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1.15), 0, 0.2, 0, age >= 5 ? S.coral : S.ochre);
  F.box(0.3, 0.12, 0.1, 0, 0.24, 0.42, GUN);
  F.add(new THREE.CylinderGeometry(0.05, 0.065, 1.1, 10).rotateX(PI / 2 - 0.08), 0, 0.34, 0.92, GUN);
  F.add(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10).rotateX(PI / 2), 0, 0.38, 1.44, 0x2a2e32);
  F.box(0.5, 0.05, 0.06, 0, 0.42, -0.05, 0x2a2e32);
  for (const s of [-1, 1]) F.cyl(0.04, 0.04, 0.06, 8, s * 0.25, 0.42, -0.05, 0x8ab0c4);
  // le soleil à l'arrière de la tourelle
  sunDisc(F, 0, 0.3, -0.47, 0.07, S.turmeric, PI, 0.002);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; sack(F, Math.sin(a) * 0.86, 0, Math.cos(a) * 0.86, -a); }
  for (const z of [-0.45, -0.25]) F.cyl(0.07, 0.06, 0.12, 7, -0.6, 0.18, z, P1.mat);
  sunBanner(F, 0.6, -0.5, 0.75, 0, 0.8);
  warrior(F, -0.3, -0.62, false); warrior(F, 0.35, -0.6);
}

/**
 * Les barbelés et les sacs devant une porte (Moderne) : deux rouleaux de barbelés sur leurs piquets, un mur de sacs de
 * pandanus et son créneau fermé de troncs de cocotier liés de curcuma, le poteau sculpté au soleil des Septi
 */
function wire(p: Parts, age: number) {
  const F = new Fr(p);
  for (const z of [0.18, 0.02]) {
    for (let i = 0; i < 6; i++) F.add(new THREE.TorusGeometry(0.1, 0.006, 3, 10).rotateY(PI / 2), -0.95 + i * 0.38, 0.1, z, 0x6a6a6e);
    for (let i = 0; i < 4; i++) F.box(0.015, 0.24, 0.015, -1 + i * 0.66, 0, z, P0.postD);
    F.box(2.1, 0.004, 0.004, 0, 0.18, z, 0x6a6a6e);
  }
  sacks(F, -1.0, -0.18, 5, 3);
  sacks(F, 0.2, -0.18, 5, 3);
  for (let i = 0; i < 3; i++) F.rod(0.035, 0.36, 0, 0.035 + i * 0.065, -0.2, 0x8a7458);
  for (const x of [-0.12, 0.12]) F.add(new THREE.TorusGeometry(0.045, 0.008, 3, 8), x, 0.1, -0.2, S.turmeric, PI / 2);
  carvedPost(F, 0.98, -0.18, 0.4, 0.022);
  sunDisc(F, 0.98, 0.34, -0.15, 0.05, S.turmeric, 0, 0.002);
  if (age >= 5) F.box(2.0, 0.012, 0.012, 0, 0.26, 0.1, S.gold, 0, 'neon');
}

/** La tour du radar sur le palais (Moderne) : un pylône en treillis aux bandes curcuma, la plate-forme, l'antenne en grille, son feu, le soleil sur la plate-forme */
function radarMast(p: Parts, age: number) {
  const F = new Fr(p), h = 1.3, metal = age >= 5 ? 0xe8e2d4 : 0x6a7178;
  for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]] as const) F.add(new THREE.CylinderGeometry(0.012, 0.018, h, 4).rotateZ(-x * 0.12).rotateX(z * 0.12), x * 0.78, h / 2, z * 0.78, metal);
  for (let k = 1; k < 5; k++) {
    const w = 0.36 - k * 0.04, y = (h * k) / 5, c = k % 2 ? S.turmeric : metal;
    for (const s of [-1, 1]) { F.box(w, 0.012, 0.012, 0, y, s * w / 2, c); F.box(0.012, 0.012, w, s * w / 2, y, 0, c); }
  }
  F.box(0.36, 0.03, 0.36, 0, h, 0, P4.concreteD);
  F.box(0.6, 0.24, 0.02, 0, h + 0.06, 0.05, 0x8a9096);
  for (let i = 0; i < 6; i++) F.box(0.6, 0.006, 0.024, 0, h + 0.08 + i * 0.04, 0.06, 0x5a6066);
  F.box(0.04, 0.04, 0.04, 0, h + 0.31, 0.05, 0xff3a2a, 0, true);
  F.box(0.36, 0.06, 0.006, 0, h - 0.04, 0.183, S.ochre);
  sunDisc(F, 0, h - 0.01, 0.19, 0.035, S.turmeric, 0, 0.002);
}

/**
 * Le ponton (Médiéval, chez l'allié, vers la concession) : un platelage sur pilotis qui avance sur l'eau, ses bittes, une
 * pirogue double à la voile au soleil amarrée le long, la torche au bout puis le réverbère, un pêcheur assis ; il se
 * perfectionne avec les âges (planches liées de curcuma, puis béton)
 */
function pontoon(p: Parts, age: number) {
  const F = new Fr(p), L = 2.2, deck = age >= 4 ? P4.concrete : P0.post;
  F.box(0.7, 0.05, L, 0, 0.14, 0, deck);
  if (age < 4) for (let i = 0; i < 11; i++) F.box(0.72, 0.006, 0.012, 0, 0.19, -L / 2 + 0.1 + i * 0.2, i % 3 ? P0.postD : S.turmeric);
  else F.box(0.04, 0.008, L, 0.33, 0.19, 0, S.turmeric);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) F.cyl(0.035, 0.035, 0.36, 6, s * 0.3, -0.2, -L / 2 + 0.2 + i * 0.45, age >= 4 ? P4.concreteD : P0.postD);
  for (const z of [-0.4, 0.4]) F.cyl(0.03, 0.04, 0.1, 6, 0.3, 0.19, z, 0x3a3a3e);
  // la pirogue amarrée et sa voile au soleil
  sunCanoe(F, 0.6, 0.02, 0.2, PI / 2, 0.75);
  // la torche au bout, ou le réverbère ; un pêcheur assis
  if (age >= 4) { F.cyl(0.01, 0.012, 0.5, 5, -0.28, 0.19, L / 2 - 0.08, 0x5a5e62); F.box(0.08, 0.02, 0.04, -0.25, 0.69, L / 2 - 0.08, LAMP, 0, true); }
  else torch(F, -0.28, L / 2 - 0.08, 0.36, 0.19);
  F.box(0.06, 0.06, 0.06, -0.2, 0.19, 0.6, S.ochre); F.box(0.06, 0.08, 0.05, -0.2, 0.25, 0.6, SKIN); F.box(0.045, 0.045, 0.045, -0.2, 0.33, 0.6, SKIN);
  F.add(new THREE.CylinderGeometry(0.004, 0.004, 0.4).rotateX(0.9), -0.2, 0.34, 0.78, 0x6b4a30);
}

/**
 * Le poste de garde au passage (Médiéval, chez l'allié) : un petit fare de garde sous ses palmes (murs de nattes, puis de
 * chaux), de béton sous son toit en coque ensuite ; la porte ocre et sa frise de tapa ; la barrière, un poteau sculpté et sa
 * perche levée ; deux guerriers à la lance, le banc, la bannière, la torche ; le projecteur à partir du Moderne
 */
function guardPost(p: Parts, age: number) {
  const F = new Fr(p);
  if (age >= 4) {
    F.box(0.5, 0.42, 0.44, -0.3, 0, -0.1, P4.concrete);
    hullRoof(F, -0.3, 0.42, -0.1, 0.24, 0.3, 0.1, P4.glulam, P4.glulamD);
  } else {
    F.box(0.5, 0.36, 0.44, -0.3, 0, -0.1, age === 3 ? P3.lime : P1.mat);
    for (const [a, b] of [[-0.55, 0.12], [-0.05, 0.12], [-0.55, -0.32], [-0.05, -0.32]]) F.cyl(0.014, 0.016, 0.38, 4, a, 0, b, P0.postD);
    thatch(F, 0.56, 0.5, 0.26, -0.3, 0.36, -0.1);
  }
  F.box(0.2, 0.28, 0.02, -0.3, 0, 0.13, S.ochre);
  tapa(F, -0.3, 0.3, 0.125, 0.48, 0.04);
  carvedPost(F, 0.15, 0.1, 0.28, 0.03);
  F.add(new THREE.BoxGeometry(0.03, 0.03, 0.8).rotateX(-1.1), 0.15, 0.42, 0.28, age >= 3 ? S.turmeric : P0.bamboo);
  if (age >= 3) for (let i = 0; i < 3; i++) F.add(new THREE.BoxGeometry(0.032, 0.032, 0.08).rotateX(-1.1), 0.15, 0.34 + i * 0.13, 0.22 + i * 0.05, S.coral);
  for (const z of [0.2, -0.2]) warrior(F, 0.4, z);
  F.box(0.3, 0.03, 0.08, -0.3, 0.08, 0.3, P0.post);
  sunBanner(F, -0.6, 0.15, 0.65, 0, 0.8);
  if (age <= 3) torch(F, 0.0, 0.3, 0.3);
  else { F.cyl(0.01, 0.012, 0.6, 5, 0.25, 0, -0.3, 0x5a5e62); F.box(0.08, 0.06, 0.06, 0.25, 0.6, -0.3, 0x3a3e44); F.box(0.06, 0.04, 0.01, 0.25, 0.6, -0.27, LAMP, 0, true); }
}

/**
 * Le pont vers la concession (Industriel) : `len` de long, le long de x. Au Médiéval, un pont de bois sur pilotis, ses
 * garde-corps liés de curcuma et ses torches ; à l'Industriel, trois arches de chaux de corail sur des piles de basalte, les
 * parapets ocre et leur frise de tapa, leurs lanternes ; au Moderne, le pont de fer à treillis peint d'ocre et de curcuma (de
 * corail et d'or au Futuriste), le soleil au milieu
 */
function bridge(p: Parts, age: number, len: number) {
  const F = new Fr(p), L = Math.max(1.6, len), deckY = 0.42;
  if (age <= 2) {
    F.box(L, 0.05, 0.6, 0, deckY, 0, P0.post);
    for (let i = 0; i < 12; i++) F.box(L / 12 - 0.01, 0.005, 0.62, -L / 2 + (i + 0.5) * L / 12, deckY + 0.05, 0, i % 2 ? P0.postD : P0.post);
    const n = Math.max(3, Math.round(L / 0.5));
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const x = -L / 2 + (L * i) / n;
      F.cyl(0.03, 0.035, deckY + 0.3, 5, x, -0.3, s * 0.26, P0.postD);
      F.cyl(0.012, 0.012, 0.2, 4, x, deckY + 0.05, s * 0.29, P0.post);
    }
    for (const s of [-1, 1]) { F.rod(0.01, L, 0, deckY + 0.22, s * 0.29, P0.post); F.rod(0.008, L, 0, deckY + 0.14, s * 0.29, S.turmeric); torch(F, s * (L / 2 - 0.08), s * 0.29, 0.3, deckY + 0.05); }
    return;
  }
  if (age === 3) {
    F.box(L, 0.08, 0.7, 0, deckY, 0, P3.lime);
    for (let i = 0; i < 3; i++) {
      const x = -L / 2 + L * (i + 0.5) / 3, r = L / 6 - 0.04;
      for (const z of [0.3, -0.3]) F.add(new THREE.TorusGeometry(r, 0.07, 4, 12, PI), x, deckY - r + 0.02, z, P3.limeD);
    }
    for (let i = 0; i <= 3; i++) F.box(0.14, deckY + 0.3, 0.62, -L / 2 + (L * i) / 3, -0.3, 0, P0.basalt);
    for (const s of [-1, 1]) {
      F.box(L, 0.12, 0.05, 0, deckY + 0.08, s * 0.33, S.ochre);
      tapa(F, 0, deckY + 0.11, s * 0.36, L - 0.1, 0.05, s > 0 ? 0 : PI);
      for (const x of [-L / 2 + 0.06, L / 2 - 0.06]) { F.box(0.08, 0.16, 0.08, x, deckY + 0.08, s * 0.33, P3.lime); F.box(0.05, 0.05, 0.05, x, deckY + 0.24, s * 0.33, LAMP, 0, true); }
    }
    return;
  }
  const col = age >= 5 ? S.coral : S.ochre;
  F.box(L, 0.06, 0.72, 0, deckY, 0, age >= 5 ? 0xe6dccb : 0x5a5e62);
  F.box(L, 0.008, 0.36, 0, deckY + 0.062, 0, 0x3e4246);
  for (const s of [-1, 1]) {
    const z = s * 0.36, n = Math.max(4, Math.round(L / 0.32)), h = 0.34;
    F.box(L, 0.04, 0.04, 0, deckY + 0.06, z, col); F.box(L, 0.04, 0.04, 0, deckY + h, z, col);
    for (let i = 0; i < n; i++) {
      const x0 = -L / 2 + (i * L) / n, x1 = x0 + L / n, dx = x1 - x0, a = Math.atan2(h, dx);
      F.box(0.03, h, 0.03, x0, deckY + 0.06, z, col);
      F.add(new THREE.BoxGeometry(Math.hypot(dx, h), 0.022, 0.022).rotateZ(i % 2 ? a : -a), (x0 + x1) / 2, deckY + 0.06 + h / 2, z, i % 2 ? col : S.turmeric);
    }
    F.box(0.03, h, 0.03, L / 2, deckY + 0.06, z, col);
    if (age >= 5) F.box(L, 0.012, 0.012, 0, deckY + h + 0.03, z, S.gold, 0, 'neon');
    else for (const x of [-L / 4, L / 4]) { F.cyl(0.008, 0.01, 0.4, 5, x, deckY + h, z, 0x3a3e42); F.box(0.08, 0.02, 0.04, x, deckY + h + 0.4, z - s * 0.03, LAMP, 0, true); }
  }
  for (const x of [-L / 2 + 0.1, 0, L / 2 - 0.1]) F.box(0.16, deckY + 0.3, 0.5, x, -0.3, 0, P4.concreteD);
  sunDisc(F, 0, deckY + 0.2, 0.39, 0.07, S.turmeric, 0, 0.002);
}

/**
 * L'avenue éclairée (Moderne, chez l'allié, entre la ville et la concession) : la chaussée, ses trottoirs de corail liserés
 * d'ocre, son terre-plein de cocotiers, des réverbères (des anneaux d'or au Futuriste), un banc, deux passants, le kiosque
 * curcuma sous son toit de palmes
 */
function avenue(p: Parts, age: number, len: number) {
  const F = new Fr(p), L = Math.max(1.6, len);
  F.box(L, 0.02, 0.7, 0, 0.01, 0, age >= 5 ? 0xe6dccb : 0x5e6066);
  for (const s of [-1, 1]) { F.box(L, 0.035, 0.16, 0, 0.01, s * 0.43, S.coral); F.box(L, 0.006, 0.02, 0, 0.045, s * 0.36, S.ochre); }
  F.box(L, 0.04, 0.12, 0, 0.01, 0, 0x8a6a4a);
  for (let i = 0; i < 8; i++) F.box(L / 16, 0.003, 0.015, -L / 2 + (i + 0.5) * L / 8, 0.022, 0.18, 0xf4f0e8);
  const n = Math.max(3, Math.round(L / 0.6));
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * L / n;
    palm(F, x, 0, 0.36, i * 1.7, 0.05);
    if (i % 2) continue;
    for (const s of [-1, 1]) {
      if (age >= 5) { F.cyl(0.01, 0.012, 0.36, 5, x, 0.04, s * 0.48, 0xe8e2d4); F.add(new THREE.TorusGeometry(0.03, 0.005, 3, 10).rotateX(PI / 2), x, 0.4, s * 0.48, S.gold, 0, 'neon'); }
      else { F.cyl(0.008, 0.01, 0.42, 5, x, 0.04, s * 0.48, 0x5a5e62); F.box(0.1, 0.012, 0.04, x, 0.46, s * 0.45, 0x5a5e62); F.box(0.07, 0.008, 0.03, x, 0.454, s * 0.42, LAMP, 0, true); }
    }
  }
  F.box(0.16, 0.02, 0.05, -L / 4, 0.06, 0.46, P0.post);
  warrior(F, L / 5, -0.44, false); warrior(F, -L / 6, 0.43, false);
  F.box(0.14, 0.16, 0.12, L / 2 - 0.15, 0.04, -0.46, S.turmeric);
  thatch(F, 0.18, 0.16, 0.08, L / 2 - 0.15, 0.2, -0.46);
}

/**
 * Le mât aux trois drapeaux (Moderne, chez l'allié, sur la voie de la paix) : un socle en gradins (corail, puis ocre) et ses
 * fleurs d'hibiscus et de tiaré, la bannière des Septi, la nôtre au milieu, plus haute, le pavillon des Écumeurs, nos ennemis
 * d'hier ; la plaque au soleil
 */
function mast3(p: Parts, age: number) {
  const F = new Fr(p);
  F.cyl(0.5, 0.55, 0.06, 14, 0, 0, 0, age >= 4 ? P4.concrete : P3.lime); F.cyl(0.38, 0.42, 0.06, 14, 0, 0.06, 0, S.ochre);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; F.sphere(0.04, Math.cos(a) * 0.46, 0.07, Math.sin(a) * 0.46, [0xd8484a, 0xe8c14a, 0xf6f0e2][i % 3]); }
  sunBanner(F.sub(0, 0.12, 0), -0.24, 0, 0.9);
  ourFlag(F, 0, 0.05, 1.1, 0.12);
  pirateFlag(F, 0.22, 0, 0.9, 0.12);
  F.box(0.3, 0.08, 0.02, 0, 0.12, 0.4, S.turmeric);
  sunDisc(F, 0, 0.16, 0.412, 0.025, S.ochre, 0, 0.002);
}

/** Nos drapeaux sur la ville vaincue (au palais, au port) : un grand mât à nos couleurs, son socle de basalte, sa couronne de fleurs */
function ourFlags(p: Parts, age: number) {
  const F = new Fr(p);
  F.box(0.3, 0.1, 0.3, 0, 0, 0, age >= 4 ? P4.concreteD : P0.basalt);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; F.sphere(0.03, Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17, i % 2 ? 0xd8484a : 0xf6f0e2); }
  ourFlag(F, 0, 0, 1.2, 0.1, 1.2);
}

/** Dessine un lot de la campagne chez les Septi ; faux pour une autre sorte. À appeler sous la recoloration des Septi (rendue au retour) */
export function septiCampaign(p: Parts, kind: string, age: number, w: number): boolean {
  setKinTint(TINT);
  try { return draw(p, kind, age, w); } finally { setKinTint(SEPTI_TINT); }
}
function draw(p: Parts, kind: string, age: number, w: number): boolean {
  switch (kind) {
    case 'bastion': bastion(p, age); return true;
    case 'quayBattery': quayBattery(p, age); return true;
    case 'casemate': casemate(p, age); return true;
    case 'coastGun': coastGun(p, age); return true;
    case 'wire': wire(p, age); return true;
    case 'radarMast': radarMast(p, age); return true;
    case 'pontoon': pontoon(p, age); return true;
    case 'guardPost': guardPost(p, age); return true;
    case 'bridge': bridge(p, age, w); return true;
    case 'avenue': avenue(p, age, w); return true;
    case 'mast3': mast3(p, age); return true;
    case 'ourFlags': ourFlags(p, age); return true;
  }
  return false;
}
