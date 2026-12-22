import * as THREE from 'three';
import { crowdMat, mats } from './materials';
import { hollow } from './precompile';

/**
 * Doublures : au chargement, certains objets sont encore vides (le lot des bâtiments avant la première maison, les chemins, la
 * lave, les halos…) ou n'existent pas encore (une maison qui sort de terre, dessinée hors du lot). Le shader d'un objet dépend
 * de ses attributs : préparé vide, il ne servait à rien, et le vrai se compilait en pleine partie. Mesuré le 22 déc. 2026,
 * dans un village bâti après le chargement : près d'une seconde d'image figée l'après-midi du premier jour.
 *
 * Une doublure porte le même matériau, avec une géométrie qui ne dessine rien (`hollow`) mais a les bons attributs. On les met
 * dans la scène le temps de la préparer (`Game.prepare`), puis on les jette (`dropStandIns`) : les shaders, eux, restent
 */

type Drawn = THREE.Mesh & { isPoints?: boolean; isLine?: boolean; isLineSegments?: boolean; isBatchedMesh?: boolean };

/** Les matériaux des bâtiments : ils servent dès la première maison, dans un lot et hors d'un lot */
const TOWN = () => [mats.lit, mats.body, mats.glow, crowdMat];

/** Une couleur unie, sans lumière : le shader des flammes et des torches, qui ne paraissent que le soir */
const PLAIN = new THREE.MeshBasicMaterial();

/** Les attributs qu'aura la géométrie, d'après le matériau (tous les modèles du jeu ont des normales et des couleurs RVB) */
const attrsOf = (m: THREE.Material, normal: boolean): Record<string, number> => ({ position: 3, ...(normal ? { normal: 3 } : {}), ...(m.vertexColors ? { color: 3 } : {}) });

/** L'objet n'a encore rien à dessiner */
const empty = (o: Drawn) => !!(o.isMesh || o.isPoints || o.isLine) && !!o.geometry && !o.geometry.attributes.position;

function batched(m: THREE.Material): THREE.BatchedMesh {
  const b = new THREE.BatchedMesh(1, 3, 0, m);
  b.addInstance(b.addGeometry(hollow(attrsOf(m, true))));
  return b;
}

/** Les doublures de ce qui est vide dans la scène, et des matériaux des bâtiments */
export function standIns(scene: THREE.Object3D): THREE.Group {
  const out = new THREE.Group(), done = new Set<string>();
  out.name = 'doublures';
  const add = (key: string, make: () => THREE.Object3D) => {
    if (done.has(key)) return;
    done.add(key);
    const o = make();
    o.castShadow = o.receiveShadow = true;
    out.add(o);
  };
  const mesh = (m: THREE.Material, normal: boolean) => add(`${m.uuid}|${normal}`, () => new THREE.Mesh(hollow(attrsOf(m, normal)), m));
  mesh(PLAIN, true);
  for (const m of TOWN()) { mesh(m, true); add(`${m.uuid}|lot`, () => batched(m)); }
  scene.traverse((obj) => {
    const o = obj as Drawn;
    if (!empty(o)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (o.isBatchedMesh) add(`${m.uuid}|lot`, () => batched(m));
      else if (o.isPoints) add(`${m.uuid}|points`, () => new THREE.Points(hollow(attrsOf(m, false)), m));
      else if (o.isLine) add(`${m.uuid}|traits`, () => new THREE.LineSegments(hollow(attrsOf(m, false)), m as THREE.LineBasicMaterial));
      else {
        // (un matériau éclairé a toujours des normales ; les autres, selon la géométrie : les deux se préparent)
        mesh(m, true);
        if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) mesh(m, false);
      }
    }
  });
  return out;
}

/** Retire les doublures de la scène ; leurs matériaux, partagés avec les vrais objets, restent */
export function dropStandIns(g: THREE.Group) {
  g.removeFromParent();
  for (const o of g.children as THREE.Mesh[]) { if ((o as unknown as THREE.BatchedMesh).isBatchedMesh) (o as unknown as THREE.BatchedMesh).dispose(); else o.geometry.dispose(); }
}
