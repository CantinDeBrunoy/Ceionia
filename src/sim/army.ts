import { currentCiv } from '../civ';
import type { UnitStats } from './hell';
import { GEAR_BY, GearId, Stock } from './gear';
import { tr, localize } from '../i18n';

/**
 * L'armée du joueur : la garnison de l'île du portail. Des habitants du village s'enrôlent à la caserne (sur l'île) : chacun
 * prend en réserve les pièces d'équipement de sa troupe (lance du soldat, puis fusil dès l'âge industriel ; arc de l'archer, épée et armure du chevalier, que le
 * village fabrique ; lance et cheval de l'écurie pour le cavalier), traverse le bras de mer en galère et rejoint la garnison au bout de sa durée de recrutement. Un soldat
 * abattu n'est pas perdu : il est ramené blessé à la caserne et s'y soigne. Renvoyé au village, il rapporte son équipement (et son cheval).
 * Simulation pure (le combat est dans `hell.ts`, l'île dans `isleBattle.ts`)
 */

export type TroopKind = 'soldier' | 'archer' | 'knight' | 'cavalry';

/**
 * Une troupe garde son identité mais change de visage avec l'âge du village : nom, icône, équipement requis et caractéristiques
 * (l'archer devient tirailleur au fusil, le chevalier hallebardier, le cavalier char). `from` : premier âge de cette forme
 */
export interface TroopForm {
  from: number;
  name: string;
  plural: string;
  icon: string;
  gear: GearId[];
  mount?: boolean;
  /** multiplicateurs sur les caractéristiques de base (vie, dégâts, portée, cadence : `cooldown`, vitesse, taille), et bonus aux grandes créatures */
  adj?: Partial<Record<'hp' | 'dmg' | 'range' | 'cooldown' | 'speed' | 'radius', number>> & { big?: number };
  desc: string;
}

export interface TroopDef {
  kind: TroopKind;
  name: string;
  plural: string;
  icon: string;
  /** âge à partir duquel on la recrute */
  age: number;
  /** pièces d'équipement prises en réserve, une de chaque */
  gear: GearId[];
  /** monte un cheval de l'écurie du village (il y manque tant que la recrue est dans l'armée ; rendu au renvoi) */
  mount?: boolean;
  /** durée du recrutement (secondes de jeu : l'enrôlement, la traversée en galère) */
  time: number;
  /** caractéristiques à son premier âge (elles montent un peu à chaque âge) */
  base: UnitStats;
  desc: string;
  /** les formes successives selon l'âge (en plus de la troupe d'origine) ; absent : la troupe ne change pas */
  forms?: TroopForm[];
}

export const TROOPS: Record<TroopKind, TroopDef> = {
  soldier: {
    kind: 'soldier', name: 'Soldat', plural: 'Soldats', icon: '🛡️', age: 1, gear: ['spear'], time: 10,
    base: { hp: 110, dmg: 11, range: 0.6, speed: 2, cooldown: 1.1, sight: 6, radius: 0.28 },
    desc: 'Lance et bouclier : il tient la ligne au corps à corps (à l’âge industriel, il troque la lance contre le fusil).',
    forms: [
      // (à l'âge industriel, le soldat n'est plus un lancier : il tire au fusil, à moyenne portée, un peu moins fort mais plus vite que le tirailleur)
      { from: 3, name: 'Fusilier', plural: 'Fusiliers', icon: '💂', gear: ['rifle'], adj: { hp: 1.05, dmg: 0.82, range: 6.5, cooldown: 0.8 }, desc: 'Habit et shako, fusil à l’épaule (à fabriquer à l’atelier) : il tire par salves à moyenne portée, moins loin que le tirailleur, et tient bon à bout portant. La poudre fait du bruit et de la fumée.' },
      { from: 4, name: 'Fantassin', plural: 'Fantassins', icon: '🪖', gear: ['rifle'], adj: { hp: 1.15, dmg: 0.9, range: 7, cooldown: 0.75 }, desc: 'Treillis, casque et fusil d’assaut (le fusil de l’atelier) : il tire en rafales à moyenne portée.' },
      { from: 5, name: 'Soldat à impulsions', plural: 'Soldats à impulsions', icon: '🦾', gear: ['rifle'], adj: { hp: 1.3, dmg: 0.88, range: 7.5, cooldown: 0.65, speed: 1.1 }, desc: 'Combinaison et fusil à impulsions (le fusil de l’atelier) : il tire vite, à moyenne portée.' },
    ],
  },
  archer: {
    kind: 'archer', name: 'Archer', plural: 'Archers', icon: '🏹', age: 1, gear: ['bow'], time: 13,
    base: { hp: 65, dmg: 8, range: 5.5, speed: 2, cooldown: 1.4, sight: 7, radius: 0.26 },
    desc: 'Tire de loin : à garder derrière les soldats.',
    forms: [
      { from: 3, name: 'Tirailleur', plural: 'Tirailleurs', icon: '🔫', gear: ['rifle'], adj: { dmg: 2.2, range: 1.45, cooldown: 1.7 }, desc: 'Un fusil à la place de l’arc (à fabriquer à l’atelier) : portée longue, coup dur, mais cadence lente. La poudre fait du bruit et de la fumée.' },
      { from: 4, name: 'Tireur d’élite', plural: 'Tireurs d’élite', icon: '🎯', gear: ['rifle'], adj: { hp: 1.1, dmg: 2.7, range: 1.7, cooldown: 1.45 }, desc: 'Fusil à lunette : très longue portée, chaque balle compte.' },
      { from: 5, name: 'Pilote de drones', plural: 'Pilotes de drones', icon: '🤖', gear: ['rifle'], adj: { hp: 1.2, dmg: 1.5, range: 1.9, cooldown: 0.5 }, desc: 'Combinaison à visière et deux drones de combat qui l’escortent (le fusil de la réserve devient son émetteur de pilotage) : portée immense, vie moyenne, dégâts modérés mais cadence rapide.' },
    ],
  },
  knight: {
    kind: 'knight', name: 'Chevalier', plural: 'Chevaliers', icon: '⚔️', age: 2, gear: ['sword', 'armor'], time: 20,
    base: { hp: 230, dmg: 20, range: 0.7, speed: 2.3, cooldown: 1.3, sight: 6, radius: 0.34 },
    desc: 'Épée et armure (à partir du Moyen Âge) : le plus solide de la garnison.',
    forms: [
      { from: 3, name: 'Hallebardier', plural: 'Hallebardiers', icon: '🪓', gear: ['sword', 'armor'], adj: { hp: 1.1, dmg: 1.15, speed: 0.95, big: 1.6 }, desc: 'Cuirasse et hallebarde (forgée à l’atelier) : lourd, son arme d’hast fend les grandes créatures.' },
      { from: 4, name: 'Bazooka', plural: 'Bazookas', icon: '🚀', gear: ['rifle', 'armor'], adj: { hp: 1.0, dmg: 3.2, range: 8, cooldown: 1.7, big: 1.5 }, desc: 'Lance-roquettes sur l’épaule (fusil et armure de l’atelier) : roquette lourde à moyenne portée, cadence lente, redoutable contre les grandes créatures.' },
      { from: 5, name: 'Exo-lanceur', plural: 'Exo-lanceurs', icon: '☄️', gear: ['rifle', 'armor'], adj: { hp: 1.2, dmg: 3.8, range: 10, cooldown: 1.5, big: 1.4 }, desc: 'Exo-armure et lanceur de missiles à tête chercheuse : portée longue, coup dévastateur.' },
    ],
  },
  cavalry: {
    kind: 'cavalry', name: 'Cavalier', plural: 'Cavaliers', icon: '🐎', age: 1, gear: ['spear'], mount: true, time: 17,
    base: { hp: 150, dmg: 16, range: 0.8, speed: 3.2, cooldown: 1.2, sight: 6, radius: 0.4 },
    desc: 'Un cheval de l’écurie et une lance : rapide, il charge et frappe fort au corps à corps, mais ne tient pas la ligne.',
    forms: [
      { from: 4, name: 'Char', plural: 'Chars', icon: '🚜', gear: ['rifle', 'armor'], adj: { hp: 1.6, dmg: 1.0, range: 5.5, cooldown: 1.5, speed: 0.95, radius: 1.15 }, desc: 'Plus de cheval : un blindé à chenilles (fusil et armure de l’atelier), canon à moyenne portée.' },
      { from: 5, name: 'Char antigrav', plural: 'Chars antigrav', icon: '🛸', gear: ['rifle', 'armor'], adj: { hp: 2.4, dmg: 1.5, range: 8, cooldown: 1.6, speed: 1.0, radius: 1.2 }, desc: 'Un char qui flotte sur un coussin d’énergie (fusil et armure de l’atelier) : bouclier énergétique, deux canons à plasma à longue portée.' },
    ],
  },
};
export const TROOP_KINDS = Object.keys(TROOPS) as TroopKind[];
export const isTroopKind = (k: unknown): k is TroopKind => typeof k === 'string' && k in TROOPS;

/** Gain par âge au-delà du premier âge de la troupe (vie et dégâts) */
const AGE_K = 0.12;

/** La forme d'une troupe à l'âge du village (par défaut, la troupe d'origine) */
/** Le picto du frondeur des Mahina (une pierre, dessinée dans `ui/pics.ts`) */
export const SLING = '🪨';
export function troopForm(kind: TroopKind, age: number): TroopForm {
  const d = TROOPS[kind];
  // (le frondeur des Mahina lance des pierres : une pierre, pas l'arc de l'archer)
  const icon = kind === 'archer' && currentCiv() === 'polynesiens' ? SLING : d.icon;
  let f: TroopForm = { from: d.age, name: d.name, plural: d.plural, icon, gear: d.gear, mount: d.mount, desc: d.desc };
  for (const x of d.forms ?? []) if (age >= x.from) f = x;
  return f;
}
/** Son nom à cet âge : « Tirailleur », « Cavalier » */
export const troopName = (kind: TroopKind, age: number) => troopForm(kind, age).name;
/** Son nom avec celui d'origine quand il a changé : « Tirailleur (ex-archer) » */
export function troopLabel(kind: TroopKind, age: number) {
  const f = troopForm(kind, age), d = TROOPS[kind];
  return f.name === d.name ? f.name : tr('{name} (ex-{old})', { name: f.name, old: d.name.toLowerCase() });
}
/** Le nom d'une pièce d'équipement, en minuscules, dans la langue du jeu : « lance » */
export const gearName = (g: GearId) => tr(GEAR_BY[g].name).toLowerCase();
/** Une liste d'éléments reliés par « et » : « lance et armure » */
export const andJoin = (l: readonly string[]) => l.join(tr(' et '));
/** Équipement demandé à cet âge (pièces, cheval) */
export function troopKit(kind: TroopKind, age: number): { gear: GearId[]; mount: boolean } {
  const f = troopForm(kind, age);
  return { gear: f.gear, mount: !!f.mount };
}

/**
 * Une pièce meilleure qui tient lieu de celle qu'on demande : l'épée d'obsidienne pour l'épée (le chevalier, le hallebardier).
 * La recrue la prend en priorité si la réserve en a
 */
export const BETTER: Partial<Record<GearId, GearId>> = { sword: 'obsidianSword' };
/** Ce que la recrue emporte vraiment de cette réserve : la pièce meilleure quand il y en a une */
export function kitFrom(gear: readonly GearId[], stock: Stock): GearId[] {
  return gear.map((g) => { const b = BETTER[g]; return b && (stock[b] ?? 0) >= 1 ? b : g; });
}
/** Les pièces qui manquent en réserve pour cet équipement (une pièce meilleure en tient lieu) */
export const kitMissing = (gear: readonly GearId[], stock: Stock) => gear.filter((g) => (stock[g] ?? 0) < 1 && !((BETTER[g] && (stock[BETTER[g]!] ?? 0) >= 1)));
/** Dégâts en plus d'une troupe armée d'obsidienne (l'épée d'obsidienne du chevalier : +25 %) */
export const OBSIDIAN_DMG = 1.25;
/** Les forces d'une troupe recrutée, son équipement compris (l'épée d'obsidienne frappe plus fort) */
export function troopStatsOf(t: { kind: TroopKind; gear?: GearId[] }, age: number): UnitStats {
  const st = troopStats(t.kind, age);
  return t.gear?.includes('obsidianSword') ? { ...st, dmg: Math.round(st.dmg * OBSIDIAN_DMG * 10) / 10 } : st;
}

/** Les pièces dont une troupe recrutable à cet âge a besoin (même « dépassées » pour les expéditions : la lance du cavalier) */
export function troopGearNeeded(age: number): Set<GearId> {
  const out = new Set<GearId>();
  for (const k of Object.keys(TROOPS) as TroopKind[]) if (age >= TROOPS[k].age) for (const g of troopKit(k, age).gear) out.add(g);
  return out;
}

/** Caractéristiques d'une troupe à l'âge du village (elles changent avec sa forme) */
export function troopStats(kind: TroopKind, age: number): UnitStats {
  const d = TROOPS[kind], k = 1 + AGE_K * Math.max(0, age - d.age), a = troopForm(kind, age).adj ?? {};
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const st: UnitStats = {
    ...d.base,
    hp: Math.round(d.base.hp * k * (a.hp ?? 1)), dmg: Math.round(d.base.dmg * k * (a.dmg ?? 1) * 10) / 10,
    range: r2(d.base.range * (a.range ?? 1)), cooldown: r2(d.base.cooldown * (a.cooldown ?? 1)),
    speed: r2(d.base.speed * (a.speed ?? 1)), radius: r2(d.base.radius * (a.radius ?? 1)),
  };
  if (a.big) st.big = a.big;
  return st;
}

/**
 * Recrues formées à la fois par caserne (les autres attendent leur tour). Demande de l'auteur (le recrutement était trop
 * long) : trois à la fois et des durées divisées par deux ; 25 troupes d'une caserne passent de 560 s de jeu à 93 s
 */
export const TRAIN_SLOTS = 3;
/** Soins d'un soldat abattu, ramené à la caserne (secondes de jeu) */
export const HEAL_TIME = 60;
/** Les blessures légères se referment d'elles-mêmes hors combat, sur l'île (points de vie par seconde) */
export const REGEN = 2;
/** Plus que ça de troupes en route ou recrutées à la fois, par caserne, selon l'âge */
export const troopCap = (barracks: number, age: number) => barracks * (4 + 2 * Math.max(1, age));
/** Le village garde ses bras : pas plus d'un habitant sur POP_SHARE dans la garnison */
export const POP_SHARE = 4;

/** Où se trouve une troupe : sur l'île du portail, dans les Enfers (expédition) */
export type TroopWhere = 'isle' | 'hell';

/** Un membre de la garnison */
export interface Troop {
  id: number;
  kind: TroopKind;
  /** vie (au dernier relevé), et vie pleine */
  hp: number;
  maxHp: number;
  where: TroopWhere;
  /** équipement pris à l'enrôlement (rendu au renvoi) : absent d'une ancienne sauvegarde (alors celui de la troupe d'origine) */
  gear?: GearId[];
  mount?: boolean;
  /** offerte à l'arrivée aux Enfers, en plus des quatre premières : elle ne prend pas de place à la caserne (absent : faux) */
  gift?: boolean;
  /** abattu : secondes de soins restantes à la caserne (0 : valide) */
  heal: number;
  /** position au dernier relevé (dans la carte de son lieu), pour la sauvegarde */
  x?: number;
  z?: number;
}

/** Une recrue en route : sorte, temps restant ; recrutée à la caserne avancée des Enfers, elle y arrive (`at`) */
export interface Recruit { kind: TroopKind; left: number; at?: TroopWhere; gear?: GearId[]; mount?: boolean }

export interface Army {
  troops: Troop[];
  queue: Recruit[];
  nextId: number;
}

export const newArmy = (): Army => ({ troops: [], queue: [], nextId: 1 });

/** Ce que l'on sait du village pour recruter */
export interface RecruitCtx {
  age: number; stock: Stock; barracks: number; pop: number; unlimited?: boolean;
  /** écuries du village, et chevaux qui s'y trouvent (ni en expédition, ni déjà montés) ; `ride` : prend (+1) ou rend (-1) un cheval */
  stables?: number; horses?: number; ride?: (d: number) => void;
}

/** Troupes recrutées et en route */
export const armySize = (a: Army) => a.troops.filter((t) => !t.gift).length + a.queue.length;
/** Plafond en vigueur : casernes et âge, et la part du village */
export const armyCap = (c: RecruitCtx) => Math.min(troopCap(c.barracks, c.age), Math.floor(c.pop / POP_SHARE));

/** Pourquoi l'on ne peut pas recruter cette troupe (null : on peut) */
export function recruitWhy(a: Army, kind: TroopKind, c: RecruitCtx): string | null {
  const d = TROOPS[kind], f = troopForm(kind, c.age);
  // (les troupes viennent à l'Antiquité, âge 1, ou au Moyen Âge, âge 2)
  if (c.age < d.age) return d.age >= 2 ? tr('{name} : à partir du Moyen Âge', { name: d.plural }) : tr('{name} : à partir de l’Antiquité', { name: d.plural });
  if (f.mount && !(c.stables ?? 0)) return tr('Il faut une écurie au village (la cavalerie monte les chevaux de l’écurie)');
  if (c.barracks <= 0) return tr('Il faut une caserne sur l’île du portail');
  if (armySize(a) >= troopCap(c.barracks, c.age)) return tr('Garnison au complet ({n} places : une autre caserne en ajouterait)', { n: troopCap(c.barracks, c.age) });
  if (armySize(a) >= Math.floor(c.pop / POP_SHARE)) return tr('Le village est trop petit pour une recrue de plus (un habitant sur {n} au plus)', { n: POP_SHARE });
  // (le cheval ne s'achète pas : même en ressources illimitées, il en faut un à l'écurie)
  if (f.mount && (c.horses ?? 0) < 1) return tr('Pas de cheval disponible à l’écurie (en élever, ou attendre le retour d’une expédition montée)');
  if (!c.unlimited) {
    const miss = kitMissing(f.gear, c.stock);
    if (miss.length) return tr('{name} : il faut {items} en réserve (à fabriquer, menu Expéditions › Équipement)', { name: f.name, items: andJoin(miss.map((g) => `1 ${gearName(g)}`)) });
  }
  return null;
}

/** Seul l'équipement manque pour recruter cette troupe (caserne, place et habitants sont là) */
export function onlyGearMissing(a: Army, kind: TroopKind, c: RecruitCtx) {
  return recruitWhy(a, kind, c) !== null && recruitWhy(a, kind, { ...c, unlimited: true }) === null;
}

/**
 * Les pièces à faire fabriquer pour recruter cette troupe : celles qui manquent, une fois comptées la réserve, les pièces déjà en
 * fabrication (`crafting`) et celles promises aux recrues qui attendent déjà leur équipement (`waiting`)
 */
export function gearToCraft(kind: TroopKind, stock: Stock, crafting: readonly GearId[], waiting: readonly TroopKind[] = [], age = 2): GearId[] {
  const out: GearId[] = [];
  for (const g of troopKit(kind, age).gear) {
    const need = 1 + waiting.filter((k) => troopKit(k, age).gear.includes(g)).length, b = BETTER[g];
    // (une pièce meilleure en réserve ou en fabrication en tient lieu)
    const have = (stock[g] ?? 0) + crafting.filter((x) => x === g).length + (b ? (stock[b] ?? 0) + crafting.filter((x) => x === b).length : 0);
    if (have < need) out.push(g);
  }
  return out;
}

/** Enrôle une recrue : son équipement quitte la réserve, elle se met en route. Renvoie la raison d'un refus, ou null */
export function recruit(a: Army, kind: TroopKind, c: RecruitCtx, at?: TroopWhere): string | null {
  const why = recruitWhy(a, kind, c);
  if (why) return why;
  const base = troopKit(kind, c.age), kit = { ...base, gear: c.unlimited ? base.gear : kitFrom(base.gear, c.stock) };
  if (!c.unlimited) { for (const g of kit.gear) c.stock[g]--; if (kit.mount) { c.ride?.(1); if (c.horses) c.horses--; } }
  // à la caserne avancée, pas de traversée : un peu plus vite (l'équipement pris est noté : on le rend tel quel)
  a.queue.push({ kind, left: at === 'hell' ? Math.round(TROOPS[kind].time * 0.75) : TROOPS[kind].time, ...(at === 'hell' ? { at } : {}), gear: [...kit.gear], ...(kit.mount ? { mount: true } : {}) });
  return null;
}

/** Annule une recrue en route : son équipement revient en réserve */
export function cancelRecruit(a: Army, i: number, stock: Stock, unlimited = false, ride?: (d: number) => void) {
  const r = a.queue[i];
  if (!r) return;
  a.queue.splice(i, 1);
  if (!unlimited) { for (const g of r.gear ?? TROOPS[r.kind].gear) stock[g]++; if (r.mount ?? TROOPS[r.kind].mount) ride?.(-1); }
}

/** Renvoie un soldat au village : il rapporte son équipement */
export function dismiss(a: Army, id: number, stock: Stock, unlimited = false, ride?: (d: number) => void) {
  const i = a.troops.findIndex((t) => t.id === id);
  if (i < 0) return null;
  const t = a.troops[i];
  a.troops.splice(i, 1);
  if (!unlimited) { for (const g of t.gear ?? TROOPS[t.kind].gear) stock[g]++; if (t.mount ?? TROOPS[t.kind].mount) ride?.(-1); }
  return t;
}

/**
 * Le temps passe pour l'armée (`dt` en secondes de jeu) : les recrues avancent (`TRAIN_SLOTS` à la fois par caserne ; sans
 * caserne, elles attendent), les blessés se soignent (`healK` : plus vite avec un lieu de soins). Renvoie les nouvelles troupes
 * (arrivées sur l'île) et celles qui sortent de soins
 */
export function stepArmy(a: Army, dt: number, barracks: number, age: number, healK = 1): { joined: Troop[]; healed: Troop[] } {
  const joined: Troop[] = [], healed: Troop[] = [];
  if (dt <= 0) return { joined, healed };
  for (let i = 0; i < Math.min(barracks * TRAIN_SLOTS, a.queue.length); i++) a.queue[i].left -= dt;
  while (a.queue.length && a.queue[0].left <= 0) {
    const r = a.queue.shift()!, st = troopStatsOf(r, age);
    const t: Troop = { id: a.nextId++, kind: r.kind, hp: st.hp, maxHp: st.hp, where: r.at ?? 'isle', heal: 0, ...(r.gear ? { gear: r.gear } : {}), ...(r.mount ? { mount: true } : {}) };
    a.troops.push(t);
    joined.push(t);
  }
  // une recrue plus loin dans la file a pu finir avant la première (plusieurs casernes)
  for (let i = a.queue.length - 1; i >= 0; i--) {
    if (a.queue[i].left > 0) continue;
    const r = a.queue.splice(i, 1)[0], st = troopStatsOf(r, age);
    const t: Troop = { id: a.nextId++, kind: r.kind, hp: st.hp, maxHp: st.hp, where: r.at ?? 'isle', heal: 0, ...(r.gear ? { gear: r.gear } : {}), ...(r.mount ? { mount: true } : {}) };
    a.troops.push(t);
    joined.push(t);
  }
  for (const t of a.troops) {
    if (t.heal <= 0) continue;
    t.heal -= dt * healK;
    // (il reste où on le soigne : à la caserne de l'île, ou à l'infirmerie de la base avancée)
    if (t.heal <= 0) { t.heal = 0; t.hp = t.maxHp; healed.push(t); }
  }
  return { joined, healed };
}

/**
 * Un soldat abattu : ramené blessé à la caserne de l'île (des Enfers aussi, par le portail), il s'y soigne ; ou soigné sur
 * place, à l'infirmerie de la base avancée (`where` : 'hell')
 */
export function wound(a: Army, id: number, healTime = HEAL_TIME, where: TroopWhere = 'isle') {
  const t = a.troops.find((x) => x.id === id);
  if (!t) return;
  t.hp = 0; t.heal = healTime; t.where = where;
  t.x = undefined; t.z = undefined;
}

/** Les troupes valides (ni blessées, ni en route) d'un lieu */
export const ready = (a: Army, where?: TroopWhere) => a.troops.filter((t) => t.heal <= 0 && (!where || t.where === where));

/** Une nouvelle passe sur les caractéristiques quand l'âge change : la vie pleine suit (les blessures restent en proportion) */
export function ageUp(a: Army, age: number) {
  for (const t of a.troops) {
    const m = troopStats(t.kind, age).hp;
    t.hp = t.maxHp > 0 ? Math.round((t.hp / t.maxHp) * m) : m;
    t.maxHp = m;
  }
}

/** Équipement relu d'une sauvegarde (ignoré s'il est abîmé : on retombe sur celui de la troupe d'origine) */
const gearField = (g: unknown): { gear?: GearId[] } => Array.isArray(g) && g.every((x) => typeof x === 'string' && x in GEAR_BY) ? { gear: g as GearId[] } : {};

/** Relit une armée sauvegardée (abîmée ou absente : une armée vide) */
export function readArmy(d: unknown): Army {
  const a = newArmy();
  if (!d || typeof d !== 'object') return a;
  const o = d as Record<string, unknown>;
  for (const r of Array.isArray(o.troops) ? o.troops : []) {
    if (!r || typeof r !== 'object' || !isTroopKind(r.kind)) continue;
    const id = Number.isInteger(r.id) && r.id > 0 ? r.id : a.nextId;
    const maxHp = Math.max(1, +r.maxHp || TROOPS[r.kind as TroopKind].base.hp);
    a.troops.push({
      id, kind: r.kind, maxHp, hp: Math.min(maxHp, Math.max(0, +r.hp || 0)), where: r.where === 'hell' ? 'hell' : 'isle', heal: Math.max(0, +r.heal || 0),
      ...gearField(r.gear), ...(r.mount === true ? { mount: true } : {}), ...(r.gift === true ? { gift: true } : {}),
      ...(Number.isFinite(r.x) && Number.isFinite(r.z) ? { x: +r.x, z: +r.z } : {}),
    });
    a.nextId = Math.max(a.nextId, id + 1);
  }
  for (const r of Array.isArray(o.queue) ? o.queue : []) if (r && isTroopKind(r.kind)) a.queue.push({ kind: r.kind, left: Math.max(0, +r.left || 0), ...(r.at === 'hell' ? { at: 'hell' as const } : {}), ...gearField(r.gear), ...(r.mount === true ? { mount: true } : {}) });
  if (Number.isInteger(o.nextId)) a.nextId = Math.max(a.nextId, o.nextId as number);
  return a;
}

// noms et descriptions des troupes : rendus dans la langue courante (dictionnaire src/i18n/en/army.ts)
for (const d of Object.values(TROOPS)) { localize(d, ['name', 'plural', 'desc']); for (const f of d.forms ?? []) localize(f, ['name', 'plural', 'desc']); }
