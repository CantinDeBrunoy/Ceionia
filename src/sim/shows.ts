import { KINDS, sizeOf, type Building, type KindId } from '../build/catalog';
import { tr, localize } from '../i18n';

/**
 * Les gestes des bâtiments (« Lancer un match », « Organiser une course », « Tirer le feu d'artifice ») : un bouton sur la fiche, le village qui vient,
 * un spectacle sur le bâtiment, puis une récompense et un délai. Ici, les règles seules : lequel se lance où, quand on peut le
 * refaire, ce qu'il rapporte. La mise en scène est dans `src/shows.ts` et `src/render/shows/`
 */
export type ShowId = 'match' | 'race' | 'fireworks' | 'feast' | 'rite' | 'play' | 'tourney' | 'airshow' | 'grandprix' | 'parade';

/** Ce que comble la récompense d'un geste, pour un temps : le bien-être, ou les soins (la fête du temple) */
export type ShowNeed = 'joy' | 'health';

export interface ShowDef {
  id: ShowId;
  /** le bâtiment où il se tient */
  kind: KindId;
  /** son icône et le texte du bouton */
  icon: string;
  act: string;
  /** ce que dit la fiche pendant qu'il a lieu */
  running: string;
  /** délai avant de pouvoir le refaire, en jours de jeu (compté pour tout le village) */
  cooldown: number;
  /** bien-être pour un temps : part du bien-être du bâtiment à son âge, et pour combien de jours */
  joyK: number;
  joyDays: number;
  /** habitants qui viennent en spectateurs (au plus), parmi ceux qui sont libres */
  fans: number;
  /** nouveaux habitants attirés par la fête (s'il reste de la place) */
  newcomers: number;
  /** pas sous une forte pluie */
  dry: boolean;
  /**
   * les spectateurs regardent de dehors, autour du bâtiment (au lieu d'y entrer) : chacun sa place sur un arc devant la façade,
   * à `r` cases du bord (négatif : sur le bâtiment, au bord de la place), large de `arc` radians (2π : tout autour), et ce
   * qu'il y fait une fois arrivé (lever les bras, s'agenouiller)
   */
  watch?: { r: number; arc: number; act: 'cheer' | 'sit' };
  /** les spectateurs font la queue devant l'entrée, entrent un à un quand la scène l'annonce, et ressortent à la fin (le théâtre) */
  queue?: boolean;
  /** la vue de plus loin et plus rasante, sur le ciel au-dessus (le feu d'artifice) */
  sky?: boolean;
  /** le modèle du bâtiment perd ses personnages pendant le geste (les combattants de l'arène : la scène a les siens) */
  bare?: boolean;
  /** ce que comble la récompense (le bien-être, sauf mention) */
  need?: ShowNeed;
  /**
   * le spectacle sort dans les rues (la parade du cirque) : les spectateurs l'attendent au bord de son parcours, sur le pas
   * des portes, et le regardent passer
   */
  parade?: boolean;
  /** explication du bouton (info-bulle) */
  tip: string;
}

export const SHOWS: ShowDef[] = [
  {
    id: 'match', kind: 'football', icon: '⚽', act: 'Lancer un match', running: 'Match en cours', cooldown: 1, joyK: 1, joyDays: 2, fans: 12, newcomers: 2, dry: true,
    tip: 'Les supporters viennent des maisons, les deux équipes entrent sur la pelouse. Bien-être pour deux jours, plus fort si le village gagne. Une victoire attire de nouveaux habitants.',
  },
  {
    id: 'race', kind: 'stadium', icon: '🏃', act: 'Organiser une course', running: 'Course en cours', cooldown: 1, joyK: 0.8, joyDays: 1.5, fans: 10, newcomers: 0, dry: true,
    tip: 'Six coureurs sur la ligne, le coup de pistolet, le sprint, le podium. Bien-être pour un jour et demi, le double si le record du village tombe.',
  },
  {
    id: 'fireworks', kind: 'funfair', icon: '🎆', act: 'Tirer le feu d’artifice', running: 'Feu d’artifice en cours', cooldown: 3, joyK: 0.8, joyDays: 1, fans: 12, newcomers: 3, dry: false,
    watch: { r: 1.1, arc: 2.2, act: 'cheer' }, sky: true,
    tip: 'La foule se masse autour du parc pour le grand feu d’artifice, plus beau la nuit. Beaucoup de bien-être pour un jour, et la fête attire de nouveaux habitants.',
  },
  // les premiers âges : la place du village dès la Préhistoire, le temple, le théâtre et l'arène dès l'Antiquité
  {
    id: 'feast', kind: 'gather', icon: '🔥', act: 'Fête du village', running: 'Fête en cours', cooldown: 3, joyK: 1, joyDays: 1, fans: 10, newcomers: 1, dry: false,
    watch: { r: -0.3, arc: Math.PI * 2, act: 'cheer' },
    tip: 'Tout le village se retrouve sur la place : le feu, la ronde, le festin, et les fusées aux âges qui en ont. Bien-être pour un jour, et la fête attire parfois un nouvel habitant.',
  },
  {
    id: 'rite', kind: 'temple', icon: '🕯️', act: 'Célébrer une fête', running: 'Fête au temple', cooldown: 2, joyK: 0.3, joyDays: 1.5, fans: 10, newcomers: 0, dry: false,
    watch: { r: 0.75, arc: 1.9, act: 'sit' }, need: 'health',
    tip: 'Les fidèles viennent des maisons en procession et déposent leurs offrandes, l’encens monte, le chœur chante. On prie pour les malades : des soins en plus pendant un jour et demi.',
  },
  {
    id: 'play', kind: 'theater', icon: '🎭', act: 'Donner une représentation', running: 'Représentation en cours', cooldown: 1, joyK: 0.8, joyDays: 1.5, fans: 10, newcomers: 0, dry: false, queue: true,
    tip: 'Les spectateurs font la queue devant l’entrée, la façade s’illumine, les comédiens jouent, et on leur lance des fleurs à la fin. Bien-être pour un jour et demi, et un peu d’or à l’opéra.',
  },
  {
    id: 'tourney', kind: 'arena', icon: '🏆', act: 'Organiser un tournoi', running: 'Tournoi en cours', cooldown: 1.5, joyK: 0.8, joyDays: 2, fans: 12, newcomers: 0, dry: false, bare: true,
    tip: 'Deux champions s’affrontent en trois manches, le combat de l’époque, devant une foule qui hurle. Le vainqueur est couronné. Bien-être pour deux jours.',
  },
  // la troisième vague : l'aéroport et le circuit dès l'époque moderne, le cirque dès le Moyen Âge
  {
    id: 'airshow', kind: 'airport', icon: '✈️', act: 'Meeting aérien', running: 'Meeting aérien en cours', cooldown: 3, joyK: 1, joyDays: 2, fans: 12, newcomers: 0, dry: true,
    watch: { r: 0.5, arc: 2.4, act: 'cheer' }, sky: true,
    tip: 'La patrouille acrobatique décolle, passe en formation au-dessus du village en traînées de couleur, fait un looping et dessine un cœur dans le ciel. Bien-être pour deux jours.',
  },
  {
    id: 'grandprix', kind: 'racetrack', icon: '🏁', act: 'Grand prix', running: 'Grand prix en cours', cooldown: 2, joyK: 0.8, joyDays: 2, fans: 12, newcomers: 0, dry: true, bare: true,
    tip: 'Six bolides sur la grille, les feux rouges qui s’éteignent, cinq tours de piste et un arrêt au stand, le drapeau à damier, le podium au champagne. Bien-être pour deux jours, et une recette en or.',
  },
  {
    id: 'parade', kind: 'circus', icon: '🎪', act: 'Grande parade du cirque', running: 'Parade en cours', cooldown: 2, joyK: 0.6, joyDays: 2, fans: 12, newcomers: 2, dry: true, parade: true,
    tip: 'La troupe sort du chapiteau et fait le tour des rues : clowns, jongleurs, cracheur de feu, tambour et la bête de la ménagerie. Les habitants sortent sur le pas des portes. Bien-être pour deux jours, et la fête attire de nouveaux habitants.',
  },
];

export const showOf = (kind: KindId) => SHOWS.find((s) => s.kind === kind);
export const showDef = (id: ShowId) => SHOWS.find((s) => s.id === id)!;

/** Ce que le village garde des gestes (sauvegardé) : quand chacun se refait, le bien-être en cours, le record de la course */
export interface ShowState {
  /** heure (`exp.clock`, secondes de jeu) où le geste se refait */
  next: Partial<Record<ShowId, number>>;
  /** bien-être en cours, jusqu'à l'heure `until` ; un seul par geste (le refaire le remplace, il ne s'additionne pas) */
  boost: { id: ShowId; n: number; until: number }[];
  /** le record de la course du village (secondes), s'il y en a un */
  record?: number;
}

export const newShowState = (): ShowState => ({ next: {}, boost: [] });

const IDS = new Set<string>(SHOWS.map((s) => s.id));
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : null);

/** Relu d'une sauvegarde (absent des anciennes : rien en cours) */
export function readShowState(d: any): ShowState {
  const s = newShowState();
  if (!d || typeof d !== 'object') return s;
  if (d.next && typeof d.next === 'object') for (const [k, v] of Object.entries(d.next)) if (IDS.has(k) && num(v) !== null) s.next[k as ShowId] = v as number;
  if (Array.isArray(d.boost)) for (const b of d.boost) if (b && IDS.has(b.id) && num(b.n) !== null && num(b.until) !== null) s.boost.push({ id: b.id, n: b.n, until: b.until });
  if (num(d.record) !== null && d.record > 0) s.record = d.record;
  return s;
}

/** À sauvegarder ? (rien en cours, pas de record : on n'écrit rien) */
export const showStateEmpty = (s: ShowState) => !Object.keys(s.next).length && !s.boost.length && !s.record;

/** Ce que comble la récompense de ce geste */
export const showNeed = (id: ShowId): ShowNeed => SHOWS.find((d) => d.id === id)?.need ?? 'joy';

/** Le bien-être des gestes encore en cours à l'heure `clock` (`need` : les soins de la fête du temple) */
export function showJoy(s: ShowState, clock: number, need: ShowNeed = 'joy') {
  let n = 0;
  for (const b of s.boost) if (b.until > clock && showNeed(b.id) === need) n += b.n;
  return n;
}

/** Secondes de jeu avant de pouvoir refaire ce geste (0 : prêt) */
export const showWait = (s: ShowState, id: ShowId, clock: number) => Math.max(0, (s.next[id] ?? 0) - clock);

/** Le bâtiment a-t-il un geste à son âge ? (un stade d'athlétisme réduit d'une ancienne partie en a un aussi) */
export function showFor(b: Building) {
  const d = showOf(b.kind);
  return d && b.age >= KINDS[b.kind].minAge ? d : undefined;
}

/** Ce qui empêche de lancer le geste maintenant (texte de la fiche), ou null */
export function showBlock(s: ShowState, d: ShowDef, clock: number, dayLen: number, ctx: { running: boolean; raining: boolean; away: boolean }) {
  if (ctx.running) return tr('Un autre spectacle a lieu au village');
  if (ctx.away) return tr('Revenez au village pour le lancer');
  const w = showWait(s, d.id, clock);
  if (w > 0) return tr('De nouveau possible dans {t}', { t: waitLabel(w, dayLen) });
  if (d.dry && ctx.raining) return tr('Il pleut trop fort : on attend une éclaircie');
  return null;
}

/** « 1 jour », « 6 h » : le temps qu'il reste, en jours et heures de jeu */
export function waitLabel(sec: number, dayLen: number) {
  const h = Math.ceil((sec / dayLen) * 24);
  if (h < 24) return tr('{n} h', { n: Math.max(1, h) });
  const d = Math.floor(h / 24), r = h - d * 24;
  return r ? tr('{d} j {h} h', { d, h: r }) : tr(d > 1 ? '{n} jours' : '{n} jour', { n: d });
}

/** Le geste vient d'être lancé : il ne se refera pas avant son délai */
export function showStarted(s: ShowState, d: ShowDef, clock: number, dayLen: number) {
  s.next[d.id] = clock + d.cooldown * dayLen;
}

/**
 * Le bien-être que rapporte le geste, sur ce bâtiment : la part `joyK` de son bien-être à son âge, ×`k` (une victoire, un
 * record), au moins 2 (pour la fête du temple, ce sont des soins, comptés de même)
 */
export function showJoyFor(d: ShowDef, b: Pick<Building, 'kind' | 'age'>, k = 1) {
  const a = Math.max(b.age, KINDS[b.kind].minAge), base = KINDS[b.kind].joy?.[a] ?? 0;
  return Math.max(2, Math.round(base * d.joyK * k));
}

/** Le geste est fini : son bien-être (qui remplace celui d'un geste semblable encore en cours) */
export function showReward(s: ShowState, d: ShowDef, n: number, clock: number, dayLen: number) {
  s.boost = s.boost.filter((b) => b.id !== d.id && b.until > clock);
  s.boost.push({ id: d.id, n, until: clock + d.joyDays * dayLen });
}

/** Combien de nouveaux habitants la fête peut faire venir (le village doit garder une place libre, `cap > pop`) */
export function showRoom(want: number, pop: number, cap: number) {
  return Math.max(0, Math.min(want, Math.ceil(cap - pop) - 1));
}

/** La taille du bâtiment, pour l'échelle de la scène (un plan réduit sur 2 × 2) */
export const showScale = (b: Building) => (sizeOf(b) >= 3 ? 1 : 0.64);

// ---------------- Le match ----------------

/** Un match tiré d'une graine : les minutes des buts, de quel côté (0 : le village, 1 : les visiteurs) */
export interface MatchPlan { goals: { t: number; side: 0 | 1 }[]; score: [number, number] }

/** Durée du jeu (secondes de jeu, mi-temps comprises) ; le temps affiché va de 0 à 90 minutes */
export const MATCH_TIME = 70;

/**
 * Le déroulé d'un match : de 0 à 5 buts, jamais dans les premières secondes ni la toute fin, au moins 6 s entre deux, le
 * village un peu favori (55 %) ; `rnd` : un tirage de 0 à 1
 */
export function planMatch(rnd: () => number): MatchPlan {
  const n = [0, 1, 1, 2, 2, 2, 3, 3, 4, 5][Math.floor(rnd() * 10)];
  const goals: MatchPlan['goals'] = [];
  for (let i = 0; i < n; i++) {
    let t = 6 + rnd() * (MATCH_TIME - 12);
    for (let k = 0; k < 20 && goals.some((g) => Math.abs(g.t - t) < 6); k++) t = 6 + rnd() * (MATCH_TIME - 12);
    if (goals.some((g) => Math.abs(g.t - t) < 6)) continue;
    goals.push({ t, side: rnd() < 0.55 ? 0 : 1 });
  }
  goals.sort((a, b) => a.t - b.t);
  const score: [number, number] = [0, 0];
  for (const g of goals) score[g.side]++;
  return { goals, score };
}

/** Le bien-être d'un match : ×1,5 si le village gagne, ×1 au nul, ×0,6 s'il perd (on est venu, on a chanté) */
export const matchK = (score: [number, number]) => (score[0] > score[1] ? 1.5 : score[0] === score[1] ? 1 : 0.6);

// ---------------- La course ----------------

/** Les temps de la course (secondes, un tour de piste, au centième), des six coureurs : de 44 à 52 s */
export function planRace(rnd: () => number, n = 6) {
  return Array.from({ length: n }, () => Math.round((44 + rnd() * 8) * 100) / 100);
}

/** Un record tombe-t-il ? (le meilleur temps de la première course en est un) */
export const raceRecord = (s: ShowState, best: number) => !s.record || best < s.record;

// ---------------- Le tournoi ----------------

/** Les manches d'un tournoi : le vainqueur de chacune (0 ou 1), jusqu'à deux manches gagnées (deux ou trois manches) */
export function planTourney(rnd: () => number) {
  const won: (0 | 1)[] = [], n = [0, 0];
  // (le champion 0 un peu favori : il arrive en tête du tableau)
  while (n[0] < 2 && n[1] < 2) { const w = rnd() < 0.55 ? 0 : 1; won.push(w); n[w]++; }
  return { rounds: won, winner: (n[0] === 2 ? 0 : 1) as 0 | 1 };
}

// ---------------- Le grand prix ----------------

/** Tours de piste d'un grand prix */
export const GP_LAPS = 5;

/** Un grand prix tiré d'une graine : le temps de course de chaque bolide (secondes de jeu, arrêt au stand compris), le tour de son arrêt, sa durée */
export interface GrandPrixPlan { times: number[]; pit: { lap: number; stop: number }[]; order: number[] }

/**
 * Le déroulé d'un grand prix à n bolides : des temps de 30 à 36 s de jeu pour cinq tours (au moins 0,25 s entre deux
 * arrivées, pour que l'ordre se lise sur la ligne), un arrêt au stand chacun, au 2e, 3e ou 4e tour, de 1,6 à 3 s
 */
export function planGrandPrix(rnd: () => number, n = 6): GrandPrixPlan {
  const times: number[] = [];
  for (let i = 0; i < n; i++) {
    let t = 30 + rnd() * 6;
    for (let k = 0; k < 20 && times.some((x) => Math.abs(x - t) < 0.25); k++) t = 30 + rnd() * 6;
    while (times.some((x) => Math.abs(x - t) < 0.25)) t += 0.3;
    times.push(Math.round(t * 100) / 100);
  }
  const pit = times.map(() => ({ lap: 2 + Math.floor(rnd() * 3), stop: Math.round((1.6 + rnd() * 1.4) * 10) / 10 }));
  const order = times.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { times, pit, order };
}

/** L'or de la recette, s'il y en a : le match, le grand prix, et la représentation à l'opéra (dès l'âge industriel) */
export function showGold(id: ShowId, age: number, fans: number) {
  if (id === 'match') return 2 + Math.floor(fans / 3);
  if (id === 'grandprix') return 3 + Math.floor(fans / 3);
  if (id === 'play' && age >= 3) return 1 + Math.floor(fans / 4);
  return 0;
}

for (const d of SHOWS) localize(d, ['act', 'running', 'tip']);
