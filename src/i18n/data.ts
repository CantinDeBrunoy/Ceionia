/**
 * Données du jeu dont les textes se lisent partout (noms par âge, descriptions, saisons, rayons de la barre de construction) :
 * leurs champs deviennent des accesseurs qui rendent la langue courante (voir `localize` dans index.ts). Les traductions
 * sont dans src/i18n/en/*.ts, clé = texte français tel qu'il est écrit dans le catalogue. Pour localiser un champ de plus,
 * l'ajouter ici (une ligne), sans toucher aux fichiers de données.
 */
import { bothOf, localize, tr } from './index';
import { KINDS, AGES, SEASONS, BUILD_CATS, BUILD_SUBS } from '../build/catalog';
import { MISSIONS } from '../sim/missions';
import { EVENTS } from '../sim/events';
import { civMission, mahina, MAHINA_EVENTS, MAHINA_TOLD } from '../sim/missionsMahina';
import { currentCiv, MAHINA_AGES, MAHINA_NAMES } from '../civ';
import { TROOPS, type TroopKind } from '../sim/army';
import { PIRATE_ISLE_TEXT, PIRATE_GARDENER, PIRATE_PATROL } from '../sim/isleMissions';
import { pirateTale } from '../sim/tale';

for (const d of Object.values(KINDS)) localize(d, ['names', 'desc', 'perk']);
for (const a of AGES) localize(a, ['name', 'tagline']);

/**
 * Un champ localisé qui prend une autre valeur selon le peuple joué (`src/civ.ts`) : `alt` rend celle du peuple, ou
 * `undefined` pour garder la valeur européenne
 */
function byCiv<T extends object>(o: T, f: keyof T, alt: (eu: unknown) => unknown) {
  const d = Object.getOwnPropertyDescriptor(o, f);
  if (!d?.get) return;
  const get = d.get;
  Object.defineProperty(o, f, { ...d, get() { const eu = get.call(o); const v = alt(eu); return v === undefined ? eu : v; } });
}
// les âges des Mahina ont leur nom et leur phrase ; leurs bâtiments, les noms de `MAHINA_NAMES` (une case vide : le nom européen)
for (const a of MAHINA_AGES) localize(a, ['name', 'tagline']);
localize(MAHINA_NAMES, Object.keys(MAHINA_NAMES) as (keyof typeof MAHINA_NAMES)[]);
AGES.forEach((a, i) => {
  for (const f of ['name', 'tagline'] as const) byCiv(a, f, () => (currentCiv() === 'polynesiens' ? MAHINA_AGES[i][f] : undefined));
});
for (const k of Object.keys(MAHINA_NAMES) as (keyof typeof MAHINA_NAMES)[]) {
  byCiv(KINDS[k], 'names', (eu) => (currentCiv() === 'polynesiens' ? (eu as string[]).map((n, i) => MAHINA_NAMES[k]![i] || n) : undefined));
}
// le coiffeur des Mahina : un abri de nattes, on rase au coquillage, on noue des fleurs (pas de barbier ni de barbe)
byCiv(KINDS.barber, 'desc', () => (currentCiv() === 'polynesiens'
  ? tr('On s’y fait couper et coiffer les cheveux, parfumer d’huile de coco et nouer une couronne de fleurs, et l’on y apprend toutes les nouvelles du village.')
  : undefined));
// le monument de la victoire des Mahina est un trilithe, pas un obélisque (`mahina/maquette/triumph.ts`)
byCiv(KINDS.triumph, 'desc', () => (currentCiv() === 'polynesiens'
  ? tr('Le souvenir de la guerre gagnée aux côtés de notre allié : un trilithe de pierres levées au temps des grands voyages, refait en chaux à l’âge de la vapeur, puis un arc de triomphe sous lequel passe l’avenue.')
  : undefined));
// l'île des pirates : le monument de la victoire est la cloche du repaire (`render/models/bell.ts`), pour tout peuple
byCiv(KINDS.triumph, 'names', (eu) => (pirateTale() ? (eu as string[]).map((n, i) => (i >= 2 ? tr('Cloche du repaire') : n)) : undefined));
byCiv(KINDS.triumph, 'desc', () => (pirateTale()
  ? tr('Le souvenir de la chute du repaire : la grande cloche de la Grande Épave, pendue sous un portique de mâts, entre les bannières des Septi et le butin rendu.')
  : undefined));
byCiv(KINDS.triumph, 'perk', () => (pirateTale() ? tr('Débloquée par la chute du repaire des Écumeurs. Elle évolue avec les âges.') : undefined));
// le théâtre des Mahina est une place des chants : des chants, des danses et des récits, pas des pièces (12 déc. 2026, l'auteur)
byCiv(KINDS.arena, 'desc', () => (currentCiv() === 'polynesiens'
  ? tr('Le grand lieu des combats : lutteurs sur le terrain de lutte, puis champions au bâton de combat dans l’arène de pierre, devant le chef et tout le village. Ensuite, boxeurs sur le ring et robots géants dans leur cage de lumière.')
  : undefined));
// le fare des ailes des Mahina : des deltaplanes, ni montgolfières ni dirigeable (12 déc. 2026, l'auteur, `mahina/maquette/aerodrome.ts`)
byCiv(KINDS.aerodrome, 'desc', () => (currentCiv() === 'polynesiens'
  ? tr('Les deltaplanes de bambou et de pandanus s’élancent de la grève, montent en spirale dans l’air chaud et tournent au-dessus du village. Les enfants y font voler leurs cerfs-volants de tapa.')
  : undefined));
byCiv(KINDS.aerodrome, 'perk', () => (currentCiv() === 'polynesiens'
  ? tr('Sans héliport, les expéditions de la montagne et du bout du monde partent en deltaplane : chacun sous son aile, l’équipe vole en formation jusqu’à sa destination, s’y pose, travaille, puis rentre de la même façon (plus lentement qu’en hélicoptère).')
  : undefined));
byCiv(KINDS.theater, 'desc', () => (currentCiv() === 'polynesiens'
  ? tr('Chants des ancêtres, danses au son des tambours et récits des grands voyages : tout le village vient s’asseoir autour de la place.')
  : undefined));
localize(SEASONS, [0, 1, 2, 3]);
for (const c of BUILD_CATS) localize(c, ['label']);
for (const subs of Object.values(BUILD_SUBS)) for (const s of subs) localize(s, ['label']);

// Missions : titre, récit, et pour chaque choix libellé, phrase, ce que fait l'équipe, récits de réussite et d'échec ; leurs
// textes sont dans en/missions.ts
for (const m of MISSIONS) {
  localize(m, ['title', 'intro']);
  for (const c of m.choices) localize(c, ['label', 'text', 'doing', 'winText', 'loseText']);
}

// Les cinq missions qui ont un équivalent mahina (le moa, le Pouākai, la raie géante, les sangliers, le grand voyage aux
// étoiles), celles racontées autrement (`MAHINA_RETOLD`) et leurs imprévus propres : leurs textes dans une partie mahina
// (`sim/missionsMahina.ts`)
for (const m of MISSIONS) {
  const cm = () => civMission(m.id);
  if (!MAHINA_TOLD[m.id]) continue;
  for (const f of ['title', 'intro'] as const) byCiv(m, f, () => { const c = cm(); return c ? tr(c[f]) : undefined; });
  m.choices.forEach((ch, i) => {
    for (const f of ['label', 'text', 'doing', 'winText', 'loseText'] as const) byCiv(ch, f, () => { const c = cm()?.choices[i]; return c ? tr(c[f]) : undefined; });
  });
}
// les bâtiments qu'ouvre une mission racontée à la mahina citent son titre mahina (« Débloquée par l'expédition … », “…” en anglais)
{
  const told = MISSIONS.filter((m) => MAHINA_TOLD[m.id]).map((m) => [bothOf(m, 'title')[0], MAHINA_TOLD[m.id].title] as const);
  for (const d of Object.values(KINDS)) {
    byCiv(d, 'perk', (eu) => {
      if (!mahina() || typeof eu !== 'string' || !/[«“]/.test(eu)) return undefined;
      let out = eu;
      for (const [fr, ma] of told) out = out.replace(`« ${tr(fr)} »`, `« ${tr(ma)} »`).replace(`“${tr(fr)}”`, `“${tr(ma)}”`);
      return out === eu ? undefined : out;
    });
  }
}
// Les visites sur les îles dans une partie de l'île des pirates : leurs textes à elles (`PIRATE_ISLE_TEXT`), la carte décide
for (const m of MISSIONS) {
  const t = PIRATE_ISLE_TEXT[m.id];
  if (!t) continue;
  for (const f of ['title', 'intro'] as const) byCiv(m, f, () => (pirateTale() ? tr(t[f]) : undefined));
  // (l'icône n'est pas un texte traduit : un accesseur à elle)
  if (t.icon) { const eu = m.icon, alt = t.icon; Object.defineProperty(m, 'icon', { configurable: true, enumerable: true, get: () => (pirateTale() ? alt : eu) }); }
  m.choices.forEach((ch, i) => {
    for (const f of ['label', 'text', 'doing', 'winText', 'loseText'] as const) byCiv(ch, f, () => (pirateTale() && t.choices[i]?.[f] ? tr(t.choices[i][f]!) : undefined));
  });
}
for (const e of EVENTS) {
  const ce = MAHINA_EVENTS[e.id];
  if (!ce) continue;
  for (const f of ['title', 'text'] as const) byCiv(e, f, () => (mahina() ? tr(ce[f]) : undefined));
  e.options.forEach((o, i) => { for (const f of ['label', 'text'] as const) byCiv(o, f, () => (mahina() && ce.options[i] ? tr(ce.options[i][f]) : undefined)); });
}
// l'incident des plants volés, sur la carte pirate : la cale du repaire (posé après les Mahina, il passe devant)
{
  const e = EVENTS.find((x) => x.id === 'gardener')!, pe = PIRATE_GARDENER;
  for (const f of ['title', 'text'] as const) byCiv(e, f, () => (pirateTale() ? tr(pe[f]) : undefined));
  e.options.forEach((o, i) => { for (const f of ['label', 'text'] as const) byCiv(o, f, () => (pirateTale() && pe.options[i] ? tr(pe.options[i][f]) : undefined)); });
}
{
  const e = EVENTS.find((x) => x.id === 'patrolboat')!;
  for (const f of ['title', 'text'] as const) byCiv(e, f, () => (pirateTale() ? tr(PIRATE_PATROL[f]) : undefined));
}

// les troupes des Mahina gardent leurs rôles, seuls leurs premiers noms changent (les dessins sont dans `render/civSoldiers.ts`) :
// le frondeur à la place de l'archer, le guerrier des pā à la place du chevalier. Les formes des âges suivants (tirailleur,
// hallebardier…) restent communes
const MAHINA_TROOPS: Partial<Record<TroopKind, { name: string; plural: string; desc: string }>> = {
  archer: { name: 'Frondeur', plural: 'Frondeurs', desc: 'Fronde et pierres : il tire de loin, à garder derrière les soldats.' },
  knight: { name: 'Guerrier', plural: 'Guerriers', desc: 'Long bâton sculpté et cape de plumes (à partir des Grands Voyages) : le plus solide de la garnison.' },
};
for (const [k, m] of Object.entries(MAHINA_TROOPS) as [TroopKind, { name: string; plural: string; desc: string }][]) {
  for (const f of ['name', 'plural', 'desc'] as const) byCiv(TROOPS[k], f, () => (mahina() ? tr(m[f]) : undefined));
}
// le champion des pā garde son dessin (long bâton sculpté) à l'Industriel : pas de hallebardier chez les Mahina
{
  const form = TROOPS.knight.forms?.find((x) => x.from === 3);
  if (form) {
    const alt = { name: 'Champion des pā', plural: 'Champions des pā', desc: 'Cuirasse de bois laqué et long bâton sculpté (forgé à l’atelier) : lourd, il fend les grandes créatures.' };
    for (const f of ['name', 'plural', 'desc'] as const) byCiv(form, f, () => (mahina() ? tr(alt[f]) : undefined));
  }
}
