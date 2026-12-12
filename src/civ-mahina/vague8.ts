import type { KindId } from '../build/catalog';

/**
 * Vague 8 des Mahina (modèles : `render/models/mahina/vague8.ts`) : les décorations et les finitions. La lampe, la clôture et
 * la statue des trois premiers âges, la mare de l'Antiquité, et notre aile de l'école commune (l'Industriel, le Moderne et le
 * Futuriste). Une case vide : le nom européen reste. La traduction anglaise des noms va dans `i18n/en/catalog.ts`
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  lamp: [0, 1, 2], fence: [0, 1, 2], statue: [0, 1, 2], pond: [1], commonSchool: [3, 4, 5],
  // (relecture du commun : le cimetière des pā reprend le paepae des ancêtres)
  cemetery: [2],
};

export const NAMES: Partial<Record<KindId, string[]>> = {
  lamp: ['', 'Torche de bambou', 'Lampe de bancoulier', '', '', ''],
  fence: ['Palissade de bambou', 'Muret de basalte', 'Clôture de roseaux', '', '', ''],
  // (l'Industriel : le navigateur de bronze sur sa proue, de la vague 10 ; l'âge 2 : la mare reprise de l'européenne, sa
  // cabane sur pilotis et son ponton, plus « aux canards » : 12 déc. 2026)
  statue: ['Pierre dressée', 'Poteau sculpté', 'Sculpture de pierre', 'Statue du navigateur', '', ''],
  pond: ['', 'Mare aux taros', 'Étang du pā', '', '', ''],
  // (reprend la liste de la vague 6, que celle-ci remplace : le paepae des ancêtres aux pā aussi)
  cemetery: ['', 'Paepae des ancêtres', 'Paepae des ancêtres', '', '', ''],
};
