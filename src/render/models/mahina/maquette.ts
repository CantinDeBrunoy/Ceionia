import type { Parts } from '../../parts';
import type { ModelKit } from '../../frame';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';

/**
 * Les bâtiments mahina à la norme de détail (« façon maquette », skill `batiment-maquette`), avec leur version de loin. Chaque
 * fichier du dossier `maquette/` exporte `MODELS` : ils sont tous chargés ici, sans liste à tenir. Une sorte tient dans un seul
 * fichier. Elle passe avant le dessin des vagues (`vagueN.ts`), qui garde les âges pas encore refaits
 */
export interface MahinaMaquette {
  /** l'emprise pour laquelle elle est dessinée, à sa taille : jamais agrandie. Un ancien plus petit garde l'ancien dessin */
  size: number;
  /** plafond de triangles, s'il n'est pas celui de l'emprise (`tests/maquetteMahina.test.ts`) */
  cap?: number;
  ages: Partial<Record<number, (p: Parts, K: ModelKit, v: number, o: ModelOpts) => void>>;
}
export type MahinaMaquettes = Partial<Record<KindId, MahinaMaquette>>;

const FILES = import.meta.glob<{ MODELS: MahinaMaquettes }>('./maquette/*.ts', { eager: true });
export const MAHINA_MAQUETTES: [KindId, MahinaMaquette][] = Object.values(FILES).flatMap((f) => Object.entries(f.MODELS) as [KindId, MahinaMaquette][]);
const BY_KIND = new Map(MAHINA_MAQUETTES);

/** Le dessin à la norme de cette sorte à cet âge, pour cette emprise, ou rien */
export function mahinaMaquette(kind: KindId, age: number, size: number) {
  const m = BY_KIND.get(kind);
  return m && m.size === size ? m.ages[age] : undefined;
}
