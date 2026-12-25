import { readHigh } from './highIsland';
import { Building, KINDS, KindId, DEFENSES, hasDoor, sizeOf, smallSize, isRampart, isDecor, isFree, onGrid, midX, midZ, frontOf } from '../build/catalog';
import { Pose, VERT_REACH, beforeDoor, boundsOf, cellsDeep, cellsUnder, cornerOf, distTo, gapBetween, gridPose, outward, overlaps, poseOf, quarterOf, roundPose, vertsUnder } from '../build/pose';
import { readPortal } from './portal';
import { readStaff, type StaffState } from '../sim/staff';
import { tr } from '../i18n';
import { smoothstep } from '../core/rng';
import { FRONT, doorSide, doorSpan } from '../build/placement';
import { START_WOOD, START_STONE } from '../sim/economy';
import { patrolsOf } from '../sim/coverage';
import { Difficulty, DIFF_VERSION, readDifficulty, rulesOf } from '../sim/difficulty';
import { GEN, GEN_FIXED, GEN_VAR, GEN_ARCH, fillClimate, fillRiverBed, mainFrame } from './continent';
import { archLayout, ARCH_N, readIsleKind, isleSize, type ArchLayout } from './archipelago';
import { ExpState, newExpState, readExpState } from '../sim/missions';
import { GoalState, newGoalState, readGoalState } from '../sim/goals';
import { TradeState, newTradeState, readTradeState, saveTradeState } from '../sim/trade';
import { allyLand, awayWhy, harborAwayWhy, tradepostWhy } from '../sim/allyLand';
import { zoneWhy } from '../sim/concession';
import { DiploState, newDiplo, readDiplo, saveDiplo, spaceportWhy, archipelagoOn } from '../sim/diplomacy';
import { FleetState, newFleet, readFleet, saveFleet } from '../sim/fleet';
import { type SeaRoute, type LitRoute, readRoutes, saveRoutes } from '../sim/seaRoutes';
import { RoadCurve, cutCurve, rasterize, roundPts, sampleCurve } from './curves';
import { Blason, DEFAULT_BLASON, DEFAULT_ISLE, readBlason, readIsleName } from '../sim/blason';
import { type Civ, readCiv } from '../civ';
import { readGuide, type Guide } from '../build/prologue';
import { readIlls, readDeaths, readUnburied } from '../sim/mishaps';
import { ShowState, newShowState, readShowState, showStateEmpty } from '../sim/shows';
import { ResearchState, newResearchState, readResearchState, researchEmpty } from '../sim/research';
import { Crossing, crossingMap, nearestOnDeck, DECK_CLEAR, waterLevel } from './crossings';
import { PowerLine, copyPower } from '../sim/power';

/** Bâtiments passés de 1 × 1 à 2 × 2 : une ancienne sauvegarde les fait grandir sur place s'ils ont la place */
/** Hauteur du quai d'un port au-dessus de la mer, au plus : plus haut, le navire ne serait plus qu'un jouet à son pied */
const QUAY_MAX = 0.32;
/** Bâtiments de la mer : chantier naval, phare, halle aux poissons, ferme marine (de l'eau à moins de SEA_REACH cases de leur emprise) */
export const SEASIDE: KindId[] = ['shipyard', 'lighthouse', 'fishmarket', 'offshore'];
export const SEA_REACH = 5;
const GREW: KindId[] = ['health', 'school', 'fire', 'temple', 'workshop', 'mill', 'stadium', 'football', 'funfair', 'harbor', 'airport', 'waterpark', 'terminal'];
/**
 * Places passées en 3 × 3 (la place du village, de 1 × 1 ; le forum, son amélioration, de 2 × 2) : les sauvegardes d'avant
 * (sans la marque `plaza3`) les font grandir autour de leur ancienne emprise, recentrée, s'ils ont la place
 */
const GREW3: KindId[] = ['gather', 'forum'];
/** Marque des sauvegardes où places et forums sont déjà en 3 × 3 */
const PLAZA3 = 1;
/**
 * Le fort de la tête de pont, passé de 3 × 3 à 6 × 6 (demande de l'auteur, 24 nov. 2026) : les sauvegardes d'avant (sans la
 * marque `fort6`) le font grandir autour de son ancienne emprise, s'il a la place ; sinon il garde ses 3 × 3 (`small`)
 */
const FORT6 = 1;

/** Autour d'un bâtiment posé librement, le sol affiché reste plat jusque-là (en cases) : les coins d'un carré tourné y tiennent */
const FLAT_REACH = 0.45;
/** Deux voisins à moins de tant se posent au même niveau */
const TOUCH = 0.3;
/** Côté de la carte en cases : propre à chaque carte, fixé (setMapSize) avant de créer le monde et ses vues */
export let N = 96;
export const SEA = 0;
/** La carte d'une partie : le continent, ou l'île de lagon des Mahina (`World.carte`) */
export type Carte = 'continent' | 'lagon';
/** Relit la carte d'une sauvegarde (absente ou inconnue : le continent) */
export const readCarte = (v: unknown): Carte => (v === 'lagon' ? 'lagon' : 'continent');
export const MAX_H = 16;
export const MIN_H = -2.4;
/** Étages de montagne : plus d'arbres au-dessus de TREE_LINE ; neiges éternelles entre les deux altitudes de SNOW_LINE */
export const TREE_LINE = 5.8;
/** Altitude à partir de laquelle on est dans la montagne (mines, carrières) */
export const MOUNTAIN_H = 2.4;
/**
 * Club alpin : au pied d'une grosse montagne (retour de joueur, 22 nov. 2026 : le télésiège monte de là). Son emprise reste
 * sous `MOUNTAIN_H`, le flanc de la montagne commence à `ALPINE_FOOT` cases au plus, et un sommet d'au moins `ALPINE_PEAK`
 * se dresse à `ALPINE_REACH` cases au plus de son centre (le télésiège cherche le sommet à dix cases)
 */
export const ALPINE_PEAK = 5.2, ALPINE_REACH = 8, ALPINE_FOOT = 3;
/**
 * Pente d'une case (`cellSlope`) au-delà de laquelle on n'y pose pas de route case par case ; une route libre y monte en
 * lacets jusqu'à `SWITCH_SLOPE` (au-delà : une paroi)
 */
export const ROAD_SLOPE = 1.3, SWITCH_SLOPE = 3;
/**
 * Un bâtiment posé librement et la ligne d'une rue : la rue passe si possible à `STREET` de ses murs (elle s'écarte), jamais à
 * moins de `STREET_MIN` ; lui ne se pose pas à moins de `STREET_NEAR` d'une rue déjà là (collé à elle, il en est à 0,5)
 */
export const STREET = 0.5, STREET_NEAR = 0.42, STREET_MIN = 0.3;
/** Ce qui reste libre autour du pas d'une porte (à une demi-case d'elle), pour que son chemin y arrive */
export const DOOR_ROOM = 0.38;
export const SNOW_LINE: [number, number] = [7, 8.2];
/** Relief affiché : VR sous-sommets par case, lissé (la grille de jeu reste N×N) */
export const VR = 2;
export let VS = N * VR + 1;
/**
 * Mer de décor autour de la carte, en cases de chaque côté (32 sur la grande carte, et autant sur celle de l'archipel : la
 * moitié d'un douzième de son côté, la mer y paraissait vide) : affichage seul, hors de la grille, rien n'y est jouable ni
 * sauvegardé. Le plateau (eau, fond, falaise, socle) déborde d'autant
 */
export const seaMargin = () => (N >= ARCH_N ? 32 : Math.round(N / 12) * 2);
/**
 * Fond de la mer de décor : il part du relief du bord, rejoint en `SEA_SLOPE` cases le fond de la pleine mer de la carte
 * (`SEA_FLOOR`, celui du générateur), puis s'enfonce doucement jusqu'à `SEA_DEEP` au bout de la marge (une eau un peu plus
 * sombre au large, sans cadre). Le même calcul sert au fond (TerrainView), à l'eau (shader) et aux coraux du large
 */
export const SEA_FLOOR = -1, SEA_DEEP = -1.3, SEA_SLOPE = 6;
/**
 * Fond du bout de la marge : `SEA_DEEP` ; sur la carte de l'archipel, `SEA_FLOOR` (le fond du large de la carte, une seule mer
 * de la même teinte, sans carré plus sombre ni plus clair au bord)
 */
export const marginDeep = () => (N >= ARCH_N ? SEA_FLOOR : SEA_DEEP);
export const marginFloor = (top: number, d: number, M: number) =>
  top + (SEA_FLOOR - top) * smoothstep(0, SEA_SLOPE, d) + (marginDeep() - SEA_FLOOR) * smoothstep(SEA_SLOPE, M, d);
/** Distance d'un point au bord de la carte, en cases (0 dedans) : celle du fond et de l'eau de la marge */
export const marginOff = (x: number, z: number) => Math.max(0, -x, x - N, -z, z - N);

/**
 * Pose libre d'une ligne de sauvegarde (10e à 12e cases, voir `toJSON`) : rien pour un bâtiment de la grille, ni si le centre
 * ne va pas avec la case d'origine (une ligne abîmée : il revient alors sur la grille)
 */
function readFree(r: [KindId, ...number[]]): Pick<Building, 'px' | 'pz' | 'yaw'> {
  const [px, pz, yaw] = [r[9], r[10], r[11]];
  if (![px, pz, yaw].every((v) => Number.isFinite(v)) || onGrid(r[0])) return {};
  const h = (r[6] ? smallSize(r[0]) : KINDS[r[0]].size) / 2;
  if (Math.abs(px / 100 - h - r[1]) > 1 || Math.abs(pz / 100 - h - r[2]) > 1) return {};
  return { px: px / 100, pz: pz / 100, yaw: yaw / 1000 };
}

/** Taille de la carte choisie ; à appeler avant de construire le monde, ses vues et la caméra (tailles des tableaux) */
/** Taille (cases de terre) sous laquelle une tache de climat tropical ou désertique se fond dans ses voisines */
export const ISLET_MIN = 60;
/**
 * Hauteurs des gradins du canyon du désert (version 3, `carveCanyon` dans `mapgen.ts`) : rivière, berge, fond, terrasse, pied
 * de la grande paroi (éboulis), rebord du plateau. Le relief affiché redresse les deux marches en falaises (`terraceCanyon`)
 */
export const CANYON = { river: -0.45, bank: 0.25, floor: 0.5, bench: 1.8, foot: 2.05, rim: 3.35 };

export function setMapSize(n: number) {
  N = n;
  VS = n * VR + 1;
}
const VIS_PASSES = 3;

export interface Snapshot {
  heights: Float32Array;
  road: Uint8Array;
  veg: Uint8Array;
  /** biomes peints au pinceau (absent : ceux d'avant restent) */
  biomePaint?: Uint8Array;
  /** cases défrichées à la gomme (absent : celles d'avant restent) */
  cleared?: Uint8Array;
  /** cases des ravins creusés au pinceau Faille (absent : celles d'avant restent) */
  rift?: Uint8Array;
  /** cases pavées (absent : celles d'avant restent) */
  paving?: Uint8Array;
  buildings: Building[];
  nextId: number;
  /** stocks de bois, de pierre et de briques (un bâtiment annulé rend ce qu'il avait coûté) */
  wood?: number;
  stone?: number;
  brick?: number;
  /** lignes de chemin de fer (absent : celles d'avant restent) */
  lines?: RailLine[];
  /** lignes électriques (absent : celles d'avant restent) */
  power?: PowerLine[];
  /** routes en courbe (absent : celles d'avant restent) */
  curves?: RoadCurve[];
}

/**
 * Ligne de chemin de fer : ses arrêts dans l'ordre (gares, par numéro de bâtiment) et sa couleur ; `via` :
 * pour chaque tronçon (de l'arrêt i au suivant), les cases par où le joueur fait passer la voie, dans l'ordre (absent ou
 * vide : la voie se pose d'elle-même)
 */
/**
 * Ligne de chemin de fer : ses arrêts, sa couleur, les points de passage de ses tronçons ; `freight` : train de marchandises
 * (sinon de voyageurs) ; `ok` (non sauvegardé) : faux tant que son train ne peut pas rouler
 */
export interface RailLine { id: number; stops: number[]; color: number; via?: number[][]; freight?: boolean; ok?: boolean }
const copyLine = (l: RailLine): RailLine => ({ ...l, stops: [...l.stops], ...(l.via ? { via: l.via.map((v) => [...v]) } : {}) });

/**
 * L'île du portail (voir `portal.ts`) : le centre du portail (un sommet du relief, au coin de ses quatre cases) et le rayon de
 * l'île, en cases
 */
export interface PortalSite { x: number; z: number; r: number }
/** La garde de l'île du portail : vagues de démons repoussées (voir `World.isleGuard`) */
export interface IsleGuard { waves: number }

/** Case d'une route en courbe : les courbes qui y passent, et le point de leur ligne le plus proche du centre de la case */
export interface CurveCell { ids: number[]; at: [number, number] }

export interface WorldListener {
  onAdd(b: Building, animate: boolean): void;
  onRemove(b: Building): void;
  onChange(b: Building): void;
  onReset(): void;
}

/**
 * Vegetation: 0 rien, 1 forêt, 2 champ, 3 jardin (retiré du jeu : effacé au chargement, voir `fromJSON`) ; décors sans effet sur la simulation : 4 rocaille, 5 entrée de grotte,
 * 6 épave, 7 cratère de volcan, 8 faille d'un clic (anciennes parties seulement : convertie en ravin au chargement, voir
 * `World.rift` ; les failles se creusent désormais au pinceau). Grottes et failles : les entrées du monde souterrain
 */
export const VEG_FOREST = 1, VEG_FIELD = 2, VEG_GARDEN = 3, VEG_ROCKS = 4, VEG_CAVE = 5, VEG_WRECK = 6, VEG_VOLCANO = 7, VEG_FISSURE = 8;
/**
 * Marque de l'emprise du grand arbre dans `decor` (jamais dans `veg`, voir `world/giantTree.ts`) : comme une grotte, rien ne
 * s'y bâtit, aucune route n'y passe, le relief n'y bouge pas
 */
export const VEG_GIANT = 9;
/** Rayon de l'emprise du grand arbre, en cases depuis le centre de sa case : sa couronne la couvre */
export const GIANT_R = 3.3;
/** Rayon de l'emprise d'une grotte (butte rocheuse autour de l'ouverture) */
export const CAVE_R = 1.15;
/**
 * Tunnel d'une grotte, dans son repère (ouverture vers +z, sol du tunnel en y = 0) : demi-largeur et demi-hauteur de l'arche,
 * hauteur de son centre, début et profondeur du tunnel ; le relief est ouvert à l'intérieur (TerrainView)
 */
export const CAVE_TUNNEL = { a: 0.3, b: 0.38, cy: 0.27, z0: 0.21, depth: 1.15, floor: 0.04 };

/** Rayon maximal du cône d'un volcan (outil Volcan au plus grand pinceau) */
export const VOLCANO_MAX_R = 17;
/** Volcan : centre du cratère, hauteurs du fond, du rebord et du pied, rayon du cône */
export interface VolcanoFrame { x: number; z: number; floor: number; rim: number; foot: number; r: number }

/**
 * Lac de lave d'un cratère : son centre (le creux du cratère), le fond, le niveau de la lave et sa portée dans chacune des
 * `POOL_DIRS` directions ; `vent` : le cratère n'a plus de cuvette (comblé, aplani ou éventré par la sculpture), seule la
 * bouche rougeoie au fond
 */
export interface LavaPool { x: number; z: number; floor: number; level: number; reach: number[]; vent: boolean }
export const POOL_DIRS = 24;

/** Faille (ravin façon Minecraft) : sillon sinueux de longueur `len`, tourné de `yaw`, large de 2 × `width`, profond de `depth` */
export interface FissureFrame { x: number; z: number; yaw: number; len: number; width: number; depth: number; phase: number }

/** Décalage latéral (méandres) et demi-largeur d'une faille à l'abscisse u (-len/2 … len/2) */
export function fissureAt(f: FissureFrame, u: number): [number, number] {
  const t = Math.min(1, Math.abs(u) / (f.len / 2));
  const off = Math.sin(u * 0.7 + f.phase) * 0.5 + Math.sin(u * 1.9 + f.phase * 2) * 0.15;
  return [off, f.width * Math.pow(Math.max(0, 1 - t * t), 0.45)];
}

const smooth01 = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Bruit doux (0 … 1) tiré des cases : valeurs interpolées entre les nœuds entiers */
function valueNoise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hashCell(ix, iz), b = hashCell(ix + 1, iz), c = hashCell(ix, iz + 1), d = hashCell(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** Biomes, déduits du climat (température, humidité) et du relief : ils choisissent les essences, le sol et la faune */
export const BIOME_TEMPERATE = 0, BIOME_TAIGA = 1, BIOME_DESERT = 2, BIOME_TROPICAL = 3, BIOME_MARSH = 4;
export const BIOME_NAMES = ['Tempéré', 'Taïga', 'Désert', 'Tropical', 'Marais'];
/**
 * Part de la neige de saison que retient chaque biome (tempéré, taïga, désert, tropical, marais) : la même pour le sol
 * (`terrainView.ts`, `SNOWY`), les routes, la carte de la neige et les plantes et rochers (`vegetation.ts`)
 */
export const BIOME_SNOW = [1, 1, 0.15, 0.2, 1];

/** Hash 0..1 d'une case (orientation des décors) */
const hashCell = (x: number, z: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export class World {
  readonly n = N;
  mapId = 3;
  seed = 1;
  /** version du générateur qui a créé la carte : le climat s'en recalcule au chargement (sauvegardée ; 1 pour les anciennes parties) */
  gen = GEN;
  heights = new Float32Array((N + 1) * (N + 1));
  occ = new Int32Array(N * N);
  /**
   * Bâtiments qui touchent la case, même d'un coin. Sur la grille, comme `occ` ; un bâtiment posé librement n'a dans `occ` que
   * les cases où il est pour de bon (une rue peut passer sur celles qu'il effleure), et compte ici sur toutes les autres :
   * c'est `foot` que lit ce qui veut un sol entièrement libre (un arbre, un campement, un pylône)
   */
  foot = new Uint8Array(N * N);
  road = new Uint8Array(N * N);
  veg = new Uint8Array(N * N);
  buildings = new Map<number, Building>();
  nextId = 1;
  terrainDirty = true;
  roadsDirty = true;
  vegDirty = true;
  /** Incrémenté à chaque modification structurelle (pour la simulation) */
  version = 0;
  /**
   * Incrémenté quand un bâtiment change d'âge (`evolve`) : ses capacités (logements, emplois, besoins servis) changent sans que
   * le plan du village bouge ; la simulation se refait (`Sim.update`) sans tout invalider comme `version`
   */
  ageVersion = 0;
  listeners: WorldListener[] = [];
  /** Hauteurs affichées (grille VS×VS) : relief adouci, emprises des bâtiments gardées à plat */
  vis = new Float32Array(VS * VS);
  /** Change à chaque recalcul du relief affiché (lacs et torrents s'en déduisent) */
  visVersion = 0;
  private visTmp = new Float32Array(VS * VS);
  private visWork = new Float32Array(VS * VS);
  /** Sous-sommets recalculés par le dernier updateVis (bornes incluses) */
  visWindow: [number, number, number, number] = [0, 0, 0, 0];
  /** Zone (cases, bornes incluses) dont le relief a changé depuis le dernier affichage ; null avec terrainDirty = tout */
  terrainRect: [number, number, number, number] | null = null;
  private terrainAll = true;
  private visUp = new Float32Array(VS * VS);
  private visPin = new Uint8Array(VS * VS);
  /** Biome de chaque case, et le climat de fond (sans le relief) dont il découle */
  biome = new Uint8Array(N * N);
  /** Biomes peints au pinceau (0 : celui du climat ; sinon biome + 1) : ils l'emportent sur le climat, même quand le relief change */
  biomePaint = new Uint8Array(N * N);
  /** change à chaque coup de pinceau de biome (la neige des toits se refait) */
  biomeVersion = 0;
  /**
   * Cases pavées (1) : un habillage du sol, pas un bâtiment. Le pavé couvre toute la case, bord à bord ; on bâtit, pose une
   * décoration ou trace une route par-dessus, il reste dessous (voir `PavingView`, `setPaving`)
   */
  paving = new Uint8Array(N * N);
  /** change à chaque case pavée ou dépavée (la vue des pavés se refait) */
  pavingVersion = 0;
  /**
   * Cases défrichées à la gomme : le décor sauvage des prairies (arbres isolés, buissons, fougères, champignons, cailloux)
   * n'est rangé nulle part, il se tire de la case (voir `VegView.meadow`) ; ici, il ne pousse plus. Sauvegardé
   */
  cleared = new Uint8Array(N * N);
  /**
   * Cases des villes des peuples rivaux de l'archipel (décor, `rivalTown.ts`) : ni herbe, ni buisson, ni caillou n'y pousse.
   * Non sauvegardé : refait par `RivalTowns` à partir du plan des villes ; null sans archipel
   */
  town: Uint8Array | null = null;
  /**
   * Décors de la carte (grottes, failles, épaves) déjà posés, à la création ou au premier chargement d'une ancienne sauvegarde
   * (voir `addDefaultDecor`) : ceux que le joueur efface ensuite ne reviennent plus. Sauvegardé
   */
  decorDone = false;
  /**
   * Le grand arbre de la carte (un seul, posé à la génération, ou au premier chargement d'une ancienne partie) : sa case, ou -1
   * s'il n'a pas encore trouvé de place. Sauvegardé (`giant`) ; il ne se rase pas (voir `world/giantTree.ts`)
   */
  giant = -1;
  /**
   * La chute d'eau des Mahina née du relief (nouvelle partie mahina, 13 déc. 2026) : le cap de l'amont (la vallée d'où vient
   * la rivière, la falaise lui tourne le dos), en radians. Null : une partie d'avant, la chute garde sa place et son dessin
   * d'alors, ou le camphrier. Sauvegardé (`giantFall`, en centièmes de radian)
   */
  giantFall: number | null = null;
  /**
   * Cap de l'ouverture des grottes que le joueur a tournées à la pose (case → angle, en radians, voir `caveFrame`) ; une grotte
   * absente d'ici s'ouvre vers le bas de la pente, comme celles de la carte. Sauvegardé (`caveYaw`, absent des anciennes parties)
   */
  caveYaw = new Map<number, number>();
  private temp = new Float32Array(N * N);
  private wet = new Float32Array(N * N);
  private climateKey = '';
  /** Lit de cailloux de l'amont de la rivière (0 … 255 par case), tiré du plan comme le climat ; non sauvegardé (`fillRiverBed`) */
  bed = new Uint8Array(N * N);
  /** distances à l'eau déjà calculées (un recalcul partiel des biomes peut s'y fier) */
  private biomesDone = false;
  /**
   * Îlots de climat effacés (`fixIslets`) : 0 ou le biome qui remplace + 1, refait à chaque calcul complet ; un calcul partiel
   * (retouche du relief) le réapplique pour qu'un îlot ne revienne pas
   */
  private islet = new Uint8Array(N * N);
  /** Distance (en cases, plafonnée) à l'eau la plus proche */
  waterDist = new Uint8Array(N * N);
  /** Vie sauvage, non sauvegardée : herbe broutée (0 intacte … 1 rase) et fleurs semées par les abeilles */
  grazed = new Float32Array(N * N);
  bloom = new Float32Array(N * N);
  /** Zone (cases, bornes incluses) dont la végétation est à refaire, et cases dont la vie sauvage a changé l'aspect */
  vegRect: [number, number, number, number] | null = null;
  lifeCells = new Set<number>();
  /** Cases couvertes par une grotte ou une faille (on n'y bâtit pas, la végétation s'en écarte) */
  decor = new Uint8Array(N * N);
  /**
   * Failles : les cases des ravins, creusés au pinceau en glissant (1 sur chaque case). Le relief de jeu ne change pas : le
   * ravin se creuse dans le relief affiché (`carveRavines`), et ses cases sont un décor (ni bâtiment, ni route, ni arbre).
   * Sauvegardé ; les failles d'un clic des anciennes parties (`VEG_FISSURE` sur une case) y sont converties au chargement
   */
  rift = new Uint8Array(N * N);
  /** Torches posées dans le monde souterrain (cases) */
  torches = new Set<number>();
  /** Par sous-sommet du relief affiché : creusement des ravins (0 hors d'une faille … 1 au fond) */
  ravine = new Float32Array(VS * VS);
  /** Lacs de montagne : cases noyées et niveau de leur eau (non sauvegardés, déduits du relief) */
  lake = new Uint8Array(N * N);
  lakeLevel = new Float32Array(N * N);
  /** Champs de lave refroidie laissés par les éruptions (0 … 1) : la mousse, l'herbe puis la forêt les recolonisent peu à peu */
  basalt = new Float32Array(N * N);
  /** Zone (cases, bornes incluses) dont la teinte des champs de lave a changé */
  basaltRect: [number, number, number, number] | null = null;
  /** Cendres volcaniques : un champ semé sur une ancienne coulée donne double récolte (sauvegardé) */
  ash = new Uint8Array(N * N);
  /** Catastrophes naturelles (réglage) : le volcan se réveille, les incendies prennent, la lave et le feu détruisent les bâtiments */
  disasters = true;
  /** Bâtiments perdus (lave), à annoncer */
  losses: string[] = [];
  /**
   * Bâtiments abîmés par une catastrophe (crue, séisme) : secondes de jeu de réparations restantes et en tout. Ils ne donnent
   * que la moitié pendant ce temps (`DAMAGED_K`, `sim/calamity.ts`). Sauvegardé (absent : rien d'abîmé)
   */
  damaged = new Map<number, { t: number; T: number }>();
  /**
   * Bâtiments que le joueur vient de payer et de poser : secondes de jeu pendant lesquelles leur démolition rend tout le prix
   * (`FRESH_S`, `sim/economy.ts`). Non sauvegardé : une pose regrettée tout de suite, jeu en pause compris
   */
  fresh = new Map<number, number>();
  /** Champs sous l'eau d'une crue en cours : ils ne donnent rien (non sauvegardé : la crue s'arrête au chargement) */
  flooded = new Uint8Array(N * N);
  /**
   * Programme des catastrophes : l'âge dont le sort est tiré, et dans combien de secondes de jeu la sienne peut venir (-1 :
   * pas de catastrophe, ou elle a eu lieu). Sauvegardé ; absent : un âge neuf
   */
  calam: { age: number; due: number } | null = null;
  /** Fers célestes tombés et pas encore ramassés : leurs cases (sauvegardé) */
  starIron: number[] = [];
  /** Minerai en réserve (la mine en extrait chaque jour) */
  ore = 0;
  /** envies d'habitants comblées depuis le début de la partie (bien-être du village, voir `sim/wishes.ts`) */
  wishesMet = 0;
  /** bois et pierre, pour bâtir les grands bâtiments */
  wood = START_WOOD;
  stone = START_STONE;
  /** pétrole brut tiré des puits, et carburant qu'en fait la raffinerie */
  crude = 0;
  fuel = 0;
  /** briques de la briqueterie (les anciennes sauvegardes n'en ont pas : zéro) */
  brick = 0;
  /** or, tiré du seul comptoir des voisins, dans une partie qui a accepté l'archipel (les anciennes sauvegardes : zéro) */
  gold = 0;
  /** les gestes des bâtiments (match, feu d'artifice, course) : délais, bien-être en cours, record (sim/shows.ts) */
  shows: ShowState = newShowState();
  /** les recherches de l'école et du laboratoire : celle en cours de chaque lignée, celles finies (sim/research.ts) */
  research: ResearchState = newResearchState();
  /** comptoir des voisins : saturation des cours (sauvegardée) */
  trade: TradeState = newTradeState();
  /** Gisements de pétrole : cases où le brut suinte (1), tirées de la graine de la carte ; seul un puits de pétrole s'y pose */
  oil = new Uint8Array(N * N);
  /** expéditions : missions réussies, bêtes ramenées, savoir-faire et bonus (sauvegardé) */
  exp: ExpState = newExpState();
  /** les petits objectifs entre les conditions d'âge (voir `sim/goals.ts`) */
  goals: GoalState = newGoalState();
  /** difficulté de la partie (sauvegardée) */
  /** (Facile par défaut ici : une partie neuve reçoit la sienne, `Normal` sans choix, à sa création dans `Game`) */
  difficulty: Difficulty = 'easy';
  /**
   * bâtiments du village, par genre, quand il est entré dans son âge (sauvegardés) : en Normal, seuls ceux bâtis depuis comptent
   * pour l'âge d'après
   */
  ageBase: Partial<Record<KindId, number>> = {};
  /** les conditions du Médiéval déjà remplies à l'arrivée à l'Antiquité (clés d'`ageKey`), pour la carte « Noter le jeu » ; null : pas encore relevées */
  rateBase: string[] | null = null;
  /** ressources illimitées (réglage) : bois, pierre et minerai ne manquent jamais */
  unlimitedSetting = false;
  /** ressources illimitées : toujours au bac à sable, jamais en Normal, selon le réglage en Facile */
  get unlimited() { return rulesOf(this.difficulty).unlimited ?? this.unlimitedSetting; }
  set unlimited(on: boolean) { this.unlimitedSetting = on; }
  /** Bac à sable : tout est débloqué (âge choisi à volonté, expéditions comprises), rien ne se paie, aucun besoin ne freine */
  get sandbox() { return this.difficulty === 'sandbox'; }
  /** L'expédition `id` a-t-elle débloqué ce qu'elle offre ? Toujours, au bac à sable */
  missionDone(id: string) { return this.sandbox || this.exp.done.includes(id); }
  /** lignes de chemin de fer (le drapeau `linesAuto` des anciennes sauvegardes n'est plus lu ni écrit) */
  lines: RailLine[] = [];
  /** lignes électriques tirées depuis les centrales (voir `sim/power.ts`) ; `powerVersion` change avec elles */
  power: PowerLine[] = [];
  powerVersion = 0;
  /** routes tracées en courbe (mode libre) : leurs cases sont des routes ordinaires, la vue les dessine courbes */
  curves: RoadCurve[] = [];
  /** cases des courbes (recalculées quand elles changent) */
  private curveMap: Map<number, CurveCell> | null = null;
  /** une case de route a disparu depuis la dernière taille des courbes (`trimCurves`) */
  private curvesStale = false;
  /**
   * Moteur du monde souterrain (gardé pour les Enfers, hors de portée du joueur ; ni sauvegardé ni relu) : filons exploités,
   * galeries tenues, cases de roche percées (tunnels) et celles encore à creuser, dans l'ordre
   */
  mined = new Set<number>();
  claimed = new Set<number>();
  dug = new Set<number>();
  digs: number[] = [];
  /** l'île du portail (sauvegardée) ; null sur une carte d'avant l'île : la mission du portail n'y est pas disponible */
  portal: PortalSite | null = null;
  /**
   * Les îles de l'archipel (version 4, `archipelago.ts`) : cadre de l'île principale, îles rivales et leurs villages, petites
   * îles. Tirées de la graine et écrites dans la sauvegarde ; null avant la version 4 (une seule île)
   */
  isles: ArchLayout | null = null;
  /**
   * L'ancienne carte « Explorer le monde » : 'no' si le joueur est resté sur son île (sauvegardé). Plus lu par le jeu depuis le
   * grand choix (`crossroads`) : gardé pour relire et réécrire les sauvegardes telles quelles
   */
  explore: 'ask' | 'no' = 'ask';
  /**
   * Le grand choix de la fin de l'Antiquité (les Enfers, explorer le monde, ni l'un ni l'autre) a été fait, ou n'a plus lieu
   * d'être (une voie déjà prise) : sa carte ne s'ouvre plus d'elle-même (sauvegardé ; voir `sim/crossroads.ts`)
   */
  crossroads = false;
  /**
   * Le bâton du fondateur (`sim/staff.ts`) : sur la place, volé par les démons, ou repris au roi (sauvegardé). null : une
   * sauvegarde d'avant lui, l'état se déduit de la partie une fois la guerre chargée (`staffOfOld`, dans `main.ts`)
   */
  staff: StaffState | null = 'home';
  /** Le blason du village : ses couleurs teignent les drapeaux et les troupes (sauvé ; absent : le blason par défaut) */
  blason: Blason = { ...DEFAULT_BLASON };
  /** Le joueur a vu la fenêtre du blason (choisi, ou « Plus tard ») : elle ne s'ouvre plus d'elle-même (sauvé) */
  blasonSeen = false;
  /**
   * Le début de partie choisi au lancement : le prologue guidé, ou sans guide (sauvé ; absent : une partie d'avant ce choix,
   * le tutoriel de toujours). Voir `build/prologue.ts`
   */
  guide: Guide | null = null;
  /**
   * Version du générateur de l'île principale (sauvegardée si ce n'est pas la 3) : une ancienne partie (version 1 ou 2)
   * agrandie à l'archipel garde le climat, la rivière et les biomes de son île (`mainGenOf`)
   */
  mainGen = GEN_VAR;
  /**
   * La zone de chaque île rivale (concession, tête de pont) est dans le relief : 1 sur les cartes de l'archipel créées ou
   * agrandies depuis le chantier C du nouveau monde (sauvegardé) ; 0 sur les anciennes, où elle est cherchée sur le relief
   * existant et bornée par un décor (voir `world/concession.ts`)
   */
  zoneGen: 0 | 1 = 0;
  /** âge du village quand le joueur a accepté d'explorer le monde (sauvegardé) ; null sans archipel, ou sur une carte créée en archipel */
  exploredAt: number | null = null;
  /**
   * Les étapes de l'époque moderne (aéroport, circuit automobile, centrale électrique) sont demandées pour l'âge futuriste.
   * Faux pour une partie déjà à l'époque moderne ou au-delà quand elles sont arrivées (23 nov. 2026) : elle n'est pas
   * retenue en chemin. Sauvegardé (`modern: 1` ou `0`) ; absent d'une ancienne sauvegarde : null, tranché au chargement
   * selon l'âge (`Game`, voir `modernStepsFor`)
   */
  modernSteps: boolean | null = true;
  /** le nom de l'île du joueur, choisi avec le blason (`sim/blason.ts`) ; une ancienne partie : `DEFAULT_ISLE` */
  isleName = DEFAULT_ISLE;
  /**
   * Le peuple joué, choisi au lancement et qui ne change plus (`src/civ.ts`, `docs/civ-polynesiens.md`). Sauvé s'il n'est
   * pas l'Europe ; absent (toutes les parties d'avant) : l'Europe
   */
  civ: Civ = 'europe';
  /**
   * La carte de la partie (vague 11 des Mahina) : le continent de toujours, ou l'île de lagon d'une partie mahina neuve
   * (`shapeLagoon` de `mapgen.ts` : lagon, récif, motu ; décor tropical, sans neige). Choisie à la génération, sauvée si
   * c'est le lagon ; absente (toutes les parties d'avant, mahina comprises) : le continent, qui garde son décor
   */
  carte: Carte = 'continent';
  /**
   * Pas de tropiques sur l'île principale (12 déc. 2026, demande de l'auteur) : le pendant de l'île mahina, qui n'a pas de
   * tempéré. Une case que son climat mettrait sous les tropiques y devient tempérée (marais au bord de l'eau), et le tropical
   * ne vient que du pinceau des biomes. Vrai pour une nouvelle partie européenne, sauvé (`noTropic: 1`) ; absent (toutes
   * les parties d'avant, et celles des Mahina) : l'ancienne règle, et le terrain d'une partie en cours ne bouge pas
   */
  noTropic = false;
  /**
   * L'île haute des Mahina (12 déc. 2026) : une île de lagon au relief à elle (pic volcanique, crêtes et vallées, baies et
   * caps, `world/highIsland.ts`) et non plus le continent de la graine. Sans désert ni lit de rivière (ceux du plan du
   * continent tombaient au hasard de ses pentes). Sa version (`HIGH_ISLE` pour une nouvelle partie mahina, 1 : l'île du
   * 12 déc. avant son agrandissement), sauvée (`highIsle`) ; 0 ou absent (les parties d'avant) : l'île de lagon d'avant, dont
   * le relief est sauvé et ne bouge pas
   */
  highIsle = 0;
  /** malades restés sans soins : soins en moins jusqu'à l'horloge des expéditions (`until`), voir `sim/mishaps.ts` */
  ills: { n: number; until: number }[] = [];
  /** deuils d'un village sans cimetière : bien-être en moins jusqu'à l'horloge des expéditions (`until`), voir `sim/mishaps.ts` */
  /** défunts sans sépulture : bien-être et soins en moins jusqu'au premier cimetière, voir `sim/mishaps.ts` */
  unburied = 0;
  /** les décès des derniers jours (horloge des expéditions, reposé au cimetière ou non), pour la fiche Santé */
  deaths: { at: number; rest: boolean }[] = [];
  /** la côte de l'île principale est sûre (agrandie après le 21 nov. 2026, ou réparée par `repairCoast`, voir `expand.ts`) */
  coast = 0;
  /** la mer du cadre de l'île principale est au fond du large de l'archipel (agrandie après le 12 déc. 2026, ou réparée par `repairSea`, voir `expand.ts`) */
  seaLevel = 0;
  /** le monde vient de s'agrandir : la cinématique de découverte des îles est à jouer (sauvegardé jusqu'à ce qu'elle passe) */
  reveal = false;
  /** la diplomatie de l'archipel : peuples rencontrés, allié, conflit des deux îles (sauvegardée, voir `sim/diplomacy.ts`) */
  diplo: DiploState = newDiplo();
  /** notre flotte de guerre (chantier B du nouveau monde : `sim/fleet.ts`) ; absente des anciennes sauvegardes */
  fleet: FleetState = newFleet();
  /** les routes de commerce des ports et les routes éclairées des phares (`sim/seaRoutes.ts`) ; absentes des anciennes sauvegardes */
  routes: SeaRoute[] = [];
  lit: LitRoute[] = [];

  /** Case dans le cadre de l'île principale (toujours vrai avant la version 4) */
  inMain(x: number, z: number) {
    const f = this.isles?.main;
    return !f || (x >= f.x && z >= f.z && x < f.x + f.n && z < f.z + f.n);
  }
  /**
   * Case où le joueur bâtit, trace et sculpte : son île, et l'île de son allié hors de la ville de décor (voir `allyLand.ts`).
   * Le générateur, lui, ne regarde que `inMain`
   */
  playable(x: number, z: number) {
    return this.inMain(x, z) || allyLand(this, x, z);
  }
  /** Pourquoi on ne bâtit pas sur cette case (null : on y bâtit) */
  playWhy(x: number, z: number) {
    return this.inMain(x, z) ? null : awayWhy(this, x, z);
  }
  /**
   * La garde de l'île du portail (sauvegardée) : vagues de démons repoussées, jours tenus avec ses défenses debout ; l'île est
   * sécurisée (`isleSecured`, voir `portal.ts`) quand l'un ou l'autre suffit : la condition d'âge s'y branchera
   */
  isleGuard: IsleGuard = { waves: 0 };
  /** la guerre contre les Enfers (armée, faction, vague en cours), sauvegardée telle quelle (voir `sim/war.ts`) */
  war: unknown = null;

  /**
   * Le portail s'est ouvert sans l'expédition : au bac à sable, de lui-même à l'Antiquité (voir `Sim.update`) ; ailleurs, par
   * le grand choix (« Les Enfers », ou la voie prise plus tard dans l'onglet des expéditions). Une fois ouvert, il le reste,
   * même si l'on revient en arrière
   */
  portalWoken = false;

  /** le portail est ouvert : le grand choix ou le bac à sable l'a ouvert, ou l'expédition « Le portail de l'autre rive » d'une ancienne partie a réussi (on peut bâtir sur l'île) */
  get portalOpen() { return !!this.portal && (this.portalWoken || this.exp.done.includes('portal')); }

  /** La case est sur l'île du portail ou dans ses eaux (le bras de mer qui la sépare du continent est bien plus large) */
  onPortalIsland(cx: number, cz: number) {
    const p = this.portal;
    return !!p && Math.hypot(cx + 0.5 - p.x, cz + 0.5 - p.z) <= p.r + 2;
  }

  /** La case est sous le portail lui-même (ses quatre cases autour de son centre) */
  inPortal(cx: number, cz: number) {
    const p = this.portal;
    return !!p && cx >= p.x - 1 && cx <= p.x && cz >= p.z - 1 && cz <= p.z;
  }

  /**
   * Les cases de terre de l'île du portail (null sans île) : les incursions des démons ne visent qu'elles, jamais le continent
   */
  get portalIsland(): Uint8Array | null {
    const p = this.portal;
    if (!p) return null;
    const m = new Uint8Array(N * N), R = Math.ceil(p.r + 2);
    for (let cz = p.z - R; cz < p.z + R; cz++)
      for (let cx = p.x - R; cx < p.x + R; cx++) if (this.inCells(cx, cz) && this.onPortalIsland(cx, cz) && this.cellAvg(cx, cz) > 0.05) m[this.ci(cx, cz)] = 1;
    return m;
  }

  /**
   * Règle de l'île du portail pour un bâtiment : sur l'île, seulement des défenses (tour de garde, caserne, remparts), une
   * fois le portail ouvert ; les défenses se bâtissent aussi au village ; rien sur le portail lui-même
   */
  private portalRule(kind: KindId, x: number, z: number, s: number): string | null {
    let on = 0;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      if (this.inPortal(x + i, z + j)) return tr('Le portail se dresse ici');
      if (this.onPortalIsland(x + i, z + j)) on++;
    }
    if (!on) return null;
    if (DEFENSES.includes(kind)) {
      if (on < s * s) return tr('À cheval sur le rivage de l’île : posez-le tout entier sur l’île');
      if (!this.portalOpen) return tr('Il faut d’abord ouvrir le portail (expédition « Le portail de l’autre rive »)');
    } else return tr('Sur l’île du portail, on ne bâtit que des défenses');
    return null;
  }

  /**
   * La lave recouvre la case : les arbres brûlent, le sol devient basalte puis cendre fertile ; les routes sont épargnées,
   * et, sans catastrophes naturelles, les bâtiments, champs et jardins aussi
   */
  coverLava(k: number) {
    const v = this.veg[k];
    if (this.basalt[k] >= 0.99 || this.road[k] || v >= VEG_CAVE) return;
    if (this.cellAvg(k % N, Math.floor(k / N)) < 0.05) return;
    if (this.occ[k] || v === VEG_FIELD || v === VEG_GARDEN) {
      if (!this.disasters) return;
      const b = this.buildings.get(this.occ[k]);
      if (b) { this.losses.push(tr('🌋 La lave a englouti : {name}', { name: KINDS[b.kind].names[b.age] })); this.removeBuilding(b.id); }
    }
    this.basalt[k] = 1;
    this.ash[k] = 1;
    if (v === VEG_FOREST || v === VEG_FIELD || v === VEG_GARDEN) { this.veg[k] = 0; this.version++; }
    this.markBasalt(k);
  }

  /** Recolonisation des champs de lave : `step` = part regagnée (1 = tout) */
  regrow(step: number) {
    for (let k = 0; k < N * N; k++) {
      const b = this.basalt[k];
      if (b <= 0) continue;
      const nb = Math.max(0, b - step);
      this.basalt[k] = nb;
      // l'aspect ne change que par paliers : on ne refait que les cases qui en franchissent un
      if (Math.ceil(nb * 10) !== Math.ceil(b * 10)) this.markBasalt(k);
    }
  }

  private markBasalt(k: number) {
    const cx = k % N, cz = Math.floor(k / N), r = this.basaltRect;
    this.basaltRect = r ? [Math.min(r[0], cx), Math.min(r[1], cz), Math.max(r[2], cx), Math.max(r[3], cz)] : [cx, cz, cx, cz];
    this.markVeg(cx, cz, cx, cz);
    this.vegDirty = true;
  }

  /** Relief modifié dans une zone (cases) */
  markTerrain(x0: number, z0: number, x1: number, z1: number) {
    this.terrainDirty = true;
    if (this.terrainAll) return;
    const r = this.terrainRect;
    x0 = Math.max(0, Math.floor(x0)); z0 = Math.max(0, Math.floor(z0)); x1 = Math.min(N - 1, Math.ceil(x1)); z1 = Math.min(N - 1, Math.ceil(z1));
    this.terrainRect = r ? [Math.min(r[0], x0), Math.min(r[1], z0), Math.max(r[2], x1), Math.max(r[3], z1)] : [x0, z0, x1, z1];
  }

  /** Relief modifié partout (chargement, annulation, génération) */
  markTerrainAll() { this.terrainDirty = true; this.terrainAll = true; this.terrainRect = null; }

  /** Zone de relief à refaire (null = toute la carte), remise à zéro */
  takeTerrainRect() {
    const r = this.terrainAll ? null : this.terrainRect;
    this.terrainAll = false;
    this.terrainRect = null;
    return r;
  }

  /** Abat les arbres et dégage les rochers à moins de `r` du point (x, z) (le passage d'une voie ferrée) ; vrai si l'on a dégagé */
  clearTrees(x: number, z: number, r: number) {
    let any = false;
    for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      if (!this.inCells(cx, cz)) continue;
      const k = this.ci(cx, cz), v = this.veg[k];
      if (v !== VEG_FOREST && v !== VEG_ROCKS) continue;
      // la case touche le disque : son point le plus proche du centre est à moins de r
      const px = Math.max(cx, Math.min(cx + 1, x)), pz = Math.max(cz, Math.min(cz + 1, z));
      if (Math.hypot(px - x, pz - z) > r) continue;
      this.veg[k] = 0;
      this.markVeg(cx, cz, cx, cz);
      any = true;
    }
    if (any) this.vegDirty = true;
    return any;
  }

  markVeg(x0: number, z0: number, x1: number, z1: number) {
    const r = this.vegRect;
    x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(N - 1, x1); z1 = Math.min(N - 1, z1);
    this.vegRect = r ? [Math.min(r[0], x0), Math.min(r[1], z0), Math.max(r[2], x1), Math.max(r[3], z1)] : [x0, z0, x1, z1];
  }

  vi(x: number, z: number) { return z * (N + 1) + x; }
  ci(x: number, z: number) { return z * N + x; }
  inCells(x: number, z: number) { return x >= 0 && z >= 0 && x < N && z < N; }
  h(x: number, z: number) { return this.heights[this.vi(x, z)]; }

  cellCorners(cx: number, cz: number): [number, number, number, number] {
    return [this.h(cx, cz), this.h(cx + 1, cz), this.h(cx, cz + 1), this.h(cx + 1, cz + 1)];
  }
  cellAvg(cx: number, cz: number) {
    const c = this.cellCorners(cx, cz);
    return (c[0] + c[1] + c[2] + c[3]) / 4;
  }
  cellMin(cx: number, cz: number) { return Math.min(...this.cellCorners(cx, cz)); }
  cellSlope(cx: number, cz: number) {
    const c = this.cellCorners(cx, cz);
    return Math.max(...c) - Math.min(...c);
  }

  /** Hauteur affichée exacte (mêmes triangles que le maillage du relief) */
  hAt(wx: number, wz: number): number {
    const x = Math.min(Math.max(wx, 0), N - 1e-4) * VR, z = Math.min(Math.max(wz, 0), N - 1e-4) * VR;
    const cx = Math.floor(x), cz = Math.floor(z);
    const u = x - cx, v = z - cz;
    const i = cz * VS + cx, vis = this.vis;
    const h00 = vis[i], h10 = vis[i + 1], h01 = vis[i + VS], h11 = vis[i + VS + 1];
    if (u >= v) return h00 + u * (h10 - h00) + v * (h11 - h10);
    return h00 + u * (h11 - h01) + v * (h01 - h00);
  }

  /**
   * Repère d'une entrée de grotte : pied de l'ouverture au centre de la case, tournée vers l'aval (cap = atan2(dx, dz)) ;
   * sur le plat, un cap tiré de la case
   */
  caveFrame(cx: number, cz: number, at = (x: number, z: number) => this.hAt(x, z)) {
    const x = cx + 0.5, z = cz + 0.5, e = 0.6;
    // cap tiré du relief de jeu : la butte ajoutée derrière la grotte ne le fait pas tourner
    const gx = this.rawAt(x + e, z) - this.rawAt(x - e, z), gz = this.rawAt(x, z + e) - this.rawAt(x, z - e);
    const fixed = this.caveYaw.get(cz * N + cx);
    const yaw = fixed !== undefined ? fixed : Math.hypot(gx, gz) > 0.08 ? Math.atan2(-gx, -gz) : hashCell(cx, cz) * Math.PI * 2;
    return { x, y: at(x, z), z, yaw };
  }

  /** Repère d'une faille : centrée sur sa case, orientation, longueur et profondeur tirées de la case */
  fissureFrame(cx: number, cz: number): FissureFrame {
    const h = hashCell(cx, cz);
    return { x: cx + 0.5, z: cz + 0.5, yaw: h * Math.PI, len: 7 + ((h * 7.31) % 1) * 3, width: 0.85 + ((h * 3.17) % 1) * 0.25, depth: 2.6 + ((h * 5.13) % 1) * 1.2, phase: h * 40 };
  }

  /**
   * Repère d'un volcan posé en (cx, cz) : fond du cratère, rebord, et pied du cône trouvé en descendant chaque flanc depuis le
   * rebord jusqu'à ce que le sol cesse de baisser (la taille du cône dépend du pinceau)
   */
  volcanoFrame(cx: number, cz: number): VolcanoFrame {
    const x = cx + 0.5, z = cz + 0.5;
    let foot = 0, reach = 0, rim = -Infinity, floor = Infinity;
    for (let dz = -1.2; dz <= 1.2; dz += 0.4) for (let dx = -1.2; dx <= 1.2; dx += 0.4) floor = Math.min(floor, this.hAt(x + dx, z + dz));
    for (let a = 0; a < 16; a++) {
      const ca = Math.cos((a / 16) * Math.PI * 2), sa = Math.sin((a / 16) * Math.PI * 2);
      let r = 1.5, y = -Infinity, flat = 0;
      for (const q of [1.5, 2.5, 3.5, 4.5]) { const hq = this.hAt(x + ca * q, z + sa * q); if (hq > y) { y = hq; r = q; } }
      const top = y;
      rim = Math.max(rim, y);
      while (r < VOLCANO_MAX_R) {
        const hn = this.hAt(x + ca * (r + 0.5), z + sa * (r + 0.5));
        // le rebord arasé est plat : on ne s'arrête qu'une fois descendu du sommet, ou après un long replat
        if (hn > y - 0.08) { if (top - y > 1 || ++flat > 3) break; } else flat = 0;
        y = Math.min(y, hn); r += 0.5;
      }
      foot += y; reach += r;
    }
    return { x, z, floor, rim, foot: foot / 16, r: reach / 16 + 1.5 };
  }

  /**
   * Lac de lave du volcan posé en (cx, cz), d'après le relief affiché. Il remplit la cuvette du cratère sans jamais en
   * déborder : son niveau reste sous le col le plus bas du rebord (le plus haut du sol dans chaque direction, le plus bas
   * d'entre eux) ; dans chaque direction, il s'arrête où la paroi dépasse sa surface. Un disque de rayon fixe, posé au creux,
   * sortait du cratère en l'air dès que la sculpture l'avait éventré ou comblé
   */
  lavaPool(cx: number, cz: number): LavaPool {
    const x0 = cx + 0.5, z0 = cz + 0.5, R = 6, step = 0.1;
    let x = x0, z = z0, floor = this.hAt(x, z);
    for (let dz = -1.2; dz <= 1.2; dz += 0.2) for (let dx = -1.2; dx <= 1.2; dx += 0.2) { const h = this.hAt(x0 + dx, z0 + dz); if (h < floor - 1e-4) { floor = h; x = x0 + dx; z = z0 + dz; } }
    const dirs: [number, number][] = [];
    let spill = Infinity;
    for (let a = 0; a < POOL_DIRS; a++) {
      const ca = Math.cos((a / POOL_DIRS) * Math.PI * 2), sa = Math.sin((a / POOL_DIRS) * Math.PI * 2);
      dirs.push([ca, sa]);
      let top = -Infinity;
      for (let r = step; r <= R; r += step) top = Math.max(top, this.hAt(x + ca * r, z + sa * r));
      spill = Math.min(spill, top);
    }
    // la lave remplit un peu la cuvette (un lac plutôt qu'une flaque), jamais jusqu'au col
    const level = Math.min(floor + 0.3, spill - 0.08);
    if (level < floor + 0.05) return { x, z, floor, level: floor + 0.03, reach: dirs.map(() => 0.35), vent: true };
    // (un peu sous la paroi, pour ne pas laisser de jour entre la lave et la roche)
    const reach = dirs.map(([ca, sa]) => { let r = step; while (r < R && this.hAt(x + ca * r, z + sa * r) < level) r += step; return r + 0.05; });
    return { x, z, floor, level, reach, vent: false };
  }

  /** Volcan dont le cône couvre le point : sa case, ou -1 */
  volcanoAt(x: number, z: number) {
    const cx = Math.floor(x), cz = Math.floor(z), R = Math.ceil(VOLCANO_MAX_R);
    let best = -1, bd = Infinity;
    for (let kz = Math.max(0, cz - R); kz <= Math.min(N - 1, cz + R); kz++)
      for (let kx = Math.max(0, cx - R); kx <= Math.min(N - 1, cx + R); kx++) {
        if (this.veg[kz * N + kx] !== VEG_VOLCANO) continue;
        const d = Math.hypot(x - kx - 0.5, z - kz - 0.5);
        if (d < bd && d < this.volcanoFrame(kx, kz).r * 0.85) { bd = d; best = kz * N + kx; }
      }
    return best;
  }

  /** Cases couvertes par la grotte ou la faille posée en (cx, cz) */
  decorCells(cx: number, cz: number, type: number): number[] {
    const out: number[] = [];
    if (type === VEG_CAVE) {
      // butte centrée un peu en retrait de l'ouverture
      const f = this.caveFrame(cx, cz, (x, z) => this.rawAt(x, z));
      const mx = f.x - Math.sin(f.yaw) * 0.35, mz = f.z - Math.cos(f.yaw) * 0.35;
      for (let z = cz - 2; z <= cz + 2; z++)
        for (let x = cx - 2; x <= cx + 2; x++) if (Math.hypot(x + 0.5 - mx, z + 0.5 - mz) < CAVE_R + 0.5) out.push(z * N + x);
    } else if (type === VEG_FISSURE) {
      const f = this.fissureFrame(cx, cz), c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      for (let z = cz - 7; z <= cz + 7; z++)
        for (let x = cx - 7; x <= cx + 7; x++) {
          // repère de la faille : u le long, v en travers
          const dx = x + 0.5 - f.x, dz = z + 0.5 - f.z, u = dx * c + dz * s, v = -dx * s + dz * c;
          if (Math.abs(u) > f.len / 2 + 0.3) continue;
          const [off, hw] = fissureAt(f, u);
          if (Math.abs(v - off) < hw + 0.6) out.push(z * N + x);
        }
    }
    return out;
  }

  /** Cases couvertes par le grand arbre (rien s'il n'a pas de place) */
  giantCells(k = this.giant): number[] {
    if (k < 0 || k >= N * N) return [];
    const cx = k % N, cz = Math.floor(k / N), r = Math.ceil(GIANT_R), out: number[] = [];
    for (let z = cz - r; z <= cz + r; z++)
      for (let x = cx - r; x <= cx + r; x++) if (this.inCells(x, z) && Math.hypot(x - cx, z - cz) <= GIANT_R) out.push(z * N + x);
    return out;
  }

  /** La case est-elle sous le grand arbre ? */
  underGiant(cx: number, cz: number) { return this.inCells(cx, cz) && this.decor[this.ci(cx, cz)] === VEG_GIANT; }

  /** Emprise libre pour une grotte ou une faille : sur la terre ferme, sans bâtiment, route ni autre décor */
  decorFits(cx: number, cz: number, type: number) {
    const self = cz * N + cx;
    for (const k of this.decorCells(cx, cz, type)) {
      const x = k % N, z = Math.floor(k / N);
      if (x < 1 || z < 1 || x > N - 2 || z > N - 2) return false;
      if (this.foot[k] || this.road[k] || this.cellAvg(x, z) < 0.15) return false;
      if (k !== self && (this.decor[k] || this.veg[k] >= VEG_CAVE)) return false;
    }
    return true;
  }

  /** Entrée du souterrain (grotte ou faille) dont l'emprise couvre le point : sa case (pour un ravin, celle du point), ou -1 */
  entranceAt(x: number, z: number) {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!this.inCells(cx, cz) || !this.decor[cz * N + cx]) return -1;
    if (this.rift[cz * N + cx]) return cz * N + cx;
    let best = -1, bd = Infinity;
    for (let dz = -7; dz <= 7; dz++)
      for (let dx = -7; dx <= 7; dx++) {
        const kx = cx + dx, kz = cz + dz;
        if (!this.inCells(kx, kz)) continue;
        const t = this.veg[kz * N + kx];
        if ((t !== VEG_CAVE && t !== VEG_FISSURE) || !this.decorCells(kx, kz, t).includes(cz * N + cx)) continue;
        if (Math.hypot(dx, dz) < bd) { bd = Math.hypot(dx, dz); best = kz * N + kx; }
      }
    return best;
  }

  /** Cases d'une végétation donnée à moins de `r` cases d'une emprise */
  vegAround(x: number, z: number, s: number, r: number, type: number) {
    let n = 0;
    for (let cz = z - r; cz < z + s + r; cz++) for (let cx = x - r; cx < x + s + r; cx++) if (this.inCells(cx, cz) && this.veg[cz * N + cx] === type) n++;
    return n;
  }

  /** Entrée (grotte ou faille) la plus proche, à deux cases au plus d'une emprise posée en (x, z), ou -1 (le lieu des expéditions vers une grotte) */
  outpostEntrance(x: number, z: number, s = 2) {
    let best = -1, bd = Infinity;
    for (let cz = z - 2; cz < z + s + 2; cz++)
      for (let cx = x - 2; cx < x + s + 2; cx++) {
        if (!this.inCells(cx, cz) || !this.decor[cz * N + cx]) continue;
        const e = this.entranceAt(cx + 0.5, cz + 0.5);
        if (e < 0) continue;
        const d = Math.hypot((e % N) + 0.5 - x - s / 2, Math.floor(e / N) + 0.5 - z - s / 2);
        if (d < bd) { bd = d; best = e; }
      }
    return best;
  }

  /** Recalcule l'emprise des grottes et des failles (les cases des ravins, et celle d'une faille d'un clic pas encore convertie) */
  computeDecor() {
    this.decor.fill(0);
    for (const c of this.giantCells()) this.decor[c] = VEG_GIANT;
    for (let k = 0; k < N * N; k++) {
      if (this.rift[k]) this.decor[k] = VEG_FISSURE;
      const t = this.veg[k];
      if (t !== VEG_CAVE && t !== VEG_FISSURE) continue;
      for (const c of this.decorCells(k % N, Math.floor(k / N), t)) if (c >= 0 && c < N * N) this.decor[c] = t;
    }
  }

  // ---------- Failles (ravins creusés au pinceau) ----------

  /** Une case peut-elle devenir un ravin ? Terre ferme, loin du bord, sans bâtiment, route, lac, grotte ni autre décor unique */
  riftFits(cx: number, cz: number) {
    if (cx < 1 || cz < 1 || cx > N - 2 || cz > N - 2) return false;
    const k = this.ci(cx, cz);
    if (this.foot[k] || this.road[k] || this.lake[k] || this.veg[k] >= VEG_CAVE || (this.decor[k] && !this.rift[k])) return false;
    return this.cellAvg(cx, cz) >= 0.15;
  }

  /** Creuse la case en ravin (sa végétation disparaît) ; vrai si elle ne l'était pas encore */
  digRift(cx: number, cz: number): boolean {
    if (!this.riftFits(cx, cz) || this.rift[this.ci(cx, cz)]) return false;
    const k = this.ci(cx, cz);
    this.rift[k] = 1;
    this.decor[k] = VEG_FISSURE;
    this.veg[k] = 0;
    this.riftChanged(cx, cz, cx, cz);
    return true;
  }

  /** Comble une case de ravin ; vrai si elle en était une */
  fillRift(cx: number, cz: number): boolean {
    if (!this.inCells(cx, cz) || !this.rift[this.ci(cx, cz)]) return false;
    const k = this.ci(cx, cz);
    this.rift[k] = 0;
    // (une case de ravin n'est jamais dans l'emprise d'une grotte : `riftFits`)
    this.decor[k] = 0;
    this.riftChanged(cx, cz, cx, cz);
    return true;
  }

  /** Le ravin a changé dans la zone : son creux (calculé jusqu'à trois cases de ses bords) et la végétation se refont */
  private riftChanged(x0: number, z0: number, x1: number, z1: number) {
    this.markTerrain(x0 - 3, z0 - 3, x1 + 3, z1 + 3);
    this.markVeg(x0 - 2, z0 - 2, x1 + 2, z1 + 2);
    this.vegDirty = true;
    this.version++;
  }

  /**
   * Pinceau Faille : creuse en ravin les cases dont le centre est à moins de `hw` du segment A → B (le trajet du pointeur
   * entre deux images : pas de trou dans le ravin quand on glisse vite) ; `ok` écarte d'autres cases (les torrents). Nombre de
   * cases creusées
   */
  digRiftAlong(ax: number, az: number, bx: number, bz: number, hw: number, ok?: (k: number) => boolean): number {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let n = 0;
    for (let cz = Math.floor(Math.min(az, bz) - hw); cz <= Math.ceil(Math.max(az, bz) + hw); cz++)
      for (let cx = Math.floor(Math.min(ax, bx) - hw); cx <= Math.ceil(Math.max(ax, bx) + hw); cx++) {
        const px = cx + 0.5, pz = cz + 0.5, t = l2 > 1e-9 ? Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
        if (Math.hypot(px - ax - dx * t, pz - az - dz * t) > hw || !this.inCells(cx, cz)) continue;
        if (ok && !ok(this.ci(cx, cz))) continue;
        if (this.digRift(cx, cz)) n++;
      }
    return n;
  }

  /** Ravins : les groupes de cases de ravin qui se touchent (même par un coin) */
  riftGroups(): number[][] {
    const seen = new Uint8Array(N * N), out: number[][] = [];
    for (let k0 = 0; k0 < N * N; k0++) {
      if (!this.rift[k0] || seen[k0]) continue;
      const group = [k0];
      seen[k0] = 1;
      for (let i = 0; i < group.length; i++) {
        const k = group[i], x = k % N, z = Math.floor(k / N);
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const j = (z + dz) * N + x + dx;
          if (this.inCells(x + dx, z + dz) && this.rift[j] && !seen[j]) { seen[j] = 1; group.push(j); }
        }
      }
      out.push(group);
    }
    return out;
  }

  /** Le milieu d'un ravin (voir `riftGroups`) : sa case la plus proche du centre de ses cases */
  riftMid(g: number[]): number {
    let sx = 0, sz = 0;
    for (const k of g) { sx += k % N; sz += Math.floor(k / N); }
    sx /= g.length; sz /= g.length;
    return g.reduce((b, k) => (Math.hypot((k % N) - sx, Math.floor(k / N) - sz) < Math.hypot((b % N) - sx, Math.floor(b / N) - sz) ? k : b));
  }

  /** L'entrée de chaque ravin (le monde souterrain, les tanières d'ours) : son milieu */
  riftEntrances(): number[] { return this.riftGroups().map((g) => this.riftMid(g)); }

  /** Comble tout le ravin dont la case fait partie (Démolir d'un clic) ; nombre de cases comblées */
  fillRiftGroup(k: number): number {
    const g = this.riftGroups().find((q) => q.includes(k));
    if (!g) return 0;
    for (const c of g) this.fillRift(c % N, Math.floor(c / N));
    return g.length;
  }

  /**
   * Une faille de la forme d'avant le pinceau (sillon sinueux tiré de la case, voir `fissureFrame`) posée en (cx, cz) :
   * l'emprise qu'elle avait devient un ravin. Sert aux failles de la carte et à convertir celles des anciennes parties ; false
   * si elle ne tient pas (mêmes règles que la faille d'un clic : sol assez plat, emprise libre)
   */
  stampFissure(cx: number, cz: number): boolean {
    if (!this.inCells(cx, cz)) return false;
    const k = this.ci(cx, cz);
    if (this.foot[k] || this.road[k] || this.rift[k] || !this.vegFits(VEG_FISSURE, this.cellAvg(cx, cz), this.cellSlope(cx, cz), true) || !this.decorFits(cx, cz, VEG_FISSURE)) return false;
    for (const c of this.decorCells(cx, cz, VEG_FISSURE)) { this.rift[c] = 1; this.decor[c] = VEG_FISSURE; }
    // (la case du milieu portait la faille : comme avant, sa végétation disparaît ; celle de l'emprise reste, cachée)
    this.veg[k] = 0;
    this.riftChanged(cx - 7, cz - 7, cx + 7, cz + 7);
    return true;
  }

  /**
   * Profondeur dans le ravin du point (x, z) : sa distance (en cases, jusqu'à 3) à la plus proche case qui n'est pas un ravin ;
   * 0 hors d'un ravin et sur ses bords
   */
  riftInner(x: number, z: number): number {
    const cx = Math.floor(x), cz = Math.floor(z);
    // le point doit être à l'intérieur : toutes les cases qui le touchent (un sommet touche quatre cases) sont du ravin
    const xs = x === cx ? [cx - 1, cx] : [cx], zs = z === cz ? [cz - 1, cz] : [cz];
    for (const qz of zs) for (const qx of xs) if (!this.inCells(qx, qz) || !this.rift[qz * N + qx]) return 0;
    let d = 3;
    for (let qz = cz - 3; qz <= cz + 3; qz++)
      for (let qx = cx - 3; qx <= cx + 3; qx++) {
        if (this.inCells(qx, qz) && this.rift[qz * N + qx]) continue;
        const ex = Math.max(qx - x, 0, x - qx - 1), ez = Math.max(qz - z, 0, z - qz - 1);
        d = Math.min(d, Math.hypot(ex, ez));
      }
    return d;
  }

  /** Hauteur brute de la grille de jeu (mêmes triangles que hAt) : utilisable avant le calcul du relief affiché */
  rawAt(wx: number, wz: number): number {
    const x = Math.min(Math.max(wx, 0), N - 1e-4), z = Math.min(Math.max(wz, 0), N - 1e-4);
    const cx = Math.floor(x), cz = Math.floor(z), u = x - cx, v = z - cz;
    const h00 = this.h(cx, cz), h10 = this.h(cx + 1, cz), h01 = this.h(cx, cz + 1), h11 = this.h(cx + 1, cz + 1);
    if (u >= v) return h00 + u * (h10 - h00) + v * (h11 - h10);
    return h00 + u * (h11 - h01) + v * (h01 - h00);
  }

  /** Recalcule le relief affiché : suréchantillonnage puis flou binomial, sauf sous les bâtiments ; sommets et falaises gardent leurs arêtes */
  updateVis(rect: [number, number, number, number] | null = null) {
    this.computeBiomes(rect);
    this.computeDecor();
    // fenêtre recalculée (sous-sommets) : la zone retouchée et deux cases de marge (lissage) ; plus large, la fenêtre de calcul,
    // qui rétrécit d'un sommet à chaque passe de lissage pour que l'intérieur soit exact
    let ix0 = 0, iz0 = 0, ix1 = VS - 1, iz1 = VS - 1;
    if (rect) {
      ix0 = Math.max(0, (rect[0] - 2) * VR); iz0 = Math.max(0, (rect[1] - 2) * VR);
      ix1 = Math.min(VS - 1, (rect[2] + 3) * VR); iz1 = Math.min(VS - 1, (rect[3] + 3) * VR);
    }
    this.visWindow = [ix0, iz0, ix1, iz1];
    const grow = (v: number, d: number) => Math.min(VS - 1, Math.max(0, v + d));
    const ox0 = grow(ix0, -VIS_PASSES), oz0 = grow(iz0, -VIS_PASSES), ox1 = grow(ix1, VIS_PASSES), oz1 = grow(iz1, VIS_PASSES);
    const vis = this.vis, A = this.visWork, tmp = this.visTmp, pin = this.visPin, up = this.visUp;
    for (let z = oz0; z <= oz1; z++)
      for (let x = ox0; x <= ox1; x++) {
        const ix = Math.min(N - 1, Math.floor(x / VR)), iz = Math.min(N - 1, Math.floor(z / VR));
        const u = x / VR - ix, v = z / VR - iz;
        const a = this.h(ix, iz) + (this.h(ix + 1, iz) - this.h(ix, iz)) * u;
        const b = this.h(ix, iz + 1) + (this.h(ix + 1, iz + 1) - this.h(ix, iz + 1)) * u;
        const i = z * VS + x;
        A[i] = up[i] = a + (b - a) * v;
        pin[i] = 0;
      }
    // sous les bâtiments, le sol reste à plat
    for (let cz = Math.max(0, Math.floor(oz0 / VR) - 1); cz <= Math.min(N - 1, Math.ceil(oz1 / VR)); cz++)
      for (let cx = Math.max(0, Math.floor(ox0 / VR) - 1); cx <= Math.min(N - 1, Math.ceil(ox1 / VR)); cx++) {
        if (!this.occ[this.ci(cx, cz)] || this.freeCells.has(this.occ[this.ci(cx, cz)])) continue;
        for (let z = Math.max(oz0, cz * VR); z <= Math.min(oz1, (cz + 1) * VR); z++)
          for (let x = Math.max(ox0, cx * VR); x <= Math.min(ox1, (cx + 1) * VR); x++) pin[z * VS + x] = 1;
      }
    // (un bâtiment libre : les sous-sommets sous son carré et juste autour, coins compris, à la hauteur où il se pose, quel que
    // soit l'angle des cases ; entre deux voisins, le plus proche l'emporte, et le sol d'un bâtiment de la grille ne bouge pas)
    const near = new Map<number, number>();
    for (const id of this.freeCells.keys()) {
      const b = this.buildings.get(id);
      if (!b) continue;
      const p = poseOf(b), [x0, z0, x1, z1] = boundsOf(p, FLAT_REACH), level = this.groundOf(b);
      for (let z = Math.max(oz0, z0 * VR); z <= Math.min(oz1, (z1 + 1) * VR); z++)
        for (let x = Math.max(ox0, x0 * VR); x <= Math.min(ox1, (x1 + 1) * VR); x++)
          {
            const i = z * VS + x, d = distTo(p, x / VR, z / VR), was = near.get(i);
            if (d > FLAT_REACH || (was === undefined ? pin[i] : was <= d)) continue;
            near.set(i, d); pin[i] = 1; A[i] = up[i] = level;
          }
    }
    // passes de lissage binomial ; au bord de la carte, la fenêtre ne rétrécit pas (voisins répétés)
    for (let pass = 1; pass <= VIS_PASSES; pass++) {
      const rx0 = ox0 === 0 ? 0 : ox0 + pass, rz0 = oz0 === 0 ? 0 : oz0 + pass;
      const rx1 = ox1 === VS - 1 ? VS - 1 : ox1 - pass, rz1 = oz1 === VS - 1 ? VS - 1 : oz1 - pass;
      for (let z = Math.max(0, rz0 - 1); z <= Math.min(VS - 1, rz1 + 1); z++) {
        const row = z * VS;
        tmp.set(A.subarray(row + Math.max(0, rx0 - 1), row + Math.min(VS - 1, rx1 + 1) + 1), row + Math.max(0, rx0 - 1));
      }
      for (let z = rz0; z <= rz1; z++)
        for (let x = rx0; x <= rx1; x++) {
          const i = z * VS + x;
          if (pin[i]) continue;
          const xl = x > 0 ? i - 1 : i, xr = x < VS - 1 ? i + 1 : i;
          const zu = z > 0 ? -VS : 0, zd = z < VS - 1 ? VS : 0;
          A[i] = (4 * tmp[i] + 2 * (tmp[xl] + tmp[xr] + tmp[i + zu] + tmp[i + zd])
            + tmp[xl + zu] + tmp[xr + zu] + tmp[xl + zd] + tmp[xr + zd]) / 16;
        }
    }
    // le lissage s'estompe en altitude (crêtes franches) et au bord des à-pics (falaises verticales)
    for (let z = iz0; z <= iz1; z++)
      for (let x = ix0; x <= ix1; x++) {
        const i = z * VS + x;
        if (!pin[i]) {
          let drop = 0;
          if (x > 0) drop = Math.max(drop, Math.abs(up[i] - up[i - 1]));
          if (x < VS - 1) drop = Math.max(drop, Math.abs(up[i] - up[i + 1]));
          if (z > 0) drop = Math.max(drop, Math.abs(up[i] - up[i - VS]));
          if (z < VS - 1) drop = Math.max(drop, Math.abs(up[i] - up[i + VS]));
          const a = Math.min(1, Math.max(0, (up[i] - 3) / 3)), c = Math.min(1, Math.max(0, (drop - 0.35) / 0.35));
          const k = Math.max(a * a * (3 - 2 * a) * 0.7, c * c * (3 - 2 * c) * 0.9);
          if (k > 0) A[i] += (up[i] - A[i]) * k;
        }
        vis[i] = A[i];
      }
    this.terraceCanyon(ix0, iz0, ix1, iz1);
    this.carveRavines(ix0, iz0, ix1, iz1);
    this.raiseCaveKnolls(ix0, iz0, ix1, iz1);
    this.visVersion++;
  }

  /**
   * Gradins du canyon (cartes de la version 3 et plus, cases peintes en désert par le générateur) : le relief y monte en
   * rampes droites, dont les courbes de niveau suivent le tracé ; au sous-sommet, chaque marche devient une falaise, avec un
   * talus d'éboulis à son pied et un replat en haut. Les bords suivent ainsi des courbes, pas les angles droits de la grille
   */
  private terraceCanyon(wx0: number, wz0: number, wx1: number, wz1: number) {
    if (this.gen < GEN_VAR || !this.biomePaint.includes(BIOME_DESERT + 1)) return;
    const vis = this.vis, up = this.visUp, C = CANYON, steps = [[C.floor, C.bench], [C.foot, C.rim]];
    // part des cases peintes en désert autour d'un point (3 × 3 cases, interpolée) : pas de bord net le long des cases
    const paint = (cx: number, cz: number) => {
      let n = 0;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = Math.min(N - 1, Math.max(0, cx + dx)), z = Math.min(N - 1, Math.max(0, cz + dz));
          if (this.biomePaint[z * N + x] === BIOME_DESERT + 1) n++;
        }
      return n / 9;
    };
    const mask = (px: number, pz: number) => {
      const x = px - 0.5, z = pz - 0.5, cx = Math.floor(x), cz = Math.floor(z), u = x - cx, v = z - cz;
      return (paint(cx, cz) * (1 - u) + paint(cx + 1, cz) * u) * (1 - v) + (paint(cx, cz + 1) * (1 - u) + paint(cx + 1, cz + 1) * u) * v;
    };
    for (let z = wz0; z <= wz1; z++)
      for (let x = wx0; x <= wx1; x++) {
        const i = z * VS + x, h = vis[i];
        if (this.visPin[i] || h <= C.floor || h >= C.rim) continue;
        // seulement sur les rampes des marches (pente d'au moins 0,5, mesurée sur une case de part et d'autre : un poids qui
        // suivrait la pente de près bosselerait les pentes moyennes) ; pas de cuvette sur les pentes douces
        const xl = Math.max(0, x - VR), xr = Math.min(VS - 1, x + VR), zu = Math.max(0, z - VR), zd = Math.min(VS - 1, z + VR);
        const gx = (up[z * VS + xr] - up[z * VS + xl]) * VR / (xr - xl), gz = (up[zd * VS + x] - up[zu * VS + x]) * VR / (zd - zu);
        const s = smoothstep(0.5, 0.72, Math.hypot(gx, gz));
        if (s <= 0) continue;
        const m = mask(x / VR, z / VR) * s;
        if (m <= 0) continue;
        for (const [lo, hi] of steps) {
          if (h <= lo || h >= hi) continue;
          const t = (h - lo) / (hi - lo), g = 0.12 * smoothstep(0, 0.35, t) + 0.88 * smoothstep(0.3, 0.78, t);
          vis[i] = h + (lo + (hi - lo) * g - h) * m;
        }
      }
  }

  /**
   * Grottes : butte de terre derrière l'ouverture (nulle au seuil), qui recouvre le dos du rocher ; seule la façade rocheuse
   * et son arche dépassent, comme creusées dans la colline
   */
  private raiseCaveKnolls(wx0: number, wz0: number, wx1: number, wz1: number) {
    const vis = this.vis, H = 1.2;
    for (let k = 0; k < N * N; k++) {
      if (this.veg[k] !== VEG_CAVE) continue;
      const cx = k % N, cz = Math.floor(k / N), f = this.caveFrame(cx, cz, (x, z) => this.rawAt(x, z));
      const c = Math.cos(f.yaw), s = Math.sin(f.yaw), R = 4;
      for (let z = Math.max(wz0, Math.floor((f.z - R) * VR)); z <= Math.min(wz1, Math.ceil((f.z + R) * VR)); z++)
        for (let x = Math.max(wx0, Math.floor((f.x - R) * VR)); x <= Math.min(wx1, Math.ceil((f.x + R) * VR)); x++) {
          // repère de la grotte : lx de côté, lz vers l'avant (l'ouverture)
          const dx = x / VR - f.x, dz = z / VR - f.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
          const back = smooth01(0, -0.65, lz) * (1 - smooth01(-1.8, -3, lz)), side = 1 - smooth01(1.1, 2.3, Math.abs(lx));
          // le sol des bâtiments voisins reste à plat
          if (back * side > 0 && !this.visPin[z * VS + x]) vis[z * VS + x] += H * back * side;
        }
    }
  }

  /**
   * Failles : ravins façon Minecraft creusés dans le relief affiché, après le lissage pour garder des parois presque verticales.
   * Chaque sous-sommet au cœur d'un ravin descend selon sa distance au bord (`riftInner`) : la paroi tombe sur un peu plus
   * d'une demi-case, le fond est à pleine profondeur (2,4 à 3,8, qui ondule le long du ravin). Le sol de jeu (cases) ne change
   * pas ; le fond peut descendre sous le niveau de la mer sans se remplir d'eau
   */
  private carveRavines(wx0: number, wz0: number, wx1: number, wz1: number) {
    const vis = this.vis, rv = this.ravine;
    for (let z = wz0; z <= wz1; z++) rv.fill(0, z * VS + wx0, z * VS + wx1 + 1);
    if (!this.rift.includes(1)) return;
    for (let z = wz0; z <= wz1; z++)
      for (let x = wx0; x <= wx1; x++) {
        const px = x / VR, pz = z / VR, i = z * VS + x;
        if (!this.rift[Math.min(N - 1, Math.floor(pz)) * N + Math.min(N - 1, Math.floor(px))] || this.visPin[i]) continue;
        const d = smooth01(0, 0.6, this.riftInner(px, pz));
        if (d <= 0) continue;
        vis[i] -= (2.4 + 1.4 * valueNoise(px * 0.3, pz * 0.3)) * d;
        rv[i] = d;
      }
  }

  isWaterCell(cx: number, cz: number) { return this.cellAvg(cx, cz) < 0.08; }

  /** Eau libre au point (x, z) : le sol affiché passe sous `depth`, hors du ravin d'une faille (son fond reste à sec) */
  seaAt(wx: number, wz: number, depth: number) {
    const x = Math.round(Math.min(Math.max(wx, 0), N) * VR), z = Math.round(Math.min(Math.max(wz, 0), N) * VR);
    return this.hAt(wx, wz) < depth && this.ravine[z * VS + x] <= 0.02;
  }

  biomeAt(x: number, z: number) {
    const cx = Math.min(N - 1, Math.max(0, Math.floor(x))), cz = Math.min(N - 1, Math.max(0, Math.floor(z)));
    return this.biome[cz * N + cx];
  }

  /**
   * Biomes : la température monte du nord au sud et vers l'est, et baisse avec l'altitude (taïga sur les sommets),
   * l'humidité monte près de l'eau ; le côté chaud se partage entre désert (sec) et tropiques (humide),
   * les basses terres humides au bord de l'eau deviennent des marais
   */
  /**
   * Biomes de chaque case ; `rect` (cases, bornes incluses) : seule cette zone a changé de relief. Si aucune case n'y a
   * changé d'état (eau ou terre), les distances à l'eau restent bonnes partout : seuls les biomes de la zone sont refaits
   * (sur un grand village, tout refaire à chaque bâtiment posé coûtait un à-coup)
   */
  computeBiomes(rect: [number, number, number, number] | null = null) {
    const key = `${this.mapId}|${this.seed}|${this.gen}|${this.mainGen}|${this.isles?.kind ?? ''}|${this.highIsle ? 1 : 0}`;
    if (key !== this.climateKey) {
      this.climateKey = key;
      fillClimate(this.gen, this.seed, N, this.temp, this.wet, this.mainGen, this.isles);
      fillRiverBed(this.gen, this.seed, N, this.bed, this.mainGen);
      if (this.highIsle) this.bed.fill(0);
      rect = null;
    }
    const dist = this.waterDist;
    let x0 = 0, z0 = 0, x1 = N - 1, z1 = N - 1;
    if (rect && this.biomesDone) {
      x0 = Math.max(0, rect[0] - 1); z0 = Math.max(0, rect[1] - 1); x1 = Math.min(N - 1, rect[2] + 1); z1 = Math.min(N - 1, rect[3] + 1);
      for (let cz = z0; cz <= z1 && rect; cz++) for (let cx = x0; cx <= x1; cx++) if (this.isWaterCell(cx, cz) !== (dist[cz * N + cx] === 0)) { rect = null; break; }
    } else rect = null;
    if (!rect) {
      x0 = 0; z0 = 0; x1 = N - 1; z1 = N - 1;
      // distance à l'eau : parcours en largeur depuis les cases d'eau
      const queue = new Int32Array(N * N);
      let head = 0, tail = 0;
      for (let k = 0; k < N * N; k++) {
        if (this.isWaterCell(k % N, Math.floor(k / N))) { dist[k] = 0; queue[tail++] = k; } else dist[k] = 255;
      }
      while (head < tail) {
        const k = queue[head++], cx = k % N, cz = Math.floor(k / N), d = dist[k];
        if (d >= 12) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = cx + dx, z = cz + dz;
          if (!this.inCells(x, z) || dist[z * N + x] <= d + 1) continue;
          dist[z * N + x] = d + 1;
          queue[tail++] = z * N + x;
        }
      }
      this.biomesDone = true;
    }
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const k = cz * N + cx, h = this.cellAvg(cx, cz), d = dist[k];
      const t = this.temp[k] - Math.max(0, h - 2.6) * 0.22;
      const m = this.wet[k] + (d <= 2 ? 0.25 : d <= 5 ? 0.1 : 0);
      let b = BIOME_TEMPERATE;
      if (t < -0.36) b = BIOME_TAIGA;
      else if (t > 0.3) b = m < 0.08 ? BIOME_DESERT : BIOME_TROPICAL;
      else if (m > 0.32 && h < 1.4 && d <= 4) b = BIOME_MARSH;
      if (b === BIOME_TROPICAL && this.noTropic && this.inMain(cx, cz)) b = m > 0.32 && h < 1.4 && d <= 4 ? BIOME_MARSH : BIOME_TEMPERATE;
      if (b === BIOME_DESERT && this.highIsle && this.inMain(cx, cz)) b = BIOME_TEMPERATE;
      if (rect && this.islet[k] && (b === BIOME_DESERT || b === BIOME_TROPICAL)) b = this.islet[k] - 1;
      const f = this.biomePaint[k];
      this.biome[k] = f ? f - 1 : b;
    }
    // (la carte figée de la version 1 garde ses biomes d'origine)
    if (!rect && this.gen !== GEN_FIXED && !(this.isles && this.mainGen === GEN_FIXED)) this.fixIslets();
  }

  /**
   * Petites taches de climat chaud : le bruit de température franchit le seuil des tropiques ou du désert par endroits, en
   * plein pays tempéré, et y faisait pousser des palmiers sans neige au milieu d'une forêt enneigée. Une tache tropicale ou
   * désertique de moins de `ISLET_MIN` cases de terre prend le biome le plus fréquent autour d'elle, sauf l'oasis (tache
   * tropicale entourée surtout de désert) et les îles (aucune terre voisine). Les cases peintes au pinceau ne bougent pas.
   * Pas sur la carte figée de la version 1
   */
  private fixIslets() {
    const land = (k: number) => !this.isWaterCell(k % N, Math.floor(k / N));
    this.islet.fill(0);
    // (plusieurs passes : un petit désert fondu dans le tempéré peut laisser seule une oasis voisine)
    for (let pass = 0, changed = true; changed && pass < 4; pass++) {
      changed = false;
      const seen = new Uint8Array(N * N);
      for (let k0 = 0; k0 < N * N; k0++) {
        const b = this.biome[k0];
        if (seen[k0] || (b !== BIOME_DESERT && b !== BIOME_TROPICAL) || this.biomePaint[k0] || !land(k0)) continue;
        const cells = [k0], nb = [0, 0, 0, 0, 0];
        seen[k0] = 1;
        for (let i = 0; i < cells.length; i++) {
          const cx = cells[i] % N, cz = Math.floor(cells[i] / N);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const x = cx + dx, z = cz + dz;
            if (!this.inCells(x, z)) continue;
            const j = z * N + x;
            if (!land(j)) continue;
            if (this.biome[j] === b && !this.biomePaint[j]) { if (!seen[j]) { seen[j] = 1; cells.push(j); } } else nb[this.biome[j]]++;
          }
        }
        if (cells.length >= ISLET_MIN) continue;
        let best = -1;
        for (let o = 0; o < 5; o++) if (o !== b && nb[o] > 0 && (best < 0 || nb[o] > nb[best])) best = o;
        if (best < 0 || (b === BIOME_TROPICAL && best === BIOME_DESERT)) continue;
        for (const k of cells) { this.biome[k] = best; this.islet[k] = best + 1; }
        changed = true;
      }
    }
  }

  /** Peint le biome d'une case (null : la case retrouve celui de son climat) ; true si quelque chose change */
  paintBiome(cx: number, cz: number, b: number | null) {
    if (!this.inCells(cx, cz) || !this.playable(cx, cz)) return false;
    const k = this.ci(cx, cz), v = b === null ? 0 : b + 1;
    if (this.biomePaint[k] === v) return false;
    this.biomePaint[k] = v;
    return true;
  }

  /** Après des coups de pinceau de biome dans une zone (cases) : le sol se reteinte, la végétation et les routes se refont */
  biomesChanged(x0: number, z0: number, x1: number, z1: number) {
    this.computeBiomes();
    this.markTerrain(x0 - 2, z0 - 2, x1 + 2, z1 + 2);
    this.markVeg(Math.max(0, x0 - 1), Math.max(0, z0 - 1), Math.min(N - 1, x1 + 1), Math.min(N - 1, z1 + 1));
    this.vegDirty = true;
    this.biomeVersion++;
    this.version++;
  }

  // ---------- Bâtiments posés librement (hors de la grille, voir `build/pose.ts`) ----------
  /** Par case, les bâtiments libres qui la touchent ; par bâtiment libre, les cases qu'il tient dans `occ` ; par case, celui dont la porte y donne */
  private freeAt = new Map<number, number[]>();
  private freeCells = new Map<number, number[]>();
  private freeDoor = new Map<number, number[]>();

  /**
   * Inscrit le bâtiment dans les cases. Sur la grille, son carré ; libre, les cases où il est pour de bon (`cellsDeep`), hors des
   * rues, et toujours une au moins : à défaut, la plus proche de son centre (prise au besoin à un voisin libre qui en a d'autres)
   */
  private occupy(b: Building) {
    const under = isFree(b) ? cellsUnder(poseOf(b)) : this.square(b.x, b.z, sizeOf(b));
    for (const [x, z] of under) if (this.inCells(x, z)) this.foot[this.ci(x, z)]++;
    if (!isFree(b)) { for (const [x, z] of under) this.occ[this.ci(x, z)] = b.id; return; }
    const p = poseOf(b), ks = under.filter(([x, z]) => this.inCells(x, z)).map(([x, z]) => this.ci(x, z));
    for (const k of ks) { const l = this.freeAt.get(k); if (l) l.push(b.id); else this.freeAt.set(k, [b.id]); }
    let mine = cellsDeep(p).filter(([x, z]) => this.inCells(x, z)).map(([x, z]) => this.ci(x, z)).filter((k) => !this.occ[k] && !this.road[k]);
    if (!mine.length) {
      const k = this.lastCell(p);
      if (k >= 0) {
        const o = this.freeCells.get(this.occ[k]);
        if (o) this.freeCells.set(this.occ[k], o.filter((c) => c !== k));
        mine = [k];
      }
    }
    for (const k of mine) this.occ[k] = b.id;
    this.freeCells.set(b.id, mine);
    if (hasDoor(b.kind)) { const k = this.doorCellOf(b); if (k >= 0) this.freeDoor.set(k, [...(this.freeDoor.get(k) ?? []), b.id]); }
  }

  /**
   * La case la plus proche du centre qu'un bâtiment libre peut prendre, plutôt vers l'arrière : ni rue, ni seule case d'un
   * autre (-1 : aucune) ; celle d'une porte, la sienne ou une autre, seulement à défaut : une route n'y passerait plus
   */
  private lastCell(p: Pose): number {
    const step = beforeDoor(p, 0.5), door = Math.floor(step[1]) * N + Math.floor(step[0]), [bx, bz] = beforeDoor(p, -p.s / 2 - 0.05);
    let best = -1, bd = Infinity;
    for (const [x, z] of cellsUnder(p)) {
      if (!this.inCells(x, z)) continue;
      const k = this.ci(x, z), o = this.occ[k], d = Math.hypot(x + 0.5 - bx, z + 0.5 - bz) + (o ? 10 : k === door || this.freeDoor.has(k) ? 5 : 0);
      if (this.road[k] || (o && (this.freeCells.get(o)?.length ?? 0) < 2) || d >= bd) continue;
      bd = d; best = k;
    }
    return best;
  }

  /** Retire le bâtiment des cases */
  private vacate(b: Building) {
    const under = isFree(b) ? cellsUnder(poseOf(b)) : this.square(b.x, b.z, sizeOf(b));
    for (const [x, z] of under) if (this.inCells(x, z)) this.foot[this.ci(x, z)]--;
    if (!isFree(b)) { for (const [x, z] of under) this.occ[this.ci(x, z)] = 0; return; }
    for (const [x, z] of under) {
      const k = this.ci(x, z), l = this.freeAt.get(k)?.filter((id) => id !== b.id);
      if (l?.length) this.freeAt.set(k, l); else this.freeAt.delete(k);
    }
    for (const k of this.freeCells.get(b.id) ?? []) this.occ[k] = 0;
    this.freeCells.delete(b.id);
    // (deux portes face à face donnent sur la même case : celle de l'autre reste gardée)
    for (const [k, ids] of this.freeDoor) if (ids.includes(b.id)) { const l = ids.filter((id) => id !== b.id); if (l.length) this.freeDoor.set(k, l); else this.freeDoor.delete(k); }
  }

  private square(x: number, z: number, s: number): [number, number][] {
    const out: [number, number][] = [];
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) out.push([x + i, z + j]);
    return out;
  }

  /** Les cases que tient un bâtiment dans `occ` */
  cellsOf(b: Building): number[] {
    return isFree(b) ? this.freeCells.get(b.id) ?? [] : this.square(b.x, b.z, sizeOf(b)).map(([x, z]) => this.ci(x, z));
  }

  /** Case d'un bâtiment par où l'on y entre : sur la grille, son coin ; libre, celle qui est le plus près de sa porte */
  entryCell(b: Building): number {
    const cells = isFree(b) ? this.freeCells.get(b.id) : undefined;
    if (!cells?.length) return b.z * N + b.x;
    const [x, z] = beforeDoor(poseOf(b), 0), d = (k: number) => Math.hypot((k % N) + 0.5 - x, Math.floor(k / N) + 0.5 - z);
    return cells.reduce((p, q) => (d(q) < d(p) ? q : p));
  }

  /** Case devant la porte d'un bâtiment libre, celle où arrive son chemin (-1 : hors de la carte) */
  doorCellOf(b: Building): number {
    const p = poseOf(b);
    for (const d of [0.5, 0.75, 1]) {
      const [x, z] = beforeDoor(p, d), cx = Math.floor(x), cz = Math.floor(z);
      if (!this.inCells(cx, cz)) return -1;
      if (this.occ[this.ci(cx, cz)] !== b.id) return this.ci(cx, cz);
    }
    return -1;
  }

  /** Hauteurs du sol aux sommets que tient le bâtiment (les coins de ses cases, rangée par rangée, sur la grille) */
  footHeights(b: Building): number[] { return this.vertsOf(b.x, b.z, sizeOf(b), isFree(b) ? poseOf(b) : undefined).map(([x, z]) => this.h(x, z)); }

  /** Hauteur du sol que le bâtiment a aplani */
  groundOf(b: Building): number {
    // (le port : la hauteur de son quai, un de ses bords descend au fond du bassin)
    if (b.kind === 'harbor') return Math.max(...this.footHeights(b));
    if (!isFree(b)) return this.h(b.x, b.z);
    // (posé librement, un de ses sommets peut être tenu par un voisin plus haut ou plus bas : la médiane, comme à l'affichage)
    const hs = this.footHeights(b).sort((p, q) => p - q), m = hs.length >> 1;
    return hs.length % 2 ? hs[m] : (hs[m - 1] + hs[m]) / 2;
  }

  /** Les bâtiments dont l'emprise passe à moins de `m` cases d'un carré */
  private around(p: Pose, m: number): Building[] {
    const [x0, z0, x1, z1] = boundsOf(p, m), ids = new Set<number>();
    for (let z = Math.max(0, z0); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) {
      const k = this.ci(x, z);
      if (this.occ[k]) ids.add(this.occ[k]);
      for (const id of this.freeAt.get(k) ?? []) ids.add(id);
    }
    return [...ids].flatMap((id) => this.buildings.get(id) ?? []);
  }

  /** Le bâtiment que mordrait ce carré (undefined : aucun) */
  hitBy(p: Pose): Building | undefined { return this.around(p, 0).find((b) => overlaps(p, poseOf(b))); }
  /** Les bâtiments voisins d'un carré, à `m` cases au plus */
  neighbours(p: Pose, m: number): Building[] { return this.around(p, m).filter((b) => gapBetween(p, poseOf(b)) <= m); }

  /** Le bâtiment qui est vraiment sous ce point (un bâtiment libre ne remplit pas ses cases) */
  builtAt(x: number, z: number): Building | undefined {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!this.inCells(cx, cz)) return undefined;
    const k = this.ci(cx, cz);
    for (const id of this.freeAt.get(k) ?? []) { const b = this.buildings.get(id); if (b && distTo(poseOf(b), x, z) <= 0) return b; }
    const o = this.buildingAt(cx, cz);
    return o && !isFree(o) ? o : undefined;
  }

  /** Distance d'un point au bâtiment libre le plus proche, dans les cases voisines (Infinity : aucun ; négative : dedans) */
  freeDist(x: number, z: number): number {
    if (!this.freeAt.size) return Infinity;
    const cx = Math.floor(x), cz = Math.floor(z);
    let d = Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const id of this.freeAt.get((cz + dz) * N + cx + dx) ?? []) {
      const b = this.buildings.get(id);
      if (b) d = Math.min(d, distTo(poseOf(b), x, z));
    }
    return d;
  }

  /**
   * Où passer dans une case : son centre, ou, si un bâtiment libre l'effleure, le point de la case qui s'en écarte de `margin`
   * (ou du plus possible). La troisième valeur est l'écart obtenu
   */
  openPoint(cx: number, cz: number, margin: number): [number, number, number] { return this.pushOut(cx + 0.5, cz + 0.5, margin, cx, cz, cx, cz); }

  /** Le point (x, z) écarté de `margin` des bâtiments libres (ou du plus possible), sans sortir des cases (x0, z0) à (x1, z1) ; puis l'écart obtenu */
  pushOut(x: number, z: number, margin: number, x0: number, z0: number, x1: number, z1: number): [number, number, number] {
    if (!this.freeAt.size) return [x, z, Infinity];
    const near = new Set<number>();
    for (let cz = z0 - 1; cz <= z1 + 1; cz++) for (let cx = x0 - 1; cx <= x1 + 1; cx++) for (const id of this.freeAt.get(cz * N + cx) ?? []) near.add(id);
    if (!near.size) return [x, z, Infinity];
    const ps = [...near].flatMap((id) => { const b = this.buildings.get(id); return b ? [poseOf(b)] : []; });
    const clear = (px: number, pz: number) => Math.min(...ps.map((p) => distTo(p, px, pz)));
    for (let it = 0; it < 6 && clear(x, z) < margin - 1e-3; it++) for (const p of ps) {
      const d = distTo(p, x, z);
      if (d >= margin) continue;
      const [ox, oz] = outward(p, x, z);
      x = Math.min(x1 + 0.96, Math.max(x0 + 0.04, x + ox * (margin - d)));
      z = Math.min(z1 + 0.96, Math.max(z0 + 0.04, z + oz * (margin - d)));
    }
    return [x, z, clear(x, z)];
  }

  /** Où marcher dans une case hors des rues : son milieu, ou à côté du bâtiment libre qui déborde dessus */
  aside(k: number): [number, number] { const p = this.openPoint(k % N, Math.floor(k / N), 0.14); return [p[0], p[1]]; }

  /** Points de la ligne d'une rue dans une case (x, z à la suite, tous les dixièmes de case) : sa courbe, ou ses bras vers les rues voisines */
  roadPoints(k: number): number[] {
    if (!this.road[k]) return [];
    const cx = k % N, cz = Math.floor(k / N), at = this.curveAt(k), out: number[] = [];
    if (at) out.push(...(this.curveLine!.get(k) ?? at.at));
    const [ox, oz] = at ? at.at : [cx + 0.5, cz + 0.5];
    out.push(ox, oz);
    for (const [dx, dz] of FRONT) {
      if (!this.inCells(cx + dx, cz + dz)) continue;
      const nk = this.ci(cx + dx, cz + dz);
      if (!this.road[nk] || (at && !this.spliced(k, nk))) continue;
      const ex = cx + 0.5 + dx * 0.5, ez = cz + 0.5 + dz * 0.5, n = Math.max(1, Math.ceil(Math.hypot(ex - ox, ez - oz) / 0.1));
      for (let i = 1; i <= n; i++) out.push(ox + ((ex - ox) * i) / n, oz + ((ez - oz) * i) / n);
    }
    return out;
  }

  /** Distance d'un carré à la ligne de la rue la plus proche, à `m` cases au plus (Infinity au-delà ; négative : elle passe dessous) */
  roadGap(p: Pose, m = 1): number {
    const [x0, z0, x1, z1] = boundsOf(p, m);
    let d = Infinity;
    for (let z = Math.max(0, z0); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) {
      if (!this.road[this.ci(x, z)]) continue;
      const l = this.roadPoints(this.ci(x, z));
      for (let i = 0; i + 1 < l.length; i += 2) d = Math.min(d, distTo(p, l[i], l[i + 1]));
    }
    return d;
  }

  /** Pourquoi un bâtiment ne tient pas à cette pose libre : un voisin, une rue, ou la porte d'un autre (null : rien ne gêne) */
  freeWhy(p: Pose): string | null {
    if (this.hitBy(p)) return tr('Emplacement occupé');
    if (this.roadGap(p) < STREET_NEAR) return tr('Une route est déjà ici');
    for (const b of this.around(p, 1)) {
      if (!hasDoor(b.kind)) continue;
      // (il reste devant elle de quoi faire passer une rue entière)
      const f = frontOf(b), side = doorSide(b.kind, 0) === 0 ? 1 : -1, r = sizeOf(b) / 2 + 0.5;
      if (distTo(p, midX(b) + f[0] * side * r, midZ(b) + f[1] * side * r) < DOOR_ROOM) return tr('Devant la porte d’un bâtiment : son chemin passe ici');
    }
    return this.cellsFor(p) ? null : tr('Emplacement occupé');
  }
  /** La place est-elle prise ? (`freeWhy`, sans regarder le sol) */
  crowded(p: Pose) { return this.freeWhy(p) !== null; }
  /**
   * Un bâtiment ramassé puis lâché peut-il revenir à cette pose, d'où il vient ? Plus large que `canPlace` : une rue a pu passer
   * depuis à `STREET_MIN` de ses murs, plus près qu'on ne pose un neuf. Seuls comptent un mur ou une rue à sa place même
   */
  fitsBack(p: Pose) { return !this.neighbours(p, -0.05).length && this.roadGap(p) > 0 && this.cellsFor(p); }
  /** Le bâtiment aurait-il au moins une case à lui ? (sinon, personne ne pourrait y entrer) */
  private cellsFor(p: Pose) {
    return cellsDeep(p).some(([x, z]) => this.inCells(x, z) && !this.occ[this.ci(x, z)] && !this.road[this.ci(x, z)]) || this.lastCell(p) >= 0;
  }

  buildingAt(cx: number, cz: number): Building | undefined {
    if (!this.inCells(cx, cz)) return undefined;
    const id = this.occ[this.ci(cx, cz)];
    return id ? this.buildings.get(id) : undefined;
  }

  nearWater(cx: number, cz: number, r = 3) {
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx, z = cz + dz;
        if (this.inCells(x, z) && (this.cellAvg(x, z) < -0.05 || this.lake[this.ci(x, z)])) return true;
      }
    return false;
  }

  /** Lacs de montagne (calculés à partir du relief affiché) : cases noyées et niveau de l'eau ; true si quelque chose a changé */
  setLakes(cells: Uint8Array, level: Float32Array) {
    let same = true;
    for (let k = 0; k < N * N && same; k++) if (cells[k] !== this.lake[k]) same = false;
    this.lakeLevel.set(level);
    if (same) return false;
    // la végétation se refait là où l'eau est montée ou s'est retirée
    let x0 = N, z0 = N, x1 = -1, z1 = -1;
    for (let k = 0; k < N * N; k++) if (cells[k] !== this.lake[k]) { const x = k % N, z = Math.floor(k / N); x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    this.lake.set(cells);
    this.markVeg(x0, z0, x1, z1);
    this.vegDirty = true;
    this.version++;
    return true;
  }

  /** Case d'eau (mer, rivière, mare ou lac) : une route ne la franchit que sur un pont */
  isWet(cx: number, cz: number) {
    return this.lake[this.ci(cx, cz)] === 1 || this.cellAvg(cx, cz) < 0.08 || this.cellMin(cx, cz) <= -0.15;
  }

  /** Une case qu'une route ne franchit qu'en pont : l'eau, ou le vide d'une faille */
  isGap(cx: number, cz: number) { return this.rift[this.ci(cx, cz)] === 1 || this.isWet(cx, cz); }

  /**
   * Hauteur du tablier d'un pont de chemin de fer posé sur une case d'eau, ou null si la case est sèche : au-dessus de l'eau
   * de `DECK_CLEAR`, comme les ponts des routes (`crossings.ts`)
   */
  deckY(cx: number, cz: number): number | null {
    if (!this.inCells(cx, cz) || !this.isWet(cx, cz)) return null;
    return waterLevel(this, this.ci(cx, cz)) + DECK_CLEAR;
  }

  /** Eau qu'il faut vraiment franchir : ni une flaque, ni une rive qui trempe à peine (là, la route reste sur le sol) */
  realWater(cx: number, cz: number) {
    return this.lake[this.ci(cx, cz)] === 1 || this.cellAvg(cx, cz) < 0.02 || this.cellMin(cx, cz) <= -0.2;
  }

  /** Franchissements d'eau par les routes (voir `crossings.ts`), recalculés quand les routes ou le relief changent */
  private crossCache: { v: number; vis: number; t: number; map: ReturnType<typeof crossingMap> } | null = null;
  crossings(): Map<number, Crossing> { return this.crossMaps().cells; }
  private crossMaps() {
    const c = this.crossCache;
    if (!c || c.v !== this.version || c.vis !== this.visVersion || c.t !== this.torrentVersion) this.crossCache = { v: this.version, vis: this.visVersion, t: this.torrentVersion, map: crossingMap(this) };
    return this.crossCache!.map;
  }

  /** Cases traversées par un torrent (ruisseau de montagne, calculé par le rendu d'après le relief) : une route y passe sur un pont */
  torrents = new Set<number>();
  torrentVersion = 0;
  setTorrents(cells: Set<number>) {
    if (cells.size === this.torrents.size && [...cells].every((k) => this.torrents.has(k))) return;
    this.torrents = cells;
    this.torrentVersion++;
  }
  /** Le pont qui porte la case, s'il y en a un */
  crossingAt(cx: number, cz: number): Crossing | undefined {
    return this.inCells(cx, cz) ? this.crossings().get(this.ci(cx, cz)) : undefined;
  }

  /** Hauteur du tablier du pont au centre de la case (null si la case n'est pas portée par un pont) */
  bridgeY(cx: number, cz: number): number | null {
    const cr = this.crossingAt(cx, cz);
    return cr ? nearestOnDeck(cr, cx + 0.5, cz + 0.5).y : null;
  }

  /**
   * Point de passage d'un trajet (suite de cases voisines) à sa i-ième case : le centre de la case, sauf sur un pont, où
   * l'on suit l'axe du tablier (un pont en escalier est une diagonale), et sur une route en courbe, où l'on suit sa ligne
   */
  passPoint(path: number[], i: number): [number, number] {
    const c = path[i], x = (c % N) + 0.5, z = Math.floor(c / N) + 0.5;
    const cr = this.crossingAt(c % N, Math.floor(c / N));
    if (cr) { const p = nearestOnDeck(cr, x, z); return [p.x, p.z]; }
    const cc = this.curveAt(c);
    if (cc) return [cc.at[0], cc.at[1]];
    return [x, z];
  }

  /** Sol où l'on marche : tablier des ponts (et sa rampe, sur la case de la rive), sinon le relief affiché */
  surfaceAt(x: number, z: number) {
    const cx = Math.floor(x), cz = Math.floor(z), h = this.hAt(x, z);
    if (!this.inCells(cx, cz)) return h;
    const m = this.crossMaps(), k = this.ci(cx, cz), cr = m.cells.get(k);
    if (cr) return Math.max(nearestOnDeck(cr, x, z).y, h);
    const bank = m.banks.get(k);
    if (!bank) return h;
    // sur la rive, seulement sous l'emprise de la rampe
    const d = nearestOnDeck(bank, x, z);
    return d.d <= 0.34 ? Math.max(d.y, h) : h;
  }

  // ---------- Constructions ----------
  /** De l'eau (mer ou lac) à `reach` cases au plus de l'emprise s × s en (x, z) ? */
  waterNear(x: number, z: number, s: number, reach: number): boolean {
    for (let cz = z - reach; cz < z + s + reach; cz++)
      for (let cx = x - reach; cx < x + s + reach; cx++)
        if (this.inCells(cx, cz) && (this.lake[this.ci(cx, cz)] || this.cellAvg(cx, cz) < -0.05)) return true;
    return false;
  }

  /** Le flanc d'une montagne (une case à `MOUNTAIN_H` ou plus) à `reach` cases au plus de l'emprise s × s en (x, z) */
  mountainNear(x: number, z: number, s: number, reach: number): boolean {
    for (let cz = z - reach; cz < z + s + reach; cz++)
      for (let cx = x - reach; cx < x + s + reach; cx++)
        if (this.inCells(cx, cz) && this.cellAvg(cx, cz) >= MOUNTAIN_H) return true;
    return false;
  }

  /** Une grosse montagne (sommet d'au moins ALPINE_PEAK) à moins de ALPINE_REACH cases */
  bigPeakNear(cx: number, cz: number): boolean {
    for (let z = Math.floor(cz - ALPINE_REACH); z <= Math.ceil(cz + ALPINE_REACH); z++)
      for (let x = Math.floor(cx - ALPINE_REACH); x <= Math.ceil(cx + ALPINE_REACH); x++)
        if (this.inCells(x, z) && Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= ALPINE_REACH && this.cellAvg(x, z) >= ALPINE_PEAK) return true;
    return false;
  }

  /**
   * Pourquoi ce bâtiment ne se pose pas là (null : il s'y pose). `free` : sa pose libre (`build/pose.ts`), qui l'emporte sur la
   * case (x, z) ; ses voisins, les rues et les portes se jugent alors au centième, le sol sur toutes les cases qu'il touche
   */
  canPlace(kind: KindId, x: number, z: number, size = KINDS[kind].size, free?: Pose): string | null {
    // les pavés : un habillage du sol, qui se pose sous un bâtiment ou une route comme sur l'herbe
    if (kind === 'paving') return this.pavingWhy(x, z);
    const s = size;
    if (free) [x, z] = cornerOf(free);
    const cells = free ? cellsUnder(free) : this.square(x, z, s);
    if (!cells.every(([cx, cz]) => this.inCells(cx, cz)) || !this.inCells(x, z) || !this.inCells(x + s - 1, z + s - 1)) return tr('Hors de la carte');
    const busy = free ? this.freeWhy(free) : null;
    if (busy) return busy;
    let mn = 99, mx = -99;
    for (const [cx, cz] of cells) {
        const k = this.ci(cx, cz);
        if (!free) {
        if (this.occ[k] || this.freeAt.get(k)?.some((id) => overlaps(gridPose(cx, cz, 1), poseOf(this.buildings.get(id)!)))) return tr('Emplacement occupé');
        // (le lampadaire se pose au bord de la rue, la porte de la ville l'enjambe)
        if (this.road[k] && kind !== 'lamp' && kind !== 'gate') return tr('Une route est déjà ici');
        // la case devant la porte d'un bâtiment reste libre pour son chemin (sauf un rempart devant une tour de garde : le mur
        // vient se souder à la tour de tous côtés, on y monte par le chemin de ronde)
        if (!this.road[k]) { const d = this.doorOf(cx, cz); if (d && !(isRampart(kind) && d.kind === 'watchtower')) return tr('Devant la porte d’un bâtiment : son chemin passe ici'); }
        }
        if (this.decor[k] === VEG_GIANT) return this.civ === 'polynesiens' ? tr('La chute d’eau est ici') : tr('Le grand arbre est ici');
        if (this.decor[k]) return tr('Une grotte ou une faille est ici');
        // (le fond du cratère est plat : un bâtiment y effaçait la marque du volcan)
        if (this.veg[k] === VEG_VOLCANO) return tr('Le cratère d’un volcan est ici');
        if (this.lake[k]) return tr('Un lac est ici');
        // le port bâtit son quai sur la rive, et même un peu dans l'eau peu profonde (il le remblaie) ; pas en eau profonde
        if (kind === 'harbor') { if (this.cellAvg(cx, cz) < -0.9) return tr('L’eau est trop profonde ici pour un quai : posez-le plus près de la rive'); continue; }
        if (this.cellMin(cx, cz) < 0.05 && (kind !== 'pier' || this.cellAvg(cx, cz) < 0.05)) return tr('Trop proche de l’eau : reculez sur la terre ferme');
      }
    // le cosmodrome : sur l'île alliée quand l'archipel est accepté ; le comptoir : seulement sur l'île alliée
    const sp = kind === 'spaceport' ? spaceportWhy(this, x, z, s) : kind === 'tradepost' ? tradepostWhy(this, x, z, s) : null;
    if (sp) return sp;
    // les zones des îles rivales : chaque liste dans la sienne, rien d'autre dans la tête de pont (`sim/concession.ts`)
    const zw = zoneWhy(this, kind, x, z, s);
    if (zw) return zw;
    // archipel : son île, et celle de l'allié hors de sa ville (les autres îles sont aux autres peuples)
    for (const [cx, cz] of cells) { const why = this.playWhy(cx, cz); if (why) return (kind === 'harbor' ? harborAwayWhy(this, x, z, s) : null) ?? why; }
    // l'île du portail : des défenses seulement (et les défenses au village aussi)
    const isle = this.portalRule(kind, x, z, s);
    if (isle) return isle;
    // la porte de rempart sur une rue : seulement une rue droite (deux voisines face à face, ni virage ni carrefour), pour que
    // la chaussée passe sous l'arche dans son axe
    if (kind === 'gate' && this.road[this.ci(x, z)]) {
      const r = (dx: number, dz: number) => this.inCells(x + dx, z + dz) && this.road[this.ci(x + dx, z + dz)] === 1;
      const ns = r(0, -1) && r(0, 1) && !r(1, 0) && !r(-1, 0), ew = r(1, 0) && r(-1, 0) && !r(0, 1) && !r(0, -1);
      if (!ns && !ew) return tr('La porte se pose sur une rue droite : pas dans un virage ni à un carrefour');
    }
    // bâtiments de zone : la mine dans la montagne, les bûcherons en forêt, la carrière près des rochers ou dans la montagne
    const high = kind === 'mine' || kind === 'quarry' || kind === 'alpine' ? this.flatTarget(x, z, s, free) >= MOUNTAIN_H : false;
    if (kind === 'mine' && !high) return tr('Une mine ne se creuse que dans la montagne');
    // le club alpin : au pied d'une grosse montagne, jamais sur ses pentes (le télésiège monte de là jusqu'au sommet)
    if (kind === 'alpine') {
      if (high) return tr('Le club alpin se pose au pied de la montagne, pas sur ses pentes : le télésiège monte de là');
      if (!this.mountainNear(x, z, s, ALPINE_FOOT)) return tr('Le club alpin se pose au pied d’une montagne : ses pentes doivent commencer à {n} cases au plus', { n: ALPINE_FOOT });
      if (!this.bigPeakNear(x + s / 2, z + s / 2)) return tr('Au pied d’une grosse montagne, pas d’une simple colline : un sommet doit se dresser à {n} cases au plus', { n: ALPINE_REACH });
    }
    // (la raison dit ce qui manque ici et combien il en faut : « À poser en lisière » ne disait pas pourquoi ce coin d'herbe
    // près de quelques arbres était refusé, testeurs du 27 nov. 2026)
    if (kind === 'lumber' && this.vegAround(x, z, s, 3, VEG_FOREST) < 5) return tr('Trop peu de forêt ici : il faut 5 cases boisées à 3 cases au plus. Posez-le en lisière ou dans une forêt');
    if (kind === 'quarry' && !high && this.vegAround(x, z, s, 3, VEG_ROCKS) < 2) return tr('Trop peu de rochers ici : il faut 2 cases de rochers à 3 cases au plus, ou la montagne. Des rochers se posent avec Paysage › Nature › Rochers');
    // le puits de pétrole se fore sur un gisement
    if (kind === 'oilwell' && !this.onOil(x, z, s)) return tr('Un puits de pétrole ne se fore que sur un gisement (les taches sombres où le brut suinte)');
    // le ponton de pêche s'avance sur l'eau : il lui faut une rive
    if (kind === 'pier' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => this.inCells(x + dx, z + dz) && (this.cellAvg(x + dx, z + dz) < -0.05 || this.lake[this.ci(x + dx, z + dz)]))) return tr('À poser au bord de l’eau');
    // les bâtiments de la mer : de l'eau (mer ou lac) à quelques cases
    if (SEASIDE.includes(kind) && !this.waterNear(x, z, s, SEA_REACH)) return tr('À poser près de l’eau : la mer à 5 cases au plus');
    // le port : il lui suffit de toucher l'eau d'un côté (une case d'eau contre le quai) et d'avoir un pied sur la terre ferme
    if (kind === 'harbor') {
      // le niveau de l'eau qui borde le quai : la mer, ou la surface d'un lac (souvent perché bien plus haut)
      let level = SEA;
      const wet = (cx: number, cz: number) => {
        if (!this.inCells(cx, cz)) return false;
        const k = this.ci(cx, cz);
        if (this.lake[k]) { level = this.lakeLevel[k]; return true; }
        return this.cellAvg(cx, cz) < -0.05;
      };
      const side = [[0, s, 1, 0], [0, -1, 1, 0], [s, 0, 0, 1], [-1, 0, 0, 1]].some(([ox, oz, ux, uz]) => { for (let i = 0; i < s; i++) if (wet(x + ox + ux * i, z + oz + uz * i)) return true; return false; });
      let landed = false;
      for (let j = 0; j < s && !landed; j++) for (let i = 0; i < s; i++) if (this.cellAvg(x + i, z + j) >= level + 0.02) { landed = true; break; }
      if (!side) return tr('À poser au bord de l’eau : un côté du quai doit toucher l’eau');
      if (!landed) return tr('Le quai doit s’appuyer sur la rive');
      if (this.flatTarget(x, z, s) - level > 0.6) return tr('Le quai serait trop haut au-dessus de l’eau : posez-le plus près de la rive');
    }
    for (const [vx, vz] of this.vertsOf(x, z, s, free)) {
      const hh = this.h(vx, vz);
      mn = Math.min(mn, hh); mx = Math.max(mx, hh);
    }
    if (free) for (const h of this.besideLevels(free)) { mn = Math.min(mn, h); mx = Math.max(mx, h); }
    const target = this.flatTarget(x, z, s, free);
    // la mine et la carrière s'accrochent à la pente
    const steep = kind === 'mine' || kind === 'quarry' || kind === 'alpine' ? 1.7 : kind === 'harbor' ? 2.2 : 1;
    if (mx - target > 0.85 * s * steep || target - mn > 0.85 * s * steep) return tr('Terrain trop pentu');
    if (target < 0.05 && kind !== 'pier' && kind !== 'harbor') return tr('Trop proche de l’eau : reculez sur la terre ferme');
    return null;
  }

  /**
   * Où commencer une partie : l'emplacement de la place du village (3 × 3) le plus proche du milieu de la carte, sur un sol
   * libre (ni arbres ni rochers à abattre) et peu pentu de préférence ; le coin de son emprise. C'est là que la vue d'une
   * partie neuve se pose
   */
  startSpot(): [number, number] {
    // (le milieu de l'île principale : toute la carte jusqu'à la version 3)
    const f = mainFrame(this.gen, this.seed, N), cx = f.x + Math.floor(f.n / 2) - 1, cz = f.z + Math.floor(f.n / 2) - 1, S = KINDS.gather.size;
    let best: [number, number] = [cx, cz], score = Infinity;
    // (un anneau plus loin ne peut faire mieux que la distance déjà trouvée)
    for (let r = 0; r < f.n / 2 && r <= score; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || this.canPlace('gather', cx + dx, cz + dz) !== null) continue;
          let veg = 0, steep = 0;
          for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = cx + dx + i, z = cz + dz + j; if (this.veg[this.ci(x, z)]) veg++; steep = Math.max(steep, this.cellSlope(x, z)); }
          // un sol couvert ou pentu ne compte qu'à défaut d'autre chose à quelques cases de là
          const s = Math.hypot(dx, dz) + veg * 4 + (steep > 0.5 ? 8 : 0);
          if (s < score) { score = s; best = [cx + dx, cz + dz]; }
        }
    return best;
  }

  /** Bâtiment dont la porte donne sur cette case (sur sa façade ; à l'arrière, côté terre, pour le ponton et le port) */
  doorOf(cx: number, cz: number): Building | undefined {
    const free = this.freeDoor.get(cz * N + cx);
    if (free) return this.buildings.get(free[0]);
    for (let r = 0; r < 4; r++) {
      // la case est du côté r du bâtiment qui la touche, au rang i le long de ce côté
      const o = this.buildingAt(cx - FRONT[r][0], cz - FRONT[r][1]);
      if (!o || isFree(o) || !hasDoor(o.kind) || doorSide(o.kind, o.rot) !== r) continue;
      const [a, b] = doorSpan(sizeOf(o)), i = FRONT[r][0] ? cz - o.z : cx - o.x;
      if (i >= a && i <= b) return o;
    }
    return undefined;
  }

  /** L'emprise touche-t-elle un gisement de pétrole ? */
  onOil(x: number, z: number, s: number) {
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (this.inCells(x + i, z + j) && this.oil[this.ci(x + i, z + j)]) return true;
    return false;
  }

  /** Hauteur de nivellement : celle des coins déjà tenus par des voisins (pour rester raccordé), sinon la moyenne */
  flatTarget(x: number, z: number, s: number, free?: Pose): number {
    const verts = this.vertsOf(x, z, s, free);
    let held = 0, nh = 0;
    for (const [vx, vz] of verts) if (this.vertexHeld(vx, vz)) { held += this.h(vx, vz); nh++; }
    // (posé librement contre un voisin, sans sommet commun : son niveau quand même, comme deux voisins de la grille)
    if (free) for (const h of this.besideLevels(free)) { held += h; nh++; }
    if (nh) return held / nh;
    let sum = 0;
    for (const [vx, vz] of verts) sum += this.h(vx, vz);
    return sum / verts.length;
  }

  /** Niveaux des bâtiments que touche presque une pose libre (moins de `TOUCH`), sauf le port, au ras de l'eau */
  private besideLevels(free: Pose) { return this.neighbours(free, TOUCH).filter((b) => !isDecor(b.kind) && b.kind !== 'harbor').map((b) => this.groundOf(b)); }

  /** Les sommets du relief qu'un bâtiment aplanit : les coins de ses cases, ou, posé librement, ceux de son carré et de ses abords */
  private vertsOf(x: number, z: number, s: number, free?: Pose): [number, number][] {
    if (free) return vertsUnder(free).filter(([vx, vz]) => vx >= 0 && vz >= 0 && vx <= N && vz <= N);
    return this.square(x, z, s + 1);
  }

  /**
   * Emprises qui ne sont plus planes (un voisin posé plus tard a tiré sur leurs coins communs, dans d'anciennes parties) :
   * leurs coins libres rejoignent la hauteur des coins tenus par les voisins, et le bâtiment retrouve un sol plat
   */
  private repairFootprints() {
    for (const b of this.buildings.values()) {
      // le quai du port a son bord au fond du bassin : son emprise n'est pas plate exprès ; un quai trop haut au-dessus de
      // l'eau (anciennes parties) redescend, même aux coins qu'il partage avec un voisin plus haut (qui le hissait tout entier
      // au-dessus de l'eau) : ce voisin garde sa hauteur sur sa butte, le mur de soutènement du port retient le terrain
      if (b.kind === 'harbor') {
        const s = sizeOf(b);
        for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) {
          const k = this.vi(b.x + i, b.z + j);
          if (this.heights[k] > QUAY_MAX) this.heights[k] = QUAY_MAX;
        }
        // et son bassin, creusé devant le quai (les ports d'avant n'en avaient pas : le navire touchait le fond)
        this.dredge(b.x, b.z, s, b.rot, b.id);
        this.clearTalus(b.x, b.z, s);
        continue;
      }
      const verts = this.vertsOf(b.x, b.z, sizeOf(b), isFree(b) ? poseOf(b) : undefined);
      let mn = Infinity, mx = -Infinity, held = 0, nh = 0;
      // (un coin partagé avec le port ne compte pas : le quai est au ras de l'eau, le voisin ne s'y aplanit pas)
      const others = (vx: number, vz: number) => this.holders(vx, vz).some((o) => o.id !== b.id && o.kind !== 'harbor');
      for (const [vx, vz] of verts) {
        const h = this.h(vx, vz);
        mn = Math.min(mn, h); mx = Math.max(mx, h);
        if (others(vx, vz)) { held += h; nh++; }
      }
      if (mx - mn < 0.01 || !nh) continue;
      const target = held / nh;
      for (const [vx, vz] of verts) if (!others(vx, vz)) this.heights[this.vi(vx, vz)] = target;
    }
  }

  /** Autour du port : les talus qui descendent au quai sont pavés (perré) ; ni arbres ni rochers n'y restent */
  private clearTalus(x0: number, z0: number, s: number) {
    for (let z = z0 - 1; z <= z0 + s; z++) for (let x = x0 - 1; x <= x0 + s; x++) {
      if (!this.inCells(x, z) || (x >= x0 && x < x0 + s && z >= z0 && z < z0 + s)) continue;
      const hs = [this.h(x, z), this.h(x + 1, z), this.h(x, z + 1), this.h(x + 1, z + 1)];
      const v = this.veg[this.ci(x, z)];
      if (Math.max(...hs) - Math.min(...hs) > 0.12 && (v === VEG_FOREST || v === VEG_ROCKS)) { this.veg[this.ci(x, z)] = 0; this.vegDirty = true; }
    }
  }

  /** Sommet de la grille partagé avec l'emprise d'un autre bâtiment (on n'y touche pas : ce voisin resterait en l'air) */
  vertexHeld(vx: number, vz: number) {
    for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) if (this.inCells(vx + dx, vz + dz) && this.occ[this.ci(vx + dx, vz + dz)] && !this.freeCells.has(this.occ[this.ci(vx + dx, vz + dz)])) return true;
    return this.freeAt.size > 0 && this.freeHolders(vx, vz).length > 0;
  }
  /** Les bâtiments qui tiennent ce sommet du relief */
  private holders(vx: number, vz: number): Building[] {
    const out = new Map<number, Building>();
    for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) { const o = this.buildingAt(vx + dx, vz + dz); if (o && !isFree(o)) out.set(o.id, o); }
    return [...out.values(), ...this.freeHolders(vx, vz)];
  }
  /** Parmi les bâtiments libres : ceux dont le carré passe à moins de `VERT_REACH` du sommet */
  private freeHolders(vx: number, vz: number): Building[] {
    const out = new Map<number, Building>();
    for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) for (const id of this.freeAt.get((vz + dz) * N + vx + dx) ?? []) {
      const b = this.buildings.get(id);
      if (b && distTo(poseOf(b), vx, vz) <= VERT_REACH) out.set(id, b);
    }
    return [...out.values()];
  }

  /** Pourquoi la case ne peut pas être pavée (null : elle le peut) */
  pavingWhy(x: number, z: number): string | null {
    if (!this.inCells(x, z)) return tr('Hors de la carte');
    const k = this.ci(x, z);
    if (this.paving[k]) return tr('Déjà pavé');
    if (this.decor[k] === VEG_GIANT) return this.civ === 'polynesiens' ? tr('La chute d’eau est ici') : tr('Le grand arbre est ici');
    if (this.decor[k]) return tr('Une grotte ou une faille est ici');
    if (this.veg[k] === VEG_VOLCANO) return tr('Le cratère d’un volcan est ici');
    if (this.lake[k]) return tr('Un lac est ici');
    if (this.cellMin(x, z) < 0.05) return tr('Trop proche de l’eau : reculez sur la terre ferme');
    return this.playWhy(x, z);
  }

  /** Pave la case (ou la dépave) ; faux si rien n'a changé */
  setPaving(x: number, z: number, on: boolean): boolean {
    if (!this.inCells(x, z)) return false;
    const k = this.ci(x, z), v = on ? 1 : 0;
    if (this.paving[k] === v) return false;
    this.paving[k] = v;
    // paver défriche la case : plantation, arbres isolés et buissons s'en vont (la vue de la végétation saute les cases pavées)
    if (on && this.veg[k] && this.veg[k] < VEG_CAVE) this.setVeg(x, z, 0);
    if (on && !this.cleared[k]) this.cleared[k] = 1;
    this.markVeg(x, z, x, z);
    this.vegDirty = true;
    this.pavingVersion++;
    this.version++;
    return true;
  }

  /** `free` : la pose libre du bâtiment (`build/pose.ts`), qui l'emporte sur la case et le quart de tour */
  place(kind: KindId, x: number, z: number, rot: number, auto: boolean, age: number, animate = true, small = false, free?: Pose): Building {
    // les pavés ne sont pas un bâtiment : la case se pave, et l'on rend un bâtiment fantôme (numéro 0, jamais dans la liste)
    if (kind === 'paving') { this.setPaving(x, z, true); return { id: 0, kind, x, z, rot, auto, age }; }
    const s = small ? smallSize(kind) : KINDS[kind].size, pose = free && roundPose({ ...free, s });
    if (pose) { [x, z] = cornerOf(pose); rot = quarterOf(pose.yaw); }
    // Aplanit l'empreinte, sans toucher aux coins partagés avec les voisins ; le quai du port est remblayé au-dessus de l'eau
    const avg = kind === 'harbor' ? Math.min(QUAY_MAX, Math.max(this.flatTarget(x, z, s), 0.12)) : this.flatTarget(x, z, s, pose);
    for (const [vx, vz] of this.vertsOf(x, z, s, pose)) {
      const k = this.vi(vx, vz);
      if (!this.vertexHeld(vx, vz)) this.heights[k] = avg;
      // le quai reste au ras de l'eau jusque dans ses coins partagés
      else if (kind === 'harbor' && this.heights[k] > QUAY_MAX) this.heights[k] = QUAY_MAX;
    }
    // le port creuse son bassin : devant le quai, sur trois rangs, le fond descend assez pour les grands navires (seulement là
    // où c'est déjà de l'eau ou la grève)
    if (kind === 'harbor') { this.dredge(x, z, s, rot); this.clearTalus(x, z, s); }
    const b: Building = { id: this.nextId++, kind, x, z, rot, auto, age, ...(small ? { small: true } : {}), ...(pose ? { px: pose.cx, pz: pose.cz, yaw: pose.yaw } : {}) };
    this.occupy(b);
    const cells = pose ? cellsUnder(pose) : this.square(x, z, s);
    for (const [cx, cz] of cells) {
        const k = this.ci(cx, cz);
        // (sous un bâtiment libre, les cases qu'il ne fait qu'effleurer se défrichent aussi : ni arbre ni buisson contre ses murs)
        if (pose && !this.road[k]) this.cleared[k] = 1;
        // une décoration posée dans un champ le laisse en place : le blé pousse autour d'elle (la vue de la végétation ne
        // retire que la petite place qu'elle occupe), le champ garde sa récolte ; tout le reste vide la case
        if (!(isDecor(kind) && this.veg[k] === VEG_FIELD)) this.veg[k] = 0;
      }
    this.buildings.set(b.id, b);
    this.vegDirty = true;
    const [bx0, bz0, bx1, bz1] = pose ? boundsOf(pose, 1) : [x - 1, z - 1, x + s, z + s];
    if (kind === 'harbor') this.markTerrain(x - 4, z - 4, x + s + 3, z + s + 3);
    else this.markTerrain(bx0, bz0, bx1, bz1);
    this.markVeg(bx0, bz0, bx1, bz1);
    this.version++;
    for (const l of this.listeners) l.onAdd(b, animate);
    return b;
  }

  /**
   * Tourne un bâtiment sur place (en quarts de tour) : il garde son emprise, et sa façade ne suit plus la route d'elle-même ;
   * les maisons voisines se raccordent ou se séparent selon leur orientation
   */
  rotateBuilding(id: number, rot: number) {
    const b = this.buildings.get(id);
    if (!b) return;
    // (le carré garde sa place : un quart de tour ne mord jamais un voisin, même posé librement)
    if (isFree(b)) {
      this.vacate(b);
      const p = roundPose({ ...poseOf(b), yaw: b.yaw! + ((rot - b.rot) * Math.PI) / 2 });
      b.yaw = p.yaw; b.rot = quarterOf(p.yaw);
      this.occupy(b);
    } else b.rot = ((rot % 4) + 4) % 4;
    b.auto = false;
    this.version++;
    const s = sizeOf(b);
    for (const n of this.buildings.values()) if (n.x >= b.x - 2 && n.x <= b.x + s + 1 && n.z >= b.z - 2 && n.z <= b.z + s + 1) for (const l of this.listeners) l.onChange(n);
  }

  /** Le nombre de patrouilles d'un poste de police ou d'une caserne (0 : aucune, le champ disparaît) */
  setPatrols(id: number, n: number) {
    const b = this.buildings.get(id);
    if (!b) return;
    if (n > 0) b.patrols = n;
    else delete b.patrols;
    this.version++;
    for (const l of this.listeners) l.onChange(b);
  }

  /** Force la tour d'un pan de rempart (vrai), le simple pan (faux), ou rend le choix au tracé (undefined) */
  setRampartTower(id: number, tower: boolean | undefined) {
    const b = this.buildings.get(id);
    if (!b) return;
    if (tower === undefined) delete b.tower;
    else b.tower = tower;
    this.version++;
    for (const l of this.listeners) l.onChange(b);
  }

  /**
   * Transforme un bâtiment en un autre sur place (amélioration) : s'il est plus grand, son emprise s'étend sur l'une des places
   * qui contiennent l'ancienne, de préférence vers l'arrière (la façade reste sur la rue) ; il garde son orientation et son
   * âge, et les lignes de chemin de fer qui s'y arrêtaient s'arrêtent au nouveau. null s'il n'y a pas la place
   */
  upgrade(id: number, to: KindId): Building | null {
    const b = this.buildings.get(id), spot = this.upgradeRoom(id, to);
    if (!b || !spot) return null;
    const stops = this.lines.filter((l) => l.stops.includes(id)), wired = this.power.filter((l) => l.stops.includes(id));
    this.removeBuilding(id);
    const nb = this.place(to, spot[0], spot[1], b.rot, b.auto, Math.max(b.age, KINDS[to].minAge), true, false, spot[2]);
    for (const l of stops) l.stops = l.stops.map((s) => (s === id ? nb.id : s));
    // (une maison devenue manoir reste raccordée au courant)
    for (const l of wired) l.stops = l.stops.map((s) => (s === id ? nb.id : s));
    if (wired.length) this.powerVersion++;
    return nb;
  }

  /**
   * Où se poserait l'amélioration (null : pas la place). Sans rien changer : la pastille d'amélioration ne se montre pas sur un
   * bâtiment qui ne peut pas grandir (retour de l'auteur, 24 nov. 2026), la fiche le dit
   */
  upgradeRoom(id: number, to: KindId): [number, number, Pose?] | null {
    const b = this.buildings.get(id);
    if (!b) return null;
    if (isFree(b)) return this.freeRoom(b, to);
    const s0 = sizeOf(b), s1 = KINDS[to].size, grow = Math.max(0, s1 - s0), f = [[0, 1], [1, 0], [0, -1], [-1, 0]][b.rot];
    // la place idéale : l'ancienne façade reste où elle est, l'emprise s'étend derrière et de part et d'autre
    const ix = b.x - (f[0] > 0 ? grow : f[0] < 0 ? 0 : grow / 2), iz = b.z - (f[1] > 0 ? grow : f[1] < 0 ? 0 : grow / 2);
    const spots: [number, number][] = [];
    for (let dz = 0; dz <= grow; dz++) for (let dx = 0; dx <= grow; dx++) spots.push([b.x - dx, b.z - dz]);
    spots.sort((p, q) => Math.hypot(p[0] - ix, p[1] - iz) - Math.hypot(q[0] - ix, q[1] - iz));
    // l'ancien bâtiment ne gêne pas le nouveau : on libère son emprise le temps de chercher
    this.vacate(b);
    const spot = spots.find(([x, z]) => this.canPlace(to, x, z) === null);
    this.occupy(b);
    return spot ?? null;
  }

  /** De même pour un bâtiment libre : la façade reste sur la rue, il s'étend derrière, bien au milieu ou plus d'un côté */
  private freeRoom(b: Building, to: KindId): [number, number, Pose?] | null {
    const p = poseOf(b), s = KINDS[to].size, grow = (s - p.s) / 2, f = frontOf(b);
    this.vacate(b);
    let out: [number, number, Pose?] | null = null;
    for (const back of [grow, grow + 0.1, grow + 0.25]) for (const lat of [0, 0.25, -0.25, 0.5, -0.5]) {
      if (out || Math.abs(lat) > grow) continue;
      const q = roundPose({ cx: p.cx - f[0] * back + f[1] * lat, cz: p.cz - f[1] * back - f[0] * lat, yaw: p.yaw, s });
      if (this.canPlace(to, 0, 0, s, q) === null) out = [...cornerOf(q), q];
    }
    this.occupy(b);
    return out;
  }

  /**
   * Le port creuse son bassin : devant le quai, sur trois rangs, le fond descend assez pour les grands navires (seulement là
   * où c'est déjà de l'eau ou la grève) ; le bord du quai lui-même descend au fond, le mur de quai tombe droit dans l'eau.
   * `owner` : le port lui-même, qui ne compte pas comme un voisin (au chargement, il est déjà dans l'emprise)
   */
  private dredge(x: number, z: number, s: number, rot: number, owner = 0) {
    const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][rot];
    const held = (vx: number, vz: number) => { for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) { const cx = vx + dx, cz = vz + dz; if (this.inCells(cx, cz) && this.occ[this.ci(cx, cz)] && this.occ[this.ci(cx, cz)] !== owner) return true; } return false; };
    for (let d = 0; d <= 3; d++) for (let i = d ? -1 : 0; i <= s + (d ? 1 : 0); i++) {
      const vx = f[0] ? (f[0] > 0 ? x + s + d : x - d) : x + i, vz = f[1] ? (f[1] > 0 ? z + s + d : z - d) : z + i;
      if (vx < 0 || vz < 0 || vx > N || vz > N || held(vx, vz)) continue;
      const k = this.vi(vx, vz);
      // le bord du quai ne descend que là où l'eau est juste devant (pas de fosse si le quai a été tourné vers la terre)
      const ahead = d === 0 ? this.h(vx + f[0], vz + f[1]) : this.heights[k];
      if (ahead < 0.1) this.heights[k] = Math.min(this.heights[k], -0.45 - d * 0.1);
    }
  }

  removeBuilding(id: number) {
    const b = this.buildings.get(id);
    if (!b) return;
    this.vacate(b);
    this.buildings.delete(id);
    this.damaged.delete(id);
    this.fresh.delete(id);
    this.vegDirty = true;
    const [x0, z0, x1, z1] = boundsOf(poseOf(b), 1);
    this.markTerrain(x0, z0, x1, z1);
    this.markVeg(x0, z0, x1, z1);
    this.version++;
    for (const l of this.listeners) l.onRemove(b);
  }

  /** `steep` : une route en lacets (tracé libre), qui monte des pentes jusqu'à `SWITCH_SLOPE` */
  canRoad(cx: number, cz: number, steep = false) {
    // (archipel : pas de route hors de son île et de celle de l'allié ; aucun pont ne les relie, les ports suffisent)
    if (!this.inCells(cx, cz) || !this.playable(cx, cz)) return false;
    const k = this.ci(cx, cz);
    // une porte de rempart laisse passer la route : c'est son rôle (on la pose aussi sur une rue, voir `canPlace`)
    if (this.occ[k] && this.buildings.get(this.occ[k])?.kind !== 'gate') return false;
    // un bâtiment libre qui déborde sur la case : la rue y passe s'il reste la place de sa chaussée ; tracée case par case, elle
    // suit le milieu des cases, en courbe elle s'écarte du mur (une route déjà là n'est pas remise en cause)
    if (!this.road[k] && this.freeAt.has(k) && (steep ? this.openPoint(cx, cz, STREET)[2] : this.freeDist(cx + 0.5, cz + 0.5)) < STREET_MIN) return false;
    // au-dessus d'une faille : un pont, d'un rebord à l'autre (voir `crossings.ts`)
    if (this.rift[k]) return true;
    if (this.decor[k]) return false;
    // sur l'eau : un pont, sauf au large
    if (this.isWet(cx, cz)) return this.lake[k] === 1 || this.cellAvg(cx, cz) > -1.7;
    return this.cellSlope(cx, cz) < (steep ? SWITCH_SLOPE : ROAD_SLOPE);
  }

  setRoad(cx: number, cz: number, on: boolean, steep = false): boolean {
    if (!this.inCells(cx, cz)) return false;
    const k = this.ci(cx, cz);
    if (on) {
      if (this.road[k] || !this.canRoad(cx, cz, steep)) return false;
      // (une courbe démolie ici ne doit pas revenir avec la nouvelle route : on la coupe avant)
      this.trimCurves();
      this.road[k] = 1;
      this.veg[k] = 0;
      this.vegDirty = true;
    } else {
      if (!this.road[k]) return false;
      this.road[k] = 0;
      this.curvesStale = true;
    }
    this.markVeg(cx, cz, cx, cz);
    this.roadsDirty = true;
    this.version++;
    return true;
  }

  /**
   * Pose une route en courbe : sa ligne (x, z à la suite, gardée au centième) devient une suite de cases de route (celles qui
   * en sont déjà une restent telles quelles). Renvoie le nombre de cases de route posées
   */
  addCurve(pts: number[]): number {
    const line = roundPts(pts);
    let n = 0;
    // (une route libre peut monter en lacets sur une pente raide : voir `freeRoad.ts`)
    for (const k of rasterize(line, N)) if (this.setRoad(k % N, Math.floor(k / N), true, true)) n++;
    this.curves.push({ id: Math.max(0, ...this.curves.map((c) => c.id)) + 1, pts: line });
    this.curveMap = null;
    this.roadsDirty = true;
    this.version++;
    return n;
  }

  /**
   * Coupe les courbes là où leurs cases ne sont plus des routes (démolies, emportées par la sculpture) et oublie ce qui n'est
   * plus qu'une ligne morte. Sans cela, une route reposée plus tard sur une case de l'ancienne courbe la faisait revivre : la
   * vue redessinait des bouts de l'ancien tracé dans la nouvelle route
   */
  trimCurves() {
    if (!this.curvesStale) return;
    this.curvesStale = false;
    const alive = (k: number) => this.road[k] === 1;
    let id = Math.max(0, ...this.curves.map((c) => c.id)), changed = false;
    const out: RoadCurve[] = [];
    for (const c of this.curves) {
      if (rasterize(c.pts, N).every(alive)) { out.push(c); continue; }
      changed = true;
      for (const pts of cutCurve(c.pts, N, alive)) out.push({ id: ++id, pts: roundPts(pts) });
    }
    if (!changed) return;
    this.curves = out;
    this.curveMap = null;
    this.roadsDirty = true;
  }

  /** Courbes qui passent par cette case, si c'est encore une route (undefined sinon) */
  curveAt(k: number): CurveCell | undefined {
    if (!this.curves.length || !this.road[k]) return undefined;
    return this.curveCells().get(k);
  }

  /**
   * Faut-il un raccord entre deux cases de rue voisines ? Non si des courbes les relient déjà (la même les traverse, ou les
   * leurs se rejoignent à deux cases de là au plus : près d'un carrefour, il ferait une tache de plus), ni contre un mur
   */
  spliced(k: number, nk: number): boolean {
    const cells = this.curveCells(), a = cells.get(k)?.ids, b = cells.get(nk)?.ids;
    if (!a || !b) return true;
    if (a.some((id) => b.includes(id))) return false;
    const [cx, cz, nx, nz] = [k % N, Math.floor(k / N), nk % N, Math.floor(nk / N)];
    if (this.freeDist((cx + nx + 1) / 2, (cz + nz + 1) / 2) < STREET_MIN) return false;
    const near: number[][] = [], got = new Set(a);
    for (let z = Math.min(cz, nz) - 2; z <= Math.max(cz, nz) + 2; z++) for (let x = Math.min(cx, nx) - 2; x <= Math.max(cx, nx) + 2; x++) {
      const c = this.inCells(x, z) ? cells.get(this.ci(x, z)) : undefined;
      if (c && c.ids.length > 1) near.push(c.ids);
    }
    // de proche en proche, les courbes qu'un carrefour des environs relie à la première
    for (let more = true; more;) {
      more = false;
      for (const ids of near) if (ids.some((id) => got.has(id))) for (const id of ids) if (!got.has(id)) { got.add(id); more = true; }
    }
    return !b.some((id) => got.has(id));
  }

  /** Cases de toutes les courbes, coupées d'abord là où une route a disparu (`trimCurves`) */
  curveCells(): Map<number, CurveCell> {
    this.trimCurves();
    if (this.curveMap) return this.curveMap;
    const out = new Map<number, CurveCell>(), line = new Map<number, number[]>();
    for (const c of this.curves) {
      // point de la ligne le plus proche du centre de chaque case : on regarde la case de chaque point et ses voisines (une
      // case prise dans un coin n'a aucun point à elle)
      const s = sampleCurve(c.pts), best = new Map<number, [number, number, number]>();
      for (let i = 0; i + 1 < s.length; i += 2) {
        const x = Math.floor(s[i]), z = Math.floor(s[i + 1]);
        if (this.inCells(x, z)) { const l = line.get(this.ci(x, z)); if (l) l.push(s[i], s[i + 1]); else line.set(this.ci(x, z), [s[i], s[i + 1]]); }
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!this.inCells(x + dx, z + dz)) continue;
          const k = this.ci(x + dx, z + dz), d = Math.hypot(s[i] - x - dx - 0.5, s[i + 1] - z - dz - 0.5), b = best.get(k);
          if (!b || d < b[0]) best.set(k, [d, s[i], s[i + 1]]);
        }
      }
      for (const k of rasterize(c.pts, N)) {
        const e = out.get(k);
        if (e) { if (!e.ids.includes(c.id)) e.ids.push(c.id); continue; }
        const b = best.get(k)!;
        out.set(k, { ids: [c.id], at: [b[1], b[2]] });
      }
    }
    this.curveMap = out;
    this.curveLine = line;
    return out;
  }
  /** Points de toutes les courbes, case par case (x, z à la suite) : refait avec `curveCells` */
  private curveLine: Map<number, number[]> | null = null;

  setVeg(cx: number, cz: number, type: number): boolean {
    if (!this.inCells(cx, cz)) return false;
    const k = this.ci(cx, cz);
    if (type !== 0) {
      if (this.foot[k] || this.road[k]) return false;
      // (rien ne se plante sous le grand arbre)
      if (this.decor[k] === VEG_GIANT) return false;
      // une plantation ne recouvre pas un décor unique : le cratère d'un volcan y perdait sa marque (plus de lave, cône orphelin)
      if (this.veg[k] >= VEG_CAVE && this.veg[k] !== type) return false;
      if (!this.vegFits(type, this.cellAvg(cx, cz), this.cellSlope(cx, cz), true)) return false;
      if ((type === VEG_CAVE || type === VEG_FISSURE) && !this.decorFits(cx, cz, type)) return false;
    }
    if (this.veg[k] === type) return false;
    const special = type === VEG_CAVE || type === VEG_FISSURE || this.veg[k] === VEG_CAVE || this.veg[k] === VEG_FISSURE;
    this.veg[k] = type;
    this.vegDirty = true;
    // l'emprise d'une grotte ou d'une faille déborde de sa case, sa butte ou son ravin encore plus
    if (special) { this.computeDecor(); this.markVeg(cx - 7, cz - 7, cx + 7, cz + 7); this.markTerrain(cx - 7, cz - 7, cx + 7, cz + 7); }
    else this.markVeg(cx, cz, cx, cz);
    this.version++;
    return true;
  }

  /**
   * La gomme sur une case : forêt, champ, jardin ou rochers s'effacent, et la case est défrichée (ni arbre isolé, ni
   * buisson, ni caillou de la carte n'y repoussent) ; un ravin se comble. Vrai si quelque chose a changé
   */
  erase(cx: number, cz: number): boolean {
    if (!this.inCells(cx, cz)) return false;
    const k = this.ci(cx, cz);
    // un ravin se comble
    if (this.rift[k]) return this.fillRift(cx, cz);
    // (le grand arbre ne s'efface pas)
    if (this.decor[k] === VEG_GIANT) return false;
    const had = !!this.veg[k] && this.setVeg(cx, cz, 0);
    if (this.foot[k] || this.road[k] || this.cleared[k]) return had;
    this.cleared[k] = 1;
    this.markVeg(cx, cz, cx, cz);
    this.vegDirty = true;
    return true;
  }

  /** Après sculpture : supprime routes/végétation devenues invalides */
  /** Terrain compatible avec un type de végétation (pose stricte, ou maintien plus tolérant après sculpture) */
  vegFits(type: number, avg: number, slope: number, placing: boolean) {
    // une grotte (butte rocheuse) tient sur la terre ferme, même en pente ; une faille fend un sol assez plat
    if (type === VEG_CAVE) return avg >= 0.3 && slope <= (placing ? 2.2 : 3);
    if (type === VEG_FISSURE) return avg >= 0.3 && slope <= (placing ? 0.9 : 1.3);
    // épave : eau peu profonde ou plage mouillée ; cratère : n'importe où hors de la mer
    if (type === VEG_WRECK) return avg >= -1 && avg <= 0.3;
    if (type === VEG_VOLCANO) return avg >= 0;
    // rien ne tient sur une paroi trop raide
    if (type === VEG_ROCKS) return avg >= (placing ? 0.12 : 0.08) && slope <= (placing ? 1 : 1.4);
    if (avg < (placing ? 0.2 : 0.1)) return false;
    // pas d'arbre planté au-dessus de la limite des arbres (comme ceux de la carte)
    if (type === VEG_FOREST && placing && avg > TREE_LINE) return false;
    return slope <= (type === VEG_FOREST ? (placing ? 1.4 : 1.8) : placing ? 0.6 : 0.9);
  }

  sanitize(x0: number, z0: number, x1: number, z1: number) {
    // le relief affiché est lissé : la retouche déborde de deux cases
    this.markVeg(x0 - 2, z0 - 2, x1 + 2, z1 + 2);
    for (let cz = Math.max(0, z0); cz <= Math.min(N - 1, z1); cz++)
      for (let cx = Math.max(0, x0); cx <= Math.min(N - 1, x1); cx++) {
        const k = this.ci(cx, cz);
        if (this.veg[k] && !this.vegFits(this.veg[k], this.cellAvg(cx, cz), this.cellSlope(cx, cz), false)) { this.veg[k] = 0; this.vegDirty = true; }
        // un ravin noyé (creusé sous l'eau avec l'outil Eau) disparaît
        if (this.rift[k] && this.cellAvg(cx, cz) < 0.1) { this.rift[k] = 0; this.decor[k] = 0; this.vegDirty = true; }
        // (une route en lacets reste tant que la pente ne dépasse pas celle des lacets)
        if (this.road[k] && !this.canRoad(cx, cz, true)) { this.road[k] = 0; this.roadsDirty = this.curvesStale = true; }
      }
    this.version++;
  }

  /** Le bâtiment passe à l'âge `age` (son modèle évolue) : la simulation en refait le compte */
  evolve(b: Building, age: number) {
    if (b.age === age) return;
    b.age = age;
    this.ageVersion++;
  }

  // ---------- Snapshots / sérialisation ----------
  snapshot(): Snapshot {
    return {
      heights: this.heights.slice(),
      road: this.road.slice(),
      veg: this.veg.slice(),
      biomePaint: this.biomePaint.slice(),
      cleared: this.cleared.slice(),
      rift: this.rift.slice(),
      paving: this.paving.slice(),
      buildings: [...this.buildings.values()].map((b) => ({ ...b })),
      nextId: this.nextId,
      wood: this.wood,
      stone: this.stone,
      brick: this.brick,
      lines: this.lines.map(copyLine),
      power: this.power.map(copyPower),
      curves: this.curves.map((c) => ({ id: c.id, pts: c.pts.slice() })),
    };
  }

  restore(s: Snapshot) {
    this.heights.set(s.heights);
    this.road.set(s.road);
    this.veg.set(s.veg);
    if (s.biomePaint) { this.biomePaint.set(s.biomePaint); this.biomeVersion++; }
    if (s.cleared) this.cleared.set(s.cleared);
    if (s.rift) this.rift.set(s.rift);
    if (s.paving) { this.paving.set(s.paving); this.pavingVersion++; }
    this.occ.fill(0);
    this.foot.fill(0);
    this.freeAt.clear(); this.freeCells.clear(); this.freeDoor.clear();
    this.buildings.clear();
    // (ceux de la grille d'abord : un bâtiment libre prend les cases qui restent)
    for (const b0 of s.buildings) this.buildings.set(b0.id, { ...b0 });
    for (const b of this.buildings.values()) if (!isFree(b)) this.occupy(b);
    for (const b of this.buildings.values()) if (isFree(b)) this.occupy(b);
    this.repairFootprints();
    this.nextId = s.nextId;
    if (s.wood !== undefined) this.wood = s.wood;
    if (s.stone !== undefined) this.stone = s.stone;
    if (s.brick !== undefined) this.brick = s.brick;
    // (une ligne dont une gare a disparu se replie d'elle-même au prochain passage de `Railway.refresh`)
    if (s.lines) this.lines = s.lines.map(copyLine);
    if (s.power) { this.power = s.power.map(copyPower); this.powerVersion++; }
    if (s.curves) { this.curves = s.curves.map((c) => ({ id: c.id, pts: c.pts.slice() })); this.curveMap = null; this.curvesStale = true; }
    this.roadsDirty = this.vegDirty = true;
    this.markTerrainAll();
    this.markVeg(0, 0, N - 1, N - 1);
    this.grazed.fill(0);
    this.bloom.fill(0);
    this.version++;
    for (const l of this.listeners) l.onReset();
  }

  toJSON() {
    const veg: number[] = [];
    for (let i = 0; i < this.veg.length; i++) if (this.veg[i]) veg.push(i, this.veg[i]);
    const roads: number[] = [];
    for (let i = 0; i < this.road.length; i++) if (this.road[i]) roads.push(i);
    const biomes: number[] = [];
    for (let i = 0; i < this.biomePaint.length; i++) if (this.biomePaint[i]) biomes.push(i, this.biomePaint[i]);
    const cleared: number[] = [], rift: number[] = [];
    for (let i = 0; i < this.cleared.length; i++) if (this.cleared[i]) cleared.push(i);
    for (let i = 0; i < this.rift.length; i++) if (this.rift[i]) rift.push(i);
    const paving: number[] = [];
    for (let i = 0; i < this.paving.length; i++) if (this.paving[i]) paving.push(i);
    const order = new Map([...this.buildings.keys()].map((id, i) => [id, i]));
    return {
      n: N,
      gen: this.gen,
      ...(this.isles ? { isles: this.isles } : {}),
      ...(this.explore === 'no' ? { explore: 'no' } : {}),
      ...(this.crossroads ? { crossroads: true } : {}),
      ...(this.staff ? { staff: this.staff } : {}),
      blason: this.blason,
      ...(this.blasonSeen ? { blasonSeen: 1 } : {}),
      ...(this.guide ? { guide: this.guide } : {}),
      ...(this.isleName !== DEFAULT_ISLE ? { isleName: this.isleName } : {}),
      ...(this.civ !== 'europe' ? { civ: this.civ } : {}),
      ...(this.carte !== 'continent' ? { carte: this.carte } : {}),
      ...(this.noTropic ? { noTropic: 1 } : {}),
      ...(this.highIsle ? { highIsle: this.highIsle } : {}),
      ...(this.exploredAt !== null ? { exploredAt: this.exploredAt } : {}),
      ...(this.coast ? { coast: 1 } : {}),
      ...(this.seaLevel ? { seaLevel: 1 } : {}),
      ...(this.zoneGen && this.isles ? { zoneGen: 1 } : {}),
      ...(this.modernSteps !== null ? { modern: this.modernSteps ? 1 : 0 } : {}),
      ...(this.ills.length ? { ills: this.ills.filter((i) => i.until > this.exp.clock) } : {}),
      ...(this.unburied ? { unburied: this.unburied } : {}),
      ...(this.deaths.length ? { deaths: this.deaths } : {}),
      ...(this.isles && this.mainGen !== GEN_VAR ? { mainGen: this.mainGen } : {}),
      ...(this.reveal ? { reveal: 1 } : {}),
      heights: Array.from(this.heights, (v) => Math.round(v * 100)),
      roads,
      veg,
      biomes,
      cleared,
      rift,
      ...(paving.length ? { paving } : {}),
      // décors de la carte (grottes, failles, épaves) déjà posés : ceux que le joueur efface ne reviennent pas au chargement
      ...(this.decorDone ? { decor: 1 } : {}),
      // le grand arbre : sa case (absent : pas encore de place, il en cherche une au chargement)
      ...(this.giant >= 0 ? { giant: this.giant } : {}),
      // la chute d'eau née du relief : le cap de l'amont (absent : une partie d'avant)
      ...(this.giant >= 0 && this.giantFall !== null ? { giantFall: Math.round(this.giantFall * 100) } : {}),
      // le cap des grottes tournées à la pose (case, angle en centièmes de radian), seulement celles qui existent encore
      ...(this.caveYaw.size ? { caveYaw: [...this.caveYaw].filter(([k]) => this.veg[k] === VEG_CAVE).flatMap(([k, a]) => [k, Math.round(a * 100)]) } : {}),
      // (7e case, pour un pan de rempart : 1 tour forcée, 2 simple pan forcé)
      buildings: [...this.buildings.values()].map((b) => {
        const r: (string | number)[] = [b.kind, b.x, b.z, b.rot, b.auto ? 1 : 0, b.age];
        if (b.small || b.tower !== undefined || b.patrols) r.push(b.small ? 1 : 0);
        if (b.tower !== undefined || b.patrols) r.push(b.tower === undefined ? 0 : b.tower ? 1 : 2);
        // (9e case : les patrouilles d'un poste de police ou d'une caserne)
        if (b.patrols) r.push(b.patrols);
        // (10e à 12e cases : la pose libre, centre au centième et cap au millième ; absentes, il est sur la grille)
        if (isFree(b)) { while (r.length < 9) r.push(0); r.push(Math.round(b.px! * 100), Math.round(b.pz! * 100), Math.round(b.yaw! * 1000)); }
        return r;
      }),
      nextId: this.nextId,
      ...(this.wishesMet ? { wishes: this.wishesMet } : {}),
      plaza3: PLAZA3,
      fort6: FORT6,
      torches: [...this.torches],
      basalt: lavaFields(this.basalt),
      ash: [...this.ash.keys()].filter((k) => this.ash[k]),
      // bâtiments abîmés : (rang dans la liste des bâtiments, réparations restantes et en tout, en secondes)
      ...(this.damaged.size ? { damaged: [...this.damaged].filter(([id]) => order.has(id)).flatMap(([id, d]) => [order.get(id)!, Math.round(d.t), Math.round(d.T)]) } : {}),
      ...(this.calam ? { calam: [this.calam.age, Math.round(this.calam.due)] } : {}),
      ...(this.starIron.length ? { starIron: this.starIron } : {}),
      ore: this.ore,
      wood: this.wood,
      stone: this.stone,
      crude: this.crude,
      fuel: this.fuel,
      brick: this.brick,
      ...(this.gold ? { gold: this.gold } : {}),
      ...(showStateEmpty(this.shows) ? {} : { shows: this.shows }),
      ...(researchEmpty(this.research) ? {} : { research: this.research }),
      trade: saveTradeState(this.trade),
      oil: [...this.oil.keys()].filter((k) => this.oil[k]),
      exp: this.exp,
      goals: this.goals,
      ...(saveDiplo(this.diplo) ? { diplo: this.diplo } : {}),
      ...(saveFleet(this.fleet) ? { fleet: saveFleet(this.fleet) } : {}),
      // routes de la mer : port et phare par leur rang dans la liste des bâtiments
      ...saveRoutes(this, order),
      difficulty: this.difficulty,
      diffV: DIFF_VERSION,
      ageBase: this.ageBase,
      ...(this.rateBase ? { rateBase: this.rateBase } : {}),
      // arrêts des lignes : par rang dans la liste des bâtiments (les numéros changent au chargement) ; points de passage des
      // tronçons : par case
      lines: this.lines.map((l) => {
        const kept = l.stops.map((id, i) => (order.has(id) ? i : -1)).filter((i) => i >= 0), via = mergeVia(l.via, kept);
        return { c: l.color, s: kept.map((i) => order.get(l.stops[i])!), ...(via ? { v: via } : {}), ...(l.freight ? { f: 1 } : {}) };
      }),
      // lignes électriques : la centrale puis les bâtiments raccordés, par rang dans la liste des bâtiments (une ligne sans sa
      // centrale, ou sans plus rien de raccordé, s'oublie)
      ...(this.power.length ? { power: this.power.filter((l) => order.has(l.stops[0])).map((l) => l.stops.filter((id) => order.has(id)).map((id) => order.get(id)!)).filter((s) => s.length >= 2) } : {}),
      portal: this.portal,
      isleGuard: { waves: this.isleGuard.waves },
      ...(this.portalWoken ? { portalWoken: true } : {}),
      ...(this.war ? { war: this.war } : {}),
      // routes en courbe (au centième) ; celles dont il ne reste aucune case de route s'oublient
      curves: (this.trimCurves(), this.curves).map((c) => c.pts.map((v) => Math.round(v * 100))),
    };
  }

  /**
   * Bâtiments devenus plus grands depuis la sauvegarde (soins, école, secours, lieux de culte, ateliers, moulins, passés en
   * 2 × 2) : chacun s'étend sur l'une des quatre places de 2 × 2 qui contiennent sa case, libre d'autres bâtiments et de routes,
   * hors de l'eau (de préférence sans champ ni forêt, qui s'effacent) ; le sol s'aplanit. Sans place, il reste en 1 × 1
   * (`small`) et réessaie au prochain chargement. De même pour la place du village (1 × 1 → 3 × 3) et le forum (2 × 2 → 3 × 3)
   * des sauvegardes d'avant (`plaza3` absent) : leur nouvelle emprise entoure l'ancienne, centrée sur elle de préférence ;
   * sans place, ils gardent l'ancienne taille, sans chevaucher personne
   */
  private growLarge(buildings: Building[], heights: Float32Array, road: Uint8Array, veg: Uint8Array, plaza3: boolean, fort6 = true) {
    const owner = new Int32Array(N * N);
    // (un bâtiment libre a déjà sa taille : il ne grandit pas, et garde pour lui les cases qu'il touche)
    const mark = (b: Building) => { if (isFree(b)) { for (const [x, z] of cellsUnder(poseOf(b))) if (this.inCells(x, z)) owner[this.ci(x, z)] = b.id; return; } const s = sizeOf(b); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (this.inCells(b.x + i, b.z + j)) owner[this.ci(b.x + i, b.z + j)] = b.id; };
    const grows = (b: Building) => !isFree(b) && (GREW.includes(b.kind) || (GREW3.includes(b.kind) && (!plaza3 || !!b.small)) || (b.kind === 'fort' && (!fort6 || !!b.small)));
    const grow = buildings.filter(grows);
    for (const b of buildings) if (!grows(b)) mark(b);
    // l'ancienne emprise de chacun lui appartient d'office : un voisin qui grandit ne la prend pas
    for (const b of grow) { const o = smallSize(b.kind); for (let j = 0; j < o; j++) for (let i = 0; i < o; i++) if (this.inCells(b.x + i, b.z + j)) owner[this.ci(b.x + i, b.z + j)] = b.id; }
    const avg = (x: number, z: number) => (heights[this.vi(x, z)] + heights[this.vi(x + 1, z)] + heights[this.vi(x, z + 1)] + heights[this.vi(x + 1, z + 1)]) / 4;
    const fits = (b: Building, x: number, z: number) => {
      const S = KINDS[b.kind].size;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const cx = x + i, cz = z + j;
        if (!this.inCells(cx, cz)) return false;
        const k = this.ci(cx, cz);
        if ((owner[k] && owner[k] !== b.id) || road[k] || avg(cx, cz) < 0.05) return false;
      }
      return true;
    };
    const vegIn = (x: number, z: number, S: number) => { let n = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (veg[this.ci(x + i, z + j)]) n++; return n; };
    // d'abord ceux qui n'ont jamais été marqués « petits » (dont les vrais 2 × 2, en place), puis les petits qui réessaient
    for (const b of [...grow.filter((q) => !q.small), ...grow.filter((q) => q.small)]) {
      // les places qui contiennent l'ancienne emprise ; d'abord la plus centrée sur elle, puis la moins boisée
      const S = KINDS[b.kind].size, d = S - smallSize(b.kind), all: [number, number][] = [];
      for (let dz = 0; dz <= d; dz++) for (let dx = 0; dx <= d; dx++) all.push([b.x - dx, b.z - dz]);
      const off = (s: [number, number]) => Math.hypot(s[0] - (b.x - d / 2), s[1] - (b.z - d / 2));
      const spots = all.filter(([x, z]) => fits(b, x, z));
      if (!spots.length) { b.small = true; mark(b); continue; }
      const [x, z] = spots.reduce((best, s) => (off(s) * 10 + vegIn(s[0], s[1], S) < off(best) * 10 + vegIn(best[0], best[1], S) - 1e-9 ? s : best));
      delete b.small;
      b.x = x; b.z = z;
      mark(b);
      // aplanir sans toucher aux coins partagés avec un voisin ; les champs et les arbres de l'emprise s'effacent
      const held = (vx: number, vz: number) => { for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) { const cx = vx + dx, cz = vz + dz; if (this.inCells(cx, cz) && owner[this.ci(cx, cz)] && owner[this.ci(cx, cz)] !== b.id) return true; } return false; };
      let h = 0;
      for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) h += heights[this.vi(x + i, z + j)] / ((S + 1) * (S + 1));
      // le quai du port reste remblayé au-dessus de l'eau
      if (b.kind === 'harbor') h = Math.max(h, 0.12);
      for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) if (!held(x + i, z + j)) heights[this.vi(x + i, z + j)] = h;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) veg[this.ci(x + i, z + j)] = 0;
    }
  }

  fromJSON(d: any) {
    if (!d || d.n !== N || !Array.isArray(d.heights) || d.heights.length !== this.heights.length) throw new Error('Sauvegarde incompatible');
    const heights = new Float32Array(d.heights.length);
    for (let i = 0; i < heights.length; i++) heights[i] = (+d.heights[i] || 0) / 100;
    const road = new Uint8Array(N * N), veg = new Uint8Array(N * N);
    for (const i of d.roads ?? []) if (i >= 0 && i < road.length) road[i] = 1;
    for (let i = 0; i + 1 < (d.veg ?? []).length; i += 2) if (d.veg[i] >= 0 && d.veg[i] < veg.length) veg[d.veg[i]] = d.veg[i + 1];
    // les jardins ont été retirés du jeu (l'arène les remplace) : leurs cases redeviennent de l'herbe
    for (let k = 0; k < veg.length; k++) if (veg[k] === VEG_GARDEN) veg[k] = 0;
    const buildings: Building[] = [];
    let id = 1;
    const ids: number[] = [];
    const paving = new Uint8Array(N * N);
    for (const k of Array.isArray(d.paving) ? d.paving : []) if (k >= 0 && k < N * N) paving[k] = 1;
    for (const r of d.buildings ?? []) {
      // les pavés posés comme une décoration (avant qu'ils ne deviennent un habillage du sol) : leur case devient pavée
      if (r[0] === 'paving') { ids.push(-1); const k = (r[2] | 0) * N + (r[1] | 0); if (k >= 0 && k < N * N) paving[k] = 1; continue; }
      ids.push(KINDS[r[0] as KindId] ? id : -1);
      if (!KINDS[r[0] as KindId]) continue;
      buildings.push({ id: id++, kind: r[0], x: r[1] | 0, z: r[2] | 0, rot: (r[3] | 0) & 3, auto: !!r[4], age: r[5] | 0, ...(r[6] ? { small: true } : {}), ...(r[7] === 1 ? { tower: true } : r[7] === 2 ? { tower: false } : {}), ...(patrolsOf({ kind: r[0], patrols: r[8] }) ? { patrols: patrolsOf({ kind: r[0], patrols: r[8] }) } : {}), ...(readFree(r)) });
    }
    // le château devenait la gare à l'âge industriel : ceux qui servent d'arrêt à une ligne deviennent la gare centrale, les
    // autres redeviennent des châteaux
    const stops = new Set<number>();
    for (const l of Array.isArray(d.lines) ? d.lines : []) for (const i of Array.isArray(l?.s) ? l.s : []) if (ids[i] > 0) stops.add(ids[i]);
    for (const b of buildings) if (b.kind === 'landmark' && b.age >= 3 && stops.has(b.id)) b.kind = 'terminal';
    this.growLarge(buildings, heights, road, veg, d.plaza3 === PLAZA3, d.fort6 === FORT6);
    // les sauvegardes d'avant le plan du continent n'ont pas de version : leur climat reste celui de la version 1
    this.gen = Number.isInteger(d.gen) && d.gen > GEN_FIXED ? d.gen : GEN_FIXED;
    // (la place des îles se tire de la graine et de la sorte d'archipel, `isles.kind` : le reste de celle de la sauvegarde
    // n'est là que pour qui la lit au dehors. Sans sorte, les deux îles rivales, comme toutes les parties d'avant l'île des pirates)
    this.isles = this.gen === GEN_ARCH ? archLayout(this.seed, N, readIsleKind(d.isles?.kind), isleSize(d.isles)) : null;
    this.explore = d.explore === 'no' ? 'no' : 'ask';
    this.crossroads = d.crossroads === true;
    this.staff = readStaff(d.staff);
    this.civ = readCiv(d.civ);
    this.carte = readCarte(d.carte);
    this.noTropic = d.noTropic === 1;
    this.highIsle = this.carte === 'lagon' ? readHigh(d.highIsle) : 0;
    this.blason = readBlason(d.blason, this.civ);
    this.isleName = readIsleName(d.isleName);
    // une ancienne partie (sans blason) ne voit pas la fenêtre s'ouvrir d'elle-même : le blason se change dans les paramètres
    this.blasonSeen = d.blasonSeen === 1 || d.blason === undefined;
    this.guide = readGuide(d.guide);
    this.exploredAt = Number.isInteger(d.exploredAt) && this.isles ? d.exploredAt : null;
    this.coast = d.coast === 1 ? 1 : 0;
    this.seaLevel = d.seaLevel === 1 && this.isles ? 1 : 0;
    this.zoneGen = d.zoneGen === 1 && this.isles ? 1 : 0;
    this.modernSteps = d.modern === 1 ? true : d.modern === 0 ? false : null;
    this.ills = readIlls(d.ills);
    this.unburied = readUnburied(d);
    this.deaths = readDeaths(d.deaths);
    this.mainGen = this.isles && [GEN_FIXED, 2, 5].includes(d.mainGen) ? d.mainGen : GEN_VAR;
    this.reveal = d.reveal === 1 && !!this.isles;
    const biomePaint = new Uint8Array(N * N);
    for (let i = 0; i + 1 < (d.biomes ?? []).length; i += 2) if (d.biomes[i] >= 0 && d.biomes[i] < N * N && d.biomes[i + 1] >= 1 && d.biomes[i + 1] <= BIOME_NAMES.length) biomePaint[d.biomes[i]] = d.biomes[i + 1];
    const cleared = new Uint8Array(N * N), rift = new Uint8Array(N * N);
    for (const k of Array.isArray(d.cleared) ? d.cleared : []) if (k >= 0 && k < N * N) cleared[k] = 1;
    for (const k of Array.isArray(d.rift) ? d.rift : []) if (k >= 0 && k < N * N) rift[k] = 1;
    // les failles d'un clic des anciennes parties (une case, forme tirée de la case) : leur emprise devient un ravin, à la
    // même place et de la même taille (rien n'y était bâti) ; la case perd sa marque
    for (let k = 0; k < N * N; k++) {
      if (veg[k] !== VEG_FISSURE) continue;
      for (const c of this.decorCells(k % N, Math.floor(k / N), VEG_FISSURE)) if (c >= 0 && c < N * N) rift[c] = 1;
      veg[k] = 0;
    }
    this.decorDone = !!d.decor;
    // (avant `restore`, qui refait les emprises ; absent ou abîmé : il cherche sa place au chargement, `placeGiantTree`)
    this.giant = Number.isInteger(d.giant) && d.giant >= 0 && d.giant < N * N ? d.giant : -1;
    this.giantFall = this.giant >= 0 && Number.isFinite(d.giantFall) ? d.giantFall / 100 : null;
    // (avant `restore`, qui refait les emprises des grottes d'après leur cap)
    this.caveYaw.clear();
    const cy = Array.isArray(d.caveYaw) ? d.caveYaw : [];
    for (let i = 0; i + 1 < cy.length; i += 2) if (cy[i] >= 0 && cy[i] < N * N && Number.isFinite(cy[i + 1])) this.caveYaw.set(cy[i], cy[i + 1] / 100);
    this.restore({ heights, road, veg, biomePaint, cleared, rift, paving, buildings, nextId: id });
    this.torches = new Set((d.torches ?? []).filter((k: number) => k >= 0 && k < N * N));
    this.basalt.fill(0);
    const lava = d.basalt ?? [];
    for (let i = 0; i + 1 < lava.length; i += 2) if (lava[i] >= 0 && lava[i] < N * N) this.basalt[lava[i]] = Math.min(1, Math.max(0, lava[i + 1] / 100));
    this.ash.fill(0);
    for (const k of d.ash ?? []) if (k >= 0 && k < N * N) this.ash[k] = 1;
    this.damaged.clear();
    const dm = Array.isArray(d.damaged) ? d.damaged : [];
    for (let i = 0; i + 2 < dm.length; i += 3) {
      const id = ids[dm[i]] ?? -1, t = +dm[i + 1], T = +dm[i + 2];
      if (id > 0 && Number.isFinite(t) && Number.isFinite(T) && t > 0 && T > 0) this.damaged.set(id, { t: Math.min(t, T), T });
    }
    this.flooded.fill(0);
    this.calam = Array.isArray(d.calam) && d.calam.length === 2 && d.calam.every((v: unknown) => Number.isFinite(+(v as number))) ? { age: +d.calam[0], due: +d.calam[1] } : null;
    this.starIron = (Array.isArray(d.starIron) ? d.starIron : []).filter((k: unknown) => Number.isInteger(k) && (k as number) >= 0 && (k as number) < N * N);
    this.ore = Math.max(0, +d.ore || 0);
    // (une partie d'avant les envies des habitants repart à zéro)
    this.wishesMet = Math.max(0, Math.floor(+d.wishes || 0));
    this.wood = d.wood === undefined ? START_WOOD : Math.max(0, +d.wood || 0);
    this.stone = d.stone === undefined ? START_STONE : Math.max(0, +d.stone || 0);
    this.crude = Math.max(0, +d.crude || 0);
    this.fuel = Math.max(0, +d.fuel || 0);
    this.brick = Math.max(0, +d.brick || 0);
    this.gold = Math.max(0, +d.gold || 0);
    this.shows = readShowState(d.shows);
    // (une partie d'avant les recherches n'en a aucune)
    this.research = readResearchState(d.research);
    this.trade = readTradeState(d.trade, archipelagoOn(this));
    // une ancienne sauvegarde n'a pas de gisements : ils se tirent de la graine au chargement (addDefaultDecor)
    this.oil.fill(0);
    for (const k of Array.isArray(d.oil) ? d.oil : []) if (k >= 0 && k < N * N) this.oil[k] = 1;
    // le monde souterrain a été retiré du jeu : les galeries tenues, filons abattus et tunnels des anciennes sauvegardes
    // (`claimed`, `mined`, `dug`, `digs`) sont ignorés
    this.mined = new Set(); this.claimed = new Set(); this.dug = new Set(); this.digs = [];
    this.exp = readExpState(d.exp);
    // (absents : une partie d'avant les objectifs, ce qui est déjà rempli comptera fait, sans récompense)
    this.goals = readGoalState(d.goals);
    // (une partie d'avant la diplomatie : personne de rencontré)
    this.diplo = readDiplo(d.diplo);
    this.fleet = readFleet(d.fleet);
    // (une ancienne sauvegarde n'a ni route de commerce ni route éclairée)
    ({ routes: this.routes, lit: this.lit } = readRoutes(d, ids));
    this.difficulty = readDifficulty(d.difficulty, d.diffV);
    // une ancienne sauvegarde n'en a pas : tout le village compte pour l'âge suivant
    this.ageBase = {};
    for (const [k, n] of Object.entries(d.ageBase ?? {})) { const v = Math.floor(+(n as number)); if (KINDS[k as KindId] && Number.isFinite(v) && v > 0) this.ageBase[k as KindId] = v; }
    this.rateBase = Array.isArray(d.rateBase) ? d.rateBase.filter((k: unknown) => typeof k === 'string') : null;
    this.lines = [];
    for (const l of Array.isArray(d.lines) ? d.lines : []) {
      const all: number[] = (Array.isArray(l?.s) ? l.s : []).map((i: number) => ids[i] ?? -1);
      const kept = all.map((id, i) => (id > 0 ? i : -1)).filter((i) => i >= 0), stops = kept.map((i) => all[i]);
      // points de passage : des cases de la carte, un tronçon par paire d'arrêts (les anciennes parties n'en ont pas)
      const legs = Array.isArray(l?.v) ? all.slice(1).map((_, i) => (Array.isArray(l.v[i]) ? l.v[i] : []).filter((k: unknown) => Number.isInteger(k) && (k as number) >= 0 && (k as number) < N * N)) : undefined;
      const via = mergeVia(legs, kept);
      if (stops.length >= 2) this.lines.push({ id: this.lines.length + 1, stops, color: Number.isFinite(+l.c) ? +l.c : 0xd8553c, ...(via ? { via } : {}), ...(l.f ? { freight: true } : {}) });
    }
    // les lignes électriques (une partie d'avant les lignes n'en a pas : aucune)
    this.power = [];
    for (const l of Array.isArray(d.power) ? d.power : []) {
      const stops = (Array.isArray(l) ? l : []).map((i: unknown) => (Number.isInteger(i) ? ids[i as number] ?? -1 : -1));
      if (!(stops[0] > 0)) continue;
      const kept = stops.filter((id: number, i: number) => id > 0 && stops.indexOf(id) === i);
      if (kept.length >= 2) this.power.push({ id: this.power.length + 1, stops: kept });
    }
    this.powerVersion++;
    // une partie d'avant l'île du portail n'en a pas : elle se joue sans
    this.portal = readPortal(d.portal, N);
    // (une ancienne sauvegarde a aussi `days`, les jours tenus, que rien ne lisait : ignoré)
    const g = d.isleGuard ?? {};
    this.isleGuard = { waves: Math.max(0, Math.floor(+g.waves || 0)) };
    this.portalWoken = d.portalWoken === true;
    this.war = d.war && typeof d.war === 'object' ? d.war : null;
    this.curves = [];
    for (const c of Array.isArray(d.curves) ? d.curves : []) {
      if (!Array.isArray(c) || c.length < 4 || c.length % 2 || !c.every((v) => Number.isFinite(+v))) continue;
      this.curves.push({ id: this.curves.length + 1, pts: c.map((v: number) => +v / 100) });
    }
    this.curveMap = null;
    // (une ancienne sauvegarde garde des courbes à moitié démolies : coupées au premier dessin)
    this.curvesStale = true;
    this.roadsDirty = true;
  }
}

/**
 * Points de passage d'une ligne qui ne garde que certains de ses arrêts (`kept` : leurs rangs, dans l'ordre) : les tronçons
 * fondus en un seul mettent leurs points bout à bout. undefined s'il n'y en a aucun
 */
export function mergeVia(via: number[][] | undefined, kept: number[]): number[][] | undefined {
  if (!via?.some((v) => v.length)) return undefined;
  const out: number[][] = [];
  for (let j = 0; j + 1 < kept.length; j++) out.push(via.slice(kept[j], kept[j + 1]).flat());
  return out.some((v) => v.length) ? out : undefined;
}

/** Champs de lave à sauvegarder : paires (case, couverture en %) */
function lavaFields(basalt: Float32Array) {
  const out: number[] = [];
  for (let k = 0; k < basalt.length; k++) if (basalt[k] > 0.01) out.push(k, Math.round(basalt[k] * 100));
  return out;
}
