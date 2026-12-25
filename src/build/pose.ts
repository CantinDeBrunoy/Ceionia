/**
 * La pose exacte d'un bâtiment : un carré de `s` cases de côté, n'importe où et à n'importe quel angle. Tout ce fichier est de
 * la géométrie pure (ni monde ni affichage) : ce que le carré couvre, ce qu'il touche, s'il en mord un autre
 */
import { Building, midX, midZ, sizeOf, yawOf } from './catalog';

export interface Pose { cx: number; cz: number; /** cap de la façade, en radians (0 : vers +z) */ yaw: number; s: number }

/** Deux carrés qui se touchent à si peu près ne se mordent pas (l'arrondi au centième de la sauvegarde) */
const SLACK = 0.025;
/** Sommets du relief tenus par un bâtiment : ceux de son carré, et ceux qui en sont à moins de tant */
export const VERT_REACH = 0.45;
/** Une case dont le centre s'enfonce de tant dans le carré est au bâtiment ; moins, il reste la place d'y passer une rue */
export const DEEP = 0.21;

export const poseOf = (b: Building): Pose => ({ cx: midX(b), cz: midZ(b), yaw: yawOf(b), s: sizeOf(b) });
/** Le carré d'une emprise de la grille */
export const gridPose = (x: number, z: number, s: number, rot = 0): Pose => ({ cx: x + s / 2, cz: z + s / 2, yaw: (rot * Math.PI) / 2, s });
/** La même pose, au centième (centre) et au millième (cap) : ce que garde la sauvegarde */
export function roundPose(p: Pose): Pose {
  const turn = Math.PI * 2, yaw = ((p.yaw % turn) + turn) % turn;
  return { cx: Math.round(p.cx * 100) / 100, cz: Math.round(p.cz * 100) / 100, yaw: Math.round(yaw * 1000) / 1000, s: p.s };
}
/** Quart de tour le plus proche d'un cap (l'arrondi que garde `Building.rot`) */
export const quarterOf = (yaw: number) => ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4;
/** Case d'origine la plus proche, comme si l'emprise était sur la grille (ce que gardent `Building.x` et `z`) */
export const cornerOf = (p: Pose): [number, number] => [Math.round(p.cx - p.s / 2), Math.round(p.cz - p.s / 2)];

export const frontDir = (yaw: number): [number, number] => [Math.sin(yaw), Math.cos(yaw)];
/** La droite du bâtiment, quand on regarde dans le sens de sa façade depuis l'intérieur (x de son repère) */
export const rightDir = (yaw: number): [number, number] => [Math.cos(yaw), -Math.sin(yaw)];

/** Point de la carte dans le repère du bâtiment : (u vers sa droite, v vers sa façade) */
export function toLocal(p: Pose, x: number, z: number): [number, number] {
  const dx = x - p.cx, dz = z - p.cz, sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
  return [dx * cs - dz * sn, dx * sn + dz * cs];
}
/** Point du repère du bâtiment sur la carte */
export function toWorld(p: Pose, u: number, v: number): [number, number] {
  const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
  return [p.cx + u * cs + v * sn, p.cz - u * sn + v * cs];
}

/** Distance d'un point au carré : positive dehors, négative dedans (l'enfoncement sous le mur le plus proche) */
export function distTo(p: Pose, x: number, z: number): number {
  const [u, v] = toLocal(p, x, z), a = Math.abs(u) - p.s / 2, b = Math.abs(v) - p.s / 2;
  return a <= 0 && b <= 0 ? Math.max(a, b) : Math.hypot(Math.max(a, 0), Math.max(b, 0));
}
/** Direction qui sort du carré au plus court depuis un point, dehors comme dedans */
export function outward(p: Pose, x: number, z: number): [number, number] {
  const [u, v] = toLocal(p, x, z), h = p.s / 2, a = Math.abs(u) - h, b = Math.abs(v) - h;
  let du = Math.max(a, 0) * Math.sign(u), dv = Math.max(b, 0) * Math.sign(v);
  if (a <= 0 && b <= 0) { if (a > b) { du = Math.sign(u) || 1; dv = 0; } else { du = 0; dv = Math.sign(v) || 1; } }
  const l = Math.hypot(du, dv) || 1, [ox, oz] = toWorld({ ...p, cx: 0, cz: 0 }, du / l, dv / l);
  return [ox, oz];
}

/**
 * Écart entre deux carrés, le long des axes de leurs côtés : négatif, ils se mordent d'autant ; positif, ils sont au moins aussi
 * loin l'un de l'autre (axes séparateurs)
 */
export function gapBetween(p: Pose, q: Pose): number {
  const dx = q.cx - p.cx, dz = q.cz - p.cz;
  let best = -Infinity;
  for (const yaw of [p.yaw, q.yaw]) for (const [ax, az] of [frontDir(yaw), rightDir(yaw)]) {
    const half = (r: Pose) => { const f = frontDir(r.yaw), g = rightDir(r.yaw); return (r.s / 2) * (Math.abs(f[0] * ax + f[1] * az) + Math.abs(g[0] * ax + g[1] * az)); };
    best = Math.max(best, Math.abs(dx * ax + dz * az) - half(p) - half(q));
  }
  return best;
}
/** Les deux carrés se mordent-ils ? (deux murs mitoyens, non) */
export const overlaps = (p: Pose, q: Pose) => gapBetween(p, q) < -SLACK;

/** Boîte de cases qui contient le carré, élargi de `m` : [x0, z0, x1, z1], bornes comprises */
export function boundsOf(p: Pose, m = 0): [number, number, number, number] {
  const r = (p.s / 2) * (Math.abs(Math.sin(p.yaw)) + Math.abs(Math.cos(p.yaw))) + m - 1e-6;
  return [Math.floor(p.cx - r), Math.floor(p.cz - r), Math.floor(p.cx + r), Math.floor(p.cz + r)];
}
/** Cases que touche le carré (rogné de `inset` : un effleurement ne compte pas) */
export function cellsUnder(p: Pose, inset = 0.06): [number, number][] {
  const q = { ...p, s: p.s - inset * 2 }, [x0, z0, x1, z1] = boundsOf(q), out: [number, number][] = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (gapBetween(q, gridPose(x, z, 1)) < -1e-6) out.push([x, z]);
  return out;
}
/** Cases dont le centre est bien dans le carré (`DEEP`) : celles du bâtiment, sans la rue qui passe devant */
export const cellsDeep = (p: Pose) => cellsUnder(p, 0).filter(([x, z]) => distTo(p, x + 0.5, z + 0.5) <= -DEEP + 1e-6);
/** Sommets de la grille sous le carré ou tout contre : le sol que le bâtiment aplanit */
export function vertsUnder(p: Pose): [number, number][] {
  const [x0, z0, x1, z1] = boundsOf(p, 1), out: [number, number][] = [];
  for (let z = z0; z <= z1 + 1; z++) for (let x = x0; x <= x1 + 1; x++) if (distTo(p, x, z) <= VERT_REACH) out.push([x, z]);
  return out;
}
/** Point devant la porte, à `d` cases de la façade */
export function beforeDoor(p: Pose, d: number): [number, number] {
  const f = frontDir(p.yaw), r = p.s / 2 + d;
  return [p.cx + f[0] * r, p.cz + f[1] * r];
}
