/**
 * Où se pose un bâtiment quand il suit les rues plutôt que les cases (outil de pose, mode « Au fil des rues ») : près d'une rue,
 * collé à elle, façade parallèle à sa ligne, calé contre le voisin ; près d'un bâtiment, dans son alignement ; ailleurs, juste
 * sous la souris. Rien ici ne modifie le monde
 */
import { World, N, STREET, STREET_MIN } from '../world/world';
import { Pose, beforeDoor, distTo, frontDir, gapBetween, poseOf, rightDir, roundPose, toLocal, toWorld } from './pose';

/** D'où l'on est attiré par une rue : à tant de cases de l'endroit où le bâtiment la toucherait */
const PULL = 1.6;
/** Vide entre deux voisins d'une même rue sous lequel ils se touchent, et angle entre eux au-delà duquel on les laisse */
const CLOSE = 0.35, SAME_WAY = 0.6;
/** Pas du glissé le long de la rue quand la place est prise */
const SLIDE = 0.1;

export interface Aim { pose: Pose; /** ce qui l'a orienté : une rue, un voisin, ou rien */ by: 'road' | 'wall' | null }

/** Point de la ligne d'une rue le plus proche de (x, z), à `r` cases au plus, et sa direction ; `end` : la rue s'arrête là */
export function nearestStreet(w: World, x: number, z: number, r: number): { x: number; z: number; t: [number, number]; d: number; end: boolean } | null {
  let best: number[] | null = null, bi = 0, bd = r;
  for (let cz = Math.max(0, Math.floor(z - r)); cz <= Math.min(N - 1, Math.floor(z + r)); cz++)
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(N - 1, Math.floor(x + r)); cx++) {
      const l = w.roadPoints(w.ci(cx, cz));
      for (let i = 0; i + 1 < l.length; i += 2) { const d = Math.hypot(l[i] - x, l[i + 1] - z); if (d < bd) { bd = d; best = l; bi = i; } }
    }
  if (!best) return null;
  // sa direction : celle de la ligne autour de ce point, trois dixièmes de case de chaque côté tant qu'elle est d'un seul tenant
  const l = best, step = (i: number, j: number) => i >= 0 && j >= 0 && i + 1 < l.length && j + 1 < l.length && Math.hypot(l[i] - l[j], l[i + 1] - l[j + 1]) < 0.16;
  let a = bi, b = bi;
  for (let n = 0; n < 3; n++) { if (step(a - 2, a)) a -= 2; if (step(b, b + 2)) b += 2; }
  const dx = l[b] - l[a], dz = l[b + 1] - l[a + 1], len = Math.hypot(dx, dz);
  // (une case de rue toute seule n'a pas de sens : la façade regarde la souris)
  const t: [number, number] = len > 0.02 ? [dx / len, dz / len] : [-(z - l[bi + 1]) / (bd || 1), (x - l[bi]) / (bd || 1)];
  return { x: l[bi], z: l[bi + 1], t, d: bd, end: streetEnd(w, l[bi], l[bi + 1], t, x, z) };
}

/** La rue finit-elle entre ce point et la souris ? (une impasse : le bâtiment la ferme, face à elle) */
export function streetEnd(w: World, qx: number, qz: number, t: [number, number], x: number, z: number) {
  const along = (x - qx) * t[0] + (z - qz) * t[1], across = Math.abs((x - qx) * t[1] - (z - qz) * t[0]);
  if (Math.abs(along) <= across) return false;
  const s = Math.sign(along);
  for (const d of [0.6, 1]) {
    const cx = Math.floor(qx + t[0] * s * d), cz = Math.floor(qz + t[1] * s * d);
    if (w.inCells(cx, cz) && w.road[w.ci(cx, cz)] && !(cx === Math.floor(qx) && cz === Math.floor(qz))) return false;
  }
  return true;
}

/** La pose collée à la rue la plus proche de (x, z), du côté où l'on est ; null : pas de rue à portée */
function onStreet(w: World, s: number, x: number, z: number): { pose: Pose; t: [number, number] } | null {
  const q = nearestStreet(w, x, z, STREET + s / 2 + PULL);
  if (!q) return null;
  let n: [number, number];
  if (q.end) { const l = Math.sign((x - q.x) * q.t[0] + (z - q.z) * q.t[1]) || 1; n = [q.t[0] * l, q.t[1] * l]; }
  else { const side = Math.sign((x - q.x) * -q.t[1] + (z - q.z) * q.t[0]) || 1; n = [-q.t[1] * side, q.t[0] * side]; }
  const p: Pose = { cx: q.x + n[0] * (STREET + s / 2), cz: q.z + n[1] * (STREET + s / 2), yaw: Math.atan2(-n[0], -n[1]), s };
  // dans le creux d'un virage, les coins de la façade viendraient sur la rue : il recule jusqu'à en être à la bonne distance
  for (let i = 0; i < 4; i++) {
    const g = w.roadGap(p);
    if (g >= STREET - 0.02) break;
    p.cx += n[0] * (STREET - g); p.cz += n[1] * (STREET - g);
  }
  return { pose: p, t: q.t };
}

/** L'écart qui reste à combler avec le voisin de la même rue le plus proche, et de quel côté (en x du repère du bâtiment) */
function sideGap(w: World, p: Pose): { gap: number; dir: number } | null {
  let out: { gap: number; dir: number } | null = null;
  for (const b of w.neighbours(p, CLOSE)) {
    const q = poseOf(b), [u, v] = toLocal(p, q.cx, q.cz), g = gapBetween(p, q);
    const turn = Math.abs(((q.yaw - p.yaw) * 2) / Math.PI - Math.round(((q.yaw - p.yaw) * 2) / Math.PI)) * (Math.PI / 2);
    if (Math.abs(u) <= Math.abs(v) || turn > SAME_WAY || g < 0.01) continue;
    if (!out || g < out.gap) out = { gap: g, dir: Math.sign(u) };
  }
  return out;
}

/** Dans l'alignement du bâtiment voisin, contre son mur (loin de toute rue) ; null : personne à côté */
function alongWall(w: World, s: number, x: number, z: number): Pose | null {
  let best: Pose | null = null, bd = CLOSE + 0.25;
  for (const b of w.neighbours({ cx: x, cz: z, yaw: 0, s: s * 0.7 }, 1.2)) {
    const q = poseOf(b), d = distTo(q, x, z) - s / 2;
    if (Math.abs(d) < bd) { bd = Math.abs(d); best = q; }
  }
  if (!best) return null;
  const q = best, [u, v] = toLocal(q, x, z), reach = (q.s + s) / 2, flush = (q.s - s) / 2;
  // contre un flanc, façades alignées (à peu près : exactement) ; derrière ou devant, de même en largeur
  const near = (c: number, at: number[]) => at.find((a) => Math.abs(c - a) < 0.3) ?? c;
  const side = Math.abs(u) > Math.abs(v);
  const lu = side ? Math.sign(u) * reach : near(u, [0, flush, -flush]), lv = side ? near(v, [flush, 0]) : Math.sign(v) * reach;
  const [cx, cz] = toWorld(q, lu, lv);
  return { cx, cz, yaw: q.yaw, s };
}

/**
 * La pose que propose l'outil pour un bâtiment de `s` cases sous la souris (x, z). `turn` : quarts de tour demandés (R) ;
 * `open` : le cap d'un bâtiment que rien n'oriente
 */
export function aimAt(w: World, s: number, x: number, z: number, turn = 0, open = 0): Aim {
  const done = (p: Pose, by: Aim['by']): Aim => ({ pose: roundPose({ ...p, yaw: p.yaw + (turn * Math.PI) / 2 }), by });
  const first = onStreet(w, s, x, z);
  if (first) {
    // la place est prise : la plus proche le long de la rue, d'un côté ou de l'autre
    // (ni prise, ni avec un voisin entre sa façade et la rue)
    const good = (q: Pose) => { const [cx, cz] = beforeDoor(q, STREET); return !w.crowded(q) && !w.neighbours({ cx, cz, yaw: 0, s: 0.02 }, STREET_MIN).length; };
    let p = first.pose, found = good(p);
    for (let t = SLIDE; !found && t <= s / 2 + 1.3; t += SLIDE) for (const g of [1, -1]) {
      const o = found ? null : onStreet(w, s, x + first.t[0] * t * g, z + first.t[1] * t * g);
      if (o && good(o.pose)) { p = o.pose; found = true; }
    }
    // tout contre le voisin : la maison d'à côté est mitoyenne, pas à trente centimètres
    if (found) for (let i = 0; i < 4; i++) {
      const g = sideGap(w, p);
      if (!g) break;
      const r = rightDir(p.yaw), f = frontDir(p.yaw), o = onStreet(w, s, p.cx + r[0] * g.dir * g.gap - f[0] * 0.05, p.cz + r[1] * g.dir * g.gap - f[1] * 0.05);
      if (!o || !good(o.pose) || Math.hypot(o.pose.cx - p.cx, o.pose.cz - p.cz) > g.gap * 2 + 0.1) break;
      p = o.pose;
    }
    if (found) return done(p, 'road');
  }
  const wall = alongWall(w, s, x, z);
  if (wall && !w.crowded(wall)) return done(wall, 'wall');
  // aucune place le long de la rue toute proche, mais ici même il y en a une : posé là, il aura son chemin (sinon, le refus se
  // montre là où il se serait collé)
  const here: Pose = { cx: x, cz: z, yaw: open, s };
  return first && w.crowded(here) ? done(first.pose, 'road') : done(here, null);
}

/** Cap choisi à la souris autour d'un endroit fixé : celui de la pose proposée, à un quart de tour près, s'il en est tout proche */
export function yawToward(p: Pose, x: number, z: number): number | null {
  const dx = x - p.cx, dz = z - p.cz;
  if (Math.hypot(dx, dz) < Math.max(0.7, p.s * 0.45)) return null;
  const yaw = Math.atan2(dx, dz), q = p.yaw + Math.round((yaw - p.yaw) / (Math.PI / 2)) * (Math.PI / 2);
  return Math.abs(yaw - q) < 0.13 ? q : yaw;
}
