import { World, N, GIANT_R, VEG_FOREST, VEG_ROCKS, BIOME_TEMPERATE, BIOME_TAIGA, MOUNTAIN_H } from './world';
import { hash2, smoothstep, lerp } from '../core/rng';
import { KINDS } from '../build/catalog';

/**
 * Le grand arbre : un seul sur la carte, un vieux camphrier immense sous lequel Damaris joue avec son chien Captain (vue :
 * `render/giantTree.ts`). Il se pose à la génération, dans un coin de prairie dégagé loin de la place du village ; une partie
 * commencée avant lui le reçoit au chargement, sur une place libre. Son emprise (`World.giantCells`, rayon `GIANT_R`) est un
 * décor : ni bâtiment, ni route, ni plantation, ni relief retouché, et ni la gomme ni la démolition ne le rasent
 */

/** Marge libre autour de l'emprise, à la pose : le jeu de Damaris et de Captain, et un peu d'air autour de la couronne */
export const GIANT_ROOM = 4;
/** Distance minimale à la place du village (cases), et celle où l'on cesse de préférer plus loin */
export const GIANT_FAR = 34, GIANT_FAR_MAX = 70;
/** Hauteurs du sol acceptées (une prairie, pas la plage, pas la montagne) et pente la plus forte sous l'emprise */
const LOW = 0.45, HIGH = MOUNTAIN_H - 0.4, STEEP = 0.4;

/** Le cœur du village : sa place (ou le premier bâtiment), sinon l'endroit où une partie neuve le commencerait */
export function villageHome(w: World): [number, number] {
  let first: [number, number] | null = null;
  for (const b of w.buildings.values()) {
    const s = KINDS[b.kind]?.size ?? 1;
    const at: [number, number] = [b.px ?? b.x + s / 2, b.pz ?? b.z + s / 2];
    if (b.kind === 'gather') return at;
    first ??= at;
  }
  if (first) return first;
  const [sx, sz] = w.startSpot(), S = KINDS.gather.size;
  return [sx + S / 2, sz + S / 2];
}

/**
 * La case (cx, cz) peut-elle porter le grand arbre ? Sur l'île principale, loin du bord ; une prairie tempérée ou de taïga,
 * assez plate, hors de l'eau ; ni bâtiment, ni route, ni champ, ni décor unique, ni pétrole sur l'emprise et sa marge
 */
export function giantFits(w: World, cx: number, cz: number): boolean {
  const R = GIANT_R + GIANT_ROOM, r = Math.ceil(R);
  if (cx - r < 2 || cz - r < 2 || cx + r > N - 3 || cz + r > N - 3) return false;
  const k0 = w.ci(cx, cz), b = w.biome[k0];
  if (b !== BIOME_TEMPERATE && b !== BIOME_TAIGA) return false;
  for (let z = cz - r; z <= cz + r; z++)
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot(x - cx, z - cz);
      if (d > R) continue;
      const k = w.ci(x, z);
      if (!w.inMain(x, z) || w.onPortalIsland(x, z)) return false;
      if (w.foot[k] || w.road[k] || w.decor[k] || w.lake[k] || w.rift[k] || w.paving[k]) return false;
      const v = w.veg[k];
      if (v && v !== VEG_FOREST && v !== VEG_ROCKS) return false;
      const a = w.cellAvg(x, z);
      if (a < LOW || w.isWet(x, z)) return false;
      if (d <= GIANT_R + 1) {
        // (sous la couronne : un sol presque plat, sans rocaille ni pétrole ni eau proche)
        if (a > HIGH || w.cellSlope(x, z) > STEEP || w.oil[k] || w.waterDist[k] < 3) return false;
      }
    }
  return true;
}

/**
 * La montée la plus forte autour de (x, z), au-delà de l'emprise (de 4,5 à 6,5 cases) : son angle et ce qu'elle gagne de
 * hauteur. La chute d'eau des Mahina s'adosse à une pente de l'île, falaise vers l'amont (retour de l'auteur, 12 déc. 2026)
 */
export function giantUphill(w: World, x: number, z: number): { a: number; rise: number } {
  // (les hauteurs des cases, pas le relief affiché : à la génération, il n'est pas encore calculé)
  const h = (px: number, pz: number) => { const cx = Math.floor(px), cz = Math.floor(pz); return w.inCells(cx, cz) ? w.cellAvg(cx, cz) : 0; };
  const h0 = h(x, z);
  let a = 0, rise = -Infinity;
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    let s = 0;
    for (const d of [4.5, 5.5, 6.5]) s += h(x + Math.cos(t) * d, z + Math.sin(t) * d);
    if (s / 3 - h0 > rise) { rise = s / 3 - h0; a = t; }
  }
  return { a, rise };
}

/** La chute d'eau (partie mahina, ou île de lagon) plutôt que le camphrier */
const fallsHere = (w: World) => w.civ === 'polynesiens' || w.carte === 'lagon';

/** Note d'une place (plus petite : meilleure) : une prairie dégagée, plate, loin du village mais pas au bout du monde */
function score(w: World, cx: number, cz: number, home: [number, number]): number {
  let wood = 0, rough = 0;
  for (let z = cz - 6; z <= cz + 6; z++)
    for (let x = cx - 6; x <= cx + 6; x++) {
      if (!w.inCells(x, z) || Math.hypot(x - cx, z - cz) > 6) continue;
      if (w.veg[w.ci(x, z)] === VEG_FOREST) wood++;
      if (Math.hypot(x - cx, z - cz) <= GIANT_R + 1) rough += w.cellSlope(x, z);
    }
  const far = Math.hypot(cx + 0.5 - home[0], cz + 0.5 - home[1]);
  // (une lisière à quelques cases ne gêne pas : c'est même joli ; une forêt tout autour, si)
  // (la chute d'eau : une place au pied d'une pente, qui monte d'au moins une hauteur derrière elle)
  const slope = fallsHere(w) ? Math.min(1.2, Math.max(0, giantUphill(w, cx + 0.5, cz + 0.5).rise - 0.15)) * 20 : 0;
  return Math.max(0, wood - 12) * 0.6 + rough * 1.5 - slope + Math.max(0, far - GIANT_FAR_MAX) * 0.3 + hash2(cx, cz, w.seed + 1951) * 6;
}

/**
 * Les lignes d'écoulement du relief, sur la grille des sommets (`(N + 1)²`) : chaque sommet se déverse vers son voisin le plus
 * bas (relief rempli depuis la mer et les bords, pas de cuvette), `acc` compte les sommets qui passent par lui. Un fond de
 * vallée a une grande accumulation ; `up` remonte la vallée (le voisin amont de plus grande accumulation)
 */
export function flowField(w: World): { S: number; acc: Float32Array; up: Int32Array } {
  const S = N + 1, V = S * S, h = w.heights, f = new Float32Array(V), done = new Uint8Array(V), order = new Int32Array(V);
  // (tas binaire sur `f`)
  const heap = new Int32Array(V);
  let size = 0, n = 0;
  const push = (i: number) => {
    let c = size++;
    heap[c] = i;
    while (c > 0) { const p = (c - 1) >> 1; if (f[heap[p]] <= f[i]) break; heap[c] = heap[p]; c = p; }
    heap[c] = i;
  };
  const pop = () => {
    const top = heap[0], last = heap[--size];
    let c = 0;
    for (;;) {
      const l = 2 * c + 1, r = l + 1;
      let m = -1, mv = f[last];
      if (l < size && f[heap[l]] < mv) { m = l; mv = f[heap[l]]; }
      if (r < size && f[heap[r]] < mv) m = r;
      if (m < 0) break;
      heap[c] = heap[m]; c = m;
    }
    if (size) heap[c] = last;
    return top;
  };
  for (let i = 0; i < V; i++) {
    const x = i % S, z = (i / S) | 0;
    if (h[i] <= 0.02 || !x || !z || x === S - 1 || z === S - 1) { f[i] = h[i]; done[i] = 1; push(i); }
  }
  const rec = new Int32Array(V).fill(-1);
  while (size) {
    const i = pop(), x = i % S, z = (i / S) | 0;
    order[n++] = i;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, nz = z + dz;
        if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= S || nz >= S) continue;
        const j = nz * S + nx;
        if (done[j]) continue;
        // (une cuvette se remplit jusqu'à son seuil, avec une pente infime qui mène au seuil)
        done[j] = 1; f[j] = Math.max(h[j], f[i] + 1e-4); rec[j] = i; push(j);
      }
  }
  // (le receveur : la plus grande pente du relief rempli, sinon le sommet qui l'a atteint)
  for (let i = 0; i < V; i++) {
    const x = i % S, z = (i / S) | 0;
    let bd = 0;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, nz = z + dz;
        if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= S || nz >= S) continue;
        const j = nz * S + nx, d = (f[i] - f[j]) / Math.hypot(dx, dz);
        if (d > bd) { bd = d; rec[i] = j; }
      }
  }
  const acc = new Float32Array(V).fill(1), up = new Int32Array(V).fill(-1);
  for (let k = n - 1; k >= 0; k--) { const i = order[k]; if (rec[i] >= 0) acc[rec[i]] += acc[i]; }
  for (let i = 0; i < V; i++) { const r = rec[i]; if (r >= 0 && (up[r] < 0 || acc[i] > acc[up[r]])) up[r] = i; }
  return { S, acc, up };
}

/** La chute d'eau née du relief : l'encoche de la falaise (où arrive la rivière) et le bout du ruisseau, à ce rayon du centre */
// (`GIANT_R` + 0,45, écrit en clair : ce module se charge parfois avant `world.ts`, par `build/catalog`)
export const NOTCH_R = 3.75;
/** Le ruisseau qui sort du bassin rejoint le relief à cet écart de la trouée (en radians, d'un côté ou de l'autre) : le plus bas */
const OUTLETS = [0.6, 0.8, 1.0];
/** Pentes plus courtes que ces accumulations ne sont pas des vallées (sommets d'amont) */
const VALLEY = 30;

/**
 * `giantFits` pour la chute d'eau née du relief : la falaise s'enfonce dans la pente du côté de l'amont (`a`), le reste (le
 * bassin, la trouée de Damaris) est plat. Un peu plus haut aussi : le pied des montagnes de l'île haute
 */
export function fallsFits(w: World, cx: number, cz: number, a: number): boolean {
  const R = GIANT_R + GIANT_ROOM, r = Math.ceil(R);
  if (cx - r < 2 || cz - r < 2 || cx + r > N - 3 || cz + r > N - 3) return false;
  const b = w.biome[w.ci(cx, cz)];
  if (b !== BIOME_TEMPERATE && b !== BIOME_TAIGA) return false;
  for (let z = cz - r; z <= cz + r; z++)
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot(x - cx, z - cz);
      if (d > R) continue;
      const k = w.ci(x, z);
      if (!w.inMain(x, z) || w.onPortalIsland(x, z)) return false;
      if (w.foot[k] || w.road[k] || w.decor[k] || w.lake[k] || w.rift[k] || w.paving[k]) return false;
      const v = w.veg[k];
      if (v && v !== VEG_FOREST && v !== VEG_ROCKS) return false;
      const av = w.cellAvg(x, z);
      if (av < LOW || w.isWet(x, z)) return false;
      const back = d > 0.5 && Math.cos(Math.atan2(z - cz, x - cx) - a) > 0.35;
      if (d <= 2.2 || (d <= GIANT_R + 1 && !back))
        if (av > MOUNTAIN_H + 0.3 || w.cellSlope(x, z) > STEEP || w.oil[k] || w.waterDist[k] < 3) return false;
    }
  return true;
}

/** La place de la chute d'eau née du relief : un fond de vallée au pied de la montagne, et le cap de l'amont */
function fallsSpot(w: World, home: [number, number], near: number): { k: number; a: number; drop: number } | null {
  const { S, acc, up } = flowField(w), h = w.heights;
  let best: { k: number; a: number; drop: number } | null = null, bs = Infinity;
  for (let v = 0; v < S * S; v++) {
    if (acc[v] < VALLEY) continue;
    const vx = v % S, vz = (v / S) | 0;
    // l'amont, 7 cases plus haut dans la vallée
    let j = v, jx = vx, jz = vz;
    while (up[j] >= 0 && Math.hypot(jx - vx, jz - vz) < 7) { j = up[j]; jx = j % S; jz = (j / S) | 0; }
    // (une vraie rivière arrive d'en haut : de l'eau encore à 7 cases en amont)
    if (Math.hypot(jx - vx, jz - vz) < 5 || acc[j] < 15) continue;
    const a = Math.atan2(jz - vz, jx - vx), cx = Math.floor(vx - Math.cos(a) * 0.5), cz = Math.floor(vz - Math.sin(a) * 0.5);
    const far = Math.hypot(cx + 0.5 - home[0], cz + 0.5 - home[1]);
    if (far < near || !w.inCells(cx, cz)) continue;
    const drop = h[j] - w.cellAvg(cx, cz);
    if (drop < 0.6 || !fallsFits(w, cx, cz, a)) continue;
    // (la rivière descend une pente dégagée, puis entre dans la forêt : des arbres en amont cachent la chute)
    let woodUp = 0, woodDown = 0;
    for (let z = cz - 9; z <= cz + 9; z++)
      for (let x = cx - 9; x <= cx + 9; x++) {
        const d = Math.hypot(x - cx, z - cz);
        if (d < 3 || d > 9 || !w.inCells(x, z) || w.veg[w.ci(x, z)] !== VEG_FOREST) continue;
        if (Math.cos(Math.atan2(z - cz, x - cx) - a) > 0) woodUp++; else woodDown++;
      }
    // (la vallée qui descend le plus, la plus grande rivière, pas au bout du monde ; la graine départage)
    const s = woodUp * 0.12 - Math.min(woodDown, 40) * 0.04 - Math.min(drop, 2.2) * 12 - Math.min(acc[v], 300) / 60 + Math.max(0, far - GIANT_FAR_MAX) * 0.3 + hash2(cx, cz, w.seed + 1951) * 3;
    if (s < bs) { bs = s; best = { k: w.ci(cx, cz), a, drop }; }
  }
  return best;
}

/**
 * La vallée se resserre en une marche au droit de la chute : le bassin aplani, l'arrière monté en épaulement autour de la
 * falaise jusqu'à la hauteur de l'amont, une encoche où passe la rivière. Seulement des sommets de l'emprise et de sa marge,
 * libres (voir `fallsFits`)
 */
function carveFalls(w: World, cx: number, cz: number, a: number, drop: number) {
  const ox = cx + 0.5, oz = cz + 0.5, R = GIANT_R + GIANT_ROOM, S = N + 1;
  let b = Infinity;
  for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) b = Math.min(b, w.cellAvg(x, z));
  const D = Math.min(2.3, Math.max(0.9, drop - 0.15));
  for (let z = Math.floor(oz - R); z <= Math.ceil(oz + R); z++)
    for (let x = Math.floor(ox - R); x <= Math.ceil(ox + R); x++) {
      const d = Math.hypot(x - ox, z - oz);
      if (d > R || x < 0 || z < 0 || x >= S || z >= S) continue;
      const i = z * S + x, t = Math.atan2(z - oz, x - ox) - a, off = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
      let v = w.heights[i];
      // l'épaulement, en arc autour de l'arrière, qui rejoint la vallée d'amont plus loin
      // (au-delà de la falaise, une pente douce qui monte jusqu'à la vallée d'amont : la rivière y descend sans contre-pente)
      const arc = smoothstep(2.15, 1.45, off), fade = smoothstep(R, 6.6, d);
      const top = b + D * smoothstep(1.6, 2.9, d) + Math.max(0, d - 2.9) * (drop - D) / 4.1 - 0.14 * smoothstep(0.32, 0.1, off) * smoothstep(2.6, 3.4, d);
      if (arc > 0) v = Math.max(v, lerp(v, top, arc * fade));
      // le bassin et la trouée, à plat
      v = lerp(v, b, smoothstep(3.1, 2.1, d) * (1 - arc * smoothstep(1.6, 2.4, d)));
      w.heights[i] = v;
    }
  w.computeBiomes();
}

/** Des arbres sur les flancs de la vallée, autour de la chute (pas devant, pas sur la rivière) */
function plantFalls(w: World, cx: number, cz: number, a: number) {
  const { S, acc } = flowField(w);
  for (let z = cz - 10; z <= cz + 10; z++)
    for (let x = cx - 10; x <= cx + 10; x++) {
      const d = Math.hypot(x - cx, z - cz);
      const t = Math.atan2(z - cz, x - cx) - a;
      // (les flancs de plus près : la forêt encadre la falaise aux deux bouts de son arc)
      if (d < (Math.abs(Math.cos(t)) < 0.55 ? 4.6 : 6.2) || d > 10 || !w.inCells(x, z)) continue;
      const k = w.ci(x, z);
      // (pas en amont : la rivière y descend une pente dégagée ; sur les flancs et en aval, la forêt où elle entre)
      if (Math.cos(t) > 0.3) continue;
      if (w.veg[k] || w.foot[k] || w.road[k] || w.decor[k] || w.lake[k] || w.cellAvg(x, z) < 0.5 || w.cellSlope(x, z) > 1.1) continue;
      let wet = false;
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (acc[(z + dz) * S + x + dx] >= 12) wet = true;
      if (wet || hash2(x, z, w.seed + 77) > 0.8 - 0.04 * d) continue;
      w.veg[k] = VEG_FOREST;
    }
}

/** Le repère de la chute d'eau née du relief, ou null (une partie d'avant, le camphrier) */
export interface FallsFrame {
  cx: number; cz: number;
  /** cap de l'amont ; la trouée est à l'opposé */
  a: number;
  /** côté du ruisseau (1 : à gauche de la trouée vue du centre, -1 : à droite) et son écart à la trouée (radians) */
  side: number;
  out: number;
  /** où la rivière d'amont entre dans l'encoche ; où le ruisseau du bassin rejoint le relief */
  notch: [number, number];
  outlet: [number, number];
}

export function fallsFrame(w: World): FallsFrame | null {
  const c = giantCenter(w);
  if (!c || w.giantFall === null) return null;
  const [cx, cz] = c, a = w.giantFall, g = a + Math.PI;
  const h = (px: number, pz: number) => { const x = Math.floor(px), z = Math.floor(pz); return w.inCells(x, z) ? w.cellAvg(x, z) : 0; };
  const end = (t: number, r = NOTCH_R): [number, number] => [cx + Math.cos(g + t) * r, cz + Math.sin(g + t) * r];
  // (le ruisseau part vers le plus bas, un peu au-delà de l'emprise ; la case départage)
  let side = 1, out = OUTLETS[0], lo = Infinity;
  for (const s of [1, -1])
    for (const o of OUTLETS) {
      const v = h(...end(s * o, NOTCH_R + 1)) + hash2(w.giant, s + 2, Math.round(o * 10)) * 0.02;
      if (v < lo) { lo = v; side = s; out = o; }
    }
  return { cx, cz, a, side, out, notch: [cx + Math.cos(a) * NOTCH_R, cz + Math.sin(a) * NOTCH_R], outlet: end(side * out) };
}

/**
 * La rivière d'amont de la chute, de sa source jusqu'à l'encoche : le fond de la vallée, au-delà de la marche creusée (le plus
 * grand écoulement près du point à 8 cases en amont), remonté tant qu'il a de l'eau (14 cases au plus), puis la pente creusée
 * en droite ligne jusqu'à l'encoche. Vide si aucune vallée n'y mène (le relief retouché par le joueur)
 */
export function fallsFeed(w: World, f: FallsFrame): [number, number][] {
  const { S, acc, up } = flowField(w);
  const px = f.cx + Math.cos(f.a) * 8, pz = f.cz + Math.sin(f.a) * 8;
  let v = -1;
  for (let z = Math.round(pz) - 2; z <= Math.round(pz) + 2; z++)
    for (let x = Math.round(px) - 2; x <= Math.round(px) + 2; x++)
      if (x >= 0 && z >= 0 && x < S && z < S && Math.hypot(x - px, z - pz) <= 2.2 && (v < 0 || acc[z * S + x] > acc[v])) v = z * S + x;
  if (v < 0 || acc[v] < 3) return [];
  const start: [number, number] = [v % S, (v / S) | 0], chain: [number, number][] = [start];
  for (let n = 0; n < 30 && up[v] >= 0 && acc[up[v]] >= 3; n++) {
    v = up[v];
    const x = v % S, z = (v / S) | 0;
    if (Math.hypot(x - f.cx, z - f.cz) < 6.5) break;
    chain.push([x, z]);
    if (Math.hypot(x - start[0], z - start[1]) > 14) break;
  }
  if (chain.length < 4) return [];
  // (de la vallée à l'encoche, sur la pente creusée)
  const n = Math.ceil(Math.hypot(start[0] - f.notch[0], start[1] - f.notch[1]));
  const down: [number, number][] = [];
  for (let k = 1; k < n; k++) down.push([lerp(start[0], f.notch[0], k / n), lerp(start[1], f.notch[1], k / n)]);
  return [...chain.reverse(), ...down, f.notch];
}

/**
 * Pose le grand arbre s'il n'en a pas : la meilleure place libre, à `GIANT_FAR` cases au moins du village (à défaut, plus près,
 * jusqu'à 18). Ses cases perdent leurs arbres et leurs rochers. Vrai s'il a trouvé sa place. Toujours la même pour une même
 * carte (la note tirée de la graine, pas d'un tirage à la suite)
 */
export function placeGiantTree(w: World, born = false): boolean {
  if (w.giant >= 0) return true;
  // (au chargement, avant le premier relief affiché : biomes, distances à l'eau et emprises ne sont pas encore calculés)
  w.computeBiomes();
  w.computeDecor();
  const home = villageHome(w);
  // (une nouvelle partie mahina : la chute d'eau naît d'une vallée de l'île, au plus loin du village, retour de l'auteur du
  // 13 déc. 2026 ; sans vallée qui convienne, la place d'avant, au pied d'une pente)
  let spot: ReturnType<typeof fallsSpot> = null;
  if (born && fallsHere(w)) for (const near of [GIANT_FAR, 24, 18]) if ((spot = fallsSpot(w, home, near))) break;
  for (const near of [GIANT_FAR, 24, 18]) {
    let best = spot ? spot.k : -1, bs = Infinity;
    if (spot) {
      w.giantFall = spot.a;
      carveFalls(w, best % N, Math.floor(best / N), spot.a, spot.drop);
    } else {
      for (let cz = 2; cz < N - 2; cz += 2)
        for (let cx = 2; cx < N - 2; cx += 2) {
          if (Math.hypot(cx + 0.5 - home[0], cz + 0.5 - home[1]) < near || !giantFits(w, cx, cz)) continue;
          const s = score(w, cx, cz, home);
          if (s < bs) { bs = s; best = w.ci(cx, cz); }
        }
      if (best >= 0 && born && fallsHere(w)) w.giantFall = giantUphill(w, (best % N) + 0.5, Math.floor(best / N) + 0.5).a;
    }
    if (best < 0) continue;
    w.giant = best;
    for (const k of w.giantCells()) if (w.veg[k] === VEG_FOREST || w.veg[k] === VEG_ROCKS) w.veg[k] = 0;
    w.computeDecor();
    if (w.giantFall !== null) {
      // (la chute se voit : une clairière devant et autour, la pente dégagée au-dessus de la falaise)
      const bx = best % N, bz = Math.floor(best / N), a = w.giantFall;
      for (let z = bz - 9; z <= bz + 9; z++)
        for (let x = bx - 9; x <= bx + 9; x++) {
          if (!w.inCells(x, z)) continue;
          const d = Math.hypot(x - bx, z - bz), up = Math.cos(Math.atan2(z - bz, x - bx) - a);
          if (w.veg[w.ci(x, z)] === VEG_FOREST && (d < 4.6 || (up < -0.55 && d < 6.5) || (up > 0.3 && d < 9))) w.veg[w.ci(x, z)] = 0;
        }
      plantFalls(w, bx, bz, a);
    }
    const cx = best % N, cz = Math.floor(best / N), r = Math.ceil(GIANT_R) + (w.giantFall !== null ? 11 : 2);
    w.markVeg(cx - r, cz - r, cx + r, cz + r);
    w.vegDirty = true;
    w.version++;
    return true;
  }
  return false;
}

/** Centre du grand arbre (coordonnées du monde), ou null */
export function giantCenter(w: World): [number, number] | null {
  return w.giant < 0 ? null : [(w.giant % N) + 0.5, Math.floor(w.giant / N) + 0.5];
}
