import { KINDS, KindId } from '../build/catalog';
import { ic } from './icons';
import { tr, localize } from '../i18n';
import { currentCiv } from '../civ';
import type { UI, UIHost } from './ui';
import { DEFAULT_DIFFICULTY, type Difficulty } from '../sim/difficulty';
import { guidedOn, GUIDED_SLOT } from '../save/save';
import { PROLOGUE_STEPS, prologueSpots, type Spot as ProSpot } from '../build/prologue';
import { layoutKeys } from '../core/controls';
import { GEAR, GEAR_BY, GearId, dangersOf, gearCurrent } from '../sim/gear';
import { MISSIONS } from '../sim/missions';

/**
 * Tutoriel guidé : une bulle montre l'élément de l'interface dont il est question (un halo l'entoure) et passe d'elle-même à
 * l'étape suivante quand le joueur l'a fait, ou d'un clic sur « Suivant ». Rien n'est bloqué : le jeu continue autour. On le
 * passe, on le reprend depuis les réglages ; il est activé d'office pour qui n'a encore aucune partie, et le choix est retenu.
 * Des chapitres s'y ajoutent plus tard dans la partie, lancés par un événement (voir `Tutorial.chapter` et `tutorialChapters.ts`)
 */

/** Tous les textes du tutoriel, au même endroit (pour la traduction du jeu). `{eye}`, `{compass}`… : icônes dans le texte */
export const TUTO_TEXT = {
  stepOf: (i: number, n: number) => tr('Tutoriel · {i} / {n}', { i, n }),
  prologueOf: (i: number, n: number) => tr('Prologue · {i} / {n}', { i, n }),
  next: 'Suivant',
  finish: 'Terminer',
  skip: 'Passer le tutoriel',
  skipChapter: 'Passer ce chapitre',
  sandbox: 'Pas de tutoriel au bac à sable : bâtissez dans l’ordre que vous voulez.',
  wellDone: 'Bien joué !',
  skipped: 'Tutoriel mis de côté : reprenez-le quand vous voulez dans Paramètres › Divers.',
  finished: 'Tutoriel terminé ! Il reste dans Paramètres › Divers, si vous voulez le refaire.',
  menu: {
    title: 'Une bulle vous guide pas à pas dans la partie : caméra, construction, besoins, âges et expéditions.',
  },
  settings: {
    title: 'Tutoriel',
    label: 'Tutoriel',
    on: 'Activé',
    off: 'Désactivé',
    restart: 'Recommencer',
    guided: 'Rejouer le prologue',
    guidedHint: 'Le prologue guidé, dans une partie à part. Votre village est gardé tel quel, vous y revenez quand vous voulez. « Recommencer » reprend plutôt le tutoriel dans ce village.',
    guidedHintSandbox: 'Le prologue guidé, dans une partie à part, au mode conseillé. Votre village est gardé tel quel, vous y revenez quand vous voulez.',
    home: 'Retour à mon village',
    homeMenu: 'Retour à l’accueil',
    homeHint: 'Vous jouez la partie guidée. Votre village vous attend tel que vous l’avez laissé.',
    homeHintNone: 'Vous jouez la partie guidée. L’accueil vous laisse ensuite commencer votre propre village.',
    doneHome: 'Tutoriel terminé ! Revenir à votre village ? Vous pouvez aussi continuer cette partie guidée.',
    doneMenu: 'Tutoriel terminé ! Revenir à l’accueil pour commencer votre propre village ? Vous pouvez aussi continuer cette partie guidée.',
    hintOn: (i: number, n: number, title: string) => tr('Une bulle vous guide pas à pas. Étape {i} sur {n} : « {title} ».', { i, n, title }),
    hintOff: (i: number, n: number, title: string) => tr('Mis de côté à l’étape {i} sur {n} (« {title} ») : le réactiver le reprend là, « Recommencer » repart du début.', { i, n, title }),
    hintNew: 'Une bulle vous guide pas à pas : caméra, construction, besoins, âges et expéditions.',
    hintChap: (title: string, i: number, n: number) => tr('Chapitre « {title} » : étape {i} sur {n}.', { title, i, n }),
  },
  /**
   * Les textes du prologue (le clan nomade s'installe, voir `build/prologue.ts`) : ils remplacent ceux des quatre premières
   * étapes quand la partie a été lancée avec le prologue. Le chef du clan parle
   */
  prologue: {
    welcome: { title: 'Une terre où s’arrêter', text: 'Le clan a marché tout l’hiver, mais ici l’eau est proche : c’est ici que nous restons !', tasks: [] as string[] },
    camera: { title: 'Notre nouvelle terre', text: '', tasks: ['Bouger la vue'] },
    fire: { title: 'Le premier feu', text: 'Allumez le feu de camp où vous voulez : la marque dorée montre une bonne place.', tasks: [] as string[] },
    habitat: { title: 'Un toit et de l’eau', text: 'Posez la hutte, puis le point d’eau, près du feu : les marques dorées montrent où.', tasks: [] as string[] },
    /** la fin du prologue rejoué depuis les paramètres : revenir au vrai village, ou continuer ici */
    doneHome: 'Le clan est installé ! Revenir à votre village ? Vous pouvez aussi continuer cette partie.',
    doneMenu: 'Le clan est installé ! Revenir à l’accueil pour lancer votre propre partie ? Vous pouvez aussi continuer ici.',
  },
  steps: {
    welcome: {
      title: 'Bienvenue !',
      text: 'Votre but : faire grandir un village, des premiers feux de camp jusqu’aux étoiles.',
      tasks: [] as string[],
    },
    camera: {
      title: 'Regardez autour de vous',
      text: 'Tournez la vue en glissant avec le clic droit, et zoomez à la molette.',
      touch: 'Glissez à deux doigts pour bouger, zoomer et tourner la vue.',
      /** les touches de la vue, dans la disposition du clavier du joueur (voir `viewKeys`) */
      keys: (move: string, turn: string) => tr('Au clavier : {move} déplacent la vue, {turn} la tournent.', { move, turn }),
      /** les contrôles à la souris (choisis au premier lancement) */
      mouse: 'À la souris : approchez-la du bord de l’écran, ou faites glisser le terrain, pour déplacer la vue.',
      tasks: ['Bouger la vue'],
      paused: 'Le jeu est en pause pour l’instant.',
    },
    fire: {
      title: 'Le cœur du village',
      text: 'Prenez le feu de camp dans l’onglet « Bâtir », puis cliquez sur le terrain pour le poser.',
      tasks: [] as string[],
    },
    habitat: {
      title: 'Les habitats',
      text: 'Les habitants ont besoin d’un toit et d’eau : ouvrez le rayon « Habitat » et posez-les.',
      tasks: [] as string[],
    },
    food: {
      title: 'La production',
      text: 'Au rayon « Production » : de quoi manger, un bûcheron près des arbres et un pierrier près des rochers (zone verte).',
      tasks: [] as string[],
    },
    road: {
      title: 'Les routes',
      text: 'Prenez l’outil Route {road} puis cliquez un point A et un point B pour les relier.',
      tasks: ['Prendre l’outil Route', 'Tracer une route'],
    },
    time: {
      title: 'Le temps',
      text: 'Le bouton {pause} arrête le temps, le bouton {fastForward} l’accélère.',
      tasks: ['Arrêter ou relancer le temps', 'Changer la vitesse'],
    },
    ages: {
      title: 'Les âges',
      text: 'Le panneau en haut à gauche liste ce qu’il faut pour l’âge suivant : un clic sur une ligne y mène.',
      tasks: ['Ouvrir les conditions de l’âge suivant', 'Cliquer une expédition de la liste'],
    },
    gear: {
      title: 'L’équipement',
      text: 'Avant de partir, fabriquez l’équipement de la mission : l’équipe emporte le meilleur de la réserve.',
      tasks: ['Ouvrir l’onglet Équipement', 'Fabriquer l’équipement de la mission'],
    },
    expeditions: {
      title: 'Les expéditions',
      text: 'Le bouton {compass} envoie une équipe chercher des ressources et de nouveaux bâtiments.',
      choose: 'Choisissez une mission, puis « Lancer l’expédition ».',
      none: 'Personne n’est libre pour partir : passez à la suite.',
      blocked: 'L’équipe ne peut pas partir pour l’instant (la raison est en bas de la fenêtre) : vous pouvez terminer le tutoriel.',
      wait: 'L’équipement sort bientôt de fabrication : attendez-le pour partir mieux protégé.',
      tasks: ['Ouvrir les expéditions', 'Lancer une expédition'],
    },
  },
  kindTask: (name: string) => tr('Poser : {name}', { name }),
  /** l'étape de l'équipement nomme la pièce à fabriquer (sans nom, on fabriquait la première venue, une torche) */
  craftTask: (name: string) => tr('Fabriquer : {name}', { name }),
  /** la vignette désignée est hors de la rangée visible du menu : la flèche d'abord */
  scroll: (arrow: string, name: string) => tr('Cliquez sur la flèche {arrow} pour faire paraître « {name} », puis sur le bâtiment.', { arrow, name }),
  locked: 'Le tutoriel vous le fera bâtir un peu plus tard.',
  ok: 'OK',
};

// les textes se lisent dans la langue courante (voir `localize`, src/i18n/index.ts) ; les fonctions ci-dessus passent par `tr`
{
  const texts = (o: object) => Object.keys(o).filter((k) => { const v = (o as Record<string, unknown>)[k]; return typeof v === 'string' || Array.isArray(v); });
  localize(TUTO_TEXT, texts(TUTO_TEXT) as never);
  localize(TUTO_TEXT.menu, texts(TUTO_TEXT.menu) as never);
  localize(TUTO_TEXT.settings, texts(TUTO_TEXT.settings) as never);
  for (const st of Object.values(TUTO_TEXT.steps)) localize(st, texts(st) as never);
  // le prologue (les textes du clan, voir ci-dessous `pro`) : les étapes et les phrases de fin
  localize(TUTO_TEXT.prologue, texts(TUTO_TEXT.prologue) as never);
  for (const o of Object.values(TUTO_TEXT.prologue)) if (typeof o === 'object' && o) localize(o, texts(o) as never);
}

/** Les deux étapes du prologue qui parlent d'hiver et de hutte : chez les Mahina, la pirogue et le fare (le reste est commun) */
const PROLOGUE_MAHINA = {
  welcome: { title: 'Une terre où s’arrêter', text: 'Nos pirogues ont franchi la passe, et ici le lagon est calme et la plage large : c’est ici que nous restons !' },
  habitat: { title: 'Un toit et de l’eau', text: 'Posez le fare de palmes, puis le point d’eau, près du feu : les marques dorées montrent où.' },
};
for (const o of Object.values(PROLOGUE_MAHINA)) localize(o, ['title', 'text']);

type StepId = keyof typeof TUTO_TEXT.steps;
type Side = 'below' | 'above' | 'right' | 'left';

/** Un rectangle de l'écran à ne pas couvrir, et son poids */
export interface Block { r: { left: number; right: number; top: number; bottom: number }; k: number }
/** Une place possible pour la bulle (son coin haut gauche) ; `side` : de quel côté de l'élément montré (la pointe), '' : à part */
export interface Spot { x: number; y: number; side: Side | '' }

/**
 * La place de la bulle (w × h) dans l'écran (W × H) : parmi les places proposées, ramenées dans l'écran, celle qui cache le
 * moins ce qui compte. L'élément montré (`a`) ne doit jamais être couvert ; puis les panneaux (`blocks`, pondérés) ; à égalité,
 * la plus proche de l'élément, et l'ordre des places
 */
export function bestSpot(W: number, H: number, w: number, h: number, a: Block['r'] | null, blocks: Block[], spots: Spot[], m = 8): Spot {
  const over = (x: number, y: number, b: Block['r']) => Math.max(0, Math.min(x + w, b.right) - Math.max(x, b.left)) * Math.max(0, Math.min(y + h, b.bottom) - Math.max(y, b.top));
  let best: Spot | null = null, bestScore = Infinity;
  for (const sp of spots) {
    const x = clamp(sp.x, m, Math.max(m, W - w - m)), y = clamp(sp.y, m, Math.max(m, H - h - m));
    let score = blocks.reduce((t, b) => t + b.k * over(x, y, b.r), 0);
    if (a) {
      score += 50 * over(x, y, { left: a.left - 6, right: a.right + 6, top: a.top - 6, bottom: a.bottom + 6 });
      score += 20 * Math.hypot(x + w / 2 - (a.left + a.right) / 2, y + h / 2 - (a.top + a.bottom) / 2);
    }
    if (score < bestScore - 1) { bestScore = score; best = { x, y, side: sp.side }; }
  }
  return best ?? { x: m, y: m, side: '' };
}

/** Les textes d'une étape : titre, phrase, tâches */
export interface StepText { title: string; text: string; tasks: string[] }

/** Une étape : l'élément montré, les tâches à faire et comment savoir qu'elles sont faites */
export interface Step {
  /** une étape de la suite principale (`TUTO_TEXT.steps`), ou celle d'un chapitre */
  id: string;
  /** les textes d'une étape de chapitre (ceux de la suite principale viennent de `TUTO_TEXT.steps`) */
  t?: StepText;
  /** l'élément montré (null : la bulle se tient à l'écart, sans halo) */
  anchor(): Element | null;
  /** les tâches de l'étape, faites ou non (une tâche faite le reste) */
  check(): boolean[];
  /** au début de l'étape : l'état de départ, pour voir ce que le joueur change */
  begin?(): void;
  /** le texte, s'il dépend de la situation */
  text?(): string;
  /** une ligne en HTML sous le texte (les touches du clavier) */
  more?(): string;
  /** une ligne de plus selon la situation */
  note?(): string;
  /** les intitulés des tâches, s'ils dépendent de la situation */
  tasks?(): string[];
  /** un bouton dans la bulle qui mène où il faut (« Aller sur l'île ») ; null : pas de bouton */
  act?(): { label: string; run(): void } | null;
  /** l'élément ne sert qu'à placer la bulle (une fiche que le joueur vient d'ouvrir) : ni halo ni anneau */
  bare?(a: Element): boolean;
  /** une étape à lire : une fois faite, elle attend « Suivant » au lieu de passer d'elle-même */
  read?: boolean;
  /** tâches à faire pour passer (toutes par défaut) */
  need?: number;
  /** l'étape n'a pas encore lieu (le comptoir avant le Médiéval) : la bulle attend, cachée, et le guide ne tient pas la main */
  wait?(): boolean;
}

/**
 * Les chapitres : l'île du portail quand le joueur choisit d'affronter les démons, la première entrée dans les Enfers,
 * l'archipel (ports, comptoir et or) quand il choisit son allié, et la première ligne de train (voir `tutorialRail.ts`)
 */
export type ChapterId = 'pve' | 'hell' | 'arch' | 'rail' | 'school' | 'power';
export const CHAPTERS: readonly ChapterId[] = ['pve', 'hell', 'arch', 'rail', 'school', 'power'];
/**
 * Les chapitres qui se lancent même si le joueur a passé la suite principale : un mécanisme neuf, qu'il ne connaît pas
 * (l'or et le comptoir ; l'auteur, en partie, n'avait pas compris l'or ; le tracé des lignes de train, trop compliqué la
 * première fois). Désactivé à l'accueil, il ne se lance pas
 */
const ALWAYS: readonly ChapterId[] = ['arch', 'rail'];

/** Un chapitre : une courte suite d'étapes qu'un événement lance, une seule fois */
export interface Chapter {
  title(): string;
  steps: Step[];
  /** le chapitre a encore un sens (faux : il s'achève, compté comme vu ; les Enfers quittés, le portail refermé) */
  live?(): boolean;
  /** le joueur n'est pas là où se passe le chapitre : la bulle attend, cachée */
  away?(): boolean;
}

/** l'état du tutoriel ; la partie guidée a le sien, celui du vrai village n'est pas touché (voir `guidedOn`) */
const KEY_REAL = 'village-lowpoly:v1:tutorial';
const keyOf = () => (guidedOn() ? `${KEY_REAL}:${GUIDED_SLOT}` : KEY_REAL);

/**
 * L'état enregistré. Les anciens états n'ont que `on` et `step` (le numéro d'étape dans `LEGACY`) : finir et passer y
 * écrivaient tous deux `on: false` ; `end` les distingue désormais
 */
export interface TutoState {
  /** la suite principale est en cours */
  on: boolean;
  /** son étape (celle où on l'a laissée) */
  step: number;
  /** l'identifiant de cette étape, qui survit aux étapes ajoutées */
  id?: string;
  /** comment elle s'est arrêtée : finie, ou mise de côté (« Passer », désactivée) ; absent : en cours, ou ancien état */
  end?: 'done' | 'skip';
  /** désactivé par le joueur à l'accueil : une nouvelle partie ne le relance pas (« Passer » ne vaut que pour la partie en cours) */
  off?: boolean;
  /** les chapitres déjà montrés (finis ou passés) */
  seen?: string[];
  /** le chapitre en cours et son étape */
  ch?: { id: ChapterId; step: number };
}

/** L'ordre des étapes avant « Les ressources » : un ancien état ne donne que le numéro */
const LEGACY = ['welcome', 'camera', 'fire', 'habitat', 'food', 'wood', 'stone', 'road', 'needs', 'time', 'ages', 'expeditions', 'gear', 'incidents'];

/** Lit un état enregistré (null : rien, ou illisible) */
export function parseState(raw: unknown): TutoState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.on !== 'boolean') return null;
  const s: TutoState = { on: o.on, step: Math.max(0, Math.floor(+(o.step as number) || 0)) };
  if (typeof o.id === 'string') s.id = o.id;
  if (o.end === 'done' || o.end === 'skip') s.end = o.end;
  if (o.off === true) s.off = true;
  if (Array.isArray(o.seen)) s.seen = o.seen.filter((x): x is string => typeof x === 'string');
  const ch = o.ch as Record<string, unknown> | undefined;
  if (ch && CHAPTERS.includes(ch.id as ChapterId)) s.ch = { id: ch.id as ChapterId, step: Math.max(0, Math.floor(+(ch.step as number) || 0)) };
  return s;
}

/**
 * Le joueur a-t-il mis le tutoriel de côté (« Passer », ou désactivé) ? Un ancien état ne le dit pas : arrêté en route (étape
 * au-delà de la première), il a été passé ; revenu à la première, il a été fini, ou jamais commencé
 */
export function setAside(s: TutoState | null): boolean {
  if (!s || s.on) return false;
  return s.end ? s.end === 'skip' : s.step > 0;
}

/** Un chapitre se lance-t-il ? Une seule fois, même si le tutoriel est fini ; pas s'il a été mis de côté */
export function chapterDue(s: TutoState | null, id: ChapterId): boolean {
  if ((s?.seen ?? []).includes(id)) return false;
  return ALWAYS.includes(id) ? !s?.off : !setAside(s);
}

/** Le mode du prologue rejoué : celui de la partie en cours, sauf le bac à sable (sans tutoriel) qui donne le mode conseillé */
export function guidedMode(d: Difficulty): Difficulty {
  return d === 'sandbox' ? DEFAULT_DIFFICULTY : d;
}

/**
 * La suite principale est-elle en cours au chargement d'une partie ? Une partie neuve la relance, sauf si le joueur l'a
 * désactivée à l'accueil (l'avoir finie ou passée dans une autre partie ne compte pas) ; une partie reprise garde son état
 */
export function startsOn(saved: TutoState | null, fresh: boolean): boolean {
  // (une partie reprise sans état enregistré : une ancienne partie, jouée sans le tutoriel)
  return fresh ? !saved?.off : saved?.on ?? false;
}

/**
 * Les étapes retirées pour raccourcir le tutoriel (17 nov. 2026) : un état arrêté sur l'une d'elles reprend à celle qui la
 * remplace (le bois et la pierre se posent avec la nourriture, la lecture des ressources et la fiche des besoins disparaissent)
 */
const MERGED: Record<string, string> = { wood: 'food', stone: 'food', resources: 'road', needs: 'time' };

/** L'étape où reprendre la suite principale (`ids` : ses étapes dans l'ordre) */
export function stepIndex(s: TutoState, ids: readonly string[]): number {
  const id0 = s.id ?? LEGACY[s.step], id = id0 ? MERGED[id0] ?? id0 : id0;
  const i = id ? ids.indexOf(id) : -1;
  return i >= 0 ? i : Math.min(s.step, ids.length - 1);
}

/**
 * La pièce que l'étape de l'équipement fait fabriquer : la plus protectrice de l'âge contre le premier danger de « La grande
 * cueillette » en forêt (la mission que désigne l'étape des expéditions : une lance contre les bêtes) ; null s'il n'y en a pas
 */
export function tutoGear(age: number, has: (k: string) => boolean): GearId | null {
  const c = MISSIONS.find((m) => m.id === 'berries')?.choices[0];
  if (!c) return null;
  for (const d of dangersOf(c)) {
    const g = GEAR.filter((x) => (x.guards === d || x.also === d) && gearCurrent(x, age) && !x.perk && (!x.needs || has(x.needs))).sort((a, b) => b.cut - a.cut)[0];
    if (g) return g.id;
  }
  return null;
}

/**
 * Un état arrêté sur une étape retirée depuis : les incidents, la dernière étape (`id`, ou le numéro 13 d'un ancien état)
 * valent un tutoriel fini ; le reste ne change pas
 */
export function retired(s: TutoState | null): TutoState | null {
  if (!s?.on || (s.id ?? LEGACY[s.step]) !== 'incidents') return s;
  return { ...s, on: false, step: 0, id: undefined, end: 'done' };
}

function readState(): TutoState | null {
  try { return parseState(JSON.parse(localStorage.getItem(keyOf()) || 'null')); } catch { return null; }
}
function writeState(s: TutoState) {
  try { localStorage.setItem(keyOf(), JSON.stringify(s)); } catch { /* ignore */ }
}

/**
 * L'interrupteur de l'accueil : le tutoriel est activé tant que le joueur ne l'y a pas désactivé. Une nouvelle partie le
 * relance alors depuis le début, même s'il a été fini ou passé dans une autre partie
 */
export function tutorialOn() { return !readState()?.off; }

/**
 * Les lettres des touches de la vue. Le jeu lit les touches physiques (`e.code` : W A S D pour bouger, Q E pour tourner, voir
 * `camera.ts`) : leurs lettres viennent de la disposition du clavier quand le navigateur la donne, sinon de la langue
 * (AZERTY en français : Z Q S D et A E)
 */
export function viewKeys(layout: { get(code: string): string | undefined } | null | undefined, lang: string) {
  const fr = lang === 'fr';
  const k = (code: string, guess: string) => { const v = layout?.get(code); return (v && v.length === 1 && /\p{L}/u.test(v) ? v : guess).toUpperCase(); };
  return { move: [k('KeyW', fr ? 'z' : 'w'), k('KeyA', fr ? 'q' : 'a'), k('KeyS', 's'), k('KeyD', 'd')], turn: [k('KeyQ', fr ? 'a' : 'q'), k('KeyE', 'e')] };
}

/** Icônes glissées dans les textes */
const fmt = (s: string) => s.replace(/\{(\w+)\}/g, (_, n: string) => ic(n, 15, 2.2));
const kbd = (keys: string[], sep = '') => keys.map((x) => `<kbd>${x}</kbd>`).join(sep);

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const coarse = () => window.matchMedia('(pointer: coarse)').matches;
/** ce que le tutoriel laisse bâtir à chaque étape (le reste est verrouillé) : on ajoute un bâtiment après l'autre */
const GATE: Partial<Record<StepId, KindId[]>> = {
  welcome: ['gather'], camera: ['gather'], fire: ['gather'],
  habitat: ['gather', 'house', 'well'],
  food: ['gather', 'house', 'well', 'farm', 'lumber', 'quarry'],
};
/**
 * après un passage automatique à l'étape suivante, un « Suivant » arrivé dans ce délai (ms) visait l'étape d'avant : ignoré,
 * et grisé pour qu'on le voie. 0,9 s ne suffisait pas : un joueur qui lit « Bien joué ! » clique deux ou trois secondes après,
 * et sautait la route et « À l'attaque » (testeur débutant, 26 nov. 2026)
 */
export const LATE_MS = 3000;
/** après un passage automatique, un appui à l'ancienne place de la bulle (partie ailleurs) est ignoré pendant ce temps (ms) */
export const GONE_MS = 2500;
/** Le point est dans le rectangle, à 6 px près */
export function inRect(r: { left: number; right: number; top: number; bottom: number }, x: number, y: number) {
  return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6;
}
/** les bâtiments que le tutoriel fait poser : un village qui en compte d'autres n'est plus un village neuf */
const GUIDED = new Set<string>(['gather', 'house', 'well', 'farm', 'lumber', 'quarry']);

export class Tutorial {
  /** la bulle est active : la suite principale ou un chapitre */
  on = false;
  /** la suite principale est en cours (un chapitre peut l'interrompre : elle reprend après lui) */
  guiding = false;
  /** un chapitre s'achève (`done` : fini, ou devenu sans objet ; sinon passé) */
  onChapterEnd: ((id: ChapterId, done: boolean) => void) | null = null;
  private steps: Step[];
  /** étape en cours de la suite principale (ou celle où on l'a laissée) */
  private i = 0;
  /** le chapitre en cours et son étape ; tous les chapitres (voir `setChapters`) */
  private ch: ChapterId | null = null;
  private ci = 0;
  private chapters: Partial<Record<ChapterId, Chapter>> = {};
  /** un chapitre en cours à la dernière session : il reprend dès que les chapitres sont connus */
  private pending: TutoState['ch'] | null = null;
  /** comment la suite principale s'est arrêtée, et les chapitres déjà montrés */
  private end: TutoState['end'];
  /** désactivé à l'accueil (gardé d'une partie à l'autre) */
  private menuOff = false;
  private seen = new Set<string>();
  /** tâches de l'étape déjà faites */
  private ticks: boolean[] = [];
  /** la partie a été lancée avec le prologue (`World.guide`) : ses quatre premières étapes sont mises en scène */
  private pro = false;
  /** le prologue était à l'écran au dernier passage, et la marque calculée pour cette étape (voir `proSync`) */
  private wasPro = false;
  /** le prologue a déjà rendu le temps d'une partie reprise en pause (une seule fois : Espace remet la pause ensuite) */
  private proRan = false;
  /** une marque vient de changer : vérifier qu'elle se voit (voir `proSync`) */
  private spotLook = false;
  private spotKey = '';
  private spotNow: ProSpot | null = null;
  /** toutes faites depuis… (la bulle dit « Bien joué ! » un instant avant de passer) */
  private doneAt = 0;
  private key = '';
  private box: HTMLElement;
  private body: HTMLElement;
  private arrow: HTMLElement;
  private ring: HTMLElement;
  /** l'étape où le bouton de la bulle a été enfoncé, et l'instant du dernier passage automatique (voir `LATE_MS`) */
  private downOn = '';
  private autoAt = -Infinity;
  /** la place de la bulle juste avant le dernier passage automatique (voir `GONE_MS`) */
  private wasAt: DOMRect | null = null;
  private at() { return this.ch ? `${this.ch}|${this.ci}` : `|${this.i}`; }
  /** clics repérés pendant l'étape : un bouton à `data-a` (son action) */
  private clicks = new Set<string>();
  /** l'outil Route a été pris pendant cette étape */
  private roadTool = false;
  /** état au début de l'étape */
  private base: { view?: { x: number; z: number; yaw: number; dist: number }; kinds?: Record<string, number>; roads?: number; paused?: boolean; speed?: number; agesOpen?: number } = {};
  /** choix d'expédition déjà amenés sous les yeux */
  private shown = new WeakSet<Element>();

  /** `fresh` : nouvelle partie (le tutoriel, s'il est activé, reprend au début) */
  constructor(private ui: UI, private host: UIHost, fresh: boolean, private off = false) {
    const h = host, T = TUTO_TEXT.steps, q = (s: string) => ui.root.querySelector(s);
    const count = () => { const n: Record<string, number> = {}; for (const b of h.world.buildings.values()) n[b.kind] = (n[b.kind] ?? 0) + 1; return n; };
    const roads = () => { let n = 0; const r = h.world.road; for (let k = 0; k < r.length; k++) if (r[k]) n++; return n; };
    const name = (k: KindId) => KINDS[k].names[Math.max(h.sim.age, KINDS[k].minAge)];
    const built = (ks: KindId[]) => { const n = count(); return ks.map((k) => (n[k] ?? 0) > 0); };
    // le prochain bâtiment à poser : l'onglet Bâtir, son rayon, puis sa vignette
    const aim = (ks: KindId[]) => () => {
      const k = ks.find((_, j) => !this.ticks[j]);
      if (!k) return null;
      const cat = KINDS[k].cat;
      return ui.tab !== 'build' ? q('#modes [data-t="build"]') : ui.cat !== cat ? q(`#subcats [data-c="${cat}"]`) : q(`#items [data-kind="${k}"]`);
    };
    /** une étape de construction : poser ces bâtiments (déjà bâtis avant d'arriver : elle passe d'elle-même) */
    const make = (id: StepId, ks: KindId[]): Step => ({
      id, begin: () => (this.base.kinds = count()),
      check: () => built(ks), anchor: aim(ks),
      tasks: () => ks.map((k) => TUTO_TEXT.kindTask(name(k))),
    });
    this.steps = [
      // une phrase d'accueil, qui reste jusqu'au « OK »
      { id: 'welcome', anchor: () => null, check: () => [], read: true },
      {
        id: 'camera', anchor: () => null, read: true,
        begin: () => (this.base.view = h.cam.view()),
        text: () => (coarse() ? T.camera.touch : T.camera.text),
        // les contrôles choisis au premier lancement : la souris, ou les lettres de la disposition du joueur (ZQSD en AZERTY,
        // WASD en QWERTY)
        more: () => { if (coarse()) return ''; if (h.controls.mode === 'mouse') return T.camera.mouse; const k = layoutKeys(h.controls.layout); return T.camera.keys(kbd(k.move), kbd(k.turn, ' / ')); },
        note: () => (h.time.paused ? T.camera.paused : ''),
        // un seul geste suffit : un enfant zoome tout de suite, mais tourner la vue au clic droit ne se devine pas
        check: () => {
          const v = h.cam.view(), b = this.base.view!;
          return [Math.hypot(v.x - b.x, v.z - b.z) > 3 || Math.abs(v.yaw - b.yaw) > 0.35 || Math.abs(Math.log(v.dist / b.dist)) > 0.15];
        },
      },
      // le feu de camp passe en main ici seulement (pas pendant « Regardez autour de vous », où le glissé demandé le posait)
      { ...make('fire', ['gather']), begin: () => { this.base.kinds = count(); if (!h.world.buildings.size && h.tools.tool === 'none') h.tools.setTool('build', 'gather'); } },
      make('habitat', ['house', 'well']),
      // (un temps trois étapes, puis « Les ressources » à lire : le tutoriel était trop long, retour de l'auteur du 17 nov. 2026)
      make('food', ['farm', 'lumber', 'quarry']),
      {
        id: 'road', anchor: () => q('#quickL [data-tool="road"]'),
        begin: () => { this.base.roads = roads(); this.roadTool = false; },
        check: () => {
          const n = roads(), on = h.tools.tool === 'road';
          // les chemins posés d'eux-mêmes jusqu'aux nouveaux bâtiments ne comptent pas : seule compte la route tracée à l'outil
          // (la route libre rend la main une fois posée : l'outil pris puis quitté compte aussi)
          if (on) this.roadTool = true;
          if (!on && !this.roadTool) this.base.roads = n;
          return [on || this.roadTool, this.roadTool && n > this.base.roads!];
        },
      },
      {
        id: 'time', anchor: () => q('#timePanel'),
        begin: () => { this.base.paused = h.time.paused; this.base.speed = h.time.speed; },
        check: () => [h.time.paused !== this.base.paused, h.time.speed !== this.base.speed],
      },
      {
        // le panneau des conditions, puis une expédition obligatoire de sa liste : son clic ouvre la fenêtre des expéditions,
        // où l'étape suivante (l'équipement) reprend. L'étape était « à lire » : un « OK » la passait sans jamais ouvrir la
        // liste, et les joueurs ne savaient pas qu'elle mène à tout ce qui manque (retour de joueur, 22 nov. 2026)
        id: 'ages',
        anchor: () => {
          if (!q('#agePanel')!.classList.contains('open')) return q('#agePanel');
          return q('#ageReq [data-m]:not(.ok)') ?? q('#ageReq [data-m]') ?? q('#ageReq');
        },
        bare: (a) => a.id === 'ageReq',
        check: () => {
          const open = q('#agePanel')!.classList.contains('open');
          if (open) this.base.agesOpen = 1;
          return [open || !!this.base.agesOpen, !!q('.expModal')];
        },
      },
      {
        // le bouton de la boussole, puis l'onglet Équipement de la fenêtre, puis la pièce qui protège l'équipe de « La grande
        // cueillette » (la mission que désigne l'étape suivante) ; à défaut, n'importe quelle pièce à fabriquer
        id: 'gear', read: true,
        anchor: () => {
          const m = q('.expModal');
          if (!m) return q('#bExp');
          const tab = m.querySelector('[data-tab="gear"]');
          if (!tab?.classList.contains('on')) return tab;
          const g = tutoGear(h.sim.age, (k) => h.expeditions.has(k));
          // la pièce de la mission, même pas encore fabricable (la note dit pourquoi) : jamais une autre à sa place
          const mine = g ? m.querySelector(`button[data-craft="${g}"]`) : null;
          const b = mine && mine.getClientRects().length ? mine : [...m.querySelectorAll('button[data-craft]:not([disabled])')].find((x) => x.getClientRects().length);
          if (b && !this.shown.has(b)) { this.shown.add(b); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
          return b ?? m.querySelector('.arsenal');
        },
        tasks: () => {
          const g = tutoGear(h.sim.age, (k) => h.expeditions.has(k));
          return [T.gear.tasks[0], g ? TUTO_TEXT.craftTask(GEAR_BY[g].name) : T.gear.tasks[1]];
        },
        note: () => {
          const g = tutoGear(h.sim.age, (k) => h.expeditions.has(k)), b = g ? q(`.expModal button[data-craft="${g}"][disabled]`) : null;
          return b && !this.ticks[1] ? b.getAttribute('title') ?? '' : '';
        },
        check: () => {
          const st = h.expeditions.state, g = tutoGear(h.sim.age, (k) => h.expeditions.has(k));
          const made = g ? st.craft.includes(g) || st.gear[g] > 0 : st.craft.length > 0 || Object.values(st.gear).some((n) => (n as number) > 0);
          return [!!q('.expModal [data-tab="gear"].on'), made];
        },
      },
      {
        id: 'expeditions',
        // le bouton 🧭, puis un choix de mission dans la fenêtre (restée ouverte sur l'onglet Équipement : l'onglet des missions)
        anchor: () => {
          const gt = q('.expModal [data-tab="gear"].on');
          if (gt && !q('.sendModal') && !this.ticks[1]) return q('.expModal [data-tab="missions"]');
          // la fenêtre de départ d'une mission, sinon la liste des missions (le bouton « Envoyer une équipe »)
          const m = q('.sendModal') ?? q('.expModal');
          if (m && !this.ticks[1]) {
            // la liste : on désigne d'abord « La grande cueillette », la plus simple pour débuter
            const first = q('.sendModal') ? null : m.querySelector('button[data-send="berries"]:not([disabled])');
            const b = first && first.getClientRects().length ? first : [...m.querySelectorAll('button.choice:not([disabled]), button[data-send]:not([disabled])')].find((x) => x.getClientRects().length);
            if (b && !this.shown.has(b)) { this.shown.add(b); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
            return b ?? m.querySelector('.mtitle');
          }
          return this.ticks[1] ? null : q('#bExp');
        },
        check: () => [!!q('.expModal'), h.expeditions.active.length > 0],
        note: () => {
          const m = q('.sendModal') ?? q('.expModal');
          if (!m || this.ticks[1]) return '';
          if (q('.sendModal') && h.expeditions.state.craft.length) return T.expeditions.wait;
          // la fenêtre de départ : ses approches restent cliquables même quand l'équipe ne peut pas partir (pas assez
          // d'habitants libres) ; c'est « Lancer l'expédition » qui le dit
          const go = q('.sendModal .sGo');
          if (go) return (go as HTMLButtonElement).disabled ? T.expeditions.blocked : T.expeditions.choose;
          return m.querySelector('button.choice:not([disabled]), button[data-send]:not([disabled])') ? T.expeditions.choose : T.expeditions.none;
        },
      },
    ];

    // le prologue : les quatre premières étapes parlent avec la voix du clan
    this.pro = h.world.guide === 'prologue';
    if (this.pro) for (const st of this.steps) {
      const mah = currentCiv() === 'polynesiens' ? (PROLOGUE_MAHINA as Record<string, { title: string; text: string }>)[st.id] : undefined;
      const t = (mah ? { ...mah, tasks: [] as string[] } : (TUTO_TEXT.prologue as Record<string, unknown>)[st.id]) as StepText | undefined;
      if (t) st.t = st.id === 'camera' ? { ...t, text: T.camera.text } : t;
    }

    this.ring = document.createElement('div');
    this.ring.id = 'tutoRing';
    this.box = document.createElement('div');
    this.box.id = 'tuto';
    this.box.setAttribute('role', 'dialog');
    this.box.innerHTML = '<div class="tBody"></div><i class="tArrow"></i>';
    this.body = this.box.querySelector('.tBody')!;
    this.arrow = this.box.querySelector('.tArrow')!;
    this.box.hidden = this.ring.hidden = true;
    ui.root.append(this.ring, this.box);
    // un clic sur la bulle ne tombe jamais sur la carte (ni ne pose un bâtiment avec l'outil en main)
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'touchstart']) this.box.addEventListener(t, (e) => e.stopPropagation());
    this.box.addEventListener('pointerdown', () => (this.downOn = this.at()));
    // la bulle passée d'elle-même à l'étape suivante part souvent ailleurs : le clic visé sur son « Suivant » tombait sur la carte,
    // juste dessous (aux Enfers, il désélectionnait les troupes : testeur, 26 nov. 2026). Peu après le passage, un appui à
    // l'ancienne place de la bulle est ignoré
    const swallow = (e: Event) => {
      const r = this.wasAt;
      if (!r || performance.now() - this.autoAt > GONE_MS || this.box.contains(e.target as Node)) return;
      const p = 'touches' in e ? (e as TouchEvent).touches[0] : (e as MouseEvent);
      if (!p || !inRect(r, p.clientX, p.clientY)) return;
      e.stopPropagation();
      e.preventDefault();
    };
    for (const t of ['pointerdown', 'mousedown', 'touchstart', 'click']) window.addEventListener(t, swallow, true);
    this.box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      b.blur();
      // « Suivant » visé sur une étape que le tutoriel vient de passer de lui-même (« Bien joué ! ») : le clic tombait sur le
      // bouton de l'étape d'après et la sautait (étapes 4 et 6 jamais vues, v6)
      const late = (!!this.downOn && this.downOn !== this.at()) || performance.now() - this.autoAt < LATE_MS;
      this.downOn = '';
      if (b.classList.contains('tNext') && late) return;
      h.audio.sfxClick();
      if (b.classList.contains('tNext')) this.next();
      else if (b.classList.contains('tSkip')) this.skip();
      else if (b.classList.contains('tAct')) { this.cur.act?.()?.run(); this.key = ''; }
    });
    // un bouton de la barre des troupes (capturé avant que la carte ne soit redessinée)
    ui.root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
      if (a) this.clicks.add(a);
    }, true);
    // une liste qui défile (la fenêtre des expéditions) : la bulle suit l'élément montré
    ui.root.addEventListener('scroll', () => { if (this.on) this.place(); }, true);
    window.addEventListener('resize', () => { if (this.on) this.place(); });
    ui.tutorial = this;

    // bac à sable : jamais de tutoriel, et le choix du joueur pour les autres parties n'est pas touché
    if (off) return;
    const saved = retired(readState()), st = saved ?? { on: true, step: 0 };
    this.menuOff = !!saved?.off;
    // une nouvelle partie relance le tutoriel depuis le début, sauf s'il a été désactivé à l'accueil : l'avoir fini ou passé
    // dans une autre partie ne compte pas (sinon un joueur qui revient ne le revoyait jamais, l'interrupteur étant rangé
    // dans les options de l'accueil)
    st.on = startsOn(saved, fresh);
    // le choix du lancement l'emporte : le prologue rejoue tout (chapitres compris), sans guide rien ne se lance
    const guide = h.world.guide;
    if (fresh && guide === 'prologue') { st.on = true; st.seen = []; }
    if (fresh && guide === 'none') { st.on = false; st.end = 'skip'; }
    if (fresh && st.on) st.end = undefined;
    this.end = st.end;
    this.seen = new Set(st.seen ?? []);
    // un chapitre laissé en cours reprend (pas dans une partie neuve : il se relancera à son heure)
    this.pending = fresh ? null : st.ch ?? null;
    // nouvelle partie avec le tutoriel : le temps attend que le joueur ait pris ses repères (il le relance à l'étape du temps)
    if (fresh && st.on) h.time.paused = true;
    this.i = fresh ? 0 : stepIndex(st, this.steps.map((s) => s.id));
    this.guiding = st.on;
    this.save();
    if (st.on) this.show(this.i);
  }

  /** l'étape affichée : celle du chapitre en cours, sinon celle de la suite principale */
  private get cur(): Step { return this.ch ? this.chapters[this.ch]!.steps[this.ci] : this.steps[this.i]; }

  /** La bulle guide en ce moment (un chapitre qui attend ailleurs ne compte pas : conseils et aides reprennent) */
  /** une partie neuve : la suite principale tient le temps arrêté jusqu'au feu de camp (le bandeau « Jeu en pause » se tait) */
  /** les deux premières étapes (accueil, regarder autour de soi) : rien en main, le feu de camp attend son étape */
  get looking() { return this.on && this.guiding && !this.ch && ['welcome', 'camera'].includes(this.steps[this.i]?.id); }
  get holdsPause() { return this.on && this.guiding && !this.ch && ['welcome', 'camera', 'fire'].includes(this.steps[this.i]?.id); }
  get active() { return this.on && !(this.ch && this.chapters[this.ch]!.away?.()) && !this.cur?.wait?.(); }

  /** Le chapitre en cours (null : aucun) */
  get chapterOn() { return this.ch; }

  /** Un bouton à `data-a` cliqué pendant l'étape (« goal » : le bouton Centrer de la barre des troupes) */
  clicked(a: string) { return this.clicks.has(a); }

  /** Les chapitres (une fois le jeu prêt) ; celui laissé en cours à la dernière session reprend */
  setChapters(defs: Partial<Record<ChapterId, Chapter>>) {
    this.chapters = defs;
    const p = this.pending;
    this.pending = null;
    if (p && defs[p.id] && chapterDue(this.state(), p.id)) this.openChapter(p.id, p.step);
    else this.save();
  }

  /**
   * Lance un chapitre, au moment de son événement : une seule fois, même le tutoriel fini, mais pas s'il a été mis de côté.
   * La suite principale en cours attend la fin du chapitre. Vrai s'il démarre
   */
  chapter(id: ChapterId): boolean {
    // (ni chapitre au bac à sable)
    if (this.off || !this.chapters[id] || this.ch === id || !chapterDue(this.state(), id)) return false;
    // un autre chapitre en cours compte pour vu : le nouveau le remplace
    if (this.ch) this.seen.add(this.ch);
    this.openChapter(id, 0);
    return true;
  }

  /**
   * Rejoue un chapitre à la demande du joueur (« Me guider pas à pas ») : même déjà vu, même le tutoriel mis de côté.
   * Un autre chapitre en cours compte pour vu. Vrai s'il démarre (rien au bac à sable)
   */
  replay(id: ChapterId): boolean {
    if (this.off || !this.chapters[id]) return false;
    if (this.ch === id) { this.begin(); return true; }
    if (this.ch) this.seen.add(this.ch);
    this.seen.delete(id);
    this.openChapter(id, 0);
    return true;
  }

  /** Va droit à une étape du chapitre en cours (« Relier pour moi » saute le choix des gares) */
  jump(stepId: string) {
    const c = this.ch ? this.chapters[this.ch] : null, j = c ? c.steps.findIndex((s) => s.id === stepId) : -1;
    if (j < 0 || j === this.ci) return;
    this.ci = j;
    this.begin();
  }

  private openChapter(id: ChapterId, i: number) {
    this.ch = id;
    this.ci = clamp(i, 0, this.chapters[id]!.steps.length - 1);
    this.on = true;
    this.begin();
  }

  /** Affiche l'étape donnée de la suite principale (elle repart de zéro) */
  show(i: number) {
    if (this.off) return;
    this.i = clamp(i, 0, this.steps.length - 1);
    this.ch = null;
    this.on = this.guiding = true;
    this.end = undefined;
    this.begin();
  }

  /** L'étape affichée commence */
  private begin() {
    const s = this.cur;
    this.base = {};
    this.clicks.clear();
    s.begin?.();
    // accueil et « Regardez autour de vous » : rien en main (l'interface arme le feu de camp dans un village vide)
    if (this.looking && this.host.tools.tool === 'build') this.host.tools.setTool('none');
    this.ticks = s.check().map(() => false);
    this.doneAt = 0;
    this.key = '';
    this.save();
    // la bulle apparaît directement à sa place (sans glisser depuis la précédente)
    this.box.classList.add('fresh');
    this.update();
    requestAnimationFrame(() => this.box.classList.remove('fresh'));
  }

  next() {
    if (this.ch) {
      if (this.ci >= this.chapters[this.ch]!.steps.length - 1) this.endChapter(true);
      else { this.ci++; this.begin(); }
      return;
    }
    // une étape de pose terminée : l'outil rentre (sinon le prochain clic, sur « Suivant » ou à côté, poserait un bâtiment de trop)
    if (['fire', 'habitat', 'food'].includes(this.steps[this.i]?.id) && this.host.tools.tool === 'build') this.host.tools.setTool('none');
    // le feu de camp posé, le temps repart (il était arrêté le temps de regarder autour de soi)
    if (this.steps[this.i]?.id === 'fire' && this.host.time.paused) this.host.time.paused = false;
    if (this.i >= this.steps.length - 1) { this.finish(); return; }
    this.show(this.i + 1);
  }

  /** Un chapitre s'achève (`done` : fini ; sinon passé) : il ne revient plus ; la suite principale en cours reprend */
  private endChapter(done: boolean) {
    const id = this.ch!;
    this.seen.add(id);
    this.ch = null;
    this.onChapterEnd?.(id, done);
    if (this.guiding) { this.show(this.i); return; }
    this.hide();
  }

  /** Cache la bulle et met le tutoriel de côté (il reprendra à cette étape) ; les chapitres se taisent aussi */
  stop() {
    this.end = 'skip';
    this.ch = null;
    this.guiding = false;
    this.hide();
  }

  private hide() {
    this.on = false;
    this.box.hidden = this.ring.hidden = true;
    this.light(null);
    this.save();
  }

  /** « Passer » : le chapitre seul, ou tout le tutoriel */
  skip() {
    if (this.ch) { this.endChapter(false); return; }
    this.stop();
    if (this.host.time.paused) this.host.time.paused = false;
    this.ui.info(TUTO_TEXT.skipped);
  }

  /**
   * Le prologue à l'écran : le HUD réduit à ce que l'étape demande (`body.prologue`, `data-pro`, voir `style.css`), et la
   * marque dorée du bâtiment à poser (`tools.spot`). Le prologue fini dans une partie rejouée : le retour au vrai village
   */
  /** L'étape `i` de la suite principale est-elle une étape du prologue ? */
  private proAt(i: number) { return this.pro && (PROLOGUE_STEPS as readonly string[]).includes(this.steps[i]?.id); }

  private proSync() {
    const id = this.pro && this.on && this.guiding && !this.ch ? this.steps[this.i]?.id : undefined;
    const inPro = !!id && (PROLOGUE_STEPS as readonly string[]).includes(id);
    const body = document.body;
    body.classList.toggle('prologue', inPro);
    if (inPro) body.dataset.pro = id; else delete body.dataset.pro;
    const key = inPro && (id === 'fire' || id === 'habitat') ? `${id}|${this.ticks.join()}|${this.host.world.buildings.size}` : '';
    if (key !== this.spotKey) {
      this.spotKey = key;
      const sp = key ? prologueSpots(this.host.world) : null;
      this.spotNow = !sp ? null : id === 'fire' ? (this.ticks[0] ? null : sp.gather) : !this.ticks[0] ? sp.house : !this.ticks[1] ? sp.well : null;
      this.spotLook = !!this.spotNow;
    }
    this.host.tools.spot = this.spotNow;
    // une marque nouvelle hors de l'écran ou sous la barre du bas : la caméra glisse jusqu'à elle (en 1024 × 768, le point
    // d'eau tombait sous les onglets, essai du 9 déc. 2026)
    const mark = this.spotLook ? this.host.tools.spotRect(false) : null;
    if (mark && this.spotNow) {
      this.spotLook = false;
      const dock = [...document.querySelectorAll('#itemsWrap, #subcats, #modes')].map((e) => e.getBoundingClientRect()).filter((b) => b.height > 0);
      const floor = Math.min(innerHeight, ...dock.map((b) => b.top)) - 8;
      if (mark.bottom > floor || mark.top < 0 || mark.left < 0 || mark.right > innerWidth) {
        const sp = this.spotNow, S = KINDS[sp.kind].size, c = this.host.cam;
        c.goTo(sp.x + S / 2, sp.z + S / 2, c.dist);
      }
    }
    // une partie reprise au milieu du prologue s'ouvre en pause, mais le temps est caché : il repart (sauf aux étapes qui le tiennent)
    if (inPro && !this.proRan && !this.holdsPause) { this.proRan = true; this.host.time.paused = false; }
    // (passé à l'étape d'après la dernière du prologue, pas mis de côté)
    if (this.wasPro && !inPro && this.on && this.guiding && guidedOn()) {
      const T = TUTO_TEXT.prologue, S = TUTO_TEXT.settings, home = this.host.hasHome();
      void this.ui.ask(home ? T.doneHome : T.doneMenu, home ? S.home : S.homeMenu).then((yes) => { if (yes) this.host.backHome(); });
    }
    this.wasPro = inPro;
  }

  finish() {
    // le tutoriel fini, le temps ne reste pas arrêté : il repart à vitesse normale
    if (this.host.time.paused) { this.host.time.paused = false; this.host.time.speed = 1; }
    this.i = 0;
    this.end = 'done';
    this.guiding = false;
    this.hide();
    this.ui.info(TUTO_TEXT.finished);
    // la partie guidée finie : le joueur peut rentrer chez lui (ou continuer ici, le bouton reste dans les réglages)
    if (guidedOn()) {
      const T = TUTO_TEXT.settings, home = this.host.hasHome();
      void this.ui.ask(home ? T.doneHome : T.doneMenu, home ? T.home : T.homeMenu).then((yes) => { if (yes) this.host.backHome(); });
    }
  }

  /** « Recommencer » : la suite principale repart du début, et les chapitres se remontreront à leur heure */
  restart() {
    this.seen.clear();
    this.show(0);
  }

  /**
   * L'état du tutoriel pour la mesure d'audience (`audience.ts`) : l'étape en cours de la suite principale, `done` (fini),
   * `skip:<étape>` (mis de côté à cette étape), `off` (désactivé à l'accueil) ; rien au bac à sable, ni dans une partie
   * reprise sans état (ou un ancien état qui ne dit pas comment il s'est arrêté). Un chapitre en cours ne change rien
   */
  audienceState(): string | undefined {
    if (this.off) return undefined;
    if (this.guiding) return this.steps[this.i]?.id;
    if (this.menuOff) return 'off';
    if (this.end === 'done') return 'done';
    return this.end === 'skip' ? `skip:${this.steps[this.i]?.id}` : undefined;
  }

  /** L'état à enregistrer */
  private state(): TutoState {
    return {
      on: this.guiding, step: this.i, id: this.steps[this.i]?.id, end: this.end, seen: [...this.seen],
      ch: this.ch ? { id: this.ch, step: this.ci } : this.pending ?? undefined, off: this.menuOff || undefined,
    };
  }
  private save() { writeState(this.state()); }

  /** Coche ce que le joueur a fait, passe à l'étape suivante, place la bulle (appelé quatre fois par seconde) */
  update() {
    this.proSync();
    if (!this.on) return;
    // le tour du village d'un passage d'âge : la bulle se cache et rien n'avance, elle revient à la fin du tour
    if (document.body.classList.contains('ageTour')) { this.box.hidden = true; this.ring.hidden = true; this.light(null); return; }
    const chap = this.ch ? this.chapters[this.ch]! : null;
    // un chapitre devenu sans objet (les Enfers quittés, le portail refermé) s'achève
    if (chap?.live && !chap.live()) { this.endChapter(true); return; }
    const s = this.cur;
    // une étape qui n'a pas encore lieu : la bulle attend, cachée, sans rien cocher (le comptoir avant le Médiéval)
    if (s.wait?.()) { this.box.hidden = true; this.ring.hidden = true; this.light(null); return; }
    s.check().forEach((v, j) => { if (v) this.ticks[j] = true; });
    const all = this.ticks.filter(Boolean).length >= (s.need ?? this.ticks.length);
    if (all && !s.read) {
      if (!this.doneAt) this.doneAt = performance.now();
      else if (performance.now() - this.doneAt > 1000) {
        this.wasAt = this.box.hidden ? null : this.box.getBoundingClientRect();
        this.autoAt = performance.now();
        this.next();
        return;
      }
    }
    // une fenêtre ouverte (réglages, récit, décision) cache la bulle, sauf celle des expéditions à leur étape ; un chapitre
    // attend que le joueur soit là où il se passe ; la suite principale se cache sous terre et dans les Enfers ; tout se tait
    // pendant la bataille de l'archipel
    const ov = this.ui.root.querySelector('.overlay'), body = document.body.classList;
    const away = (!!ov && !((s.id === 'expeditions' || s.id === 'gear') && ov.querySelector('.expModal'))) || body.contains('photo') || body.contains('rivalWar') || (chap ? !!chap.away?.() : body.contains('under'));
    this.box.hidden = away;
    if (away) { this.ring.hidden = true; this.light(null); return; }
    this.render(s, all);
    this.place();
  }

  /**
   * L'élément montré. Une vignette du menu cachée hors de la rangée visible (le carrousel défile) : la flèche qui la fait
   * paraître, et la phrase qui le dit (`scroll`) ; vaut pour toutes les étapes, chapitres compris
   */
  private target(): { a: Element | null; scroll: string } {
    const a = this.cur.anchor(), items = a?.closest('#items');
    if (!a || !items || !(a as HTMLElement).dataset.kind) return { a, scroll: '' };
    const box = items.getBoundingClientRect(), r = a.getBoundingClientRect();
    const side = r.right > box.right + 2 ? 'itNext' : r.left < box.left - 2 ? 'itPrev' : null;
    const arrow = side ? this.ui.root.querySelector<HTMLButtonElement>(`#${side}`) : null;
    if (!arrow || arrow.disabled) return { a, scroll: '' };
    const k = (a as HTMLElement).dataset.kind as KindId, d = KINDS[k];
    const name = d ? d.names[Math.max(this.host.sim.age, d.minAge)] : k;
    return { a: arrow, scroll: TUTO_TEXT.scroll(side === 'itNext' ? '›' : '‹', name) };
  }

  /** l'élément montré (classe `tHi`, qui garde la barre ouverte ; l'anneau orange en pointillés l'entoure, une flèche au-dessus) */
  private lit: Element | null = null;
  private light(a: Element | null) {
    if (a === this.lit) return;
    this.lit?.classList.remove('tHi');
    this.lit = a;
    a?.classList.add('tHi');
  }

  /**
   * Ce que le tutoriel laisse bâtir : pendant les premières étapes, un bâtiment après l'autre (le reste est verrouillé, voir
   * `UI.lockOf`). Libre dès qu'il est fini, mis de côté, ou que le village compte déjà d'autres bâtiments
   */
  lock(k: KindId): string | null {
    if (!this.on) return null;
    const ok = GATE[this.cur.id as StepId];
    if (!ok || ok.includes(k)) return null;
    for (const b of this.host.world.buildings.values()) if (!GUIDED.has(b.kind)) return null;
    return TUTO_TEXT.locked;
  }

  private render(s: Step, all: boolean) {
    const T = TUTO_TEXT, st = s.t ?? T.steps[s.id as StepId], chap = this.ch ? this.chapters[this.ch]! : null;
    const n = chap ? chap.steps.length : this.steps.length, at = chap ? this.ci : this.i, last = at === n - 1;
    const tasks = s.tasks?.() ?? st.tasks, note = this.target().scroll || (s.note?.() ?? ''), more = s.more?.() ?? '', act = s.act?.() ?? null;
    // juste après un passage automatique, « Suivant » est grisé (`LATE_MS`) ; une étape finie, qui va passer seule, n'en a
    // pas : allumé à ce moment-là, il appelait le clic qui sautait l'étape suivante
    const hold = performance.now() - this.autoAt < LATE_MS;
    const key = `${this.ch}|${at}|${this.ticks.join()}|${all}|${note}|${more}|${act?.label}|${tasks.join()}|${hold}`;
    if (key === this.key) return;
    this.key = key;
    const fin = all && tasks.length > 0;
    const next = fin && !s.read ? '' : `<button class="tNext ${all ? 'active' : ''}"${hold ? ' disabled' : ''}>${last ? T.finish : s.read ? T.ok : T.next}</button>`;
    this.box.classList.toggle('done', fin);
    this.box.classList.toggle('chap', !!chap);
    this.body.innerHTML = `
      <div class="tHead"><span>${chap ? `${chap.title()} · ${at + 1} / ${n}` : this.proAt(at) ? T.prologueOf(at + 1, PROLOGUE_STEPS.length) : T.stepOf(at + 1, n)}</span>${fin ? `<b>${ic('check', 15, 2.6)} ${T.wellDone}</b>` : ''}</div>
      <h4>${st.title}</h4>
      <p>${fmt(s.text?.() ?? st.text)}</p>
      ${more ? `<p class="tMore">${more}</p>` : ''}
      ${note ? `<p class="tNote">${fmt(note)}</p>` : ''}
      <ul>${tasks.map((t, j) => `<li class="${this.ticks[j] ? 'ok' : ''}"><i>${this.ticks[j] ? ic('check', 13, 3) : ''}</i>${fmt(t)}</li>`).join('')}</ul>
      ${act ? `<button class="tAct">${act.label}</button>` : ''}
      <div class="tActs"><button class="tSkip">${chap ? T.skipChapter : T.skip}</button><span class="grow"></span>${next}</div>`;
  }

  /**
   * Place l'anneau autour de l'élément montré et la bulle à côté (dessous pour le haut de l'écran, dessus pour le bas, sinon
   * sur un côté), sans sortir de l'écran ; la pointe vise le milieu de l'élément. Sans élément : au centre, sous la barre du haut
   */
  private place() {
    // (les blocs de la barre du bas un par un : selon la largeur, ses colonnes se défont en `display: contents`)
    const DOCK = '#itemsWrap, #subcats, #modes, #quickL, #quickR, #viewBtns, #miniMap, #dockBottom, #homeBack.on';
    const box = this.box, ring = this.ring, W = innerWidth, H = innerHeight;
    const s = this.cur, a = this.target().a, r = a?.getBoundingClientRect();
    const seen = !!r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;
    // (une fiche que le joueur vient d'ouvrir place la bulle sans être entourée)
    const bare = seen && !!s.bare?.(a!);
    ring.hidden = !seen || bare;
    this.light(seen && !bare ? a : null);
    this.follow();
    const w = box.offsetWidth, h = box.offsetHeight;
    // ce que la bulle ne doit pas cacher : les panneaux ouverts (fiches, conditions de l'âge, fenêtres), le HUD, la barre du bas,
    // et, sans fenêtre ouverte, le milieu de l'écran, où la caméra pose le village (testeurs v6 : la bulle cachait le village,
    // les conditions de l'âge, la fiche du bâtiment, l'équipement à fabriquer, les onglets du bas)
    // (sans ce qui est caché par `visibility` : le HUD retiré du prologue comptait encore. `getClientRects` et pas
    // `offsetParent`, nul pour un bloc en `position: fixed` : la fiche du bâtiment (#info) n'était jamais évitée, essai du 9 déc. 2026)
    const rects = (q: string) => [...this.ui.root.querySelectorAll<HTMLElement>(q)].filter((e) => e !== box && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0 && b.height > 0);
    const blocks: Block[] = [
      // (la frise du front des Enfers aussi : la bulle de « Où attaquer » couvrait le portail et la première zone, testeur du
      // 26 nov. 2026)
      ...rects('#needInfo, #census, #selCard, #info, .expCard, #agePanel.open #ageReq, .overlay > .modal, #agePanel, #resPanel, #needsBox, #goalBox, #hudR, #msg, #railEdit.show, .tfrise, #troopBar .tmenu, #troopBar .ttool, ' + DOCK).map((b) => ({ r: b, k: 1 })),
      // les boutons d'une fenêtre ouverte (les cartes d'expédition, les façons de partir) : la bulle ne les couvre pas, quitte à
      // couvrir un texte (en 1024 × 768 elle cachait « Envoyer une équipe » et la façon la plus risquée, essai des Enfers B3)
      ...rects('.overlay button, .overlay .choice, .overlay [data-send]').map((b) => ({ r: b, k: 6 })),
    ];
    // la marque dorée du prologue au sol, que le joueur doit voir pour y poser son bâtiment, et le feu de camp déjà posé, le
    // cœur du campement (en 1024 × 768, la bulle le couvrait à moitié, essai du 9 déc. 2026)
    if (document.body.classList.contains('prologue')) {
      const t = this.host.tools, mark = t.spotRect();
      if (mark) blocks.push({ r: mark, k: 1 });
      for (const b of this.host.world.buildings.values()) {
        const r = b.kind === 'gather' ? t.screenRect(b.x, b.z, KINDS.gather.size) : null;
        if (r) blocks.push({ r, k: 1 });
      }
    }
    if (!this.ui.root.querySelector('.overlay')) blocks.push({ r: { left: W * 0.3, right: W * 0.7, top: H * 0.3, bottom: H * 0.68 }, k: 0.7 });
    // les places fixes, quand rien n'est montré ou que les côtés de l'élément sont pris : sous le HUD à droite et à gauche,
    // au-dessus de la barre du bas à gauche et à droite
    const hudB = Math.max(80, ...rects('#hud > *, #needsBox, #goalBox, #hudNotes, .tfrise').map((b) => b.bottom)) + 12;
    const dockT = Math.min(H - 8, ...rects(DOCK).map((b) => b.top)) - 12;
    const fixed: Spot[] = [
      { x: W - w - 12, y: hudB, side: '' }, { x: 12, y: hudB, side: '' },
      { x: 12, y: dockT - h, side: '' }, { x: W - w - 12, y: dockT - h, side: '' },
    ];
    // fenêtre ouverte : toutes les places de l'écran, de 48 px en 48 px (les côtés de l'élément et les coins ne suffisent plus
    // quand la fenêtre couvre presque tout)
    if (this.ui.root.querySelector('.overlay')) for (let y = 8; y <= H - h - 8; y += 48) for (let x = 8; x <= W - w - 8; x += 48) fixed.push({ x, y, side: '' });
    if (!seen) {
      const p = bestSpot(W, H, w, h, null, blocks, fixed);
      box.style.left = `${p.x}px`; box.style.top = `${p.y}px`;
      box.dataset.side = '';
      return;
    }
    const gap = 16, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // (un bouton dans une carte d'équipement ou de mission : toute la carte reste visible, son image et son nom)
    const card = a!.closest('.gear, .mission, .sCard')?.getBoundingClientRect() ?? r;
    const keep = { left: Math.min(r.left, card.left), right: Math.max(r.right, card.right), top: Math.min(r.top, card.top), bottom: Math.max(r.bottom, card.bottom) };
    const sides: Spot[] = [
      { x: cx - w / 2, y: keep.bottom + gap, side: 'below' }, { x: cx - w / 2, y: keep.top - gap - h, side: 'above' },
      { x: keep.right + gap, y: cy - h / 2, side: 'right' }, { x: keep.left - gap - w, y: cy - h / 2, side: 'left' },
    ];
    const p = bestSpot(W, H, w, h, keep, blocks, [...sides, ...fixed]);
    box.style.left = `${p.x}px`; box.style.top = `${p.y}px`;
    box.dataset.side = p.side;
    const vert = p.side === 'below' || p.side === 'above';
    this.arrow.style.left = vert ? `${clamp(cx - p.x, 20, w - 20)}px` : '';
    this.arrow.style.top = vert ? '' : `${clamp(cy - p.y, 20, h - 20)}px`;
  }

  /**
   * L'anneau doré suit l'élément montré à chaque image (le carrousel qui défile, une fenêtre qui s'ouvre) : placé quatre fois
   * par seconde avec un glissement, il restait à côté du liseré du bouton, deux cadres décalés (testeurs v6)
   */
  private followId = 0;
  private follow() {
    const fit = () => {
      const a = this.lit, ring = this.ring;
      if (!a || ring.hidden || !this.on || !a.isConnected) return false;
      const r = a.getBoundingClientRect();
      // l'élément caché sous une fenêtre ouverte par-dessus (le bouton Équipement sous la fenêtre de départ d'une expédition) :
      // pas d'anneau vide qui flotte au milieu de la fenêtre (testeur, 26 nov. 2026)
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const under = !!top && !a.contains(top) && !top.contains(a) && !!top.closest('.overlay') && !a.closest('.overlay')?.contains(top.closest('.overlay'));
      ring.style.visibility = under ? 'hidden' : '';
      ring.style.left = `${r.left - 6}px`; ring.style.top = `${r.top - 6}px`;
      ring.style.width = `${r.width + 12}px`; ring.style.height = `${r.height + 12}px`;
      ring.classList.toggle('below', r.top < 40);
      return true;
    };
    if (!fit() || this.followId) return;
    const tick = () => { this.followId = fit() ? requestAnimationFrame(tick) : 0; };
    this.followId = requestAnimationFrame(tick);
  }

  // ---------------- Réglages ----------------
  /** Sa ligne dans l'onglet Partie des réglages */
  settingsHtml() {
    const T = TUTO_TEXT.settings;
    const home = this.host.hasHome();
    // (pendant la partie guidée : le retour au vrai village d'abord)
    const back = guidedOn() ? `<div class="row"><button id="gTutoHome" class="active">${ic('house', 16)} ${home ? T.home : T.homeMenu}</button></div>
      <p class="hint">${home ? T.homeHint : T.homeHintNone}</p>` : '';
    const guided = `<div class="row"><button id="gTutoGuided">${ic('book', 16)} ${T.guided}</button></div>`;
    if (this.off) return `<h4>${T.title}</h4>${back}<p class="hint">${TUTO_TEXT.sandbox}</p>${guided}<p class="hint">${T.guidedHintSandbox}</p>`;
    return `<h4>${T.title}</h4>${back}
      <div class="row"><label>${T.label}</label><button id="gTuto" class="${this.on ? 'active' : ''}">${this.on ? T.on : T.off}</button><button id="gTutoRestart">${ic('restart', 16)} ${T.restart}</button></div>
      <p class="hint" id="gTutoHint">${this.settingsHint()}</p>
      ${guided}<p class="hint">${T.guidedHint}</p>`;
  }

  private settingsHint() {
    const T = TUTO_TEXT.settings, n = this.steps.length, title = TUTO_TEXT.steps[this.steps[this.i].id as StepId].title;
    if (this.ch) { const c = this.chapters[this.ch]!; return T.hintChap(c.title(), this.ci + 1, c.steps.length); }
    return this.on ? T.hintOn(this.i + 1, n, title) : this.i ? T.hintOff(this.i + 1, n, title) : T.hintNew;
  }

  /**
   * Activé : la bulle reprend là où on l'avait laissée (la fenêtre se ferme pour la laisser voir) ; « Recommencer » : au début,
   * dans ce village. « Nouvelle partie guidée » : une partie à part qui rejoue tout le tutoriel, sans toucher au village
   * (voir `Game.guidedGame`) ; « Retour à mon village » en sort
   */
  bindSettings(ov: HTMLElement, close: () => void) {
    const T = TUTO_TEXT.settings;
    ov.querySelector<HTMLButtonElement>('#gTutoGuided')!.onclick = () => this.host.guidedGame(guidedMode(this.host.world.difficulty));
    const home = ov.querySelector<HTMLButtonElement>('#gTutoHome');
    if (home) home.onclick = () => this.host.backHome();
    if (this.off) return;
    const b = ov.querySelector<HTMLButtonElement>('#gTuto')!;
    b.onclick = () => {
      if (!this.on) { close(); this.show(this.i); return; }
      this.stop();
      b.textContent = T.off;
      b.classList.remove('active');
      ov.querySelector('#gTutoHint')!.textContent = this.settingsHint();
    };
    ov.querySelector<HTMLButtonElement>('#gTutoRestart')!.onclick = () => { close(); this.restart(); };
  }
}
