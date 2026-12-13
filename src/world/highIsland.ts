import { Simplex } from './noise';
import { mulberry32, smoothstep, lerp, clamp } from '../core/rng';

/**
 * L'île haute des Mahina (12 déc. 2026, demande de l'auteur : l'île de lagon reprenait la forme et le relief du continent
 * européen, simplement habillée en tropical). Un relief à elle, pour les nouvelles parties mahina (`World.highIsle`) :
 * - une côte en lobes, creusée de deux ou trois baies profondes et poussée en caps ;
 * - un pic volcanique d'un côté de l'île (le cratère vient ensuite, `raiseVolcano`), souvent un second plus vieux et plus bas
 *   en face ; leurs flancs se creusent de vallées entre des crêtes qui rayonnent jusqu'à la mer ;
 * - au milieu de la carte, là où se pose le village (`startSpot`), une plaine basse, et sa vallée qui descend jusqu'au lagon,
 *   à l'opposé du pic.
 * Le lagon, le récif, les passes et les motu viennent ensuite, comme avant (`shapeLagoon`).
 *
 * L'équilibre : la taille de l'île et la portée des montagnes s'ajustent, graine par graine, pour que la terre et le sol plat
 * (où l'on bâtit) soient ceux du continent européen de la même graine (`target`), et `HIGH_GROW` fois plus depuis la
 * version 2 (`tests/ileHaute.test.ts`)
 */

export interface HighIsland {
  heights: Float32Array;
  /** le sommet du pic principal (sommet de la grille), où `newWorld` creuse le cratère */
  peak: [number, number];
}

/** Rayon de la plaine du village, en cases, autour du milieu de la carte */
const BASIN = 15;
/** Part du sol plat du continent que l'île haute vise (voir `fit`) */
const FLAT_K = 0.92;
/** Hauteur des plaines (avant le bruit) */
const PLAIN = 0.75;

/** Mesures d'un relief, en cases : la terre, le sol plat où l'on bâtit, la montagne (où se creusent les mines) */
export function reliefStats(h: Float32Array, n: number) {
  const S = n + 1;
  let land = 0, flat = 0, high = 0;
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const a = h[z * S + x], b = h[z * S + x + 1], c = h[(z + 1) * S + x], d = h[(z + 1) * S + x + 1];
      const avg = (a + b + c + d) / 4, slope = Math.max(a, b, c, d) - Math.min(a, b, c, d);
      if (avg < 0.05) continue;
      land++;
      // (où une maison tient : la pente de `canPlace`)
      if (avg >= 0.15 && slope < 1) flat++;
      if (avg >= 2.4) high++;
    }
  return { land, flat, high };
}

const cache = new Map<string, HighIsland>();

/**
 * Les versions de l'île haute (`World.highIsle`, sauvée) : 1, l'île du 12 déc. 2026, la terre du continent de la graine ;
 * 2, une nouvelle partie : l'île agrandie de `HIGH_GROW` (retour de l'auteur, 12 déc. 2026 : l'île de départ trop petite).
 * Une sauvegarde garde la version de son île
 */
export const HIGH_ISLE = 2;
/** La terre et le sol plat de l'île haute de la version 2, en part de ceux du continent de la graine */
export const HIGH_GROW = 1.175;
/** La version d'île haute d'une sauvegarde (0 : pas d'île haute) */
export function readHigh(v: unknown): number { return v === 1 || v === 2 ? v : 0; }

/**
 * Le relief de l'île haute de la graine, sur une grille de `n` cases. `target` : la terre et le sol plat à retrouver (ceux du
 * continent de la graine, `reliefStats`)
 */
export function highIsland(seed: number, n: number, target: { land: number; flat: number }, version = 1): HighIsland {
  const grow = version >= 2 ? HIGH_GROW : 1;
  target = { land: target.land * grow, flat: target.flat * grow };
  const key = `${seed}|${n}|${target.land}|${target.flat}`;
  const hit = cache.get(key);
  if (hit) return { heights: Float32Array.from(hit.heights), peak: [...hit.peak] };
  const S = n + 1, rnd = mulberry32(seed * 613 + 2909);
  const R = (a: number, b: number) => lerp(a, b, rnd());
  const s = new Simplex(seed * 5 + 301), s2 = new Simplex(seed * 11 + 77);
  // le centre de l'île, près du milieu de la carte ; le pic d'un côté, le vieux pic en face
  const cx = n * (0.5 + R(-0.025, 0.025)), cz = n * (0.5 + R(-0.025, 0.025));
  const phi = R(0, 2 * Math.PI), rho = R(0.48, 0.6), peakH = R(8.6, 10.4);
  // (le vieux pic de côté : en face, il fermerait la vallée du village)
  const second = rnd() < 0.7, phi2 = phi + (rnd() < 0.5 ? -1 : 1) * R(0.55, 0.8) * Math.PI, rho2 = R(0.45, 0.6), h2 = R(0.45, 0.62);
  const ridges = Math.round(R(7, 10)), twist = R(0, 2 * Math.PI);
  // baies et caps, le long de la côte (angle, largeur, profondeur en part du rayon)
  // (l'île occupe plus de la moitié de la carte : les baies s'ouvrent au milieu des bords, les caps filent vers les coins,
  // sinon la mer qui borde la carte rabote la côte en ligne droite)
  const side = Math.floor(rnd() * 4);
  const bays = [0, 1, 2, 3].filter((k) => k !== side || rnd() < 0.3)
    .map((k) => ({ t: (k * Math.PI) / 2 + R(-0.3, 0.3), w: R(0.12, 0.24), d: R(0.28, 0.42) }));
  const capes = [0, 1, 2, 3].map((k) => ({ t: (k * Math.PI) / 2 + Math.PI / 4 + R(-0.2, 0.2), w: R(0.1, 0.2), d: R(0.18, 0.32) }));
  /** l'écart de deux angles, dans [-π, π] */
  const gap = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  /** bruit périodique en angle (le tour de l'île se referme sans couture) */
  const around = (t: number, f: number, o: number) => s2.fbm(Math.cos(t) * f + o, Math.sin(t) * f - o, 2);

  // tout ce qui ne dépend ni de la taille de l'île ni de la portée des montagnes, sommet par sommet
  const V = S * S;
  const coast = new Float32Array(V), dist = new Float32Array(V), plainN = new Float32Array(V), rough = new Float32Array(V);
  const crest = new Float32Array(V), deep = new Float32Array(V), crag = new Float32Array(V), hills = new Float32Array(V), edge = new Float32Array(V);
  for (let z = 0; z <= n; z++)
    for (let x = 0; x <= n; x++) {
      const v = z * S + x, u = x / n, w = z / n;
      // côte déchiquetée : la position se déforme avant la mesure de la distance au centre
      const wx = x + n * 0.05 * s.fbm(u * 8 + 11, w * 8 - 5, 3), wz = z + n * 0.05 * s.fbm(u * 8 - 29, w * 8 + 13, 3);
      const t = Math.atan2(wz - cz, wx - cx);
      let r = 1 + 0.15 * around(t, 1.3, 3.1) + 0.08 * around(t, 4.2, 8.7);
      for (const b of bays) r -= b.d * Math.exp(-((gap(t, b.t) / b.w) ** 2));
      for (const c of capes) r += c.d * Math.exp(-((gap(t, c.t) / c.w) ** 2));
      coast[v] = Math.max(0.35, r);
      dist[v] = Math.hypot(wx - cx, wz - cz);
      plainN[v] = s.fbm(u * 6 + 41, w * 6 - 17, 3);
      rough[v] = s2.fbm(u * 16 - 3, w * 16 + 9, 3);
      // (les crêtes se courbent et s'écartent inégalement : un bruit plus vif décale leur angle selon le lieu)
      crest[v] = s.fbm(u * 3.5 + 63, w * 3.5 + 21, 2) * 2.2 + s2.fbm(u * 9 - 41, w * 9 + 3, 2) * 1.4;
      deep[v] = 0.55 + 0.45 * s2.fbm(u * 5 + 17, w * 5 - 61, 2);
      // arêtes vives des flancs (bruit en crête) : des pentes raides, où l'on ne bâtit pas, sur une montagne étroite
      crag[v] = Math.pow(1 - Math.abs(s.noise2(x * 0.11 + 7, z * 0.11 - 3)), 2) * 0.65 + Math.pow(1 - Math.abs(s2.noise2(x * 0.23 - 5, z * 0.23 + 9)), 2) * 0.35;
      // collines des plaines : on y bâtit (pentes douces), mais le pays ondule au lieu d'être plat
      hills[v] = s2.fbm(u * 10 + 5, w * 10 + 95, 3);
      edge[v] = Math.min(x, z, n - x, n - z);
    }

  const out = new Float32Array(V);
  /** le relief pour une taille d'île `r0` (part de la carte) et une portée des montagnes `reach` (part du rayon de l'île) */
  const build = (r0: number, reach: number) => {
    const R0 = n * r0, px = cx + Math.cos(phi) * rho * R0, pz = cz + Math.sin(phi) * rho * R0;
    const qx = cx + Math.cos(phi2) * rho2 * R0, qz = cz + Math.sin(phi2) * rho2 * R0;
    const reachM = reach * R0;
    // la vallée du village : du milieu de la carte vers la côte, à l'opposé du pic, large de `BASIN` puis plus étroite
    const mx = n / 2, mz = n / 2, vx = -Math.cos(phi), vz = -Math.sin(phi), len = R0 * 1.1;
    for (let z = 0; z <= n; z++)
      for (let x = 0; x <= n; x++) {
        const v = z * S + x, e = dist[v] / (R0 * coast[v]);
        // les plaines : basses et doucement ondulées, un peu plus hautes vers l'intérieur
        // (sous la montagne des mines, `MOUNTAIN_H` = 2,4 : une colline n'est pas une montagne ; douces près de la côte)
        let h = Math.min(2.05, PLAIN + 0.35 * plainN[v] + 0.4 * smoothstep(1, 0.4, e) + 0.7 * Math.max(0, hills[v] + 0.1) * smoothstep(0.9, 0.65, e));
        // les deux pics : flancs concaves, creusés de vallées entre les crêtes qui rayonnent jusqu'à la côte
        for (const [ox, oz, top, k] of [[px, pz, peakH, 1], [qx, qz, peakH * h2, second ? 0.75 : 0]] as const) {
          if (!k) continue;
          const dx = x - ox, dz = z - oz, a = Math.atan2(dz, dx);
          const rib = 0.5 + 0.5 * Math.cos(ridges * a + twist + crest[v]);
          // (les crêtes portent plus loin que les vallées)
          const q = Math.hypot(dx, dz) / (reachM * k * (0.85 + 0.35 * rib));
          if (q >= 1) continue;
          // (vallées en V, étroites et profondes ; flancs raides et rugueux : on n'y bâtit pas partout comme sur une colline)
          const body = top * Math.pow(1 - q, 1.6), slope = Math.sin(Math.PI * Math.min(1, q * 1.15)), cut = Math.pow(1 - rib, 2.5) * deep[v];
          h = Math.max(h, PLAIN + body * (1 - 0.75 * slope * cut) + (0.6 + 0.25 * top) * Math.abs(rough[v]) * slope + (1 + 0.28 * top) * crag[v] * Math.pow(1 - q, 0.6));
        }
        // la plaine du village, au milieu de la carte : basse et plate, et sa vallée ouverte sur le lagon
        const along = clamp((x - mx) * vx + (z - mz) * vz, 0, len), off = Math.hypot(x - mx - vx * along, z - mz - vz * along);
        const wide = BASIN * (1 - 0.45 * (along / len));
        h = lerp(h, PLAIN + 0.15 * plainN[v], smoothstep(wide, wide * 0.45, off));
        // la côte : une plage, puis la mer (le lagon se creuse ensuite, `shapeLagoon`)
        h = lerp(h, -1.2, smoothstep(0.93, 1.07, e));
        // la mer borde toute la carte
        h = lerp(h, Math.min(h, -1.2), smoothstep(n * 0.07, n * 0.03, edge[v]));
        out[v] = clamp(h, -2.4, 16);
      }
    return out;
  };
  // la taille de l'île d'abord (la terre), puis la portée des montagnes (le sol plat), puis la taille encore
  const fit = (lo: number, hi: number, f: (m: number) => number, want: number, up: boolean) => {
    for (let i = 0; i < 14; i++) {
      const m = (lo + hi) / 2, got = f(m);
      if ((got < want) === up) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  };
  // (l'île agrandie demande plus de place : jusqu'à 0,46 de la carte, le bord de la carte bornait l'île de certaines graines ;
  // la version 1 garde sa borne, sa recherche et donc son île à l'identique)
  const rMax = version >= 2 ? 0.52 : 0.46;
  let reach = 0.75, r0 = 0.34;
  for (let pass = 0; pass < 2; pass++) {
    r0 = fit(0.2, rMax, (m) => reliefStats(build(m, reach), n).land, target.land, true);
    // (le continent perd encore des places après le relief : lacs, chenal de la rivière, canyon ; l'île haute n'en a pas)
    reach = fit(0.3, 1.8, (m) => reliefStats(build(r0, m), n).flat, target.flat * FLAT_K, false);
  }
  r0 = fit(0.2, rMax, (m) => reliefStats(build(m, reach), n).land, target.land, true);
  const heights = Float32Array.from(build(r0, reach));
  const R0 = n * r0, peak: [number, number] = [Math.round(cx + Math.cos(phi) * rho * R0), Math.round(cz + Math.sin(phi) * rho * R0)];
  cache.set(key, { heights: Float32Array.from(heights), peak: [...peak] });
  if (cache.size > 8) cache.delete(cache.keys().next().value!);
  return { heights, peak };
}
