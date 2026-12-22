/**
 * Mesure d'audience : les pages HTML du back-office `/bo` (connexion et rapport), sans script, en français ou en indonésien
 * (les textes sont dans `worker/boText.ts`). Voir docs/mesure-audience.md
 */
import { duration, NAME_MAX, PAGE, type PlayerRow, type Report, type SessionRow } from './stats';
import { TUTO_STEPS } from './ping';
import { BO_LANGS, TEXTS, type Lang } from './boText';
import { VERSION } from '../src/version';

export type { Lang } from './boText';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (x: number, lang: Lang = 'fr') => Math.round(x).toLocaleString(TEXTS[lang].locale);
// (un seul formateur par langue, réutilisé : en créer un par ligne coûtait cher en temps de calcul)
const WHEN: Record<Lang, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }),
  // (l'indonésien écrit l'heure « 22.13 » : les parties de la date, rassemblées à la façon du français « 22:13 »)
  id: new Intl.DateTimeFormat('id-ID', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
};
const when = (sec: number, lang: Lang = 'fr') => {
  const d = new Date(sec * 1000);
  if (lang === 'fr') return WHEN.fr.format(d);
  const p = Object.fromEntries(WHEN[lang].formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
};
const dayLabel = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

const STYLE = `
:root { --bg: #f4f6f9; --card: #fff; --ink: #1f2430; --soft: #5d6472; --line: #e2e6ec; --grid: #eef1f5; --bar: #3b6fd4; --bar-l: #8fb0ea;
  --bar-d: #1e4597; --hi: #e8743b; --hi-l: #f2a65e; --gray: #b8bec9; --loss: #c0392b; --head: #1f2430; --head-ink: #f4f6f9; --head-soft: #b9c0cc; }
@media (prefers-color-scheme: dark) { :root { --bg: #14171c; --card: #1d2128; --ink: #e6e9ee; --soft: #9aa3b1; --line: #2e343e; --grid: #262b33;
  --bar: #5b8be0; --bar-l: #34528f; --bar-d: #a9c3f2; --hi: #f08a4f; --hi-l: #b8653a; --gray: #5e6673; --loss: #e5735f; --head: #0d0f13; } }
* { box-sizing: border-box; }
html { scroll-padding-top: 84px; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
a { color: inherit; }
main { max-width: 1180px; margin: 0 auto; padding: 20px 20px 48px; display: flex; flex-direction: column; gap: 28px; }
h1 { font-size: 24px; margin: 0 0 4px; } h3 { font-size: 15px; margin: 0; }
.sub { color: var(--soft); margin: 0 0 18px; } .sub a { color: inherit; }
.top { position: sticky; top: 0; z-index: 2; background: var(--head); color: var(--head-ink); }
.top div { max-width: 1180px; margin: 0 auto; padding: 9px 20px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 22px; }
.top strong { font-size: 17px; } .top nav { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 14px; }
.top .meta { margin-left: auto; font-size: 13px; color: var(--head-soft); } .top .meta b { color: var(--head-ink); }
.inline { display: inline; } .link { background: none; color: inherit; padding: 0; border: 0; text-decoration: underline; font: inherit; cursor: pointer; }
section { display: flex; flex-direction: column; gap: 12px; }
.h2 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; border-bottom: 2px solid var(--ink); padding-bottom: 4px; }
.h2 h2 { margin: 0; font-size: 20px; }
.k { font-size: 12px; color: var(--soft); } .note { margin: 0; font-size: 13px; color: var(--soft); }
.c { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.c.flat { padding: 4px; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.kpis .c { gap: 0; } .kpis b { font-size: 28px; font-variant-numeric: tabular-nums; } .kpis b small { font-size: 16px; color: var(--soft); font-weight: 400; }
.cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; align-items: start; }
.cols.wide { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
.stackv { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
@media (max-width: 900px) { .cols, .cols.wide { grid-template-columns: minmax(0, 1fr); } }
.chart { display: flex; gap: 6px; }
.yax { display: flex; flex-direction: column; justify-content: space-between; text-align: right; font-size: 11px; color: var(--soft); min-width: 14px; }
.plot { flex: 1; position: relative; border-bottom: 1px solid var(--line); }
.plot .mid { position: absolute; left: 0; right: 0; top: 50%; border-top: 1px solid var(--grid); }
.plot svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.days { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: 3px; }
.days a { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; text-decoration: none; font-size: 10px; color: var(--soft); }
.days i { display: block; width: 100%; background: var(--bar-l); border-radius: 3px 3px 0 0; min-height: 1px; }
.days a:hover i { background: var(--bar); } .days a.on i { background: var(--hi); }
.vdays { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: 3px; }
.vdays span { flex: 1; height: 100%; display: flex; align-items: flex-end; gap: 1px; }
.vdays i { flex: 1; background: var(--bar-l); border-radius: 3px 3px 0 0; min-height: 1px; } .vdays i.p { background: var(--bar); }
.vdays i.none { min-height: 6px; background: none; border: 1px dashed var(--line); border-bottom: none; }
.axis { display: flex; gap: 3px; font-size: 11px; color: var(--soft); margin-left: 20px; } .axis span { flex: 1; text-align: center; white-space: nowrap; overflow: visible; }
.legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12px; color: var(--soft); }
.sw { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
.ln { display: inline-block; width: 14px; border-top: 2px solid var(--hi); margin-right: 5px; vertical-align: 3px; }
.seg { display: flex; gap: 2px; height: 34px; border-radius: 6px; overflow: hidden; font-size: 13px; font-weight: 600; color: #fff; }
.seg span { display: flex; align-items: center; padding: 0 8px; min-width: 3px; white-space: nowrap; overflow: hidden; }
.seg.thin { height: 26px; }
.lines { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
.vbars { display: flex; align-items: flex-end; gap: 12px; height: 140px; }
.vbars div { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 3px; font-size: 13px; font-weight: 600; min-width: 0; }
.vbars div small { font-weight: 400; color: var(--soft); }
.vbars i { display: block; width: 100%; background: var(--bar); border-radius: 4px 4px 0 0; min-height: 1px; }
.vlbl { display: flex; gap: 12px; font-size: 12px; text-align: center; } .vlbl span { flex: 1; min-width: 0; }
.vlbl b { display: block; color: var(--loss); }
.steps { display: grid; grid-template-columns: 92px repeat(${TUTO_STEPS.length}, minmax(0, 1fr)); gap: 2px 4px; font-size: 12px; text-align: center; font-variant-numeric: tabular-nums; }
.steps span:nth-child(${TUTO_STEPS.length + 1}n + 1) { text-align: left; color: var(--soft); }
.steps i { display: block; margin: 0 auto; width: 60%; background: var(--hi); border-radius: 2px 2px 0 0; min-height: 0; }
.hbars { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(50px, 1fr) auto; gap: 6px 10px; align-items: center; font-size: 13px; }
.hbars em { font-style: normal; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; } .hbars em small { color: var(--soft); }
.hbars .bar { display: flex; gap: 2px; height: 12px; }
.hbars .bar i { display: block; height: 100%; border-radius: 0 3px 3px 0; min-width: 1px; }
.hbars .bar i.d { background: var(--bar-d); border-radius: 0; } .hbars .bar i.l { background: var(--bar-l); }
.units { display: grid; grid-template-columns: 116px minmax(0, 1fr) 34px; gap: 8px 10px; align-items: center; font-size: 14px; }
.units em { font-style: normal; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
.sqs { display: flex; flex-wrap: wrap; gap: 3px; } .sqs a { display: block; width: 13px; height: 13px; border-radius: 3px; }
.sqs a:hover, .stack a:hover { filter: brightness(1.2); } .sqs a.dim, .stack a.dim { opacity: 0.18; }
.stack { display: flex; gap: 1px; height: 14px; border-radius: 3px; overflow: hidden; min-width: 1px; }
.stack a { display: block; height: 100%; min-width: 2px; }
.blocked { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 12px; align-items: start; }
details > summary { cursor: pointer; color: var(--soft); font-size: 13px; } details .hbars { margin-top: 6px; }
.filter { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 13px; }
.filter a { padding: 2px 10px; border: 1px solid var(--line); border-radius: 99px; text-decoration: none; }
.filter a.on { background: var(--ink); color: var(--bg); border-color: var(--ink); }
.scroll { overflow-x: auto; }
#joueurs .scroll { --w: max(100%, min(1320px, 100vw - 60px)); width: var(--w); margin-left: calc((100% - var(--w)) / 2); } /* treize colonnes : plus large que la page si l'écran le permet */
table { border-collapse: separate; border-spacing: 0; width: 100%; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); white-space: nowrap; font-size: 14px; }
thead th { color: var(--soft); font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
tbody tr:last-child td { border-bottom: 0; } td.r, th.r { text-align: right; } td.s { color: var(--soft); font-size: 13px; }
code { font-size: 13px; } .id { color: var(--soft); font-size: 11px; }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }
a.who { text-decoration: none; } a.who:hover { text-decoration: underline; }
.btn { display: inline-block; padding: 10px 16px; border-radius: 8px; background: var(--ink); color: var(--bg); text-decoration: none; font-weight: 600; }
button { font: inherit; padding: 6px 12px; border-radius: 8px; border: 0; background: var(--bar); color: #fff; cursor: pointer; }
.err { color: var(--loss); }
.pages { display: flex; gap: 14px; font-size: 14px; }
.focus { border: 2px solid var(--bar); padding: 16px 18px; gap: 14px; }
.focus .head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; } .focus .head h2 { margin: 0; font-size: 22px; }
.rename { margin-left: auto; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.rename input { font: inherit; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); width: 220px; }
.facts { margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px 18px; }
.facts dt, .lbl { font-size: 11px; color: var(--soft); text-transform: uppercase; letter-spacing: 0.04em; } .facts dd { margin: 0; }
.game { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.game > div:first-child { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; padding: 8px 14px; background: var(--bg); border-bottom: 1px solid var(--line); }
.game .meta { margin-left: auto; font-size: 12px; color: var(--soft); }
.game > div:last-child { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; padding: 10px 14px; font-size: 14px; }
.chip { display: inline-block; padding: 1px 8px; border-radius: 99px; background: var(--grid); font-size: 12px; margin: 2px 4px 2px 0; }
.chip.hi { background: var(--hi); color: #fff; }
tr.hi td { background: color-mix(in srgb, var(--hi) 16%, transparent); font-weight: 600; }
.cbar { display: block; height: 8px; border-radius: 2px; background: var(--bar-l); min-width: 1px; } tr.hi .cbar { background: var(--hi); }
.lead { font-size: 17px; margin: 2px 0 8px; } .lead b { color: var(--hi); font-size: 22px; }
.lang b { color: var(--head-ink); } .top .lang a { text-decoration: none; }
`;

// (`top` : une barre au-dessus de la page, hors de la colonne centrale)
const page = (lang: Lang, title: string, body: string, head = '', top = '') => `<!doctype html><html lang="${TEXTS[lang].htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">${head}<title>${title}</title><style>${STYLE}</style></head><body>${top}<main>${body}</main></body></html>`;

/** L'adresse `here` (chemin et requête) avec `?lang=` : le lien du sélecteur de langue, qui garde le reste de la requête */
export function withLang(here: string, lang: Lang): string {
  const u = new URL(here, 'https://bo.invalid');
  u.searchParams.set('lang', lang);
  return u.pathname + u.search;
}
/** Le sélecteur FR / ID : la langue en cours en gras, l'autre un lien (le Worker pose le cookie puis revient sur la page) */
const langSwitch = (lang: Lang, here: string) =>
  `<span class="lang" title="${esc(TEXTS[lang].langLabel)}">${BO_LANGS.map((l) => (l === lang ? `<b>${l.toUpperCase()}</b>` : `<a href="${esc(withLang(here, l))}" hreflang="${l}">${l.toUpperCase()}</a>`)).join(' | ')}</span>`;

/** Pourquoi la page de connexion revient : rien, trop d'essais, `state` faux ou échu, connexion annulée, compte refusé, GitHub en panne */
export type LoginNote = '' | 'lent' | 'expire' | 'annule' | 'refuse' | 'github';

/** La page de connexion : un bouton vers GitHub (un lien, pas un formulaire : la CSP limite les formulaires au site) */
export function loginPage(note: LoginNote = '', lang: Lang = 'fr'): string {
  const L = TEXTS[lang];
  return page(lang, L.loginTitle, `<h1>${L.loginTitle}</h1>
<p class="sub">${L.loginIntro}</p>
${note ? `<p class="err">${L.loginNotes[note]}</p>` : ''}
<p><a class="btn" href="/bo/login">${L.loginButton}</a></p>
<p class="sub">${langSwitch(lang, '/bo')}</p>`);
}

/** Connexion réussie : la page renvoie elle-même vers /bo. (Une redirection directe venue de github.com serait vue comme
 * une navigation d'un autre site, et le navigateur n'enverrait pas le cookie `SameSite=Strict` tout juste posé) */
export function connectedPage(lang: Lang = 'fr'): string {
  const L = TEXTS[lang];
  return page(lang, L.loginTitle, `<h1>${L.loginTitle}</h1><p class="sub">${L.connected} <a href="/bo">${L.connectedLink}</a></p>`,
    '<meta http-equiv="refresh" content="0;url=/bo">');
}

/** La page sans base : le Worker tourne, la base D1 n'est pas encore branchée (voir docs/mesure-audience.md) */
export function noDbPage(lang: Lang = 'fr'): string {
  const L = TEXTS[lang];
  return page(lang, L.loginTitle, `<h1>${L.loginTitle}</h1><p class="sub">${L.noDb}</p>`);
}

/**
 * La couleur d'un joueur, d'après son rang d'arrivée : chaque nouveau venu tourne la teinte de l'angle d'or (137,5°), ce qui
 * écarte au mieux les couleurs de joueurs proches. La clarté change à chaque tour, pour que les teintes qui reviennent se
 * distinguent. Le rang ne bouge pas, sauf quand la purge efface les plus anciens
 */
export function playerColor(rank: number): string {
  const lum = [50, 38, 62][Math.floor(rank * 137.508 / 360) % 3];
  return `hsl(${Math.round((rank * 137.508) % 360)} 65% ${lum}%)`;
}

// les noms des joueurs : un animal et un adjectif (qui ne change pas au féminin), tirés de l'identifiant. Même en indonésien :
// le surnom automatique d'un joueur ne se traduit pas, c'est lui qui le désigne
const ANIMALS = ['Renard', 'Loutre', 'Hibou', 'Castor', 'Belette', 'Blaireau', 'Lynx', 'Marmotte', 'Héron', 'Chouette', 'Ours', 'Tortue',
  'Faucon', 'Biche', 'Loup', 'Hérisson', 'Corbeau', 'Grue', 'Chamois', 'Mouette', 'Bison', 'Salamandre', 'Cerf', 'Pie', 'Sanglier',
  'Hermine', 'Aigle', 'Fouine', 'Taupe', 'Lièvre', 'Martin-pêcheur', 'Libellule', 'Phoque', 'Bouquetin', 'Mésange', 'Ecureuil'];
const ADJECTIVES = ['agile', 'brave', 'calme', 'sage', 'rapide', 'timide', 'fidèle', 'habile', 'libre', 'drôle', 'tranquille', 'rouge',
  'jaune', 'rose', 'mauve', 'aimable', 'solide', 'robuste', 'féroce', 'farouche', 'modeste', 'énorme', 'minuscule', 'célèbre',
  'étrange', 'sauvage', 'paisible', 'intrépide', 'docile', 'magnifique'];

function hash(id: string, seed: number): number {
  let h = seed;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/** Le nom d'un joueur, toujours le même pour un identifiant (la mesure est anonyme : un surnom, pas une personne) */
export function playerName(id: string): string {
  const h = hash(id, 7);
  return `${ANIMALS[h % ANIMALS.length]} ${ADJECTIVES[(h >>> 8) % ADJECTIVES.length]}`;
}

// (un seul formateur des noms de pays par langue, comme pour les dates)
const REGIONS: Partial<Record<Lang, Intl.DisplayNames | null>> = {};
const regions = (lang: Lang) => {
  if (!(lang in REGIONS)) { try { REGIONS[lang] = new Intl.DisplayNames([lang], { type: 'region' }); } catch { REGIONS[lang] = null; } }
  return REGIONS[lang];
};
/** Le pays mis en avant dans le back-office : l'Indonésie (le public de l'ambassadrice) */
export const HI_COUNTRY = 'ID';
/** Un pays lisible : « Indonésie », « France » ; sans `Intl.DisplayNames`, la petite table de la langue, puis le code seul ; « – » : inconnu */
export function countryName(code: string | null, lang: Lang = 'fr'): string {
  if (!code) return '–';
  let name = '';
  try { name = regions(lang)?.of(code) ?? ''; } catch { name = ''; }
  return esc(name && name !== code ? name : TEXTS[lang].countries[code] ?? code);
}

/** Une source lisible : « itch.io », « Site », « Site, venu de youtube.com », « – » (inconnue) */
export function sourceLabel(src: string | null, lang: Lang = 'fr'): string {
  const L = TEXTS[lang].source;
  if (!src) return '–';
  if (src === 'itch') return L.itch;
  if (src === 'site') return L.site;
  return src.startsWith('site:') ? L.siteFrom(esc(src.slice(5))) : esc(src);
}

/** Le nom de chaque étape du tutoriel (`TUTO_STEPS`), en français, pour le back-office */
export const TUTO_NAMES: Record<string, string> = TEXTS.fr.tutoNames;
const stepName = (id: string, lang: Lang = 'fr') => {
  const i = (TUTO_STEPS as readonly string[]).indexOf(id);
  return i >= 0 ? `${i + 1}. ${TEXTS[lang].tutoNames[TUTO_STEPS[i]]}` : esc(id);
};

/** L'état du tutoriel d'une partie, lisible : « 4. Maison et puits », « fini », « passé à 5. La production », « désactivé », « – » */
export function tutoLabel(u: string | null, lang: Lang = 'fr'): string {
  const L = TEXTS[lang].tuto;
  if (!u) return '–';
  if (u === 'done') return L.done;
  if (u === 'off') return L.off;
  return u.startsWith('skip:') ? L.skipped(stepName(u.slice(5), lang)) : stepName(u, lang);
}

/**
 * Le nom d'une condition d'âge (clé de `ageKey`, src/sim/sim.ts) pour le back-office : un bâtiment, une ressource, ou une
 * expédition (`exp:<mission>`, nommée comme la mission). Une clé inconnue s'affiche telle quelle
 */
export const condName = (key: string, lang: Lang = 'fr'): string => {
  const L = TEXTS[lang], mission = key.startsWith('exp:') ? L.missions[key.slice(4)] : undefined;
  return mission ? L.expedition(mission) : L.conds[key] ?? esc(key);
};

/** Le nom court des missions en français (`MISSIONS` de src/sim/missions.ts) ; une mission inconnue (îles de l'archipel…) garde son `id` */
export const MISSION_NAMES: Record<string, string> = TEXTS.fr.missions;
export const missionName = (id: string, lang: Lang = 'fr') => TEXTS[lang].missions[id] ?? esc(id);

/** Les expéditions d'une partie (colonne `expeditions`) : { id: [lancées, réussies, ratées, perdues] } ; vide si illisible ou absent */
export function readExpeditions(json: string | null): Record<string, number[]> {
  if (!json) return {};
  try {
    const o = JSON.parse(json);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch { return {}; }
}
/** « 2 lancées, 1 ratée, 1 en route » : le sort des expéditions d'une mission, les cases vides omises */
export function triesLabel(t: number[], lang: Lang = 'fr'): string {
  const L = TEXTS[lang].tries;
  const [sent = 0, ok = 0, fail = 0, lost = 0] = t.map((v) => Math.floor(Number(v)) || 0), away = sent - ok - fail - lost;
  const part = (k: number, w: string[]) => (k > 0 ? `${k} ${w[k > 1 ? 1 : 0]}` : '');
  return [part(sent, L.sent), part(ok, L.ok), part(fail, L.fail), part(lost, L.lost), part(away, L.away)]
    .filter(Boolean).join(', ') || L.never;
}
/**
 * Le village d'une partie : habitants et bâtiments, au lancement puis au dernier signal (« 12 → 31 habitants »), et ses
 * réserves ; « – » avant la version 0.0.16, qui ne les envoyait pas
 */
export function villageLabel(x: Pick<SessionRow, 'pop' | 'buildings' | 'wood' | 'stone' | 'pop_start' | 'buildings_start'>, lang: Lang = 'fr'): string {
  const L = TEXTS[lang].village, n = (v: number) => num(v, lang);
  if (x.pop === null && x.buildings === null) return '–';
  const grow = (a: number | null, b: number | null, what: string) => (b === null ? '' : `${a !== null && a !== b ? `${n(a)} → ` : ''}${n(b)} ${what}`);
  const stock = [x.wood !== null ? `${L.wood} ${n(x.wood)}` : '', x.stone !== null ? `${L.stone} ${n(x.stone)}` : ''].filter(Boolean).join(' · ');
  return [grow(x.pop_start, x.pop, L.pop), grow(x.buildings_start, x.buildings, L.buildings)].filter(Boolean).join('<br>') + (stock ? `<br><small>${stock}</small>` : '');
}

/**
 * La page du rapport : la fiche du joueur ou du jour choisi, un résumé, puis quatre parties (audience, début de partie,
 * progression, joueurs). `reader` : un compte en lecture seule (`BO_READER_IDS`), sans formulaire pour renommer ; ses noms
 * donnés sont déjà retirés de `r.names` par le Worker. `lang` : la langue de la page ; `here` : son adresse (chemin et
 * requête), pour que le sélecteur de langue y revienne
 */
export function reportPage(r: Report, reader = false, lang: Lang = 'fr', here = '/bo'): string {
  const L = TEXTS[lang], n = (x: number) => num(x, lang), dur = (s: number) => duration(s, lang), at = (s: number) => when(s, lang);
  const t = r.time;
  const rank = new Map(r.reached.map((x, i) => [x.player, i]));
  // le nom d'un joueur : celui donné depuis le back-office, sinon son surnom tiré de l'identifiant
  const name = (id: string) => r.names[id] ?? playerName(id);
  const color = (id: string) => playerColor(rank.get(id) ?? hash(id, 0) % 997);
  const who = (id: string) => `${name(id)} (${id.slice(0, 8)})`;
  // (le nom de l'île, tapé par le joueur : toujours échappé ; « – » avant la version 0.0.3, qui ne l'envoyait pas)
  const isle = (n: string | null) => (n ? esc(n) : '–');
  const src = (s: string | null) => sourceLabel(s, lang), country = (c: string | null) => countryName(c, lang);
  // un clic sur un joueur le choisit (un lien, la page n'a pas de script) ; les autres pâlissent
  const focusId = r.focus?.player.id;
  // (un jour choisi : ses joueurs restent vifs, les autres pâlissent)
  const dayIds = r.day && !r.focus ? new Set(r.day.players.map((x) => x.player)) : null;
  const lit = (id: string) => (focusId ? id === focusId : dayIds ? dayIds.has(id) : true);
  const href = (id: string) => `/bo?joueur=${encodeURIComponent(id)}`;
  const seg = (id: string, title: string, size: string) =>
    `<a href="${href(id)}" title="${esc(title)}"${lit(id) ? '' : ' class="dim"'} style="${size};background:${color(id)}"></a>`;
  const playerCell = (id: string) => `<a class="who" href="${href(id)}"><i class="dot" style="background:${color(id)}"></i>${esc(name(id))}</a> <code class="id">${esc(id.slice(0, 8))}</code>`;
  // (un âge : son nom dans la langue de la page ; l'indice dépasse la liste si le jeu en gagne un avant le back-office)
  const ageAt = (a: number) => esc(L.ages[a] ?? r.ages[a]?.name ?? String(a));
  const ageName = (a: number) => (a < 0 ? L.sandbox : ageAt(a));
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}${L.pct}` : '–');
  const w = (a: number, b: number) => `${b ? Math.min(100, (a / b) * 100) : 0}%`;
  const srcNote = r.source ? L.start.srcNote(src(r.source)) : '';
  const unknownSrc = L.source.unknown;

  // ---- la fiche du jour choisi
  const d = r.day;
  const dayPanel = !d ? '' : `<section class="c focus"><div class="head"><h2>${L.day.title(dayLabel(d.day), d.players.length, dur(d.players.reduce((s, x) => s + x.seconds, 0)))}</h2></div>
${d.players.length ? `<div class="scroll"><table><thead><tr><th>${L.day.player}</th><th>${L.day.isle}</th><th class="r">${L.day.time}</th></tr></thead><tbody>
${d.players.map((x) => `<tr><td>${playerCell(x.player)}</td><td>${isle(x.isle)}</td><td class="r">${dur(x.seconds)}</td></tr>`).join('')}
</tbody></table></div>` : `<div>${L.day.nobody}</div>`}
<p class="note">${r.focus ? '' : L.day.keepLit}${L.day.clickName}<a href="/bo">${L.seeAll}</a></p></section>`;

  // ---- la fiche du joueur choisi : qui il est, son temps par âge, puis une carte par partie
  const f = r.focus;
  const mine = f ? r.ageTime.filter((x) => x.player === f.player.id) : [];
  // (les conditions qui manquaient à la partie, à son dernier signal ; une expédition qui manque dit si elle est jamais
  // partie ou ce qu'il en est advenu, depuis la version 0.0.16 qui envoie le village et les expéditions)
  const missing = (x: SessionRow) => {
    if (!x.cond_missing) return '';
    const exps = readExpeditions(x.expeditions), known = x.pop !== null || x.expeditions !== null;
    const label = (k: string) => (known && k.startsWith('exp:') ? `${condName(k, lang)} (${triesLabel(exps[k.slice(4)] ?? [], lang)})` : condName(k, lang));
    try { const ks = JSON.parse(x.cond_missing) as string[]; return ks.length ? `<div class="k">${L.game.missing}</div><div>${ks.map((k) => `<span class="chip">${label(k)}</span>`).join('')}</div>` : ''; } catch { return ''; }
  };
  // (les expéditions de la partie : une ligne par mission lancée)
  const expList = (x: SessionRow) => {
    const es = Object.entries(readExpeditions(x.expeditions));
    if (!es.length) return x.pop !== null ? L.game.none : '–';
    return es.map(([id, t]) => `${missionName(id, lang)} : ${triesLabel(Array.isArray(t) ? t : [], lang)}`).join('<br>');
  };
  const launch = (x: SessionRow) => (x.launch === 'new' ? L.game.launchNew : x.launch === 'continue' ? L.game.launchContinue : L.game.launchUnknown);
  // (le mode et la difficulté : des codes du jeu, traduits quand on sait ; sinon tels quels)
  const code = (v: string) => esc(L.modes[v] ?? v);
  const game = (x: SessionRow) => `<article class="game"><div><strong>${L.game.launchedOn} ${at(x.started_at)}</strong><span><b>${dur(x.seconds)}</b> · ${ageName(x.start_age)}${x.max_age > x.start_age ? ' → ' + ageName(x.max_age) : ''}</span>
<span class="k">${code(x.mode)} · ${code(x.difficulty)} · ${launch(x)}</span>${x.guided ? `<span class="chip hi">${L.game.guided}</span>` : ''}${x.civ === 'polynesiens' ? '<span class="chip hi">Mahina</span>' : ''}
<span class="meta">${isle(x.isle)} · ${src(x.source)}${x.country ? ` · ${country(x.country)}` : ''} · ${esc(x.version)}${x.fps ? ` · ${L.game.fps(n(Math.round(x.fps)), n(Math.round(x.fps_slow ?? 0)))}` : ''}${x.gfx === 'light' ? ` · ${L.game.light}` : ''}${x.chip === 'soft' ? ` · ${L.game.soft}` : ''}${x.error ? ` · ${L.game.error(n(x.errors), esc(x.error))}` : ''} · ${L.game.lastSignal} ${at(x.last_at)}</span></div>
<div><div><div class="lbl">${L.game.tutoAndConds}</div><div>${L.game.tuto} ${tutoLabel(x.tuto, lang)}</div><div>${x.cond_total ? L.game.conds(x.cond_met, x.cond_total) : L.game.condsNone}</div>${missing(x)}</div>
<div><div class="lbl">${L.game.village}</div><div>${villageLabel(x, lang)}</div></div>
<div><div class="lbl">${L.game.expeditions}</div><div>${expList(x)}</div></div></div></article>`;
  const mineSum = mine.reduce((s, x) => s + x.seconds, 0);
  const shades = ['var(--bar-d)', 'var(--bar)', 'var(--bar-l)', 'var(--hi)', 'var(--hi-l)', 'var(--gray)'];
  const F = L.focus;
  const focusPanel = !f ? '' : `<section class="c focus"><div class="head"><i class="dot" style="background:${color(f.player.id)};width:16px;height:16px"></i><h2>${esc(name(f.player.id))}</h2><code class="id">${esc(f.player.id.slice(0, 8))}</code>
${reader ? '' : `<form class="rename" method="post" action="/bo/nom"><input type="hidden" name="joueur" value="${esc(f.player.id)}"><input name="nom" maxlength="${NAME_MAX}" value="${esc(r.names[f.player.id] ?? '')}" placeholder="${esc(playerName(f.player.id))}" aria-label="${F.nameLabel}"><button>${F.rename}</button><span class="id">${F.renameHint(esc(playerName(f.player.id)))}</span></form>`}</div>
<dl class="facts"><div><dt>${F.playTime}</dt><dd>${F.playTimeValue(dur(f.player.seconds), f.player.sessions)}</dd></div><div><dt>${F.upTo}</dt><dd><b>${ageName(f.player.max_age)}</b></dd></div>
<div><dt>${F.cameOn}</dt><dd>${at(f.player.first_at)}</dd></div><div><dt>${F.lastVisit}</dt><dd>${at(f.player.last_at)}</dd></div><div><dt>${F.isle}</dt><dd>${isle(f.player.isle)}</dd></div>
<div><dt>${F.source}</dt><dd>${src(f.player.source)}</dd></div><div><dt>${F.country}</dt><dd>${country(f.player.country)}</dd></div><div><dt>${F.lang}</dt><dd>${esc(f.player.lang)}</dd></div><div><dt>${F.version}</dt><dd>${esc(f.player.version)}</dd></div></dl>
<div><div class="lbl">${F.byAge}</div>${mine.length ? `<div class="seg thin" style="margin-top:4px">${mine.map((x) => `<span title="${ageName(x.age)} : ${dur(x.seconds)}" style="flex:${x.seconds};background:${shades[x.age] ?? 'var(--gray)'}"></span>`).join('')}</div>
<div class="legend" style="margin-top:4px">${mine.map((x) => `<span><i class="sw" style="background:${shades[x.age] ?? 'var(--gray)'}"></i>${ageName(x.age)} ${dur(x.seconds)} (${pct(x.seconds, mineSum)})</span>`).join('')}</div>` : `<div>${F.noAgeTime}</div>`}</div>
<h3>${F.games} <span class="k">${F.gamesOrder}</span></h3>
${f.sessions.map(game).join('') || `<div>${F.noGames}</div>`}
<p class="note">${F.keepLit}<a href="/bo">${L.seeAll}</a></p></section>`;

  // ---- audience : joueurs par jour (et leur moyenne sur 7 jours), sources, temps de jeu, tranches de temps
  const A = L.audience;
  const maxDay = Math.max(1, ...r.days.map((x) => x.players));
  const avg = r.days.map((_, i) => { const xs = r.days.slice(Math.max(0, i - 6), i + 1); return xs.reduce((s, x) => s + x.players, 0) / xs.length; });
  const step = 300 / r.days.length;
  const avgLine = avg.map((v, i) => `${((i + 0.5) * step).toFixed(1)},${(100 - (v / maxDay) * 100).toFixed(1)}`).join(' ');
  const daysChart = `<div class="chart" style="height:150px"><div class="yax"><span>${maxDay}</span><span>${maxDay % 2 ? '' : maxDay / 2}</span><span>0</span></div>
<div class="plot"><div class="mid"></div><div class="days">${r.days.map((x, i) => `<a href="/bo?jour=${x.day}"${r.day?.day === x.day ? ' class="on"' : ''} title="${A.dayTitle(dayLabel(x.day), x.players, dur(x.seconds), avg[i].toFixed(1).replace('.', ','))}">${x.players ? x.players : ''}<i style="height:${(x.players / maxDay) * 100}%"></i></a>`).join('')}</div>
<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${avgLine}" fill="none" stroke="var(--hi)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div></div>
<div class="axis">${r.days.map((x, i) => `<span>${i % 5 === 4 || i === r.days.length - 1 ? dayLabel(x.day) : ''}</span>`).join('')}</div>
<div class="legend"><span><i class="sw" style="background:var(--bar-l)"></i>${A.legendDay}</span><span><i class="ln"></i>${A.legendAvg}</span><span>${A.legendClick}</span></div>`;
  // ---- la page itch.io : vues et nouveaux joueurs venus d'itch.io, par jour UTC, et le ratio des jours relevés
  const seen = r.itch.filter((x) => x.views !== null), week = seen.filter((x) => x.day >= r.itch[r.itch.length - 7].day);
  const sum = (xs: Report['itch'], k: 'views' | 'players') => xs.reduce((s, x) => s + (x[k] ?? 0), 0);
  const maxItch = Math.max(1, ...r.itch.map((x) => Math.max(x.views ?? 0, x.players)));
  const itchLine = (xs: Report['itch']) => A.itchRatio(n(sum(xs, 'views')), n(sum(xs, 'players')), pct(sum(xs, 'players'), sum(xs, 'views')));
  const itchChart = !seen.length ? `<div>${A.itchNone}</div>` : `<div class="lines"><span>${A.itchWeek} : ${itchLine(week)}</span><span>${A.itchAll} : ${itchLine(seen)}</span></div>
<div class="chart" style="height:150px"><div class="yax"><span>${maxItch}</span><span>${maxItch % 2 ? '' : maxItch / 2}</span><span>0</span></div>
<div class="plot"><div class="mid"></div><div class="vdays">${r.itch.map((x) => `<span title="${A.itchDay(dayLabel(x.day), x.views === null ? '–' : n(x.views), n(x.players), x.views === null ? '–' : pct(x.players, x.views))}"><i${x.views !== null ? ` style="height:${(x.views / maxItch) * 100}%"` : x.day > seen[0].day ? ' class="none"' : ' style="min-height:0"'}></i><i class="p" style="height:${(x.players / maxItch) * 100}%"></i></span>`).join('')}</div></div></div>
<div class="axis">${r.itch.map((x, i) => `<span>${i % 5 === 4 || i === r.itch.length - 1 ? dayLabel(x.day) : ''}</span>`).join('')}</div>
<div class="legend"><span><i class="sw" style="background:var(--bar-l)"></i>${A.itchViews}</span><span><i class="sw" style="background:var(--bar)"></i>${A.itchPlayers}</span></div>`;
  // (une couleur par sorte de source : itch.io, le site, un autre site d'où ils sont venus, inconnue)
  const srcColor = (s: string) => (s === 'itch' ? 'var(--bar)' : s === 'site' ? 'var(--hi)' : s ? 'var(--hi-l)' : 'var(--gray)');
  const srcTotal = r.sources.reduce((s, x) => s + x.players, 0);
  const sources = !r.sources.length ? `<div>${L.nobodyYet}</div>` : `<div class="seg">${r.sources.map((x) => `<span title="${x.source ? src(x.source) : unknownSrc} : ${x.players}" style="flex:${x.players};background:${srcColor(x.source)}${x.source ? '' : ';color:var(--ink)'}">${x.players / srcTotal >= 0.12 ? pct(x.players, srcTotal) : ''}</span>`).join('')}</div>
<div class="lines">${r.sources.map((x) => `<span><i class="sw" style="background:${srcColor(x.source)}"></i>${A.sourceLine(x.source ? src(x.source) : unknownSrc, n(x.players), dur(x.seconds))}</span>`).join('')}</div>`;
  // (le peuple joué depuis la 0.1.0 : une barre partagée, puis une ligne par peuple)
  const peopleName = (c: string) => (c === 'europe' ? L.people.europe : c === 'polynesiens' ? L.people.polynesiens : esc(c));
  const civColor = (c: string) => (c === 'polynesiens' ? 'var(--hi)' : c === 'europe' ? 'var(--bar)' : 'var(--hi-l)');
  const civTotal = r.civs.reduce((s, x) => s + x.sessions, 0);
  const peoples = !r.civs.length ? `<div>${A.noPeopleGames}</div>` : `<div class="seg">${r.civs.map((x) => `<span title="${peopleName(x.civ)} : ${L.games(x.sessions)}" style="flex:${x.sessions};background:${civColor(x.civ)}">${x.sessions / civTotal >= 0.12 ? pct(x.sessions, civTotal) : ''}</span>`).join('')}</div>
<div class="lines">${r.civs.map((x) => `<span><i class="sw" style="background:${civColor(x.civ)}"></i>${A.peopleLine(peopleName(x.civ), n(x.sessions), n(x.players), dur(x.seconds))}</span>`).join('')}</div>`;
  const peopleOf = (p: PlayerRow) => (!p.mahina ? L.people.short.europe : p.mahina >= p.sessions ? L.people.short.mahina : L.people.short.both);
  // (les pays : l'Indonésie en tête de carte, puis un tableau, les dix premiers visibles et les autres repliés)
  const co = r.countries, hiC = co.find((x) => x.country === HI_COUNTRY);
  const maxC = Math.max(1, ...co.map((x) => x.players));
  const cRow = (x: Report['countries'][number]) => `<tr${x.country === HI_COUNTRY ? ' class="hi"' : ''}><td>${x.country ? country(x.country) : A.unknownCountry}</td><td style="width:28%"><i class="cbar" style="width:${w(x.players, maxC)}"></i></td>
<td class="r">${n(x.players)}</td><td class="r">${n(x.sessions)}</td><td class="r">${n(x.visitors)}</td><td class="r">${dur(x.seconds)}</td></tr>`;
  const CH = A.countryHead;
  const cHead = `<thead><tr><th>${CH.country}</th><th></th><th class="r">${CH.players}</th><th class="r">${CH.games}</th><th class="r">${CH.opened}</th><th class="r">${CH.time}</th></tr></thead>`;
  const countries = `<div class="lead">${A.countryLead(country(HI_COUNTRY), n(hiC?.players ?? 0), n(hiC?.sessions ?? 0), n(hiC?.visitors ?? 0), dur(hiC?.seconds ?? 0))}</div>
${co.length ? `<div class="scroll"><table>${cHead}<tbody>${co.slice(0, 10).map(cRow).join('')}</tbody></table></div>${co.length > 10 ? `<details><summary>${A.otherCountries(co.length - 10)}</summary><div class="scroll"><table>${cHead}<tbody>${co.slice(10).map(cRow).join('')}</tbody></table></div></details>` : ''}` : `<div>${L.nobodyYet}</div>`}`;
  // (la fluidité : une ligne par tranche d'images par seconde, de la plus lente à la plus fluide)
  const SH = A.smoothHead, maxF = Math.max(1, ...r.fps.map((x) => x.sessions));
  const smooth = !r.fps.some((x) => x.sessions) ? `<div>${A.smoothNone}</div>` : `<div class="scroll"><table><thead><tr><th>${SH.fps}</th><th></th><th class="r">${SH.players}</th><th class="r">${SH.games}</th><th class="r">${SH.mean}</th><th class="r">${SH.light}</th></tr></thead><tbody>${r.fps.map((x, i) => `<tr><td>${A.smoothBands[i]}</td><td style="width:28%"><i class="cbar" style="width:${w(x.sessions, maxF)}"></i></td>
<td class="r">${n(x.players)}</td><td class="r">${n(x.sessions)}</td><td class="r">${x.sessions ? dur(x.seconds / x.sessions) : '–'}</td><td class="r">${n(x.light)}</td></tr>`).join('')}</tbody></table></div>`;
  // (les machines : une ligne par sorte de puce ; les erreurs : une ligne par message)
  const CP = A.chipHead, maxP = Math.max(1, ...r.chips.map((x) => x.sessions));
  const chips = !r.chips.some((x) => x.sessions) ? `<div>${A.smoothNone}</div>` : `<div class="scroll"><table><thead><tr><th>${CP.chip}</th><th></th><th class="r">${SH.players}</th><th class="r">${SH.games}</th><th class="r">${SH.mean}</th><th class="r">${SH.fps}</th></tr></thead><tbody>${r.chips.map((x, i) => `<tr><td>${A.chips[i]}</td><td style="width:28%"><i class="cbar" style="width:${w(x.sessions, maxP)}"></i></td>
<td class="r">${n(x.players)}</td><td class="r">${n(x.sessions)}</td><td class="r">${x.sessions ? dur(x.seconds / x.sessions) : '–'}</td><td class="r">${x.fps ? n(Math.round(x.fps)) : '–'}</td></tr>`).join('')}</tbody></table></div>`;
  const EH = A.errorHead;
  const errors = !r.errors.length ? `<div>${A.errorNone}</div>` : `<div class="scroll"><table><thead><tr><th>${EH.error}</th><th class="r">${SH.players}</th><th class="r">${SH.games}</th><th class="r">${EH.version}</th><th class="r">${EH.last}</th></tr></thead><tbody>${r.errors.map((x) => `<tr><td>${esc(x.error)}</td><td class="r">${n(x.players)}</td><td class="r">${n(x.sessions)}</td><td class="r">${esc(x.version)}</td><td class="r">${at(x.last)}</td></tr>`).join('')}</tbody></table></div>`;
  const maxBand = Math.max(1, ...r.bands);
  const bands = `<div class="vbars" style="height:110px">${r.bands.map((v) => `<div>${n(v)}<i style="height:${(v / maxBand) * 82}%"></i></div>`).join('')}</div>
<div class="vlbl">${A.bands.map((x) => `<span>${x}</span>`).join('')}</div>`;

  // ---- début de partie : l'entonnoir en colonnes, le tutoriel étape par étape, passer ou suivre
  const S = L.start;
  const fu = r.funnel;
  const marches: [string, number][] = [[S.steps[0], fu.visits], [S.steps[1], fu.played], [S.steps[2], fu.done], [S.steps[3], fu.antiquity], [S.steps[4], fu.medieval]];
  // (ce qu'on perd depuis la marche d'avant ; plus de joueurs qu'elle, par exemple l'Antiquité sans finir le tutoriel : en gris)
  const loss = (v: number, prev: number) => (v <= prev ? `<b>−${Math.round((1 - v / prev) * 100)}${L.pct}</b>` : `<b style="color:var(--soft)">+${Math.round((v / prev - 1) * 100)}${L.pct}</b>`);
  const funnel = `<div class="vbars" style="height:150px">${marches.map(([, v], i) => `<div title="${i ? `${pct(v, marches[i - 1][1])} ${S.fromPrev}` : ''}">${n(v)}${i ? ` <small>${pct(v, fu.visits)}</small>` : ''}<i style="height:${(v / Math.max(1, fu.visits)) * 80}%"></i></div>`).join('')}</div>
<div class="vlbl">${marches.map(([label, v], i) => `<span>${label}${i && marches[i - 1][1] ? loss(v, marches[i - 1][1]) : ''}</span>`).join('')}</div>`;
  const tu = r.tuto, tmax = Math.max(1, fu.played, ...fu.steps), maxSkip = Math.max(1, ...tu.skipAt.map((x) => x.players));
  const ts = 300 / TUTO_STEPS.length;
  const tutoLine = fu.steps.map((v, i) => `${((i + 0.5) * ts).toFixed(1)},${(100 - (v / tmax) * 100).toFixed(1)}`).join(' ');
  const sn = (id: string) => stepName(id, lang);
  const tutoChart = `<div class="chart" style="height:100px;margin-left:96px"><div class="yax" style="margin-left:-20px"><span>${tmax}</span><span></span><span>0</span></div>
<div class="plot"><div class="mid"></div><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${tutoLine}" fill="none" stroke="var(--bar)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div></div>
<div class="steps"><span>${S.step}</span>${TUTO_STEPS.map((id, i) => `<span title="${sn(id)}"><b>${i + 1}</b></span>`).join('')}
<span>${S.stillThere}</span>${fu.steps.map((v, i) => `<span title="${S.stepTitle(sn(TUTO_STEPS[i]), pct(v, fu.visits))}">${n(v)}</span>`).join('')}
<span>${S.skippedHere}</span>${tu.skipAt.map((x) => `<span title="${S.skipTitle(sn(x.step))}"><i style="height:${(x.players / maxSkip) * 18}px"></i>${x.players ? n(x.players) : ''}</span>`).join('')}</div>
<div class="k">${TUTO_STEPS.map((id) => sn(id)).join(' · ')}</div>`;
  const followed = tu.skip.players + tu.follow.players;
  const mean = (x: { players: number; seconds: number }) => (x.players ? x.seconds / x.players : 0);
  const maxMean = Math.max(1, mean(tu.skip), mean(tu.follow), mean(tu.off));
  const tutoKinds: [string, { players: number; seconds: number }, string][] = [[S.kinds.skip, tu.skip, 'var(--hi)'], [S.kinds.follow, tu.follow, 'var(--bar)'], [S.kinds.off, tu.off, 'var(--gray)']];
  const passOrFollow = `<div class="cols"><div style="display:flex;flex-direction:column;gap:6px">
<div class="seg thin">${tutoKinds.filter(([, x]) => x.players).map(([label, x, c]) => `<span title="${label} : ${x.players}" style="flex:${x.players};background:${c}${c === 'var(--gray)' ? ';color:var(--ink)' : ''}">${label} ${n(x.players)}</span>`).join('') || `<span style="flex:1;background:var(--gray);color:var(--ink)">${S.nobodyYet}</span>`}</div>
<div class="k">${S.passNote(pct(tu.skip.players, followed), n(tu.off.players))}</div></div>
<div class="hbars" style="grid-template-columns:170px minmax(0,1fr) 64px">${tutoKinds.map(([label, x, c]) => `<span>${S.meanTime(label)}</span><div class="bar"><i style="width:${w(mean(x), maxMean)};background:${c}"></i></div><em>${x.players ? dur(mean(x)) : '–'}</em>`).join('')}</div></div>`;

  // ---- progression : un carré par joueur à l'âge où il s'est arrêté, le temps passé dans chaque âge, ce qui manque
  const P = L.progress;
  const unitRow = (label: string, age: number) => {
    const ids = r.reached.filter((x) => (age < 0 ? x.age < 0 : Math.min(x.age, r.ages.length - 1) === age)).map((x) => x.player);
    return `<span>${esc(label)}</span><div class="sqs">${ids.map((id) => seg(id, who(id), '')).join('')}</div><em>${ids.length}</em>`;
  };
  const byAge = r.ages.map((_, i) => r.ageTime.filter((x) => x.age === i));
  const maxTime = Math.max(1, ...byAge.map((xs) => xs.reduce((s, x) => s + x.seconds, 0)));
  const timeRow = (label: string, xs: Report['ageTime']) => {
    const sum = xs.reduce((s, x) => s + x.seconds, 0);
    const parts = xs.map((x) => seg(x.player, `${who(x.player)} : ${dur(x.seconds)}`, `flex:${x.seconds}`)).join('');
    return `<span>${esc(label)}</span><div><div class="stack" style="width:${(sum / maxTime) * 100}%">${parts}</div></div><em title="${L.players(xs.length)}">${sum ? dur(sum) : '–'}</em>`;
  };
  // ce qui manque pour l'âge suivant : une carte par âge, une barre par condition (foncée : la seule qui manquait), 4 visibles
  const condRow = (k: { key: string; players: number; alone: number }, total: number) =>
    `<span>${condName(k.key, lang)}</span><div class="bar" title="${P.barTitle(pct(k.players, total))}"><i class="d" style="width:${w(k.alone, total)}"></i><i class="l" style="width:${w(k.players - k.alone, total)}"></i></div><em>${n(k.players)}${k.alone ? ` <small>${P.alone(n(k.alone))}</small>` : ''}</em>`;
  const blocked = r.blocked.filter((b) => b.age + 1 < r.ages.length).map((b) => `<div class="c"><h3>${P.blockedTitle(ageAt(b.age), ageAt(b.age + 1), b.players)}</h3>
${b.keys.length ? `<div class="hbars">${b.keys.slice(0, 4).map((k) => condRow(k, b.players)).join('')}</div>${b.keys.length > 4 ? `<details><summary>${P.otherConds(b.keys.length - 4)}</summary><div class="hbars">${b.keys.slice(4).map((k) => condRow(k, b.players)).join('')}</div></details>` : ''}` : `<div>${P.nothingMissing}</div>`}</div>`).join('');

  // ---- joueurs
  const PL = L.list;
  const list = r.list, pages = Math.max(1, Math.ceil(r.players.total / PAGE));
  // le choix de la source : l'entonnoir, le tutoriel et ce qui manque ne comptent qu'elle (des liens, la page n'a pas de script)
  const srcs = ['', ...new Set(['itch', 'site', ...r.sources.map((x) => x.source).filter(Boolean)])];
  const filter = `<div class="filter"><span class="k">${S.source}</span>${srcs.map((x) => `<a href="/bo${x ? `?source=${encodeURIComponent(x)}` : ''}"${x === r.source ? ' class="on"' : ''}>${x ? src(x) : S.all}</a>`).join('')}<span class="k">${S.sourceNote}</span></div>`;

  const top = `<header class="top"><div><strong>${L.topTitle}</strong>
<nav><a href="#audience">${L.nav.audience}</a><a href="#debut">${L.nav.start}</a><a href="#progression">${L.nav.progress}</a><a href="#joueurs">${L.nav.players}</a></nav>
<span class="meta">${reader ? `<b>${L.readOnly}</b> · ` : ''}${L.gameVersion} <b>${VERSION}</b> ${L.beta} · ${L.todayParis(dayLabel(r.today))} · ${langSwitch(lang, here)} · <form class="inline" method="post" action="/bo/sortie"><button class="link">${L.logout}</button></form></span></div></header>`;
  const K = L.kpi, TH = PL.head;
  return page(lang, L.reportTitle, `${focusPanel}${dayPanel}
<section><div class="kpis">
<div class="c"><b>${n(r.players.today)}</b><span class="k">${K.today}</span></div>
<div class="c"><b>${n(r.players.week)}</b><span class="k">${K.week}</span></div>
<div class="c"><b>${n(r.players.total)}</b><span class="k">${K.total}</span></div>
<div class="c"><b>${n(r.sessions.today)} <small>/ ${n(r.sessions.total)}</small></b><span class="k">${K.games}</span></div>
<div class="c"><b>${dur(t.perPlayer.median)}</b><span class="k">${K.median}</span></div>
<div class="c"><b>${n(r.players.idle)}</b><span class="k">${K.idle}</span></div></div>
<p class="note">${K.note}</p></section>

<section id="audience"><div class="h2"><h2>${L.nav.audience}</h2></div>
<div class="cols wide"><div class="c"><h3>${A.perDay}</h3>${daysChart}</div>
<div class="stackv"><div class="c"><h3>${A.whereFrom}</h3>${sources}<div class="k">${A.whereNote}</div></div>
<div class="c flat"><table><thead><tr><th style="width:40%">${A.playTime}</th><th class="r">${A.mean}</th><th class="r">${A.median}</th></tr></thead><tbody>
<tr><td>${A.perPlayer}</td><td class="r">${dur(t.perPlayer.mean)}</td><td class="r">${dur(t.perPlayer.median)}</td></tr>
<tr><td>${A.perGame}</td><td class="r">${dur(t.perSession.mean)}</td><td class="r">${dur(t.perSession.median)}</td></tr>
<tr><td>${A.inTotal}</td><td class="r">${dur(t.total)}</td><td></td></tr></tbody></table></div></div></div>
<div class="c"><h3>${A.itchTitle} <span class="k">${A.itchSub}</span></h3>${itchChart}<div class="k">${A.itchNote}</div></div>
<div class="c"><h3>${A.whichPeople} <span class="k">${A.whichPeopleNote}</span></h3>${peoples}<div class="k">${A.peopleBoth}</div></div>
<div class="c"><h3>${A.whichCountry} <span class="k">${A.whichCountryNote}</span></h3>${countries}<div class="k">${A.countryNote}</div></div>
<div class="c"><h3>${A.smooth} <span class="k">${A.smoothNote}</span></h3>${smooth}<div class="k">${A.smoothEnd}</div></div>
<div class="c"><h3>${A.chipTitle} <span class="k">${A.chipNote}</span></h3>${chips}<div class="k">${A.chipEnd}</div></div>
<div class="c"><h3>${A.errorTitle} <span class="k">${A.chipNote}</span></h3>${errors}<div class="k">${A.errorEnd}</div></div>
<div class="c"><h3>${A.stay} <span class="k">${A.stayNote(n(r.players.idle))}</span></h3>${bands}</div>
<p class="note">${A.timeNote}</p></section>

<section id="debut"><div class="h2"><h2>${S.title}</h2>${filter}</div>
<div class="cols"><div class="c"><h3>${S.funnelTitle}</h3>${funnel}<div class="k">${S.funnelNote} ${S.funnelOff(n(fu.off))}${srcNote}</div></div>
<div class="c"><h3>${S.tutoTitle}</h3>${tutoChart}<div class="k">${S.tutoNote}</div></div></div>
<div class="c"><h3>${S.passOrFollow}</h3>${passOrFollow}
<div class="k">${S.passNote2}${srcNote}</div>
<div class="k">${S.guidedNote(n(r.guided.sessions), n(r.guided.players), dur(r.guided.seconds))}</div></div></section>

<section id="progression"><div class="h2"><h2>${L.nav.progress}</h2><span class="k">${P.keyNote}</span></div>
<div class="cols"><div class="c"><h3>${P.highest}</h3><div class="units">${r.ages.map((a, i) => unitRow(L.ages[i] ?? a.name, i)).join('')}${unitRow(L.sandboxOnly, -1)}</div>
<div class="k">${P.highestNote}</div></div>
<div class="c"><h3>${P.timeInAge}</h3><div class="units" style="grid-template-columns:116px minmax(0,1fr) 64px">${r.ages.map((a, i) => timeRow(L.ages[i] ?? a.name, byAge[i])).join('')}</div>
<div class="k">${P.timeNote}</div></div></div>
<h3 style="font-size:16px;margin-top:6px">${P.missingTitle}</h3>
${blocked ? `<div class="blocked">${blocked}</div>` : `<div class="c">${P.noneYet}</div>`}
<div class="legend"><span><i class="sw" style="background:var(--bar-d)"></i>${P.legendAlone}</span><span><i class="sw" style="background:var(--bar-l)"></i>${P.legendWith}</span></div>
<p class="note">${P.note}${srcNote}</p></section>

<section id="joueurs"><div class="h2"><h2>${PL.title}</h2><span class="k">${PL.pageNote(r.page + 1, pages)}</span></div>
<div class="c flat scroll"><table><thead><tr><th>${TH.player}</th><th>${TH.source}</th><th>${TH.isle}</th><th>${TH.lastVisit}</th><th class="r">${TH.time}</th><th class="r">${TH.games}</th><th>${TH.back}</th><th>${TH.maxAge}</th><th>${TH.people}</th><th>${TH.country}</th><th>${TH.firstVisit}</th><th>${TH.lang}</th><th>${TH.version}</th></tr></thead><tbody>
${list.map((p) => `<tr><td>${playerCell(p.id)}</td><td>${src(p.source)}</td><td>${isle(p.isle)}</td><td>${at(p.last_at)}</td><td class="r">${dur(p.seconds)}</td><td class="r">${p.sessions}</td><td>${p.play_days > 1 ? PL.back(n(p.play_days)) : PL.notBack}</td><td>${ageName(p.max_age)}</td><td>${peopleOf(p)}</td><td>${country(p.country)}</td><td class="s">${at(p.first_at)}</td><td class="s">${esc(p.lang)}</td><td class="s">${esc(p.version)}</td></tr>`).join('')}
</tbody></table></div>
<p class="note">${PL.backNote}</p>
<div class="pages">${r.page > 0 ? `<a href="/bo?page=${r.page - 1}">${PL.prev}</a>` : ''}${r.page + 1 < pages ? `<a href="/bo?page=${r.page + 1}">${PL.next}</a>` : ''}</div></section>`, '', top);
}
