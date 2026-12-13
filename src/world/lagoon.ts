import { World, N, VEG_FOREST } from './world';
import { Simplex } from './noise';
import { mulberry32, smoothstep, lerp, hash2 } from '../core/rng';

/**
 * L'île de lagon des Mahina (vague 11, `docs/monde-carte.md`) : le continent de la même graine, dont seule la mer change.
 * Entre la côte et le récif, l'eau profonde remonte au fond du lagon (eau peu profonde, turquoise au rendu) ; à quelques cases
 * du rivage, un récif affleure (l'écume du shader de l'eau y fait casser les vagues), ouvert de passes ; au-delà, le tombant.
 * Sur le récif, quelques motu (îlots de sable à cocotiers). La terre ne bouge pas : mêmes ressources, même surface
 * constructible, même place du village que la carte européenne de la graine (`tests/carteLagon.test.ts`)
 */

/** Fond du lagon : au-dessus de la pleine mer d'`expandWorld` (`OPEN_SEA` = -0,5, le lagon survit à l'archipel), sous l'eau
 * où naviguent les cargos (`NAV_DEEP` = -0,35 de `shipRoute.ts`) */
export const LAGOON_FLOOR = -0.42;
/** Crête du récif : juste sous l'eau (assez haut pour l'écume, plus bas que l'eau de `isWaterCell`) */
export const REEF_TOP = -0.06;
/** Eau où un navire passe (comme `NAV_DEEP`) : chaque partie du lagon rejoint le large par une passe au moins */
const NAV = -0.35;

export function shapeLagoon(world: World, seed: number) {
  const S = N + 1, H = world.heights, V = S * S;
  const orig = Float32Array.from(H);
  // la mer : l'eau qui rejoint le bord de la carte (ni les lacs, ni les mares des forêts)
  const sea = new Uint8Array(V), q: number[] = [];
  for (let i = 0; i <= N; i++) for (const v of [i, N * S + i, i * S, i * S + N]) if (!sea[v] && H[v] < 0) { sea[v] = 1; q.push(v); }
  for (let h = 0; h < q.length; h++) {
    const v = q[h], x = v % S, z = (v / S) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a > N || b > N) continue;
      const u = b * S + a;
      if (!sea[u] && H[u] < 0) { sea[u] = 1; q.push(u); }
    }
  }
  // distance à la terre, en cases (chanfrein 1 / √2)
  const dist = new Float32Array(V);
  for (let v = 0; v < V; v++) dist[v] = H[v] >= 0 ? 0 : 1e6;
  const D = Math.SQRT2;
  for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) {
    const v = z * S + x;
    let d = dist[v];
    if (x > 0) d = Math.min(d, dist[v - 1] + 1);
    if (z > 0) { d = Math.min(d, dist[v - S] + 1); if (x > 0) d = Math.min(d, dist[v - S - 1] + D); if (x < N) d = Math.min(d, dist[v - S + 1] + D); }
    dist[v] = d;
  }
  for (let z = N; z >= 0; z--) for (let x = N; x >= 0; x--) {
    const v = z * S + x;
    let d = dist[v];
    if (x < N) d = Math.min(d, dist[v + 1] + 1);
    if (z < N) { d = Math.min(d, dist[v + S] + 1); if (x < N) d = Math.min(d, dist[v + S + 1] + D); if (x > 0) d = Math.min(d, dist[v + S - 1] + D); }
    dist[v] = d;
  }
  // part de mer à 6 sommets alentour : la mer ouverte (pas l'eau étroite d'une rivière ou d'un chenal)
  const sum = new Float32Array((S + 1) * (S + 1));
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) sum[(z + 1) * (S + 1) + x + 1] = sea[z * S + x] + sum[z * (S + 1) + x + 1] + sum[(z + 1) * (S + 1) + x] - sum[z * (S + 1) + x];
  const R6 = 6;
  const openAt = (x: number, z: number) => {
    const x0 = Math.max(0, x - R6), z0 = Math.max(0, z - R6), x1 = Math.min(N, x + R6) + 1, z1 = Math.min(N, z + R6) + 1;
    const n = sum[z1 * (S + 1) + x1] - sum[z0 * (S + 1) + x1] - sum[z1 * (S + 1) + x0] + sum[z0 * (S + 1) + x0];
    return n / ((x1 - x0) * (z1 - z0));
  };
  const nR = new Simplex(seed * 5 + 71), nG = new Simplex(seed * 5 + 73), nF = new Simplex(seed * 5 + 79);
  /** rayon du lagon (distance du récif à la côte) et passes (0 : récif plein, 1 : passe) */
  const reefR = (x: number, z: number) => 7.5 + 3 * nR.fbm(x * 0.035, z * 0.035, 2);
  const passAt = (x: number, z: number) => smoothstep(0.3, 0.42, nG.fbm(x * 0.05 + 7, z * 0.05, 2));
  const weight = new Float32Array(V);
  for (let z = 0; z <= N; z++) for (let x = 0; x <= N; x++) {
    const v = z * S + x;
    if (!sea[v]) continue;
    // (rien sur les bords de la carte : la mer de décor prolonge le relief du bord)
    const k = smoothstep(0.34, 0.5, openAt(x, z)) * smoothstep(3, 9, Math.min(x, z, N - x, N - z));
    if (k <= 0) continue;
    weight[v] = k;
    const d = dist[v], R = reefR(x, z), floor = LAGOON_FLOOR + 0.05 * nF.noise2(x * 0.15, z * 0.15);
    const o = orig[v];
    // dedans, l'eau profonde remonte au fond du lagon ; dehors, le tombant vers le large
    const inner = Math.max(o, floor), outer = Math.min(o, lerp(floor, -0.98, smoothstep(R + 0.6, R + 3.5, d)));
    let h = lerp(inner, outer, smoothstep(R - 0.5, R + 1.5, d));
    // la crête du récif, ouverte aux passes
    const crest = (1 - smoothstep(0.35, 1.5, Math.abs(d - R))) * (1 - passAt(x, z));
    if (h < REEF_TOP) h = lerp(h, REEF_TOP + 0.03 * nF.noise2(x * 0.4 + 30, z * 0.4), crest);
    H[v] = lerp(o, h, k);
  }
  // les motu : de petits îlots de sable allongés sur la crête du récif, espacés
  const rnd = mulberry32(seed * 5 + 83), motu: [number, number][] = [];
  const cand: number[] = [];
  for (let z = 12; z <= N - 12; z += 2) for (let x = 12; x <= N - 12; x += 2) {
    const v = z * S + x;
    if (weight[v] > 0.95 && Math.abs(dist[v] - reefR(x, z)) < 0.6 && passAt(x, z) < 0.05) cand.push(v);
  }
  cand.sort((a, b) => hash2(a % S, (a / S) | 0, seed) - hash2(b % S, (b / S) | 0, seed));
  const want = 5 + Math.floor(rnd() * 5);
  const isle = new Uint8Array(V);
  for (const v of cand) {
    if (motu.length >= want) break;
    const x = v % S, z = (v / S) | 0;
    if (motu.some(([a, b]) => Math.hypot(a - x, b - z) < 18)) continue;
    motu.push([x, z]);
    // allongé le long du récif (perpendiculaire à la pente de la distance à la côte)
    let gx = dist[v + 1] - dist[v - 1], gz = dist[v + S] - dist[v - S];
    const gl = Math.hypot(gx, gz) || 1;
    gx /= gl; gz /= gl;
    const a = 2 + rnd() * 1.8, b = 1 + rnd() * 0.5, top = 0.34 + rnd() * 0.14;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      const px = x + dx, pz = z + dz;
      if (px < 1 || pz < 1 || px >= N || pz >= N) continue;
      const along = dx * -gz + dz * gx, across = dx * gx + dz * gz;
      const r = (along / a) ** 2 + (across / b) ** 2, u = pz * S + px;
      const p = r < 1 ? 0.06 + (top - 0.06) * Math.sqrt(1 - r) : lerp(0.06, REEF_TOP, smoothstep(1, 2.2, r));
      if (r < 2.2 && p > H[u]) { H[u] = p; isle[u] = 1; }
    }
  }
  passages(world, sea);
  world.markTerrainAll();
  world.computeBiomes();
  // (seulement les cases dont le relief a bougé : ailleurs, la carte reste celle du continent)
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const v = z * S + x;
    if (H[v] === orig[v] && H[v + 1] === orig[v + 1] && H[v + S] === orig[v + S] && H[v + S + 1] === orig[v + S + 1]) continue;
    const k = world.ci(x, z);
    if (world.veg[k] && !world.vegFits(world.veg[k], world.cellAvg(x, z), world.cellSlope(x, z), false)) world.veg[k] = 0;
  }
  // des cocotiers sur les motu (plus de la moitié de leurs cases hautes)
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    if (!isle[z * S + x] || world.cellAvg(x, z) < 0.2) continue;
    if (hash2(x, z, seed + 87) < 0.6) world.veg[world.ci(x, z)] = VEG_FOREST;
  }
  world.vegDirty = true;
  return motu;
}

/**
 * Chaque partie du lagon où l'on navigue rejoint le large : une partie fermée par le récif reçoit une passe, creusée au plus
 * court vers l'eau navigable du large (les cargos des routes de commerce en sortent, `shipRoute.ts`)
 */
function passages(world: World, sea: Uint8Array) {
  const S = N + 1, H = world.heights;
  const cellSea = (x: number, z: number) => sea[z * S + x] || sea[z * S + x + 1] || sea[(z + 1) * S + x] || sea[(z + 1) * S + x + 1];
  // (une partie qu'aucune passe ne peut ouvrir est laissée telle quelle)
  const skip = new Uint8Array(N * N);
  for (let round = 0; round < 40; round++) {
    const nav = (x: number, z: number) => !skip[z * N + x] && cellSea(x, z) && world.cellAvg(x, z) < NAV;
    // le large : l'eau navigable qui touche le bord
    const out = new Uint8Array(N * N), q: number[] = [];
    for (let i = 0; i < N; i++) for (const [x, z] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) { const k = z * N + x; if (!out[k] && nav(x, z)) { out[k] = 1; q.push(k); } }
    for (let h = 0; h < q.length; h++) {
      const k = q[h], x = k % N, z = (k / N) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = z + dz;
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const u = b * N + a;
        if (!out[u] && nav(a, b)) { out[u] = 1; q.push(u); }
      }
    }
    // une partie fermée (assez grande pour qu'un port s'y pose) : la première trouvée
    const seen = new Uint8Array(N * N);
    let shut: number[] | null = null;
    for (let k0 = 0; k0 < N * N && !shut; k0++) {
      if (out[k0] || seen[k0] || !nav(k0 % N, (k0 / N) | 0)) continue;
      const part = [k0];
      seen[k0] = 1;
      for (let h = 0; h < part.length; h++) {
        const x = part[h] % N, z = (part[h] / N) | 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = x + dx, b = z + dz;
          if (a < 0 || b < 0 || a >= N || b >= N) continue;
          const u = b * N + a;
          if (!seen[u] && nav(a, b)) { seen[u] = 1; part.push(u); }
        }
      }
      if (part.length >= 12) shut = part;
    }
    if (!shut) return;
    // au plus court, par l'eau de mer (jamais par la terre), jusqu'au large
    const from = new Int32Array(N * N).fill(-1), bq = [...shut];
    for (const k of shut) from[k] = k;
    let end = -1;
    for (let h = 0; h < bq.length && end < 0; h++) {
      const k = bq[h], x = k % N, z = (k / N) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = z + dz;
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const u = b * N + a;
        if (from[u] >= 0 || !cellSea(a, b) || world.cellAvg(a, b) >= 0) continue;
        from[u] = k;
        if (out[u]) { end = u; break; }
        bq.push(u);
      }
    }
    if (end < 0) { for (const k of shut) skip[k] = 1; continue; }
    // la passe : deux cases de large, au fond du lagon
    for (let k = end; from[k] !== k; k = from[k]) {
      const x = k % N, z = (k / N) | 0;
      for (let dz = 0; dz <= 2; dz++) for (let dx = 0; dx <= 2; dx++) {
        const a = x + dx - 1, b = z + dz - 1;
        if (a < 0 || b < 0 || a > N || b > N) continue;
        const v = b * S + a;
        if (sea[v] && H[v] < 0 && H[v] > LAGOON_FLOOR - 0.04) H[v] = LAGOON_FLOOR - 0.04;
      }
    }
  }
}

/**
 * Le lagon prolongé hors de l'ancienne carte, quand la partie s'agrandit à l'archipel (`expandWorld`, `repairSea`). Sur la carte
 * de 192, `shapeLagoon` éteint le lagon à 3 à 9 cases du bord (la mer de décor prolonge le relief du bord) ; sur l'archipel, ce
 * bord est au milieu de la mer, et le lagon turquoise s'y arrêtait net, en ligne droite (retour de l'auteur, 12 déc. 2026).
 * Dans la bande du bord du cadre (`fr`, 9 cases dedans) et jusqu'à `LAGOON_OUT` cases dehors, l'eau profonde près de la côte
 * remonte au fond du lagon, avec son tombant, comme dans `shapeLagoon` (mêmes bruits, aux coordonnées de l'ancienne carte).
 * Sans crête de récif ni passe : l'eau reste navigable partout où elle l'était. `H` : les hauteurs de la carte de `n` cases ;
 * `keep` : les sommets à laisser tels quels (le relief retouché par le joueur ; la terre ne bouge jamais)
 */
export const LAGOON_OUT = 16;
export function extendLagoon(H: Float32Array, n: number, fr: { x: number; z: number; n: number }, seed: number, keep: (v: number) => boolean) {
  const S = n + 1, B = LAGOON_OUT;
  const x0 = Math.max(0, fr.x - B), z0 = Math.max(0, fr.z - B), x1 = Math.min(n, fr.x + fr.n + B), z1 = Math.min(n, fr.z + fr.n + B);
  const W = x1 - x0 + 1, Hh = z1 - z0 + 1, R0 = W * Hh;
  const at = (x: number, z: number) => (z - z0) * W + (x - x0);
  // la mer : l'eau qui rejoint le bord de la zone (ni les lacs, ni les mares)
  const sea = new Uint8Array(R0), q: number[] = [];
  const h0 = (x: number, z: number) => H[z * S + x];
  for (let x = x0; x <= x1; x++) for (const z of [z0, z1]) if (h0(x, z) < 0 && !sea[at(x, z)]) { sea[at(x, z)] = 1; q.push(at(x, z)); }
  for (let z = z0; z <= z1; z++) for (const x of [x0, x1]) if (h0(x, z) < 0 && !sea[at(x, z)]) { sea[at(x, z)] = 1; q.push(at(x, z)); }
  for (let i = 0; i < q.length; i++) {
    const r = q[i], x = x0 + (r % W), z = z0 + ((r / W) | 0);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = z + dz;
      if (a < x0 || b < z0 || a > x1 || b > z1) continue;
      const u = at(a, b);
      if (!sea[u] && h0(a, b) < 0) { sea[u] = 1; q.push(u); }
    }
  }
  // distance à la terre (chanfrein 1 / √2)
  const dist = new Float32Array(R0), D = Math.SQRT2;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) dist[at(x, z)] = h0(x, z) >= 0 ? 0 : 1e6;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const v = at(x, z);
    let d = dist[v];
    if (x > x0) d = Math.min(d, dist[v - 1] + 1);
    if (z > z0) { d = Math.min(d, dist[v - W] + 1); if (x > x0) d = Math.min(d, dist[v - W - 1] + D); if (x < x1) d = Math.min(d, dist[v - W + 1] + D); }
    dist[v] = d;
  }
  for (let z = z1; z >= z0; z--) for (let x = x1; x >= x0; x--) {
    const v = at(x, z);
    let d = dist[v];
    if (x < x1) d = Math.min(d, dist[v + 1] + 1);
    if (z < z1) { d = Math.min(d, dist[v + W] + 1); if (x < x1) d = Math.min(d, dist[v + W + 1] + D); if (x > x0) d = Math.min(d, dist[v + W - 1] + D); }
    dist[v] = d;
  }
  // part de mer à 6 sommets alentour (sommes cumulées)
  const sum = new Float32Array((W + 1) * (Hh + 1));
  for (let z = 0; z < Hh; z++) for (let x = 0; x < W; x++) sum[(z + 1) * (W + 1) + x + 1] = sea[z * W + x] + sum[z * (W + 1) + x + 1] + sum[(z + 1) * (W + 1) + x] - sum[z * (W + 1) + x];
  const openAt = (x: number, z: number) => {
    const a0 = Math.max(0, x - x0 - 6), b0 = Math.max(0, z - z0 - 6), a1 = Math.min(W - 1, x - x0 + 6) + 1, b1 = Math.min(Hh - 1, z - z0 + 6) + 1;
    return (sum[b1 * (W + 1) + a1] - sum[b0 * (W + 1) + a1] - sum[b1 * (W + 1) + a0] + sum[b0 * (W + 1) + a0]) / ((a1 - a0) * (b1 - b0));
  };
  // (les mêmes bruits que `shapeLagoon`, aux coordonnées de l'ancienne carte : le lagon se prolonge sans raccord)
  const nR = new Simplex(seed * 5 + 71), nF = new Simplex(seed * 5 + 79);
  const reefR = (x: number, z: number) => 7.5 + 3 * nR.fbm(x * 0.035, z * 0.035, 2);
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const r = at(x, z), v = z * S + x;
    if (!sea[r] || keep(v)) continue;
    const lx = x - fr.x, lz = z - fr.z;
    // dedans, seulement la bande où `shapeLagoon` éteignait le lagon ; dehors, il s'éteint à son tour vers `LAGOON_OUT`
    const inEdge = Math.min(lx, lz, fr.n - lx, fr.n - lz);
    if (inEdge >= 9) continue;
    const out = Math.max(0, -inEdge);
    const k = smoothstep(0.34, 0.5, openAt(x, z)) * (1 - smoothstep(B - 6, B, out));
    if (k <= 0) continue;
    const d = dist[r], R = reefR(lx, lz), floor = LAGOON_FLOOR + 0.05 * nF.noise2(lx * 0.15, lz * 0.15), o = H[v];
    const inner = Math.max(o, floor), outer = Math.min(o, lerp(floor, -0.98, smoothstep(R + 0.6, R + 3.5, d)));
    H[v] = lerp(o, lerp(inner, outer, smoothstep(R - 0.5, R + 1.5, d)), k);
  }
}
