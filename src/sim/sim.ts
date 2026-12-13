import { tr } from '../i18n';
import { PATROL_JOBS } from './stationPatrols';
import { ailing, grief, unburied, buryAll } from './mishaps';
import { Coverage, computeCoverage, patrolsOf } from './coverage';
import { World, N } from '../world/world';
import { WISH_JOY, WISH_JOY_MAX } from './wishes';
import { showJoy } from './shows';
import { AGES, BUILD_CATS, KINDS, KindId, lineOf, reqLine, DECOR, DECOR_JOY_MAX } from '../build/catalog';
import { mandatoriesFor, needBonus, MISSIONS, VICTORY, breedHorses } from './missions';
import { DIFF_TEXT, Difficulty, rulesOf } from './difficulty';
import { priceIn, canPay, YIELD, ageFresh } from './economy';
import { MAKER, Shortage, shortages, shortText } from './ledger';
import { goldNeed, goldSince, tradeOpen } from './trade';
import { archipelagoOn, canExpand } from '../world/expand';
import { CHOICE_LABEL, CROSSROADS_AGE, crossroadsMet, hellWay, worldWay } from './crossroads';
import { chapterItem, isChapterLabel, stepNow } from './saga';
import { pirateTale } from './tale';
import { stepTitle as sagaStepTitle } from './diploRoad';
import { SEEDS_PERK, SEEDS_FIELDS } from './isleMissions';
import { guardReach, perkFood, perkJoy } from './legacy';
import { researchFields, researchHealth, researchHousing } from './research';
import { DAMAGED_K } from './calamity';
import { powered, powerJoy } from './power';
import { allServed, isStation, railNet, railStation, railWant, spaceRail, freightBonus, RAIL_REACH } from './freight';

export interface Need { cap: number; demand: number; ok: boolean }

export type NeedId = 'housing' | 'food' | 'water' | 'jobs' | 'joy' | 'health';

/**
 * Détail d'un besoin pour sa fiche : chaque source (bâtiments d'une même sorte, champs, jardins, forêts, maisons au bord de
 * l'eau, effets d'expédition) avec son nombre et son apport ; le bâtiment qui le comble le mieux et ce qu'il apporte
 */
export interface NeedDetail extends Need { rows: { label: string; n: number; v: number }[]; kind: KindId; per: number }

/** Parts entières d'un besoin : ce qui est fourni s'arrondit en dessous, ce qui est demandé au-dessus (aux erreurs d'arrondi près) */
const down = (v: number) => Math.max(0, Math.floor(v + 1e-9)), up = (v: number) => Math.ceil(v - 1e-9);

/**
 * Les forêts où l'on se promène : seules comptent les cases boisées à `FOREST_REACH` cases au plus d'un logis, et leur
 * bien-être est plafonné. Toute la carte comptait : 7 000 cases boisées donnaient 585 de bien-être dès la première minute,
 * la fiche disait « Comblé : 703,4 pour 4,7 » et le besoin ne manquait jamais (testeur débutant, 26 nov. 2026)
 */
export const FOREST_REACH = 4, FOREST_JOY = 0.08, FOREST_JOY_MAX = 2;
export const forestJoy = (cells: number) => Math.min(FOREST_JOY_MAX, cells * FOREST_JOY);
export function forestsNearHomes(w: World): number {
  const n = w.n, seen = new Uint8Array(n * n);
  let count = 0;
  for (const b of w.buildings.values()) {
    if (!(KINDS[b.kind].housing?.[b.age] ?? 0)) continue;
    const s = KINDS[b.kind].size;
    for (let z = Math.max(0, b.z - FOREST_REACH); z <= Math.min(n - 1, b.z + s - 1 + FOREST_REACH); z++)
      for (let x = Math.max(0, b.x - FOREST_REACH); x <= Math.min(n - 1, b.x + s - 1 + FOREST_REACH); x++) {
        const i = z * n + x;
        if (seen[i]) continue;
        seen[i] = 1;
        if (w.veg[i] === 1) count++;
      }
  }
  return count;
}

export interface AgeProgress {
  next: number;
  ratio: number;
  /** chaque condition ; `kind` : le bâtiment demandé (nommé comme dans la barre de construction) */
  items: AgeItem[];
}

/** Une condition d'âge ; `kind` : le bâtiment demandé (nommé comme dans la barre de construction) */
export interface AgeItem {
  label: string; have: number; need: number; kind?: KindId;
  /** titre de l'expédition demandée (le libellé la nomme) */ mission?: string;
  /** son identifiant (le clic y mène : le titre traduit ne la retrouvait pas en anglais) */ missionId?: string;
}

/** Où mène un clic sur une condition d'âge : un bâtiment à prendre en main, une expédition, ou une fiche */
export type AgeGo = { kind: KindId } | { mission: string } | { req: 'ore' | 'brick' | 'gold' | 'pop' | 'choice' | 'conflict' | 'rail' };

/** Le geste d'une condition d'âge, d'après ses champs (plus d'après son libellé affiché, qui change avec la langue) */
export function ageGo(i: AgeItem): AgeGo {
  if (i.kind) return { kind: i.kind };
  if (i.missionId) return { mission: i.missionId };
  const l = i.label;
  return { req: l === CHOICE_LABEL ? 'choice' : isChapterLabel(l) ? 'conflict' : l === GOLD_LABEL ? 'gold' : l === 'minerai' ? 'ore' : l.startsWith('briques') ? 'brick' : l === RAIL_FIRST || l === RAIL_LINKED ? 'rail' : 'pop' };
}

/**
 * La clé stable d'une condition d'âge, pour la mesure d'audience (`audience.ts`, champ `x`) : le genre du bâtiment
 * (« house »), `exp:` et l'identifiant de l'expédition (« exp:mammoth »), sinon `pop`, `ore`, `brick`, `gold`, `choice`,
 * `conflict`, `rail` (une première ligne) et `railLinked` (deux gares reliées). Jamais un texte traduit
 */
export function ageKey(i: AgeItem): string {
  if (i.kind) return i.kind;
  if (i.missionId) return `exp:${i.missionId}`;
  if (i.label === RAIL_LINKED) return 'railLinked';
  const g = ageGo(i);
  return 'req' in g ? g.req : 'pop';
}

/** Les deux conditions du chemin de fer, en fin d'âge industriel (leur libellé commence par « chemin de fer ») */
export const RAIL_FIRST = 'chemin de fer : une première ligne', RAIL_LINKED = 'chemin de fer : deux gares reliées';
/** La condition d'or (archipel accepté) : son libellé dans la liste des conditions d'âge */
export const GOLD_LABEL = 'or (comptoir des voisins)';

/**
 * Bâtiments que demande l'âge `n`, par genre : en Facile, autant qu'il en faut au village ; en Normal, ce qu'il en faut
 * de plus que n'en demandaient déjà les âges d'avant (un genre qu'ils demandaient déjà autant n'est plus demandé)
 */
export function reqKindsOf(n: number, d: Difficulty, late = false, modern = true): Partial<Record<KindId, number>> {
  // (`late` : ceux de la fin de l'âge, après ses expéditions ; sans `modern`, pas d'étapes de l'époque moderne)
  const req = late ? (n === FUTURE_AGE && !modern ? {} : AGES[n].reqLate ?? {}) : AGES[n].reqKinds;
  if (!rulesOf(d).newOnly) return req;
  const out: Partial<Record<KindId, number>> = {};
  for (const [k, c] of Object.entries(req) as [KindId, number][]) {
    const before = usedBefore(k, n);
    if (c > before) out[k] = c - before;
  }
  return out;
}

/** L'âge futuriste : ses étapes de fin d'époque moderne (`reqLate` : aéroport, circuit automobile, centrale électrique) */
export const FUTURE_AGE = 5;
/**
 * Une sauvegarde d'avant les étapes de l'époque moderne (`modernSteps` null) : déjà à l'époque moderne ou au-delà, elle
 * en est dispensée (elle ne doit pas se retrouver retenue) ; plus tôt, elle les aura comme une partie neuve
 */
export const modernStepsFor = (saved: boolean | null, age: number) => saved ?? age < FUTURE_AGE - 1;

/** Combien de bâtiments de ce genre les âges d'avant `n` ont déjà demandés (ceux-là ne comptent plus, en Normal) */
export function usedBefore(k: KindId, n: number): number {
  return Math.max(0, ...AGES.slice(0, n).map((a) => Math.max(a.reqKinds[k] ?? 0, a.reqLate?.[k] ?? 0)));
}

/** Simulation légère : besoins par présence, population, passage d'âge */
export class Sim {
  pop = 0;
  age = 0;
  housing: Need = { cap: 0, demand: 0, ok: true };
  food: Need = { cap: 0, demand: 0, ok: true };
  water: Need = { cap: 0, demand: 0, ok: true };
  jobs: Need = { cap: 0, demand: 0, ok: true };
  joy: Need = { cap: 0, demand: 0, ok: true };
  health: Need = { cap: 0, demand: 0, ok: true };
  message = '';
  /** le bâtiment dont parle le message (un clic sur le message le prend en main), s'il y en a un */
  messageKind: KindId | null = null;
  /** le conseil renvoie au menu Expéditions (un clic dessus l'ouvre) */
  messageExp = false;
  /** le conseil propose de tracer une ligne de chemin de fer depuis cette gare (un clic dessus commence le tracé) */
  messageRail: number | null = null;
  /** le conseil mène au comptoir des voisins (un clic dessus ouvre la fiche de l'or) */
  messageGold = false;
  /** le conseil mène au grand choix de la fin de l'Antiquité (un clic dessus rouvre sa carte) */
  messageChoice = false;
  /** le conseil parle du conflit des deux îles à régler : un clic rouvre la carte de la diplomatie */
  messageConflict = false;
  /** le conseil signale un besoin non comblé (manger, boire, travail, rencontre, santé) : il reste visible aides coupées */
  messageNeed = false;
  counts: Record<string, number> = {};
  /** Humidité des sols (0 sécheresse … 1 bien arrosés) : la pluie l'entretient, l'été la fait chuter ; elle règle la récolte des champs */
  moisture = 0.7;
  /** pluie (0 … 1) et saison courantes, données par le jeu */
  rain = 0;
  season = 0;
  private baseFood = 0;
  private fieldFood = 0;
  private baseWater = 0;
  private baseJobs = 0;
  private baseJoy = 0;
  private baseHealth = 0;
  private grow = 0;
  /** secondes de jeu pendant lesquelles le village se remet d'un manque (en Normal, il grandit alors plus lentement) */
  recovering = 0;
  /** habitants partis pendant la disette en cours (défi) */
  fled = 0;
  /** nouvelles à afficher (habitants partis faute de logement) : `Game` les vide à chaque image */
  news: string[] = [];
  /** d'où vient chaque besoin : apports des bâtiments par sorte (et des maisons au bord de l'eau), puis la terre cultivée */
  private src: Record<NeedId, Map<string, { n: number; v: number }>> = { housing: new Map(), food: new Map(), water: new Map(), jobs: new Map(), joy: new Map(), health: new Map() };
  /** couverture des pompiers et de la police (indicateur et petit bonus de bien-être), refaite à chaque recalcul */
  coverage: Coverage = computeCoverage([]);
  private land = { fields: 0, fertile: 0, forests: 0 };
  private lastVersion = '';
  private recalcTimer = 0;
  onAgeUp: ((age: number) => void) | null = null;
  /**
   * Dernier mot avant un passage d'âge réussi (`advance`) : faux le retient (la bataille de l'archipel en cours, ou
   * l'avertissement du traité des deux îles, dit une fois ; voir `diplomacy.ts › ageGate`)
   */
  beforeAdvance: ((next: number) => boolean) | null = null;

  constructor(private world: World) {}

  recalc() {
    const w = this.world;
    let H = 0, F = 0, W = 0, J = 0, Jy = 0, He = 0, deco = 0;
    const counts: Record<string, number> = {}, on = powered(w);
    for (const m of Object.values(this.src)) m.clear();
    const add = (need: NeedId, key: string, v: number) => {
      if (v <= 0) return;
      const s = this.src[need].get(key) ?? { n: 0, v: 0 };
      s.n++; s.v += v;
      this.src[need].set(key, s);
    };
    for (const b of w.buildings.values()) {
      const k = KINDS[b.kind];
      const a = b.age;
      // un bâtiment abîmé par une catastrophe ne donne que la moitié pendant ses réparations
      const dk = w.damaged.has(b.id) ? DAMAGED_K : 1, v = (need: NeedId) => (k[need]?.[a] ?? 0) * dk;
      counts[b.kind] = (counts[b.kind] ?? 0) + 1;
      const decor = DECOR.includes(b.kind);
      // les savoir-faire des expéditions (`legacy.ts`) : chalutiers et îles de culture nourrissent davantage, la station météo
      // du sommet amène du monde aux clubs alpins, les épices aux tavernes
      const fk = perkFood(w, b.kind), alp = (k.joy?.[a] ?? 0) > 0 ? perkJoy(w, b.kind) * dk : 0;
      // (chaque patrouille d'un poste de police ou d'une caserne emploie un habitant de plus)
      const pj = patrolsOf(b) * PATROL_JOBS;
      // les recherches de l'école et du laboratoire (`research.ts`) : des maisons qui logent plus, des soins meilleurs
      const rh = v('housing') > 0 ? researchHousing(w, b.kind) * dk : 0, hk = researchHealth(w, b.kind);
      const give = (need: NeedId) => v(need) * (need === 'food' ? fk : need === 'health' ? hk : 1) + (need === 'joy' ? alp : 0) + (need === 'jobs' ? pj : 0) + (need === 'housing' ? rh : 0);
      for (const need of ['housing', 'food', 'water', 'jobs', 'joy', 'health'] as NeedId[]) if (!decor) add(need, b.kind, give(need));
      if (decor) { const s = this.src.joy.get('decor') ?? { n: 0, v: 0 }; s.n++; this.src.joy.set('decor', s); }
      if (b.kind === 'house' && w.nearWater(b.x, b.z, 3)) add('water', 'riverside', v('housing'));
      H += give('housing');
      F += give('food');
      W += v('water');
      J += v('jobs');
      J += pj;
      // (les décorations comptent à part, plafonnées ensemble : DECOR_JOY_MAX)
      if (DECOR.includes(b.kind)) deco += v('joy');
      else Jy += give('joy');
      // une maison raccordée au courant d'une centrale : un peu de bien-être en plus
      const wj = powerJoy(b, on);
      if (wj) { Jy += wj; add('joy', 'power', wj); }
      He += give('health');
      if (b.kind === 'house' && w.nearWater(b.x, b.z, 3)) W += v('housing');
    }
    let fields = 0, fertile = 0;
    for (let i = 0; i < w.veg.length; i++) {
      const v = w.veg[i];
      // (un champ sous l'eau d'une crue ne donne rien)
      if (v === 2) { if (w.flooded[i]) continue; fields++; if (w.ash[i]) fertile++; }
    }
    const forests = forestsNearHomes(w);
    // les cases pavées : un habillage du sol, compté comme une décoration (le nombre affiché sur la carte du rayon, le bien-être)
    let paved = 0;
    for (let i = 0; i < w.paving.length; i++) if (w.paving[i]) paved++;
    if (paved) {
      counts.paving = paved;
      deco += paved * (KINDS.paving.joy?.[0] ?? 0);
      const s = this.src.joy.get('decor') ?? { n: 0, v: 0 }; s.n += paved; this.src.joy.set('decor', s);
    }
    this.land = { fields, fertile, forests };
    // les champs semés sur les cendres d'une coulée donnent double récolte
    this.baseFood = F;
    this.fieldFood = (fields + fertile) * 3;
    // un emploi pour deux champs (des emplois entiers, comme les autres)
    J += Math.floor(fields / 2);
    Jy += forestJoy(forests);
    Jy += Math.min(DECOR_JOY_MAX, deco);
    { const s = this.src.joy.get('decor'); if (s) s.v = Math.min(DECOR_JOY_MAX, deco); }
    this.coverage = computeCoverage(w.buildings.values(), guardReach(w));
    Jy += this.coverage.joy;
    this.counts = counts;
    this.housing.cap = H;
    this.food.cap = F;
    this.baseWater = W;
    this.baseJobs = J;
    this.baseJoy = Jy;
    this.water.cap = W;
    this.jobs.cap = J;
    this.joy.cap = Jy;
    this.baseHealth = He;
    this.health.cap = Math.max(0, He - ailing(this.world));
  }

  private evaluate() {
    const p = this.pop, e = this.world.exp;
    // nourriture, eau, emplois et soins se comptent en parts entières, pour les habitants entiers (ceux qu'on affiche) : ce
    // que fournit le village est arrondi en dessous, ce qu'il demande au-dessus. Jauge, manque et nombre d'affamés, de
    // chômeurs ou de malades disent ainsi la même chose (sinon : « 170 / 170, il manque 0.0 » et un habitant qui a faim)
    const n = Math.floor(p);
    // les expéditions ajoutent (ou retirent pour un temps) de quoi satisfaire les besoins
    this.food.cap = down(this.baseFood + this.fieldsFood + needBonus(e, 'food'));
    this.water.cap = down(this.baseWater + needBonus(e, 'water'));
    this.jobs.cap = down(this.baseJobs + needBonus(e, 'jobs'));
    // (et les envies d'habitants comblées : un petit plus, plafonné)
    // (plus la joie d'un spectacle, moins le deuil d'un défunt sans cimetière où reposer, un temps)
    this.joy.cap = Math.max(0, this.baseJoy + needBonus(e, 'joy') + Math.min(WISH_JOY_MAX, this.world.wishesMet * WISH_JOY) + showJoy(this.world.shows, e.clock) - grief(this.world));
    // (les malades restés sans soins pèsent sur les soins un temps, voir `sim/mishaps.ts` ; la fête du temple en ajoute un temps)
    // (et les défunts restés sans sépulture, faute de cimetière)
    this.health.cap = Math.max(0, this.baseHealth - ailing(this.world) - unburied(this.world) + showJoy(this.world.shows, e.clock, 'health'));
    this.housing.demand = p;
    this.food.demand = up((n + 1) * rulesOf(this.world.difficulty).foodK);
    this.water.demand = n + 1;
    this.jobs.demand = n >= 6 ? up(n * 0.5) : 0;
    this.joy.demand = p >= 6 ? p * 0.3 : 0;
    // un village de plus de quinze habitants a besoin de soins
    this.health.demand = n >= 15 ? up(n * 0.2) : 0;
    this.housing.ok = this.housing.cap > p;
    this.food.ok = this.food.cap >= this.food.demand;
    this.water.ok = this.water.cap >= this.water.demand;
    this.jobs.ok = this.jobs.cap >= this.jobs.demand;
    this.joy.ok = this.joy.cap >= this.joy.demand;
    this.health.ok = this.health.cap >= this.health.demand;
  }

  /** Le détail d'un besoin pour sa fiche : ce qui le fournit (du plus gros apport au plus petit) et le bâtiment qui le comble */
  needDetail(k: NeedId): NeedDetail {
    const e = this.world.exp, L = this.land;
    const rows = [...this.src[k]].map(([key, s]) => ({ label: key === 'riverside' ? tr('Maisons au bord de l’eau') : key === 'power' ? tr('Maisons raccordées au courant') : key === 'decor' ? tr('Décorations (au plus {n} ensemble)', { n: DECOR_JOY_MAX }) : this.nameOf(key as KindId), n: s.n, v: s.v }));
    if (k === 'food' && L.fields) rows.push({ label: tr(L.fertile ? 'Champs (récolte double sur les cendres)' : 'Champs (selon la pluie)'), n: L.fields, v: this.fieldsFood });
    if (k === 'jobs' && L.fields >= 2) rows.push({ label: tr('Champs'), n: L.fields, v: Math.floor(L.fields / 2) });
    if (k === 'joy' && this.coverage.joy > 0) rows.push({ label: tr('Sécurité (pompiers et police)'), n: this.coverage.both, v: this.coverage.joy });
    if (k === 'joy') { const n = showJoy(this.world.shows, this.world.exp.clock); if (n) rows.push({ label: tr('Fêtes et spectacles (en cours)'), n: 0, v: n }); }
    if (k === 'joy' && this.world.wishesMet) rows.push({ label: tr('Envies d’habitants comblées'), n: this.world.wishesMet, v: Math.min(WISH_JOY_MAX, this.world.wishesMet * WISH_JOY) });
    if (k === 'joy' && L.forests) rows.push({ label: tr('Forêts près des maisons (au plus {n})', { n: FOREST_JOY_MAX }), n: L.forests, v: forestJoy(L.forests) });
    if (k === 'health') { const a = ailing(this.world); if (a) rows.push({ label: tr('Malades restés sans soins'), n: 0, v: -a }); }
    if (k === 'health') { const u = unburied(this.world); if (u) rows.push({ label: tr('Défunts sans sépulture (aucun cimetière)'), n: this.world.unburied, v: -u }); }
    if (k === 'health') { const n = showJoy(this.world.shows, this.world.exp.clock, 'health'); if (n) rows.push({ label: tr('Fête au temple (en cours)'), n: 0, v: n }); }
    if (k === 'joy') { const g = grief(this.world); if (g) rows.push({ label: tr('Défunts sans sépulture (aucun cimetière)'), n: this.world.unburied, v: -g }); }
    if (k === 'food' || k === 'water' || k === 'jobs' || k === 'joy') { const b = needBonus(e, k); if (b) rows.push({ label: tr(b > 0 ? 'Expéditions (effets en cours)' : 'Expéditions (malus en cours)'), n: 0, v: b }); }
    rows.sort((a, b) => b.v - a.v);
    const kind = ({ housing: 'house', food: 'farm', water: 'well', jobs: 'workshop', joy: 'gather', health: 'health' } as Record<NeedId, KindId>)[k];
    const d = KINDS[kind], per = d[k]?.[Math.max(this.age, d.minAge)] ?? 0;
    return { ...this[k], rows, kind, per };
  }

  /** Rendement des champs selon l'humidité des sols : 55 % en pleine sécheresse, 110 % après la pluie */
  get yieldK() { return 0.55 + 0.55 * this.moisture; }

  /** Récolte des champs, en parts entières (selon la pluie ; le blé des collines l'enrichit) */
  private get fieldsFood() { return down(this.fieldFood * this.yieldK * (this.world.exp.perks.includes('seeds') ? 1.3 : 1) * (this.world.exp.perks.includes(SEEDS_PERK) ? SEEDS_FIELDS : 1) * researchFields(this.world)); }

  get drought() { return this.moisture < 0.25 && this.fieldFood > 0; }

  /**
   * Pourquoi le village grandit, ou non (fiche des habitants, fiche d'un habitant) : les besoins qui manquent, dans l'ordre
   * (`missing`, sans le logement), le village plein (`full`), l'avancée vers le prochain habitant (`progress`, 0 … 1) et la
   * convalescence qui ralentit les arrivées (`slow`)
   */
  growth(): { full: boolean; missing: NeedId[]; progress: number; slow: boolean } {
    const missing = this.world.sandbox ? [] : (['food', 'water', 'jobs', 'health', 'joy'] as NeedId[]).filter((k) => !this[k].ok);
    return { full: !this.housing.ok, missing, progress: Math.min(1, Math.max(0, this.grow)), slow: this.recovering > 0 && rulesOf(this.world.difficulty).recoverK < 1 };
  }

  get canGrow() {
    // au bac à sable, seules les places comptent : aucun besoin ne freine le village
    if (this.world.sandbox) return this.housing.ok;
    return this.housing.ok && this.food.ok && this.water.ok && this.jobs.ok && this.joy.ok && this.health.ok;
  }

  /** Nom du bâtiment tel que le montre la barre de construction à l'âge du village (« Séchoir à grains » pour la ferme préhistorique) */
  nameOf(k: KindId) {
    const d = KINDS[k];
    return d.names[Math.max(this.age, d.minAge)];
  }

  /** Un habitant de moins (un malade resté sans soins qui ne s'en est pas remis) ; faux si le village est trop petit pour ça */
  loseOne(min: number) {
    if (this.pop < min) return false;
    this.pop -= 1;
    this.evaluate();
    return true;
  }

  /** Combien le village en a, en comptant ceux qui s'en sont améliorés (une gare devenue gare centrale reste une gare) */
  built(k: KindId) { return lineOf(k).reduce((n, x) => n + (this.counts[x] ?? 0), 0); }

  /** Où le trouver : l'onglet Bâtir et son rayon */
  whereOf(k: KindId) {
    return tr('Bâtir › {cat}', { cat: BUILD_CATS.find((c) => c.id === KINDS[k].cat)!.label });
  }

  ageProgress(): AgeProgress | null {
    const n = this.age + 1;
    // au bac à sable, rien ne conditionne l'âge : on le choisit (voir `setAge`)
    if (n >= AGES.length || this.world.sandbox) return null;
    const req = AGES[n], w = this.world;
    const items: AgeProgress['items'] = [{ label: 'Habitants', have: Math.floor(this.pop), need: req.reqPop }];
    // en Normal, passé la préhistoire, les bâtiments d'avant qui ont servi aux âges passés (changés d'office en leur version du
    // nouvel âge) ne font pas avancer vers le suivant ; ceux bâtis en avance, avant que le jeu ne les demande, comptent déjà
    const fresh = rulesOf(w.difficulty).newOnly && this.age > 0;
    const kinds = (late: boolean) => {
      for (const [k, c] of Object.entries(reqKindsOf(n, w.difficulty, late, w.modernSteps !== false)) as [KindId, number][]) {
        const line = lineOf(k), sum = (r: Record<string, number>) => line.reduce((n, x) => n + (r[x] ?? 0), 0);
        const used = fresh ? Math.min(sum(w.ageBase), usedBefore(k, n)) : 0;
        const have = Math.max(0, sum(this.counts) - used);
        items.push({ label: fresh ? DIFF_TEXT.more(this.nameOf(k)) : this.nameOf(k), have, need: c, kind: k });
      }
    };
    kinds(false);
    if (req.reqOre) items.push({ label: 'minerai', have: this.world.unlimited ? req.reqOre : Math.floor(this.world.ore), need: req.reqOre });
    // les briques de la briqueterie (en réserve : on peut en dépenser pour bâtir, il faudra alors en recuire)
    if (req.reqBrick) items.push({ label: 'briques (briqueterie)', have: w.unlimited ? req.reqBrick : Math.floor(w.brick), need: req.reqBrick });
    // l'or des voisins, seulement si l'archipel est accepté (et pas pour le passage qui suit de près une acceptation tardive)
    const gold = goldNeed(n, archipelagoOn(w), goldSince(w));
    if (gold) items.push({ label: GOLD_LABEL, have: w.unlimited ? gold : Math.floor(w.gold), need: gold });
    // les expéditions obligatoires de l'âge en cours (le mammouth à la Préhistoire ; une partie déjà plus loin n'en demande plus)
    for (const m of mandatoriesFor(this.age)) items.push({ label: `expédition « ${m.title} »`, mission: m.title, missionId: m.id, have: this.world.exp.done.includes(m.id) ? 1 : 0, need: 1 });
    // (l'île du portail, l'invasion et les Enfers sont facultatifs : rien d'eux ne conditionne le passage d'âge)
    // le grand choix (les Enfers, le monde, ou ni l'un ni l'autre) : obligatoire pour passer au Médiéval ; sa carte s'ouvre
    // quand le reste est rempli (« Ni l'un ni l'autre » compte), voir `sim/crossroads.ts`
    if (n === CROSSROADS_AGE) {
      // (la simulation ne connaît pas le choix PvE : un portail ouvert compte une fois que `Game.stepCrossroads` a marqué
      // `crossroads` pour un portail affronté ou refermé ; ouvert sans choix, il tombe dans le grand choix)
      const met = crossroadsMet(w, hellWay(w, 'ask'), worldWay(w, canExpand({ n: N, gen: w.gen })));
      items.push({ label: CHOICE_LABEL, have: met ? 1 : 0, need: 1 });
    }
    // l'archipel : le chapitre du conflit des deux îles de l'âge en cours (le Médiéval, l'Industriel, le Moderne), voir `sim/saga.ts`
    const conflict = chapterItem(w, n, { count: (k) => this.counts[k] ?? 0 });
    if (conflict) items.push(conflict);
    // la fin de l'âge : la raffinerie (ouverte par l'expédition « L'or noir ») et ses puits, puis le chemin de fer
    kinds(true);
    if (req.reqRail) {
      const r = railNet(w);
      items.push({ label: RAIL_FIRST, have: r.lines, need: 1 }, { label: RAIL_LINKED, have: r.linked, need: 2 });
    }
    let sum = 0;
    for (const it of items) sum += Math.min(1, it.have / it.need);
    return { next: n, ratio: sum / items.length, items };
  }

  /**
   * Le conseil du moment. Chaque bâtiment y est nommé comme dans la barre de construction à l'âge du village, avec son
   * rayon (« Séchoir à grains » (Bâtir › Production), pas « une ferme ») ; `messageKind` dit lequel, pour le prendre en main
   */
  /**
   * Les matières qui bloquent l'âge suivant (voir `shortages` de `ledger.ts`), la plus longue à réunir d'abord : recalculées
   * avec le conseil ; la barre des stocks les marque, leur fiche dit quoi bâtir
   */
  shortages: Shortage[] = [];

  private computeMessage() {
    const w = this.world;
    const p = this.pop;
    const say = (k: KindId) => tr('« {name} » ({where})', { name: this.nameOf(k), where: this.whereOf(k) });
    const quote = (k: KindId) => tr('« {name} »', { name: this.nameOf(k) });
    const about = (k: KindId, text: string) => { this.messageKind = k; return text; };
    // un besoin non comblé : seul conseil qui reste affiché quand le joueur a coupé les aides
    const need = (k: KindId, text: string) => { this.messageNeed = true; return about(k, text); };
    // le titre d'une expédition, dans la langue du jeu
    const title = (id: string) => tr(MISSIONS.find((x) => x.id === id)?.title ?? id);
    // le bâtiment conseillé coûte du bois ou de la pierre que le village n'a pas, et rien n'en produit : on dit d'abord
    // comment en avoir (sinon le joueur attend une ressource qui ne vient jamais)
    const build = (k: KindId, text: string) => {
      const c = priceIn(w, k, this.age);
      for (const [r, prod] of [['stone', 'quarry'], ['wood', 'lumber'], ['brick', 'brickworks']] as const) {
        if (!c || w.unlimited || w[r] >= (c[r] ?? 0) || this.producing(r)) continue;
        const what = { stone: tr('de la pierre'), wood: tr('du bois'), brick: tr('des briques') }[r], where = { stone: tr('près des rochers (Paysage › Nature › Rochers) ou dans la montagne'), wood: tr('en lisière ou dans une forêt'), brick: tr('elle se pose où l’on veut et cuit ses briques toute seule') }[r];
        return about(prod, tr('Il manque {what} pour {name} : {prod}, {where}.', { what, name: quote(k), prod: say(prod), where }));
      }
      // une matière de construction qu'il faudra des jours à réunir pour l'âge suivant : on dit que c'est elle le goulot, et ce
      // que coûte un producteur de plus (Karim, testeur v6 : « rien ne m'a dit que le bois était le goulot »)
      const sh = this.shortages.find((x) => x.res !== 'ore' && MAKER[x.res] !== k);
      return about(k, sh ? `${text} ${shortText(w, this.age, sh)}` : text);
    };
    this.shortages = shortages(w, this.age, this.ageProgress()?.items ?? null);
    this.messageKind = null; this.messageExp = false; this.messageRail = null; this.messageGold = false; this.messageChoice = false; this.messageConflict = false; this.messageNeed = false;
    // au bac à sable, aucun conseil : on bâtit comme on veut
    if (w.sandbox) return tr('Bac à sable : tout est ouvert et gratuit, bâtissez comme vous voulez.');
    // le premier bâtiment est la place du village (feu de camp, agora, marché, parc… selon l'âge) : le cœur où l'on fête les retours
    if (w.buildings.size === 0) return about('gather', tr('Pour commencer, posez {name} au centre : c’est la place du village.', { name: quote('gather') }));
    // plus assez de bois ou de pierre pour une hutte, et rien qui en produise : le bûcheron ou le pierrier, offert en Normal,
    // avant tout le reste (le conseil demandait un séchoir ou une hutte impossibles à payer, et la partie restait bloquée sans le
    // dire : testeurs du 27 nov. 2026)
    const hut = priceIn(w, 'house', this.age);
    if (hut && !canPay(w, hut)) for (const [r, prod] of [['wood', 'lumber'], ['stone', 'quarry']] as const) {
      if (w[r] >= hut[r] || priceIn(w, prod, this.age)) continue;
      return about(prod, r === 'wood'
        ? tr('Plus assez de bois : {prod} est offert. Posez-le en lisière ou dans une forêt, il en coupera chaque jour.', { prod: say(prod) })
        : tr('Plus assez de pierre : {prod} est offert. Posez-le près des rochers ou dans la montagne, il en taillera chaque jour.', { prod: say(prod) }));
    }
    if (!this.counts.house) return about('house', tr('Autour de la place, le centre du village : {house}, {farm} et {well}.', { house: quote('house'), farm: quote('farm'), well: quote('well') }));
    if (!this.food.ok && this.fled >= 1) return need('farm', DIFF_TEXT.famine(say('farm')));
    if (!this.food.ok) return need('farm', this.drought ? tr('Sécheresse : les champs donnent moins, mais {farm} ou {pier} de plus aiderait.', { farm: say('farm'), pier: quote('pier') }) : tr('Il manque de quoi manger : {farm} ou un champ.', { farm: say('farm') }));
    if (!this.water.ok) return need('well', tr('Il manque de l’eau : {k}.', { k: say('well') }));
    // à la Préhistoire, dans les premières minutes, les premiers bâtiments qui travaillent pour le village : le bûcheron (bois), puis le pierrier (pierre) ; le séchoir à grains nourrit déjà
    const young = this.age === 0 && p < 8;
    if (young && !this.producing('wood')) return about('lumber', this.counts.farm ? tr('Un bûcheron : le premier bâtiment qui travaille pour vous. {lumber}.', { lumber: say('lumber') }) : tr('Un bûcheron et un séchoir : les premiers bâtiments qui travaillent pour vous. {lumber}, puis {farm}.', { lumber: say('lumber'), farm: say('farm') }));
    if (young && !this.producing('stone')) return about('quarry', tr('Il vous faut aussi de la pierre pour les grands bâtiments : {k}.', { k: say('quarry') }));
    if (!this.jobs.ok) return need('workshop', tr('Les habitants cherchent du travail : {k}.', { k: say('workshop') }));
    if (!this.joy.ok) return need('gather', tr('Les habitants aimeraient un lieu de rencontre : {k}, une arène ou un lieu de culte.', { k: say('gather') }));
    if (!this.health.ok) return need('health', tr('Les habitants tombent malades : il faut {k}.', { k: say('health') }));
    if (this.recovering > 0 && this.housing.ok) return DIFF_TEXT.recovering;
    // le village plein ne grandit plus : il lui faut des places ; c'est une étape, pas un manque
    const full = !this.housing.ok, per = KINDS.house.housing?.[this.age] ?? 0;
    const room = (need?: number) => build('house', need
      // l'âge suivant attend des habitants : on dit que la place manque, et quoi bâtir
      ? tr('Bâtissez {k} : le village manque de place pour grandir ({pop}/{need} habitants pour l’âge suivant).', { k: say('house'), pop: Math.floor(p), need })
      : tr('Village plein ({pop}/{cap} places) : {k} de plus, +{per} places, pour qu’il grandisse.', { pop: Math.floor(p), cap: this.housing.cap, k: say('house'), per }));
    // les automobiles à l'arrêt, faute de carburant : on dit d'où il vient
    if (this.counts.carworks && !w.unlimited && w.fuel <= 0) {
      const lack = !this.counts.refinery ? 'refinery' : !this.counts.oilwell ? 'oilwell' : null;
      return lack ? build(lack, lack === 'refinery' ? tr('Les voitures restent au garage, faute de carburant : {k} le tire du pétrole brut des puits.', { k: say('refinery') }) : tr('Les voitures restent au garage, faute de carburant : {k}, sur les taches sombres où le brut suinte, alimentera la raffinerie.', { k: say('oilwell') }))
        : tr('Les voitures restent au garage, faute de carburant : la raffinerie en refait avec le brut des puits.');
    }
    const ap = this.ageProgress();
    if (ap) {
      if (p < AGES[ap.next].reqPop) return full ? room(AGES[ap.next].reqPop) : this.railTip() ?? tr('Le village grandit… ({pop}/{need} habitants pour l’âge suivant)', { pop: Math.floor(p), need: AGES[ap.next].reqPop });
      const miss = ap.items.find((i) => i.have < i.need);
      if (!miss) return tr('Tout est prêt pour l’âge suivant ({age}) : passez-y quand vous voulez.', { age: AGES[ap.next].name });
      if (miss.label === CHOICE_LABEL) { this.messageChoice = true; return tr('Pour l’âge suivant : faites le grand choix, les Enfers, le monde, ou ni l’un ni l’autre (cliquez ici).'); }
      if (isChapterLabel(miss.label)) {
        this.messageConflict = true;
        if (!w.diplo.path) return tr('Pour l’âge suivant : choisissez la paix ou la guerre dans le conflit des deux îles (cliquez ici).');
        const now = stepNow(w, this.age, { count: (k) => this.counts[k] ?? 0 });
        if (pirateTale()) return now ? tr('Pour l’âge suivant : le chapitre de la guerre contre les Écumeurs, étape « {step} » (cliquez ici).', { step: sagaStepTitle(now.id, w.diplo) }) : tr('Pour l’âge suivant : le chapitre de la guerre contre les Écumeurs (cliquez ici).');
        return now ? tr('Pour l’âge suivant : le chapitre du conflit des deux îles, étape « {step} » (cliquez ici).', { step: sagaStepTitle(now.id, w.diplo) }) : tr('Pour l’âge suivant : le chapitre du conflit des deux îles (cliquez ici).');
      }
      if (miss?.mission) {
        // toutes celles qui restent à réussir (la Préhistoire en demande deux)
        const left = ap.items.filter((i) => i.mission && i.have < i.need).map((i) => tr('« {name} »', { name: tr(i.mission!) }));
        this.messageExp = true;
        return left.length > 1 ? tr('Pour l’âge suivant : réussissez les expéditions {list} et {last} (menu Expéditions).', { list: left.slice(0, -1).join(', '), last: left[left.length - 1] }) : tr('Pour l’âge suivant : réussissez l’expédition {name} (menu Expéditions).', { name: left[0] });
      }
      if (miss?.kind) {
        const n = miss.need - miss.have, m = KINDS[miss.kind].reqMission;
        // un bâtiment qu'une expédition doit d'abord débloquer : c'est elle qu'on conseille
        if (m && !w.exp.done.includes(m)) { this.messageExp = true; return tr('Pour l’âge suivant : il faut {k}, que débloque l’expédition « {title} » (menu Expéditions).', { k: say(miss.kind), title: title(m) }); }
        const why = miss.kind === 'watchtower' || miss.kind === 'barracks' ? tr(', sur l’île du portail (elle se sécurise ainsi)') : miss.kind === 'refinery' ? tr(' : elle tirera le carburant du pétrole brut des puits') : miss.kind === 'oilwell' ? tr(', sur un gisement (les taches sombres où le brut suinte) : la raffinerie en raffine le brut') : '';
        return build(miss.kind, n > 1 ? tr('Pour l’âge suivant : il manque {n} × {k}{why}.', { n, k: say(miss.kind), why }) : tr('Pour l’âge suivant : il manque {k}{why}.', { k: say(miss.kind), why }));
      }
      if (miss.label.startsWith('chemin de fer')) return this.railAgeTip(say, build, miss.label === RAIL_FIRST);
      if (miss.label === GOLD_LABEL) {
        // sans comptoir, pas d'or : c'est lui qu'on conseille de bâtir, chez l'allié
        if (!this.tradeOpen && w.diplo.ally) return build('tradepost', tr('Pour l’âge suivant : il faut {n} or : bâtissez {k} sur l’île de votre allié, on y vend nos matériaux contre de l’or.', { n: miss.need - miss.have, k: say('tradepost') }));
        this.messageGold = true;
        return tr('Pour l’âge suivant : il faut encore {n} or : vendez du bois, de la pierre ou du minerai au comptoir des voisins (cliquez ici).', { n: miss.need - miss.have });
      }
      if (miss.label.startsWith('briques')) return this.counts.brickworks ? tr('Pour l’âge suivant : il faut encore {n} briques (la briqueterie en cuit chaque jour).', { n: miss.need - miss.have }) : about('brickworks', tr('Pour l’âge suivant : il faut {n} briques : {k}.', { n: miss.need, k: say('brickworks') }));
      if (miss) {
        // le minerai vient des mines, creusées dans la montagne (la mine se débloque par une expédition)
        const n = miss.need - miss.have, m = KINDS.mine.reqMission;
        if (m && !w.exp.done.includes(m)) { this.messageExp = true; return tr('Pour l’âge suivant : il faut encore {n} minerai : l’expédition « {title} » débloque la mine (menu Expéditions).', { n, title: title(m) }); }
        return this.counts.mine ? tr('Pour l’âge suivant : il faut encore {n} minerai (la mine en extrait chaque jour, et une autre mine irait plus vite).', { n }) : build('mine', tr('Pour l’âge suivant : il faut encore {n} minerai : bâtissez {k}.', { n, k: say('mine') }));
      }
    }
    if (full) return room();
    // au dernier âge, la conquête de l'espace : le cosmodrome, puis chaque expédition spatiale à son tour
    if (!ap) {
      if (w.exp.done.includes(VICTORY)) return tr('Le village a essaimé dans les étoiles : ses colons vivent sur une autre planète.');
      const next = MISSIONS.find((m) => m.age === this.age && m.requires && !w.exp.done.includes(m.id));
      const need = next?.requires?.kinds?.find((k) => !reqLine(k, next.requires!.kinds!).some((x) => this.counts[x]));
      if (need) return build(need, tr('Pour « {title} » : il faut {k}.', { title: tr(next!.title), k: say(need) }));
      if (next) return tr('Prochaine étape vers les étoiles : l’expédition « {title} » (menu Expéditions).', { title: tr(next.title) }) + (this.counts.spaceport && !spaceRail(w) ? ' ' + tr('Astuce : une gare desservie par un train de voyageurs, à {n} cases au plus du cosmodrome, y amènerait les équipes (plus sûr, plus rapide).', { n: RAIL_REACH }) : '');
    }
    const tip = this.railTip();
    if (tip) return tip;
    // la sécheresse ne cache plus ce qu'il reste à bâtir : on n'en parle que quand il n'y a rien d'autre à dire
    if (this.drought) return tr('Sécheresse : il n’a pas plu depuis longtemps, les champs donnent moins.');
    return tr('Le village est paisible et prospère.');
  }

  /**
   * Le conseil du rail, quand le village a des ateliers ou des carrières qu'aucune gare de marchandises ne sert : une gare à
   * côté, une ligne de marchandises (null : rien à dire, ou pas encore l'âge des gares)
   */
  private railTip(): string | null {
    const w = this.world;
    if (this.age < 3) return null;
    // l'ordre du chemin de fer : la briqueterie (les briques), puis la gare centrale, puis les petites gares
    if (!this.built('brickworks')) { this.messageKind = 'brickworks'; return tr('Pour le chemin de fer : bâtissez d’abord « {name} » ({where}), il faudra des briques pour la gare centrale.', { name: this.nameOf('brickworks'), where: this.whereOf('brickworks') }); }
    if (!this.built('terminal')) { this.messageKind = 'terminal'; return tr('Pour le chemin de fer : bâtissez « {name} » ({where}), la grande gare d’où partiront les lignes. Les petites gares viendront ensuite.', { name: this.nameOf('terminal'), where: this.whereOf('terminal') }); }
    const st = allServed(w), prod = [...w.buildings.values()].filter((b) => railWant(b.kind) === 'freight');
    if (!prod.length || prod.some((b) => railStation(w, b, st))) return null;
    this.messageKind = 'station';
    const names = [...new Set(prod.map((b) => this.nameOf(b.kind).toLowerCase()))].slice(0, 3).join(', ');
    return tr('Astuce : posez « {name} » ({where}) à {n} cases au plus d’un bâtiment qui produit ({names}) et reliez-la à une autre gare par un train de marchandises : il produira {pct} % de plus.', { name: this.nameOf('station'), where: this.whereOf('station'), n: RAIL_REACH, names, pct: Math.round(freightBonus(this.world) * 100) });
  }

  /**
   * La prochaine étape du chemin de fer, dans l'ordre des conseils du rail : la briqueterie (les briques), la gare centrale,
   * une petite gare (il en faut deux à relier) ; puis tracer une ligne depuis une gare (`stop`, la gare centrale d'abord)
   */
  railNext(): { kind: KindId } | { stop: number } {
    const st = [...this.world.buildings.values()].filter(isStation).sort((a, b) => a.id - b.id);
    if (st.length < 2) return { kind: !this.built('brickworks') ? 'brickworks' : !this.built('terminal') ? 'terminal' : 'station' };
    return { stop: (st.find((b) => b.kind === 'terminal') ?? st[0]).id };
  }

  /** Le conseil d'âge du chemin de fer (`first` : aucune ligne encore ; sinon, il reste à relier deux gares) */
  private railAgeTip(say: (k: KindId) => string, build: (k: KindId, text: string) => string, first: boolean) {
    const nx = this.railNext(), goal = first ? tr('votre premier chemin de fer') : tr('deux gares reliées par le rail');
    if ('kind' in nx) {
      const k = nx.kind;
      const step = k === 'brickworks' ? tr('bâtissez d’abord {k}, il faudra des briques pour les gares', { k: say(k) })
        : k === 'terminal' ? tr('bâtissez {k}, la grande gare d’où partiront les lignes', { k: say(k) }) : tr('il faut une autre gare à relier : {k}', { k: say(k) });
      return build(k, tr('Pour l’âge suivant, {goal} : {step}.', { goal, step }));
    }
    this.messageRail = nx.stop;
    const b = this.world.buildings.get(nx.stop)!, name = this.nameOf(b.kind);
    return tr('Pour l’âge suivant, {goal} : tracez une ligne de « {name} » à une autre gare (cliquez ici).', { goal, name });
  }

  /** Un bâtiment du village produit-il cette ressource ? */
  private producing(r: 'wood' | 'stone' | 'brick') {
    for (const b of this.world.buildings.values()) if (YIELD[b.kind]?.[r]?.[b.age]) return true;
    return false;
  }

  /** L'échange avec l'allié est-il ouvert ? (un comptoir bâti chez lui, ou une ancienne partie qui n'en a pas encore) */
  get tradeOpen() { return tradeOpen(this.world, archipelagoOn(this.world), this.counts.tradepost ?? 0); }

  update(dt: number, realDt: number) {
    this.recalcTimer -= realDt;
    // (le délai d'une pose regrettée tout de suite s'écoule en temps de jeu : rien ne passe en pause)
    ageFresh(this.world, dt);
    // une ancienne partie à l'archipel échangeait sans comptoir : le premier qu'elle bâtit prend le relais
    if (this.world.trade.legacy && (this.counts.tradepost ?? 0) > 0) this.world.trade.legacy = false;
    // (un bâtiment qui change d'âge change ses capacités sans toucher au plan : `ageVersion`)
    const v = `${this.world.version}|${this.world.ageVersion}|${this.world.powerVersion}`;
    if (v !== this.lastVersion && this.recalcTimer <= 0) {
      this.lastVersion = v;
      this.recalcTimer = 0.25;
      this.recalc();
    }
    // les fondateurs : la place du village posée dans un village sans maison ni habitant accueille tout de suite quatre habitants
    if (this.pop === 0 && (this.age === 0 || this.world.sandbox) && (this.counts.gather ?? 0) > 0 && !(this.counts.house ?? 0)) { this.pop = 4; this.evaluate(); }
    // bac à sable : dès l'Antiquité, le portail s'ouvre sans l'expédition ; la carte du choix (affronter les démons ou refermer
    // le portail) arrive alors d'elle-même (`Game.stepWar`)
    if (this.world.sandbox && this.age >= 1 && this.world.portal && !this.world.portalWoken) this.world.portalWoken = true;
    if (this.pop > this.housing.cap) {
      // des maisons démolies (ou perdues) : ceux qui n'ont plus de toit s'en vont, et on le dit
      const gone = Math.floor(this.pop) - Math.floor(Math.max(this.housing.cap, 0));
      this.pop = Math.max(this.housing.cap, 0);
      if (gone > 0) this.news.push(gone > 1 ? tr('🏚️ Faute de logement, {n} habitants ont quitté le village.', { n: gone }) : tr('🏚️ Faute de logement, un habitant a quitté le village.'));
    }
    // horloge des expéditions : les effets passagers s'éteignent
    const e = this.world.exp;
    e.clock += dt;
    // les écuries élèvent des chevaux (un poulain par place libre, environ tous les deux jours)
    if (breedHorses(this.world, dt)) this.world.version++;
    if (e.temp.length && e.temp.some((t) => t.until <= e.clock)) e.temp = e.temp.filter((t) => t.until > e.clock);
    const ills = this.world.ills;
    if (ills.length && ills.some((i) => i.until <= e.clock)) this.world.ills = ills.filter((i) => i.until > e.clock);
    // un cimetière bâti : les défunts sans sépulture y reposent enfin
    if (this.world.unburied > 0 && (this.counts.cemetery ?? 0) > 0) { const m = buryAll(this.world); if (m) this.news.push(m); }
    // la pluie humidifie les sols ; ils sèchent vite l'été, lentement au printemps et en automne, pas l'hiver
    if (dt > 0) {
      if (this.rain > 0.3) this.moisture = Math.min(1, this.moisture + dt * 0.05 * this.rain);
      else this.moisture = Math.max(0, this.moisture - dt * [0.0015, 0.004, 0.0015, 0][this.season]);
    }
    this.evaluate();
    const r = rulesOf(this.world.difficulty);
    if (dt > 0) this.hardship(dt);
    if (dt > 0 && this.canGrow) {
      this.grow += dt * 0.55 * r.growK * (this.recovering > 0 ? r.recoverK : 1);
      while (this.grow >= 1) {
        this.grow -= 1;
        // jusqu'à la dernière place : une population entamée par une disette (6,9 pour 7 places) se complète, sinon elle
        // restait bloquée sous le plafond, le logement à 100 % et le village censé « grandir »
        this.pop = Math.min(this.pop + 1, this.housing.cap);
        this.evaluate();
        if (!this.canGrow) break;
      }
    }
    // le passage d'âge n'est plus forcé : c'est le joueur qui le décide (bouton « Passer à l'ère suivante »)
    this.message = this.computeMessage();
  }

  /**
   * Les rigueurs de la difficulté : en Normal, la disette fait partir des habitants (d'autant plus que le manque est grand),
   * et tout besoin non comblé laisse le village affaibli un moment ; en Facile ou au bac à sable, rien de tout cela
   */
  private hardship(dt: number) {
    const r = rulesOf(this.world.difficulty);
    if (r.famine > 0 && !this.food.ok && this.pop > 0) {
      const lack = 1 - this.food.cap / this.food.demand, gone = Math.min(this.pop, dt * r.famine * lack * this.pop);
      this.pop -= gone;
      this.fled += gone;
      this.evaluate();
    } else if (this.food.ok) this.fled = 0;
    const unmet = !(this.food.ok && this.water.ok && this.jobs.ok && this.joy.ok && this.health.ok);
    this.recovering = r.recoverT > 0 && unmet ? r.recoverT : Math.max(0, this.recovering - dt);
  }

  /**
   * Bac à sable : change d'âge à volonté (vers l'avant ou l'arrière), sans condition ; true si l'âge a changé. Les bâtiments
   * suivent, dans un sens comme dans l'autre, sans descendre sous l'âge où leur sorte apparaît (`targetAge`, buildings.ts)
   */
  setAge(n: number) {
    if (!this.world.sandbox) return false;
    n = Math.max(0, Math.min(AGES.length - 1, Math.round(n)));
    if (n === this.age) return false;
    this.age = n;
    this.recalc(); this.evaluate();
    this.world.ageBase = { ...this.counts };
    this.onAgeUp?.(this.age);
    this.message = this.computeMessage();
    return true;
  }

  /** Tout est réuni pour l'âge suivant : le bouton « Passer à l'ère suivante » s'allume */
  get ready() { const ap = this.ageProgress(); return !!ap && ap.items.every((i) => i.have >= i.need); }

  /** Passe à l'âge suivant, si tout est réuni ; true si c'est fait */
  advance() {
    // le compte des bâtiments à jour : c'est lui qu'on retient pour l'âge d'après
    this.recalc(); this.evaluate();
    const ap = this.ageProgress();
    if (!ap || !ap.items.every((i) => i.have >= i.need)) return false;
    if (this.beforeAdvance && !this.beforeAdvance(ap.next)) return false;
    this.age = ap.next;
    this.world.ageBase = { ...this.counts };
    this.onAgeUp?.(this.age);
    this.message = this.computeMessage();
    return true;
  }
}
