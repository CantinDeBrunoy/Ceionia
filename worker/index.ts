/**
 * Le Worker de Ceionia : la mesure d'audience (`POST /api/ping`) et son back-office (`/bo`). Tout le reste est servi par
 * les fichiers statiques de `dist` sans passer par ce code (`assets.run_worker_first` de wrangler.jsonc), sauf une adresse
 * sans fichier (`assets.not_found_handling: none`), qui arrive ici (`missing`). Sans base D1
 * branchée, les signaux sont acceptés et ignorés, et `/bo` le dit : le jeu se déploie avant la base.
 * Voir docs/mesure-audience.md
 */
import { creditedSeconds, KEEP_DAYS, MAX_BODY, MAX_NEW_PLAYERS_DAY, MAX_NEW_SESSIONS_DAY, MAX_NEW_VISITS_DAY, parisDay, parisMidnight, parsePing, readBody, tutoRank, type Ping, type Visit } from './ping';
import { ceioniaViews, loadReport, purge, recordItchViews, setPlayerName } from './stats';
import { connectedPage, loginPage, noDbPage, reportPage } from './bo';
import { isLang, TEXTS, type Lang } from './boText';
import { AUTHOR, authorizeUrl, cookieOf, LANG_COOKIE, setLangCookie, githubAccountId, newSession, newState, readerIds, sessionRole, SESSION_DAYS, setCookie, setStateCookie, STATE_COOKIE, STATE_SECONDS, stateMatches, type GitHubApp, type Role, type Secrets } from './auth';
import type { D1Database, RateLimit } from './d1';

export interface Env {
  /** la base (absente tant qu'elle n'est pas créée et déclarée dans wrangler.jsonc) */
  DB?: D1Database;
  /** l'application OAuth GitHub du back-office (secrets Wrangler) */
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** l'identifiant numérique du seul compte GitHub admis (variable de wrangler.jsonc) : le login, lui, peut changer */
  BO_GITHUB_ID?: string;
  /**
   * les comptes GitHub en lecture seule (identifiants numériques séparés par des virgules ; vide par défaut) : le rapport
   * sans les noms donnés par l'auteur, rien à écrire
   */
  BO_READER_IDS?: string;
  /** sel des sessions (secret Wrangler) : le changer déconnecte tout le monde */
  BO_SALT?: string;
  /** débit par joueur (identifiant tiré au hasard) */
  PING_LIMIT?: RateLimit;
  /** débit par adresse IP : la clé ne vit qu'en mémoire chez Cloudflare, elle n'est jamais écrite */
  PING_IP?: RateLimit;
  /** connexions au back-office (/bo/login et /bo/callback), par adresse IP (en mémoire seulement) */
  BO_LOGIN?: RateLimit;
  /** la clé d'API d'itch.io de l'auteur (secret Wrangler, facultatif) : le relevé des vues de la page du jeu */
  ITCH_API_KEY?: string;
}

/** le relevé des vues d'itch.io, juste après minuit UTC (wrangler.jsonc) ; l'autre tâche de la nuit est l'effacement */
// (pas exportée : `wrangler dev` refuse de démarrer quand le fichier du Worker exporte un texte)
const ITCH_CRON = '5 0 * * *';

/** Relève le total des vues de la page itch.io et le garde ; faux si l'API ne répond pas ou ne connaît pas le jeu */
export async function itchSnapshot(db: D1Database, key: string, now: number, get: (url: string, init: RequestInit) => Promise<Response> = (u, i) => fetch(u, i)): Promise<boolean> {
  const r = await get('https://api.itch.io/profile/games', { headers: { authorization: `Bearer ${key}` } });
  if (!r.ok) return false;
  const total = ceioniaViews(await r.json());
  if (total === null) return false;
  await recordItchViews(db, now, total);
  return true;
}

const nowSec = () => Math.floor(Date.now() / 1000);
const empty = (status: number, headers: Record<string, string> = {}) => new Response(null, { status, headers });
const html = (body: string, status = 200, extra: Record<string, string> = {}) => new Response(body, {
  status,
  headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'", ...extra },
});
/** l'adresse IP, seulement comme clé des limiteurs (en mémoire chez Cloudflare) : elle n'est ni écrite ni enregistrée */
const ipKey = (req: Request) => req.headers.get('cf-connecting-ip') ?? 'inconnue';
const allowed = async (rl: RateLimit | undefined, key: string) => !rl || (await rl.limit({ key })).success;

export type PingResult = 'ok' | 'conflit' | 'inconnue' | 'plafond';

/**
 * Enregistre un signal : le joueur, sa partie et son jour, en une seule transaction. Seul un signal de lancement crée une
 * partie (et ne crédite rien) ; un autre signal d'une partie inconnue est refusé. Les créations ont un plafond par jour
 */
export async function recordPing(db: D1Database, ping: Ping, now: number, source: string | null = null, country: string | null = null): Promise<PingResult> {
  const sess = await db.prepare('SELECT player, last_at, max_age FROM sessions WHERE id = ?1').bind(ping.s).first<{ player: string; last_at: number; max_age: number }>();
  if (sess && sess.player !== ping.p) return 'conflit';
  if (!sess) {
    if (ping.k !== 'start') return 'inconnue';
    const c = await db.prepare(`SELECT (SELECT COUNT(*) FROM sessions WHERE started_at >= ?1) AS s, (SELECT COUNT(*) FROM players WHERE first_at >= ?1) AS p,
      EXISTS (SELECT 1 FROM players WHERE id = ?2) AS known`).bind(parisMidnight(now), ping.p).first<{ s: number; p: number; known: number }>();
    if (!c || c.s >= MAX_NEW_SESSIONS_DAY || (!c.known && c.p >= MAX_NEW_PLAYERS_DAY)) return 'plafond';
  }
  const sec = sess ? creditedSeconds(ping, now, sess.last_at) : 0;
  // (au bac à sable, l'âge de départ se choisit : il ne dit pas où le joueur s'est arrêté)
  const age = ping.m === 'sandbox' || ping.d === 'sandbox' ? -1 : ping.a;
  // (le signal d'un changement d'âge porte le temps joué avant lui : il va à l'âge d'avant)
  const spentIn = age < 0 ? -1 : ping.k === 'age' && sess ? sess.max_age : age;
  await db.batch([
    // (le nom de l'île : le dernier reçu, sur le joueur et sur la partie ; un signal sans nom garde l'ancien)
    // (la source : sur le joueur, la première connue ; sur la partie, celle de son lancement ; le pays de même)
    db.prepare(`INSERT INTO players (id, first_at, last_at, seconds, max_age, lang, version, sessions, isle, source, country) VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
      ON CONFLICT (id) DO UPDATE SET last_at = excluded.last_at, seconds = seconds + excluded.seconds, max_age = MAX(max_age, excluded.max_age),
      lang = excluded.lang, version = excluded.version, sessions = sessions + excluded.sessions, isle = COALESCE(excluded.isle, isle),
      source = COALESCE(source, excluded.source), country = COALESCE(country, excluded.country)`)
      .bind(ping.p, now, sec, age, ping.l, ping.b, sess ? 0 : 1, ping.n ?? null, source, country),
    // (le tutoriel : le dernier état reçu, et l'étape la plus loin atteinte ; les conditions de l'âge : les dernières reçues.
    // Un signal qui ne les porte pas, d'un build d'avant, garde les anciennes)
    // (la fluidité : la moyenne des signaux qui la portent ; le réglage des graphismes : le dernier)
    // (la puce : la dernière reçue ; les erreurs : leur nombre, et le message de la dernière)
    // (la partie guidée : marquée dès qu'un de ses signaux le dit)
    // (le village : le dernier reçu, et celui du premier signal qui le portait ; les expéditions : les comptes reçus remplacent les leurs, les autres missions gardent
    // les anciens, `json_patch`)
    db.prepare(`INSERT INTO sessions (id, player, started_at, last_at, seconds, start_age, max_age, mode, difficulty, launch, version, isle, source, tuto, tuto_rank, cond_met, cond_total, guided, cond_missing,
      pop, buildings, wood, stone, expeditions, pop_start, buildings_start, civ, country, fps, fps_slow, fps_n, gfx, chip, errors, error)
      VALUES (?1, ?2, ?3, ?3, ?4, ?5, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?18, ?19, ?23, ?24, ?25, ?26, ?27, ?28, ?29, ?30, ?31)
      ON CONFLICT (id) DO UPDATE SET last_at = excluded.last_at, seconds = seconds + excluded.seconds, max_age = MAX(max_age, excluded.max_age), mode = excluded.mode,
      isle = COALESCE(excluded.isle, isle), source = COALESCE(source, excluded.source), tuto = COALESCE(excluded.tuto, tuto),
      tuto_rank = MAX(COALESCE(tuto_rank, excluded.tuto_rank), COALESCE(excluded.tuto_rank, tuto_rank)),
      cond_met = COALESCE(excluded.cond_met, cond_met), cond_total = COALESCE(excluded.cond_total, cond_total), guided = MAX(guided, excluded.guided), civ = COALESCE(civ, excluded.civ), country = COALESCE(country, excluded.country),
      cond_missing = COALESCE(excluded.cond_missing, cond_missing), pop = COALESCE(excluded.pop, pop), buildings = COALESCE(excluded.buildings, buildings),
      wood = COALESCE(excluded.wood, wood), stone = COALESCE(excluded.stone, stone),
      pop_start = COALESCE(pop_start, excluded.pop_start), buildings_start = COALESCE(buildings_start, excluded.buildings_start),
      fps = CASE WHEN excluded.fps IS NULL THEN fps ELSE (COALESCE(fps, 0) * fps_n + excluded.fps) / (fps_n + 1) END,
      fps_slow = CASE WHEN excluded.fps IS NULL THEN fps_slow ELSE (COALESCE(fps_slow, 0) * fps_n + excluded.fps_slow) / (fps_n + 1) END,
      fps_n = fps_n + excluded.fps_n, gfx = COALESCE(excluded.gfx, gfx), chip = COALESCE(excluded.chip, chip),
      errors = errors + excluded.errors, error = COALESCE(excluded.error, error),
      expeditions = CASE WHEN excluded.expeditions IS NULL THEN expeditions ELSE json_patch(COALESCE(expeditions, '{}'), excluded.expeditions) END`)
      .bind(ping.s, ping.p, now, sec, ping.a, ping.m, ping.d, ping.r ?? null, ping.b, ping.n ?? null, source, ping.u ?? null, tutoRank(ping.u), ping.c ?? null, ping.q ?? null, ping.g ? 1 : 0, ping.x ? JSON.stringify(ping.x) : null,
        ping.hab ?? null, ping.bat ?? null, ping.bois ?? null, ping.pierre ?? null, ping.exp ? JSON.stringify(ping.exp) : null, ping.v ?? null, country,
        ping.ips ?? null, ping.lent ?? null, ping.ips ? 1 : 0, ping.gfx ?? null, ping.puce ?? null, ping.err ? 1 : 0, ping.err ?? null),
    db.prepare('INSERT INTO days (day, player, seconds) VALUES (?1, ?2, ?3) ON CONFLICT (day, player) DO UPDATE SET seconds = seconds + excluded.seconds')
      .bind(parisDay(now), ping.p, sec),
    // (le temps passé dans chaque âge, hors bac à sable : la répartition par âge du rapport)
    ...(spentIn >= 0 && sec > 0 ? [db.prepare('INSERT INTO player_ages (player, age, seconds) VALUES (?1, ?2, ?3) ON CONFLICT (player, age) DO UPDATE SET seconds = seconds + excluded.seconds')
      .bind(ping.p, spentIn, sec)] : []),
  ]);
  return 'ok';
}

/**
 * Enregistre une visite (la page ouverte, avant le chargement) : une ligne par joueur, sans partie. Un plafond par jour pour
 * les nouveaux venus, comme pour les joueurs
 */
export async function recordVisit(db: D1Database, v: Visit, now: number, source: string | null = null, country: string | null = null): Promise<PingResult> {
  const c = await db.prepare('SELECT (SELECT COUNT(*) FROM visits WHERE first_at >= ?1) AS n, EXISTS (SELECT 1 FROM visits WHERE player = ?2) AS known')
    .bind(parisMidnight(now), v.p).first<{ n: number; known: number }>();
  if (!c || (!c.known && c.n >= MAX_NEW_VISITS_DAY)) return 'plafond';
  await db.prepare(`INSERT INTO visits (player, first_at, last_at, visits, lang, version, source, country) VALUES (?1, ?2, ?2, 1, ?3, ?4, ?5, ?6)
    ON CONFLICT (player) DO UPDATE SET last_at = excluded.last_at, visits = visits + 1, lang = excluded.lang, version = excluded.version,
    source = COALESCE(source, excluded.source), country = COALESCE(country, excluded.country)`).bind(v.p, now, v.l, v.b, source, country).run();
  return 'ok';
}

const STATUS: Record<PingResult, number> = { ok: 204, conflit: 409, inconnue: 409, plafond: 429 };

/** Une page qui peut envoyer des signaux : le site lui-même, ou le jeu servi par itch.io (html.itch.zone, html-classic…) */
export function pingOrigin(origin: string, self: string): boolean {
  return origin === self || /^https:\/\/[a-z0-9-]+\.itch\.zone$/.test(origin);
}

/**
 * La source d'un signal, d'après l'en-tête Origin (posé par le navigateur, le jeu n'y peut rien) : « itch » pour le jeu servi
 * par itch.io, « site » pour le site, suivi de l'hôte d'où vient le joueur s'il en vient d'un autre (« site:youtube.com ») ;
 * null sans Origin
 */
export function sourceOf(origin: string | null, self: string, from?: string): string | null {
  if (!origin) return null;
  if (origin !== self && pingOrigin(origin, '')) return 'itch';
  if (origin !== self) return null;
  const host = new URL(self).hostname.replace(/^www\./, '');
  return from && from !== host ? `site:${from}` : 'site';
}

/**
 * Le pays du joueur, d'après Cloudflare (`request.cf.country`, deux lettres majuscules, ISO 3166-1) : jamais l'adresse IP.
 * null sans `cf` (essai, tests), pour un pays inconnu (« XX ») ou Tor (« T1 »), ou une valeur illisible
 */
export function countryOf(req: Request): string | null {
  const c = (req as Request & { cf?: { country?: unknown } }).cf?.country;
  return typeof c === 'string' && /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : null;
}

export async function ping(req: Request, env: Env, now = nowSec()): Promise<Response> {
  const res = await pingInner(req, env, now);
  // (le jeu sur itch.io lit la réponse sans erreur dans la console)
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin && pingOrigin(origin, '')) {
    const h = new Headers(res.headers); h.set('access-control-allow-origin', origin); h.set('vary', 'origin');
    return new Response(res.body, { status: res.status, headers: h });
  }
  return res;
}

async function pingInner(req: Request, env: Env, now: number): Promise<Response> {
  if (req.method !== 'POST') return empty(405, { allow: 'POST' });
  // (une page d'un autre site ne fait pas envoyer de signaux par ses visiteurs, sauf le jeu hébergé sur itch.io ; un script
  // sans Origin passe par les limiteurs)
  const origin = req.headers.get('origin');
  if (origin && !pingOrigin(origin, new URL(req.url).origin)) return empty(403);
  if (!(await allowed(env.PING_IP, ipKey(req)))) return empty(429);
  const text = await readBody(req.body, MAX_BODY * 2);
  if (text === null) return empty(413);
  const p = parsePing(text);
  if (typeof p === 'string') return new Response(p, { status: 400 });
  if (!(await allowed(env.PING_LIMIT, p.p))) return empty(429);
  // (la base pas encore branchée : le signal est ignoré sans erreur)
  if (!env.DB) return empty(204);
  try {
    const src = sourceOf(origin, new URL(req.url).origin, p.f), country = countryOf(req);
    return empty(STATUS[await (p.k === 'visit' ? recordVisit(env.DB, p, now, src, country) : recordPing(env.DB, p, now, src, country))]);
  } catch {
    return empty(503);
  }
}

/** Un identifiant de joueur accepté dans l'adresse de /bo (`?joueur=`) et par /bo/nom : des chiffres hexadécimaux et des tirets */
export const PLAYER_RE = /^[0-9a-f-]{8,64}$/i;

/**
 * Un formulaire de /bo envoyé depuis /bo lui-même ? `Sec-Fetch-Site`, quand le navigateur le donne, doit valoir
 * `same-origin`. L'Origin, lui, peut manquer ou valoir « null » : les pages de /bo ont `referrer-policy: no-referrer`, et le
 * navigateur envoie alors `Origin: null` (refusé à tort en 0.0.13). Toute autre origine réelle est refusée
 */
export function sameSiteForm(req: Request, self: string): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  return !origin || origin === 'null' || origin === self;
}

/** Une source acceptée dans l'adresse de /bo (`?source=`) */
export const SOURCE_RE = /^(itch|site|site:[a-z0-9.-]{1,64})$/;

/**
 * La langue d'une page du back-office : le choix du cookie, sinon l'indonésien pour un lecteur, le français pour l'auteur ;
 * sans session (connexion), la langue du navigateur si c'est l'indonésien, sinon le français
 */
export function boLang(req: Request, role: Role | null | undefined): Lang {
  const chosen = cookieOf(req.headers.get('cookie'), LANG_COOKIE);
  if (isLang(chosen)) return chosen;
  if (role) return role.kind === 'lecteur' ? 'id' : 'fr';
  return /^\s*id\b/i.test(req.headers.get('accept-language') ?? '') ? 'id' : 'fr';
}

export async function backOffice(req: Request, env: Env, now = nowSec()): Promise<Response> {
  const url = new URL(req.url);
  const allowedId = env.BO_GITHUB_ID?.trim() ?? '';
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !/^\d+$/.test(allowedId)) {
    return html(`<p>${TEXTS[boLang(req, null)].closed}</p>`, 503);
  }
  const app: GitHubApp = { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET };
  // (le compte admis signe aussi les sessions : le changer les révoque toutes)
  const secrets: Secrets = { key: `${app.clientSecret}\u0000${allowedId}`, salt: env.BO_SALT };
  const readers = readerIds(env.BO_READER_IDS, allowedId);
  const redirectUri = `${url.origin}/bo/callback`;
  const clearState = setStateCookie('', 0);
  // le choix de la langue (`?lang=fr|id`, le sélecteur de la barre du haut) : le cookie est posé, puis retour à la même page sans le paramètre
  const asked = url.searchParams.get('lang');
  if (url.pathname === '/bo' && req.method === 'GET' && asked !== null) {
    url.searchParams.delete('lang');
    const rest = url.searchParams.toString();
    return empty(303, { location: `/bo${rest ? `?${rest}` : ''}`, ...(isLang(asked) ? { 'set-cookie': setLangCookie(asked) } : {}) });
  }
  const lang0 = boLang(req, null);

  if (url.pathname === '/bo/sortie') {
    if (req.method !== 'POST') return empty(405, { allow: 'POST' });
    return empty(303, { location: '/bo', 'set-cookie': setCookie('', 0) });
  }
  // la connexion : un aller et retour par GitHub, quelques essais par minute
  if (url.pathname === '/bo/login' || url.pathname === '/bo/callback') {
    if (req.method !== 'GET') return empty(405, { allow: 'GET' });
    if (!(await allowed(env.BO_LOGIN, ipKey(req)))) return html(loginPage('lent', lang0), 429);
    if (url.pathname === '/bo/login') {
      const state = newState();
      return empty(302, { location: authorizeUrl(app, state, redirectUri), 'set-cookie': setStateCookie(state, STATE_SECONDS), 'cache-control': 'no-store' });
    }
    const q = url.searchParams;
    if (!stateMatches(q.get('state'), cookieOf(req.headers.get('cookie'), STATE_COOKIE))) return html(loginPage('expire', lang0), 400, { 'set-cookie': clearState });
    if (q.get('error')) return html(loginPage('annule', lang0), 403, { 'set-cookie': clearState });
    const code = q.get('code') ?? '';
    if (!code || code.length > 256) return html(loginPage('expire', lang0), 400, { 'set-cookie': clearState });
    let id: number | null;
    try { id = await githubAccountId(app, code, redirectUri); } catch { id = null; }
    if (id === null) return html(loginPage('github', lang0), 502, { 'set-cookie': clearState });
    // le même refus pour tout autre compte, sans rien dire des comptes admis ; un lecteur a sa session à lui
    const role: Role | null = String(id) === allowedId ? AUTHOR : readers.includes(String(id)) ? { kind: 'lecteur', id: String(id) } : null;
    if (!role) return html(loginPage('refuse', lang0), 403, { 'set-cookie': clearState });
    const res = html(connectedPage(boLang(req, role)), 200, { 'set-cookie': clearState });
    res.headers.append('set-cookie', setCookie(await newSession(secrets, now, role), SESSION_DAYS * 86400));
    return res;
  }
  // un nom donné à un joueur : le formulaire de sa fiche (POST), puis retour à sa fiche
  if (url.pathname === '/bo/nom') {
    if (req.method !== 'POST') return empty(405, { allow: 'POST' });
    // (seulement depuis /bo lui-même : le cookie SameSite=Strict le garantit déjà, l'en-tête du navigateur en plus)
    if (!sameSiteForm(req, url.origin)) return empty(403);
    const role = await sessionRole(cookieOf(req.headers.get('cookie')), secrets, now, readers);
    if (!role) return html(loginPage('', lang0), 401);
    // (un lecteur ne renomme personne : il ne voit même pas les noms donnés)
    if (role.kind !== 'auteur') return empty(403);
    if (!env.DB) return html(noDbPage(boLang(req, role)));
    const text = await readBody(req.body, 1024);
    if (text === null) return empty(413);
    const form = new URLSearchParams(text), who = form.get('joueur') ?? '';
    if (!PLAYER_RE.test(who)) return empty(400);
    try { await setPlayerName(env.DB, who, form.get('nom') ?? ''); } catch { return html(`<p>${TEXTS[boLang(req, role)].dbDownName}</p>`, 503); }
    return empty(303, { location: `/bo?joueur=${encodeURIComponent(who)}` });
  }
  if (url.pathname !== '/bo') return html(`<p>${TEXTS[lang0].unknownPage}</p>`, 404);
  if (req.method !== 'GET') return empty(405, { allow: 'GET' });
  const role = await sessionRole(cookieOf(req.headers.get('cookie')), secrets, now, readers);
  if (!role) return html(loginPage('', lang0), 401);
  const lang = boLang(req, role);
  if (!env.DB) return html(noDbPage(lang));
  const page = Math.max(0, Math.min(10000, Math.floor(Number(url.searchParams.get('page')) || 0)));
  try {
    // (un joueur choisi d'un clic : seuls les identifiants du jeu, des chiffres hexadécimaux et des tirets)
    // (et un jour choisi d'un clic : AAAA-MM-JJ)
    // (et une source : itch, site, ou site:<hôte>)
    const who = url.searchParams.get('joueur') ?? '', day = url.searchParams.get('jour') ?? '', src = url.searchParams.get('source') ?? '';
    const report = await loadReport(env.DB, now, page, PLAYER_RE.test(who) ? who : '', /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '',
      SOURCE_RE.test(src) ? src : '');
    // (un lecteur : les noms donnés par l'auteur sont retirés du rapport lui-même, la page n'a rien à cacher)
    if (role.kind !== 'auteur') report.names = {};
    return html(reportPage(report, role.kind !== 'auteur', lang, url.pathname + url.search));
  } catch {
    return html(`<p>${TEXTS[lang].dbDown}</p>`, 503);
  }
}

/**
 * Une adresse sans fichier. Jamais gardée par le navigateur : juste après une mise en ligne, un serveur de Cloudflare encore
 * sur l'ancienne version ne connaît pas les nouveaux fichiers de code, et la règle « un an » de `public/_headers`
 * retiendrait son erreur (elle vaut aussi pour l'accueil servi à la place, ou pour une 404 des fichiers statiques). Un
 * joueur qui se trompe d'adresse est ramené au jeu
 */
export function missing(req: Request): Response {
  const page = req.method === 'GET' && (req.headers.get('sec-fetch-mode') === 'navigate' || (req.headers.get('accept') ?? '').includes('text/html'));
  return page ? empty(302, { location: '/', 'cache-control': 'no-store' }) : empty(404, { 'cache-control': 'no-store' });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/ping') return ping(req, env);
    if (url.pathname === '/bo' || url.pathname.startsWith('/bo/')) return backOffice(req, env);
    return missing(req);
  },
  /** les tâches planifiées de chaque nuit : le relevé des vues d'itch.io (`ITCH_CRON`), et l'effacement de ce qui a plus de 13 mois */
  async scheduled(event: { cron?: string }, env: Env): Promise<void> {
    if (!env.DB) return;
    if (event.cron === ITCH_CRON) { if (env.ITCH_API_KEY) await itchSnapshot(env.DB, env.ITCH_API_KEY, nowSec()); return; }
    await purge(env.DB, nowSec(), KEEP_DAYS);
  },
};
