import * as THREE from 'three';

/** Les plantes d'une couche dans une tuile, telles qu'elles sont à l'écran : matrices, couleurs, nombre, et le numéro de leur dernière version */
export interface Plot { m: Float32Array; c: Float32Array; n: number; rev: number }

/**
 * Lot de végétation : les plantes d'une même couche, dans une même version (détaillée, simplifiée, grand lointain, ombre
 * portée), réunies de toutes les tuiles vues dans un seul tampon : un appel de dessin par partie du modèle, au lieu d'un par
 * tuile. Sur la carte de 192, 300 appels de végétation par image en faisaient la moitié du script, à toutes les qualités.
 *
 * Une tuile qui entre dans le champ s'ajoute à la suite (seule sa part repart à la carte graphique) ; une tuile qui en sort
 * reste tant qu'elle pèse peu (`SLACK`), une autre y reviendra souvent ; une tuile qui change de version, ou dont le nombre de
 * plantes change, fait tout ranger de nouveau
 */
export class Lot {
  readonly meshes: THREE.InstancedMesh[] = [];
  private cap = 0;
  private im!: THREE.InstancedBufferAttribute;
  private ic!: THREE.InstancedBufferAttribute;
  private held = new Map<number, { start: number; n: number; rev: number }>();
  /** plantes rangées dans le tampon, tuiles sorties du champ comprises */
  n = 0;

  constructor(private group: THREE.Group, private geos: THREE.BufferGeometry[], private mats: THREE.Material[], private layer: number, private shadowOnly: boolean, private receive = true) {
    this.grow(16);
  }

  /** Un tampon plus grand (et des maillages neufs : three libère l'ancien avec eux) */
  private grow(cap: number) {
    for (const m of this.meshes) { this.group.remove(m); m.dispose(); }
    this.meshes.length = 0;
    this.cap = cap;
    this.im = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
    this.ic = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    this.im.setUsage(THREE.DynamicDrawUsage); this.ic.setUsage(THREE.DynamicDrawUsage);
    for (const [i, geo] of this.geos.entries()) {
      const mesh = new THREE.InstancedMesh(geo, this.mats[i], 0);
      mesh.instanceMatrix = this.im; mesh.instanceColor = this.ic;
      mesh.castShadow = this.shadowOnly; mesh.receiveShadow = this.receive;
      mesh.layers.set(this.layer);
      // (le tri se fait par tuile, dans `sync`)
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
  }

  /** Remplace les géométries (version simplifiée prête, partie allégée) */
  setGeos(geos: THREE.BufferGeometry[]) {
    this.geos = geos;
    for (const [i, m] of this.meshes.entries()) m.geometry = geos[i];
  }

  /**
   * Met le lot à jour. `count(ch)` : plantes que la tuile `ch` y met (0 : elle n'est pas dans cette version) ; `seen[ch]` : la
   * tuile est dans le champ ; `plots` : le contenu des tuiles
   */
  sync(plots: Plot[], count: (ch: number) => number, seen: ArrayLike<number>) {
    let fresh = 0, live = 0, redo = false;
    const add: number[] = [];
    for (const [ch, h] of this.held) {
      const n = count(ch);
      if (n !== h.n) { redo = true; break; }
      if (seen[ch]) live += n;
    }
    if (!redo) for (let ch = 0; ch < plots.length; ch++) {
      if (!seen[ch] || this.held.has(ch)) continue;
      const n = count(ch);
      if (n > 0) { add.push(ch); fresh += n; }
    }
    // trop de place perdue par les tuiles sorties du champ, ou un tampon trop petit : on range de nouveau, les tuiles vues seulement
    if (!redo && this.n > live && this.n - live > SLACK * (live + fresh)) redo = true;
    if (!redo && this.n + fresh > this.cap) redo = true;
    if (redo) {
      let need = 0;
      for (let ch = 0; ch < plots.length; ch++) if (seen[ch]) need += count(ch);
      if (need > this.cap) this.grow(Math.ceil(need * 1.3) + 8);
      this.held.clear();
      this.n = 0;
      this.im.clearUpdateRanges(); this.ic.clearUpdateRanges();
      for (let ch = 0; ch < plots.length; ch++) if (seen[ch]) this.append(ch, plots[ch], count(ch));
    } else {
      for (const [ch, h] of this.held) if (h.rev !== plots[ch].rev) { this.write(h.start, plots[ch], h.n); h.rev = plots[ch].rev; }
      for (const ch of add) this.append(ch, plots[ch], count(ch));
    }
    const on = this.n > 0;
    for (const m of this.meshes) { m.count = this.n; m.visible = on; }
  }

  private append(ch: number, p: Plot, n: number) {
    if (n <= 0) return;
    this.write(this.n, p, n);
    this.held.set(ch, { start: this.n, n, rev: p.rev });
    this.n += n;
  }

  private write(start: number, p: Plot, n: number) {
    (this.im.array as Float32Array).set(p.m.subarray(0, n * 16), start * 16);
    (this.ic.array as Float32Array).set(p.c.subarray(0, n * 3), start * 3);
    this.im.addUpdateRange(start * 16, n * 16); this.ic.addUpdateRange(start * 3, n * 3);
    this.im.needsUpdate = this.ic.needsUpdate = true;
  }
}

/** Part des plantes hors champ qu'un lot garde au plus avant de se ranger de nouveau */
const SLACK = 0.15;
