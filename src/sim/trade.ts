import { AGES, Building } from '../build/catalog';
import type { World } from '../world/world';

/**
 * L'or et le comptoir des voisins. L'or ne s'obtient que par l'échange avec le peuple allié (pas de mine d'or) : on lui vend
 * du bois, de la pierre, du minerai, des briques ou du carburant, ou on lui en achète. Il n'existe que dans une partie qui a
 * accepté d'explorer le monde (l'archipel) ; il sert alors à passer les âges (`reqGold`, en réserve).
 * Règles pures ici, sans interface ; la fiche « Les voisins » est dans `ui.ts`
 */

/** Ce qui s'échange au comptoir */
export type TradeRes = 'wood' | 'stone' | 'ore' | 'brick' | 'fuel';
export const TRADE_RES: TradeRes[] = ['wood', 'stone', 'ore', 'brick', 'fuel'];

/** Vendre : combien il en faut pour 1 or, au cours de départ */
export const SELL: Record<TradeRes, number> = { wood: 10, stone: 10, ore: 3, brick: 4, fuel: 2 };
/** Acheter : combien en donne 1 or (l'écart avec la vente fait que l'aller-retour ne rapporte rien) */
export const BUY: Record<TradeRes, number> = { wood: 6, stone: 6, ore: 2, brick: 2, fuel: 1 };

/** Saturation : chaque or vendu d'une ressource baisse son cours de 1 %, jusqu'à −40 % ; il remonte de 5 % par jour de jeu */
export const SAT_STEP = 0.01, SAT_MAX = 0.4, SAT_RECOVER = 0.05;

/**
 * L'archipel s'offre en entrant au Médiéval : qui l'accepte alors (ou avant, au bac à sable) doit réunir l'or dès le
 * passage à l'âge industriel. Qui accepte plus tard n'est pas bloqué au passage qui suit : la condition ne compte qu'à
 * partir de l'âge d'après (accepté à l'âge industriel : rien pour le Moderne, de l'or pour le Futuriste)
 */
export const GOLD_OFFER_AGE = 2;
/** Premier âge (à atteindre) dont l'or est demandé, selon l'âge du village quand l'archipel a été accepté */
export const firstGoldAge = (since: number) => (since <= GOLD_OFFER_AGE ? GOLD_OFFER_AGE + 1 : since + 2);

/**
 * État du comptoir, sauvegardé : saturation de chaque ressource (0 … `SAT_MAX`) ; `legacy` : une partie à l'archipel d'avant
 * le comptoir bâti, qui échange sans lui tant qu'elle n'en a pas (voir `tradeOpen`)
 */
export interface TradeState { sat: Partial<Record<TradeRes, number>>; legacy?: boolean; passive?: TradeRes }
export const newTradeState = (): TradeState => ({ sat: {} });
/** Version de l'état écrite dans la sauvegarde : 2 depuis le comptoir bâti (une sauvegarde sans elle est plus ancienne) */
export const TRADE_V = 2;

/**
 * Relit l'état d'une sauvegarde (absent dans une ancienne partie : rien de saturé). `arch` : la partie a l'archipel ; écrite
 * avant le comptoir bâti (sans `v`), elle garde l'échange sans comptoir (`legacy`), jusqu'à son premier comptoir
 */
export function readTradeState(d: unknown, arch = false): TradeState {
  const t = newTradeState(), o = (d ?? {}) as { sat?: Record<string, unknown>; v?: unknown; legacy?: unknown };
  for (const r of TRADE_RES) { const v = Number(o.sat?.[r]); if (v > 0) t.sat[r] = Math.min(SAT_MAX, v); }
  if (arch && (o.legacy === true || !(Number(o.v) >= TRADE_V))) t.legacy = true;
  // la livraison du comptoir (absente d'une partie d'avant elle : rien n'est choisi, rien n'arrive)
  const p = (o as { passive?: unknown }).passive;
  if (TRADE_RES.includes(p as TradeRes)) t.passive = p as TradeRes;
  return t;
}

/** Ce qu'on écrit dans la sauvegarde (toujours, pour sa version) */
export const saveTradeState = (t: TradeState) => ({ v: TRADE_V, sat: t.sat, ...(t.legacy ? { legacy: true } : {}), ...(t.passive ? { passive: t.passive } : {}) });

/**
 * La livraison du comptoir (idée de l'auteur, 27 nov. 2026) : sur la fiche du comptoir, on choisit une ressource, et le
 * peuple allié en livre chaque jour. La moitié de ce que donne le producteur de la même époque (bûcheron, carrière, mine,
 * briqueterie ; le carburant, un tiers de la raffinerie), selon l'âge du comptoir (il évolue avec le village) : un petit
 * producteur, pas plus. Pas d'or : il ne vient que de l'échange. Les briques à l'âge industriel, le carburant au moderne,
 * comme sur la fiche. Rien de choisi (une ancienne partie, ou un comptoir neuf) : rien n'arrive
 */
export const PASSIVE: Record<TradeRes, number[]> = {
  wood: [0, 0, 8, 11, 14, 17],
  stone: [0, 0, 7, 9, 12, 15],
  ore: [0, 0, 3, 5, 8, 10],
  brick: [0, 0, 0, 4, 6, 8],
  fuel: [0, 0, 0, 0, 3, 4],
};
/** Ce que livre par jour un comptoir de cet âge, pour cette ressource */
export const passiveOf = (r: TradeRes, age: number) => PASSIVE[r][Math.max(0, Math.min(PASSIVE[r].length - 1, age))] ?? 0;
/** Les ressources qu'on peut faire livrer à un comptoir de cet âge */
export const passiveChoices = (age: number) => TRADE_RES.filter((r) => passiveOf(r, age) > 0);

/**
 * Le comptoir qui reçoit la livraison : le premier bâti. Un seul livre, même avec deux comptoirs (une ancienne partie en avait
 * deux) : la livraison est celle du village, pas de chaque bâtiment
 */
export function passivePost(w: { buildings: Map<number, Building> }): Building | null {
  for (const b of w.buildings.values()) if (b.kind === 'tradepost') return b;
  return null;
}

/** Ce que ce bâtiment reçoit chaque jour du comptoir : la ressource choisie et sa quantité, ou rien */
export function passiveFlow(w: { buildings: Map<number, Building>; trade: TradeState }, b: Building): { res: TradeRes; n: number } | null {
  const r = w.trade.passive;
  if (!r || b.kind !== 'tradepost' || passivePost(w) !== b) return null;
  const n = passiveOf(r, b.age);
  return n > 0 ? { res: r, n } : null;
}

/**
 * L'échange est-il ouvert ? Avec l'archipel, il faut un comptoir bâti chez l'allié (`posts` : combien la partie en a) ; une
 * ancienne partie (`legacy`) échange sans lui tant qu'elle n'en a pas bâti
 */
export function tradeOpen(w: { trade: TradeState }, arch: boolean, posts: number) {
  return arch && (posts > 0 || !!w.trade.legacy);
}

/**
 * Âge du village quand l'archipel a été accepté (`World.exploredAt`, posé à l'agrandissement). Une partie qui a ses îles
 * sans cette date (une partie d'essai créée d'emblée sur l'archipel) compte comme acceptée dès le début
 */
export const goldSince = (w: Pick<World, 'exploredAt'>) => w.exploredAt ?? 0;

/** Avec la halle des échanges (la concession de la paix, `sim/concession.ts`) : les cours baissent moitié moins vite */
export const HALL_STEP = SAT_STEP / 2;
/** Combien de `r` il faut vendre pour 1 or, saturation comprise */
export const sellRate = (r: TradeRes, sat = 0) => SELL[r] / (1 - Math.min(SAT_MAX, sat));

/** Vendre `n` or de `r` : ce qu'il en coûte (chaque or vendu sature un peu plus le cours du suivant) et la saturation d'après */
export function sellQuote(r: TradeRes, sat: number, n: number, step = SAT_STEP) {
  let cost = 0, s = Math.min(SAT_MAX, Math.max(0, sat));
  for (let i = 0; i < n; i++) { cost += sellRate(r, s); s = Math.min(SAT_MAX, s + step); }
  return { cost, sat: s };
}

/** Acheter `n` or de `r` : ce qu'on en reçoit (l'achat ne change pas les cours) */
export const buyQuote = (r: TradeRes, n: number) => BUY[r] * n;

/** Le cours remonte avec le temps : `days` jours de jeu effacent `SAT_RECOVER` de saturation chacun */
export function recover(t: TradeState, days: number) {
  for (const r of TRADE_RES) {
    const v = t.sat[r];
    if (!v) continue;
    const s = v - days * SAT_RECOVER;
    if (s > 1e-9) t.sat[r] = s; else delete t.sat[r];
  }
}

/** Stocks échangeables : ceux du monde */
type Stocks = Pick<World, TradeRes | 'gold'> & { trade: TradeState };

/** Vend `n` or de `r` si le village en a assez ; true si c'est fait */
export function sell(w: Stocks, r: TradeRes, n = 1, step = SAT_STEP) {
  const q = sellQuote(r, w.trade.sat[r] ?? 0, n, step);
  if (n <= 0 || w[r] + 1e-9 < q.cost) return false;
  w[r] = Math.max(0, w[r] - q.cost);
  w.gold += n;
  w.trade.sat[r] = q.sat;
  return true;
}

/** Achète `r` pour `n` or si le village en a assez ; true si c'est fait */
export function buy(w: Stocks, r: TradeRes, n = 1) {
  if (n <= 0 || w.gold + 1e-9 < n) return false;
  w.gold = Math.max(0, w.gold - n);
  w[r] += buyQuote(r, n);
  return true;
}

/**
 * L'or demandé pour atteindre l'âge `next` : rien sans archipel, rien pour un âge qui suit de trop près une acceptation
 * tardive (`since` : l'âge du village à l'acceptation, `goldSince`), sinon `reqGold` de l'âge
 */
export function goldNeed(next: number, on: boolean, since: number) {
  const need = AGES[next]?.reqGold ?? 0;
  if (!on || !need) return 0;
  return next >= firstGoldAge(since) ? need : 0;
}
