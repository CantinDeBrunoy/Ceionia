import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { Parts, type Glow } from '../../parts';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { WALL_E, WALL_N, WALL_S, WALL_W, gateAlongX } from '../../hellBase';
import { NODE_FLIP_X, NODE_FLIP_Z, TOWER_R, TOWER_SHIFT, WALK, rampartNode, type NodeKind } from '../../ramparts';
import { Fr, K, LAMP, P0, P1, P2, P3, P4, P5, TARO, WATER, bush, carvedPost, cloth, cocos, dark, fareRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, stilts, tapa, taroPatch } from './kit';
import { bench, bike, breadfruit, car, clothesLine, coralGarden, dog, flowerBed, gourds, hen, kavaBowl, kid, pig, rolledMats, shellLamp, stall, stonePath, surfboards, waterTank } from './vie';
import { PA, doubleCanoe, palisade, pataka, terrace, whare } from './pa';
import { draw as drawV6 } from './vague6';
import { draw as drawV7 } from './vague7';

/**
 * Vague 10 des Mahina : « le commun qui jure ». Les sortes qui gardaient, recolorées, une forme clairement européenne (toits
 * d'ardoise ou de tuiles à pignon, pierre de taille, colombages, tours sombres aux néons magenta et cyan) ont leur modèle
 * propre. D'abord tout l'Industriel : chaux de corail sur socle de basalte, tôle peinte à nervures et toits arrondis aux
 * deux bouts, vérandas sur poteaux sculptés, frises de tapa, cocotiers et arbres à pain ; les remparts et leur porte s'y
 * raccordent comme ceux de la vague 7. Puis la gare centrale reprise au Moderne et au Futuriste, les coques nacrées du
 * Futuriste (taverne, barbier, police, pompiers, laboratoire, théâtre, thermes), et ce qui jurait encore aux trois premiers
 * âges (écurie, barbier, fontaine, comptoir, ambassade). Origine au centre du lot, façade vers +z. Paires et noms :
 * `src/civ-mahina/vague10.ts`
 */

type V3 = [number, number, number];
const PI = Math.PI;
export const OIL = 0xd8b04a, GRASS = 0x8ab86a, BARS = 0x2a2826, HAY = 0xd6bc78, SKIN = 0x8e5e40;

// ---------- Petites pièces de la vague ----------

/** Une perche droite d'un point à un autre (repère local) */
export function pole(F: Fr, a: V3, b: V3, r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Réverbère de l'âge de la vapeur */
export function gasLamp(F: Fr, u: number, w: number, h = 0.34) {
  F.cyl(0.006, 0.01, h, 4, u, 0, w, P2.lashBlack);
  F.box(0.034, 0.045, 0.034, u, h, w, LAMP, 0, true);
  F.add(new THREE.ConeGeometry(0.03, 0.025, 4), u, h + 0.058, w, P2.lashBlack, PI / 4);
}

/** Lampadaire du Moderne : mât d'acier, tête plate */
export function modernLamp(F: Fr, u: number, w: number, h = 0.36) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P4.steel);
  F.box(0.05, 0.014, 0.05, u, h, w, LAMP, 0, true);
}

/** Mât et drapeau de l'île, qui ondule */
export function flag(F: Fr, u: number, w: number, h = 0.8, mast = P3.lime) {
  F.cyl(0.008, 0.011, h, 4, u, 0, w, mast);
  F.sphere(0.014, u, h, w, OIL);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.7);
  sw.box(0.18, 0.11, 0.004, 0.09, -0.11, 0, TEAM_FLAG);
}

/** Banc de lattes et son dossier */
export function seat(F: Fr, u: number, w: number, ry: number, c: number, len = 0.18) {
  const G = F.sub(u, 0, w, ry);
  G.box(len, 0.012, 0.05, 0, 0.035, 0, c);
  G.box(len, 0.04, 0.008, 0, 0.05, -0.024, c);
  for (const s of [-1, 1]) G.box(0.012, 0.035, 0.04, s * (len / 2 - 0.015), 0, 0, dark(c, 0.7));
}

/** Sacs de coprah empilés */
export function sacks(F: Fr, u: number, w: number, n = 4, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  for (let i = 0; i < n; i++) G.add(new THREE.CylinderGeometry(0.03, 0.034, 0.08, 6).rotateZ(PI / 2).scale(1, 0.75, 1), (i % 3) * 0.07 - 0.07, 0.025 + Math.floor(i / 3) * 0.045, (i % 2) * 0.012, i % 2 ? P3.copra : dark(P3.copra, 0.88));
}

/** Tonneau (huile de coco, eau) */
export function barrel(F: Fr, u: number, w: number, c = P0.post, lying = false) {
  if (lying) { F.add(new THREE.CylinderGeometry(0.028, 0.028, 0.07, 7).rotateZ(PI / 2), u, 0.028, w, c); return; }
  F.cyl(0.028, 0.026, 0.075, 7, u, 0, w, c);
  for (const y of [0.015, 0.055]) F.cyl(0.03, 0.03, 0.006, 7, u, y, w, P3.iron);
}

/** Caisse de bois et ses deux planches de travers */
export function crate(F: Fr, u: number, w: number, s = 0.06, ry = 0, c = P0.post) {
  F.box(s, s, s, u, 0, w, c, ry);
  F.box(s + 0.004, 0.008, s + 0.004, u, s * 0.5, w, dark(c, 0.75), ry);
}

/** Un cheval (le box du corps, le cou, la tête, quatre jambes, la queue), tourné de ry, regardant +x */
export function horse(F: Fr, u: number, w: number, ry: number, c = 0x7a5238, up = 0) {
  const G = F.sub(u, up, w, ry), d = dark(c, 0.7);
  G.box(0.15, 0.06, 0.055, 0, 0.09, 0, c);
  for (const [x, z] of [[-0.055, -0.018], [-0.055, 0.018], [0.055, -0.018], [0.055, 0.018]]) G.box(0.014, 0.09, 0.014, x, 0, z, d);
  G.add(new THREE.BoxGeometry(0.04, 0.08, 0.035).translate(0, 0.04, 0), 0.07, 0.12, 0, c, 0, false, -0.6);
  G.box(0.06, 0.03, 0.03, 0.115, 0.19, 0, c, 0, false);
  G.box(0.012, 0.06, 0.03, 0.075, 0.15, 0, d);
  G.add(new THREE.BoxGeometry(0.012, 0.07, 0.012).translate(0, -0.035, 0), -0.078, 0.14, 0, d, 0, false, -0.4);
}

/** Une chèvre, plus petite, ses cornes */
export function goat(F: Fr, u: number, w: number, ry: number, c = 0xe8e0d0) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.07, 0.035, 0.03, 0, 0.04, 0, c);
  for (const [x, z] of [[-0.025, -0.01], [-0.025, 0.01], [0.025, -0.01], [0.025, 0.01]]) G.box(0.008, 0.04, 0.008, x, 0, z, dark(c, 0.7));
  G.box(0.03, 0.022, 0.02, 0.045, 0.068, 0, c);
  G.box(0.006, 0.02, 0.006, 0.04, 0.09, 0, 0x5a4a3a);
}

/** Poteau de véranda léger : fût carré, une bague sculptée sombre, le chapiteau (le poteau sculpté du kit, en moins lourd) */
export function lightPost(F: Fr, u: number, w: number, h: number, r = 0.009) {
  F.box(r * 2, h, r * 2, u, 0, w, P1.carved);
  F.box(r * 2.6, 0.016, r * 2.6, u, h * 0.55, w, P1.carvedD);
  F.box(r * 2.8, 0.014, r * 2.8, u, h - 0.014, w, P1.carvedD);
}

/** Fenêtre de chaux à deux volets peints, sur la face +z d'un repère (x, hauteur du bas) */
export function win(G: Fr, x: number, y: number, z: number, shutter: number, w = 0.07, h = 0.13, ry = 0) {
  const H = G.sub(x, y, z, ry);
  H.box(w, h, 0.01, 0, 0, 0, P3.win, 0, true);
  H.box(w + 0.016, 0.012, 0.016, 0, -0.008, 0.002, P3.limeD);
  for (const t of [-1, 1]) H.box(w * 0.42, h, 0.006, t * (w * 0.72), 0, 0.006, shutter);
}

/**
 * Corps de chaux de l'Industriel sur son socle de basalte : bandeau du pied, frise de tapa sous l'égout, fenêtres à volets
 * peints en façade (+z) et sur les côtés, porte sculptée. Rend le repère du dessus (pour le toit)
 */
export function limeBlock(F: Fr, u: number, w: number, wd: number, d: number, h: number, o: { shutter: number; ry?: number; wins?: number[]; side?: number; door?: number; floors?: number; frieze?: boolean; back?: boolean }) {
  const G = F.sub(u, 0, w, o.ry ?? 0), fl = o.floors ?? 1, fh = h / fl;
  G.box(wd + 0.04, 0.05, d + 0.04, 0, 0, 0, P0.basalt);
  G.box(wd + 0.044, 0.008, d + 0.044, 0, 0.05, 0, P0.basaltL);
  G.box(wd, h, d, 0, 0.05, 0, P3.lime);
  G.box(wd + 0.006, 0.03, d + 0.006, 0, 0.05, 0, P3.limeD);
  for (let f = 1; f < fl; f++) G.box(wd + 0.01, 0.016, d + 0.01, 0, 0.05 + f * fh, 0, P3.limeD);
  if (o.frieze !== false) { tapa(G, 0, 0.05 + h - 0.04, d / 2 + 0.004, wd - 0.02, 0.028); if (o.back) tapa(G, 0, 0.05 + h - 0.04, -d / 2 - 0.004, wd - 0.02, 0.028, PI); }
  for (let f = 0; f < fl; f++) for (const x of o.wins ?? []) if (!(f === 0 && o.door !== undefined && Math.abs(x - o.door) < 0.06)) win(G, x, 0.05 + f * fh + fh * 0.28, d / 2 + 0.002, o.shutter, 0.065, Math.min(0.14, fh * 0.48));
  const ns = o.side ?? 0;
  // les fenêtres des côtés : un repère tourné d'un quart de tour, la face +z sur le pignon
  for (let f = 0; f < fl; f++) for (let k = 0; k < ns; k++) for (const s of [-1, 1]) win(G.sub(0, 0, 0, s * PI / 2), d / 2 - ((k + 0.5) * d) / ns, 0.05 + f * fh + fh * 0.28, wd / 2 + 0.002, o.shutter, 0.06, Math.min(0.13, fh * 0.46));
  if (o.door !== undefined) { G.box(0.1, Math.min(0.22, fh * 0.75), 0.014, o.door, 0.05, d / 2 + 0.004, P1.carvedD); G.box(0.13, 0.02, 0.018, o.door, 0.05 + Math.min(0.22, fh * 0.75), d / 2 + 0.006, PA.red); }
  return G.sub(0, 0.05 + h, 0);
}

/** Auvent de tôle penché vers +z, ses nervures, son lambrequin découpé (u, v, w : le haut de l'auvent contre le mur) */
export function awning(F: Fr, u: number, v: number, w: number, len: number, d: number, c: number, tilt = 0.24, lace = true) {
  F.add(new THREE.BoxGeometry(len, 0.01, d).translate(0, 0, d / 2).rotateX(tilt), u, v, w, c);
  const n = Math.max(3, Math.round(len / 0.06));
  for (let k = 0; k <= n; k++) F.add(new THREE.BoxGeometry(0.006, 0.006, d).translate(0, 0.008, d / 2).rotateX(tilt), u - len / 2 + (k * len) / n, v, w, dark(c, 0.75));
  const ey = v - Math.sin(tilt) * d, ez = w + Math.cos(tilt) * d;
  F.box(len, 0.008, 0.012, u, ey - 0.004, ez, dark(c, 0.6));
  if (lace) for (let k = 0; k < n; k++) F.add(new THREE.ConeGeometry(0.014, 0.03, 3).rotateX(PI), u - len / 2 + ((k + 0.5) * len) / n, ey - 0.022, ez, P3.lime);
}

/** Véranda : plancher, poteaux sculptés, auvent de tôle (le long de x, devant un mur à w) */
export function veranda(F: Fr, u: number, w: number, len: number, d: number, h: number, c: number, n = 4, y0 = 0.05) {
  F.box(len, 0.016, d, u, y0, w + d / 2, P0.post);
  for (let k = 0; k < Math.max(2, Math.round(len / 0.04)); k++) F.box(0.004, 0.017, d, u - len / 2 + 0.02 + k * 0.04, y0, w + d / 2, P0.postD);
  for (let k = 0; k < n; k++) lightPost(F.sub(0, y0 + 0.016, 0), u - len / 2 + 0.03 + (k * (len - 0.06)) / (n - 1), w + d - 0.02, h);
  // la balustrade de lattes blanches entre les poteaux
  F.box(len - 0.04, 0.008, 0.008, u, y0 + 0.016 + 0.07, w + d - 0.02, P3.lime);
  for (let k = 0; k < Math.round(len / 0.05); k++) { const x = u - len / 2 + 0.04 + k * 0.05; if (Math.abs(x - u) < 0.06) continue; F.box(0.005, 0.07, 0.005, x, y0 + 0.016, w + d - 0.02, P3.lime); }
  awning(F, u, y0 + 0.016 + h + Math.sin(0.24) * d + 0.004, w, len + 0.04, d + 0.03, c, 0.24, true);
}

/** Cheminée de corail, son chapeau ; elle fume */
export function chimney(F: Fr, u: number, v: number, w: number, h = 0.16, kind = 0) {
  F.box(0.05, h, 0.05, u, v, w, P1.coralD);
  F.box(0.062, 0.016, 0.062, u, v + h, w, P0.basaltL);
  F.smoke(u, v + h + 0.02, w, kind);
}

/** Enseigne de bois peinte sur deux crochets (sa couleur, ses dents de tapa) */
export function sign(F: Fr, u: number, v: number, w: number, len: number, c: number, ry = 0) {
  const G = F.sub(u, v, w, ry);
  G.box(len, 0.05, 0.01, 0, 0, 0, c);
  G.box(len + 0.012, 0.008, 0.012, 0, 0.05, 0, dark(c, 0.6));
  for (let k = 0; k < 3; k++) G.box(len * 0.2, 0.012, 0.004, -len * 0.3 + k * len * 0.3, 0.02, 0.006, k % 2 ? P0.tapa : OIL);
}

/** Frangipanier : tronc tordu, bouquets verts et fleurs blanches */
export function plumeria(F: Fr, u: number, w: number, h = 0.32, seed = 1) {
  F.cyl(0.012, 0.018, h * 0.6, 5, u, 0, w, 0x8a7a6a);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.6 + seed, x = u + Math.cos(a) * 0.05, z = w + Math.sin(a) * 0.05;
    pole(F, [u, h * 0.55, w], [x, h * 0.85, z], 0.008, 0x8a7a6a);
    F.sphere(0.04, x, h * 0.88, z, 0x4f8a3e, 0.6);
    for (let j = 0; j < 3; j++) F.sphere(0.01, x + Math.cos(j * 2.1) * 0.025, h * 0.9 + 0.02, z + Math.sin(j * 2.1) * 0.025, j % 2 ? 0xf8f0dc : 0xf4d88a);
  }
}

/** Cocotier (le palmier du kit) */
export function palm(F: Fr, u: number, w: number, h: number) { F.palm(u, w, h); }

/** Mur bas de chaux et sa couvertine arrondie, d'un point à un autre (piliers aux bouts) */
export function limeWall(F: Fr, a: [number, number], b: [number, number], h = 0.1, pillars = true) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
  const G = F.sub((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry);
  G.box(len, h, 0.04, 0, 0, 0, P3.lime);
  G.add(new THREE.CylinderGeometry(0.024, 0.024, len, 5).rotateZ(PI / 2).scale(1, 0.6, 1), 0, h, 0, P3.limeD);
  G.box(len, 0.02, 0.044, 0, 0, 0, P0.basalt);
  if (pillars) for (const s of [-1, 1]) { G.box(0.06, h + 0.05, 0.06, s * len / 2, 0, 0, P3.lime); G.box(0.07, 0.014, 0.07, s * len / 2, h + 0.05, 0, P3.limeD); }
}

/** Le rail et le wagonnet de coprah ou de pierre */
export function rails(F: Fr, x0: number, x1: number, w: number) {
  const len = x1 - x0, u = (x0 + x1) / 2;
  for (let k = 0; k < Math.round(len / 0.06); k++) F.box(0.016, 0.008, 0.1, x0 + 0.03 + k * 0.06, 0, w, P0.postD);
  for (const s of [-1, 1]) F.box(len, 0.01, 0.008, u, 0.008, w + s * 0.035, P3.iron);
}
export function wagon(F: Fr, u: number, w: number, load: number) {
  F.box(0.1, 0.05, 0.07, u, 0.02, w, P3.iron);
  F.box(0.09, 0.02, 0.06, u, 0.07, w, load);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 6).rotateX(PI / 2), u + s * 0.03, 0.016, w + t * 0.038, BARS);
}

/** Pirogue posée sur ses deux tréteaux */
export function canoeRest(F: Fr, u: number, w: number, ry: number, len = 0.32) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) { G.box(0.012, 0.05, 0.06, s * len * 0.3, 0, 0, P0.postD); }
  G.add(new THREE.CylinderGeometry(0.024, 0.024, len * 0.75, 6).rotateZ(PI / 2).scale(1, 0.75, 1), 0, 0.07, 0, P0.post);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.024, len * 0.14, 6).rotateZ(-s * PI / 2).scale(1, 0.75, 1), s * len * 0.44, 0.07, 0, P0.post);
  G.box(len * 0.7, 0.004, 0.028, 0, 0.086, 0, dark(P0.post, 0.5));
}

// ---------- Les remparts de l'Industriel (mêmes raccords que la vague 7 et que `ramparts.ts`) ----------

/** Miroir d'une géométrie (x → −x, ou z → −z), ses triangles retournés pour rester tournés dehors */
export function mirror(g: THREE.BufferGeometry, axis: 'x' | 'z') {
  g.scale(axis === 'x' ? -1 : 1, 1, axis === 'z' ? -1 : 1);
  for (const name of ['position', 'normal', 'color', 'aLight']) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const arr = a.array as Float32Array, n = a.itemSize;
    for (let t = 0; t + 3 * n <= arr.length; t += 3 * n) for (let k = 0; k < n; k++) { const tmp = arr[t + n + k]; arr[t + n + k] = arr[t + 2 * n + k]; arr[t + 2 * n + k] = tmp; }
    a.needsUpdate = true;
  }
  return g;
}
export function mirrorAll(q: Parts, axis: 'x' | 'z') { for (const g of q.body) mirror(g, axis); for (const g of q.glow) mirror(g, axis); }

export type Sway = (pv: V3, axis: V3, amp: number, freq: number) => Parts;
export function swayKit(map: (pv: V3) => V3, mx: boolean, mz: boolean): { S: Sway; done: () => void } {
  const out: Parts[] = [];
  return {
    S: (pv, axis, amp, freq) => { const m = map([mx ? -pv[0] : pv[0], pv[1], mz ? -pv[2] : pv[2]]), q = K.sway(m, axis, amp, freq); out.push(q); return q; },
    done: () => { for (const q of out) { if (mx) mirrorAll(q, 'x'); if (mz) mirrorAll(q, 'z'); } },
  };
}
export function rampFlag(G: Fr, S: Sway, x: number, y: number, z: number, h: number) {
  G.cyl(0.008, 0.011, h, 4, x, y, z, P3.lime);
  G.sphere(0.016, x, y + h + 0.008, z, OIL);
  S([x, y + h - 0.02, z], [0, 1, 0], 0.35, 0.9).box(0.17, 0.1, 0.006, 0.095, -0.1, 0, TEAM_FLAG);
}

/**
 * Bras de l'Industriel, du centre (x = 0) au bord (x = 0,5) : socle de basalte, appareil de blocs de corail au pied, mur de
 * chaux de corail, contrefort, parapet du dehors (+z) à merlons arrondis percés de meurtrières et chaperon de tôle rouillée,
 * chemin de ronde de planches au dedans (WALK : y 0,44, z −0,04), un peu de verdure au pied
 */
function arm3(G: Fr, side: number) {
  const h = (i: number, k: number) => hash2(i, k + side * 7, 91), wk = WALK[3];
  G.box(0.5, 0.1, 0.34, 0.25, 0, 0.01, P0.basalt);
  G.box(0.5, 0.012, 0.35, 0.25, 0.1, 0.01, P0.basaltL);
  // le mur de chaux, et au dehors deux assises de blocs de corail en quinconce au-dessus du socle
  G.box(0.5, wk.y - 0.12, 0.3, 0.25, 0.11, 0.0, P3.lime);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const w = 0.115, x = 0.065 + i * 0.125 + (r ? 0.06 : 0);
    if (x + w / 2 > 0.5) continue;
    G.box(w, 0.088, 0.01, x, 0.114 + r * 0.094, 0.153, [P0.basaltL, 0x7d776e, P1.coralD][(i + r * 2 + Math.floor(h(i, r) * 2)) % 3]);
  }
  tapa(G, 0.25, 0.36, 0.153, 0.5, 0.03);
  // le contrefort de chaux au milieu du dehors, son glacis
  G.box(0.07, 0.2, 0.06, 0.25, 0.1, 0.18, P3.limeD);
  G.add(new THREE.BoxGeometry(0.07, 0.012, 0.085).rotateX(0.75), 0.25, 0.31, 0.172, P3.ironRust);
  // le chemin de ronde de planches au dedans
  G.box(0.5, 0.02, 0.2, 0.25, wk.y - 0.02, -0.05, P0.post);
  for (let i = 0; i < 3; i++) G.box(0.006, 0.021, 0.2, 0.08 + i * 0.17, wk.y - 0.02, -0.05, P0.postD);
  // le parapet bas, son chaperon de tôle rouillée à nervures, deux merlons arrondis percés de meurtrières
  G.box(0.5, 0.11, 0.1, 0.25, wk.y - 0.02, 0.1, P3.lime);
  G.box(0.5, 0.012, 0.12, 0.25, wk.y + 0.09, 0.1, P3.ironRust);
  for (const x of [0.06, 0.44]) G.box(0.008, 0.016, 0.124, x, wk.y + 0.09, 0.1, dark(P3.ironRust, 0.72));
  for (const x of [0.12, 0.38]) {
    G.box(0.11, 0.08, 0.1, x, wk.y + 0.1, 0.1, P3.lime);
    G.add(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 6, 1, false, -PI / 2, PI).rotateX(PI / 2), x, wk.y + 0.18, 0.1, P3.limeD);
    G.box(0.018, 0.06, 0.104, x, wk.y + 0.11, 0.1, BARS);
  }
  // au pied du dehors : un buisson et une bougainvillée qui grimpe (un bras sur deux)
  if (h(0, 9) > 0.45) {
    const x = 0.06 + h(1, 9) * 0.1;
    G.sphere(0.045, x, 0.02, 0.21, 0x4f8a3e, 0.8); G.sphere(0.03, x + 0.05, 0.02, 0.22, LEAF2, 0.7);
    G.box(0.012, 0.22, 0.006, x + 0.03, 0.1, 0.158, LEAF2); G.box(0.05, 0.01, 0.006, x + 0.05, 0.3, 0.158, LEAF2);
    for (const [dx, y] of [[0.02, 0.2], [0.05, 0.31], [0.08, 0.27]]) G.sphere(0.016, x + dx, y, 0.162, 0xc8387a);
  }
  // au dedans : la rampe de marches (est, nord) ou un réverbère au mur et une banquette de corail
  if (side === WALL_E || side === WALL_N) for (let k = 0; k < 4; k++) G.box(0.12, 0.1 * (k + 1), 0.06, 0.3, 0, -0.18 - (3 - k) * 0.06 + 0.06 - 0.06, P3.limeD);
  else { G.box(0.012, 0.05, 0.03, 0.3, wk.y - 0.12, -0.155, BARS); G.box(0.03, 0.04, 0.03, 0.3, wk.y - 0.19, -0.16, LAMP, 0, true); G.box(0.2, 0.05, 0.06, 0.25, 0, -0.19, P1.coral); }
}

/** Nœud de l'Industriel : un pilier de chaux et son réverbère en ligne droite ; un bastion rond, son toit de tôle, aux bouts et aux angles */
function node3(G: Fr, k: NodeKind, S: Sway) {
  if (k === 'straight') {
    G.box(0.26, 0.1, 0.38, 0, 0, 0.01, P0.basalt);
    G.box(0.22, 0.66, 0.34, 0, 0.1, 0.0, P3.lime);
    G.box(0.25, 0.02, 0.37, 0, 0.76, 0.0, P3.limeD);
    tapa(G, 0, 0.66, 0.172, 0.2, 0.03);
    gasLamp(G.sub(0, 0.78, 0), 0, 0.0, 0.16);
    return;
  }
  const r = TOWER_R[3];
  G.cyl(r + 0.03, r + 0.04, 0.1, 10, 0, 0, 0, P0.basalt);
  G.cyl(r, r, 0.68, 10, 0, 0.1, 0, P3.lime);
  for (const y of [0.3, 0.55]) G.cyl(r + 0.004, r + 0.004, 0.012, 10, 0, y, 0, P3.limeD);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; G.box(0.02, 0.07, 0.01, Math.sin(a) * (r + 0.002), 0.42, Math.cos(a) * (r + 0.002), BARS, a); }
  // l'appareil de blocs de corail au pied du bastion
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; G.box(0.12, 0.06, 0.01, Math.sin(a) * (r + 0.004), 0.12 + (i % 2) * 0.07, Math.cos(a) * (r + 0.004), i % 2 ? P1.coral : P1.coralD, a); }
  // la plate-forme qui couronne le bastion, son garde-corps, le toit de tôle arrondi sur quatre poteaux sculptés
  G.cyl(r + 0.04, r + 0.04, 0.03, 10, 0, 0.78, 0, P0.post);
  G.add(new THREE.TorusGeometry(r + 0.03, 0.005, 3, 10).rotateX(PI / 2), 0, 0.88, 0, P2.lashBlack);
  for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) lightPost(G.sub(0, 0.81, 0), x, z, 0.24, 0.011);
  ironRoof(G.sub(0, 1.05, 0), 0.04, 0.27, 0.2, P3.paintRust);
  // la sentinelle au bord du dehors, son fusil, et le drapeau du blason
  G.fig(0.1, 0.2, P3.paintBlue, 0.4, false, 'idle', 0.81); G.box(0.006, 0.2, 0.006, 0.14, 0.86, 0.2, BARS);
  rampFlag(G, S, -0.18, 0.81, 0.18, 0.42);
}

/**
 * Les pièces des remparts mahina d'un âge : bras, nœud, porte, et les couleurs des raccords (piédroits, linteau, passerelle,
 * lisses). La vague 10 pose l'Industriel et le Futuriste, la vague 13 le Moderne (`RAMP[4]`)
 */
export interface RampSet {
  arm(G: Fr, side: number): void;
  node(G: Fr, k: NodeKind, S: Sway): void;
  gate(G: Fr, S: Sway): void;
  jamb: number; lintel: number; deck: number; rail: number; glow: Glow;
}
export const RAMP: Record<number, RampSet> = {};

/** Le raccord d'un bras à une tour de garde voisine : le mur continue jusqu'à la face de la tour, une porte y est percée */
function towerJoin(sub: Parts, side: number, age = 3) {
  const ext = new Parts(), face = 1 - TOWER_R[age], wk = WALK[age], R = RAMP[age];
  R.arm(new Fr(ext), side);
  for (const k of ['body', 'glow'] as const) for (const g of ext[k]) {
    g.translate(0.5, 0, 0);
    g.computeBoundingBox();
    if (g.boundingBox!.min.x > face + 0.04) { g.dispose(); continue; }
    sub[k].push(g);
  }
  const G = new Fr(sub);
  G.box(0.03, 0.26, 0.13, face + 0.012, wk.y - 0.005, wk.z, 0x24201c);
  for (const s of [-1, 1]) G.box(0.05, 0.28, 0.025, face + 0.01, wk.y - 0.01, wk.z + s * 0.077, R.jamb);
  G.box(0.05, 0.03, 0.18, face + 0.01, wk.y + 0.26, wk.z, R.lintel, 0, R.glow);
}

const DIRS: number[] = [WALL_N, WALL_E, WALL_S, WALL_W];

/** Un pan de rempart mahina d'un âge de `RAMP` (même masque et mêmes bits que `rampartWall`) */
export function rampWall(p: Parts, mask: number, age = 3) {
  const m = mask & 15 ? mask & 15 : WALL_E | WALL_W, towers = (mask >> TOWER_SHIFT) & 15;
  const fz = !!(mask & NODE_FLIP_Z), fx = !!(mask & NODE_FLIP_X);
  const node = new Parts(), sk = swayKit((v) => v, fx, fz);
  RAMP[age].node(new Fr(node), rampartNode(mask), sk.S);
  sk.done();
  if (fx) mirrorAll(node, 'x');
  if (fz) mirrorAll(node, 'z');
  p.body.push(...node.body); p.glow.push(...node.glow);
  for (const bit of DIRS) {
    if (!(m & bit)) continue;
    const sub = new Parts();
    RAMP[age].arm(new Fr(sub), bit);
    if (towers & bit) towerJoin(sub, bit, age);
    if ((bit === WALL_E || bit === WALL_W) ? fz : fx) mirrorAll(sub, 'z');
    for (const [list, into] of [[sub.body, p.body], [sub.glow, p.glow]] as const) for (const g of list) {
      if (bit === WALL_E) into.push(g);
      else if (bit === WALL_N) into.push(g.rotateY(PI / 2));
      else if (bit === WALL_W) into.push(mirror(g, 'x'));
      else into.push(mirror(g.rotateY(PI / 2), 'z'));
    }
  }
}

/** Un battant grand ouvert, rabattu vers le dedans (−z) contre le piédroit `s`, hors du passage (|x| < 0,3) */
export function leaf(G: Fr, s: number, w: number, d: number, draw: (L: Fr) => void) {
  draw(G.sub(s * (0.3 + d / 2 + 0.006), 0.02, -0.12 - w / 2, -s * (PI / 2)));
}

/** Porte de l'Industriel : deux piliers de chaux, la passerelle couverte de tôle au-dessus (WALK : 0,92), battants peints */
function gate3(G: Fr, S: Sway) {
  const top = WALK[3].gate;
  for (const s of [-1, 1]) {
    G.box(0.24, 0.1, 0.38, s * 0.4, 0, 0, P0.basalt);
    G.box(0.2, top - 0.12, 0.34, s * 0.4, 0.1, 0, P3.lime);
    for (const y of [0.32, 0.6]) G.box(0.204, 0.014, 0.344, s * 0.4, y, 0, P3.limeD);
    win(G, s * 0.4, 0.4, 0.172, P3.paintGreen, 0.05, 0.1);
    gasLamp(G.sub(s * 0.29, 0.32, 0.17), 0, 0, 0.1);
    carvedPost(G, s * 0.29, 0.19, 0.56, 0.018, true);
  }
  // le linteau de chaux, sa frise et l'enseigne, puis la passerelle et son toit de tôle arrondi sur poteaux
  G.box(0.62, 0.1, 0.34, 0, top - 0.12, 0, P3.lime);
  tapa(G, 0, top - 0.08, 0.172, 0.6, 0.034);
  G.box(1.0, 0.02, 0.36, 0, top - 0.02, 0, P0.post);
  for (const [x, z] of [[-0.46, -0.15], [0.46, -0.15], [-0.46, 0.15], [0.46, 0.15], [0, 0.15], [0, -0.15]]) carvedPost(G.sub(0, top, 0), x, z, 0.24, 0.01, false);
  G.box(0.96, 0.008, 0.008, 0, top + 0.09, 0.16, P3.lime);
  ironRoof(G.sub(0, top + 0.24, 0), 0.62, 0.24, 0.16, P3.paintGreen);
  G.fig(0.14, 0.04, P3.paintBlue, 0.3, false, 'idle', top);
  rampFlag(G, S, -0.44, top, -0.12, 0.5);
  // les battants de planches peintes, ouverts vers le dedans
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.03, (L) => {
    L.box(0.27, 0.56, 0.028, 0, 0, 0, P3.paintGreen);
    for (let i = 0; i < 4; i++) L.box(0.004, 0.56, 0.032, -0.1 + i * 0.066, 0, 0, dark(P3.paintGreen, 0.75));
    for (const y of [0.12, 0.42]) L.box(0.27, 0.025, 0.034, 0, y, 0, P3.lime);
    L.add(new THREE.BoxGeometry(0.34, 0.022, 0.034).rotateZ(0.95), 0, 0.27, 0, P3.lime);
  });
  // le pavé de corail du passage, deux bornes
  G.box(0.56, 0.006, 0.5, 0, 0, 0.06, P1.coralD);
  for (const s of [-1, 1]) G.cyl(0.02, 0.025, 0.06, 6, s * 0.26, 0, 0.3, P3.limeD);
}

/** La porte de la ville mahina d'un âge de `RAMP` (même rotation et mêmes miroirs que `rampartGate`) */
export function rampGate(p: Parts, mask: number, age = 3) {
  const towers = (mask >> TOWER_SHIFT) & 15, R = RAMP[age], gate = R.gate;
  const join = (sub: Parts, s: number) => {
    const G = new Fr(sub), face = 1 - TOWER_R[age], y = WALK[age].gate - 0.03, x0 = 0.5, x1 = face + 0.02;
    G.box(x1 - x0, 0.03, 0.16, s * (x0 + x1) / 2, y, 0, R.deck);
    for (const z of [-0.08, 0.08]) G.box(x1 - x0, 0.012, 0.012, s * (x0 + x1) / 2, y + 0.14, z, R.rail, 0, R.glow);
    G.box(0.03, 0.26, 0.13, s * (face + 0.012), y + 0.03, 0, 0x24201c);
    for (const t of [-1, 1]) G.box(0.05, 0.28, 0.025, s * (face + 0.01), y + 0.025, t * 0.077, R.jamb);
  };
  if (gateAlongX(mask)) {
    const sub = new Parts(), fz = !!(mask & NODE_FLIP_Z), sk = swayKit((v) => v, false, fz);
    gate(new Fr(sub), sk.S);
    sk.done();
    if (towers & WALL_E) join(sub, 1);
    if (towers & WALL_W) join(sub, -1);
    if (fz) mirrorAll(sub, 'z');
    p.body.push(...sub.body); p.glow.push(...sub.glow);
    return;
  }
  const flip = !(mask & NODE_FLIP_X), sub = new Parts(), sk = swayKit((v) => [-v[2], v[1], v[0]], false, flip);
  gate(new Fr(sub), sk.S);
  sk.done();
  if (towers & WALL_S) join(sub, 1);
  if (towers & WALL_N) join(sub, -1);
  if (flip) mirrorAll(sub, 'z');
  for (const g of sub.body) p.body.push(g.rotateY(-PI / 2));
  for (const g of sub.glow) p.glow.push(g.rotateY(-PI / 2));
}

/** Tour de garde : tour carrée de chaux sur basalte, plate-forme qui déborde (WALK : 1,18), toit de tôle arrondi, cloche */
function watchtower3(F: Fr) {
  const seed = 10301, top = WALK[3].tower[1];
  F.box(0.96, 0.012, 0.96, 0, 0, 0, P1.coralD);
  F.box(0.56, 0.1, 0.56, 0, 0, 0, P0.basalt);
  F.box(0.5, top - 0.13, 0.5, 0, 0.1, 0, P3.lime);
  for (const y of [0.42, 0.8]) F.box(0.51, 0.018, 0.51, 0, y, 0, P3.limeD);
  for (let i = 0; i < 6; i++) F.box(0.08, 0.05, 0.004, -0.15 + (i % 3) * 0.15, 0.2 + Math.floor(i / 3) * 0.4 + hash2(i, 1, seed) * 0.1, 0.252, P3.limeD);
  for (const [y, a] of [[0.5, 0], [0.5, PI / 2], [0.88, 0], [0.88, -PI / 2]] as [number, number][]) { const G = F.sub(0, 0, 0, a); win(G, 0, y, 0.252, P3.paintGreen, 0.06, 0.12); }
  F.box(0.12, 0.24, 0.016, 0, 0.1, 0.254, P1.carvedD);
  F.box(0.16, 0.02, 0.02, 0, 0.34, 0.256, PA.red);
  tapa(F, 0, top - 0.09, 0.254, 0.48, 0.032);
  for (const s of [-1, 1]) carvedPost(F, s * 0.14, 0.34, 0.36, 0.016);
  // la plate-forme, ses consoles, le garde-corps de fer, le toit de tôle sur poteaux, la cloche
  F.box(0.64, 0.03, 0.64, 0, top - 0.03, 0, P0.post);
  for (const s of [-1, 1]) for (const t of [-1, 1]) pole(F, [s * 0.24, top - 0.2, t * 0.24], [s * 0.31, top - 0.03, t * 0.31], 0.012, P0.postD);
  F.add(new THREE.TorusGeometry(0.42, 0.005, 3, 4).rotateX(PI / 2).rotateY(PI / 4), 0, top + 0.09, 0, P2.lashBlack);
  for (let i = 0; i < 16; i++) { const a = Math.floor(i / 4) * (PI / 2), u = -0.24 + (i % 4) * 0.16; F.box(0.006, 0.09, 0.006, Math.cos(a) * u - Math.sin(a) * 0.3, top, Math.sin(a) * u + Math.cos(a) * 0.3, P2.lashBlack); }
  for (const [x, z] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]]) carvedPost(F.sub(0, top, 0), x, z, 0.3, 0.012, false);
  ironRoof(F.sub(0, top + 0.3, 0), 0.1, 0.38, 0.26, P3.paintRust);
  F.cyl(0.004, 0.006, 0.12, 4, 0, top + 0.56, 0, P2.lashBlack); F.sphere(0.014, 0, top + 0.68, 0, OIL);
  F.box(0.2, 0.012, 0.012, 0, top + 0.26, -0.1, P0.postD);
  F.add(new THREE.CylinderGeometry(0.02, 0.04, 0.06, 7), 0, top + 0.21, -0.1, OIL);
  F.fig(0.08, 0.14, P3.paintBlue, 0.3, false, 'idle', top);
  flag(F.sub(0, top, 0), -0.26, 0.26, 0.5);
  // au pied : le râtelier, les caisses de munitions, la guérite, le réverbère, le cocotier
  for (let k = 0; k < 4; k++) F.box(0.008, 0.24, 0.008, 0.33 + k * 0.03, 0, -0.1, P2.lashBlack);
  F.box(0.14, 0.012, 0.02, 0.37, 0.18, -0.1, P0.post);
  crate(F, 0.36, 0.1, 0.06, 0.3); crate(F, 0.4, 0.17, 0.05, -0.2, P3.paintGreen);
  gasLamp(F, -0.36, 0.36, 0.3);
  palm(F, -0.4, -0.36, 0.62);
  stonePath(F, [[0, 0.46], [0.02, 0.32]], seed, P1.coral, 0.05);
  F.fig(-0.2, 0.38, cloth(3, 2), 2.4);
}

// ---------- L'Industriel, les petits (1 × 1) ----------

/** Taverne : le fale ouvert du kava sous son grand toit de palmes, la cuisine de chaux et sa cheminée, les lanternes */
function tavern3(F: Fr, v: number) {
  const seed = 10310 + v, roof = [P3.paintGreen, P3.paintBlue, P3.paintGreen][v % 3];
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  sand(F, seed, 5, 0.36, P1.coral);
  // la cuisine de chaux au fond à gauche, son toit de tôle, sa cheminée qui fume, sa porte et sa fenêtre
  const T = limeBlock(F, -0.2, -0.3, 0.38, 0.24, 0.24, { shutter: roof, wins: [-0.1], door: 0.06 });
  ironRoof(T, 0.2, 0.15, 0.15, roof);
  chimney(F, -0.32, 0.36, -0.34, 0.14, 1);
  // le fale du kava : plancher sur un petit paepae, six poteaux sculptés, grand toit de palmes arrondi
  paepae(F, 0.1, 0.06, 0.62, 0.46, 0.05, seed, P1.coral, true);
  const G = F.sub(0.1, 0.05, 0.06);
  for (const [a, b] of stadium(0.3, 0.2, 2)) lightPost(G, a, b, 0.22, 0.011);
  fareRoof(G, 0, 0.22, 0, 0.3, 0.3, 0.24, { segs: 3 });
  // la guirlande de lanternes entre les poteaux, le comptoir, les tables basses, le bol à kava, les buveurs et le conteur
  for (const [a, b] of stadium(0.3, 0.215, 3)) if (b > -0.1) G.box(0.016, 0.022, 0.016, a, 0.19, b, LAMP, 0, true);
  G.box(0.22, 0.07, 0.05, -0.08, 0, -0.14, P0.post); G.box(0.24, 0.01, 0.06, -0.08, 0.07, -0.14, P1.carvedD);
  for (let k = 0; k < 3; k++) G.cyl(0.012, 0.01, 0.03, 5, -0.16 + k * 0.06, 0.08, -0.14, k % 2 ? 0x8a6a3a : P0.tapa);
  G.fig(-0.08, -0.2, cloth(3, 1), 0);
  for (const x of [-0.12, 0.14]) { G.cyl(0.05, 0.05, 0.012, 7, x, 0.035, 0.06, P0.post); G.cyl(0.012, 0.016, 0.035, 5, x, 0, 0.06, P0.postD); }
  kavaBowl(G, 0.14, 0.06, 0, 3);
  for (const [x, z, r, k] of [[-0.2, 0.08, PI / 2, 2], [-0.04, 0.12, -2.5, 3], [0.22, 0.0, -1.6, 4], [0.06, -0.02, 2.4, 0]] as number[][]) G.fig(x, z, cloth(3, k), r, true);
  // le joueur de ukulélé assis au bord, et son instrument
  G.fig(0.3, 0.12, cloth(3, 2), -0.6, true);
  G.box(0.05, 0.01, 0.024, 0.28, 0.1, 0.15, OIL, -0.6);
  // devant : l'enseigne sur son poteau, les tonneaux, le banc, le réverbère, le vélo, le chien, le cocotier
  carvedPost(F, 0.42, 0.36, 0.34, 0.012, false);
  sign(F, 0.36, 0.28, 0.37, 0.14, PA.red);
  barrel(F, -0.4, 0.08); barrel(F, -0.34, 0.12, P0.postD); barrel(F, -0.4, 0.16, P0.post, true);
  seat(F, -0.24, 0.4, 0, P3.paintGreen, 0.16);
  F.fig(-0.24, 0.42, cloth(3, 3), 0, true);
  gasLamp(F, -0.44, 0.42, 0.3);
  bike(F, 0.3, 0.44, P3.paintBlue, 0.3);
  dog(F, 0.0, 0.42, 0.6, 0xc8a070, true);
  palm(F, 0.4, -0.38, 0.66);
  clothesLine(F, -0.18, -0.46, 0, 0.26);
  hen(F, 0.36, -0.12, 1.2);
}

/** Barbier : la petite boutique à fronton droit peint (pas la maison), sa vitrine, son poteau de tapa ; on rase sous le frangipanier */
function barber3(F: Fr, v: number) {
  const seed = 10320 + v, paint = [P3.paintBlue, P3.paintGreen, P2.lashRed][v % 3];
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.box(0.6, 0.006, 0.3, 0.02, 0.012, 0.28, P1.coralD);
  for (let i = 0; i < 6; i++) F.box(0.004, 0.007, 0.3, -0.25 + i * 0.1, 0.012, 0.28, dark(P1.coralD, 0.85));
  // la boutique : corps de chaux, toit de tôle arrondi derrière, et le haut fronton de planches peintes devant (sa corniche)
  const G = F.sub(0.02, 0, -0.14);
  const T = limeBlock(F, 0.02, -0.14, 0.44, 0.34, 0.28, { shutter: paint, side: 1 });
  ironRoof(T, 0.26, 0.2, 0.15, P3.paintRust);
  G.box(0.48, 0.2, 0.03, 0, 0.32, 0.18, paint);
  G.box(0.5, 0.025, 0.04, 0, 0.52, 0.18, P3.lime);
  G.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10, 1, false, -PI / 2, PI).rotateX(PI / 2), 0, 0.52, 0.18, paint);
  G.add(new THREE.CylinderGeometry(0.07, 0.07, 0.034, 10, 1, false, -PI / 2, PI).rotateX(PI / 2), 0, 0.53, 0.18, P0.tapa);
  for (let k = 0; k < 4; k++) G.box(0.018, 0.024, 0.006, -0.03 + (k % 2) * 0.06, 0.555 + Math.floor(k / 2) * 0.03, 0.2, k % 2 ? P0.tapaBrown : P0.tapaBlack, 0, false);
  sign(G, 0, 0.38, 0.198, 0.3, P0.tapa);
  // la vitrine et la porte vitrée, le fauteuil qu'on voit derrière
  G.box(0.2, 0.17, 0.01, -0.1, 0.08, 0.172, P3.win, 0, true);
  G.box(0.21, 0.012, 0.02, -0.1, 0.25, 0.174, P3.limeD);
  G.box(0.09, 0.22, 0.012, 0.13, 0.05, 0.173, dark(paint, 0.8));
  G.box(0.05, 0.1, 0.004, 0.13, 0.13, 0.18, P3.win, 0, true);
  awning(F, 0.02, 0.34, 0.04, 0.48, 0.16, P3.paintRust, 0.3);
  for (const s of [-1, 1]) carvedPost(F, 0.02 + s * 0.22, 0.2, 0.28, 0.009, false);
  // le poteau du barbier, rayé de tapa brun et crème, sa boule
  F.cyl(0.016, 0.016, 0.3, 6, -0.26, 0, 0.21, P0.tapa);
  for (let k = 0; k < 5; k++) F.cyl(0.018, 0.018, 0.026, 6, -0.26, 0.03 + k * 0.055, 0.21, k % 2 ? P0.tapaBlack : P0.tapaBrown);
  F.sphere(0.022, -0.26, 0.31, 0.21, OIL);
  // dehors, sous le frangipanier : le fauteuil, le client sous sa serviette, le barbier debout, le miroir au tronc
  plumeria(F, 0.34, 0.3, 0.42, seed);
  F.box(0.07, 0.05, 0.07, 0.28, 0, 0.4, P0.postD); F.box(0.07, 0.07, 0.012, 0.28, 0.05, 0.37, P0.post);
  F.fig(0.28, 0.4, P0.tapa, 0, true);
  F.fig(0.2, 0.38, cloth(3, 0), PI / 2);
  F.box(0.06, 0.08, 0.008, 0.34, 0.14, 0.27, P3.win, 0, true);
  // ceux qui attendent sur le banc, le journal, le bac à eau, le vélo, la citerne, les poules
  seat(F, -0.22, 0.42, 0, P3.paintGreen, 0.2);
  F.fig(-0.28, 0.44, cloth(3, 2), 0, true); F.fig(-0.16, 0.44, cloth(3, 4), 0, true);
  F.box(0.05, 0.004, 0.04, -0.16, 0.13, 0.48, P3.lime);
  F.cyl(0.03, 0.026, 0.04, 6, 0.42, 0, 0.44, P3.iron);
  bike(F, -0.42, 0.18, P3.paintRust, 1.4);
  waterTank(F, -0.36, -0.36, P3.paintGreen, 0.8);
  gasLamp(F, 0.44, -0.04, 0.3);
  palm(F, 0.4, -0.4, 0.6);
  hen(F, 0.16, -0.42, 0.4); hen(F, 0.08, -0.4, 2.2, 0xe8e0d0);
}

/** Laboratoire : la station de botanique, la maison de chaux à véranda, sa serre de verre, le mât météo et sa lunette */
function lab3(F: Fr, v: number) {
  const seed = 10330 + v, roof = [P3.paintBlue, P3.paintGreen, P3.paintBlue][v % 3];
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  // la maison à étage, sa véranda devant, son toit de tôle, la lanterne vitrée au faîte
  const T = limeBlock(F, -0.14, -0.22, 0.48, 0.3, 0.42, { shutter: roof, wins: [-0.14, 0.14], door: 0, floors: 2, side: 1 });
  ironRoof(T, 0.24, 0.18, 0.16, roof);
  F.cyl(0.05, 0.05, 0.08, 8, -0.14, 0.62, -0.22, P3.win, true);
  F.add(new THREE.ConeGeometry(0.06, 0.05, 8), -0.14, 0.725, -0.22, roof);
  veranda(F, -0.14, -0.07, 0.48, 0.12, 0.18, roof, 4);
  // la serre de verre au toit de tôle à deux pentes vitrées, les plantes en pot dedans, les bacs de semis
  const S = F.sub(0.28, 0.012, 0.02);
  S.box(0.3, 0.02, 0.36, 0, 0, 0, P0.basaltL);
  S.box(0.28, 0.14, 0.34, 0, 0.02, 0, P3.win, 0, true);
  for (let k = 0; k < 5; k++) S.box(0.006, 0.142, 0.344, -0.14 + k * 0.07, 0.02, 0, P3.lime);
  for (const s of [-1, 1]) S.add(new THREE.BoxGeometry(0.16, 0.006, 0.35).rotateZ(s * 0.5), s * 0.07, 0.2, 0, P3.win, 0, true);
  S.box(0.012, 0.012, 0.36, 0, 0.24, 0, P3.lime);
  for (let k = 0; k < 6; k++) S.sphere(0.03, -0.08 + (k % 2) * 0.16, 0.09, -0.12 + Math.floor(k / 2) * 0.12, k % 3 ? LEAF2 : 0x5f9a4a);
  for (let k = 0; k < 4; k++) { F.box(0.08, 0.03, 0.05, -0.34 + k * 0.1, 0.012, 0.3, P0.post); F.sphere(0.024, -0.34 + k * 0.1, 0.05, 0.3, k % 2 ? TARO : LEAF2, 0.6); }
  // le mât météo : anémomètre, girouette, l'abri des instruments sur pieds, la lunette sur son trépied
  F.cyl(0.008, 0.01, 0.62, 4, 0.38, 0, -0.38, P2.lashBlack);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2; F.rod(0.003, 0.06, 0.38 + Math.cos(a) * 0.03, 0.62, -0.38 + Math.sin(a) * 0.03, P2.lashBlack, a); F.sphere(0.01, 0.38 + Math.cos(a) * 0.06, 0.62, -0.38 + Math.sin(a) * 0.06, OIL); }
  F.box(0.08, 0.008, 0.01, 0.38, 0.56, -0.38, P2.lashBlack);
  F.box(0.08, 0.08, 0.06, 0.2, 0.12, -0.42, P3.lime); for (const s of [-1, 1]) for (const t of [-1, 1]) F.box(0.008, 0.12, 0.008, 0.2 + s * 0.03, 0, -0.42 + t * 0.022, P3.lime);
  F.add(new THREE.CylinderGeometry(0.012, 0.016, 0.14, 6).rotateZ(1.0), -0.38, 0.2, 0.18, OIL);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2; pole(F, [-0.38, 0.17, 0.18], [-0.38 + Math.cos(a) * 0.05, 0, 0.18 + Math.sin(a) * 0.05], 0.004, P0.postD); }
  // le savant en blanc, son aide qui note, le carré de plantes du pays, les cocotiers
  F.fig(0.06, 0.34, P3.lime, 2.6); F.fig(-0.3, 0.26, cloth(3, 3), 1.0);
  F.box(0.04, 0.03, 0.004, -0.28, 0.16, 0.28, P0.tapa);
  taroPatch(F, 0.3, 0.36, 0.24, 0.14, seed);
  for (const [x, z, h] of [[-0.42, -0.42, 0.62], [0.42, 0.42, 0.5]] as V3[]) palm(F, x, z, h);
  bush(F, -0.44, 0.42, 0.8, 0xf4f0e8);
}
export const LEAF2 = 0x4a8a3e;

/** Scierie : la scie à vapeur sous son abri de tôle ouvert, la chaudière et sa cheminée, les troncs de cocotier, les planches */
function lumber3(F: Fr, v: number) {
  const seed = 10340 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, 0xa89070);
  sand(F, seed, 6, 0.38, 0xc8b08a);
  // l'abri ouvert : six poteaux, toit de tôle rouillée arrondi, la scie circulaire sur son banc, le chariot du tronc
  const G = F.sub(-0.04, 0.012, -0.04);
  for (const [a, b] of [[-0.26, -0.18], [0, -0.18], [0.26, -0.18], [-0.26, 0.18], [0, 0.18], [0.26, 0.18]]) G.cyl(0.012, 0.014, 0.3, 5, a, 0, b, P0.post);
  ironRoof(G.sub(0, 0.3, 0), 0.5, 0.24, 0.14, P3.paintRust);
  G.box(0.56, 0.05, 0.08, 0, 0.0, 0, P0.postD);
  G.box(0.56, 0.012, 0.09, 0, 0.05, 0, P3.iron);
  G.add(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 12).rotateX(PI / 2), 0.04, 0.09, 0, 0xc8ccd0);
  G.add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6).rotateZ(PI / 2), -0.12, 0.09, 0, COCO_TRUNK);
  for (let k = 0; k < 3; k++) G.box(0.02, 0.01, 0.06, 0.16 + k * 0.035, 0.065, 0, 0xd6b888);
  G.fig(0.04, -0.1, cloth(3, 1), 0); G.fig(-0.26, 0.1, cloth(3, 4), PI);
  // la courroie jusqu'à la chaudière, la chaudière couchée, sa cheminée qui fume, le volant
  F.add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8).rotateZ(PI / 2), 0.36, 0.08, -0.32, P2.lashBlack);
  F.box(0.22, 0.04, 0.1, 0.36, 0.012, -0.32, P0.basalt);
  F.cyl(0.018, 0.022, 0.34, 6, 0.44, 0.1, -0.32, P2.lashBlack); F.smoke(0.44, 0.46, -0.32, 2);
  F.add(new THREE.TorusGeometry(0.05, 0.008, 3, 10), 0.24, 0.1, -0.24, P3.iron);
  pole(F, [0.24, 0.1, -0.24], [0.04, 0.1, -0.04], 0.004, P2.lashBlack);
  // la pile des troncs de cocotier, les piles de planches sous leurs cales, le diable, le bûcheron
  for (let k = 0; k < 6; k++) F.add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6).rotateX(PI / 2), -0.42 + (k % 3) * 0.062 + Math.floor(k / 3) * 0.03, 0.04 + Math.floor(k / 3) * 0.052, 0.12, COCO_TRUNK);
  for (let j = 0; j < 2; j++) for (let k = 0; k < 5; k++) F.box(0.3, 0.018, 0.05, 0.12 + j * 0.0, 0.012 + k * 0.022, 0.3 + j * 0.1, k % 2 ? 0xd6b888 : 0xc8a878);
  for (const x of [0.0, 0.24]) F.box(0.02, 0.012, 0.16, x, 0.012, 0.35, P0.postD);
  F.fig(0.36, 0.2, cloth(3, 2), -2.0);
  F.add(new THREE.BoxGeometry(0.03, 0.01, 0.18).rotateX(0.6), -0.2, 0.08, 0.38, P0.post);
  // la sciure en tas, la hache plantée dans le billot, les cocotiers qui attendent la coupe
  F.sphere(0.06, 0.32, 0.0, 0.0, 0xe8d4a8, 0.4); F.sphere(0.04, 0.26, 0.0, 0.08, 0xdcc498, 0.4);
  F.cyl(0.04, 0.045, 0.06, 7, -0.36, 0, -0.4, COCO_TRUNK); F.box(0.006, 0.06, 0.03, -0.36, 0.06, -0.4, P3.iron);
  for (const [x, z, h] of [[-0.42, -0.24, 0.58], [0.42, 0.42, 0.66]] as V3[]) palm(F, x, z, h);
  gasLamp(F, -0.44, 0.44, 0.3);
}
const COCO_TRUNK = 0x8a7458;

// ---------- L'Industriel, les grands (2 × 2) ----------

/** Gendarmerie : long corps de chaux à véranda, tour de guet carrée au milieu, le violon aux barreaux, la cour close */
function police3(F: Fr, v: number) {
  const seed = 10350 + v, roof = P3.paintBlue;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.5, 0.006, 0.7, 0, 0.012, 0.2, P1.coralD);
  // le long corps, sa véranda, son toit de tôle bleu, l'enseigne
  const T = limeBlock(F, -0.1, -0.5, 1.2, 0.4, 0.32, { shutter: roof, wins: [-0.44, -0.2, 0.2, 0.44], door: 0, side: 1 });
  ironRoof(T, 0.9, 0.25, 0.2, roof);
  veranda(F, -0.1, -0.3, 1.2, 0.16, 0.22, P3.paintRust, 6);
  sign(F, -0.1, 0.3, -0.29, 0.36, P1.nightBlue);
  // la tour de guet carrée au milieu, à travers le toit : ses fenêtres, sa galerie, son toit arrondi, l'horloge, le mât
  const W = F.sub(-0.1, 0, -0.56);
  W.box(0.26, 0.86, 0.26, 0, 0.05, 0, P3.lime);
  W.box(0.28, 0.02, 0.28, 0, 0.6, 0, P3.limeD);
  for (const a of [0, PI / 2, -PI / 2]) win(W.sub(0, 0, 0, a), 0, 0.66, 0.132, roof, 0.06, 0.12);
  W.add(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 12).rotateX(PI / 2), 0, 0.5, 0.134, 0xf6f0e0, 0, true);
  W.box(0.004, 0.03, 0.004, 0, 0.5, 0.14, BARS);
  tapa(W, 0, 0.86, 0.134, 0.24, 0.028);
  W.box(0.34, 0.016, 0.34, 0, 0.91, 0, P0.post);
  W.add(new THREE.TorusGeometry(0.16, 0.004, 3, 8).rotateX(PI / 2), 0, 0.98, 0, P2.lashBlack);
  for (const [x, z] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) W.box(0.014, 0.14, 0.014, x, 0.926, z, P1.carved);
  ironRoof(W.sub(0, 1.066, 0), 0.02, 0.2, 0.16, roof);
  W.fig(0.06, 0.06, P1.nightBlue, 0.4, false, 'idle', 0.926);
  flag(F, 0.5, 0.2, 0.9);
  // le violon : petit bloc à barreaux, son toit de tôle, la cour grillagée
  const V = limeBlock(F, 0.68, -0.5, 0.34, 0.3, 0.24, { shutter: P2.lashBlack, frieze: false });
  ironRoof(V, 0.14, 0.18, 0.13, P3.paintRust);
  for (const x of [0.58, 0.7, 0.8]) for (let k = 0; k < 4; k++) F.box(0.004, 0.09, 0.004, x - 0.02 + k * 0.013, 0.14, -0.348, BARS);
  // la cour : le mur bas de chaux, les piliers de l'entrée et leurs réverbères, le tableau des avis, la cloche
  limeWall(F, [-0.92, 0.9], [-0.18, 0.9], 0.1); limeWall(F, [0.18, 0.9], [0.92, 0.9], 0.1);
  for (const s of [-1, 1]) F.box(0.04, 0.1, 1.1, s * 0.92, 0, 0.35, P3.lime);
  for (const s of [-1, 1]) gasLamp(F, s * 0.18, 0.92, 0.32);
  F.box(0.2, 0.14, 0.012, -0.5, 0.12, 0.18, P0.post); F.box(0.22, 0.012, 0.03, -0.5, 0.26, 0.18, P3.paintRust);
  for (let k = 0; k < 4; k++) F.box(0.04, 0.05, 0.004, -0.56 + (k % 2) * 0.1, 0.14 + Math.floor(k / 2) * 0.06, 0.188, k % 3 ? P0.tapa : P3.lime);
  for (const s of [-1, 1]) F.cyl(0.008, 0.008, 0.12, 4, -0.5 + s * 0.09, 0, 0.18, P0.postD);
  carvedPost(F, 0.3, 0.1, 0.4, 0.014, false); F.box(0.1, 0.012, 0.012, 0.34, 0.4, 0.1, P0.postD); F.add(new THREE.CylinderGeometry(0.018, 0.034, 0.05, 7), 0.38, 0.34, 0.1, OIL);
  // les gendarmes en vareuse bleue, le cheval à l'anneau, le vélo, l'homme qu'on amène, les gens qui attendent
  for (const [x, z, r] of [[-0.2, 0.3, 0.2], [0.1, 0.5, PI], [0.18, 0.5, 2.6]] as V3[]) F.fig(x, z, P1.nightBlue, r);
  F.fig(0.04, 0.56, cloth(3, 3), 0.3);
  bike(F, -0.62, 0.36, P1.nightBlue, 1.5);
  F.fig(-0.72, 0.6, cloth(3, 2), PI / 2);
  flowerBed(F, 0.5, 0.78, 0.4, 0.08, seed + 1, P3.limeD);
  for (const [x, z, h] of [[-0.86, -0.86, 0.78], [0.82, 0.74, 0.6]] as V3[]) palm(F, x, z, h);
}

/** Pompiers : la remise des pompes aux grandes portes, la haute tour de séchage des tuyaux, la pompe à bras, la chaîne des seaux */
function fire3(F: Fr, v: number) {
  const roof = P3.paintRust;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.0, 0.006, 0.9, -0.2, 0.012, 0.3, P1.coralD);
  // la remise : corps de chaux, deux grandes portes cintrées peintes, le clocheton de l'alarme au faîte
  const T = limeBlock(F, -0.2, -0.46, 0.96, 0.5, 0.36, { shutter: P2.lashRed, side: 2 });
  ironRoof(T, 0.7, 0.3, 0.22, roof);
  for (const x of [-0.42, 0.02]) {
    F.box(0.3, 0.26, 0.016, x, 0.05, -0.205, P2.lashRed);
    F.add(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 10, 1, false, -PI / 2, PI).rotateX(PI / 2), x, 0.31, -0.205, P2.lashRed);
    F.box(0.006, 0.36, 0.02, x, 0.05, -0.2, dark(P2.lashRed, 0.6));
    for (const y of [0.14, 0.24]) F.box(0.3, 0.01, 0.02, x, y, -0.2, P3.lime);
    F.add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 10, 1, false, -PI / 2, PI).rotateX(PI / 2), x, 0.31, -0.21, P3.limeD);
  }
  sign(F, -0.2, 0.46, -0.205, 0.5, P2.lashRed);
  const B = F.sub(-0.2, 0.68, -0.46);
  for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) B.cyl(0.006, 0.006, 0.12, 4, x, 0, z, P3.lime);
  B.add(new THREE.CylinderGeometry(0.022, 0.04, 0.05, 7), 0, 0.04, 0, OIL);
  ironRoof(B.sub(0, 0.12, 0), 0.02, 0.1, 0.09, roof);
  // la tour des tuyaux : quatre poteaux sculptés liés, trois paliers, l'échelle, les tuyaux qui sèchent, son toit arrondi
  const H = F.sub(0.6, 0.012, -0.5);
  for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) carvedPost(H, x, z, 1.3, 0.016, false);
  for (const y of [0.42, 0.84, 1.26]) { H.box(0.3, 0.02, 0.3, 0, y, 0, P0.post); for (const [x, z, r] of [[0, 0.13, 0], [0, -0.13, 0], [0.13, 0, PI / 2], [-0.13, 0, PI / 2]] as V3[]) H.box(0.26, 0.008, 0.008, x, y - 0.12, z, P0.sennit, r); }
  for (let k = 0; k < 4; k++) pole(H, [-0.12, k * 0.3, 0.13], [0.12, k * 0.3 + 0.3, 0.13], 0.006, P0.postD);
  for (const x of [-0.05, 0.0, 0.05]) H.box(0.014, 0.7, 0.006, x, 0.52, -0.135, x ? 0xc8b88a : 0xb8a878);
  ironRoof(H.sub(0, 1.46, 0), 0.04, 0.22, 0.18, roof);
  H.fig(0.04, 0.04, P2.lashRed, 0.6, false, 'idle', 1.28);
  H.cyl(0.004, 0.006, 0.1, 4, 0, 1.64, 0, P2.lashBlack); H.sphere(0.014, 0, 1.74, 0, OIL);
  // la pompe à bras rouge sur ses roues, son balancier, les tuyaux roulés, la citerne
  const P = F.sub(-0.3, 0, 0.36, 0.3);
  P.box(0.3, 0.08, 0.14, 0, 0.06, 0, P2.lashRed);
  P.cyl(0.04, 0.04, 0.1, 7, 0, 0.14, 0, OIL);
  P.box(0.36, 0.012, 0.012, 0, 0.26, 0, P0.postD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) P.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10).rotateX(PI / 2), s * 0.1, 0.05, t * 0.08, BARS);
  for (const s of [-1, 1]) P.fig(s * 0.2, 0.0, P2.lashRed, s > 0 ? -PI / 2 : PI / 2);
  for (let k = 0; k < 3; k++) F.add(new THREE.TorusGeometry(0.04, 0.014, 4, 8).rotateX(PI / 2), 0.1 + k * 0.1, 0.014, 0.08, 0xc8b88a);
  waterTank(F, 0.8, 0.1, P3.paintGreen, 1.2);
  // la chaîne des seaux jusqu'au bassin, l'exercice ; le bassin de chaux, les seaux pendus
  F.box(0.3, 0.06, 0.2, 0.62, 0.012, 0.66, P3.lime); F.box(0.26, 0.004, 0.16, 0.62, 0.074, 0.66, WATER);
  for (let k = 0; k < 4; k++) { F.fig(0.44 - k * 0.14, 0.62 - k * 0.04, P2.lashRed, -1.3 + k * 0.1); F.cyl(0.016, 0.012, 0.03, 6, 0.4 - k * 0.14, 0.1, 0.66 - k * 0.04, P3.iron); }
  for (let k = 0; k < 6; k++) F.cyl(0.016, 0.012, 0.03, 6, -0.68 + k * 0.05, 0.3, -0.19, P3.iron);
  F.box(0.32, 0.012, 0.02, -0.56, 0.33, -0.19, P0.postD);
  // l'avertisseur d'incendie au coin, les réverbères, la borne, les cocotiers, les enfants qui regardent
  carvedPost(F, 0.18, 0.84, 0.34, 0.012, false); F.box(0.06, 0.08, 0.04, 0.18, 0.26, 0.86, P2.lashRed);
  for (const x of [-0.72, 0.32]) gasLamp(F, x, 0.86, 0.32);
  F.cyl(0.02, 0.024, 0.08, 6, -0.86, 0, 0.5, P2.lashRed);
  kid(F, -0.62, 0.66, cloth(3, 2), -0.4, 'cheer'); kid(F, -0.5, 0.74, cloth(3, 4), -0.2, 'idle');
  for (const [x, z, h] of [[-0.86, -0.86, 0.74], [-0.86, -0.2, 0.62], [0.88, 0.86, 0.7]] as V3[]) palm(F, x, z, h);
  dog(F, -0.3, 0.7, 1.0, 0xe8e0d0);
}

/** Écurie : la longue écurie ouverte sous son toit de tôle arrondi, les stalles, le paddock aux piquets de chaux, le foin */
function stable3(F: Fr, v: number) {
  const roof = P3.paintGreen;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // l'écurie : mur du fond de chaux, poteaux sculptés devant, cloisons des stalles, les chevaux qui passent la tête
  const G = F.sub(-0.1, 0.012, -0.56);
  G.box(1.5, 0.04, 0.5, 0, 0, 0, P0.basalt);
  G.box(1.46, 0.3, 0.04, 0, 0.04, -0.22, P3.lime);
  for (const s of [-1, 1]) G.box(0.04, 0.3, 0.46, s * 0.71, 0.04, 0, P3.lime);
  tapa(G, 0, 0.3, -0.198, 1.42, 0.026);
  for (let k = 0; k < 6; k++) { const x = -0.6 + k * 0.24; lightPost(G.sub(0, 0.04, 0), x - 0.12, 0.22, 0.3, 0.011); if (k) G.box(0.012, 0.16, 0.4, x - 0.12, 0.04, 0.0, P0.post); G.box(0.2, 0.08, 0.012, x, 0.04, 0.22, P0.post); }
  lightPost(G.sub(0, 0.04, 0), 0.72, 0.22, 0.3, 0.011);
  ironRoof(G.sub(0, 0.34, 0), 1.2, 0.3, 0.22, roof);
  for (const [x, c] of [[-0.6, 0x7a5238], [-0.12, 0x3a2a22], [0.36, 0xa87850]] as [number, number][]) horse(G.sub(0, 0.04, 0), x, 0.05, PI / 2, c);
  for (const x of [-0.36, 0.12, 0.6]) { G.sphere(0.05, x, 0.04, -0.12, HAY, 0.5); G.box(0.06, 0.04, 0.04, x, 0.04, 0.16, P0.postD); }
  // la sellerie au bout : selles sur leur barre, brides au mur
  for (let k = 0; k < 3; k++) { G.box(0.05, 0.03, 0.06, 0.62, 0.2 + k * 0.0, -0.1 + k * 0.08, 0x6a3a22); }
  // le paddock : piquets de chaux, lisses, la terre battue, les chevaux dehors, le cavalier, le palefrenier et son seau
  F.box(1.4, 0.006, 0.8, 0.1, 0.012, 0.42, 0xb89a72);
  const pts: [number, number][] = [[-0.6, 0.02], [-0.6, 0.82], [0.8, 0.82], [0.8, 0.02]];
  for (let i = 0; i < 3; i++) {
    const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.round(Math.hypot(c - a, d - b) / 0.2);
    for (let k = 0; k <= n; k++) { const x = a + ((c - a) * k) / n, z = b + ((d - b) * k) / n; if (i === 1 && Math.abs(x - 0.1) < 0.12) continue; F.box(0.03, 0.16, 0.03, x, 0, z, P3.lime); }
    for (const y of [0.07, 0.13]) { const len = Math.hypot(c - a, d - b); F.box(len, 0.012, 0.012, (a + c) / 2, y, (b + d) / 2, P0.post, Math.atan2(-(d - b), c - a)); }
  }
  horse(F, -0.1, 0.5, 0.4, 0xd8c8b0); horse(F, 0.4, 0.3, -2.2, 0x7a5238);
  F.fig(-0.1, 0.5, cloth(3, 1), 0.4, false, 'idle', 0.12);
  F.fig(0.56, 0.6, cloth(3, 3), -1.2); F.cyl(0.016, 0.012, 0.03, 6, 0.6, 0.06, 0.64, P3.iron);
  // l'auge, le tas de foin et sa fourche, la charrette, le fer à cheval du maréchal et son enclume
  F.box(0.24, 0.05, 0.07, 0.6, 0.012, 0.1, P0.post); F.box(0.22, 0.004, 0.05, 0.6, 0.06, 0.1, WATER);
  F.sphere(0.12, -0.82, 0.0, 0.54, HAY, 0.6); F.sphere(0.08, -0.74, 0.0, 0.7, dark(HAY, 0.9), 0.6);
  F.add(new THREE.BoxGeometry(0.008, 0.24, 0.008).rotateZ(0.3), -0.72, 0.1, 0.5, P0.postD);
  const C = F.sub(-0.8, 0, 0.0, 1.2);
  C.box(0.24, 0.05, 0.14, 0, 0.07, 0, P0.post); for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 9).rotateX(PI / 2), 0, 0.06, s * 0.08, P0.postD);
  C.sphere(0.06, 0, 0.12, 0, HAY, 0.6);
  F.box(0.06, 0.06, 0.04, 0.88, 0.012, -0.12, P2.lashBlack); F.fig(0.86, 0.0, cloth(3, 4), -PI / 2);
  for (const [x, z, h] of [[0.88, -0.86, 0.76], [-0.88, -0.2, 0.62], [0.9, 0.9, 0.66]] as V3[]) palm(F, x, z, h);
  hen(F, -0.4, -0.2, 1); hen(F, -0.32, -0.16, 2.6, 0xe8e0d0);
  dog(F, 0.24, 0.9, 0.3, 0x5a4a3a, true);
}

/** Caserne : les deux longs bâtiments de chaux en équerre, leurs vérandas, la place d'armes de corail et l'exercice, le grand mât */
function barracks3(F: Fr, v: number) {
  const roof = P3.paintGreen;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.4, 0.006, 1.1, 0.16, 0.012, 0.22, P1.coralD);
  // le bâtiment du fond, à étage, sa double véranda ; l'aile de gauche, plus basse
  const T = limeBlock(F, 0.16, -0.64, 1.36, 0.36, 0.5, { shutter: roof, wins: [-0.48, -0.24, 0, 0.24, 0.48], door: 0, floors: 2 });
  ironRoof(T, 1.08, 0.24, 0.2, roof);
  veranda(F, 0.16, -0.46, 1.36, 0.14, 0.2, P3.paintRust, 7);
  F.box(1.36, 0.014, 0.14, 0.16, 0.3, -0.39, P0.post);
  for (let k = 0; k < 14; k++) F.box(0.005, 0.07, 0.005, -0.5 + k * 0.1, 0.314, -0.33, P3.lime);
  F.box(1.36, 0.008, 0.008, 0.16, 0.384, -0.33, P3.lime);
  const A = limeBlock(F, -0.68, 0.12, 0.3, 0.9, 0.26, { shutter: roof, ry: -PI / 2, wins: [-0.24, 0.06], door: 0.36, frieze: false });
  ironRoof(A.sub(0, 0, 0, 0), 0.66, 0.19, 0.16, P3.paintRust);
  // le grand mât et son drapeau, la guérite à l'entrée, le canon de salut, le râtelier
  flag(F, 0.16, 0.14, 1.2, P3.lime);
  F.cyl(0.06, 0.08, 0.06, 8, 0.16, 0.012, 0.14, P3.limeD);
  const S = F.sub(0.86, 0, 0.8);
  S.box(0.14, 0.28, 0.14, 0, 0, 0, P3.lime); S.box(0.1, 0.2, 0.01, 0, 0.02, 0.07, 0x2a2420);
  ironRoof(S.sub(0, 0.28, 0), 0.02, 0.1, 0.08, P3.paintRust);
  S.fig(-0.12, 0.08, P1.nightBlue, 0);
  const G = F.sub(-0.3, 0.012, 0.7, 0.4);
  G.add(new THREE.CylinderGeometry(0.022, 0.028, 0.24, 7).rotateZ(PI / 2 - 0.2), 0.04, 0.09, 0, P2.lashBlack);
  for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 9).rotateX(PI / 2), -0.04, 0.06, s * 0.05, P0.postD);
  G.sphere(0.014, -0.16, 0.014, 0.06, BARS);
  for (let k = 0; k < 8; k++) F.box(0.006, 0.26, 0.006, 0.62 + k * 0.03, 0.012, -0.36, P2.lashBlack);
  F.box(0.26, 0.012, 0.02, 0.72, 0.2, -0.36, P0.post);
  // l'exercice : trois rangs de soldats en vareuse bleue et chapeau tressé, l'officier, le clairon, le tambour
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) F.fig(0.06 + c * 0.14, 0.36 + r * 0.13, P1.nightBlue, PI);
  F.fig(0.3, 0.0, P3.lime, 0); F.fig(-0.26, 0.12, P1.nightBlue, 0.6); F.box(0.008, 0.008, 0.06, -0.26, 0.24, 0.16, OIL);
  F.cyl(0.03, 0.03, 0.05, 7, 0.5, 0.14, 0.1, P0.tapa);
  // la cantine sous les arbres, le linge des soldats, les cocotiers, les réverbères
  for (const x of [-0.7, 0.86]) gasLamp(F, x, 0.66, 0.32);
  clothesLine(F, -0.4, -0.88, 0, 0.4, [P1.nightBlue, P3.lime, P1.nightBlue, P3.lime]);
  for (const [x, z, h] of [[-0.9, -0.9, 0.8], [0.9, -0.9, 0.72], [-0.86, 0.9, 0.62]] as V3[]) palm(F, x, z, h);
  limeWall(F, [-0.92, 0.94], [0.7, 0.94], 0.08, true);
}

/** Comptoir : le magasin de coprah sur pilotis bas, sa grande véranda, la bascule, le long entrepôt de tôle derrière, les porteurs */
function tradepost3(F: Fr, v: number) {
  const seed = 10390 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0xc8b08a);
  sand(F, seed, 7, 0.8, P0.sand);
  // le long entrepôt de tôle derrière : toit arrondi, murs de tôle à nervures, ses portes coulissantes
  const E = F.sub(0.1, 0.012, -0.72);
  E.box(1.5, 0.3, 0.34, 0, 0, 0, P3.iron);
  for (let k = 0; k < 30; k++) E.box(0.006, 0.3, 0.344, -0.72 + k * 0.05, 0, 0, dark(P3.iron, 0.85));
  for (const x of [-0.4, 0.3]) { E.box(0.24, 0.24, 0.01, x, 0, 0.172, P3.paintRust); E.box(0.006, 0.24, 0.014, x, 0, 0.174, BARS); }
  ironRoof(E.sub(0, 0.3, 0), 1.24, 0.21, 0.16, P3.paintRust);
  // le magasin : plancher sur pilotis bas, murs de planches peintes, grande véranda, le haut fronton à l'enseigne
  const G = F.sub(-0.24, 0, -0.06);
  for (const [x, z] of [[-0.34, -0.2], [0, -0.2], [0.34, -0.2], [-0.34, 0.36], [0, 0.36], [0.34, 0.36]]) G.cyl(0.018, 0.02, 0.1, 5, x, 0, z, P0.basalt);
  G.box(0.78, 0.02, 0.66, 0, 0.1, 0.08, P0.post);
  G.box(0.72, 0.3, 0.36, 0, 0.12, -0.06, P3.paintGreen);
  for (let k = 0; k < 8; k++) G.box(0.72, 0.004, 0.364, 0, 0.14 + k * 0.035, -0.06, dark(P3.paintGreen, 0.85));
  for (const x of [-0.24, 0.24]) win(G, x, 0.2, 0.122, P3.lime, 0.08, 0.14);
  G.box(0.12, 0.24, 0.012, 0, 0.12, 0.122, P1.carvedD);
  G.box(0.76, 0.18, 0.03, 0, 0.42, 0.12, P3.lime);
  sign(G, 0, 0.48, 0.138, 0.52, P3.paintGreen);
  ironRoof(G.sub(0, 0.42, -0.08), 0.46, 0.22, 0.14, P3.paintRust);
  veranda(G, 0, 0.12, 0.76, 0.24, 0.22, P3.paintRust, 5, 0.1);
  // sur la véranda : la bascule et ses poids, les sacs de coprah, le marchand à son registre, les porteurs et leurs paniers
  const Q = G.sub(0, 0.12, 0.22);
  Q.box(0.1, 0.02, 0.08, 0.22, 0, 0, P3.iron); Q.cyl(0.006, 0.006, 0.16, 4, 0.22, 0, -0.03, BARS); Q.box(0.1, 0.006, 0.006, 0.22, 0.16, -0.03, BARS);
  Q.box(0.12, 0.05, 0.06, -0.2, 0, -0.02, P0.postD); Q.box(0.06, 0.004, 0.04, -0.2, 0.05, -0.02, P3.lime);
  Q.fig(-0.2, -0.08, cloth(3, 0), 0, true);
  sacks(Q, 0.06, -0.06, 6);
  for (const [x, z, r] of [[0.3, 0.42, PI], [0.46, 0.5, -2.6], [0.12, 0.56, 3.0]] as V3[]) { F.fig(x, z, cloth(3, x * 20), r); F.cyl(0.03, 0.022, 0.04, 6, x + 0.04, 0.16, z + 0.02, P1.mat); }
  // la charrette de coprah, les tonneaux d'huile, les caisses, la pirogue tirée, le palmier, le mât au drapeau
  const C = F.sub(0.66, 0, 0.1, -0.6);
  C.box(0.26, 0.05, 0.16, 0, 0.08, 0, P0.post); for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 9).rotateX(PI / 2), 0, 0.07, s * 0.09, P0.postD);
  sacks(C, 0.0, 0.0, 5); C.rod(0.006, 0.24, 0.24, 0.09, 0.05, P0.post); C.rod(0.006, 0.24, 0.24, 0.09, -0.05, P0.post);
  for (let k = 0; k < 4; k++) barrel(F, 0.72 + (k % 2) * 0.07, -0.34 - Math.floor(k / 2) * 0.07, k % 2 ? P0.postD : P0.post);
  crate(F, 0.56, -0.38, 0.07, 0.2); crate(F, 0.56, -0.38, 0.05, 0.6, P3.paintBlue); crate(F, 0.86, -0.2, 0.06, -0.3);
  canoeRest(F, -0.5, 0.7, 0.1, 0.42);
  flag(F, 0.3, 0.76, 0.9, P0.post);
  for (const [x, z, h] of [[-0.86, 0.3, 0.76], [-0.88, -0.86, 0.7], [0.88, 0.78, 0.64]] as V3[]) palm(F, x, z, h);
  cocos(F, -0.74, 0.44, 7);
  for (const x of [-0.5, 0.04]) gasLamp(F, x, 0.44, 0.3);
}

/** Enclos : la porcherie de chaux aux cases basses, la grange ouverte de tôle bleue, le poulailler sur pilotis, les chèvres */
function pen3(F: Fr, v: number) {
  const seed = 10400 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.2, 0.006, 0.9, 0.1, 0.012, 0.3, 0xa88a66);
  // la grange ouverte au fond : six poteaux, toit de tôle bleue arrondi, le foin et les bourres de coco dessous
  const G = F.sub(-0.2, 0.012, -0.6);
  for (const [a, b] of [[-0.4, -0.2], [0, -0.2], [0.4, -0.2], [-0.4, 0.2], [0, 0.2], [0.4, 0.2]]) carvedPost(G, a, b, 0.34, 0.013, false);
  G.box(0.84, 0.2, 0.03, 0, 0, -0.21, P3.lime);
  ironRoof(G.sub(0, 0.34, 0), 0.72, 0.28, 0.2, P3.paintBlue);
  for (let k = 0; k < 5; k++) G.box(0.14, 0.08, 0.1, -0.3 + (k % 3) * 0.15, (k > 2 ? 0.08 : 0), -0.1 + (k % 2) * 0.03, HAY);
  G.sphere(0.1, 0.28, 0, 0.0, P3.copra, 0.6);
  G.fig(0.1, 0.1, cloth(3, 2), 0.4);
  // la porcherie : quatre cases aux murets de chaux, leurs auges, les cochons et les porcelets, l'appentis de tôle
  const P = F.sub(0.2, 0.012, 0.36);
  for (let k = 0; k < 5; k++) P.box(0.03, 0.1, 0.5, -0.4 + k * 0.2, 0, 0, P3.lime);
  P.box(0.83, 0.1, 0.03, 0, 0, 0.25, P3.lime); P.box(0.83, 0.18, 0.03, 0, 0, -0.25, P3.lime);
  for (let k = 0; k < 4; k++) {
    const x = -0.3 + k * 0.2;
    P.box(0.1, 0.03, 0.04, x, 0, 0.2, P0.postD);
    pig(P, x - 0.03, 0.02 + (k % 2) * 0.06, k * 1.3);
    if (k % 2) pig(P, x + 0.05, -0.1, 2.2 + k, 0xd89a88);
  }
  awning(P, 0, 0.26, -0.26, 0.86, 0.16, P3.paintRust, 0.3, false);
  // le poulailler sur pilotis, son échelle, les poules ; les chèvres à la corde
  const H = F.sub(-0.66, 0.012, 0.2);
  for (const [a, b] of [[-0.08, -0.06], [0.08, -0.06], [-0.08, 0.06], [0.08, 0.06]]) H.cyl(0.008, 0.01, 0.16, 4, a, 0, b, P0.postD);
  H.box(0.22, 0.12, 0.16, 0, 0.16, 0, P0.post);
  ironRoof(H.sub(0, 0.28, 0), 0.08, 0.12, 0.08, P3.paintRust);
  H.add(new THREE.BoxGeometry(0.03, 0.2, 0.01).translate(0, 0.1, 0), 0.02, 0, 0.12, P0.postD, 0, false, 0, 0.5);
  for (let k = 0; k < 5; k++) hen(F, -0.6 + (k % 3) * 0.1, 0.44 + Math.floor(k / 3) * 0.08, k * 1.4, k % 2 ? 0xe8e0d0 : 0xa8643a);
  for (const [x, z, r] of [[-0.6, -0.1, 0.4], [-0.5, -0.24, 2.2]] as V3[]) goat(F, x, z, r, x < -0.55 ? 0xe8e0d0 : 0x6a5040);
  F.cyl(0.01, 0.012, 0.12, 4, -0.72, 0, -0.2, P0.postD);
  // la clôture de piquets de chaux et de fil, la porte, le fermier et son seau, la fermière aux poules, les arbres à pain
  for (let k = 0; k < 9; k++) { const x = -0.92 + k * 0.23; if (Math.abs(x - 0.0) < 0.1) continue; F.box(0.03, 0.14, 0.03, x, 0, 0.92, P3.lime); }
  for (const y of [0.06, 0.11]) F.box(1.84, 0.004, 0.004, 0, y, 0.92, P3.iron);
  F.fig(0.0, 0.76, cloth(3, 3), PI); F.cyl(0.016, 0.012, 0.03, 6, 0.05, 0.08, 0.76, P3.iron);
  F.fig(-0.46, 0.6, cloth(3, 1), 0.8);
  breadfruit(F, 0.78, -0.4, 0.46, seed); breadfruit(F, 0.86, 0.74, 0.4, seed + 1);
  palm(F, -0.88, -0.86, 0.74); palm(F, 0.6, -0.88, 0.68);
  waterTank(F, 0.82, 0.16, P3.paintGreen, 0.9);
  dog(F, 0.4, 0.8, 0.6, 0xc8a070);
}

/** Mine : le chevalement de bois lié au-dessus du puits, la salle des machines de chaux et sa cheminée, le terril de basalte, les rails */
function mine3(F: Fr, v: number) {
  const seed = 10410 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x9a8a70);
  sand(F, seed, 7, 0.8, 0x8a7a64);
  // le chevalement : quatre montants de cocotier liés, deux jambes de force, la molette, le cuffat au-dessus du puits
  const H = F.sub(-0.3, 0.012, -0.1);
  H.box(0.36, 0.04, 0.36, 0, 0, 0, P0.basalt); H.box(0.2, 0.01, 0.2, 0, 0.04, 0, 0x1a1816);
  for (const [a, b] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) pole(H, [a, 0.04, b], [a * 0.4, 1.0, b * 0.4], 0.016, COCO_TRUNK, 5);
  for (const y of [0.3, 0.6, 0.85]) { const k = 1 - (y / 1.0) * 0.6; for (const [x, z, r] of [[0, 0.12 * k, 0], [0, -0.12 * k, 0], [0.12 * k, 0, PI / 2], [-0.12 * k, 0, PI / 2]] as V3[]) H.box(0.24 * k + 0.02, 0.012, 0.012, x, y, z, P0.sennit, r); }
  pole(H, [0.5, 0.04, 0], [0.05, 0.95, 0], 0.014, COCO_TRUNK, 5);
  H.add(new THREE.TorusGeometry(0.1, 0.012, 4, 12), 0, 1.0, 0, P2.lashBlack);
  for (let k = 0; k < 4; k++) H.box(0.006, 0.2, 0.006, 0, 1.0, 0, P2.lashBlack, 0, false, (k * PI) / 4);
  H.box(0.004, 0.6, 0.004, 0.0, 0.4, 0.06, BARS);
  H.box(0.08, 0.08, 0.08, 0, 0.32, 0.06, P3.iron);
  // la salle des machines : chaux, toit de tôle arrondi, sa cheminée de corail qui fume, le câble jusqu'à la molette
  const T = limeBlock(F, 0.46, -0.52, 0.6, 0.4, 0.34, { shutter: P3.paintGreen, wins: [-0.18, 0.18], door: 0, side: 1 });
  ironRoof(T, 0.36, 0.25, 0.2, P3.paintRust);
  F.box(0.08, 0.9, 0.08, 0.76, 0.05, -0.7, P1.coralD); F.box(0.1, 0.03, 0.1, 0.76, 0.95, -0.7, P0.basaltL); F.smoke(0.76, 0.98, -0.7, 2);
  pole(F, [0.3, 0.32, -0.4], [-0.25, 1.0, -0.1], 0.004, BARS);
  // les rails jusqu'au terril, les wagonnets, le terril de basalte noir, le tas de minerai, les mineurs et leurs lampes
  rails(F, -0.1, 0.9, 0.36);
  wagon(F, 0.2, 0.36, P0.basalt); wagon(F, 0.6, 0.36, 0xb8a888);
  for (let k = 0; k < 6; k++) F.add(new THREE.DodecahedronGeometry(0.12 + hash2(k, 1, seed) * 0.06, 0).scale(1.3, 0.6, 1.1), -0.66 + (k % 3) * 0.14, 0.03 + Math.floor(k / 3) * 0.08, 0.6 + (k % 2) * 0.1, k % 2 ? P0.basalt : dark(P0.basalt, 0.8), k);
  F.add(new THREE.ConeGeometry(0.18, 0.18, 7), 0.6, 0, 0.7, 0xb8a888);
  for (const [x, z, r] of [[-0.06, 0.16, 0.6], [0.4, 0.2, -2.2], [-0.5, 0.26, 1.4]] as V3[]) { F.fig(x, z, cloth(3, 4), r); F.box(0.016, 0.02, 0.016, x + 0.02, 0.2, z + 0.02, LAMP, 0, true); }
  // les outils, les étais en tas, la cloche de la descente, les cocotiers
  for (let k = 0; k < 5; k++) F.box(0.36, 0.022, 0.022, -0.66, 0.012 + k * 0.022, -0.5 + (k % 2) * 0.03, COCO_TRUNK);
  for (const x of [-0.82, -0.78, -0.74]) F.add(new THREE.BoxGeometry(0.008, 0.18, 0.008).rotateZ(0.2), x, 0.08, -0.22, P0.postD);
  carvedPost(F, 0.0, -0.42, 0.34, 0.012, false); F.add(new THREE.CylinderGeometry(0.014, 0.026, 0.04, 7), 0.04, 0.3, -0.42, OIL);
  for (const [x, z, h] of [[-0.88, -0.86, 0.7], [0.88, 0.86, 0.64]] as V3[]) palm(F, x, z, h);
  gasLamp(F, 0.16, 0.0, 0.32);
}

/** Four à chaux : deux fours ronds de corail qui fument, le séchoir de tôle aux blocs de chaux, les tas de corail, les brouettes */
function brickworks3(F: Fr, v: number) {
  const seed = 10420 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0xc8bca4);
  sand(F, seed, 7, 0.8, 0xe0d8c8);
  // les deux fours : troncs de cône de pierres de corail en assises, la gueule, la rampe de chargement, la fumée blanche
  for (const [x, z, h] of [[-0.46, -0.46, 0.56], [0.02, -0.56, 0.46]] as V3[]) {
    const G = F.sub(x, 0.012, z);
    G.cyl(0.2, 0.28, h, 9, 0, 0, 0, P1.coralD);
    for (let k = 1; k < 5; k++) G.cyl(0.28 - (k / 5) * 0.08 + 0.004, 0.28 - (k / 5) * 0.08 + 0.004, 0.012, 9, 0, (k / 5) * h, 0, dark(P1.coralD, 0.86));
    G.cyl(0.2, 0.2, 0.02, 9, 0, h, 0, P0.basalt);
    G.box(0.1, 0.12, 0.02, 0, 0, 0.27, 0x2a1a14); G.box(0.08, 0.04, 0.02, 0, 0.02, 0.272, P0.fire, 0, true);
    G.box(0.14, 0.01, 0.4, 0.22, 0, 0.1, P0.post, -0.8, false, 0);
    G.smoke(0, h + 0.03, 0, 1);
  }
  // le séchoir : toit de tôle sur huit poteaux, les rangs de blocs de chaux qui sèchent, l'ouvrier qui les retourne
  const S = F.sub(0.5, 0.012, 0.04);
  for (const [a, b] of [[-0.32, -0.16], [0, -0.16], [0.32, -0.16], [-0.32, 0.16], [0, 0.16], [0.32, 0.16]]) carvedPost(S, a, b, 0.28, 0.011, false);
  ironRoof(S.sub(0, 0.28, 0), 0.6, 0.24, 0.16, P3.paintRust);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) S.box(0.05, 0.035, 0.05, -0.28 + k * 0.08, r * 0.036, -0.08 + (r % 2) * 0.03, r % 2 ? P3.lime : P3.limeD);
  S.fig(0.0, 0.1, cloth(3, 1), PI);
  // les tas de corail cassé, la brouette, le tamis, les sacs de chaux, la charrette, les porteurs
  for (let k = 0; k < 5; k++) F.add(new THREE.DodecahedronGeometry(0.1 + hash2(k, 2, seed) * 0.05, 0).scale(1.3, 0.55, 1.1), -0.7 + (k % 3) * 0.12, 0.012, 0.36 + Math.floor(k / 3) * 0.14, k % 2 ? P1.coral : 0xe8e0d4, k);
  const W = F.sub(-0.2, 0, 0.3, 0.6);
  W.box(0.12, 0.04, 0.08, 0, 0.05, 0, P3.iron); W.add(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 8).rotateX(PI / 2), 0.07, 0.025, 0, BARS);
  W.rod(0.005, 0.14, -0.1, 0.06, 0.03, P0.post); W.rod(0.005, 0.14, -0.1, 0.06, -0.03, P0.post); W.sphere(0.035, 0, 0.09, 0, P1.coral, 0.6);
  sacks(F, 0.62, 0.5, 6, 0.2);
  for (const [x, z, r] of [[-0.3, 0.2, 0.6], [0.3, 0.46, -2.4], [-0.6, 0.0, 1.8]] as V3[]) F.fig(x, z, cloth(3, x * 10), r);
  F.cyl(0.08, 0.08, 0.012, 10, -0.06, 0.06, 0.62, 0xc8a878); for (const s of [-1, 1]) F.box(0.006, 0.06, 0.006, -0.06 + s * 0.07, 0, 0.62, P0.postD);
  limeWall(F, [-0.92, 0.94], [0.92, 0.94], 0.08);
  for (const [x, z, h] of [[0.88, -0.86, 0.72], [-0.88, 0.7, 0.62]] as V3[]) palm(F, x, z, h);
  gasLamp(F, 0.84, 0.66, 0.32);
}

/** Bains de mer : le pavillon de chaux à toit de tôle et ses cabines peintes, le bassin de corail, le plongeoir, les baigneurs */
function baths3(F: Fr, v: number) {
  const seed = 10430 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, P0.sand);
  // le bassin : margelle de corail, eau, échelles, le plongeoir de bois, les baigneurs
  F.box(1.2, 0.05, 0.8, 0.18, 0.012, 0.36, P1.coral);
  F.box(1.1, 0.006, 0.7, 0.18, 0.058, 0.36, WATER);
  for (let k = 0; k < 4; k++) F.box(1.1, 0.002, 0.004, 0.18, 0.064, 0.08 + k * 0.17, 0xf4f0e8);
  F.box(0.08, 0.06, 0.3, 0.76, 0.06, 0.36, P0.post); for (const s of [-1, 1]) F.box(0.01, 0.12, 0.01, 0.76 + s * 0.03, 0.06, 0.24, P0.postD);
  for (const [x, z] of [[-0.1, 0.3], [0.3, 0.5], [0.5, 0.2]]) { F.fig(x, z, SKIN, hash2(Math.round(x * 10), 1, seed) * 6, false, 'idle', -0.06); }
  F.fig(0.76, 0.24, SKIN, -PI / 2, false, 'idle', 0.12);
  // le pavillon : corps de chaux, haute véranda, grand toit de tôle arrondi, la frise, le drapeau
  const T = limeBlock(F, 0.0, -0.66, 0.9, 0.36, 0.34, { shutter: P3.paintBlue, wins: [-0.3, -0.15, 0.15, 0.3], door: 0, side: 1 });
  ironRoof(T, 0.62, 0.24, 0.2, P3.paintBlue);
  veranda(F, 0.0, -0.48, 0.9, 0.14, 0.24, P3.paintBlue, 5);
  flag(F, 0.56, -0.56, 0.9);
  // les cabines de bain peintes en rang, leurs petits toits de tôle, les serviettes qui sèchent
  const cols = [P3.paintBlue, P2.lashRed, P3.paintGreen, 0xe0b04a, P3.paintBlue];
  for (let k = 0; k < 5; k++) { const z = -0.3 + k * 0.17, G = F.sub(-0.74, 0.012, z); G.box(0.14, 0.2, 0.14, 0, 0, 0, cols[k]); for (let j = 0; j < 3; j++) G.box(0.004, 0.2, 0.144, -0.04 + j * 0.04, 0, 0, P3.lime); G.box(0.08, 0.16, 0.006, 0.07, 0.0, 0, dark(cols[k], 0.7), PI / 2); ironRoof(G.sub(0, 0.2, 0), 0.04, 0.09, 0.06, P3.lime); }
  clothesLine(F, -0.5, 0.88, 0, 0.5, [0xf4f0e8, 0xd8484a, 0xe0b04a, 0x3e6aa8]);
  // la plage : les parasols de palmes, les chaises longues, les planches de surf, les enfants, le marchand de glace
  for (const [x, z] of [[-0.4, 0.86], [0.3, 0.9]]) { F.cyl(0.006, 0.006, 0.24, 4, x, 0, z, P0.postD); fareRoof(F, x, 0.22, z, 0, 0.13, 0.08, { segs: 3, fringe: false, ridge: false }); F.box(0.16, 0.012, 0.06, x + 0.12, 0.03, z, 0xf4f0e8, 0.3); }
  surfboards(F, 0.86, -0.3, -PI / 2, 3);
  kid(F, -0.2, 0.86, cloth(3, 2), 0.4, 'run'); kid(F, 0.0, 0.9, cloth(3, 4), -0.6, 'cheer');
  stall(F, 0.74, 0.86, -0.8, 0xf4f0e8, P2.lashRed, cloth(3, 1));
  for (const [x, z, h] of [[-0.88, -0.86, 0.8], [0.88, -0.86, 0.72], [-0.9, 0.62, 0.66]] as V3[]) palm(F, x, z, h);
  for (const x of [-0.5, 0.5]) gasLamp(F, x, -0.24, 0.3);
}

/** Cimetière : tombes de chaux sous leurs petits toits de tôle, tertres de galets blancs, frangipaniers, l'enclos et sa porte */
function cemetery3(F: Fr, v: number) {
  const seed = 10440 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // l'enclos de chaux, la porte entre deux piliers et sa frise, l'allée de corail
  limeWall(F, [-0.9, 0.9], [-0.16, 0.9], 0.12); limeWall(F, [0.16, 0.9], [0.9, 0.9], 0.12);
  limeWall(F, [-0.9, 0.9], [-0.9, -0.9], 0.12, false); limeWall(F, [0.9, 0.9], [0.9, -0.9], 0.12, false); limeWall(F, [-0.9, -0.9], [0.9, -0.9], 0.12, false);
  F.box(0.4, 0.06, 0.06, 0, 0.22, 0.9, P3.lime); tapa(F, 0, 0.23, 0.932, 0.38, 0.03);
  for (const s of [-1, 1]) F.box(0.08, 0.28, 0.08, s * 0.18, 0, 0.9, P3.lime);
  F.box(0.24, 0.006, 1.6, 0, 0.012, 0.06, P1.coralD);
  // les tombes de la famille : dalle de chaux, tertre de galets blancs, les plus grandes sous un petit toit de tôle sur poteaux
  let roofs = 0;
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), x = s * (0.32 + (row % 2) * 0.24), z = -0.64 + (row % 3) * 0.44 + (row > 2 ? 0.2 : 0), G = F.sub(x, 0.012, z);
    if (row > 4) continue;
    G.box(0.18, 0.05, 0.28, 0, 0, 0, P3.lime);
    G.box(0.16, 0.03, 0.26, 0, 0.05, 0, 0xf4f0e8);
    for (let k = 0; k < 2; k++) G.sphere(0.03, 0, 0.07, -0.05 + k * 0.1, 0xf8f6f0, 0.45);
    G.box(0.1, 0.12, 0.02, 0, 0.05, -0.13, P3.lime);
    if (roofs < 3 && hash2(i, 1, seed) > 0.4 && ++roofs) { for (const [a, b] of [[-0.09, -0.15], [0.09, -0.15], [-0.09, 0.15], [0.09, 0.15]]) G.box(0.01, 0.18, 0.01, a, 0.05, b, P1.carved); ironRoof(G.sub(0, 0.23, 0), 0.16, 0.13, 0.08, [P3.paintRust, P3.paintGreen, P3.paintBlue][i % 3]); }
    for (let k = 0; k < 2; k++) G.sphere(0.012, -0.03 + k * 0.06, 0.1, 0.1, [0xd8484a, 0xf4d88a][k]);
  }
  // les frangipaniers, les tī, la famille qui fleurit une tombe, la veilleuse, le banc
  for (const [x, z] of [[-0.68, -0.2], [0.66, 0.1], [0.64, -0.7]]) plumeria(F, x, z, 0.4, x * 10);
  F.fig(-0.12, 0.3, cloth(3, 1), -PI / 2); F.fig(-0.12, 0.42, cloth(3, 2), -PI / 2); kid(F, -0.06, 0.52, cloth(3, 3), -1.2, 'idle');
  seat(F, 0.7, 0.62, -PI / 2, P3.paintGreen, 0.2); F.fig(0.72, 0.62, cloth(3, 4), -PI / 2, true);
  for (const x of [-0.12, 0.12]) gasLamp(F, x, 0.7, 0.26);
  palm(F, 0.8, 0.8, 0.6); palm(F, -0.8, -0.8, 0.7);
}

/** Théâtre : la salle de chaux au grand toit de tôle arrondi, sa façade à galerie de fer ouvragé, la marquise, l'affiche, la foule */
function theater3(F: Fr, v: number) {
  const seed = 10450 + v, roof = P3.paintGreen;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.4, 0.006, 0.6, 0, 0.012, 0.58, P1.coralD);
  // la salle : long corps de chaux, grand toit arrondi de tôle, les fenêtres hautes, la cage de scène plus haute derrière
  const T = limeBlock(F, 0, -0.34, 0.9, 0.9, 0.46, { shutter: roof, side: 4, frieze: true });
  ironRoof(T, 0.5, 0.5, 0.32, roof);
  const S = limeBlock(F, 0, -0.82, 0.7, 0.18, 0.7, { shutter: roof, frieze: false });
  ironRoof(S, 0.4, 0.12, 0.12, P3.paintRust);
  // la façade : deux étages de galerie sur colonnettes de fer et lambrequins, la marquise, l'enseigne en demi-lune, les lampes
  const G = F.sub(0, 0.05, 0.11);
  G.box(0.96, 0.6, 0.04, 0, 0, 0, P3.lime);
  for (const x of [-0.3, 0, 0.3]) { G.box(0.14, 0.22, 0.012, x, 0.02, 0.022, P1.carvedD); G.add(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 10, 1, false, -PI / 2, PI).rotateX(PI / 2), x, 0.24, 0.022, P3.win, 0, true); }
  for (const x of [-0.36, -0.12, 0.12, 0.36]) win(G, x, 0.36, 0.022, roof, 0.07, 0.14);
  for (let f = 0; f < 2; f++) {
    G.box(1.0, 0.014, 0.16, 0, 0.3 * f + 0.28, 0.1, P0.post);
    for (let k = 0; k < 7; k++) G.cyl(0.006, 0.006, 0.28, 4, -0.45 + k * 0.15, 0.3 * f, 0.17, P2.lashBlack);
    for (let k = 0; k < 16; k++) G.box(0.004, 0.06, 0.004, -0.45 + k * 0.06, 0.3 * f + 0.29, 0.175, P2.lashBlack);
    G.box(1.0, 0.006, 0.006, 0, 0.3 * f + 0.35, 0.175, P2.lashBlack);
    for (let k = 0; k < 14; k++) G.add(new THREE.ConeGeometry(0.018, 0.03, 3).rotateX(PI), -0.46 + k * 0.071, 0.3 * f + 0.26, 0.178, P3.lime);
  }
  awning(G, 0, 0.62, 0.02, 1.02, 0.18, P3.paintRust, 0.2, true);
  G.add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12, 1, false, -PI / 2, PI).rotateX(PI / 2), 0, 0.62, 0.0, P3.lime);
  G.add(new THREE.CylinderGeometry(0.13, 0.13, 0.024, 12, 1, false, -PI / 2, PI).rotateX(PI / 2), 0, 0.62, 0.002, P1.nightBlue);
  for (let k = 0; k < 5; k++) G.box(0.03, 0.03, 0.006, -0.08 + k * 0.04, 0.66, 0.014, k % 2 ? P0.tapa : OIL);
  for (let k = 0; k < 9; k++) G.sphere(0.01, -0.44 + k * 0.11, 0.57, 0.18, LAMP, 1, true);
  // l'affiche sur sa colonne, le kiosque aux billets, la foule qui entre, les voitures à cheval, les réverbères
  F.cyl(0.05, 0.05, 0.3, 8, -0.66, 0, 0.62, P3.lime); F.cyl(0.052, 0.052, 0.14, 8, -0.66, 0.12, 0.62, P0.tapa); F.add(new THREE.ConeGeometry(0.06, 0.06, 8), -0.66, 0.33, 0.62, roof);
  F.box(0.14, 0.2, 0.14, 0.66, 0.012, 0.52, P3.lime); F.box(0.08, 0.06, 0.004, 0.66, 0.1, 0.592, P3.win, 0, true); ironRoof(F.sub(0.66, 0.21, 0.52), 0.02, 0.1, 0.08, P3.paintRust);
  for (let k = 0; k < 9; k++) F.fig(-0.36 + (k % 5) * 0.18 + (k > 4 ? 0.08 : 0), 0.42 + Math.floor(k / 5) * 0.16, cloth(3, k), PI + (hash2(k, 1, seed) - 0.5));
  horse(F, 0.4, 0.86, PI, 0x3a2a22); F.box(0.16, 0.1, 0.12, 0.2, 0.06, 0.86, P2.lashBlack); for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 9).rotateX(PI / 2), 0.2, 0.05, 0.86 + s * 0.07, P0.postD, PI / 2);
  for (const x of [-0.8, 0.8]) gasLamp(F, x, 0.4, 0.34);
  for (const [x, z, h] of [[-0.88, -0.86, 0.8], [0.88, -0.86, 0.76], [-0.88, 0.0, 0.64], [0.88, 0.0, 0.66]] as V3[]) palm(F, x, z, h);
  flowerBed(F, -0.5, 0.86, 0.36, 0.08, seed, P3.limeD);
}

/** Conseil : le fale fono de chaux, salle ovale à colonnade sur son socle de corail, grand toit de tôle arrondi, les mâts */
function senate3(F: Fr, v: number) {
  const seed = 10460 + v, roof = P3.paintRust;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // le socle de corail à trois gradins, l'escalier de face
  for (let k = 0; k < 3; k++) shell(F, 0, 0.012 + k * 0.04, -0.2, 0.7, [[0.62 - k * 0.05, 0], [0.62 - k * 0.05, 0.04]], k % 2 ? P1.coral : P3.limeD, { segs: 6, cap: 'top' });
  for (let k = 0; k < 4; k++) F.box(0.36, 0.03 * (k + 1), 0.05, 0, 0.012, 0.48 - k * 0.04, k % 2 ? P1.coral : P3.limeD);
  // la salle ovale : un mur bas de chaux, la colonnade de piliers chaulés, les grandes portes-fenêtres, le toit arrondi
  const G = F.sub(0, 0.132, -0.2);
  shell(G, 0, 0, 0, 0.6, [[0.42, 0], [0.42, 0.3]], P3.lime, { segs: 6 });
  for (const [a, b] of stadium(0.6, 0.425, 6)) G.box(0.07, 0.2, 0.01, a, 0.04, b, P3.win, Math.atan2(a - Math.max(-0.3, Math.min(0.3, a)), b), true);
  for (const [a, b] of stadium(0.6, 0.53, 5)) { G.cyl(0.022, 0.026, 0.34, 6, a, 0, b, P3.lime); G.box(0.06, 0.02, 0.06, a, 0.34, b, P3.limeD); }
  shell(G, 0, 0.36, 0, 0.6, [[0.56, 0], [0.56, 0.04]], P3.limeD, { segs: 5 });
  tapa(G, 0, 0.365, 0.565, 0.6, 0.03);
  ironRoof(G.sub(0, 0.4, 0), 0.6, 0.62, 0.36, roof);
  G.cyl(0.004, 0.006, 0.12, 4, 0, 0.76, 0, P2.lashBlack); G.sphere(0.016, 0, 0.88, 0, OIL);
  // dedans, à l'ombre : les chefs assis en cercle et le bol à kava
  kavaBowl(G, 0, 0, 5, 3);
  // les mâts et leurs drapeaux, les poteaux sculptés des anciens de part et d'autre de l'escalier, les élus qui montent
  for (const x of [-0.6, 0.6]) flag(F, x, 0.56, 1.0);
  for (const s of [-1, 1]) carvedPost(F, s * 0.24, 0.6, 0.46, 0.02);
  for (const [x, z, r] of [[-0.06, 0.62, PI], [0.08, 0.7, 2.8], [0.3, 0.8, -2.6], [-0.36, 0.82, 2.4]] as V3[]) F.fig(x, z, x > 0.2 ? P3.lime : cloth(3, x * 30), r);
  // la place devant, ses massifs, les bancs, les réverbères, les cocotiers et les arbres à pain
  F.box(0.6, 0.006, 0.4, 0, 0.012, 0.78, P1.coralD);
  flowerBed(F, -0.56, 0.84, 0.3, 0.1, seed, P3.limeD); flowerBed(F, 0.56, 0.84, 0.3, 0.1, seed + 1, P3.limeD);
  for (const x of [-0.84, 0.84]) gasLamp(F, x, 0.6, 0.34);
  for (const [x, z, h] of [[-0.86, -0.86, 0.82], [0.86, -0.86, 0.78], [-0.9, 0.0, 0.66]] as V3[]) palm(F, x, z, h);
  breadfruit(F, 0.84, -0.06, 0.46, seed);
}

/** Ambassade : la villa consulaire à deux étages et véranda tout autour, toit de tôle arrondi, les drapeaux, la grille, la voiture à cheval */
function embassy3(F: Fr, v: number) {
  const seed = 10470 + v, roof = P3.paintBlue;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  paepae(F, 0, -0.3, 1.1, 0.8, 0.06, seed, P1.coral, false);
  // la villa : deux étages de chaux, véranda tout autour au rez-de-chaussée, balcon tout autour à l'étage
  const G = F.sub(0, 0.06, -0.3);
  G.box(0.76, 0.56, 0.5, 0, 0, 0, P3.lime);
  G.box(0.78, 0.02, 0.52, 0, 0.28, 0, P3.limeD);
  for (let f = 0; f < 2; f++) for (const x of [-0.24, 0.24, ...(f ? [0] : [])]) win(G, x, 0.06 + f * 0.28, 0.252, roof, 0.07, 0.16);
  for (let f = 0; f < 2; f++) for (const s of [-1, 1]) win(G.sub(0, 0, 0, s * PI / 2), 0, 0.06 + f * 0.28, 0.382, roof, 0.07, 0.16);
  G.box(0.12, 0.22, 0.012, 0, 0, 0.253, P1.carvedD);
  for (let f = 0; f < 2; f++) {
    const y = f * 0.28;
    G.box(0.98, 0.016, 0.72, 0, y + (f ? 0.27 : 0), 0, P0.post);
    for (const [a, b] of [[-0.47, -0.34], [0.47, -0.34], [-0.47, 0.34], [-0.16, 0.34], [0.16, 0.34], [0.47, 0.34], [-0.47, 0], [0.47, 0]]) lightPost(G.sub(0, y + 0.016 + (f ? 0.27 : 0), 0), a, b, f ? 0.2 : 0.26, 0.008);
    for (const [x, z, len, r] of [[0, 0.35, 0.96, 0], [-0.48, 0, 0.7, PI / 2], [0.48, 0, 0.7, PI / 2]] as number[][]) { G.box(len, 0.006, 0.006, x, y + (f ? 0.27 : 0) + 0.08, z, P3.lime, r); for (let k = 0; k < Math.round(len / 0.06); k++) { const t = -len / 2 + 0.03 + k * 0.06; if (!r && Math.abs(t) < 0.07 && !f) continue; G.box(0.004, 0.07, 0.004, x + (r ? 0 : t), y + (f ? 0.27 : 0) + 0.016, z + (r ? t : 0), P3.lime); } }
  }
  awning(G, 0, 0.29, 0.25, 1.0, 0.12, roof, 0.3, true);
  ironRoof(G.sub(0, 0.56, 0), 0.4, 0.42, 0.24, roof);
  chimney(G, 0.24, 0.62, -0.1, 0.1, 0);
  // les drapeaux des nations sur leurs mâts au jardin, l'écusson au-dessus de la porte
  for (const x of [-0.5, 0.5]) flag(F, x, 0.36, 0.9);
  G.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10).rotateX(PI / 2), 0, 0.5, 0.255, OIL);
  // la grille de fer et ses piliers de chaux, les réverbères, l'allée, les massifs, la voiture à cheval qui arrive, les visiteurs
  for (let i = 0; i < 13; i++) { const x = -0.92 + i * 0.153; if (Math.abs(x) < 0.16) continue; F.box(i % 3 === 0 ? 0.05 : 0.01, i % 3 === 0 ? 0.16 : 0.12, i % 3 === 0 ? 0.05 : 0.01, x, 0, 0.92, i % 3 === 0 ? P3.lime : P2.lashBlack); }
  for (const s of [-1, 1]) { F.box(0.8, 0.008, 0.008, s * 0.56, 0.1, 0.92, P2.lashBlack); F.box(0.08, 0.24, 0.08, s * 0.18, 0, 0.92, P3.lime); gasLamp(F, s * 0.18, 0.92, 0.34); }
  F.box(0.24, 0.004, 0.5, 0, 0.012, 0.66, P1.coralD);
  flowerBed(F, -0.5, 0.66, 0.36, 0.12, seed, P3.limeD);
  horse(F, 0.56, 0.2, PI / 2 + 0.2, 0xd8c8b0);
  const C = F.sub(0.56, 0, 0.0, PI / 2 + 0.2);
  C.box(0.18, 0.1, 0.14, -0.14, 0.07, 0, P1.nightBlue); C.box(0.12, 0.08, 0.14, -0.14, 0.17, 0.0, P2.lashBlack);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 9).rotateX(PI / 2), -0.14, 0.06, s * 0.08, P0.postD);
  for (const [x, z, r] of [[0.1, 0.6, PI], [-0.06, 0.66, 2.8], [0.06, 0.3, 0]] as V3[]) F.fig(x, z, x < 0 ? P1.nightBlue : cloth(3, x * 30), r);
  for (const [x, z, h] of [[-0.88, -0.86, 0.82], [0.88, -0.86, 0.78], [-0.86, 0.2, 0.66]] as V3[]) palm(F, x, z, h);
  bush(F, 0.8, 0.5, 1.1, 0xf4f0e8);
}

/** Fontaine : bassin rond de corail, pilier de basalte au poteau sculpté, l'eau qui tombe des bambous, les porteuses de calebasses */
function fountain3(F: Fr, v: number) {
  const seed = 10480 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.cyl(0.42, 0.44, 0.008, 12, 0, 0.012, 0, P1.coralD);
  F.cyl(0.3, 0.32, 0.1, 12, 0, 0.012, 0, P3.lime);
  F.cyl(0.32, 0.32, 0.016, 12, 0, 0.11, 0, P3.limeD);
  F.cyl(0.27, 0.27, 0.004, 12, 0, 0.1, 0, WATER);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; F.box(0.06, 0.03, 0.004, Math.sin(a) * 0.314, 0.04, Math.cos(a) * 0.314, k % 2 ? P0.tapaBrown : P0.tapaBlack, a); }
  F.cyl(0.07, 0.08, 0.28, 6, 0, 0.1, 0, P0.basalt);
  for (let k = 0; k < 3; k++) F.cyl(0.082, 0.082, 0.012, 6, 0, 0.14 + k * 0.08, 0, P0.basaltL);
  carvedPost(F.sub(0, 0.38, 0), 0, 0, 0.22, 0.03);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2 + PI / 4, x = Math.cos(a), z = Math.sin(a);
    F.add(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 5).rotateZ(PI / 2).rotateY(-a), x * 0.12, 0.32, z * 0.12, P0.bamboo);
    F.add(new THREE.CylinderGeometry(0.006, 0.012, 0.2, 4), x * 0.19, 0.2, z * 0.19, 0xcfe4ec, 0, true);
    F.add(new THREE.CircleGeometry(0.03, 6).rotateX(-PI / 2), x * 0.19, 0.106, z * 0.19, 0xf4f8f8);
  }
  // les nénuphars, les porteuses de calebasses, l'enfant qui joue dans l'eau, les bancs, le frangipanier
  for (let k = 0; k < 5; k++) F.add(new THREE.CircleGeometry(0.022, 6).rotateX(-PI / 2), Math.cos(k * 1.3) * 0.2, 0.105, Math.sin(k * 1.3) * 0.2, 0x5a9a4a);
  F.fig(0.36, 0.2, cloth(3, 1), -2.4); gourds(F, 0.4, 0.3, 2, seed);
  F.fig(-0.3, 0.32, cloth(3, 2), -0.8); kid(F, 0.0, 0.38, cloth(3, 4), PI, 'cheer');
  seat(F, -0.38, -0.3, PI / 4 + PI, P3.paintGreen, 0.18); F.fig(-0.4, -0.32, cloth(3, 3), PI / 4 + PI, true);
  plumeria(F, 0.38, -0.36, 0.4, seed);
  gasLamp(F, -0.42, 0.42, 0.3);
  bush(F, 0.44, 0.0, 0.8);
  hen(F, 0.2, -0.42, 2);
}

/** Plateforme des chefs, gardée à travers les âges : celle de l'Antiquité (vague 6), et ce que chaque âge y ajoute */
function acropolis(F: Fr, age: number, o: ModelOpts) {
  drawV6(F, 'acropolis', 1, o, 3);
  const L = age >= 5 ? (G: Fr, x: number, z: number) => shellLamp(G, x, z, 0.34) : age >= 4 ? (G: Fr, x: number, z: number) => modernLamp(G, x, z, 0.4) : (G: Fr, x: number, z: number) => gasLamp(G, x, z, 0.38);
  for (const s of [-1, 1]) for (const z of [0.6, 1.2]) L(F, s * 1.36, z);
  for (const x of [-1.2, 1.2]) flag(F, x, -1.3, 1.2, age >= 4 ? P4.steel : P3.lime);
  if (age >= 3) { for (const [x, z, r] of [[-0.8, 1.36, 0.4], [0.7, 1.3, -0.4], [1.0, 1.4, 2.8]] as V3[]) F.fig(x, z, cloth(age, x * 20), r); }
  if (age === 4) { seat(F, -1.0, 1.36, PI, P4.glulam, 0.26); seat(F, 1.0, 1.36, PI, P4.glulam, 0.26); bike(F, 1.3, 0.2, cloth(4, 2), 1.4); }
  if (age === 5) { for (const s of [-1, 1]) { F.add(new THREE.TorusGeometry(0.16, 0.008, 3, 16).rotateX(PI / 2), s * 1.2, 0.02, 1.2, P5.neon, 0, 'neon'); coralGarden(F, s * 1.2, 1.2, 0.12, 9 + s, 7); } solarSail(F, -1.32, 0, -0.9, 0.7, 0.6); }
}

/** Trilithe de la victoire, gardé au Moderne et au Futuriste : celui de l'Industriel (vague 6), et l'éclairage de l'âge */
function triumph(F: Fr, age: number, o: ModelOpts) {
  drawV6(F, 'triumph', 3, o, 2);
  if (age === 4) { for (const s of [-1, 1]) modernLamp(F, s * 0.86, 0.86, 0.4); car(F, 0.8, -0.86, 0, P3.paintBlue); }
  else { for (const s of [-1, 1]) shellLamp(F, s * 0.86, 0.86, 0.34); F.add(new THREE.TorusGeometry(0.12, 0.006, 3, 12).rotateX(PI / 2), -0.7, 0.02, -0.8, P5.neon, 0, 'neon'); solarSail(F, 0.86, 0, -0.86, 0.6, -0.5); }
}


// ---------- Le Moderne et le Futuriste ----------

/** La gare centrale de l'Industriel (vague 7), que le Moderne garde comme un monument, ses quais éclairés à la mode de l'âge */
function terminal(F: Fr, age: number, o: ModelOpts) {
  drawV7(F, 'terminal', 3, o, 3);
  if (age === 4) for (const x of [-0.7, 0.7]) modernLamp(F, x, 1.36, 0.4);
}

/** Anneau de néon violet couché (le compas d'étoiles) */
export function starRing(F: Fr, u: number, v: number, w: number, r: number, t = 0.006) {
  F.add(new THREE.TorusGeometry(r, t, 3, 14).rotateX(PI / 2), u, v, w, P5.neon, 0, 'neon');
}

/** Tabouret de nacre */
export function stool(F: Fr, u: number, w: number) { F.cyl(0.004, 0.006, 0.06, 4, u, 0, w, P5.shellD); F.cyl(0.018, 0.018, 0.008, 6, u, 0.06, w, P5.shell); }

/** Aire des drones : disque cerclé de néon, drones posés */
export function dronePad(F: Fr, u: number, w: number, r: number, drones: [number, number][], c: number) {
  F.cyl(r, r, 0.02, 12, u, 0.012, w, P5.shellD); starRing(F, u, 0.035, w, r - 0.02, 0.005);
  for (const [x, z] of drones) { F.box(0.07, 0.02, 0.07, u + x, 0.034, w + z, c); for (const s of [-1, 1]) F.box(0.12, 0.003, 0.012, u + x, 0.058, w + z, P5.shellD, s * PI / 4); }
}

/**
 * Grande voile en pince de crabe (celle du Musée des voyages, vague 3) : deux vergues qui s'ouvrent du pied vers le ciel,
 * la toile creusée entre elles, tissée en bandes (bleu nuit, tressage, verre perle), vergues de nacre au bout de néon
 */
export function bigSail(F: Fr, u: number, v: number, w: number, h: number, wd: number, ry: number) {
  const G = F.sub(u, v, w, ry), NS = 4, NT = 5;
  const Lb = (t: number): [number, number] => [-wd * 0.32 * t - wd * 0.07 * Math.sin(PI * t), h * t];
  const Rb = (t: number): [number, number] => [wd * 0.68 * t + wd * 0.1 * Math.sin(PI * t), h * 0.84 * t];
  const P = (si: number, ti: number): number[] => {
    const s = si / NS, t = ti / NT, l = Lb(t), r = Rb(t);
    return [l[0] + (r[0] - l[0]) * s, l[1] + (r[1] - l[1]) * s - h * 0.22 * t * t * t * Math.sin(PI * s), 0.07 * wd * Math.sin(PI * s) * Math.sin(PI * t)];
  };
  for (let ti = 0; ti < NT; ti++) {
    const pos: number[] = [];
    for (let si = 0; si < NS; si++) {
      const a = P(si, ti), b = P(si + 1, ti), c = P(si + 1, ti + 1), d = P(si, ti + 1);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    G.add(g, 0, 0, 0, ti === 1 ? P5.pearlGlass : ti === 3 ? P1.nightBlue : ti % 2 ? P5.weave : P5.shell, 0, ti === 1);
  }
  for (const E of [Lb, Rb]) for (let k = 0; k < 3; k++) {
    const [x0, y0] = E(k / 3), [x1, y1] = E((k + 1) / 3);
    pole(G, [x0, y0, 0], [x1, y1, 0], 0.012, k === 2 ? P5.neon : P5.shellD);
  }
}

/** Toile tendue à plat entre quatre mâts de nacre (l'ombre d'une terrasse), un peu creusée */
export function shadeSail(F: Fr, u: number, w: number, wd: number, d: number, h: number, c = P5.weave, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  for (const [a, b] of [[-wd / 2, -d / 2], [wd / 2, -d / 2], [-wd / 2, d / 2], [wd / 2, d / 2]]) G.cyl(0.005, 0.007, h + (a > 0 ? 0.04 : 0), 4, a, 0, b, P5.shellD);
  const g = new THREE.BufferGeometry(), x = wd / 2, z = d / 2, s = 0.04;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-x, h, -z, x, h + s, -z, 0, h - 0.03, 0, x, h + s, -z, x, h + s, z, 0, h - 0.03, 0, x, h + s, z, -x, h, z, 0, h - 0.03, 0, -x, h, z, -x, h, -z, 0, h - 0.03, 0], 3));
  const b2 = g.clone(); b2.index = null;
  const arr = b2.getAttribute('position').array as Float32Array;
  for (let t = 0; t < arr.length; t += 9) for (let k = 0; k < 3; k++) { const tmp = arr[t + 3 + k]; arr[t + 3 + k] = arr[t + 6 + k]; arr[t + 6 + k] = tmp; }
  g.computeVertexNormals(); b2.computeVertexNormals();
  G.add(g, 0, 0, 0, c); G.add(b2, 0, 0, 0, c);
}

/** Taverne du Futuriste : le ponton de nacre sur le lagon, le pavillon bas au toit-lentille sur six fûts, le bar ouvert, la voile tendue */
function tavern5(F: Fr, v: number) {
  const seed = 10500 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  // le lagon qui couvre le fond du lot, ses coraux, la pirogue amarrée
  F.box(0.9, 0.02, 0.6, 0, 0.012, -0.16, P5.shellD); F.box(0.86, 0.004, 0.56, 0, 0.032, -0.16, WATER);
  coralGarden(F.sub(0, 0.034, 0), -0.36, 0.0, 0.08, seed, 6);
  const C = F.sub(-0.34, 0.036, -0.3, 1.4);
  C.add(new THREE.CapsuleGeometry(0.025, 0.22, 2, 6).rotateZ(PI / 2).scale(1, 0.6, 1), 0, 0.012, 0, P5.shell); C.box(0.24, 0.006, 0.006, 0, 0.012, 0.05, P5.neon, 0, 'neon');
  // le ponton sur pilotis qui avance dans le lagon
  for (const x of [-0.14, 0.1, 0.34]) for (const z of [-0.36, -0.1]) F.cyl(0.008, 0.008, 0.06, 4, x, 0.012, z, P5.shellD);
  F.box(0.56, 0.016, 0.72, 0.1, 0.06, 0.0, P5.shell);
  for (let k = 0; k < 5; k++) F.box(0.004, 0.017, 0.72, -0.14 + k * 0.12, 0.06, 0.0, P5.shellD);
  // le pavillon bas : six fûts, le toit-lentille plat de nacre tressée, son liseré de néon
  const T = F.sub(0.06, 0.076, -0.14);
  for (const [a, b] of stadium(0.24, 0.16, 1)) T.cyl(0.008, 0.01, 0.2, 5, a, 0, b, P5.shellD);
  shell(T, 0, 0.2, 0, 0.24, [[0.2, 0], [0.22, 0.03], [0.14, 0.07], [0.0, 0.08]], P5.weave, { segs: 4 });
  shell(T, 0, 0.198, 0, 0.24, [[0.205, 0], [0.205, 0.008]], P5.neon, { segs: 4, glow: 'neon' });
  // dessous : le comptoir de lumière, les bouteilles, le barman, les tabourets et ceux qui boivent
  T.box(0.36, 0.07, 0.05, 0, 0, 0.0, P5.shellD); T.box(0.38, 0.008, 0.06, 0, 0.07, 0.0, P5.neon, 0, 'neon');
  for (let k = 0; k < 5; k++) T.cyl(0.006, 0.006, 0.03, 4, -0.14 + k * 0.07, 0.078, -0.01, k % 2 ? P5.neon2 : 0x8ab89a);
  T.fig(0, -0.08, cloth(5, 1), 0);
  for (const x of [-0.12, 0.02, 0.16]) stool(T, x, 0.08);
  T.fig(-0.12, 0.09, cloth(5, 2), PI, true); T.fig(0.16, 0.09, cloth(5, 4), PI, true);
  // la terrasse du bout sous sa voile tendue, ses tables, la guirlande ; le couple qui arrive, les planches de surf
  shadeSail(F.sub(0, 0.076, 0), 0.24, 0.22, 0.3, 0.26, 0.24);
  for (const [x, z] of [[0.18, 0.18], [0.3, 0.28]]) { F.cyl(0.03, 0.03, 0.004, 6, x, 0.14, z, P5.shell); F.cyl(0.004, 0.004, 0.06, 4, x, 0.076, z, P5.shellD); }
  F.fig(0.12, 0.26, cloth(5, 3), 1.2, true, 'idle', 0.076); F.fig(0.36, 0.2, cloth(5, 0), -2, true, 'idle', 0.076);
  for (let k = 0; k < 5; k++) F.sphere(0.012, -0.3 + k * 0.15, 0.3 - Math.sin((k / 4) * PI) * 0.03, 0.34, k % 2 ? P5.neon2 : P5.neon, 1, true);
  for (const x of [-0.36, 0.36]) F.cyl(0.004, 0.005, 0.22, 4, x, 0.076, 0.34, P5.shellD);
  F.fig(-0.2, 0.36, cloth(5, 2), PI); kid(F, -0.3, 0.4, cloth(5, 0), -2.6, 'cheer');
  surfboards(F, 0.42, 0.44, 0.3, 2);
  for (const [x, z] of [[-0.44, 0.1], [0.44, 0.12]]) shellLamp(F, x, z, 0.26);
  palm(F, 0.44, -0.44, 0.6);
}

/** Barbier du Futuriste : l'auvent-coquille ouvert sur deux fauteuils, la petite cabine de verre perle, le poteau de lumière, la voile tendue */
function barber5(F: Fr, v: number) {
  const seed = 10510 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.box(0.8, 0.008, 0.6, 0, 0.012, 0.06, P5.shell);
  for (let k = 0; k < 5; k++) F.box(0.004, 0.009, 0.6, -0.32 + k * 0.16, 0.012, 0.06, P5.shellD);
  // la cabine du fond : basse, en verre perle sous un bord de nacre, sa porte de lumière, l'enseigne aux ciseaux de néon
  F.box(0.4, 0.18, 0.16, -0.12, 0.02, -0.28, P5.pearlGlass, 0, true);
  shell(F, -0.12, 0.2, -0.28, 0.24, [[0.1, 0], [0.11, 0.02], [0.0, 0.04]], P5.shell, { segs: 3 });
  F.box(0.08, 0.15, 0.01, 0.02, 0.02, -0.198, P5.neon2, 0, true);
  for (const s of [-1, 1]) F.box(0.08, 0.008, 0.006, -0.18, 0.15, -0.196, P5.neon, s * 0.5, 'neon');
  // l'auvent-coquille : une demi-lentille de nacre tressée sur trois fûts, qui abrite deux fauteuils ouverts à la rue
  for (const [a, b] of [[-0.3, 0.02], [0.06, 0.02], [-0.12, 0.2]]) F.cyl(0.007, 0.009, 0.24, 5, a, 0.02, b, P5.shellD);
  shell(F, -0.12, 0.26, 0.06, 0.24, [[0.16, 0], [0.18, 0.025], [0.1, 0.05], [0.0, 0.055]], P5.weave, { segs: 4 });
  shell(F, -0.12, 0.258, 0.06, 0.24, [[0.165, 0], [0.165, 0.006]], P5.neon, { segs: 4, glow: 'neon' });
  for (const x of [-0.24, 0.0]) {
    F.box(0.07, 0.05, 0.07, x, 0.02, 0.08, P5.shell); F.box(0.07, 0.08, 0.012, x, 0.07, 0.05, P5.shellD);
    F.fig(x, 0.08, P5.shell, 0, true); F.fig(x + 0.08, 0.06, cloth(5, x * 10), PI / 2);
  }
  F.add(new THREE.CircleGeometry(0.05, 8), -0.12, 0.14, -0.196, P5.pearlGlass, 0, true);
  // le poteau du barbier, anneaux de néon violet et blanc, sa boule
  F.cyl(0.012, 0.012, 0.34, 6, 0.24, 0, 0.32, P5.shellD);
  for (let k = 0; k < 5; k++) F.cyl(0.016, 0.016, 0.03, 6, 0.24, 0.06 + k * 0.055, 0.32, k % 2 ? P5.neon2 : P5.neon, k % 2 ? true : 'neon');
  F.sphere(0.022, 0.24, 0.36, 0.32, P5.neon2, 1, true);
  // ceux qui attendent sur le banc de nacre sous la voile tendue, les coraux, le cocotier, les lanternes
  shadeSail(F, 0.3, -0.12, 0.24, 0.24, 0.3, P5.weave);
  seat(F, 0.3, -0.12, -PI / 2, P5.shell, 0.2); F.fig(0.32, -0.18, cloth(5, 3), -PI / 2, true); F.fig(0.32, -0.06, cloth(5, 4), -PI / 2, true);
  coralGarden(F, -0.38, 0.42, 0.08, seed, 5);
  for (const [x, z] of [[-0.44, -0.44], [0.44, 0.44]]) shellLamp(F, x, z, 0.28);
  palm(F, 0.42, -0.42, 0.56);
  F.fig(0.06, 0.44, cloth(5, 1), PI);
}

/** Laboratoire du Futuriste : la coupole de verre perle à côtes de nacre, l'anneau d'étoiles dressé, le mât d'antennes, les tubes d'algues */
function lab5(F: Fr, v: number) {
  const seed = 10520 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  // la coupole : socle de basalte, verre perle, côtes de nacre, lanterne au sommet, sa porte de lumière
  F.cyl(0.3, 0.32, 0.05, 12, -0.08, 0.012, -0.1, P0.basalt);
  F.cyl(0.27, 0.27, 0.04, 12, -0.08, 0.06, -0.1, P5.shell);
  F.add(new THREE.SphereGeometry(0.26, 12, 5, 0, PI * 2, 0, PI / 2), -0.08, 0.1, -0.1, P5.pearlGlass, 0, true);
  for (let k = 0; k < 4; k++) F.add(new THREE.TorusGeometry(0.264, 0.007, 3, 10, PI), -0.08, 0.1, -0.1, P5.shellD, (k / 4) * PI);
  F.cyl(0.05, 0.06, 0.05, 8, -0.08, 0.34, -0.1, P5.shell); F.sphere(0.03, -0.08, 0.41, -0.1, P5.neon2, 1, true);
  F.box(0.08, 0.14, 0.03, -0.08, 0.1, 0.16, P5.shell); F.box(0.06, 0.12, 0.004, -0.08, 0.1, 0.177, P5.neon2, 0, true);
  // l'anneau d'étoiles dressé sur son socle, devant
  F.box(0.1, 0.04, 0.06, 0.28, 0.012, 0.24, P0.basalt);
  F.add(new THREE.TorusGeometry(0.13, 0.012, 4, 16), 0.28, 0.19, 0.24, P5.shellD, 0.6);
  F.add(new THREE.TorusGeometry(0.13, 0.004, 3, 16), 0.28, 0.19, 0.245, P5.neon, 0.6, 'neon');
  // le mât d'antennes : fût de nacre, vergues, parabole, feu au sommet
  F.cyl(0.01, 0.016, 0.7, 5, 0.34, 0, -0.34, P5.shellD);
  for (const [y, l] of [[0.4, 0.16], [0.55, 0.12]]) F.box(l, 0.006, 0.006, 0.34, y, -0.34, P5.shellD);
  F.add(new THREE.SphereGeometry(0.08, 8, 3, 0, PI * 2, 0, 0.9).rotateX(-0.7), 0.34, 0.32, -0.3, P5.shell);
  F.sphere(0.018, 0.34, 0.71, -0.34, P5.neon, 1, 'neon');
  // les tubes d'algues qui luisent, la serre basse, les savants, le petit robot, les coraux, la lanterne
  for (let k = 0; k < 4; k++) { F.cyl(0.022, 0.022, 0.22, 6, -0.42 + k * 0.07, 0.012, 0.3, P5.algae, true); F.cyl(0.026, 0.026, 0.02, 6, -0.42 + k * 0.07, 0.23, 0.3, P5.shellD); }
  F.fig(0.14, 0.16, P5.shell, 2.4); F.fig(0.36, 0.06, cloth(5, 2), -2.2); F.fig(-0.36, 0.14, P5.shell, 0.8);
  F.box(0.04, 0.06, 0.04, 0.12, 0.012, 0.38, P5.shellD); F.sphere(0.02, 0.12, 0.09, 0.38, P5.neon, 1, 'neon');
  coralGarden(F, -0.4, -0.4, 0.08, seed, 5);
  shellLamp(F, 0.44, 0.44, 0.28);
}

/** Hangar à drones : demi-coque de nacre couchée, ouverte devant, son liseré de néon, les drones rangés dedans */
function droneHangar(F: Fr, u: number, w: number, len: number, c: number) {
  const G = F.sub(u, 0.012, w);
  shell(G, 0, 0, 0, len, [[0.16, 0], [0.15, 0.08], [0.1, 0.15], [0.0, 0.17]], P5.shell, { segs: 3 });
  G.box(len + 0.3, 0.012, 0.012, 0, 0.12, 0.162, P5.neon, 0, 'neon');
  G.box(len + 0.2, 0.1, 0.006, 0, 0, 0.158, 0x24201c);
  for (let k = 0; k < 3; k++) { const x = -len / 2 + (k * len) / 2; G.box(0.07, 0.02, 0.07, x, 0.01, 0.12, c); for (const s of [-1, 1]) G.box(0.12, 0.003, 0.012, x, 0.032, 0.12, P5.shellD, s * PI / 4); }
}

/** Police du Futuriste : le poste en longue coque, le mât de signal au phare d'étoiles, le hangar à drones, l'aéroglisseur */
function police5(F: Fr, v: number) {
  const seed = 10530 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.6, 0.006, 0.8, 0, 0.012, 0.3, P5.shellD);
  // le poste : longue coque tressée sur pilotis courts, sa porte de lumière, le bandeau bleu nuit
  stilts(F, -0.36, -0.56, 0.6, 0.24, 0.08, P5.shellD, 0.01, 3);
  nacreShell(F, -0.36, 0.08, -0.56, 0.6, 0.28, 0.3, P5.shell);
  F.box(0.14, 0.2, 0.01, -0.36, 0.1, -0.285, P5.neon2, 0, true);
  F.box(0.4, 0.04, 0.01, -0.36, 0.3, -0.29, P1.nightBlue);
  // le mât de signal : fût fin haubané, deux vergues à feux, le phare d'étoiles qui tourne au sommet
  F.cyl(0.012, 0.02, 1.2, 5, 0.6, 0, -0.66, P5.shellD);
  for (const [a, b] of [[0.86, -0.66], [0.36, -0.66], [0.6, -0.9]]) pole(F, [0.6, 0.9, -0.66], [a, 0, b], 0.003, P5.shellD);
  for (const [y, l] of [[0.6, 0.3], [0.86, 0.22]]) { F.box(l, 0.008, 0.008, 0.6, y, -0.66, P5.shellD); for (const s of [-1, 1]) F.sphere(0.014, 0.6 + (s * l) / 2, y, -0.66, s > 0 ? P5.neon : P5.neon2, 1, s > 0 ? 'neon' : true); }
  starRing(F, 0.6, 1.16, -0.66, 0.12, 0.008); F.sphere(0.03, 0.6, 1.2, -0.66, P5.neon2, 1, true);
  // le hangar à drones, l'aire d'envol, le bassin et l'aéroglisseur de patrouille
  droneHangar(F, 0.46, -0.18, 0.36, P1.nightBlue);
  dronePad(F, 0.5, 0.4, 0.26, [[-0.1, -0.04], [0.1, 0.08]], P1.nightBlue);
  F.box(0.6, 0.03, 0.4, -0.5, 0.012, 0.5, P5.shellD); F.box(0.56, 0.004, 0.36, -0.5, 0.042, 0.5, WATER);
  const B = F.sub(-0.5, 0.046, 0.5, 0.3);
  B.add(new THREE.CapsuleGeometry(0.05, 0.16, 2, 6).rotateZ(PI / 2).scale(1, 0.5, 1), 0, 0.02, 0, P5.shell);
  B.box(0.08, 0.04, 0.06, -0.02, 0.03, 0, P5.pearlGlass, 0, true); B.box(0.22, 0.006, 0.006, 0, 0.012, 0.05, P5.neon, 0, 'neon');
  // les agents en tenue bleu nuit, les visiteurs, les lanternes, les coraux, les cocotiers
  for (const [x, z, r] of [[-0.06, 0.0, 0.4], [0.16, 0.08, -2.4], [-0.3, 0.06, 3.0], [0.06, -0.12, 1.6]] as V3[]) F.fig(x, z, P1.nightBlue, r);
  F.fig(0.0, 0.26, cloth(5, 3), PI); F.fig(-0.12, 0.3, cloth(5, 1), 2.6);
  for (const x of [-0.86, 0.0, 0.86]) shellLamp(F, x, 0.86, 0.34);
  coralGarden(F, 0.86, 0.0, 0.1, seed, 6);
  palm(F, 0.88, 0.88, 0.64); palm(F, -0.88, -0.86, 0.7);
}

/** Pompiers du Futuriste : le hangar en coque aux portes orange, la nacelle du canon à eau sur son trépied, les drones-pompes */
function fire5(F: Fr, v: number) {
  const seed = 10540 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  F.box(1.2, 0.006, 0.9, -0.2, 0.012, 0.3, P5.shellD);
  // le hangar : grande coque couchée, les deux portes, le liseré rouge
  nacreShell(F, -0.3, 0.012, -0.5, 0.6, 0.34, 0.44, P5.shell, { neon: false });
  for (const x of [-0.5, -0.1]) { F.box(0.24, 0.22, 0.01, x, 0.03, -0.165, 0xd8743a); F.box(0.26, 0.02, 0.016, x, 0.25, -0.16, P5.shellD); }
  F.box(0.7, 0.014, 0.01, -0.3, 0.33, -0.17, P2.lashRed);
  // la nacelle du canon : trépied de nacre, la nacelle rouge, le canon et son jet, l'échelle
  for (const [a, b] of [[0.42, -0.42], [0.78, -0.42], [0.6, -0.8]]) pole(F, [a, 0, b], [0.6, 0.74, -0.55], 0.014, P5.shellD);
  nacreShell(F, 0.6, 0.72, -0.55, 0.0, 0.1, 0.12, P2.lashRed, { neon: false });
  F.add(new THREE.CylinderGeometry(0.012, 0.016, 0.22, 6).rotateZ(PI / 2 - 0.3), 0.48, 0.84, -0.55, P5.shellD);
  F.add(new THREE.CylinderGeometry(0.008, 0.03, 0.4, 5).rotateZ(PI / 2 - 0.6), 0.22, 0.86, -0.55, 0xcfe4ec, 0, true);
  F.fig(0.64, -0.52, P2.lashRed, -1.2, false, 'idle', 0.74);
  for (let k = 0; k < 6; k++) F.box(0.05, 0.006, 0.006, 0.7, 0.1 + k * 0.1, -0.48, P5.shellD);
  // les citernes rondes en grappe, leurs bandes rouges
  for (const [x, z] of [[0.84, -0.06], [0.7, 0.08], [0.88, 0.16]]) { F.sphere(0.08, x, 0.1, z, P5.shell); F.cyl(0.02, 0.02, 0.06, 5, x, 0, z, P5.shellD); F.box(0.03, 0.006, 0.006, x, 0.12, z + 0.08, P2.lashRed); }
  // les drones-pompes, l'engin rouge sorti, l'équipe, l'exercice au tuyau, le bassin
  dronePad(F, 0.4, 0.56, 0.24, [[-0.08, -0.04], [0.08, 0.08]], P2.lashRed);
  const E = F.sub(-0.42, 0.012, 0.2);
  E.add(new THREE.CapsuleGeometry(0.06, 0.2, 2, 6).rotateZ(PI / 2).scale(1, 0.7, 1), 0, 0.06, 0, P2.lashRed); E.box(0.1, 0.05, 0.1, 0.06, 0.08, 0, P5.pearlGlass, 0, true);
  E.box(0.28, 0.006, 0.006, 0, 0.03, 0.07, P5.neon2, 0, true);
  for (const [x, z, r] of [[-0.1, 0.46, 0.4], [0.06, 0.52, -0.3], [-0.66, 0.5, 1.2], [-0.2, 0.0, 0.2]] as V3[]) F.fig(x, z, P2.lashRed, r);
  F.add(new THREE.CylinderGeometry(0.006, 0.006, 0.4, 4).rotateZ(PI / 2), -0.36, 0.03, 0.56, P0.sennit);
  F.box(0.3, 0.03, 0.24, -0.7, 0.012, 0.76, P5.shellD); F.box(0.26, 0.004, 0.2, -0.7, 0.042, 0.76, WATER);
  for (const x of [-0.86, 0.1, 0.86]) shellLamp(F, x, 0.9, 0.34);
  coralGarden(F, 0.8, 0.86, 0.1, seed, 6);
  palm(F, -0.88, 0.0, 0.62); palm(F, -0.86, -0.86, 0.7);
}

/** Théâtre du Futuriste : la scène ronde sous la coque portée par des fûts, deux grandes voiles en pince de crabe derrière, les gradins en arc */
function theater5(F: Fr, v: number) {
  const seed = 10550 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // la scène de nacre, le mur de fond tressé et sa frise, la coque portée par quatre fûts, les deux grandes voiles
  F.cyl(0.46, 0.48, 0.06, 12, 0, 0.012, -0.46, P5.shellD);
  F.box(0.8, 0.4, 0.04, 0, 0.07, -0.8, P5.weave); tapa(F, 0, 0.42, -0.778, 0.78, 0.04);
  for (const [x, z] of [[-0.4, -0.72], [0.4, -0.72], [-0.36, -0.22], [0.36, -0.22]]) F.cyl(0.016, 0.022, 0.52, 5, x, 0.07, z, P5.shellD);
  nacreShell(F, 0, 0.56, -0.48, 0.46, 0.34, 0.16, P5.shell);
  bigSail(F, -0.2, 0.06, -0.9, 1.2, 0.7, 0.25); bigSail(F, 0.2, 0.06, -0.9, 1.2, 0.7, PI - 0.25);
  // les danseurs, les musiciens et leurs tambours, les faisceaux de lumière
  for (let k = 0; k < 5; k++) F.fig(-0.3 + k * 0.15, -0.36, cloth(5, k), 0, false, k % 2 ? 'cheer' : 'idle', 0.07);
  for (const x of [-0.3, 0.3]) { F.cyl(0.03, 0.026, 0.08, 6, x, 0.07, -0.62, P1.carved); F.fig(x, -0.66, cloth(5, x * 10), 0, false, 'idle', 0.07); }
  for (const x of [-0.6, 0.6]) F.add(new THREE.CylinderGeometry(0.008, 0.05, 0.6, 5).rotateX(0.7), x, 0.3, 0.0, P5.neon, 0, 'neon');
  // les gradins en arc de nacre, le public, les mâts de lumière, la billetterie basse
  for (let r = 0; r < 3; r++) {
    const R = 0.66 + r * 0.16, n = 7 + r * 2;
    for (let k = 0; k < n; k++) {
      const a = -1.0 + (k / (n - 1)) * 2.0, x = Math.sin(a) * R, z = -0.46 + Math.cos(a) * R;
      F.box(0.15, 0.03 + r * 0.04, 0.12, x, 0.012, z, r % 2 ? P5.shellD : P5.shell, a);
      if ((k + r) % 2 === 0) F.fig(x, z, cloth(5, k + r), a + PI, true, 'idle', 0.04 + r * 0.04);
    }
  }
  for (const x of [-0.86, 0.86]) { F.cyl(0.008, 0.01, 0.6, 4, x, 0, 0.6, P5.shellD); F.sphere(0.03, x, 0.62, 0.6, P5.neon2, 1, true); }
  nacreShell(F, 0.76, 0.012, 0.86, 0.08, 0.08, 0.12, P5.shell, { neon: false });
  coralGarden(F, -0.8, 0.84, 0.1, seed, 6);
  palm(F, -0.88, -0.6, 0.66); palm(F, 0.88, -0.6, 0.62);
}

/** Thermes du Futuriste : les bassins ronds en gradins cerclés de néon, le pavillon-lentille bas sur pilotis, les voiles tendues */
function baths5(F: Fr, v: number) {
  const seed = 10560 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // trois bassins ronds qui descendent l'un dans l'autre, leurs cascades
  for (const [x, z, r, h] of [[-0.4, -0.4, 0.4, 0.22], [0.2, -0.0, 0.34, 0.14], [-0.2, 0.5, 0.36, 0.06]]) {
    F.cyl(r, r + 0.03, h, 12, x, 0.012, z, P5.shellD);
    F.cyl(r - 0.03, r - 0.03, 0.006, 12, x, 0.012 + h, z, WATER);
    starRing(F, x, 0.016 + h, z, r - 0.014, 0.005);
  }
  for (const [x, z, a] of [[-0.12, -0.2, 0.8], [0.06, 0.28, -0.6]]) F.add(new THREE.BoxGeometry(0.12, 0.08, 0.006).rotateY(a), x, 0.1, z, 0xcfe4ec, 0, true);
  // les baigneurs
  for (const [x, z, y] of [[-0.46, -0.34, 0.2], [-0.3, -0.5, 0.2], [0.22, 0.06, 0.12], [0.1, -0.08, 0.12], [-0.16, 0.44, 0.04], [-0.3, 0.6, 0.04]]) F.fig(x, z, SKIN, x * 7, false, 'idle', y);
  // le pavillon : une lentille basse sur pilotis, sa passerelle vers le grand bassin
  stilts(F, 0.6, -0.62, 0.3, 0.2, 0.16, P5.shellD, 0.01, 2);
  nacreShell(F, 0.6, 0.16, -0.62, 0.3, 0.24, 0.2, P5.shell);
  F.box(0.4, 0.012, 0.05, 0.32, 0.18, -0.5, P5.shellD, -0.2);
  // les chaises longues sous leur voile tendue, les ombrelles de nacre
  shadeSail(F, 0.68, 0.46, 0.44, 0.36, 0.28);
  for (const [x, z, a] of [[0.6, 0.5, -0.6], [0.78, 0.36, -0.9], [0.56, 0.7, -0.4]]) { F.box(0.16, 0.012, 0.06, x, 0.03, z, P5.shell, a); F.fig(x, z, SKIN, a + PI / 2, true); }
  for (const [x, z] of [[0.86, 0.72]]) { F.cyl(0.004, 0.004, 0.22, 4, x, 0, z, P5.shellD); F.add(new THREE.ConeGeometry(0.09, 0.04, 6), x, 0.24, z, P5.shell); }
  for (const x of [-0.86, 0.3]) shellLamp(F, x, 0.88, 0.32);
  coralGarden(F, 0.4, 0.86, 0.1, seed, 7);
  palm(F, -0.88, 0.2, 0.64); palm(F, 0.88, -0.1, 0.6);
}

/** Gare centrale du Futuriste : mêmes trois voies en cul-de-sac, quais de nacre, halle d'arches de nacre et de verre perle, bâtiment-coque sous deux grandes voiles */
function terminal5(F: Fr, v: number) {
  const Y = 0.03, ZB = -1.48, ZF = 0.66, HZ0 = 0.86, seed = 7650 + v;
  K.sink(0.03);
  F.box(2.96, 0.012, ZF - ZB + 0.24, 0, Y - 0.012, (ZB + ZF + 0.24) / 2, P5.shellD);
  // les trois voies : longrines de nacre, rail de lumière, butoir
  for (const x of [-0.9, 0, 0.9]) {
    F.box(0.36, 0.012, ZF - ZB, x, Y - 0.006, (ZB + ZF) / 2, 0xb8b0b8);
    for (const d of [-0.06, 0.06]) F.box(0.016, 0.02, ZF - ZB, x + d, Y + 0.006, (ZB + ZF) / 2, P5.shellD);
    F.box(0.006, 0.004, ZF - ZB, x, Y + 0.008, (ZB + ZF) / 2, P5.neon, 0, 'neon');
    F.box(0.26, 0.1, 0.05, x, Y, ZF + 0.02, P5.shell); F.box(0.2, 0.02, 0.054, x, Y + 0.08, ZF + 0.02, P5.neon2, 0, true);
  }
  // les quais de nacre et leur liseré de lumière
  for (const [x, w] of [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]] as [number, number][]) {
    F.box(w, 0.08, ZF - ZB - 0.06, x, Y, (ZB + ZF) / 2 + 0.03, P5.shell);
    for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) F.box(0.012, 0.004, ZF - ZB - 0.06, x + s * (w / 2 - 0.02), Y + 0.08, (ZB + ZF) / 2 + 0.03, P5.neon2, 0, true);
  }
  // la halle : murs bas de nacre à hublots, arches de nacre sur les voies, bandes de verre perle et de tressage entre elles
  const L = HZ0 - ZB, zc = (HZ0 + ZB) / 2, R = 1.44, HV = 0.62, y0 = Y + 0.24;
  for (const s of [-1, 1]) {
    F.box(0.06, 0.24, L, s * 1.46, Y, zc, P5.shell);
    for (let k = 0; k < 6; k++) F.add(new THREE.CircleGeometry(0.05, 6).rotateY(s * PI / 2), s * 1.492, Y + 0.13, ZB + 0.25 + k * 0.4, P5.pearlGlass, 0, true);
  }
  for (let k = 0; k < 6; k++) F.add(new THREE.TorusGeometry(R, 0.022, 3, 12, PI).scale(1, HV / R, 1), 0, y0, ZB + 0.04 + (k * (L - 0.08)) / 5, k % 2 ? P5.shellD : P5.shell);
  for (const t of [0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88]) {
    const a = PI * t, x = Math.cos(a) * R, y = y0 + Math.sin(a) * HV, tilt = Math.atan2(Math.cos(a) * HV, -Math.sin(a) * R);
    F.add(new THREE.BoxGeometry(0.22, 0.008, L).rotateZ(tilt), x, y, zc, t === 0.5 || t === 0.24 || t === 0.76 ? P5.weave : P5.pearlGlass, 0, !(t === 0.5 || t === 0.24 || t === 0.76));
  }
  F.box(0.2, 0.012, L, 0, y0 + HV + 0.012, zc, P5.neon, 0, 'neon');
  // le bâtiment des voyageurs : longue coque nacrée sur un socle de basalte, sa grande porte de lumière, ses bandeaux
  const bz = 1.04;
  F.box(2.5, 0.04, 0.52, 0, 0, bz, P0.basaltL);
  nacreShell(F, 0, 0.04, bz, 2.0, 0.24, 0.32, P5.shell);
  F.box(0.4, 0.22, 0.01, 0, 0.06, bz + 0.245, P5.neon2, 0, true);
  for (const x of [-0.7, 0.7]) F.box(0.3, 0.12, 0.01, x, 0.12, bz + 0.24, P5.pearlGlass, 0, true);
  // les deux grandes voiles en pince de crabe qui s'ouvrent au-dessus de l'entrée, l'anneau d'étoiles à leur pied
  bigSail(F, -0.12, 0.3, bz + 0.1, 2.2, 1.5, 0.12); bigSail(F, 0.12, 0.3, bz + 0.1, 2.2, 1.5, PI - 0.12);
  starRing(F, 0, 0.36, bz + 0.1, 0.24, 0.008);
  // les haubans des voiles vers les coins de la halle
  for (const s of [-1, 1]) for (const z of [ZB + 0.1, HZ0 - 0.1]) pole(F, [s * 0.9, 1.9, bz + 0.1], [s * 1.46, Y + 0.24, z], 0.003, P5.shellD);
  // la place devant : lanternes, jardins de coraux, voyageurs et leurs bagages, la navette qui attend
  for (const x of [-1.3, -0.5, 0.5, 1.3]) shellLamp(F, x, 1.42, 0.34);
  for (const s of [-1, 1]) coralGarden(F, s * 1.24, 1.4, 0.1, seed + s, 6);
  for (const [x, z, k, r] of [[-0.7, 1.42, 0, 0.3], [-0.6, 1.44, 1, -0.4], [0.38, 1.42, 2, 2.8], [0.9, 1.4, 3, 0]] as number[][]) F.fig(x, z, cloth(5, k), r);
  const N = F.sub(0.2, 0.012, 1.42, 0);
  N.add(new THREE.CapsuleGeometry(0.05, 0.18, 2, 6).rotateZ(PI / 2).scale(1, 0.7, 1), 0, 0.05, 0, P5.shell); N.box(0.1, 0.04, 0.09, 0.04, 0.06, 0, P5.pearlGlass, 0, true);
  // sur les quais : voyageurs qui attendent, chef de gare, lanternes, cuves d'algues au bout
  const QY = Y + 0.08;
  for (const [x, z, k, r] of [[-0.45, 0.3, 0, 0.2], [-0.5, 0.0, 1, -0.6], [0.4, 0.2, 2, 2.6], [0.52, -0.3, 3, 1.3], [-1.3, 0.1, 4, 1.6], [1.28, -0.2, 0, -1.5]] as number[][]) F.fig(x, z, cloth(5, k), r, false, 'idle', QY);
  F.fig(0.45, 0.52, P1.nightBlue, PI, false, 'idle', QY);
  for (const x of [-0.45, 0.45]) for (const z of [-1.0, 0.2]) shellLamp(F.sub(0, QY, 0), x, z, 0.28);
  for (const x of [-1.3, 1.3]) { F.cyl(0.05, 0.05, 0.18, 8, x, QY, -1.32, P5.algae, true); F.cyl(0.055, 0.055, 0.012, 8, x, QY + 0.18, -1.32, P5.shellD); }
}

// ---------- L'Antiquité et le Médiéval ----------

/** Muret de pierres sèches de basalte entre deux points */
export function dryWall(F: Fr, a: [number, number], b: [number, number], seed: number) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15));
  for (let k = 0; k <= n; k++) F.add(new THREE.DodecahedronGeometry(0.045, 0).scale(1.2, 0.8, 1), a[0] + ((b[0] - a[0]) * k) / n, 0.03, a[1] + ((b[1] - a[1]) * k) / n, hash2(k, Math.round(a[0] * 9 + a[1] * 5), seed) > 0.5 ? P0.basalt : P0.basaltL, k);
}

/** Bannière d'un peuple ami sur sa perche sculptée, qui flotte */
export function banner(F: Fr, u: number, w: number, h: number, c: number) {
  F.cyl(0.007, 0.01, h, 4, u, 0, w, P1.carved);
  F.sphere(0.014, u, h, w, P1.nacre);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.8);
  sw.box(0.022, 0.2, 0.08, 0.012, -0.21, 0.04, c);
}

/** Les deux poteaux rouges sculptés d'une entrée de pā et leur linteau */
function paGate(F: Fr, u: number, w: number, half: number, h: number, ry = 0) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) { G.box(0.045, h, 0.045, s * half, 0, 0, PA.red); G.sphere(0.03, s * half, h + 0.02, 0, PA.redD, 1.2); for (const t of [-1, 1]) G.add(new THREE.CircleGeometry(0.006, 5), s * half + t * 0.01, h - 0.04, 0.024, P1.nacre); }
  G.box(half * 2 + 0.08, 0.04, 0.05, 0, h - 0.06, 0, PA.red);
  G.box(half * 2 + 0.04, 0.012, 0.054, 0, h - 0.05, 0, P2.lashBlack);
}

/** Écurie de l'Antiquité : le long abri à toit de palmes sur son paepae, les chevaux venus des voyages, le paddock de pierres sèches */
function stable1(F: Fr, v: number) {
  const seed = 10600 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // l'abri long : paepae, poteaux sculptés, toit de palmes arrondi, les stalles de bambou, les chevaux à l'attache
  paepae(F, -0.1, -0.56, 1.3, 0.52, 0.05, seed, P1.coral, false);
  const G = F.sub(-0.1, 0.05, -0.56);
  for (const [a, b] of stadium(0.9, 0.2, 2)) carvedPost(G, a, b, 0.26, 0.013, false);
  fareRoof(G, 0, 0.26, 0, 0.9, 0.3, 0.26, { segs: 3 });
  for (let k = 0; k < 5; k++) G.box(0.01, 0.12, 0.3, -0.44 + k * 0.22, 0, -0.04, P0.post);
  G.box(0.9, 0.012, 0.012, 0, 0.12, 0.11, P0.bamboo);
  for (const [x, c] of [[-0.33, 0x7a5238], [0.0, 0xd8c8b0], [0.33, 0xa87850]] as [number, number][]) horse(G, x, -0.04, PI / 2, c);
  tapa(G, 0, 0.24, 0.205, 0.86, 0.03);
  // le paddock aux murets de basalte, les chevaux qu'on dresse, le gardien et sa longe, l'auge taillée dans un tronc
  dryWall(F, [-0.72, 0.04], [-0.72, 0.86], seed); dryWall(F, [-0.72, 0.86], [-0.1, 0.86], seed); dryWall(F, [0.14, 0.86], [0.82, 0.86], seed); dryWall(F, [0.82, 0.86], [0.82, 0.04], seed);
  horse(F, 0.0, 0.46, 0.6, 0x3a2a22); horse(F, 0.42, 0.3, -2.4, 0xa87850);
  F.fig(-0.16, 0.52, cloth(1, 1), 0.6); pole(F, [-0.12, 0.18, 0.5], [-0.02, 0.17, 0.48], 0.003, P0.sennit);
  F.add(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 6).rotateZ(PI / 2).scale(1, 0.6, 1), 0.56, 0.03, 0.62, P0.post);
  F.fig(0.3, 0.66, cloth(1, 3), -2.2, true); kid(F, 0.04, 0.94, cloth(1, 2), PI, 'cheer');
  // le tas de fourrage de feuilles, les calebasses d'eau, le poteau sculpté de l'entrée, les cocotiers, les poules
  F.sphere(0.1, -0.86, 0, -0.06, 0x7a8a4a, 0.6);
  gourds(F, 0.66, 0.0, 3, seed);
  carvedPost(F, -0.04, 0.94, 0.42, 0.018); carvedPost(F, 0.2, 0.94, 0.42, 0.018);
  for (const [x, z, h] of [[0.88, -0.86, 0.76], [-0.88, -0.86, 0.68], [-0.88, 0.86, 0.6]] as V3[]) palm(F, x, z, h);
  hen(F, 0.6, -0.2, 1); hen(F, 0.7, -0.14, 2.6);
}

/** Écurie des pā : la terrasse et sa palissade, le long whare ouvert des chevaux, le pataka du fourrage, la porte rouge */
function stable2(F: Fr, v: number) {
  const seed = 10610 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, PA.grass);
  terrace(F, 0, -0.08, 1.76, 1.6, 0.08, seed, true);
  const T = F.sub(0, 0.08, -0.08);
  palisade(T, [[-0.12, 0.74], [-0.84, 0.74], [-0.84, -0.76], [0.84, -0.76], [0.84, 0.74], [0.12, 0.74]], 0.3, 0.1, 4);
  whare(T, -0.2, -0.44, { wd: 0.42, d: 0.96, h: 0.2, open: true, ry: PI / 2 });
  for (const [x, c] of [[-0.54, 0x7a5238], [-0.32, 0x3a2a22], [-0.1, 0xd8c8b0], [0.12, 0x6a4430]] as [number, number][]) horse(T, x, -0.44, PI / 2, c);
  pataka(T, 0.6, -0.5, -0.4);
  // la cour : le dresseur et le cheval à la longe, l'auge, le fourrage, les guerriers qui regardent, les poules
  horse(T, 0.1, 0.24, 0.8, 0xa87850); T.fig(-0.06, 0.32, cloth(2, 1), 0.8); pole(T, [-0.02, 0.18, 0.3], [0.06, 0.17, 0.26], 0.003, P0.sennit);
  T.add(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 6).rotateZ(PI / 2).scale(1, 0.6, 1), 0.5, 0.03, 0.1, P0.post);
  T.sphere(0.1, -0.62, 0, 0.3, 0x7a8a4a, 0.6); T.sphere(0.07, -0.5, 0.04, 0.4, 0x8a9a5a, 0.6);
  T.fig(0.52, 0.42, cloth(2, 2), 2.6); T.fig(0.64, 0.36, cloth(2, 4), -2.4);
  for (let k = 0; k < 3; k++) hen(T, -0.4 + k * 0.08, 0.54, k);
  paGate(T, 0, 0.74, 0.12, 0.42);
  // au dehors : le champ de kūmara, les cocotiers
  for (const [x, z, h] of [[0.9, 0.9, 0.7], [0.92, -0.9, 0.62]] as V3[]) palm(F, x, z, h);
}

/** Barbier de l'Antiquité : le petit abri de nattes sur son paepae, le client qu'on rase au coquillage, le bol d'eau, l'huile parfumée */
function barber1(F: Fr, v: number) {
  const seed = 10620 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  paepae(F, 0, -0.1, 0.6, 0.5, 0.05, seed, P1.coral, true);
  const G = F.sub(0, 0.05, -0.12);
  for (const [a, b] of [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]]) carvedPost(G, a, b, 0.24, 0.012, false);
  fareRoof(G, 0, 0.24, 0, 0.24, 0.26, 0.22, { segs: 3 });
  G.box(0.46, 0.18, 0.012, 0, 0.0, -0.17, P1.mat); tapa(G, 0, 0.16, -0.162, 0.44, 0.03);
  G.box(0.3, 0.01, 0.22, 0, 0, 0.0, P1.mat);
  // le client assis, le barbier debout et son coquillage, le bol d'eau de coco, la fiole d'huile, le miroir de nacre
  G.fig(0.0, 0.02, P0.tapa, 0, true); G.fig(0.1, -0.02, cloth(1, 1), -PI / 2);
  G.add(new THREE.ConeGeometry(0.014, 0.02, 5).rotateZ(PI / 2), 0.07, 0.17, 0.02, P1.nacre);
  G.cyl(0.03, 0.02, 0.02, 6, -0.12, 0.01, 0.08, COCO2); G.cyl(0.026, 0.026, 0.002, 6, -0.12, 0.03, 0.08, WATER);
  G.cyl(0.008, 0.012, 0.04, 5, -0.16, 0.01, -0.06, OIL);
  G.add(new THREE.CircleGeometry(0.03, 6), 0.16, 0.12, -0.16, P1.nacre);
  // ceux qui attendent leur tour sur la natte, le linge de tapa, les tī, le cocotier, l'enfant
  F.box(0.26, 0.006, 0.1, 0.24, 0.012, 0.34, P1.mat); F.fig(0.18, 0.36, cloth(1, 2), PI, true); F.fig(0.3, 0.36, cloth(1, 3), PI, true);
  clothesLine(F, -0.24, 0.36, 0.3, 0.22, [P0.tapa, P0.tapaBrown, P0.tapa]);
  for (const [x, z] of [[0.4, -0.4], [-0.4, -0.38]]) bush(F, x, z, 0.8);
  palm(F, -0.42, 0.06, 0.64);
  kid(F, 0.0, 0.44, cloth(1, 4), PI, 'idle');
}

/** Barbier des pā : la petite terrasse et sa palissade, l'abri ouvert à pignon, le client et le peigne de bois, les hommes qui parlent */
function barber2(F: Fr, v: number) {
  const seed = 10630 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, PA.grass);
  terrace(F, 0, -0.04, 0.84, 0.76, 0.06, seed, true);
  const T = F.sub(0, 0.06, -0.04);
  whare(T, 0, -0.12, { wd: 0.34, d: 0.36, h: 0.18, open: true });
  T.box(0.26, 0.01, 0.2, 0, 0, -0.1, P1.mat);
  T.fig(0.0, -0.08, P0.tapa, 0, true); T.fig(0.1, -0.12, cloth(2, 1), -PI / 2);
  T.add(new THREE.BoxGeometry(0.03, 0.012, 0.004), 0.07, 0.18, -0.08, P0.post);
  palisade(T, [[-0.4, 0.04], [-0.4, -0.36], [0.4, -0.36], [0.4, 0.04]], 0.22, 0.07, 4);
  T.fig(-0.2, 0.18, cloth(2, 2), 0.6, true); T.fig(0.22, 0.2, cloth(2, 3), -0.8); T.fig(0.28, 0.1, cloth(2, 0), -1.6);
  T.cyl(0.03, 0.02, 0.02, 6, -0.12, 0, 0.2, COCO2);
  paGate(T, 0, 0.36, 0.1, 0.3);
  palm(F, 0.44, -0.44, 0.6);
  hen(F, -0.38, 0.44, 1); bush(F, 0.4, 0.4, 0.8);
}

/** Fontaine de l'Antiquité : la source captée dans un bassin de basalte, l'eau qui tombe d'un bambou, le poteau gardien */
function fountain1(F: Fr, v: number) {
  const seed = 10640 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.cyl(0.3, 0.32, 0.06, 10, 0, 0.012, 0.04, P0.basalt);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; F.add(new THREE.DodecahedronGeometry(0.045, 0).scale(1.2, 0.7, 1), Math.cos(a) * 0.3, 0.07, 0.04 + Math.sin(a) * 0.3, k % 2 ? P0.basaltL : P0.basalt, k); }
  F.cyl(0.27, 0.27, 0.004, 10, 0, 0.072, 0.04, WATER);
  // la pierre dressée d'où vient l'eau, le bambou sur sa fourche, la chute, le poteau gardien, les taros au trop-plein
  F.add(new THREE.DodecahedronGeometry(0.12, 0).scale(0.8, 1.6, 0.6), 0, 0.14, -0.34, P0.basalt, 0.4);
  F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 5).rotateX(PI / 2 - 0.3), 0, 0.26, -0.2, P0.bamboo);
  pole(F, [-0.04, 0, -0.12], [0, 0.24, -0.12], 0.008, P0.postD); pole(F, [0.04, 0, -0.12], [0, 0.24, -0.12], 0.008, P0.postD);
  F.add(new THREE.CylinderGeometry(0.006, 0.014, 0.16, 4).translate(0, 0.08, 0), 0, 0.072, -0.07, 0xcfe4ec, 0, true);
  carvedPost(F, 0.32, -0.34, 0.44, 0.02);
  taroPatch(F, 0.3, 0.4, 0.24, 0.14, seed);
  // la porteuse et ses calebasses, la femme qui lave le tapa, les fougères en fleurs, le cocotier
  F.fig(-0.32, 0.38, cloth(1, 1), -2.4); gourds(F, -0.4, 0.44, 3, seed);
  F.fig(0.36, 0.08, cloth(1, 2), -PI / 2, true); F.box(0.08, 0.004, 0.06, 0.27, 0.074, 0.08, P0.tapa);
  for (const [x, z] of [[-0.38, -0.3], [-0.42, 0.0]]) bush(F, x, z, 0.8, 0xf4f0e8);
  palm(F, 0.42, -0.42, 0.6);
}

/** Fontaine des pā : le bassin de pierre sur sa terrasse, les deux poteaux rouges et leur bambou, les porteuses d'eau */
function fountain2(F: Fr, v: number) {
  const seed = 10650 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, PA.grass);
  terrace(F, 0, -0.02, 0.86, 0.82, 0.06, seed, true);
  const T = F.sub(0, 0.06, -0.02);
  T.box(0.44, 0.08, 0.36, 0, 0, -0.04, P0.basalt); T.box(0.38, 0.004, 0.3, 0, 0.08, -0.04, WATER);
  for (let k = 0; k < 6; k++) T.box(0.07, 0.04, 0.004, -0.18 + k * 0.072, 0.02, 0.142, k % 2 ? P0.basaltL : dark(P0.basalt, 0.8));
  paGate(T, 0, -0.26, 0.16, 0.42);
  T.rod(0.012, 0.38, 0, 0.3, -0.24, P0.bamboo);
  for (const x of [-0.08, 0.08]) T.add(new THREE.CylinderGeometry(0.005, 0.012, 0.22, 4).translate(0, 0.11, 0), x, 0.08, -0.22, 0xcfe4ec, 0, true);
  T.fig(0.26, 0.18, cloth(2, 1), -2.2); gourds(T, 0.32, 0.24, 3, seed);
  T.fig(-0.26, 0.18, cloth(2, 2), 2.4); kid(T, -0.14, 0.26, cloth(2, 3), 2.8, 'run');
  palisade(T, [[-0.4, 0.0], [-0.4, -0.4], [0.4, -0.4], [0.4, 0.0]], 0.2, 0.07, 4);
  palm(F, -0.44, -0.44, 0.56); bush(F, 0.4, 0.42, 0.8, 0xf4f0e8);
}

/** Place des échanges des pā (le comptoir) : la terrasse au bord de la plage, le long whare ouvert aux marchandises, le pataka, la pirogue double tirée */
function tradepost2(F: Fr, v: number) {
  const seed = 10660 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, PA.grass);
  F.box(1.96, 0.006, 0.6, 0, 0.012, 0.68, P0.sand);
  terrace(F, -0.1, -0.36, 1.5, 0.9, 0.08, seed, true);
  const T = F.sub(-0.1, 0.08, -0.36);
  whare(T, -0.12, -0.12, { wd: 0.42, d: 0.9, h: 0.2, open: true, ry: PI / 2 });
  // sous l'abri : les nattes chargées de marchandises, les rouleaux de tapa, les paniers d'ignames, les herminettes
  for (let k = 0; k < 3; k++) { T.box(0.22, 0.006, 0.18, -0.42 + k * 0.3, 0, -0.12, P1.mat); for (let j = 0; j < 4; j++) T.sphere(0.022, -0.46 + k * 0.3 + (j % 2) * 0.08, 0.02, -0.16 + Math.floor(j / 2) * 0.08, [0x8a6a3a, 0x9ab84a, P0.tapa][k]); }
  rolledMats(T, 0.48, 0.12, 0, 3);
  pataka(T, 0.58, -0.26, 0.3);
  palisade(T, [[-0.74, -0.44], [0.74, -0.44]], 0.28, 0.06, 6);
  paGate(T, -0.12, 0.44, 0.1, 0.4);
  // ceux qui échangent : le chef du marché, les voyageurs venus d'une autre île, les porteurs, les cochons qu'on troque
  for (const [x, z, r] of [[-0.3, 0.16, PI], [-0.1, 0.22, 2.8], [0.22, 0.16, -2.6]] as V3[]) T.fig(x, z, cloth(2, x * 20), r);
  for (const [x, z, r] of [[0.3, 0.42, PI], [0.46, 0.5, -2.4], [-0.44, 0.46, 2.4], [-0.6, 0.52, 1.2]] as V3[]) F.fig(x, z, cloth(2, x * 30), r);
  pig(F, 0.1, 0.48, 0.6); pig(F, 0.2, 0.56, 2.2, 0xd89a88);
  doubleCanoe(F, 0.3, 0.8, 0.2, 0.7, { sail: true });
  for (const [x, z, h] of [[0.88, -0.86, 0.76], [0.86, -0.2, 0.66], [-0.88, 0.7, 0.62]] as V3[]) palm(F, x, z, h);
  cocos(F, -0.66, 0.8, 6);
}

/** Maison des hôtes des pā (l'ambassade) : la grande maison à porche sur sa terrasse, les maisons des suites, les bannières des peuples amis */
function embassy2(F: Fr, v: number) {
  const seed = 10670 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, PA.grass);
  terrace(F, 0, -0.2, 1.64, 1.24, 0.1, seed, true);
  const T = F.sub(0, 0.1, -0.2);
  palisade(T, [[-0.16, 0.58], [-0.78, 0.58], [-0.78, -0.58], [0.78, -0.58], [0.78, 0.58], [0.16, 0.58]], 0.3, 0.1, 4);
  // la grande maison à porche, ses deux petites maisons des suites de part et d'autre
  whare(T, 0, -0.22, { wd: 0.5, d: 0.56, h: 0.26, porch: 0.16, eyes: true });
  for (const s of [-1, 1]) whare(T, s * 0.52, -0.28, { wd: 0.26, d: 0.34, h: 0.16 });
  // les bannières des peuples amis, la grande porte, le bol de kava de l'accueil, les hôtes
  const cols = [0x24466e, 0xb0683a, 0x4f7a5a, 0xd8b04a];
  for (let k = 0; k < 4; k++) banner(T, -0.54 + k * 0.36, 0.3, 0.58, cols[k]);
  paGate(T, 0, 0.58, 0.14, 0.5);
  kavaBowl(T, 0, 0.1, 4, 2);
  for (const [x, z, r] of [[0.36, 0.14, 2.6], [-0.4, 0.16, -2.4]] as V3[]) T.fig(x, z, cloth(2, x * 20), r);
  // les visiteurs qui arrivent par la mer, leur pirogue double tirée, la plage
  F.box(1.96, 0.006, 0.4, 0, 0.012, 0.78, P0.sand);
  doubleCanoe(F, -0.5, 0.8, -0.2, 0.7, { sail: true });
  for (const [x, z, r] of [[0.1, 0.76, PI], [0.24, 0.8, 3.0]] as V3[]) F.fig(x, z, cloth(1, x * 30), r);
  for (const [x, z, h] of [[0.9, 0.9, 0.7], [-0.9, -0.9, 0.74]] as V3[]) palm(F, x, z, h);
}
const COCO2 = 0x6a4a2a;

// ---------- Les derniers qui juraient : le refuge, la statue et le château d'eau de l'Industriel, l'enclos, l'écurie et la taverne du Moderne, le conseil, la statue et les remparts du Futuriste ----------

/** Fougère arborescente des vallées : le stipe sombre, la couronne de frondes qui retombent */
export function treeFern(F: Fr, u: number, w: number, h = 0.36, seed = 1) {
  F.cyl(0.012, 0.018, h, 5, u, 0, w, 0x4a3a2c);
  for (let k = 0; k < 6; k++) F.add(new THREE.BoxGeometry(0.2, 0.006, 0.05).translate(0.1, 0, 0).rotateZ(-0.35), u, h, w, k % 2 ? 0x4f8a3e : LEAF2, (k / 6) * PI * 2 + seed);
}

/** Toit papillon du Moderne : deux pans de lattes de bois lamellé jointives qui remontent vers les rives, la gouttière d'acier du creux */
export function butterfly(F: Fr, u: number, v: number, w: number, wd: number, d: number, rise: number, c = P4.glulam, ry = 0) {
  const G = F.sub(u, v, w, ry), L = Math.hypot(wd / 2, rise) + 0.03, a = Math.atan2(rise, wd / 2), n = Math.max(4, Math.round(d / 0.07));
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) G.add(new THREE.BoxGeometry(L, 0.014, d / n - 0.006).rotateZ(s * a), (s * wd) / 4, rise / 2, -d / 2 + (k + 0.5) * (d / n), k % 2 ? c : dark(c, 0.9));
  G.box(0.06, 0.03, d + 0.02, 0, -0.03, 0, P4.steel);
  for (const s of [-1, 1]) G.box(0.024, 0.024, d + 0.02, (s * wd) / 2, rise - 0.02, 0, dark(c, 0.7));
}

/** Toit à un pan de lattes de bois lamellé (le bas à +z, il monte vers −z), ses deux pannes d'acier */
export function slatRoof(F: Fr, u: number, v: number, w: number, wd: number, d: number, rise: number, c = P4.glulam, ry = 0) {
  const G = F.sub(u, v, w, ry), a = Math.atan2(rise, d), L = Math.hypot(rise, d) + 0.04, n = Math.max(4, Math.round(wd / 0.07));
  for (let k = 0; k < n; k++) G.add(new THREE.BoxGeometry(wd / n - 0.006, 0.014, L).rotateX(a), -wd / 2 + (k + 0.5) * (wd / n), rise / 2, 0, k % 2 ? c : dark(c, 0.9));
  for (const [z, y] of [[d / 2 - 0.03, 0.0], [-d / 2 + 0.03, rise]]) G.box(wd + 0.02, 0.02, 0.02, 0, y - 0.03, z, P4.steel);
}

/** Clôture de poteaux et de deux lisses le long d'une suite de points */
export function railFence(F: Fr, pts: [number, number][], h: number, post: number, rail: number, step = 0.22) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) F.box(0.018, h, 0.018, x0 + ((x1 - x0) * k) / n, 0, z0 + ((z1 - z0) * k) / n, post);
    for (const y of [h * 0.45, h * 0.85]) F.box(L, 0.012, 0.008, (x0 + x1) / 2, y, (z0 + z1) / 2, rail, a);
  }
  const [xe, ze] = pts[pts.length - 1];
  F.box(0.018, h, 0.018, xe, 0, ze, post);
}

/** Refuge de l'Industriel : le fare de basalte au haut toit de pandanus des sentiers de l'intérieur, sa véranda de tôle verte, la cascade et sa vasque, les fougères arborescentes, le poteau des sentiers, les randonneurs */
function alpine3(F: Fr, v: number) {
  const seed = 10600 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  for (let i = 0; i < 8; i++) { const h = (k: number) => hash2(i, k, seed); F.add(new THREE.DodecahedronGeometry(0.04 + h(1) * 0.05, 0).scale(1, 0.7, 1), -0.9 + h(2) * 0.5 + (i % 2) * 1.3, 0.02, i < 4 ? -0.9 + h(3) * 0.1 : 0.86 + h(3) * 0.08, i % 2 ? P0.basalt : P0.basaltL, h(4) * 3); }
  // le fare : murs de pierre sèche, bandeau de planches, haut toit de pandanus, la cheminée
  const hx = -0.3, hz = -0.4;
  F.box(0.92, 0.26, 0.56, hx, 0.012, hz, P0.basalt);
  for (let i = 0; i < 14; i++) { const h = (k: number) => hash2(i, k, seed + 1); F.box(0.1 + h(1) * 0.04, 0.05, 0.008, hx - 0.4 + (i % 7) * 0.13 + (i >= 7 ? 0.06 : 0), 0.05 + (i >= 7 ? 0.1 : 0), hz + 0.282, h(2) > 0.5 ? P0.basaltL : dark(P0.basalt, 0.8)); }
  F.box(0.94, 0.12, 0.58, hx, 0.27, hz, P0.post);
  for (let k = 0; k < 3; k++) F.box(0.95, 0.006, 0.59, hx, 0.29 + k * 0.035, hz, P0.postD);
  fareRoof(F, hx, 0.39, hz, 0.58, 0.42, 0.52, { c: P0.thatch });
  chimney(F, hx + 0.3, 0.6, hz - 0.1, 0.18);
  // la porte, les fenêtres à volets, la frise
  F.box(0.12, 0.24, 0.012, hx, 0.012, hz + 0.284, P1.carvedD);
  for (const x of [-0.28, 0.28]) win(F, hx + x, 0.12, hz + 0.284, P3.paintGreen, 0.07, 0.12);
  tapa(F, hx, 0.35, hz + 0.293, 0.9, 0.03);
  // la véranda : plancher, poteaux, toit de tôle verte, le banc, le sac et le cheval attaché
  F.box(0.92, 0.04, 0.24, hx, 0.012, hz + 0.4, P0.post);
  for (const x of [-0.44, -0.15, 0.15, 0.44]) lightPost(F.sub(0, 0.05, 0), hx + x, hz + 0.5, 0.3);
  ironRoof(F.sub(hx, 0.36, hz + 0.4), 0.96, 0.15, 0.07, P3.paintGreen);
  seat(F.sub(0, 0.05, 0), hx - 0.2, hz + 0.34, 0, P0.postD, 0.24);
  F.fig(hx - 0.24, hz + 0.36, cloth(3, 1), 0, true, 'idle', 0.05); F.fig(hx - 0.14, hz + 0.36, cloth(3, 3), 0, true, 'idle', 0.05);
  F.box(0.05, 0.07, 0.04, hx + 0.08, 0.05, hz + 0.34, 0x6a5a3a);
  horse(F, hx + 0.6, hz + 0.56, 0.3);
  // la cascade : la falaise de basalte, l'eau qui tombe, la vasque, les rochers
  F.box(0.34, 0.66, 0.2, 0.62, 0.012, -0.78, P0.basalt);
  F.box(0.24, 0.44, 0.14, 0.62, 0.66, -0.82, P0.basaltL);
  F.box(0.1, 0.62, 0.012, 0.62, 0.06, -0.672, 0xcfe4ec, 0, true);
  F.cyl(0.3, 0.32, 0.04, 10, 0.6, 0.012, -0.44, P0.basaltL); F.cyl(0.27, 0.27, 0.006, 10, 0.6, 0.05, -0.44, WATER);
  for (let i = 0; i < 4; i++) F.sphere(0.026, 0.52 + i * 0.05, 0.06, -0.62, 0xf4f8fa, 0.5);
  F.fig(0.52, -0.34, SKIN, 0.4, false, 'idle', 0.0); kid(F, 0.68, -0.38, cloth(3, 2), 2.6, 'cheer');
  // les fougères arborescentes, les gingembres rouges, les bananiers
  treeFern(F, 0.92, -0.5, 0.44, 1); treeFern(F, 0.3, -0.84, 0.4, 2); treeFern(F, -0.86, -0.1, 0.38, 3);
  for (const [x, z] of [[0.9, -0.16], [0.2, -0.6], [-0.86, 0.3]]) bush(F, x, z, 0.8, 0xd8384a);
  // le sentier de pierres, le poteau des sentiers sculpté et ses trois planches, les randonneurs et leurs sacs
  stonePath(F, [[hx, hz + 0.56], [-0.1, 0.4], [0.3, 0.6], [0.5, 0.9]], seed);
  carvedPost(F, 0.6, 0.4, 0.46, 0.016, true);
  for (const [y, a, c] of [[0.38, 0.5, P3.paintGreen], [0.32, -0.8, P3.lime], [0.26, 2.4, P3.paintRust]] as V3[]) F.add(new THREE.BoxGeometry(0.16, 0.035, 0.008).translate(0.08, 0, 0), 0.6, y, 0.4, c, a);
  for (const [x, z, k, r] of [[0.2, 0.56, 0, -2.4], [0.32, 0.66, 2, -2.6], [-0.06, 0.36, 4, 2.8]] as number[][]) { F.fig(x, z, cloth(3, k), r); F.box(0.05, 0.07, 0.035, x - Math.sin(r) * 0.03, 0.1, z - Math.cos(r) * 0.03, k ? P3.paintRust : P3.paintBlue, r); }
  // le pique-nique au belvédère : la natte, les calebasses, les cocos
  F.box(0.3, 0.004, 0.2, -0.56, 0.012, 0.5, P1.mat); gourds(F, -0.62, 0.5, 3, seed); cocos(F, -0.48, 0.52, 3);
  F.fig(-0.6, 0.62, cloth(3, 2), PI, true); F.fig(-0.42, 0.42, cloth(3, 0), -2, true);
  palm(F, -0.88, 0.86, 0.66); palm(F, 0.88, 0.3, 0.6);
}

/** Statue de l'Industriel : le navigateur de bronze vert-de-gris debout sur la proue d'une pirogue, la main tendue vers l'horizon, le compas d'étoiles au bras, sur un socle de chaux à frise de tapa, couvert de colliers de fleurs */
function statue3(F: Fr, v: number) {
  const seed = 10610 + v, BR = 0x4e7a64, BRD = 0x3a5c4c;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.box(0.72, 0.008, 0.72, 0, 0.012, 0, P1.coralD);
  for (let i = 0; i < 6; i++) F.box(0.004, 0.009, 0.72, -0.3 + i * 0.12, 0.012, 0, P1.coral);
  // le socle : basalte, chaux, corniche, frise de tapa, la plaque de cuivre
  F.box(0.42, 0.06, 0.42, 0, 0.02, -0.02, P0.basalt);
  F.box(0.34, 0.26, 0.34, 0, 0.08, -0.02, P3.lime);
  F.box(0.38, 0.03, 0.38, 0, 0.34, -0.02, P3.limeD);
  tapa(F, 0, 0.29, 0.152, 0.32, 0.03);
  F.box(0.14, 0.08, 0.006, 0, 0.14, 0.152, OIL);
  // la proue de bronze, sa figure qui se relève
  F.add(new THREE.CapsuleGeometry(0.05, 0.24, 2, 6).rotateX(PI / 2).scale(1, 0.55, 1), 0, 0.4, -0.02, BR);
  F.add(new THREE.BoxGeometry(0.02, 0.14, 0.03).rotateX(-0.4), 0, 0.46, 0.16, BRD);
  // le navigateur : jambes, pagne, torse, cape de plumes, tête au chignon, le bras tendu, le compas d'étoiles
  const G = F.sub(0, 0.42, -0.05, 0.3);
  for (const s of [-1, 1]) G.box(0.035, 0.16, 0.04, s * 0.03, 0, 0, BR);
  G.box(0.1, 0.05, 0.06, 0, 0.13, 0, BRD);
  G.box(0.1, 0.14, 0.06, 0, 0.17, 0, BR);
  G.box(0.13, 0.14, 0.02, 0, 0.16, -0.04, BRD);
  G.box(0.05, 0.06, 0.05, 0, 0.32, 0, BR); G.sphere(0.018, 0, 0.39, -0.02, BRD);
  G.add(new THREE.BoxGeometry(0.17, 0.026, 0.026).translate(0.085, 0, 0), 0.05, 0.28, 0.02, BR, -0.9, false, 0.35);
  G.box(0.026, 0.13, 0.026, -0.065, 0.16, 0.0, BR);
  G.add(new THREE.TorusGeometry(0.05, 0.008, 3, 10), -0.09, 0.2, 0.03, BRD, 0.4);
  // les colliers de fleurs posés sur le socle, les offrandes
  for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; F.sphere(0.014, Math.sin(a) * 0.15, 0.37, -0.02 + Math.cos(a) * 0.15, k % 2 ? 0xf2d870 : 0xd8384a); }
  for (let k = 0; k < 5; k++) F.sphere(0.012, -0.08 + k * 0.04, 0.09, 0.17, k % 2 ? 0xf6f0e0 : 0xd8384a);
  // les massifs aux coins, les bancs, les réverbères, les passants, le frangipanier
  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38]]) flowerBed(F, x, z, 0.16, 0.16, seed + x * 10);
  for (const x of [-0.3, 0.3]) { bench(F, x, 0.36, PI); gasLamp(F, x * 1.4, 0.18, 0.34); }
  F.fig(-0.32, 0.4, cloth(3, 1), PI, true); F.fig(0.14, 0.32, cloth(3, 4), PI * 0.9); kid(F, 0.22, 0.28, cloth(3, 2), 2.6, 'cheer');
  plumeria(F, 0.4, 0.4, 0.3, seed);
}

/** Château d'eau de l'Industriel : la cuve ronde de tôle ondulée rouillée sur un chevalet de bois, son toit conique en feuilles, l'échelle, l'impluvium qui la remplit, le lavoir au pied et ses laveuses */
function watertower3(F: Fr, v: number) {
  const seed = 10620 + v, TY = 0.6;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  // le chevalet : quatre jambes de bois, deux ceintures, les croix de Saint-André
  for (const s of [-1, 1]) for (const t of [-1, 1]) pole(F, [s * 0.22, 0, t * 0.22 - 0.1], [s * 0.16, TY, t * 0.16 - 0.1], 0.014, P0.post);
  for (const y of [0.2, 0.4]) { const r = 0.22 - (y / TY) * 0.06; for (const [a, b, c, d] of [[-r, -r, r, -r], [-r, r, r, r], [-r, -r, -r, r], [r, -r, r, r]]) pole(F, [a, y, b - 0.1], [c, y, d - 0.1], 0.008, P0.postD); }
  for (const s of [-1, 1]) { pole(F, [s * 0.22, 0.02, 0.12], [-s * 0.18, 0.4, 0.08], 0.006, P0.postD); pole(F, [0.22, 0.02, s * 0.22 - 0.1], [0.18, 0.4, -s * 0.18 - 0.1], 0.006, P0.postD); }
  F.box(0.44, 0.03, 0.44, 0, TY, -0.1, P0.postD);
  // la cuve de tôle ondulée : ses nervures, ses deux cerclages, le toit conique en feuilles, la girouette
  F.cyl(0.2, 0.2, 0.3, 12, 0, TY + 0.03, -0.1, P3.ironRust);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; F.box(0.01, 0.3, 0.008, Math.sin(a) * 0.202, TY + 0.03, -0.1 + Math.cos(a) * 0.202, dark(P3.ironRust, 0.78), a); }
  for (const y of [0.1, 0.24]) F.cyl(0.205, 0.205, 0.012, 12, 0, TY + 0.03 + y, -0.1, dark(P3.ironRust, 0.6));
  F.add(new THREE.ConeGeometry(0.23, 0.12, 12), 0, TY + 0.39, -0.1, P3.paintRust);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; pole(F, [Math.sin(a) * 0.23, TY + 0.33, -0.1 + Math.cos(a) * 0.23], [0, TY + 0.45, -0.1], 0.004, dark(P3.paintRust, 0.7)); }
  F.cyl(0.003, 0.003, 0.1, 4, 0, TY + 0.45, -0.1, P2.lashBlack); F.box(0.06, 0.02, 0.004, 0.02, TY + 0.52, -0.1, P2.lashBlack);
  // l'échelle, le tuyau qui descend vers le lavoir
  for (const s of [-1, 1]) F.box(0.008, TY + 0.3, 0.008, 0.21 + 0.03, 0, -0.1 + s * 0.04, P2.lashBlack);
  for (let k = 0; k < 9; k++) F.box(0.006, 0.006, 0.08, 0.24, 0.08 + k * 0.1, -0.1, P2.lashBlack);
  F.cyl(0.012, 0.012, TY + 0.03, 5, -0.12, 0, 0.02, P3.iron);
  // l'impluvium : l'appentis de tôle qui recueille la pluie, sa gouttière vers la cuve
  for (const [x, z] of [[-0.42, -0.42], [-0.42, -0.22], [-0.26, -0.42], [-0.26, -0.22]]) F.box(0.02, 0.3, 0.02, x, 0, z, P0.post);
  ironRoof(F.sub(-0.34, 0.3, -0.32), 0.2, 0.14, 0.06, P3.paintGreen);
  pole(F, [-0.24, 0.32, -0.32], [-0.16, TY + 0.3, -0.2], 0.008, P3.iron);
  waterTank(F, -0.34, -0.32, P3.paintGreen, 0.6);
  // le lavoir de chaux et ses laveuses, le linge qui sèche, le panier, les poules
  F.box(0.36, 0.06, 0.16, 0.06, 0.012, 0.28, P3.lime); F.box(0.32, 0.004, 0.12, 0.06, 0.07, 0.28, WATER);
  for (const [x, r] of [[-0.04, PI], [0.16, PI]] as [number, number][]) F.fig(x, 0.4, cloth(3, x * 10 + 2), r, true);
  F.fig(0.3, 0.3, cloth(3, 4), -1.6);
  clothesLine(F, -0.3, 0.3, 0.3, 0.26);
  K.wickerBasket(F.p, ...F.at(0.3, 0.42), P0.thatch, 0.9);
  hen(F, 0.36, 0.06, 1); hen(F, 0.4, 0.14, 2.4);
  flowerBed(F, -0.36, 0.08, 0.16, 0.14, seed); palm(F, 0.4, -0.4, 0.6);
}

/** Taverne du Moderne : le bar de plage ouvert sous un toit papillon de lattes de bois lamellé, son comptoir habillé de planches de surf, la terrasse aux parasols de pandanus, l'orchestre de ukulélés */
function tavern4(F: Fr, v: number) {
  const seed = 10630 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  // le plancher de lames, le mur du fond de béton blanc à frise de tapa
  F.box(0.86, 0.03, 0.56, 0, 0.012, -0.16, P4.glulam);
  for (let k = 0; k < 7; k++) F.box(0.004, 0.031, 0.56, -0.36 + k * 0.12, 0.012, -0.16, P4.glulamD);
  F.box(0.6, 0.26, 0.06, -0.08, 0.04, -0.41, P4.concrete);
  tapa(F, -0.08, 0.22, -0.378, 0.58, 0.04);
  // les poteaux lamellés, le toit papillon, la guirlande
  for (const x of [-0.4, 0, 0.4]) for (const z of [-0.4, 0.08]) F.box(0.03, 0.34, 0.03, x, 0.04, z, P4.glulamD);
  butterfly(F, 0, 0.4, -0.16, 0.92, 0.64, 0.12);
  for (let k = 0; k < 6; k++) F.sphere(0.012, -0.38 + k * 0.15, 0.34 - Math.sin((k / 5) * PI) * 0.03, 0.1, k % 2 ? 0xf2d870 : 0xd8784a, 1, true);
  // le comptoir habillé de planches de surf, les bouteilles, le barman, les tabourets et les buveurs
  F.box(0.42, 0.11, 0.07, -0.1, 0.04, -0.18, P4.glulamD);
  for (let k = 0; k < 4; k++) F.add(new THREE.CapsuleGeometry(0.03, 0.06, 2, 5).scale(1, 1, 0.2), -0.26 + k * 0.1, 0.1, -0.142, [0xf4f0e8, 0xe0b04a, 0x3e6aa8, 0xd8786c][k]);
  F.box(0.46, 0.012, 0.09, -0.1, 0.15, -0.18, P4.glulam);
  for (let k = 0; k < 6; k++) F.cyl(0.007, 0.007, 0.04, 4, -0.3 + k * 0.08, 0.2, -0.36, k % 2 ? 0x6a9a5a : 0xc8a050);
  F.box(0.5, 0.01, 0.04, -0.08, 0.19, -0.37, P4.glulamD);
  F.fig(-0.1, -0.28, cloth(4, 1), 0, false, 'idle', 0.04);
  for (const x of [-0.26, -0.1, 0.06]) F.cyl(0.004, 0.006, 0.07, 4, x, 0.04, -0.08, P4.steel);
  F.fig(-0.26, -0.07, cloth(4, 2), PI, true, 'idle', 0.04); F.fig(0.06, -0.07, cloth(4, 3), PI, true, 'idle', 0.04);
  // l'orchestre de ukulélés sur l'estrade
  F.box(0.2, 0.03, 0.18, 0.3, 0.04, -0.28, P4.glulamD);
  for (const [x, z, r] of [[0.26, -0.3, 0.4], [0.36, -0.24, -0.4]] as V3[]) { F.fig(x, z, cloth(4, x * 10), r, true, 'idle', 0.07); F.box(0.05, 0.016, 0.02, x + 0.01, 0.15, z + 0.03, 0xc8904a, r); }
  // la terrasse : tables, parasols de pandanus, convives
  for (const [x, z] of [[-0.28, 0.3], [0.1, 0.34]]) {
    F.cyl(0.05, 0.05, 0.006, 8, x, 0.08, z, P4.glulam); F.cyl(0.005, 0.005, 0.08, 4, x, 0.012, z, P4.steel);
    F.cyl(0.005, 0.005, 0.3, 4, x, 0.012, z, P4.glulamD); F.add(new THREE.ConeGeometry(0.13, 0.06, 8), x, 0.33, z, P0.thatch);
    F.add(new THREE.ConeGeometry(0.135, 0.02, 8), x, 0.3, z, P0.thatchD);
    F.fig(x - 0.08, z, cloth(4, x * 10 + 1), PI / 2, true); F.fig(x + 0.08, z, cloth(4, x * 10 + 3), -PI / 2, true);
  }
  surfboards(F, 0.4, 0.3, -0.3, 3);
  bike(F, 0.36, 0.44, P3.paintBlue, 0.2);
  modernLamp(F, -0.44, 0.44, 0.36);
  palm(F, 0.44, -0.44, 0.62); bush(F, -0.44, 0.1, 0.8, 0xd8384a); plumeria(F, 0.42, 0.06, 0.28, seed);
}

/** Enclos du Moderne : le parc à cochons et à chèvres, son abri au toit papillon de lattes sur poteaux lamellés, la souille, les auges, la citerne et ses panneaux solaires, l'éleveur et son quad */
function pen4(F: Fr, v: number) {
  const seed = 10640 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  railFence(F, [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.6], [0.2, 0.6]], 0.16, P4.glulamD, P4.glulam);
  railFence(F, [[-0.1, 0.6], [-0.9, 0.6], [-0.9, -0.9]], 0.16, P4.glulamD, P4.glulam);
  F.box(1.76, 0.006, 1.46, 0, 0.012, -0.15, 0x9a8a5a);
  // l'abri : dalle de béton, poteaux lamellés, toit papillon, les cases de paille
  F.box(0.9, 0.03, 0.44, -0.36, 0.012, -0.62, P4.concreteD);
  for (const x of [-0.78, -0.36, 0.06]) for (const z of [-0.8, -0.44]) F.box(0.03, 0.32, 0.03, x, 0.04, z, P4.glulamD);
  butterfly(F, -0.36, 0.36, -0.62, 0.92, 0.48, 0.12);
  F.box(0.88, 0.14, 0.03, -0.36, 0.04, -0.82, P4.concrete);
  for (const x of [-0.57, -0.15]) F.box(0.02, 0.12, 0.36, x, 0.04, -0.62, P4.glulamD);
  for (const [x, z] of [[-0.7, -0.66], [-0.3, -0.7], [0.0, -0.64]]) F.box(0.14, 0.03, 0.12, x, 0.04, z, HAY);
  // la souille, les cochons, les chèvres qui grimpent sur la bille de bois
  F.cyl(0.24, 0.26, 0.008, 9, 0.4, 0.012, -0.2, 0x6a5440);
  for (const [x, z, r] of [[0.32, -0.16, 0.4], [0.5, -0.26, 2.2], [0.44, 0.0, -1.2], [-0.1, -0.2, 1.6], [0.1, 0.1, 3.0]] as V3[]) pig(F, x, z, r);
  F.add(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6).rotateZ(PI / 2), -0.5, 0.04, 0.2, P0.post, 0.3);
  for (const [x, z, r, c] of [[-0.56, 0.22, 0.3, 0xe8e0d0], [-0.4, 0.16, 2.6, 0x8a6a4a], [-0.7, 0.36, 1.2, 0xe8e0d0], [-0.3, 0.36, -1, 0x4a3a2c]] as number[][]) goat(F, x, z, r, c);
  // les auges, la citerne et ses panneaux solaires, la pompe
  for (const [x, z] of [[0.3, 0.3], [-0.06, 0.4]]) { F.box(0.24, 0.05, 0.07, x, 0.012, z, P4.concreteD); F.box(0.2, 0.004, 0.05, x, 0.06, z, 0x9a7a4a); }
  waterTank(F, 0.74, -0.7, P4.glulamD, 1);
  for (let k = 0; k < 3; k++) F.add(new THREE.BoxGeometry(0.16, 0.008, 0.12).rotateX(-0.5), 0.72 - k * 0.18 + 0.18, 0.12, -0.36, P4.solar);
  // l'éleveur, l'enfant, le quad à la barrière, les arbres à pain, le chien
  F.fig(0.0, 0.0, cloth(4, 2), 2.4); kid(F, -0.2, 0.48, cloth(4, 1), 2.8, 'cheer');
  const Q = F.sub(0.04, 0.012, 0.8, 0.3);
  Q.box(0.14, 0.05, 0.08, 0, 0.04, 0, 0xc8502a); for (const [x, z] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) Q.cyl(0.025, 0.025, 0.02, 6, x, 0.0, z, 0x2a2826);
  Q.box(0.04, 0.03, 0.06, -0.03, 0.09, 0, 0x2a2826);
  dog(F, 0.22, 0.76, 1.2);
  breadfruit(F, 0.82, 0.86, 0.5, seed); breadfruit(F, -0.82, 0.86, 0.46, seed + 1);
  for (const x of [-0.5, 0.5]) modernLamp(F, x, 0.7, 0.34);
}

/** Écurie du Moderne : la longue écurie de béton blanc aux boxes de bois, son toit à un pan de lattes sur côtes de bois lamellé dressées, le manège de sable, ses barres, les cavaliers, le van */
function stable4(F: Fr, v: number) {
  const seed = 10650 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // l'écurie : socle, murs bas de béton, les portes des boxes, les têtes des chevaux
  F.box(1.5, 0.03, 0.42, -0.1, 0.012, -0.7, P4.concreteD);
  F.box(1.44, 0.22, 0.04, -0.1, 0.04, -0.9, P4.concrete);
  for (const s of [-1, 1]) F.box(0.04, 0.22, 0.4, -0.1 + s * 0.72, 0.04, -0.72, P4.concrete);
  for (let k = 0; k < 6; k++) {
    const x = -0.7 + k * 0.24;
    F.box(0.16, 0.14, 0.02, x, 0.04, -0.52, P4.glulamD);
    F.box(0.16, 0.01, 0.024, x, 0.11, -0.52, P4.glulam);
    if (k % 2 === 0) { F.box(0.04, 0.06, 0.08, x, 0.16, -0.5, 0x7a5238); F.box(0.03, 0.03, 0.05, x, 0.2, -0.45, 0x7a5238); }
  }
  // les côtes de bois lamellé dressées et le toit à un pan de lattes
  for (let k = 0; k < 5; k++) { const x = -0.8 + k * 0.35; F.box(0.035, 0.46, 0.03, x, 0.04, -0.94, P4.glulamD); pole(F, [x, 0.5, -0.94], [x, 0.36, -0.44], 0.014, P4.glulamD); }
  slatRoof(F, -0.1, 0.36, -0.7, 1.6, 0.56, 0.14);
  tapa(F, -0.1, 0.22, -0.878, 1.4, 0.03, PI);
  // le manège : sable, lisses blanches, barres d'obstacles, cavaliers
  F.box(1.3, 0.006, 0.9, -0.1, 0.012, 0.26, 0xd8c8a0);
  railFence(F, [[-0.75, -0.19], [-0.75, 0.71], [0.55, 0.71], [0.55, -0.19]], 0.12, P4.concrete, P4.concrete, 0.26);
  for (const [x, z, a] of [[-0.4, 0.2, 0.3], [0.2, 0.4, -0.5]] as V3[]) { const G = F.sub(x, 0.012, z, a); for (const s of [-1, 1]) G.box(0.02, 0.14, 0.02, s * 0.12, 0, 0, P4.concrete); for (const y of [0.06, 0.11]) G.box(0.24, 0.012, 0.012, 0, y, 0, y > 0.1 ? 0xd8484a : P4.concrete); }
  for (const [x, z, r, c] of [[-0.1, 0.0, 0.4, 0x7a5238], [0.3, 0.1, 2.6, 0x3a2a22], [-0.5, 0.5, -0.6, 0xb08860]] as number[][]) { horse(F, x, z, r, c); F.fig(x - Math.cos(r) * 0.01, z + Math.sin(r) * 0.01, cloth(4, x * 10), r - PI / 2, true, 'idle', 0.14); }
  F.fig(0.44, 0.6, cloth(4, 2), 2.4); F.fig(0.6, 0.78, cloth(4, 3), 2.6);
  // le foin, la citerne, le van et la voiture, les arbres, les lampadaires
  for (const [x, z] of [[0.8, -0.6], [0.86, -0.4], [0.74, -0.46]]) F.cyl(0.06, 0.06, 0.08, 8, x, 0.012, z, HAY);
  waterTank(F, -0.88, -0.36, P4.glulamD, 0.8);
  F.box(0.22, 0.14, 0.12, 0.8, 0.04, 0.2, P4.concrete); for (const s of [-1, 1]) F.cyl(0.03, 0.03, 0.02, 6, 0.8 + s * 0.06, 0.012, 0.27, 0x2a2826);
  car(F, 0.8, 0.5, PI / 2, P3.paintBlue);
  breadfruit(F, -0.88, 0.86, 0.5, seed); palm(F, 0.88, 0.88, 0.64); palm(F, -0.88, -0.1, 0.6);
  for (const x of [-0.9, 0.9]) modernLamp(F, x, -0.16, 0.36);
}

/** Abri du Futuriste : une demi-coque tressée nacrée couchée, ouverte devant, ses côtes, son liseré de néon */
export function vault(F: Fr, u: number, w: number, len: number, R: number, H: number, ry = 0) {
  const G = F.sub(u, 0.012, w, ry);
  shell(G, 0, 0, 0, len, [[R, 0], [R * 0.94, H * 0.5], [R * 0.6, H * 0.9], [0, H]], P5.weave, { segs: 3 });
  for (let k = 0; k <= 4; k++) G.add(new THREE.TorusGeometry(R * 0.98, 0.008, 3, 8, PI).scale(1, H / R, 1).rotateY(PI / 2), -len / 2 + (k * len) / 4, 0, 0, P5.shellD);
  G.box(len + 0.1, 0.01, 0.01, 0, H * 0.5, R * 0.96, P5.neon, 0, 'neon');
}

/** Enclos du Futuriste : les prés courbes aux clôtures de lamelles de nacre, l'abri en demi-coque, les auges d'algues qui luisent, le drone qui distribue le grain */
function pen5(F: Fr, v: number) {
  const seed = 10660 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // deux prés ronds, leurs clôtures de lamelles de nacre et leur liseré de lumière
  for (const [x, z, r] of [[-0.4, 0.2, 0.56], [0.5, -0.1, 0.42]]) {
    F.cyl(r - 0.02, r - 0.02, 0.004, 14, x, 0.012, z, 0x7aa85a);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; F.cyl(0.012, 0.014, 0.16, 5, x + Math.sin(a) * r, 0.012, z + Math.cos(a) * r, P5.shellD); }
    for (const [y, c] of [[0.06, P5.shell], [0.11, P5.weave]] as [number, number][]) F.add(new THREE.TorusGeometry(r, 0.012, 3, 18).rotateX(PI / 2).scale(1, 2.2, 1), x, y, z, c);
    F.add(new THREE.TorusGeometry(r, 0.004, 3, 18).rotateX(PI / 2), x, 0.17, z, P5.neon, 0, 'neon');
  }
  // l'abri en demi-coque, la paille, les cochons et les chèvres
  vault(F, -0.3, -0.72, 0.9, 0.2, 0.22);
  for (const [x, z] of [[-0.56, -0.7], [-0.1, -0.68]]) F.box(0.16, 0.03, 0.12, x, 0.012, z, HAY);
  for (const [x, z, r] of [[-0.5, 0.2, 0.4], [-0.3, 0.36, 2.2], [-0.2, 0.06, -1.2], [-0.6, 0.0, 3.0]] as V3[]) pig(F, x, z, r, 0xd8a8a0);
  for (const [x, z, r, c] of [[0.4, -0.1, 0.3, 0xe8e0d0], [0.6, 0.0, 2.6, 0x8a6a4a], [0.5, -0.3, 1.2, 0xe8e0d0]] as number[][]) goat(F, x, z, r, c);
  // les auges d'algues qui luisent, le drone au grain, la citerne d'eau de pluie en coque
  for (const [x, z] of [[-0.4, 0.5], [0.5, 0.18]]) { F.box(0.22, 0.04, 0.06, x, 0.012, z, P5.shellD); F.box(0.2, 0.006, 0.04, x, 0.05, z, P5.algae, 0, true); }
  F.box(0.07, 0.02, 0.07, 0.0, 0.42, 0.3, P5.shellD); for (const s of [-1, 1]) F.box(0.12, 0.003, 0.012, 0.0, 0.442, 0.3, P5.shellD, (s * PI) / 4);
  for (let k = 0; k < 4; k++) F.sphere(0.006, 0.0, 0.36 - k * 0.07, 0.3, HAY);
  nacreShell(F, 0.66, 0.012, -0.72, 0.0, 0.14, 0.22, P5.shell, { neon: false });
  // l'éleveuse, l'enfant, les lanternes, les coraux, l'arbre à pain, les cocotiers
  F.fig(0.1, 0.2, cloth(5, 2), 2.2); kid(F, 0.2, 0.7, cloth(5, 4), 2.6, 'cheer');
  for (const [x, z] of [[-0.9, 0.9], [0.2, 0.9], [0.9, 0.5]]) shellLamp(F, x, z, 0.3);
  coralGarden(F, 0.7, 0.8, 0.1, seed, 6);
  breadfruit(F, 0.88, -0.86, 0.5, seed); palm(F, -0.88, -0.3, 0.64); palm(F, 0.3, -0.88, 0.6);
}

/** Écurie du Futuriste : la longue voûte de nacre tressée aux portes de verre perle, le manège rond cerclé de néon, les cavaliers, l'abreuvoir d'algues */
function stable5(F: Fr, v: number) {
  const seed = 10670 + v;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // la voûte des boxes : demi-coque fermée derrière, les portes de verre perle, les chevaux qui passent la tête
  F.box(1.5, 0.02, 0.5, -0.1, 0.012, -0.66, P5.shellD);
  vault(F, -0.1, -0.7, 1.4, 0.26, 0.34);
  for (let k = 0; k < 5; k++) {
    const x = -0.66 + k * 0.28;
    F.box(0.16, 0.16, 0.01, x, 0.032, -0.46, P5.pearlGlass, 0, true);
    if (k % 2 === 0) { F.box(0.04, 0.06, 0.08, x, 0.15, -0.42, 0x7a5238); F.box(0.03, 0.03, 0.05, x, 0.19, -0.37, 0x7a5238); }
  }
  // le manège rond : sable, lisses de nacre, l'anneau de néon, les cavaliers, la tribune basse
  F.cyl(0.58, 0.58, 0.006, 16, 0.1, 0.012, 0.3, 0xe0d4b8);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * PI * 2; F.box(0.02, 0.12, 0.02, 0.1 + Math.sin(a) * 0.6, 0.012, 0.3 + Math.cos(a) * 0.6, P5.shellD); }
  for (const y of [0.07, 0.12]) F.add(new THREE.TorusGeometry(0.6, 0.006, 3, 20).rotateX(PI / 2), 0.1, y, 0.3, y > 0.1 ? P5.neon : P5.shell, 0, y > 0.1 ? 'neon' : false);
  for (const [x, z, r, c] of [[-0.1, 0.2, 0.4, 0x7a5238], [0.3, 0.5, 2.6, 0x3a2a22], [0.2, 0.0, -1.2, 0xb08860]] as number[][]) { horse(F, x, z, r, c); F.fig(x, z, cloth(5, x * 10), r - PI / 2, true, 'idle', 0.14); }
  F.fig(0.1, 0.3, cloth(5, 2), 1.2);
  for (let k = 0; k < 3; k++) { F.box(0.4, 0.04 + k * 0.03, 0.08, 0.82, 0.012, -0.0 + k * 0.08, P5.shell, -PI / 2); }
  for (const [x, z] of [[0.82, 0.04], [0.8, 0.14]]) F.fig(x, z, cloth(5, x * 7), -PI / 2, true, 'idle', 0.06);
  // l'abreuvoir d'algues, la réserve de foin en coque, l'aire du drone, les lanternes, les cocotiers
  F.box(0.3, 0.05, 0.08, -0.7, 0.012, -0.2, P5.shellD); F.box(0.28, 0.006, 0.06, -0.7, 0.06, -0.2, P5.algae, 0, true);
  for (const [x, z] of [[0.82, -0.6], [0.72, -0.44]]) F.cyl(0.06, 0.06, 0.08, 8, x, 0.012, z, HAY);
  dronePad(F, -0.66, 0.66, 0.2, [[0.0, 0.0]], P1.nightBlue);
  for (const [x, z] of [[-0.9, 0.1], [-0.3, 0.92], [0.9, 0.9]]) shellLamp(F, x, z, 0.32);
  coralGarden(F, 0.86, 0.6, 0.08, seed, 5);
  palm(F, -0.88, -0.86, 0.66); palm(F, 0.88, -0.86, 0.62);
}

/** Conseil du Futuriste : le grand fale rond de nacre, ses colonnes, son toit-lentille tressé aux côtes visibles et à la lanterne de verre perle, les chefs assis en cercle autour de l'anneau d'étoiles */
function senate5(F: Fr, v: number) {
  const seed = 10680 + v, Z = -0.18, R = 0.62, H = 0.36;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, GRASS);
  // la plate-forme : gradin de basalte, dalle de nacre, les marches de devant
  F.cyl(R + 0.12, R + 0.14, 0.06, 16, 0, 0.012, Z, P0.basalt);
  F.cyl(R + 0.06, R + 0.06, 0.04, 16, 0, 0.07, Z, P5.shellD);
  for (let k = 0; k < 3; k++) F.box(0.44, 0.03 * (3 - k), 0.07, 0, 0.012, Z + R + 0.14 + k * 0.07, P5.shell);
  // les colonnes de nacre, leur bague de néon
  for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2 + 0.11; F.cyl(0.016, 0.02, H, 5, Math.sin(a) * R, 0.11, Z + Math.cos(a) * R, P5.shell); if (k % 2) F.cyl(0.022, 0.022, 0.01, 5, Math.sin(a) * R, 0.3, Z + Math.cos(a) * R, P5.neon, 'neon'); }
  // le toit-lentille tressé : le rebord, les côtes de nacre du rebord au faîte, les rangs du tressage, la lanterne de verre perle
  const y0 = 0.11 + H;
  shell(F, 0, y0, Z, 0, [[R + 0.12, 0], [R + 0.04, 0.08], [R * 0.6, 0.2], [R * 0.2, 0.27], [0, 0.28]], P5.weave, { segs: 16 });
  shell(F, 0, y0 - 0.02, Z, 0, [[R + 0.13, 0], [R + 0.13, 0.024]], P5.shellD, { segs: 16 });
  for (const [f, c] of [[0.3, dark(P5.weave, 0.86)], [0.62, dark(P5.weave, 0.9)]] as [number, number][]) { const rr = (R + 0.04) * (1 - f) + R * 0.6 * f; F.add(new THREE.TorusGeometry(rr + 0.006, 0.006, 3, 16).rotateX(PI / 2), 0, y0 + 0.08 + f * 0.12, Z, c); }
  for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2; pole(F, [Math.sin(a) * (R + 0.12), y0 + 0.004, Z + Math.cos(a) * (R + 0.12)], [Math.sin(a) * R * 0.6, y0 + 0.204, Z + Math.cos(a) * R * 0.6], 0.007, P5.shellD); pole(F, [Math.sin(a) * R * 0.6, y0 + 0.204, Z + Math.cos(a) * R * 0.6], [Math.sin(a) * 0.06, y0 + 0.282, Z + Math.cos(a) * 0.06], 0.006, P5.shellD); }
  F.cyl(0.08, 0.1, 0.06, 8, 0, y0 + 0.27, Z, P5.pearlGlass, true); F.sphere(0.03, 0, y0 + 0.36, Z, P5.neon2, 1, true);
  // dedans : le cercle des chefs sur leurs nattes, l'anneau d'étoiles qui flotte, le bol de kava
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; F.box(0.06, 0.004, 0.08, Math.sin(a) * 0.4, 0.11, Z + Math.cos(a) * 0.4, P1.mat, a); F.fig(Math.sin(a) * 0.4, Z + Math.cos(a) * 0.4, k % 3 ? cloth(5, k) : P1.nightBlue, a + PI, true, 'idle', 0.11); }
  F.add(new THREE.TorusGeometry(0.16, 0.008, 3, 16).rotateX(PI / 2), 0, 0.3, Z, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.1, 0.005, 3, 12).rotateX(PI / 2 - 0.5), 0, 0.3, Z, P5.neon2, 0, true);
  F.cyl(0.05, 0.03, 0.04, 8, 0, 0.11, Z, P1.carved);
  // devant : l'allée de nacre, les mâts aux voiles en pince de crabe, les visiteurs, les lanternes, les coraux, les cocotiers
  F.box(0.3, 0.006, 0.5, 0, 0.012, 0.76, P5.shell);
  for (const s of [-1, 1]) { bigSail(F, s * 0.42, 0.012, 0.66, 0.5, 0.3, s > 0 ? 0.4 : PI - 0.4); shellLamp(F, s * 0.22, 0.86, 0.3); coralGarden(F, s * 0.72, 0.72, 0.1, seed + s, 5); }
  for (const [x, z, k, r] of [[-0.1, 0.7, 1, PI], [0.08, 0.86, 3, 2.8], [0.5, 0.92, 2, -2.6]] as number[][]) F.fig(x, z, cloth(5, k), r);
  palm(F, -0.9, -0.86, 0.66); palm(F, 0.9, -0.8, 0.62); palm(F, 0.92, 0.2, 0.58);
}

/** Statue du Futuriste : la navigatrice de nacre qui tient haut l'étoile de lumière, l'anneau du compas d'étoiles dressé derrière elle, sur un socle de basalte au milieu d'un bassin cerclé de néon */
function statue5(F: Fr, v: number) {
  const seed = 10690 + v;
  F.box(0.96, 0.012, 0.96, 0, 0, 0, GRASS);
  F.cyl(0.4, 0.42, 0.04, 14, 0, 0.012, -0.04, P5.shellD); F.cyl(0.37, 0.37, 0.006, 14, 0, 0.05, -0.04, WATER);
  starRing(F, 0, 0.056, -0.04, 0.38, 0.005);
  coralGarden(F.sub(0, 0.05, 0), -0.22, 0.1, 0.07, seed, 5);
  // le socle de basalte à bandeau de verre perle, l'anneau dressé
  F.cyl(0.1, 0.12, 0.2, 8, 0, 0.05, -0.06, P0.basalt); F.cyl(0.104, 0.104, 0.03, 8, 0, 0.16, -0.06, P5.pearlGlass, true);
  F.add(new THREE.TorusGeometry(0.22, 0.014, 4, 16), 0, 0.52, -0.16, P5.shellD);
  F.add(new THREE.TorusGeometry(0.22, 0.005, 3, 16), 0, 0.52, -0.15, P5.neon, 0, 'neon');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; F.sphere(0.01, Math.cos(a) * 0.22, 0.52 + Math.sin(a) * 0.22, -0.14, P5.neon2, 1, true); }
  // la navigatrice : robe de nacre tressée, ses liserés, les bras levés, l'étoile au-dessus
  const G = F.sub(0, 0.25, -0.06);
  G.cyl(0.03, 0.07, 0.2, 6, 0, 0, 0, P5.shell);
  G.cyl(0.072, 0.072, 0.008, 6, 0, 0.02, 0, P5.neon, 'neon');
  G.box(0.08, 0.1, 0.05, 0, 0.2, 0, P5.shell); G.box(0.05, 0.06, 0.05, 0, 0.31, 0, P5.shellD); G.sphere(0.018, 0, 0.38, -0.02, P5.shellD);
  for (const s of [-1, 1]) G.add(new THREE.BoxGeometry(0.022, 0.16, 0.022).translate(0, 0.08, 0), s * 0.05, 0.27, 0, P5.shell, 0, false, -s * 0.35);
  G.sphere(0.04, 0, 0.5, 0, P5.neon2, 1, true);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; G.add(new THREE.ConeGeometry(0.012, 0.05, 3), Math.sin(a) * 0.05, 0.5 + Math.cos(a) * 0.05, 0, P5.neon2, 0, true, -a); }
  // le pourtour : lanternes, banc de nacre, visiteurs, enfant, cocotier
  for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42]]) shellLamp(F, x, z, 0.28);
  seat(F, 0.0, 0.44, PI, P5.shell, 0.26); F.fig(-0.06, 0.46, cloth(5, 1), PI, true); F.fig(0.3, 0.3, cloth(5, 3), 2.6); kid(F, 0.2, 0.36, cloth(5, 4), 2.4, 'cheer');
  palm(F, 0.42, -0.2, 0.56);
}

// ---------- Les remparts du Futuriste (mêmes raccords, WALK et TOWER_R de l'âge 5) ----------

/**
 * Bras du Futuriste, du centre (x = 0) au bord (x = 0,5) : socle de basalte et assises de blocs au pied, mur de nacre tressée
 * à lamelles dressées, bande de verre perle, parapet du dehors (+z) à merlons arrondis de nacre percés de fentes de lumière,
 * passerelle de nacre au dedans (WALK : y 0,675, z −0,1) et son liseré de néon, bac d'algues au pied
 */
function arm5(G: Fr, side: number) {
  const h = (i: number, k: number) => hash2(i, k + side * 7, 93), wk = WALK[5];
  G.box(0.5, 0.08, 0.36, 0.25, 0, 0.0, P0.basalt);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const w = 0.115, x = 0.065 + i * 0.125 + (r ? 0.06 : 0);
    if (x + w / 2 > 0.5) continue;
    G.box(w, 0.07, 0.01, x, 0.08 + r * 0.076, 0.13, [P0.basaltL, 0x7d776e, P1.coralD][(i + r * 2 + Math.floor(h(i, r) * 2)) % 3]);
  }
  G.box(0.5, wk.y - 0.08, 0.25, 0.25, 0.08, 0.0, P5.weave);
  // dehors : les rangs sombres du tressage, les lamelles de nacre dressées en saillie, la bande de verre perle, la frise de tapa
  for (const y of [0.24, 0.34, 0.5]) G.box(0.5, 0.012, 0.006, 0.25, y, 0.127, dark(P5.weave, 0.8));
  for (let i = 0; i < 4; i++) G.box(0.044, wk.y - 0.24, 0.034, 0.0625 + i * 0.125, 0.22, 0.14, i % 2 ? P5.shell : P5.shellD);
  G.box(0.5, 0.07, 0.008, 0.25, 0.39, 0.128, P5.pearlGlass, 0, true);
  tapa(G, 0.25, 0.57, 0.13, 0.5, 0.04);
  // dedans : les rangs du tressage, deux hublots de verre perle sous la passerelle
  for (const y of [0.2, 0.42]) G.box(0.5, 0.012, 0.006, 0.25, y, -0.127, dark(P5.weave, 0.8));
  for (const x of [0.12, 0.38]) G.add(new THREE.CircleGeometry(0.045, 8).rotateY(PI), x, 0.31, -0.128, P5.pearlGlass, 0, true);
  // la passerelle de nacre au dedans, son liseré de néon
  G.box(0.5, 0.02, 0.24, 0.25, wk.y - 0.02, -0.09, P5.shellD);
  G.box(0.5, 0.006, 0.006, 0.25, wk.y - 0.03, -0.212, P5.neon, 0, 'neon');
  // le parapet, son liseré, les deux merlons arrondis et leurs fentes de lumière
  G.box(0.5, 0.1, 0.09, 0.25, wk.y, 0.08, P5.weave);
  G.box(0.5, 0.008, 0.094, 0.25, wk.y + 0.1, 0.08, P5.neon, 0, 'neon');
  for (const x of [0.12, 0.38]) {
    G.box(0.11, 0.06, 0.09, x, wk.y + 0.1, 0.08, P5.shell);
    G.add(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 6, 1, false, -PI / 2, PI).rotateX(PI / 2), x, wk.y + 0.16, 0.08, P5.shell);
    G.box(0.014, 0.08, 0.094, x, wk.y + 0.08, 0.08, P5.neon2, 0, true);
  }
  // au pied du dehors : le bac d'algues, un bras sur deux une touffe de fougères et des fleurs
  G.box(0.5, 0.04, 0.05, 0.25, 0.0, 0.205, P5.shellD); G.box(0.48, 0.006, 0.04, 0.25, 0.04, 0.205, P5.algae, 0, true);
  if (h(0, 9) > 0.45) { const x = 0.08 + h(1, 9) * 0.3; G.sphere(0.045, x, 0.04, 0.21, 0x4f8a3e, 0.8); G.sphere(0.03, x + 0.05, 0.04, 0.21, LEAF2, 0.7); G.sphere(0.014, x + 0.02, 0.09, 0.22, 0xc8387a); }
  // au dedans : la rampe de marches (est, nord) ou une lanterne de coquillage et un banc de nacre
  if (side === WALL_E || side === WALL_N) for (let k = 0; k < 5; k++) G.box(0.12, 0.13 * (k + 1), 0.05, 0.3, 0, -0.2 - (4 - k) * 0.05, P5.shellD);
  else { shellLamp(G, 0.3, -0.18, 0.3); G.box(0.2, 0.05, 0.06, 0.2, 0, -0.2, P5.shell); }
}

/** Nœud du Futuriste : pilier de nacre à lanterne en ligne droite, ailleurs bastion rond tressé à plate-forme, voile, sentinelle et drapeau */
function node5(G: Fr, k: NodeKind, S: Sway) {
  if (k === 'straight') {
    G.box(0.26, 0.08, 0.38, 0, 0, 0.0, P0.basalt);
    G.box(0.22, 0.72, 0.32, 0, 0.08, 0.0, P5.weave);
    G.box(0.04, 0.5, 0.006, 0, 0.16, 0.162, P5.pearlGlass, 0, true);
    for (const y of [0.12, 0.7]) G.box(0.224, 0.02, 0.324, 0, y, 0.0, P5.shellD);
    tapa(G, 0, 0.6, 0.162, 0.2, 0.035);
    G.box(0.25, 0.02, 0.35, 0, 0.8, 0.0, P5.shellD);
    shellLamp(G.sub(0, 0.82, 0), 0, 0, 0.14);
    return;
  }
  const r = 0.2;
  G.cyl(r + 0.04, r + 0.05, 0.08, 10, 0, 0, 0, P0.basalt);
  G.cyl(r, r, 0.72, 10, 0, 0.08, 0, P5.weave);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; G.box(0.03, 0.58, 0.02, Math.sin(a) * (r + 0.004), 0.12, Math.cos(a) * (r + 0.004), P5.shell, a); }
  G.cyl(r + 0.008, r + 0.008, 0.05, 10, 0, 0.42, 0, P5.pearlGlass, true);
  G.cyl(r + 0.05, r + 0.05, 0.03, 10, 0, 0.8, 0, P5.shellD);
  G.add(new THREE.TorusGeometry(r + 0.04, 0.005, 3, 10).rotateX(PI / 2), 0, 0.9, 0, P5.neon, 0, 'neon');
  bigSail(G, -0.06, 0.83, -0.06, 0.5, 0.3, 0.8);
  G.fig(0.1, 0.12, P1.nightBlue, 0.4, false, 'idle', 0.83); G.box(0.006, 0.22, 0.006, 0.14, 0.86, 0.12, P5.shellD); G.sphere(0.01, 0.14, 1.08, 0.12, P5.neon, 1, 'neon');
  rampFlag(G, S, 0.16, 0.83, -0.12, 0.42);
}

/** Porte du Futuriste : deux pylônes de nacre à lamelles, l'arche de nacre sur le passage, la passerelle (WALK : 1,03) sous sa voile tendue, battants de nacre à liserés */
function gate5(G: Fr, S: Sway) {
  const top = WALK[5].gate;
  for (const s of [-1, 1]) {
    G.box(0.24, 0.08, 0.38, s * 0.4, 0, 0, P0.basalt);
    G.box(0.2, top - 0.11, 0.34, s * 0.4, 0.08, 0, P5.weave);
    for (const x of [-0.06, 0.06]) G.box(0.03, top - 0.3, 0.02, s * 0.4 + x, 0.16, 0.172, P5.shell);
    G.box(0.204, 0.05, 0.344, s * 0.4, 0.5, 0, P5.pearlGlass, 0, true);
    shellLamp(G.sub(s * 0.29, 0, 0.2), 0, 0, 0.34);
  }
  // l'arche de nacre sur le passage, devant et derrière, le tympan de verre perle
  for (const z of [-0.15, 0.15]) G.add(new THREE.TorusGeometry(0.3, 0.03, 4, 10, PI), 0, top - 0.33, z, P5.shell);
  G.add(new THREE.CircleGeometry(0.27, 10, 0, PI), 0, top - 0.33, 0.15, P5.pearlGlass, 0, true);
  G.box(0.6, 0.06, 0.34, 0, top - 0.09, 0, P5.weave);
  // la passerelle, ses liserés, la voile tendue au-dessus, la sentinelle, le drapeau
  G.box(1.0, 0.03, 0.38, 0, top - 0.03, 0, P5.shellD);
  for (const z of [-0.19, 0.19]) G.box(1.0, 0.006, 0.006, 0, top - 0.02, z, P5.neon, 0, 'neon');
  shadeSail(G.sub(0, top, 0), 0, 0, 0.9, 0.3, 0.22, P5.weave);
  G.fig(0.14, 0.04, P1.nightBlue, 0.3, false, 'idle', top);
  rampFlag(G, S, -0.44, top, -0.12, 0.5);
  // les battants de nacre, ouverts vers le dedans, leurs liserés de néon
  for (const s of [-1, 1]) leaf(G, s, 0.27, 0.03, (L) => {
    L.box(0.27, 0.56, 0.028, 0, 0, 0, P5.shell);
    for (const y of [0.14, 0.42]) L.box(0.27, 0.008, 0.032, 0, y, 0, P5.neon, 0, 'neon');
    L.box(0.006, 0.56, 0.032, 0, 0, 0, P5.shellD);
  });
  G.box(0.56, 0.006, 0.5, 0, 0, 0.06, P5.shell);
  for (const x of [-0.18, 0, 0.18]) G.box(0.006, 0.007, 0.5, x, 0, 0.06, P5.neon2, 0, true);
}

/** Tour de guet du Futuriste : un fût effilé de nacre tressée à lamelles dressées sur son embase (la sentinelle de WALK s'y tient), la nacelle-lentille au sommet, la voile en pince de crabe, l'anneau d'étoiles */
function watchtower5(F: Fr) {
  const seed = 10701, Y = WALK[5].tower[1];
  F.box(0.96, 0.012, 0.96, 0, 0, 0, P1.coralD);
  F.box(0.62, Y - 0.012, 0.62, 0, 0.012, 0, P0.basalt);
  F.box(0.64, 0.01, 0.64, 0, Y - 0.01, 0, P5.shellD);
  // le fût effilé, ses lamelles dressées, ses bandes de verre perle, la porte de lumière
  F.cyl(0.12, 0.18, 1.0, 10, 0, Y, 0, P5.weave);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + PI / 8; pole(F, [Math.sin(a) * 0.184, Y, Math.cos(a) * 0.184], [Math.sin(a) * 0.124, Y + 1.0, Math.cos(a) * 0.124], 0.009, k % 2 ? P5.shell : P5.shellD); }
  for (const y of [0.42, 0.78]) { const r = 0.18 - (y / 1.0) * 0.06 + 0.004; F.cyl(r, r, 0.04, 10, 0, Y + y, 0, P5.pearlGlass, true); }
  F.box(0.08, 0.2, 0.02, 0, Y, 0.172, P5.neon2, 0, true);
  // la nacelle-lentille, son garde-corps de néon, le guetteur, la voile, l'anneau d'étoiles, le feu
  nacreShell(F, 0, Y + 1.0, 0, 0, 0.22, 0.14, P5.shell);
  F.add(new THREE.TorusGeometry(0.17, 0.005, 3, 12).rotateX(PI / 2), 0, Y + 1.2, 0, P5.neon, 0, 'neon');
  F.fig(0.06, 0.08, P1.nightBlue, 0.6, false, 'idle', Y + 1.12);
  bigSail(F, -0.04, Y + 1.12, -0.04, 0.6, 0.38, 0.7);
  starRing(F, 0, Y + 1.15, 0, 0.2, 0.006);
  F.sphere(0.022, 0, Y + 1.2, -0.12, P5.neon2, 1, true);
  // au pied : les lanternes, le drone de guet, les coraux, le cocotier, le drapeau
  for (const [x, z] of [[-0.42, 0.42], [0.42, -0.42]]) shellLamp(F, x, z, 0.3);
  F.box(0.07, 0.02, 0.07, -0.22, Y + 0.0, -0.22, P1.nightBlue); for (const s of [-1, 1]) F.box(0.12, 0.003, 0.012, -0.22, Y + 0.022, -0.22, P5.shellD, (s * PI) / 4);
  coralGarden(F, 0.4, 0.4, 0.07, seed, 5);
  palm(F, -0.42, -0.4, 0.56);
  flag(F.sub(0, Y, 0), -0.26, 0.26, 0.5, P5.shellD);
}

RAMP[3] = { arm: arm3, node: node3, gate: gate3, jamb: P3.limeD, lintel: P3.paintGreen, deck: P0.post, rail: P3.lime, glow: false };
RAMP[5] = { arm: arm5, node: node5, gate: gate5, jamb: P5.shellD, lintel: P5.neon, deck: P5.shellD, rail: P5.neon, glow: 'neon' };

// ---------- L'aiguillage de la vague ----------

const DRAW: Partial<Record<KindId, Partial<Record<number, (F: Fr, o: ModelOpts) => void>>>> = {
  tavern: { 3: (F, o) => tavern3(F, o.v % 3), 4: (F, o) => tavern4(F, o.v % 3), 5: (F, o) => tavern5(F, o.v % 3) },
  barber: { 3: (F, o) => barber3(F, o.v % 3), 5: (F, o) => barber5(F, o.v % 3), 1: (F, o) => barber1(F, o.v % 3), 2: (F, o) => barber2(F, o.v % 3) },
  lab: { 3: (F, o) => lab3(F, o.v % 3), 5: (F, o) => lab5(F, o.v % 3) },
  lumber: { 3: (F, o) => lumber3(F, o.v % 3) },
  police: { 3: (F, o) => police3(F, o.v % 3), 5: (F, o) => police5(F, o.v % 3) },
  fire: { 3: (F, o) => fire3(F, o.v % 3), 5: (F, o) => fire5(F, o.v % 3) },
  stable: { 3: (F, o) => stable3(F, o.v % 3), 4: (F, o) => stable4(F, o.v % 3), 5: (F, o) => stable5(F, o.v % 3), 1: (F, o) => stable1(F, o.v % 3), 2: (F, o) => stable2(F, o.v % 3) },
  barracks: { 3: (F, o) => barracks3(F, o.v % 3) },
  tradepost: { 3: (F, o) => tradepost3(F, o.v % 3), 2: (F, o) => tradepost2(F, o.v % 3) },
  pen: { 3: (F, o) => pen3(F, o.v % 3), 4: (F, o) => pen4(F, o.v % 3), 5: (F, o) => pen5(F, o.v % 3) },
  mine: { 3: (F, o) => mine3(F, o.v % 3) },
  brickworks: { 3: (F, o) => brickworks3(F, o.v % 3) },
  baths: { 3: (F, o) => baths3(F, o.v % 3), 5: (F, o) => baths5(F, o.v % 3) },
  cemetery: { 3: (F, o) => cemetery3(F, o.v % 3) },
  theater: { 3: (F, o) => theater3(F, o.v % 3), 5: (F, o) => theater5(F, o.v % 3) },
  senate: { 3: (F, o) => senate3(F, o.v % 3), 5: (F, o) => senate5(F, o.v % 3) },
  embassy: { 3: (F, o) => embassy3(F, o.v % 3), 2: (F, o) => embassy2(F, o.v % 3) },
  fountain: { 3: (F, o) => fountain3(F, o.v % 3), 1: (F, o) => fountain1(F, o.v % 3), 2: (F, o) => fountain2(F, o.v % 3) },
  acropolis: { 3: (F, o) => acropolis(F, 3, o), 4: (F, o) => acropolis(F, 4, o), 5: (F, o) => acropolis(F, 5, o) },
  triumph: { 4: (F, o) => triumph(F, 4, o), 5: (F, o) => triumph(F, 5, o) },
  terminal: { 4: (F, o) => terminal(F, 4, o), 5: (F, o) => terminal5(F, o.v % 3) },
  watchtower: { 3: watchtower3, 5: watchtower5 },
  wall: { 3: (F, o) => rampWall(F.p, o.mask ?? 0), 5: (F, o) => rampWall(F.p, o.mask ?? 0, 5) },
  gate: { 3: (F, o) => rampGate(F.p, o.mask ?? 0), 5: (F, o) => rampGate(F.p, o.mask ?? 0, 5) },
  alpine: { 3: (F, o) => alpine3(F, o.v % 3) },
  statue: { 3: (F, o) => statue3(F, o.v % 3), 5: (F, o) => statue5(F, o.v % 3) },
  watertower: { 3: (F, o) => watertower3(F, o.v % 3) },
};

/** La taille pour laquelle chaque sorte est dessinée (une ancienne restée plus petite garde le modèle commun recoloré) */
const SIZE: Partial<Record<KindId, number>> = {
  tavern: 1, barber: 1, lab: 1, lumber: 1, watchtower: 1, wall: 1, gate: 1, fountain: 1,
  police: 2, fire: 2, stable: 2, barracks: 2, tradepost: 2, pen: 2, mine: 2, brickworks: 2, baths: 2, cemetery: 2, theater: 2, senate: 2, embassy: 2,
  acropolis: 3, triumph: 2, terminal: 3, alpine: 2, statue: 1, watertower: 1,
};

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const d = DRAW[kind]?.[age];
  if (!d || size !== SIZE[kind]) return false;
  d(F, o);
  return true;
}
