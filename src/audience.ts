/**
 * Mesure d'audience anonyme (voir docs/mesure-audience.md) : combien de joueurs différents, combien de temps, jusqu'à quel âge.
 * Un identifiant de joueur tiré au hasard (gardé dans le localStorage), un identifiant par partie lancée, le nom de l'île, et un signal à
 * `POST /api/ping` à l'ouverture de la page (`sendVisit`, avant le chargement), au lancement d'une partie (avec le site d'où vient le
 * joueur, s'il vient d'un autre), à chaque passage d'âge et toutes les 60 s de jeu, onglet visible. Les signaux de partie portent aussi
 * l'état du tutoriel, les conditions remplies vers l'âge suivant, la taille du village (habitants, bâtiments, bois, pierre) et le
 * compte des expéditions par mission, la fluidité du jeu (images par seconde, réglage des graphismes, sorte de puce graphique) et,
 * si le jeu tombe en erreur, le message de l'erreur. Ni nom, ni empreinte.
 * Le temps ne compte qu'avec un geste du joueur dans les 2 dernières minutes. L'identifiant change au bout de 13 mois.
 * Le joueur peut la refuser (Paramètres › Divers) : l'identifiant est alors effacé. Rien ne part en développement ni dans les tests, sauf `?mesure` en
 * développement (le serveur de Vite renvoie alors /api vers `wrangler dev`, port 8787)
 */
import { VERSION } from './version';
import type { Lang } from './i18n';

const KEY = 'ceionia.audience';
/** secondes de jeu entre deux signaux */
export const PING_EVERY = 60;
/** pas de l'horloge (secondes) : un minuteur léger, sans lien avec les images */
const STEP = 5;
/** secondes sans geste du joueur (souris, clavier, toucher) au-delà desquelles le temps ne compte plus */
export const IDLE_AFTER = 120;
/** durée de vie de l'identifiant du joueur, en jours (13 mois) */
export const ID_DAYS = 396;

export type AudienceMode = 'normal' | 'sandbox' | 'hell' | 'isle';
export interface AudienceState {
  age(): number;
  mode(): AudienceMode;
  difficulty(): 'normal' | 'easy' | 'sandbox';
  lang(): Lang;
  /** la partie guidée, à part du vrai village (champ `g` du signal) */
  guided?(): boolean;
  /** le nom de l'île, choisi avec le blason */
  isle(): string;
  /** le peuple joué (`src/civ.ts`) : envoyé s'il n'est pas l'Europe (champ `v`) */
  civ?(): string;
  /** l'état du tutoriel (`Tutorial.audienceState`) : étape, `done`, `skip:<étape>`, `off` ; rien au bac à sable ou sans état */
  tuto?(): string | undefined;
  /**
   * les conditions remplies vers l'âge suivant et leur nombre (`Sim.ageProgress`), et les clés de celles qui manquent
   * (`ageKey` : « house », « exp:mammoth », « pop »…) ; null au dernier âge et au bac à sable
   */
  progress?(): { met: number; total: number; missing?: string[] } | null;
  /** le village : habitants, bâtiments (hors décorations), bois et pierre en réserve */
  village?(): { pop: number; buildings: number; wood: number; stone: number };
  /**
   * les expéditions par mission (`ExpState.tries`) : lancées, réussies, ratées, perdues, les plus utiles d'abord (celles de
   * l'âge du village) ; seules celles déjà lancées
   */
  expeditions?(): [string, number[]][];
  /**
   * la fluidité depuis le signal précédent : images par seconde en moyenne et part (0 à 100) des images sous 30 par seconde
   * (absentes si trop peu de jeu pour en juger), et le réglage des graphismes (`light` : « Auto » passé en mode léger)
   */
  /** la sorte de puce graphique (`chipOf` de render/gpu.ts) : `soft` sans carte graphique, `weak` modeste, `strong` ; jamais son nom */
  chip?(): 'soft' | 'weak' | 'strong';
  speed?(): { fps?: number; slow?: number; gfx: 'auto' | 'light' | 'high' | 'medium' | 'low' };
}
/** `at` : création de l'identifiant (ms) ; refus : `{ off: true }` sans identifiant */
interface Store { id?: string; at?: number; off?: boolean }

/** Un UUID v4 (avec `crypto.randomUUID` si le navigateur l'a) */
export function uuid(): string {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function read(): Store | null {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    return o && typeof o === 'object' ? o : null;
  } catch { return null; }
}
function write(s: Store) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } }
/**
 * L'identifiant du joueur : tiré la première fois, puis de nouveau au bout de `ID_DAYS` jours. Un identifiant sans date de
 * création (premier build de la mesure) prend la date du jour
 */
export function playerId(now = Date.now()): string {
  const s = read();
  if (s && typeof s.id === 'string' && !s.off) {
    if (typeof s.at !== 'number') { write({ id: s.id, at: now }); return s.id; }
    if (now - s.at < ID_DAYS * 86400e3) return s.id;
  }
  const id = uuid();
  write({ id, at: now });
  return id;
}

/** Le joueur a refusé la mesure */
export const audienceOff = (): boolean => !!read()?.off;
/** Refuse (l'identifiant est effacé) ou accepte de nouveau (un identifiant neuf sera tiré) */
export function setAudienceOff(off: boolean) {
  if (off) write({ off: true });
  else try { localStorage.removeItem(KEY); } catch { /* stockage indisponible */ }
}

/** La mesure part-elle ? En production seulement, ou avec `?mesure` en développement */
function wanted(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (import.meta.env.MODE === 'test') return false;
  if (import.meta.env.DEV) return new URLSearchParams(location.search).has('mesure');
  return import.meta.env.PROD;
}

/** conditions qui manquent envoyées au plus (le signal reste sous `MAX_BODY`, worker/ping.ts) */
export const MISSING_MAX = 16;
/** plus grand nombre d'habitants ou de bâtiments envoyé, et plus grande réserve (les bornes de `parsePing`, worker/ping.ts) */
export const COUNT_MAX = 100_000, STOCK_MAX = 1_000_000_000;
/** images par seconde envoyées au plus (`FPS_MAX`, worker/ping.ts) */
export const FPS_MAX = 500;
/** caractères du compte des expéditions au plus (champ `exp`) : le signal reste sous `MAX_BODY` */
export const EXP_CHARS = 300;
/** caractères du message d'une erreur au plus (champ `err`), et erreurs différentes signalées au plus par partie */
export const ERR_CHARS = 120, ERR_MAX = 5;
const bound = (v: number, max: number) => Math.max(0, Math.min(max, Math.floor(v) || 0));

/** Le signal envoyé (voir `worker/ping.ts` › `Ping`) */
export function payload(player: string, session: string, kind: 'start' | 'tick' | 'age', seconds: number, st: AudienceState, launch?: 'new' | 'continue', from?: string, bug?: string) {
  const o: Record<string, unknown> = {
    p: player, s: session, k: kind, t: Math.max(0, Math.round(seconds)), a: st.age(), m: st.mode(), d: st.difficulty(), l: st.lang(),
    b: VERSION, n: st.isle(),
  };
  if (launch) o.r = launch;
  if (st.guided?.()) o.g = 1;
  const people = st.civ?.();
  if (people && people !== 'europe') o.v = people;
  if (launch && from) o.f = from;
  const u = st.tuto?.(), c = st.progress?.();
  if (u) o.u = u;
  // (les conditions qui manquent : des clés courtes séparées par des virgules, `MISSING_MAX` au plus ; vide, toutes remplies)
  if (c) {
    o.c = c.met; o.q = c.total;
    if (c.missing) {
      // (300 caractères au plus : le signal reste sous la taille que le serveur accepte)
      const x = c.missing.slice(0, MISSING_MAX);
      while (x.join(',').length > 300) x.pop();
      o.x = x.join(',');
    }
  }
  // le village : de quoi voir si le joueur bâtit encore ou s'il piétine (habitants, bâtiments, bois, pierre)
  const v = st.village?.();
  if (v) { o.hab = bound(v.pop, COUNT_MAX); o.bat = bound(v.buildings, COUNT_MAX); o.bois = bound(v.wood, STOCK_MAX); o.pierre = bound(v.stone, STOCK_MAX); }
  // les expéditions : « mammoth:2.0.1.1 » (lancées, réussies, ratées, perdues), les premières d'abord, `EXP_CHARS` au plus
  const parts: string[] = [];
  let len = 0;
  for (const [id, t] of st.expeditions?.() ?? []) {
    const p = `${id}:${t.map((x) => bound(x, 9999)).join('.')}`;
    if (len + p.length + 1 > EXP_CHARS) break;
    parts.push(p); len += p.length + 1;
  }
  if (parts.length) o.exp = parts.join(',');
  // la fluidité (au lancement, rien n'est encore mesuré)
  const f = kind === 'start' ? undefined : st.speed?.();
  if (f) {
    o.gfx = f.gfx;
    if (f.fps !== undefined && f.slow !== undefined) { o.ips = Math.min(FPS_MAX, Math.max(1, Math.round(f.fps))); o.lent = bound(Math.round(f.slow), 100); }
  }
  const chip = st.chip?.();
  if (chip) o.puce = chip;
  // (une erreur du jeu : le signal part tout de suite, avec son message)
  if (bug) o.err = bug.slice(0, ERR_CHARS);
  return JSON.stringify(o);
}

/** Le signal de visite : la page ouverte, sans partie (voir `worker/ping.ts` › `Visit`) */
export function visitPayload(player: string, lang: Lang, from?: string) {
  const o: Record<string, unknown> = { p: player, k: 'visit', l: lang, b: VERSION };
  if (from) o.f = from;
  return JSON.stringify(o);
}

/** Le site du jeu, où vit le Worker de la mesure */
export const HOME = 'https://ceionia.cantin-roquier.workers.dev/';

/**
 * Où part le signal : à côté de la page sur le site du jeu et en développement (Vite renvoie /api vers `wrangler dev`) ;
 * depuis un portail (itch.io sert le jeu sur html.itch.zone), vers le Worker du site
 */
export function pingUrl(href: string): string {
  const u = new URL(href);
  const here = u.origin === new URL(HOME).origin || u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  return here ? new URL('api/ping', href).href : new URL('api/ping', HOME).href;
}

/** Cette page est-elle le jeu servi par itch.io (html.itch.zone, dans le cadre de sa page) ? */
export function onItch(href: string): boolean {
  try { return /(^|\.)itch\.(zone|io)$/.test(new URL(href).hostname); } catch { return false; }
}

/**
 * Le site d'où vient le joueur (« youtube.com »), d'après `document.referrer` : seulement l'hôte, et rien s'il vient de la
 * même page ou s'il joue sur itch.io (la page d'itch.io qui contient le jeu ne dit rien de plus)
 */
export function referrerHost(referrer: string, href: string): string {
  try {
    if (!referrer) return '';
    const from = new URL(referrer).hostname.replace(/^www\./, ''), here = new URL(href).hostname.replace(/^www\./, '');
    if (from === here || onItch(href)) return '';
    return from;
  } catch { return ''; }
}

function send(body: string) {
  try {
    const url = pingUrl(location.href);
    // (texte brut : pas de requête préalable du navigateur ; aucune erreur visible si le serveur ne répond pas)
    if (navigator.sendBeacon?.(url, new Blob([body], { type: 'text/plain' }))) return;
    void fetch(url, { method: 'POST', body, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {});
  } catch { /* rien */ }
}

/**
 * La page vient de s'ouvrir (appelé au tout début de `boot`, avant le chargement des modèles) : un signal de visite, pour
 * compter ceux qui ouvrent la page sans jamais lancer de partie. Rien si refusée, en développement ou dans les tests
 */
export function sendVisit(lang: Lang) {
  if (!wanted() || audienceOff()) return;
  send(visitPayload(playerId(), lang, referrerHost(document.referrer, location.href)));
}

export interface Audience { ageUp(): void; bug(text: string): void; stop(): void }

/**
 * Lance la mesure pour une partie : un signal de lancement, puis toutes les `PING_EVERY` secondes d'onglet visible, et à
 * chaque passage d'âge (`ageUp`). L'onglet caché : le temps restant part, le compte s'arrête. Rien si refusée
 */
export function startAudience(st: AudienceState, launch: 'new' | 'continue'): Audience | null {
  if (!wanted() || audienceOff()) return null;
  const player = playerId(), session = uuid();
  let acc = 0, last = performance.now(), seen = last;
  // (le dernier geste du joueur : un joueur parti l'onglet ouvert ne compte plus au bout de `IDLE_AFTER` s)
  const onInput = () => { seen = performance.now(); };
  const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;
  for (const e of INPUTS) window.addEventListener(e, onInput, { passive: true, capture: true });
  const visible = () => document.visibilityState === 'visible';
  // (le refus coché pendant la partie arrête tout de suite les envois)
  const from = referrerHost(document.referrer, location.href);
  const out = (kind: 'start' | 'tick' | 'age', sec: number, r?: 'new' | 'continue', bug?: string) => { if (!audienceOff()) send(payload(player, session, kind, sec, st, r, from, bug)); };
  const bugs = new Set<string>();
  const tick = () => {
    const t = performance.now(), dt = (t - last) / 1000;
    last = t;
    // (un minuteur en retard, ordinateur en veille : au plus deux pas comptés)
    if (visible() && t - seen < IDLE_AFTER * 1000) acc += Math.min(dt, STEP * 2);
    if (acc >= PING_EVERY) { out('tick', acc); acc = 0; }
  };
  const onVis = () => {
    if (visible()) { last = performance.now(); return; }
    tick();
    if (acc >= 1) { out('tick', acc); acc = 0; }
  };
  out('start', 0, launch);
  const timer = setInterval(tick, STEP * 1000);
  document.addEventListener('visibilitychange', onVis);
  return {
    ageUp() { tick(); out('age', acc); acc = 0; },
    // (chaque erreur une fois, `ERR_MAX` au plus : une erreur à chaque image n'inonde pas le serveur)
    bug(text) {
      if (!text || bugs.has(text) || bugs.size >= ERR_MAX) return;
      bugs.add(text);
      tick(); out('tick', acc, undefined, text); acc = 0;
    },
    stop() {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
      for (const e of INPUTS) window.removeEventListener(e, onInput, { capture: true });
    },
  };
}
