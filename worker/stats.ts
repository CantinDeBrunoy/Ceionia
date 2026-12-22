/**
 * Mesure d'audience : les chiffres du back-office, calculés par D1 (sommes, comptes, médianes, répartition), en un seul
 * aller-retour. Le Worker ne reçoit que des totaux et une page de la liste : son temps de calcul ne grandit pas avec la base
 * (10 ms par requête dans l'offre gratuite). Testé dans tests/mesureAudience.test.ts (sur SQLite en mémoire)
 */
import type { D1Database } from './d1';
import { TEXTS, type Lang } from './boText';
import { AGE_NAMES, CHIPS, parisDay, parisMidnight, TUTO_STEPS } from './ping';

export interface PlayerRow {
  id: string;
  first_at: number;
  last_at: number;
  seconds: number;
  /** âge le plus haut atteint hors bac à sable ; -1 : n'a joué qu'au bac à sable */
  max_age: number;
  lang: string;
  /** la version du jeu au dernier signal */
  version: string;
  /** le nom de l'île au dernier signal ; null avant la version 0.0.3 */
  isle: string | null;
  /** d'où il joue : « itch », « site », « site:<hôte> » (venu d'un autre site) ; null avant la version 0.0.8 */
  source: string | null;
  sessions: number;
  /** son pays (deux lettres, donné par Cloudflare, le premier reçu) ; null : inconnu, ou pas revenu depuis la migration 0012 */
  country: string | null;
  /** ses parties chez les Mahina (`sessions.civ`) : 0, il n'a joué que l'Europe */
  mahina: number;
  /** jours différents (à Paris) où il a lancé une partie : 2 ou plus, il est revenu un autre jour (une partie qui passe minuit compte pour un) */
  play_days: number;
}
export interface SessionRow {
  started_at: number;
  last_at: number;
  seconds: number;
  start_age: number;
  max_age: number;
  mode: string;
  difficulty: string;
  launch: string | null;
  version: string;
  isle: string | null;
  source: string | null;
  /** le dernier état du tutoriel reçu (étape, `done`, `skip:<étape>`, `off`) ; null : bac à sable, reprise sans état, avant 0.0.9 */
  tuto: string | null;
  /** les conditions de l'âge suivant remplies, et leur nombre, au dernier signal ; null avant 0.0.9 ou au dernier âge */
  cond_met: number | null;
  cond_total: number | null;
  /** les conditions qui manquent au dernier signal (tableau JSON de clés, `ageKey`) ; null avant 0.0.12 ou au dernier âge */
  cond_missing: string | null;
  /** 1 : la partie guidée (à part du vrai village) ; 0 : une partie ordinaire */
  guided: number;
  /** le peuple joué s'il n'est pas l'Europe (« polynesiens ») ; null : l'Europe, et les parties d'avant la 0.0.17 */
  civ: string | null;
  /** le pays au lancement (deux lettres) ; null : inconnu, ou avant la migration 0012 */
  country: string | null;
  /** le village au dernier signal : habitants, bâtiments (hors décorations), bois et pierre ; null avant 0.0.16 */
  pop: number | null;
  buildings: number | null;
  wood: number | null;
  stone: number | null;
  /** habitants et bâtiments au premier signal qui les portait (le lancement) */
  pop_start: number | null;
  buildings_start: number | null;
  /** les expéditions par mission, objet JSON { id: [lancées, réussies, ratées, perdues] } ; null avant 0.0.16 ou sans expédition */
  expeditions: string | null;
  /** images par seconde en moyenne, part (0 à 100) des images sous 30 par seconde, réglage des graphismes ; null avant 0.1.6 */
  fps: number | null;
  fps_slow: number | null;
  gfx: string | null;
  /** la sorte de puce graphique (`CHIPS`) ; null avant 0.1.10 */
  chip: string | null;
  /** erreurs du jeu pendant la partie, et le message de la dernière */
  errors: number;
  error: string | null;
}
export interface DayRow { day: string; players: number; seconds: number }

/** joueurs listés par page */
export const PAGE = 100;

export interface Report {
  today: string;
  players: { today: number; week: number; total: number; idle: number };
  sessions: { today: number; total: number };
  time: {
    total: number;
    perPlayer: { mean: number; median: number };
    perSession: { mean: number; median: number };
  };
  /** joueurs par âge le plus haut atteint (indice de `AGE_NAMES`), et ceux qui n'ont joué qu'au bac à sable */
  ages: { name: string; players: number }[];
  sandboxOnly: number;
  /** joueurs par source (la première connue de chacun), du plus grand nombre au plus petit ; `source` vide : inconnue */
  sources: { source: string; players: number; seconds: number }[];
  /** l'âge le plus haut atteint, joueur par joueur (-1 : bac à sable seul), du premier venu au dernier : son rang donne sa couleur */
  reached: { player: string; age: number }[];
  /** le temps passé dans chaque âge (indice de `AGE_NAMES`), joueur par joueur : un joueur compte dans chaque âge joué */
  ageTime: { player: string; age: number; seconds: number }[];
  /** les 30 derniers jours, du plus ancien à aujourd'hui (les jours sans joueur à zéro) */
  days: DayRow[];
  /** une page de joueurs, de la dernière visite à la plus ancienne */
  list: PlayerRow[];
  page: number;
  /** le joueur choisi d'un clic (`/bo?joueur=…`) : sa fiche et ses parties, de la plus récente à la plus ancienne ; null sinon */
  focus: { player: PlayerRow; sessions: SessionRow[] } | null;
  /** le jour choisi d'un clic (`/bo?jour=AAAA-MM-JJ`) : ses joueurs et leur temps ce jour-là, du plus long au plus court ; null sinon */
  day: { day: string; players: { player: string; seconds: number; isle: string | null }[] } | null;
  /** la source choisie (`/bo?source=…`) : l'entonnoir et le tutoriel ne comptent qu'elle ; vide : toutes */
  source: string;
  /**
   * L'entonnoir du début de partie, joueur par joueur, parmi ceux dont la page ouverte est connue (signal `visit`, depuis
   * 0.0.9) : pages ouvertes, parties lancées hors bac à sable, chaque étape du tutoriel atteinte (`steps[i]` : rang i atteint,
   * dans l'ordre de `TUTO_STEPS`), tutoriel fini, Antiquité, Médiéval. `off` : tutoriel désactivé à l'accueil
   */
  funnel: { visits: number; played: number; steps: number[]; done: number; antiquity: number; medieval: number; off: number };
  /**
   * Le tutoriel, joueur par joueur (parties hors bac à sable qui en donnent l'état) : ceux qui l'ont passé au moins une fois,
   * ceux qui l'ont suivi sans jamais le passer, ceux qui l'avaient désactivé, avec leur temps de jeu total ; et l'étape où il a
   * été passé (joueurs différents par étape, dans l'ordre de `TUTO_STEPS`)
   */
  tuto: { skip: { players: number; seconds: number }; follow: { players: number; seconds: number }; off: { players: number; seconds: number }; skipAt: { step: string; players: number }[] };
  /** les parties guidées (« Nouvelle partie guidée »), comptées à part : hors de l'entonnoir, du tutoriel et de l'âge atteint */
  guided: { sessions: number; players: number; seconds: number };
  /**
   * Ce qui manque pour l'âge suivant, joueur par joueur, d'après la dernière partie de chacun qui l'a dit (hors bac à sable et
   * partie guidée, depuis 0.0.12) : par âge où il en est (indice de `AGE_NAMES`), le nombre de joueurs, puis chaque condition
   * qui manque (clé de `ageKey`) avec ses joueurs et ceux à qui elle seule manque, de la plus fréquente à la moins fréquente
   */
  blocked: { age: number; players: number; keys: { key: string; players: number; alone: number }[] }[];
  /** les noms donnés aux joueurs depuis le back-office (`player_names`), par identifiant ; les autres gardent leur surnom */
  names: Record<string, string>;
  /**
   * Le peuple joué, depuis la 0.1.0 (le choix du peuple) : parties, joueurs différents et temps de jeu par peuple
   * (`europe` : sans `civ`), du plus joué au moins joué. Les parties d'avant n'y sont pas : toutes européennes
   */
  civs: { civ: string; sessions: number; players: number; seconds: number }[];
  /**
   * Par pays (deux lettres ; vide : inconnu) : les joueurs et leur temps de jeu, les parties, et les joueurs qui ont ouvert
   * la page (`visits`, ceux qui partent pendant le chargement compris), du plus de joueurs au moins
   */
  countries: { country: string; players: number; seconds: number; sessions: number; visitors: number }[];
  /**
   * La fluidité, depuis la 0.1.6 : les parties qui ont donné leurs images par seconde, par tranche (`FPS_BANDS`, de la plus
   * lente à la plus fluide) : joueurs différents, parties, temps de jeu, et parties passées d'elles-mêmes en mode léger
   */
  fps: { players: number; sessions: number; seconds: number; light: number }[];
  /** Par sorte de puce graphique (`CHIPS`, dans cet ordre), depuis la 0.1.10 : joueurs, parties, temps de jeu, images par seconde en moyenne (null : pas mesurées) */
  chips: { chip: string; players: number; sessions: number; seconds: number; fps: number | null }[];
  /** Les erreurs du jeu, par message (la dernière de chaque partie), les dix qui touchent le plus de joueurs */
  errors: { error: string; players: number; sessions: number; version: string; last: number }[];
  /** joueurs par tranche de temps de jeu total (`BANDS`), hors ceux sans une minute de jeu (`players.idle`) */
  bands: number[];
  /**
   * La page itch.io, depuis le 8 déc. 2026 : les 30 derniers jours UTC (les jours du tableau de bord d'itch.io), du plus
   * ancien à aujourd'hui, avec ses vues (`itch_views`, null : pas relevées) et les nouveaux joueurs venus d'itch.io ce jour-là
   */
  itch: { day: string; views: number | null; players: number }[];
}

/** les parties depuis la 0.1.0 : ni les versions 0.0.x, ni les builds de travail (« 2026-11-… ») */
export const SINCE_PEOPLES = "version NOT LIKE '0.0.%' AND version NOT LIKE '20%'";

/** les tranches de temps de jeu total, en secondes : la borne haute de chacune (la dernière n'en a pas) */
export const BANDS = [300, 900, 1800, 3600];

/** les tranches d'images par seconde : la borne haute de chacune (la dernière n'en a pas) */
export const FPS_BANDS = [20, 30, 50];

/** Le jour `n` jours avant `day` (AAAA-MM-JJ) */
export function dayBefore(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// la médiane de `seconds` d'une table : la valeur du milieu, ou la moyenne des deux du milieu
const medianSql = (t: string) => `SELECT COALESCE(AVG(seconds), 0) AS m FROM (SELECT seconds FROM ${t} ORDER BY seconds
  LIMIT 2 - (SELECT COUNT(*) FROM ${t}) % 2 OFFSET ((SELECT COUNT(*) FROM ${t}) - 1) / 2)`;

/** Le rapport du back-office ; `now` en secondes, `page` à partir de 0 */
/**
 * L'âge le plus haut atteint EN JOUANT par un joueur : celui des parties neuves, ou des parties où l'âge a monté. Rouvrir une
 * vieille sauvegarde ne compte pas : un joueur qui ouvre 20 s une partie au Moderne puis mène une partie neuve de la
 * Préhistoire au Médiéval s'arrête au Médiéval (cas réel, 27 nov. 2026). Sans partie de ce genre, l'âge le plus haut vu hors
 * bac à sable ; sans partie du tout (purgées), celui gardé sur le joueur (-1 : bac à sable seul)
 */
export const REACHED_SQL = `COALESCE(
  (SELECT MAX(s.max_age) FROM sessions s WHERE s.player = p.id AND s.mode != 'sandbox' AND s.difficulty != 'sandbox' AND s.guided = 0
    AND (s.launch = 'new' OR s.max_age > s.start_age)),
  (SELECT MAX(s.max_age) FROM sessions s WHERE s.player = p.id AND s.mode != 'sandbox' AND s.difficulty != 'sandbox' AND s.guided = 0),
  p.max_age)`;

// une partie hors bac à sable, et hors partie guidée (comptée à part : elle rejoue le tutoriel exprès)
const PLAYED = "s.mode != 'sandbox' AND s.difficulty != 'sandbox' AND s.guided = 0";
/** La colonne `col` (une source) correspond-elle à la source choisie `?N` (vide : toutes ; « site » compte aussi « site:<hôte> ») ? */
const sourceIs = (col: string, n: number) => `(?${n} = '' OR ${col} = ?${n} OR (?${n} = 'site' AND ${col} LIKE 'site:%'))`;

/**
 * La dernière partie de chaque joueur qui a dit ce qui lui manquait (voir `Report.blocked`) : son âge et ses conditions qui
 * manquent ; `?1` : la source choisie
 */
const LAST_MISSING = `SELECT s.player, s.max_age AS age, s.cond_missing AS miss FROM sessions s JOIN players p ON p.id = s.player
  WHERE ${PLAYED} AND s.cond_missing IS NOT NULL AND ${sourceIs('p.source', 1)} AND s.last_at = (SELECT MAX(t.last_at) FROM sessions t
  WHERE t.player = s.player AND t.mode != 'sandbox' AND t.difficulty != 'sandbox' AND t.guided = 0 AND t.cond_missing IS NOT NULL)`;
/** Par âge : joueurs, et par condition qui manque, ses joueurs et ceux à qui elle seule manque (`json_each` de SQLite) */
export const BLOCKED_SQL = `WITH last AS (${LAST_MISSING})
  SELECT age, '' AS key, COUNT(DISTINCT player) AS players, 0 AS alone FROM last GROUP BY age
  UNION ALL
  SELECT l.age, j.value AS key, COUNT(DISTINCT l.player) AS players, COUNT(DISTINCT CASE WHEN json_array_length(l.miss) = 1 THEN l.player END) AS alone
  FROM last l, json_each(l.miss) j GROUP BY l.age, j.value`;

/** L'entonnoir du début de partie (voir `Report.funnel`), une ligne calculée par D1 ; `?1` : la source choisie */
export const FUNNEL_SQL = `SELECT COUNT(*) AS visits, COALESCE(SUM(played), 0) AS played,
  ${TUTO_STEPS.map((_, i) => `COALESCE(SUM(rank >= ${i}), 0) AS r${i}`).join(', ')}, COALESCE(SUM(rank >= ${TUTO_STEPS.length}), 0) AS done,
  COALESCE(SUM(age >= 1), 0) AS antiquity, COALESCE(SUM(age >= 2), 0) AS medieval, COALESCE(SUM(off), 0) AS off
  FROM (SELECT
    EXISTS (SELECT 1 FROM sessions s WHERE s.player = v.player AND ${PLAYED}) AS played,
    (SELECT MAX(s.tuto_rank) FROM sessions s WHERE s.player = v.player AND ${PLAYED}) AS rank,
    EXISTS (SELECT 1 FROM sessions s WHERE s.player = v.player AND ${PLAYED} AND s.tuto = 'off') AS off,
    (SELECT ${REACHED_SQL} FROM players p WHERE p.id = v.player) AS age
    FROM visits v WHERE ${sourceIs('v.source', 1)})`;

export async function loadReport(db: D1Database, now: number, page = 0, focus = '', day = '', source = ''): Promise<Report> {
  const today = parisDay(now), midnight = parisMidnight(now);
  // (sept jours de calendrier, aujourd'hui compris ; une heure de jeu en plus ou en moins au changement d'heure : sans effet)
  const week = midnight - 6 * 86400, first = dayBefore(today, 29);
  const itchFirst = dayBefore(utcDay(now), 29);
  const [p, s, mp, ms, ages, days, list, ageTime, fp, fs, fd, src, fun, tk, ts, gd, bl, nm, bd, cv, co, fr, iv, ip, ch, er] = await db.batch([
    db.prepare(`SELECT COUNT(*) AS total, COALESCE(SUM(last_at >= ?1), 0) AS today, COALESCE(SUM(last_at >= ?2), 0) AS week,
      COALESCE(SUM(seconds), 0) AS secs, COALESCE(SUM(seconds = 0), 0) AS idle FROM players`).bind(midnight, week),
    db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(started_at >= ?1), 0) AS today, COALESCE(SUM(seconds), 0) AS secs FROM sessions').bind(midnight),
    db.prepare(medianSql('players')),
    db.prepare(medianSql('sessions')),
    db.prepare(`SELECT id AS player, ${REACHED_SQL} AS age FROM players p ORDER BY first_at, id`),
    db.prepare('SELECT day, COUNT(*) AS players, SUM(seconds) AS seconds FROM days WHERE day >= ?1 GROUP BY day').bind(first),
    db.prepare(`SELECT id, first_at, last_at, seconds, ${REACHED_SQL} AS max_age, lang, version, isle, source, country, (SELECT COUNT(*) FROM sessions s WHERE s.player = p.id) AS sessions,
      (SELECT COUNT(*) FROM sessions s WHERE s.player = p.id AND s.civ = 'polynesiens') AS mahina,
      (SELECT GROUP_CONCAT(s.started_at) FROM sessions s WHERE s.player = p.id) AS starts
      FROM players p ORDER BY last_at DESC LIMIT ?1 OFFSET ?2`).bind(PAGE, page * PAGE),
    db.prepare('SELECT player, age, seconds FROM player_ages WHERE seconds > 0 ORDER BY age, seconds DESC'),
    // (le joueur choisi : rien sans choix, la liste du batch reste la même)
    db.prepare(`SELECT id, first_at, last_at, seconds, ${REACHED_SQL} AS max_age, lang, version, isle, source, country, (SELECT COUNT(*) FROM sessions s WHERE s.player = p.id) AS sessions,
      (SELECT COUNT(*) FROM sessions s WHERE s.player = p.id AND s.civ = 'polynesiens') AS mahina,
      (SELECT GROUP_CONCAT(s.started_at) FROM sessions s WHERE s.player = p.id) AS starts
      FROM players p WHERE id = ?1`).bind(focus),
    db.prepare(`SELECT started_at, last_at, seconds, start_age, max_age, mode, difficulty, launch, version, isle, source, tuto, cond_met, cond_total, guided, cond_missing,
      pop, buildings, wood, stone, pop_start, buildings_start, expeditions, civ, country, fps, fps_slow, gfx, chip, errors, error FROM sessions WHERE player = ?1
      ORDER BY started_at DESC LIMIT ?2`).bind(focus, PAGE),
    db.prepare(`SELECT d.player, d.seconds, p.isle FROM days d LEFT JOIN players p ON p.id = d.player WHERE d.day = ?1
      ORDER BY d.seconds DESC, d.player`).bind(day),
    db.prepare(`SELECT COALESCE(source, '') AS source, COUNT(*) AS players, COALESCE(SUM(seconds), 0) AS seconds FROM players
      GROUP BY 1 ORDER BY players DESC, source`),
    db.prepare(FUNNEL_SQL).bind(source),
    // (passé au moins une fois : « skip » ; sinon désactivé partout : « off » ; sinon suivi, fini ou non : « follow »)
    db.prepare(`SELECT x.kind, COUNT(*) AS players, COALESCE(SUM(p.seconds), 0) AS seconds FROM (
      SELECT s.player, CASE WHEN SUM(s.tuto LIKE 'skip:%') > 0 THEN 'skip' WHEN SUM(s.tuto = 'off') = COUNT(*) THEN 'off' ELSE 'follow' END AS kind
      FROM sessions s WHERE s.tuto IS NOT NULL AND ${PLAYED} GROUP BY s.player) x
      JOIN players p ON p.id = x.player WHERE ${sourceIs('p.source', 1)} GROUP BY x.kind`).bind(source),
    db.prepare(`SELECT substr(s.tuto, 6) AS step, COUNT(DISTINCT s.player) AS players FROM sessions s JOIN players p ON p.id = s.player
      WHERE s.tuto LIKE 'skip:%' AND ${PLAYED} AND ${sourceIs('p.source', 1)} GROUP BY 1`).bind(source),
    db.prepare('SELECT COUNT(*) AS sessions, COUNT(DISTINCT player) AS players, COALESCE(SUM(seconds), 0) AS seconds FROM sessions WHERE guided = 1'),
    db.prepare(BLOCKED_SQL).bind(source),
    db.prepare('SELECT player, name FROM player_names'),
    db.prepare(`SELECT ${[...BANDS.map((b, i) => `COALESCE(SUM(seconds > ${i ? BANDS[i - 1] : 0} AND seconds <= ${b}), 0) AS b${i}`),
      `COALESCE(SUM(seconds > ${BANDS[BANDS.length - 1]}), 0) AS b${BANDS.length}`].join(', ')} FROM players`),
    db.prepare(`SELECT COALESCE(civ, 'europe') AS civ, COUNT(*) AS sessions, COUNT(DISTINCT player) AS players, COALESCE(SUM(seconds), 0) AS seconds
      FROM sessions WHERE ${SINCE_PEOPLES} GROUP BY 1 ORDER BY sessions DESC, civ`),
    // (les pays : joueurs, parties et pages ouvertes, réunis en JavaScript)
    db.prepare(`SELECT 'p' AS kind, COALESCE(country, '') AS country, COUNT(*) AS n, COALESCE(SUM(seconds), 0) AS seconds FROM players GROUP BY 2
      UNION ALL SELECT 's', COALESCE(country, ''), COUNT(*), 0 FROM sessions GROUP BY 2
      UNION ALL SELECT 'v', COALESCE(country, ''), COUNT(*), 0 FROM visits GROUP BY 2`),
    db.prepare(`SELECT CASE ${FPS_BANDS.map((b, i) => `WHEN fps < ${b} THEN ${i}`).join(' ')} ELSE ${FPS_BANDS.length} END AS band, COUNT(DISTINCT player) AS players,
      COUNT(*) AS sessions, COALESCE(SUM(seconds), 0) AS seconds, COALESCE(SUM(gfx = 'light'), 0) AS light FROM sessions WHERE fps IS NOT NULL GROUP BY 1`),
    db.prepare('SELECT day, views FROM itch_views WHERE day >= ?1').bind(itchFirst),
    db.prepare(`SELECT date(first_at, 'unixepoch') AS day, COUNT(*) AS players FROM players WHERE source = 'itch' AND first_at >= ?1 GROUP BY 1`)
      .bind(Date.parse(`${itchFirst}T00:00:00Z`) / 1000),
    db.prepare(`SELECT chip, COUNT(DISTINCT player) AS players, COUNT(*) AS sessions, COALESCE(SUM(seconds), 0) AS seconds, AVG(fps) AS fps FROM sessions WHERE chip IS NOT NULL GROUP BY chip`),
    // (la version : celle de la partie la plus récente, SQLite la prend sur la ligne du MAX)
    db.prepare(`SELECT error, COUNT(DISTINCT player) AS players, COUNT(*) AS sessions, version, MAX(last_at) AS last FROM sessions
      WHERE error IS NOT NULL GROUP BY error ORDER BY players DESC, last DESC LIMIT 10`),
  ]);
  const one = <T>(r: { results: unknown[] }) => r.results[0] as T;
  const P = one<{ total: number; today: number; week: number; secs: number; idle: number }>(p);
  const S = one<{ total: number; today: number; secs: number }>(s);
  const spread = AGE_NAMES.map((name) => ({ name, players: 0 }));
  let sandboxOnly = 0;
  const reached = ages.results as { player: string; age: number }[];
  for (const r of reached) {
    if (r.age < 0) sandboxOnly++;
    else spread[Math.min(r.age, spread.length - 1)].players++;
  }
  const byDay = new Map((days.results as DayRow[]).map((d) => [d.day, d]));
  const last30: DayRow[] = [];
  for (let i = 29; i >= 0; i--) {
    const day = dayBefore(today, i);
    last30.push(byDay.get(day) ?? { day, players: 0, seconds: 0 });
  }
  const F = one<Record<string, number>>(fun);
  const kind = (k: string) => {
    const r = (tk.results as { kind: string; players: number; seconds: number }[]).find((x) => x.kind === k);
    return { players: r?.players ?? 0, seconds: r?.seconds ?? 0 };
  };
  const at = new Map((ts.results as { step: string; players: number }[]).map((x) => [x.step, x.players]));
  // (ce qui manque : une ligne par âge, la clé vide, puis une par condition)
  const blocked: Report['blocked'] = [];
  const rows = bl.results as { age: number; key: string; players: number; alone: number }[];
  for (const x of rows.filter((x) => !x.key).sort((a, b) => a.age - b.age)) {
    const keys = rows.filter((y) => y.key && y.age === x.age).map(({ key, players, alone }) => ({ key, players, alone }));
    blocked.push({ age: x.age, players: x.players, keys: keys.sort((a, b) => b.players - a.players || b.alone - a.alone || a.key.localeCompare(b.key)) });
  }
  return {
    today,
    players: { today: P.today, week: P.week, total: P.total, idle: P.idle },
    sessions: { today: S.today, total: S.total },
    time: {
      total: P.secs,
      perPlayer: { mean: P.total ? P.secs / P.total : 0, median: one<{ m: number }>(mp).m },
      perSession: { mean: S.total ? S.secs / S.total : 0, median: one<{ m: number }>(ms).m },
    },
    ages: spread,
    sandboxOnly,
    sources: src.results as Report['sources'],
    reached,
    ageTime: ageTime.results as { player: string; age: number; seconds: number }[],
    days: last30,
    list: (list.results as RawPlayer[]).map(playerRow),
    page,
    day: day ? { day, players: fd.results as { player: string; seconds: number; isle: string | null }[] } : null,
    focus: fp.results.length ? { player: playerRow(fp.results[0] as RawPlayer), sessions: fs.results as SessionRow[] } : null,
    source,
    funnel: { visits: F.visits, played: F.played, steps: TUTO_STEPS.map((_, i) => F[`r${i}`]), done: F.done, antiquity: F.antiquity, medieval: F.medieval, off: F.off },
    tuto: { skip: kind('skip'), follow: kind('follow'), off: kind('off'), skipAt: TUTO_STEPS.map((step) => ({ step, players: at.get(step) ?? 0 })) },
    guided: one<Report['guided']>(gd),
    blocked,
    names: Object.fromEntries((nm.results as { player: string; name: string }[]).map((x) => [x.player, x.name])),
    civs: cv.results as Report['civs'],
    countries: byCountry(co.results as { kind: string; country: string; n: number; seconds: number }[]),
    fps: [...FPS_BANDS, 0].map((_, i) => {
      const x = (fr.results as ({ band: number } & Report['fps'][number])[]).find((y) => y.band === i);
      return { players: x?.players ?? 0, sessions: x?.sessions ?? 0, seconds: x?.seconds ?? 0, light: x?.light ?? 0 };
    }),
    chips: CHIPS.map((chip) => (ch.results as Report['chips']).find((x) => x.chip === chip) ?? { chip, players: 0, sessions: 0, seconds: 0, fps: null }),
    errors: er.results as Report['errors'],
    bands: [...BANDS, 0].map((_, i) => one<Record<string, number>>(bd)[`b${i}`]),
    itch: itchDays(itchFirst, iv.results as { day: string; views: number | null }[], ip.results as { day: string; players: number }[]),
  };
}

/** Les 30 jours UTC de la page itch.io à partir de `first`, les jours sans relevé à null et sans joueur à zéro */
function itchDays(first: string, views: { day: string; views: number | null }[], players: { day: string; players: number }[]): Report['itch'] {
  const v = new Map(views.map((x) => [x.day, x.views])), pl = new Map(players.map((x) => [x.day, x.players]));
  return Array.from({ length: 30 }, (_, i) => {
    const day = dayBefore(first, -i);
    return { day, views: v.get(day) ?? null, players: pl.get(day) ?? 0 };
  });
}

/** Le jour UTC d'un instant (secondes) : AAAA-MM-JJ, comme les jours du tableau de bord d'itch.io */
export const utcDay = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);

/** Le total des vues de la page de Ceionia dans la réponse de l'API d'itch.io (`/profile/games`) ; null s'il n'y est pas */
export function ceioniaViews(body: unknown): number | null {
  const games = (body as { games?: unknown } | null)?.games;
  if (!Array.isArray(games)) return null;
  const all = games as { title?: unknown; url?: unknown; views_count?: unknown }[];
  const g = all.find((x) => /ceionia/i.test(String(x?.title ?? '')) || /\/ceionia\/?$/i.test(String(x?.url ?? ''))) ?? (all.length === 1 ? all[0] : null);
  const v = Number(g?.views_count);
  return g && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null;
}

/**
 * Garde le relevé `total` pris à l'instant `now`, juste après minuit UTC : il clôt la veille. Les vues de la veille sont la
 * différence avec le relevé de la nuit d'avant, seulement s'il existe (après un trou de plusieurs nuits, elles restent
 * inconnues plutôt que d'être mises sur un seul jour). Un jour recopié à la main garde ses vues
 */
export async function recordItchViews(db: D1Database, now: number, total: number): Promise<void> {
  const day = utcDay(now - 3600);
  const prev = await db.prepare('SELECT day, total FROM itch_views WHERE total IS NOT NULL AND day < ?1 ORDER BY day DESC LIMIT 1').bind(day)
    .first<{ day: string; total: number }>();
  const views = prev && prev.day === dayBefore(day, 1) ? Math.max(0, total - prev.total) : null;
  await db.prepare(`INSERT INTO itch_views (day, views, total) VALUES (?1, ?2, ?3)
    ON CONFLICT (day) DO UPDATE SET total = excluded.total, views = COALESCE(excluded.views, itch_views.views)`).bind(day, views, total).run();
}

/** Les comptes par pays réunis : une ligne par pays, du plus de joueurs au moins (puis pages ouvertes, puis code) ; l'inconnu en dernier */
function byCountry(rows: { kind: string; country: string; n: number; seconds: number }[]): Report['countries'] {
  const m = new Map<string, Report['countries'][number]>();
  for (const r of rows) {
    const c = m.get(r.country) ?? { country: r.country, players: 0, seconds: 0, sessions: 0, visitors: 0 };
    if (r.kind === 'p') { c.players = r.n; c.seconds = r.seconds; } else if (r.kind === 's') c.sessions = r.n; else c.visitors = r.n;
    m.set(r.country, c);
  }
  return [...m.values()].sort((a, b) => Number(!a.country) - Number(!b.country) || b.players - a.players || b.visitors - a.visitors || a.country.localeCompare(b.country));
}

/** longueur la plus grande d'un nom donné à un joueur */
export const NAME_MAX = 40;
/** Un nom de joueur tapé dans le back-office : sans caractère de contrôle ni chevron, espaces resserrés, `NAME_MAX` caractères */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  return [...v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
}

/** Un joueur tel que la base le rend : ses lancements (secondes, séparés par des virgules), pas encore comptés en jours */
type RawPlayer = Omit<PlayerRow, 'play_days'> & { starts: string | null };
/** Les jours de jeu se comptent ici et pas en SQL : SQLite ne connaît pas l'heure de Paris (ni l'heure d'été) */
function playerRow({ starts, ...p }: RawPlayer): PlayerRow {
  return { ...p, play_days: new Set((starts ?? '').split(',').filter(Boolean).map((t) => parisDay(Number(t)))).size };
}

/** Donne un nom à un joueur ; un nom vide le lui retire (il reprend son surnom tiré de l'identifiant) */
export async function setPlayerName(db: D1Database, player: string, name: string): Promise<void> {
  const n = cleanName(name);
  await (n
    ? db.prepare('INSERT INTO player_names (player, name) VALUES (?1, ?2) ON CONFLICT (player) DO UPDATE SET name = excluded.name').bind(player, n)
    : db.prepare('DELETE FROM player_names WHERE player = ?1').bind(player)).run();
}

/** Efface ce qui a plus de `days` jours : parties, jours, pages ouvertes, et joueurs sans visite depuis, avec leurs noms (la tâche planifiée du Worker) */
export async function purge(db: D1Database, now: number, days: number) {
  const cut = now - days * 86400;
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE last_at < ?1').bind(cut),
    db.prepare('DELETE FROM days WHERE day < ?1').bind(parisDay(cut)),
    db.prepare('DELETE FROM players WHERE last_at < ?1').bind(cut),
    db.prepare('DELETE FROM player_ages WHERE player NOT IN (SELECT id FROM players)'),
    db.prepare('DELETE FROM player_names WHERE player NOT IN (SELECT id FROM players)'),
    db.prepare('DELETE FROM visits WHERE last_at < ?1').bind(cut),
  ]);
}

/** Une durée lisible : « 45 s », « 12 min », « 3 h 05 », « 27 664 h 28 » (en indonésien : « 45 dtk », « 12 mnt », « 3 jam 05 », « 27.664 jam 28 ») */
export function duration(sec: number, lang: Lang = 'fr'): string {
  const u = { ...TEXTS[lang].dur, sep: TEXTS[lang].thousands };
  const s = Math.round(sec);
  if (s < 60) return `${s} ${u.s}`;
  if (s < 3600) return `${Math.round(s / 60)} ${u.min}`;
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  // (les milliers d'heures séparés par une espace fine insécable en français : « 27 664 h 28 »)
  const hh = (x: number) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, u.sep);
  return m === 60 ? `${hh(h + 1)} ${u.h} 00` : `${hh(h)} ${u.h} ${String(m).padStart(2, '0')}`;
}
