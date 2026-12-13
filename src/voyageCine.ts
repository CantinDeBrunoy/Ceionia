/**
 * La cinématique « Explorer le monde » : sa partition, sans rien de graphique (la mise en scène est dans `voyageStage.ts`,
 * le film dans `ui/voyage.ts`). Elle fait office d'écran de chargement, en deux temps :
 * - **le film** : une vidéo enregistrée, celle du peuple joué (une caravelle en pleine mer, puis la brume, `VOY_FILM` ; une flotte de
 *   pirogues chez les Mahina, `VOY_FILM_MAHINA`). Elle joue
 *   pendant la sauvegarde, l'agrandissement, le rechargement, la génération des îles et des villes et la préparation des
 *   shaders, sans à-coups (une vidéo joue même quand le jeu calcule). Finie avant la fin du chargement, la brume peinte tient ;
 * - **le survol en direct** (`VOY_ACT2`), une fois tout prêt et le film fini : la brume se dissipe et l'horizon recule, l'île
 *   d'Orient (sa mosquée, son port qui s'anime), l'île d'Asie (sa pagode, ses jonques), les deux flottes face à face, puis le
 *   retour au village.
 * Des bandeaux de texte courts, des fondus au noir entre les plans du survol. Passable partout (clic, Échap, Espace) : pendant
 * le film, il s'arrête sur la brume et le survol ne se jouera pas ; pendant le survol, on va tout de suite au village.
 *
 * (Avant, un acte en direct sur le monde d'avant ouvrait la cinématique, et l'attente était une brume animée en CSS : l'auteur
 * l'a vue saccader en partie réelle, le 15 nov. 2026. Mesure en build de production : voir docs/grand-choix.md)
 */
import type { Civ } from './civ';
import { PIRATE_ISLE } from './world/archipelago';

import { pirateTale } from './sim/tale';

export type VoyShot = 'horizon' | 'orient' | 'asie' | 'fleets' | 'home' | 'lair' | 'cove';
export interface VoyPlan { id: VoyShot; dur: number }

/** Un film de la traversée : ses fichiers (WebM puis MP4), sa durée (s) et ses bandeaux, au temps de la vidéo */
export interface VoyFilm {
  webm: string; mp4: string; dur: number;
  captions: { at: number; dur: number; text: string; sub?: string }[];
}

/** Le film (s) : sa durée, et ses bandeaux, au temps de la vidéo (deux plans collés à 9,5 s ; la brume monte de 15,5 à 19,5 s, voir docs/grand-choix.md) */
export const VOY_FILM: VoyFilm = {
  webm: './voyage/traversee.webm',
  mp4: './voyage/traversee.mp4',
  dur: 19.5,
  captions: [
    { at: 1.2, dur: 5.6, text: 'Un navire prend la mer', sub: 'Cap sur l’inconnu' },
    { at: 15.6, dur: 3.9, text: 'La brume se lève…' },
  ],
};

/**
 * Le film des Mahina (scénario validé par l'auteur le 11 déc. 2026, prompts dans `.claude/prompts-video-mahina.md`) : une
 * grande pirogue double et trois va'a quittent le lagon à la voile, puis au crépuscule la navigatrice lit les étoiles avant
 * que la brume n'avale la flotte. Deux plans de 8 s collés à 7,5 s (15,5 s), la dernière demi-seconde fondue vers la brume (#dfe6e8). Tant que ses fichiers manquent, le
 * film européen joue (`voyFilmsFor`)
 */
export const VOY_FILM_MAHINA: VoyFilm = {
  webm: './voyage/traversee-mahina.webm',
  mp4: './voyage/traversee-mahina.mp4',
  dur: 15.5,
  captions: [
    { at: 1.2, dur: 5.6, text: 'Les pirogues prennent la mer', sub: 'Cap sur l’inconnu' },
    { at: 8.1, dur: 4.5, text: 'La brume se lève…' },
  ],
};

/**
 * Le film de la voie « Affronter les pirates » (`pirateWay`) : le même départ et la même haute mer, puis la brume laisse
 * voir au loin la voile noire d'un navire des Écumeurs qui vient vers la flotte. Trois plans coupés (7, 6,6 et 7 s) et collés
 * par des fondus d'une demi-seconde : 19,6 s, l'auteur en veut 20 au plus
 */
export const VOY_FILM_PIRATES: VoyFilm = {
  webm: './voyage/traversee-pirates.webm',
  mp4: './voyage/traversee-pirates.mp4',
  dur: 19.6,
  captions: [
    { at: 1.2, dur: 5.0, text: 'Les pirogues prennent la mer', sub: 'Cap sur l’inconnu' },
    { at: 7.2, dur: 4.5, text: 'La brume se lève…' },
    { at: 13.5, dur: 4.6, text: 'Une voile noire à l’horizon' },
  ],
};

/**
 * Les films de la traversée d'un peuple, dans l'ordre où les essayer : le sien (chez les Mahina, celui des pirates tant que
 * la voie mène à leur île, `PIRATE_ISLE`), puis le film européen tant que le sien manque
 */
export function voyFilmsFor(civ: Civ): VoyFilm[] {
  if (civ !== 'polynesiens') return [VOY_FILM];
  return PIRATE_ISLE ? [VOY_FILM_PIRATES, VOY_FILM_MAHINA, VOY_FILM] : [VOY_FILM_MAHINA, VOY_FILM];
}

/** Le survol en direct (secondes) : l'horizon, les deux îles, les deux flottes, le retour (≈ 30 s) */
// (sans le plan de l'horizon, une caravelle en pleine mer : il redisait le film, et le joueur voyait trois fois la même
// scène de suite, retour de l'auteur, 17 nov. 2026 ; le plan reste dans `VoyageStage.place` s'il revient)
export const VOY_ACT2: readonly VoyPlan[] = [
  { id: 'orient', dur: 7 },
  { id: 'asie', dur: 7 },
  { id: 'fleets', dur: 7 },
  { id: 'home', dur: 4.5 },
];
/**
 * Le survol d'une partie de l'île des pirates (`docs/histoire-pirates-mahina.md`, vague 6) : le repaire des Écumeurs vu de
 * haut, la crique au ras de l'eau, depuis sa passe, l'île des Septi, puis le retour. Pas de plan des deux flottes : les
 * Écumeurs et les Septi ne s'affrontent pas en mer, ils pillent et ils subissent
 */
export const VOY_ACT2_PIRATES: readonly VoyPlan[] = [
  { id: 'lair', dur: 7 },
  { id: 'cove', dur: 6.5 },
  { id: 'asie', dur: 7 },
  { id: 'home', dur: 4.5 },
];
/** Le survol de la partie : celui de l'île des pirates, ou celui des deux îles rivales */
export const voyAct = (): readonly VoyPlan[] => (pirateTale() ? VOY_ACT2_PIRATES : VOY_ACT2);
export const actTotal = (plan: readonly VoyPlan[]) => plan.reduce((s, p) => s + p.dur, 0);

/** Les bandeaux du survol : à quel moment du plan (s) ils paraissent, combien de temps ils restent ; textes français */
export const VOY_CAPTIONS: { shot: VoyShot; at: number; dur: number; text: string; sub?: string }[] = [
  { shot: 'horizon', at: 1.4, dur: 3.4, text: 'La mer s’ouvre', sub: 'et l’horizon recule' },
  { shot: 'orient', at: 0.9, dur: 5.4, text: 'Une île de sable et de palmiers', sub: 'Sa mosquée, son port, tout un peuple' },
  { shot: 'asie', at: 0.9, dur: 5.4, text: 'Une île verte aux pitons rocheux', sub: 'Sa pagode, ses jonques, un autre peuple' },
  { shot: 'fleets', at: 0.9, dur: 5.4, text: 'Deux peuples, deux flottes', sub: 'Une vieille rivalité les oppose' },
];
/** Les bandeaux du survol de l'île des pirates (le plan `asie` y montre l'île des Septi) */
export const VOY_CAPTIONS_PIRATES: typeof VOY_CAPTIONS = [
  { shot: 'lair', at: 0.9, dur: 5.4, text: 'Une île de falaises grises', sub: 'Le repaire des Écumeurs, et leur Grande Épave' },
  { shot: 'cove', at: 0.8, dur: 5, text: 'Une crique fermée par les rochers', sub: 'Leurs navires y guettent la passe' },
  { shot: 'asie', at: 0.9, dur: 5.4, text: 'Une île verte, son lagon et sa chute', sub: 'Les Septi, un peuple de pêcheurs' },
];
/** Le bandeau de l'attente (le film fini, la brume tient tant que le monde se prépare) */
export const VOY_WAIT = { text: 'Au-delà de la brume…', sub: 'le monde s’agrandit' };

/** Durée d'un fondu au noir entre deux plans du survol (s, de chaque côté de la coupe) */
export const VOY_DIP = 0.55;
/** La brume se dissipe au début du survol (s) */
export const VOY_LIFT = 2.6;

/** Le bandeau du film au temps `t` de la vidéo ; le film fini, celui de l'attente ; null entre deux */
export function voyFilmCaptionAt(t: number, ended: boolean, film: VoyFilm = VOY_FILM): { text: string; sub?: string } | null {
  if (ended) return VOY_WAIT;
  return film.captions.find((c) => t >= c.at && t < c.at + c.dur) ?? null;
}

/** Où en est le survol à l'instant t : le plan, son avancée (0 … 1) et le temps passé dedans ; null une fois fini */
export function voyShotAt(plan: readonly VoyPlan[], t: number): { shot: VoyShot; k: number; local: number } | null {
  let t0 = 0;
  for (const p of plan) {
    if (t < t0 + p.dur) return { shot: p.id, k: Math.max(0, (t - t0) / p.dur), local: Math.max(0, t - t0) };
    t0 += p.dur;
  }
  return null;
}

/** Le bandeau visible à l'instant t du survol (il apparaît et s'efface en douceur), ou null */
export function voyCaptionAt(plan: readonly VoyPlan[], t: number): { text: string; sub?: string; alpha: number } | null {
  let t0 = 0;
  const caps = plan === VOY_ACT2_PIRATES ? VOY_CAPTIONS_PIRATES : VOY_CAPTIONS;
  for (const p of plan) {
    for (const c of caps) {
      if (c.shot !== p.id) continue;
      const s = t - (t0 + c.at);
      if (s >= 0 && s < c.dur) return { text: c.text, sub: c.sub, alpha: Math.min(1, s / 0.6, (c.dur - s) / 0.6) };
    }
    t0 += p.dur;
  }
  return null;
}

/**
 * Les voiles du survol à l'instant t : `mist` (la brume, 0 … 1) et `black` (le fondu au noir, 0 … 1). La brume se dissipe en
 * `VOY_LIFT` secondes (`fromMist` : on sort du film ; sinon, partie rechargée autrement, un fondu au noir ouvre le survol),
 * puis un fondu au noir à chaque coupe
 */
export function voyVeilAt(t: number, fromMist = true, plan: readonly VoyPlan[] = VOY_ACT2): { mist: number; black: number } {
  const mist = fromMist ? Math.max(0, 1 - t / VOY_LIFT) : 0;
  let black = fromMist ? 0 : Math.max(0, 1 - t / VOY_DIP);
  let t0 = 0;
  for (let i = 0; i < plan.length - 1; i++) {
    t0 += plan[i].dur;
    const d = Math.abs(t - t0);
    if (d < VOY_DIP) black = Math.max(black, 1 - d / VOY_DIP);
  }
  return { mist, black };
}

/** Le premier contact : la bannière qui suit la cinématique (textes français) */
export const VOY_CONTACT = { title: 'Le premier contact', sub: 'Un navire peut aller saluer ces deux peuples' };
