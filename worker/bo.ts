/**
 * Mesure d'audience : les pages HTML du back-office `/bo` (connexion et rapport), en français, sans script.
 * Voir docs/mesure-audience.md
 */
import { duration, NAME_MAX, PAGE, type PlayerRow, type Report, type SessionRow } from './stats';
import { TUTO_STEPS } from './ping';
import { VERSION } from '../src/version';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (x: number) => Math.round(x).toLocaleString('fr-FR');
// (un seul formateur, réutilisé : en créer un par ligne coûtait cher en temps de calcul)
const WHEN = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const when = (sec: number) => WHEN.format(new Date(sec * 1000));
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
`;

// (`top` : une barre au-dessus de la page, hors de la colonne centrale)
const page = (title: string, body: string, head = '', top = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">${head}<title>${title}</title><style>${STYLE}</style></head><body>${top}<main>${body}</main></body></html>`;

/** Pourquoi la page de connexion revient : rien, trop d'essais, `state` faux ou échu, connexion annulée, compte refusé, GitHub en panne */
export type LoginNote = '' | 'lent' | 'expire' | 'annule' | 'refuse' | 'github';
const NOTES: Record<LoginNote, string> = {
  '': '',
  lent: 'Trop d’essais. Réessayez dans une minute.',
  expire: 'La connexion a expiré ou n’a pas été lancée depuis cette page. Recommencez.',
  annule: 'Connexion annulée sur GitHub.',
  refuse: 'Ce compte GitHub n’a pas accès au back-office.',
  github: 'GitHub ne répond pas comme prévu. Réessayez dans un moment.',
};

/** La page de connexion : un bouton vers GitHub (un lien, pas un formulaire : la CSP limite les formulaires au site) */
export function loginPage(note: LoginNote = ''): string {
  return page('Ceionia : back-office', `<h1>Ceionia : back-office</h1>
<p class="sub">La mesure d'audience du jeu. Connectez-vous avec un compte GitHub autorisé pour voir les chiffres.</p>
${note ? `<p class="err">${NOTES[note]}</p>` : ''}
<p><a class="btn" href="/bo/login">Se connecter avec GitHub</a></p>`);
}

/** Connexion réussie : la page renvoie elle-même vers /bo. (Une redirection directe venue de github.com serait vue comme
 * une navigation d'un autre site, et le navigateur n'enverrait pas le cookie `SameSite=Strict` tout juste posé) */
export function connectedPage(): string {
  return page('Ceionia : back-office', `<h1>Ceionia : back-office</h1><p class="sub">Connecté. <a href="/bo">Voir les chiffres</a></p>`,
    '<meta http-equiv="refresh" content="0;url=/bo">');
}

/** La page sans base : le Worker tourne, la base D1 n'est pas encore branchée (voir docs/mesure-audience.md) */
export function noDbPage(): string {
  return page('Ceionia : back-office', `<h1>Ceionia : back-office</h1><p class="sub">La base D1 n’est pas encore branchée : les signaux sont ignorés. Voir la mise en service dans docs/mesure-audience.md.</p>`);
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

// les noms des joueurs : un animal et un adjectif (qui ne change pas au féminin), tirés de l'identifiant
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

// (un seul formateur des noms de pays, comme pour les dates)
let REGIONS: Intl.DisplayNames | null = null;
try { REGIONS = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch { REGIONS = null; }
/** Le pays mis en avant dans le back-office : l'Indonésie (le public de l'ambassadrice) */
export const HI_COUNTRY = 'ID';
/** Un pays lisible : « Indonésie », « France » ; le code seul si le nom manque ; « – » : inconnu */
export function countryName(code: string | null): string {
  if (!code) return '–';
  let name = '';
  try { name = REGIONS?.of(code) ?? ''; } catch { name = ''; }
  return esc(name && name !== code ? name : code);
}

/** Une source lisible : « itch.io », « Site », « Site, venu de youtube.com », « – » (inconnue) */
export function sourceLabel(src: string | null): string {
  if (!src) return '–';
  if (src === 'itch') return 'itch.io';
  if (src === 'site') return 'Site';
  return src.startsWith('site:') ? `Site, venu de ${esc(src.slice(5))}` : esc(src);
}

/** Le nom de chaque étape du tutoriel (`TUTO_STEPS`), pour le back-office */
export const TUTO_NAMES: Record<(typeof TUTO_STEPS)[number], string> = {
  welcome: 'Bienvenue', camera: 'Regarder autour', fire: 'Feu de camp', habitat: 'Maison et puits', food: 'La production',
  road: 'La route', time: 'Le temps', ages: 'Les âges', gear: 'L’équipement', expeditions: 'Les expéditions',
};
const stepName = (id: string) => {
  const i = (TUTO_STEPS as readonly string[]).indexOf(id);
  return i >= 0 ? `${i + 1}. ${TUTO_NAMES[TUTO_STEPS[i]]}` : esc(id);
};

/** L'état du tutoriel d'une partie, lisible : « 4. Maison et puits », « fini », « passé à 5. La production », « désactivé », « – » */
export function tutoLabel(u: string | null): string {
  if (!u) return '–';
  if (u === 'done') return 'fini';
  if (u === 'off') return 'désactivé';
  return u.startsWith('skip:') ? `passé à ${stepName(u.slice(5))}` : stepName(u);
}

/**
 * Le nom d'une condition d'âge (clé de `ageKey`, src/sim/sim.ts) pour le back-office. Les bâtiments et les expéditions
 * demandés par `AGES` et `mandatoriesFor` ; une clé inconnue s'affiche telle quelle
 */
export const COND_NAMES: Record<string, string> = {
  pop: 'Habitants', ore: 'Minerai', brick: 'Briques', gold: 'Or (archipel)', choice: 'Le grand choix', conflict: 'Le conflit des deux îles',
  rail: 'Chemin de fer : une ligne', railLinked: 'Chemin de fer : deux gares reliées',
  house: 'Huttes, maisons', farm: 'Ferme', well: 'Puits', workshop: 'Atelier', temple: 'Lieu de culte', gather: 'Lieu de rassemblement',
  mill: 'Moulin', quarry: 'Carrière', landmark: 'Monument', health: 'Lieu de soins', school: 'École', brickworks: 'Briqueterie',
  lab: 'Laboratoire', refinery: 'Raffinerie', oilwell: 'Puits de pétrole', airport: 'Aéroport', racetrack: 'Circuit automobile', powerplant: 'Centrale électrique',
  'exp:herd': 'Expédition « Apprivoiser des bêtes »', 'exp:mammoth': 'Expédition « Chasser le mammouth »', 'exp:seeds': 'Expédition « Le blé des collines »',
  'exp:kraken': 'Expédition « Chasser le kraken »', 'exp:mine': 'Expédition « Le filon de la montagne »', 'exp:dragon': 'Expédition « Chasser le dragon »',
  'exp:caravel': 'Expédition « La caravelle »', 'exp:railway': 'Expédition « Le tracé du chemin de fer »', 'exp:motorcar': 'Expédition « La course automobile »',
  'exp:oil': 'Expédition « L’or noir »', 'exp:summit': 'Expédition « Expédition au sommet »',
};
export const condName = (key: string) => COND_NAMES[key] ?? esc(key);

/** Le nom court des missions (`MISSIONS` de src/sim/missions.ts) ; une mission inconnue (îles de l'archipel…) garde son `id` */
export const MISSION_NAMES: Record<string, string> = {
  herd: 'Apprivoiser des bêtes', berries: 'La grande cueillette', flint: 'La chasse au silex', honey: 'Le miel sauvage', mammoth: 'Chasser le mammouth',
  seeds: 'Le blé des collines', horses: 'Les chevaux sauvages', fishing: 'Les grands bancs', springs: 'Les sources chaudes', pugilat: 'L’école du pugilat',
  kraken: 'Chasser le kraken', portal: 'Le portail de l’autre rive', megalodon: 'Chasser le mégalodon', obsidian: 'La pierre noire du volcan',
  mine: 'Le filon de la montagne', wolf: 'Le loup des bois', fair: 'Les jongleurs du carrefour', brewer: 'Le maître brasseur', dragon: 'Chasser le dragon',
  stag: 'La chasse au cerf blanc', caravel: 'La caravelle', spice: 'La route des épices', envoys: 'Les émissaires', truce: 'L’ambassade de la paix',
  gamesBid: 'La candidature des Jeux', allywar: 'Envoyer des éclaireurs', ascent: 'Monter au cratère', railway: 'Le tracé du chemin de fer',
  coal: 'Prospection de charbon', motorcar: 'La course automobile', flight: 'Le premier envol', oil: 'L’or noir', galleon: 'Le galion englouti',
  eruption: 'Le village sous le volcan', summit: 'Expédition au sommet', reef: 'Le récif', stars: 'La pluie d’étoiles', games: 'Organiser les JO',
  trawl: 'La pêche en haute mer', seafarm: 'Les îles flottantes', rocket: 'Premier vol de fusée', moon: 'Un homme sur la Lune', colony: 'Coloniser une autre planète',
};
export const missionName = (id: string) => MISSION_NAMES[id] ?? esc(id);

/** Les expéditions d'une partie (colonne `expeditions`) : { id: [lancées, réussies, ratées, perdues] } ; vide si illisible ou absent */
export function readExpeditions(json: string | null): Record<string, number[]> {
  if (!json) return {};
  try {
    const o = JSON.parse(json);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch { return {}; }
}
/** « 2 lancées, 1 ratée, 1 en route » : le sort des expéditions d'une mission, les cases vides omises */
export function triesLabel(t: number[]): string {
  const [sent = 0, ok = 0, fail = 0, lost = 0] = t.map((v) => Math.floor(Number(v)) || 0), away = sent - ok - fail - lost;
  const part = (k: number, one: string, many: string) => (k > 0 ? `${k} ${k > 1 ? many : one}` : '');
  return [part(sent, 'lancée', 'lancées'), part(ok, 'réussie', 'réussies'), part(fail, 'ratée', 'ratées'), part(lost, 'perdue', 'perdues'), part(away, 'en route', 'en route')]
    .filter(Boolean).join(', ') || 'jamais lancée';
}
/**
 * Le village d'une partie : habitants et bâtiments, au lancement puis au dernier signal (« 12 → 31 habitants »), et ses
 * réserves ; « – » avant la version 0.0.16, qui ne les envoyait pas
 */
export function villageLabel(x: Pick<SessionRow, 'pop' | 'buildings' | 'wood' | 'stone' | 'pop_start' | 'buildings_start'>): string {
  if (x.pop === null && x.buildings === null) return '–';
  const grow = (a: number | null, b: number | null, what: string) => (b === null ? '' : `${a !== null && a !== b ? `${n(a)} → ` : ''}${n(b)} ${what}`);
  const stock = [x.wood !== null ? `bois ${n(x.wood)}` : '', x.stone !== null ? `pierre ${n(x.stone)}` : ''].filter(Boolean).join(' · ');
  return [grow(x.pop_start, x.pop, 'habitants'), grow(x.buildings_start, x.buildings, 'bâtiments')].filter(Boolean).join('<br>') + (stock ? `<br><small>${stock}</small>` : '');
}

/**
 * La page du rapport : la fiche du joueur ou du jour choisi, un résumé, puis quatre parties (audience, début de partie,
 * progression, joueurs). `reader` : un compte en lecture seule (`BO_READER_IDS`), sans formulaire pour renommer ; ses noms
 * donnés sont déjà retirés de `r.names` par le Worker
 */
export function reportPage(r: Report, reader = false): string {
  const t = r.time;
  const rank = new Map(r.reached.map((x, i) => [x.player, i]));
  // le nom d'un joueur : celui donné depuis le back-office, sinon son surnom tiré de l'identifiant
  const name = (id: string) => r.names[id] ?? playerName(id);
  const color = (id: string) => playerColor(rank.get(id) ?? hash(id, 0) % 997);
  const who = (id: string) => `${name(id)} (${id.slice(0, 8)})`;
  // (le nom de l'île, tapé par le joueur : toujours échappé ; « – » avant la version 0.0.3, qui ne l'envoyait pas)
  const isle = (n: string | null) => (n ? esc(n) : '–');
  // un clic sur un joueur le choisit (un lien, la page n'a pas de script) ; les autres pâlissent
  const focusId = r.focus?.player.id;
  // (un jour choisi : ses joueurs restent vifs, les autres pâlissent)
  const dayIds = r.day && !r.focus ? new Set(r.day.players.map((x) => x.player)) : null;
  const lit = (id: string) => (focusId ? id === focusId : dayIds ? dayIds.has(id) : true);
  const href = (id: string) => `/bo?joueur=${encodeURIComponent(id)}`;
  const seg = (id: string, title: string, size: string) =>
    `<a href="${href(id)}" title="${esc(title)}"${lit(id) ? '' : ' class="dim"'} style="${size};background:${color(id)}"></a>`;
  const playerCell = (id: string) => `<a class="who" href="${href(id)}"><i class="dot" style="background:${color(id)}"></i>${esc(name(id))}</a> <code class="id">${esc(id.slice(0, 8))}</code>`;
  const ageName = (a: number) => (a < 0 ? 'bac à sable' : esc(r.ages[a]?.name ?? String(a)));
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '–');
  const w = (a: number, b: number) => `${b ? Math.min(100, (a / b) * 100) : 0}%`;
  const srcNote = r.source ? ` Source : ${sourceLabel(r.source)}.` : '';

  // ---- la fiche du jour choisi
  const d = r.day;
  const dayPanel = !d ? '' : `<section class="c focus"><div class="head"><h2>Le ${dayLabel(d.day)} : ${d.players.length} joueur(s), ${duration(d.players.reduce((s, x) => s + x.seconds, 0))} de jeu</h2></div>
${d.players.length ? `<div class="scroll"><table><thead><tr><th>Joueur</th><th>Île</th><th class="r">Temps ce jour-là</th></tr></thead><tbody>
${d.players.map((x) => `<tr><td>${playerCell(x.player)}</td><td>${isle(x.isle)}</td><td class="r">${duration(x.seconds)}</td></tr>`).join('')}
</tbody></table></div>` : '<div>Personne ce jour-là.</div>'}
<p class="note">${r.focus ? '' : 'Ces joueurs restent vifs dans les graphiques, les autres pâlissent. '}Un clic sur un nom montre sa fiche. <a href="/bo">Tout voir</a></p></section>`;

  // ---- la fiche du joueur choisi : qui il est, son temps par âge, puis une carte par partie
  const f = r.focus;
  const mine = f ? r.ageTime.filter((x) => x.player === f.player.id) : [];
  // (les conditions qui manquaient à la partie, à son dernier signal ; une expédition qui manque dit si elle est jamais
  // partie ou ce qu'il en est advenu, depuis la version 0.0.16 qui envoie le village et les expéditions)
  const missing = (x: SessionRow) => {
    if (!x.cond_missing) return '';
    const exps = readExpeditions(x.expeditions), known = x.pop !== null || x.expeditions !== null;
    const label = (k: string) => (known && k.startsWith('exp:') ? `${condName(k)} (${triesLabel(exps[k.slice(4)] ?? [])})` : condName(k));
    try { const ks = JSON.parse(x.cond_missing) as string[]; return ks.length ? `<div class="k">Manque :</div><div>${ks.map((k) => `<span class="chip">${label(k)}</span>`).join('')}</div>` : ''; } catch { return ''; }
  };
  // (les expéditions de la partie : une ligne par mission lancée)
  const expList = (x: SessionRow) => {
    const es = Object.entries(readExpeditions(x.expeditions));
    if (!es.length) return x.pop !== null ? 'aucune' : '–';
    return es.map(([id, t]) => `${missionName(id)} : ${triesLabel(Array.isArray(t) ? t : [])}`).join('<br>');
  };
  const launch = (x: SessionRow) => (x.launch === 'new' ? 'nouvelle partie' : x.launch === 'continue' ? 'sauvegarde reprise' : 'lancement inconnu');
  const game = (x: SessionRow) => `<article class="game"><div><strong>Lancée le ${when(x.started_at)}</strong><span><b>${duration(x.seconds)}</b> · ${ageName(x.start_age)}${x.max_age > x.start_age ? ' → ' + ageName(x.max_age) : ''}</span>
<span class="k">${esc(x.mode)} · ${esc(x.difficulty)} · ${launch(x)}</span>${x.guided ? '<span class="chip hi">partie guidée</span>' : ''}${x.civ === 'polynesiens' ? '<span class="chip hi">Mahina</span>' : ''}
<span class="meta">${isle(x.isle)} · ${sourceLabel(x.source)}${x.country ? ` · ${countryName(x.country)}` : ''} · ${esc(x.version)} · dernier signal ${when(x.last_at)}</span></div>
<div><div><div class="lbl">Tutoriel et conditions</div><div>Tutoriel : ${tutoLabel(x.tuto)}</div><div>${x.cond_total ? `<b>${x.cond_met} / ${x.cond_total}</b> conditions de l'âge suivant` : 'Conditions : –'}</div>${missing(x)}</div>
<div><div class="lbl">Village</div><div>${villageLabel(x)}</div></div>
<div><div class="lbl">Expéditions</div><div>${expList(x)}</div></div></div></article>`;
  const mineSum = mine.reduce((s, x) => s + x.seconds, 0);
  const shades = ['var(--bar-d)', 'var(--bar)', 'var(--bar-l)', 'var(--hi)', 'var(--hi-l)', 'var(--gray)'];
  const focusPanel = !f ? '' : `<section class="c focus"><div class="head"><i class="dot" style="background:${color(f.player.id)};width:16px;height:16px"></i><h2>${esc(name(f.player.id))}</h2><code class="id">${esc(f.player.id.slice(0, 8))}</code>
${reader ? '' : `<form class="rename" method="post" action="/bo/nom"><input type="hidden" name="joueur" value="${esc(f.player.id)}"><input name="nom" maxlength="${NAME_MAX}" value="${esc(r.names[f.player.id] ?? '')}" placeholder="${esc(playerName(f.player.id))}" aria-label="Nom du joueur"><button>Renommer</button><span class="id">Vide : son surnom, ${esc(playerName(f.player.id))}.</span></form>`}</div>
<dl class="facts"><div><dt>Temps de jeu</dt><dd><b>${duration(f.player.seconds)}</b> en ${f.player.sessions} partie(s)</dd></div><div><dt>Jusqu'à</dt><dd><b>${ageName(f.player.max_age)}</b></dd></div>
<div><dt>Venu le</dt><dd>${when(f.player.first_at)}</dd></div><div><dt>Dernière visite</dt><dd>${when(f.player.last_at)}</dd></div><div><dt>Île</dt><dd>${isle(f.player.isle)}</dd></div>
<div><dt>Source</dt><dd>${sourceLabel(f.player.source)}</dd></div><div><dt>Pays</dt><dd>${countryName(f.player.country)}</dd></div><div><dt>Langue</dt><dd>${esc(f.player.lang)}</dd></div><div><dt>Version</dt><dd>${esc(f.player.version)}</dd></div></dl>
<div><div class="lbl">Temps par âge</div>${mine.length ? `<div class="seg thin" style="margin-top:4px">${mine.map((x) => `<span title="${ageName(x.age)} : ${duration(x.seconds)}" style="flex:${x.seconds};background:${shades[x.age] ?? 'var(--gray)'}"></span>`).join('')}</div>
<div class="legend" style="margin-top:4px">${mine.map((x) => `<span><i class="sw" style="background:${shades[x.age] ?? 'var(--gray)'}"></i>${ageName(x.age)} ${duration(x.seconds)} (${pct(x.seconds, mineSum)})</span>`).join('')}</div>` : '<div>Pas de temps compté hors bac à sable.</div>'}</div>
<h3>Ses parties <span class="k">de la plus récente à la plus ancienne</span></h3>
${f.sessions.map(game).join('') || '<div>Aucune partie gardée.</div>'}
<p class="note">Ce joueur est mis en avant dans les graphiques, les autres pâlissent. <a href="/bo">Tout voir</a></p></section>`;

  // ---- audience : joueurs par jour (et leur moyenne sur 7 jours), sources, temps de jeu, tranches de temps
  const maxDay = Math.max(1, ...r.days.map((x) => x.players));
  const avg = r.days.map((_, i) => { const xs = r.days.slice(Math.max(0, i - 6), i + 1); return xs.reduce((s, x) => s + x.players, 0) / xs.length; });
  const step = 300 / r.days.length;
  const avgLine = avg.map((v, i) => `${((i + 0.5) * step).toFixed(1)},${(100 - (v / maxDay) * 100).toFixed(1)}`).join(' ');
  const daysChart = `<div class="chart" style="height:150px"><div class="yax"><span>${maxDay}</span><span>${maxDay % 2 ? '' : maxDay / 2}</span><span>0</span></div>
<div class="plot"><div class="mid"></div><div class="days">${r.days.map((x, i) => `<a href="/bo?jour=${x.day}"${r.day?.day === x.day ? ' class="on"' : ''} title="${dayLabel(x.day)} : ${x.players} joueur(s), ${duration(x.seconds)}, moyenne sur 7 jours ${avg[i].toFixed(1).replace('.', ',')}">${x.players ? x.players : ''}<i style="height:${(x.players / maxDay) * 100}%"></i></a>`).join('')}</div>
<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${avgLine}" fill="none" stroke="var(--hi)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div></div>
<div class="axis">${r.days.map((x, i) => `<span>${i % 5 === 4 || i === r.days.length - 1 ? dayLabel(x.day) : ''}</span>`).join('')}</div>
<div class="legend"><span><i class="sw" style="background:var(--bar-l)"></i>joueurs du jour</span><span><i class="ln"></i>moyenne sur 7 jours</span><span>Un clic sur un jour : ses joueurs.</span></div>`;
  // (une couleur par sorte de source : itch.io, le site, un autre site d'où ils sont venus, inconnue)
  const srcColor = (s: string) => (s === 'itch' ? 'var(--bar)' : s === 'site' ? 'var(--hi)' : s ? 'var(--hi-l)' : 'var(--gray)');
  const srcTotal = r.sources.reduce((s, x) => s + x.players, 0);
  const sources = !r.sources.length ? '<div>Personne encore.</div>' : `<div class="seg">${r.sources.map((x) => `<span title="${x.source ? sourceLabel(x.source) : 'Inconnue'} : ${x.players}" style="flex:${x.players};background:${srcColor(x.source)}${x.source ? '' : ';color:var(--ink)'}">${x.players / srcTotal >= 0.12 ? pct(x.players, srcTotal) : ''}</span>`).join('')}</div>
<div class="lines">${r.sources.map((x) => `<span><i class="sw" style="background:${srcColor(x.source)}"></i>${x.source ? sourceLabel(x.source) : 'Inconnue'} · <b>${n(x.players)}</b> joueur(s) · ${duration(x.seconds)} de jeu</span>`).join('')}</div>`;
  // (le peuple joué depuis la 0.1.0 : une barre partagée, puis une ligne par peuple)
  const PEOPLE_NAMES: Record<string, string> = { europe: 'Ceioniens (Europe)', polynesiens: 'Mahina (Polynésie)' };
  const peopleName = (c: string) => PEOPLE_NAMES[c] ?? esc(c);
  const civColor = (c: string) => (c === 'polynesiens' ? 'var(--hi)' : c === 'europe' ? 'var(--bar)' : 'var(--hi-l)');
  const civTotal = r.civs.reduce((s, x) => s + x.sessions, 0);
  const peoples = !r.civs.length ? '<div>Aucune partie depuis la 0.1.0.</div>' : `<div class="seg">${r.civs.map((x) => `<span title="${peopleName(x.civ)} : ${x.sessions} partie(s)" style="flex:${x.sessions};background:${civColor(x.civ)}">${x.sessions / civTotal >= 0.12 ? pct(x.sessions, civTotal) : ''}</span>`).join('')}</div>
<div class="lines">${r.civs.map((x) => `<span><i class="sw" style="background:${civColor(x.civ)}"></i>${peopleName(x.civ)} · <b>${n(x.sessions)}</b> partie(s) · ${n(x.players)} joueur(s) · ${duration(x.seconds)} de jeu</span>`).join('')}</div>`;
  const peopleOf = (p: PlayerRow) => (!p.mahina ? 'Ceioniens' : p.mahina >= p.sessions ? 'Mahina' : 'les deux');
  // (les pays : l'Indonésie en tête de carte, puis un tableau, les dix premiers visibles et les autres repliés)
  const co = r.countries, hiC = co.find((x) => x.country === HI_COUNTRY);
  const maxC = Math.max(1, ...co.map((x) => x.players));
  const cRow = (x: Report['countries'][number]) => `<tr${x.country === HI_COUNTRY ? ' class="hi"' : ''}><td>${x.country ? countryName(x.country) : 'Inconnu'}</td><td style="width:28%"><i class="cbar" style="width:${w(x.players, maxC)}"></i></td>
<td class="r">${n(x.players)}</td><td class="r">${n(x.sessions)}</td><td class="r">${n(x.visitors)}</td><td class="r">${duration(x.seconds)}</td></tr>`;
  const cHead = '<thead><tr><th>Pays</th><th></th><th class="r">Joueurs</th><th class="r">Parties</th><th class="r">Ont ouvert la page</th><th class="r">Temps de jeu</th></tr></thead>';
  const countries = `<div class="lead">${countryName(HI_COUNTRY)} : <b>${n(hiC?.players ?? 0)}</b> joueur(s) · ${n(hiC?.sessions ?? 0)} partie(s) · ${n(hiC?.visitors ?? 0)} ont ouvert la page · ${duration(hiC?.seconds ?? 0)} de jeu</div>
${co.length ? `<div class="scroll"><table>${cHead}<tbody>${co.slice(0, 10).map(cRow).join('')}</tbody></table></div>${co.length > 10 ? `<details><summary>${co.length - 10} autre(s) pays</summary><div class="scroll"><table>${cHead}<tbody>${co.slice(10).map(cRow).join('')}</tbody></table></div></details>` : ''}` : '<div>Personne encore.</div>'}`;
  const BAND_NAMES = ['moins de 5 min', '5 à 15 min', '15 à 30 min', '30 min à 1 h', '1 h et plus'];
  const maxBand = Math.max(1, ...r.bands);
  const bands = `<div class="vbars" style="height:110px">${r.bands.map((v) => `<div>${n(v)}<i style="height:${(v / maxBand) * 82}%"></i></div>`).join('')}</div>
<div class="vlbl">${BAND_NAMES.map((x) => `<span>${x}</span>`).join('')}</div>`;

  // ---- début de partie : l'entonnoir en colonnes, le tutoriel étape par étape, passer ou suivre
  const fu = r.funnel;
  const marches: [string, number][] = [['Pages ouvertes', fu.visits], ['Parties lancées', fu.played], ['Tutoriel fini', fu.done], ['Antiquité', fu.antiquity], ['Médiéval', fu.medieval]];
  // (ce qu'on perd depuis la marche d'avant ; plus de joueurs qu'elle, par exemple l'Antiquité sans finir le tutoriel : en gris)
  const loss = (v: number, prev: number) => (v <= prev ? `<b>−${Math.round((1 - v / prev) * 100)} %</b>` : `<b style="color:var(--soft)">+${Math.round((v / prev - 1) * 100)} %</b>`);
  const funnel = `<div class="vbars" style="height:150px">${marches.map(([, v], i) => `<div title="${i ? `${pct(v, marches[i - 1][1])} de la marche d’avant` : ''}">${n(v)}${i ? ` <small>${pct(v, fu.visits)}</small>` : ''}<i style="height:${(v / Math.max(1, fu.visits)) * 80}%"></i></div>`).join('')}</div>
<div class="vlbl">${marches.map(([label, v], i) => `<span>${label}${i && marches[i - 1][1] ? loss(v, marches[i - 1][1]) : ''}</span>`).join('')}</div>`;
  const tu = r.tuto, tmax = Math.max(1, fu.played, ...fu.steps), maxSkip = Math.max(1, ...tu.skipAt.map((x) => x.players));
  const ts = 300 / TUTO_STEPS.length;
  const tutoLine = fu.steps.map((v, i) => `${((i + 0.5) * ts).toFixed(1)},${(100 - (v / tmax) * 100).toFixed(1)}`).join(' ');
  const tutoChart = `<div class="chart" style="height:100px;margin-left:96px"><div class="yax" style="margin-left:-20px"><span>${tmax}</span><span></span><span>0</span></div>
<div class="plot"><div class="mid"></div><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${tutoLine}" fill="none" stroke="var(--bar)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div></div>
<div class="steps"><span>Étape</span>${TUTO_STEPS.map((id, i) => `<span title="${stepName(id)}"><b>${i + 1}</b></span>`).join('')}
<span>Encore là</span>${fu.steps.map((v, i) => `<span title="Tutoriel ${stepName(TUTO_STEPS[i])} : ${pct(v, fu.visits)} des pages ouvertes">${n(v)}</span>`).join('')}
<span>L'ont passé ici</span>${tu.skipAt.map((x) => `<span title="Passé à ${stepName(x.step)}"><i style="height:${(x.players / maxSkip) * 18}px"></i>${x.players ? n(x.players) : ''}</span>`).join('')}</div>
<div class="k">${TUTO_STEPS.map((id) => stepName(id)).join(' · ')}</div>`;
  const followed = tu.skip.players + tu.follow.players;
  const mean = (x: { players: number; seconds: number }) => (x.players ? x.seconds / x.players : 0);
  const maxMean = Math.max(1, mean(tu.skip), mean(tu.follow), mean(tu.off));
  const tutoKinds: [string, { players: number; seconds: number }, string][] = [['passé', tu.skip, 'var(--hi)'], ['suivi', tu.follow, 'var(--bar)'], ['désactivé', tu.off, 'var(--gray)']];
  const passOrFollow = `<div class="cols"><div style="display:flex;flex-direction:column;gap:6px">
<div class="seg thin">${tutoKinds.filter(([, x]) => x.players).map(([label, x, c]) => `<span title="${label} : ${x.players}" style="flex:${x.players};background:${c}${c === 'var(--gray)' ? ';color:var(--ink)' : ''}">${label} ${n(x.players)}</span>`).join('') || '<span style="flex:1;background:var(--gray);color:var(--ink)">personne encore</span>'}</div>
<div class="k">${pct(tu.skip.players, followed)} l'ont passé (« Passer le tutoriel ») au moins une fois. « Suivi » : jamais passé, fini ou non. ${n(tu.off.players)} l'avaient désactivé.</div></div>
<div class="hbars" style="grid-template-columns:170px minmax(0,1fr) 64px">${tutoKinds.map(([label, x, c]) => `<span>Temps moyen, ${label}</span><div class="bar"><i style="width:${w(mean(x), maxMean)};background:${c}"></i></div><em>${x.players ? duration(mean(x)) : '–'}</em>`).join('')}</div></div>`;

  // ---- progression : un carré par joueur à l'âge où il s'est arrêté, le temps passé dans chaque âge, ce qui manque
  const unitRow = (label: string, age: number) => {
    const ids = r.reached.filter((x) => (age < 0 ? x.age < 0 : Math.min(x.age, r.ages.length - 1) === age)).map((x) => x.player);
    return `<span>${esc(label)}</span><div class="sqs">${ids.map((id) => seg(id, who(id), '')).join('')}</div><em>${ids.length}</em>`;
  };
  const byAge = r.ages.map((_, i) => r.ageTime.filter((x) => x.age === i));
  const maxTime = Math.max(1, ...byAge.map((xs) => xs.reduce((s, x) => s + x.seconds, 0)));
  const timeRow = (label: string, xs: Report['ageTime']) => {
    const sum = xs.reduce((s, x) => s + x.seconds, 0);
    const parts = xs.map((x) => seg(x.player, `${who(x.player)} : ${duration(x.seconds)}`, `flex:${x.seconds}`)).join('');
    return `<span>${esc(label)}</span><div><div class="stack" style="width:${(sum / maxTime) * 100}%">${parts}</div></div><em title="${xs.length} joueur(s)">${sum ? duration(sum) : '–'}</em>`;
  };
  // ce qui manque pour l'âge suivant : une carte par âge, une barre par condition (foncée : la seule qui manquait), 4 visibles
  const condRow = (k: { key: string; players: number; alone: number }, total: number) =>
    `<span>${condName(k.key)}</span><div class="bar" title="${pct(k.players, total)} des joueurs de cet âge"><i class="d" style="width:${w(k.alone, total)}"></i><i class="l" style="width:${w(k.players - k.alone, total)}"></i></div><em>${n(k.players)}${k.alone ? ` <small>dont ${n(k.alone)} seule</small>` : ''}</em>`;
  const blocked = r.blocked.filter((b) => b.age + 1 < r.ages.length).map((b) => `<div class="c"><h3>${ageName(b.age)} → ${ageName(b.age + 1)} : ${n(b.players)} joueur(s)</h3>
${b.keys.length ? `<div class="hbars">${b.keys.slice(0, 4).map((k) => condRow(k, b.players)).join('')}</div>${b.keys.length > 4 ? `<details><summary>${b.keys.length - 4} autre(s) condition(s)</summary><div class="hbars">${b.keys.slice(4).map((k) => condRow(k, b.players)).join('')}</div></details>` : ''}` : '<div>Rien ne leur manque : tous pouvaient passer.</div>'}</div>`).join('');

  // ---- joueurs
  const list = r.list, pages = Math.max(1, Math.ceil(r.players.total / PAGE));
  // le choix de la source : l'entonnoir, le tutoriel et ce qui manque ne comptent qu'elle (des liens, la page n'a pas de script)
  const srcs = ['', ...new Set(['itch', 'site', ...r.sources.map((x) => x.source).filter(Boolean)])];
  const filter = `<div class="filter"><span class="k">Source :</span>${srcs.map((x) => `<a href="/bo${x ? `?source=${encodeURIComponent(x)}` : ''}"${x === r.source ? ' class="on"' : ''}>${x ? sourceLabel(x) : 'Toutes'}</a>`).join('')}<span class="k">(vaut pour le début de partie et ce qui manque)</span></div>`;

  const top = `<header class="top"><div><strong>Ceionia : audience</strong>
<nav><a href="#audience">Audience</a><a href="#debut">Début de partie</a><a href="#progression">Progression</a><a href="#joueurs">Joueurs</a></nav>
<span class="meta">${reader ? '<b>Lecture seule</b> · ' : ''}Version du jeu en ligne : <b>${VERSION}</b> (bêta) · aujourd'hui ${dayLabel(r.today)}, heure de Paris · <form class="inline" method="post" action="/bo/sortie"><button class="link">Se déconnecter</button></form></span></div></header>`;
  return page('Ceionia : audience', `${focusPanel}${dayPanel}
<section><div class="kpis">
<div class="c"><b>${n(r.players.today)}</b><span class="k">joueurs différents aujourd'hui</span></div>
<div class="c"><b>${n(r.players.week)}</b><span class="k">sur les 7 derniers jours</span></div>
<div class="c"><b>${n(r.players.total)}</b><span class="k">joueurs en tout</span></div>
<div class="c"><b>${n(r.sessions.today)} <small>/ ${n(r.sessions.total)}</small></b><span class="k">parties lancées aujourd'hui / en tout</span></div>
<div class="c"><b>${duration(t.perPlayer.median)}</b><span class="k">temps médian par joueur</span></div>
<div class="c"><b>${n(r.players.idle)}</b><span class="k">sans une minute de jeu</span></div></div>
<p class="note">Mesure anonyme, sans nom ni adresse IP enregistrée. « Sans une minute de jeu » : partis avant le premier signal de la minute, ou faux joueurs envoyés par un script. Une hausse soudaine trahit une rafale.</p></section>

<section id="audience"><div class="h2"><h2>Audience</h2></div>
<div class="cols wide"><div class="c"><h3>Joueurs par jour, sur 30 jours</h3>${daysChart}</div>
<div class="stackv"><div class="c"><h3>D'où jouent-ils ?</h3>${sources}<div class="k">itch.io : le jeu sur la page itch. Site : avec le site d'où ils viennent s'ils viennent d'un autre (YouTube, Reddit…). Inconnue : pas revenus depuis la 0.0.8.</div></div>
<div class="c flat"><table><thead><tr><th style="width:40%">Temps de jeu</th><th class="r">Moyen</th><th class="r">Médian</th></tr></thead><tbody>
<tr><td>par joueur</td><td class="r">${duration(t.perPlayer.mean)}</td><td class="r">${duration(t.perPlayer.median)}</td></tr>
<tr><td>par partie</td><td class="r">${duration(t.perSession.mean)}</td><td class="r">${duration(t.perSession.median)}</td></tr>
<tr><td>en tout</td><td class="r">${duration(t.total)}</td><td></td></tr></tbody></table></div></div></div>
<div class="c"><h3>Quel peuple ? <span class="k">parties lancées depuis la 0.1.0, où l'on choisit son peuple</span></h3>${peoples}<div class="k">Un joueur qui a joué les deux peuples compte dans chacun.</div></div>
<div class="c"><h3>Quel pays ? <span class="k">donné par Cloudflare, sans adresse IP, depuis la 0.1.2</span></h3>${countries}<div class="k">« Ont ouvert la page » : joueurs différents, y compris ceux partis pendant le chargement. Inconnu : pas revenus depuis, ou pays que Cloudflare ne connaît pas.</div></div>
<div class="c"><h3>Combien de temps ils restent <span class="k">joueurs par temps de jeu total, hors les ${n(r.players.idle)} sans une minute de jeu</span></h3>${bands}</div>
<p class="note">Le temps compte pendant une partie (pas au menu), onglet visible, avec un geste du joueur (souris, clavier) dans les 2 dernières minutes.</p></section>

<section id="debut"><div class="h2"><h2>Le début de partie</h2>${filter}</div>
<div class="cols"><div class="c"><h3>L'entonnoir</h3>${funnel}<div class="k">Joueur par joueur, parmi ceux dont la page ouverte est connue (depuis la 0.0.9), dans n'importe laquelle de leurs parties. En gris : part des pages ouvertes. En rouge : perdus depuis la marche d'avant. ${n(fu.off)} joueur(s) avaient désactivé le tutoriel à l'accueil.${srcNote}</div></div>
<div class="c"><h3>Le tutoriel, étape par étape</h3>${tutoChart}<div class="k">Encore là : joueurs qui ont atteint l'étape (une étape compte aussi quand le tutoriel a été passé là). L'ont passé ici : joueurs différents.</div></div></div>
<div class="c"><h3>Passer ou suivre le tutoriel</h3>${passOrFollow}
<div class="k">Joueurs dont une partie hors bac à sable a donné l'état du tutoriel (depuis la 0.0.9). Le temps est leur temps de jeu total.${srcNote}</div>
<div class="k">Parties guidées (« Nouvelle partie guidée », à part du vrai village), hors de l'entonnoir, du tutoriel et de l'âge atteint : ${n(r.guided.sessions)} partie(s), ${n(r.guided.players)} joueur(s), ${duration(r.guided.seconds)} de jeu.</div></div></section>

<section id="progression"><div class="h2"><h2>Progression</h2><span class="k">un carré ou un morceau de barre par joueur, toujours de sa couleur · survol : son nom · clic : sa fiche</span></div>
<div class="cols"><div class="c"><h3>Âge le plus haut atteint</h3><div class="units">${r.ages.map((a, i) => unitRow(a.name, i)).join('')}${unitRow('Bac à sable seul', -1)}</div>
<div class="k">Là où chacun s'est arrêté en jouant, hors bac à sable (où l'on choisit son âge de départ).</div></div>
<div class="c"><h3>Temps passé dans chaque âge</h3><div class="units" style="grid-template-columns:116px minmax(0,1fr) 64px">${r.ages.map((a, i) => timeRow(a.name, byAge[i])).join('')}</div>
<div class="k">Chaque morceau est un joueur, à la taille de son temps. Un joueur compte dans chaque âge qu'il a joué, hors bac à sable. Avant le 27 nov. 2026, le temps d'une partie est partagé à parts égales entre les âges qu'elle a traversés.</div></div></div>
<h3 style="font-size:16px;margin-top:6px">Ce qui manque pour l'âge suivant</h3>
${blocked ? `<div class="blocked">${blocked}</div>` : '<div class="c">Aucune partie ne l’a encore dit (depuis la version 0.0.12).</div>'}
<div class="legend"><span><i class="sw" style="background:var(--bar-d)"></i>la seule condition qui manquait</span><span><i class="sw" style="background:var(--bar-l)"></i>manquait avec d'autres</span></div>
<p class="note">Joueur par joueur, d'après sa dernière partie (hors bac à sable et partie guidée) : l'âge où il en est, et les conditions du passage qui lui manquaient à son dernier signal. Un joueur parti tôt reste compté là où il s'est arrêté. Depuis la version 0.0.12.${srcNote}</p></section>

<section id="joueurs"><div class="h2"><h2>Joueurs</h2><span class="k">du dernier venu au plus ancien · page ${r.page + 1} sur ${pages}</span></div>
<div class="c flat scroll"><table><thead><tr><th>Joueur</th><th>Source</th><th>Île</th><th>Dernière visite</th><th class="r">Temps total</th><th class="r">Parties</th><th>Âge max</th><th>Peuple</th><th>Pays</th><th>Première visite</th><th>Langue</th><th>Version</th></tr></thead><tbody>
${list.map((p) => `<tr><td>${playerCell(p.id)}</td><td>${sourceLabel(p.source)}</td><td>${isle(p.isle)}</td><td>${when(p.last_at)}</td><td class="r">${duration(p.seconds)}</td><td class="r">${p.sessions}</td><td>${ageName(p.max_age)}</td><td>${peopleOf(p)}</td><td>${countryName(p.country)}</td><td class="s">${when(p.first_at)}</td><td class="s">${esc(p.lang)}</td><td class="s">${esc(p.version)}</td></tr>`).join('')}
</tbody></table></div>
<div class="pages">${r.page > 0 ? `<a href="/bo?page=${r.page - 1}">← Page précédente</a>` : ''}${r.page + 1 < pages ? `<a href="/bo?page=${r.page + 1}">Page suivante →</a>` : ''}</div></section>`, '', top);
}
