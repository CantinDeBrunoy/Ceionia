import * as THREE from 'three';
import type { Parts } from '../parts';
import type { KindId } from '../../build/catalog';
import type { ModelOpts } from '../models';
import { Fr, setKit, type MahinaKit, P0, P1, P2, P3, P4, P5 } from './mahina/kit';
import { mahinaMaquette } from './mahina/maquette';
import type { ModelKit } from '../frame';

export { P0, P1, P2, P3, P4, P5, type MahinaKit } from './mahina/kit';

/**
 * Les modèles des Mahina, le peuple polynésien jouable (la bible : `docs/civ-polynesiens.md`). Palmes, bois de cocotier et
 * basalte aux premiers âges, paepae (plateformes de pierre) et grands toits arrondis aux deux bouts, puis chaux de corail,
 * toits en coque de bois lamellé, et les coques tressées nacrées des cités-récifs. Jamais de turquoise (les Sablais) ni de
 * rouge laqué (les Jadéens). Mêmes conventions que `models.ts` : origine au centre du lot, façade vers +z, 1 = une case,
 * couleurs de sommets.
 * Une sorte qu'ils n'ont pas encore dessinée garde le modèle européen à leur palette (`civTint`, posé par `getModel`)
 */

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
  // les briques industrielles des remparts, des tours de garde, des casernes et de l'arène (`ramparts.ts`, `defenses.ts`,
  // `arena.ts`, `frontline.ts`), qui ne sont pas dans `C` : de la chaux de corail chez les Mahina, puis du béton, puis la coque
  if (age >= 3) {
    const [w, wd, m] = age === 3 ? [P3.lime, P3.limeD, P1.coralD] : age === 4 ? [P4.concrete, P4.concreteD, P1.coralD] : [P5.shell, P5.shellD, P5.weave];
    for (const c of [0xa8502e, 0xa4553a, 0xa5523a, 0xa04a38]) t.set(c, w);
    for (const c of [0x8a3e24, 0x7e3a2a]) t.set(c, wd);
    t.set(0x6a3424, m); t.set(0x5e2c1a, P0.basalt);
  }
  return t;
}
const TINTS = [0, 1, 2, 3, 4, 5].map(tintFor);
/** La table de recoloration des Mahina à un âge (0 à 5) */
export const civTint = (age: number): ReadonlyMap<number, number> => TINTS[Math.max(0, Math.min(5, age))];

/**
 * La recoloration que pose `getModel` (relecture de la vague 8) : la table, plus les **nuances** de ses couleurs. Un modèle
 * commun assombrit ou varie souvent sa brique, son ardoise ou sa tuile (`dark(C.brick, 0.8)`, une teinte par brique) : ces
 * nuances échappaient à la table et laissaient la brique rouge et l'ardoise européennes chez les Mahina. Une couleur de même
 * teinte et de même saturation qu'une couleur de la table (les gris exceptés, trop proches de tout) prend sa remplaçante, à
 * sa propre clarté. Chaque réponse est gardée
 */
class Recolor {
  private memo = new Map<number, number | undefined>();
  private keys: { h: number; s: number; l: number; to: THREE.Color }[] = [];
  constructor(private t: ReadonlyMap<number, number>) {
    for (const [from, to] of t) {
      const hsl = new THREE.Color(from).getHSL({ h: 0, s: 0, l: 0 });
      if (hsl.s >= 0.15) this.keys.push({ ...hsl, to: new THREE.Color(to) });
    }
  }
  get(c: number): number | undefined {
    const exact = this.t.get(c);
    if (exact !== undefined) return exact;
    if (this.memo.has(c)) return this.memo.get(c);
    const hsl = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 });
    let best: (typeof this.keys)[number] | null = null, bd = Infinity;
    if (hsl.s >= 0.15) for (const k of this.keys) {
      const dh = Math.min(Math.abs(hsl.h - k.h), 1 - Math.abs(hsl.h - k.h)), ds = Math.abs(hsl.s - k.s), r = hsl.l / k.l;
      if (dh > 0.022 || ds > 0.14 || r < 0.55 || r > 1.2) continue;
      const d = dh * 4 + ds + Math.abs(1 - r) * 0.5;
      if (d < bd) { bd = d; best = k; }
    }
    let out: number | undefined;
    if (best) {
      const to = best.to.getHSL({ h: 0, s: 0, l: 0 });
      out = new THREE.Color().setHSL(to.h, to.s, Math.min(0.97, to.l * (hsl.l / best.l))).getHex();
    }
    this.memo.set(c, out);
    return out;
  }
}
const RECOLORS = TINTS.map((t) => new Recolor(t));
/** Une recoloration faite d'une table et des nuances de ses couleurs (voir `Recolor`) : celle des Septi, `models/septi.ts` */
export const recolorOf = (t: ReadonlyMap<number, number>): { get(c: number): number | undefined } => new Recolor(t);
/** La recoloration des Mahina à un âge : la table et les nuances de ses couleurs (voir `Recolor`) */
export const civRecolor = (age: number): { get(c: number): number | undefined } => RECOLORS[Math.max(0, Math.min(5, age))];

// ---------- L'aiguillage des modèles propres ----------

/** Chaque vague a son fichier `mahina/vagueN.ts` qui exporte `draw` : ils sont tous chargés ici, sans liste à tenir */
type Draw = (F: Fr, kind: KindId, age: number, o: ModelOpts, size: number) => boolean;
const WAVES = Object.entries(import.meta.glob<{ draw: Draw }>('./mahina/vague*.ts', { eager: true }))
  .sort(([a], [b]) => a.localeCompare(b, 'fr', { numeric: true }))
  .map(([, m]) => m.draw);

/**
 * Dessine le modèle propre des Mahina pour cette sorte et cet âge ; faux s'il n'existe pas (le modèle européen recoloré le
 * remplace, une place restée en 2 × 2 par exemple). Les paires dessinées sont déclarées dans `src/civ-mahina/vagueN.ts`. Un
 * bâtiment refait à la norme de détail (`mahina/maquette/`) passe avant celui des vagues, avec le kit des modèles façon maquette
 */
export function mahinaModel(p: Parts, kind: KindId, age: number, o: ModelOpts, size: number, kit: MahinaKit, near: ModelKit): boolean {
  setKit(kit);
  const neat = mahinaMaquette(kind, age, size);
  if (neat) { neat(p, near, o.v % 3, o); return true; }
  const F = new Fr(p);
  return WAVES.some((d) => d(F, kind, age, o, size));
}
