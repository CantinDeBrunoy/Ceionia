import * as THREE from 'three';
import type { Parts } from '../parts';
import { Fr as F3, person } from '../frame';
import { Fr, P0 } from './mahina/kit';
import { S, sunDisc } from './septi';
import { rod } from './bell';

/** Les pagnes des équipages septi : curcuma, ocre, corail, vert d'algue */
const CREW = [S.turmeric, S.ochre, S.coral, S.algae];

/**
 * La grande pirogue double des Septi, à la taille d'un navire (le port des Septi dans la crique, l'escorte des pirogues) :
 * deux coques côte à côte, leurs proues relevées et sculptées à l'ocre, les liseraies curcuma, trois traverses, le pont, la
 * petite case de palmes à l'arrière, le mât et la voile en pince de crabe curcuma, le soleil d'ocre en son milieu des deux
 * côtés, l'équipage assis. Dessinée dans `p` autour de (x, y, z), la proue vers +z tournée de `ry` ; `L` : sa longueur
 */
export function septiPirogue(p: Parts, x: number, y: number, z: number, ry: number, L: number, o: { crew?: number; seed?: number } = {}) {
  const F = new Fr(p, x, y, z, ry), B = L * 0.3, r = L * 0.05, hl = L * 0.78;
  for (const s of [-1, 1]) {
    const u = (s * B) / 2;
    // la coque : un fuseau aplati, ses deux bouts effilés et relevés
    F.add(new THREE.CylinderGeometry(r, r, hl, 8).rotateX(Math.PI / 2).scale(1, 0.85, 1), u, r * 0.5, 0, P0.postD);
    for (const e of [-1, 1]) {
      const g = new THREE.ConeGeometry(r, L * 0.13, 8).rotateX((e * Math.PI) / 2).scale(1, 0.85, 1).rotateX(-e * 0.35);
      F.add(g, u, r * 0.5 + L * 0.012, e * (hl / 2 + L * 0.055), P0.postD);
    }
    // la proue sculptée, à l'ocre, et le liseré curcuma le long du plat-bord
    F.add(new THREE.BoxGeometry(r * 0.5, L * 0.12, r * 0.6).translate(0, L * 0.06, 0), u, r * 0.9, hl / 2 + L * 0.08, S.ochre, 0, false, 0, 0.3);
    F.sphere(r * 0.42, u, r * 0.9 + L * 0.12, hl / 2 + L * 0.1, S.ochreD);
    F.box(r * 0.3, r * 0.22, hl * 0.96, u + s * r * 0.85, r * 0.75, 0, S.turmeric);
  }
  // les trois traverses, le pont tressé entre elles
  for (const w of [-0.26, 0, 0.26]) F.box(B + r * 3, r * 0.4, r * 0.7, 0, r * 1.15, w * L, P0.post);
  F.box(B * 0.92, r * 0.25, L * 0.5, 0, r * 1.5, -L * 0.25, 0xd4ae62);
  // la case de palmes à l'arrière : ses quatre poteaux, son toit
  const hz = -L * 0.2;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.cyl(r * 0.12, r * 0.12, L * 0.09, 4, (a * B) / 4, r * 1.75, hz + b * L * 0.06, P0.post);
  F.add(new THREE.ConeGeometry(B * 0.42, L * 0.08, 4).rotateY(Math.PI / 4).scale(1, 1, 1.5), 0, r * 1.75 + L * 0.13, hz, P0.thatch);
  // le mât, la voile en pince de crabe (deux vergues, la toile entre elles), le soleil sur ses deux faces
  const my = r * 1.6, mz = L * 0.12, H = L * 0.62, a = L * 0.24, lean = 0.18;
  F.cyl(r * 0.18, r * 0.24, H * 0.75, 5, 0, my, mz, P0.postD);
  const tip = (sx: number, h: number) => [sx, my + h, mz - h * lean] as [number, number, number];
  const A = [0, my + L * 0.03, mz] as [number, number, number], Lt = tip(-a, H), Rt = tip(a, H * 0.92);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...Lt, ...Rt, ...A, ...Rt, ...Lt], 3));
  sail.computeVertexNormals();
  F.add(sail, 0, 0, 0, S.turmericL);
  for (const t of [Lt, Rt]) {
    F.add(rod(r * 0.16, A, t, 4), 0, 0, 0, P0.postD);
  }
  const sc = [(A[0] + Lt[0] + Rt[0]) / 3, (A[1] + Lt[1] * 1.15 + Rt[1] * 1.15) / 3.3, (A[2] + Lt[2] + Rt[2]) / 3] as const;
  sunDisc(F.sub(sc[0], 0, sc[2]), 0, sc[1], 0, L * 0.085, S.ochre, 0, r * 0.06);
  // la bannière au bout de la vergue haute
  F.box(r * 0.08, L * 0.08, L * 0.06, Lt[0], Lt[1] - L * 0.08, Lt[2] - L * 0.03, S.ochre);
  // l'équipage : assis sur les coques, pagaie en main
  const n = o.crew ?? 4, seed = o.seed ?? 0;
  const c = Math.cos(ry), sn = Math.sin(ry), k = L / 2.6;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, w = L * (0.3 - (Math.floor(i / 2) * 0.22)), u = (side * B) / 2;
    const wx = x + u * c + w * sn, wz = z - u * sn + w * c;
    const f = new F3(p, wx, wz, 0, k, 0);
    person(f, 0, 0, ry, CREW[(i + seed) % CREW.length], { y: (y + r * 1.3) / k, legs: 0x7a5a3e, arms: 'front', hair: 0x1e1814, skin: 0x9a6a46 });
    F.add(new THREE.CylinderGeometry(r * 0.08, r * 0.08, L * 0.16, 4).rotateZ(side * 0.9), u + side * r * 1.6, r * 1.6, w + L * 0.02, P0.post);
  }
}
