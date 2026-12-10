import type { Parts } from '../parts';
import type { KindId } from '../../build/catalog';
import type { ModelOpts } from '../models';

/**
 * Les modèles des Mahina, le peuple polynésien jouable (la bible : `docs/civ-polynesiens.md`). Palmes, bois de cocotier et
 * basalte aux premiers âges, paepae (plateformes de pierre) et grands toits arrondis aux deux bouts, puis chaux de corail,
 * toits en coque de bois lamellé, et les coques tressées nacrées des cités-récifs. Jamais de turquoise (les Sablais) ni de
 * rouge laqué (les Jadéens). Mêmes conventions que `models.ts` : origine au centre du lot, façade vers +z, 1 = une case,
 * couleurs de sommets.
 * Une sorte qu'ils n'ont pas encore dessinée garde le modèle européen à leur palette (`civTint`, posé par `getModel`)
 */

// ---------- Palettes (une par âge, chacune reprend la précédente) ----------

/** Préhistoire : palmes, bois de cocotier, basalte, tapa naturel */
export const P0 = {
  thatch: 0xbfa26a, thatchD: 0x8f7448, thatchL: 0xd6be86,
  post: 0x8a6e52, postD: 0x5e4a38, bamboo: 0xb9a86a,
  basalt: 0x4a4744, basaltL: 0x6a6660, sand: 0xe6dcc2,
  tapa: 0xe9dcc0, tapaBrown: 0x7a3f22, tapaBlack: 0x2a2624,
  sennit: 0xc8a878, leaf: 0x5e8f3e, fire: 0xffb15c,
};
/** Antiquité : la pierre taillée des paepae, le bois sculpté, la nacre, les nattes de pandanus */
export const P1 = {
  ...P0,
  coral: 0xdcd4c0, coralD: 0xc2b8a2, carved: 0x6b4a32, carvedD: 0x4a3324,
  ochre: 0xb0683a, nacre: 0xece6e2, nightBlue: 0x24466e, mat: 0xcdb27a,
};
/** Médiéval : les chefferies, ligatures noires et rouges, voiles, perle noire */
export const P2 = {
  ...P1,
  lashRed: 0x8e3a24, lashBlack: 0x1f1c1a, palisade: 0x7c6448, earth: 0x8a6a4a,
  sail: 0xd8c49a, pearl: 0x3c3a44,
};
/** Industriel : chaux de corail, bois peint, tôle ondulée peinte, coprah ; fenêtres au bleu-gris du village */
export const P3 = {
  ...P2,
  lime: 0xf1ede4, limeD: 0xd9d3c6, paintGreen: 0x4f7a5a, paintRust: 0x9a4a32, paintBlue: 0x3e5f86,
  iron: 0x8a8f94, ironRust: 0xa65a3a, copra: 0xb89a6a, win: 0x9db4c6,
};
/** Moderne : béton blanc en coque, bois lamellé clair, brise-soleil, verre bleu de nuit, panneaux solaires */
export const P4 = {
  ...P3,
  concrete: 0xece8e0, concreteD: 0xc9c4ba, glulam: 0xc89a6a, glulamD: 0xa07850,
  glass: 0x7fa3bf, steel: 0x9aa3a8, solar: 0x2c3a52,
};
/** Futuriste : coques tressées nacrées, verre perle, néon violet des étoiles (ni cyan, ni turquoise), jardins d'algues */
export const P5 = {
  ...P4,
  shell: 0xf4f0ee, shellD: 0xd8d0d4, weave: 0xe2d6c6, pearlGlass: 0xc8d2e0,
  neon: 0x9a8cff, neon2: 0xfff0d8, algae: 0x6e9a5a,
};

// ---------- Le modèle commun recoloré ----------

/**
 * Les couleurs européennes (`C` de models.ts) et leur remplaçante chez les Mahina, par âge : murs pastel → tapa, corail,
 * nattes, sable, chaux, béton, coque ; toits de tuiles et d'ardoise → palmes, tôle peinte, béton ; le turquoise disparaît.
 * Le verre, l'eau, les flammes, la verdure, le métal et l'or ne changent pas
 */
const EU = {
  cream: 0xf4e8d0, pink: 0xf1c9c4, mint: 0xcde8d6, sky: 0xcfe2f0, butter: 0xf8e5a6, lav: 0xd8cdea, white: 0xf7f3ec,
  terracotta: 0xe39a86, thatch: 0xdcc080, slate: 0x8e9bb4, brown: 0xb48a68, red: 0xd8786c, teal: 0x86c4b8,
  wood: 0xb08968, darkwood: 0x7a6355, stone: 0xcfcac2, darkstone: 0x9d9890, dirt: 0xcdb08a,
  door: 0x7a5a48, brick: 0xd98f80, darkbrick: 0xb4685c, roofdark: 0x6f7c96, hide: 0xd9b99b,
};
function tintFor(age: number): Map<number, number> {
  const t = new Map<number, number>();
  const set = (o: Partial<Record<keyof typeof EU, number>>) => { for (const [k, v] of Object.entries(o)) t.set(EU[k as keyof typeof EU], v as number); };
  // le bois, les portes, le cuir, la terre : partout le même
  set({ wood: P0.post, darkwood: P0.postD, door: P1.carvedD, hide: P0.tapa, dirt: P0.sand, thatch: P0.thatch, teal: P3.paintGreen });
  if (age <= 2) {
    set({
      cream: P0.tapa, pink: P1.coral, mint: P1.mat, sky: P0.sand, butter: P0.thatchL, lav: P1.coralD, white: P0.tapa,
      terracotta: P0.thatch, slate: P0.thatchD, brown: P1.carved, red: age >= 2 ? P2.lashRed : P1.ochre, roofdark: P0.thatchD,
      stone: P1.coral, darkstone: P0.basalt, brick: P1.coralD, darkbrick: P0.basaltL,
    });
  } else if (age === 3) {
    set({
      cream: P3.lime, pink: P1.coral, mint: P3.limeD, sky: P0.tapa, butter: P1.mat, lav: P1.coralD, white: P3.lime,
      terracotta: P3.paintRust, slate: P3.iron, brown: P1.carved, red: P3.paintRust, roofdark: P3.paintBlue,
      stone: P1.coral, darkstone: P0.basalt, brick: P3.lime, darkbrick: P3.limeD,
    });
  } else {
    const f = age >= 5;
    set({
      cream: f ? P5.shell : P4.concrete, pink: f ? P5.weave : P1.coral, mint: f ? P5.shellD : P4.glulam, sky: f ? P5.pearlGlass : P0.tapa,
      butter: P4.glulam, lav: f ? P5.shellD : P1.coralD, white: f ? P5.shell : P4.concrete,
      terracotta: f ? P5.shellD : P3.paintRust, slate: f ? P5.weave : P4.concreteD, brown: P4.glulamD, red: P3.paintRust,
      roofdark: P4.solar, stone: f ? P5.shellD : P4.concreteD, darkstone: P0.basalt, brick: f ? P5.weave : P4.glulam, darkbrick: P4.glulamD,
    });
  }
  return t;
}
const TINTS = [0, 1, 2, 3, 4, 5].map(tintFor);
/** La table de recoloration des Mahina à un âge (0 à 5) */
export const civTint = (age: number): ReadonlyMap<number, number> => TINTS[Math.max(0, Math.min(5, age))];

// ---------- Les modèles propres ----------

/**
 * Dessine le modèle propre des Mahina pour cette sorte et cet âge ; faux s'il n'existe pas encore (le modèle européen
 * recoloré le remplace). Chaque vague ajoute ici ses modèles et leurs paires dans `CIV_DONE` (`src/civ.ts`)
 */
export function mahinaModel(p: Parts, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  void p; void kind; void age; void o; void size;
  return false;
}
