/**
 * Le tracé d'un chemin entre des bâtiments posés librement (`autoRoad` s'en sert) : cherché au quart de case, à la distance
 * exacte des murs, puis tendu, arrondi à chaque virage et mené d'équerre jusqu'à la rue. Une ligne qui ne tient pas entre les
 * murs n'est jamais proposée. Rien ici ne modifie le monde
 */
import { World, N, VEG_FOREST, VEG_FIELD, VEG_GARDEN, VEG_ROCKS, ROAD_SLOPE, STREET_MIN } from '../world/world';
import { rasterize, roundPts, sampleCurve } from '../world/curves';
import { Pose, distTo, poseOf } from './pose';
import { nearestStreet, streetEnd } from './snap';
import { Heap } from '../sim/agents';

/** Pas de la recherche (en cases), et distance d'un point cherché aux murs : un peu plus que le strict nécessaire */
const STEP = 0.25, CLEAR = STREET_MIN + 0.055;
/** En deçà de tant d'un mur ou d'une rue, le pas coûte plus cher : on passe au milieu des ruelles, on ne longe pas une rue */
const ROOMY = 0.75, BESIDE = 0.9;
/** Surcoût d'un pas tout contre un mur, tout contre une rue */
const TIGHT = 1.8, ALONG = 2.4;
/** Eau et failles : surcoût d'une case de pont, et d'un nouveau franchissement (les mêmes que sur la grille) */
const WET = 8, CROSS = 14;
/** On rejoint une rue ou une porte d'aussi loin, tout droit */
const REACH = 0.5;
/** Arrondi d'un virage : la longueur prise sur chaque côté, la plus grande qui tient */
const ROUND = [1.6, 1.2, 0.9, 0.65, 0.45, 0.3, 0.18];
/** Un virage plus fort que cela (en radians, sur moins d'une demi-case) se voit comme un angle cassé */
export const BROKEN = 0.7;

/** À tant de cases du bout d'une rue, au moins, un chemin la rejoint par le côté : ce bout reste devant sa porte (`junction`) */
const BACK = [1.2, 0.85];
/** Détour admis pour cela (en cases), et l'angle (en radians) au-delà duquel deux rues bout à bout font un coude */
const ASIDE = 2.5, ELBOW = 0.6;

/** Ce qu'on cherche à joindre : les points (x, z à la suite) qui s'y trouvent, case par case */
export type Targets = (k: number) => number[];
/** `pts` : la ligne trouvée (x, z à la suite) ; null : aucune. `stuck` : enfermé entre des murs, et non trop loin */
export interface Link { pts: number[] | null; stuck: boolean }

/** Les points d'une rue qu'un chemin peut rejoindre : sa ligne si elle est en courbe, sinon le milieu de la case */
export const streetPoints = (w: World, k: number): number[] =>
  (!w.road[k] ? [] : w.curveAt(k) ? w.roadPoints(k) : [(k % N) + 0.5, Math.floor(k / N) + 0.5]);

/** Le terrain autour d'un tracé : ce que coûte chaque point, gardé case par case le temps d'une recherche */
class Ground {
  private base = new Map<number, number>();
  private walls = new Map<number, Pose[]>();
  private streets = new Map<number, number[]>();
  /** `ghost` : un bâtiment encore en main, dont les murs comptent déjà */
  constructor(private w: World, private ghost: Pose[]) {}

  /** Coût d'une case, sans ses murs (Infinity : pas de route ici) : pente, arbres, champs et eau, comme sur la grille */
  private cell(k: number): number {
    let c = this.base.get(k);
    if (c !== undefined) return c;
    const w = this.w, x = k % N, z = Math.floor(k / N), v = w.veg[k], gap = w.isGap(x, z);
    if (!w.road[k] && (!w.canRoad(x, z, true) || (!gap && w.cellSlope(x, z) >= ROAD_SLOPE))) c = Infinity;
    else c = 1 + w.cellSlope(x, z) * 1.5 + (v === VEG_FOREST || v === VEG_ROCKS ? 0.8 : v === VEG_FIELD || v === VEG_GARDEN ? 6 : 0) + (gap && !w.road[k] ? WET : 0);
    this.base.set(k, c);
    return c;
  }
  open(k: number) { return isFinite(this.cell(k)); }

  /** Distance au mur le plus proche (Infinity : aucun tout près) */
  clear(x: number, z: number): number {
    const cx = Math.floor(x), cz = Math.floor(z), k = cz * N + cx;
    let l = this.walls.get(k), d = Infinity;
    if (!l) this.walls.set(k, (l = this.w.neighbours({ cx: cx + 0.5, cz: cz + 0.5, yaw: 0, s: 1 }, ROOMY).filter((b) => b.kind !== 'gate').map(poseOf).concat(this.ghost)));
    for (const p of l) d = Math.min(d, distTo(p, x, z));
    return d;
  }

  /** Distance à la ligne de la rue la plus proche, dans les cases voisines */
  private street(x: number, z: number): number {
    const cx = Math.floor(x), cz = Math.floor(z), k = cz * N + cx;
    let l = this.streets.get(k), d = Infinity;
    if (!l) {
      l = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (this.w.inCells(cx + dx, cz + dz)) l.push(...this.w.roadPoints(k + dz * N + dx));
      this.streets.set(k, l);
    }
    for (let i = 0; i + 1 < l.length; i += 2) d = Math.min(d, Math.hypot(l[i] - x, l[i + 1] - z));
    return d;
  }

  /** Ce que coûte une case de longueur en ce point (Infinity : on n'y passe pas) */
  price(x: number, z: number, min = CLEAR): number {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!this.w.inCells(cx, cz)) return Infinity;
    const c = this.cell(cz * N + cx);
    if (!isFinite(c)) return Infinity;
    const wall = this.clear(x, z);
    if (wall < min) return Infinity;
    const st = this.street(x, z);
    return c + (wall < ROOMY ? (TIGHT * (ROOMY - wall)) / (ROOMY - STREET_MIN) : 0) + (st < BESIDE ? (ALONG * (BESIDE - st)) / BESIDE : 0);
  }

  /** Ce que coûte une ligne entière, ponts neufs compris (Infinity : elle mord un mur, ou passe par une case interdite) */
  line(pts: number[]): number {
    const s = sampleCurve(pts), w = this.w;
    let sum = 0, wet = true;
    for (let i = 0; i + 1 < s.length; i += 2) {
      const p = this.price(s[i], s[i + 1], STREET_MIN + 0.005);
      if (!isFinite(p)) return Infinity;
      if (i) sum += p * Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      const cx = Math.floor(s[i]), cz = Math.floor(s[i + 1]), now = w.isGap(cx, cz) && !w.road[w.ci(cx, cz)];
      if (now && !wet) sum += CROSS;
      wet = now;
    }
    // (la case de coin d'un passage en diagonale devient aussi une route)
    return rasterize(pts, N).every((k) => this.open(k)) ? sum : Infinity;
  }
}

/**
 * Le chemin le moins coûteux d'un des points `from` (x, z à la suite) à l'un des points visés, long de `max` cases au plus :
 * recherche (Dijkstra, au quart de case), ligne tendue, arrivée d'équerre sur la rue, virages arrondis. `shut` : les cases où
 * il ne passe pas (le réseau d'où l'on part) ; `ghost` : les murs d'un bâtiment pas encore posé
 */
export function link(w: World, from: number[], targets: Targets, max: number, shut: (k: number) => boolean = () => false, ghost: Pose[] = []): Link {
  const g = new Ground(w, ghost);
  // (le pied de la porte est pris : un mur, un fossé, l'eau)
  if (from.length === 2 && !isFinite(g.price(from[0], from[1], STREET_MIN))) return { pts: null, stuck: true };
  let x0 = N, z0 = N, x1 = 0, z1 = 0;
  for (let i = 0; i + 1 < from.length; i += 2) { x0 = Math.min(x0, from[i]); x1 = Math.max(x1, from[i]); z0 = Math.min(z0, from[i + 1]); z1 = Math.max(z1, from[i + 1]); }
  x0 = Math.max(0, Math.floor(x0 - max)); z0 = Math.max(0, Math.floor(z0 - max)); x1 = Math.min(N, Math.ceil(x1 + max)); z1 = Math.min(N, Math.ceil(z1 + max));
  if (x1 <= x0 || z1 <= z0) return { pts: null, stuck: false };
  // (rien à joindre dans les parages : inutile de fouiller)
  const near = new Map<number, number[]>();
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const k = z * N + x, t = targets(k); if (t.length) near.set(k, t); }
  if (!near.size) return { pts: null, stuck: false };
  const W = Math.round((x1 - x0) / STEP), H = Math.round((z1 - z0) / STEP);
  const px = (i: number) => x0 + ((i % W) + 0.5) * STEP, pz = (i: number) => z0 + (Math.floor(i / W) + 0.5) * STEP, cellAt = (i: number) => Math.floor(pz(i)) * N + Math.floor(px(i));
  const dist = new Float32Array(W * H).fill(Infinity), len = new Float32Array(W * H), prev = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H), prices = new Float32Array(W * H).fill(-1), heap = new Heap();
  const price = (i: number) => { if (prices[i] < 0) prices[i] = shut(cellAt(i)) ? Infinity : g.price(px(i), pz(i)); return prices[i]; };
  // départ : les points de la recherche autour de chaque point donné (`prev` : -2 moins son rang)
  for (let i = 0; i + 1 < from.length; i += 2) {
    const cx = Math.floor((from[i] - x0) / STEP), cz = Math.floor((from[i + 1] - z0) / STEP);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const jx = cx + dx, jz = cz + dz, j = jz * W + jx;
      if (jx < 0 || jz < 0 || jx >= W || jz >= H || !isFinite(price(j))) continue;
      const d = Math.hypot(px(j) - from[i], pz(j) - from[i + 1]);
      if (d * price(j) < dist[j] && isFinite(g.line([from[i], from[i + 1], px(j), pz(j)]))) { dist[j] = d * price(j); len[j] = d; prev[j] = -2 - i; heap.push(dist[j], j); }
    }
  }
  /** Le point visé le plus proche d'ici, tout droit, sans rien toucher */
  const arrive = (i: number): [number, number] | null => {
    const x = px(i), z = pz(i), cx = Math.floor(x), cz = Math.floor(z);
    let best: [number, number] | null = null, bd = REACH;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (let t = near.get((cz + dz) * N + cx + dx) ?? [], j = 0; j + 1 < t.length; j += 2) {
      const d = Math.hypot(t[j] - x, t[j + 1] - z);
      if (d < bd) { bd = d; best = [t[j], t[j + 1]]; }
    }
    return best && isFinite(g.line([x, z, ...best])) ? best : null;
  };
  let far = false;
  while (heap.size) {
    const i = heap.pop();
    if (done[i]) continue;
    done[i] = 1;
    const end = arrive(i);
    if (end) {
      const way: number[] = [end[1], end[0]];
      let j = i;
      for (; j >= 0; j = prev[j]) way.push(pz(j), px(j));
      way.push(from[-2 - j + 1], from[-2 - j]);
      return { pts: finish(w, g, way.reverse()), stuck: false };
    }
    const ix = i % W, iz = Math.floor(i / W), here = cellAt(i), wetHere = w.isGap(here % N, Math.floor(here / N));
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const nx = ix + dx, nz = iz + dz;
      if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const n = nz * W + nx;
      if (done[n] || !isFinite(price(n))) continue;
      const l = STEP * (dx && dz ? Math.SQRT2 : 1), cell = cellAt(n);
      if (len[i] + l > max) { far = true; continue; }
      // (en biais par le coin d'une case : la case d'à côté devient une route elle aussi)
      if (dx && dz && (!isFinite(price(iz * W + nx)) || !isFinite(price(nz * W + ix)))) continue;
      const cross = cell !== here && !wetHere && !w.road[cell] && w.isGap(cell % N, Math.floor(cell / N)) ? CROSS : 0, d = dist[i] + ((price(i) + price(n)) / 2) * l + cross;
      if (d < dist[n]) { dist[n] = d; len[n] = len[i] + l; prev[n] = i; heap.push(d, n); }
    }
  }
  return { pts: null, stuck: !far };
}

/** Le bout d'une rue qui ne mène plus loin (une impasse), et vers où elle allait */
interface DeadEnd { x: number; z: number; ox: number; oz: number }
/** Les impasses autour de ce point, à `r` cases : le bout d'une courbe qu'aucune autre rue ne touche, une case de rue à une seule voisine */
function deadEnds(w: World, x: number, z: number, r: number): DeadEnd[] {
  const out: DeadEnd[] = [], cells = w.curveCells(), near = (a: number, b: number) => Math.hypot(a - x, b - z) <= r;
  for (const c of w.curves) {
    const m = c.pts.length;
    for (const [i, j] of [[0, 2], [m - 2, m - 4]]) {
      const ex = c.pts[i], ez = c.pts[i + 1], cx = Math.floor(ex), cz = Math.floor(ez);
      if (!near(ex, ez) || !w.inCells(cx, cz)) continue;
      const k = w.ci(cx, cz), by = [k, k + 1, k - 1, k + N, k - N].filter((q) => w.road[q]);
      if (by.some((q) => q !== k && w.spliced(k, q))) continue;
      const others = new Set(by.flatMap((q) => cells.get(q)?.ids ?? []).filter((id) => id !== c.id));
      if (w.curves.some((o) => others.has(o.id) && touches(o.pts, ex, ez))) continue;
      const d = Math.hypot(ex - c.pts[j], ez - c.pts[j + 1]) || 1;
      out.push({ x: ex, z: ez, ox: (ex - c.pts[j]) / d, oz: (ez - c.pts[j + 1]) / d });
    }
  }
  for (let cz = Math.floor(z - r); cz <= z + r; cz++) for (let cx = Math.floor(x - r); cx <= x + r; cx++) {
    if (!w.inCells(cx, cz) || !w.road[w.ci(cx, cz)] || w.curveAt(w.ci(cx, cz)) || !near(cx + 0.5, cz + 0.5)) continue;
    const l = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => w.inCells(cx + dx, cz + dz) && w.road[w.ci(cx + dx, cz + dz)]);
    if (l.length === 1) out.push({ x: cx + 0.5, z: cz + 0.5, ox: -l[0][0], oz: -l[0][1] });
  }
  return out;
}
/** Cette ligne passe-t-elle par ce point, à un tiers de case près ? */
function touches(pts: number[], x: number, z: number) {
  const l = sampleCurve(pts);
  for (let i = 0; i + 1 < l.length; i += 2) if (Math.hypot(l[i] - x, l[i + 1] - z) < 0.33) return true;
  return false;
}
/** Une ligne qui finit là, venant de (qx, qz), fait-elle un coude avec le bout d'une rue ? (dans son axe, elle la prolonge) */
function elbow(ends: DeadEnd[], x: number, z: number, qx: number, qz: number) {
  const d = Math.hypot(qx - x, qz - z) || 1;
  return ends.some((e) => { const r = Math.hypot(e.x - x, e.z - z); return r < BACK[1] && (r > 0.3 || ((qx - x) * e.ox + (qz - z) * e.oz) / d < Math.cos(ELBOW)); });
}
/**
 * Comme `link`, mais vers une rue : un chemin qui la rejoindrait à son bout, de biais, y arrive plutôt un peu avant, par le
 * côté. C'est un vrai carrefour, pas un coude sec, et le bout de la rue reste devant la porte où il menait. Faute de place, ou
 * si le détour est trop long, le coude reste
 */
export function junction(w: World, from: number[], targets: Targets, max: number, shut?: (k: number) => boolean, ghost?: Pose[]): Link {
  const first = link(w, from, targets, max, shut, ghost), p = first.pts;
  if (!p) return first;
  const l = sampleCurve(p), n = l.length, q = Math.min(12, n - 2), streets = from.length > 2;
  const at = [...deadEnds(w, l[n - 2], l[n - 1], 3), ...(streets ? deadEnds(w, l[0], l[1], 3) : [])];
  const bent = (s: number[]) => { const m = s.length, h = Math.min(12, m - 2); return elbow(at, s[m - 2], s[m - 1], s[m - 2 - h], s[m - 1 - h]) || (streets && elbow(at, s[0], s[1], s[h], s[h + 1])); };
  if (!at.length || !q || !bent(l)) return first;
  const long = n / 20, sharp = Math.max(BROKEN, sharpest(p));
  for (const back of BACK) {
    const away = (t: number[]) => t.filter((_, i) => { const j = i - (i % 2); return at.every((e) => Math.hypot(e.x - t[j], e.z - t[j + 1]) >= back); });
    const start = streets ? away(from) : from;
    if (!start.length) continue;
    const t = link(w, start, (k) => away(targets(k)), Math.min(max, long + ASIDE), shut, ghost).pts;
    if (t && sharpest(t) < sharp && !bent(sampleCurve(t))) return { pts: t, stuck: false };
  }
  return first;
}

/** La ligne brute de la recherche, rendue présentable : tendue, d'équerre aux rues qu'elle rejoint, virages arrondis */
function finish(w: World, g: Ground, raw: number[]): number[] | null {
  const at = (i: number): [number, number] => [raw[i * 2], raw[i * 2 + 1]], n = raw.length / 2;
  // tout droit d'aussi loin que possible, tant que cela ne coûte pas plus cher (ni mur frôlé, ni champ, ni pont de plus)
  const cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + g.line([...at(i - 1), ...at(i)]));
  const line: [number, number][] = [at(0)];
  for (let i = 0; i < n - 1;) {
    let j = n - 1;
    while (j > i + 1 && !(g.line([...at(i), ...at(j)]) <= (cum[j] - cum[i]) * 1.03 + 0.05)) j--;
    line.push(at(j));
    i = j;
  }
  // d'équerre aux deux bouts si possible, sinon à un seul, et chaque virage arrondi au mieux : la première ligne sans angle
  // cassé l'emporte, sinon la moins cassée (au pire la ligne brute : ses points sont à l'écart des murs)
  const end = square(w, g, line), both = square(w, g, [...end].reverse()).reverse(), start = square(w, g, [...line].reverse()).reverse();
  let best: number[] | null = null, bs = Infinity;
  for (const l of [both, end, start, line]) for (let r = 0; r < ROUND.length; r++) {
    // (au centième, comme la garde `addCurve` : ce sont ces points-là qui doivent tenir entre les murs)
    const pts = roundPts(rounded(g, l, ROUND.slice(r)).flat()), sharp = sharpest(pts);
    if (sharp >= bs || !isFinite(g.line(pts))) continue;
    best = pts; bs = sharp;
    if (sharp < BROKEN) return pts;
  }
  return best ?? [line.flat(), raw].map(roundPts).find((l) => isFinite(g.line(l))) ?? null;
}

/** Le plus fort changement de cap de la ligne, d'un cinquième de case avant un point à un cinquième après */
export function sharpest(pts: number[]): number {
  const l = sampleCurve(pts);
  let out = 0;
  for (let i = 4; i + 5 < l.length; i += 2) {
    const t = Math.atan2(l[i + 5] - l[i + 1], l[i + 4] - l[i]) - Math.atan2(l[i + 1] - l[i - 3], l[i] - l[i - 4]);
    out = Math.max(out, Math.abs(Math.atan2(Math.sin(t), Math.cos(t))));
  }
  return out;
}

/** Le dernier pas, mené d'équerre sur la rue qu'il rejoint (au bout d'une impasse, il la prolonge ; loin d'une rue, rien) */
function square(w: World, g: Ground, line: [number, number][]): [number, number][] {
  const e = line[line.length - 1], q = line[line.length - 2], st = nearestStreet(w, e[0], e[1], 0.15);
  if (!st || streetEnd(w, st.x, st.z, st.t, q[0], q[1])) return line;
  const side = Math.sign((q[0] - e[0]) * -st.t[1] + (q[1] - e[1]) * st.t[0]) || 1, nx = -st.t[1] * side, nz = st.t[0] * side, L = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1;
  if (((q[0] - e[0]) * nx + (q[1] - e[1]) * nz) / L > 0.88) return line;
  for (const d of [1.1, 0.8, 0.55]) {
    if (d > L) continue;
    const p: [number, number] = [e[0] + nx * d, e[1] + nz * d];
    if (isFinite(g.line([...q, ...p, ...e]))) return [...line.slice(0, -1), p, e];
  }
  return line;
}

/** Chaque virage arrondi autant que la place le permet, l'un après l'autre */
function rounded(g: Ground, line: [number, number][], radii: number[]): [number, number][] {
  const out: [number, number][] = [line[0]], dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 1; i < line.length - 1; i++) {
    const a = out[out.length - 1], b = line[i], c = line[i + 1], la = dist(a, b), lc = dist(b, c), roomC = i === line.length - 2 ? lc : lc / 2;
    if (la < 0.02 || lc < 0.02) continue;
    const u = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], v = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    // (presque tout droit : rien à arrondir)
    let bend: [number, number][] = [b];
    if (u[0] * v[0] + u[1] * v[1] > -0.995) for (const r of radii) {
      const ra = Math.min(r, la * 0.95), rc = Math.min(r, roomC * 0.95), p = [b[0] + u[0] * ra, b[1] + u[1] * ra], q = [b[0] + v[0] * rc, b[1] + v[1] * rc], arc: [number, number][] = [];
      for (let s = 0; s <= 6; s++) { const t = s / 6, m = 1 - t; arc.push([m * m * p[0] + 2 * m * t * b[0] + t * t * q[0], m * m * p[1] + 2 * m * t * b[1] + t * t * q[1]]); }
      if (isFinite(g.line([...a, ...arc.flat(), ...c]))) { bend = arc; break; }
    }
    out.push(...bend);
  }
  out.push(line[line.length - 1]);
  return out;
}
