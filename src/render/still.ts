import * as THREE from 'three';

/**
 * Branche immobile de la scène : three.js recalcule à chaque image la matrice de chaque objet (place, rotation, échelle,
 * puis produit avec celle du parent), même de ceux qui ne bougent jamais ; sur la carte de 384, 2,3 ms par image pour
 * 6 400 objets, dont 0,9 pour les tuiles de végétation, toutes posées à l'origine. Une branche rendue immobile n'est plus
 * parcourue du tout (three « force » toujours les enfants d'un parent à matrice automatique : le paramètre ne dit rien).
 * Après y avoir placé ou déplacé un objet : `refresh(o)`, qui refait ses matrices une fois
 */
export function still<T extends THREE.Object3D>(o: T): T {
  o.updateMatrixWorld = () => {};
  return o;
}

/**
 * Les lots vides de la scène (maillages instanciés à zéro exemplaire : pas d'incendie, pas de charrette, pas d'éruption…).
 * three.js règle quand même leur shader à chaque image, à l'écran et dans les ombres, pour ne rien dessiner : on les sort de
 * tous les calques tant qu'ils sont vides (`visible` reste au jeu). La liste se refait toutes les `LOTS_EVERY` images ; un lot
 * né entre-temps est dessiné comme d'habitude
 */
export class EmptyLots {
  private lots: THREE.InstancedMesh[] = [];
  private age = LOTS_EVERY;
  private scene: THREE.Object3D | null = null;
  update(scene: THREE.Object3D) {
    if (++this.age > LOTS_EVERY || scene !== this.scene) {
      this.age = 0;
      this.scene = scene;
      // (ceux d'avant retrouvent leur calque : ils ont pu quitter la scène, ou leur branche se cacher)
      for (const m of this.lots) m.layers.mask = 1;
      this.lots.length = 0;
      const walk = (o: THREE.Object3D) => {
        const m = o as THREE.InstancedMesh;
        if (m.isInstancedMesh && m.layers.mask === 1) this.lots.push(m);
        for (const c of o.children) walk(c);
      };
      // (une branche cachée n'est pas parcourue par three non plus)
      for (const g of scene.children) if (g.visible) walk(g);
    }
    for (const m of this.lots) m.layers.mask = m.count > 0 ? 1 : 0;
  }
}
/** Images entre deux relevés des lots */
const LOTS_EVERY = 300;

/** Refait une fois les matrices d'une branche immobile (voir `still`) */
export function refresh(o: THREE.Object3D) {
  THREE.Object3D.prototype.updateMatrixWorld.call(o, true);
}
