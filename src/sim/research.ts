import type { KindId } from '../build/catalog';

/**
 * Les recherches de l'école et du laboratoire (voir `docs/recherches.md`) : on en choisit une sur la fiche du bâtiment, elle
 * avance avec le temps de jeu, et une fois finie elle donne un bonus permanent. Demande de l'auteur (10 déc. 2026) : des
 * bâtiments qui changent la partie, et « que du bonus » : sans recherche, le village joue comme avant, et chaque bonus ne fait
 * que multiplier ce qui existe déjà vers le mieux. Liste et durées validées par l'auteur le même jour.
 */

/** La lignée qui mène la recherche : l'école (premiers âges), le laboratoire et l'institut de recherche (âges suivants) */
export type ResearchLine = 'school' | 'lab';

export type ResearchId =
  | 'wood1' | 'stone1' | 'huts' | 'irrigation' | 'herbs' | 'maps' | 'wood2' | 'stone2' | 'forge'
  | 'metal' | 'concrete' | 'vaccines' | 'kilns' | 'fertilizer' | 'radio' | 'engines' | 'robots';

export interface ResearchDef {
  id: ResearchId;
  line: ResearchLine;
  /** âge du village à partir duquel elle se propose */
  age: number;
  /** durée, en jours de jeu */
  days: number;
  icon: string;
  /** son nom */
  name: string;
  /** le bonus en quelques mots (pastille de la carte, liste des recherches faites) */
  bonus: string;
  /** le bonus en clair, en une phrase (bannière de fin, infobulle) */
  text: string;
  /** le palier d'avant, à finir d'abord */
  need?: ResearchId;
}

export const RESEARCHES: ResearchDef[] = [
  { id: 'wood1', line: 'school', age: 0, days: 1, icon: '🪓', name: 'Outils du bûcheron', bonus: 'bois +15 %', text: 'Les bûcherons rapportent 15 % de bois en plus.' },
  { id: 'stone1', line: 'school', age: 0, days: 1, icon: '🪨', name: 'Taille de la pierre', bonus: 'pierre +15 %', text: 'Les carrières rapportent 15 % de pierre en plus.' },
  { id: 'huts', line: 'school', age: 0, days: 2, icon: '🏠', name: 'Huttes plus grandes', bonus: 'maisons +1 habitant', text: 'Chaque maison loge un habitant de plus.' },
  { id: 'irrigation', line: 'school', age: 1, days: 2, icon: '🌾', name: 'Irrigation', bonus: 'champs +15 %', text: 'Les champs donnent 15 % de récolte en plus.' },
  { id: 'herbs', line: 'school', age: 1, days: 2, icon: '🌿', name: 'Herboristerie', bonus: 'soins +20 %', text: 'Les lieux de soins soignent 20 % de mieux.' },
  { id: 'maps', line: 'school', age: 1, days: 2, icon: '🗺', name: 'Cartographie', bonus: 'expéditions 15 % plus vite', text: 'Sur place, les équipes des expéditions travaillent 15 % plus vite.' },
  { id: 'wood2', line: 'school', age: 2, days: 2, icon: '🪓', name: 'Outils du bûcheron II', bonus: 'bois +15 %', text: 'Les bûcherons rapportent encore 15 % de bois en plus.', need: 'wood1' },
  { id: 'stone2', line: 'school', age: 2, days: 2, icon: '🪨', name: 'Taille de la pierre II', bonus: 'pierre +15 %', text: 'Les carrières rapportent encore 15 % de pierre en plus.', need: 'stone1' },
  { id: 'forge', line: 'school', age: 2, days: 2, icon: '⚒', name: 'Forge', bonus: 'équipement 25 % plus vite', text: 'L’équipement des expéditions se fabrique 25 % plus vite.' },
  { id: 'metal', line: 'lab', age: 3, days: 3, icon: '⛏', name: 'Métallurgie', bonus: 'minerai +20 %', text: 'Les mines rapportent 20 % de minerai en plus.' },
  { id: 'concrete', line: 'lab', age: 3, days: 3, icon: '🏢', name: 'Béton armé', bonus: 'maisons +1 habitant', text: 'Chaque maison loge encore un habitant de plus.' },
  { id: 'vaccines', line: 'lab', age: 3, days: 3, icon: '💉', name: 'Vaccins', bonus: 'soins +20 %', text: 'Les lieux de soins soignent encore 20 % de mieux.' },
  { id: 'kilns', line: 'lab', age: 4, days: 3, icon: '🧱', name: 'Fours modernes', bonus: 'briques +20 %', text: 'Les briqueteries cuisent 20 % de briques en plus.' },
  { id: 'fertilizer', line: 'lab', age: 4, days: 3, icon: '🌱', name: 'Engrais', bonus: 'champs +15 %', text: 'Les champs donnent encore 15 % de récolte en plus.' },
  { id: 'radio', line: 'lab', age: 4, days: 3, icon: '📻', name: 'Radio', bonus: 'expéditions −10 % de risque', text: 'Les équipes gardent le contact : les expéditions sont plus sûres (risque −10 %).' },
  { id: 'engines', line: 'lab', age: 4, days: 3, icon: '⚙', name: 'Moteurs', bonus: 'expéditions 15 % plus vite', text: 'Sur place, les équipes des expéditions travaillent encore 15 % plus vite.' },
  { id: 'robots', line: 'lab', age: 5, days: 4, icon: '🤖', name: 'Robotique', bonus: 'bois, pierre, minerai, briques +15 %', text: 'Bûcherons, carrières, mines et briqueteries produisent 15 % de plus.' },
];
const BY_ID = new Map(RESEARCHES.map((r) => [r.id, r]));
export const researchDef = (id: ResearchId) => BY_ID.get(id)!;

/** Les bâtiments qui mènent les recherches de chaque lignée */
export const LINE_KINDS: Record<ResearchLine, readonly KindId[]> = { school: ['school'], lab: ['lab', 'research'] };
/** La lignée d'un bâtiment (null : il ne fait pas de recherche) */
export const lineOfKind = (k: KindId): ResearchLine | null => (k === 'school' ? 'school' : k === 'lab' || k === 'research' ? 'lab' : null);
/** Combien de recherches la carte propose à la fois */
export const OFFERS = 3;

/** Ce que le village garde de ses recherches (sauvegardé) : celle en cours de chaque lignée, celles finies */
export interface ResearchState {
  /** la recherche en cours de chaque lignée et ses jours déjà faits */
  cur: Partial<Record<ResearchLine, { id: ResearchId; t: number }>>;
  done: ResearchId[];
}
export const newResearchState = (): ResearchState => ({ cur: {}, done: [] });
export const researchEmpty = (s: ResearchState) => !s.done.length && !s.cur.school && !s.cur.lab;

/** Relu d'une sauvegarde (absent des anciennes : aucune recherche) */
export function readResearchState(d: any): ResearchState {
  const s = newResearchState();
  if (!d || typeof d !== 'object') return s;
  if (Array.isArray(d.done)) for (const id of d.done) if (BY_ID.has(id) && !s.done.includes(id)) s.done.push(id);
  if (d.cur && typeof d.cur === 'object') for (const line of ['school', 'lab'] as ResearchLine[]) {
    const c = d.cur[line];
    if (c && BY_ID.has(c.id) && BY_ID.get(c.id)!.line === line && !s.done.includes(c.id)) s.cur[line] = { id: c.id, t: typeof c.t === 'number' && isFinite(c.t) ? Math.max(0, c.t) : 0 };
  }
  return s;
}

type R = { research?: ResearchState };
export const researched = (w: R, id: ResearchId) => !!w.research?.done.includes(id);

/** Les recherches que la carte propose : de la lignée, de l'âge du village ou d'avant, pas faites ni en cours, palier d'avant fini ; les plus récentes d'abord */
export function researchOffers(s: ResearchState, line: ResearchLine, age: number): ResearchDef[] {
  const cur = s.cur[line]?.id;
  return RESEARCHES.map((r, i) => ({ r, i }))
    .filter(({ r }) => r.line === line && r.age <= age && !s.done.includes(r.id) && r.id !== cur && (!r.need || s.done.includes(r.need)))
    .sort((a, b) => b.r.age - a.r.age || a.i - b.i)
    .slice(0, OFFERS).map(({ r }) => r);
}
/** Toutes les recherches de la lignée sont-elles faites ? */
export const lineDone = (s: ResearchState, line: ResearchLine) => RESEARCHES.every((r) => r.line !== line || s.done.includes(r.id));

/** Lance une recherche (refusée : déjà faite, d'un âge à venir, palier d'avant pas fini, ou une autre en cours dans la lignée) */
export function startResearch(s: ResearchState, id: ResearchId, age: number): boolean {
  const r = BY_ID.get(id);
  if (!r || s.cur[r.line] || !researchOffers(s, r.line, age).some((x) => x.id === id)) return false;
  s.cur[r.line] = { id, t: 0 };
  return true;
}

/**
 * Le temps passe (`days` jours de jeu) : chaque lignée dont le village a le bâtiment avance (un bâtiment démoli met sa
 * recherche en pause). Rend les recherches finies
 */
export function stepResearch(s: ResearchState, days: number, has: (line: ResearchLine) => boolean): ResearchDef[] {
  const out: ResearchDef[] = [];
  if (!(days > 0)) return out;
  for (const line of ['school', 'lab'] as ResearchLine[]) {
    const c = s.cur[line];
    if (!c || !has(line)) continue;
    const r = researchDef(c.id);
    c.t += days;
    if (c.t >= r.days) { delete s.cur[line]; if (!s.done.includes(r.id)) s.done.push(r.id); out.push(r); }
  }
  return out;
}
/** Avancement de la recherche en cours (0 … 1) et jours qui restent */
export function researchLeft(s: ResearchState, line: ResearchLine) {
  const c = s.cur[line];
  if (!c) return null;
  const r = researchDef(c.id);
  return { def: r, k: Math.min(1, c.t / r.days), days: Math.max(0, r.days - c.t) };
}

// --- les bonus (1 ou 0 sans recherche : rien ne change) ---

/** Production d'un bâtiment de ressources selon les recherches (bûcherons, carrières, mines, briqueteries) */
export function researchYield(w: R, kind: KindId): number {
  const has = (id: ResearchId) => researched(w, id), robots = has('robots') ? 0.15 : 0;
  if (kind === 'lumber') return 1 + (has('wood1') ? 0.15 : 0) + (has('wood2') ? 0.15 : 0) + robots;
  if (kind === 'quarry') return 1 + (has('stone1') ? 0.15 : 0) + (has('stone2') ? 0.15 : 0) + robots;
  if (kind === 'mine') return 1 + (has('metal') ? 0.2 : 0) + robots;
  if (kind === 'brickworks') return 1 + (has('kilns') ? 0.2 : 0) + robots;
  return 1;
}
/** Habitants de plus par maison (et manoir, une maison améliorée) */
export const researchHousing = (w: R, kind: KindId) => (kind === 'house' || kind === 'manor' ? (researched(w, 'huts') ? 1 : 0) + (researched(w, 'concrete') ? 1 : 0) : 0);
/** Soins d'un lieu de soins */
export const researchHealth = (w: R, kind: KindId) => (kind === 'health' ? 1 + (researched(w, 'herbs') ? 0.2 : 0) + (researched(w, 'vaccines') ? 0.2 : 0) : 1);
/** Récolte des champs */
export const researchFields = (w: R) => 1 + (researched(w, 'irrigation') ? 0.15 : 0) + (researched(w, 'fertilizer') ? 0.15 : 0);
/** Vitesse du travail sur place des expéditions */
export const researchWork = (w: R) => 1 + (researched(w, 'maps') ? 0.15 : 0) + (researched(w, 'engines') ? 0.15 : 0);
/** Risque des expéditions */
export const researchRisk = (w: R) => (researched(w, 'radio') ? 0.9 : 1);
/** Vitesse de fabrication de l'équipement */
export const researchCraft = (w: R) => (researched(w, 'forge') ? 1.25 : 1);
