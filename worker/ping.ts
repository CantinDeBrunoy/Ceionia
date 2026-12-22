/**
 * Mesure d'audience : la forme d'un signal du jeu et sa validation (voir docs/mesure-audience.md).
 * Aucun champ personnel : un identifiant de joueur tiré au hasard par le navigateur, un identifiant de partie, et l'état du jeu.
 * Pur (sans D1 ni Request) : testé dans tests/mesureAudience.test.ts
 */

/** les âges du jeu, dans l'ordre de `AGES` (src/build/catalog.ts) */
export const AGE_NAMES = ['Préhistoire', 'Antiquité', 'Médiéval', 'Industriel', 'Moderne', 'Futuriste'];
export const KINDS = ['start', 'tick', 'age'] as const;
export const MODES = ['normal', 'sandbox', 'hell', 'isle'] as const;
export const DIFFS = ['normal', 'easy', 'sandbox'] as const;
/** les langues du jeu (`LANGS` de src/i18n/index.ts : un test les compare) */
export const LANGS = ['fr', 'en', 'id'] as const;
/** les étapes de la suite principale du tutoriel, dans l'ordre (`TUTO_TEXT.steps` de src/ui/tutorial.ts, un test les compare) */
export const TUTO_STEPS = ['welcome', 'camera', 'fire', 'habitat', 'food', 'road', 'time', 'ages', 'gear', 'expeditions'] as const;

export type PingKind = (typeof KINDS)[number];
export interface Ping {
  /** joueur : UUID tiré au hasard, gardé dans le localStorage */
  p: string;
  /** partie : UUID tiré à chaque lancement */
  s: string;
  /** start : lancement d'une partie ; tick : signal de la minute ; age : passage d'âge */
  k: PingKind;
  /** secondes jouées (onglet visible) depuis le signal précédent */
  t: number;
  /** âge du village (indice de `AGE_NAMES`) */
  a: number;
  m: (typeof MODES)[number];
  d: (typeof DIFFS)[number];
  l: (typeof LANGS)[number];
  /** version du build */
  b: string;
  /** au lancement : partie neuve ou reprise */
  r?: 'new' | 'continue';
  /** 1 : la partie guidée (« Nouvelle partie guidée », à part du vrai village) ; absent : une partie ordinaire */
  g?: 1;
  /** le nom de l'île, choisi par le joueur avec son blason (absent des premiers builds) */
  n?: string;
  /** le peuple joué s'il n'est pas l'Europe (`src/civ.ts`) ; absent : l'Europe, et toutes les parties d'avant la 0.0.17 */
  v?: (typeof PEOPLES)[number];
  /** au lancement : l'hôte du site d'où vient le joueur (`document.referrer`), s'il en vient d'un autre (« youtube.com ») */
  f?: string;
  /**
   * l'état du tutoriel : l'étape en cours (`welcome` … `expeditions`), `done` (fini), `skip:<étape>` (passé à cette étape),
   * `off` (désactivé à l'accueil) ; absent au bac à sable, dans une partie reprise sans état, et dans les builds d'avant 0.0.9
   */
  u?: string;
  /** les conditions remplies vers l'âge suivant, et leur nombre (`Sim.ageProgress`) ; absentes au dernier âge et au bac à sable */
  c?: number;
  q?: number;
  /**
   * les conditions de l'âge suivant qui manquent encore : des clés stables séparées par des virgules (« house,exp:mammoth »,
   * `ageKey` de src/sim/sim.ts), vide quand tout est rempli ; seulement avec `c` et `q`, absentes avant la version 0.0.12
   */
  x?: string[];
  /** le village : habitants, bâtiments (hors décorations), bois et pierre en réserve ; absents avant la version 0.0.16 */
  hab?: number;
  bat?: number;
  bois?: number;
  pierre?: number;
  /**
   * les expéditions par mission (« mammoth:2.0.1.1 » : lancées, réussies, ratées, perdues), seulement celles déjà lancées ;
   * absent avant la version 0.0.16 ou sans expédition
   */
  exp?: Record<string, number[]>;
  /**
   * la fluidité depuis le signal précédent : images par seconde en moyenne, et part (0 à 100) des images affichées à moins de
   * 30 par seconde ; absentes au lancement, avant la version 0.1.6, ou sans assez de jeu pour en juger
   */
  ips?: number;
  lent?: number;
  /** le réglage des graphismes ; `light` : « Auto » passé de lui-même en mode léger */
  gfx?: (typeof GFX)[number];
  /** la sorte de puce graphique (`chipOf` de src/render/gpu.ts) : sans carte graphique, modeste, solide ; absente avant la version 0.1.10 */
  puce?: (typeof CHIPS)[number];
  /** le message d'une erreur du jeu, court ; le signal part tout de suite, une fois par erreur différente */
  err?: string;
}

/** Le signal de visite : la page vient de s'ouvrir, avant le chargement et sans partie (joueur, langue, version, site d'où il vient) */
export interface Visit {
  k: 'visit';
  p: string;
  l: (typeof LANGS)[number];
  b: string;
  f?: string;
}

/** taille maximale d'un signal, en octets (600 avant la version 0.0.16 : le village et les expéditions ; 1 000 avant la 0.1.10 : l'erreur) */
export const MAX_BODY = 1300;
/** secondes créditées au plus par signal (un signal par minute, un peu de marge pour un onglet lent) */
export const MAX_SECONDS = 120;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const VERSION = /^[A-Za-z0-9._-]{1,32}$/;
/** longueur maximale du nom de l'île (`ISLE_MAX`, src/sim/blason.ts) */
export const ISLE_MAX = 22;
/** Le nom de l'île nettoyé comme dans le jeu (`readIsleName`) : sans caractère de contrôle ni chevron, 22 caractères au plus ; vide : aucun */
export function cleanIsle(v: unknown): string {
  if (typeof v !== 'string') return '';
  return [...v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, ISLE_MAX).join('').trim();
}
/** Un hôte lisible (« youtube.com ») : minuscules, sans « www. » ; vide s'il ne ressemble pas à un nom de site */
export function cleanHost(v: unknown): string {
  if (typeof v !== 'string') return '';
  const h = v.trim().toLowerCase().replace(/^www\./, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) && h.length <= 64 ? h : '';
}
const TUTO = /^(skip:)?[a-z][A-Za-z]{0,23}$/;
/** L'état du tutoriel lu d'un signal ; vide s'il est illisible (jamais une raison de refuser le signal) */
export function cleanTuto(v: unknown): string {
  return typeof v === 'string' && TUTO.test(v) ? v : '';
}
/**
 * Jusqu'où le joueur est allé dans le tutoriel : le rang de l'étape (0 pour `welcome`), celui de l'étape où il l'a passé,
 * `TUTO_STEPS.length` s'il l'a fini ; null désactivé, absent ou inconnu
 */
export function tutoRank(u: string | undefined): number | null {
  if (!u || u === 'off') return null;
  if (u === 'done') return TUTO_STEPS.length;
  const i = (TUTO_STEPS as readonly string[]).indexOf(u.startsWith('skip:') ? u.slice(5) : u);
  return i >= 0 ? i : null;
}
/** une clé de condition d'âge (`ageKey`) : un genre de bâtiment, `exp:<mission>`, ou `pop`, `ore`… */
const COND_KEY = /^(exp:)?[a-z][A-Za-z0-9]{0,23}$/;
/** conditions qui manquent gardées au plus par signal */
export const MISSING_MAX = 16;
/** Les conditions qui manquent lues d'un signal (`x`), sans doublon ; null si le champ n'est pas un texte */
export function cleanMissing(v: unknown): string[] | null {
  if (typeof v !== 'string' || v.length > 400) return null;
  return [...new Set(v.split(',').filter((k) => COND_KEY.test(k)))].slice(0, MISSING_MAX);
}
/** bornes des chiffres du village : habitants et bâtiments, réserves de bois et de pierre (`COUNT_MAX`, `STOCK_MAX` de src/audience.ts) */
export const COUNT_MAX = 100_000, STOCK_MAX = 1_000_000_000;
/** missions gardées au plus par signal, et compte le plus haut d'une case */
export const EXP_MAX = 24, EXP_COUNT_MAX = 9999;
const EXP_ENTRY = /^([a-z][A-Za-z0-9]{0,23}):(\d{1,4})\.(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/;
/**
 * Le compte des expéditions lu d'un signal (`exp`) : par mission, lancées, réussies, ratées, perdues. Une entrée illisible est
 * laissée de côté (jamais une raison de refuser le signal) ; null si le champ n'est pas un texte ou ne donne rien
 */
export function cleanExp(v: unknown): Record<string, number[]> | null {
  if (typeof v !== 'string' || v.length > 400) return null;
  const out: Record<string, number[]> = Object.create(null);
  let n = 0;
  for (const e of v.split(',')) {
    const m = EXP_ENTRY.exec(e);
    if (!m || out[m[1]]) continue;
    out[m[1]] = [m[2], m[3], m[4], m[5]].map(Number);
    if (++n >= EXP_MAX) break;
  }
  return n ? out : null;
}
/** les sortes de puce graphique, et la longueur du message d'une erreur (`ERR_CHARS` de src/audience.ts) */
export const CHIPS = ['soft', 'weak', 'strong'] as const;
export const ERR_CHARS = 120;
/** Le message d'une erreur lu d'un signal, sur une ligne et sans chevron ; vide s'il est illisible */
export function cleanErr(v: unknown): string {
  if (typeof v !== 'string') return '';
  return [...v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, ERR_CHARS).join('').trim();
}
const count = (v: unknown, max: number) => v === undefined || (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max);
/** images par seconde gardées au plus, et réglages des graphismes */
export const FPS_MAX = 500;
export const GFX = ['auto', 'light', 'high', 'medium', 'low'] as const;
/** Les peuples jouables autres que l'Europe (`src/civ.ts` › `CIVS`) */
export const PEOPLES = ['polynesiens'] as const;
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

/** Le signal lu d'un texte JSON (une visite, ou un signal de partie), ou la raison du refus */
export function parsePing(text: string): Ping | Visit | string {
  if (text.length > MAX_BODY) return 'trop long';
  let o: any;
  try { o = JSON.parse(text); } catch { return 'JSON illisible'; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return 'pas un objet';
  if (typeof o.p !== 'string' || !UUID.test(o.p)) return 'joueur';
  // (la visite, à l'ouverture de la page : ni partie, ni âge, ni temps)
  if (o.k === 'visit') {
    if (!oneOf(LANGS, o.l)) return 'langue';
    if (typeof o.b !== 'string' || !VERSION.test(o.b)) return 'version';
    const v: Visit = { k: 'visit', p: o.p, l: o.l, b: o.b };
    const f = cleanHost(o.f);
    if (f) v.f = f;
    return v;
  }
  if (typeof o.s !== 'string' || !UUID.test(o.s)) return 'partie';
  if (!oneOf(KINDS, o.k)) return 'type';
  if (!Number.isInteger(o.t) || o.t < 0 || o.t > 3600) return 'secondes';
  if (!Number.isInteger(o.a) || o.a < 0 || o.a >= AGE_NAMES.length) return 'âge';
  if (!oneOf(MODES, o.m)) return 'mode';
  if (!oneOf(DIFFS, o.d)) return 'difficulté';
  if (!oneOf(LANGS, o.l)) return 'langue';
  if (typeof o.b !== 'string' || !VERSION.test(o.b)) return 'version';
  if (o.r !== undefined && o.r !== 'new' && o.r !== 'continue') return 'lancement';
  if (o.g !== undefined && o.g !== 1) return 'partie guidée';
  // (le village : des entiers positifs bornés, ou rien)
  if (!count(o.hab, COUNT_MAX) || !count(o.bat, COUNT_MAX) || !count(o.bois, STOCK_MAX) || !count(o.pierre, STOCK_MAX)) return 'village';
  const ping: Ping = { p: o.p, s: o.s, k: o.k, t: o.t, a: o.a, m: o.m, d: o.d, l: o.l, b: o.b };
  if (o.r) ping.r = o.r;
  if (o.g === 1) ping.g = 1;
  // (un peuple inconnu ne fait pas refuser le signal : la partie compte pour l'Europe)
  if (oneOf(PEOPLES, o.v)) ping.v = o.v;
  // (un nom illisible ne fait pas refuser le signal : il est seulement laissé de côté)
  const n = cleanIsle(o.n);
  if (n) ping.n = n;
  // (de même pour le site d'où vient le joueur)
  const f = cleanHost(o.f);
  if (f) ping.f = f;
  // (l'état du tutoriel et les conditions de l'âge : illisibles, laissés de côté)
  const u = cleanTuto(o.u);
  if (u) ping.u = u;
  if (Number.isInteger(o.c) && Number.isInteger(o.q) && o.q > 0 && o.q <= 64 && o.c >= 0 && o.c <= o.q) {
    ping.c = o.c; ping.q = o.q;
    // (les conditions qui manquent, seulement avec leur compte : une clé illisible est laissée de côté)
    const x = cleanMissing(o.x);
    if (x) ping.x = x;
  }
  if (o.hab !== undefined) ping.hab = o.hab;
  if (o.bat !== undefined) ping.bat = o.bat;
  if (o.bois !== undefined) ping.bois = o.bois;
  if (o.pierre !== undefined) ping.pierre = o.pierre;
  // (les expéditions : une entrée illisible est laissée de côté)
  const e = cleanExp(o.exp);
  if (e) ping.exp = e;
  // (la fluidité : illisible, laissée de côté)
  if (Number.isInteger(o.ips) && o.ips > 0 && o.ips <= FPS_MAX && Number.isInteger(o.lent) && o.lent >= 0 && o.lent <= 100) { ping.ips = o.ips; ping.lent = o.lent; }
  if (oneOf(GFX, o.gfx)) ping.gfx = o.gfx;
  // (la puce et l'erreur : illisibles, laissées de côté)
  if (oneOf(CHIPS, o.puce)) ping.puce = o.puce;
  const err = cleanErr(o.err);
  if (err) ping.err = err;
  return ping;
}

/**
 * Les secondes créditées pour un signal : celles annoncées, bornées par `MAX_SECONDS` et par le temps réel écoulé depuis le
 * dernier signal de la partie (plus 10 s de marge). Un signal de lancement ne compte rien
 */
export function creditedSeconds(ping: Pick<Ping, 'k' | 't'>, now: number, last: number): number {
  if (ping.k === 'start') return 0;
  const s = Math.min(ping.t, MAX_SECONDS, Math.max(0, now - last) + 10);
  return Math.max(0, Math.floor(s));
}

/** Plafonds par jour (heure de Paris) : au-delà, les nouveaux joueurs ou les nouvelles parties sont refusés jusqu'au lendemain */
export const MAX_NEW_PLAYERS_DAY = 3000;
export const MAX_NEW_SESSIONS_DAY = 15000;
/** et les nouvelles pages ouvertes (un joueur qui ouvre la page pour la première fois) */
export const MAX_NEW_VISITS_DAY = 5000;
/** Durée de conservation : l'identifiant du joueur est retiré, et les données effacées, après 13 mois (396 jours) */
export const KEEP_DAYS = 396;

// (un seul formateur pour tout le module : en créer un par appel coûte des dizaines de microsecondes)
const PARIS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function parisParts(sec: number) {
  const o: Record<string, string> = {};
  for (const p of PARIS.formatToParts(new Date(sec * 1000))) o[p.type] = p.value;
  return o;
}
/** Le jour (AAAA-MM-JJ) d'un instant en secondes, à l'heure de Paris */
export function parisDay(sec: number): string {
  const o = parisParts(sec);
  return `${o.year}-${o.month}-${o.day}`;
}
/** L'instant (secondes) du dernier minuit à Paris */
export function parisMidnight(sec: number): number {
  const o = parisParts(sec);
  return sec - (Number(o.hour) * 3600 + Number(o.minute) * 60 + Number(o.second));
}

/** Le corps d'une requête lu au plus `max` octets (nul au-delà, sans tout lire), avec ou sans `content-length` */
export async function readBody(body: ReadableStream<Uint8Array> | null, max: number): Promise<string | null> {
  if (!body) return '';
  const reader = body.getReader(), parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { await reader.cancel().catch(() => {}); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.byteLength; }
  return new TextDecoder().decode(all);
}
