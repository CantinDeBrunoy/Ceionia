import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AGE_NAMES, LANGS, cleanExp, COUNT_MAX, creditedSeconds, MAX_BODY, STOCK_MAX, MAX_NEW_PLAYERS_DAY, MAX_NEW_VISITS_DAY, MAX_SECONDS, parisDay, parisMidnight, parsePing, readBody, TUTO_STEPS, tutoRank, type Ping, type Visit } from '../worker/ping';
import { ceioniaViews, dayBefore, duration, loadReport, PAGE, purge, recordItchViews } from '../worker/stats';
import { condName, countryName, loginPage, MISSION_NAMES, missionName, playerColor, playerName, reportPage, sourceLabel, triesLabel, tutoLabel, villageLabel } from '../worker/bo';
import { BO_LANGS, TEXTS } from '../worker/boText';
import { newSession, readerIds, sessionValid, SESSION_DAYS, STATE_SECONDS } from '../worker/auth';
import { backOffice, countryOf, itchSnapshot, ping, pingOrigin, recordPing, recordVisit, SOURCE_RE, sourceOf, type Env } from '../worker/index';
import type { D1Database, D1Statement, RateLimit } from '../worker/d1';
import { AGES } from '../src/build/catalog';
import { LANGS as GAME_LANGS } from '../src/i18n';
import { VERSION } from '../src/version';
import { audienceOff, ID_DAYS, payload, pingUrl, playerId, referrerHost, sendVisit, setAudienceOff, startAudience, uuid, visitPayload } from '../src/audience';
import { Tutorial, TUTO_TEXT } from '../src/ui/tutorial';
import { MISSIONS } from '../src/sim/missions';

// ---------- un faux D1 : la vraie base SQLite en mémoire, avec le schéma des migrations ----------
function fakeD1(): D1Database & { sql: DatabaseSync } {
  const sql = new DatabaseSync(':memory:');
  for (const f of ['0001_mesure_audience.sql', '0002_index_rapport.sql', '0003_temps_par_age.sql', '0004_nom_ile.sql', '0005_source.sql', '0006_visites_tutoriel.sql', '0007_partie_guidee.sql', '0008_conditions_manquantes.sql', '0009_noms_joueurs.sql', '0010_village_expeditions.sql', '0011_peuple_joue.sql', '0012_pays.sql', '0013_images_par_seconde.sql', '0014_vues_itch.sql', '0015_puce_erreurs.sql']) sql.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const stmt = (q: string, v: unknown[] = []): D1Statement & { exec(): unknown[] } => ({
    bind: (...b: unknown[]) => stmt(q, b),
    exec: () => sql.prepare(q).all(...(v as never[])).map((r) => ({ ...r })),
    first: async <T>() => ((sql.prepare(q).get(...(v as never[])) as T | undefined) ?? null),
    all: async <T>() => ({ results: sql.prepare(q).all(...(v as never[])).map((r) => ({ ...r })) as T[] }),
    run: async () => sql.prepare(q).run(...(v as never[])),
  });
  return {
    sql,
    prepare: (q: string) => stmt(q),
    batch: async (list: D1Statement[]) => {
      sql.exec('BEGIN');
      try { const out = list.map((s) => ({ results: (s as ReturnType<typeof stmt>).exec() })); sql.exec('COMMIT'); return out; }
      catch (e) { sql.exec('ROLLBACK'); throw e; }
    },
  };
}
const limiter = (max: number): RateLimit & { seen: string[] } => {
  const n = new Map<string, number>(), seen: string[] = [];
  return { seen, limit: async ({ key }) => { seen.push(key); n.set(key, (n.get(key) ?? 0) + 1); return { success: n.get(key)! <= max }; } };
};

const P = '0f8fad5b-d9cb-469f-a165-70867728950e', S = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const ok = { p: P, s: S, k: 'tick', t: 60, a: 2, m: 'normal', d: 'easy', l: 'fr', b: '2026-11-26.972bc4e' };
const js = (o: object) => JSON.stringify(o);
const NOW = Date.UTC(2026, 10, 26, 14) / 1000;
const pingOf = (o: Partial<Ping>) => ({ ...ok, ...o }) as Ping;

describe('mesure d’audience : validation des signaux', () => {
  it('accepte un signal bien formé et ne garde que les champs connus', () => {
    expect(parsePing(js({ ...ok, extra: 'x', r: 'new' }))).toEqual({ ...ok, r: 'new' });
  });
  it('refuse les types, tailles et valeurs hors liste', () => {
    const bad: [string, object][] = [
      ['joueur', { p: 'pas-un-uuid' }], ['joueur', { p: P.toUpperCase() }], ['partie', { s: 3 }], ['type', { k: 'boom' }],
      ['secondes', { t: -1 }], ['secondes', { t: 1.5 }], ['secondes', { t: 99999 }], ['âge', { a: 6 }], ['âge', { a: '2' }],
      ['mode', { m: 'admin' }], ['difficulté', { d: 'hard' }], ['langue', { l: 'de' }], ['version', { b: '<script>' }],
      ['version', { b: 'x'.repeat(33) }], ['lancement', { r: 'peut-être' }], ['partie guidée', { g: 2 }], ['partie guidée', { g: true }],
    ];
    for (const [why, o] of bad) expect(parsePing(js({ ...ok, ...o }))).toBe(why);
    expect(parsePing('{')).toBe('JSON illisible');
    expect(parsePing('[1]')).toBe('pas un objet');
    expect(parsePing(js({ ...ok, pad: 'x'.repeat(MAX_BODY) }))).toBe('trop long');
  });
  it('les âges du serveur suivent ceux du jeu', () => {
    expect(AGE_NAMES).toEqual(AGES.map((a) => a.name));
  });
  it('les langues du serveur suivent celles du jeu, l’indonésien compris', () => {
    expect([...LANGS]).toEqual([...GAME_LANGS]);
    expect(parsePing(js({ ...ok, l: 'id' }))).toEqual({ ...ok, l: 'id' });
  });
  it('borne les secondes créditées par le temps réel écoulé', () => {
    expect(creditedSeconds({ k: 'start', t: 60 }, 1000, 0)).toBe(0);
    expect(creditedSeconds({ k: 'tick', t: 60 }, 1000, 900)).toBe(60);
    expect(creditedSeconds({ k: 'tick', t: 60 }, 1000, 995)).toBe(15);
    expect(creditedSeconds({ k: 'tick', t: 3600 }, 10000, 0)).toBe(MAX_SECONDS);
    expect(creditedSeconds({ k: 'age', t: 30 }, 1000, 1010)).toBe(10);
  });
  it('jours et minuit à l’heure de Paris', () => {
    // 23 h 30 UTC le 26 novembre : déjà le 27 à Paris (UTC+1)
    const t = Date.UTC(2026, 10, 26, 23, 30) / 1000;
    expect(parisDay(t)).toBe('2026-11-27');
    expect(parisMidnight(t)).toBe(Date.UTC(2026, 10, 26, 23) / 1000);
    // l'été (UTC+2)
    expect(parisMidnight(Date.UTC(2026, 6, 14, 12) / 1000)).toBe(Date.UTC(2026, 6, 13, 22) / 1000);
    expect(dayBefore('2026-03-01', 1)).toBe('2026-02-28');
  });
  it('lit un corps borné, même sans content-length', async () => {
    const stream = (n: number) => new Response('x'.repeat(n)).body;
    expect(await readBody(stream(100), 600)).toBe('x'.repeat(100));
    expect(await readBody(stream(5000), 600)).toBeNull();
    expect(await readBody(null, 600)).toBe('');
  });
});

describe('mesure d’audience : enregistrement', () => {
  let db: ReturnType<typeof fakeD1>;
  beforeEach(() => { db = fakeD1(); });
  const row = (q: string) => ({ ...(db.sql.prepare(q).get() as object) }) as Record<string, number | string | null>;

  it('seul le lancement crée une partie, sans temps ; les secondes suivent ensuite le temps réel', async () => {
    expect(await recordPing(db, pingOf({ k: 'tick', t: 60 }), NOW)).toBe('inconnue');
    expect(row('SELECT COUNT(*) AS n FROM players').n).toBe(0);
    expect(await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new', a: 1 }), NOW)).toBe('ok');
    expect(await recordPing(db, pingOf({ k: 'tick', t: 60, a: 1 }), NOW + 30)).toBe('ok');
    expect(await recordPing(db, pingOf({ k: 'age', t: 50, a: 3 }), NOW + 90)).toBe('ok');
    expect(row('SELECT seconds, max_age, sessions FROM players')).toEqual({ seconds: 40 + 50, max_age: 3, sessions: 1 });
    expect(row('SELECT seconds, start_age, max_age, launch FROM sessions')).toEqual({ seconds: 90, start_age: 1, max_age: 3, launch: 'new' });
    expect(row('SELECT day, seconds FROM days')).toEqual({ day: '2026-11-26', seconds: 90 });
    // le temps d'avant le changement d'âge reste à l'âge d'avant, la suite va au nouvel âge
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 3 }), NOW + 150);
    expect(db.sql.prepare('SELECT age, seconds FROM player_ages ORDER BY age').all().map((x) => ({ ...(x as object) })))
      .toEqual([{ age: 1, seconds: 90 }, { age: 3, seconds: 60 }]);
  });
  it('une partie d’un autre joueur est refusée, le bac à sable ne compte pas dans l’âge atteint', async () => {
    await recordPing(db, pingOf({ k: 'start', m: 'sandbox', d: 'sandbox', a: 5 }), NOW);
    expect(await recordPing(db, pingOf({ k: 'tick', p: uuid() }), NOW + 60)).toBe('conflit');
    expect(row('SELECT max_age FROM players').max_age).toBe(-1);
    await recordPing(db, pingOf({ k: 'tick', m: 'sandbox', d: 'sandbox', a: 5, t: 60 }), NOW + 60);
    expect(row('SELECT COUNT(*) AS n FROM player_ages').n).toBe(0);
  });
  it('plafond des nouveaux joueurs par jour', async () => {
    const ins = db.sql.prepare("INSERT INTO players VALUES (?, ?, ?, 0, -1, 'fr', 'x', 1, NULL, NULL, NULL)");
    for (let i = 0; i < MAX_NEW_PLAYERS_DAY; i++) ins.run(`j${i}`, NOW - 60, NOW - 60);
    expect(await recordPing(db, pingOf({ k: 'start', p: uuid(), s: uuid() }), NOW)).toBe('plafond');
    // un joueur déjà connu peut toujours lancer une partie
    ins.run(P, NOW - 3 * 86400, NOW - 3 * 86400);
    expect(await recordPing(db, pingOf({ k: 'start' }), NOW)).toBe('ok');
  });
  it('la purge efface ce qui a plus de 13 mois', async () => {
    const old = NOW - 400 * 86400;
    await recordPing(db, pingOf({ k: 'start' }), old);
    await recordPing(db, pingOf({ k: 'start', p: uuid(), s: uuid() }), NOW);
    await purge(db, NOW, 396);
    expect(row('SELECT COUNT(*) AS n FROM players').n).toBe(1);
    expect(row('SELECT COUNT(*) AS n FROM sessions').n).toBe(1);
    expect(row('SELECT COUNT(*) AS n FROM days').n).toBe(1);
    db.sql.exec("INSERT INTO player_ages VALUES ('parti', 0, 60)");
    await purge(db, NOW, 396);
    expect(row('SELECT COUNT(*) AS n FROM player_ages').n).toBe(0);
  });
});

describe('mesure d’audience : le nom de l’île', () => {
  it('nettoyé comme dans le jeu, jamais une raison de refuser le signal', () => {
    expect(parsePing(js({ ...ok, n: '  Île <b>de</b>   Jade ' }))).toEqual({ ...ok, n: 'Île bde/b Jade' });
    expect((parsePing(js({ ...ok, n: 'é'.repeat(40) })) as Ping).n).toBe('é'.repeat(22));
    for (const n of [3, '', '   ', null, ['x']]) expect(parsePing(js({ ...ok, n }))).toEqual(ok);
  });
  it('gardé sur le joueur et la partie, le dernier reçu ; un signal sans nom garde l’ancien', async () => {
    const db = fakeD1();
    const row = (q: string) => ({ ...(db.sql.prepare(q).get() as object) });
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new', n: 'Ceionia' }), NOW);
    await recordPing(db, pingOf({ k: 'tick', t: 60, n: 'Valombre' }), NOW + 60);
    await recordPing(db, pingOf({ k: 'tick', t: 60 }), NOW + 120);
    expect(row('SELECT isle FROM players')).toEqual({ isle: 'Valombre' });
    expect(row('SELECT isle FROM sessions')).toEqual({ isle: 'Valombre' });
  });
  it('affiché dans la liste, la fiche, ses parties et le jour, échappé ; « – » sans nom', async () => {
    const db = fakeD1();
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new', n: 'Val"&Co' }), NOW);
    const q = Date.UTC(2026, 10, 26) / 1000;
    const r = await loadReport(db, NOW, 0, P, parisDay(q));
    expect(r.list[0].isle).toBe('Val"&Co');
    expect(r.focus?.sessions[0].isle).toBe('Val"&Co');
    expect(r.day?.players[0].isle).toBe('Val"&Co');
    const h = reportPage(r);
    expect(h).toContain('<th>Île</th>');
    expect(h.split('Val&#34;&#38;Co').length - 1).toBe(4);
    expect(h).not.toContain('Val"&Co');
    const old = fakeD1();
    await recordPing(old, pingOf({ k: 'start', t: 0, r: 'new' }), NOW);
    expect((await loadReport(old, NOW)).list[0].isle).toBeNull();
  });
});

describe('mesure d’audience : la source du joueur', () => {
  const SITE = 'https://ceionia.test';
  it('côté jeu : l’hôte du site d’où vient le joueur, rien depuis la même page ni sur itch.io', () => {
    expect(referrerHost('https://www.youtube.com/', 'https://ceionia.test/')).toBe('youtube.com');
    expect(referrerHost('', 'https://ceionia.test/')).toBe('');
    expect(referrerHost('https://ceionia.test/?x', 'https://ceionia.test/')).toBe('');
    expect(referrerHost('https://cantindebrunoy.itch.io/ceionia', 'https://html.itch.zone/html/1/index.html')).toBe('');
    expect(referrerHost('pas une adresse', 'https://ceionia.test/')).toBe('');
    // (au lancement seulement)
    const st = { age: () => 0, mode: () => 'normal' as const, difficulty: () => 'normal' as const, lang: () => 'fr' as const, isle: () => 'Ceionia' };
    expect(JSON.parse(payload(P, S, 'start', 0, st, 'new', 'youtube.com')).f).toBe('youtube.com');
    expect(JSON.parse(payload(P, S, 'tick', 60, st, undefined, 'youtube.com')).f).toBeUndefined();
  });
  it('validée : un hôte lisible, jamais une raison de refuser le signal', () => {
    expect((parsePing(js({ ...ok, f: 'WWW.YouTube.com' })) as Ping).f).toBe('youtube.com');
    for (const f of ['<b>', 'localhost', 'a b.com', 3, 'x'.repeat(70) + '.com']) expect(parsePing(js({ ...ok, f }))).toEqual(ok);
  });
  it('déduite de l’en-tête Origin : itch.io, le site, et le site d’où vient le joueur', () => {
    expect(sourceOf('https://html.itch.zone', SITE)).toBe('itch');
    expect(sourceOf('https://html.itch.zone', SITE, 'youtube.com')).toBe('itch');
    expect(sourceOf(SITE, SITE)).toBe('site');
    expect(sourceOf(SITE, SITE, 'youtube.com')).toBe('site:youtube.com');
    expect(sourceOf(null, SITE, 'youtube.com')).toBeNull();
    expect(sourceOf('https://ailleurs.example', SITE)).toBeNull();
  });
  it('gardée sur le joueur (la première connue) et sur chaque partie, comptée et affichée dans /bo', async () => {
    const db = fakeD1();
    const S2 = '1b4e28ba-2fa1-41d2-883f-0016d3cca427', P2 = '9b2c3d4e-5f60-4718-9a2b-3c4d5e6f7081';
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new' }), NOW, 'site:youtube.com');
    await recordPing(db, pingOf({ k: 'tick', t: 60 }), NOW + 60, 'site');
    await recordPing(db, pingOf({ s: S2, k: 'start', t: 0, r: 'continue' }), NOW + 120, 'itch');
    await recordPing(db, pingOf({ p: P2, s: '2c5f39cb-3fb2-42e3-994f-1127e4ddb538', k: 'start', t: 0, r: 'new' }), NOW + 130, 'itch');
    const r = await loadReport(db, NOW + 200, 0, P);
    expect(r.list.find((x) => x.id === P)?.source).toBe('site:youtube.com');
    expect(r.focus?.sessions.map((x) => x.source)).toEqual(['itch', 'site:youtube.com']);
    expect(r.sources).toEqual([{ source: 'itch', players: 1, seconds: 0 }, { source: 'site:youtube.com', players: 1, seconds: 60 }]);
    const h = reportPage(r);
    expect(h).toContain("D'où jouent-ils ?");
    expect(h).toContain('Site, venu de youtube.com');
    expect(h).toContain('<th>Source</th>');
    expect(sourceLabel(null)).toBe('–');
    expect(sourceLabel('site:<x>')).toBe('Site, venu de &#60;x&#62;');
  });
  it('la requête : itch.io, le site et le site d’où vient le joueur', async () => {
    const db = fakeD1();
    const env: Env = { DB: db };
    const post = (body: object, origin?: string) => new Request(`${SITE}/api/ping`, { method: 'POST', body: js(body), headers: origin ? { origin } : {} });
    expect((await ping(post({ ...ok, k: 'start', t: 0, r: 'new', f: 'youtube.com' }, SITE), env, NOW)).status).toBe(204);
    expect((await ping(post({ ...ok, s: '3d6f4a1b-4bc3-43f4-a05f-2238f5eec649', p: '4e7a5b2c-5cd4-4405-b160-3349a6ffd75a', k: 'start', t: 0, r: 'new' }, 'https://html.itch.zone'), env, NOW)).status).toBe(204);
    const rows = db.sql.prepare('SELECT source FROM players ORDER BY source').all().map((x) => ({ ...x }));
    expect(rows).toEqual([{ source: 'itch' }, { source: 'site:youtube.com' }]);
  });
});

describe('mesure d’audience : la requête /api/ping', () => {
  const req = (body: BodyInit | null, headers: Record<string, string> = {}, method = 'POST') =>
    new Request('https://ceionia.test/api/ping', { method, body, headers: { 'cf-connecting-ip': '203.0.113.7', ...headers } });
  const start = js({ ...ok, k: 'start', t: 0 });

  it('origine, méthode, taille, limiteurs', async () => {
    const env: Env = { DB: fakeD1(), PING_IP: limiter(2), PING_LIMIT: limiter(100) };
    expect((await ping(req(null, {}, 'GET'), env)).status).toBe(405);
    expect((await ping(req(start, { origin: 'https://ailleurs.example' }), env)).status).toBe(403);
    expect((await ping(req(start, { origin: 'https://ceionia.test' }), env)).status).toBe(204);
    expect((await ping(req('x'.repeat(5000)), env)).status).toBe(413);
    // la troisième requête de la même adresse dans la minute : refusée, quel que soit l'identifiant du joueur
    expect((await ping(req(js({ ...ok, k: 'start', p: uuid(), s: uuid() })), env)).status).toBe(429);
    expect((env.PING_IP as ReturnType<typeof limiter>).seen.every((k) => k === '203.0.113.7')).toBe(true);
  });
  it('le jeu hébergé sur itch.io envoie ses signaux au site', async () => {
    expect(pingOrigin('https://html.itch.zone', 'https://ceionia.test')).toBe(true);
    expect(pingOrigin('https://html-classic.itch.zone', 'https://ceionia.test')).toBe(true);
    expect(pingOrigin('https://itch.zone.ailleurs.example', 'https://ceionia.test')).toBe(false);
    expect(pingOrigin('http://html.itch.zone', 'https://ceionia.test')).toBe(false);
    const env: Env = { DB: fakeD1(), PING_LIMIT: limiter(100) };
    const res = await ping(req(start, { origin: 'https://html.itch.zone' }), env);
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://html.itch.zone');
    expect((await ping(req(start, { origin: 'https://ceionia.test' }), env)).headers.get('access-control-allow-origin')).toBeNull();
    // côté jeu : à côté de la page sur le site et en développement, vers le site depuis itch.io
    expect(pingUrl('https://ceionia.cantin-roquier.workers.dev/')).toBe('https://ceionia.cantin-roquier.workers.dev/api/ping');
    expect(pingUrl('http://localhost:5173/?mesure')).toBe('http://localhost:5173/api/ping');
    expect(pingUrl('https://html.itch.zone/html/123/index.html')).toBe('https://ceionia.cantin-roquier.workers.dev/api/ping');
  });
  it('par joueur aussi, et une partie inconnue est refusée', async () => {
    const env: Env = { DB: fakeD1(), PING_LIMIT: limiter(1) };
    expect((await ping(req(js(ok)), env)).status).toBe(409);
    expect((await ping(req(start), env)).status).toBe(429);
  });
  it('sans base : accepté et ignoré ; base en panne : 503', async () => {
    expect((await ping(req(start), {})).status).toBe(204);
    const broken = { prepare: () => { throw new Error('panne'); }, batch: async () => [] } as unknown as D1Database;
    expect((await ping(req(start), { DB: broken })).status).toBe(503);
  });
});

describe('mesure d’audience : connexion au back-office', () => {
  const sec = { key: 'secret-de-l-application\u000090508998', salt: 'sel' };
  it('session signée : échéance, falsification, révocation par le secret ou le sel', async () => {
    const c = await newSession(sec, NOW);
    expect(await sessionValid(c, sec, NOW + 60)).toBe(true);
    expect(await sessionValid(c, sec, NOW + SESSION_DAYS * 86400 + 1)).toBe(false);
    expect(await sessionValid(c.replace(/^\d+/, String(NOW + 9e6)), sec, NOW)).toBe(false);
    expect(await sessionValid(c, { ...sec, salt: 'autre' }, NOW)).toBe(false);
    expect(await sessionValid(c, { ...sec, key: 'autre' }, NOW)).toBe(false);
    expect(await sessionValid('', sec, NOW)).toBe(false);
    expect(c).not.toContain('secret');
  });
});

describe('mesure d’audience : connexion GitHub', () => {
  const ADMIS = 90508998, AUTRE = 4242;
  const base = (): Env => ({ DB: fakeD1(), GITHUB_CLIENT_ID: 'id-app', GITHUB_CLIENT_SECRET: 'secret-app', BO_GITHUB_ID: String(ADMIS), BO_SALT: 'sel', BO_LOGIN: limiter(50) });
  const r = (env: Env, path: string, init: RequestInit = {}) => backOffice(new Request(`https://ceionia.test${path}`, init), env, NOW);
  /** GitHub simulé : le jeton contre le bon code, puis le compte `account` ; chaque appel est noté */
  let calls: { url: string; init: RequestInit }[] = [];
  const github = (account: number | 'panne' | 'code refusé') => {
    calls = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      calls.push({ url, init });
      if (account === 'panne') throw new TypeError('réseau');
      if (url === 'https://github.com/login/oauth/access_token') {
        const code = new URLSearchParams(String(init.body)).get('code');
        return Response.json(code === 'bon-code' && account !== 'code refusé' ? { access_token: 'gho_jeton', token_type: 'bearer', scope: '' } : { error: 'bad_verification_code' });
      }
      if (url === 'https://api.github.com/user') return Response.json({ id: account, login: 'quelqu-un' });
      if (url === 'https://api.github.com/applications/id-app/token') return new Response(null, { status: 204 });
      return new Response('inconnu', { status: 404 });
    });
  };
  afterEach(() => vi.unstubAllGlobals());
  /** /bo/login, puis le retour de GitHub avec ce `state` et ce code */
  const login = async (env: Env) => {
    const res = await r(env, '/bo/login');
    const state = /ceionia_bo_etat=([0-9a-f]+)/.exec(res.headers.get('set-cookie') ?? '')![1];
    return { res, state, back: (q: string, cookie = `ceionia_bo_etat=${state}`) => r(env, `/bo/callback?${q}`, { headers: { cookie } }) };
  };

  it('sans session : la page propose GitHub, plus de clé', async () => {
    const env = base();
    const res = await r(env, '/bo');
    expect(res.status).toBe(401);
    const page = await res.text();
    expect(page).toContain('Se connecter avec GitHub');
    expect(page).not.toContain('type="password"');
    expect((await r(env, '/bo', { method: 'POST', body: new URLSearchParams({ key: 'x' }) })).status).toBe(405);
    expect((await r({ ...env, GITHUB_CLIENT_SECRET: undefined }, '/bo')).status).toBe(503);
    expect((await r({ ...env, BO_GITHUB_ID: 'CantinDeBrunoy' }, '/bo')).status).toBe(503);
  });

  it('/bo/login renvoie vers GitHub sans scope, avec un state gardé dans un cookie court', async () => {
    const { res, state } = await login(base());
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get('location')!);
    expect(to.origin + to.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(to.searchParams.get('client_id')).toBe('id-app');
    expect(to.searchParams.get('redirect_uri')).toBe('https://ceionia.test/bo/callback');
    expect(to.searchParams.get('state')).toBe(state);
    expect(to.searchParams.has('scope')).toBe(false);
    expect(state).toMatch(/^[0-9a-f]{64}$/);
    expect(res.headers.get('set-cookie')).toBe(`ceionia_bo_etat=${state}; Path=/bo/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=${STATE_SECONDS}`);
    expect((await login(base())).state).not.toBe(state);
  });

  it('state absent ou faux : refusé sans appeler GitHub', async () => {
    github(ADMIS);
    const { state, back } = await login(base());
    for (const res of [
      await back('code=bon-code'),
      await back(`code=bon-code&state=${state}`, ''),
      await back(`code=bon-code&state=${'0'.repeat(64)}`),
      await back(`code=bon-code&state=${state}`, `ceionia_bo_etat=${'0'.repeat(64)}`),
      await back('code=bon-code&state=', 'ceionia_bo_etat='),
    ]) {
      expect(res.status).toBe(400);
      expect(res.headers.get('set-cookie')).toContain('ceionia_bo_etat=; Path=/bo/callback');
      expect(res.headers.get('set-cookie')).not.toMatch(/ceionia_bo=\d/);
      expect(await res.text()).toContain('expiré');
    }
    expect(calls).toEqual([]);
  });

  it('compte refusé : 403, sans rien dire du compte admis, jeton révoqué', async () => {
    github(AUTRE);
    const { state, back } = await login(base());
    const res = await back(`code=bon-code&state=${state}`);
    expect(res.status).toBe(403);
    const page = await res.text();
    expect(page).toContain('Ce compte GitHub n’a pas accès');
    expect(page).not.toContain(String(ADMIS));
    expect(page).not.toContain('quelqu-un');
    expect(res.headers.get('set-cookie')).not.toMatch(/ceionia_bo=\d/);
    expect(calls.at(-1)!.url).toBe('https://api.github.com/applications/id-app/token');
    expect(calls.at(-1)!.init.method).toBe('DELETE');
  });

  it('compte accepté : le cookie de session est posé, le jeton ne sert qu’une fois', async () => {
    github(ADMIS);
    const env = base();
    const { state, back } = await login(env);
    const res = await back(`code=bon-code&state=${state}`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('url=/bo');
    const cookies = res.headers.getSetCookie();
    expect(cookies).toContain('ceionia_bo_etat=; Path=/bo/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    const session = cookies.find((c) => c.startsWith('ceionia_bo='))!;
    expect(session).toMatch(/^ceionia_bo=\d+\.[0-9a-f]{64}; Path=\/bo; HttpOnly; Secure; SameSite=Strict; Max-Age=604800$/);
    expect(session).not.toContain('gho_jeton');
    // GitHub : le jeton contre le code (avec le secret), le compte (User-Agent générique), puis la révocation du jeton
    expect(calls.map((c) => c.url)).toEqual(['https://github.com/login/oauth/access_token', 'https://api.github.com/user', 'https://api.github.com/applications/id-app/token']);
    const token = new URLSearchParams(String(calls[0].init.body));
    expect(token.get('client_secret')).toBe('secret-app');
    expect(token.get('redirect_uri')).toBe('https://ceionia.test/bo/callback');
    const h = new Headers(calls[1].init.headers);
    expect(h.get('authorization')).toBe('Bearer gho_jeton');
    expect(h.get('user-agent')).toBe('ceionia-back-office');
    expect(JSON.parse(String(calls[2].init.body))).toEqual({ access_token: 'gho_jeton' });
    // la session ouvre le rapport, plus rien avec un autre sel ou un autre compte admis
    const value = session.split(';')[0];
    const page = await r(env, '/bo', { headers: { cookie: value } });
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('joueurs différents aujourd');
    expect((await r({ ...env, BO_SALT: 'autre' }, '/bo', { headers: { cookie: value } })).status).toBe(401);
    expect((await r({ ...env, BO_GITHUB_ID: String(AUTRE) }, '/bo', { headers: { cookie: value } })).status).toBe(401);
    expect((await r(env, '/bo/sortie')).status).toBe(405);
    expect((await r(env, '/bo/sortie', { method: 'POST' })).headers.get('set-cookie')).toBe('ceionia_bo=; Path=/bo; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
    expect((await r({ ...env, DB: undefined }, '/bo', { headers: { cookie: value } })).status).toBe(200);
  });

  it('code refusé, connexion annulée, GitHub en panne', async () => {
    github('code refusé');
    let l = await login(base());
    let res = await l.back(`code=bon-code&state=${l.state}`);
    expect(res.status).toBe(502);
    expect(calls.map((c) => c.url)).toEqual(['https://github.com/login/oauth/access_token']);
    l = await login(base());
    res = await l.back(`error=access_denied&state=${l.state}`);
    expect(res.status).toBe(403);
    expect(await res.text()).toContain('annulée');
    github('panne');
    l = await login(base());
    res = await l.back(`code=bon-code&state=${l.state}`);
    expect(res.status).toBe(502);
    expect(res.headers.get('set-cookie')).not.toMatch(/ceionia_bo=\d/);
  });

  it('le limiteur garde /bo/login et /bo/callback', async () => {
    github(ADMIS);
    const env = { ...base(), BO_LOGIN: limiter(2) };
    const { state, back } = await login(env);
    expect((await back(`code=faux&state=${state}`)).status).toBe(502);
    expect((await r(env, '/bo/login')).status).toBe(429);
    const late = await back(`code=bon-code&state=${state}`);
    expect(late.status).toBe(429);
    expect(late.headers.get('set-cookie')).toBeNull();
    expect((await r(env, '/bo/login', { method: 'POST' })).status).toBe(405);
  });

  it('un joueur renommé depuis sa fiche : partout sur la page, nettoyé, retiré par un nom vide, effacé avec lui', async () => {
    const env = base(), db = env.DB as ReturnType<typeof fakeD1>, id = 'abcdef12-3456-4789-8abc-def012345678';
    db.sql.prepare('INSERT INTO players VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, NULL)').run(id, NOW - 100, NOW - 50, 600, 0, 'fr', '0.0.12');
    const cookie = `ceionia_bo=${await newSession({ key: `secret-app\u0000${ADMIS}`, salt: 'sel' }, NOW)}`;
    const rename = (nom: string, headers: Record<string, string> = { cookie }, joueur = id) =>
      r(env, '/bo/nom', { method: 'POST', headers, body: new URLSearchParams({ joueur, nom }) });
    // (sans session, d'un autre site, mauvais identifiant, en GET : refusé, rien d'écrit)
    expect((await rename('Pirate', {})).status).toBe(401);
    expect((await rename('Pirate', { cookie, origin: 'https://ailleurs.test' })).status).toBe(403);
    expect((await rename('Pirate', { cookie, 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await rename('Pirate', { cookie, origin: 'null', 'sec-fetch-site': 'same-site' })).status).toBe(403);
    expect((await rename('Pirate', { cookie }, 'pas un id')).status).toBe(400);
    expect((await r(env, '/bo/nom', { headers: { cookie } })).status).toBe(405);
    expect(db.sql.prepare('SELECT COUNT(*) AS n FROM player_names').get()).toEqual({ n: 0 });
    const ok = await rename('  Mon <b>cousin</b>\u0007  Paul ', { cookie, origin: 'https://ceionia.test' });
    expect(ok.status).toBe(303);
    expect(ok.headers.get('location')).toBe(`/bo?joueur=${id}`);
    const page = await (await r(env, `/bo?joueur=${id}`, { headers: { cookie } })).text();
    expect(page.split('Mon bcousin/b Paul').length).toBeGreaterThan(3);
    expect(page).toContain('action="/bo/nom"');
    expect(page).not.toContain(`>${playerName(id)}</a>`);
    // (Origin: null, envoyé par le navigateur sous `referrer-policy: no-referrer`, avec Sec-Fetch-Site: same-origin : accepté)
    expect((await rename('Lucie', { cookie, origin: 'null', 'sec-fetch-site': 'same-origin' })).status).toBe(303);
    expect((await rename('Lucie', { cookie, origin: 'null' })).status).toBe(303);
    expect((await loadReport(db, NOW)).names).toEqual({ [id]: 'Lucie' });
    await rename('   ');
    expect((await loadReport(db, NOW)).names).toEqual({});
    expect(await (await r(env, '/bo', { headers: { cookie } })).text()).toContain(`>${playerName(id)}</a>`);
    await rename('x'.repeat(80));
    expect((await loadReport(db, NOW)).names[id]).toHaveLength(40);
    await purge(db, NOW + 400 * 86400, 396);
    expect(db.sql.prepare('SELECT COUNT(*) AS n FROM player_names').get()).toEqual({ n: 0 });
  });

  describe('un compte en lecture seule (BO_READER_IDS)', () => {
    const LECTEUR = 777001;
    const id = 'abcdef12-3456-4789-8abc-def012345678';
    const withReader = () => {
      const env: Env = { ...base(), BO_READER_IDS: ` ${LECTEUR}, pas-un-id ` };
      const db = env.DB as ReturnType<typeof fakeD1>;
      db.sql.prepare('INSERT INTO players VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, ?)').run(id, NOW - 100, NOW - 50, 600, 0, 'fr', '0.1.2', 'ID');
      db.sql.prepare("INSERT INTO sessions (id, player, started_at, last_at, seconds, start_age, max_age, mode, difficulty, launch, version, country) VALUES ('s1', ?, ?, ?, 600, 0, 0, 'normal', 'normal', 'new', '0.1.2', 'ID')").run(id, NOW - 100, NOW - 50);
      db.sql.prepare("INSERT INTO player_names VALUES (?, 'Cousine Lucie')").run(id);
      return { env, db };
    };
    const readerCookie = async (env: Env) => {
      github(LECTEUR);
      const { state, back } = await login(env);
      const res = await back(`code=bon-code&state=${state}`);
      expect(res.status).toBe(200);
      return res.headers.getSetCookie().find((c) => c.startsWith('ceionia_bo='))!.split(';')[0];
    };

    it('se connecte, voit le rapport sans aucun nom donné ni formulaire pour renommer', async () => {
      const { env } = withReader();
      const cookie = await readerCookie(env);
      expect(cookie).toMatch(/^ceionia_bo=\d+\.l777001\.[0-9a-f]{64}$/);
      // (un lecteur sans choix de langue : l'indonésien ; avec le cookie du sélecteur : le français. Sans nom donné dans les deux)
      for (const [lang, readOnly, rename] of [['', 'Hanya baca', 'Ganti nama'], ['ceionia_bo_langue=fr', 'Lecture seule', 'Renommer']]) {
        for (const path of ['/bo', `/bo?joueur=${id}`, `/bo?jour=${parisDay(NOW)}`]) {
          const res = await r(env, path, { headers: { cookie: lang ? `${cookie}; ${lang}` : cookie } });
          expect(res.status).toBe(200);
          const page = await res.text();
          expect(page).toContain(readOnly);
          expect(page).not.toContain('Lucie');
          expect(page).not.toContain('/bo/nom');
          expect(page).not.toContain(rename);
          expect(page).toContain(playerName(id));
        }
      }
      // (l'auteur, lui, voit toujours le nom qu'il a donné et son formulaire)
      const author = `ceionia_bo=${await newSession({ key: `secret-app\u0000${ADMIS}`, salt: 'sel' }, NOW)}`;
      const page = await (await r(env, `/bo?joueur=${id}`, { headers: { cookie: author } })).text();
      expect(page).toContain('Cousine Lucie');
      expect(page).toContain('action="/bo/nom"');
      expect(page).not.toContain('Lecture seule');
      expect(page).not.toContain('Hanya baca');
    });

    it('la langue : le cookie du sélecteur est posé puis retenu, le lecteur est en indonésien sans choix, l’auteur en français', async () => {
      const { env } = withReader();
      const cookie = await readerCookie(env);
      const author = `ceionia_bo=${await newSession({ key: `secret-app\u0000${ADMIS}`, salt: 'sel' }, NOW)}`;
      const get = async (c: string, path = '/bo') => (await (await r(env, path, { headers: { cookie: c } })).text());
      expect(await get(cookie)).toContain('<html lang="id">');
      expect(await get(author)).toContain('<html lang="fr">');
      // (?lang= pose le cookie de langue puis revient sur la même page, sans le paramètre mais avec le reste de la requête)
      const ask = await r(env, `/bo?joueur=${id}&lang=fr`, { headers: { cookie } });
      expect(ask.status).toBe(303);
      expect(ask.headers.get('location')).toBe(`/bo?joueur=${id}`);
      const lang = ask.headers.get('set-cookie')!;
      expect(lang).toMatch(/^ceionia_bo_langue=fr; Path=\/bo; Secure; SameSite=Lax; Max-Age=\d+$/);
      expect((await r(env, '/bo?lang=id', { headers: { cookie: author } })).headers.get('location')).toBe('/bo');
      // (une langue inconnue : on revient sans rien poser)
      const odd = await r(env, '/bo?lang=xx', { headers: { cookie } });
      expect(odd.status).toBe(303);
      expect(odd.headers.get('set-cookie')).toBeNull();
      // (retenue : le cookie suivant donne la langue, chez l'auteur comme chez le lecteur ; une valeur inconnue est ignorée)
      expect(await get(`${cookie}; ceionia_bo_langue=fr`)).toContain('<html lang="fr">');
      expect(await get(`${author}; ceionia_bo_langue=id`)).toContain('<html lang="id">');
      expect(await get(`${cookie}; ceionia_bo_langue=zz`)).toContain('<html lang="id">');
      // (le sélecteur garde la page et le joueur choisis)
      const withSwitch = await get(`${cookie}`, `/bo?joueur=${id}`);
      expect(withSwitch).toContain(`<a href="/bo?joueur=${id}&#38;lang=fr" hreflang="fr">FR</a>`);
    });

    it('la connexion elle-même suit la langue : cookie, sinon la langue du navigateur, sinon le français', async () => {
      const { env } = withReader();
      const page = async (headers: Record<string, string>) => (await r(env, '/bo', { headers })).text();
      expect(await page({})).toContain('Se connecter avec GitHub');
      expect(await page({ 'accept-language': 'id-ID,id;q=0.9,en;q=0.5' })).toContain('Masuk dengan GitHub');
      expect(await page({ 'accept-language': 'en-US,en;q=0.9,id;q=0.5' })).toContain('Se connecter avec GitHub');
      expect(await page({ 'accept-language': 'id', cookie: 'ceionia_bo_langue=fr' })).toContain('Se connecter avec GitHub');
      expect(await page({ cookie: 'ceionia_bo_langue=id' })).toContain('Masuk dengan GitHub');
    });

    it('ne peut pas renommer (403), rien n’est écrit', async () => {
      const { env, db } = withReader();
      const cookie = await readerCookie(env);
      const res = await r(env, '/bo/nom', { method: 'POST', headers: { cookie, origin: 'https://ceionia.test' }, body: new URLSearchParams({ joueur: id, nom: 'Pirate' }) });
      expect(res.status).toBe(403);
      expect(db.sql.prepare('SELECT name FROM player_names').all()).toEqual([{ name: 'Cousine Lucie' }]);
    });

    it('un compte inconnu reste refusé, un lecteur retiré perd l’accès, sa session ne vaut pas celle de l’auteur', async () => {
      const { env } = withReader();
      github(AUTRE);
      const l = await login(env);
      const refused = await l.back(`code=bon-code&state=${l.state}`);
      expect(refused.status).toBe(403);
      expect(await refused.text()).not.toContain(String(LECTEUR));
      const cookie = await readerCookie(env);
      expect((await r({ ...env, BO_READER_IDS: '' }, '/bo', { headers: { cookie } })).status).toBe(401);
      expect((await r({ ...env, BO_READER_IDS: undefined }, '/bo', { headers: { cookie } })).status).toBe(401);
      // (sa signature ne se recopie pas sur un autre identifiant, ni en session d'auteur)
      expect((await r({ ...env, BO_READER_IDS: `${LECTEUR},5` }, '/bo', { headers: { cookie: cookie.replace('.l777001.', '.l5.') } })).status).toBe(401);
      expect((await r(env, '/bo', { headers: { cookie: cookie.replace('.l777001.', '.') } })).status).toBe(401);
      // (l'auteur dans la liste des lecteurs reste l'auteur)
      expect(readerIds(`${ADMIS}, 12 ,x,13`, String(ADMIS))).toEqual(['12', '13']);
      expect(await sessionValid(cookie.slice('ceionia_bo='.length), { key: `secret-app\u0000${ADMIS}`, salt: 'sel' }, NOW)).toBe(false);
    });
  });
});

describe('mesure d’audience : le pays du joueur', () => {
  const withCf = (req: Request, country: unknown) => Object.defineProperty(req, 'cf', { value: { country } });
  const req = (body: object, country?: unknown) => {
    const q = new Request('https://ceionia.test/api/ping', { method: 'POST', body: js(body), headers: { origin: 'https://ceionia.test' } });
    return country === undefined ? q : withCf(q, country);
  };
  it('lu dans request.cf.country, jamais l’adresse IP ; absent ou illisible : rien, le signal passe', () => {
    expect(countryOf(req(ok, 'ID'))).toBe('ID');
    expect(countryOf(req(ok))).toBeNull();
    for (const bad of ['XX', 'T1', 'id', 'IDN', '', 42, null]) expect(countryOf(req(ok, bad))).toBeNull();
  });
  it('rangé sur le joueur, la partie et la visite, le premier reçu gagne', async () => {
    const env: Env = { DB: fakeD1() };
    const db = env.DB as ReturnType<typeof fakeD1>;
    expect((await ping(req({ p: P, k: 'visit', l: 'fr', b: '0.1.2' }, 'ID'), env)).status).toBe(204);
    expect((await ping(req({ ...ok, k: 'start', t: 0 }, 'ID'), env)).status).toBe(204);
    expect((await ping(req({ ...ok, k: 'tick', t: 60 }, 'FR'), env)).status).toBe(204);
    expect((await ping(req({ ...ok, k: 'tick', t: 60 }), env)).status).toBe(204);
    expect(db.sql.prepare('SELECT country FROM players').get()).toEqual({ country: 'ID' });
    expect(db.sql.prepare('SELECT country FROM sessions').get()).toEqual({ country: 'ID' });
    expect(db.sql.prepare('SELECT country FROM visits').get()).toEqual({ country: 'ID' });
    // (sans pays, d'un vieux signal ou d'un essai : le signal passe, rien n'est rangé)
    const Q = uuid(), T = uuid();
    expect((await ping(req({ ...ok, p: Q, s: T, k: 'start', t: 0 }), env)).status).toBe(204);
    expect(db.sql.prepare('SELECT country FROM players WHERE id = ?').get(Q)).toEqual({ country: null });
  });
  it('la carte Pays, la colonne de la liste et la fiche : l’Indonésie mise en avant', async () => {
    const db = fakeD1();
    const pl = db.sql.prepare('INSERT INTO players VALUES (?, ?, ?, ?, 0, ?, ?, 1, NULL, NULL, ?)');
    pl.run('a1', NOW - 50, NOW - 10, 600, 'fr', '0.1.2', 'ID');
    pl.run('a2', NOW - 50, NOW - 10, 300, 'en', '0.1.2', 'ID');
    pl.run('b1', NOW - 50, NOW - 10, 900, 'fr', '0.1.2', 'FR');
    pl.run('c1', NOW - 50, NOW - 10, 60, 'fr', '0.1.1', null);
    db.sql.prepare("INSERT INTO sessions (id, player, started_at, last_at, seconds, start_age, max_age, mode, difficulty, launch, version, country) VALUES ('s1', 'a1', ?, ?, 600, 0, 0, 'normal', 'normal', 'new', '0.1.2', 'ID')").run(NOW - 50, NOW - 10);
    db.sql.prepare("INSERT INTO visits VALUES ('v1', ?, ?, 1, 'fr', '0.1.2', NULL, 'ID'), ('v2', ?, ?, 1, 'fr', '0.1.2', NULL, 'ID')").run(NOW, NOW, NOW, NOW);
    const rep = await loadReport(db, NOW, 0, 'a1');
    expect(rep.countries).toEqual([
      { country: 'ID', players: 2, seconds: 900, sessions: 1, visitors: 2 },
      { country: 'FR', players: 1, seconds: 900, sessions: 0, visitors: 0 },
      { country: '', players: 1, seconds: 60, sessions: 0, visitors: 0 },
    ]);
    expect(countryName('ID')).toBe('Indonésie');
    expect(countryName(null)).toBe('–');
    const page = reportPage(rep);
    expect(page).toContain('Quel pays ?');
    expect(page).toContain('<tr class="hi"><td>Indonésie</td>');
    expect(page).toContain('Indonésie : <b>2</b> joueur(s)');
    expect(page).toContain('<th>Pays</th>');
    expect(page).toContain('<dt>Pays</dt><dd>Indonésie</dd>');
  });
});

describe('mesure d’audience : rapport calculé par la base', () => {
  it('joueurs du jour et de la semaine, temps, médianes, âges, 30 jours, pages', async () => {
    const db = fakeD1(), day = 86400;
    const pl = db.sql.prepare('INSERT INTO players VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, NULL)');
    pl.run('a', NOW - day, NOW, 600, 1, 'fr', 'x');
    pl.run('b', NOW - 4 * day, NOW - 3 * day, 1200, 2, 'en', 'x');
    pl.run('c', NOW - 11 * day, NOW - 10 * day, 60, 0, '<b>', 'x');
    pl.run('d', NOW - 2 * day, NOW - 2 * day, 0, -1, 'fr', 'x');
    const se = db.sql.prepare("INSERT INTO sessions VALUES (?, ?, ?, ?, ?, 0, ?, 'normal', 'normal', 'new', 'x', NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, 0, NULL)");
    se.run('s1', 'a', NOW, NOW, 300, 1); se.run('s2', 'a', NOW - day, NOW - day, 300, 0); se.run('s3', 'b', NOW - 3 * day, NOW - 3 * day, 1260, 2);
    db.sql.exec("INSERT INTO days VALUES ('2026-11-26', 'a', 600), ('2026-11-23', 'b', 1260), ('2026-01-01', 'z', 9)");
    const r = await loadReport(db, NOW);
    expect(r.players).toEqual({ today: 1, week: 3, total: 4, idle: 1 });
    expect(r.sessions).toEqual({ today: 1, total: 3 });
    expect(r.time.total).toBe(1860);
    expect(r.time.perPlayer).toEqual({ mean: 465, median: 330 });
    expect(r.time.perSession).toEqual({ mean: 620, median: 300 });
    expect(r.ages.map((a) => a.players)).toEqual([1, 1, 1, 0, 0, 0]);
    expect(r.sandboxOnly).toBe(1);
    // (par tranche de temps : 60 s, 600 s, 1 200 s ; le joueur sans une minute de jeu n'y est pas)
    expect(r.bands).toEqual([1, 1, 1, 0, 0]);
    expect(r.days).toHaveLength(30);
    expect(r.days[29]).toEqual({ day: '2026-11-26', players: 1, seconds: 600 });
    expect(r.days[26]).toEqual({ day: '2026-11-23', players: 1, seconds: 1260 });
    expect(r.list.map((p) => p.id)).toEqual(['a', 'd', 'b', 'c']);
    expect(r.list[0].sessions).toBe(2);
    const html = reportPage(r);
    expect(html).toContain('&#60;b&#62;');
    expect(html).not.toContain('<td><b>');
    expect(html).toContain('10 min');
    expect(html).toContain('30 min à 1 h');
    expect(loginPage('refuse')).toContain('Ce compte GitHub n’a pas accès');
    expect(loginPage()).toContain('href="/bo/login"');
  });
  it('âge atteint en jouant : rouvrir une vieille sauvegarde ne compte pas (cas réel, 27 nov. 2026)', async () => {
    const db = fakeD1();
    db.sql.prepare("INSERT INTO players VALUES ('ami', ?, ?, 4269, 4, 'fr', 'x', 4, NULL, NULL, NULL)").run(NOW - 9000, NOW);
    const se = db.sql.prepare("INSERT INTO sessions VALUES (?, 'ami', ?, ?, ?, ?, ?, 'normal', 'normal', ?, 'x', NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, 0, NULL)");
    se.run('o1', NOW - 9000, NOW - 9000, 20, 4, 4, 'continue');
    se.run('o2', NOW - 8900, NOW - 8900, 53, 0, 0, 'new');
    se.run('o3', NOW - 8800, NOW - 7000, 1465, 0, 1, 'continue');
    se.run('o4', NOW - 7000, NOW, 2731, 1, 2, 'continue');
    // un autre joueur n'a fait que rouvrir une partie au Moderne : faute de mieux, cet âge
    db.sql.prepare("INSERT INTO players VALUES ('vieux', ?, ?, 30, 4, 'fr', 'x', 1, NULL, NULL, NULL)").run(NOW - 100, NOW - 100);
    db.sql.prepare("INSERT INTO sessions VALUES ('v1', 'vieux', ?, ?, 30, 4, 4, 'normal', 'normal', 'continue', 'x', NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, 0, NULL)").run(NOW - 100, NOW - 100);
    const r = await loadReport(db, NOW);
    expect(r.ages.map((a) => a.players)).toEqual([0, 0, 1, 0, 1, 0]);
    expect(r.list.find((p) => p.id === 'ami')?.max_age).toBe(2);
  });
  it('temps par âge : la reprise des anciennes parties, un morceau coloré par joueur et par âge joué', async () => {
    const db = fakeD1();
    db.sql.exec('DELETE FROM player_ages');
    db.sql.prepare("INSERT INTO players VALUES ('ami', ?, ?, 900, 2, 'fr', 'x', 2, NULL, NULL, NULL)").run(NOW - 900, NOW);
    db.sql.prepare("INSERT INTO players VALUES ('bac', ?, ?, 600, -1, 'fr', 'x', 1, NULL, NULL, NULL)").run(NOW - 600, NOW);
    const se = db.sql.prepare("INSERT INTO sessions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'x', NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL, 0, NULL)");
    se.run('a1', 'ami', NOW, NOW, 600, 0, 2, 'normal', 'normal'); // 200 s dans chacun des trois âges
    se.run('a2', 'ami', NOW, NOW, 300, 2, 2, 'normal', 'normal');
    se.run('b1', 'bac', NOW, NOW, 600, 4, 4, 'sandbox', 'sandbox');
    // (la reprise de la migration, rejouée sur ces parties)
    const mig = readFileSync('migrations/0003_temps_par_age.sql', 'utf8');
    db.sql.exec(mig.slice(mig.indexOf('INSERT OR IGNORE')));
    const r = await loadReport(db, NOW);
    expect(r.ageTime).toEqual([{ player: 'ami', age: 0, seconds: 200 }, { player: 'ami', age: 1, seconds: 200 }, { player: 'ami', age: 2, seconds: 500 }]);
    const html = reportPage(r);
    // des noms et des couleurs, partout les mêmes : trois âges joués, plus la barre de l'âge atteint
    expect(r.reached).toEqual([{ player: 'ami', age: 2 }, { player: 'bac', age: -1 }]);
    expect(html.split(`title="${playerName('ami')} (ami) :`)).toHaveLength(4);
    expect(html.split(`background:${playerColor(0)}`)).toHaveLength(6);
    expect(html.split(`background:${playerColor(1)}`)).toHaveLength(3);
    // des voisins d'arrivée bien écartés
    const hue = (i: number) => Number(/hsl\((\d+)/.exec(playerColor(i))![1]);
    for (let i = 0; i < 20; i++) expect(Math.min(Math.abs(hue(i) - hue(i + 1)), 360 - Math.abs(hue(i) - hue(i + 1)))).toBeGreaterThan(100);
    expect(playerName('ami')).toBe(playerName('ami'));
    // un clic sur un joueur : sa fiche, ses parties, les autres pâlissent
    expect(r.focus).toBeNull();
    expect(html).toContain('href="/bo?joueur=ami"');
    expect(html).not.toContain('class="dim"');
    const f = await loadReport(db, NOW, 0, 'ami');
    expect(f.focus?.player.max_age).toBe(2);
    expect(f.focus?.sessions).toHaveLength(2);
    const fh = reportPage(f);
    expect(fh).toContain('class="c focus"');
    expect(fh).toContain('Préhistoire → Médiéval');
    expect(fh.split('class="dim"')).toHaveLength(2); // le seul morceau de « bac » (bac à sable seul)
    expect((await loadReport(db, NOW, 0, 'personne')).focus).toBeNull();
    // un clic sur un jour : ses joueurs, les autres pâlissent
    db.sql.exec("INSERT INTO days VALUES ('2026-11-26', 'bac', 600)");
    expect(html).toContain('href="/bo?jour=2026-11-26"');
    const j = await loadReport(db, NOW, 0, '', '2026-11-26');
    expect(j.day).toEqual({ day: '2026-11-26', players: [{ player: 'bac', seconds: 600, isle: null }] });
    const jh = reportPage(j);
    expect(jh).toContain('Le 26/11 : 1 joueur(s), 10 min de jeu');
    expect(jh.split('class="dim"')).toHaveLength(4 + 1); // les quatre morceaux de « ami », pas celui de « bac »
    expect((await loadReport(db, NOW, 0, '', '2026-11-20')).day?.players).toEqual([]);
    // la version du jeu, la même que celle des signaux
    expect(html).toContain(`Version du jeu en ligne : <b>${VERSION}</b>`);
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe(VERSION);
    expect(new Set(Array.from({ length: 50 }, () => playerName(uuid()))).size).toBeGreaterThan(40);
  });
  it('médiane impaire et base vide, pagination', async () => {
    const db = fakeD1();
    expect((await loadReport(db, NOW)).time.perPlayer.median).toBe(0);
    const pl = db.sql.prepare("INSERT INTO players VALUES (?, ?, ?, ?, 0, 'fr', 'x', 0, NULL, NULL, NULL)");
    for (let i = 0; i < PAGE + 5; i++) pl.run(`j${i}`, NOW - i, NOW - i, i);
    const r = await loadReport(db, NOW, 1);
    expect(r.time.perPlayer.median).toBe(52);
    expect(r.list).toHaveLength(5);
    expect(r.list[0].id).toBe(`j${PAGE}`);
  });
  it('durées lisibles', () => {
    expect(duration(45)).toBe('45 s');
    expect(duration(720)).toBe('12 min');
    expect(duration(3 * 3600 + 5 * 60)).toBe('3 h 05');
    expect(duration(3599 + 3600)).toBe('2 h 00');
    expect(duration(27664 * 3600 + 28 * 60)).toBe('27 664 h 28');
  });
});

describe('mesure d’audience : côté jeu', () => {
  const st = { age: () => 3, mode: () => 'hell' as const, difficulty: () => 'normal' as const, lang: () => 'en' as const, isle: () => 'Port-Ébène' };
  const store = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
  beforeEach(() => store.clear());

  it('le signal du jeu passe la validation du serveur', () => {
    const p = parsePing(payload(uuid(), uuid(), 'start', 0, st, 'continue'));
    expect(p).toMatchObject({ k: 'start', a: 3, m: 'hell', l: 'en', r: 'continue', n: 'Port-Ébène' });
    expect(p).not.toHaveProperty('g');
  });
  it('les conditions qui manquent partent avec leur compte, en clés courtes, et le serveur les lit', () => {
    const miss = { ...st, progress: () => ({ met: 5, total: 7, missing: ['house', 'exp:mammoth'] }) };
    expect(JSON.parse(payload(uuid(), uuid(), 'tick', 60, miss))).toMatchObject({ c: 5, q: 7, x: 'house,exp:mammoth' });
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, miss))).toMatchObject({ c: 5, q: 7, x: ['house', 'exp:mammoth'] });
    // toutes remplies : la liste vide part aussi (elle efface l'ancienne)
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, progress: () => ({ met: 7, total: 7, missing: [] }) }))).toMatchObject({ x: [] });
    // beaucoup de conditions : le signal reste sous la taille acceptée
    const long = Array.from({ length: 40 }, (_, i) => `exp:mission${i}xxxxxxxxxxx`);
    const body = payload(uuid(), uuid(), 'tick', 60, { ...st, progress: () => ({ met: 0, total: 40, missing: long }) });
    expect(typeof parsePing(body)).toBe('object');
  });
  it('la partie guidée est marquée à part (g: 1), et le serveur la garde', () => {
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, guided: () => true }))).toMatchObject({ k: 'tick', g: 1 });
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, guided: () => false }))).not.toHaveProperty('g');
  });
  it('le peuple joué part s’il n’est pas l’Europe (v), un peuple inconnu est laissé de côté', () => {
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, civ: () => 'polynesiens' }))).toMatchObject({ k: 'tick', v: 'polynesiens' });
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, civ: () => 'europe' }))).not.toHaveProperty('v');
    const odd = JSON.parse(payload(uuid(), uuid(), 'tick', 60, st));
    expect(parsePing(JSON.stringify({ ...odd, v: 'martiens' }))).not.toHaveProperty('v');
  });
  it('l’identifiant change au bout de 13 mois, le refus l’efface', () => {
    const t = Date.UTC(2026, 0, 1);
    const id = playerId(t);
    expect(playerId(t + 100 * 86400e3)).toBe(id);
    const next = playerId(t + ID_DAYS * 86400e3);
    expect(next).not.toBe(id);
    setAudienceOff(true);
    expect(audienceOff()).toBe(true);
    expect(store.get('ceionia.audience')).not.toContain(next);
    setAudienceOff(false);
    expect(audienceOff()).toBe(false);
    // un identifiant du premier build, sans date : gardé, daté du jour
    store.set('ceionia.audience', js({ id: P }));
    expect(playerId(t)).toBe(P);
    expect(JSON.parse(store.get('ceionia.audience')!).at).toBe(t);
  });
  it('rien ne part dans les tests', () => {
    expect(startAudience(st, 'new')).toBeNull();
  });
});

describe('mesure d’audience : le début de partie (visites, tutoriel, conditions de l’âge)', () => {
  const SITE = 'https://ceionia.test';
  const uid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
  const visit = (o: object = {}) => ({ p: P, k: 'visit', l: 'fr', b: '0.0.9', ...o });

  it('le signal de visite : joueur, langue, version et site d’où il vient, sans partie', () => {
    expect(parsePing(js(visit({ f: 'www.YouTube.com', s: S, t: 9 })))).toEqual({ ...visit(), f: 'youtube.com' });
    expect(parsePing(js(visit({ l: 'de' })))).toBe('langue');
    expect(parsePing(js(visit({ b: '<x>' })))).toBe('version');
    expect(parsePing(js(visit({ p: 'x' })))).toBe('joueur');
  });
  it('l’état du tutoriel et les conditions : lus s’ils sont lisibles, jamais une raison de refuser ; les anciens signaux passent', () => {
    expect(parsePing(js({ ...ok, u: 'skip:food', c: 3, q: 7 }))).toEqual({ ...ok, u: 'skip:food', c: 3, q: 7 });
    expect(parsePing(js({ ...ok, u: 'done' }))).toEqual({ ...ok, u: 'done' });
    for (const u of ['<b>', 'skip:', 3, 'x'.repeat(40), 'Skip:food']) expect(parsePing(js({ ...ok, u }))).toEqual(ok);
    for (const [c, q] of [[4, 3], [-1, 3], [1, 0], [1.5, 3], ['1', 3], [1, 99]]) expect(parsePing(js({ ...ok, c, q }))).toEqual(ok);
    expect(parsePing(js(ok))).toEqual(ok);
  });
  it('les étapes du serveur suivent celles du tutoriel, et leur rang', () => {
    expect([...TUTO_STEPS]).toEqual(Object.keys(TUTO_TEXT.steps));
    expect(tutoRank('welcome')).toBe(0);
    expect(tutoRank('skip:food')).toBe(4);
    expect(tutoRank('done')).toBe(TUTO_STEPS.length);
    expect(tutoRank('off')).toBeNull();
    expect(tutoRank('inconnue')).toBeNull();
    expect(tutoRank(undefined)).toBeNull();
  });
  it('gardés sur la partie : le dernier état et les dernières conditions reçus, l’étape la plus loin atteinte', async () => {
    const db = fakeD1();
    const row = () => ({ ...(db.sql.prepare('SELECT tuto, tuto_rank, cond_met, cond_total FROM sessions').get() as object) });
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new', u: 'welcome', c: 0, q: 6 }), NOW);
    expect(row()).toEqual({ tuto: 'welcome', tuto_rank: 0, cond_met: 0, cond_total: 6 });
    await recordPing(db, pingOf({ k: 'tick', t: 60, u: 'road', c: 2, q: 6 }), NOW + 60);
    // « Recommencer » : l'étape revient au début, la plus loin atteinte reste
    await recordPing(db, pingOf({ k: 'tick', t: 60, u: 'camera', c: 3, q: 6 }), NOW + 120);
    expect(row()).toEqual({ tuto: 'camera', tuto_rank: 5, cond_met: 3, cond_total: 6 });
    // un signal d'un ancien build : rien ne change
    await recordPing(db, pingOf({ k: 'tick', t: 60 }), NOW + 180);
    expect(row()).toEqual({ tuto: 'camera', tuto_rank: 5, cond_met: 3, cond_total: 6 });
    await recordPing(db, pingOf({ k: 'tick', t: 60, u: 'done' }), NOW + 240);
    expect(row()).toMatchObject({ tuto: 'done', tuto_rank: 10 });
    // une partie d'un ancien build : tout reste vide
    const old = fakeD1();
    await recordPing(old, pingOf({ k: 'start', t: 0, r: 'new' }), NOW);
    expect({ ...(old.sql.prepare('SELECT tuto, tuto_rank, cond_met, cond_total FROM sessions').get() as object) }).toEqual({ tuto: null, tuto_rank: null, cond_met: null, cond_total: null });
  });
  it('les conditions qui manquent : lues seulement avec leur compte, clés illisibles laissées de côté', () => {
    expect(parsePing(js({ ...ok, c: 5, q: 7, x: 'house,exp:mammoth,house' }))).toEqual({ ...ok, c: 5, q: 7, x: ['house', 'exp:mammoth'] });
    expect(parsePing(js({ ...ok, c: 7, q: 7, x: '' }))).toEqual({ ...ok, c: 7, q: 7, x: [] });
    expect(parsePing(js({ ...ok, c: 5, q: 7, x: 'house,<b>,exp:,Pop,well' }))).toEqual({ ...ok, c: 5, q: 7, x: ['house', 'well'] });
    // sans compte, ou pas un texte : ignorées, le signal passe
    expect(parsePing(js({ ...ok, x: 'house' }))).toEqual(ok);
    expect(parsePing(js({ ...ok, c: 5, q: 7, x: ['house'] }))).toEqual({ ...ok, c: 5, q: 7 });
  });
  it('ce qui manque : gardé sur la partie, la dernière liste reçue ; dans /bo, la condition qui bloque le plus par âge', async () => {
    const db = fakeD1();
    const miss = () => (db.sql.prepare('SELECT cond_missing FROM sessions WHERE id = ?').get(S) as { cond_missing: string | null }).cond_missing;
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new', a: 0, c: 4, q: 6, x: ['house', 'pop'] }), NOW);
    expect(miss()).toBe('["house","pop"]');
    // un signal d'un ancien build (sans la liste) garde la dernière ; une liste vide la remplace
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, c: 4, q: 6 }), NOW + 60);
    expect(miss()).toBe('["house","pop"]');
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, c: 6, q: 6, x: [] }), NOW + 120);
    expect(miss()).toBe('[]');
    // trois autres joueurs à la Préhistoire : le mammouth manque à deux, seul à l'un ; un joueur au bac à sable ne compte pas
    const play = async (i: number, x: string[], o: Partial<Ping> = {}) => {
      await recordPing(db, pingOf({ p: uid(i), s: uid(100 + i), k: 'start', t: 0, r: 'new', a: 0, c: 6 - x.length, q: 6, x, ...o }), NOW, 'itch');
    };
    await play(1, ['exp:mammoth']);
    await play(2, ['exp:mammoth', 'house']);
    await play(3, ['well'], { a: 1, k: 'start' });
    await play(4, ['house'], { m: 'sandbox', d: 'sandbox' });
    // le joueur 1 a une partie plus ancienne : seule sa dernière compte
    await recordPing(db, pingOf({ p: uid(1), s: uid(201), k: 'start', t: 0, r: 'new', a: 0, c: 0, q: 6, x: ['pop'] }), NOW - 500, 'itch');
    const r = await loadReport(db, NOW + 1000);
    expect(r.blocked).toEqual([
      { age: 0, players: 3, keys: [{ key: 'exp:mammoth', players: 2, alone: 1 }, { key: 'house', players: 1, alone: 0 }] },
      { age: 1, players: 1, keys: [{ key: 'well', players: 1, alone: 1 }] },
    ]);
    // (le joueur `P` n'a plus rien qui manque : compté à son âge, sans condition)
    expect((await loadReport(db, NOW + 1000, 0, '', '', 'itch')).blocked[0].players).toBe(2);
    const h = reportPage(r);
    expect(h).toContain("Ce qui manque pour l'âge suivant");
    expect(h).toContain('Préhistoire → Antiquité : 3 joueur(s)');
    expect(h).toContain('Expédition « Chasser le mammouth »');
    expect(h).toContain('dont 1 seule');
    const f = await loadReport(db, NOW + 1000, 0, uid(2));
    expect(reportPage(f)).toContain('Manque :</div><div><span class="chip">Expédition « Chasser le mammouth »</span><span class="chip">Huttes, maisons</span>');
  });
  it('les visites : une ligne par joueur, comptée, avec sa source ; plafond des nouveaux venus ; purgées après 13 mois', async () => {
    const db = fakeD1();
    const v = parsePing(js(visit())) as Visit;
    expect(await recordVisit(db, v, NOW, 'itch')).toBe('ok');
    expect(await recordVisit(db, { ...v, b: '0.1.0' }, NOW + 60, 'site')).toBe('ok');
    expect({ ...(db.sql.prepare('SELECT first_at, last_at, visits, version, source FROM visits').get() as object) })
      .toEqual({ first_at: NOW, last_at: NOW + 60, visits: 2, version: '0.1.0', source: 'itch' });
    // (pas de joueur ni de partie : la visite ne compte pas dans les joueurs)
    expect((db.sql.prepare('SELECT COUNT(*) AS n FROM players').get() as { n: number }).n).toBe(0);
    const ins = db.sql.prepare("INSERT INTO visits VALUES (?, ?, ?, 1, 'fr', 'x', NULL, NULL)");
    for (let i = 0; i < MAX_NEW_VISITS_DAY; i++) ins.run(`v${i}`, NOW - 60, NOW - 60);
    expect(await recordVisit(db, { ...v, p: uuid() }, NOW)).toBe('plafond');
    expect(await recordVisit(db, v, NOW + 120)).toBe('ok');
    db.sql.exec('DELETE FROM visits');
    await recordVisit(db, v, NOW - 400 * 86400);
    await recordVisit(db, { ...v, p: uuid() }, NOW);
    await purge(db, NOW, 396);
    expect((db.sql.prepare('SELECT COUNT(*) AS n FROM visits').get() as { n: number }).n).toBe(1);
  });
  it('la requête /api/ping range une visite, avec la source de l’en-tête Origin', async () => {
    const db = fakeD1();
    const res = await ping(new Request(`${SITE}/api/ping`, { method: 'POST', body: js(visit({ f: 'reddit.com' })), headers: { origin: SITE } }), { DB: db }, NOW);
    expect(res.status).toBe(204);
    expect({ ...(db.sql.prepare('SELECT player, source FROM visits').get() as object) }).toEqual({ player: P, source: 'site:reddit.com' });
  });
  it('l’entonnoir, le tutoriel passé ou suivi, filtrables par source ; affichés dans /bo', async () => {
    const db = fakeD1();
    type St = { u?: string; a?: number; m?: Ping['m']; d?: Ping['d'] };
    const play = async (p: string, s: string, steps: St[], src: string, t0: number) => {
      const o = (x: St) => ({ u: x.u, m: x.m ?? 'normal', d: x.d ?? 'normal' });
      await recordPing(db, pingOf({ p, s, k: 'start', t: 0, r: 'new', a: 0, ...o(steps[0]) }), t0, src);
      for (let i = 1; i < steps.length; i++) await recordPing(db, pingOf({ p, s, k: steps[i].a !== undefined ? 'age' : 'tick', t: 60, a: steps[i].a ?? 0, ...o(steps[i]) }), t0 + i * 60, src);
    };
    // 1 : la page seule ; 2 : le bac à sable seul ; 3 : passe le tutoriel à « food » ; 4 : le finit, jusqu'au Médiéval ;
    // 5 : tutoriel désactivé ; 6 : joue sans visite connue (avant 0.0.9), hors de l'entonnoir
    for (const i of [1, 2, 3, 4, 5]) await recordVisit(db, { k: 'visit', p: uid(i), l: 'fr', b: '0.0.9' }, NOW, i === 3 ? 'site' : 'itch');
    await play(uid(2), uid(102), [{ m: 'sandbox', d: 'sandbox' }, { m: 'sandbox', d: 'sandbox' }], 'itch', NOW);
    await play(uid(3), uid(103), [{ u: 'welcome' }, { u: 'fire' }, { u: 'food' }, { u: 'skip:food' }], 'site', NOW);
    await play(uid(4), uid(104), [{ u: 'welcome' }, { u: 'time' }, { u: 'done' }, { u: 'done', a: 1 }, { u: 'done', a: 2 }, { u: 'done' }], 'itch', NOW);
    await play(uid(5), uid(105), [{ u: 'off' }, { u: 'off' }], 'itch', NOW);
    await play(uid(6), uid(106), [{ u: 'welcome' }, { u: 'skip:welcome' }], 'itch', NOW);
    const r = await loadReport(db, NOW + 1000, 0, uid(3));
    expect(r.funnel).toEqual({ visits: 5, played: 3, steps: [2, 2, 2, 2, 2, 1, 1, 1, 1, 1], done: 1, antiquity: 1, medieval: 1, off: 1 });
    expect(r.tuto.skip).toEqual({ players: 2, seconds: 180 + 60 });
    expect(r.tuto.follow).toEqual({ players: 1, seconds: 300 });
    expect(r.tuto.off.players).toBe(1);
    expect(r.tuto.skipAt.filter((x) => x.players)).toEqual([{ step: 'welcome', players: 1 }, { step: 'food', players: 1 }]);
    // la source choisie : l'entonnoir et le tutoriel ne comptent qu'elle (« site » compte aussi « site:<hôte> »)
    const itch = await loadReport(db, NOW + 1000, 0, '', '', 'itch');
    expect(itch.funnel).toMatchObject({ visits: 4, played: 2, done: 1 });
    expect(itch.tuto.skip.players).toBe(1);
    const site = await loadReport(db, NOW + 1000, 0, '', '', 'site');
    expect(site.funnel).toMatchObject({ visits: 1, played: 1, done: 0 });
    expect(r.focus?.sessions[0]).toMatchObject({ tuto: 'skip:food', cond_met: null });
    const h = reportPage(r);
    expect(h).toContain('Le début de partie');
    expect(h).toContain('Pages ouvertes');
    expect(h).toContain('Tutoriel 4. Maison et puits');
    expect(h).toContain('Tutoriel : passé à 5. La production');
    expect(h).toContain('passé à 5. La production');
    expect(h).toContain('href="/bo?source=itch"');
    expect(reportPage(itch)).toContain('class="on">itch.io');
    expect(tutoLabel(null)).toBe('–');
    expect(tutoLabel('off')).toBe('désactivé');
    expect(tutoLabel('done')).toBe('fini');
    expect(tutoLabel('<x>')).toBe('&#60;x&#62;');
    expect(SOURCE_RE.test('site:youtube.com')).toBe(true);
    expect(SOURCE_RE.test('site:x OR 1')).toBe(false);
  });
  it('le peuple joué : rangé en base, montré sur la fiche, une partie européenne reste sans', async () => {
    const db = fakeD1();
    await recordPing(db, pingOf({ p: uid(1), s: uid(201), k: 'start', t: 0, r: 'new', a: 0, v: 'polynesiens' }), NOW, 'itch');
    await recordPing(db, pingOf({ p: uid(1), s: uid(201), k: 'tick', t: 60, a: 0 }), NOW + 60, 'itch');
    await recordPing(db, pingOf({ p: uid(1), s: uid(202), k: 'start', t: 0, r: 'new', a: 0 }), NOW + 120, 'itch');
    expect(db.sql.prepare('SELECT id, civ FROM sessions ORDER BY id').all().map((x) => ({ ...x }))).toEqual([{ id: uid(201), civ: 'polynesiens' }, { id: uid(202), civ: null }]);
    const h = reportPage(await loadReport(db, NOW + 1000, 0, uid(1)));
    expect(h.match(/>Mahina</g)?.length).toBe(1);
  });
  it('le peuple joué depuis la 0.1.0 : compté par peuple, et dans la liste des joueurs', async () => {
    const db = fakeD1();
    const b = '0.1.0';
    await recordPing(db, pingOf({ p: uid(1), s: uid(301), k: 'start', t: 0, r: 'new', a: 0, b, v: 'polynesiens' }), NOW, 'itch');
    await recordPing(db, pingOf({ p: uid(1), s: uid(301), k: 'tick', t: 60, a: 0, b }), NOW + 60, 'itch');
    await recordPing(db, pingOf({ p: uid(2), s: uid(302), k: 'start', t: 0, r: 'new', a: 0, b, v: 'polynesiens' }), NOW + 70, 'itch');
    await recordPing(db, pingOf({ p: uid(2), s: uid(303), k: 'start', t: 0, r: 'new', a: 0, b }), NOW + 80, 'itch');
    // (une partie d'avant le choix du peuple : pas comptée)
    await recordPing(db, pingOf({ p: uid(3), s: uid(304), k: 'start', t: 0, r: 'new', a: 0, b: '0.0.18' }), NOW + 90, 'itch');
    const r = await loadReport(db, NOW + 1000);
    expect(r.civs).toEqual([{ civ: 'polynesiens', sessions: 2, players: 2, seconds: 60 }, { civ: 'europe', sessions: 1, players: 1, seconds: 0 }]);
    expect(Object.fromEntries(r.list.map((x) => [x.id, x.mahina]))).toEqual({ [uid(1)]: 1, [uid(2)]: 1, [uid(3)]: 0 });
    const h = reportPage(r);
    expect(h).toContain('Quel peuple ?');
    expect(h).toContain('Mahina (Polynésie)');
    expect(h).toContain('<td>les deux</td>');
  });
  it('revenu un autre jour : compté sur les lancements, une partie qui passe minuit ne compte pas', async () => {
    const db = fakeD1();
    const eve = Date.UTC(2026, 11, 11, 21, 54) / 1000; // 22 h 54 à Paris
    const start = (p: number, s: number, at: number) => recordPing(db, pingOf({ p: uid(p), s: uid(s), k: 'start', t: 0, r: 'new', a: 0 }), at, 'itch');
    await start(1, 401, eve);
    for (let t = 60; t <= 5700; t += 60) await recordPing(db, pingOf({ p: uid(1), s: uid(401), k: 'tick', t, a: 0 }), eve + t, 'itch');
    expect(db.sql.prepare('SELECT COUNT(*) AS n FROM days WHERE player = ?').get(uid(1))).toMatchObject({ n: 2 });
    // (deux parties le même jour, puis une le lendemain à 0 h 30 de Paris, encore la veille en temps universel)
    await start(2, 402, eve);
    await start(2, 403, eve + 600);
    await start(3, 404, eve);
    await start(3, 405, eve + 96 * 60);
    const r = await loadReport(db, eve + 90000, 0, uid(3));
    expect(Object.fromEntries(r.list.map((x) => [x.id, x.play_days]))).toEqual({ [uid(1)]: 1, [uid(2)]: 1, [uid(3)]: 2 });
    expect(r.focus?.player.play_days).toBe(2);
    const h = reportPage(r);
    expect(h).toContain('<th>Revenu</th>');
    expect(h.match(/<td><span class="chip hi">oui, 2 jours<\/span><\/td>/g)?.length).toBe(1);
    expect(h.match(/<td>non<\/td>/g)?.length).toBe(2);
  });
  it('les vues d’itch.io : relevées chaque nuit, la différence donne la veille, recopiées gardées, ratio dans le bo', async () => {
    const db = fakeD1();
    // (les jours recopiés par la migration : le 8 déc., 30 vues)
    expect(db.sql.prepare("SELECT views, total FROM itch_views WHERE day = '2026-12-08'").get()).toMatchObject({ views: 30, total: null });
    expect(ceioniaViews({ games: [{ title: 'Autre', views_count: 3 }, { title: 'Ceionia', url: 'https://cantindebrunoy.itch.io/ceionia', views_count: 2682 }] })).toBe(2682);
    expect(ceioniaViews({ games: [{ title: 'Autre', views_count: 3 }, { title: 'Encore', views_count: 4 }] })).toBe(null);
    expect(ceioniaViews({ errors: ['invalid key'] })).toBe(null);
    const night = (d: number) => Date.UTC(2026, 11, d, 0, 5) / 1000;
    // le premier relevé (nuit du 19 au 20) : la veille, recopiée ou non, n'a pas de relevé d'avant
    await recordItchViews(db, night(20), 400);
    await recordItchViews(db, night(21), 412);
    // une nuit manquée (le 22) : les vues du 22 restent inconnues, pas toutes mises sur un jour
    await recordItchViews(db, night(23), 430);
    await recordItchViews(db, night(24), 437);
    const rows = Object.fromEntries((db.sql.prepare("SELECT day, views FROM itch_views WHERE day >= '2026-12-19'").all() as { day: string; views: number | null }[]).map((x) => [x.day, x.views]));
    expect(rows).toEqual({ '2026-12-19': null, '2026-12-20': 12, '2026-12-22': null, '2026-12-23': 7 });
    // un jour recopié garde ses vues quand un relevé tombe dessus
    await recordItchViews(db, night(19), 380);
    expect(db.sql.prepare("SELECT views, total FROM itch_views WHERE day = '2026-12-18'").get()).toMatchObject({ views: 9, total: 380 });
    // la tâche de la nuit : l'API répond, la clé passe en en-tête
    let auth = '';
    const get = async (_u: string, i: RequestInit) => { auth = (i.headers as Record<string, string>).authorization; return new Response(JSON.stringify({ games: [{ title: 'Ceionia', views_count: 450 }] })); };
    expect(await itchSnapshot(db, 'cle', night(25), get)).toBe(true);
    expect(auth).toBe('Bearer cle');
    expect(await itchSnapshot(db, 'cle', night(26), async () => new Response('', { status: 401 }))).toBe(false);
    // le bo : 2 joueurs d'itch.io le 23 (UTC), le ratio des jours relevés (12 + 7 + 13 vues sur les 7 derniers jours)
    for (const [p, at] of [[1, Date.UTC(2026, 11, 23, 10)], [2, Date.UTC(2026, 11, 23, 23, 30)], [3, Date.UTC(2026, 11, 24, 0, 30)]]) {
      await recordPing(db, pingOf({ p: uid(p), s: uid(500 + p), k: 'start', t: 0, r: 'new', a: 0 }), at / 1000, p === 3 ? 'site' : 'itch');
    }
    const r = await loadReport(db, Date.UTC(2026, 11, 25, 12) / 1000);
    expect(r.itch).toHaveLength(30);
    expect(r.itch.at(-1)?.day).toBe('2026-12-25');
    expect(r.itch.find((x) => x.day === '2026-12-23')).toEqual({ day: '2026-12-23', views: 7, players: 2 });
    expect(r.itch.find((x) => x.day === '2026-12-24')).toEqual({ day: '2026-12-24', views: 13, players: 0 });
    const h = reportPage(r);
    expect(h).toContain('La page itch.io donne-t-elle envie ?');
    expect(h).toContain('<b>32</b> vues · <b>2</b> nouveaux joueurs · <b>6 %</b> des vues deviennent un joueur');
    expect(reportPage({ ...r, itch: r.itch.map((x) => ({ ...x, views: null })) })).toContain('Pas encore de vues relevées');
  });
  it('la partie guidée : rangée en base, hors de l’entonnoir, du tutoriel et de l’âge atteint, comptée à part', async () => {
    const db = fakeD1();
    await recordVisit(db, { k: 'visit', p: uid(1), l: 'fr', b: '0.0.9' }, NOW, 'itch');
    // la vraie partie : tutoriel désactivé, Préhistoire ; puis une partie guidée, qui le passe et va jusqu'à l'Antiquité
    await recordPing(db, pingOf({ p: uid(1), s: uid(101), k: 'start', t: 0, r: 'new', a: 0, u: 'off' }), NOW, 'itch');
    await recordPing(db, pingOf({ p: uid(1), s: uid(102), k: 'start', t: 0, r: 'new', a: 0, u: 'welcome', g: 1 }), NOW + 60, 'itch');
    await recordPing(db, pingOf({ p: uid(1), s: uid(102), k: 'tick', t: 60, a: 0, u: 'skip:fire', g: 1 }), NOW + 120, 'itch');
    await recordPing(db, pingOf({ p: uid(1), s: uid(102), k: 'age', t: 60, a: 1, u: 'skip:fire', g: 1 }), NOW + 180, 'itch');
    expect(db.sql.prepare('SELECT id, guided FROM sessions ORDER BY id').all().map((x) => ({ ...x }))).toEqual([{ id: uid(101), guided: 0 }, { id: uid(102), guided: 1 }]);
    const r = await loadReport(db, NOW + 1000, 0, uid(1));
    expect(r.funnel).toMatchObject({ visits: 1, played: 1, done: 0, antiquity: 0, off: 1 });
    expect(r.funnel.steps[0]).toBe(0);
    expect(r.tuto.skip.players).toBe(0);
    expect(r.tuto.off.players).toBe(1);
    expect(r.ages[1].players).toBe(0);
    expect(r.guided).toEqual({ sessions: 1, players: 1, seconds: 120 });
    expect(r.focus?.sessions[0]).toMatchObject({ guided: 1 });
    const h = reportPage(r);
    expect(h).toContain('<span class="chip hi">partie guidée</span>');
    expect(h).toContain('Parties guidées');
    // (une partie d'avant la migration : ordinaire)
    expect((await loadReport(db, NOW + 1000, 0, uid(1))).focus?.sessions[1]).toMatchObject({ guided: 0 });
  });
  it('côté jeu : la visite, l’état du tutoriel et les conditions passent la validation du serveur', () => {
    expect(parsePing(visitPayload(P, 'en', 'youtube.com'))).toEqual({ k: 'visit', p: P, l: 'en', b: VERSION, f: 'youtube.com' });
    const st = { age: () => 0, mode: () => 'normal' as const, difficulty: () => 'normal' as const, lang: () => 'fr' as const, isle: () => 'Ceionia',
      tuto: () => 'skip:habitat', progress: () => ({ met: 2, total: 5 }) };
    expect(parsePing(payload(P, S, 'tick', 60, st))).toMatchObject({ u: 'skip:habitat', c: 2, q: 5 });
    const bare = parsePing(payload(P, S, 'tick', 60, { ...st, tuto: () => undefined, progress: () => null })) as Ping;
    expect(bare.u).toBeUndefined();
    expect(bare.c).toBeUndefined();
    // (rien ne part dans les tests)
    expect(() => sendVisit('fr')).not.toThrow();
  });
  it('l’état du tutoriel vu par la mesure : étape, fini, passé à une étape, désactivé, rien au bac à sable ou sans état', () => {
    const steps = TUTO_STEPS.map((id) => ({ id }));
    const of = (o: object) => Tutorial.prototype.audienceState.call({ off: false, guiding: false, menuOff: false, end: undefined, i: 3, steps, ...o } as never);
    expect(of({ guiding: true })).toBe('habitat');
    expect(of({ end: 'done', i: 0 })).toBe('done');
    expect(of({ end: 'skip' })).toBe('skip:habitat');
    expect(of({ menuOff: true, end: 'skip', i: 0 })).toBe('off');
    expect(of({ off: true, guiding: true })).toBeUndefined();
    expect(of({})).toBeUndefined();
  });
});

describe('mesure d’audience : le village et les expéditions (bloqué ou à son rythme)', () => {
  const uid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
  const st = { age: () => 0, mode: () => 'normal' as const, difficulty: () => 'easy' as const, lang: () => 'fr' as const, isle: () => 'Ceionia' };
  const village = { pop: 23.7, buildings: 14, wood: 152.4, stone: 31 };

  it('côté jeu : habitants, bâtiments, bois et pierre en entiers, les expéditions en clés courtes, et le serveur les lit', () => {
    const body = payload(uuid(), uuid(), 'tick', 60, { ...st, village: () => village, expeditions: () => [['mammoth', [2, 0, 1, 1]], ['berries', [1, 1, 0, 0]]] });
    expect(JSON.parse(body)).toMatchObject({ hab: 23, bat: 14, bois: 152, pierre: 31, exp: 'mammoth:2.0.1.1,berries:1.1.0.0' });
    expect(parsePing(body)).toMatchObject({ hab: 23, bat: 14, bois: 152, pierre: 31, exp: { mammoth: [2, 0, 1, 1], berries: [1, 1, 0, 0] } });
    // (sans expédition : pas de champ)
    expect(JSON.parse(payload(uuid(), uuid(), 'tick', 60, { ...st, village: () => village, expeditions: () => [] }))).not.toHaveProperty('exp');
    // (des chiffres fous côté jeu sont bornés avant de partir : le signal reste valide)
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, village: () => ({ pop: -3, buildings: 1e9, wood: NaN, stone: 1e12 }) })))
      .toMatchObject({ hab: 0, bat: COUNT_MAX, bois: 0, pierre: STOCK_MAX });
  });
  it('le signal le plus lourd (nom, site, tutoriel, conditions, village, toutes les missions) reste sous la taille acceptée', () => {
    const tries = MISSIONS.map((m): [string, number[]] => [m.id, [9999, 9999, 9999, 9999]]);
    const long = Array.from({ length: 40 }, (_, i) => `exp:mission${i}xxxxxxxxxxx`);
    const heavy = { ...st, isle: () => 'É'.repeat(22), tuto: () => 'skip:expeditions', progress: () => ({ met: 0, total: 40, missing: long }), village: () => ({ pop: 1e9, buildings: 1e9, wood: 1e12, stone: 1e12 }), expeditions: () => tries };
    const body = payload(uuid(), uuid(), 'start', 0, heavy, 'continue', 'un-site-au-nom-tres-long.example.com');
    expect(body.length).toBeLessThanOrEqual(MAX_BODY);
    expect(typeof parsePing(body)).toBe('object');
    expect(payload(uuid(), uuid(), 'tick', 3600, { ...heavy, guided: () => true, civ: () => 'polynesiens', chip: () => 'strong' as const, speed: () => ({ fps: 500, slow: 100, gfx: 'medium' as const }) }, undefined, undefined, 'x'.repeat(500)).length).toBeLessThanOrEqual(MAX_BODY);
  });
  it('refuse un village faux (pas un entier, négatif, trop grand), laisse de côté une expédition illisible', () => {
    const bad: object[] = [{ hab: -1 }, { hab: 1.5 }, { hab: '12' }, { hab: COUNT_MAX + 1 }, { bat: -2 }, { bat: null }, { bois: STOCK_MAX + 1 }, { pierre: 0.5 }, { pierre: [] }];
    for (const o of bad) expect(parsePing(js({ ...ok, ...o }))).toBe('village');
    // (un ancien build sans ces champs passe)
    expect(parsePing(js(ok))).not.toHaveProperty('hab');
    expect(parsePing(js({ ...ok, hab: 0, bat: 0, bois: 0, pierre: 0 }))).toMatchObject({ hab: 0, bat: 0, bois: 0, pierre: 0 });
    // les expéditions : une entrée illisible est oubliée, jamais le signal
    expect(cleanExp('mammoth:1.0.1.0,<b>:1.1.1.1,flint:1.2.3,herd:-1.0.0.0,berries:12345.0.0.0,honey:1.1.0.0,mammoth:9.9.9.9')).toEqual({ mammoth: [1, 0, 1, 0], honey: [1, 1, 0, 0] });
    expect(cleanExp('x'.repeat(401))).toBeNull();
    expect(cleanExp(42)).toBeNull();
    expect(cleanExp('rien')).toBeNull();
    expect(Object.keys(cleanExp(Array.from({ length: 30 }, (_, i) => `m${i}:1.0.0.0`).join(','))!)).toHaveLength(24);
    expect(parsePing(js({ ...ok, exp: 'n’importe quoi' }))).not.toHaveProperty('exp');
  });
  it('gardés sur la partie : le dernier village, celui du lancement, et les expéditions fusionnées par mission', async () => {
    const db = fakeD1();
    const row = () => db.sql.prepare('SELECT pop, buildings, wood, stone, pop_start, buildings_start, expeditions FROM sessions WHERE id = ?').get(S) as Record<string, unknown>;
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'continue', a: 0, hab: 12, bat: 8, bois: 40, pierre: 5, exp: { berries: [1, 1, 0, 0] } }), NOW);
    expect(row()).toEqual({ pop: 12, buildings: 8, wood: 40, stone: 5, pop_start: 12, buildings_start: 8, expeditions: '{"berries":[1,1,0,0]}' });
    // (un signal d'un ancien build garde tout)
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0 }), NOW + 60);
    expect(row()).toMatchObject({ pop: 12, buildings: 8, expeditions: '{"berries":[1,1,0,0]}' });
    // le village grandit, le mammouth part : le lancement reste, la cueillette aussi
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, hab: 30, bat: 21, bois: 3, pierre: 0, exp: { mammoth: [1, 0, 0, 0] } }), NOW + 120);
    expect(row()).toMatchObject({ pop: 30, buildings: 21, wood: 3, stone: 0, pop_start: 12, buildings_start: 8 });
    expect(JSON.parse(row().expeditions as string)).toEqual({ berries: [1, 1, 0, 0], mammoth: [1, 0, 0, 0] });
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, exp: { mammoth: [1, 1, 0, 0] } }), NOW + 180);
    expect(JSON.parse(row().expeditions as string)).toEqual({ berries: [1, 1, 0, 0], mammoth: [1, 1, 0, 0] });
    // un signal sans village au lancement (ancien build) : le premier qui le porte fait le village du lancement
    await recordPing(db, pingOf({ s: uid(5), k: 'start', t: 0, r: 'new', a: 0 }), NOW);
    await recordPing(db, pingOf({ s: uid(5), k: 'tick', t: 60, a: 0, hab: 4, bat: 2 }), NOW + 60);
    await recordPing(db, pingOf({ s: uid(5), k: 'tick', t: 60, a: 0, hab: 9, bat: 5 }), NOW + 120);
    expect(db.sql.prepare('SELECT pop, pop_start, buildings_start, expeditions FROM sessions WHERE id = ?').get(uid(5))).toEqual({ pop: 9, pop_start: 4, buildings_start: 2, expeditions: null });
  });
  it('la requête /api/ping refuse un village faux (400) et range un signal juste', async () => {
    const env: Env = { DB: fakeD1(), PING_IP: limiter(100), PING_LIMIT: limiter(100) };
    const req = (body: string) => new Request('https://ceionia.test/api/ping', { method: 'POST', body, headers: { 'cf-connecting-ip': '203.0.113.7' } });
    expect((await ping(req(js({ ...ok, k: 'start', t: 0, hab: 12, bat: 8, exp: 'mammoth:1.0.0.0' })), env, NOW)).status).toBe(204);
    expect((await ping(req(js({ ...ok, hab: -4 })), env, NOW + 60)).status).toBe(400);
    expect((await ping(req(js({ ...ok, bois: 1.25 })), env, NOW + 60)).status).toBe(400);
  });
  it('dans /bo : le village de chaque partie, ses expéditions, et le mammouth jamais lancé ou lancé et raté', async () => {
    const db = fakeD1();
    // joueur 1 : bloqué au mammouth, jamais lancé, le village grandit ; joueur 2 : le mammouth raté deux fois, perdu une fois
    await recordPing(db, pingOf({ p: uid(1), s: uid(11), k: 'start', t: 0, r: 'new', a: 0, c: 5, q: 6, x: ['exp:mammoth'], hab: 10, bat: 6, bois: 20, pierre: 4 }), NOW);
    await recordPing(db, pingOf({ p: uid(1), s: uid(11), k: 'tick', t: 60, a: 0, c: 5, q: 6, x: ['exp:mammoth'], hab: 34, bat: 27, bois: 210, pierre: 80, exp: { berries: [1, 1, 0, 0] } }), NOW + 60);
    await recordPing(db, pingOf({ p: uid(2), s: uid(12), k: 'start', t: 0, r: 'new', a: 0, c: 5, q: 6, x: ['exp:mammoth'], hab: 18, bat: 11, exp: { mammoth: [4, 0, 2, 1] } }), NOW);
    const one = reportPage(await loadReport(db, NOW + 100, 0, uid(1)));
    expect(one).toContain('<div class="lbl">Village</div>');
    expect(one).toContain('10 → 34 habitants<br>6 → 27 bâtiments<br><small>bois 210 · pierre 80</small>');
    expect(one).toContain('<span class="chip">Expédition « Chasser le mammouth » (jamais lancée)</span>');
    expect(one).toContain('La grande cueillette : 1 lancée, 1 réussie');
    const two = reportPage(await loadReport(db, NOW + 100, 0, uid(2)));
    expect(two).toContain('<span class="chip">Expédition « Chasser le mammouth » (4 lancées, 2 ratées, 1 perdue, 1 en route)</span>');
    expect(two).toContain('Chasser le mammouth : 4 lancées, 2 ratées, 1 perdue, 1 en route');
    expect(two).toContain('18 habitants<br>11 bâtiments');
    // une partie d'avant (ni village ni expéditions) : rien n'est inventé
    expect(villageLabel({ pop: null, buildings: null, wood: null, stone: null, pop_start: null, buildings_start: null })).toBe('–');
    expect(triesLabel([])).toBe('jamais lancée');
    expect(triesLabel([1, 0, 0, 0])).toBe('1 lancée, 1 en route');
  });
  it('les noms des missions du back-office suivent ceux du jeu', () => {
    for (const m of MISSIONS) if (MISSION_NAMES[m.id]) expect(MISSION_NAMES[m.id]).toBe(m.title);
    for (const id of Object.keys(MISSION_NAMES)) expect(MISSIONS.some((m) => m.id === id)).toBe(true);
  });

  it('le back-office en indonésien : aucun libellé français connu, les noms des joueurs et des îles inchangés', async () => {
    const db = fakeD1();
    for (const i of [1, 2, 3]) await recordVisit(db, { k: 'visit', p: uid(i), l: 'id', b: '0.1.2' }, NOW, i === 3 ? 'site:youtube.com' : 'itch');
    // 1 : Mahina, tutoriel à la maison, le mammouth jamais lancé ; 2 : le mammouth raté, venu d'ailleurs ; 3 : une partie guidée au bac à sable
    await recordPing(db, pingOf({ p: uid(1), s: uid(11), k: 'start', t: 0, r: 'new', a: 0, v: 'polynesiens', u: 'habitat', c: 5, q: 6, x: ['exp:mammoth', 'house', 'pop'], hab: 10, bat: 6, bois: 20, pierre: 4, n: 'Île <Zéphyr>' }), NOW, 'itch', 'ID');
    await recordPing(db, pingOf({ p: uid(1), s: uid(11), k: 'tick', t: 600, a: 0, u: 'habitat', c: 5, q: 6, x: ['exp:mammoth', 'house', 'pop'], hab: 34, bat: 27, bois: 210, pierre: 80, exp: { berries: [1, 1, 0, 0], mystere: [1, 0, 0, 0] } }), NOW + 600, 'itch', 'ID');
    await recordPing(db, pingOf({ p: uid(2), s: uid(12), k: 'start', t: 0, r: 'continue', a: 1, u: 'done', c: 3, q: 8, x: ['exp:kraken', 'well', 'temple', 'zzz'], hab: 18, bat: 11, exp: { mammoth: [4, 0, 2, 1] } }), NOW, 'site:youtube.com', 'FR');
    await recordPing(db, pingOf({ p: uid(3), s: uid(13), k: 'start', t: 0, r: 'new', a: 0, m: 'sandbox', d: 'sandbox', u: 'skip:food', g: 1 }), NOW, 'site', 'ZZ');
    const mots = ['joueur', 'Joueur', 'partie', 'Partie', 'Audience', 'Début', 'Lecture', 'connecter', 'Temps', 'temps', 'Pays', 'Quel', 'aujourd', 'heure de Paris', 'Manque', 'Tutoriel', 'Expédition',
      'Préhistoire', 'Antiquité', 'Médiéval', 'Industriel', 'Moderne', 'Futuriste', 'Habitants', 'habitants', 'bâtiments', 'Maison et puits', 'bac à sable', 'Renommer', 'Personne', 'Inconnu',
      'Dernière', 'Première', 'jamais', 'lancée', 'Chasser', 'Moulin', 'Peuple', 'Ceioniens', 'Polynésie', 'condition', 'Condition', 'Source :', 'Langue', 'Version', 'Âge', 'âge', 'Île', 'fini', 'passé', 'Bienvenue', 'Aucune', 'aucune', 'Page'];
    const pages: string[] = [];
    for (const [who, day] of [['', ''], [uid(1), ''], [uid(2), ''], [uid(3), ''], ['', parisDay(NOW)]]) {
      const rep = await loadReport(db, NOW + 1000, 0, who, day);
      for (const reader of [false, true]) pages.push(reportPage(rep, reader, 'id'));
    }
    for (const h of pages) {
      // (hors de ce que les joueurs écrivent : surnoms, noms d'îles ; hors des adresses, identifiants et styles)
      const text = h.replace(/<(style|title)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/ (href|id|class|style|name|value|hreflang|action|method|aria-label|placeholder|maxlength)="[^"]*"/g, '')
        .replaceAll(playerName(uid(1)), '').replaceAll(playerName(uid(2)), '').replaceAll(playerName(uid(3)), '').replace(/Île &#60;Zéphyr&#62;/g, '');
      expect(text).toContain('<html lang="id">');
      for (const m of mots) expect(text, m).not.toContain(m);
    }
    // (les mots d'indonésien attendus, et ce qui reste tel quel : surnom, nom d'île, mission ou condition inconnues)
    const fiche = reportPage(await loadReport(db, NOW + 1000, 0, uid(1)), true, 'id');
    expect(fiche).toContain('Hanya baca');
    expect(fiche).toContain(playerName(uid(1)));
    expect(fiche).toContain('Île &#60;Zéphyr&#62;');
    expect(fiche).toContain('10 → 34 penduduk<br>6 → 27 bangunan<br><small>kayu 210 · batu 80</small>');
    expect(fiche).toContain('Ekspedisi « Berburu Mamut » (belum pernah dikirim)');
    expect(fiche).toContain('mystere : 1 dikirim, 1 dalam perjalanan');
    expect(fiche).toContain('Tutorial: 3. Rumah dan sumur'.replace('3.', '4.'));
    expect(fiche).toContain('Bangsa Mahina');
    expect(reportPage(await loadReport(db, NOW + 1000, 0, uid(2)), true, 'id')).toContain('<span class="chip">zzz</span>');
    // (durées, nombres et pays en indonésien)
    expect(duration(45, 'id')).toBe('45 dtk');
    expect(duration(720, 'id')).toBe('12 mnt');
    expect(duration(27664 * 3600 + 28 * 60, 'id')).toBe('27.664 jam 28');
    expect(duration(11100)).toBe('3 h 05');
    expect(countryName('ID', 'id')).toBe('Indonesia');
    expect(countryName('FR', 'id')).toBe('Prancis');
    expect(countryName(null, 'id')).toBe('–');
    expect(sourceLabel('site:youtube.com', 'id')).toBe('Situs, datang dari youtube.com');
    expect(tutoLabel('skip:food', 'id')).toBe('dilewati di 5. Produksi');
    expect(tutoLabel('done', 'id')).toBe('selesai');
    expect(triesLabel([4, 0, 2, 1], 'id')).toBe('4 dikirim, 2 gagal, 1 hilang, 1 dalam perjalanan');
    expect(condName('exp:kraken', 'id')).toBe('Ekspedisi « Berburu Kraken »');
    expect(condName('exp:kraken')).toBe('Expédition « Chasser le kraken »');
    expect(missionName('moon', 'id')).toBe('Seorang Manusia di Bulan');
  });
  it('chaque langue du back-office a les mêmes libellés, tous les âges, étapes du tutoriel et missions', () => {
    // (`modes` et `countries` sont des tables facultatives : vides en français, où la valeur du jeu ou du code se lit telle quelle)
    const keys = (o: object): string[] => Object.entries(o).filter(([k]) => k !== 'modes' && k !== 'countries').flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();
    for (const lang of BO_LANGS) {
      const T = TEXTS[lang];
      expect(keys(T), lang).toEqual(keys(TEXTS.fr));
      expect(T.ages).toHaveLength(AGE_NAMES.length);
      expect(Object.keys(T.tutoNames).sort(), lang).toEqual([...TUTO_STEPS].sort());
      expect(Object.keys(T.missions).sort(), lang).toEqual(Object.keys(MISSION_NAMES).sort());
      expect(Object.keys(T.conds).sort(), lang).toEqual(Object.keys(TEXTS.fr.conds).sort());
      for (const v of [...Object.values(T.missions), ...Object.values(T.conds), ...Object.values(T.tutoNames), ...T.ages, T.kpi.note, T.progress.note]) expect(v, lang).not.toContain(';');
    }
    expect(TEXTS.fr.ages).toEqual(AGE_NAMES);
  });
});

describe('mesure d’audience : la fluidité (images par seconde)', () => {
  const st = { age: () => 0, mode: () => 'normal' as const, difficulty: () => 'easy' as const, lang: () => 'fr' as const, isle: () => 'Ceionia' };
  it('côté jeu : envoyée avec le signal de la minute, jamais au lancement ; le réglage part même sans mesure', () => {
    const speed = () => ({ fps: 27.6, slow: 61.4, gfx: 'light' as const });
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, speed }))).toMatchObject({ ips: 28, lent: 61, gfx: 'light' });
    expect(JSON.parse(payload(uuid(), uuid(), 'start', 0, { ...st, speed }, 'new'))).not.toHaveProperty('ips');
    const bare = JSON.parse(payload(uuid(), uuid(), 'tick', 60, { ...st, speed: () => ({ gfx: 'high' as const }) }));
    expect(bare.gfx).toBe('high');
    expect(bare).not.toHaveProperty('ips');
  });
  it('un ancien build sans ces champs passe, une valeur illisible est laissée de côté', () => {
    expect(parsePing(js(ok))).not.toHaveProperty('ips');
    for (const bad of [{ ips: 0, lent: 0 }, { ips: 9999, lent: 0 }, { ips: 30, lent: 101 }, { ips: '30', lent: 5 }, { ips: 30 }]) {
      const p = parsePing(js({ ...ok, ...bad }));
      expect(typeof p).toBe('object');
      expect(p).not.toHaveProperty('ips');
    }
    expect(parsePing(js({ ...ok, gfx: 'ultra' }))).not.toHaveProperty('gfx');
  });
  it('gardée sur la partie en moyenne des signaux, dans la carte du bo et la fiche, dans les deux langues', async () => {
    const db = fakeD1();
    await recordPing(db, pingOf({ k: 'start', t: 0, r: 'new', a: 0 }), NOW);
    const row = () => db.sql.prepare('SELECT fps, fps_slow, fps_n, gfx FROM sessions WHERE id = ?').get(S);
    expect(row()).toEqual({ fps: null, fps_slow: null, fps_n: 0, gfx: null });
    expect((await loadReport(db, NOW)).fps.every((x) => x.sessions === 0)).toBe(true);
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, ips: 20, lent: 80, gfx: 'auto' }), NOW + 60);
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, ips: 30, lent: 40, gfx: 'light' }), NOW + 120);
    // (un signal sans mesure ne change rien)
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0 }), NOW + 180);
    expect(row()).toEqual({ fps: 25, fps_slow: 60, fps_n: 2, gfx: 'light' });
    const rep = await loadReport(db, NOW + 200, 0, P);
    expect(rep.fps).toEqual([
      { players: 0, sessions: 0, seconds: 0, light: 0 },
      { players: 1, sessions: 1, seconds: 180, light: 1 },
      { players: 0, sessions: 0, seconds: 0, light: 0 },
      { players: 0, sessions: 0, seconds: 0, light: 0 },
    ]);
    const fr = reportPage(rep);
    expect(fr).toContain('Le jeu est-il fluide ?');
    expect(fr).toContain('25 images par seconde (60 % sous 30) · mode léger');
    const id = reportPage(rep, false, 'id');
    expect(id).toContain('Apakah permainan lancar?');
  });

  it('la sorte de puce et l’erreur du jeu : lues, rangées, montrées, illisibles laissées de côté', async () => {
    expect(parsePing(payload(uuid(), uuid(), 'tick', 60, { ...st, chip: () => 'soft' as const }, undefined, undefined, 'TypeError: x est vide'))).toMatchObject({ puce: 'soft', err: 'TypeError: x est vide' });
    expect(parsePing(js({ ...ok, puce: 'NVIDIA GeForce', err: 12 }))).not.toHaveProperty('puce');
    expect(parsePing(js({ ...ok, puce: 'NVIDIA GeForce', err: 12 }))).not.toHaveProperty('err');
    expect((parsePing(js({ ...ok, err: `<b>${'é'.repeat(300)}` })) as { err: string }).err).toMatch(/^b é{118}$/);

    const db = fakeD1();
    await recordPing(db, pingOf({ k: 'start', t: 0, a: 0, r: 'new', puce: 'soft' }), NOW);
    await recordPing(db, pingOf({ k: 'tick', t: 60, a: 0, ips: 9, lent: 100 }), NOW + 60);
    await recordPing(db, pingOf({ k: 'tick', t: 5, a: 0, err: 'RangeError: a' }), NOW + 70);
    await recordPing(db, pingOf({ k: 'tick', t: 5, a: 0, err: 'TypeError: <b>' }), NOW + 80);
    const rep = await loadReport(db, NOW + 90);
    expect(rep.chips[0]).toMatchObject({ chip: 'soft', players: 1, sessions: 1, fps: 9 });
    expect(rep.chips.slice(1).every((x) => x.sessions === 0)).toBe(true);
    expect(rep.errors).toMatchObject([{ error: 'TypeError: <b>', players: 1, sessions: 1 }]);
    const page = reportPage(rep);
    expect(page).toContain('Sur quels ordinateurs ?');
    expect(page).toContain('TypeError: &#60;b&#62;');
    expect(page).not.toContain('TypeError: <b>');
    expect(reportPage(rep, false, 'id')).toContain('Apakah permainan mengalami galat?');
  });
});
