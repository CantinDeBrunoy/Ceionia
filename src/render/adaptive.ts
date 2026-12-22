/**
 * Qualité graphique : les réglages effectifs d'un niveau de qualité, et le contrôleur du réglage « Auto » qui baisse par
 * paliers (finesse de l'image, ombres, distance d'affichage des bêtes et des arbres détaillés, halo, brume) quand les images
 * traînent, et remonte doucement quand tout est stable. Logique pure (pas de three.js) : testable
 */

export type Preset = 'high' | 'medium' | 'low';

/** Réglages graphiques effectifs */
export interface GfxParams {
  /** finesse de l'image : pixels par point d'écran, au plus (plafonnée ensuite par l'écran) */
  pixelRatio: number;
  /** carte des ombres (texels de côté) */
  shadowSize: number;
  /** des ombres portées ? Au dernier palier, plus aucune : ni leur passe, ni rien à l'écran */
  shadows: boolean;
  /** la carte des ombres ne se refait qu'une image sur `shadowEvery` quand la vue ne bouge pas */
  shadowEvery: number;
  /** part de la distance de base à laquelle les bêtes articulées restent affichées et animées à chaque image */
  faunaDetail: number;
  /** distance à partir de laquelle les arbres passent en version simplifiée */
  vegLod: number;
  /** halo lumineux de nuit (bloom) */
  glow: boolean;
  /** brume */
  mist: boolean;
  /** densité des particules (fumées, embruns…) */
  density: number;
  /** processeur ménagé : bêtes qui réfléchissent moins souvent, teintes du sol refaites plus lentement (à peine visible) */
  frugal: boolean;
  /** part des herbes, fleurs sauvages et roseaux dessinés */
  grass: number;
  /** part des bêtes montrées dans les groupes de trois et plus (la première toujours, voir `isSpare` de fauna.ts) */
  beasts: number;
}

/** Réglages de chaque niveau choisi à la main */
export const PRESETS: Record<Preset, GfxParams> = {
  high: { pixelRatio: 1.5, shadowSize: 2048, shadows: true, shadowEvery: 2, faunaDetail: 1, vegLod: 48, glow: true, mist: true, density: 1, frugal: false, grass: 1, beasts: 1 },
  medium: { pixelRatio: 1.25, shadowSize: 1536, shadows: true, shadowEvery: 2, faunaDetail: 0.8, vegLod: 40, glow: false, mist: true, density: 0.7, frugal: false, grass: 1, beasts: 1 },
  low: { pixelRatio: 1, shadowSize: 1024, shadows: true, shadowEvery: 3, faunaDetail: 0.6, vegLod: 32, glow: false, mist: false, density: 0.35, frugal: true, grass: 0.5, beasts: 0.6 },
};
// (« Réduite » ménage aussi le processeur : variante B choisie par l'auteur le 17 déc. 2026)

/** Paliers de « Auto » et de « Réduite » : chacun rogne un peu plus, du plus discret (l'image un peu moins fine) au plus visible (plus d'ombres) */
export const MAX_LEVEL = 7;

/** Réglages effectifs au palier `level` (0 : le préréglage tel quel) partant du préréglage `base` */
export function paramsAt(base: Preset, level: number): GfxParams {
  const p = { ...PRESETS[base] };
  const L = Math.max(0, Math.min(MAX_LEVEL, Math.round(level)));
  if (L >= 1) p.pixelRatio *= 0.9;
  if (L >= 2) { p.pixelRatio = PRESETS[base].pixelRatio * 0.8; p.shadowEvery = Math.max(p.shadowEvery, 3); p.glow = false; }
  if (L >= 3) { p.pixelRatio = PRESETS[base].pixelRatio * 0.72; p.shadowSize = Math.max(1024, p.shadowSize / 2); p.faunaDetail *= 0.85; p.frugal = true; }
  if (L >= 4) { p.pixelRatio = PRESETS[base].pixelRatio * 0.65; p.faunaDetail = PRESETS[base].faunaDetail * 0.7; p.vegLod *= 0.8; p.mist = false; p.density = Math.min(p.density, 0.5); }
  if (L >= 5) { p.pixelRatio = PRESETS[base].pixelRatio * 0.58; p.shadowSize = 1024; p.shadowEvery = 4; p.faunaDetail = PRESETS[base].faunaDetail * 0.6; p.vegLod = PRESETS[base].vegLod * 0.7; p.density = 0.35; }
  if (L >= 6) { p.pixelRatio = Math.max(0.5, PRESETS[base].pixelRatio * 0.5); p.shadowSize = 768; p.faunaDetail = PRESETS[base].faunaDetail * 0.5; p.vegLod = PRESETS[base].vegLod * 0.6; }
  // (le dernier recours, audit du 22 déc. 2026 : des joueurs restaient à 9 images par seconde en « Réduite », sans rien de plus à baisser)
  if (L >= 7) { p.shadows = false; p.frugal = true; p.vegLod = PRESETS[base].vegLod * 0.45; if (base === 'low') { p.grass *= 0.5; p.beasts *= 0.7; } }
  // la finesse ne descend jamais sous un demi-pixel par point : au-delà, l'image devient une bouillie
  p.pixelRatio = Math.max(0.5, Math.round(p.pixelRatio * 100) / 100);
  return p;
}

/**
 * Le départ du réglage « Auto » : la partie rame-t-elle dès ses premières secondes ? Les paliers de `AdaptiveQuality`
 * allègent surtout la carte graphique, un par un ; un petit ordinateur a besoin tout de suite du mode léger (les réglages de
 * « Réduite »). On juge la durée médiane des images, par périodes de `SPAN` secondes : un à-coup isolé n'y change rien.
 * Il faut deux périodes lentes de suite, après `GRACE` secondes de mise en train ; au-delà de `WATCH` secondes jugées, on
 * n'y revient plus (les paliers s'en chargent)
 */
export class LightStart {
  private settle = GRACE;
  private left = WATCH;
  private span: number[] = [];
  private sum = 0;
  private slow = 0;

  /** Encore en train de juger ? */
  get watching() { return this.left > 0; }

  /**
   * Une image de `ms`. `fair` : elle compte (ni chargement, ni fenêtre, ni cinématique, ni onglet caché) ; sinon, le jugement
   * reprend de zéro, mise en train comprise. Rend vrai une seule fois : il faut passer en mode léger
   */
  step(ms: number, fair: boolean): boolean {
    if (this.left <= 0) return false;
    // (plus d'une seconde entre deux images : l'onglet revient, ou l'ordinateur se réveille)
    if (!fair || ms > 1000) { this.settle = GRACE; this.span.length = 0; this.sum = this.slow = 0; return false; }
    const dt = ms / 1000;
    if (this.settle > 0) { this.settle -= dt; return false; }
    this.span.push(ms);
    this.sum += dt;
    if (this.sum < SPAN) return false;
    const median = this.span.sort((a, b) => a - b)[this.span.length >> 1];
    this.left -= this.sum;
    this.span.length = 0;
    this.sum = 0;
    this.slow = median > LIGHT_MS ? this.slow + 1 : 0;
    if (this.slow < 2) return false;
    this.left = 0;
    return true;
  }
}
/**
 * Les images par seconde de la partie, pour la mesure d'audience (docs/mesure-audience.md) : la moyenne, et la part des images
 * affichées à moins de 30 par seconde. `read` rend le relevé depuis le précédent, et repart de zéro ; null tant qu'il n'y a
 * pas `READ_MIN` secondes jugées (elles comptent alors pour le relevé suivant)
 */
export class FpsMeter {
  private n = 0;
  private slow = 0;
  private sec = 0;
  /** Une image de `ms` ; `fair` : elle compte (voir `LightStart.step`) */
  add(ms: number, fair: boolean) {
    if (!fair || !(ms > 0) || ms > 1000) return;
    this.n++;
    this.sec += ms / 1000;
    // (une marge : à 30 images par seconde tout juste, une image dure 33,3 ms à peu de chose près)
    if (ms > 34) this.slow++;
  }
  read(): { fps: number; slow: number } | null {
    if (this.sec < READ_MIN) return null;
    const r = { fps: this.n / this.sec, slow: (100 * this.slow) / this.n };
    this.n = this.slow = this.sec = 0;
    return r;
  }
}
const READ_MIN = 10;

/** Secondes de mise en train, d'une période jugée, et de jugement en tout */
const GRACE = 3, SPAN = 4, WATCH = 32;
/**
 * Image médiane (ms) au-delà de laquelle la partie rame : moins de 28 images par seconde. Pas 30 : un navigateur en économie
 * d'énergie plafonne à 30 images par seconde, sans que l'ordinateur peine
 */
const LIGHT_MS = 36;

/** Secondes après une remontée où elle peut encore être reprise, et lenteur (ms) d'un navigateur plafonné à 30 */
const RETRY = 20, CAP_MS = 38;
/** Une remontée reprise avant ce délai (secondes) fait doubler l'attente avant la suivante, `CALM_MAX` secondes au plus */
const HOLD = 180, CALM_MAX = 300;
/**
 * Paliers sans effet, à 30 images par seconde tout rond, avant de conclure que c'est le navigateur qui plafonne. Une image de
 * 17 à 33 ms calée sur l'écran en dure 33,3 aussi : une machine qui gagne peu à chaque palier n'arrive à 60 qu'au quatrième ou
 * au cinquième. Une fois conclu, deux suffisent
 */
const PROOF = 5, PROOF_AGAIN = 2;

/**
 * Contrôleur du réglage « Auto » : une moyenne glissante du temps d'image ; au-dessus de `slowMs` pendant `patience`
 * secondes, on descend d'un palier (puis on attend un peu avant d'en redescendre un) ; sous `fastMs` pendant longtemps, on
 * remonte d'un palier. Un palier remonté qui fait aussitôt baisser les images est repris, n'est plus retenté qu'après une
 * attente doublée, et plus du tout de la partie à la deuxième fois : pas de va-et-vient visible. L'attente double aussi quand la
 * remontée est reprise plus tard (`HOLD`) : le joueur passe d'une vue proche à une vue large, le halo clignoterait.
 * `fastMs` est au-dessus de 16,7 ms : un écran à 60 images par seconde ne descend jamais dessous, et « Auto » n'y remontait
 * jamais (audit du 22 déc. 2026).
 * Un navigateur plafonné à 30 images par seconde (économie d'énergie) : baisser n'y change rien. Après `PROOF` paliers sans
 * effet, ils sont rendus et la lenteur se juge au-delà de `CAP_MS`
 */
export class AdaptiveQuality {
  level = 0;
  /** moyenne glissante du temps d'image (ms) */
  avg = 16;
  private slowFor = 0;
  private fastFor = 0;
  private cooldown = 0;
  /** secondes de calme qu'il faut avant de remonter d'un palier (doublées à chaque remontée qui a dû être reprise) */
  private calmNeeded: number;
  /** la dernière remontée (secondes depuis) : si l'on redescend aussitôt, la remontée était prématurée */
  private sinceUp = Infinity;
  /** le palier le plus haut où l'on remonte encore, et les remontées reprises de suite */
  private floor = 0;
  private failed = 0;
  /** plafonné à 30 par le navigateur ; les jugements de suite à cette vitesse, la moyenne au dernier, le palier au premier */
  private capped = false;
  private vain = 0;
  private vainAvg = 0;
  private vainFrom = 0;
  private proof = PROOF;

  constructor(readonly max = MAX_LEVEL, readonly slowMs = 28, readonly fastMs = 18, readonly patience = 2, calm = 10) {
    this.calmNeeded = calm;
  }

  /**
   * Une image de `ms` : renvoie le nouveau palier si l'on vient d'en changer, sinon -1. `calm` : l'image compte pour remonter
   * (une fenêtre ouverte ou une cinématique, plus légères ou plus lourdes que la partie, n'en disent rien)
   */
  step(ms: number, calm = true): number {
    // un à-coup isolé (pose d'un bâtiment, chargement) ne compte pas comme une lenteur durable
    const m = Math.min(ms, 100), dt = m / 1000;
    this.avg += (m - this.avg) * 0.06;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.sinceUp += dt;
    // le temps de repos après un changement de palier ne compte ni comme lenteur ni comme calme : on juge le nouveau palier
    // (juste après une remontée, on est plus exigeant : elle ne doit pas coûter la fluidité qu'on avait)
    const slow = this.sinceUp < RETRY ? this.fastMs + 5 : this.capped ? CAP_MS : this.slowMs;
    if (this.capped && this.avg < this.slowMs) { this.capped = false; this.vain = 0; }
    if (this.cooldown > 0) { this.slowFor = 0; this.fastFor = 0; }
    else if (this.avg > slow) { this.slowFor += dt; this.fastFor = 0; }
    else if (this.avg < this.fastMs) { this.fastFor = calm ? this.fastFor + dt : 0; this.slowFor = 0; }
    else { this.slowFor = 0; this.fastFor = 0; }
    if (this.slowFor >= this.patience && this.cooldown <= 0) {
      this.slowFor = 0;
      this.cooldown = 3;
      // (30 images par seconde tout rond, et les derniers paliers n'y ont rien changé : c'est le navigateur qui plafonne)
      if (Math.abs(this.avg - 33.3) > 1.5) this.vain = 0;
      else if (this.vain && Math.abs(this.avg - this.vainAvg) < 0.8) this.vain++;
      else { this.vain = 1; this.vainFrom = this.level; }
      this.vainAvg = this.avg;
      if (this.vain > this.proof || (this.vain > PROOF_AGAIN && this.level >= this.max)) {
        const given = this.level > this.vainFrom;
        this.capped = true; this.vain = 0; this.proof = PROOF_AGAIN;
        this.level = this.vainFrom;
        return given ? this.level : -1;
      }
      if (this.level >= this.max) return -1;
      this.level++;
      // on avait remonté il y a peu : la machine n'en veut pas, on attendra deux fois plus avant de réessayer. Reprise aussitôt,
      // la remontée n'est retentée qu'une seule fois
      if (this.sinceUp < HOLD) {
        this.calmNeeded = Math.min(CALM_MAX, this.calmNeeded * 2);
        if (this.sinceUp < RETRY && ++this.failed >= 2) this.floor = this.level;
        this.sinceUp = Infinity;
      }
      return this.level;
    }
    if (this.fastFor >= this.calmNeeded && this.cooldown <= 0 && this.level > this.floor) {
      // (la remontée d'avant a tenu : on oublie ses échecs)
      if (this.sinceUp >= RETRY && this.sinceUp < Infinity) this.failed = 0;
      this.level--;
      this.vain = 0;
      this.fastFor = 0;
      this.cooldown = 5;
      this.sinceUp = 0;
      return this.level;
    }
    return -1;
  }
}
