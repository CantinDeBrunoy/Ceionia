import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { Fr, K, P0, cloth, dark, fareRoof, torch } from './kit';

/**
 * Vague 1 des Mahina : la carrière de l'Antiquité (les maisons, la place, le bois et les autres âges, à la norme de détail,
 * sont dans `maquette/`). Chaque fichier `vagueN.ts` de ce dossier exporte `draw` (vrai s'il a dessiné la paire) :
 * `mahinaModel` les essaie tous, sans liste à tenir. Ses paires et ses noms sont dans `src/civ-mahina/vague1.ts`
 */

// ---------- La carrière (âge 1) ----------

/** Bloc de basalte en prismes (les colonnes à six pans) */
function basaltColumns(F: Fr, u: number, w: number, seed: number, n = 7) {
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash2(i, k, seed), a = h(1) * 6.28, r = h(2) * 0.1;
    F.cyl(0.04, 0.042, 0.1 + h(3) * 0.2, 6, u + Math.cos(a) * r, 0, w + Math.sin(a) * r * 0.6, i % 2 ? P0.basalt : dark(P0.basalt, 0.85));
  }
}

/** Une perche droite d'un point à un autre (u, v, w), posée dans le repère : chèvres de levage, faisceaux, chevalets */
function beam(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r, r * 1.15, L, 5).translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Une statue d'ancêtre (tiki) de basalte, debout, la tête large et les yeux creusés ; done < 1 la laisse à moitié dégagée du bloc */
function tiki(F: Fr, u: number, w: number, h: number, ry = 0, done = 1) {
  const G = F.sub(u, 0, w, ry);
  if (done < 1) G.box(h * 0.42, h * (1 - done) * 0.9, h * 0.32, 0, 0, 0, dark(P0.basalt, 0.9));
  G.cyl(h * 0.13, h * 0.16, h * 0.55, 6, 0, 0, 0, P0.basaltL);
  G.box(h * 0.36, h * 0.36, h * 0.28, 0, h * 0.55, 0, P0.basaltL);
  for (const s of [-1, 1]) G.box(h * 0.11, h * 0.08, 0.006, s * h * 0.09, h * 0.74, h * 0.14, dark(P0.basalt, 0.7));
  G.box(h * 0.2, h * 0.04, 0.006, 0, h * 0.6, h * 0.14, dark(P0.basalt, 0.75));
  for (const s of [-1, 1]) G.box(h * 0.06, h * 0.26, h * 0.06, s * h * 0.15, h * 0.24, h * 0.06, P0.basaltL, 0, false, s * 0.2);
}

function quarry1(F: Fr) {
  K.workGround(F.p, 1310, [[0, -0.25, 0.26]], { patches: 6, tint: 0x6a6660, pebbles: 6, ferns: 2, flints: 4 });
  // le front de taille : orgues de basalte, gradins entaillés
  basaltColumns(F, -0.2, -0.3, 1311, 8);
  basaltColumns(F, 0.15, -0.34, 1312, 7);
  F.box(0.8, 0.05, 0.14, 0, 0, -0.2, dark(P0.basalt, 0.9));
  // les blocs équarris, le traîneau sur ses rouleaux et les deux tireurs à la corde
  for (let k = 0; k < 3; k++) F.box(0.1, 0.06, 0.08, -0.32 + k * 0.12, 0, 0.0 + (k % 2) * 0.03, P0.basaltL, 0.1 * k);
  F.box(0.16, 0.012, 0.1, 0.12, 0.024, 0.15, P0.post);
  F.box(0.11, 0.07, 0.08, 0.12, 0.036, 0.15, P0.basalt);
  for (const z of [0.1, 0.2]) F.rod(0.012, 0.14, 0.12, 0.012, z, P0.post, Math.PI / 2);
  F.box(0.004, 0.004, 0.2, 0.12, 0.05, 0.3, P0.sennit);
  F.fig(0.08, 0.38, cloth(1, 1), 0, false, 'run');
  F.fig(0.16, 0.44, cloth(1, 3), 0, false, 'run');
  // le tailleur qui équarrit, l'abri de palmes, les herminettes
  F.fig(-0.2, 0.12, cloth(1, 2), Math.PI * 0.9, false, 'cheer');
  for (const [a, b] of [[0.28, 0.3], [0.44, 0.3], [0.28, 0.44], [0.44, 0.44]]) F.cyl(0.008, 0.01, 0.18, 4, a, 0, b, P0.postD);
  fareRoof(F, 0.36, 0.18, 0.37, 0.08, 0.11, 0.12, { ridge: false, segs: 3 });
  K.wickerBasket(F.p, ...F.at(0.36, 0.37), P0.basaltL, 0.8);
  F.palm(-0.42, 0.34, 0.55);
  // la falaise d'orgues, haute, au fond : on l'entame par le haut, gradin après gradin
  for (let i = 0; i < 9; i++) F.cyl(0.042, 0.045, 0.3 + hash2(i, 3, 1313) * 0.22, 6, -0.36 + i * 0.09, 0, -0.44 + (i % 2) * 0.03, i % 2 ? P0.basalt : dark(P0.basalt, 0.82));
  // la chèvre de levage : deux perches liées en tête, la corde, le bloc qui monte, celui qui tire
  for (const s of [-1, 1]) beam(F, [0.04 + s * 0.1, 0, -0.06], [0.04, 0.5, -0.12], 0.009, P0.postD);
  beam(F, [0.04, 0, 0.12], [0.04, 0.5, -0.12], 0.008, P0.post);
  F.box(0.004, 0.3, 0.004, 0.04, 0.17, -0.12, P0.sennit);
  F.box(0.09, 0.06, 0.07, 0.04, 0.11, -0.12, P0.basaltL, 0.3);
  F.box(0.004, 0.004, 0.16, 0.04, 0.48, -0.04, P0.sennit, 0, false, -0.9);
  F.fig(0.04, 0.2, cloth(1, 0), Math.PI, false, 'run');
  // la statue d'ancêtre qu'on dégage du bloc, son tailleur, et une autre finie, debout, qui veille sur la carrière
  tiki(F, -0.34, -0.12, 0.34, 0.5, 0.45);
  F.fig(-0.24, -0.04, cloth(1, 4), -2.2, false, 'cheer');
  tiki(F, 0.42, -0.18, 0.3, -0.5);
  torch(F, 0.44, 0.04, 0.26);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  switch (kind) {
    // (les autres âges de la carrière et tout le bois : `mahina/maquette/`)
    case 'quarry': if (age !== 1) return false; quarry1(F); return true;
  }
  return false;
}
