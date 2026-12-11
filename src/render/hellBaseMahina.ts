import * as THREE from 'three';
import type { BaseKind } from '../sim/hell';
import { Parts } from './parts';
import type { Kit } from './hellBaseKit';
import { Fr, P0, P1, P2, dark, stadium, fareRoof, fareBody, paepae, tapa, carvedPost, cocos, drum, bush } from './models/mahina/kit';
import { whare, terrace, palisade, pataka, PA } from './models/mahina/pa';

/**
 * La base avancée des Enfers dans une partie mahina, aux âges où le village a ses propres remparts (1 Antiquité, 2 les pā
 * du Médiéval, voir vague7.ts) ; ensuite, la base redevient celle de tous (brique, béton, métal), comme les remparts du
 * village. Les formes sont celles du village (fare, paepae, whare à pignon rouge, terrasses de terre, palissades, pātaka),
 * dessinées à l'échelle du village dans un `Parts`, puis agrandies de `SC` pour tenir l'emprise des bâtiments de la base :
 * même face (vers -z, le portail), mêmes feux, drapeaux et fumées que la boîte à outils (`Kit`). Les pièces ne demandent
 * jamais le kit animé du village (`K` : fumée, flammes, voiles qui ondulent), qui appartient au village
 */

/** Du village à la base : une maison de 0,3 de large devient un bâtiment d'un peu plus d'un mètre */
const SC = 3.4;
const B = (v: number) => v * SC;
const OBSIDIAN = 0x2a2630, GOURD = 0xb08a3a, LEAFG = 0x5e8f3e;

/** Les petites pièces de la vie d'un camp mahina, à l'échelle du village */
const bits = (F: Fr) => ({
  /** panier tressé : fût de pandanus, deux bandes sombres, couvercle */
  basket(u: number, w: number, s = 1) {
    F.cyl(0.018 * s, 0.014 * s, 0.03 * s, 7, u, 0, w, P1.mat);
    for (const v of [0.008, 0.02]) F.cyl(0.0185 * s, 0.0185 * s, 0.004, 7, u, v * s, w, dark(P1.mat, 0.7));
    F.cyl(0.02 * s, 0.02 * s, 0.006, 7, u, 0.03 * s, w, dark(P1.mat, 0.85));
  },
  /** gourde ventrue et son col */
  gourd(u: number, w: number, s = 1) { F.sphere(0.016 * s, u, 0.015 * s, w, GOURD, 1); F.cyl(0.005 * s, 0.007 * s, 0.018 * s, 5, u, 0.026 * s, w, dark(GOURD, 0.8)); },
  /** râtelier de lances : deux montants liés, la barre, des lances à pointe de basalte, et deux casse-tête (patu) au pied */
  rack(u: number, w: number, n = 4, ry = 0) {
    const G = F.sub(u, 0, w, ry), half = 0.016 * n;
    for (const s of [-1, 1]) G.cyl(0.005, 0.006, 0.11, 4, s * half, 0, 0, P0.postD);
    G.rod(0.004, half * 2 + 0.02, 0, 0.09, 0, P0.post);
    for (let i = 0; i < n; i++) {
      const x = -half + 0.008 + (i * (half * 2 - 0.016)) / Math.max(1, n - 1);
      G.add(new THREE.CylinderGeometry(0.0025, 0.0025, 0.2, 4).translate(0, 0.1, 0), x, 0, 0.006, P0.bamboo, 0, false, 0.08 - i * 0.04);
      G.add(new THREE.ConeGeometry(0.005, 0.02, 4).translate(0, 0.01, 0), x - (0.08 - i * 0.04) * 0.2, 0.198, 0.006, OBSIDIAN);
    }
    for (const s of [-1, 1]) G.add(new THREE.BoxGeometry(0.012, 0.05, 0.004).translate(0, 0.025, 0), s * 0.02, 0, -0.012, P1.carved, 0, false, s * 0.2);
  },
  /** bouclier tressé, rond, appuyé (face -z) */
  shield(u: number, v: number, w: number, c = P1.mat) {
    F.add(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 10).rotateX(Math.PI / 2 - 0.25), u, v, w, c);
    F.add(new THREE.TorusGeometry(0.03, 0.003, 3, 12).rotateX(-0.25), u, v, w - 0.003, dark(c, 0.62));
    F.add(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 6).rotateX(Math.PI / 2 - 0.25), u, v, w - 0.004, PA.red);
  },
  /** banc de tronc de cocotier couché */
  log(u: number, w: number, ry = 0, len = 0.1) { F.add(new THREE.CylinderGeometry(0.011, 0.012, len, 6).rotateZ(Math.PI / 2), u, 0.011, w, P0.post, ry); },
  /** natte de pandanus au sol, ses bandes */
  mat(u: number, w: number, wd: number, d: number, ry = 0) {
    const G = F.sub(u, 0, w, ry);
    G.box(wd, 0.003, d, 0, 0, 0, P1.mat);
    for (let i = 1; i < 4; i++) G.box(wd, 0.0035, 0.004, 0, 0, -d / 2 + (i * d) / 4, dark(P1.mat, 0.78));
  },
  /** guirlande de fanions de tapa entre deux points, et sa corde */
  pennants(x0: number, z0: number, x1: number, z1: number, y: number, n = 9) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    F.add(new THREE.CylinderGeometry(0.0015, 0.0015, len, 3).rotateZ(Math.PI / 2), (x0 + x1) / 2, y, (z0 + z1) / 2, P0.sennit, Math.atan2(-(z1 - z0), x1 - x0));
    for (let i = 1; i < n; i++) {
      const t = i / n, sag = Math.sin(t * Math.PI) * 0.012;
      F.add(new THREE.ConeGeometry(0.008, 0.022, 3).rotateX(Math.PI).translate(0, -0.011, 0), x0 + (x1 - x0) * t, y - sag, z0 + (z1 - z0) * t, [P0.tapa, P0.tapaBrown, PA.red][i % 3]);
    }
  },
  /** pieux plantés en biais devant un mur (pointes vers le dehors, -z) */
  stakes(u0: number, u1: number, w: number, n = 5) {
    for (let i = 0; i < n; i++) F.add(new THREE.ConeGeometry(0.005, 0.07, 4).translate(0, 0.035, 0), u0 + ((u1 - u0) * i) / Math.max(1, n - 1), 0, w, P2.palisade, 0, false, 0, -0.5);
  },
  /** perche de bambou d'une torche (sa flamme est posée par le `Kit`) */
  torchPole(u: number, w: number, h = 0.13) {
    F.cyl(0.004, 0.005, h, 4, u, 0, w, P0.bamboo);
    F.cyl(0.008, 0.005, 0.012, 5, u, h - 0.004, w, P0.postD);
  },
});

/** La base mahina d'un bâtiment à l'âge a (1 ou 2), dans le `Kit` de cet âge */
export function buildMahina(kind: BaseKind, k: Kit) {
  const a = k.a, p = new Parts(), F = new Fr(p), b = bits(F), pa = a >= 2;
  /** un mât sculpté qui porte un drapeau (le premier poussé est celui de faction) */
  const flagPost = (u: number, w: number, h: number) => {
    carvedPost(F, u, w, h, 0.009, false);
    if (pa) F.sphere(0.012, u, h + 0.006, w, PA.red, 1);
    else F.cyl(0.007, 0.011, 0.016, 5, u, h, w, P1.carvedD);
    k.flags.push([B(u), B(h) - 0.14, B(w)]);
  };
  /** une torche plantée : sa perche, sa flamme */
  const torch = (u: number, w: number, h = 0.13) => { b.torchPole(u, w, h); k.flm(0.035, 0.11, B(u), B(h), B(w)); };
  /** deux massifs fleuris aux coins de l'emprise (le sol reste celui des Enfers) */
  const flowers = () => {
    bush(F, -0.38, 0.36, 0.8, 0xd8484a); bush(F, 0.39, 0.34, 0.7, 0xf0ece0);
  };

  switch (kind) {
    case 'camp': {
      k.shadow(1.6, 1.35, 0, 0.25);
      flowers();
      if (!pa) {
        // la grande case de réunion ouverte, sur son paepae : poteaux sculptés, toit de palmes arrondi, frise de tapa,
        // nattes et tambour dessous ; deux petits fare aux murs de nattes de chaque côté
        paepae(F, 0, 0.14, 0.48, 0.3, 0.035, 3);
        const G = F.sub(0, 0.035, 0.14);
        for (const [x, z] of stadium(0.22, 0.12, 2)) carvedPost(G, x, z, 0.13, 0.011, false);
        fareRoof(G, 0, 0.13, 0, 0.22, 0.17, 0.19, { lash: [P0.sennit, P1.ochre] });
        tapa(G, 0, 0.1, -0.122, 0.22, 0.024);
        G.box(0.3, 0.004, 0.16, 0, 0, 0, P1.mat);
        drum(G, 0.12, 0.04, 0.05); drum(G, 0.16, 0.06, 0.035);
        for (const s of [-1, 1]) fareBody(F.sub(s * 0.33, 0, 0.12, Math.PI + s * 0.25), 0.04, 0.055, 0.06, P1.mat, 0x2a2220, { R: 0.1, H: 0.12 });
      } else {
        // le pā : la terrasse, la maison de réunion à pignon et son porche rouge, deux pātaka, la palissade derrière
        terrace(F, 0, 0.15, 0.5, 0.3, 0.035, 5);
        whare(F.sub(0, 0.035, 0.15), 0, 0, { wd: 0.26, d: 0.28, h: 0.085, porch: 0.07, ry: Math.PI });
        for (const s of [-1, 1]) pataka(F, s * 0.34, 0.16, Math.PI, 0.85);
        palisade(F, [[-0.42, 0.36], [0.42, 0.36]], 0.16, 0.045, 6);
        tapa(F, 0, 0.12, 0.31, 0.3, 0.025);
      }
      // le feu au milieu, les troncs couchés autour, les fanions entre deux mâts sculptés, les vivres et les armes
      k.firepit(0, B(-0.14), 0.24, 1.25); k.st.fire = 0.45;
      b.log(-0.11, -0.14, Math.PI / 2 + 0.2); b.log(0.11, -0.14, Math.PI / 2 - 0.2); b.log(0, -0.25, 0.05);
      flagPost(0.35, -0.24, 0.5); flagPost(-0.35, -0.24, 0.44);
      b.pennants(-0.35, -0.24, 0.35, -0.24, 0.38, 13);
      b.rack(0.27, -0.05, 4, Math.PI); b.shield(0.22, 0.03, -0.1); b.shield(0.33, 0.03, -0.11, P1.carved);
      cocos(F, -0.32, -0.06); b.basket(-0.24, -0.12); b.basket(-0.2, -0.16, 0.8); b.gourd(-0.27, -0.17); b.gourd(-0.3, -0.13, 0.8);
      b.mat(-0.3, 0.04, 0.1, 0.06, 0.3); b.stakes(-0.42, -0.2, -0.33, 5); b.stakes(0.2, 0.42, -0.33, 5);
      torch(-0.13, -0.32); torch(0.13, -0.32);
      break;
    }
    case 'post': {
      k.shadow(1.5, 1.2, 0, 0.2);
      flowers();
      if (!pa) {
        // la case des guerriers : un long abri de palmes sur poteaux sculptés, les nattes où ils dorment, des râteliers
        paepae(F, 0, 0.1, 0.46, 0.24, 0.025, 7, P0.basaltL, false);
        const G = F.sub(0, 0.025, 0.1);
        for (const [x, z] of stadium(0.3, 0.09, 2)) carvedPost(G, x, z, 0.11, 0.01, false);
        fareRoof(G, 0, 0.11, 0, 0.3, 0.14, 0.16);
        for (let i = 0; i < 4; i++) b.mat(-0.15 + i * 0.1, 0.12, 0.07, 0.12);
        tapa(G, 0, 0.085, -0.092, 0.3, 0.022);
      } else {
        // la longue maison des guerriers du pā sur sa terrasse, la plate-forme de combat (pūwhara) à côté, la palissade
        terrace(F, -0.06, 0.12, 0.4, 0.26, 0.03, 9);
        whare(F.sub(-0.06, 0.03, 0.12), 0, 0, { wd: 0.22, d: 0.3, h: 0.08, porch: 0.06, ry: Math.PI });
        const T = F.sub(0.3, 0, 0.12);
        for (const [x, z] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) T.cyl(0.008, 0.01, 0.2, 5, x, 0, z, PA.red);
        T.box(0.14, 0.012, 0.14, 0, 0.2, 0, PA.plank);
        for (let i = 0; i < 6; i++) { const t = -0.06 + i * 0.024; T.cyl(0.003, 0.003, 0.05, 3, t, 0.21, -0.065, P2.palisade); T.cyl(0.003, 0.003, 0.05, 3, t, 0.21, 0.065, P2.palisade); }
        T.box(0.02, 0.24, 0.008, 0.02, 0, -0.08, P0.post, 0.3);
        palisade(F, [[-0.42, 0.34], [0.42, 0.34]], 0.15, 0.045, 6);
      }
      // devant : le terrain d'exercice (deux poteaux d'entraînement), les râteliers, les boucliers, le mât
      b.rack(-0.2, -0.16, 5, Math.PI); b.rack(0.02, -0.16, 4, Math.PI);
      for (const x of [0.2, 0.3]) { F.cyl(0.01, 0.011, 0.11, 5, x, 0, -0.2, P0.postD); F.sphere(0.016, x, 0.12, -0.2, P1.mat, 1.2); }
      b.shield(-0.34, 0.03, -0.12); b.shield(-0.3, 0.03, -0.14, P1.carved);
      flagPost(0.36, -0.26, 0.46);
      b.basket(-0.36, -0.26); b.gourd(-0.32, -0.28);
      torch(-0.1, -0.3);
      break;
    }
    case 'smithy': {
      k.shadow(1.3, 1.15, 0, 0.2);
      flowers();
      // l'atelier des herminettes : sous un abri, la fosse où l'on chauffe les pierres, l'établi de basalte, les ébauches
      // alignées, la meule à polir et son auge d'eau, le tas de blocs bruts ; au pā, l'abri devient une maison ouverte
      if (!pa) {
        const G = F.sub(0, 0, 0.17);
        for (const [x, z] of stadium(0.16, 0.1, 2)) G.cyl(0.009, 0.01, 0.13, 5, x, 0, z, P0.postD);
        fareRoof(G, 0, 0.13, 0, 0.16, 0.15, 0.15, { ridge: false });
      } else {
        whare(F.sub(0, 0, 0.16), 0, 0, { wd: 0.3, d: 0.26, h: 0.11, open: true, ry: Math.PI });
        palisade(F, [[-0.4, 0.3], [0.4, 0.3]], 0.13, 0.045, 5);
      }
      // la fosse rougeoyante et son cercle de pierres (le feu de la forge)
      for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; F.sphere(0.014, Math.cos(t) * 0.05, 0.006, -0.04 + Math.sin(t) * 0.05, i % 2 ? P0.basalt : P0.basaltL, 0.7); }
      k.gl(0.26, 0.02, 0.26, 0, 0, B(-0.04), 0xff6a20);
      k.flm(0.1, 0.26, 0, 0.06, B(-0.04)); k.flm(0.06, 0.18, 0.06, 0.06, B(-0.03), 0xffe070);
      k.st.fire = 0.35; k.smoke.push([0, B(0.2), B(-0.04)]); k.sparks.push([0, B(0.12), B(-0.04)]);
      // l'établi, les ébauches d'herminettes, la meule et son auge
      F.box(0.12, 0.04, 0.05, 0.16, 0, -0.1, P0.basalt); F.box(0.13, 0.008, 0.055, 0.16, 0.04, -0.1, P0.basaltL);
      for (let i = 0; i < 4; i++) F.box(0.012, 0.006, 0.03, 0.12 + i * 0.025, 0.048, -0.1, OBSIDIAN, 0.2);
      F.box(0.06, 0.03, 0.04, -0.16, 0, -0.08, P0.basaltL); F.box(0.05, 0.02, 0.03, -0.16, 0.03, -0.08, 0x8a8478, 0.3);
      F.box(0.07, 0.02, 0.03, -0.25, 0, -0.06, P0.post); F.box(0.06, 0.004, 0.022, -0.25, 0.02, -0.06, 0x5f8fa0);
      for (let i = 0; i < 7; i++) F.add(new THREE.DodecahedronGeometry(0.022 + (i % 3) * 0.006, 0), 0.3 + ((i * 0.37) % 1) * 0.08, 0.018, 0.06 + ((i * 0.61) % 1) * 0.1, i % 2 ? P0.basalt : dark(P0.basalt, 0.8));
      b.rack(-0.3, 0.14, 3, Math.PI); b.basket(0.06, -0.14); b.gourd(-0.1, -0.15);
      carvedPost(F, 0.33, -0.2, 0.2, 0.011);
      break;
    }
    case 'infirmary': {
      k.shadow(1.4, 1.2, 0, 0.2);
      flowers();
      // la case des soins aux murs de tapa clair, sa frise ; devant, les séchoirs d'herbes, les gourdes d'eau, les nattes
      // et leurs appuie-tête, le poteau à la feuille de soin qui luit
      if (!pa) {
        paepae(F, 0, 0.12, 0.36, 0.26, 0.03, 13);
        fareBody(F.sub(0, 0.03, 0.12, Math.PI), 0.12, 0.08, 0.08, P0.tapa, 0x3a2a22, { R: 0.14, H: 0.17 });
        tapa(F, 0, 0.1, 0.035, 0.22, 0.022);
      } else {
        terrace(F, 0, 0.13, 0.4, 0.26, 0.03, 15);
        whare(F.sub(0, 0.03, 0.13), 0, 0, { wd: 0.24, d: 0.26, h: 0.09, porch: 0.06, ry: Math.PI, wall: P0.tapa });
        palisade(F, [[-0.4, 0.32], [0.4, 0.32]], 0.13, 0.045, 6);
      }
      for (const s of [-1, 1]) {
        // le séchoir : deux perches, la traverse, des bottes de feuilles qui pendent
        const x = s * 0.3;
        for (const dz of [-0.04, 0.04]) F.cyl(0.004, 0.005, 0.13, 4, x, 0, -0.02 + dz, P0.postD);
        F.add(new THREE.CylinderGeometry(0.003, 0.003, 0.1, 3).rotateX(Math.PI / 2), x, 0.125, -0.02, P0.post);
        for (let i = 0; i < 4; i++) F.add(new THREE.ConeGeometry(0.008, 0.035, 5).rotateX(Math.PI), x, 0.1, -0.055 + i * 0.023, i % 2 ? LEAFG : 0x7aa84a);
      }
      for (const x of [-0.12, 0.1]) { b.mat(x, -0.16, 0.08, 0.12); F.box(0.03, 0.008, 0.012, x, 0.003, -0.11, P1.carved); }
      b.gourd(0.22, -0.18); b.gourd(0.25, -0.15, 0.8); b.gourd(0.2, -0.14, 0.7); b.basket(-0.24, -0.18);
      carvedPost(F, -0.02, -0.26, 0.17, 0.01, false);
      k.gl(0.08, 0.12, 0.03, B(-0.02), B(0.18), B(-0.26), 0x9aff8a);
      flagPost(0.36, 0.0, 0.42);
      torch(-0.36, -0.2);
      break;
    }
    case 'tower': {
      k.shadow(0.9, 0.9, 0, 0);
      if (!pa) {
        // la tour de guet de perches liées : quatre perches, croisillons, plate-forme, garde-corps, petit toit rond de palmes
        const H = 0.44;
        for (const [x, z] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) F.cyl(0.008, 0.011, H + 0.12, 5, x, 0, z, P0.bamboo);
        for (const y of [0.12, 0.28]) for (const [x, z, ry] of [[0, -0.07, 0], [0, 0.07, 0], [-0.07, 0, Math.PI / 2], [0.07, 0, Math.PI / 2]]) F.add(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4).rotateZ(Math.PI / 2 - 0.7), x, y, z, P0.post, ry);
        // les ligatures de bourre de coco au pied et sous la plate-forme
        for (const [x, z] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) for (const y of [0.05, H - 0.03]) F.cyl(0.013, 0.013, 0.012, 5, x, y, z, P0.sennit);
        F.box(0.2, 0.012, 0.2, 0, H, 0, P0.post);
        for (const s of [-1, 1]) { F.box(0.2, 0.006, 0.006, 0, H + 0.05, s * 0.095, P0.bamboo); F.box(0.006, 0.006, 0.2, s * 0.095, H + 0.05, 0, P0.bamboo); }
        tapa(F, 0, H + 0.02, -0.098, 0.18, 0.02);
        fareRoof(F, 0, H + 0.12, 0, 0, 0.14, 0.12, { ridge: false });
        F.add(new THREE.BoxGeometry(0.02, 0.48, 0.006).translate(0, 0.24, 0), 0.03, 0, -0.14, P0.post, 0, false, 0.18);
        k.flm(0.04, 0.12, B(0.08), B(H + 0.012), B(-0.08));
        k.flags.push([0, B(H + 0.3) - 0.14, 0]);
        F.cyl(0.004, 0.004, 0.08, 4, 0, H + 0.22, 0, P0.postD);
      } else {
        // le pūwhara : la plate-forme de combat haute sur ses poteaux rouges, garde-corps de pieux, la tête de faîte
        // sculptée, l'échelle à encoches, au pied une butte et sa palissade basse
        terrace(F, 0, 0, 0.3, 0.3, 0.03, 53, false);
        const H = 0.46;
        for (const [x, z] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) { F.cyl(0.011, 0.014, H, 6, x, 0.03, z, PA.red); F.cyl(0.015, 0.015, 0.01, 6, x, 0.2, z, P2.lashBlack); }
        F.box(0.22, 0.014, 0.22, 0, H + 0.03, 0, PA.plank);
        for (let i = 0; i < 8; i++) { const t = -0.1 + i * (0.2 / 7); for (const s of [-1, 1]) { F.cyl(0.004, 0.004, 0.06, 3, t, H + 0.044, s * 0.1, P2.palisade); F.cyl(0.004, 0.004, 0.06, 3, s * 0.1, H + 0.044, t, P2.palisade); } }
        for (const s of [-1, 1]) F.sphere(0.016, s * 0.1, H + 0.11, -0.1, PA.red, 1.2);
        F.add(new THREE.BoxGeometry(0.024, 0.52, 0.01).translate(0, 0.26, 0), 0.03, 0.03, -0.15, P0.post, 0, false, 0.2);
        // la palissade basse qui ceint la butte (ouverte devant, au pied de l'échelle), les pierres de jet sur la plate-forme
        palisade(F.sub(0, 0.03, 0), [[-0.05, -0.14], [-0.14, -0.14], [-0.14, 0.14], [0.14, 0.14], [0.14, -0.14], [0.08, -0.14]], 0.08, 0.035, 4);
        for (let i = 0; i < 7; i++) F.sphere(0.012, -0.05 + (i % 4) * 0.014, H + 0.05 + (i > 3 ? 0.012 : 0), 0.05 + (i % 2) * 0.012, i % 2 ? P0.basalt : P0.basaltL, 0.8);
        k.flm(0.04, 0.12, B(0.09), B(H + 0.044), B(0.09));
        k.flags.push([B(-0.1), B(H + 0.25) - 0.14, B(0.1)]);
        F.cyl(0.004, 0.004, 0.2, 4, -0.1, H + 0.044, 0.1, P0.postD);
      }
      break;
    }
    case 'brazier': {
      k.shadow(0.5, 0.5, 0, 0);
      // la vasque de feu : un socle de basalte en assises (au pā, un fût sculpté rouge), la coupe de pierre, ses flammes
      if (!pa) {
        F.cyl(0.05, 0.058, 0.04, 7, 0, 0, 0, P0.basalt); F.cyl(0.042, 0.05, 0.05, 7, 0, 0.04, 0, P0.basaltL); F.cyl(0.035, 0.042, 0.05, 7, 0, 0.09, 0, P0.basalt);
        tapa(F, 0, 0.1, -0.039, 0.06, 0.02);
      } else {
        F.cyl(0.05, 0.058, 0.03, 7, 0, 0, 0, P0.basalt);
        carvedPost(F, 0, 0, 0.11, 0.03, false);
        for (const v of [0.05, 0.09]) F.cyl(0.036, 0.036, 0.008, 7, 0, v, 0, PA.red);
      }
      F.cyl(0.07, 0.045, 0.035, 8, 0, 0.14, 0, P0.basaltL); F.cyl(0.062, 0.062, 0.004, 8, 0, 0.174, 0, 0x2a1e1c);
      k.flm(0.17, 0.42, 0, B(0.175), 0); k.flm(0.1, 0.3, 0.07, B(0.175), 0.04, 0xffe070);
      k.st.fire = 0.85;
      break;
    }
    default:
      return false;
  }
  const g = p.build(true).body;
  g.scale(SC, SC, SC);
  k.solid.push(g);
  return true;
}
