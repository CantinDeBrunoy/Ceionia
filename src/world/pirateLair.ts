import type { World } from './world';
import type { Cove, RivalIsle } from './archipelago';
import { hash2 } from '../core/rng';

/**
 * Le plan du repaire de Coque-Noire, sur l'île des pirates (partie mahina, `docs/histoire-pirates-mahina.md`, vague 3) : où
 * se posent le port-forteresse, la Grande Épave, les maisons sur pilotis, les pontons, les navires amarrés, les passerelles
 * des falaises, les cabanes en nid, les remparts de la baie et leur porte, les tours à canons et le phare des éperons, le
 * vieux fort en ruine. Un calcul pur, de la graine et des hauteurs brutes de la carte (`cellAvg`), comme le plan des villes
 * rivales (`rivalTown.ts`). Le rendu est dans `render/pirateLair.ts`, les modèles dans `render/models/pirate.ts`
 */
export type LairKind =
  | 'hulk' | 'quay' | 'stilt' | 'pier' | 'ship' | 'flagship' | 'crane' | 'shack' | 'loot' | 'walk' | 'nest'
  | 'rampart' | 'bastion' | 'gate' | 'gunTower' | 'lighthouse' | 'ruin'
  // la campagne (`lairCampLots`) : pendant la guerre, puis la crique devenue un port des Septi
  | 'barricade' | 'battery' | 'searchlight' | 'septiFlag' | 'septiMarket' | 'septiCanoe';

export interface LairLot {
  kind: LairKind;
  /** centre (monde) */
  x: number; z: number;
  /** rotation : la façade (+z du modèle) regarde vers (sin rot, cos rot) */
  rot: number;
  /** emprise (cases), variante */
  w: number; d: number; v: number;
  /** sur l'eau : posé au niveau de la mer ; sinon, sur le sol affiché */
  water: boolean;
}

export interface LairPlan {
  isle: RivalIsle; cove: Cove;
  lots: LairLot[];
}

/** Les lots qui tiennent sur l'eau (pilotis, pontons, navires, l'épave échouée, les passerelles au pied des falaises) */
export const WATER_LOTS = new Set<LairKind>(['hulk', 'stilt', 'pier', 'ship', 'flagship', 'walk', 'septiCanoe']);
/**
 * Les navires du repaire sont dessinés pour 1,3 × 4 cases (1,4 × 4 le vaisseau amiral) puis agrandis : 1,5 fois les navires
 * (retour de l'auteur, 12 déc. 2026 : ils paraissaient petits), 1,75 fois le vaisseau amiral de Coque-Noire
 */
export const SHIP_LAIR_K = 1.5, FLAG_K = 1.75;
/** L'échelle du modèle d'un lot (dessiné plus petit, puis agrandi) */
export function lairScale(kind: LairKind) {
  return kind === 'hulk' ? HULK_K : kind === 'ship' ? SHIP_LAIR_K : kind === 'flagship' ? FLAG_K : 1;
}
/** La Grande Épave est dessinée à cette échelle (le modèle fait 6 cases de long) */
export const HULK_K = 1.5;
/** Hauteur du replat du port et de son quai */
export const QUAY_H = 1.3;

const face = (ux: number, uz: number) => Math.atan2(ux, uz);

/** Le plan du repaire de la carte ; null sans île des pirates */
export function lairPlan(w: World): LairPlan | null {
  const q = w.isles?.rivals.find((r) => r.cove);
  if (!q?.cove) return null;
  const c = q.cove, kc = c.k, lots: LairLot[] = [];
  const n = Math.sqrt(w.veg.length);
  const h = (x: number, z: number) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return cx >= 0 && cz >= 0 && cx < n && cz < n ? w.cellAvg(cx, cz) : -9;
  };
  const add = (kind: LairKind, x: number, z: number, rot: number, lw: number, ld: number, v = 0) =>
    lots.push({ kind, x, z, rot, w: lw, d: ld, v: v || Math.floor(hash2(Math.round(x * 5), Math.round(z * 5), 77) * 1000), water: WATER_LOTS.has(kind) });
  /** libre : loin des lots déjà posés */
  const free = (x: number, z: number, r: number) => !lots.some((l) => Math.hypot(l.x - x, l.z - z) < Math.max(l.w, l.d) * 0.5 + r);

  // les directions : vers le port (et la plage), vers la passe
  const unit = (p: { x: number; z: number }, o = kc) => { const d = Math.hypot(p.x - o.x, p.z - o.z) || 1; return [(p.x - o.x) / d, (p.z - o.z) / d]; };
  const [bx, bz] = unit(c.port), [mx, mz] = unit(c.mouth);
  const angB = Math.atan2(bz, bx), angM = Math.atan2(mz, mx);
  const angDist = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  /** de la crique vers la falaise, dans la direction `a` : le pied (dernière eau) et le haut (premier sol du plateau) */
  const cliff = (a: number) => {
    const ux = Math.cos(a), uz = Math.sin(a);
    let foot = -1, top = -1;
    for (let t = kc.r * 0.5; t < kc.r * 2.2; t += 0.25) {
      const v = h(kc.x + ux * t, kc.z + uz * t);
      if (foot < 0 && v > 0.1) foot = t - 0.25;
      if (foot >= 0 && v > 2.3) { top = t; break; }
    }
    return { ux, uz, foot, top };
  };

  // ---------- Le port-forteresse, au fond de la crique ----------
  // le bord de l'eau devant le replat du port (en marchant du port vers le centre de la crique)
  let te = 0;
  for (let t = 0; t < kc.r + 8; t += 0.25) if (h(c.port.x - bx * t, c.port.z - bz * t) < 0.05) { te = t; break; }
  const ex = c.port.x - bx * te, ez = c.port.z - bz * te, tx = -bz, tz = bx, toWater = face(-bx, -bz);
  // la Grande Épave, échouée à cheval sur le quai, sa proue vers la crique (son modèle est agrandi de `HULK_K`)
  add('hulk', ex - bx * 1.5, ez - bz * 1.5, toWater, 2.6 * HULK_K, 6.2 * HULK_K, 1);
  // le quai de pierre, sur tout le front d'eau du replat
  const angW = Math.atan2(-bz, -bx);
  for (let a = angW - 1.5; a <= angW + 1.5; a += 0.2) {
    if (angDist(a, angW) < 0.22) continue;
    const ux = Math.cos(a), uz = Math.sin(a);
    let t = -1;
    for (let r = 2; r < c.port.r + 5; r += 0.25) if (h(c.port.x + ux * r, c.port.z + uz * r) < 0.05) { t = r; break; }
    // (seulement le long du replat : pas sur la pente qui le borde)
    if (t < 0 || h(c.port.x + ux * (t - 2), c.port.z + uz * (t - 2)) < 1) continue;
    add('quay', c.port.x + ux * (t - 0.5), c.port.z + uz * (t - 0.5), face(ux, uz), Math.max(1.2, t * 0.2 + 0.2), 0.8, Math.round(a * 10));
  }
  /** de l'eau sous tout le navire : sa proue, son milieu, sa poupe et ses deux flancs (`ux`, `uz` : son axe) */
  const afloat = (x: number, z: number, ux: number, uz: number, w: number, d: number) =>
    [[0, 0], [d / 2, 0], [-d / 2, 0], [0, w / 2], [0, -w / 2]].every(([a, b]) => h(x + ux * a - uz * b, z + uz * a + ux * b) < -0.25);
  const SW = 1.3 * SHIP_LAIR_K, SD = 4 * SHIP_LAIR_K, FW = 1.4 * FLAG_K, FD = 4 * FLAG_K;
  // le vaisseau amiral de Coque-Noire, à l'ancre en travers devant la Grande Épave, sa proue sur la passe
  // (avant les pontons : il a la place d'honneur, un navire de ponton qui le gênerait ne se pose pas)
  // (la proue de l'Épave avance de 1,5 + 3,1 × HULK_K cases dans l'eau)
  for (const gap of [0.5, 1.1, 1.8, 2.6]) {
    const D = 1.5 + 3.1 * HULK_K + FW / 2 + gap, x = ex - bx * D, z = ez - bz * D, side = (tx * (c.mouth.x - x) + tz * (c.mouth.z - z)) >= 0 ? 1 : -1;
    if (afloat(x, z, tx * side, tz * side, FW, FD)) { add('flagship', x, z, face(tx * side, tz * side), FW, FD, 1); break; }
  }
  // les pontons, de part et d'autre, et les navires amarrés le long (le navire plus loin dans l'eau que le ponton, qui est
  // plus court que lui ; sans la place, un navire de moins)
  for (const [i, s] of [[0, -1], [1, 1], [2, 2.1], [3, -2.1]] as const) {
    const o = s * 4.6, L = 5.2 - i * 0.6, px = ex + tx * o - bx * (L / 2 - 0.3), pz = ez + tz * o - bz * (L / 2 - 0.3);
    if (h(px, pz) > 0.05) continue;
    add('pier', px, pz, toWater, 0.9, L, i + 1);
    const side = s > 0 ? 1 : -1, out = Math.max(0.4, SD / 2 - L / 2 + 0.7), sx = px + tx * side * (0.45 + SW / 2 + 0.1) - bx * out, sz = pz + tz * side * (0.45 + SW / 2 + 0.1) - bz * out;
    if (afloat(sx, sz, -bx, -bz, SW, SD) && free(sx, sz, 0.2)) add('ship', sx, sz, toWater, SW, SD, i + 1);
  }
  // deux navires à l'ancre au milieu de la crique, l'un vers la passe
  for (const [k, da] of [[0.35, 0.5], [0.5, -0.7]] as const) {
    const a = Math.atan2(-bz, -bx) + da, x = kc.x + Math.cos(a) * kc.r * k, z = kc.z + Math.sin(a) * kc.r * k;
    const r = a + 1.2;
    if (afloat(x, z, Math.sin(r), Math.cos(r), SW, SD) && free(x, z, 2.5)) add('ship', x, z, r, SW, SD, 5 + Math.round(k * 10));
  }
  // les grues de mât de charge sur le quai, entre les pontons
  for (const s of [-2.3, 2.3]) for (const back of [1.8, 2.6, 3.4]) {
    const x = ex + tx * s + bx * back, z = ez + tz * s + bz * back;
    if (h(x, z) > 1 && free(x, z, 0.4)) { add('crane', x, z, toWater, 1, 1, s > 0 ? 2 : 1); break; }
  }
  // la porte de la gorge : le seul passage par la terre, au bout du replat
  const gx = c.port.x + bx * (c.port.r - 0.5), gz = c.port.z + bz * (c.port.r - 0.5);
  add('gate', gx, gz, face(bx, bz), 4.4, 1.4, 1);
  // les cabanes du quai et les tas de butin, sur le replat
  for (let i = 0; i < 90 && lots.filter((l) => l.kind === 'shack').length < 18; i++) {
    const a = hash2(i, 3, 91) * Math.PI * 2, r = 1.5 + hash2(i, 5, 91) * (c.port.r - 2.2);
    const x = c.port.x + Math.cos(a) * r, z = c.port.z + Math.sin(a) * r;
    if (Math.abs(h(x, z) - 1.3) > 0.3 || !free(x, z, 0.75)) continue;
    // (pas sur l'axe de la gorge, que la porte ouvre sur le quai)
    const along = (x - c.port.x) * bx + (z - c.port.z) * bz, across = Math.abs((x - c.port.x) * tx + (z - c.port.z) * tz);
    if (along > 0 && across < 1.8) continue;
    const [ux, uz] = unit({ x, z }, c.port);
    add('shack', x, z, face(-ux, -uz) + (hash2(i, 6, 91) - 0.5) * 0.5, 1.1, 1.1, i + 1);
  }
  for (let i = 0; i < 12 && lots.filter((l) => l.kind === 'loot').length < 4; i++) {
    const s = (hash2(i, 7, 93) - 0.5) * 8, b = 2.6 + hash2(i, 8, 93) * 2, x = ex + tx * s + bx * b, z = ez + tz * s + bz * b;
    if (h(x, z) > 1 && free(x, z, 0.4)) add('loot', x, z, toWater, 0.9, 0.9, i + 1);
  }

  // ---------- Les pilotis, les passerelles, les cabanes en nid : le tour de la crique ----------
  const ring: { a: number; cl: ReturnType<typeof cliff> }[] = [];
  for (let a = angB - Math.PI; a < angB + Math.PI; a += 0.15) {
    if (angDist(a, angB) < 0.62 || angDist(a, angM) < 0.42) continue;
    const cl = cliff(a);
    if (cl.foot > 0 && cl.top > 0) ring.push({ a, cl });
  }
  ring.forEach(({ a, cl }, i) => {
    const near = angDist(a, angB) < 2.1;
    const inX = kc.x + cl.ux * (cl.foot - 1.1), inZ = kc.z + cl.uz * (cl.foot - 1.1), rot = face(-cl.ux, -cl.uz);
    // près du port, des maisons sur pilotis ; plus loin, des passerelles accrochées à la falaise
    if (near && i % 4 !== 3) { if (free(inX, inZ, 0.6)) add('stilt', inX, inZ, rot, 1.4, 1.6, i + 1); }
    else if (i % 2 === 0) {
      const wx = kc.x + cl.ux * (cl.foot - 0.15), wz = kc.z + cl.uz * (cl.foot - 0.15);
      if (free(wx, wz, 0.5)) add('walk', wx, wz, rot, 3, 0.7, i + 1);
    }
    // une cabane en nid au bord du plateau, en surplomb, une fois sur trois
    if (i % 3 === 1) {
      const nx = kc.x + cl.ux * (cl.top + 0.3), nz = kc.z + cl.uz * (cl.top + 0.3);
      if (h(nx, nz) > 2.2 && free(nx, nz, 0.5)) add('nest', nx, nz, rot, 1, 1.2, i + 1);
    }
  });

  // ---------- Les remparts de la baie, sur le haut des falaises ----------
  const rim: [number, number][] = [];
  for (let a = angB - Math.PI; a < angB + Math.PI; a += 0.11) {
    if (angDist(a, angB) < 0.55 || angDist(a, angM) < 0.3) { rim.push([NaN, NaN]); continue; }
    const cl = cliff(a);
    if (cl.top < 0) { rim.push([NaN, NaN]); continue; }
    rim.push([kc.x + cl.ux * (cl.top + 1.6), kc.z + cl.uz * (cl.top + 1.6)]);
  }
  let run = 0;
  for (let i = 0; i + 1 < rim.length; i++) {
    const [x0, z0] = rim[i], [x1, z1] = rim[i + 1];
    if (Number.isNaN(x0) || Number.isNaN(x1)) {
      // (le bout d'un rempart : un bastion)
      if (!Number.isNaN(x0) && run > 0 && free(x0, z0, 0.6)) add('bastion', x0, z0, face(x0 - kc.x, z0 - kc.z), 1.4, 1.4, i + 1);
      run = 0;
      continue;
    }
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.4 || len > 4) continue;
    if (run === 0 && free(x0, z0, 0.6)) add('bastion', x0, z0, face(x0 - kc.x, z0 - kc.z), 1.4, 1.4, i + 1);
    // un pan : sa longueur le long de x du modèle, sa face (+z) vers le large
    const mx2 = (x0 + x1) / 2, mz2 = (z0 + z1) / 2, [ox, oz] = unit({ x: mx2, z: mz2 });
    add('rampart', mx2, mz2, face(ox, oz), len + 0.05, 0.6, i + 1);
    run++;
    if (run % 7 === 0 && free(x1, z1, 0.6)) add('bastion', x1, z1, face(ox, oz), 1.4, 1.4, i + 1);
  }

  // ---------- Les éperons de la passe : la tour à canons, et le phare sur le plus haut ----------
  const tops = c.spurs.map((e) => {
    let best = { x: e.x, z: e.z, y: -9 };
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const y = h(e.x + dx, e.z + dz); if (y > best.y) best = { x: e.x + dx, z: e.z + dz, y }; }
    return best;
  });
  const hi = tops[0].y >= tops[1].y ? 0 : 1;
  tops.forEach((t, i) => {
    const toPass = face(mx, mz);
    if (i === hi) add('lighthouse', t.x + 0.5, t.z + 0.5, toPass, 1.6, 1.6, 1);
    else add('gunTower', t.x + 0.5, t.z + 0.5, toPass, 1.8, 1.8, 1);
  });
  // une batterie de plus au pied du phare, tournée vers le large
  {
    const t = tops[hi], [px, pz] = [-mz, mx], sg = hash2(Math.round(t.x), Math.round(t.z), 3) < 0.5 ? -1 : 1;
    const x = t.x + 0.5 + px * sg * 2.2, z = t.z + 0.5 + pz * sg * 2.2;
    if (h(x, z) > 1.5) add('gunTower', x, z, face(mx, mz), 1.8, 1.8, 2);
  }

  // ---------- Le vieux fort écroulé, sur les hauteurs, à l'opposé de la plage ----------
  for (let k = 0; k < 24; k++) {
    const a = angB + Math.PI + (hash2(k, 1, 95) - 0.5) * 2.4, t = kc.r + 8 + hash2(k, 2, 95) * Math.max(4, q.r * 0.75 - kc.r - 8);
    const x = kc.x + Math.cos(a) * t, z = kc.z + Math.sin(a) * t;
    const v = [h(x, z), h(x - 2, z), h(x + 2, z), h(x, z - 2), h(x, z + 2)];
    if (Math.min(...v) < 2.2 || Math.max(...v) - Math.min(...v) > 0.8 || !free(x, z, 3)) continue;
    add('ruin', x, z, a, 4.2, 4.2, k + 1);
    break;
  }
  return { isle: q, cove: c, lots };
}

/** Les cases que couvrent les lots posés à terre (sans forêt ni rocaille, sans herbe) */
export function lairCells(w: World, plan: LairPlan): number[] {
  const n = Math.sqrt(w.veg.length), out = new Set<number>();
  // (les lots de la campagne aussi, toujours dégagés : une clairière devant la porte, derrière le bastion)
  for (const l of [...plan.lots, ...lairCampLots(plan)]) {
    if (l.water && l.kind !== 'hulk') continue;
    const R = Math.ceil(Math.max(l.w, l.d) * 0.6) + 1;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const x = Math.floor(l.x + dx), z = Math.floor(l.z + dz);
      if (x < 0 || z < 0 || x >= n || z >= n || Math.hypot(dx, dz) > R) continue;
      out.add(z * n + x);
    }
  }
  // le replat du port tout entier
  const p = plan.cove.port;
  for (let dz = -p.r; dz <= p.r; dz++) for (let dx = -p.r; dx <= p.r; dx++) {
    const x = Math.floor(p.x + dx), z = Math.floor(p.z + dz);
    if (x >= 0 && z >= 0 && x < n && z < n && Math.hypot(dx, dz) <= p.r) out.add(z * n + x);
  }
  return [...out];
}

// ---------------- La campagne ----------------

/**
 * Quand un lot de la campagne se montre : pendant la guerre ouverte (`war`), après la victoire (`won`), ou une fois la crique
 * devenue un port des Septi (`port`, « Faire de la crique un port des Septi », après la reconstruction)
 */
export type LairWhen = 'war' | 'won' | 'port';
export interface LairCampLot extends LairLot { when: LairWhen; from: number }

const campCache = new WeakMap<LairPlan, LairCampLot[]>();

/**
 * Les lots de la campagne autour du repaire (`docs/histoire-pirates-mahina.md`, vague 4), tirés des lots du plan sans hasard
 * partagé (le plan ne change pas) :
 * - pendant la guerre : les barricades devant la porte de la gorge et au bout des pontons (dès le Médiéval), deux batteries
 *   sur le quai (Industriel), le projecteur sur le phare et sur un bastion (Moderne) ;
 * - après la victoire : les bannières des Septi sur la porte, sur l'épave et au bout du quai ;
 * - la crique devenue leur port : leur marché à la place des tas de butin, leurs pirogues à la place des navires
 */
export function lairCampLots(plan: LairPlan): LairCampLot[] {
  let out = campCache.get(plan);
  if (out) return out;
  out = [];
  const lots = plan.lots, c = plan.cove;
  const add = (kind: LairKind, x: number, z: number, rot: number, w: number, d: number, when: LairWhen, from: number, v = 1) =>
    out!.push({ kind, x, z, rot, w, d, v, water: WATER_LOTS.has(kind), when, from });
  const gate = lots.find((l) => l.kind === 'gate'), hulk = lots.find((l) => l.kind === 'hulk');
  const [bx, bz] = (() => { const d = Math.hypot(c.port.x - c.k.x, c.port.z - c.k.z) || 1; return [(c.port.x - c.k.x) / d, (c.port.z - c.k.z) / d]; })();
  if (gate) {
    // devant la porte, côté terre : la barricade, puis les bannières des Septi de part et d'autre
    add('barricade', gate.x + bx * 1.6, gate.z + bz * 1.6, gate.rot, 3.2, 0.9, 'war', 2, 1);
    for (const s of [-1, 1]) add('septiFlag', gate.x + bx * 1.1 - bz * s * 2.6, gate.z + bz * 1.1 + bx * s * 2.6, gate.rot, 0.8, 0.8, 'won', 2, s > 0 ? 1 : 2);
  }
  if (hulk) add('septiFlag', hulk.x + bx * 2.6, hulk.z + bz * 2.6, hulk.rot + Math.PI, 0.8, 0.8, 'won', 2, 3);
  // les batteries sur les deux bouts du quai, tournées vers l'eau ; les bannières au bout du quai, plus tard
  const quays = lots.filter((l) => l.kind === 'quay');
  for (const [i, q] of [quays[0], quays[quays.length - 1]].entries()) {
    if (!q || (i === 1 && quays.length < 2)) continue;
    const ux = Math.sin(q.rot), uz = Math.cos(q.rot);
    add('battery', q.x - ux * 0.75, q.z - uz * 0.75, q.rot, 1.3, 1.1, 'war', 3, i + 1);
    add('septiFlag', q.x - ux * 0.6, q.z - uz * 0.6, q.rot, 0.8, 0.8, 'port', 2, 4 + i);
  }
  // les barricades au bout des pontons : des caisses, des tonneaux, des pieux
  for (const [i, pr] of lots.filter((l) => l.kind === 'pier').slice(0, 2).entries()) {
    const ux = Math.sin(pr.rot), uz = Math.cos(pr.rot);
    add('barricade', pr.x + ux * (pr.d / 2 - 0.4), pr.z + uz * (pr.d / 2 - 0.4), pr.rot, 0.9, 0.5, 'war', 2, 10 + i);
  }
  // les projecteurs : à côté du phare, sur le bastion le plus proche de la passe
  const lh = lots.find((l) => l.kind === 'lighthouse');
  if (lh) add('searchlight', lh.x - Math.cos(lh.rot) * 1.3, lh.z + Math.sin(lh.rot) * 1.3, lh.rot, 0.9, 0.9, 'war', 4, 1);
  const bastion = lots.filter((l) => l.kind === 'bastion').sort((a, b) => Math.hypot(a.x - c.mouth.x, a.z - c.mouth.z) - Math.hypot(b.x - c.mouth.x, b.z - c.mouth.z))[0];
  // (devant le bastion, côté terre, d'où viendrait l'assaut : la crique est derrière lui)
  if (bastion) add('searchlight', bastion.x + Math.sin(bastion.rot) * 1.6, bastion.z + Math.cos(bastion.rot) * 1.6, bastion.rot, 0.9, 0.9, 'war', 4, 2);
  // le port des Septi : le marché sur les tas de butin, les pirogues sur les navires (voir `PORT_SWAP`)
  for (const l of lots) {
    if (l.kind === 'loot') add('septiMarket', l.x, l.z, l.rot, 1.1, 1.1, 'port', 2, l.v);
    if (l.kind === 'ship' || l.kind === 'flagship') add('septiCanoe', l.x, l.z, l.rot, 1.2, 2.6, 'port', 2, l.v);
  }
  campCache.set(plan, out);
  return out;
}

/** Les lots du repaire qui s'effacent quand la crique devient le port des Septi : leurs places vont au marché et aux pirogues */
export const PORT_SWAP = new Set<LairKind>(['loot', 'ship', 'flagship']);

/** Ce qui est vrai de la campagne au repaire, de l'état de la diplomatie et de celui de la ville vaincue */
export function lairRoles(d: { path: string | null; conflict: string; victors: string | null }, st: 'ruin' | 'repair' | 'intact' | null): Set<LairWhen> {
  const r = new Set<LairWhen>();
  if (d.path === 'war' && d.conflict === 'open') r.add('war');
  if (d.conflict === 'won') {
    r.add('won');
    // (le port des Septi dès la reconstruction, échafaudages compris : sans quoi les navires des Écumeurs revenaient
    // pendant deux jours, et le joueur ne voyait rien changer. Retour de l'auteur, 12 déc. 2026)
    if (d.victors === 'rebuild' && (st === 'repair' || st === 'intact')) r.add('port');
  }
  return r;
}
