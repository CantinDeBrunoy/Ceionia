/**
 * Mesure d'audience : les pages HTML du back-office `/bo` (connexion et rapport), en français, sans script.
 * Voir docs/mesure-audience.md
 */
import { duration, NAME_MAX, PAGE, type Report, type SessionRow } from './stats';
import { TUTO_STEPS } from './ping';
import { VERSION } from '../src/version';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (x: number) => Math.round(x).toLocaleString('fr-FR');
// (un seul formateur, réutilisé : en créer un par ligne coûtait cher en temps de calcul)
const WHEN = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const when = (sec: number) => WHEN.format(new Date(sec * 1000));
const dayLabel = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

const STYLE = `
:root { --bg: #f6f3ec; --card: #fffdf8; --ink: #2b2620; --soft: #776c5d; --line: #e3dccd; --bar: #c4813b; --bar2: #5f8a6a; }
@media (prefers-color-scheme: dark) { :root { --bg: #1d1b18; --card: #282521; --ink: #efe8dc; --soft: #a79c8b; --line: #3b3630; --bar: #d99a52; --bar2: #7fae8a; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 1060px; margin: 0 auto; padding: 24px 16px 48px; }
h1 { font-size: 24px; margin: 0 0 4px; } h2 { font-size: 17px; margin: 28px 0 10px; } h3 { font-size: 15px; margin: 14px 0 6px; }
.sub { color: var(--soft); margin: 0 0 18px; } .sub a { color: inherit; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
.card b { display: block; font-size: 26px; font-variant-numeric: tabular-nums; }
.card span { color: var(--soft); font-size: 13px; }
.bars { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
.row { display: grid; grid-template-columns: 130px 1fr 70px; gap: 10px; align-items: center; margin: 4px 0; }
.row.wide { grid-template-columns: 230px 1fr 70px; }
.row i { display: block; height: 16px; background: var(--bar); border-radius: 3px; min-width: 1px; }
.row em { font-style: normal; text-align: right; font-variant-numeric: tabular-nums; }
.days { display: flex; align-items: flex-end; gap: 3px; height: 150px; padding-top: 18px; }
.days a { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; font-size: 11px; color: var(--soft); }
.days a { text-decoration: none; } .days a:hover i { filter: brightness(1.15); } .days a.on i { background: var(--bar); }
.days i { display: block; width: 100%; background: var(--bar2); border-radius: 3px 3px 0 0; min-height: 1px; }
.days b { font-weight: 600; color: var(--ink); font-size: 11px; }
.axis { display: flex; gap: 3px; font-size: 10px; color: var(--soft); } .axis span { flex: 1; text-align: center; overflow: hidden; }
.scroll { overflow-x: auto; background: var(--card); border: 1px solid var(--line); border-radius: 10px; }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
th { color: var(--soft); font-weight: 600; font-size: 13px; }
code { font-size: 13px; }
.btn { display: inline-block; padding: 10px 16px; border-radius: 8px; background: var(--ink); color: var(--bg); text-decoration: none; font-weight: 600; }
button { font: inherit; padding: 8px 14px; border-radius: 8px; border: 0; background: var(--bar); color: #fff; cursor: pointer; }
.err { color: #c0392b; }
.inline { display: inline; } .link { background: none; color: inherit; padding: 0; text-decoration: underline; font-size: inherit; }
.stack { display: flex; height: 16px; border-radius: 3px; overflow: hidden; min-width: 1px; }
.stack a { display: block; height: 100%; min-width: 2px; border-right: 1px solid var(--card); }
.stack a.dim { opacity: 0.18; } .stack a:hover { filter: brightness(1.15); }
a.who { color: inherit; text-decoration: none; } a.who:hover { text-decoration: underline; }
.focus { background: var(--card); border: 2px solid var(--line); border-radius: 10px; padding: 12px 14px; margin: 14px 0; }
.focus h2 { margin: 0 0 8px; } .focus .sub { margin: 8px 0 0; }
.id { color: var(--soft); font-size: 11px; }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }
.pages { display: flex; gap: 14px; margin-top: 10px; } .pages a { color: inherit; }
.row.funnel { grid-template-columns: 230px 1fr 120px; } .row.funnel.sub span { padding-left: 14px; color: var(--soft); }
.row em small { color: var(--soft); font-size: 12px; }
.filter { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 10px; } .filter a { color: inherit; padding: 3px 10px; border: 1px solid var(--line); border-radius: 99px; text-decoration: none; font-size: 13px; }
.rename { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 8px 0 0; }
.rename input { font: inherit; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); width: 260px; }
.rename button { padding: 6px 12px; }
.filter a.on { background: var(--ink); color: var(--bg); border-color: var(--ink); }
`;

const page = (title: string, body: string, head = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">${head}<title>${title}</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;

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
<p class="sub">La mesure d'audience du jeu. Connectez-vous avec le compte GitHub de l'auteur pour voir les chiffres.</p>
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

/** La page du rapport */
export function reportPage(r: Report): string {
  const t = r.time;
  const card = (v: string, label: string) => `<div class="card"><b>${v}</b><span>${label}</span></div>`;
  const maxSource = Math.max(1, ...r.sources.map((x) => x.players));
  const maxAge = Math.max(1, ...r.ages.map((a) => a.players), r.sandboxOnly);
  const rank = new Map(r.reached.map((x, i) => [x.player, i]));
  // le nom d'un joueur : celui donné depuis le back-office, sinon son surnom tiré de l'identifiant
  const name = (id: string) => r.names[id] ?? playerName(id);
  const color = (id: string) => playerColor(rank.get(id) ?? hash(id, 0) % 997);
  // une barre par âge, un morceau de la couleur de chaque joueur arrêté là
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
  const ageRow = (name: string, age: number) => {
    const ids = r.reached.filter((x) => (age < 0 ? x.age < 0 : Math.min(x.age, r.ages.length - 1) === age)).map((x) => x.player);
    const parts = ids.map((id) => seg(id, who(id), 'flex:1')).join('');
    return `<div class="row"><span>${esc(name)}</span><div class="stack" style="width:${(ids.length / maxAge) * 100}%">${parts}</div><em>${ids.length}</em></div>`;
  };
  // le temps passé dans chaque âge : une barre par âge, un morceau coloré par joueur, à la taille de son temps
  const byAge = r.ages.map((_, i) => r.ageTime.filter((x) => x.age === i));
  const maxTime = Math.max(1, ...byAge.map((xs) => xs.reduce((s, x) => s + x.seconds, 0)));
  const timeRow = (name: string, xs: Report['ageTime']) => {
    const sum = xs.reduce((s, x) => s + x.seconds, 0);
    const parts = xs.map((x) => seg(x.player, `${who(x.player)} : ${duration(x.seconds)}`, `width:${(x.seconds / sum) * 100}%`)).join('');
    return `<div class="row"><span>${esc(name)}</span><div class="stack" style="width:${(sum / maxTime) * 100}%">${parts}</div><em title="${xs.length} joueur(s)">${sum ? duration(sum) : '–'}</em></div>`;
  };
  const maxDay = Math.max(1, ...r.days.map((d) => d.players));
  const ageName = (a: number) => (a < 0 ? 'bac à sable' : esc(r.ages[a]?.name ?? String(a)));
  const f = r.focus;
  const mine = f ? r.ageTime.filter((x) => x.player === f.player.id) : [];
  const d = r.day;
  const dayPanel = !d ? '' : `<div class="focus"><h2>Le ${dayLabel(d.day)} : ${d.players.length} joueur(s), ${duration(d.players.reduce((s, x) => s + x.seconds, 0))} de jeu</h2>
${d.players.length ? `<div class="scroll"><table><thead><tr><th>Joueur</th><th>Île</th><th>Temps ce jour-là</th></tr></thead><tbody>
${d.players.map((x) => `<tr><td><a class="who" href="${href(x.player)}"><i class="dot" style="background:${color(x.player)}"></i>${esc(name(x.player))}</a> <code class="id">${esc(x.player.slice(0, 8))}</code></td><td>${isle(x.isle)}</td><td>${duration(x.seconds)}</td></tr>`).join('')}
</tbody></table></div>` : '<div>Personne ce jour-là.</div>'}
<p class="sub">${r.focus ? '' : 'Ces joueurs restent vifs dans les barres, les autres pâlissent. '}Un clic sur un nom montre sa fiche. <a href="/bo">Tout voir</a></p></div>`;
  // (les conditions qui manquaient à la partie, à son dernier signal ; une expédition qui manque dit si elle est jamais
  // partie ou ce qu'il en est advenu, depuis la version 0.0.16 qui envoie le village et les expéditions)
  const missing = (x: SessionRow) => {
    if (!x.cond_missing) return '';
    const exps = readExpeditions(x.expeditions), known = x.pop !== null || x.expeditions !== null;
    const label = (k: string) => (known && k.startsWith('exp:') ? `${condName(k)} (${triesLabel(exps[k.slice(4)] ?? [])})` : condName(k));
    try { const ks = JSON.parse(x.cond_missing) as string[]; return ks.length ? `<br><small>manque : ${ks.map(label).join(', ')}</small>` : ''; } catch { return ''; }
  };
  // (les expéditions de la partie : une ligne par mission lancée)
  const expList = (x: SessionRow) => {
    const es = Object.entries(readExpeditions(x.expeditions));
    if (!es.length) return x.pop !== null ? 'aucune' : '–';
    return es.map(([id, t]) => `${missionName(id)} : ${triesLabel(Array.isArray(t) ? t : [])}`).join('<br>');
  };
  const focusPanel = !f ? '' : `<div class="focus"><h2><i class="dot" style="background:${color(f.player.id)}"></i>${esc(name(f.player.id))} <code class="id">${esc(f.player.id.slice(0, 8))}</code></h2>
<form class="rename" method="post" action="/bo/nom"><input type="hidden" name="joueur" value="${esc(f.player.id)}"><input name="nom" maxlength="${NAME_MAX}" value="${esc(r.names[f.player.id] ?? '')}" placeholder="${esc(playerName(f.player.id))}" aria-label="Nom du joueur"><button>Renommer</button><span class="id">Vide : son surnom, ${esc(playerName(f.player.id))}.</span></form>
<div>Venu le ${when(f.player.first_at)}, dernière visite le ${when(f.player.last_at)}. ${duration(f.player.seconds)} de jeu en ${f.player.sessions} partie(s), jusqu'à : ${ageName(f.player.max_age)}. Île : ${isle(f.player.isle)}. Source : ${sourceLabel(f.player.source)}. Langue : ${esc(f.player.lang)}. Version : ${esc(f.player.version)}.</div>
<div>${mine.length ? 'Temps par âge : ' + mine.map((x) => `${ageName(x.age)} ${duration(x.seconds)}`).join(', ') + '.' : 'Pas de temps compté hors bac à sable.'}</div>
<div class="scroll" style="margin-top:8px"><table><thead><tr><th>Lancée</th><th>Dernier signal</th><th>Temps</th><th>Âges</th><th>Mode</th><th>Difficulté</th><th>Lancement</th><th>Tutoriel</th><th>Conditions</th><th>Village</th><th>Expéditions</th><th>Île</th><th>Source</th><th>Version</th></tr></thead><tbody>
${f.sessions.map((x) => `<tr><td>${when(x.started_at)}</td><td>${when(x.last_at)}</td><td>${duration(x.seconds)}</td><td>${ageName(x.start_age)}${x.max_age > x.start_age ? ' → ' + ageName(x.max_age) : ''}</td><td>${esc(x.mode)}</td><td>${esc(x.difficulty)}</td><td>${x.launch === 'new' ? 'nouvelle partie' : x.launch === 'continue' ? 'sauvegarde reprise' : '–'}${x.guided ? ' <b>(partie guidée)</b>' : ''}${x.civ === 'polynesiens' ? ' <b>(Mahina)</b>' : ''}</td><td>${tutoLabel(x.tuto)}</td><td>${x.cond_total ? `${x.cond_met} / ${x.cond_total}` : '–'}${missing(x)}</td><td>${villageLabel(x)}</td><td><small>${expList(x)}</small></td><td>${isle(x.isle)}</td><td>${sourceLabel(x.source)}</td><td>${esc(x.version)}</td></tr>`).join('')}
</tbody></table></div>
<p class="sub">Ce joueur est mis en avant dans les barres, les autres pâlissent. <a href="/bo">Tout voir</a></p></div>`;
  // l'entonnoir du début de partie : une barre par marche, à la taille des pages ouvertes, avec la part des pages ouvertes et
  // celle de la marche d'avant
  const fu = r.funnel, top = Math.max(1, fu.visits);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '–');
  const marches: [string, number, boolean][] = [['Pages ouvertes', fu.visits, false], ['Parties lancées (hors bac à sable)', fu.played, false],
    ...TUTO_STEPS.map((id, i): [string, number, boolean] => [`Tutoriel ${stepName(id)}`, fu.steps[i], true]),
    ['Tutoriel fini', fu.done, false], ['Antiquité', fu.antiquity, false], ['Médiéval', fu.medieval, false]];
  const funnel = marches.map(([label, v, sub], i) => `<div class="row funnel${sub ? ' sub' : ''}"><span>${label}</span><div><i style="width:${(v / top) * 100}%"></i></div><em title="${i ? `${pct(v, marches[i - 1][1])} de la marche d’avant` : ''}">${n(v)} <small>${pct(v, fu.visits)}</small></em></div>`).join('');
  // le choix de la source : l'entonnoir et le tutoriel ne comptent qu'elle (des liens, la page n'a pas de script)
  const srcs = ['', ...new Set(['itch', 'site', ...r.sources.map((x) => x.source).filter(Boolean)])];
  const filter = `<div class="filter">${srcs.map((x) => `<a href="/bo${x ? `?source=${encodeURIComponent(x)}` : ''}"${x === r.source ? ' class="on"' : ''}>${x ? sourceLabel(x) : 'Toutes les sources'}</a>`).join('')}</div>`;
  const tu = r.tuto, followed = tu.skip.players + tu.follow.players, maxSkip = Math.max(1, ...tu.skipAt.map((x) => x.players));
  const mean = (x: { players: number; seconds: number }) => (x.players ? duration(x.seconds / x.players) : '–');
  const list = r.list, pages = Math.max(1, Math.ceil(r.players.total / PAGE));
  // ce qui manque pour l'âge suivant : un bloc par âge où en sont les joueurs, une barre par condition (à la taille de ses joueurs)
  const blocked = r.blocked.filter((b) => b.age + 1 < r.ages.length).map((b) => `<h3>${ageName(b.age)} → ${ageName(b.age + 1)} : ${n(b.players)} joueur(s)</h3>
<div class="bars">${b.keys.map((k) => `<div class="row wide"><span>${condName(k.key)}</span><div><i style="width:${(k.players / Math.max(1, b.players)) * 100}%"></i></div><em title="${pct(k.players, b.players)} des joueurs de cet âge">${n(k.players)}${k.alone ? ` <small>dont ${n(k.alone)} seule</small>` : ''}</em></div>`).join('') || '<div>Rien ne leur manque : tous pouvaient passer.</div>'}</div>`).join('');
  return page('Ceionia : audience', `<h1>Ceionia : audience</h1>
<div class="sub">Version du jeu en ligne : <b>${VERSION}</b> (bêta). Aujourd'hui : ${dayLabel(r.today)} (heure de Paris). Mesure anonyme, sans nom ni adresse IP enregistrée. <form class="inline" method="post" action="/bo/sortie"><button class="link">Se déconnecter</button></form></div>
${focusPanel}${dayPanel}

<h2>Joueurs différents</h2>
<div class="grid">${card(n(r.players.today), "aujourd'hui")}${card(n(r.players.week), '7 derniers jours')}${card(n(r.players.total), 'en tout')}
${card(n(r.sessions.today), "parties lancées aujourd'hui")}${card(n(r.sessions.total), 'parties lancées en tout')}${card(n(r.players.idle), 'sans une minute de jeu')}</div>
<p class="sub">« Sans une minute de jeu » : partis avant le premier signal de la minute, ou faux joueurs envoyés par un script. Une hausse soudaine trahit une rafale.</p>

<h2>D'où jouent-ils ?</h2>
<div class="bars">${r.sources.map((x) => `<div class="row wide"><span>${x.source ? sourceLabel(x.source) : 'Inconnue'}</span><div><i style="width:${(x.players / maxSource) * 100}%"></i></div><em title="${duration(x.seconds)} de jeu">${n(x.players)}</em></div>`).join('') || '<div>Personne encore.</div>'}</div>
<p class="sub">Joueurs par source : itch.io (le jeu sur la page itch) ou le site, avec le site d'où ils sont venus s'ils viennent d'un autre (YouTube, Reddit…). « Inconnue » : pas revenus depuis la version 0.0.8, la première à la noter. Survol : leur temps de jeu.</p>

<h2>Le début de partie</h2>
${filter}
<div class="bars">${funnel}</div>
<p class="sub">Joueur par joueur, depuis la version 0.0.9 (la première à signaler la page ouverte, avant le chargement) : chaque marche compte ceux qui l'ont atteinte, dans n'importe laquelle de leurs parties. À droite, la part des pages ouvertes (survol : celle de la marche d'avant). Une étape du tutoriel compte aussi quand le joueur l'a passé là. ${n(fu.off)} joueur(s) avaient désactivé le tutoriel à l'accueil.${r.source ? ` Source : ${sourceLabel(r.source)}.` : ''}</p>

<h2>Le tutoriel</h2>
<div class="grid">${card(pct(tu.skip.players, followed), 'l’ont passé (« Passer le tutoriel »)')}${card(n(tu.skip.players), 'joueurs qui l’ont passé')}${card(n(tu.follow.players), 'joueurs qui l’ont suivi')}
${card(mean(tu.skip), 'temps moyen de ceux qui le passent')}${card(mean(tu.follow), 'temps moyen de ceux qui le suivent')}${card(n(tu.off.players), 'l’avaient désactivé')}</div>
<div class="bars" style="margin-top:10px">${tu.skipAt.map((x) => `<div class="row wide"><span>Passé à ${stepName(x.step)}</span><div><i style="width:${(x.players / maxSkip) * 100}%"></i></div><em>${n(x.players)}</em></div>`).join('')}</div>
<p class="sub">Joueurs dont une partie hors bac à sable a donné l'état du tutoriel (depuis la version 0.0.9). « L'ont passé » : au moins une fois. « L'ont suivi » : jamais passé, fini ou non. Le temps est leur temps de jeu total. Les barres : l'étape où il a été passé (joueurs différents).${r.source ? ` Source : ${sourceLabel(r.source)}.` : ''}</p>
<p class="sub">Parties guidées (« Nouvelle partie guidée », à part du vrai village), hors de l'entonnoir, de ces chiffres et de l'âge atteint : ${n(r.guided.sessions)} partie(s), ${n(r.guided.players)} joueur(s), ${duration(r.guided.seconds)} de jeu.</p>

<h2>Ce qui manque pour l'âge suivant</h2>
${blocked || '<div class="bars"><div>Aucune partie ne l’a encore dit (depuis la version 0.0.12).</div></div>'}
<p class="sub">Joueur par joueur, d'après sa dernière partie (hors bac à sable et partie guidée) : l'âge où il en est, et les conditions du passage qui lui manquaient à son dernier signal. Un joueur parti tôt reste compté là où il s'est arrêté. « Seule » : la seule condition qui lui manquait. Depuis la version 0.0.12.${r.source ? ` Source : ${sourceLabel(r.source)}.` : ''}</p>

<h2>Temps de jeu</h2>
<div class="grid">${card(duration(t.total), 'en tout')}${card(duration(t.perPlayer.mean), 'moyen par joueur')}${card(duration(t.perPlayer.median), 'médian par joueur')}
${card(duration(t.perSession.mean), 'moyen par partie')}${card(duration(t.perSession.median), 'médian par partie')}</div>
<p class="sub">Le temps compte pendant une partie (pas au menu), onglet visible, avec un geste du joueur (souris, clavier) dans les 2 dernières minutes.</p>

<h2>Âge le plus haut atteint par joueur</h2>
<div class="bars">${r.ages.map((a, i) => ageRow(a.name, i)).join('')}${ageRow('Bac à sable seul', -1)}</div>
<p class="sub">Là où chacun s'est arrêté, hors bac à sable (où l'on choisit son âge de départ).</p>

<h2>Temps passé dans chaque âge</h2>
<div class="bars">${r.ages.map((a, i) => timeRow(a.name, byAge[i])).join('')}</div>
<p class="sub">Chaque couleur est un joueur (la même partout sur la page, survol : son nom et son temps). Un joueur compte dans chaque âge qu'il a joué, hors bac à sable. Avant le 27 nov. 2026, le temps d'une partie est partagé à parts égales entre les âges qu'elle a traversés.</p>

<h2>Joueurs par jour, sur 30 jours</h2>
<div class="bars"><div class="days">${r.days.map((d) => `<a href="/bo?jour=${d.day}"${r.day?.day === d.day ? ' class="on"' : ''} title="${dayLabel(d.day)} : ${d.players} joueur(s), ${duration(d.seconds)}">${d.players ? `<b>${d.players}</b>` : ''}<i style="height:${(d.players / maxDay) * 100}%"></i></a>`).join('')}</div>
<div class="axis">${r.days.map((d, i) => `<span>${i % 5 === 4 || i === 29 ? dayLabel(d.day) : ''}</span>`).join('')}</div></div>

<h2>Joueurs, du dernier venu au plus ancien (page ${r.page + 1} sur ${pages})</h2>
<div class="scroll"><table><thead><tr><th>Joueur</th><th>Île</th><th>Source</th><th>Première visite</th><th>Dernière visite</th><th>Temps total</th><th>Parties</th><th>Âge max</th><th>Langue</th><th>Version</th></tr></thead><tbody>
${list.map((p) => `<tr><td><a class="who" href="${href(p.id)}"><i class="dot" style="background:${color(p.id)}"></i>${esc(name(p.id))}</a> <code class="id">${esc(p.id.slice(0, 8))}</code></td><td>${isle(p.isle)}</td><td>${sourceLabel(p.source)}</td><td>${when(p.first_at)}</td><td>${when(p.last_at)}</td><td>${duration(p.seconds)}</td><td>${p.sessions}</td><td>${p.max_age < 0 ? 'bac à sable' : esc(r.ages[p.max_age]?.name ?? String(p.max_age))}</td><td>${esc(p.lang)}</td><td>${esc(p.version)}</td></tr>`).join('')}
</tbody></table></div>
<div class="pages">${r.page > 0 ? `<a href="/bo?page=${r.page - 1}">← Page précédente</a>` : ''}${r.page + 1 < pages ? `<a href="/bo?page=${r.page + 1}">Page suivante →</a>` : ''}</div>`);
}
