import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { folk } from './barber';
import { facet } from './garrison';
import { cat } from './housekit';

/**
 * La hutte de la Préhistoire façon maquette (kind `house`, âge 0, lot 11, 24 déc. 2026). Les six huttes sont dessinées par
 * `prehistoricHut` de models.ts, d'où viennent leurs aides (chaume ébouriffé, mains peintes, sol de campement) : rondes (0, 3),
 * longues (1, 4), tipi (2), dôme d'os de mammouth (5). Ici, ce qu'elles ont reçu : le porche de la maison longue, la version de
 * loin, et les scènes d'une hutte sur dix. Le fil : « la maison vient d'être inventée, elle a encore des défauts »
 * - 0 et 3, elle s'en va : on l'avait bâtie sur un mammouth endormi. Il s'est levé, il la porte, la famille dort encore par terre.
 * - 1 et 4, il fait bon sur le toit : un tigre à dents de sabre fait la sieste sur le faîte, le père demande le silence.
 * - 2, la taille au-dessous : le voisin géant tient tout juste dans son tipi, la tête dépasse en haut, les jambes par la porte.
 * - 5, le premier chien : il a trouvé un os à son goût, c'était celui qui tenait la maison. Le propriétaire sort par le toit.
 */
const HIDE = [0xb8946c, 0x8a6a4a, 0xc9a77c, 0x7a5a3e], DARK = 0x33241a, IVORY = 0xf0e6cc, STRAW = [0xdcbc6c, 0xb8a47c], WOOL = 0x8a5636;

/** Le porche de la maison longue : deux pans de chaume sur des perches croisées, la porte éclairée du foyer, sa peau relevée */
export function hutPorch(p: Parts, straw: number) {
  const f = new Lean(p, 0, 0, 0, 1, 0), z0 = 0.0, z1 = 0.31, top = 0.45, hw = 0.15;
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const a = k / 3 - (k ? 0.05 : 0), b = (k + 1) / 3 + (k === 2 ? 0.06 : 0), P = (t: number, z: number, n: number): V3 => [s * hw * t + s * n, top - (top - 0.06) * t + n * 0.4, z + (n ? 0.004 * k : 0)];
    const q = [P(a, z1, 0.008), P(b, z1 + (H(k, s + 5) - 0.5) * 0.02, 0.02), P(b, z0, 0.02), P(a, z0, 0.008)]; facet(f, s > 0 ? q : q.reverse(), dk(straw, 0.88 + ((k + (s > 0 ? 1 : 0)) % 3) * 0.1));
  }
  facet(f, [[-hw + 0.02, 0.05, z1 - 0.03], [hw - 0.02, 0.05, z1 - 0.03], [0, top - 0.03, z1 - 0.03]], 0xc59f72);
  facet(f, [[-0.055, 0.02, z1 - 0.026], [0.055, 0.02, z1 - 0.026], [0.055, 0.17, z1 - 0.026], [0, 0.23, z1 - 0.026], [-0.055, 0.17, z1 - 0.026]], DARK, true);
  for (const s of [-1, 1]) f.tube([s * (hw + 0.02), 0, z1 + 0.004], [-s * 0.035, top + 0.09, z1 + 0.004], 0.011, C.darkwood, false, 4);
  facet(f, [[0.05, 0.03, z1 - 0.018], [0.085, 0.05, z1], [0.05, 0.2, z1 - 0.018]], 0xd9b99b); f.tube([-0.07, 0.24, z1 + 0.006], [0.07, 0.24, z1 + 0.006], 0.008, C.darkwood, false, 4);
}

/** La porte du tipi (toile de rayon `R`, de hauteur `H`) : l'ouverture en pointe, éclairée du foyer, et son rabat tiré sur le côté */
export function tipiDoor(p: Parts, R: number, H: number) {
  const f = new Lean(p, 0, 0, 0, 1, 0), at = (x: number, y: number, n = 0.014): V3 => [x, y, R * (1 - y / H) - 0.02 - Math.abs(x) * 0.364 + n], top = at(0, 0.25);
  for (const s of [-1, 1]) { const q = [at(0, 0.01), at(s * 0.06, 0.012), at(s * 0.045, 0.13), top]; facet(f, s > 0 ? q : q.reverse(), DARK, true); }
  facet(f, [at(0.055, 0.012, 0.018), at(0.13, 0.03, 0.05), top], 0xe4cbab); facet(f, [top, at(0.13, 0.03, 0.05), at(0.055, 0.012, 0.018)], 0xa88660);
}

/** Pièces de la hutte (à partir de la `n`-ième) soulevées de `y` et penchées de `rz` autour du sol */
export function heave(gs: THREE.BufferGeometry[], n: number, y: number, rz: number, rx = 0) { const m = new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))); for (const g of gs.slice(n)) g.applyMatrix4(m); }

/** La scène de la hutte ; la hutte elle-même, déplacée au besoin par `heave`, est déjà dessinée */
export function hutScene(p: Parts, v: number, K: ModelKit) {
  const f = new Lean(p, 0, 0, 0, 1, 0), shape = v % 3;
  if (shape === 0) {
    // le mammouth : quatre pattes sous le mur, la tête à la place de la porte
    for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.13]) { const u = x + (z > 0 === x > 0 ? 0.02 : -0.02); f.wall(0.065, 0.055, 0.22, 7, u, 0, z, dk(WOOL, x > 0 ? 0.95 : 0.82)); for (const d of [-0.028, 0, 0.028]) f.shell('b', 0.02, 0.018, 0.012, u + d, 0, z + 0.052, IVORY); }
    f.ball(0.2, 0, 0.24, -0.02, dk(WOOL, 0.8), false, 1.3, 0.5, 1.2);
    f.ball(0.12, 0, 0.25, 0.37, WOOL, false, 1, 1.05, 0.8, 1); f.ball(0.075, 0, 0.365, 0.36, dk(WOOL, 0.75), false, 1, 0.7, 0.9);
    for (const s of [-1, 1]) {
      f.ball(0.055, s * 0.135, 0.27, 0.34, dk(WOOL, 0.9), false, 0.5, 1.1, 0.8); f.ball(0.02, s * 0.058, 0.285, 0.452, 0xffffff); f.ball(0.011, s * 0.056, 0.285, 0.469, 0x1c1410);
      const T: V3[] = [[s * 0.06, 0.2, 0.43], [s * 0.105, 0.11, 0.455], [s * 0.105, 0.075, 0.485], [s * 0.055, 0.1, 0.5]]; T.slice(1).forEach((q, i) => f.tube(T[i], q, 0.017 - i * 0.004, IVORY, false, 5));
    }
    const N: V3[] = [[0, 0.235, 0.455], [0, 0.15, 0.475], [0.01, 0.07, 0.475], [0.045, 0.035, 0.48], [0.08, 0.06, 0.485]]; N.slice(1).forEach((q, i) => f.tube(N[i], q, 0.032 - i * 0.005, dk(WOOL, 0.95), false, 6));
    // la famille, dehors dans son lit, et le père qui court après sa maison
    const bed = f.sub(-0.33, 0.33, 0.35); bed.box(0.22, 0.02, 0.12, 0, 0, 0, 0xd8bc78); bed.box(0.15, 0.035, 0.115, 0.025, 0.02, 0, HIDE[1]); bed.box(0.035, 0.032, 0.036, -0.08, 0.02, 0, 0xd8a884); bed.box(0.02, 0.036, 0.042, -0.1, 0.019, 0, 0x2a2018); bed.ball(0.03, 0.02, 0.05, 0, HIDE[2], false, 1.6, 0.7, 1);
    folk(K, f, 0.35, 0.37, -2.2, HIDE[0], { step: 0.035, legs: 0xd8a884, hair: 0x2a2018, L: [-0.06, 0.24, 0.03], R: [0.06, 0.25, 0.02], beard: [0x2a2018, 0.03] });
  } else if (shape === 1) {
    const c = new Lean(p, 0.12, -0.04, 0, 2.15, 0.655); cat(c, [0xd89a4a, 0x7a4420], true);
    // chut ! le père sur la pointe des pieds, un doigt sur la bouche, et l'os qu'on lui a laissé
    const g = folk(K, f, -0.22, 0.41, 0.35, HIDE[0], { legs: 0xd8a884, hair: 0x2a2018, step: 0.02, L: [-0.085, 0.13, 0.02], R: [0.012, 0.158, 0.034], beard: [0x2a2018, 0.03] }); g.box(0.006, 0.02, 0.006, 0.012, 0.16, 0.034, 0xd8a884);
    folk(K, f, -0.36, 0.38, 0.7, HIDE[2], { legs: 0xd8a884, hair: 0x8a4a2a, long: true, L: [-0.02, 0.15, 0.035], R: [0.02, 0.15, 0.035] });
  } else if (v === 2) {
    // la tête, les bras et les jambes de celui qui ne tient pas dedans
    const y = 0.56, S = 0xd8a884, B = 0x3a2418;
    f.box(0.12, 0.13, 0.115, 0, y, -0.02, S); f.ball(0.09, 0, y + 0.135, -0.035, B, false, 1, 0.6, 1); f.ball(0.075, 0, y + 0.015, 0.025, B, false, 0.95, 0.8, 0.7); f.box(0.03, 0.032, 0.03, 0, y + 0.05, 0.05, dk(S, 0.92));
    for (const s of [-1, 1]) {
      f.shell('b', 0.022, 0.014, 0.004, s * 0.03, y + 0.088, 0.039, 0xffffff); f.shell('b', 0.009, 0.011, 0.004, s * 0.027, y + 0.088, 0.042, 0x1c1410); f.shell('b', 0.034, 0.008, 0.008, s * 0.03, y + 0.106, 0.04, B);
      f.tube([s * 0.13, 0.32, 0.03], [s * 0.27, 0.3, 0.1], 0.026, S, false, 6); f.ball(0.034, s * 0.29, 0.3, 0.115, S);
      f.tube([s * 0.055, 0.05, 0.2], [s * 0.075, 0.04, 0.42], 0.034, S, false, 6); f.box(0.06, 0.1, 0.034, s * 0.078, 0, 0.44, dk(S, 0.95)); for (let k = 0; k < 4; k++) f.ball(0.0115, s * 0.078 - 0.022 + k * 0.0145, 0.102, 0.442, S);
    }
    // sa pomme d'un côté, son gigot de l'autre, et le voisin qui lui apporte la marmite
    f.ball(0.03, -0.3, 0.345, 0.125, 0xb8323a); f.tube([0.29, 0.28, 0.12], [0.31, 0.38, 0.13], 0.009, IVORY, false, 5); f.ball(0.045, 0.315, 0.4, 0.132, 0x9a4a2a, false, 0.9, 1.15, 0.9);
    const g = folk(K, f, -0.3, 0.4, 0.75, HIDE[3], { legs: 0xd8a884, hair: 0x8a4a2a, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }); g.wall(0.034, 0.024, 0.045, 7, 0, 0.115, 0.06, 0xb5764f); g.add(new THREE.CircleGeometry(0.031, 7).rotateX(-PI / 2), 0, 0.154, 0.06, 0x7a4a2a);
  } else {
    // le propriétaire, sorti par le trou à fumée, et le chien arc-bouté sur l'os
    const g = folk(K, f, -0.045, -0.02, 0.6, HIDE[0], { y: 0.33, legs: HIDE[0], hair: 0x2a2018, L: [-0.075, 0.44, 0.04], R: [0.06, 0.53, 0.03], beard: [0x2a2018, 0.035] }); g.ball(0.014, 0.062, 0.54, 0.032, 0xd8a884);
    const d = new Lean(p, 0.385, 0.375, 2.85, 1.75, 0), D = 0xd8b07a;
    d.add(new THREE.BoxGeometry(0.085, 0.04, 0.04), 0, 0.055, 0, D, false, 0.22); d.box(0.042, 0.04, 0.04, 0.05, 0.034, 0, D); d.box(0.026, 0.018, 0.022, 0.08, 0.036, 0, 0xf6ead2); d.box(0.008, 0.008, 0.01, 0.094, 0.05, 0, 0x1c1410); for (const s of [-1, 1]) d.box(0.007, 0.009, 0.003, 0.064, 0.056, s * 0.0205, 0x1c1410);
    for (const s of [-1, 1]) { d.add(new THREE.ConeGeometry(0.01, 0.024, 4, 1, true), 0.045, 0.08, s * 0.012, dk(D, 0.7)); d.tube([0.03, 0.045, s * 0.014], [0.055, 0, s * 0.016], 0.008, D, false, 4); d.tube([-0.035, 0.05, s * 0.014], [-0.022, 0, s * 0.017], 0.008, dk(D, 0.85), false, 4); }
    d.tube([-0.04, 0.07, 0], [-0.06, 0.11, 0], 0.007, D, false, 4);
    // (l'os, encore à moitié sous la hutte)
    const a = d.w(0.09, 0.044, 0), b: V3 = [0.2, 0.05, 0.2]; f.tube([a[0], a[1], a[2]], b, 0.02, IVORY, false, 6); for (const s of [-1, 1]) f.ball(0.026, a[0] + s * 0.018, a[1] + 0.004, a[2] + s * 0.012, IVORY);
  }
}

/** De loin : la masse de la hutte, ses perches, la porte éclairée, et la scène en quelques blocs */
export function hutFar(P: Parts, v: number, scene: boolean) {
  const F = new Lean(P, 0, 0, 0, 1, 0), shape = v % 3, alt = v >= 3, lift = scene && shape === 0 ? 0.15 : 0;
  F.add(new THREE.CircleGeometry(0.4, 7).rotateX(-PI / 2), 0, 0.004, 0.04, dk(C.dirt, 0.82));
  const cone = (r: number, h: number, n: number, y: number, c: number) => F.add(new THREE.ConeGeometry(r, h, n, 1, true).translate(0, h / 2, 0), 0, y, -0.02, c);
  if (shape === 0) {
    const s = STRAW[alt ? 1 : 0];
    F.wall(0.3, 0.32, 0.26, 8, 0, lift, -0.02, alt ? 0xb08660 : 0xc59f72); cone(0.46, 0.42, 9, 0.18 + lift, s); cone(0.31, 0.3, 8, 0.41 + lift, dk(s, 0.92)); cone(0.13, 0.16, 6, 0.6 + lift, dk(s, 0.78));
    for (const e of [-1, 1]) F.tube([-e * 0.04, 0.66 + lift, -0.02], [e * 0.07, 0.89 + lift, -0.02], 0.012, C.darkwood, false, 3);
    if (!scene) F.shell('rlbdt', 0.12, 0.2, 0.004, 0, 0, 0.316, DARK, true);
    else { for (const x of [-0.17, 0.17]) F.shell('tb', 0.1, 0.2, 0.36, x, 0, -0.02, WOOL); F.box(0.2, 0.22, 0.16, 0, 0.14, 0.38, WOOL); F.shell('tb', 0.05, 0.2, 0.04, 0, 0.03, 0.475, dk(WOOL, 0.9)); for (const e of [-1, 1]) F.box(0.025, 0.09, 0.03, e * 0.09, 0.07, 0.475, IVORY); F.shell('b', 0.2, 0.05, 0.11, -0.33, 0, 0.33, HIDE[1]); blob(F, 0.35, 0.37, 0.06, HIDE[0]); return; }
  } else if (shape === 1) {
    const s = alt ? 0xae9462 : 0xd6b466; F.shell('tb', 0.62, 0.2, 0.4, 0, 0, -0.04, 0xb59068);
    for (const e of [1, -1]) for (let k = 0; k < 2; k++) { const q: V3[] = [[-0.39, k ? 0.09 : 0.36, -0.04 + e * (k ? 0.3 : 0.165)], [0.39, k ? 0.09 : 0.36, -0.04 + e * (k ? 0.3 : 0.165)], [0.39, k ? 0.38 : 0.64, -0.04 + e * (k ? 0.155 : 0.03)], [-0.39, k ? 0.38 : 0.64, -0.04 + e * (k ? 0.155 : 0.03)]]; facet(F, e > 0 ? q : q.reverse(), dk(s, k ? 1 : 0.92)); }
    for (const e of [-1, 1]) { const q: V3[] = [[e * 0.33, 0.12, 0.18], [e * 0.33, 0.12, -0.26], [e * 0.33, 0.62, -0.04]]; facet(F, e > 0 ? q : q.reverse(), 0xb59068); F.tube([e * 0.37, 0.6, -0.09], [e * 0.37, 0.79, 0.02], 0.012, C.darkwood, false, 3); }
    F.shell('b', 0.8, 0.07, 0.12, 0, 0.6, -0.04, alt ? 0x6f6a3e : dk(s, 0.78));
    for (const e of [-1, 1]) { const q: V3[] = [[0, 0.46, 0.31], [e * 0.17, 0.05, 0.31], [e * 0.17, 0.05, 0.05], [0, 0.46, 0]]; facet(F, e > 0 ? q : q.reverse(), dk(s, e > 0 ? 1.05 : 0.9)); }
    facet(F, [[-0.14, 0.05, 0.29], [0.14, 0.05, 0.29], [0, 0.43, 0.29]], 0xc59f72); F.shell('rlbdt', 0.1, 0.18, 0.003, 0, 0.02, 0.293, DARK, true);
    if (scene) { F.box(0.33, 0.13, 0.17, 0.1, 0.66, -0.04, 0xd89a4a); F.box(0.13, 0.12, 0.13, -0.12, 0.68, -0.03, 0xd89a4a); blob(F, -0.22, 0.41, 0.06, HIDE[0]); blob(F, -0.36, 0.38, 0.06, HIDE[2]); return; }
  } else if (!alt) {
    cone(0.3, 0.62, 8, 0, 0xd2b08c); for (const [y, r, c] of [[0.1, 0.262, 0xb5553c], [0.36, 0.135, 0xb5553c]]) F.wall(r - 0.014, r, 0.045, 8, 0, y, -0.02, c);
    for (const [a, b] of [[0.08, 0.02], [-0.07, 0.05], [0.0, -0.08]]) F.tube([-a * 0.4, 0.54, -0.02 - b * 0.4], [a, 0.78, -0.02 + b], 0.01, C.darkwood, false, 3);
    facet(F, [[-0.055, 0.01, 0.285], [0.055, 0.01, 0.285], [0, 0.23, 0.19]], DARK, true);
    if (scene) { F.box(0.13, 0.15, 0.13, 0, 0.55, -0.02, 0xd8a884); F.shell('b', 0.15, 0.05, 0.15, 0, 0.69, -0.03, 0x3a2418); F.box(0.13, 0.06, 0.05, 0, 0.55, 0.04, 0x3a2418); for (const e of [-1, 1]) { F.box(0.06, 0.07, 0.24, e * 0.07, 0, 0.33, 0xd8a884); F.box(0.14, 0.05, 0.06, e * 0.22, 0.28, 0.08, 0xd8a884); } blob(F, -0.3, 0.4, 0.06, HIDE[3]); return; }
  } else {
    F.add(new THREE.SphereGeometry(0.33, 8, 3, 0, PI * 2, 0, PI / 2).scale(1, 1.15, 1), 0, 0.02, -0.02, 0x8a6a4a); F.box(0.13, 0.17, 0.08, 0, 0, 0.29, 0x9c7a56); F.shell('rlbdt', 0.09, 0.14, 0.003, 0, 0, 0.333, DARK, true); F.box(0.07, 0.06, 0.05, 0, 0.2, 0.33, 0xece2cc);
    for (const e of [-1, 1]) F.tube([e * 0.1, 0.0, 0.35], [e * 0.03, 0.17, 0.35], 0.014, IVORY, false, 3); for (const a of [0.75, 1.8, -0.75, -1.8, PI]) F.box(0.11, 0.06, 0.06, Math.sin(a) * 0.335, 0, Math.cos(a) * 0.335 - 0.02, IVORY, false, 0, a);
    if (scene) { blob(F, -0.045, -0.02, 0.4, HIDE[0]); F.box(0.07, 0.09, 0.13, 0.4, 0.02, 0.36, 0xc89a62); F.box(0.05, 0.04, 0.2, 0.3, 0.04, 0.28, IVORY, false, 0, 0.8); return; }
  }
  F.shell('b', 0.22, 0.09, 0.1, 0.32, 0, 0.25, C.wood);
}
