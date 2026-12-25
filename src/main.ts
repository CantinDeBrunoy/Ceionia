import { HIGH_ISLE } from './world/highIsland';
import { type Civ, currentCiv, markMahinaPlayed, peopleOf, readCiv, setCiv } from './civ';
import './style.css';
import { isTyping } from './core/typing';
import './hudTheme.css';
import './hudAllege.css';
import './i18n/data';
import { loadLang, loadRest } from './i18n/load';
import { onLangChange, tr, nplural, getLang } from './i18n';
import { onItch, sendVisit, startAudience, type Audience } from './audience';
import * as THREE from 'three';
import { World, N, VEG_VOLCANO, VEG_FOREST, setMapSize } from './world/world';
import { buildingSpots, pickVoices } from './audio/spots';
import { CALLS } from './audio/voices';
import { Underground, UZ_NAMES } from './world/underground';
import type { UnderView } from './render/underView';
/**
 * Le monde souterrain (décor, créatures) est chargé à part, à la première descente. Il n'est plus accessible au joueur (retiré
 * du jeu) : le moteur (vue, troupes, combats, caméra) reste pour les Enfers ; `__game.enterUnder(case)` y descend encore
 */
let underModule: Promise<typeof import('./render/underView')> | null = null;
const loadUnder = () => (underModule ??= import('./render/underView'));
import type { HellMode } from './hellMode';
let hellModule: Promise<typeof import('./hellMode')> | null = null;
const loadHell = () => (hellModule ??= import('./hellMode'));
import { newWorld, addDefaultDecor, mapDef, newSeed, playSize, CONTINENT } from './world/mapgen';
import { placeGiantTree } from './world/giantTree';
import { GEN, GEN_ARCH } from './world/continent';
import { ARCH_N } from './world/archipelago';
import { TerrainView, SNOWY } from './render/terrainView';
import { BuildingView } from './render/buildings';
import { RoadView, roadSnowStep } from './render/roads';
import { stepWind } from './render/wind';
import { Helis } from './render/helis';
import { Airships } from './render/airships';
import { Fairground } from './render/fairground';
import { ZooView } from './render/zoo';
import { ShowDirector } from './shows';
import { AlpineView } from './render/alpine';
import { Emergencies } from './render/emergency';
import { Transports } from './render/transports';
import { SeaRouteView } from './render/seaRouteView';
import { closeRoute, destName, lightRoute, openRoute, routedPorts, stepRoutes, unlightRoute, type Cargo, type RouteDest } from './sim/seaRoutes';
import { ecoPace } from './sim/economy';
import { VegView, cropOf, syncChunks } from './render/vegetation';
import { Environment } from './render/env';
import { computeSeason, makeSeasonState, setTropicSeasons } from './render/season';
import { CameraRig, SURFACE_MIN_PITCH, PointerInfo, ToolInput, CAM_SENS } from './core/camera';
import { GameTime } from './core/time';
import { SurfaceGate } from './core/surface';
import { Sim, modernStepsFor, ageKey } from './sim/sim';
import { sickToll, theftToll, applySick, applyTheft, sickNews, theftNews, DEATH_MIN_POP, applyMourning, logDeath, naturalRate, naturalNews, NATURAL } from './sim/mishaps';
import { Funeral } from './render/funeral';
import { doorCells, doorSide } from './build/placement';
import { GEAR_BY } from './sim/gear';
import { Agents } from './sim/agents';
import { Patrols, PATROL_MAX, stationWalks, stationRole, STATION_WALK_MAX, STATION_WALK_SIZE } from './sim/patrols';
import { Sentinels, SENTINEL_MAX } from './sim/sentinels';
import { PatrolView, HoundView } from './render/patrols';
import { GiantTreeView } from './render/giantTree';
import { Fauna } from './render/fauna';
import { Eruptions, ERUPTION_DUR } from './render/eruption';
import { Streams } from './render/streams';
import { Atmosphere, MTN_STEPS } from './render/atmosphere';
import { NightSky, SkyShowKind, skyNewsText } from './render/nightSky';
import { SNOW, setSnowMap } from './render/snow';
import { AmbientLife } from './render/life';
import { Glow } from './render/glow';
import { holdModels, loadModels } from './render/assets';
import { Thumbs } from './render/thumbs';
import { AgePrep } from './render/agePrep';
import { ToolController, ToolId } from './build/tools';
import { AudioEngine, soundSettings, VOL_V, type MusicScene } from './audio/audio';
import { UI, UIHost } from './ui/ui';
import { chooseControls, haltPop, menuConfirm, showMenu } from './ui/menu';
import { chooseBlason } from './ui/blason';
import { setTeamBlason } from './render/teamPaint';
import { Blason, CIV_BLASON, readIsleName } from './sim/blason';
import { Controls, loadControls, saveControls, guessLayout } from './core/controls';
import { Tutorial } from './ui/tutorial';
import { readGuide, type Guide } from './build/prologue';
import { chapters } from './ui/tutorialChapters';
import { railChapter, railWanted, stationPairs } from './ui/tutorialRail';
import { buildChapters } from './ui/tutorialBuild';
import { isStation } from './sim/freight';
import { allyIsle, allyView, allyPostReady, allyPostWhy, harborAtAlly, allyHarborSpot } from './sim/allyLand';
import { SpotBeacon } from './render/spotBeacon';
import { AGES, BUILD_CATS, KINDS, KIND_ORDER, Building, sizeOf, lineOf, type KindId, frontOf, isFree, midX, midZ, yawOf } from './build/catalog';
import { MISSIONS, VICTORY, applyEffects, noteTry, TRY_LOST } from './sim/missions';
import { hasPerk, WAKE_WARN, SAT_WAKE_WARN } from './sim/legacy';
import { LINE_KINDS, stepResearch, type ResearchLine } from './sim/research';
import { stepGoals, rewardEffects, type GoalCtx } from './sim/goals';
import { SpaceCast, showVictory, showVoyage } from './ui/spaceViews';
import { L_GONE, L_LIFT } from './render/expeditionScenes';
import { Parade, Spot } from './render/parade';
import { Fires } from './render/fires';
import { Calamities } from './calamities';
import type { CalamityKind } from './sim/calamity';
import { Traffic } from './render/traffic';
import { Halos } from './render/halos';
import { RailBoost } from './render/railBoost';
import { PowerView } from './render/powerLines';
import { PowerLine, isPlant, pickWhy, powerName } from './sim/power';
import { UpgradeBadges } from './render/upgradeBadges';
import { Expeditions, readTeamNote, type Report, type TeamNote } from './sim/expeditions';
import { Railway, LINE_COLORS } from './sim/railway';
import { RailView } from './render/railway';
import { RailEditState, TrackEditor } from './build/trackEdit';
import { ExpeditionView, followPoint } from './render/expeditionView';
import { PavingView } from './render/paving';
import { Festivities } from './render/festivities';
import { Trophies, trophiesWon } from './render/trophies';
import { FounderStaff } from './render/founderStaff';
import { STAFF_PERK, staffOfOld, staffOfOpen, staffNow, theftBeforePortal } from './sim/staff';
import { hellFallen } from './sim/kingdom';
import { HomeButton, awayFromHome } from './ui/homeButton';
import { PenView } from './render/pens';
import { OilSeeps } from './render/oilSeeps';
import { PortalView } from './render/portal';
import { BlightView } from './render/blight';
import { isleBlight } from './world/blight';
import { ISLE_UP, ISLE_WAKE } from './render/expeditionScenes';
import { isleDefenses, nearIsle, villageBarracks } from './world/portal';
import { IsleFerry } from './render/isleFerry';
import { NavalConflict } from './render/navalConflict';
import { NavalBattleView, FleetMoorings, navalFrame } from './render/navalBattleView';
import { conchTale, conchWhy, playConch, type ConchPick } from './sim/conch';
import { NavalBattle, SEA_RETRY_DAYS, type NavalChoice } from './sim/navalBattle';
import { afloat, armShip, armWhy, fleetBack, fleetCap, shipLabel, stepFleet, MIN_FLEET } from './sim/fleet';
import type { ConflictState } from './sim/navalConflict';
import { IsleRuins } from './render/isleRuins';
import { RivalTowns } from './render/rivalTowns';
import { PirateLair } from './render/pirateLair';
import { setFxDensity } from './render/combatFx';
import { War, clockText } from './sim/war';
import { INVASION_WAVES } from './sim/hell';
import { KingdomStage } from './kingdomStage';
import { PortalStage } from './portalStage';
import { StaffStage } from './staffStage';
import { portalCineReady } from './portalCine';
import { TrophyStage } from './trophyStage';
import { cineCalm, trophyOfMission } from './trophyCine';
import { WarTips, WarTipState, type WarTipId } from './ui/warTips';
import { RateCard, rateProgress } from './ui/rateCard';
import { BattleLayer } from './render/battleUnits';
import { CommandUI, Theater, PORTAL_REACH } from './ui/command';
import { troopPortrait } from './render/troopPortraits';
import { PortalChoice } from './ui/portalChoice';
import { WorldChoice } from './ui/worldChoice';
import { PopupGate } from './ui/popupGate';
import { canExpand, expandWorld, expandOrUndo, repairCoast, repairSea } from './world/expand';
import { CHOICE_LABEL, crossroadsDue, crossroadsSettled, hellWay, worldWay, type Way } from './sim/crossroads';
import { DiploChoice } from './ui/diploChoice';
import type { ConflictWay } from './ui/ways';
import { addBoon, bindPostReady, allyPostReadyNow, pathDue, ageGate, allyPending, archipelagoOn, chooseAlly, choosePath, conflictState, endgameOpen, endgameWhy, peopleName, isleName, isleOf, rivalOf, battleReady, loseAllyBattle, claimVictory, chooseVictors, WAR_SPOILS, RETRY_DAYS, setTale, pirateTale, plunder, REAVERS, RAIDER_GOLD, type Victors } from './sim/diplomacy';
import { RivalBattle, BattleGoal, BATTLE_LIMIT, type BattleKind, type Scheme } from './sim/rivalBattle';
import { AirStrike } from './render/airStrike';
import { GamesCeremony } from './render/gamesCeremony';
import { navalFrame as seaFrame } from './render/navalBattleView';
import { gamesStage, deliver as gamesDeliver, deliverWhy as gamesDeliverWhy, startHost, stepHost, settleSurprise, playTrial, trialChance, ceremonyDone, chooseEnd, welcomeScore, hostShare, medals, TRIALS, GAMES_SITE, type TrialPick, type GamesEnd } from './sim/islandGames';
import type { GamesView } from './ui/diploChoice';
import { nextBattle, campaignResult, corps, corpsTroops, raidDue, raidLevel, stepCamp, RAID_GRACE, HOLD_SHARE, type Front } from './sim/campaign';
import { chapterDone, chaptersUpTo, conflictAge, inSaga, isChapterLabel, signPeace, stepSaga, stepNow, seaBefore, seaWon, seaLost, seaReady, isSeaStep, type SagaCtx, type SeaStep } from './sim/saga';
import { chapterTitle } from './sim/diploRoad';
import { RivalCamp } from './render/rivalCamp';
import type { TroopKind } from './sim/army';
import { roadView } from './sim/diploRoad';
import type { People } from './world/archipelago';
import { nextGoal } from './sim/objective';
import { SaveData, Settings, Quality, saveSlot, claimSlot, slotTaken, isTabKey, exportSlot, loadSlot, openSlot, setAside, exportAside, clockOf, readClock, deleteSlot, exportSave, readSaveFile, loadSettings, saveSettings, settingsForSave, graphicsOf, withQuality, readCamSens, readSeasonsOff, guidedOn, setGuided, resumeGuided, hasHome } from './save/save';
import { Difficulty, DEFAULT_DIFFICULTY, isDifficulty, rulesOf } from './sim/difficulty';
import { EmptyLots } from './render/still';
import { AdaptiveQuality, LightStart, FpsMeter, GfxParams, MAX_LEVEL, paramsAt } from './render/adaptive';
import { weakGpu, probeRenderer, chipOf, softGpu } from './render/gpu';
import { LoadingScreen, MODELS_K, painted } from './ui/loading';
import { whenIdle } from './ui/preload';
import { VoyageStage } from './voyageStage';
import { OpeningStage } from './openingStage';
import { openingDue } from './openingCine';
import { OpeningFilm } from './ui/opening';
import { VoyageFilm, clearFilmMark, readFilmMark } from './ui/voyage';
import { WarmUp } from './render/warmup';
import { LoopGuard, errorText } from './core/loopGuard';
import { CompileJob, compilePaced, representatives, firstUseAll } from './render/precompile';
import { dropStandIns, standIns } from './render/standIns';
import { frontPerks, campPerks, isZoneKind, FRONT_KINDS, allyZone, rivalZone, frontOpen } from './sim/concession';
import { setModelAlly } from './render/models';
import { ConcessionView } from './render/concessionView';
import { HEARTH } from './render/workshop';

/** L'erreur d'« Explorer le monde » quand le navigateur refuse la sauvegarde du monde agrandi */
const SAVE_REFUSED = 'sauvegarde refusée';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui') as HTMLElement;
const coarse = window.matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
if (coarse) document.body.classList.add('low-fx');

// puce graphique modeste (intégrée, logicielle) : pas d'anticrénelage multi-échantillons, et le réglage « Auto » part plus bas
const GPU_NAME = probeRenderer();
const weak = weakGpu(GPU_NAME, navigator.hardwareConcurrency ?? 8);
/** palier de départ du réglage « Auto » : déjà allégé sur une puce graphique faible */
const START_LEVEL = weak ? 2 : 0;
const newAdaptive = () => { const a = new AdaptiveQuality(); a.level = START_LEVEL; return a; };
const renderer = (() => {
  try { return new THREE.WebGLRenderer({ canvas, antialias: !coarse && !weak, powerPreference: 'high-performance' }); }
  catch (e) {
    // (sans 3D, la page restait vide, sans un mot)
    void loadLang(getLang()).then(() => haltPop(uiRoot, tr('Votre navigateur n’arrive pas à afficher la 3D'), tr('Activez « l’accélération matérielle » (ou « graphique ») dans les paramètres du navigateur, relancez-le, puis rouvrez le jeu.'),
      [[tr('Recharger'), () => location.reload()]]));
    throw e;
  }
})();
// finesse de l'image plafonnée (1,5 pixel par point d'écran au plus) : voir `applyQuality`
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const audio = new AudioEngine();
/** Les réglages du son enregistrés, appliqués au moteur (au menu principal comme en partie) */
const audioSettings = (s: Partial<Settings>) => Object.assign(audio, soundSettings(s));
// (le film de la traversée : un clic quand le son attend encore un geste lance la musique au lieu de passer le film)
VoyageFilm.soundLocked = () => audio.locked && !audio.muteMusic;
/** distance de la caméra quand elle revient sur le village (assez près pour reconnaître ses maisons) */
const VILLAGE_DIST = 30;
/** La vue du passage d'âge : sa durée (s) et son inclinaison (un peu plus rasante que la vue d'ensemble, 0,85) */
const AGE_SHOT = 5.5, AGE_PITCH = 0.62;
/** …visée en deçà du centre du village, vers la caméra, de cette part de la distance (le village au-dessus de la bannière) */
const AGE_OFF = 0.2;
/** après un appui sur la carte, la vue ne part pas d'elle-même pendant ce temps (ms ; voir `Game.handsBusy`) */
const HANDS_MS = 3000;
/** après un appui sur la carte, récits et décisions d'expédition attendent ce temps (ms ; voir `Game.midGesture`) */
const GESTURE_MS = 1500;
/** la parade des colons, une fois la fusée lâchée par la caméra : secondes de jeu, et secondes réelles au moins, avant le voyage */
const PARADE_G = 10, PARADE_MS = 6000;
/** En développement, `?…&ancienne` : une partie mahina sur l'île de lagon d'avant l'île haute (les planches avant / après) */
const OLD_ISLE = import.meta.env.DEV && new URLSearchParams(location.search).has('ancienne');
const AUTOSTART = 'village-lowpoly:autostart';
/** Attente du retour de la carte graphique avant de recharger la partie (voir `Game.watchGpu`) */
const GPU_WAIT = 4000;
/** Une sauvegarde refusée est redite au joueur après ce temps (ms) */
const SAVE_WARN = 5 * 60_000;
/** Attente avant de recharger la page après un export : le navigateur commence le téléchargement (ms) */
const EXPORT_WAIT = 800;
/** La question posée avant qu'un fichier importé ne remplace le village du joueur */
const IMPORT_ASK = () => tr('Le village du fichier va remplacer le vôtre. Le vôtre sera d’abord enregistré dans un fichier, pour pouvoir y revenir.');
/** Secondes entre deux réglages de l'ambiance sonore */
const AUDIO_STEP = 0.05;
/** Pas de saison (120 par saison) entre deux balayages des teintes du sol : un toutes les 12 s à vitesse normale */
const GROUND_STEP = 6;

/** ancienne durée de saison par défaut (s) : les sauvegardes qui l'ont gardée passent à la nouvelle (240 s, 50 % de plus) */
const OLD_SEASON_LEN = 160;
/** ancienne durée du jour par défaut (s) : les sauvegardes qui l'ont gardée passent à la nouvelle (130 s, 30 % de plus) */
const OLD_DAY_LEN = 100;
/** espèces sauvages qui crient près de la vue (`CALLS` de voices.ts) */
const CALLERS: ReadonlySet<string> = new Set(Object.keys(CALLS));

/** Une majuscule en tête (noms d'îles et d'objectifs en début de phrase) */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Le nom d'un objectif de la bataille de l'archipel */
/** Sur place, une scène qui file plus vite que ceci (cases par seconde) est suivie sans lissage */
const FOLLOW_FAST = 2;
/** Les derniers défenseurs d'une bataille de l'île rivale : la vue va les chercher au bout de ce temps sans changement (s réelles) */
const STRAGGLER_T = 8;
const goalName = (g: BattleGoal) => ({ plage: tr('la plage'), remparts: tr('les remparts'), port: tr('le port'), palais: tr('le palais'), tour: tr('la tour du rempart'), camp: tr('le camp'), passage: tr('le passage') })[g];

/**
 * Le morceau de la traversée et son moment, gardés le temps du rechargement (`sessionStorage`) : la musique y reprend dès le
 * début du rechargement, là où elle s'était arrêtée (un joueur l'entendait se couper, notes de joueurs du 22 nov. 2026)
 */
const VOYAGE_MUSIC = 'village-lowpoly:voyage-music';
function keepVoyageMusic(m: { key: string; name: string; t: number } | null) {
  try { if (m) sessionStorage.setItem(VOYAGE_MUSIC, JSON.stringify(m)); else sessionStorage.removeItem(VOYAGE_MUSIC); } catch { /* sans stockage, le morceau repart du début */ }
}
function readVoyageMusic(): { key: string; name: string; t: number } | null {
  try {
    const m = JSON.parse(sessionStorage.getItem(VOYAGE_MUSIC) ?? 'null');
    sessionStorage.removeItem(VOYAGE_MUSIC);
    return m && typeof m.key === 'string' && typeof m.name === 'string' && typeof m.t === 'number' ? m : null;
  } catch { return null; }
}

/**
 * Les équipes en route gardées le temps du rechargement de la traversée (`sessionStorage`) : une équipe n'est pas sauvegardée,
 * et le rechargement l'annulait (notes de joueurs du 22 nov. 2026). Relancées au calme après la cinématique (`Expeditions.resume`)
 */
const LATE_TEAMS = 'village-lowpoly:late-teams';
/** pourquoi elles ont été notées : la traversée, ou une simple sauvegarde avant un rechargement (le message n'est pas le même) */
const LATE_WHY = 'village-lowpoly:late-why';
function keepLateTeams(ts: TeamNote[], why: 'voyage' | 'reload') {
  try {
    if (ts.length) { sessionStorage.setItem(LATE_TEAMS, JSON.stringify(ts)); sessionStorage.setItem(LATE_WHY, why); }
    else { sessionStorage.removeItem(LATE_TEAMS); sessionStorage.removeItem(LATE_WHY); }
  } catch { /* sans stockage, les équipes sont perdues, comme avant (leur équipement revient) */ }
}
let lateWhy: 'voyage' | 'reload' = 'voyage';
function readLateTeams(): TeamNote[] {
  try {
    const raw = sessionStorage.getItem(LATE_TEAMS);
    lateWhy = sessionStorage.getItem(LATE_WHY) === 'reload' ? 'reload' : 'voyage';
    sessionStorage.removeItem(LATE_TEAMS);
    sessionStorage.removeItem(LATE_WHY);
    const list = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.map(readTeamNote).filter((n): n is TeamNote => !!n) : [];
  } catch { return []; }
}

/** Les récits d'expédition gardés le temps du rechargement de la traversée (`sessionStorage`) */
const LATE_REPORTS = 'village-lowpoly:late-reports';
function keepLateReports(rs: Report[]) {
  try {
    if (!rs.length) { sessionStorage.removeItem(LATE_REPORTS); return; }
    sessionStorage.setItem(LATE_REPORTS, JSON.stringify(rs.map((r) => ({ m: r.m.id, c: r.m.choices.indexOf(r.c), ok: r.ok, text: r.text, summary: r.summary, notes: r.notes, redo: r.redo }))));
  } catch { /* stockage refusé : le récit est perdu, comme avant */ }
}
/** Relit (et efface) les récits gardés ; ceux dont la mission ou le choix n'existe plus sont oubliés */
function readLateReports(): Report[] {
  try {
    const raw = sessionStorage.getItem(LATE_REPORTS);
    sessionStorage.removeItem(LATE_REPORTS);
    const list = JSON.parse(raw ?? '[]') as { m: string; c: number; ok: boolean; text: string; summary: string; notes: string[]; redo: boolean }[];
    const out: Report[] = [];
    for (const o of Array.isArray(list) ? list : []) {
      const m = MISSIONS.find((x) => x.id === o.m), c = m?.choices[o.c];
      if (m && c) out.push({ m, c, ok: !!o.ok, text: String(o.text ?? ''), summary: String(o.summary ?? ''), notes: Array.isArray(o.notes) ? o.notes.map(String) : [], redo: !!o.redo });
    }
    return out;
  } catch { return []; }
}

/** Une cargaison en mots : « 6 or, 5 briques » */
function cargoText(c: Cargo) {
  const names: Record<keyof Cargo, string> = { gold: tr('or'), wood: tr('bois'), stone: tr('pierre'), ore: tr('minerai'), brick: tr('briques'), fuel: tr('carburant') };
  return (['gold', 'ore', 'fuel', 'brick', 'wood', 'stone'] as (keyof Cargo)[]).filter((r) => (c[r] ?? 0) > 0).map((r) => `${c[r]} ${names[r]}`).join(', ');
}

class Game implements UIHost {
  scene = new THREE.Scene();
  cam = new CameraRig(canvas);
  world = new World();
  time = new GameTime();
  sim: Sim;
  terrain: TerrainView;
  buildings: BuildingView;
  roads: RoadView;
  veg: VegView;
  env: Environment;
  agents: Agents;
  /** les patrouilles de soldats des tours de garde et casernes du village, et leur vue */
  patrols: Patrols;
  patrolView: PatrolView;
  /** les chiens des gardes, au pied des patrouilles (savoir-faire de l'expédition « Le loup des bois ») */
  houndView: HoundView;
  /** le grand arbre, Damaris et son chien Captain (`render/giantTree.ts`) */
  giantView: GiantTreeView;
  /** les sentinelles qui font les cent pas sur les remparts et veillent sur les tours de garde, et leur vue */
  sentinels: Sentinels;
  sentinelView: PatrolView;
  /** les patrouilles à pied des postes de police et des casernes (avant l'âge industriel, ou d'un poste resté petit) */
  postWalks: { police: Patrols; fire: Patrols };
  postWalkViews: PatrolView[];
  fauna: Fauna;
  eruptions: Eruptions;
  streams: Streams;
  atmosphere: Atmosphere;
  /** aurores boréales et étoiles filantes */
  nightSky: NightSky;
  life: AmbientLife;
  /** halo lumineux de nuit et sous terre (absent en qualité réduite) */
  private glow = coarse ? null : new Glow(renderer);
  /** qualité graphique choisie dans les réglages (« auto » : elle s'ajuste d'elle-même aux images qui traînent) */
  quality: Quality = 'auto';
  /** le contrôleur du réglage « Auto » (son palier), et les réglages graphiques en vigueur */
  private adaptive = new AdaptiveQuality();
  /** « Auto » : en mode léger (les réglages de « Réduite »), et le juge des premières secondes qui l'y met */
  private light = false;
  private lightStart = new LightStart();
  /** les images par seconde, pour la mesure d'audience */
  private fps = new FpsMeter();
  gfx: GfxParams = paramsAt(coarse ? 'low' : 'high', 0);
  /** routes automatiques jusqu'aux nouveaux bâtiments */
  autoRoads = true;
  hideUpBadges = false;
  /** les petits objectifs de la barre du haut : masqués si vrai (Paramètres › Partie) */
  hideGoals = false;
  /** la cinématique d'ouverture coupée (Paramètres › Divers) : une partie neuve commence sans elle */
  introOff = false;
  /** la mesure d'audience de la partie (`audience.ts`) ; nulle si refusée, en développement et dans les tests */
  audience: Audience | null = null;
  /** la partie a été lancée neuve ou reprise d'une sauvegarde (mesure d'audience) */
  launched: 'new' | 'continue' = 'new';
  /** comment le joueur déplace la vue : retenu pour ce navigateur ; avant le premier choix, le clavier (comme avant) */
  controls: Controls = loadControls() ?? { mode: 'keys', layout: guessLayout(getLang()) };
  fires: Fires;
  /** crues, séismes, pluies de météorites, réparations des bâtiments abîmés */
  calam: Calamities;
  traffic: Traffic;
  helis: Helis;
  airships: Airships;
  fairground: Fairground;
  zoo: ZooView;
  /** les gestes des bâtiments : le match, le feu d'artifice, la course (voir shows.ts) */
  shows: ShowDirector;
  alpine: AlpineView;
  emergencies: Emergencies;
  transports: Transports;
  /** le conflit vivant entre les deux îles rivales (décor : escarmouches, puis commerce ou patrouilles) */
  naval: NavalConflict;
  halos: Halos;
  /** la balise ⚓ de l'emplacement du port chez l'allié (voir `stepBeacon`) */
  harborBeacon = new SpotBeacon();
  /** pastilles « ⬆ » sur les bâtiments qui peuvent évoluer */
  upBadges: UpgradeBadges;
  expeditions: Expeditions;
  /** chemin de fer : ses lignes de gare en gare, le train que la caméra suit (numéro de sa ligne) */
  railway: Railway;
  railView: RailView;
  private paving: PavingView;
  trainCam: number | null = null;
  /** l'habitant que suit la caméra (bouton « Suivre » de sa fiche), jusqu'à Échap, un clic ailleurs ou un glissé de la vue */
  citizenCam: number | null = null;
  /** ligne en cours de tracé : ses arrêts dans l'ordre, ses points de passage, et la ligne qu'elle remplacera (null : une nouvelle) */
  railEdit: RailEditState | null = null;
  /** ligne électrique en cours de tracé : la centrale puis les bâtiments raccordés, et la ligne qu'elle remplacera (null : une nouvelle) */
  powerEdit: { stops: number[]; line: number | null } | null = null;
  /** les lignes électriques sur la carte (pylônes, poteaux, câbles) */
  powerView: PowerView;
  /** clé du dernier calcul des arrêts possibles mis en valeur */
  private candCk = '';
  /** éditeur du tracé de la voie (la ligne en cours de tracé) */
  trackEdit: TrackEditor;
  expView: ExpeditionView;
  /** fêtes du retour des expéditions réussies, et les équipes déjà fêtées */
  fest: Festivities;
  /** les trophées des gros monstres vaincus, sur la grande place ; quand on les remet à jour */
  trophies: Trophies;
  private trophyT = 0;
  /** le bâton du fondateur, sur la grande place (voir `docs/lore-enfers.md`) */
  founderStaff: FounderStaff;
  /** bruitages de proximité : prochain choix des sources (s), volcans de la carte (cases) et version du monde où on les a comptés */
  private spotT = 0;
  /** prochain cri d'un animal sauvage près de la vue */
  private callT = 3;
  private volcanoCells: number[] = [];
  private volcanoV = -1;
  /** prochain rappel à l'aide pour les feux que personne ne combat (s) */
  private fireCallT = 0;
  /** les morts naturelles : l'échéance avance avec le temps de jeu, un ancien s'éteint à chaque unité (voir `stepElders`) */
  private elderDue = Math.random() * 0.5;
  /** le bouton « Retourner au village », quand la vue s'éloigne de la grande place */
  private homeBtn: HomeButton;
  /** la mise en scène du royaume des Enfers (combat du roi, victoire) */
  kingStage: KingdomStage;
  /** la cinématique du portail, à l'ouverture du portail (`portalStage.ts`) */
  portalStage: PortalStage;
  /** la cinématique du vol du bâton du fondateur (voir `docs/lore-enfers.md`) */
  staffStage: StaffStage;
  /** la pause et la vitesse d'avant la cinématique du portail */
  private portalPace: { paused: boolean; speed: number } | null = null;
  /** le temps d'avant le plan en direct de l'ouverture (la pause du tutoriel), rendu à sa fin */
  private openPace: { paused: boolean; speed: number } | null = null;
  /** la petite cinématique d'un trophée qui rejoint la place (retour d'une expédition légendaire) */
  trophyStage: TrophyStage;
  voyageStage!: VoyageStage;
  /** le plan en direct de la cinématique d'ouverture, au début d'une partie neuve (`openingStage.ts`) */
  openingStage!: OpeningStage;
  /** les aides du volet militaire */
  warTips!: WarTips;
  /** l'invitation à noter le jeu : seulement sur itch.io, hors de la partie guidée */
  rateCard?: RateCard;
  /** la carte du choix du portail (affronter les démons ou refermer le portail) */
  portalChoice!: PortalChoice;
  worldChoice!: WorldChoice;
  /** les cartes de la diplomatie de l'archipel : le choix de l'allié, le dénouement du conflit des deux îles */
  diploChoice!: DiploChoice;
  /** la bataille aux côtés de l'allié est en cours (à venir : toujours faux pour l'instant) ; on ne change pas d'âge pendant */
  allyBattle = false;
  /**
   * L'allié vient d'être choisi (crochet pour le tutoriel de l'archipel et la construction chez l'allié) ; l'allié se lit
   * aussi à tout moment dans `world.diplo.ally`
   */
  onAllyChosen?: (p: People) => void;
  /** la bataille de l'archipel en cours (voie de la guerre), et sa vue */
  rivalBattle: RivalBattle | null = null;
  /** la bataille navale en cours (chantier B : le bras de mer, le blocus, l'escorte du convoi), sa vue, son étape */
  navalBattle: NavalBattle | null = null;
  private navalView: NavalBattleView | null = null;
  private navalStep: SeaStep | 'isles' = 'strait';
  /** la bataille des deux îles (chantier D) : le plan choisi, l'issue de la mer (null : pas encore jouée) */
  private epicScheme: Scheme | null = null;
  private epicSea: 'won' | 'lost' | null = null;
  /** l'appui aérien de la bataille des deux îles, à l'écran */
  private airStrike: AirStrike | null = null;
  /** la cérémonie des Jeux des îles, à l'écran */
  private ceremony: GamesCeremony | null = null;
  /** la carte « La paix des vainqueurs » s'est ouverte dans cette session */
  private victorsShown = false;
  /** une surprise des Jeux a sa carte ouverte ; l'accueil fini a été dit */
  private surpriseShown: string | null = null;
  private hostSaid = false;
  /** le temps de jeu de la dernière image (l'accueil des Jeux le mesure) */
  private lastGdt = 0;
  /** la fin de la bataille navale, mise en scène (s réelles restantes) ; la vue suit l'action toutes les quelques secondes */
  private navalEndT = 0;
  private navalCamT = 0;
  /** nos navires au mouillage devant les chantiers navals */
  fleetMoor!: FleetMoorings;
  /** les cargos des routes de commerce et les feux des routes éclairées (`render/seaRouteView.ts`) */
  routeView!: SeaRouteView;
  /** le port dont la vue suit le cargo (null : aucun) */
  cargoCam: number | null = null;
  /** les cargaisons livrées pas encore dites (un message toutes les 20 s au plus), et l'heure du dernier */
  private cargoNews: { cargo: Cargo; from: Set<RouteDest>; port: number } | null = null;
  private cargoSaidAt = -1e9;
  private rivalLayer: BattleLayer | null = null;
  /** la bataille rejouable a été annoncée (une fois par défaite) */
  private retrySaid = false;
  /** la campagne de l'île rivale vue du village : le camp, la caserne avancée, nos drapeaux (voir `render/rivalCamp.ts`) */
  private rivalCamp: RivalCamp | null = null;
  /** les bornes des zones des îles (concession, tête de pont) et leur contour doré */
  private zonesView: ConcessionView | null = null;
  /** la sortie rivale dont la carte s'est ouverte (son heure) */
  private raidShown = 0;
  /** temps passé en jeu depuis la fin du dernier écran de chargement (s) : la carte du portail attend que le joueur soit arrivé */
  private portalCalm = 0;
  /** l'alunissage en direct, pendant l'expédition « Un homme sur la Lune » */
  spaceCast: SpaceCast;
  private feted = new Set<number>();
  /** les habitants qui fêtent la chute du roi pendant la cinématique de fin (ils sautent de joie sur la place) */
  private endCrowd: number[] = [];
  /** la caméra a déjà filé sur un volcan en éruption (la première fois seulement) */
  private volcanoSeen = false;
  /** la parade du grand départ : les haies de foule, le char et les confettis le long de la route jusqu'au pas de tir */
  parade: Parade;
  /** le cortège qui mène un défunt au cimetière (voir `render/funeral.ts`) */
  funeral: Funeral;
  /**
   * le grand départ des colons : la foule qui fait la haie le long de la route (`spots` : ses places, `sent` : combien y sont déjà
   * envoyés), l'instant où la caméra a lâché la fusée (`rel`, en temps de l'expédition, `relAt`, en temps réel), le voyage montré
   */
  private farewell: { id: number; crowd: number[]; spots: Spot[]; sent: number; rel: number | null; relAt: number; voyage: boolean } | null = null;
  pens: PenView;
  /** flaques de brut sur les gisements de pétrole */
  seeps: OilSeeps;
  railBoost: RailBoost;
  /** le portail des Enfers, sur son île (voir world/portal) */
  portalView: PortalView;
  /** la contamination de l'île du portail (fissures, cristaux, braises, brume, halos dorés) et sa signature affichée */
  blightView: BlightView;
  private blightKey = '';
  private blightT = 0;
  /** la caméra suit l'expédition */
  /** expédition que la caméra suit (son numéro), ou null */
  following: number | null = null;
  /** étape de l'expédition suivie (pour se rapprocher à son arrivée sur place), sa dernière position et sa vitesse lissée */
  private followPhase = '';
  private followLast: [number, number] | null = null;
  /** le point suivi, lissé : le balancement du porte-fanion ne secoue plus la vue */
  private followSm: [number, number] | null = null;
  private followVel: [number, number] = [0, 0];
  /** le point suivi à l'image d'avant, avant lissage (pour voir si la scène file) */
  private followRaw: [number, number] | null = null;
  /** réveil spontané d'un volcan : délai (secondes de jeu) et secousses annonciatrices en cours */
  private quakeTimer = 0;
  private quake: { cell: number; t: number; rumble: boolean } | null = null;
  tools: ToolController;
  ui: UI;
  /** tutoriel guidé (bulles d'aide), s'il est activé */
  tutorial: Tutorial;
  audio = audio;
  season = makeSeasonState();
  private lastTime = performance.now();
  /** les premières images, derrière l'écran de chargement (null ensuite) : la qualité « Auto » ne les juge pas */
  private warming: WarmUp | null = null;
  /** pendant les images d'essai : l'avancée vers le lever de l'écran (barre de chargement) */
  private warmStep: ((k: number) => void) | null = null;
  private warmed: (() => void) | null = null;
  /** durées (ms) et nombres de programmes du chargement, pour le mesurer (`__game.loadStats`, voir docs/chargement-performances.md) */
  loadStats: Record<string, number> = {};
  /** le jour (numéro) dont le soir est préparé : shaders de nuit de ce qui est apparu depuis le chargement */
  private eveningReady = -1;
  /** le halo de nuit est prêt à servir : ses shaders sont compilés, sous l'écran de chargement ou au calme (`prepNight`) */
  private nightReady = false;
  private nightPrep = false;
  /** carte des ombres : position et orientation de la caméra à la dernière image, images depuis sa dernière mise à jour */
  private shadowPos = new THREE.Vector3();
  private shadowExt = 0;
  /** temps écoulé depuis le dernier réglage de l'ambiance sonore (voir `AUDIO_STEP`) */
  private audioT = 1;
  private shadowN = 0;
  /** version des lanternes des voies déjà données aux halos */
  private railLightsV = -1;
  private elapsed = 0;
  /** fenêtres automatiques (portail, « Explorer le monde », conseils de guerre) : une à la fois, jamais par-dessus une autre */
  readonly popups = new PopupGate();
  /** la cinématique de découverte des îles se joue */
  private revealing = false;
  private windT = 0;
  private seasonKey = -1;
  /** créneau de saison des dernières teintes du sol */
  private groundKey = -9;
  /** neige sur les routes à leur dernière reconstruction pour la saison */
  /** dernière version des biomes peints prise en compte pour la neige des toits */
  private biomeV = 0;
  private terrainTimer = 0;
  private propsTimer = 0;
  private lavaTimer = 2;
  private lavaPaint = 0;
  private propsDirty = true;
  private uiTimer = 0;
  /** vignettes 3D des bâtiments (barre de construction) */
  private thumbs = new Thumbs(renderer);
  thumb(k: KindId, age: number) { return this.thumbs.get(k, age); }
  /** l'âge suivant préparé au repos (vignettes, modèles des bâtiments) dès que ses conditions sont réunies ; revu deux fois par seconde (voir `ageToPrep`) */
  agePrep = new AgePrep((key) => this.prepAge(+key.split('|')[0]));
  private agePrepT = 0;
  private saveTimer = 0;
  /** la partie tourne et s'écrit ; faux tant qu'elle n'est pas bâtie en entier (un lancement raté n'écrase pas le village) */
  private running = false;
  /** monde souterrain (créé à la première descente) */
  under: Underground;
  private underView: UnderView | null = null;
  private mode: 'surface' | 'under' | 'hell' = 'surface';
  /** la vue suit les troupes envoyées dans les Enfers (un geste sur la vue reprend la main) */
  hellFollow = false;
  /** monde des Enfers (mode développeur : `__game.enterHell()`), créé à la première visite */
  hellMode: HellMode | null = null;
  /** la guerre contre les Enfers : faction, incursions sur l'île du portail, armée (voir sim/war) */
  war: War;
  /** le contrôle direct des troupes (dans les Enfers, et sur l'île quand on la commande) */
  command!: CommandUI;
  /** les combattants de l'île du portail, dans la scène de la surface */
  private isleLayer: BattleLayer | null = null;
  /** la galère qui traverse vers l'île du portail (recrues, soldats renvoyés au village) */
  private ferry: IsleFerry | null = null;
  /** les ruines des défenses de l'île abattues pendant une incursion */
  private isleRuins: IsleRuins | null = null;
  /** les villes des deux peuples rivaux de l'archipel (décor ; seulement sur une carte avec archipel) */
  private rivalTowns: RivalTowns | null = null;
  /** le repaire de Coque-Noire, sur l'île des pirates (partie mahina) */
  private pirateLair: PirateLair | null = null;
  /** on commande la garnison de l'île (la vue reste en surface) : vrai tant que la vue est près de l'île (`syncIsleView`) */
  isleCmd = false;
  /**
   * la défense de l'île qu'on pose depuis « Ma garnison » (onglet Bâtir) : l'outil de construction du village est en main, mais
   * la barre de bataille de l'île reste affichée (elle ne bascule plus sur la barre du village) ; null hors de cette pose
   */
  islePlace: string | null = null;
  /** la vue est près de l'île du portail (`nearIsle`, avec hystérésis) */
  private isleNear = false;
  /** les actions du village demandées depuis les Enfers ou le commandement de l'île : on remonte d'abord (`ensureSurface`) */
  private surfaceGate = new SurfaceGate({
    mode: () => this.mode, isle: () => this.isleCmd, fading: () => this.fading,
    exitHell: () => this.exitHell(), leaveIsle: () => this.leaveIsle(), later: (fn, ms) => { setTimeout(fn, ms); },
  });
  private surfaceView: ReturnType<CameraRig['view']> | null = null;
  private surfaceZoom = { min: 10, max: 0 };
  private fading = false;
  /** entrées sous terre : créatures, puits de jour */
  private underInput: ToolInput = {
    down: (e) => this.underClick(e),
    move: () => {},
    up: () => {},
    cancel: () => {},
    hover: (e) => {
      const uv = this.underView, p = uv?.pick(this.cam.ray(e.x, e.y, canvas.clientWidth, canvas.clientHeight));
      canvas.style.cursor = p && uv!.entranceAt(p.x, p.z) ? 'pointer' : '';
    },
  };

  /**
   * `seed` : graine d'une nouvelle partie (tirée au hasard sans elle) ; `difficulty` : la sienne (normale sans elle) ;
   * `startAge` : l'âge où commence une partie de bac à sable (la Préhistoire sans lui ; ignoré dans les autres modes)
   */
  constructor(mapId: number, mode: 'continue' | 'new', seed?: number, difficulty: Difficulty = DEFAULT_DIFFICULTY, startAge = 0, guide: Guide | null = null, civ: Civ = 'europe') {
    const w = this.world;
    // cet onglet prend la partie : un autre, resté ouvert dessus, cesse de l'écrire
    claimSlot(mapId);
    // une sauvegarde illisible est mise de côté (la partie neuve ne l'écrase pas) ; le joueur est prévenu au lancement
    const slot = openSlot(mapId), save = mode === 'continue' ? slot.save : null;
    this.launched = save ? 'continue' : 'new';
    this.loadError = slot.error;
    // le son vient des réglages du navigateur s'ils sont à l'échelle actuelle : ils sont écrits à chaque changement,
    // y compris depuis l'accueil, donc toujours plus frais que ceux d'une sauvegarde
    const local = loadSettings();
    const sound = local.volV === VOL_V ? { musicVol: local.musicVol, sfxVol: local.sfxVol, ambVol: local.ambVol, volV: VOL_V, music: local.music, musicChosen: local.musicChosen, sfx: local.sfx, sfxChosen: local.sfxChosen } : {};
    const settings = { ...local, ...(save?.settings ?? {}), ...Object.fromEntries(Object.entries(sound).filter(([, v]) => v !== undefined)) } as Partial<Settings>;
    this.sim = new Sim(w);
    this.under = new Underground(w);
    this.war = new War(w);
    if (save) {
      try {
        w.mapId = save.map; w.seed = save.seed;
        // (une partie agrandie avant le 21 nov. 2026 : sa côte, abîmée près du bord de l'ancienne carte, est réparée une fois ;
        // avant le 12 déc. 2026, la mer du cadre de l'île, restée au fond du continent : `repairSea`)
        w.fromJSON(repairSea(repairCoast(save.world, save.map, save.seed), save.seed));
        // (la concession prend le style du peuple allié ; les noms et les textes suivent la sorte d'archipel)
        setModelAlly(w.diplo.ally);
        setTale(w);
        this.sim.age = save.age; this.sim.pop = save.pop;
        // (une partie d'avant les étapes de l'époque moderne, déjà à cette époque : elle en est dispensée)
        w.modernSteps = modernStepsFor(w.modernSteps, this.sim.age);
        readClock(this.time, save);
        addDefaultDecor(w, save.seed);
        // (une partie d'avant le grand arbre le reçoit sur une place libre, loin du village)
        placeGiantTree(w);
      } catch (e) {
        console.warn(e);
        setAside(mapId);
        this.loadError = (e as Error)?.message || tr('Fichier de sauvegarde invalide');
        newWorld(w, mapId, mapDef(mapId)!.defaultSeed);
      }
    } else {
      // le peuple joué : celui choisi (au bac à sable seulement si `CIV_OPEN` est faux, `peopleOf`)
      const people = peopleOf(difficulty, civ);
      // une carte de 384 : l'archipel (version 4) ; sinon le continent seul, ou l'île de lagon d'une partie mahina (vague 11)
      // (une partie européenne : pas de tropiques sur son île, sauf au pinceau, `World.noTropic`)
      newWorld(w, mapId, seed ?? newSeed(), N >= ARCH_N ? GEN_ARCH : GEN, people === 'polynesiens' ? 'lagon' : 'continent', people === 'europe', people === 'polynesiens' && !OLD_ISLE ? HIGH_ISLE : 0);
      w.difficulty = difficulty;
      // (le prologue ou pas : choisi au lancement ; le bac à sable n'a pas de guide)
      w.guide = difficulty === 'sandbox' ? null : guide;
      w.wood = rulesOf(difficulty).startWood; w.stone = rulesOf(difficulty).startStone;
      // le bac à sable commence à l'âge choisi, tout ouvert
      if (w.sandbox) this.sim.age = Math.max(0, Math.min(AGES.length - 1, Math.round(startAge) || 0));
      w.civ = people;
      // (son blason : celui du peuple, que le joueur change à sa guise)
      w.blason = { ...CIV_BLASON[w.civ] };
    }
    // (les modèles, les noms des âges et ceux des bâtiments suivent le peuple de la partie)
    setCiv(w.civ);
    if (w.civ === 'polynesiens') markMahinaPlayed();
    // (l'île de lagon des Mahina : saison humide et saison sèche, sans neige ; voir `World.carte`)
    setTropicSeasons(w.carte === 'lagon');
    this.war.load(w.war);
    // les équipes en route repartent : celles notées avant un rechargement dans le même onglet (la traversée en garde la
    // raison), sinon celles de la sauvegarde (`ExpState.teams`, depuis le 10 déc. 2026 : avant, un onglet fermé les perdait).
    // Seulement celles que la sauvegarde savait en route : une partie neuve n'hérite de rien. Les autres sont dites rentrées
    // au chargement (`warnLostTeams`) et comptées perdues
    const out = w.exp.out.splice(0);
    const kept = w.exp.teams.splice(0).map(readTeamNote).filter((n): n is TeamNote => !!n);
    if (!this.lateTeams.length && kept.length) { this.lateTeams = kept; lateWhy = 'reload'; }
    this.lateTeams = this.lateTeams.filter((n) => { const i = out.indexOf(n.m); if (i < 0) return false; out.splice(i, 1); return true; });
    this.lostTeams = out;
    for (const id of out) noteTry(w.exp, id, TRY_LOST);
    // le bâton du fondateur d'une partie d'avant lui : repris si le roi est tombé, volé si les Enfers ont été vus, sinon sur la place
    // (le vol viendra en son temps, jamais à l'improviste : voir `sim/staff.ts`)
    if (w.staff === null) w.staff = staffOfOld({ kingFallen: hellFallen(w), hellSeen: this.war.visited || this.war.intro === 'seen' });
    // (les Enfers déjà ouverts avec le bâton sur la place, à cause de l'ancienne règle : volé, sans cinématique)
    w.staff = staffOfOpen(w.staff, this.war.pve === 'on' || this.war.pve === 'off');
    if (hellFallen(w) && !w.exp.perks.includes(STAFF_PERK)) w.exp.perks.push(STAFF_PERK);
    w.staff = staffNow(w.staff, hellFallen(w));
    // les couleurs du blason sur tous les drapeaux et les troupes (shader commun, voir render/teamPaint.ts)
    setTeamBlason(w.blason);
    Object.assign(this.time, { dayLen: settings.dayLen === undefined || settings.dayLen === OLD_DAY_LEN ? 130 : settings.dayLen, seasonLen: settings.seasonLen === undefined || settings.seasonLen === OLD_SEASON_LEN ? 240 : settings.seasonLen, speed: settings.speed ?? 1 });
    audioSettings(settings);
    // la vue et les saisons (réglages du 22 nov. 2026 : une ancienne sauvegarde prend les valeurs par défaut)
    this.camSens = readCamSens(settings.camSens, CAM_SENS.min, CAM_SENS.max);
    this.edgeScroll = settings.edgeScroll ?? true;
    this.time.setOff(readSeasonsOff(settings.seasonsOff));
    // (les graphismes : ceux de cet ordinateur, pas ceux de la sauvegarde)
    const gfx = graphicsOf(local, save?.settings);
    if (gfx.quality) this.quality = gfx.quality;
    this.adaptive.level = Math.max(0, Math.min(MAX_LEVEL, Math.round((this.quality === 'low' ? gfx.lowLevel ?? 0 : gfx.autoLevel ?? START_LEVEL) || 0)));
    this.light = gfx.autoLight === true;
    this.autoRoads = settings.autoRoads ?? true;
    this.hideUpBadges = settings.hideUpBadges ?? false;
    this.hideGoals = settings.hideGoals ?? false;
    this.introOff = settings.noIntro ?? false;
    w.disasters = settings.disasters ?? true;
    w.unlimited = settings.unlimited ?? false;
    this.quakeTimer = this.time.dayLen * (5 + Math.random() * 4);

    this.terrain = new TerrainView(w);
    this.roads = new RoadView(w);
    this.veg = new VegView(w);
    this.buildings = new BuildingView(w);
    // les cases pavées : un habillage du sol, sous les bâtiments et les routes
    this.paving = new PavingView(w);
    this.scene.add(this.paving.group);
    this.env = new Environment(this.scene, renderer, coarse);
    this.env.tropic = w.carte === 'lagon';
    // effets de la météo coupés dans les réglages (absents des anciennes sauvegardes : tout s'affiche)
    this.env.show = { rain: !settings.hideRain, snow: !settings.hideSnow, fog: !settings.hideFog };
    this.agents = new Agents(w);
    this.agents.camera = this.cam.camera;
    this.patrols = new Patrols(w);
    this.patrolView = new PatrolView(w, () => this.patrols.all(), PATROL_MAX * 3);
    this.patrolView.camera = this.cam.camera;
    this.houndView = new HoundView(w, () => this.patrols.hounds(), PATROL_MAX);
    this.houndView.camera = this.cam.camera;
    this.giantView = new GiantTreeView(w);
    this.giantView.camera = this.cam.camera;
    this.sentinels = new Sentinels(w);
    this.sentinelView = new PatrolView(w, () => this.sentinels.all(), SENTINEL_MAX, 100);
    this.sentinelView.camera = this.cam.camera;
    this.postWalks = { police: new Patrols(w, stationWalks('police'), 11), fire: new Patrols(w, stationWalks('fire'), 13) };
    this.postWalkViews = (['police', 'fire'] as const).map((sv, i) => {
      const v = new PatrolView(w, () => this.postWalks[sv].all(), STATION_WALK_MAX * STATION_WALK_SIZE, 200 + i * 50, (age) => stationRole(sv, age));
      v.camera = this.cam.camera;
      return v;
    });
    this.fauna = new Fauna(w, this.veg);
    this.fauna.people = () => this.agents.agents;
    this.eruptions = new Eruptions(w);
    this.streams = new Streams(w, this.terrain.waterMat.normalMap);
    this.terrain.wetCell = (k) => this.streams.covers(k);
    this.atmosphere = new Atmosphere(w, audio);
    this.nightSky = new NightSky(w);
    this.scene.add(this.nightSky.group);
    this.life = new AmbientLife(w, this.buildings);
    this.fires = new Fires(w);
    this.calam = new Calamities({
      world: w, time: this.time, env: this.env, audio,
      age: () => this.sim.age,
      toast: (m, act, level) => this.ui.toast(m, act, level),
      goTo: (x, z, d) => this.ensureSurface(() => { this.follow(null); this.cam.goTo(x, z, d); }),
      lookUp: () => this.ensureSurface(() => { this.follow(null); this.cam.lookUp(); }),
      shower: () => this.nightSky.force('shower', this.time),
      ignite: (id) => { const b = w.buildings.get(id); if (b) ignite(b); },
      astronomers: () => (this.sim.counts.observatory ?? 0) > 0,
    });
    // les catastrophes que le joueur a coupées (absentes des anciens réglages : toutes laissées)
    this.calam.enabled = { flood: !settings.noFlood, quake: !settings.noQuake, meteor: !settings.noMeteor };
    this.traffic = new Traffic(w);
    this.traffic.avoid = this.roads.islands;
    this.helis = new Helis(w, this.buildings);
    this.airships = new Airships(w);
    this.fairground = new Fairground(w, this.buildings);
    this.zoo = new ZooView(w, this.buildings);
    this.shows = new ShowDirector({
      world: w, agents: this.agents, buildings: this.buildings, audio, camera: this.cam.camera, sim: this.sim,
      dayLen: () => this.time.dayLen,
      raining: () => this.env.rainK > 0.6,
      away: () => this.mode !== 'surface' || this.isleCmd,
      toast: (m, act) => this.ui.toast(m, act),
      banner: (t, sub) => this.ui.banner(t, sub),
      goTo: (x, z, d) => { this.follow(null); this.cam.goTo(x, z, d); },
      tilt: (p) => this.cam.tiltTo(p),
      feast: (b) => this.fest.start(0, 0, this.sim.age, { x0: midX(b) - sizeOf(b) / 2, z0: midZ(b) - sizeOf(b) / 2, size: sizeOf(b), fire: b.age === 0 }),
    });
    this.alpine = new AlpineView(w, this.buildings);
    this.emergencies = new Emergencies(w, this.fires, this.roads.islands);
    this.fires.responder = this.emergencies;
    this.fires.top = (b) => this.buildings.topOf(b.id);
    this.calam.repairs.top = (id) => this.buildings.topOf(id);
    // les pompiers et les voisins au seau : ils restent tant que ça brûle, et leur eau éteint le feu
    this.fires.pails = (b) => this.agents.pails(b);
    this.agents.burning = (id) => this.fires.burning.some((b) => b.id === id);
    this.transports = new Transports(w, this.buildings);
    this.naval = new NavalConflict(w);
    this.naval.onClash = (k) => this.audio.sfxClash(k);
    this.naval.onFirst = (x, z, seen) => this.firstSkirmish(x, z, seen);
    this.naval.onSunk = (people, x, z, seen) => this.raiderSunk(people, x, z, seen);
    this.fleetMoor = new FleetMoorings(w);
    this.routeView = new SeaRouteView(w, this.buildings);
    // halos de lumière des feux et des lanternes, la nuit
    this.halos = new Halos(w);
    this.upBadges = new UpgradeBadges(w);
    this.upBadges.hidden = this.hideUpBadges;
    // expéditions : une équipe d'habitants part chercher bêtes, minerai, semences… et revient raconter
    this.expeditions = new Expeditions(w, this.agents, () => this.time.dayLen);
    // l'âge du village (les noms des bâtiments, les troupes de l'époque), pas celui du plus récent de ses bâtiments
    this.expeditions.age = () => this.sim.age;
    this.expeditions.pop = () => this.sim.pop;
    this.expeditions.under = this.under;
    this.expView = new ExpeditionView(w, this.agents, this.expeditions);
    this.fest = new Festivities(w);
    this.fest.onBang = (k) => this.audio.sfxBang(k);
    this.fest.onFeast = () => this.audio.sfxFeast();
    this.parade = new Parade(w);
    this.funeral = new Funeral(w);
    this.trophies = new Trophies(w);
    this.scene.add(this.trophies.group);
    this.founderStaff = new FounderStaff(w);
    this.scene.add(this.founderStaff.group);
    this.parade.onPop = () => this.audio.sfxBang(0.12);
    this.expView.fx.onClash = (k) => this.audio.sfxClash(k);
    // le chemin de fer : un train par ligne, de gare en gare
    this.railway = new Railway(w, this.agents);
    // les scènes des expéditions ne se posent pas sur les voies ferrées
    this.expeditions.avoidCells = () => {
      const out = new Set<number>();
      for (const seg of this.railway.network().segs) for (const [x, z] of seg.pts) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (w.inCells(Math.floor(x) + dx, Math.floor(z) + dz)) out.add(w.ci(Math.floor(x) + dx, Math.floor(z) + dz));
      return out;
    };
    this.railView = new RailView(w, this.railway);
    this.railView.streams = this.streams;
    this.roads.streams = this.streams;
    // on saisit la voie prévue pour la faire passer où l'on veut (rayon de saisie selon le zoom)
    this.trackEdit = new TrackEditor(w, this.railway, () => this.railEdit, () => Math.max(0.55, this.cam.dist * 0.02), () => this.ui.update());
    this.railView.group.add(this.trackEdit.group);
    this.pens = new PenView(w);
    this.seeps = new OilSeeps(w);
    this.railBoost = new RailBoost(w);
    this.powerView = new PowerView(w);
    this.portalView = new PortalView(w);
    this.scene.add(this.portalView.group);
    this.blightView = new BlightView(w);
    this.scene.add(this.blightView.group);
    // la foudre et les bombes de lave mettent le feu aux bâtiments ; les habitants accourent
    const ignite = (b: Building | undefined) => { if (b && this.fires.ignite(b)) { this.agents.alert(this.world.entryCell(b)); audio.sfxDestroy(); } };
    this.emergencies.ignite = (b) => ignite(b);
    // un malaise ou un cambriolage loin de tout poste, resté sans secours : ses conséquences, mesurées selon la difficulté
    this.emergencies.onUnaided = (sv, b) => {
      const w = this.world;
      if (sv === 'health') {
        const toll = sickToll(w), died = toll.dies && this.sim.loseOne(DEATH_MIN_POP);
        if (!died) applySick(w, toll, this.time.dayLen);
        // un défunt : avec un cimetière, un petit cortège l'y mène ; sans, le village en porte le deuil
        const rest = died && this.burial(b);
        if (died && !rest) applyMourning(w);
        if (died) logDeath(w, rest, this.time.dayLen);
        if (died || toll.n) this.ui.toast(sickNews(toll, died, rest), rest ? () => { const p = this.funeral.where(); if (p) this.cam.goTo(p[0], p[1], 9); } : undefined, 'danger');
      } else {
        const loot = theftToll(w);
        applyTheft(w, loot);
        this.ui.toast(theftNews(loot), undefined, 'danger');
      }
    };
    // (une fois sur deux seulement : les incendies restent des événements)
    this.atmosphere.onStrike = (x, z) => { if (Math.random() < 0.5) ignite(w.buildingAt(Math.floor(x), Math.floor(z))); };
    // (les digues et tranchées de l'expédition « Le village sous le volcan » détournent la lave : plus d'incendie)
    this.eruptions.onImpact = (k) => { if (w.disasters && w.occ[k] && !hasPerk(w, 'dikes') && Math.random() < 0.3) ignite(w.buildings.get(w.occ[k])); };
    this.life.onSplash = (x, z) => audio.sfxSplash((1 - Math.min(1, Math.hypot(x - this.cam.target.x, z - this.cam.target.z) / 25)) * Math.min(1, 40 / this.cam.dist));
    // le hurlement d'une meute, plus faible au loin
    this.fauna.onSea = (k, x, z, size) => this.life.seaFx(k, x, z, size);
    this.fauna.onHowl = (x, z) => { const k = (1 - Math.min(1, Math.hypot(x - this.cam.target.x, z - this.cam.target.z) / 40)) * Math.min(1, 50 / this.cam.dist); if (k > 0.05) audio.sfxHowl(k); };
    this.scene.add(this.terrain.group, this.roads.group, this.veg.group, this.buildings.group, this.agents.group, this.patrolView.group, this.houndView.group, this.giantView.group, this.sentinelView.group, ...this.postWalkViews.map((v) => v.group), this.fauna.group, this.eruptions.group, this.calam.group, this.streams.group, this.atmosphere.group, this.life.group, this.fires.group, this.traffic.group, this.helis.group, this.airships.group, this.alpine.group, this.emergencies.group, this.transports.group, this.halos.mesh, this.upBadges.points, this.expView.group, this.fest.group, this.parade.group, this.funeral.group, this.pens.group, this.railView.group, this.seeps.group, this.railBoost.group, this.powerView.group, this.naval.group, this.fleetMoor.group, this.routeView.group, this.harborBeacon.group);
    this.applyQuality();

    const host = this;
    this.tools = new ToolController({
      world: w, terrain: this.terrain, cam: this.cam, canvas, scene: this.scene, audio,
      wetCell: (k) => this.streams.covers(k),
      beacon: () => this.harborBeacon.at(),
      getAge: () => this.sim.age,
      toast: (m) => this.ui.toast(m),
      refuse: (m) => this.ui.refuse(m),
      changed: () => { this.propsDirty = true; this.ui?.refreshTools(); },
      erupt: (cell) => this.erupt(cell),
      ironAt: (x, z) => this.calam.ironAt(x, z) >= 0,
      collect: (x, z) => this.calam.collect(x, z),
      openPortal: () => { if (this.war.ensure()) void this.enterHell(); },
      get autoRoads() { return host.autoRoads; },
      pickCitizen: (x, y) => {
        if (this.mode !== 'surface' || this.isleCmd) return null;
        // Damaris (ou Captain) d'abord, puis les habitants, puis le grand arbre s'il n'y a pas de bâtiment sous le clic
        const W = canvas.clientWidth, H = canvas.clientHeight;
        return this.giantView.pickAt(x, y, this.cam.camera, W, H, false) ?? this.agents.pickAt(x, y, this.cam.camera, W, H) ?? this.giantView.pickAt(x, y, this.cam.camera, W, H, !this.tools.hitBuilding);
      },
      onCitizen: (id) => { this.agents.selected = id; if (this.citizenCam !== id) this.citizenCam = null; },
    });
    this.cam.handler = this.tools;
    // prendre un outil du village (barre du bas, vignette) depuis les Enfers ou le commandement de l'île : on remonte d'abord
    const setTool = this.tools.setTool.bind(this.tools);
    // (la pose d'une défense depuis la barre de l'île prend l'outil sans quitter le commandement de l'île)
    this.tools.setTool = (t, kind) => { if (t === 'none' || this.mode === 'under' || (this.islePlace && t === 'build' && kind === this.islePlace)) setTool(t, kind); else this.ensureSurface(() => setTool(t, kind)); };
    this.ui = new UI(uiRoot, host);
    this.spaceCast = new SpaceCast(uiRoot, () => this.world.blason);
    // les vignettes des bâtiments de la base des Enfers : leurs modèles viennent avec le module des Enfers, chargé à part
    this.thumbs.addSource('hell', () => import('./render/hellThumbs').then((m) => m.hellThumb));
    // le contrôle des troupes : ses ordres au clic droit (sans glisser), la barre des troupes, l'alerte d'incursion
    this.command = new CommandUI(uiRoot, {
      war: this.war, canvas, camKeys: this.cam.keys,
      zoneName: () => (this.mode === 'hell' && this.hellMode ? this.hellMode.zoneName(this.cam.target.z) : null),
      staffLost: () => this.world.staff === 'stolen',
      age: () => this.sim.age, pop: () => this.sim.pop,
      paused: () => this.time.paused, togglePause: () => { this.time.paused = !this.time.paused; this.ui.update(); },
      toast: (m) => this.ui.toast(m), refuse: (m) => this.ui.refuse(m), click: () => audio.sfxClick(),
      // (« Retourner au village », ou Échap : la vue retourne au village, l'interface de l'île se range d'elle-même)
      leaveIsle: () => this.goHome(), leaveHell: () => this.exitHell(), goHell: () => void this.enterHell(), openPortalChoice: () => this.openPortalChoice(),
      defenseInfo: (k) => { const d = KINDS[k as KindId], a = Math.max(this.sim.age, d.minAge); return { name: d.names[a], icon: d.icon, desc: d.desc }; },
      defenseLock: (k) => this.ui.lockWhy(k as KindId),
      defenseCount: (k) => { const d = isleDefenses(this.world); return k === 'watchtower' ? d.towers : k === 'barracks' ? d.barracks : this.sim.counts[k as KindId] ?? 0; },
      buildDefense: (k) => this.buildDefense(k as KindId), isleHeld: () => this.islePlace,
      dropHeld: () => { if (this.islePlace || this.tools.tool !== 'none') { this.tools.setTool('none'); this.endIslePlace(); } this.tools.select(null); },
      following: () => this.hellFollow, follow: (on) => { this.hellFollow = on; },
      craft: (id) => { const why = this.expeditions.whyCraft(GEAR_BY[id], this.sim.age); if (!why) this.expeditions.craft(id, this.sim.age); return why; },
      crafting: () => this.world.exp.craft, craftCheck: (ids) => this.expeditions.whyCraftAll(ids, this.sim.age),
      // les portraits des cartes de troupes : le modèle 3D rendu hors écran, à la demande, une fois par sorte et par âge
      portrait: troopPortrait,
      // l'aperçu 3D des cartes de l'onglet Bâtir : les vignettes de la barre de construction (défenses de l'île, base des Enfers)
      defenseThumb: (k, age) => this.thumbs.get(k as KindId, Math.max(age, KINDS[k as KindId].minAge), true),
      baseThumb: (k, age) => this.thumbs.getFrom('hell', k, age),
    });
    this.command.onCard = () => this.ui.placeCards();
    // (une défense de l'île en main : le clic droit la lâche, il ne donne pas d'ordre aux troupes)
    // un clic droit sans glisser : en commandement, un ordre aux troupes ; au village, il lâche le bâtiment en main, comme
    // Échap (son endroit fixé d'abord, s'il l'était). Demandé par des joueurs (22 nov. 2026)
    this.cam.rightClick = (e) => {
      if (this.islePlace) { this.tools.escape(); this.endIslePlace(); return; }
      if (this.command.active) { this.command.rightClick(e); return; }
      const t = this.tools;
      if (t.tool === 'build' || (t.tool === 'move' && t.holding())) { t.escape(); this.audio.sfxClick(); }
    };
    this.homeBtn = new HomeButton(uiRoot, () => { audio.sfxClick(); this.goHome(false); });
    // le grand choix de la fin de l'Antiquité (les Enfers, explorer le monde, ni l'un ni l'autre), et chaque voie prise plus tard
    this.worldChoice = new WorldChoice(uiRoot, {
      click: () => audio.sfxClick(), ways: () => this.ways(),
      hell: () => this.openHell(), world: () => void this.exploreWorld(),
      neither: () => { this.world.crossroads = true; this.ui.update(); this.saveNow(); },
      staffLost: () => this.world.staff === 'stolen',
    });
    this.diploChoice = new DiploChoice(uiRoot, {
      diplo: () => this.world.diplo, why: () => endgameWhy(this.world, this.sim.age), click: () => audio.sfxClick(), battle: () => { this.startRivalBattle(); },
      road: () => this.road(), mission: (id) => this.ui.gotoMission(id), hold: () => this.holdCamp(),
      build: (k) => this.buildForSaga(k), sign: () => this.signPeace(),
      naval: () => { this.startNaval(); }, navalTactic: (c) => this.navalTactic(c), fleet: () => this.goFleet(), conch: (p) => this.playConch(p),
      afloat: () => afloat(this.world.fleet), seaFirst: () => !!seaBefore(this.world.diplo, 'landing'),
      ally: (p) => {
        if (!chooseAlly(this.world.diplo, p, this.world.exp.clock)) return;
        // (l'île des pirates : les Septi, qu'on aide, deviennent nos amis)
        if (pirateTale()) this.ui.banner(tr('Une alliance !'), tr('Les Septi sont nos amis'));
        else this.ui.banner(tr('Une alliance !'), tr('{people} sont nos alliés', { people: peopleName(p).replace(/^./, (c) => c.toUpperCase()) }));
        this.ui.update(); this.saveNow();
        this.onAllyChosen?.(p);
      },
      path: (p) => this.choosePath(p),
      tactic: (c) => this.rivalTactic(c),
      epicPlan: (s) => this.epicPlan(s), victors: (v) => this.chooseVictors(v),
      games: () => this.gamesView(), gamesAct: (a, id) => this.gamesAct(a, id),
    });
    this.portalChoice = new PortalChoice(uiRoot, { war: this.war, age: () => this.sim.age, click: () => audio.sfxClick(), fought: () => this.pveStart(), closed: () => { if (this.mode === 'hell') this.exitHell(true); this.ui.update(); this.saveNow(); }, eased: (yes) => { if (yes) this.ui.toast(tr('🔥 Les Enfers sont adoucis : les démons seront moins nombreux.')); this.saveNow(); }, thumb: (k, age) => this.thumbs.get(k, Math.max(age, KINDS[k].minAge), true) });
    // la cinématique « Explorer le monde » (elle tient lieu d'écran de chargement de l'agrandissement)
    this.voyageStage = new VoyageStage({
      cam: this.cam, world: w, scene: this.scene, root: uiRoot,
      village: () => this.villageCenter(), age: () => this.sim.age, loading: () => !!document.getElementById('loadScreen'),
      ready: () => !!document.querySelector('#loadScreen.ready'), skipped: () => !!readFilmMark()?.skip,
    });
    // la cinématique d'ouverture : après le film (l'écran de chargement d'une partie neuve), la vue descend du ciel sur la carte
    this.openingStage = new OpeningStage({
      cam: this.cam, root: uiRoot, ground: (x, z) => w.surfaceAt(x, z), loading: () => !!document.getElementById('loadScreen'),
      wild: (x, z) => this.fauna.wildNear(x, z, 30, ['deer', 'moose', 'ibex', 'rabbit', 'fox']),
      pace: (cine) => {
        if (cine) { this.openPace = { paused: this.time.paused, speed: this.time.speed }; this.time.paused = false; this.time.speed = 1; }
        else if (this.openPace) { this.time.paused = this.openPace.paused; this.time.speed = this.openPace.speed; this.openPace = null; }
      },
    });
    // le royaume des Enfers : bannière, barre de vie du roi, tambours, cinématique et écran de la victoire
    this.kingStage = new KingdomStage({
      war: this.war, cam: this.cam, world: w, scene: this.scene, ui: this.ui, audio,
      mode: () => this.mode, hellView: () => (this.mode === 'hell' ? this.hellMode?.view ?? null : null),
      exitHell: () => this.exitHell(true), goHome: () => this.goHome(),
      raiders: () => { const i = this.war.isle; return i ? i.raiders().map((u) => ({ x: u.x + i.map.ox, z: u.z + i.map.oz })) : []; },
      age: () => this.sim.age,
      village: () => this.villageCenter(), fest: (x, z) => this.festAt(x, z), crowd: (on, x, z) => this.kingCrowd(on, x, z),
      staff: { at: () => this.founderStaff.where(), rise: (k) => this.founderStaff.lift(-(1 - k) * (this.founderStaff.where()?.h ?? 0.32) * 1.25) },
    });
    // la cinématique du portail : à l'ouverture du portail (le choix « Les Enfers »), le film (l'arche, la plongée) puis le Seuil des Enfers en direct
    this.portalStage = new PortalStage({
      cam: this.cam, war: this.war, ui: { root: uiRoot },
      mode: () => this.mode,
      hellY: (x, z) => (this.mode === 'hell' && this.hellMode ? this.hellMode.view.groundY(x, z) : null),
      // (le jeu en pause au moment du choix : le temps court quand même pendant la cinématique, sans quoi les troupes restaient
      // cachées derrière l'arche ; la pause et la vitesse d'avant reviennent à la fin)
      pace: (cine) => {
        if (cine) { this.portalPace = { paused: this.time.paused, speed: this.time.speed }; this.time.paused = false; this.time.speed = 1; }
        else if (this.portalPace) { this.time.paused = this.portalPace.paused; this.time.speed = this.portalPace.speed; this.portalPace = null; }
      },
      enterHell: (quiet) => void this.enterHell(quiet),
      arrived: () => this.portalArrived(),
    });
    // le vol du bâton du fondateur : la première partie de la cinématique du portail, au choix des Enfers
    this.staffStage = new StaffStage({
      cam: this.cam, scene: this.scene, ui: { root: uiRoot }, staff: this.founderStaff, audio,
      groundY: (x, z) => w.surfaceAt(x, z),
      sync: () => { this.trophyT = 0; this.syncTrophies(); },
    });
    this.trophyStage = new TrophyStage({
      cam: this.cam, scene: this.scene, root: uiRoot, trophies: this.trophies, audio,
      won: () => trophiesWon(this.world.exp), calm: (banner) => this.trophyCalm(banner), surface: () => this.mode === 'surface' && !this.isleCmd,
      ground: (x, z) => w.hAt(x, z),
      top: (x, z) => {
        const cx = Math.floor(x), cz = Math.floor(z);
        if (cx < 0 || cz < 0 || cx >= N || cz >= N) return -Infinity;
        const k = cz * N + cx, b = w.occ[k] ? w.buildings.get(w.occ[k]) : undefined;
        return w.hAt(x, z) + (w.veg[k] === VEG_FOREST ? 1.8 : b && b.kind !== 'gather' ? 1.3 : 0);
      },
      syncTrophies: () => { this.trophyT = 0; this.syncTrophies(); },
      release: () => {
        this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null; this.hellFollow = false;
        // l'outil en main se pose le temps de la cinématique (rendu à la fin, `resume`)
        const t = this.tools;
        this.trophyTool = t.tool !== 'none' ? { t: t.tool, k: t.kind } : null;
        if (this.trophyTool) t.setTool('none');
      },
      resume: () => { const b = this.trophyTool; this.trophyTool = null; if (b && this.tools.tool === 'none' && this.mode === 'surface') this.tools.setTool(b.t, b.k); },
      fest: (x, z) => this.festAt(x, z),
    });
    this.expeditions.onNews = (m) => this.ui.toast(m, undefined, m.startsWith('⚔️') ? 'danger' : 'info');
    this.railway.onNews = (m) => this.ui.info(m);
    // bouger la vue (glisser ou touches) lâche tout ce que la caméra suivait : train, incident, équipe d'expédition
    this.cam.onPan = () => { this.ageShot?.stop(); this.hellFollow = false; this.trainCam = null; this.cargoCam = null; this.incidentCam = null; this.citizenCam = null; if (this.following !== null) { this.follow(null); this.ui.update(); } };
    // tracer une ligne : un clic sur une gare l'ajoute aux arrêts ; la voie prévue se saisit et se déplace
    this.tools.pickStop = (b) => this.railPick(b);
    this.tools.overlay = this.trackEdit;
    this.expeditions.onEvent = (a) => { audio.sfxClick(); this.ui.expEvent(a); };
    // sans réponse, l'équipe a choisi d'elle-même : on le dit (l'imprévu disparaissait sans un mot, testeur v6)
    this.expeditions.onAuto = (a, ev, i) => this.ui.toast(tr('{icon} « {mission} » : sans réponse, l’équipe a choisi d’elle-même « {option} ».', { icon: a.m.icon, mission: a.m.title, option: ev.options[i].label }));
    this.expeditions.onReport = (r) => {
      // (en attente jusqu'à ce que le récit s'ouvre : le grand choix l'attend, la traversée le garde)
      this.reportsDue.add(r);
      // pas en plein geste sur la carte : le récit (et la cinématique du trophée) attendent la fin de la pose
      // (ni pendant le tour du village d'un passage d'âge : il passe d'abord)
      if (this.midGesture() || this.ageShot) { setTimeout(() => this.expeditions.onReport?.(r), 250); return; }
      const show = () => {
        this.reportsDue.delete(r);
        // la colonie fondée sur une autre planète : la fin de la partie (on peut continuer à bâtir), à la place du récit
        if (r.ok && r.m.id === VICTORY && !r.redo) showVictory(uiRoot, { name: tr('le village'), pop: this.sim.pop, buildings: this.world.buildings.size, missions: this.world.exp.done.length, days: this.time.days }, undefined, () => this.toMenu());
        else this.ui.showReport(r);
        this.ui.update();
      };
      // un trophée rejoint la place : sa cinématique d'abord (avec son carillon), le récit ensuite
      // (une chasse refaite, le trophée déjà sur la place, y a droit aussi : il remonte de terre)
      // (et tout récit, réussi ou non, attend la fin d'une cinématique de trophée qui joue déjà : il s'ouvrait par-dessus)
      const own = r.ok ? trophyOfMission(r.m) : null;
      if (r.ok ? this.trophyStage.report(show, r.redo ? own : null, own) : this.trophyStage.afterCurrent(show)) return;
      if (r.ok) audio.sfxAgeUp(); else audio.sfxClick();
      show();
    };
    // les îles découvertes (fin de la cinématique) : la carte du choix de l'allié, obligatoire (un récit d'expédition gardé
    // pendant la traversée passe d'abord : la carte vient ensuite, au calme, par `stepDiplo`)
    // la carte paix ou guerre attend le port et le comptoir chez l'allié (le tutoriel de l'or y mène)
    bindPostReady(allyPostReady, allyPostWhy);
    this.onIslesRevealed = () => { if (allyPending(this.world) && !this.lateReports.length) this.diploChoice.showAlly(); };
    // la diplomatie de l'archipel : pas de passage d'âge pendant la bataille (le conflit à régler est une condition de l'âge)
    this.sim.beforeAdvance = () => {
      const why = ageGate(this.allyBattle || !!this.navalBattle);
      if (!why) return true;
      this.ui.toast(why);
      return false;
    };
    this.sim.onAgeUp = (age) => {
      this.audience?.ageUp();
      // (la fenêtre du nouvel âge s'ouvre après le tour du village : aucune fenêtre automatique ne passe avant elle)
      this.popups.hold(5);
      // les illustrations des expéditions du nouvel âge, d'avance
      this.ui.preloadArt();
      // on ne revient pas en arrière par-dessus un passage d'âge (Ctrl+Z rendrait des bâtiments comptés comme neufs)
      this.tools.undoStack.length = 0; this.tools.redoStack.length = 0;
      // le bâtiment en main se lâche : la vue tourne sur le village, puis la fenêtre du nouvel âge ; gardé, le clic suivant
      // posait une mine oubliée depuis des minutes (testeur débutant, 26 nov. 2026)
      if (this.tools.tool === 'build') this.tools.setTool('none');
      // la garnison gagne en vie et en force avec l'âge
      this.war.ageUp(age);
      this.ui.banner(tr('Nouvel âge : {name}', { name: AGES[age].name }), AGES[age].tagline);
      // (le portail et l'archipel attendent le grand choix, au passage au Médiéval : voir `stepCrossroads`)
      // la liste de ce que l'âge apporte, comme dans Cities: Skylines : de quoi bâtir sans chercher
      // deux temps (retour de l'auteur, 12 déc. 2026 : la fenêtre cachait le tour du village) : d'abord la vue qui tourne sur
      // le village, avec la seule bannière de l'âge, puis la fenêtre des bâtiments, à la fin du tour ou dès qu'on le passe
      // (clic, Échap, Espace). Sans tour (pas de village, une autre vue), la fenêtre attend la bannière (~3,6 s)
      // (au bac à sable, tout est déjà ouvert : pas de liste)
      // (une cinématique en cours, celle du trophée d'une chasse qui vient de finir l'âge par exemple : la fenêtre attend sa fin)
      // la vue se pose sur le village, un peu en hauteur, et tourne doucement pendant que les bâtiments changent d'âge
      this.ageShotStart();
      if (!this.world.sandbox) setTimeout(() => this.afterAgeTour(() => this.ui.showNewAge(age)), this.ageShot ? 250 : 3600);
      audio.sfxAgeUp();
      this.propsDirty = true;
    };
    this.buildings.onPlaced = (b) => { this.propsDirty = true; this.defenseWhere(b); this.buildTip(b); };
    this.sim.recalc();
    this.sim.update(0, 1);

    this.onResize();
    // une partie neuve : la vue se pose sur le centre de la place du village à venir (3 × 3 libres près du milieu de la carte)
    if (!w.buildings.size) { const [sx, sz] = w.startSpot(), S = KINDS.gather.size; this.cam.homeAt = [sx + S / 2, sz + S / 2]; }
    this.cam.reset();
    this.cam.dist = this.cam.homeDist();
    // une partie neuve s'ouvre près de la place à venir : de la vue d'ensemble, les premiers bâtiments seraient invisibles
    if (!w.buildings.size && this.cam.homeAt) this.cam.jump({ x: this.cam.homeAt[0], z: this.cam.homeAt[1], dist: 34 }, w.surfaceAt(this.cam.homeAt[0], this.cam.homeAt[1]));
    // une partie reprise s'ouvre sur le village, pas sur toute l'île (Chloé, v6)
    else { const c = this.villageCenter(); if (c) this.cam.jump({ x: c[0], z: c[1], dist: VILLAGE_DIST }, w.surfaceAt(c[0], c[1])); }
    window.addEventListener('resize', () => this.onResize());
    this.bindKeys();
    this.applyControls();
    audio.unlockOn(window);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); audio.pause(document.hidden || !this.running); });
    window.addEventListener('pagehide', () => { this.saveNow(); this.keepVoyage(); });
    window.addEventListener('storage', (e) => { if (isTabKey(e.key, this.world.mapId) && slotTaken(this.world.mapId)) this.lostSlot(); });
    this.watchGpu();
    // changer de langue en jeu : on sauvegarde, la page recharge et reprend la partie dans la nouvelle langue
    onLangChange(() => this.leave(() => sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|continue`)));

    this.refreshSeason(true);
    this.refreshHalos();
    this.ui.update();
    // (pas de tutoriel au bac à sable : il n'y a rien à apprendre dans l'ordre)
    this.tutorial = new Tutorial(this.ui, this, !save, w.sandbox);
    // ses chapitres : l'île du portail (le PvE choisi), la première entrée dans les Enfers, la première ligne de train
    this.tutorial.setChapters({ ...chapters(this.tutorial, this.ui, {
      root: uiRoot, age: () => this.sim.age,
      isle: () => isleDefenses(this.world), village: () => this.villageDefenses(),
      army: () => this.war.army.troops.length + this.war.army.queue.length, sent: () => this.war.army.troops.filter((t) => t.where === 'hell').length + this.war.crossing.size, pve: () => this.war.pve === 'on',
      theater: () => { const k = this.command.theater?.kind ?? null; return k === 'rival' ? null : k; }, mode: () => this.mode, atIsle: () => this.lookingAtIsle(),
      selected: () => this.command.cmd.selected.size, lastOrder: () => this.command.cmd.lastOrder, retreats: () => this.command.cmd.retreats,
      commandIsle: () => this.commandIsle(),
      arch: () => !!allyIsle(this.world), allyIsle: () => (this.world.diplo.ally ? isleName(this.world.diplo.ally) : ''),
      harbors: () => this.harborsByIsle(), posts: () => this.postsAtAlly(),
      atAlly: () => this.lookingAtAlly(), goAlly: () => this.goAlly(), handsBusy: () => this.handsBusy(),
    }), rail: railChapter(this.ui, {
      root: uiRoot, age: () => this.sim.age, count: (k) => this.sim.counts[k] ?? 0, stations: () => this.stationList().length,
      bricks: () => this.world.brick, lines: () => this.world.lines.length,
      holding: () => (this.tools.tool === 'build' ? this.tools.kind : null), drop: () => this.tools.setTool('none'),
      stationCard: () => { const b = this.tools.selected === null ? undefined : this.world.buildings.get(this.tools.selected); return !!b && isStation(b); },
      editing: () => this.railEdit?.stops ?? null, trouble: () => this.railTrouble(),
      nextStop: () => this.railNextStop(), pin: (id) => this.railPinAt(id), look: (ids) => this.railLook(ids),
      openLine: () => { const t = this.railNextStop(); if (t !== null) { this.startRailEdit({ stop: t }); this.railLook([t]); } },
      forMe: () => this.railForMe(),
      train: () => { const l = this.world.lines[this.world.lines.length - 1], t = l ? this.railway.trains.get(l.id) : undefined; if (!l || !t) return null; if (t.phase === 'run') this.railRan.add(l.id); return { running: this.railRan.has(l.id), why: t.why ?? '' }; },
      follow: () => { const l = this.world.lines[this.world.lines.length - 1]; if (l) this.followTrain(l.id); },
      following: () => this.trainCam !== null,
      away: () => this.mode !== 'surface' || !!this.isleCmd,
    }, (id) => this.tutorial.jump(id)), ...buildChapters({
      root: uiRoot, target: () => (this.tipFor !== null && this.world.buildings.has(this.tipFor) ? this.tipFor : null), pin: (id) => this.railPinAt(id),
      selected: () => (this.tools.selected === null ? null : this.world.buildings.get(this.tools.selected)?.kind ?? null),
      holding: () => (this.tools.tool === 'build' ? this.tools.kind : null), drop: () => this.tools.setTool('none'),
      researching: () => !!this.world.research.cur.school, powerEditing: () => !!this.powerEdit, powerLines: () => this.world.power.length,
      away: () => this.mode !== 'surface' || !!this.isleCmd,
    }) });
    // un chapitre fini dit déjà ce que disaient les aides militaires du même moment : elles ne se répètent pas
    this.tutorial.onChapterEnd = (id, done) => { if (id === 'rail' || id === 'school' || id === 'power') this.railPin = null; if (id === 'rail') this.trainCam = null; if (done) for (const t of (id === 'pve' ? ['isle', 'orders'] : ['hell']) as WarTipId[]) this.warTips.markSeen(t); };
    // les aides du volet militaire (bulles facultatives, au moment utile)
    this.warTips = new WarTips({
      root: this.ui.root, state: () => this.warTipState(), click: () => audio.sfxClick(), hideHelp: () => this.ui.setHelp(false),
      busy: () => this.tutorial.active || this.ui.popupShowing() || !!document.querySelector('#warAlert.show') || !!this.ui.root.querySelector('.overlay:not(#menu)') || this.kingStage.playing || this.trophyStage?.playing || document.body.classList.contains('photo') || !this.popups.open,
      act: (id) => { if (id === 'isle') this.goIsle(); else if (id === 'garrison') this.commandIsle(); else if (id === 'kingdom') this.kingStage.focusFight(); },
    });
    if (onItch(location.href) && !guidedOn()) this.rateCard = new RateCard({
      root: this.ui.root, state: () => this.rateState(), click: () => audio.sfxClick(),
      calm: () => this.portalCalm > 3 && this.popups.open && !this.popupBusy() && !this.rateCovered() && !this.midGesture() && !this.incidents().length && !this.reportsDue.size && !this.lateReports.length,
      covered: () => this.rateCovered(),
    });
    this.ui.info(save ? tr('Bon retour dans votre village !') : w.buildings.size ? tr('Choisissez un bâtiment dans « Bâtir » ou sculptez le terrain.') : tr('Commencez par « {name} », la place au centre du village (Bâtir › Vie & culture).', { name: this.sim.nameOf('gather') }));
    this.running = true;
    // (la boucle d'images démarre à la fin de `prepare`, derrière l'écran de chargement)
  }

  /**
   * Prépare la scène derrière l'écran de chargement, puis lance la boucle d'images. Les shaders du jour, et ceux de la nuit
   * (la scène rendue dans l'image du halo, les passes du halo), se compilent d'avance, en parallèle quand le navigateur le
   * permet ; puis les premières images tournent pour de bon jusqu'à ce qu'elles passent vite. Sans cela, la première image
   * figeait l'écran plusieurs secondes, et le premier soir encore autant (voir docs/chargement-performances.md)
   */
  async prepare(screen: LoadingScreen) {
    const cam = this.cam.camera, s = this.loadStats, now = () => performance.now();
    let t = 0, doubles: THREE.Group | null = null;
    try {
      screen.step('Construction du monde…', 0.26);
      await painted();
      // une image sans rendu : ce qui se bâtit à la première image (bêtes, chemins…) existe avant la compilation
      t = now();
      this.advance();
      s.firstStep = now() - t;
      screen.step('Préparation des matériaux…', 0.3);
      await painted();
      t = now();
      // (ce qui est encore vide, et la première maison, se préparent par des doublures)
      this.scene.add(doubles = standIns(this.scene));
      const night = !!this.glow && this.gfx.glow, objects = representatives(this.scene), n0 = renderer.info.programs?.length ?? 0;
      // (les images du halo d'abord : leur allocation attendrait la fin des compilations lancées)
      if (night) this.glow!.allocate();
      const jobs: CompileJob[] = [{ objects, scene: this.scene, target: null, label: 'Préparation des matériaux…' }];
      if (night) for (const j of this.glow!.nightJobs(this.scene, objects)) jobs.push({ ...j, label: 'Préparation de la nuit…' });
      await compilePaced(renderer, cam, jobs, (k, label) => screen.step(label, 0.3 + 0.55 * k));
      s.compile = now() - t;
      s.programs0 = (renderer.info.programs?.length ?? 0) - n0;
      // une image avec le halo, cachée par l'écran : ses images s'allouent, sa dernière passe se compile
      screen.step('Dernières retouches…', 0.88);
      await painted();
      // tout est montré, hors champ et caché compris, le temps de ces images : chaque shader du jour et de la nuit sert une
      // fois, maillages et textures partent au GPU ; la première rotation de la vue et le premier soir ne figent plus
      t = now();
      // (les ombres ne se refont pas à chaque image : on force leur passe, pour préparer aussi les shaders d'ombre)
      const draws = [() => { renderer.shadowMap.needsUpdate = true; renderer.render(this.scene, cam); }];
      if (night) draws.push(() => this.glow!.warm(this.scene, cam));
      this.veg.setWhole(true);
      s.firstUsed = firstUseAll(this.scene, objects, draws);
      this.veg.setWhole(false);
      s.firstUse = now() - t;
      this.nightReady = night;
    } catch (e) { console.warn(e); }
    if (doubles) dropStandIns(doubles);
    t = now();
    // les premières images pour de bon : la barre va de 90 à 100 % à mesure qu'elles passent fluides
    this.warmStep = (k) => screen.step('Premières images…', 0.9 + 0.1 * k);
    await this.warmUp();
    this.warmStep = null;
    // les images des fenêtres se chargent et se décodent au repos : leur première ouverture n'attend plus le réseau
    this.ui.preloadArt();
    s.warmUp = now() - t;
    s.programs = renderer.info.programs?.length ?? 0;
  }

  /**
   * Prépare la nuit pendant la partie : ce qui est apparu depuis le chargement, chaque après-midi, ou tout le halo quand
   * « Auto » (ou le joueur) le rallume. D'ici là, la nuit se rend sans halo
   */
  private async prepNight() {
    if (!this.glow || this.nightPrep) return;
    this.nightPrep = true;
    const doubles = standIns(this.scene);
    try {
      if (!this.nightReady) this.glow.allocate();
      await this.glow.precompile(this.scene, this.cam.camera, [...representatives(this.scene), ...doubles.children]);
    } catch (e) { console.warn(e); }
    dropStandIns(doubles);
    this.nightPrep = false;
    this.nightReady = true;
  }

  /** Lance la boucle d'images ; la promesse se tient quand les premières images passent vite (voir `WarmUp`) */
  private warmUp() {
    return new Promise<void>((done) => {
      this.warming = new WarmUp();
      this.warmed = done;
      this.lastTime = performance.now();
      requestAnimationFrame(() => this.frame());
    });
  }

  // ---------- UIHost ----------
  applySettings() {
    audio.applyVolumes();
    saveSettings(this.settings());
  }
  settings(): Settings {
    return { dayLen: this.time.dayLen, seasonLen: this.time.seasonLen, speed: this.time.speed, musicVol: audio.musicVol, sfxVol: audio.sfxVol, ambVol: audio.ambVol, volV: VOL_V, music: !audio.muteMusic, musicChosen: audio.musicChosen, sfx: !audio.muteSfx, sfxChosen: audio.sfxChosen, quality: this.quality, autoLevel: this.quality === 'low' ? undefined : this.adaptive.level, lowLevel: this.quality === 'low' ? this.adaptive.level : undefined, autoLight: this.light || undefined, disasters: this.world.disasters, autoRoads: this.autoRoads, unlimited: this.world.unlimitedSetting, hideUpBadges: this.hideUpBadges, hideGoals: this.hideGoals, noIntro: this.introOff, hideRain: !this.env.show.rain, hideSnow: !this.env.show.snow, hideFog: !this.env.show.fog, noFlood: !this.calam.enabled.flood, noQuake: !this.calam.enabled.quake, noMeteor: !this.calam.enabled.meteor, camSens: this.camSens, edgeScroll: this.edgeScroll, seasonsOff: this.time.offList() };
  }
  buildSave(): SaveData {
    this.world.war = this.war.save();
    // (les équipes en route, avec la partie : elles repartent au chargement, même dans un autre onglet)
    this.world.exp.teams = this.expeditions.teamNotes();
    return { v: 1, map: this.world.mapId, seed: this.world.seed, world: this.world.toJSON(), age: this.sim.age, pop: this.sim.pop, ...clockOf(this.time), settings: settingsForSave(this.settings()), savedAt: Date.now() };
  }
  /** La sauvegarde du lancement était illisible (la raison) : mise de côté, une partie neuve commence ; dit une fois au joueur */
  private loadError: string | null = null;
  /** La dernière écriture a été refusée par le navigateur : quand on l'a dit (ms), redit toutes les `SAVE_WARN` ; -∞ : tout va bien */
  private saveWarned = -Infinity;
  /**
   * La carte graphique qui décroche (pilote relancé, partage d'écran, mise en veille) : l'écran blanchit, puis le contexte
   * WebGL revient et three.js renvoie tout de lui-même. Les toiles des textures et de la mini-carte vivent en mémoire
   * ordinaire (`willReadFrequently`) pour ne pas revenir vides (sol terne, carte grise : retour de joueur, 24 nov. 2026).
   * S'il ne revient pas dans `GPU_WAIT` ms : on sauvegarde et la page recharge la partie
   */
  private watchGpu() {
    let wait = 0;
    canvas.addEventListener('webglcontextlost', () => {
      this.saveNow();
      clearTimeout(wait);
      wait = window.setTimeout(() => {
        // (un onglet arrêté ne se relance pas : il reprendrait la partie à celui qui l'a prise)
        if (!this.running || !renderer.getContext().isContextLost()) return;
        sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|continue`);
        this.running = false;
        location.reload();
      }, GPU_WAIT);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(wait);
      renderer.shadowMap.needsUpdate = true;
      this.propsDirty = true;
      this.ui.toast(tr('L’affichage s’est rétabli après un raté de la carte graphique.'));
    });
  }
  /** Écrit la partie ; false si elle ne l'a pas été (refusée par le navigateur, ou prise par un autre onglet) */
  saveNow(): boolean {
    if (!this.running) return false;
    if (slotTaken(this.world.mapId)) { this.lostSlot(); return false; }
    // les équipes en route, avec la sauvegarde : un rechargement dans le même onglet (F5, langue, menu) les relance
    keepLateTeams(this.expeditions.teamNotes(), 'reload');
    const ok = saveSlot(this.buildSave()), now = performance.now();
    if (ok) this.saveWarned = -Infinity;
    else if (now - this.saveWarned > SAVE_WARN) {
      this.saveWarned = now;
      this.ui.toast(tr('⚠️ Sauvegarde impossible : le navigateur refuse d’écrire (stockage plein ou bloqué). Cliquez ici pour garder votre partie dans un fichier.'), () => this.exportSave(), 'danger');
    }
    return ok;
  }
  /** La partie est arrêtée (un autre onglet l'a prise, une panne) : la page ne peut plus que se recharger */
  get stopped() { return !this.running; }
  /** Le lancement a échoué en route (`boot`) : rien ne tourne plus derrière le message */
  giveUp() { this.running = false; }
  /** Arrête la partie sur place, sans rien écrire */
  private halt() {
    this.running = false;
    audio.pause(true);
    this.audience?.stop();
    document.getElementById('loadScreen')?.remove();
  }
  /** Un autre onglet a pris la partie (`claimSlot`) : celui-ci s'arrête, pour ne pas écraser ce que le joueur fait là-bas */
  private lostSlot() {
    if (!this.running) return;
    this.halt();
    haltPop(uiRoot, tr('Votre village est ouvert dans un autre onglet'), tr('Cet onglet s’est arrêté, pour ne pas écraser ce que vous faites dans l’autre.'),
      [[tr('Reprendre ici'), () => { sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|continue`); location.reload(); }]]);
  }
  private guard = new LoopGuard();
  /**
   * Une image a échoué : l'erreur va à la console et à la mesure d'audience, une fois chacune. Si aucune image n'aboutit plus,
   * la partie s'arrête sans rien écrire (la dernière sauvegarde a moins d'une minute, l'état d'après la panne est douteux)
   */
  private trip(e: unknown) {
    const t = this.guard.fail(e);
    if (t.fresh) { console.error(e); this.audience?.bug(t.text); }
    if (!t.stop) return;
    this.halt();
    const map = this.world.mapId;
    haltPop(uiRoot, tr('Le jeu s’est arrêté'), tr('Une erreur l’empêche de continuer. La dernière sauvegarde de votre village est gardée. Rechargez la page pour le reprendre, ou gardez-le d’abord dans un fichier.'),
      [[tr('Garder dans un fichier'), () => exportSlot(map)], [tr('Recharger'), () => { sessionStorage.setItem(AUTOSTART, `${map}|continue`); location.reload(); }]]);
  }
  /** Quitte la partie (accueil, langue) : sauvegarde, puis recharge la page. Sauvegarde refusée : le joueur décide */
  private async leave(before: () => void) {
    if (!this.saveNow()) {
      if (this.stopped) return;
      if (!(await this.ui.ask(tr('La sauvegarde a échoué : le navigateur refuse d’écrire. En quittant, vous perdez ce que vous avez fait depuis la dernière. Vous pouvez d’abord exporter votre partie (Paramètres › Partie).'), tr('Quitter sans sauvegarder')))) return;
    }
    this.running = false;
    before();
    location.reload();
  }
  /** Prévient le joueur que sa sauvegarde n'a pas pu être lue (une fois, au lancement) ; un clic la télécharge telle quelle */
  warnLoadError() {
    const why = this.loadError;
    if (!why) return;
    this.loadError = null;
    this.ui.toast(tr('⚠️ Votre sauvegarde n’a pas pu être lue ({why}) : une nouvelle partie commence. L’ancienne est gardée de côté. Cliquez ici pour la télécharger.', { why }), () => exportAside(this.world.mapId), 'danger');
  }
  /**
   * Les équipes en route ne sont pas sauvegardées : rechargée, la partie les a vues disparaître sans un mot, et l'expédition
   * obligatoire semblait perdue (testeur, 26 nov. 2026). Au chargement, un message dit qu'elles sont rentrées, sans rien
   * rapporter, et que leur équipement est en réserve ; un clic rouvre les expéditions
   */
  warnLostTeams() {
    const out = this.lostTeams.splice(0);
    if (!out.length) return;
    const names = [...new Set(out)].map((id) => MISSIONS.find((m) => m.id === id)?.title).filter(Boolean).map((t) => tr('« {name} »', { name: t! }));
    if (!names.length) return;
    const text = names.length > 1
      ? tr('🧭 Les équipes parties pour {names} sont rentrées au village quand la partie s’est fermée. Elles n’ont rien rapporté, leur équipement est en réserve. Cliquez ici pour les relancer.', { names: names.join(', ') })
      : tr('🧭 L’équipe partie pour {names} est rentrée au village quand la partie s’est fermée. Elle n’a rien rapporté, son équipement est en réserve. Cliquez ici pour la relancer.', { names: names[0] });
    this.ui.toast(text, () => this.ui.openExpeditions(), 'action');
  }
  exportSave() { exportSave(this.buildSave()); }
  async importFile(f: File) {
    try {
      const d = await readSaveFile(f), guide = guidedOn();
      if (!(await this.ui.ask(IMPORT_ASK(), tr('Importer')))) return;
      // (un village importé est un vrai village : la partie guidée s'arrête là, et c'est le vrai village qui est remplacé)
      if (!guide) this.exportSave();
      setGuided(false);
      if (guide) exportSlot(d.map);
      claimSlot(d.map);
      if (!saveSlot(d)) { setGuided(guide); throw new Error(tr('le navigateur refuse d’écrire')); }
      sessionStorage.setItem(AUTOSTART, `${d.map}|continue`);
      this.running = false;
      // (le temps que le fichier de l'ancien village parte)
      setTimeout(() => location.reload(), EXPORT_WAIT);
    } catch (e) { this.ui.toast(tr('Import impossible : {why}', { why: (e as Error).message })); }
  }
  newGame(difficulty: Difficulty, age = 0, guide: Guide | null = null, civ: Civ = 'europe') {
    deleteSlot(this.world.mapId);
    sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|fresh|${difficulty}|${age}|${guide ?? ''}|${civ}`);
    this.running = false;
    location.reload();
  }
  /**
   * « Rejouer le prologue » : la partie en cours est sauvegardée là où elle est, puis le prologue commence dans l'emplacement
   * de la partie guidée. Le vrai village n'est plus ni lu ni écrit jusqu'au retour
   */
  guidedGame(difficulty: Difficulty) {
    void this.leave(() => {
      setGuided(true);
      deleteSlot(this.world.mapId);
      sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|fresh|${difficulty}|0|prologue`);
    });
  }
  /** « Retour à mon village » : la partie guidée est sauvegardée, puis le vrai village reprend tel quel (sans lui : l'accueil) */
  backHome() {
    void this.leave(() => {
      setGuided(false);
      if (hasHome(this.world.mapId)) sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|continue`);
    });
  }
  hasHome() { return hasHome(this.world.mapId); }
  /** La mesure d'audience de la partie : le signal de lancement part, puis un par minute de jeu (voir `audience.ts`) */
  startAudience() {
    this.audience = startAudience({
      age: () => this.sim.age,
      mode: () => (this.world.sandbox ? 'sandbox' : this.mode === 'hell' ? 'hell' : this.isleCmd ? 'isle' : 'normal'),
      difficulty: () => this.world.difficulty,
      lang: getLang,
      guided: guidedOn,
      isle: () => this.world.isleName,
      civ: () => this.world.civ,
      tuto: () => this.tutorial?.audienceState(),
      progress: () => {
        const ap = this.sim.ageProgress();
        return ap ? { met: ap.items.filter((i) => i.have >= i.need).length, total: ap.items.length, missing: ap.items.filter((i) => i.have < i.need).map(ageKey) } : null;
      },
      village: () => {
        let buildings = 0;
        for (const b of this.world.buildings.values()) if (KINDS[b.kind].cat !== 'deco') buildings++;
        return { pop: this.sim.pop, buildings, wood: this.world.wood, stone: this.world.stone };
      },
      chip: () => chipOf(GPU_NAME, weak),
      speed: () => ({ gfx: this.quality === 'auto' && this.light ? 'light' : this.quality, ...this.fps.read() }),
      // (les missions de l'âge du village d'abord, puis des âges d'avant : si le signal est plein, ce sont elles qui comptent)
      expeditions: () => {
        const ageOf = (id: string) => MISSIONS.find((m) => m.id === id)?.age ?? 0, now = this.sim.age;
        const rank = (id: string) => (ageOf(id) === now ? -1 : now - ageOf(id));
        return Object.entries(this.world.exp.tries).sort((a, b) => rank(a[0]) - rank(b[0]));
      },
    }, this.launched);
    // les erreurs hors de la boucle (un bouton, une fenêtre), celles du jeu seulement : pas celles d'une extension du navigateur
    window.addEventListener('error', (e) => { if (e.filename?.startsWith(location.origin)) this.audience?.bug(errorText(e.error ?? e.message)); });
    window.addEventListener('unhandledrejection', (e) => { if (e.reason instanceof Error && e.reason.stack?.includes(location.origin)) this.audience?.bug(errorText(e.reason)); });
  }
  toMenu() { void this.leave(() => {}); }
  setPhoto(on: boolean) { document.body.classList.toggle('photo', on); }
  underZone() { return this.mode === 'under' ? UZ_NAMES[this.under.zoneAt(this.cam.target.x, this.cam.target.z)] : this.mode === 'hell' && this.hellMode ? `🔥 ${this.hellMode.zoneName(this.cam.target.z)}` : null; }

  // ---------- Monde des Enfers (expéditions facultatives, par le portail de l'île) ----------
  /** Entre dans les Enfers, devant le portail : on y commande les troupes qui l'ont passé */
  async enterHell(quiet = false) {
    if (this.mode !== 'surface') return;
    // (fermés tant que l'invasion du portail n'est pas repoussée)
    const closed = this.war.hellWhy();
    if (closed) { this.ui.toast(closed, this.war.pve === 'on' ? undefined : () => this.openPortalChoice()); return; }
    // la toute première entrée (le choix « Les Enfers », l'arche, le bouton du village) : la cinématique du portail la fait à sa
    // place ; une ancienne partie jamais entrée (`none`) la voit aussi
    if (!quiet && (this.war.intro === 'due' || (this.war.intro === 'none' && this.war.direct)) && !this.portalStage.playing) { if (!this.staffStage.playing) this.playPortalCine(); return; }
    this.surfaceGate.cancel();
    this.leaveIsle(true);
    this.tools.setTool('none');
    const label = 'Passage du portail…';
    // (`quiet` : derrière le noir de la cinématique du portail, sans écran de chargement ; la cinématique pose la vue, la
    // bannière et le guide viennent à sa fin, `portalArrived`)
    const through = quiet
      ? (fn: (screen: LoadingScreen | null) => Promise<void>) => { if (this.fading) return; this.fading = true; void fn(null).finally(() => { this.fading = false; }); }
      : (fn: (screen: LoadingScreen | null) => Promise<void>) => this.loadThrough(fn, label);
    through(async (screen) => {
      const { HellMode } = await loadHell();
      screen?.step(label, 0.35);
      await painted();
      const f = this.war.ensureFaction();
      // la première arrivée : le camp de base, la caserne avancée et la troupe de départ, offerts au Seuil
      this.war.welcome(this.sim.age);
      if (!this.hellMode || this.hellMode.hell !== f) this.hellMode = new HellMode(this.war.hellMap!, f, this.war.king);
      screen?.step(label, 0.6);
      await painted();
      const hm = this.hellMode;
      hm.view.fight = this.war.king;
      hm.view.fx.onClash = (k) => this.audio.sfxClash(k);
      hm.view.build();
      screen?.step(label, 0.85);
      this.surfaceView = this.cam.view();
      this.surfaceZoom = { min: this.cam.minDist, max: this.cam.maxDist };
      this.mode = 'hell';
      this.war.hellInView = true;
      this.war.hellFx.length = 0;
      document.body.classList.add('under', 'hell');
      this.cam.minDist = 2.4; this.cam.maxDist = 34; this.cam.minPitch = 0.28;
      // la carte des Enfers est bien plus longue que celle du village : la vue peut aller jusqu'au royaume
      this.cam.bounds = [2, hm.map.W - 2, 2, hm.map.L - 2];
      this.hellFollow = false;
      // (à la base avancée la plus loin, s'il y en a une) ; sur les troupes les plus avancées s'il y en a : la vue se pose sur
      // elles (elle visait quatre cases devant, et sur un petit écran la barre des troupes les cachait)
      const [x, z] = this.hellFocus(hm);
      // vue en perspective de trois quarts (pas presque de dessus) ; le clic droit glissé l'incline de 0,28 à 1,5
      // et l'objectif (l'avant-poste, la forteresse) doit entrer dans l'image : la vue se place entre les troupes et lui
      const goal = nextGoal(f, [x, z]), gd = goal.x === undefined ? 0 : Math.hypot(goal.x - x, goal.z! - z);
      const vx = goal.x !== undefined && gd < 45 ? x + (goal.x - x) * 0.3 : x, vz = goal.x !== undefined && gd < 45 ? z + (goal.z! - z) * 0.3 : z + 1.5;
      this.cam.jump({ x: vx, z: vz, dist: Math.min(30, Math.max(15, 11 + gd * 0.55)), pitch: 0.72, yaw: Math.PI }, hm.view.groundY(vx, vz));
      this.cam.handler = this.command;
      this.command.setTheater(this.hellTheater(hm));
      if (!quiet) this.portalArrived();
      this.ui.update();
    });
  }

  /** Arrivé dans les Enfers (à la fin de la cinématique du portail, ou tout de suite) : la bannière, le chapitre du tutoriel */
  private portalArrived() {
    const hm = this.hellMode;
    if (!hm || this.mode !== 'hell') return;
    this.ui.banner(tr('Monde des Enfers'), this.world.staff === 'stolen'
      ? tr('{zone} : le bâton du fondateur est tout au fond, aux mains du roi démon. L’expédition est facultative, et le portail ramène au village.', { zone: hm.zoneName(this.cam.target.z) })
      : tr('{zone} : le royaume démoniaque est tout au fond. L’expédition est facultative, et le portail ramène au village.', { zone: hm.zoneName(this.cam.target.z) }), 'hell');
    // la première entrée : le chapitre du tutoriel sur les Enfers (la cible, les troupes, l'attaque, le retour)
    this.tutorial.chapter('hell');
    this.ui.update();
  }

  /**
   * La cinématique du portail (`portalStage.ts`), à chaque image : jouée une fois, à l'ouverture du portail (ou au premier passage, ancien chemin), quand
   * tout est calme (`portalCineReady`) : à la surface, ni fenêtre, ni récit d'expédition en attente, ni autre cinématique, ni
   * outil en main ou geste en cours. Déjà dans les Enfers (entré autrement), elle n'a plus lieu d'être
   */
  /**
   * La vue du passage d'âge (retour de l'auteur, 26 nov. 2026 : le joueur ne voyait pas la transformation) : la caméra glisse
   * sur le centre du village, un peu en hauteur, cadré sur son étendue, et tourne doucement `AGE_SHOT` secondes, le temps que
   * les bâtiments changent d'âge (les plus proches de la vue d'abord, tout le village en 4,5 s au plus : `EVO_ALL`). Passable : un geste (clic, molette, touche, glisser)
   * rend la main tout de suite. Rien hors de la surface, pendant une autre cinématique ou le tracé d'une ligne
   */
  private ageShot: { t: number; stop: () => void; c: [number, number]; off: number } | null = null;
  private ageShotStart() {
    const c = this.villageCenter();
    if (!c || this.mode !== 'surface' || this.railEdit || this.powerEdit || this.voyageStage.playing || this.kingStage.playing || this.trophyStage.playing || this.portalStage?.playing || this.staffStage?.playing || this.revealing || this.peaceCine) return;
    // l'étendue du village : la distance de son centre aux quatre cinquièmes de ses bâtiments
    const ds = [...this.world.buildings.values()].map((b) => Math.hypot(midX(b) - c[0], midZ(b) - c[1])).sort((a, b) => a - b);
    const r = ds[Math.floor(ds.length * 0.8)] ?? 8;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    // (la visée un peu en deçà du centre, vers la caméra : le village paraît au-dessus de la bannière « Nouvel âge »)
    const yaw = this.cam.view().yaw, dist = Math.max(24, Math.min(58, r * 1.5 + 14)), off = dist * AGE_OFF;
    this.cam.aim({ x: c[0] + Math.sin(yaw) * off, z: c[1] + Math.cos(yaw) * off, yaw, pitch: AGE_PITCH, dist });
    this.ageShot?.stop();
    // (`body.ageTour` le temps du tour : la bulle du guide se cache, la décision d'une équipe attend, voir `Tutorial.update`
    // et `UI.forceDecision`)
    const stop = () => { this.ageShot = null; document.body.classList.remove('ageTour'); for (const e of ['pointerdown', 'wheel', 'keydown'] as const) window.removeEventListener(e, stop, true); };
    for (const e of ['pointerdown', 'wheel', 'keydown'] as const) window.addEventListener(e, stop, true);
    document.body.classList.add('ageTour');
    this.ageShot = { t: 0, stop, c, off };
  }
  /** `f` à la fin du tour du village et de toute cinématique */
  private afterAgeTour(f: () => void) { if (!this.ageShot && !this.cinematicPlaying()) f(); else setTimeout(() => this.afterAgeTour(f), 250); }
  private stepAgeShot(dt: number) {
    const a = this.ageShot;
    if (!a) return;
    a.t += dt;
    if (a.t > AGE_SHOT || this.mode !== 'surface') { a.stop(); return; }
    // (un lent quart de tour, qui démarre et finit en douceur)
    this.cam.rotate(dt * 0.16 * Math.sin(Math.PI * Math.min(1, a.t / AGE_SHOT)));
    // (la visée tourne avec la vue : le village reste au même endroit de l'écran)
    const yaw = this.cam.view().yaw;
    this.cam.glide(a.c[0] + Math.sin(yaw) * a.off, a.c[1] + Math.cos(yaw) * a.off);
  }

  /** La carte « baisser la difficulté des Enfers » (`War.easeAsk`) : dans les Enfers, au calme, ni fenêtre ni cinématique */
  private stepHellEase() {
    if (!this.war.easeAsk || this.mode !== 'hell' || this.portalChoice.visible || this.kingStage.playing || this.fading || document.getElementById('loadScreen') || uiRoot.querySelector('.overlay:not(#menu)')) return;
    this.portalChoice.showEase();
  }

  private stepPortalCine(dt: number) {
    const ps = this.portalStage;
    ps.tick();
    if (ps.playing) { ps.step(dt); return; }
    if (this.war.intro !== 'due' || this.staffStage.playing) return;
    if (this.mode === 'hell') { this.war.intro = 'seen'; return; }
    const ready = portalCineReady({
      due: !!this.world.portal && this.world.portalOpen, surface: this.mode === 'surface',
      calm: this.portalCalm > 3 && this.popups.open && !this.popupBusy(),
      reports: this.reportsDue.size > 0 || this.lateReports.length > 0 || this.trophyStage.playing,
      busyHands: this.midGesture() || this.tools.tool !== 'none' || !!this.islePlace,
      otherCine: this.voyageStage.playing || this.kingStage.playing || this.revealing || !!this.peaceCine,
    });
    if (ready) { this.popups.taken(); this.playPortalCine(); }
  }

  /**
   * La cinématique du portail, en deux parties : le vol du bâton s'il est encore sur la place, puis le film du portail. Le vol
   * justifie l'invasion sur le moment : il se joue quand le joueur prend la voie des Enfers (grand choix, onglet « Grands
   * choix », bac à sable), jamais avant (voir `docs/lore-enfers.md`)
   */
  private playPortalCine() {
    if (theftBeforePortal(this.world.staff ?? 'home') && this.mode === 'surface') { this.stealStaff(() => this.portalStage.play()); return; }
    this.portalStage.play();
  }

  /**
   * Les démons volent le bâton du fondateur (`staffStage.ts`), puis `then`. Le bâton est noté volé dès le départ : une partie
   * rechargée pendant la cinématique ne la rejoue pas (la place le montre encore tant qu'elle joue)
   */
  private stealStaff(then: () => void) {
    this.tools.setTool('none');
    this.follow(null);
    this.syncTrophies();
    this.world.staff = 'stolen';
    this.saveNow();
    this.staffStage.play(() => { this.syncTrophies(); this.saveNow(); then(); });
  }

  /**
   * Revoir la cinématique des Enfers depuis l'onglet « Grands choix » : le vol du bâton (son film, ou le remplacement en
   * direct sur la place, la vue d'avant rendue à la fin), puis `then` (le film du portail). Hors de la surface, `then` seul
   */
  replayTheft(then: () => void) {
    if (this.mode !== 'surface' || this.staffStage.playing || this.cinematicPlaying()) { then(); return; }
    this.tools.setTool('none');
    this.follow(null);
    this.staffStage.play(() => { this.trophyT = 0; this.syncTrophies(); then(); }, { keepView: true });
  }

  /** La carte du grand choix (le vol du bâton n'y est plus : il ouvre la cinématique du portail, au choix des Enfers) */
  private showGrandChoice() { this.worldChoice.show(); }

  /** Où regarder en entrant dans les Enfers : le groupe des troupes les plus avancées, sinon le camp le plus avancé, sinon le portail */
  private hellFocus(hm: HellMode): [number, number] {
    const us = this.war.troopsIn(hm.hell);
    if (!us.length) return this.war.base?.spawnPoint() ?? hm.map.arrival;
    const lead = us.reduce((a, u) => (u.z > a.z ? u : a)), near = us.filter((u) => Math.hypot(u.x - lead.x, u.z - lead.z) < 8);
    return [near.reduce((s, u) => s + u.x, 0) / near.length, near.reduce((s, u) => s + u.z, 0) / near.length];
  }

  /**
   * Quitte les Enfers pour la surface, derrière l'écran de chargement ; `fade` : par un simple fondu au noir (la
   * cinématique de la fin du royaume, déjà sous son voile de lumière)
   */
  exitHell(fade = false) {
    if (this.mode !== 'hell') return;
    const label = 'Retour à la surface…';
    const through = fade
      ? (fn: (screen: LoadingScreen | null) => void) => this.fadeThrough(() => fn(null), label)
      : (fn: (screen: LoadingScreen | null) => void) => this.loadThrough(fn, label);
    through((screen) => {
      screen?.step(label, 0.5);
      this.mode = 'surface';
      this.war.hellInView = false;
      document.body.classList.remove('under', 'hell');
      this.hellMode?.view.leave();
      this.command.setTheater(null);
      this.cam.bounds = null; this.hellFollow = false;
      this.cam.minDist = this.surfaceZoom.min; this.cam.minPitch = SURFACE_MIN_PITCH;
      this.cam.maxDist = this.surfaceZoom.max || this.cam.maxDist;
      const v = this.surfaceView ?? this.cam.view();
      this.cam.jump(v, this.world.hAt(v.x, v.z));
      this.cam.handler = this.tools;
      canvas.style.cursor = '';
    });
  }

  /** Le théâtre des Enfers pour le contrôle des troupes */
  private hellTheater(hm: HellMode): Theater {
    const v = new THREE.Vector3();
    return {
      kind: 'hell', sim: hm.hell, layer: hm.view.units,
      // (un rayon sur l'arche du portail vaut le portail lui-même : un clic dessus ramène au village)
      pick: (x, y) => {
        const ray = this.cam.ray(x, y, canvas.clientWidth, canvas.clientHeight);
        if (hm.view.portalHit(ray)) return [hm.map.portal[0], hm.map.portal[1]];
        const p = hm.view.pick(ray);
        return p ? [p.x, p.z] : null;
      },
      screen: (x, z) => this.toScreen(v.set(x, hm.view.groundY(x, z) + 0.3, z)),
      screenRaw: (x, z) => this.toScreenRaw(v.set(x, hm.view.groundY(x, z) + 0.3, z)),
      focus: (x, z, d) => this.cam.goTo(x, z, d === undefined ? this.cam.dist : Math.max(this.cam.dist, d)),
      // le portail des Enfers (celui du point d'arrivée) : un ordre dessus ramène les troupes choisies sur l'île
      atPortal: (x, z) => Math.hypot(x - hm.map.portal[0], z - hm.map.portal[1]) < PORTAL_REACH,
      ghost: (kind, x, z, ok, camp, line) => hm.view.ghost(kind, x, z, ok, camp, line),
    };
  }

  /** Un point de la scène à l'écran même hors de la vue ; derrière la caméra, de l'autre côté (pour une flèche vers lui) */
  private toScreenRaw(v: THREE.Vector3): [number, number] {
    v.project(this.cam.camera);
    const k = v.z > 1 ? -1 : 1;
    return [(k * v.x + 1) / 2 * canvas.clientWidth, (1 - k * v.y) / 2 * canvas.clientHeight];
  }

  /** Un point de la scène à l'écran (pixels du canevas), null derrière la caméra */
  private toScreen(v: THREE.Vector3): [number, number] | null {
    v.project(this.cam.camera);
    if (v.z > 1) return null;
    return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight];
  }

  // ---------- L'île du portail : sa garnison au combat ----------

  /** Le théâtre de l'île (coordonnées de la carte de l'île, posée sur le monde) */
  private isleTheater(): Theater | null {
    const isle = this.war.isle, layer = this.isleLayer;
    if (!isle || !layer) return null;
    const v = new THREE.Vector3(), w = this.world, { ox, oz } = isle.map;
    return {
      kind: 'isle', sim: isle.sim, layer,
      pick: (x, y) => { const p = this.terrain.pick(this.cam.ray(x, y, canvas.clientWidth, canvas.clientHeight)); return p ? [p.x - ox, p.z - oz] : null; },
      screen: (x, z) => this.toScreen(v.set(x + ox, w.hAt(x + ox, z + oz) + 0.3, z + oz)),
      focus: (x, z, d) => this.cam.goTo(x + ox, z + oz, d === undefined ? this.cam.dist : Math.max(this.cam.dist, d)),
      atPortal: (x, z) => { const p = this.world.portal; return !!p && this.world.portalOpen && Math.hypot(x + ox - p.x, z + oz - p.z) < PORTAL_REACH; },
    };
  }

  /** Prend le commandement de la garnison de l'île (la vue y va) */
  commandIsle() {
    // (au passage direct, plus de garnison sur l'île : « Voir l'île » et les messages qui y menaient vont aux Enfers)
    if (this.war.direct) { void this.enterHell(); return; }
    if (this.mode === 'hell') { this.ensureSurface(() => this.commandIsle(), true); return; }
    const p = this.world.portal;
    if (this.mode !== 'surface' || !p || !this.war.ensure()) return;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.tools.setTool('none');
    this.cam.goTo(p.x, p.z + 1, Math.min(Math.max(this.cam.dist, 18), 26));
    // trois quarts plutôt que presque de dessus (l'inclinaison reste réglable : clic droit glissé)
    this.cam.tiltTo(0.8);
    // (la vue va sur l'île : l'interface s'affiche tout de suite, sans attendre la fin du glissement)
    if (!this.enterIsle()) return;
    this.isleNear = true;
    // l'île sans ses défenses : le menu s'ouvre sur « Bâtir », et un message dit quoi y poser
    const d = isleDefenses(this.world);
    if (this.war.pve === 'on' && (!d.towers || !d.barracks)) { this.command.isleMenu('build'); this.isleBrief(); }
    this.ui.update();
  }

  /**
   * « Affronter les démons » (le choix « Les Enfers », un portail rouvert) : au passage direct, on entre aussitôt dans les
   * Enfers, par la cinématique du portail la première fois (décision de l'auteur, 22 nov. 2026 : plus d'étape sur l'île).
   * Avant : le chapitre du tutoriel de l'île, puis la vue sur l'île, au commandement, où l'on bâtissait
   */
  private pveStart() {
    if (this.war.direct) { if (this.war.intro !== 'seen') this.war.intro = 'due'; void this.enterHell(); return; }
    this.tutorial.chapter('pve');
    this.commandIsle();
  }

  /**
   * Ce qu'il faut bâtir sur l'île, dit à l'arrivée (une fois par session) : les joueurs posaient tour de garde et caserne au
   * village. Le chapitre du tutoriel, quand il guide, le dit lui-même
   */
  private isleSaid = false;
  private isleBrief() {
    if (this.isleSaid || this.tutorial.active || this.war.direct) return;
    this.isleSaid = true;
    this.ui.toast(tr('⚔️ Bâtissez ici, sur l’île du portail (pas au village) : « {barracks} », puis recrutez des soldats et menez-les aux Enfers.', { barracks: this.sim.nameOf('barracks') }), undefined, 'action');
  }

  /** Une tour de garde ou une caserne posée au village quand l'île n'en a pas : elle ne garde pas le portail, on le dit */
  private defenseWhere(b: Building) {
    // (plus d'invasion : la tour de garde de l'île ne sert plus, seule la caserne y mène les recrues au portail)
    if (b.kind !== 'barracks' || this.war.direct || this.war.pve !== 'on' || this.world.onPortalIsland(b.x, b.z) || this.tutorial.chapterOn === 'pve') return;
    if (isleDefenses(this.world).barracks) return;
    this.ui.toast(tr('« {name} » est au village : pour mener des soldats aux Enfers, il en faut une sur l’île du portail. Cliquez ici pour y aller.', { name: this.sim.nameOf(b.kind) }), () => this.commandIsle(), 'action');
  }

  /** Tours de garde et casernes du village (hors de l'île du portail) */
  private villageDefenses() {
    let towers = 0;
    for (const b of this.world.buildings.values()) if (b.kind === 'watchtower' && !this.world.onPortalIsland(b.x, b.z)) towers++;
    return { towers, barracks: villageBarracks(this.world) };
  }

  /**
   * Pose une défense de l'île choisie dans « Ma garnison » : au commandement de l'île, on garde sa barre de bataille et l'on
   * prend l'outil de construction du village (la souris passe à l'outil, la barre reste) ; ailleurs, comme une vignette du village
   */
  buildDefense(k: KindId) {
    if (!this.isleCmd || this.mode !== 'surface') { this.leaveIsle(true); this.ui.pickBuild(k); return; }
    this.islePlace = k;
    this.cam.handler = this.tools;
    this.ui.pickBuild(k);
    if (this.tools.tool !== 'build' || this.tools.kind !== k) this.endIslePlace();
  }

  /** La pose d'une défense de l'île est finie (outil lâché ou changé) : la souris revient aux troupes */
  private endIslePlace() {
    if (!this.islePlace) return;
    this.islePlace = null;
    if (this.isleCmd && this.mode === 'surface') { this.cam.handler = this.command; canvas.style.cursor = ''; }
  }

  /** Quitte le commandement de l'île (`quiet` : sans rien dire) */
  leaveIsle(quiet = false) {
    if (!this.isleCmd) return;
    this.islePlace = null;
    this.isleCmd = false;
    this.command.setTheater(null);
    if (this.mode === 'surface') this.cam.handler = this.tools;
    canvas.style.cursor = '';
    if (!quiet) this.ui.update();
  }

  /** L'interface de l'île s'affiche : son théâtre passe au contrôle des troupes (la vue ne bouge pas) */
  private enterIsle(): boolean {
    if (this.isleCmd) return true;
    if (this.mode !== 'surface' || !this.war.ensure()) return false;
    this.syncIsleLayer();
    const t = this.isleTheater();
    if (!t) return false;
    this.tools.select(null);
    this.isleCmd = true;
    this.cam.handler = this.command;
    this.command.setTheater(t);
    return true;
  }

  /**
   * L'interface de l'île (ruban d'attaque, « Ma garnison », passage aux Enfers) suit la vue : elle s'affiche quand on s'approche
   * de l'île du portail et se range quand on s'en éloigne (`nearIsle`, avec hystérésis). On mesure là où va la vue (`cam.view`),
   * pas là où elle passe : « Retourner au village » la range aussitôt, « Voir l'île » l'affiche aussitôt. Elle ne s'ouvre pas
   * d'elle-même avec un outil en main (on pose une tour sur l'île : elle revient quand on le lâche), une vue qui suit quelque
   * chose, le tracé d'une ligne, un fondu ou la cinématique du royaume
   */
  private syncIsleView() {
    const p = this.world.portal, v = this.cam.view();
    // (au passage direct, l'île n'est plus qu'un décor : pas d'interface de commandement)
    this.isleNear = this.mode === 'surface' && !!p && this.world.portalOpen && !this.war.direct && nearIsle(this.isleNear, Math.hypot(v.x - p.x, v.z - p.z), p.r);
    if (!this.isleNear) { if (this.isleCmd) this.leaveIsle(); return; }
    if (this.isleCmd || this.fading || this.tools.tool !== 'none' || this.following !== null || this.trainCam !== null || this.incidentCam !== null || this.citizenCam !== null || this.railEdit || this.powerEdit || this.kingStage.playing || this.trophyStage.playing) return;
    this.enterIsle();
  }

  /** « Voir l'île » : la vue va sur l'île du portail, au commandement */
  viewIsle() { this.commandIsle(); }

  /**
   * Le bouton rond « Les Enfers » du village (`UI`) : le portail ouvert et la cinématique déjà vue (avant, c'est le choix
   * « Les Enfers » qui fait l'entrée) ; il y mène, comme l'arche de l'île
   */
  isleGarrison() { return !this.war.direct; }
  hellOpen() { return this.war.direct && this.war.active && !this.war.hellWhy() && this.war.intro === 'seen' && this.mode === 'surface'; }
  goHell() { void this.enterHell(); }

  /** La vue va sur l'île du portail (pour y bâtir ses défenses) */
  /** La vue va sur l'île de l'allié, là où l'on peut bâtir (loin de leur ville) */
  goAlly() {
    if (this.mode !== 'surface') { this.ensureSurface(() => this.goAlly(), true); return; }
    // pas encore de port chez l'allié : la vue cadre la rive où il se pose (la plus proche de notre île), de près ; avant, elle
    // allait au milieu des collines et la rive dorée ne se voyait qu'au bord de l'écran (v6 : trois joueurs sur trois bloqués)
    const spot = this.allyHarborTarget();
    const v = spot ?? allyView(this.world);
    if (!v) return;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    // (la rive au milieu de l'écran : la bulle du guide se tient à côté, l'ancre de la balise au-dessus)
    if (spot) this.cam.goTo(spot.x, spot.z, 38);
    else this.cam.goTo(v.x, v.z, Math.min(Math.max(this.cam.dist, 34), 60));
  }

  /** La vue va sur une zone des îles : la concession chez l'allié, ou la tête de pont chez le rival */
  goZone(which: 'ally' | 'front') {
    if (this.mode !== 'surface') { this.ensureSurface(() => this.goZone(which), true); return; }
    const z = which === 'ally' ? allyZone(this.world) : rivalZone(this.world);
    if (!z) return;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.cam.goTo(z.x, z.z, Math.min(Math.max(this.cam.dist, 34), 52));
  }

  /** l'emplacement du port chez l'allié, gardé tant qu'il reste valable (sa recherche coûte quelques dizaines de ms) */
  private allySpot: { x: number; z: number; v: number } | null = null;
  /** Où poser le port chez l'allié (null : allié pas choisi, port déjà bâti, ou aucune rive) */
  private allyHarborTarget(): { x: number; z: number } | null {
    const w = this.world;
    if (!allyIsle(w) || this.harborsByIsle().ally) return (this.allySpot = null);
    const c = this.allySpot, h = KINDS.harbor.size / 2;
    if (c && (c.v === w.version || w.canPlace('harbor', c.x - h, c.z - h) === null)) { c.v = w.version; return c; }
    const s = allyHarborSpot(w);
    this.allySpot = s ? { x: s.x, z: s.z, v: w.version } : null;
    return this.allySpot;
  }

  private beaconT = 0;
  /**
   * La balise ⚓ sur la rive où poser le port chez l'allié, tant qu'il n'y est pas : le port en main, ou le chapitre « L'or
   * des voisins » une fois le port de notre île bâti. Revue deux fois par seconde
   */
  private stepBeacon(dt: number) {
    this.harborBeacon.update(dt);
    if ((this.beaconT -= dt) > 0) return;
    this.beaconT = 0.5;
    const t = this.tools, held = t.tool === 'build' && t.kind === 'harbor';
    const want = this.mode === 'surface' && !!allyIsle(this.world) && (held || (this.tutorial.chapterOn === 'arch' && this.harborsByIsle().home > 0));
    const spot = want ? this.allyHarborTarget() : null;
    if (spot) this.harborBeacon.show(spot.x, spot.z, this.world.hAt(spot.x, spot.z));
    else this.harborBeacon.hide();
  }

  /** La vue regarde-t-elle l'île de l'allié ? */
  private lookingAtAlly() {
    const isle = allyIsle(this.world);
    const t = this.cam.target, spot = this.allySpot;
    return this.mode === 'surface' && !!isle && (isle.lobes.some((l) => Math.hypot(t.x - l.x, t.z - l.z) < l.r + 6) || (!!spot && Math.hypot(t.x - spot.x, t.z - spot.z) < 14));
  }

  /** Ports bâtis sur notre île et chez l'allié */
  private harborsByIsle() {
    let home = 0, ally = 0;
    for (const b of this.world.buildings.values()) if (b.kind === 'harbor') { if (this.world.inMain(b.x, b.z)) home++; else if (harborAtAlly(this.world, b.x, b.z, sizeOf(b))) ally++; }
    return { home, ally };
  }

  /** Comptoirs chez l'allié (il ne se pose que là) */
  private postsAtAlly() {
    let n = 0;
    for (const b of this.world.buildings.values()) if (b.kind === 'tradepost') n++;
    return n;
  }

  goIsle() {
    if (this.mode === 'hell') { this.ensureSurface(() => this.goIsle(), true); return; }
    const p = this.world.portal;
    if (!p || this.mode !== 'surface') return;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.cam.goTo(p.x, p.z, Math.min(Math.max(this.cam.dist, 20), 32));
  }

  /** Les combattants de l'île dans la scène de la surface (refaits si la bataille a changé : partie rechargée) */
  private syncIsleLayer() {
    const isle = this.war.isle;
    if (this.isleLayer && (!isle || this.isleLayer.hell !== isle.sim)) { this.scene.remove(this.isleLayer.group); this.isleLayer.dispose(); this.isleLayer = null; }
    if (!isle || this.isleLayer) return;
    const w = this.world, { ox, oz } = isle.map;
    this.isleLayer = new BattleLayer(isle.sim, (x, z) => w.hAt(x + ox, z + oz));
    this.isleLayer.group.position.set(ox, 0, oz);
    this.isleLayer.fx.onClash = (k) => this.audio.sfxClash(k);
    this.scene.add(this.isleLayer.group);
  }

  /**
   * La diplomatie de l'archipel, à chaque image : l'état du conflit donné au conflit naval ; le règlement d'office d'une partie
   * déjà au-delà de l'Industriel ; puis, au calme (aucune autre fenêtre, ni cinématique ni fondu), la carte du choix de l'allié
   * tant qu'il n'est pas choisi (une partie rechargée, une ancienne partie), et celle du dénouement une fois, à l'Industriel
   */
  private stepDiplo() {
    const w = this.world, d = w.diplo;
    this.watchAlly();
    if (!archipelagoOn(w)) return;
    const cs = conflictState(w);
    if (cs && cs.kind !== this.naval.state.kind) this.naval.state = cs;
    // (l'île des pirates : les Écumeurs pillent les Septi, une nouvelle à chaque pillage ; rien ne quitte nos stocks)
    if (pirateTale() && d.ally && d.conflict === 'open') {
      const k = plunder(d, w.exp.clock, this.time.dayLen);
      if (this.plunderSeen >= 0 && k > this.plunderSeen) this.ui.toast(tr('🏴 Les Écumeurs ont pillé un village des Septi.'), () => this.ui.openPeoples(), 'info');
      this.plunderSeen = k;
    }
    // le fil des âges : un chapitre fini se dit (une arrivée tardive joue les chapitres passés à la suite)
    this.stepGames(this.time.paused ? 0 : this.lastGdt);
    const fresh = stepSaga(w, this.sim.age, this.sagaCtx());
    if (fresh && d.path) {
      const next = AGES[fresh + 1]?.name;
      const after = chaptersUpTo(this.sim.age).some((a) => !d.saga.done.includes(a));
      this.ui.banner(tr('Chapitre fait : {title}', { title: chapterTitle(d.path, fresh) }), after ? tr('Le chapitre suivant vous attend') : next && fresh >= this.sim.age ? tr('Une condition de moins vers l’âge : {age}', { age: next }) : '');
      this.ui.update(); this.saveNow();
    }
    // la campagne de l'île rivale : la caserne avancée refait le corps, la sortie qui vient s'annonce ; laissée trop longtemps
    // sans réponse, la garnison la règle seule. Sans étape en cours à cet âge, les sorties attendent
    if (d.ally && stepCamp(d, w.exp.clock, this.time.dayLen, this.sim.age, campPerks(this.frontPerks())) === 'warn') this.ui.toast(tr('⚔️ {rival} préparent une sortie contre notre camp de la plage.', { rival: cap(peopleName(rivalOf(d.ally))) }), () => this.openDiploChoice(), 'action');
    if (!this.rivalBattle && !this.navalBattle && raidDue(d, w.exp.clock) && w.exp.clock >= d.camp.raid + RAID_GRACE * this.time.dayLen) { if (this.diploChoice.visible) this.diploChoice.hide(); this.holdCamp(); }
    // (un récit d'expédition en attente, sa cinématique de trophée : ils passent avant les cartes)
    if (this.rivalBattle || this.navalBattle || this.popupBusy() || !this.popups.open || this.diploChoice.visible || this.voyageStage.playing || this.peaceCine || this.reportsDue.size || this.lateReports.length || this.trophyStage.playing) return;
    // (au chargement d'une partie, plus de grande carte : ce qui attendait déjà dans la sauvegarde se dit en un message qui y
    // mène ; écran allégé, retour de joueurs du 23 nov. 2026. Les cartes reviennent pour ce qui arrive en cours de partie)
    const quiet = this.diploLoad;
    this.diploLoad = false;
    if (allyPending(w)) this.diploChoice.showAlly();
    else if (d.cine) this.playPeace();
    // la guerre gagnée sans choix des vainqueurs (une partie rechargée avant la carte) : la carte, une fois par session
    else if (d.conflict === 'won' && !d.victors && d.wonAt >= 0 && !this.victorsShown) { this.victorsShown = true; this.popups.taken(); this.diploChoice.showVictors(); }
    // une surprise des Jeux attend son choix : sa carte (une fois)
    else if (d.games.pending && this.surpriseShown !== d.games.pending) { this.surpriseShown = d.games.pending; this.popups.taken(); this.diploChoice.showGames(); }
    // une sortie rivale sur le camp : sa carte, une fois par sortie
    // (pas pendant un chapitre du tutoriel : la carte s'ouvrait sur le tracé du train. La sortie attend la fin du chapitre, la garnison la règle seule si elle tarde trop)
    else if (raidDue(d, w.exp.clock) && this.raidShown !== d.camp.raid && !this.tutorial.chapterOn) {
      this.raidShown = d.camp.raid;
      if (quiet) this.ui.toast(tr('⚔️ {rival} font une sortie contre notre camp de la plage. Cliquez ici pour répondre.', { rival: cap(peopleName(rivalOf(d.ally!))) }), () => this.openDiploChoice(), 'danger');
      else { this.popups.taken(); this.diploChoice.showRaid(this.frontName(d.camp.held.at(-1) ?? null)); }
    }
    // (les éclaireurs revenus : la carte « Lancer l'assaut », une fois par session ; la bataille ne part plus d'elle-même)
    else if (d.battle === 'ready' && !d.camp.held.length && battleReady(d, w.exp.clock) && !this.battleShown) {
      this.battleShown = true;
      if (quiet) this.ui.toast(tr('⚔️ Les éclaireurs sont de retour : nos troupes sont prêtes à débarquer. Cliquez ici.'), () => this.openDiploChoice(), 'action');
      else { this.popups.taken(); this.diploChoice.showBattle(); }
    }
    else if (d.battle === 'lost' && battleReady(d, w.exp.clock) && !this.retrySaid) { this.retrySaid = true; this.ui.toast(tr('⚔️ Nos troupes se sont refaites : la bataille peut reprendre. Cliquez ici.'), () => this.openDiploChoice(), 'action'); }
    else if (!this.tutorial.active && pathDue(w, this.sim.age, this.othersDone() || (this.sim.age > 4 && this.popups.open), this.pathShown)) {
      this.pathShown = d.asked = true;
      // pas encore installé chez l'allié : pas de carte aux voies grisées (l'auteur la trouvait « pas normale » à ce stade),
      // un message qui dit quoi faire, et la carte viendra une fois le port et le comptoir bâtis (une fois par session)
      const why = endgameWhy(w, this.sim.age);
      if (why) { this.pathShown = false; if (!this.pathTold) { this.pathTold = true; this.ui.toast(pirateTale() ? tr('⚔️ Dernière étape vers l’âge suivant : la guerre contre les Écumeurs. {why}', { why }) : tr('⚖️ Dernière étape vers l’âge suivant : le conflit des deux îles. {why}', { why }), () => this.goAlly(), 'action'); } }
      // (l'île des pirates : pas de carte du dénouement, une seule voie. La guerre commence, sa feuille de route s'ouvre)
      else if (pirateTale()) {
        choosePath(d, 'war'); this.ui.update(); this.saveNow();
        if (quiet) this.ui.toast(tr('⚔️ La guerre contre les Écumeurs commence. Cliquez ici.'), () => this.openDiploChoice(), 'action');
        else { this.popups.taken(); this.diploChoice.showRoad(); }
      }
      else if (quiet) this.ui.toast(tr('⚖️ Le conflit des deux îles attend votre choix : la paix ou la guerre. Cliquez ici.'), () => this.openDiploChoice(), 'action');
      else { this.popups.taken(); this.diploChoice.showPath(); }
    }
    // la voie prise, le chapitre de l'âge est la dernière condition qui manque : la feuille de route, une fois par âge et par
    // session (le passage d'âge n'est jamais bloqué sans qu'on sache quoi faire)
    else if (!this.tutorial.active && d.path && d.conflict === 'open' && conflictAge(this.sim.age) && this.roadDueAge !== this.sim.age && (inSaga(this.sim.age) ? this.othersDone() && chaptersUpTo(this.sim.age).some((a) => !chapterDone(w, a, this.sagaCtx())) : quiet)) {
      this.roadDueAge = this.sim.age;
      // (au Futuriste, plus de passage d'âge : au chargement, un message rappelle le conflit à mener)
      if (!inSaga(this.sim.age)) this.ui.toast(pirateTale() ? tr('⚔️ La guerre contre les Écumeurs attend sa suite. Cliquez ici.') : tr('⚖️ Le conflit des deux îles attend sa suite. Cliquez ici.'), () => this.openDiploChoice(), 'action');
      else if (quiet) this.ui.toast(pirateTale() ? tr('⚔️ Dernière étape vers l’âge suivant : le chapitre de la guerre contre les Écumeurs. Cliquez ici.') : tr('⚖️ Dernière étape vers l’âge suivant : le chapitre du conflit des deux îles. Cliquez ici.'), () => this.openDiploChoice(), 'action');
      else { this.popups.taken(); this.diploChoice.showRoad(); }
    }
  }

  /**
   * L'allié vient d'être choisi (pendant cette session, quelle que soit la carte qui l'a fait choisir) : le chapitre
   * « L'or des voisins » démarre après la bannière. Une partie chargée avec son allié déjà choisi ne le relance pas
   */
  private allySeen: string | null | undefined = undefined;
  /** les pillages des Écumeurs déjà dits dans cette session (-1 : pas encore comptés ; au chargement, on ne rattrape pas) */
  private plunderSeen = -1;
  private watchAlly() {
    const ally = this.world.diplo.ally;
    setModelAlly(ally);
    setTale(this.world);
    if (this.allySeen === undefined) { this.allySeen = ally; return; }
    if (ally === this.allySeen) return;
    this.allySeen = ally;
    if (ally) setTimeout(() => this.tutorial.chapter('arch'), 3200);
  }

  /** La carte du dénouement s'est ouverte d'elle-même dans cette session (voir `pathDue`) */
  private pathShown = false;
  /** l'âge où la feuille de route s'est ouverte d'elle-même, le chapitre étant la dernière condition (une fois par âge) */
  private roadDueAge = -1;
  /** Ce que les chapitres lisent du village : le nombre de bâtiments d'un genre */
  private sagaCtx(): SagaCtx { return { count: (k) => this.sim.counts[k] ?? 0 }; }
  /** le message « installez-vous chez l'allié » a été dit dans cette session */
  private pathTold = false;
  /** La carte « Lancer l'assaut » s'est ouverte d'elle-même dans cette session */
  private battleShown = false;
  /**
   * Le premier passage au calme de la diplomatie, après le chargement : ce qui attendait déjà dans la sauvegarde (les éclaireurs
   * revenus, une sortie rivale, le dénouement) se dit par un message, pas par une grande carte (`stepDiplo`)
   */
  private diploLoad = true;
  /** Même chose pour la carte du grand choix (`stepCrossroads`) */
  private crossLoad = true;

  /**
   * Les conditions du passage à l'âge suivant sont toutes remplies, sauf peut-être le conflit des deux îles. Au bac à sable, il
   * n'y en a pas : toujours vrai, pour que la carte paix ou guerre et la feuille de route s'ouvrent d'elles-mêmes comme ailleurs
   */
  private othersDone() {
    if (this.world.sandbox) return true;
    const ap = this.sim.ageProgress();
    return !!ap && ap.items.some((i) => isChapterLabel(i.label)) && ap.items.every((i) => isChapterLabel(i.label) || i.have >= i.need);
  }

  /**
   * La carte du conflit dans l'onglet « Grands choix » (archipel et allié) : à régler (bouton qui ouvre la carte paix ou
   * guerre, ou mène à la bataille), en attente (ce qui manque), ou réglé (comment)
   */
  conflictWay(): ConflictWay | null {
    const w = this.world, d = w.diplo;
    if (!archipelagoOn(w) || !d.ally) return null;
    if (d.conflict !== 'open') {
      const how = d.conflict === 'peace' ? tr('La paix est signée entre les deux îles.') : d.conflict === 'won' ? (pirateTale() ? tr('Le repaire est tombé : le butin est revenu aux Septi.') : tr('La guerre est gagnée : le rival paie son tribut.')) : tr('Les deux îles ont fait la paix entre elles.');
      return { ally: d.ally, badge: 'taken', note: how };
    }
    if (d.path === 'war' && d.battle !== 'none') return { ally: d.ally, badge: 'free', button: nextBattle(d, w.exp.clock, this.sim.age) ? tr('À la bataille') : tr('Voir la suite') };
    const why = endgameWhy(w, this.sim.age);
    if (why) return { ally: d.ally, badge: 'wait', note: why };
    return { ally: d.ally, badge: 'free', button: d.path ? tr('Voir la suite') : pirateTale() ? tr('Aller chercher les Écumeurs') : tr('Choisir la paix ou la guerre') };
  }

  // ---------- La paix : la cinématique ----------

  /** la cinématique de la paix se joue */
  private peaceCine = false;
  /**
   * La cinématique de la paix, une fois l'ambassade réussie (`diplo.cine`) : la vue s'élève au-dessus du bras de mer où les
   * deux flottes se saluent (« La paix des deux îles »), passe sur l'île rivale (son comptoir s'ouvre à nos marchands), sur
   * l'île alliée, puis revient au village, où la fête des trois peuples éclate (feux d'artifice) et où le monument de la
   * concorde attend d'être bâti. Elle ne se joue qu'une fois (`cine` retombe dès qu'elle commence)
   */
  private playPeace() {
    const w = this.world, d = w.diplo, lay = w.isles;
    d.cine = false;
    if (!lay || !d.ally) return;
    this.peaceCine = true;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    const ally = isleOf(w, d.ally)!, rival = isleOf(w, rivalOf(d.ally))!, back = this.cam.view();
    const home = this.villageCenter() ?? [back.x, back.z];
    const steps: [number, () => void][] = [
      [0, () => { this.cam.goTo((ally.village.x + rival.village.x) / 2, (ally.village.z + rival.village.z) / 2, 120); this.ui.banner(tr('La trêve des deux îles'), tr('Les deux chefs ont signé une trêve, les flottes se saluent')); }],
      [5200, () => { this.cam.goTo(rival.village.x, rival.village.z, 70); this.ui.banner(cap(isleName(rivalOf(d.ally!))), tr('Son comptoir s’ouvre à nos marchands')); }],
      [10200, () => { this.cam.goTo(ally.village.x, ally.village.z, 70); this.ui.banner(cap(isleName(d.ally!)), tr('Notre allié fête la trêve')); }],
      [15200, () => { this.cam.goTo(home[0], home[1], VILLAGE_DIST); }],
      [17600, () => { this.festAt(home[0], home[1]); this.festAt(home[0], home[1]); this.ui.banner(tr('La fête des trois peuples'), tr('Un monument de la concorde à bâtir')); }],
      [19000, () => { this.peaceCine = false; this.saveNow(); this.ui.update(); }],
    ];
    for (const [t, f] of steps) setTimeout(f, t);
  }

  // ---------- La guerre : la bataille sur l'île rivale ----------

  /**
   * La bataille de l'archipel (voir `sim/rivalBattle.ts`) : nos troupes débarquées sur la plage rivale, les objectifs dans
   * l'ordre (plage, remparts, port, palais). La vue va sur la plage, la barre de bataille prend la main (choisir, envoyer) ;
   * sans ordre, les troupes tiennent leur place et se défendent. Rien n'est sauvegardé pendant : une partie rechargée la
   * recommence. On ne change pas d'âge pendant (`allyBattle`)
   */
  startRivalBattle() {
    const w = this.world, d = w.diplo, kind = nextBattle(d, w.exp.clock, this.sim.age);
    // (la défense du camp n'attend pas : une sortie vient quand elle vient ; les autres batailles, le délai d'une défaite)
    if (this.rivalBattle || this.navalBattle || !kind || (kind !== 'defend' && !battleReady(d, w.exp.clock)) || !d.ally) return false;
    // (chantier B : la mer d'abord, le bras de mer avant le débarquement, le blocus avant le port)
    const sea = seaBefore(d, kind);
    if (sea) return this.startNaval(sea);
    if (this.mode !== 'surface') { this.ui.toast(tr('Revenez au village pour mener la bataille.')); return false; }
    // (la bataille des deux îles, chantier D : d'abord la carte du plan, puis la mer, puis la terre)
    if (kind === 'assault') { this.diploChoice.showEpicPlan(this.epicInfo()); return true; }
    let b: RivalBattle;
    try { b = this.campaignBattle(kind, corpsTroops(d, Math.max(1, this.sim.age), campPerks(this.frontPerks()).bonus)); } catch { return false; }
    return this.enterBattle(b, kind);
  }

  /** Ce que la carte du plan et celle des remparts montrent : nos navires, l'héliport, la batterie */
  private epicInfo() { const p = this.frontPerks(); return { ships: afloat(this.world.fleet), air: !!p.heliport, battery: !!p.battery }; }

  /** Le plan de la bataille des deux îles est choisi : la mer d'abord (sans flotte, elle est perdue d'office) */
  private epicPlan(s: Scheme) {
    this.epicScheme = s;
    this.epicSea = null;
    if (afloat(this.world.fleet) >= MIN_FLEET && this.startNaval('isles')) return;
    this.epicSea = 'lost';
    this.ui.toast(tr('⚓ Sans flotte, la mer est à eux : leurs batteries côtières tireront sur nos troupes.'), undefined, 'danger');
    this.launchEpic();
  }

  /** La terre : le passage, les remparts, le palais, avec le plan et l'issue de la mer */
  private launchEpic() {
    const w = this.world, d = w.diplo;
    if (this.rivalBattle || this.navalBattle || !d.ally || d.conflict !== 'open') return;
    let b: RivalBattle;
    try { b = this.campaignBattle('epic', corpsTroops(d, Math.max(1, this.sim.age), campPerks(this.frontPerks()).bonus)); } catch { return; }
    this.enterBattle(b, 'epic');
  }

  /** Entre dans une bataille de l'île rivale : la vue sur le terrain, la barre de bataille */
  private enterBattle(b: RivalBattle, kind: BattleKind) {
    const w = this.world, d = w.diplo;
    this.leaveIsle(true);
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.tools.setTool('none');
    this.rivalBattle = b;
    this.allyBattle = true;
    this.retrySaid = false;
    const { ox, oz } = b.map, layer = new BattleLayer(b.sim, (x, z) => w.hAt(x + ox, z + oz));
    layer.group.position.set(ox, 0, oz);
    layer.people = b.people;
    layer.allyPeople = d.ally;
    layer.age = this.sim.age;
    this.victoryT = 0;
    this.rivalLayer = layer;
    this.scene.add(layer.group);
    // (la vue sur la plage ; depuis le camp, entre le camp et l'objectif)
    const v = new THREE.Vector3(), [px, pz] = b.goalAt.plage, [qx, qz] = b.goalAt[b.current ?? 'plage'], far = kind !== 'landing' && kind !== 'defend';
    const [bx, bz] = far ? [(px + qx) / 2, (pz + qz) / 2] : [px, pz];
    this.command.setTheater({
      kind: 'rival', sim: b.sim, layer,
      pick: (x, y) => { const p = this.terrain.pick(this.cam.ray(x, y, canvas.clientWidth, canvas.clientHeight)); return p ? [p.x - ox, p.z - oz] : null; },
      screen: (x, z) => this.toScreen(v.set(x + ox, w.hAt(x + ox, z + oz) + 0.3, z + oz)),
      // (les flèches vers les ennemis hors de vue, `CommandUI.foeFrame`)
      screenRaw: (x, z) => this.toScreenRaw(v.set(x + ox, w.hAt(x + ox, z + oz) + 0.3, z + oz)),
      focus: (x, z, dist) => this.cam.goTo(x + ox, z + oz, dist === undefined ? this.cam.dist : Math.max(this.cam.dist, dist)),
      status: () => this.rivalStatus(),
      leave: () => this.endRivalBattle('lost', true),
    });
    this.cam.handler = this.command;
    this.cam.goTo(bx + ox, bz + oz, 26);
    this.cam.tiltTo(0.8);
    const title = kind === 'landing' ? tr('Le débarquement') : kind === 'port' ? tr('Le port de {isle}', { isle: isleName(b.people) }) : kind === 'tour' ? tr('La tour du rempart')
      : kind === 'defend' ? tr('Le camp est attaqué !') : kind === 'assault' ? tr('L’assaut de {isle}', { isle: isleName(b.people) })
        : kind === 'epic' ? (pirateTale() ? tr('La bataille du repaire') : tr('La bataille des deux îles')) : tr('La bataille de {isle}', { isle: isleName(b.people) });
    this.ui.banner(title, kind === 'defend' ? tr('Tenez le camp de la plage') : kind === 'epic' ? this.epicLine(b) : tr('Objectif : {goal}', { goal: goalName(b.current!) }));
    // (l'appui aérien : ses avions partent de la tête de pont)
    if (kind === 'epic' && this.rivalLayer) {
      const { ox, oz } = b.map;
      this.airStrike = new AirStrike((x, z) => w.hAt(x + ox, z + oz), this.rivalLayer.fx, b.goalAt.camp);
      this.rivalLayer.group.add(this.airStrike.group);
    }
    return true;
  }

  /** Le sous-titre de la bataille des deux îles : le plan, et ce qu'a donné la mer */
  private epicLine(b: RivalBattle) {
    const plan = b.scheme === 'siege' ? tr('Le siège') : b.scheme === 'raid' ? tr('Le coup de main, de nuit') : tr('Débarquer en force');
    return b.seaLost ? tr('{plan} · leurs batteries côtières tirent', { plan }) : tr('{plan} · la mer est à nous', { plan });
  }

  /** Une bataille de la campagne de l'île rivale (`sim/campaign.ts`), avec ces troupes */
  private campaignBattle(kind: BattleKind, troops: TroopKind[]) {
    const w = this.world, d = w.diplo, p = this.frontPerks();
    // (la base arrière : la caserne alliée envoie des renforts ; la tête de pont : le fort, la tour de guet, la forge du front)
    const boons = p.allies ? { ...d.boons, allies: d.boons.allies + p.allies } : d.boons;
    const epic = kind === 'epic' ? { scheme: this.epicScheme ?? 'force', sea: this.epicSea ?? 'won', air: !!p.heliport, battery: !!p.battery } : undefined;
    return new RivalBattle(w, rivalOf(d.ally!), Math.max(1, this.sim.age), w.difficulty === 'easy' || w.sandbox, troops, d.intel, boons, { kind, held: d.camp.held, raid: raidLevel(d), front: { fort: p.fort, tower: p.tower, forge: p.forge }, epic });
  }

  /** Ce que la tête de pont et la base arrière apportent à la campagne (`sim/concession.ts`) */
  frontPerks() { return frontPerks(this.world, this.sim.counts); }

  /**
   * La garnison du camp tient seule (« Laisser la garnison tenir », ou une sortie restée trop longtemps sans réponse) : la
   * défense se joue sans nous et sans ordre, avec une partie du corps (`HOLD_SHARE`, les autres sont ailleurs sur l'île et
   * reviennent indemnes) ; l'issue s'applique tout de suite
   */
  private holdCamp() {
    const w = this.world, d = w.diplo;
    if (this.rivalBattle || !raidDue(d, w.exp.clock)) return;
    const cp = campPerks(this.frontPerks());
    const all = corpsTroops(d, Math.max(1, this.sim.age), cp.bonus), sent = all.filter((_, i) => i % 5 < HOLD_SHARE * 5);
    let b: RivalBattle;
    try { b = this.campaignBattle('defend', sent); } catch { return; }
    for (let t = 0; t < BATTLE_LIMIT && !b.outcome; t += 0.5) b.step(0.5);
    const [s0, a0] = corps(d, this.sim.age, cp.bonus), sentA = sent.filter((k) => k === 'archer').length, up = b.survivors();
    const left: [number, number] = [up[0] + (s0 - (sent.length - sentA)), up[1] + (a0 - sentA)];
    const lost = campaignResult(d, 'defend', b.outcome === 'won', left, w.exp.clock, this.time.dayLen, this.sim.age, cp);
    if (b.outcome === 'won') this.ui.toast(pirateTale() ? tr('🛡️ La garnison a tenu le camp de la plage : les Écumeurs sont repoussés.') : tr('🛡️ La garnison a tenu le camp de la plage : la sortie rivale est repoussée.'), () => this.openDiploChoice(), 'notice');
    else this.ui.toast(tr('🔥 Le camp n’a pas tenu : nous perdons {what}. Cliquez ici.', { what: this.frontName(lost) }), () => this.openDiploChoice(), 'action');
    this.ui.update(); this.saveNow();
  }

  /** Le nom de ce qu'on tient (pour les messages) */
  private frontName(f: Front | null) { return f === 'tour' ? tr('la tour du rempart') : f === 'port' ? tr('le port') : tr('la plage'); }

  /** Le bandeau de la bataille : l'objectif en cours, nos troupes debout, les défenseurs de l'objectif */
  private rivalStatus() {
    const b = this.rivalBattle;
    if (!b) return '';
    const g = b.current, n = b.troops().length;
    const line = !g ? (b.kind === 'full' || b.kind === 'assault' ? tr('La ville est prise !') : tr('Objectif atteint !'))
      : g === 'camp' ? tr('Tenez le camp · {n} assaillants', { n: b.defenders(g).length })
        : b.plan.length > 1 ? tr('Objectif {k}/{m} : {goal} · {n} défenseurs', { k: b.goal + 1, m: b.plan.length, goal: goalName(g), n: b.defenders(g).length }) : tr('Objectif : {goal} · {n} défenseurs', { goal: goalName(g), n: b.defenders(g).length });
    return `<div class="twave gold wst" role="status"><span class="twm" aria-hidden="true">⚔️</span><div class="twc"><span class="twh">${line}</span><span class="twf">· ${nplural(n, 'soldat', 'soldats')}</span></div></div>`;
  }

  /**
   * Un pas de la bataille (par pas de 0,25 s de jeu au plus, quatre par image ; sans ordre, nos troupes marchent sur
   * l'objectif, mais les choix tactiques attendent le joueur), ses nouvelles, sa vue ; puis, gagnée, la victoire mise en
   * scène (`victoryT` : la vue sur le palais, le salut de la flotte alliée) avant le retour au village
   */
  private stepRivalBattle(dt: number, gdt: number) {
    const b = this.rivalBattle;
    if (!b) return;
    let left = Math.min(gdt, 1);
    while (left > 1e-6 && !b.outcome && !b.waiting) { const s = Math.min(0.25, left); b.step(s, false, false); left -= s; }
    const [ox, oz] = [b.map.ox, b.map.oz];
    for (const n of b.news.splice(0)) {
      if (n.type === 'goal' && n.next) {
        this.ui.banner(tr('{goal} : pris !', { goal: cap(goalName(n.goal)) }), tr('Objectif suivant : {goal}', { goal: goalName(n.next) }));
        audio.sfxAgeUp();
        // la vue glisse vers l'objectif suivant (elle restait sur la plage pendant qu'on se battait au port, puis aux remparts)
        const [gx, gz] = b.goalAt[n.next];
        this.battleLook(gx + ox, gz + oz, Math.max(this.cam.dist, 22));
      }
      else if (n.type === 'choice') { this.rivalPause(true); this.diploChoice.showTactic(n.step, this.epicInfo()); }
      else if (n.type === 'siege') this.ui.banner(tr('Le siège'), tr('La flotte alliée et notre batterie pilonnent le passage et les remparts'));
      else if (n.type === 'battery') { if (!this.batterySaid) { this.batterySaid = true; this.ui.toast(tr('💥 Leurs batteries côtières tirent sur nos troupes : la mer est à eux.'), undefined, 'danger'); } }
      else if (n.type === 'air') { this.airStrike?.strike(n.x, n.z); if (n.n === 1) { this.ui.banner(tr('Appui aérien !'), tr('Nos avions piquent sur les casemates')); this.airStrike?.hover(b.goalAt.remparts); } }
      else if (n.type === 'pound') this.ui.toast(tr('💥 Notre batterie côtière pilonne les casemates.'));
      else if (n.type === 'armor') this.ui.banner(tr('Le bélier blindé'), tr('Nos blindés foncent sur la porte'));
      else if (n.type === 'casemate') this.ui.toast(n.left ? tr('💥 Une casemate se tait : encore une.') : tr('💥 Les casemates se sont tues.'));
      else if (n.type === 'boat') this.ui.toast(tr('⛵ Une autre barque accoste ({n}/3) : nos soldats sautent dans les vagues.', { n: n.n }));
      else if (n.type === 'allyLands') this.ui.banner(tr('Nos alliés débarquent'), tr('{people} se battent à nos côtés', { people: cap(peopleName(this.world.diplo.ally!)) }));
      else if (n.type === 'counter') {
        this.ui.toast(b.kind === 'port' || b.kind === 'tour' ? tr('⚔️ La ville envoie du renfort à son avant-poste.') : tr('⚔️ Contre-attaque ! Les défenseurs sortent de la ville.'), n.x !== undefined ? () => this.cam.goTo(n.x! + ox, n.z! + oz, Math.max(this.cam.dist, 22)) : undefined);
      }
      else if (n.type === 'tower') this.ui.banner(tr('La tour s’effondre !'), tr('Reste sa garde'));
      else if (n.type === 'raid') {
        this.ui.toast(pirateTale() ? tr('🔥 Les Écumeurs fondent sur le camp ({n}/2).', { n: n.n }) : tr('🔥 La sortie rivale fond sur le camp ({n}/2).', { n: n.n }), n.x !== undefined ? () => this.cam.goTo(n.x! + ox, n.z! + oz, Math.max(this.cam.dist, 22)) : undefined);
        // (la première vague : la vue va la voir arriver, on la cherchait)
        if (n.n === 1 && n.x !== undefined && n.z !== undefined) this.battleLook(n.x + ox, n.z + oz, Math.max(this.cam.dist, 24));
      }
      else if (n.type === 'campHit') this.ui.toast(tr('🔥 Le camp brûle : défendez-le !'));
      else if (n.type === 'wave') this.ui.toast(tr('🛡️ Des renforts rivaux sortent du palais.'));
      else if (n.type === 'relief') { this.ui.banner(tr('Les renforts de notre allié !'), tr('Sa flotte accoste : quinze soldats de plus')); audio.sfxAgeUp(); }
      else if (n.type === 'gate') this.ui.banner(tr('La porte cède !'), tr('En avant, dans la ville'));
      else if (n.type === 'breach') this.ui.toast(tr('🧗 Une brèche s’ouvre dans les remparts, loin de la porte.'));
      else if (n.type === 'bombard') this.ui.toast(tr('💥 La flotte alliée bombarde la porte et ses défenseurs.'));
      else if (n.type === 'cry') this.ui.banner(tr('Le chef rival !'), tr('Son cri de guerre rallie sa garde'));
      else if (n.type === 'surrender') this.ui.toast(tr('🏳️ Le chef est tombé : sa garde dépose les armes.'));
      else if (n.type === 'end') {
        if (n.outcome === 'lost') { this.endRivalBattle('lost'); return; }
        // une bataille de la campagne gagnée (pas l'assaut) : une bannière, puis le retour au village
        if (b.kind !== 'full' && b.kind !== 'assault' && b.kind !== 'epic') {
          this.victoryT = 3.5;
          const won = { landing: [tr('La plage est à nous'), tr('Un camp et une caserne avancée s’y dressent')], port: [tr('Le port est pris'), tr('Notre drapeau flotte sur le quai')], tour: [tr('La tour est à nous'), tr('Les remparts ont perdu leurs archers')], defend: [tr('Le camp tient'), pirateTale() ? tr('Les Écumeurs sont repoussés') : tr('La sortie rivale est repoussée')] }[b.kind];
          this.ui.banner(won[0], won[1]);
          audio.sfxAgeUp();
          continue;
        }
        // la victoire : la vue sur le palais, les deux drapeaux, le salut de la flotte, puis le retour au village ; la bataille
        // des deux îles, plus grande : nos deux flottes saluent, des feux d'artifice sur notre ville de garnison
        this.victoryT = b.kind === 'epic' ? 11 : 7;
        const [px, pz] = b.goalAt.palais;
        this.cam.goTo(px + ox, pz + oz, 22);
        this.ui.banner(tr('Victoire !'), pirateTale() ? tr('Le repaire se rend, nos drapeaux flottent sur la Grande Épave') : tr('La ville rivale se rend, nos drapeaux flottent sur le palais'));
        audio.sfxAgeUp();
        this.airStrike?.hover(null);
        if (b.kind === 'epic') {
          const [cx, cz] = b.goalAt.camp;
          setTimeout(() => { if (this.rivalBattle !== b) return; this.cam.goTo((px + cx) / 2 + ox, (pz + cz) / 2 + oz, 34); this.ui.banner(pirateTale() ? tr('La bataille du repaire est gagnée') : tr('La bataille des deux îles est gagnée'), tr('Nos flottes saluent, la ville de garnison fête la victoire')); this.festAt(cx + ox, cz + oz); }, 5200);
          setTimeout(() => { if (this.rivalBattle === b) this.festAt(cx + ox, cz + oz); }, 7600);
        }
      }
    }
    if (this.victoryT > 0) {
      this.victoryT -= dt;
      // le salut de la flotte alliée : des tirs vers le ciel au-dessus du palais (la ville prise)
      if (b.current === null && (b.kind === 'full' || b.kind === 'assault' || b.kind === 'epic') && Math.random() < dt * (b.kind === 'epic' ? 6 : 3)) {
        // (l'épique : notre flotte salue aussi, depuis la tête de pont)
        const [fx, fz] = b.kind === 'epic' && Math.random() < 0.5 ? b.goalAt.camp : b.fleet, [px, pz] = b.goalAt.palais;
        b.sim.events.push({ type: 'shot', x0: fx, z0: fz, y0: 1.2, x1: px + (Math.random() - 0.5) * 6, z1: pz + (Math.random() - 0.5) * 6, source: -1, target: -1, fire: true });
      }
      if (this.victoryT <= 0) { if (this.rivalLayer) this.rivalLayer.update(dt, this.cam.camera, []); this.endRivalBattle('won'); return; }
    }
    this.findStragglers(b, dt);
    if (this.rivalLayer) { this.rivalLayer.age = this.sim.age; this.rivalLayer.update(dt, this.cam.camera, b.sim.events.splice(0)); }
    this.airStrike?.update(this.time.paused ? 0 : dt);
  }
  /**
   * La vue part d'elle-même vers un événement de la bataille, sauf si le joueur vient de cliquer ou de glisser (moins de
   * `HANDS_MS`) : sa vue ne bouge pas sous ses mains, un ordre donné sur ce qu'il voyait ne tombe plus ailleurs (retour du
   * 13 déc. 2026). Le message de l'événement reste cliquable pour y aller
   */
  private battleLook(x: number, z: number, dist: number) {
    if (performance.now() - this.cam.lastDown < HANDS_MS) return;
    this.cam.goTo(x, z, dist);
  }
  /** le tir des batteries côtières a été dit (une fois par bataille) */
  private batterySaid = false;
  /**
   * Les derniers défenseurs qu'on ne trouve pas (retour de l'auteur, 24 nov. 2026 : dans les combats du nouveau monde, on avait
   * du mal à les trouver) : quand il n'en reste que trois au plus et que leur nombre ne bouge plus depuis `STRAGGLER_T` s
   * (réelles, le jeu en marche), la vue va sur le plus proche de nos troupes, une fois par nombre, et un message le dit
   */
  private straggle = { goal: '', n: -1, t: 0, shown: -1 };
  private findStragglers(b: RivalBattle, dt: number) {
    if (b.outcome || b.waiting || this.time.paused) return;
    const g = b.current ?? '', n = g ? b.defenders(b.current!).length : 0, s = this.straggle;
    if (g !== s.goal || n !== s.n) { s.goal = g; s.n = n; s.t = 0; return; }
    if (n === 0 || n > 3 || s.shown === n) return;
    s.t += dt;
    if (s.t < STRAGGLER_T) return;
    const u = b.straggler();
    if (!u) return;
    s.shown = n;
    const [ox, oz] = [b.map.ox, b.map.oz];
    this.battleLook(u.x + ox, u.z + oz, Math.max(this.cam.dist, 20));
    this.ui.toast(n === 1 ? tr('🎯 Le dernier défenseur est là.') : tr('🎯 Les {n} derniers défenseurs sont là.', { n }), () => this.cam.goTo(u.x + ox, u.z + oz, Math.max(this.cam.dist, 20)));
  }
  /** la victoire de la bataille, mise en scène (s réelles restantes) */
  private victoryT = 0;
  /** le jeu suspendu pendant un choix tactique (on retrouve l'état d'avant) */
  private rivalWas: boolean | null = null;
  private rivalPause(on: boolean) {
    if (on) { if (this.rivalWas === null) this.rivalWas = this.time.paused; this.time.paused = true; }
    else if (this.rivalWas !== null) { this.time.paused = this.rivalWas; this.rivalWas = null; }
  }
  /** Le choix tactique du joueur : la bataille reprend */
  private rivalTactic(c: string) {
    const b = this.rivalBattle;
    if (!b || !b.choose(c as never)) return;
    this.rivalPause(false);
    this.ui.update();
  }

  // ---------- La flotte et la bataille navale (chantier B du nouveau monde) ----------

  /** Les chantiers navals du village */
  private yards() { return this.sim.counts.shipyard ?? 0; }
  /** Les ports du village (chacun abrite trois navires de guerre) */
  private ports() { return this.sim.counts.harbor ?? 0; }

  /** Le nom de nos navires de guerre, à l'âge du village (ils se modernisent d'eux-mêmes) */
  shipName(age = this.sim.age) { return tr(shipLabel(age, currentCiv() === 'polynesiens')); }

  /** Arme un navire de guerre au chantier naval (le bouton de sa fiche) ; renvoie ce qui l'empêche, ou null */
  armShip(): string | null {
    const w = this.world;
    const why = armWhy(w, this.sim.age, this.yards(), this.ports());
    if (why || !armShip(w, this.sim.age, this.yards(), this.ports(), w.exp.clock, this.time.dayLen)) return why ?? '';
    this.audio.sfxClick();
    this.ui.toast(tr('⚒️ Le chantier naval arme un navire ({name}) : il sera prêt dans une demi-journée.', { name: this.shipName() }), undefined, 'notice');
    this.ui.update(); this.saveNow();
    return null;
  }

  /**
   * Le temps qui passe pour les routes de la mer (`sim/seaRoutes.ts`) : les cargos font leur voyage, leur cargaison entre
   * dans les stocks à leur retour au quai. Un message le dit, au plus toutes les 20 secondes (les cargaisons arrivées entre
   * deux messages s'additionnent)
   */
  private stepRoutes(gdt: number) {
    const w = this.world;
    if (!w.routes.length && !w.lit.length) return;
    for (const d of stepRoutes(w, gdt, this.sim.age, ecoPace(this.time.speed))) {
      const n = (this.cargoNews ??= { cargo: {}, from: new Set(), port: d.port });
      for (const [r, k] of Object.entries(d.cargo) as [keyof Cargo, number][]) n.cargo[r] = (n.cargo[r] ?? 0) + k;
      n.from.add(d.dest); n.port = d.port;
    }
    const now = performance.now();
    if (this.cargoNews && now - this.cargoSaidAt > 20000) {
      const n = this.cargoNews, port = n.port, what = cargoText(n.cargo);
      this.cargoNews = null; this.cargoSaidAt = now;
      if (!what) return;
      const msg = n.from.size === 1 ? tr('⚓ Le cargo rentre de {isle} : {what}.', { isle: destName([...n.from][0]), what }) : tr('⚓ Les cargos rentrent de leurs routes : {what}.', { what });
      this.ui.toast(msg, () => this.goPort(port), 'notice');
      this.ui.update();
    }
  }

  /** La vue va au port et ouvre sa fiche (le message d'un cargo rentré) */
  private goPort(id: number) {
    const b = this.world.buildings.get(id);
    if (!b) return;
    if (this.mode !== 'surface' || this.isleCmd) { this.ensureSurface(() => this.goPort(id)); return; }
    this.cam.goTo(midX(b), midZ(b), Math.max(this.cam.dist, 14));
    this.tools.select(id);
  }

  /** Ouvre (ou change) la route de commerce d'un port vers une île (le bouton de sa fiche) ; renvoie ce qui l'empêche, ou null */
  openRoute(port: number, dest: RouteDest): string | null {
    const w = this.world, b = w.buildings.get(port);
    if (!b) return '';
    const before = w.routes.find((r) => r.port === port && r.leg === 'back') ? 1 : 0;
    const why = openRoute(w, b, dest, this.sim.age, ecoPace(this.time.speed));
    if (why !== null) return why;
    this.audio.sfxClick();
    this.ui.toast(before ? tr('⚓ Route ouverte vers {isle}. Le cargo qui rentrait a livré sa cargaison.', { isle: destName(dest) }) : tr('⚓ Route ouverte vers {isle} : le cargo charge au quai et part.', { isle: destName(dest) }), () => this.followCargo(port), 'notice');
    this.ui.update(); this.saveNow();
    return null;
  }

  /** Ferme la route d'un port : un cargo qui rentrait chargé livre aussitôt (rien ne se perd) */
  closeRoute(port: number) {
    const c = closeRoute(this.world, port, this.sim.age, ecoPace(this.time.speed)), what = c ? cargoText(c) : '';
    this.audio.sfxClick();
    this.ui.toast(what ? tr('⚓ Route fermée. Le cargo rentre et livre sa cargaison : {what}.', { what }) : tr('⚓ Route fermée : le cargo reste au quai.'), undefined, 'notice');
    this.ui.update(); this.saveNow();
  }

  /** Éclaire (ou change) la route d'un phare (le bouton de sa fiche) ; renvoie ce qui l'empêche, ou null */
  lightRoute(tower: number, dest: RouteDest): string | null {
    const w = this.world, b = w.buildings.get(tower);
    if (!b) return '';
    const why = lightRoute(w, b, dest, this.sim.age);
    if (why !== null) return why;
    this.audio.sfxClick();
    this.ui.toast(tr('🗼 Le phare éclaire la route de {isle}. On voit son feu et ses bouées la nuit.', { isle: destName(dest) }), undefined, 'notice');
    this.ui.update(); this.saveNow();
    return null;
  }

  /** Éteint la route d'un phare */
  unlightRoute(tower: number) { unlightRoute(this.world, tower); this.audio.sfxClick(); this.ui.update(); this.saveNow(); }

  /** La vue suit le cargo d'un port */
  followCargo(port: number) {
    if (this.mode !== 'surface' || this.isleCmd) { this.ensureSurface(() => this.followCargo(port)); return; }
    const p = this.routeView.shipAt(port);
    if (!p) return;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.cargoCam = port;
    this.cam.follow(p[0], p[1], 16);
  }

  /** Le temps qui passe pour la flotte : les navires prêts mettent à l'eau, les coques se réparent au chantier */
  private stepFleet(gdt: number) {
    const w = this.world, f = w.fleet;
    if (!f.hulls.length && !f.arming.length) return;
    // (pendant la bataille navale, nos navires sont en mer : pas de réparation)
    if (this.navalBattle) return;
    const n = stepFleet(f, w.exp.clock, gdt, this.time.dayLen, this.yards());
    if (n) {
      const home = afloat(f) <= fleetCap(this.ports());
      this.ui.toast(home ? tr('⚓ Un navire de guerre est prêt ({name}) : il rejoint le port.', { name: this.shipName() }) : tr('⚓ Un navire de guerre est prêt ({name}) : il mouille devant le chantier naval.', { name: this.shipName() }), () => this.goFleet(), 'notice');
      this.ui.update(); this.saveNow();
    }
  }

  /** Mène au chantier naval (sa fiche : armer des navires) ; sans chantier, le chantier en main */
  goFleet() {
    if (this.mode !== 'surface') { this.ensureSurface(() => this.goFleet(), true); return; }
    const yard = [...this.world.buildings.values()].filter((b) => b.kind === 'shipyard').sort((a, b) => a.id - b.id)[0];
    if (!yard) { this.ui.toast(tr('Il faut un chantier naval pour armer des navires de guerre.')); this.buildForSaga('shipyard'); return; }
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.cam.goTo(midX(yard), midZ(yard), Math.min(Math.max(this.cam.dist, 14), 24));
    this.tools.select(yard.id);
  }

  /**
   * Lance la bataille navale de l'étape (le bras de mer, le blocus, l'escorte du convoi ; sans étape donnée, celle du moment
   * sur la feuille de route) : il faut deux navires au moins, et le délai d'une défaite passé. La vue va sur le bras de mer,
   * la barre de la bataille navale prend la place du village ; la première carte de choix s'ouvre, le jeu en pause
   */
  startNaval(step?: SeaStep | 'isles'): boolean {
    const w = this.world, d = w.diplo;
    if (this.navalBattle || this.rivalBattle || !d.ally || d.conflict !== 'open') return false;
    const now = stepNow(w, this.sim.age, this.sagaCtx());
    const sea: SeaStep | 'isles' | null = step ?? (now && isSeaStep(now.id) ? now.id : null);
    if (!sea) return false;
    // (l'île des pirates : à la place de la bataille de la passe, la conque et les pêcheurs septi, `sim/conch.ts`)
    if (sea === 'strait' && pirateTale()) {
      if (!seaReady(d, w.exp.clock)) { this.ui.toast(tr('Les Septi se refont : la passe pourra se tenter de nouveau bientôt.')); return false; }
      this.diploChoice.showConch(afloat(w.fleet));
      return true;
    }
    if (afloat(w.fleet) < MIN_FLEET) {
      this.ui.toast(tr('⛵ Il faut au moins {m} navires de guerre (nous en avons {n}) : armez-les au chantier naval.', { m: MIN_FLEET, n: afloat(w.fleet) }), () => this.goFleet(), 'action');
      return false;
    }
    if (sea !== 'isles' && !seaReady(d, w.exp.clock)) { this.ui.toast(tr('Notre flotte se refait de sa défaite : la bataille navale pourra reprendre bientôt.')); return false; }
    if (this.mode !== 'surface') { this.ensureSurface(() => this.startNaval(sea), true); return false; }
    const rival = rivalOf(d.ally), kind = sea === 'convoy' ? 'convoy' : sea;
    const frame = navalFrame(w, kind, d.ally, rival);
    if (!frame) return false;
    const b = new NavalBattle(kind, Math.max(2, this.sim.age), w.fleet.hulls, { allies: Math.min(2, Math.floor(d.boons.allies / 4)) + this.frontPerks().ships, foeCut: (d.boons.foes >= 6 ? 1 : 0) + (this.frontPerks().battery ? 1 : 0), gold: w.gold, spare: pirateTale() });
    this.leaveIsle(true);
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.tools.setTool('none');
    this.tools.select(null);
    this.navalBattle = b;
    this.navalStep = sea;
    this.navalEndT = 0;
    this.navalCamT = 0;
    const view = new NavalBattleView(w, b, frame, d.ally, rival, this.sim.age);
    view.fx.onClash = (k) => this.audio.sfxClash(k);
    view.onShot = () => this.audio.sfxClash('shot');
    this.navalView = view;
    this.scene.add(view.group);
    view.update(0, false);
    this.command.setNaval({
      status: () => this.navalStatus(),
      ships: () => b.ours().sort((x, y) => x.slot - y.slot).map((s) => ({ name: this.shipName(), hull: s.sunk ? 0 : s.hp / s.max, state: s.sunk ? 'sunk' : s.role === 'strike' ? 'strike' : s.role === 'lure' ? 'lure' : 'ok' })),
      hint: () => this.navalHint(),
      leave: () => { b.retreat(); this.endNaval(true); },
    });
    this.cam.handler = this.command;
    const [fx, fz] = view.focus();
    this.cam.goTo(fx, fz, 34);
    this.cam.tiltTo(0.8);
    const title = sea === 'strait' ? (pirateTale() ? tr('La bataille de la passe') : tr('La bataille du bras de mer')) : sea === 'blockade' ? (pirateTale() ? tr('Le blocus de la crique') : tr('Le blocus du port')) : sea === 'isles' ? (pirateTale() ? tr('La mer devant le repaire') : tr('La mer des deux îles')) : tr('L’escorte du convoi');
    // (l'île des pirates : les pirogues des Septi vont au camp de la plage, les Écumeurs sortent de la passe pour les prendre)
    if (sea === 'convoy' && pirateTale()) this.ui.banner(tr('Les pirogues des Septi'), tr('Les Écumeurs sortent de la passe'));
    else this.ui.banner(title, sea === 'isles' ? tr('Gagnée, leurs batteries côtières se taisent') : sea === 'convoy' ? tr('Mener le convoi jusqu’à leur port') : sea === 'blockade' ? tr('Fermer la mer au port de {isle}', { isle: isleName(rival) }) : tr('Notre flotte, et {ally} à nos côtés', { ally: peopleName(d.ally) }));
    this.navalChoice();
    return true;
  }

  /** La carte de choix que la bataille navale attend (le jeu en pause jusqu'au choix) */
  private navalChoice() {
    const b = this.navalBattle;
    if (!b || !b.waiting) return;
    this.rivalPause(true);
    this.diploChoice.showNaval(b.waiting, b.kind, b.age, b.options());
  }

  /** Le choix du joueur : la bataille reprend */
  private navalTactic(c: NavalChoice) {
    const b = this.navalBattle;
    if (!b || !b.choose(c)) { this.navalChoice(); return; }
    if (this.diploChoice.visible) this.diploChoice.hide();
    this.rivalPause(false);
    // (la vue suit l'action : elle se recentre à chaque temps)
    this.navalCamT = 0;
    this.ui.update();
  }

  /** Le bandeau de la bataille navale : ce qui se passe, nos navires, les leurs */
  private navalStatus() {
    const b = this.navalBattle;
    if (!b) return '';
    // (la barre du bas ne montre que nos navires : les alliés se comptent à part, sinon « 8 navires » en annonçaient 3)
    const ours = b.alive('ours').length, allies = b.alive('ally').length, foes = b.alive('foe').length;
    const septi = b.escort && pirateTale();
    const line = b.outcome === 'won' ? (septi ? tr('Les pirogues sont arrivées !') : b.escort ? tr('Le convoi est arrivé !') : tr('La mer est à nous !')) : b.outcome === 'lost' ? tr('Notre flotte rentre au port')
      : septi ? tr('Les pirogues : {n} % du chemin · {m} pirogues · {p} pillards', { n: Math.round(b.convoy * 100), m: b.alive('merchant').length, p: foes })
      : b.escort ? tr('Le convoi : {n} % du chemin · {m} marchands · {p} pirates', { n: Math.round(b.convoy * 100), m: b.alive('merchant').length, p: foes })
        : b.phase === 'approach' ? (allies ? tr('L’approche · {n} de nos navires et {a} alliés contre {m}', { n: ours, a: allies, m: foes }) : tr('L’approche · {n} de nos navires contre {m}', { n: ours, m: foes })) : b.phase === 'finish' ? tr('L’ennemi fuit · {m} navires rivaux à flot', { m: foes }) : allies ? tr('Le combat · {n} de nos navires et {a} alliés contre {m}', { n: ours, a: allies, m: foes }) : tr('Le combat · {n} de nos navires contre {m}', { n: ours, m: foes });
    return `<div class="twave gold wst" role="status"><span class="twm" aria-hidden="true">⚓</span><div class="twc"><span class="twh">${line}</span><span class="twf">· ${nplural(b.foesDown(), 'navire ennemi coulé', 'navires ennemis coulés')}</span></div></div>`;
  }

  /** La bulle d'aide de la bataille navale */
  private navalHint() {
    const b = this.navalBattle;
    if (!b) return '';
    if (b.waiting) return tr('La bataille attend votre choix.');
    if (b.escort) return pirateTale() ? tr('Les pirogues avancent, nos navires les couvrent.') : tr('Le convoi avance, nos navires le couvrent.');
    return tr('Nos navires se battent seuls, selon vos choix.');
  }

  /**
   * Un pas de la bataille navale (par pas de 0,25 s de jeu au plus), ses nouvelles (bannières, messages), sa vue ; la vue se
   * recentre sur l'action toutes les huit secondes ; finie, quelques secondes de mise en scène avant le retour
   */
  private stepNaval(dt: number, gdt: number) {
    const b = this.navalBattle, view = this.navalView;
    if (!b || !view) return;
    let left = Math.min(gdt, 1);
    while (left > 1e-6 && !b.outcome && !b.waiting) { const s = Math.min(0.25, left); b.step(s); left -= s; }
    const septi = b.escort && pirateTale();
    for (const n of b.news.splice(0)) {
      if (n.type === 'choice' && n.step > 1) { this.navalChoice(); this.navalCamT = 0; }
      else if (n.type === 'sunk') {
        const s = b.ships.find((x) => x.id === n.id);
        if (n.side === 'ours' && s?.role !== 'strike') this.ui.toast(tr('💥 Un de nos navires coule !'), undefined, 'danger');
        else if (n.side === 'ally') this.ui.toast(tr('💥 Un navire allié coule.'));
        else if (n.side === 'merchant') this.ui.toast(septi ? tr('💥 Une pirogue des Septi coule. Ses vivres sont perdus, mais pas notre or.') : tr('💥 Un navire marchand du convoi coule : sa cargaison est perdue.'), undefined, 'danger');
        else if (n.side === 'foe') this.ui.toast(septi ? tr('⚓ Un navire des Écumeurs coule !') : b.escort ? tr('⚓ Un navire pirate coule !') : tr('⚓ Un navire rival coule !'));
      }
      else if (n.type === 'taken') this.ui.toast(tr('🏴 Un navire rival est pris à l’abordage : il compte double !'));
      else if (n.type === 'strike') { this.ui.banner(b.age <= 2 ? tr('Le brûlot !') : tr('La torpille !'), tr('Un coup décisif dans leur ligne')); this.navalCamT = 0; }
      else if (n.type === 'break') this.ui.banner(septi ? tr('Les Écumeurs rompent !') : b.escort ? tr('Les pirates rompent !') : tr('Leur ligne rompt !'), septi ? tr('Les pirogues poursuivent leur route') : b.escort ? tr('Le convoi poursuit sa route') : tr('Leurs navires tournent la poupe'));
      else if (n.type === 'pay') this.ui.toast(septi ? tr('💰 Le passage est payé : {n} or. Les Écumeurs s’éloignent.', { n: n.gold }) : tr('💰 Le passage est payé : {n} or. Les pirates s’éloignent.', { n: n.gold }));
      else if (n.type === 'arrive') this.ui.toast(septi ? tr('⚓ Les pirogues touchent la plage du camp : {n} sur {m}.', { n: n.n, m: 3 }) : tr('⚓ Le convoi entre au port : {n} navires marchands sur {m}.', { n: n.n, m: 3 }));
      else if (n.type === 'end') {
        this.navalEndT = 4;
        if (n.outcome === 'won') {
          if (septi) this.ui.banner(tr('Les pirogues sont arrivées'), tr('Les vivres et le bois des Septi sont au camp'));
          else if (pirateTale() && b.kind === 'blockade') this.ui.banner(tr('La crique est bloquée'), tr('Plus un navire ne sort de la passe'));
          else if (pirateTale() && b.kind === 'strait') this.ui.banner(tr('La passe est à nous'), tr('Notre flotte et les pirogues des Septi tiennent la mer'));
          else this.ui.banner(b.escort ? tr('Le convoi est arrivé') : b.kind === 'blockade' ? tr('Le port est bloqué') : tr('La mer est à nous'), b.escort ? tr('Les marchands sont à quai') : tr('Notre flotte tient le bras de mer'));
          this.audio.sfxAgeUp();
        }
        else this.ui.banner(tr('Défaite en mer'), tr('Notre flotte rentre au port'));
      }
    }
    // la vue suit l'action, sauf sous les mains du joueur (`battleLook`) : elle revient alors au temps d'après
    this.navalCamT -= dt;
    if (this.navalCamT <= 0 && !b.waiting) { this.navalCamT = 8; const [fx, fz] = view.focus(); this.battleLook(fx, fz, Math.max(26, Math.min(this.cam.dist, 46))); }
    view.update(dt, !b.waiting && gdt > 0);
    if (this.navalEndT > 0) { this.navalEndT -= dt; if (this.navalEndT <= 0) this.endNaval(); }
  }

  /**
   * La fin de la bataille navale : nos navires rentrent (les coulés sont perdus, les touchés se réparent au chantier) ; l'or
   * payé, perdu ou gagné ; gagnée, l'étape est faite (la suite : le débarquement, le port, les émissaires) ; perdue, elle se
   * rejoue dans un jour
   */
  private endNaval(retreat = false) {
    const b = this.navalBattle, view = this.navalView, w = this.world, d = w.diplo;
    if (!b) return;
    if (!b.outcome) b.retreat();
    fleetBack(w.fleet, b.hullsBack());
    w.gold = Math.max(0, w.gold - b.goldPaid - b.goldLost) + b.goldWon;
    const won = b.outcome === 'won', step = this.navalStep;
    // (la mer de la bataille des deux îles : rien à noter, la terre suit ; la retraite l'abandonne)
    const epic = step === 'isles';
    if (epic) this.epicSea = won ? 'won' : 'lost';
    else if (won) seaWon(d, step); else seaLost(d, w.exp.clock, this.time.dayLen, SEA_RETRY_DAYS);
    this.navalBattle = null;
    this.navalView = null;
    this.navalEndT = 0;
    this.rivalPause(false);
    if (this.diploChoice.visible) this.diploChoice.hide();
    if (view) { this.scene.remove(view.group); view.dispose(); }
    this.command.setNaval(null);
    if (this.mode === 'surface') this.cam.handler = this.tools;
    const lost = b.oursLost();
    if (epic) {
      if (lost) setTimeout(() => this.ui.toast(lost > 1 ? tr('⚓ {n} de nos navires sont perdus. Le chantier naval peut en armer d’autres.', { n: lost }) : tr('⚓ Un de nos navires est perdu. Le chantier naval peut en armer un autre.'), undefined, 'notice'), 1800);
      if (retreat) { this.epicScheme = null; this.ui.banner(tr('Retraite'), pirateTale() ? tr('La bataille du repaire attendra') : tr('La bataille des deux îles attendra')); this.goHome(); this.ui.update(); this.saveNow(); return; }
      // la terre, tout de suite : la mer gagnée fait taire les batteries ; perdue, elles tirent, la bataille continue
      this.ui.banner(won ? tr('La mer est à nous') : tr('Leur flotte tient la mer'), won ? tr('Leurs batteries côtières se taisent. À terre !') : tr('Leurs batteries côtières tireront. À terre quand même !'));
      this.ui.update(); this.saveNow();
      setTimeout(() => this.launchEpic(), 2600);
      return;
    }
    if (retreat) this.ui.banner(tr('Retraite'), tr('Notre flotte rentre au port : nouvel essai dans un jour'));
    else if (!won) this.ui.toast(tr('⚓ Défaite en mer : notre flotte se refait, nouvel essai dans un jour.'), () => this.openDiploChoice(), 'action');
    if (lost) setTimeout(() => this.ui.toast(lost > 1 ? tr('⚓ {n} de nos navires sont perdus. Le chantier naval peut en armer d’autres.', { n: lost }) : tr('⚓ Un de nos navires est perdu. Le chantier naval peut en armer un autre.'), () => this.goFleet(), 'notice'), 1800);
    if (b.goldWon) setTimeout(() => this.ui.toast(b.escort && pirateTale() ? tr('💰 Les Septi nous remercient : {n} or pour les pirogues arrivées.', { n: b.goldWon }) : tr('💰 La cargaison du convoi rapporte {n} or.', { n: b.goldWon }), undefined, 'notice'), 3200);
    this.goHome();
    this.ui.update();
    this.saveNow();
    // (gagnée : la suite, le débarquement pour le bras de mer, sinon la feuille de route)
    if (won) setTimeout(() => {
      if (this.rivalBattle || this.navalBattle || this.diploChoice.visible) return;
      if (step === 'strait' && d.battle === 'ready' && !d.camp.held.length) this.diploChoice.showBattle();
      else this.diploChoice.showRoad();
    }, 2600);
  }

  /** La conque de la passe : le choix se joue, un récit, puis la suite (le débarquement) ou le délai d'un échec */
  private playConch(pick: ConchPick) {
    const w = this.world, d = w.diplo;
    if (!d.ally || d.conflict !== 'open' || d.saga.sea.includes('strait') || conchWhy(pick, afloat(w.fleet))) return;
    const r = playConch(pick, Math.random()), [title, line] = conchTale(pick, r.won);
    if (r.won) { seaWon(d, 'strait'); w.gold += r.gold; if (r.allies) addBoon(d, 'allies', r.allies); }
    else seaLost(d, w.exp.clock, this.time.dayLen, SEA_RETRY_DAYS);
    this.ui.banner(title, line);
    this.ui.update();
    this.saveNow();
    // (réussie : le débarquement, comme après la bataille de la passe ; ratée : la feuille de route)
    setTimeout(() => {
      if (this.rivalBattle || this.navalBattle || this.diploChoice.visible) return;
      if (r.won && d.battle === 'ready' && !d.camp.held.length) this.diploChoice.showBattle();
      else this.diploChoice.showRoad();
    }, 2600);
  }

  /**
   * La fin de la bataille : gagnée, le conflit est réglé (butin, puis tribut) ; perdue (ou retraite), les troupes rembarquent
   * et la bataille se rejoue dans `RETRY_DAYS` jours. La vue revient au village
   */
  private endRivalBattle(outcome: 'won' | 'lost', retreat = false) {
    const b = this.rivalBattle, w = this.world;
    if (!b) return;
    // la campagne : ce qu'on tient, ce qui reste du corps, la sortie suivante (la défense perdue : ce qui est reperdu)
    const kind = b.kind, lostFront = kind === 'full' ? null : campaignResult(w.diplo, kind, outcome === 'won', b.survivors(), w.exp.clock, this.time.dayLen, this.sim.age, campPerks(this.frontPerks()));
    this.rivalBattle = null;
    this.allyBattle = false;
    this.victoryT = 0;
    this.rivalPause(false);
    if (this.diploChoice.visible) this.diploChoice.hide();
    this.command.setTheater(null);
    if (this.mode === 'surface') this.cam.handler = this.tools;
    canvas.style.cursor = '';
    if (this.rivalLayer) { this.scene.remove(this.rivalLayer.group); this.rivalLayer.dispose(); this.rivalLayer = null; }
    if (this.airStrike) { this.airStrike.dispose(); this.airStrike = null; }
    this.batterySaid = false;
    if (kind === 'epic') { this.epicScheme = null; this.epicSea = null; }
    if (outcome === 'won' && kind !== 'full' && kind !== 'assault' && kind !== 'epic') {
      // (la suite : la feuille de route, une fois revenu au village)
      setTimeout(() => { if (!this.rivalBattle && !this.diploChoice.visible) this.diploChoice.showRoad(); }, 2600);
    } else if (kind === 'defend') {
      this.ui.banner(retreat ? tr('Retraite') : tr('Le camp est tombé'), tr('Nous perdons {what}', { what: this.frontName(lostFront) }));
    } else if (outcome === 'won' && claimVictory(w, w.exp.clock)) {
      if (pirateTale()) this.ui.banner(tr('Le repaire est tombé'), tr('Le butin revient aux Septi : {gold} or pour nous', { gold: WAR_SPOILS.loot }));
      else this.ui.banner(tr('La guerre est gagnée'), tr('Le rival se rend : {gold} or de butin', { gold: WAR_SPOILS.loot }));
      audio.sfxAgeUp();
      const c = this.villageCenter();
      if (c) this.festAt(c[0], c[1]);
      // la dernière carte : « La paix des vainqueurs » (reconstruire leur ville, ou le tribut)
      this.victorsShown = true;
      setTimeout(() => { if (!w.diplo.victors) { this.popups.taken(); this.diploChoice.showVictors(); } }, 3200);
    } else {
      loseAllyBattle(w.diplo, w.exp.clock, this.time.dayLen);
      this.ui.banner(retreat ? tr('Retraite') : tr('Défaite'), tr('Nos troupes rembarquent : nouvel essai dans {n} jours', { n: RETRY_DAYS }));
    }
    this.goHome();
    this.ui.update();
    this.saveNow();
  }

  /** La voie du dénouement : la paix ouvre l'ambassade (puis la cinématique), la guerre l'expédition militaire (puis la bataille) */
  private choosePath(p: 'peace' | 'war') {
    if (!choosePath(this.world.diplo, p)) return;
    // la feuille de route de la voie prise : ce qui la prépare, ce qui la déclenche (on était « perdu » après le choix)
    this.ui.update(); this.saveNow();
    this.diploChoice.showRoad();
  }

  /** La feuille de route de la voie prise (voir `sim/diploRoad.ts`), null sans voie ou le conflit réglé */
  road() { const f = this.world.fleet; return roadView(this.world, { running: (id) => this.expeditions.active.some((e) => e.m.id === id), dayLen: this.time.dayLen, age: this.sim.age, count: (k) => this.sim.counts[k] ?? 0, fleet: { afloat: afloat(f), arming: f.arming.length }, corpsBonus: campPerks(this.frontPerks()).bonus }); }

  /**
   * Une étape de construction de la feuille de route (la paix : le second comptoir, l'ambassade) : le bâtiment en main, et la
   * vue chez l'allié pour le comptoir (il ne se pose que là)
   */
  private buildForSaga(k: KindId) {
    if (this.mode !== 'surface') { this.ensureSurface(() => this.buildForSaga(k), true); return; }
    if (k === 'tradepost') this.goAlly();
    // (un bâtiment des zones : la vue va sur sa zone, la tête de pont ou la concession)
    else if (isZoneKind(k)) this.goZone(FRONT_KINDS.includes(k) ? 'front' : 'ally');
    // (comme un clic sur sa vignette : verrouillé, un message dit pourquoi et où aller)
    this.ui.pickBuild(k);
    this.ui.update();
  }

  /**
   * La paix signée, au bout du chapitre du Moderne (provisoire : les Jeux des îles, chantier D) : le conflit est réglé, la
   * fête des trois peuples éclate au village
   */
  private signPeace() {
    if (!signPeace(this.world, this.sagaCtx())) return;
    this.ui.banner(tr('La paix des îles'), tr('Les deux chefs ont signé la paix chez nous'));
    audio.sfxAgeUp();
    const c = this.villageCenter();
    if (c) { this.festAt(c[0], c[1]); this.festAt(c[0], c[1]); }
    this.ui.update(); this.saveNow();
  }

  // ---------- La fin des deux voies (chantier D) : la paix des vainqueurs, les Jeux des îles ----------

  /** La paix des vainqueurs (la dernière carte de la guerre) : reconstruire leur ville, ou le tribut */
  private chooseVictors(v: Victors) {
    const w = this.world, d = w.diplo;
    if (!chooseVictors(d, v) || !d.ally) return;
    const rival = cap(peopleName(rivalOf(d.ally)));
    if (pirateTale()) {
      if (v === 'rebuild') this.ui.banner(tr('Un port des Septi'), tr('Les pirogues des Septi s’amarrent dans la crique'));
      else this.ui.banner(tr('Le butin rendu'), tr('Les Septi retrouvent leurs filets, leurs pirogues et leurs perles'));
    }
    else if (v === 'rebuild') this.ui.banner(tr('Reconstruire leur ville'), tr('{rival} relèvent leurs murs, et nos marchands les aident', { rival }));
    else this.ui.banner(tr('Le tribut'), tr('{rival} paieront deux fois plus, et s’en souviendront', { rival }));
    audio.sfxAgeUp();
    // le monument de la victoire est à bâtir (rayon Vie, monuments) : chez les Mahina, le trilithe (noms de `civ-mahina/vague6.ts`)
    const monument = pirateTale() ? tr('🔔 Pour s’en souvenir : la cloche du repaire à bâtir, dans le rayon des monuments.')
      : currentCiv() === 'polynesiens'
      ? tr('🏛️ Pour s’en souvenir : un trilithe de la victoire à bâtir. Il deviendra un arc de triomphe.')
      : tr('🏛️ Pour s’en souvenir : un obélisque de la victoire à bâtir. Il deviendra un arc de triomphe.');
    setTimeout(() => this.ui.toast(monument, undefined, 'notice'), 4500);
    this.ui.update(); this.saveNow();
  }

  /** Ce que le chantier des Jeux peut prendre (au bac à sable, sans fin) */
  private gamesStock() { const w = this.world; return w.sandbox ? { bricks: 1e9, ore: 1e9, gold: 1e9 } : { bricks: w.brick, ore: w.ore, gold: w.gold }; }
  /** Le site des Jeux est-il bâti ? */
  private gamesBuilt() { return (this.sim.counts[GAMES_SITE] ?? 0) > 0; }
  /** Ce que lit l'accueil des Jeux : les besoins du village (logement, nourriture, bien-être) et ses transports */
  private hostNeeds() {
    const s = this.sim, c = s.counts, ratio = (n: { cap: number; demand: number }) => (n.demand > 0 ? n.cap / n.demand : 1);
    const transport = Math.min(1, ((c.airport ?? 0) * 2 + (c.terminal ?? 0) + (c.station ?? 0) + (c.harbor ?? 0) + (c.merchantPort ?? 0) + (c.heliport ?? 0)) / 4);
    return { housing: ratio(s.housing), food: ratio(s.food), joy: ratio(s.joy), transport };
  }
  /** Ce que comptent les épreuves : nos navires, nos transports, nos soldats */
  private trialCtx() { return { ships: afloat(this.world.fleet), transport: this.hostNeeds().transport, troops: this.war?.army.troops.length ?? 0 }; }

  /** Ce que montre la carte des Jeux des îles (null : rien encore, la candidature n'est pas acceptée) */
  private gamesView(): GamesView | null {
    const w = this.world, d = w.diplo, g = d.games;
    if (!archipelagoOn(w) || d.path !== 'peace' || d.conflict !== 'open' || !g.bid) return null;
    const built = this.gamesBuilt(), stage = gamesStage(g, built), why = gamesDeliverWhy(g, built, this.gamesStock());
    const trial = stage === 'trials' ? TRIALS[g.trials.length] ?? null : null, c = this.trialCtx();
    const chances = { fair: trial ? trialChance(trial, 'fair', c) : 0, bold: trial ? trialChance(trial, 'bold', c) : 0, guest: 0 };
    return {
      stage, site: built, delivered: g.delivered, deliverWhy: why === 'res' ? tr('il manque des briques, du minerai ou de l’or') : null,
      welcome: welcomeScore(g), share: hostShare(g, w.exp.clock, this.time.dayLen), hosting: g.hostAt >= 0, pending: g.pending,
      trial, chances, medals: medals(g), ceremony: g.ceremony, gold: w.gold,
    };
  }

  /** Un geste de la carte des Jeux : bâtir le site, livrer, ouvrir l'accueil, une surprise, une épreuve, la cérémonie, la fin */
  private gamesAct(a: string, id?: string) {
    const w = this.world, d = w.diplo, g = d.games;
    if (a === 'open') { this.diploChoice.showGames(); return; }
    if (a === 'site') { this.buildForSaga(GAMES_SITE); return; }
    if (a === 'deliver') {
      const st = this.gamesStock();
      if (gamesDeliver(g, this.gamesBuilt(), st)) {
        // (au bac à sable, les stocks sont sans fin : rien ne se paie)
        if (!w.sandbox) { w.brick = st.bricks; w.ore = st.ore; w.gold = st.gold; }
        audio.sfxClick();
        this.ui.toast(g.delivered >= 3 ? tr('🏟️ Le chantier des Jeux est livré : le stade est prêt.') : tr('🧱 Une livraison au chantier des Jeux ({n}/3).', { n: g.delivered }), undefined, 'notice');
        this.ui.update(); this.saveNow();
      }
      this.diploChoice.showGames();
      return;
    }
    if (a === 'host') {
      if (!startHost(g, w.exp.clock)) return;
      this.hostSaid = false;
      this.ui.banner(tr('Les Jeux des îles s’ouvrent'), tr('Les visiteurs des trois peuples arrivent par la mer et par les airs'));
      audio.sfxAgeUp();
      const z = allyZone(w);
      if (z) { this.festAt(z.x, z.z); this.goZone('ally'); }
      this.ui.update(); this.saveNow();
      return;
    }
    if (a === 'surprise' && id) {
      const c = settleSurprise(g, id, w.gold);
      if (!c) { this.diploChoice.showGames(); return; }
      w.gold = Math.max(0, w.gold - (c.gold ?? 0));
      this.surpriseShown = null;
      this.ui.toast(c.pts > 0 ? tr('🎪 Bien joué : l’accueil y gagne.') : tr('🎪 L’accueil en souffre un peu.'), undefined, 'notice');
      this.ui.update(); this.saveNow();
      return;
    }
    if (a === 'trial' && id) {
      const t = playTrial(g, id as TrialPick, this.trialCtx(), Math.random());
      if (!t) return;
      const name = t.id === 'regatta' ? tr('La régate') : t.id === 'race' ? tr('La course') : tr('Le tournoi');
      if (t.won) { this.ui.banner(tr('{t} : la médaille d’or !', { t: name }), tr('Nos couleurs au plus haut mât')); audio.sfxAgeUp(); }
      else this.ui.banner(tr('{t} : pas de médaille', { t: name }), id === 'guest' ? tr('L’invité a gagné, et la foule nous applaudit') : tr('Un autre peuple l’emporte'));
      // (la régate : la vue sur le bras de mer ; les autres : sur le stade)
      const z = allyZone(w);
      if (z) this.cam.goTo(z.x, z.z, Math.max(this.cam.dist, 30));
      this.ui.update(); this.saveNow();
      setTimeout(() => { if (!this.diploChoice.visible && !this.ceremony) this.diploChoice.showGames(); }, 2600);
      return;
    }
    if (a === 'ceremony') { this.playCeremony(); return; }
    if (a === 'end' && (id === 'treaty' || id === 'union')) this.endGames(id);
  }

  /** L'accueil des Jeux, au fil du temps : la jauge lit le village, une surprise ouvre sa carte (au calme) */
  private stepGames(gdt: number) {
    const w = this.world, d = w.diplo, g = d.games;
    if (d.path !== 'peace' || d.conflict !== 'open' || g.hostAt < 0) return;
    const s = stepHost(g, w.exp.clock, this.time.dayLen, this.hostNeeds(), gdt);
    // (une surprise : un message qui mène à sa carte ; la carte s'ouvre aussi d'elle-même au calme)
    if (s) { this.saveNow(); this.ui.toast(tr('🎪 Une surprise aux Jeux des îles : votre choix est attendu. Cliquez ici.'), () => this.diploChoice.showGames(), 'action'); }
    // (l'accueil fini : on le dit, et la carte des épreuves s'ouvre)
    if (g.hosted && !g.pending && !this.hostSaid && g.trials.length === 0) {
      this.hostSaid = true;
      this.ui.toast(tr('🎪 L’accueil est fini : {n} sur 100. Place aux épreuves.', { n: welcomeScore(g) }), () => this.diploChoice.showGames(), 'action');
    }
  }

  /**
   * La cérémonie de clôture (environ 30 s) : la vue sur le bras de mer où défilent les navires des trois peuples, les feux
   * d'artifice au-dessus de la concession, les trois drapeaux ; puis la dernière carte, le traité ou l'union
   */
  private playCeremony() {
    const w = this.world, d = w.diplo, g = d.games;
    if (this.ceremony || !d.ally || !ceremonyDone(g)) return;
    const rival = rivalOf(d.ally), frame = seaFrame(w, 'strait', d.ally, rival), z = allyZone(w);
    if (!frame || !z) { this.saveNow(); this.diploChoice.showGames(); return; }
    if (this.mode !== 'surface') { this.ensureSurface(() => this.playCeremony(), true); return; }
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    this.tools.setTool('none');
    const site = [...w.buildings.values()].find((b) => b.kind === GAMES_SITE), at: [number, number] = site ? [midX(site), midZ(site)] : [z.x, z.z];
    const c = new GamesCeremony(w, frame, at, d.ally, rival, this.sim.age);
    this.ceremony = c;
    this.scene.add(c.group);
    this.peaceCine = true;
    const [fx, fz] = c.focus();
    this.cam.goTo(fx, fz, 46);
    this.ui.banner(tr('La cérémonie des Jeux des îles'), tr('Les navires des trois peuples défilent, les nôtres en tête'));
    const steps: [number, () => void][] = [
      [9000, () => { this.ui.banner(tr('Les trois flottes'), tr('{ally}, puis {rival}, pavoisés', { ally: cap(peopleName(d.ally!)), rival: peopleName(rival) })); }],
      [17000, () => { this.cam.goTo(at[0], at[1], 26); this.ui.banner(tr('Les trois drapeaux'), tr('Sur le site des Jeux, côte à côte')); }],
      [20000, () => { this.festAt(at[0], at[1]); this.festAt(z.x, z.z); }],
      [23500, () => { this.festAt(at[0], at[1]); this.ui.banner(tr('Les feux d’artifice'), medals(g) === 1 ? tr('Une médaille pour nos couleurs') : medals(g) ? tr('{n} médailles pour nos couleurs', { n: medals(g) }) : tr('Les trois peuples applaudissent ensemble')); }],
      [26500, () => { this.festAt(z.x, z.z); }],
    ];
    for (const [t, f] of steps) setTimeout(f, t);
    this.saveNow();
  }
  /** La cérémonie, à chaque image (le défilé ; finie, la dernière carte) */
  private stepCeremony(dt: number) {
    const c = this.ceremony;
    if (!c) return;
    c.update(dt);
    if (c.t < 16) { const [fx, fz] = c.focus(); this.cam.goTo(fx, fz, Math.max(36, Math.min(this.cam.dist, 50))); }
    if (!c.done) return;
    this.scene.remove(c.group); c.dispose(); this.ceremony = null; this.peaceCine = false;
    this.popups.taken(); this.diploChoice.showGames();
  }

  /** La dernière carte des Jeux : le traité ou l'union ; le conflit passe à la paix */
  private endGames(e: GamesEnd) {
    const w = this.world, d = w.diplo;
    if (!chooseEnd(d.games, e) || !signPeace(w, this.sagaCtx())) return;
    if (e === 'treaty') this.ui.banner(tr('Le traité des îles'), tr('Le commerce est libre entre les trois peuples'));
    else this.ui.banner(tr('L’union des îles'), tr('Les trois peuples sont désormais frères'));
    audio.sfxAgeUp();
    const c = this.villageCenter();
    if (c) { this.festAt(c[0], c[1]); this.festAt(c[0], c[1]); }
    this.ui.update(); this.saveNow();
  }

  /** La ligne en tête du rayon Vie, à l'âge industriel : le conflit des deux îles, à régler (ou la voie à changer) */
  diploLine() {
    if (!endgameOpen(this.world, this.sim.age)) return null;
    const p = this.world.diplo.path;
    const now = p === 'peace' ? tr('la paix') : p === 'war' ? tr('la guerre') : null;
    // (une bataille ouverte à cet âge : le bouton y mène ; sinon la feuille de route)
    const button = this.world.diplo.battle !== 'none' && nextBattle(this.world.diplo, this.world.exp.clock, this.sim.age) ? tr('À la bataille') : now ? tr('La suite…') : tr('Choisir…');
    if (pirateTale()) return { text: tr('⚔️ La guerre contre les Écumeurs'), button };
    return { text: now ? tr('⚖️ Le conflit des deux îles : {path}', { path: now }) : tr('⚖️ Le conflit des deux îles'), button };
  }
  /**
   * La carte de la diplomatie (condition du panneau des âges, conseil, ligne du rayon Vie) : l'allié d'abord, s'il manque ;
   * la bataille, si elle est prête ; sinon la carte du dénouement, ou ce qui l'empêche encore
   */
  openDiploChoice(change = false) {
    const w = this.world, d = w.diplo;
    if (allyPending(w)) { this.diploChoice.showAlly(); return; }
    // la campagne de l'île rivale : une sortie sur le camp passe avant tout ; les éclaireurs revenus, la carte du débarquement
    if (d.path === 'war' && d.battle !== 'none' && d.conflict === 'open') {
      if (raidDue(d, w.exp.clock)) { this.diploChoice.showRaid(this.frontName(d.camp.held.at(-1) ?? null)); return; }
      if (d.battle === 'ready' && !d.camp.held.length) { this.diploChoice.showBattle(); return; }
    }
    // (la voie prise : sa feuille de route, sauf pour en changer ; la bataille engagée, on n'en change plus)
    if ((!change || d.battle !== 'none') && d.path && this.diploChoice.showRoad()) return;
    // (ce qui manque encore, le port et le comptoir chez l'allié : la carte le dit, ses deux voies grisées)
    const why = endgameWhy(w, this.sim.age);
    // (ce qui manque chez l'allié : un clic sur le message y mène)
    const go = allyPostReadyNow(w) ? undefined : () => this.goAlly();
    if (why && !(d.ally && d.conflict === 'open' && conflictAge(this.sim.age))) { this.ui.toast(why, go, go && 'action'); return; }
    // (l'île des pirates : une seule voie, prise dès que le conflit s'ouvre)
    if (pirateTale()) { if (why) this.ui.toast(why, go, go && 'action'); else this.choosePath('war'); return; }
    this.diploChoice.showPath();
  }

  /** La partie peut-elle encore s'agrandir à l'archipel ? (continent de 192, version 3) */
  canExplore() { return canExpand({ n: N, gen: this.world.gen }); }

  /** Où en sont les deux voies du grand choix (voir `sim/crossroads.ts`) */
  ways() { return { hell: hellWay(this.world, this.war.pve), world: worldWay(this.world, this.canExplore()) }; }

  /**
   * Le grand choix, à chaque image : la cinématique des îles d'un monde qui vient de s'agrandir (tout de suite, même pendant le
   * tutoriel), puis, au calme, la carte du choix : à l'Antiquité, quand toutes les autres conditions du passage au Médiéval
   * sont remplies (le choix en est une) ; dans une ancienne partie déjà plus loin, tout de suite. Elle ne s'ouvre d'elle-même
   * qu'une fois par session : fermée sans choix, elle se rouvre depuis la condition du panneau des âges ou le conseil. Une
   * partie dont une voie est déjà prise (portail ouvert, archipel accepté) ne la voit pas
   */
  private stepCrossroads() {
    const w = this.world;
    // (`reveal` reste vrai jusqu'à la fin du survol, voir `revealIsles` : une partie rechargée pendant le film ou le survol le
    // rejoue, au lieu d'ouvrir tout droit le choix de l'allié, testeur du 26 nov. 2026)
    if (w.reveal && this.revealReady()) { this.popups.taken(); this.revealIsles(); return; }
    if (this.voyageStage.playing) return;
    // les récits gardés pendant la traversée : au calme, après la cinématique des îles
    if (this.lateReports.length && !w.reveal && !this.revealing && this.portalCalm > 3 && this.popups.open && !this.popupBusy() && !this.diploChoice.visible) { for (const r of this.lateReports.splice(0)) this.expeditions.onReport?.(r); return; }
    // les équipes en route pendant la traversée (ou un rechargement) repartent, une fois la cinématique finie et l'écran de
    // chargement parti
    if (this.lateTeams.length && !w.reveal && !this.revealing && !this.voyage && this.portalCalm > 0.5) {
      this.expeditions.resume(this.lateTeams.splice(0), lateWhy);
      this.ui.update();
    }
    if (w.crossroads) return;
    const { hell, world } = this.ways();
    if (crossroadsSettled(w, hell, world)) { w.crossroads = true; this.ui.update(); return; }
    // le récit d'une expédition (et la cinématique de son trophée) passe avant : on choisissait sa voie avant de savoir qu'on
    // avait vaincu le kraken, et « Explorer le monde » rechargeait la page par-dessus le récit (Bernard, Karim, v6)
    if (this.reportsDue.size || this.trophyStage.playing) return;
    if (this.staffStage.playing) return;
    if (this.crossroadsWanted && this.portalCalm > 3 && this.popups.open) { this.crossroadsWanted = false; this.popups.taken(); this.showGrandChoice(); return; }
    if (this.crossroadsAsked || this.portalCalm <= 3 || !this.popups.open || this.tutorial.active) return;
    const ap = this.sim.ageProgress(), others = !!ap && ap.items.every((i) => i.label === CHOICE_LABEL || i.have >= i.need);
    // (dû dès le chargement : un message qui mène à la carte, pas la carte elle-même, voir `diploLoad`)
    const quiet = this.crossLoad;
    this.crossLoad = false;
    if (crossroadsDue(w, this.sim.age, hell, world, others)) {
      this.crossroadsAsked = true;
      if (quiet) this.ui.toast(tr('🧭 Le grand choix vous attend. Cliquez ici pour le faire.'), () => this.openCrossroads(), 'action');
      else { this.popups.taken(); this.showGrandChoice(); }
    }
  }
  /** la carte du grand choix s'est déjà ouverte d'elle-même dans cette session (fermée sans choix, elle ne revient pas seule) */
  private crossroadsAsked = false;

  /** Rouvre la carte du grand choix (la condition du panneau des âges, le conseil) ; rien si le choix est déjà fait */
  openCrossroads() {
    const { hell, world } = this.ways();
    if (crossroadsSettled(this.world, hell, world)) return;
    // un récit d'expédition attend : il passe d'abord, la carte s'ouvre juste après (`stepCrossroads`)
    if (this.reportsDue.size || this.trophyStage.playing) { this.crossroadsWanted = true; this.ui.toast(tr('📜 Le récit de l’expédition d’abord : le grand choix s’ouvrira juste après.')); return; }
    if (this.staffStage.playing) return;
    this.showGrandChoice();
  }
  /** la carte du grand choix demandée pendant qu'un récit d'expédition attendait : elle s'ouvre après lui */
  private crossroadsWanted = false;
  /** les récits d'expédition pas encore ouverts (la cinématique du trophée, un geste en cours…) */
  private reportsDue = new Set<Report>();
  /** les récits gardés pendant la traversée (rechargement de « Explorer le monde »), à montrer au calme */
  private lateReports: Report[] = readLateReports();
  /** les équipes en route gardées pendant la traversée ou un rechargement, à relancer au calme (après la cinématique) */
  private lateTeams: TeamNote[] = readLateTeams();
  /** les missions des équipes en route à la sauvegarde qui ne repartent pas (onglet fermé) : dites au joueur au chargement */
  private lostTeams: string[] = [];

  /**
   * La cinématique des îles peut partir : au sortir de la traversée, tout de suite (elle tient la brume tant que l'écran de
   * chargement est là) ; sinon (partie rechargée autrement avant qu'elle ait joué) au calme, comme les autres fenêtres
   */
  private revealReady() { return !this.revealing && (this.voyage || (this.portalCalm > 3 && this.popups.open)); }

  /** Prendre une voie depuis l'onglet « Grands choix » des expéditions : la carte de la voie s'ouvre pour confirmer */
  takeWay(way: Way) {
    const st = this.ways()[way];
    if (st === 'none' || st === 'taken') return;
    // (le portail refermé : sa propre carte, « Affronter » ou le garder fermé)
    if (way === 'hell' && st === 'ask') { this.portalChoice.show(); return; }
    this.worldChoice.show(way);
  }

  /**
   * « Affronter… », « Rouvrir » ou « Refermer » (bandeau de l'île, message des Enfers fermés) : la carte du portail (le PvE en
   * cours, elle confirme la fermeture) ; pas encore choisi, c'est la voie des Enfers du grand choix
   */
  /**
   * Les recherches de l'école et du laboratoire avancent avec le temps de jeu (`sim/research.ts`) ; une recherche finie
   * s'annonce dans une bannière, le bonus dit en clair, et le village est recompté (maisons, soins, champs)
   */
  private stepResearch(gdt: number) {
    const w = this.world;
    if (!(gdt > 0) || (!w.research.cur.school && !w.research.cur.lab)) return;
    const has = (line: ResearchLine) => { for (const b of w.buildings.values()) if (LINE_KINDS[line].includes(b.kind)) return true; return false; };
    for (const r of stepResearch(w.research, gdt / this.time.dayLen, has)) {
      this.ui.banner(tr('Recherche finie : {name}', { name: tr(r.name) }), tr(r.text));
      this.audio.sfxGoldBurst();
      this.sim.recalc();
      this.saveNow();
    }
  }

  openPortalChoice() {
    if (this.war.pve !== 'ask') this.portalChoice.show();
    else if (this.war.pve === 'ask') this.worldChoice.show('hell');
  }

  /**
   * « Les Enfers » : le portail s'ouvre sans expédition (`portalWoken`), le joueur affronte les démons d'emblée (pas de
   * seconde carte) et la vue va sur l'île, où l'on bâtit ses défenses. Un portail déjà ouvert : seulement « Affronter »
   */
  private openHell() {
    const w = this.world;
    if (!w.portal) return;
    w.crossroads = true;
    if (!w.portalOpen) { w.portalWoken = true; this.war.wake(); }
    else this.war.acceptPve();
    this.ui.update(); this.saveNow();
    this.pveStart();
  }

  /**
   * Le jeu montre déjà quelque chose : une fenêtre (`.overlay`, hors accueil), l'une des cartes de choix, une alerte, une
   * bannière ou une notification qui passe, un fondu, la cinématique des îles ou celle du roi, l'écran de chargement, une
   * autre vue que la surface, le mode photo. Les fenêtres automatiques attendent (`popups`)
   */
  private popupBusy() { return this.ui.popupShowing() || this.sceneBusy(); }
  /** …sans les bannières ni les notifications, qui ne recouvrent pas une carte déjà à l'écran */
  private sceneBusy() {
    return !!document.getElementById('loadScreen') || !!uiRoot.querySelector('.overlay:not(#menu)') || this.portalChoice.visible || this.worldChoice.visible
      || !!document.querySelector('#warAlert.show') || this.fading || this.revealing || this.kingStage.playing || this.portalStage?.playing || this.staffStage?.playing || this.openingStage?.playing || this.trophyStage?.playing || this.voyageStage?.playing || this.mode !== 'surface'
      || document.body.classList.contains('photo') || !!this.ageShot;
  }

  /** La place de la carte « Noter le jeu » est prise : le tutoriel, une fenêtre, une cinématique, ou une fiche (bâtiment, outil) qui monte jusqu'à elle */
  private rateCovered() { return this.tutorial.active || this.sceneBusy() || !!this.isleCmd || ['#selCard:not(.hid)', '#info'].some((q) => this.rateCard?.touches(document.querySelector(q))); }

  /** Où en est la partie pour la carte « Noter le jeu » ; les conditions déjà remplies sont relevées à l'arrivée à l'Antiquité */
  private rateState() {
    const w = this.world, age = this.sim.age;
    let steps = 0;
    if (age === 1 && !w.sandbox) {
      const met = (this.sim.ageProgress()?.items ?? []).filter((i) => i.have >= i.need).map(ageKey);
      steps = rateProgress(met, (w.rateBase ??= met));
    }
    return { age, sandbox: w.sandbox, steps };
  }

  /** Fin de la cinématique de découverte des îles (la vue revient au village) : pour enchaîner (expédition de premier contact…) */
  onIslesRevealed?: () => void;

  /**
   * « Explorer le monde » : la cinématique tient lieu d'écran de chargement (partition dans `voyageCine.ts`). Le film de la
   * traversée (`LoadingScreen` en mode traversée, `ui/voyage.ts`) part tout de suite ; une fois qu'il joue, la partie est
   * sauvegardée, agrandie (`expandWorld`) et rechargée derrière lui. Il reprend après le rechargement au même moment
   * (`AUTOSTART` « voyage »), couvre la préparation de la partie agrandie, puis le survol en direct des îles se joue
   */
  exploreWorld() {
    if (!this.canExplore() || this.revealing || this.voyageStage.playing) return;
    const w = this.world, app = uiRoot.parentElement!, was = w.crossroads, size = N;
    w.crossroads = true;
    this.revealing = true;
    clearFilmMark();
    // (la brume seule avant le rechargement : le film joue une fois, en entier, sur la page d'après ; voir `VoyageFilm`)
    const screen = new LoadingScreen(app, true, true, w.civ), film = screen.film as VoyageFilm;
    // la musique de la traversée part tout de suite (le clic l'autorise), et reprendra au même moment après le rechargement
    audio.music('voyage');
    // (une étape qui échoue : la brume s'en va, la partie reprend telle quelle, et le joueur peut réessayer ; la musique de
    // l'âge revient d'elle-même, `musicScene`)
    const undo = (e: unknown) => {
      console.error('Explorer le monde : le monde ne s’est pas agrandi', e);
      // (`expandWorld` passe la carte du jeu à la taille de l'archipel : la partie, elle, a gardé la sienne)
      setMapSize(size);
      try { sessionStorage.removeItem(AUTOSTART); } catch { /* (rien à retirer) */ }
      clearFilmMark();
      screen.done(true);
      w.crossroads = was;
      this.revealing = false;
      if (!this.running) { this.running = true; this.frame(); }
      this.ui.toast(e instanceof Error && e.message === SAVE_REFUSED ? tr('Sauvegarde impossible : le monde ne s’est pas agrandi.') : tr('Le monde n’a pas pu s’agrandir. Votre partie continue, vous pouvez réessayer.'));
    };
    void new Promise<void>((r) => setTimeout(r, 700)).then(async () => {
      await painted();
      expandOrUndo(() => {
        const save = this.buildSave();
        this.running = false;
        save.world = expandWorld(save.world, w.mapId, w.seed);
        save.world.exploredAt = this.sim.age;
        // (la sauvegarde refusée, trop grosse pour le navigateur : avant, le rechargement repartait de l'ancienne en croyant le
        // monde agrandi)
        if (!saveSlot(save)) throw new Error(SAVE_REFUSED);
        sessionStorage.setItem(AUTOSTART, `${w.mapId}|continue|voyage`);
        // un récit d'expédition pas encore montré survit au rechargement (il s'ouvre après la cinématique des îles)
        keepLateReports([...this.reportsDue]);
        // les équipes en route repartiront après la cinématique (le rechargement les aurait annulées)
        keepLateTeams(this.expeditions.teamNotes(), 'voyage');
        film.mark();
        keepVoyageMusic(audio.musicMark());
        location.reload();
      }, undo);
    });
  }

  /** La partie vient d'une traversée (le monde agrandi) : le survol part sous le film, sans attendre (posé par `boot`) */
  voyage = false;
  /** le film de la traversée de ce lancement (posé par `boot`), pour le reprendre si la page recharge avant la fin */
  voyageFilm: VoyageFilm | null = null;
  /**
   * La page recharge (F5) pendant la traversée, film ou survol : on la reprend comme le rechargement prévu par le jeu, le film
   * où il en était (fini : la brume), puis le survol. Avant, l'accueil revenait, et « Continuer » ouvrait le choix de l'allié
   * sans les îles (testeur, 26 nov. 2026)
   */
  private keepVoyage() {
    const f = this.voyageFilm;
    if (!this.running || !f || !this.world.reveal) return;
    try { sessionStorage.setItem(AUTOSTART, `${this.world.mapId}|continue|voyage`); } catch { return; }
    f.mark();
    keepVoyageMusic(audio.musicMark());
  }

  /** Le survol en direct de la cinématique « Explorer le monde » : les îles découvertes, puis le premier contact */
  private revealIsles() {
    const ends = () => { for (const f of this.voyageEnds.splice(0)) f(); };
    if (!this.world.isles) { this.voyage = false; this.world.reveal = false; ends(); return; }
    this.revealing = true;
    const fromMist = this.voyage;
    this.voyage = false;
    this.voyageStage.play(fromMist, () => { clearFilmMark(); this.world.reveal = false; this.revealing = false; ends(); this.onIslesRevealed?.(); this.saveNow(); });
  }
  private voyageEnds: (() => void)[] = [];
  /** Une cinématique joue (trophée, traversée, portail, ouverture, royaume) : les fenêtres qui s'ouvrent seules l'attendent */
  cinematicPlaying() { return this.trophyStage.playing || this.voyageStage.playing || this.revealing || !!this.portalStage?.playing || !!this.staffStage?.playing || !!this.openingStage?.playing || this.kingStage.playing; }
  /**
   * La scène musicale du moment (null : la musique de l'âge). Chaque cinématique a la sienne : un film revu depuis « Grands
   * choix » (`#filmReplay`), la chute du roi et son écran de victoire, la traversée (film puis survol), le portail, l'ouverture
   * (film puis plan en direct), la paix des îles (la trêve, la cérémonie des Jeux)
   */
  private musicScene(ending: boolean): MusicScene | null {
    const replay = document.querySelector<HTMLElement>('#filmReplay:not(.gone)')?.dataset.scene as MusicScene | undefined;
    if (replay) return replay;
    if (this.kingStage.playing || document.querySelector('.overlay.victory.kingdomWin')) return 'king';
    if (ending) return 'end';
    if (this.voyageStage.playing || document.querySelector('#loadScreen.voyage')) return 'voyage';
    if (this.portalStage?.playing) return 'portal';
    if (this.staffStage?.playing) return 'theft';
    if (this.openingStage?.playing || document.querySelector('#loadScreen.opening')) return 'opening';
    if (this.peaceCine) return 'peace';
    return this.mode === 'hell' ? 'hell' : null;
  }
  /** `f` tout de suite, ou à la fin de la cinématique en cours */
  afterCinematics(f: () => void) { if (!this.cinematicPlaying()) f(); else setTimeout(() => this.afterCinematics(f), 250); }
  /**
   * Tenu quand la cinématique « Explorer le monde » de ce lancement est finie (tout de suite s'il n'y en a pas). Le choix des
   * contrôles et le blason l'attendent : la fenêtre des contrôles s'ouvrait par-dessus le survol des îles
   */
  voyageDone(): Promise<void> { return this.voyage || this.voyageStage.playing ? new Promise((r) => this.voyageEnds.push(r)) : Promise.resolve(); }

  /** Ce que regardent les aides du volet militaire */
  private warTipState(): WarTipState {
    const w = this.world, war = this.war, d = w.portal ? isleDefenses(w) : { towers: 0, barracks: 0 };
    return {
      age: this.sim.age, portalOpen: w.portalOpen,
      pve: war.pve === 'on', towers: d.towers, barracks: d.barracks, isleTroops: war.army.troops.filter((t) => t.where === 'isle' && t.heal <= 0).length,
      commanding: this.command.theater && this.command.theater.kind !== 'rival' ? this.command.theater.kind : null, frontier: war.faction?.frontier ?? 1, ageLock: !!war.faction && war.faction.gate && war.faction.conquestFrontier > war.faction.frontier, camp: !!war.base?.countOf('camp'), victory: !!war.faction?.victory,
    };
  }

  /** La vue regarde l'île du portail (de près) */
  private lookingAtIsle() {
    const p = this.world.portal;
    return this.mode === 'surface' && !!p && Math.hypot(this.cam.target.x - p.x, this.cam.target.z - p.z) < p.r + 10 && this.cam.dist < 70;
  }

  /** La guerre : un pas, ses nouvelles, l'alerte d'incursion, les combattants de l'île à l'écran */
  private stepWar(dt: number, gdt: number) {
    const w = this.war, healK = (this.sim.counts.health ?? 0) > 0 ? 1.5 : 1;
    const raid = w.update(gdt, this.sim.age, healK);
    if (raid) audio.sfxRumble(4);
    // (le calme : en jeu depuis 3 s au moins, l'écran de chargement parti ; les fenêtres automatiques l'attendent)
    this.portalCalm = document.getElementById('loadScreen') ? 0 : this.portalCalm + dt;
    this.popups.step(dt, this.popupBusy());
    // le portail ouvert sans choix (l'expédition d'une ancienne partie, le bac à sable) n'ouvre plus sa carte : affronter les
    // démons se décide dans le grand choix de la fin de l'Antiquité (ou dans l'onglet « Grands choix »)
    this.stepCrossroads();
    const said = new Set<string>();
    for (const n of w.news.splice(0)) {
      // (plusieurs soldats au même moment : une seule nouvelle)
      if (said.has(n.text)) continue;
      said.add(n.text);
      // le combat du roi, la chute du royaume : la mise en scène s'en charge
      if (this.kingStage.news(n)) continue;
      // l'incursion elle-même a son alerte en haut (« Voir l'île ») : pas de message en double ; l'avertissement qui la précède reste
      if (n.kind === 'invasionReady') {
        // tout est prêt : un message mène à l'île, où le bouton « Affronter » attend
        this.ui.toast(tr('{text} Cliquez ici pour voir l’île.', { text: n.text }), () => this.viewIsle());
      } else if (n.kind === 'portalSealed') {
        // le portail se referme : un éclat doré, puis le tourbillon s'éteint (voir `portalView`)
        audio.sfxGoldBurst();
        this.ui.toast(n.text);
      } else if (n.kind === 'invasion') {
        // l'annonce de l'invasion : bannière, message qui mène à l'île ; le compte à rebours reste affiché en haut
        this.ui.banner(tr('Les démons vont attaquer !'), tr('Préparez la garnison de l’île.'));
        this.ui.toast(tr('{text} Cliquez ici pour voir l’île.', { text: n.text }), () => this.viewIsle(), 'danger');
      } else if (n.kind === 'invasionStart') {
        // la vague arrive : la vue se place sur l'île, où l'on défend
        this.ui.info(n.text);
        if (this.mode === 'surface' && !(this.isleCmd && this.lookingAtIsle())) this.viewIsle();
      } else if (n.kind === 'invasionDone') {
        this.ui.banner(tr('Invasion repoussée !'), tr('Plus aucune attaque sur l’île. Les Enfers sont ouverts : suivez le guide pour y mener vos troupes.'));
        this.ui.toast(n.text);
      } else if (n.kind === 'routed') {
        // plus aucune des nôtres debout dans les Enfers : une bannière et le compte rendu (pertes, démons abattus, soins)
        this.ui.banner(tr('Repli forcé'), tr('Vos troupes sont tombées dans les Enfers'));
        this.ui.toast(n.text, undefined, 'danger');
      } else if (n.kind === 'raid' && n.text.startsWith('🔥')) this.ui.info(n.text);
      else if (n.kind === 'raid' || n.kind === 'lost') this.ui.toast(tr('{text} Cliquez ici pour voir l’île.', { text: n.text }), () => this.viewIsle(), 'danger');
      // (le premier passage : la cinématique du portail le montre, pas de message en plus)
      else if (n.kind === 'portal' && (this.war.intro === 'due' || this.portalStage.playing)) { /* rien */ }
      else if ((n.kind === 'portal' || n.kind === 'counter' || n.kind === 'zone') && this.mode !== 'hell' && (n.kind !== 'zone' || n.alarm)) this.ui.toast(tr('{text} Cliquez ici pour y aller.', { text: n.text }), () => this.enterHell());
      else this.ui.toast(n.text, undefined, n.kind === 'boss' || n.kind === 'counter' || (n.kind === 'zone' && n.alarm) ? 'danger' : 'info');
      if (n.kind === 'repelled' || n.kind === 'secured' || n.kind === 'invasionDone') audio.sfxAgeUp();
    }
    // l'alerte reste tant que dure l'incursion, si l'on ne regarde pas l'île ; avant l'invasion, son compte à rebours (toujours) ;
    // après sa victoire, le guidage vers les Enfers quand on n'est pas au commandement de l'île
    const isle = w.isle, watching = this.isleCmd && this.lookingAtIsle();
    const left = w.inv === 'coming' ? w.nextWaveIn() : null;
    this.command.alert(
      isle?.raid && !watching ? (w.inv === 'raid' ? tr('🔥 Invasion, vague {k}/{m} : {n} !', { k: w.invStep(), m: INVASION_WAVES, n: nplural(isle.raiders().length, 'démon', 'démons') }) : tr('🔥 Incursion sur l’île du portail : {n} !', { n: nplural(isle.raiders().length, 'démon', 'démons') }))
        : left !== null ? (w.invStep() > 1 ? tr('⚠️ Invasion : vague {k}/{m} dans {t}', { k: w.invStep(), m: INVASION_WAVES, t: clockText(left) }) : tr('⚠️ Les démons vont attaquer : préparez la garnison ! {t}', { t: clockText(left) }))
        : w.guideStep(0) && !watching && this.mode === 'surface' ? tr('🌀 Menez vos troupes aux Enfers : allez sur l’île.') : null,
      () => this.viewIsle());
    this.syncIsleLayer();
    if (this.isleLayer) {
      this.isleLayer.age = this.sim.age;
      if (this.mode === 'surface') this.isleLayer.update(dt, this.cam.camera, w.isleFx);
      else w.isleFx.length = 0;
      this.isleLayer.group.visible = this.mode === 'surface';
    }
    if (w.active) {
      if (!this.ferry) { this.ferry = new IsleFerry(this.world); this.scene.add(this.ferry.group); }
      this.ferry.update(dt, w, this.sim.age);
      this.ferry.group.visible = this.mode === 'surface';
    }
    // les défenses de l'île abattues : en ruines fumantes, jusqu'à leur relève
    if (!this.isleRuins) { this.isleRuins = new IsleRuins(this.world, this.buildings); this.scene.add(this.isleRuins.group); }
    this.isleRuins.update(dt, isle, this.isleLayer?.fx ?? null);
    this.isleRuins.group.visible = this.mode === 'surface';
    // les villes des peuples rivaux : créées dès que la carte a son archipel (aussi après un agrandissement en cours de partie)
    if (archipelagoOn(this.world) && !this.rivalTowns) { this.rivalTowns = new RivalTowns(this.world); this.scene.add(this.rivalTowns.group); }
    if (this.rivalTowns) {
      // (les villes suivent la campagne : défenses, ruines, faubourg et pont chez l'allié ; chantier D)
      this.rivalTowns.setCampaign(this.world.diplo, this.world.exp.clock, this.time.dayLen);
      this.rivalTowns.update(dt, this.sim.age, this.cam.camera.position); this.rivalTowns.group.visible = this.mode === 'surface';
    }
    // le repaire de Coque-Noire, sur l'île des pirates (après les villes : il s'ajoute à leur masque d'herbe)
    if (this.rivalTowns && this.world.isles?.kind === 'pirates' && !this.pirateLair) { this.pirateLair = new PirateLair(this.world); this.scene.add(this.pirateLair.group); }
    if (this.pirateLair) {
      this.pirateLair.setCampaign(this.world.diplo, this.world.exp.clock, this.time.dayLen);
      this.pirateLair.update(dt, this.sim.age, this.cam.camera.position); this.pirateLair.group.visible = this.mode === 'surface';
    }
    // la campagne de l'île rivale : le camp et nos drapeaux sur l'île rivale (pas pendant une bataille, qui a ses troupes)
    const dip = this.world.diplo;
    if (dip.ally && dip.camp.held.length && !this.rivalCamp) { this.rivalCamp = new RivalCamp(this.world, rivalOf(dip.ally)); this.scene.add(this.rivalCamp.group); }
    if (this.rivalCamp) { this.rivalCamp.sync(dip.conflict === 'open' ? dip.camp.held : [], this.sim.age, (this.sim.counts.fort ?? 0) > 0); this.rivalCamp.group.visible = this.mode === 'surface'; }
    // les zones des îles : leurs bornes, et le contour doré de celle où le bâtiment en main se pose (`render/concessionView.ts`)
    if (this.world.isles && !this.zonesView) { this.zonesView = new ConcessionView(this.world); this.scene.add(this.zonesView.group); }
    if (this.zonesView) {
      const held = this.tools.tool === 'build' ? this.tools.kind : null, front = !!held && FRONT_KINDS.includes(held);
      const ally = held && dip.ally && !front ? this.zonesView.indexOf(dip.ally) : null;
      const fr = held && front && dip.ally && frontOpen(this.world) ? this.zonesView.indexOf(rivalOf(dip.ally)) : null;
      this.zonesView.sync(this.sim.age, { ally, front: fr });
      this.zonesView.group.visible = this.mode === 'surface';
    }
    if (this.mode !== 'hell') w.hellFx.length = 0;
    this.kingStage.update(dt);
    this.voyageStage.update(dt);
    this.openingStage.update(dt);
    this.trophyStage.update(dt);
    // le commandement de l'île se perd si l'île n'est plus là (partie rechargée)
    if (this.isleCmd && this.command.theater?.sim !== isle?.sim) { const t = this.isleTheater(); if (t) this.command.setTheater(t); else this.leaveIsle(); }
    // la défense de l'île posée depuis sa barre : la pose finit quand l'outil est lâché (Échap, clic droit) ou change
    if (this.islePlace && (this.tools.tool !== 'build' || this.tools.kind !== this.islePlace)) this.endIslePlace();
    // l'interface de l'île suit la vue : affichée près de l'île, rangée au loin
    this.syncIsleView();
  }

  // ---------- Monde souterrain ----------
  /** Fondu au noir, bascule, puis retour à l'image */
  /** Passe par un fondu au noir (avec ce qu'il se passe, écrit au milieu) le temps de changer de vue */
  private fadeThrough(fn: () => void | Promise<void>, label = '') {
    if (this.fading) return;
    this.fading = true;
    const f = document.getElementById('fade')!;
    f.textContent = tr(label);
    f.classList.add('on');
    setTimeout(async () => {
      try { await fn(); } finally {
        // deux images de plus derrière le voile : la nouvelle vue s'y prépare (ses matériaux se compilent) sans figer l'écran à demi ;
        // onglet caché (plus d'images) : le voile se lève quand même
        const lift = () => { if (!this.fading) return; f.classList.remove('on'); this.fading = false; };
        requestAnimationFrame(() => requestAnimationFrame(lift));
        setTimeout(lift, 600);
      }
    }, 380);
  }

  /**
   * Comme `fadeThrough`, mais derrière l'écran de chargement du jeu (paysage, emblème, barre, conseil) : pour un passage
   * long, qui bâtit tout un monde (les Enfers). `fn` reçoit l'écran pour faire avancer la barre
   */
  private loadThrough(fn: (screen: LoadingScreen) => void | Promise<void>, label: string) {
    if (this.fading) return;
    this.fading = true;
    const screen = new LoadingScreen(uiRoot.parentElement!, false, false, currentCiv());
    screen.step(label, 0.08);
    // l'écran arrive en fondu, puis le passage commence
    screen.el.classList.add('out');
    requestAnimationFrame(() => screen.el.classList.remove('out'));
    setTimeout(async () => {
      try { await painted(); await fn(screen); } finally {
        screen.step(label, 0.95);
        // quelques images derrière l'écran : la nouvelle vue y compile ses matériaux ; onglet caché : il se lève quand même
        let n = 0, over = false;
        const lift = () => { if (over) return; over = true; screen.done(); this.fading = false; };
        const tick = () => { if (++n >= 3) lift(); else requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        setTimeout(lift, 1200);
      }
    }, 520);
  }

  /** Catastrophes activées : de temps en temps, un volcan se réveille de lui-même, annoncé par des secousses */
  private wakeVolcano(gdt: number, dt: number) {
    const w = this.world;
    if (this.quake) {
      this.quake.t -= dt;
      // (annoncé plus tôt par les satellites : le grondement vient dans les dernières secondes)
      if (this.quake.rumble && this.quake.t <= WAKE_WARN) { this.quake.rumble = false; audio.sfxRumble(WAKE_WARN); }
      if (this.quake.t <= 0) { this.erupt(this.quake.cell); this.quake = null; }
      return;
    }
    if (!w.disasters || this.eruptions.active) return;
    this.quakeTimer -= gdt;
    if (this.quakeTimer > 0) return;
    this.quakeTimer = this.time.dayLen * (5 + Math.random() * 5);
    const vols: number[] = [];
    for (let k = 0; k < N * N; k++) if (w.veg[k] === VEG_VOLCANO) vols.push(k);
    if (!vols.length) return;
    const cell = vols[Math.floor(Math.random() * vols.length)];
    // les satellites (expédition « Premier vol de fusée ») le voient se réveiller bien avant les premières secousses
    const sat = hasPerk(w, 'satellites');
    this.quake = { cell, t: sat ? SAT_WAKE_WARN : WAKE_WARN, rumble: sat };
    if (!sat) audio.sfxRumble(WAKE_WARN);
    // le message mène au volcan qui se réveille (on ne savait pas lequel)
    this.ui.toast(sat ? tr('Les satellites voient un volcan se réveiller : éruption dans une minute. Cliquez ici pour le voir.') : tr('La terre tremble : un volcan se réveille… Cliquez ici pour le voir.'), () => this.ensureSurface(() => { this.follow(null); this.cam.goTo((cell % N) + 0.5, Math.floor(cell / N) + 0.5, 40); }), 'danger');
  }

  setQuality(q: Quality) {
    // (« Auto » choisi à la main : on repart comme au premier lancement, et les premières secondes sont jugées de nouveau)
    if (q === 'auto') { this.light = false; this.adaptive = newAdaptive(); this.lightStart = new LightStart(); }
    // (« Réduite » part de ses réglages, et descend encore si le jeu saccade)
    if (q === 'low') this.adaptive = new AdaptiveQuality();
    this.quality = q; this.applyQuality(); this.applySettings();
  }
  /** Ce que la qualité en cours donne vraiment (pour les réglages) : ses paramètres, le halo (absent sur écran tactile), la part de la finesse de l'écran, le palier de « Auto » */
  get gfxShown() {
    return { p: this.gfx, glow: !!this.glow && this.gfx.glow, fine: renderer.getPixelRatio() / (window.devicePixelRatio || 1), level: this.adaptive.level, max: MAX_LEVEL, light: this.quality === 'auto' && this.light };
  }
  setDisasters(on: boolean) { this.world.disasters = on; this.applySettings(); }
  /** Les catastrophes laissées par le joueur, une à une (réglages) */
  get calamities(): Readonly<Record<CalamityKind, boolean>> { return this.calam.enabled; }
  setCalamity(k: CalamityKind, on: boolean) { this.calam.enabled[k] = on; this.applySettings(); }
  /**
   * Mode développeur : une catastrophe tout de suite, sans attendre son jour (`__game.calamity('flood')`) ; false si elle ne
   * peut pas avoir lieu (pas d'eau qui déborde, une autre en cours)
   */
  calamity(k: CalamityKind) { return this.calam.start(k, true); }
  setAutoRoads(on: boolean) { this.autoRoads = on; this.applySettings(); }
  setHideUpBadges(on: boolean) { this.hideUpBadges = on; this.upBadges.hidden = on; this.applySettings(); }
  setHideGoals(on: boolean) { this.hideGoals = on; this.applySettings(); this.ui.update(); }
  setIntroOff(on: boolean) { this.introOff = on; this.applySettings(); }
  /** Les petits objectifs n'avancent pas au bac à sable ni pendant le tutoriel guidé (ils viennent après) */
  // (au bac à sable aussi, à la demande de l'auteur : « ça ne rapporte rien, mais ça peut donner un objectif au joueur »)
  get goalsOn() { return !!this.tutorial && !(this.tutorial.on && this.tutorial.guiding); }
  /** Ce que les objectifs lisent du village */
  goalCtx(): GoalCtx {
    const s = this.sim, w = this.world;
    return {
      age: s.age, pop: s.pop, day: this.time.days, season: this.time.season, counts: s.counts, brick: w.brick, missions: w.exp.done, security: s.coverage.share, unlimited: w.unlimited, noWinter: !this.time.isOn(3),
      ok: { food: s.food.ok, water: s.water.ok, jobs: s.jobs.ok, joy: s.joy.ok, health: s.health.ok, housing: s.housing.ok },
    };
  }
  /** Où tirer le feu d'artifice d'un objectif : le dernier bâtiment posé d'une des sortes demandées, sinon le cœur du village */
  private goalSpot(kinds?: readonly KindId[]): [number, number] | null {
    let at: [number, number] | null = null;
    if (kinds?.length) {
      const want = new Set(kinds.flatMap((k) => lineOf(k)));
      for (const b of this.world.buildings.values()) if (want.has(b.kind)) { at = [midX(b), midZ(b)]; }
    }
    return at ?? this.villageCenter();
  }
  /** Fait avancer les objectifs ; un objectif atteint : sa récompense, un son et un mot de félicitation */
  private stepGoals() {
    // (masqués : ils attendent, rien ne se gagne ni ne se dit ; pendant le tour du village d'un passage d'âge aussi)
    if (!this.goalsOn || this.hideGoals || this.ageShot) return;
    for (const g of stepGoals(this.world.goals, this.goalCtx())) {
      // ressources illimitées (bac à sable) : pas de ressources, le bien-être seulement, et un feu d'artifice au-dessus du
      // bâtiment de l'objectif (ou du village) ; demande de l'auteur
      const w = this.world, r = w.unlimited ? { joy: g.reward.joy } : g.reward;
      if (w.unlimited) { const at = this.goalSpot(g.kinds); if (at) this.fest.fireworks(at[0], at[1]); }
      w.wood += r.wood ?? 0; w.stone += r.stone ?? 0;
      const fx = rewardEffects(r);
      if (fx.length) applyEffects(w, fx, this.time.dayLen); else w.version++;
      audio.sfxFeast();
      this.ui.goalWon(g);
    }
  }
  /** Contrôles de la vue : retenus pour ce navigateur et appliqués à la caméra */
  setControls(c: Controls) { this.controls = c; saveControls(c); this.applyControls(); }
  /** Sensibilité de la vue (Paramètres › Partie), et le défilement au bord de l'écran : appliqués et sauvés */
  camSens = 1;
  edgeScroll = true;
  setCamSens(v: number) { this.camSens = readCamSens(v, CAM_SENS.min, CAM_SENS.max); this.applyControls(); this.applySettings(); }
  setEdgeScroll(on: boolean) { this.edgeScroll = on; this.applyControls(); this.applySettings(); }
  /** Les saisons éteintes (Paramètres › Temps et météo) : l'horloge les saute */
  setSeasonsOff(list: number[]) { this.time.setOff(readSeasonsOff(list)); this.applySettings(); }
  /** Change le blason du village : tout le jeu se teint à l'image suivante, la partie le garde */
  setBlason(b: Blason) { this.world.blason = { ...b }; this.world.blasonSeen = true; setTeamBlason(b); }
  /** Change le nom de l'île (affiché en haut à gauche), nettoyé ; la partie le garde */
  setIsleName(n: string) { this.world.isleName = readIsleName(n); }
  /**
   * Partie neuve : après le choix des contrôles, la fenêtre du blason (facultative, « Plus tard »). Elle ne revient pas
   * d'elle-même ; le blason se change dans Paramètres › Partie
   */
  async askBlason() {
    if (this.world.blasonSeen) return;
    const was = this.time.paused;
    this.time.paused = true;
    const b = await chooseBlason(this.ui.root, this.world.blason, true, (x) => setTeamBlason(x), this.world.isleName);
    this.time.paused = was;
    this.world.blasonSeen = true;
    if (b) { this.setBlason(b.blason); this.setIsleName(b.isle); }
  }
  private applyControls() {
    const mouse = this.controls.mode === 'mouse';
    this.cam.letterKeys = !mouse;
    // le bord de l'écran fait défiler la vue quels que soient les contrôles, sauf si le joueur l'a éteint (Paramètres › Partie)
    this.cam.edgeScroll = this.edgeScroll;
    this.cam.sens = this.camSens;
    // (la barre du bas et le HUD : la carte visible entre leurs blocs ne fait pas défiler la vue)
    this.cam.edgeShields = () => ['dockRow', 'hud'].map((id) => document.getElementById(id)?.getBoundingClientRect()).filter((r): r is DOMRect => !!r && r.width > 0);
    // à la souris, un glissé du clic gauche déplace la vue quand l'outil Voir est en main (un clic sans bouger choisit toujours)
    this.cam.dragPan = mouse ? () => this.cam.handler === this.tools && this.tools.tool === 'none' && !this.railEdit && !this.powerEdit && !this.tools.picking : null;
  }
  /**
   * Premier lancement : avant tout, le joueur choisit comment déplacer la vue (souris ou clavier ZQSD / WASD). Le jeu
   * attend en pause ; la disposition du clavier est proposée d'après le navigateur, sinon la langue
   */
  async askControls() {
    if (loadControls()) return;
    const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?(): Promise<Map<string, string>> } }).keyboard;
    const map = await kb?.getLayoutMap?.().catch(() => null);
    const was = this.time.paused;
    this.time.paused = true;
    const c = await chooseControls(this.ui.root, { mode: this.controls.mode, layout: guessLayout(getLang(), map) }, true);
    this.time.paused = was;
    this.setControls(c);
  }
  /** Brouillard visible : la météo « brume » et la nappe au ras du sol (0 … 1) */
  fogLevel() { return this.env.show.fog ? Math.max(this.env.shownFog, this.atmosphere.mist) : 0; }
  get weatherFx() { return this.env.show; }
  setWeatherFx(k: 'rain' | 'snow' | 'fog', on: boolean) { this.env.show[k] = on; this.applySettings(); }
  /** Dissipe le brouillard et la brume ; ils ne reviennent pas avant un bon moment */
  dispelFog() { this.env.dispelFog(); this.atmosphere.dispel(300); }

  /** Incidents en cours (incendies, malaises, cambriolages), pour leurs cartes et la caméra */
  incidents() { return [...this.fires.incidents(), ...this.emergencies.incidents(), ...this.calam.incidents()]; }
  /** l'incident que la caméra suit */
  incidentCam: string | null = null;
  /**
   * Le cortège d'un défunt : de la porte de sa maison `home` à celle du cimetière le plus proche, puis jusqu'à la halte devant
   * son monument. Faux s'il n'y a pas de cimetière (le village porte alors le deuil)
   */
  burial(home: Building): boolean {
    const w = this.world, hs = sizeOf(home), hx = midX(home), hz = midZ(home);
    let cem: Building | null = null, best = Infinity;
    for (const b of w.buildings.values()) if (b.kind === 'cemetery') { const d = Math.hypot(b.x - hx, b.z - hz); if (d < best) { best = d; cem = b; } }
    if (!cem) return false;
    const f = frontOf(cem), cs = sizeOf(cem);
    const door = (b: Building, s: number): [number, number] => {
      if (isFree(b)) { const k = w.doorCellOf(b); return k < 0 ? [b.x, b.z] : [k % N, Math.floor(k / N)]; }
      return doorCells(b.kind, b.x, b.z, s, doorSide(b.kind, b.rot))[0] ?? [b.x, b.z];
    };
    const from = door(home, hs), to = door(cem, cs);
    const path = this.agents.findPath(from[1] * N + from[0], to[1] * N + to[0]) ?? [];
    const cells: [number, number][] = [from, ...path.map((c) => [c % N, Math.floor(c / N)] as [number, number])];
    if (cells.length < 2 || cells[cells.length - 1][0] !== to[0] || cells[cells.length - 1][1] !== to[1]) cells.push(to);
    // la halte : sur l'allée, un peu en avant du centre, face au monument du fond (au futur, devant le bassin)
    const cx = midX(cem), cz = midZ(cem), k = cem.age >= 5 ? 0.6 : 0.42, spot: [number, number] = [cx + f[0] * k, cz + f[1] * k];
    const gate: [number, number] = [cx + f[0] * (cs / 2 + 0.25), cz + f[1] * (cs / 2 + 0.25)];
    this.funeral.start(cells, gate, spot, Math.atan2(-f[0], -f[1]), Math.min(this.sim.age, cem.age), home.id);
    return true;
  }

  /**
   * Les anciens qui s'éteignent de vieillesse (`naturalRate`) : un habitant de moins, mené au cimetière depuis une maison
   * prise au hasard, ou pleuré par le village faute de cimetière (bien-être et soins en moins un temps)
   */
  private stepElders(gdt: number) {
    if (gdt <= 0) return;
    const w = this.world;
    this.elderDue += (gdt / this.time.dayLen) * naturalRate(w, this.sim.pop);
    if (this.elderDue < 1) return;
    this.elderDue -= 1;
    const homes = [...w.buildings.values()].filter((b) => (KINDS[b.kind]?.housing?.[b.age] ?? 0) > 0);
    if (!homes.length || !this.sim.loseOne(NATURAL.minPop)) return;
    const rest = this.burial(homes[Math.floor(Math.random() * homes.length)]);
    if (!rest) applyMourning(w);
    logDeath(w, rest, this.time.dayLen);
    this.ui.toast(naturalNews(rest), rest ? () => { const p = this.funeral.where(); if (p) this.cam.goTo(p[0], p[1], 9); } : undefined);
  }

  followIncident(key: string | null) {
    const i = key ? this.incidents().find((x) => x.key === key) : undefined;
    if (!i) { this.incidentCam = null; return; }
    if (this.mode === 'hell' || this.isleCmd) { this.ensureSurface(() => this.followIncident(key)); return; }
    // une seule chose suivie à la fois : la vue lâche l'équipe (et sa descente sous terre) ou le train
    this.follow(null); this.trainCam = null; this.citizenCam = null;
    this.incidentCam = i.key;
    // sous terre, on remonte droit sur l'incident
    if (this.mode === 'under') this.exitUnder(Math.floor(i.z) * N + Math.floor(i.x));
    this.cam.follow(i.x, i.z, 9);
  }

  /**
   * Le grand départ des colons, en carnaval : tout le village se range en deux haies le long de la route du cœur du village au
   * pas de tir (cases de route de préférence, tracé direct sans route), parmi les fanions, les musiciens, les confettis et un
   * char à plumes qui précède les colons ; ils défilent entre les haies jusqu'à la fusée. Dès que la caméra lâche la fusée qui
   * s'élève (ou qu'on ne la suit plus), la parade éclate (feu d'artifice, confettis à foison) et, quelques secondes après, le
   * voyage se montre en plein écran (le jeu attend), puis vient l'écran de fin
   */
  private stepFarewell(dt: number) {
    const a = this.expeditions.active.find((e) => e.m.farewell), ag = this.agents;
    let f = this.farewell;
    if (!a) { if (f) { ag.dismiss(f.crowd); this.farewell = null; } this.parade.stop(); return; }
    if (!f || f.id !== a.id) {
      if (f) ag.dismiss(f.crowd);
      const crowd = ag.recruit(Math.min(60, ag.available())) ?? [];
      // la route des colons : les cases que suivrait leur marche, du cœur du village au pas de tir (le tracé direct sans chemin)
      const cell = (p: number[]) => Math.min(N - 1, Math.max(0, Math.floor(p[1]))) * N + Math.min(N - 1, Math.max(0, Math.floor(p[0])));
      // (le cosmodrome sur l'île de l'allié : la foule accompagne les colons jusqu'à la navette)
      const end: [number, number] = a.air ? a.air.pad : a.dest;
      const path = ag.findPath(cell(a.base), cell(end)) ?? [];
      const route: [number, number][] = [[a.base[0], a.base[1]], ...path.slice(0, -1).map((c): [number, number] => [(c % N) + 0.5, Math.floor(c / N) + 0.5]), [end[0], end[1]]];
      const spots = this.parade.start(route, [a.base[0], a.base[1]], [end[0], end[1]], this.sim.age, crowd.length);
      f = this.farewell = { id: a.id, crowd, spots, sent: 0, rel: null, relAt: 0, voyage: false };
      this.festAt(a.base[0], a.base[1]);
      this.ui.info(`${a.m.icon} ${tr('Tout le village sort dire adieu aux colons !')}`);
    }
    // la foule gagne sa place le long de la route, quelques-uns par image (chaque trajet se calcule) ; à défaut de place, elle
    // se range en cercle près du cœur du village
    for (let n = 0; n < 6 && f.sent < f.crowd.length; n++, f.sent++) {
      const i = f.sent, sp = f.spots[i];
      if (sp) ag.memberGo(f.crowd[i], sp.x, sp.z, sp.face);
      else {
        const ang = i * 2.4, r = 2.8 + (i % 4) * 0.5, x = a.base[0] + Math.cos(ang) * r, z = a.base[1] + Math.sin(ang) * r;
        ag.memberGo(f.crowd[i], x, z, Math.atan2(a.base[0] - x, a.base[1] - z));
      }
    }
    for (let i = 0; i < f.sent; i++) if (ag.memberDone(f.crowd[i])) ag.partyAct([f.crowd[i]], 'cheer');
    // la caméra lâche la fusée qui s'élève : elle va voir la parade, et la fête éclate
    const k = a.phase === 'work' ? a.t / Math.max(1, a.c.work + a.extra) : 0;
    if (f.rel === null && a.phase === 'work' && (k >= L_LIFT + 0.07 || (k >= L_LIFT && this.following !== a.id))) {
      f.rel = a.t; f.relAt = performance.now();
      if (this.following === a.id && this.mode === 'surface') {
        this.follow(null);
        const [mx, mz] = this.parade.middle();
        this.cam.goTo(mx, mz, Math.min(40, Math.max(18, this.parade.length * 0.8)));
      }
      this.festAt(a.base[0], a.base[1]);
      this.festAt(a.base[0], a.base[1]);
    }
    const lead = ag.partyPositions(a.party)[0];
    this.parade.update(dt, lead ? [lead[0], lead[1]] : null, f.rel !== null ? 1 : a.phase === 'gather' ? 0.3 : 0.6);
    // quelques secondes de parade, puis le grand voyage, plein écran et en temps réel, puis le récit (l'écran de fin)
    if (!f.voyage && a.phase === 'work' && f.rel !== null && ((a.t - f.rel >= PARADE_G && performance.now() - f.relAt >= PARADE_MS) || k >= 0.92 || a.t >= (a.c.work + a.extra) * L_GONE)) {
      f.voyage = true;
      const was = this.time.paused;
      this.time.paused = true;
      showVoyage(uiRoot, a.c.variant === 'warp', () => { this.expeditions.landNow(a); this.time.paused = was; });
    }
  }

  /** La foule de la fête de la victoire : des habitants se rassemblent autour de (x, z), bras levés ; false : ils rentrent */
  private kingCrowd(on: boolean, x: number, z: number) {
    const ag = this.agents;
    if (!on) { if (this.endCrowd.length) { ag.dismiss(this.endCrowd); this.endCrowd = []; } return; }
    if (this.endCrowd.length) return;
    this.endCrowd = ag.recruit(Math.min(28, ag.available())) ?? [];
    this.endCrowd.forEach((id, i) => {
      const a = i * 2.4, r = 2.4 + (i % 4) * 0.7, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      ag.memberGo(id, px, pz, Math.atan2(x - px, z - pz));
    });
  }

  /**
   * Mode développeur : le ciel de nuit à la demande. `__game.skyShow('aurora')` (aurore boréale), `'shower'` (nuit des étoiles
   * filantes), `'star'` (une étoile filante tout de suite), `'off'` (rien cette nuit) ; de jour, la nuit tombe d'un coup et le
   * ciel se dégage. Le jeu doit tourner (en pause, tout reste figé)
   */
  skyShow(kind: SkyShowKind = 'aurora') {
    if (kind !== 'off') {
      if (this.env.daylight > 0.15) this.time.hour = 22;
      if (this.env.weatherKind !== 'clear' || this.env.wantKind !== 'clear') { this.env.manualWeather = null; this.env.wantKind = 'clear'; }
    }
    this.nightSky.force(kind, this.time);
  }

  /**
   * La première bataille navale entre les îles rivales : une notification, une seule fois par partie (retenue dans le
   * navigateur, rien dans la sauvegarde) ; aucune si on la regarde déjà
   */
  /** Carte pirate : un navire des Écumeurs coulé dans une escarmouche rapporte un peu d'or (`RAIDER_GOLD`) */
  private raiderSunk(people: People, x: number, z: number, seen: boolean) {
    if (!pirateTale() || people !== REAVERS || this.world.diplo.conflict !== 'open') return;
    this.world.gold += RAIDER_GOLD;
    this.ui.toast(tr('🏴 Un navire pillard coulé au large : {n} or.', { n: RAIDER_GOLD }), seen ? undefined : () => this.ensureSurface(() => { this.follow(null); this.cam.goTo(x, z, 40); }), 'notice');
  }

  private firstSkirmish(x: number, z: number, seen: boolean) {
    const key = `ceionia.escarmouche.${this.world.mapId}.${this.world.seed}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { return; }
    if (seen) return;
    this.ui.toast(tr('Une escarmouche au large des îles rivales… Cliquez ici pour la voir.'), () => this.ensureSurface(() => { this.follow(null); this.cam.goTo(x, z, 40); }), 'action');
  }

  /**
   * Mode développeur : une escarmouche entre les îles rivales tout de suite (`__game.skirmish('naval')` ou `'raid'`), la caméra
   * sur son point de départ ; `__game.seeSkirmish()` suit l'action. Faux sans archipel ou hors guerre
   */
  skirmish(kind?: 'naval' | 'raid') {
    const ok = this.naval.trigger(kind, this.sim.age);
    if (ok) this.seeSkirmish();
    return ok;
  }
  seeSkirmish() { const f = this.naval.focus(); if (f) { this.follow(null); this.cam.goTo(f[0], f[1], Math.max(30, Math.min(this.cam.dist, 45))); } }
  /** L'état du conflit entre les îles rivales (à brancher sur la diplomatie) : en cours, paix, guerre gagnée, traité */
  setConflict(state: ConflictState) { this.naval.state = state; }

  /** Mode développeur : rejoue la cinématique de fin du volet militaire (`__game.playKingdomEnd()`), depuis les Enfers (tous les plans) ou la surface */
  playKingdomEnd() { this.kingStage.playEnd(true); }

  private stepKingCrowd() {
    for (const id of this.endCrowd) if (this.agents.memberDone(id)) this.agents.partyAct([id], 'cheer');
  }

  /** Pose les trophées sur la grande place (sauf ceux qui attendent leur cinématique) */
  /**
   * Ce que la préparation de l'âge suivant doit faire (`AgePrep`) : l'âge visé et l'état des bâtiments, ou null. Seulement en
   * surface, hors bac à sable (l'âge s'y choisit librement), quand les conditions du passage sont réunies
   */
  private ageToPrep(): string | null {
    const next = this.sim.age + 1;
    if (next >= AGES.length || this.world.sandbox || this.warming || this.mode !== 'surface' || !this.sim.ready) return null;
    // (pas la version du monde : elle bouge sans cesse, la végétation pousse, et chaque relance repartirait du début)
    const w = this.world;
    return `${next}|${w.buildings.size}|${w.nextId}`;
  }

  /** Les vignettes de la barre de construction à l'âge `age` (celles qui changent, et celles qui apparaissent), puis les modèles des bâtiments */
  private *prepAge(age: number): Generator<void, void, void> {
    for (const k of KIND_ORDER) {
      const d = KINDS[k];
      if (d.minAge > age + 1 || (d.maxAge !== undefined && age > d.maxAge)) continue;
      if (this.thumbs.prepare(k, Math.max(age, d.minAge))) yield;
    }
    yield* this.buildings.prepareAge(age);
  }

  private syncTrophies() {
    const c = this.villageCenter(), plaza = c ? this.plazaNear(c[0], c[1]) : null;
    this.trophies.sync(plaza, trophiesWon(this.world.exp).filter((id) => !this.trophyStage.hidden(id)));
    // le bâton du fondateur, sur la même place (le royaume tombé, il est repris quoi qu'il arrive)
    this.world.staff = staffNow(this.world.staff ?? 'home', hellFallen(this.world));
    // (pendant le vol, la place le montre encore : la cinématique l'anime à part)
    this.founderStaff.sync(plaza, this.staffStage?.playing ? 'home' : this.world.staff);
  }

  /** l'outil que la cinématique d'un trophée a posé, rendu à sa fin */
  private trophyTool: { t: ToolId; k: KindId } | null = null;

  /** Ce que le jeu montre ou fait, pour la cinématique d'un trophée (voir `cineCalm`, trophyCine.ts) */
  private trophyCalm(banner = true) {
    return cineCalm({
      loading: !!this.warming || !!document.getElementById('loadScreen'),
      away: this.mode !== 'surface' || this.isleCmd || this.fading || this.revealing || this.voyageStage.playing,
      placing: this.tools.pressing || !!this.railEdit || !!this.powerEdit || !!this.islePlace || this.command.active,
      window: !!this.ui.root.querySelector('.overlay:not(#menu)') || this.portalChoice.visible || this.worldChoice.visible || !!document.querySelector('#warAlert.show'),
      other: this.kingStage.playing || !!this.staffStage?.playing || document.body.classList.contains('photo') || document.hidden || !!this.ageShot,
      banner: !!document.querySelector('#banner.show'),
      notice: this.ui.popupShowing(),
    }, banner);
  }

  /** La grande place du village (le lieu de rencontre de 3 × 3, sans entrée) la plus proche de (x, z), s'il y en a une */
  plazaNear(x: number, z: number): Building | null {
    let best: Building | null = null, bd = Infinity;
    for (const b of this.world.buildings.values()) {
      const s = sizeOf(b);
      if (b.kind !== 'gather' || s < 3) continue;
      const d = Math.hypot(midX(b) - x, midZ(b) - z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  /** La fête du village : sur la grande place s'il y en a une (et au feu du clan, à la Préhistoire), sinon près de (x, z) */
  festAt(x: number, z: number) {
    const b = this.plazaNear(x, z);
    this.fest.start(x, z, this.sim.age, b ? { x0: midX(b) - sizeOf(b) / 2, z0: midZ(b) - sizeOf(b) / 2, size: sizeOf(b), fire: b.age === 0 } : null);
  }

  /** La vue s'est éloignée du cœur du village, où la ramène « Retourner au village » (en surface seulement) */
  private awayFromHome() {
    const c = this.mode === 'surface' ? this.villageCenter() : null;
    if (!c) return false;
    const v = this.cam.view(), p = new THREE.Vector3(c[0], this.world.surfaceAt(c[0], c[1]), c[1]).project(this.cam.camera);
    return awayFromHome(Math.hypot(v.x - c[0], v.z - c[1]), v.dist, p.z < 1 ? p : null, this.homeBtn.shown);
  }

  /** Le cœur du village : le milieu de ses bâtiments (la médiane, qu'un avant-poste lointain ne décale pas) */
  villageCenter(): [number, number] | null {
    const bs = [...this.world.buildings.values()];
    if (!bs.length) return null;
    const mid = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
    return [mid(bs.map((b) => midX(b))), mid(bs.map((b) => midZ(b)))];
  }

  /**
   * Ramène la vue sur le village ; si elle y est déjà (arrivée, pas en chemin), passe à la vue d'ensemble, sauf `overview`
   * faux (le bouton « Retourner au village » : un second clic pendant le trajet montrait toute l'île). La vue cesse de suivre
   * quoi que ce soit
   */
  goHome(overview = true) {
    if (this.mode === 'hell' || this.isleCmd) { this.ensureSurface(() => this.goHome(overview)); return; }
    // la vue suivait quelque chose : elle revient au village, même si l'équipe en partait à peine
    const tracked = this.following !== null || this.trainCam !== null || this.incidentCam !== null || this.citizenCam !== null;
    this.follow(null); this.trainCam = null; this.incidentCam = null; this.citizenCam = null;
    if (this.mode === 'under') { this.exitUnder(); return; }
    const c = this.villageCenter(), v = this.cam.view();
    if (!c || (overview && !tracked && this.cam.settled() && Math.hypot(v.x - c[0], v.z - c[1]) < 2 && v.dist < VILLAGE_DIST * 1.2)) { this.cam.reset(); return; }
    this.cam.goTo(c[0], c[1], VILLAGE_DIST);
  }

  /** La caméra suit le train de cette ligne (jusqu'à ce qu'on fasse glisser la vue) */
  followTrain(line: number) {
    const train = this.railway.trains.get(line), p = train ? this.railway.trainAt(train) : null;
    if (!p) return;
    if (this.mode === 'hell' || this.isleCmd) { this.ensureSurface(() => this.followTrain(line)); return; }
    // une seule chose suivie à la fois
    this.follow(null); this.incidentCam = null; this.citizenCam = null;
    if (this.mode === 'under') this.exitUnder(Math.floor(p[1]) * N + Math.floor(p[0]));
    this.trainCam = line;
    this.cam.follow(p[0], p[1], 14);
  }

  /** Où est cet habitant (ou Damaris, ou le grand arbre : identifiants négatifs, `render/giantTree.ts`) */
  citizenPos(id: number): [number, number] | null { return id < 0 ? this.giantView.posOf(id) : this.agents.posOf(id); }

  /** La caméra suit cet habitant (null : elle le lâche) ; la vue s'approche s'il le faut */
  followCitizen(id: number | null) {
    if (id === null) { this.citizenCam = null; return; }
    const p = this.citizenPos(id);
    if (!p || this.mode !== 'surface' || this.isleCmd) return;
    this.follow(null); this.trainCam = null; this.incidentCam = null;
    this.citizenCam = id;
    this.cam.follow(p[0], p[1], 9);
  }

  // ---------- Tracer une ligne de chemin de fer ----------

  /** Commence une ligne à partir de cette gare, ou reprend une ligne existante (ses arrêts, le tracé de sa voie) */
  startRailEdit(from: { stop?: number; line?: number }) {
    if (this.mode === 'hell' || this.isleCmd) { this.ensureSurface(() => this.startRailEdit(from)); return; }
    if (this.powerEdit) this.powerCancel();
    const l = from.line !== undefined ? this.world.lines.find((x) => x.id === from.line) : undefined;
    const used = new Set(this.world.lines.map((x) => x.color));
    this.railEdit = l ? { stops: [...l.stops], line: l.id, color: l.color, via: l.stops.slice(1).map((_, i) => [...(l.via?.[i] ?? [])]) }
      : { stops: from.stop !== undefined ? [from.stop] : [], line: null, color: LINE_COLORS.find((c) => !used.has(c)) ?? LINE_COLORS[0], via: [] };
    this.tools.setTool('none');
    this.tools.select(null);
    this.tools.pickStop = (b) => this.railPick(b);
    this.tools.picking = true;
    this.ui.update();
  }

  /** Un clic pendant le tracé : une gare s'ajoute aux arrêts (recliquer le dernier le retire) */
  railPick(b: Building | undefined) {
    const e = this.railEdit;
    if (!e || !b) return;
    if (e.stops[e.stops.length - 1] === b.id) { this.railUndo(); audio.sfxClick(); return; }
    if (e.stops.includes(b.id)) { this.ui.toast(tr('{name} est déjà sur la ligne.', { name: this.railway.stopName(b) })); return; }
    if (!this.railway.stopOf(b)) {
      this.ui.toast(tr('Cliquez une gare.'));
      return;
    }
    e.stops.push(b.id);
    if (e.stops.length > 1) e.via.push([]);
    audio.sfxClick();
    this.ui.update();
  }

  /** Retire le dernier arrêt de la ligne en cours de tracé (et les points de passage du tronçon qui y menait) */
  railUndo() {
    const e = this.railEdit;
    if (!e?.stops.length) return;
    e.stops.pop();
    e.via.length = Math.max(0, e.stops.length - 1);
    this.ui.update();
  }

  /** Le tracé de la voie redevient automatique : plus aucun point de passage */
  railAuto() {
    const e = this.railEdit;
    if (!e) return;
    e.via = e.via.map(() => []);
    audio.sfxClick();
    this.ui.update();
  }

  /** Ce qui empêche de valider le tracé de la voie (null : rien) */
  railTrouble() { return this.trackEdit.trouble(); }

  /** Valide la ligne tracée : le train s'y met en route ; un tronçon qui ne passe pas par les points choisis est refusé */
  railFinish() {
    const e = this.railEdit;
    if (!e || e.stops.length < 2) return;
    const r = this.railway, twin = r.sameAs(e.stops, e.line ?? undefined), trouble = this.trackEdit.trouble();
    if (twin) { this.ui.toast(tr('🚂 Ce parcours existe déjà ({line}) : sur une voie unique, un seul train peut y rouler.', { line: r.lineLabel(twin) })); return; }
    if (trouble) { this.ui.toast(`🚂 ${trouble}`); return; }
    this.railCancel();
    if (e.line !== null) r.setStops(e.line, e.stops, e.via); else r.addLine(e.stops, e.via);
    const l = e.line !== null ? this.world.lines.find((x) => x.id === e.line) : this.world.lines[this.world.lines.length - 1], train = l ? r.trains.get(l.id) : undefined;
    audio.sfxPlace();
    const line = l ? r.lineLabel(l) : '';
    this.ui.toast(train?.why ? `🚂 ${train.why}` : e.line !== null ? tr('🚂 Ligne modifiée : {line}.', { line }) : tr('🚂 Ligne ouverte : {line}.', { line }));
    this.ui.update();
  }

  railCancel() {
    this.railEdit = null;
    this.tools.picking = false;
    this.ui.update();
  }

  // ---------- Tirer une ligne électrique depuis une centrale (voir src/sim/power.ts) ----------

  /** Commence une ligne depuis cette centrale, ou reprend une ligne existante */
  startPowerEdit(from: { plant?: number; line?: number }) {
    if (this.mode === 'hell' || this.isleCmd) { this.ensureSurface(() => this.startPowerEdit(from)); return; }
    if (this.railEdit) this.railCancel();
    const l = from.line !== undefined ? this.world.power.find((x) => x.id === from.line) : undefined;
    if (l) this.powerEdit = { stops: l.stops.filter((id) => this.world.buildings.has(id)), line: l.id };
    else if (from.plant !== undefined) this.powerEdit = { stops: [from.plant], line: null };
    else return;
    this.tools.setTool('none');
    this.tools.select(null);
    this.tools.pickStop = (b) => this.powerPick(b);
    this.tools.picking = true;
    this.ui.update();
    // (le chapitre du courant : la vue montre la centrale et les trois bâtiments les plus proches à raccorder, sous le panneau du
    // tracé, sinon leurs anneaux dorés restaient hors de l'écran ou cachés, retour du 13 déc. 2026)
    if (this.tutorial.chapterOn === 'power' && from.plant !== undefined) {
      const p = this.world.buildings.get(from.plant);
      if (p) {
        const d = (b: Building) => Math.hypot(b.x - p.x, b.z - p.z);
        this.railLook([p.id, ...this.powerCands().filter((b) => d(b) < 40).sort((a, c) => d(a) - d(c)).slice(0, 3).map((b) => b.id)]);
      }
    }
  }

  /** Un clic pendant le tracé : le bâtiment se raccorde à la suite (recliquer le dernier le retire) */
  powerPick(b: Building | undefined) {
    const e = this.powerEdit;
    if (!e || !b) return;
    if (e.stops.length > 1 && e.stops[e.stops.length - 1] === b.id) { this.powerUndo(); audio.sfxClick(); return; }
    if (e.stops.includes(b.id)) { this.ui.toast(tr('⚡ {name} est déjà sur la ligne.', { name: powerName(b) })); return; }
    const why = pickWhy(this.world, e.stops, b, e.line);
    if (why) { audio.sfxDeny(); this.ui.toast(`⚡ ${why}`); return; }
    e.stops.push(b.id);
    audio.sfxClick();
    this.ui.update();
  }

  /** Les bâtiments qu'on peut encore raccorder à la ligne en cours de tracé (mis en valeur sur la carte) */
  powerCands() {
    const e = this.powerEdit;
    if (!e) return [];
    return [...this.world.buildings.values()].filter((b) => !e.stops.includes(b.id) && !pickWhy(this.world, e.stops, b, e.line));
  }

  /** Retire le dernier bâtiment de la ligne en cours de tracé (la centrale reste) */
  powerUndo() {
    const e = this.powerEdit;
    if (!e || e.stops.length < 2) return;
    e.stops.pop();
    this.ui.update();
  }

  /** Valide la ligne tracée : les bâtiments raccordés produisent plus dès maintenant */
  powerFinish() {
    const e = this.powerEdit, w = this.world;
    if (!e || e.stops.length < 2) return;
    this.powerCancel();
    const old = e.line !== null ? w.power.find((x) => x.id === e.line) : undefined;
    if (old) old.stops = [...e.stops];
    else w.power.push({ id: Math.max(0, ...w.power.map((x) => x.id)) + 1, stops: [...e.stops] });
    w.powerVersion++;
    audio.sfxPlace();
    const n = e.stops.length - 1;
    this.ui.toast(old ? tr('⚡ Ligne modifiée. Raccordés : {n}.', { n }) : n > 1 ? tr('⚡ Ligne tirée : {n} bâtiments raccordés.', { n }) : tr('⚡ Ligne tirée : un bâtiment raccordé.'));
    this.ui.update();
  }

  /** Abandonne le tracé (rien ne change) */
  powerCancel() {
    this.powerEdit = null;
    this.tools.picking = false;
    this.tools.pickStop = (b) => this.railPick(b);
    this.ui.update();
  }

  /** Retire une ligne électrique : ses bâtiments ne sont plus raccordés */
  removePower(id: number) {
    const w = this.world, i = w.power.findIndex((x) => x.id === id);
    if (i < 0) return;
    w.power.splice(i, 1);
    w.powerVersion++;
    this.ui.update();
  }

  /** Les lignes qui partent de cette centrale */
  powerLinesOf(plant: Building): PowerLine[] { return isPlant(plant) ? this.world.power.filter((l) => l.stops[0] === plant.id) : []; }

  // ---------- Le guidage de la première ligne (voir src/ui/tutorialRail.ts) ----------

  /** les gares du village, dans l'ordre où elles ont été bâties */
  private stationList() { return [...this.world.buildings.values()].filter(isStation).sort((a, b) => a.id - b.id); }

  /**
   * La gare à cliquer : sans tracé, la gare centrale (ou la première) ; pendant le tracé, la plus proche du dernier arrêt
   * parmi celles qu'on peut encore ajouter ; null s'il n'y en a pas
   */
  railNextStop(): number | null {
    const st = this.stationList(), e = this.railEdit;
    if (!e?.stops.length) return (st.find((b) => b.kind === 'terminal') ?? st[0])?.id ?? null;
    const last = this.world.buildings.get(e.stops[e.stops.length - 1]);
    const free = st.filter((b) => !e.stops.includes(b.id) && !!this.railway.stopOf(b));
    if (!last || !free.length) return null;
    const d = (b: Building) => Math.hypot(b.x - last.x, b.z - last.z);
    return free.sort((a, b) => d(a) - d(b))[0].id;
  }

  /**
   * La vue va sur ces bâtiments, tous à l'écran et plutôt dans le bas : le panneau du tracé, en haut au milieu, cachait la
   * gare suivante (le centre de la vue est poussé un peu plus loin, dans le sens où l'on regarde)
   */
  railLook(ids: number[]) {
    const bs = ids.map((id) => this.world.buildings.get(id)).filter((b): b is Building => !!b);
    if (!bs.length || this.mode !== 'surface' || this.isleCmd) return;
    const xs = bs.flatMap((b) => [b.x, b.x + sizeOf(b)]), zs = bs.flatMap((b) => [b.z, b.z + sizeOf(b)]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const span = Math.max(x1 - x0, z1 - z0), dist = Math.min(80, Math.max(24, span * 1.8 + 12));
    const c = this.cam.camera.position, t = this.cam.target, fx = t.x - c.x, fz = t.z - c.z, f = Math.hypot(fx, fz) || 1, k = dist * 0.07;
    this.trainCam = null;
    this.cam.goTo((x0 + x1) / 2 + (fx / f) * k, (z0 + z1) / 2 + (fz / f) * k, dist);
  }

  /**
   * « Relier pour moi » : les deux gares les plus proches dont la voie passe (et pas déjà reliées), la gare centrale en
   * premier ; le tracé s'ouvre avec elles, la vue les montre, il ne reste qu'à valider. Faux : aucune paire ne se relie
   */
  railForMe(): boolean {
    const st = this.stationList(), first = st.find((b) => b.kind === 'terminal')?.id ?? null;
    const pairs = stationPairs(st.map((b) => ({ id: b.id, x: b.x, z: b.z, size: sizeOf(b) })), first);
    for (const [a, b] of pairs.slice(0, 8)) {
      const A = this.world.buildings.get(a.id), B = this.world.buildings.get(b.id);
      if (!A || !B || this.railway.sameAs([a.id, b.id]) || !this.railway.plan(A, B, [])?.seg) continue;
      this.startRailEdit({ stop: a.id });
      const e = this.railEdit;
      if (!e) return false;
      e.stops.push(b.id);
      e.via.push([]);
      audio.sfxClick();
      this.railLook([a.id, b.id]);
      this.ui.update();
      return true;
    }
    this.ui.toast(tr('🚂 Aucune paire de gares ne se relie : posez une gare plus près, sur un terrain plat.'));
    return false;
  }

  /**
   * Le premier bâtiment posé qui a son petit chapitre (l'école : ses recherches, la centrale : ses lignes) le lance, une fois,
   * sans couper un autre chapitre ni la partie guidée du début. `tipFor` : ce bâtiment, que le marqueur doré montre
   */
  private tipFor: number | null = null;
  private buildTip(b: Building) {
    const id = b.kind === 'school' ? 'school' : b.kind === 'powerplant' ? 'power' : null;
    if (!id || this.world.sandbox || this.tutorial.chapterOn || this.mode !== 'surface' || this.isleCmd) return;
    this.tipFor = b.id;
    if (!this.tutorial.chapter(id)) this.tipFor = null;
  }

  /** le marqueur doré du guidage : la gare qu'il montre (null : aucune), et les trains déjà partis une fois */
  private railPin: number | null = null;
  private railPinEl: HTMLElement | null = null;
  private railRan = new Set<number>();
  /** Pose le marqueur doré sur ce bâtiment (null : l'ôte) ; rend l'élément s'il est à l'écran, que la bulle entoure */
  private railPinAt(id: number | null): Element | null {
    this.railPin = id;
    this.placeRailPin();
    const el = this.railPinEl;
    return id !== null && el && el.style.display !== 'none' ? el : null;
  }

  /** Le marqueur suit sa gare à chaque image ; hors de l'écran, ou le guidage caché, il disparaît */
  private placeRailPin() {
    let el = this.railPinEl;
    const b = this.railPin === null ? undefined : this.world.buildings.get(this.railPin);
    const on = !!b && (this.tutorial.chapterOn === 'rail' || this.tutorial.chapterOn === 'school' || this.tutorial.chapterOn === 'power') && this.tutorial.active && this.mode === 'surface' && !this.isleCmd
      // (caché sous une fenêtre ouverte, comme la bulle : il flottait sur le récit du mammouth, essai des Enfers B1)
      && !this.ui.root.querySelector('.overlay');
    if (!on && !el) return;
    if (!el) {
      el = this.railPinEl = document.createElement('div');
      el.id = 'railPin';
      el.innerHTML = '<i></i>';
      uiRoot.appendChild(el);
    }
    const s = b ? sizeOf(b) : 0, p = on ? this.toScreen(new THREE.Vector3(midX(b!), this.world.hAt(midX(b!), midZ(b!)) + 0.6, midZ(b!))) : null;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!p || p[0] < 0 || p[1] < 0 || p[0] > W || p[1] > H) { el.style.display = 'none'; return; }
    const r = canvas.getBoundingClientRect(), d = Math.max(48, Math.min(170, (s * 900) / Math.max(8, this.cam.dist)));
    el.style.display = '';
    el.style.width = el.style.height = `${d}px`;
    el.style.left = `${r.left + p[0] - d / 2}px`;
    el.style.top = `${r.top + p[1] - d / 2}px`;
  }

  /**
   * Le guidage de la première ligne se lance de lui-même, une fois : à l'âge industriel, dans un village sans ligne qui a sa
   * briqueterie (ou déjà une gare), à la surface, sans fenêtre ouverte ni autre chapitre en cours. Une partie qui a déjà une
   * ligne ne le voit pas
   */
  private watchRail() {
    const w = this.world, c = this.sim.counts;
    if (this.tutorial.chapterOn || this.mode !== 'surface' || this.isleCmd) return;
    if (!railWanted({ sandbox: w.sandbox, age: this.sim.age, lines: w.lines.length, kiln: c.brickworks ?? 0, stations: (c.terminal ?? 0) + (c.station ?? 0) + (c.maglev ?? 0), railway: w.exp.done.includes('railway') })) return;
    if (this.ui.root.querySelector('.overlay')) return;
    this.tutorial.chapter('rail');
  }

  /** « Me guider pas à pas » (onglet Chemin de fer) : le guidage de la première ligne reprend du début */
  railGuide() {
    if (this.world.sandbox) return;
    this.tutorial.replay('rail');
  }

  /** La caméra suit l'expédition donnée (null : elle redevient libre) */
  /** la vue suivie garde sa distance (au départ d'une expédition : pas de gros plan d'office) */
  private followFar = false;
  follow(id: number | null, far = false) {
    const a = this.expeditions.active.find((e) => e.id === id);
    // l'équipe est au village : depuis les Enfers (ou le commandement de l'île), la vue remonte d'abord
    if (a && (this.mode === 'hell' || this.isleCmd)) { this.ensureSurface(() => this.follow(id, far)); return; }
    this.following = a ? a.id : null;
    // une seule chose suivie à la fois : suivre l'équipe lâche le train et l'incident
    if (a) { this.trainCam = null; this.incidentCam = null; this.citizenCam = null; }
    // on cesse de suivre : la vue reste où elle est
    if (!a) return;
    this.followPhase = ''; this.followLast = null; this.followSm = null; this.followRaw = null; this.followFar = far;
    if (this.mode === 'under') {
      // depuis le monde souterrain : la vue remonte retrouver l'équipe (aucune ne descend plus dans les galeries)
      this.exitUnder();
      return;
    }
    // assez près pour voir l'équipe (de petits personnages) ; on se rapproche encore quand elle arrive sur place
    const p = this.agents.partyPositions(a.party)[0];
    if (p) this.cam.follow(p[0], p[1], far ? undefined : 10);
  }
  get disasters() { return this.world.disasters; }

  /**
   * Qualité graphique : halo (haute), brume (haute et normale), densité des particules ; finesse de l'image (pixels par point
   * d'écran, plafonnée), taille de la carte des ombres, distance d'affichage des bêtes et des arbres détaillés
   */
  private applyQuality() {
    const q = this.quality;
    // en « Auto », on part de la qualité haute (réduite sur un petit écran tactile) et le contrôleur descend par paliers ; de
    // même depuis « Réduite » choisie à la main (avant le 22 déc. 2026, elle ne baissait plus rien). Haute et Normale restent telles quelles
    const p = this.gfx = q === 'auto' ? paramsAt(coarse || this.light ? 'low' : 'high', this.adaptive.level) : paramsAt(q, q === 'low' ? this.adaptive.level : 0);
    this.atmosphere.mistEnabled = p.mist;
    // brume des montagnes : moins de pas de marche en qualité normale, coupée avec la brume en qualité réduite
    this.atmosphere.mountainSteps = p.density >= 1 ? MTN_STEPS.high : MTN_STEPS.medium;
    this.life.density = p.density;
    this.streams.density = p.density;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? Math.max(p.pixelRatio, 1) : p.pixelRatio));
    this.glow?.setSize(innerWidth, innerHeight);
    this.env.setShadowSize(p.shadowSize);
    this.env.setShadows(p.shadows);
    this.fauna.detail = p.faunaDetail;
    this.fauna.frugal = p.frugal;
    this.fauna.share = p.beasts;
    this.veg.grass = p.grass;
    this.terrain.recolorMs = p.frugal ? 1 : 2;
    this.agents.detail = p.faunaDetail;
    this.patrolView.detail = p.faunaDetail;
    this.houndView.detail = p.faunaDetail;
    this.giantView.detail = p.faunaDetail;
    this.sentinelView.detail = p.faunaDetail;
    for (const v of this.postWalkViews) v.detail = p.faunaDetail;
    this.veg.lodDist = p.vegLod;
    // (en Réduite, les bâtiments détaillés restent de loin à la vue d'une partie chargée, 30 cases : 0,6 × 32 = 19)
    this.buildings.lodDist = p.frugal ? p.vegLod * 0.6 : p.vegLod;
    this.blightView.density = p.density;
    this.blightView.mist = p.mist;
    this.nightSky.density = p.density;
    setFxDensity(p.density);
    // (pas pendant le chargement : `prepare` s'en occupe sous son écran)
    if (p.glow && !this.nightReady && this.loadStats.programs > 0) void this.prepNight();
  }

  /**
   * La contamination de l'île du portail (quelques fois par seconde) : quand elle change (défense posée, vague repoussée, zone
   * conquise, portail ouvert, nouvelle partie), la teinte du sol et la végétation de l'île se refont une fois, les décors aussi
   */
  private syncBlight(dt: number) {
    // (la cinématique de fin du volet militaire lève la contamination elle-même, devant la caméra)
    if (this.kingStage.holdingBlight()) return;
    if ((this.blightT -= dt) > 0) return;
    this.blightT = 0.5;
    const w = this.world, b = isleBlight(w, this.war.conqueredZones());
    this.blightView.set(b);
    // (sans la version du relief : refaire l'île la change, on tournerait en rond)
    const key = b ? b.key : '';
    if (key === this.blightKey) return;
    this.blightKey = key;
    this.terrain.setBlight(b);
    this.veg.blight = b;
    const p = w.portal;
    if (p) {
      // une seule passe sur les sommets de l'île (teintes seules, le relief n'a pas bougé), puis ses tuiles de végétation
      const R = Math.ceil(p.r + 4), rect: [number, number, number, number] = [Math.max(0, p.x - R), Math.max(0, p.z - R), Math.min(N - 1, p.x + R), Math.min(N - 1, p.z + R)];
      this.terrain.update(this.season, rect, true);
      w.markVeg(...rect);
      this.veg.rebuild(this.season);
    }
  }

  /** L'image compte-t-elle pour juger si la partie rame ? Ni onglet caché, ni chargement, ni fenêtre ouverte, ni cinématique */
  private fairFrame() {
    return !document.hidden && this.mode === 'surface' && !document.getElementById('loadScreen') && !document.body.classList.contains('cinematic') && !this.voyageStage.playing && !this.ui.menuOpen();
  }

  /** Le réglage « Auto » juge chaque image : s'il change de palier, les réglages suivent (sans à-coup visible) */
  private adapt(frameMs: number, fair: boolean) {
    if (this.quality !== 'auto' && this.quality !== 'low') return;
    // la partie rame dès ses premières secondes : le mode léger tout de suite (un réglage choisi à la main n'est jamais touché)
    if (this.quality === 'auto' && !this.light && !coarse && this.lightStart.watching && this.lightStart.step(frameMs, fair)) {
      this.light = true;
      this.adaptive = newAdaptive();
      this.applyQuality();
      saveSettings(this.settings());
      this.ui.toast(tr('Le jeu ramait sur cet ordinateur : il passe en mode léger, avec un peu moins d’herbe et de bêtes. Cliquez ici pour choisir vous-même.'), () => this.ui.openSettings('look'));
      return;
    }
    if (document.hidden) return;
    const l = this.adaptive.step(frameMs, fair);
    if (l < 0) return;
    this.applyQuality();
    saveSettings(this.settings());
  }

  /** Sons de l'environnement autour du point visé : plus forts quand la caméra est proche */
  private ambience() {
    const w = this.world, f = this.cam.target, zoom = Math.min(1, Math.max(0.15, 1.3 - this.cam.dist / 70));
    const [stream, cascade] = this.streams.nearness(f);
    const cx = Math.min(N - 1, Math.max(0, Math.floor(f.x))), cz = Math.min(N - 1, Math.max(0, Math.floor(f.z)));
    const coast = 1 - Math.min(1, Math.max(0, (w.waterDist[w.ci(cx, cz)] - 1) / 6));
    return { stream: stream * zoom, cascade: cascade * zoom, coast: coast * zoom, fire: Math.max(this.life.fireNear(f), this.fires.nearness(f.x, f.z)) * zoom, alt: Math.max(0, w.hAt(f.x, f.z)), frogs: this.fauna.frogsNear(f.x, f.z, 9) * zoom };
  }

  /** Bruitages de proximité : les sources autour du point visé (au village seulement), leur place à l'écran */
  private syncSpots(surface: boolean) {
    const w = this.world, f = this.cam.target;
    if (!surface || this.isleCmd) { audio.spots([], []); return; }
    if (this.volcanoV !== w.version) {
      this.volcanoV = w.version;
      this.volcanoCells = [];
      for (let k = 0; k < N * N; k++) if (w.veg[k] === VEG_VOLCANO) this.volcanoCells.push(k);
    }
    const spots = buildingSpots(w.buildings.values(), f.x, f.z);
    for (const k of this.volcanoCells) {
      const x = (k % N) + 0.5, z = Math.floor(k / N) + 0.5;
      if (Math.abs(x - f.x) < 45 && Math.abs(z - f.z) < 45) spots.push({ kind: 'volcano', x, z });
    }
    const env = this.env, list = pickVoices(spots, f.x, f.z, this.cam.dist, { daylight: env.daylight, rain: env.rainK, winter: this.time.season === 3 }, coarse ? 1 : 2);
    const v = this.spotV;
    audio.spots(list, list.map((s) => { v.set(s.x, w.hAt(s.x, s.z), s.z).project(this.cam.camera); return Math.max(-1, Math.min(1, v.x)) * 0.7; }));
  }
  private spotV = new THREE.Vector3();

  /**
   * Fait l'action au village : depuis les Enfers ou le commandement de l'île, on remonte d'abord (fondu), puis elle s'exécute une
   * fois. `keepIsle` : on reste au commandement de l'île (aller sur l'île, y commander)
   */
  ensureSurface(then: () => void, keepIsle = false) { this.surfaceGate.ensure(then, keepIsle); }

  /**
   * Le joueur a la main sur la carte : un outil en main (bâtiment, route, pinceau…), un tracé de ligne, ou un appui sur la carte
   * il y a moins de `HANDS_MS`. La vue ne part alors pas d'elle-même (éruption, guide) : un message y mène. Elle partait en
   * pleine pose, et le clic suivant tombait ailleurs (testeurs v6)
   */
  /**
   * Le joueur est au milieu d'un geste sur la carte : une pose à moitié faite, un tracé commencé, ou un appui sur la carte il y a
   * moins de `GESTURE_MS`. Récits et décisions d'expédition attendent : ils s'ouvraient sous le clic, le mangeaient et lâchaient
   * l'outil (Karim, v6)
   */
  midGesture() { return this.tools.midGesture || performance.now() - this.cam.lastDown < GESTURE_MS; }

  handsBusy() { return this.tools.tool !== 'none' || this.tools.picking || !!this.railEdit || !!this.powerEdit || performance.now() - this.cam.lastDown < HANDS_MS; }

  /** Réveille le volcan de la case donnée : éruption, grondement et animaux qui détalent */
  erupt(cell: number) {
    if (!this.eruptions.start(cell)) return;
    audio.sfxEruption(ERUPTION_DUR);
    this.ui.info(tr('Le volcan entre en éruption !'));
    // la première éruption de la partie : la vue file sur le volcan pour ne pas la manquer
    // (pas depuis les Enfers ni le commandement de l'île : la vue n'y est pas arrachée, le message mène au volcan)
    // (pas en pleine pose : un message cliquable à la place)
    if (!this.volcanoSeen && this.mode === 'surface' && !this.isleCmd) {
      this.volcanoSeen = true;
      const go = () => { this.follow(null); this.cam.goTo((cell % N) + 0.5, Math.floor(cell / N) + 0.5, 34); };
      if (this.handsBusy()) this.ui.toast(tr('Le volcan entre en éruption ! Cliquez ici pour le voir.'), () => this.ensureSurface(go), 'danger');
      else go();
    }
  }

  /**
   * Descend par l'entrée (grotte ou faille) de la case donnée. Le joueur n'y a plus accès (monde souterrain retiré du jeu) :
   * le moteur reste pour les Enfers (`__game.enterUnder(case)` pour l'essayer)
   */
  async enterUnder(cell: number) {
    if (this.mode === 'under') return;
    this.tools.setTool('none');
    this.fadeThrough(async () => {
      const { UnderView } = await loadUnder();
      this.under.sync();
      this.underView ??= new UnderView(this.world, this.under);
      this.underView.fx.onClash = (k) => this.audio.sfxClash(k);
      this.underView.onPick = () => this.audio.sfxMine();
      this.underView.build();
      this.surfaceView = this.cam.view();
      this.surfaceZoom = { min: this.cam.minDist, max: this.cam.maxDist };
      this.mode = 'under';
      document.body.classList.add('under');
      this.cam.minDist = 2.4;
      this.cam.maxDist = 24;
      this.cam.minPitch = 0.95;
      const x = (cell % N) + 0.5, z = Math.floor(cell / N) + 0.5;
      this.cam.jump({ x, z, dist: 11, pitch: 1.05 }, this.underView.groundY(x, z));
      this.cam.handler = this.underInput;
      canvas.style.cursor = '';
      this.ui.banner(tr('Monde souterrain'), tr('{zone} : le puits de lumière ramène à la surface.', { zone: tr(UZ_NAMES[this.under.zoneAt(x, z)]) }), 'under');
      this.ui.update();
    }, 'Descente sous terre…');
  }

  /** Remonte à la surface, devant l'entrée empruntée (ou celle donnée) ; remonter soi-même cesse de suivre la troupe */
  exitUnder(cell?: number) {
    // (le bouton Remonter sert aussi à quitter les Enfers)
    if (this.mode === 'hell') { this.exitHell(); return; }
    if (this.mode !== 'under') return;
    this.fadeThrough(() => {
      this.mode = 'surface';
      document.body.classList.remove('under');
      this.underView?.leave();
      this.cam.minDist = this.surfaceZoom.min;
      this.cam.minPitch = SURFACE_MIN_PITCH;
      this.cam.maxDist = this.surfaceZoom.max || this.cam.maxDist;
      const v = this.surfaceView ?? this.cam.view();
      if (cell !== undefined) { v.x = (cell % N) + 0.5; v.z = Math.floor(cell / N) + 0.5; v.dist = Math.min(v.dist, 16); }
      this.cam.jump(v, this.world.hAt(v.x, v.z));
      this.cam.handler = this.tools;
      canvas.style.cursor = '';
      this.saveNow();
    }, 'Retour à la surface…');
  }

  private underClick(e: PointerInfo) {
    const uv = this.underView;
    if (!uv) return;
    const ray = this.cam.ray(e.x, e.y, canvas.clientWidth, canvas.clientHeight);
    const p = uv.pick(ray);
    // une créature cliquée sursaute et détale
    const mob = uv.mobs.hit(ray);
    if (mob) { uv.mobs.scare(mob.x, mob.z, 0.6); audio.sfxClick(); return; }
    if (!p) return;
    const ent = uv.entranceAt(p.x, p.z);
    if (ent) { this.exitUnder(ent.cell); return; }
    if (uv.mobs.scare(p.x, p.z)) { audio.sfxClick(); return; }
    // des cristaux : ils tintent
    if (uv.crystalNear(p.x, p.z)) audio.sfxClick();
  }

  capture() {
    this.renderer_render();
    canvas.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `village-${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  // ---------- Entrées clavier ----------
  private bindKeys() {
    const map: Record<string, ToolId> = { '0': 'mountain', '1': 'raise', '2': 'lower', '3': 'flatten', '4': 'cliff', '5': 'dig', '6': 'forest', '7': 'field', '9': 'erase', r: 'road', x: 'bulldoze', m: 'move' };
    window.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      if (isTyping(t)) return;
      const k = e.key.toLowerCase();
      // chiffres par touche physique : en AZERTY, la rangée du haut marche sans Maj
      const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
      // en commandement (Enfers, île) : les touches des troupes passent d'abord (H, R, A, groupes, Espace, Échap)
      if (this.command.active) {
        if (k === 'escape' && this.ui.closeTop()) return;
        // une défense de l'île en main : Échap la lâche (sans quitter l'île), R la tourne
        if (this.islePlace && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (k === 'escape') { const fixed = this.tools.placeStage === 2; this.tools.escape(); if (!fixed) this.endIslePlace(); return; }
          if (k === 'r') { this.tools.rotate(); return; }
        }
        if (this.command.key(e)) return;
      }
      // la vitesse (− / +, les deux touches à droite du 0 ou le pavé numérique), partout
      if (!e.ctrlKey && !e.metaKey && !e.altKey && this.speedKey(e)) return;
      if (this.mode === 'hell') {
        // une touche d'outil ou de bâtiment du village (B, R, X, chiffres…) ramène à la surface, puis prend l'outil
        const vt = digit !== undefined ? map[digit] : /^[0-9]$/.test(k) || e.ctrlKey || e.metaKey || e.altKey ? undefined : map[k];
        if (vt || (k === 'b' && !e.ctrlKey && !e.metaKey && !e.altKey)) this.tools.setTool(vt ?? 'build', vt ? undefined : this.tools.kind);
        // (Échap n'y quitte pas les Enfers : il désélectionne ; le bouton « Retourner sur l'île » ramène à la surface)
        else if (k === ' ') { e.preventDefault(); this.time.paused = !this.time.paused; }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? this.tools.redo() : this.tools.undo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); this.tools.redo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Échap ferme d'abord la fenêtre ouverte
      if (k === 'escape' && this.ui.closeTop()) return;
      // sous terre : U ou Échap remonte, les outils de surface sont inactifs
      if (this.mode === 'under') {
        if (k === 'u' || k === 'escape') this.exitUnder();
        else if (k === ' ') { e.preventDefault(); this.time.paused = !this.time.paused; }
        return;
      }
      // ? : la liste des raccourcis ; J : les expéditions ; N : les notifications ; Maj+1 … 6 : les rayons de Bâtir
      if (k === '?') { e.preventDefault(); this.ui.openKeys(); return; }
      if (k === 'j') { this.ui.toggleExpeditions(); return; }
      if (k === 'n') { this.ui.toggleNotifPanel(); return; }
      if (e.shiftKey && digit !== undefined && +digit >= 1 && +digit <= BUILD_CATS.length) { if (this.isleCmd) this.leaveIsle(true); this.ui.openCat(+digit - 1); return; }
      // R tourne le bâtiment en main ou celui qu'on a choisi ; sinon c'est l'outil Route
      if (k === 'r' && (this.tools.holding() || this.tools.selected !== null)) { this.tools.rotate(); return; }
      const tool = digit !== undefined ? map[digit] : /^[0-9]$/.test(k) ? undefined : map[k];
      // un outil de construction pris en main : on quitte le commandement de l'île
      if (this.isleCmd && (tool || k === 'b')) this.leaveIsle(true);
      // R, l'outil Route déjà en main : on passe du tracé en ligne au tracé libre, et retour
      if (tool === 'road' && this.tools.tool === 'road') {
        this.tools.setRoadMode(this.tools.roadMode === 'line' ? 'free' : 'line');
        this.ui.toast(this.tools.roadMode === 'free' ? tr('Route libre : un clic au point A, un clic au point B.') : tr('Route en ligne : glissez, case par case.'));
        audio.sfxClick();
      } else if (tool) { this.tools.setTool(tool); audio.sfxClick(); }
      else if (k === 'b') { this.tools.setTool('build', this.tools.kind); }
      else if (k === 't') this.tools.rotate();
      else if (k === 'escape' && this.railEdit) this.railCancel();
      else if (k === 'enter' && this.railEdit) this.railFinish();
      else if (k === 'escape' && this.powerEdit) this.powerCancel();
      else if (k === 'enter' && this.powerEdit) this.powerFinish();
      else if (k === 'escape') { this.tools.escape(); this.setPhoto(false); }
      else if (k === ' ') { e.preventDefault(); this.time.paused = !this.time.paused; }
      else if (k === 'v' || k === 'home') this.goHome();
      else if (k === 'p') this.setPhoto(!document.body.classList.contains('photo'));
      else if (k === 'h') document.body.classList.toggle('photo');
      else if (k === '[' || e.code === 'BracketLeft') { this.tools.radius = Math.max(1, this.tools.radius - 0.5); this.ui.refreshTools(); }
      else if (k === ']' || e.code === 'BracketRight') { this.tools.radius = Math.min(8, this.tools.radius + 0.5); this.ui.refreshTools(); }
    });
    // Maj : la sélection des troupes s'ajoute à la précédente
    window.addEventListener('keyup', (e) => { if (e.key === 'Shift') this.command.setShift(false); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Shift') this.command.setShift(true); });
  }

  /** − / + : ralentir ou accélérer le temps (×1, ×2, ×4, ×8) ; true si la touche était l'une d'elles */
  private speedKey(e: KeyboardEvent) {
    const up = e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+', down = e.code === 'Minus' || e.code === 'NumpadSubtract';
    if (!up && !down) return false;
    e.preventDefault();
    const seq = [1, 2, 4, 8], i = Math.max(0, seq.indexOf(this.time.speed));
    const next = seq[Math.min(seq.length - 1, Math.max(0, i + (up ? 1 : -1)))];
    if (next !== this.time.speed) { this.time.speed = next; this.applySettings(); audio.sfxClick(); }
    return true;
  }

  private onResize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    this.glow?.setSize(w, h);
    this.cam.resize(w, h);
  }

  /** Sources de lumière la nuit : feux de camp et braseros, lampadaires, lanternes des chemins */
  private refreshHalos() {
    const pts: number[] = [];
    for (const b of this.world.buildings.values()) {
      // le feu de camp, au milieu de la place du village (3 × 3, ou 1 × 1 dans une ancienne partie)
      if (b.kind === 'gather' && b.age === 0) { const s = sizeOf(b); pts.push(midX(b), midZ(b), s > 1 ? 2.1 : 1.5, 0.8); }
      else if (b.kind === 'lamp') {
        // le lampadaire est dans un coin de sa case (décalé de 0,32, tourné avec elle)
        const t = (b.rot * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t);
        pts.push(b.x + 0.5 + 0.32 * (c + s), b.z + 0.5 + 0.32 * (c - s), b.age <= 1 ? 1.1 : 0.95, 0.65);
      }
      else if (b.kind === 'workshop' && b.age === 2) {
        // la forge : la lueur tombe devant son foyer, tourné avec elle (l'ancien atelier d'une case est de moitié)
        const n = sizeOf(b), t = yawOf(b), c = Math.cos(t), s = Math.sin(t), [u, w] = HEARTH;
        pts.push(midX(b) + ((u * c + w * s) * n) / 2, midZ(b) + ((w * c - u * s) * n) / 2, 0.4 * n, 0.45);
      }
    }
    this.portalView.lights(pts);
    for (let i = 0; i < this.roads.lights.length; i += 2) pts.push(this.roads.lights[i], this.roads.lights[i + 1], 0.75, 0.5);
    for (let i = 0; i < this.railView.lights.length; i += 2) pts.push(this.railView.lights[i], this.railView.lights[i + 1], 0.95, 0.6);
    this.halos.set(pts);
  }

  private refreshSeason(force = false) {
    computeSeason(this.time, this.season);
    const key = Math.floor(this.time.seasonT * 120);
    if (force || key !== this.seasonKey) {
      // les teintes du sol changent par bandes, sur quelques images (un balayage de la carte sur deux suffit : les teintes
      // n'y bougent que d'un soixantième de saison)
      // en accéléré, un balayage tous les deux soixantièmes passerait son temps à recommencer (à ×4, sans arrêt) : on espace
      // les balayages d'autant, la teinte change par pas un peu plus grands
      // (un balayage tous les `GROUND_STEP` pas : il dure quelques secondes, à 2 ms par image, et ne doit pas s'enchaîner)
      if (force || Math.abs(key - this.groundKey) >= GROUND_STEP * Math.max(1, this.time.speed)) {
        this.groundKey = key;
        if (force) this.terrain.update(this.season); else this.terrain.recolor(this.season);
      }
      this.seasonKey = key;
      // neige sur les toits selon le biome (la carte a pu changer : refaite seulement dans ce cas, voir `setSnowMap`)
      const w = this.world;
      setSnowMap(N, (k) => SNOWY[w.biome[k]] ?? 1);
      // (ce qui pousse dans les champs : le blé, ou les buttes et le taro des Mahina ; avant la première pousse)
      this.veg.setCrop(cropOf(currentCiv(), this.sim.age));
      this.veg.applySeason(this.season);
      // la neige des routes suit la saison sans les refaire (shader) ; elles ne se refont que lorsqu'elle franchit un seuil où
      // leurs décors changent : sur un grand village, les refaire coûte un à-coup, et à ×4 la neige bouge quatre fois plus vite
      const s = this.season.snow;
      if (force) { this.roads.rebuild(this.sim.age, s); this.propsDirty = false; }
      else if (this.propsDirty || roadSnowStep(this.roads.builtSnow, s)) { this.roads.rebuildSoon(this.sim.age, s); this.propsDirty = false; }
      else this.roads.setSnow(s);
    }
  }

  private emptyLots = new EmptyLots();
  private renderer_render() {
    const hell = this.mode === 'hell' ? this.hellMode : null;
    const under = (this.mode === 'under' && this.underView) || !!hell;
    const scene = hell ? hell.scene : under ? this.underView!.scene : this.scene;
    // la carte des ombres ne se refait qu'une image sur deux (sur trois en qualité réduite) quand la vue ne bouge pas : seuls
    // les passants et les véhicules y bougent ; dès que la caméra se déplace, elle suit à chaque image
    // (« bouge » : le cadre des ombres, qui suit le point visé et le zoom (`Environment.update`), pas l'orientation de la vue.
    // Tourner la vue ne change rien aux ombres : les refaire alors à chaque image coûtait 1,2 ms de script et autant de
    // carte graphique)
    const sun = this.env.sun, moved = sun.target.position.distanceToSquared(this.shadowPos) > 1e-6 || sun.shadow.camera.right !== this.shadowExt;
    this.shadowPos.copy(sun.target.position); this.shadowExt = sun.shadow.camera.right;
    this.emptyLots.update(scene);
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = this.gfx.shadows && (moved || !!under || ++this.shadowN % this.gfx.shadowEvery === 0);
    if (!this.glow || !this.gfx.glow || !this.nightReady) { renderer.render(scene, this.cam.camera); return; }
    // le halo vient avec la nuit ; sous terre, il entoure cristaux, lave et torches
    const night = Math.min(1, Math.max(0, (this.env.night - 0.35) / 0.45));
    this.glow.render(scene, this.cam.camera, hell ? hell.view.bloom[0] : under ? 0.3 : night * 0.8, hell ? hell.view.bloom[1] : under ? 2 : 1.3);
  }

  private frame() {
    if (!this.running) return;
    requestAnimationFrame(() => this.frame());
    try {
      const ms = this.advance();
      this.renderer_render();
      // les premières images, derrière l'écran de chargement : il se lève quand elles passent vite
      if (this.warming?.feed(ms)) { this.warming = null; this.warmed?.(); this.warmed = null; }
      else if (this.warming) this.warmStep?.(this.warming.progress);
      this.guard.ok();
    } catch (e) { this.trip(e); }
  }

  /** Avance d'une image (temps, simulation, vues), sans la rendre ; rend le temps écoulé depuis la précédente (ms) */
  private advance() {
    const now = performance.now(), ms = now - this.lastTime;
    const dt = Math.min(0.1, ms / 1000);
    if (!this.warming) { const fair = this.fairFrame(); this.fps.add(ms, fair); this.adapt(ms, fair); }
    this.lastTime = now;
    this.elapsed += dt;
    stepWind(this.elapsed, this.env.rainK);
    const w = this.world;

    // une fenêtre ouverte arrête le jeu, comme la pause (voir UI.menuOpen) ; l'écran de chargement aussi : les premières
    // images et le fondu ne font pas avancer l'horloge (elle filait à ×8 sous l'écran, testeur du 26 nov. 2026)
    const gdt = this.ui?.menuOpen() || this.warming || document.getElementById('loadScreen') ? 0 : this.time.update(dt);
    const uv = this.mode === 'under' ? this.underView : null;
    const hv = this.mode === 'hell' ? this.hellMode : null;
    this.cam.update(dt, uv ? (x, z) => uv.groundY(x, z) : hv ? (x, z) => hv.view.groundY(x, z) : (x, z) => w.hAt(x, z));
    // le sol tremble près d'un volcan en éruption
    let shake = uv || hv || gdt === 0 ? 0 : this.eruptions.shakeAt(this.cam.target.x, this.cam.target.z);
    if (this.quake && !uv) {
      const v = this.quake.cell, d = Math.hypot((v % N) + 0.5 - this.cam.target.x, Math.floor(v / N) + 0.5 - this.cam.target.z);
      shake = Math.max(shake, (1 - this.quake.t / WAKE_WARN) * 0.7 * Math.max(0, 1 - d / 70));
    }
    // un séisme (catastrophe naturelle)
    if (!uv && !hv && gdt > 0) shake = Math.max(shake, 0.8 * this.calam.shakeAt(this.cam.target.x, this.cam.target.z));
    // les cris du roi des Enfers, l'effondrement de son royaume
    shake = Math.max(shake, this.kingStage.shake());
    if (shake > 0) {
      const t = this.elapsed, a = shake * 0.12 * Math.min(1, this.cam.dist / 30);
      this.cam.camera.position.add(new THREE.Vector3(Math.sin(t * 47) + Math.sin(t * 29) * 0.5, Math.sin(t * 53) * 0.6, Math.sin(t * 41) + Math.sin(t * 23) * 0.5).multiplyScalar(a));
    }
    if (this.mode === 'surface') this.tools.update(dt);
    // (après la caméra : les cinématiques du vol du bâton et du portail posent la vue elles-mêmes, temps réel)
    if (this.staffStage.playing) this.staffStage.step(dt);
    this.stepPortalCine(dt);
    this.stepHellEase();

    // maillages dépendant du monde (limités en fréquence)
    this.terrainTimer -= dt;
    if (w.terrainDirty && this.terrainTimer <= 0) {
      // grande carte : le relief se refait au plus ~16 fois par seconde pendant la sculpture
      this.terrainTimer = 0.06;
      w.terrainDirty = false;
      this.terrain.update(this.season, w.takeTerrainRect());
      if (w.biomeVersion !== this.biomeV) { this.biomeV = w.biomeVersion; setSnowMap(N, (k) => SNOWY[w.biome[k]] ?? 1); }
      this.buildings.syncHeights();
      this.propsDirty = true;
    }
    this.propsTimer -= dt;
    // les torrents ont bougé (relief sculpté) : les dalles qui les franchissent se refont avec les chemins
    if (this.streams.version !== this.roads.builtStreams && !this.roads.busy) w.roadsDirty = true;
    if ((this.propsDirty || w.roadsDirty || w.vegDirty) && this.propsTimer <= 0) {
      this.propsTimer = 0.12;
      const roadsChanged = w.roadsDirty;
      // les chemins se refont au fil des images (pas d'à-coup à la pose) ; les bâtiments se tournent vers la rue tout de suite
      if (w.roadsDirty || this.propsDirty) { w.roadsDirty = false; this.roads.rebuildSoon(this.sim.age, this.season.snow); this.buildings.refreshAll(); }
      // l'herbe des prairies dépend aussi des routes
      if (w.vegDirty || roadsChanged || this.propsDirty) {
        // le sol se teinte sous les champs et forêts
        if (w.vegDirty && w.vegRect) this.terrain.update(this.season, w.vegRect);
        w.vegDirty = false;
        this.veg.rebuild(this.season);
        this.refreshHalos();
      }
      this.propsDirty = false;
    }
    // champs de lave : la végétation les regagne en trois saisons ; leur teinte se refait par petites zones
    this.lavaTimer -= gdt;
    if (this.lavaTimer <= 0) { this.lavaTimer = 2; w.regrow(2 / (this.time.seasonLen * 3)); }
    this.lavaPaint -= dt;
    if (w.basaltRect && this.lavaPaint <= 0) {
      this.lavaPaint = 0.25;
      this.terrain.update(this.season, w.basaltRect, true);
      w.basaltRect = null;
    }
    this.refreshSeason();
    // les chemins en cours de reconstruction avancent un peu à chaque image ; prêts, leurs lanternes éclairent
    if (this.roads.step()) this.refreshHalos();
    this.terrain.stepRecolor();

    this.env.update(dt, this.time, this.season, this.cam.target, gdt, this.cam.dist);
    if (!uv && !hv) {
      this.atmosphere.update(dt, this.time, this.season, this.env, this.cam.camera, this.cam.target);
      this.nightSky.update(dt, gdt, this.time, this.env, this.cam.camera);
      // une aurore, une nuit des étoiles filantes : un mot, et un clic relève la vue vers le ciel (en mode photo, la cloche seule)
      for (const k of this.nightSky.news.splice(0)) {
        // (la pluie de météorites a son propre message)
        if (k === 'shower' && this.calam.busy) continue;
        const text = skyNewsText(k, (this.sim.counts.observatory ?? 0) > 0);
        if (document.body.classList.contains('photo')) this.ui.info(text);
        else this.ui.toast(text, () => this.cam.lookUp(k === 'aurora' ? 0 : undefined));
      }
    } else this.atmosphere.hideMist();
    SNOW.value = uv || hv ? 0 : this.season.snow;
    this.sim.rain = this.env.rainK;
    this.sim.season = this.time.season;
    this.sim.update(gdt, dt);
    this.stepElders(gdt);
    this.eruptions.update(gdt);
    this.fauna.alarm = this.eruptions.alarm() ?? this.calam.alarm();
    this.fires.update(dt, gdt);
    // personne n'accourt vers un feu (tout le monde était à l'intérieur ou loin au moment où il a pris) : on rappelle à l'aide
    if ((this.fireCallT -= dt) <= 0) { this.fireCallT = 4; for (const b of this.fires.burning) if (!this.agents.responders(b)) this.agents.alert(this.world.entryCell(b)); }
    this.wakeVolcano(gdt, dt);
    this.calam.update(gdt, dt);
    // nouvelles du village : incendies, feux éteints, bâtiments perdus
    for (const m of this.fires.news.splice(0)) this.ui.toast(m, undefined, m.startsWith('🔥') ? 'danger' : 'info');
    for (const m of this.emergencies.news.splice(0)) this.ui.toast(m, undefined, 'danger');
    for (const m of w.losses.splice(0)) this.ui.toast(m, undefined, 'danger');
    for (const m of this.sim.news.splice(0)) this.ui.toast(m, undefined, 'danger');
    // pas de tracteur aux champs sans usine automobile, ni sans carburant (la règle des voitures : `Expeditions.cars`)
    this.agents.motor = this.expeditions.cars();
    this.agents.update(gdt, this.time.hour, this.sim.age, this.env.rainK > 0.6, this.sim.pop, this.env.night, this.time.season);
    // les rondes des soldats du village (torche à la main la nuit)
    this.patrols.update(gdt, this.sim.age);
    this.patrolView.update(this.sim.age, this.env.night > 0.5);
    this.houndView.update(gdt);
    // (Damaris s'assied contre le tronc à la nuit tombée, pas sous un orage d'après-midi)
    this.giantView.update(gdt, this.season, this.sim.age, this.env.night > 0.5 && (this.time.hour >= 19.5 || this.time.hour < 6));
    this.sentinels.update(gdt);
    this.sentinelView.update(this.sim.age, this.env.night > 0.5);
    this.postWalks.police.update(gdt, this.sim.age);
    this.postWalks.fire.update(gdt, this.sim.age);
    for (const v of this.postWalkViews) v.update(this.sim.age, this.env.night > 0.5);
    this.cam.pace = this.time.paused ? 1 : this.time.speed;
    this.expeditions.speed = this.time.speed;
    this.expeditions.update(gdt);
    // le jeu arrêté (pause, fenêtre ouverte) : la fabrication de l'équipement continue, au pas du temps réel
    if (gdt === 0) this.expeditions.craftStep(dt);
    // la guerre : la faction des Enfers, ses incursions sur l'île, la garnison
    this.stepWar(dt, gdt);
    this.stepDiplo();
    this.stepBeacon(dt);
    this.stepRivalBattle(dt, gdt);
    this.stepNaval(dt, gdt);
    this.stepCeremony(this.time.paused ? 0 : dt);
    this.lastGdt = gdt;
    this.stepFleet(gdt);
    this.stepRoutes(gdt);
    this.stepFarewell(dt);
    this.stepAgeShot(dt);
    this.stepKingCrowd();
    this.railway.update(gdt);
    this.expView.update(gdt);
    this.spaceCast.update(this.expeditions.active);
    // une équipe rentre victorieuse : tout le village fait la fête au cœur du village, à la mode de son âge
    // (un aller sans retour, les éclaireurs : pas de fête, l'équipe n'est pas rentrée)
    for (const a of this.expeditions.active) if (a.phase === 'home' && a.ok && !a.c.oneWay && !this.feted.has(a.id)) { this.feted.add(a.id); this.festAt(a.base[0], a.base[1]); }
    this.fest.update(dt);
    this.shows.update(gdt);
    this.stepResearch(gdt);
    this.pens.update(gdt);
    // la caméra accompagne l'équipe
    const followed = this.following === null ? null : this.expeditions.active.find((e) => e.id === this.following);
    if (!followed) this.following = null;
    // (sous terre, plus aucune équipe à suivre : aucune mission n'y descend)
    else if (!uv) {
      const pos = this.agents.partyPositions(followed.party), focus = followed.phase === 'work' ? this.expView.focusOf(followed.id) : null;
      if (pos.length || focus) {
        // la vue suit le fanion du porte-fanion, pas la moyenne de l'équipe ; sur place, elle se pose entre le fanion et le
        // cœur de la scène (l'enclos, la barque, la montgolfière…), et se rapproche
        const pt = followPoint(this.expView.flagOf(followed.id), pos.length ? [pos[0][0], pos[0][1]] : undefined, focus, followed.phase === 'work', this.expView.liftOf(followed.id))!;
        let x = pt.x, z = pt.z;
        const lift = pt.lift;
        // sur place, une scène qui file (la barque des éclaireurs, 7 cases par seconde) : la vue se pose sur elle, sans lissage
        // (lissée, elle traînait cinq cases derrière, la barque hors de l'écran)
        const raw = this.followRaw, work = followed.phase === 'work';
        this.followRaw = [x, z];
        const racing = work && !!raw && gdt > 0 && Math.hypot(x - raw[0], z - raw[1]) / gdt > FOLLOW_FAST && Math.hypot(x - raw[0], z - raw[1]) < 6;
        const sm = this.followSm;
        if (!sm || this.followLast === null || racing || Math.hypot(x - sm[0], z - sm[1]) > 6) this.followSm = [x, z];
        else { const k = 1 - Math.exp(-Math.min(gdt, 0.25) / 0.6); sm[0] += (x - sm[0]) * k; sm[1] += (z - sm[1]) * k; x = sm[0]; z = sm[1]; }
        const arrived = work && this.followPhase !== 'work';
        this.followPhase = followed.phase;
        // en route (à cheval surtout), la vue vise un peu devant l'équipe, là où elle va : elle ne la regarde plus filer
        const last = this.followLast;
        this.followLast = [x, z];
        if (last && !work && gdt > 0) {
          const vx = (x - last[0]) / gdt, vz = (z - last[1]) / gdt, sp = Math.hypot(vx, vz);
          if (sp < 8) { this.followVel[0] += (vx - this.followVel[0]) * 0.1; this.followVel[1] += (vz - this.followVel[1]) * 0.1; }
          x += this.followVel[0] * 0.6; z += this.followVel[1] * 0.6;
        } else this.followVel = [0, 0];
        this.cam.follow(x, z, arrived && !this.followFar ? 6.5 : undefined, lift);
      }
    }
    // la surface ne s'anime que lorsqu'on la regarde
    if (hv) {
      // la vue suit les troupes envoyées ; le marqueur d'objectif
      // (un bâtiment de la base en main : la vue cesse de suivre, sinon le sol glissait sous la souris et la pose tombait dans
      // la zone d'après. Essai des Enfers, 13 déc. 2026)
      if (this.hellFollow && this.command.placing) this.hellFollow = false;
      const fp = this.hellFollow ? this.command.followPoint() : null;
      if (fp && Math.hypot(fp[0] - this.cam.target.x, fp[1] - this.cam.target.z) > 2.5) this.cam.glide(fp[0], fp[1]);
      this.command.frame();
    }
    // la bataille de l'archipel : les flèches vers les ennemis hors de vue
    else if (this.rivalBattle) this.command.foeFrame();
    if (hv) { hv.view.units.age = this.sim.age; hv.view.age = this.sim.age; hv.update(dt, this.war.hellFx, this.cam.camera, this.cam.target, this.cam.dist); }
    else if (uv) {
      uv.age = this.sim.age;
      uv.update(dt, this.cam.camera, this.cam.target, this.cam.dist, this.env.daylight);
    }
    else {
      this.buildings.update(dt, this.sim.age, { x: this.cam.target.x, z: this.cam.target.z, dist: this.cam.dist });
      this.paving.update(this.sim.age);
      // (pendant la cinématique « Explorer le monde », pas de bêtes appelées près de la vue : leur recensement coûtait
      // 200 à 300 ms toutes les 3 s au-dessus de la mer, d'où les à-coups du survol)
      this.fauna.quiet = this.voyageStage.playing;
      this.fauna.update(gdt, this.elapsed, this.time.hour, this.time.season, this.env.rainK, this.sim.age, this.cam.camera);
      // de temps en temps, une bête sauvage près de la vue crie (bêlement, brame, barrissement…) ; on l'entend de près
      this.callT -= dt;
      if (this.callT <= 0) {
        this.callT = 7 + Math.random() * 9;
        // seulement une bête proche du point visé, la vue près du sol (muette au-delà de 40 de distance)
        const t = this.cam.target, c = this.cam.dist < 40 ? this.fauna.pickCaller(t.x, t.z, 12, CALLERS) : null;
        if (c) {
          const k = (1 - Math.min(1, Math.hypot(c.x - t.x, c.z - t.z) / 14)) * Math.min(1, Math.max(0, 1.6 - this.cam.dist / 25));
          if (k > 0.08) audio.sfxCall(c.kind, k);
        }
      }
      this.terrain.animateWater(this.elapsed, 1 - this.env.weatherK * 0.3, this.season);
      this.streams.update(dt, this.season, this.cam.target);
      this.life.update(dt, this.time, this.season, this.env, this.cam.target);
      // pas de voiture sur les routes tant que l'usine automobile n'est pas bâtie : des charrettes jusque-là ; sans carburant,
      // les automobiles restent au garage
      this.traffic.motor = this.expeditions.cars();
      this.traffic.update(gdt, this.time.hour, this.sim.age, this.sim.pop);
      this.helis.motor = this.traffic.motor;
      this.helis.update(gdt, this.sim.age);
      this.airships.update(gdt, this.time.hour, this.sim.age);
      this.fairground.update(dt);
      this.zoo.update(gdt, this.cam.camera);
      this.alpine.update(gdt, this.sim.age, this.season.snow);
      this.emergencies.motor = this.traffic.motor;
      this.emergencies.update(gdt, this.sim.age);
      this.funeral.update(gdt);
      this.seeps.update(dt);
      // le portail : il s'éveille pendant l'expédition qui l'ouvre, et brûle ensuite ; ses halos s'allument avec lui
      const waking = this.expeditions.active.find((a) => a.m.id === 'portal' && a.phase === 'work');
      const wk = waking ? Math.min(1, Math.max(0, (waking.t / Math.max(1, waking.c.work + waking.extra) - ISLE_UP) / (ISLE_WAKE - ISLE_UP))) : 0;
      // (le royaume des Enfers tombé : le portail s'éteint dans une explosion de lumière dorée)
      if (this.portalView.update(dt, w.portalOpen && !this.war.closed && this.kingStage.portalLit(), wk, this.env.night)) this.refreshHalos();
      this.syncBlight(dt);
      this.blightView.update(dt, this.env.night, this.cam.target, this.cam.dist);
      this.terrain.setNight(this.env.night);
      this.transports.update(gdt, this.sim.age, afloat(this.world.fleet), routedPorts(this.world));
      this.routeView.update(gdt, this.sim.age, this.mode === 'surface' && !this.navalBattle);
      this.naval.quiet = !!this.navalBattle;
      this.naval.update(gdt, this.sim.age, this.cam.camera, this.mode === 'surface');
      this.fleetMoor.update(dt, this.sim.age, afloat(this.world.fleet), this.mode === 'surface' && !this.navalBattle);
      this.railView.update(dt, this.sim.age);
      this.powerView.update(this.sim.age, this.powerEdit);
      this.railBoost.update(dt, this.cam.target.x, this.cam.target.z, this.cam.dist, this.env.night);
      if (this.railView.lightsVersion !== this.railLightsV) { this.railLightsV = this.railView.lightsVersion; this.refreshHalos(); }
      // la ligne en cours de tracé : une borne à chaque arrêt ; la voie prévue entre eux, que l'on saisit pour la déplacer
      this.railView.setPreview(this.railEdit ? this.railEdit.stops.map((id) => this.world.buildings.get(id)).filter((b): b is Building => !!b) : [], this.railEdit?.color ?? 0, false);
      // pendant le tracé : les gares qu'on peut encore ajouter à la ligne sont mis en valeur
      // (et, pendant le tracé d'une ligne électrique, les bâtiments qu'on peut encore y raccorder)
      const re = this.railEdit, pe = this.powerEdit;
      const ck = re ? `${this.world.version}|${this.railway.version}|${re.stops.join('.')}` : pe ? `p|${this.world.version}|${this.world.powerVersion}|${pe.stops.join('.')}` : '';
      if (ck !== this.candCk) { this.candCk = ck; this.railView.setCandidates(re ? [...this.world.buildings.values()].filter((b) => !re.stops.includes(b.id) && !!this.railway.stopOf(b)) : pe ? this.powerCands() : []); }
      this.trackEdit.update();
      if (this.railPin !== null || this.railPinEl) this.placeRailPin();
      // le cargo suivi : la vue reste sur lui tant qu'il fait sa route
      if (this.cargoCam !== null) { const cp = this.routeView.shipAt(this.cargoCam); if (cp) this.cam.follow(cp[0], cp[1]); else this.cargoCam = null; }
      const train = this.trainCam === null ? undefined : this.railway.trains.get(this.trainCam), tp = train ? this.railway.trainAt(train) : null;
      if (tp) this.cam.follow(tp[0], tp[1]);
      else this.trainCam = null;
      // l'habitant suivi : la vue reste sur lui (chez lui, sur sa maison) ; il n'est plus montré, elle le lâche
      if (this.citizenCam !== null) { const cp = this.citizenPos(this.citizenCam); if (cp) this.cam.follow(cp[0], cp[1]); else { this.citizenCam = null; this.ui.update(); } }
      // l'incident suivi : la caméra reste dessus (sur le véhicule en route), jusqu'à ce qu'il soit fini
      if (this.incidentCam) { const i = this.incidents().find((x) => x.key === this.incidentCam); if (i) this.cam.follow(i.x, i.z); else this.incidentCam = null; }
      this.halos.update(dt, this.env.night);
      // l'après-midi, une fois par jour : les shaders de nuit de ce qui est apparu depuis le chargement (bêtes de passage et
      // leurs silhouettes lointaines…) se compilent d'avance, sans bloquer ; sinon, tous au premier halo du soir
      const h = this.time.hour;
      if (this.glow && this.gfx.glow && h >= 15 && h < 17 && this.eveningReady !== this.time.days) { this.eveningReady = this.time.days; void this.prepNight(); }
      this.upBadges.update(dt, this.sim.age);
      this.windT += dt * (1 + this.env.weatherK * 0.6);
      this.veg.animate(this.windT, this.elapsed, 1 - this.env.weatherK * 0.3);
      this.veg.fogFar = this.env.fog.far;
      this.veg.setCrop(cropOf(currentCiv(), this.sim.age));
      this.veg.update(dt, this.cam.camera.position, this.cam.camera, this.env.sun);
    }
    // l'ambiance sonore se règle 20 fois par seconde : ses volumes glissent sur 0,4 s et ses notes se posent d'avance ; à
    // chaque image, onze volumes réglés et le relevé des abords de la vue (`ambience`) coûtaient 0,3 à 0,7 ms
    if ((this.audioT += dt) >= AUDIO_STEP) {
      audio.update(this.audioT, {
        age: this.sim.age, season: this.time.season, daylight: this.env.daylight,
        rain: this.env.rainK, snow: this.env.weatherKind === 'snow' ? this.env.weatherK : 0, fog: this.env.weatherKind === 'fog' ? this.env.weatherK : 0,
        pop: this.sim.pop, camDist: this.cam.dist, under: uv || hv ? 1 : 0, hell: !!hv,
        ...this.ambience(),
      });
      this.audioT = 0;
    }
    if ((this.spotT -= dt) <= 0) { this.spotT = 0.25; this.syncSpots(!uv && !hv); }

    this.uiTimer -= dt;
    if (this.uiTimer <= 0) { this.uiTimer = 0.25; this.stepGoals(); this.ui.update(); this.watchRail(); this.tutorial.update(); this.expeditions.lenient = this.tutorial.guiding; this.command.render(); if (!this.world.sandbox) this.warTips.update(0.25); this.rateCard?.update(0.25); }
    if (this.uiTimer === 0.25) {
      // (le bouton reste là tant que la vue glisse vers le village : il disparaissait sous la souris, et un second clic
      // tombait sur un bâtiment)
      this.homeBtn.set(this.awayFromHome() || (this.homeBtn.shown && !this.cam.settled()));
      // la musique de chaque cinématique (un morceau à elle), de la fin (voyage des colons, écrans de victoire), des Enfers,
      // sinon de l'âge. (Le voyage des colons et les écrans de victoire : rien que la musique, plus les feux d'artifice de la
      // fête.) Le trophée n'a qu'un coup de musique, par-dessus (`TrophyStage`)
      const ending = !!uiRoot.querySelector('.overlay.voyage, .overlay.victory');
      audio.hush(ending);
      audio.music(this.musicScene(ending));
    }
    // une vignette 3D par image, et la barre de construction (ou l'onglet Bâtir de l'île et des Enfers) la montre dès qu'elle est prête
    if (this.thumbs.pump()) { this.ui.thumbsReady(); this.command.thumbsReady(); }
    if ((this.trophyT -= dt) <= 0) { this.trophyT = 0.5; this.syncTrophies(); }
    if ((this.agePrepT -= dt) <= 0) { this.agePrepT = 0.5; this.agePrep.want(this.ageToPrep()); }
    this.saveTimer -= dt;
    // (au prochain moment de repos, hors de l'image : la sauvegarde, synchrone, ne s'ajoute pas à une image déjà chargée)
    if (this.saveTimer <= 0) { this.saveTimer = 15; whenIdle(() => this.saveNow()); }
    return ms;
  }
}

// ---------- Boot ----------
async function boot() {
  // la page ouverte : un signal de visite avant tout chargement (ceux qui partent pendant l'écran de chargement comptent aussi)
  sendVisit(getLang());
  // (les textes de la langue du joueur, déjà en route depuis l'ouverture de la page : `langPreload` de vite.config.ts)
  await loadLang(getLang());
  // modèles 3D chargés avant tout : la végétation et la faune les lisent à la construction
  // (l'écran de chargement à côté de #ui, non dedans : l'interface du jeu réécrit #ui en se construisant)
  const app = uiRoot.parentElement!;
  // (le monde qui vient de s'agrandir : la traversée de la cinématique tient lieu d'écran de chargement)
  let auto: string | null = null;
  try { auto = sessionStorage.getItem(AUTOSTART); } catch { /* (stockage interdit : l'accueil) */ }
  const voyage = auto?.split('|')[2] === 'voyage';
  // la partie guidée ne continue que dans une partie relancée d'elle-même ; l'accueil ramène au vrai village
  resumeGuided(!!auto);
  // (une traversée d'avant, restée notée : rien à reprendre hors d'un rechargement de traversée)
  if (!voyage) clearFilmMark();
  // la traversée : la musique reprend tout de suite, avant même les modèles, là où le rechargement l'a coupée. Le joueur
  // vient de cliquer : la plupart des navigateurs laissent le son repartir sans nouveau geste. Sinon, un clic sur le film
  // lance le son sans le passer (`VoyageFilm.soundLocked`)
  const music = readVoyageMusic();
  if (voyage) { audioSettings(loadSettings()); audio.resumeMusic(music); audio.music('voyage'); audio.unlockOn(window, true); }
  // en développement, `?n=384&seed=11` lance tout de suite une nouvelle partie de cette taille (essais, captures de l'archipel)
  const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : null, devN = Number(dev?.get('n')) || 0;
  /**
   * La cinématique d'ouverture d'une partie neuve (`openingCine.ts`) : son film tient lieu d'écran de chargement. Pas en
   * reprenant une partie, ni au bac à sable, ni coupée dans les paramètres ; pas non plus pour les essais lancés par `?n=`
   * (sauf avec `&intro`)
   */
  const openingFor = (map: number, mode: 'continue' | 'new', difficulty?: Difficulty, age?: number) => !voyage && (!devN || !!dev?.has('intro'))
    && openingDue({ fresh: mode === 'new' || !loadSlot(map), sandbox: difficulty === 'sandbox', age: difficulty === 'sandbox' ? age ?? 0 : 0, off: !!loadSettings().noIntro });
  // (une partie neuve relancée depuis le jeu, « Recommencer » : le film part dès le chargement des modèles)
  const autoFresh = auto?.split('|');
  const opensNow = !!autoFresh && autoFresh[1] === 'fresh' && openingFor(+autoFresh[0], 'new', isDifficulty(autoFresh[2]) ? autoFresh[2] : undefined, +autoFresh[3] || 0);
  // (l'accueil n'attend rien : pas d'écran de chargement avant lui)
  // (le peuple de la partie, pour son film : celui de la sauvegarde pour la traversée, celui choisi pour une partie neuve)
  // (une partie reprise : le peuple de sa sauvegarde, pour le fond de l'écran de chargement)
  const autoCiv = voyage || autoFresh?.[1] === 'continue' ? readCiv(loadSlot(+(autoFresh?.[0] ?? 0))?.world.civ)
    : autoFresh?.[1] === 'fresh' ? peopleOf(isDifficulty(autoFresh[2]) ? autoFresh[2] : undefined, readCiv(autoFresh[5])) : 'europe';
  let screen: LoadingScreen | null = auto || devN ? new LoadingScreen(app, voyage || (opensNow ? 'opening' : false), false, autoCiv) : null;
  // les modèles se chargent pendant que l'accueil est déjà là (17 Mo, 17 s à 10 Mb/s : l'accueil les attendait). La partie
  // lancée les attend avant de se bâtir ; leur avancée va à l'écran de chargement du moment (`modelsOn`)
  let modelsOn: LoadingScreen | null = screen, modelsAt = [0, 1];
  const showModels = () => { const [d, t] = modelsAt; if (d < t) modelsOn?.step('Chargement des modèles…', (d / t) * MODELS_K, `${d}/${t}`); };
  const modelsReady = loadModels((done, total) => { modelsAt = [done, total]; showModels(); });

  let started = false, up = false;
  const start = async (...a: Parameters<typeof launch>) => {
    if (started) return;
    started = true;
    try { await launch(...a); } catch (e) {
      console.error(e);
      if (up) return;
      // (le monde n'a pas pu se bâtir : l'écran de chargement restait là sans fin)
      const game = (window as any).__game as Game | undefined, map = a[0];
      game?.giveUp();
      audio.pause(true);
      document.getElementById('loadScreen')?.remove();
      haltPop(uiRoot, tr('La partie n’a pas pu s’ouvrir'), hasHome(map)
        ? tr('Votre village est toujours là. Rechargez la page pour réessayer. Si cela recommence, gardez-le dans un fichier.') : tr('Rechargez la page pour réessayer.'),
      [...(hasHome(map) ? [[tr('Garder dans un fichier'), () => void exportSlot(map)] as [string, () => void]] : []), [tr('Recharger'), () => location.reload()]]);
    }
  };
  const launch = async (map: number, mode: 'continue' | 'new', seed?: number, difficulty?: Difficulty, age?: number, guide: Guide | null = null, civ: Civ = 'europe') => {
    // les anciennes cartes (île, vallée, plateaux) n'existent plus : on joue sur le continent
    if (!mapDef(map)) map = CONTINENT;
    // l'écran de chargement couvre la vue (celui des modèles, s'il est encore là) ; on le laisse s'afficher avant de bâtir.
    // Une partie neuve : le film de la cinématique d'ouverture
    const opening = openingFor(map, mode, difficulty, age);
    if (screen && opening !== screen.film instanceof OpeningFilm) { screen.done(true); screen = null; }
    const ld = screen ?? new LoadingScreen(app, opening ? 'opening' : false, false, mode === 'continue' ? readCiv(loadSlot(map)?.world.civ) : peopleOf(difficulty, civ));
    screen = null;
    modelsOn = ld;
    showModels();
    // (le film d'ouverture d'abord : les modèles qui restent attendent qu'il soit arrivé)
    if (ld.film instanceof OpeningFilm) holdModels(ld.film.loaded());
    // (le film d'abord, une fois chargé : le monde ne se bâtit qu'avec ses premières images à l'écran, sinon la vidéo
    // restait figée sur sa première image le temps de la construction, puis sautait ; voir `ui/filmLoad.ts`)
    // (le film d'ouverture a sa musique, qui continue ensuite dans la partie)
    if (ld.film instanceof OpeningFilm) audio.music('opening');
    if (ld.film) await ld.film.roll();
    // (le film d'ouverture se lit en flux : la construction fige le fil principal, qui fait aussi venir la vidéo. Elle
    // attend donc qu'il soit tout entier arrivé ; le film joue pendant ce temps)
    if (ld.film instanceof OpeningFilm) await ld.film.loaded();
    await modelsReady;
    ld.step('Construction du monde…', 0.22);
    await painted();
    // l'accueil peut avoir été redessiné (changement de langue) : on retire celui qui est à l'écran
    document.getElementById('menu')?.remove();
    menu?.remove();
    // tailles des tableaux du monde, des vues et de la caméra : une partie reprise garde la taille de sa sauvegarde
    setMapSize(devN && mode === 'new' && mapDef(map)?.sizes.includes(devN) ? devN : playSize(map, mode === 'continue' ? loadSlot(map)?.world.n : undefined));
    syncChunks();
    const t0 = performance.now();
    const game = new Game(map, mode, seed, difficulty, age, guide, civ);
    game.loadStats.build = performance.now() - t0;
    (window as any).__game = game;
    game.voyage = voyage && game.world.reveal;
    if (game.voyage && ld.film instanceof VoyageFilm) game.voyageFilm = ld.film;
    await game.prepare(ld);
    // (l'ouverture : le plan en direct se prépare sous l'écran, et part quand le film est fini et l'écran parti)
    const film = ld.film;
    if (film instanceof OpeningFilm) game.openingStage.prepare(() => film.wasSkipped);
    ld.done();
    up = true;
    game.warnLoadError();
    game.warnLostTeams();
    game.startAudience();
    setTimeout(() => void loadRest(), 20_000);
    // la cinématique d'ouverture ou celle de la traversée d'abord (le tutoriel attend sous elle), puis, au premier lancement,
    // le choix des contrôles de la vue, et le blason
    await game.openingStage.finished();
    await game.voyageDone();
    void game.askControls().then(() => game.askBlason());
  };
  let menu: HTMLElement | null = null;
  // (`&civ=polynesiens` : une partie mahina ; `&ancienne` : sur l'île de lagon d'avant l'île haute, pour comparer)
  if (devN) { void start(CONTINENT, 'new', Number(dev?.get('seed')) || undefined, undefined, undefined, null, readCiv(dev?.get('civ'))); return; }
  if (auto) {
    sessionStorage.removeItem(AUTOSTART);
    const [m, mode, diff, ageS, guide, civ] = auto.split('|');
    void start(+m, mode === 'continue' ? 'continue' : 'new', undefined, isDifficulty(diff) ? diff : undefined, +ageS || 0, readGuide(guide), readCiv(civ));
    return;
  }
  // l'accueil, tout de suite (les modèles continuent de venir derrière) ; un écran couvrira la vue au lancement de la partie
  screen?.done(true);
  screen = null;
  modelsOn = null;
  // le thème du menu (sauf si le joueur a coupé la musique) : le son démarre au premier clic ou à la première touche
  audioSettings(loadSettings());
  audio.music('menu');
  audio.unlockOn(window);
  // un réglage de la musique fait à l'accueil s'entend tout de suite et reste dans les réglages (la partie lancée le reprend)
  const keepMusic = () => {
    audio.applyVolumes();
    saveSettings({ ...loadSettings(), musicVol: audio.musicVol, volV: VOL_V, music: !audio.muteMusic, musicChosen: audio.musicChosen } as Settings);
  };
  menu = showMenu(uiRoot, {
    start: (map, mode, seed, difficulty, age, guide, civ) => start(map, mode, seed, difficulty, age, guide, civ),
    importFile: async (f) => {
      try {
        const d = await readSaveFile(f);
        if (hasHome(d.map)) {
          if (!(await menuConfirm(uiRoot, IMPORT_ASK(), tr('Importer')))) return;
          exportSlot(d.map);
        }
        claimSlot(d.map);
        if (!saveSlot(d)) throw new Error(tr('le navigateur refuse d’écrire'));
        void start(d.map, 'continue');
      }
      catch (e) { alert(tr('Import impossible : {why}', { why: (e as Error).message })); }
    },
    music: {
      get vol() { return audio.musicVol; },
      get muted() { return audio.muteMusic; },
      setVol: (v) => { audio.musicVol = v; keepMusic(); },
      setMuted: (on) => { audio.muteMusic = on; audio.musicChosen = true; keepMusic(); },
    },
    // (les graphismes : gardés dans les réglages du navigateur, la partie lancée les reprend)
    graphics: {
      get quality() { return loadSettings().quality ?? 'auto'; },
      get light() { return loadSettings().autoLight === true; },
      soft: softGpu(GPU_NAME),
      set: (q) => saveSettings(withQuality(loadSettings(), q) as Settings),
    },
  });
  void KINDS;
}
void boot();
