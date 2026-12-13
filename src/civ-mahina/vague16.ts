import type { KindId } from '../build/catalog';

/**
 * Vague 16 des Mahina (modèles : `render/models/mahina/vague16.ts`) : la tête de pont, sur l'île de guerre (celle des
 * Écumeurs dans l'histoire des pirates), bâtie comme le village à chaque âge (choix de l'auteur du 13 déc. 2026, bug B8 de
 * l'essai pirates). Les noms restent ceux du catalogue
 */
export const DONE: Partial<Record<KindId, number[]>> = {
  frontTower: [2, 3, 4, 5], frontInfirmary: [2, 3, 4, 5], fort: [3, 4, 5], battery: [3, 4, 5], frontForge: [3, 4, 5],
  garrison: [4, 5], milHospital: [4, 5], soldierClub: [4, 5], garrisonHouse: [4, 5], milHeliport: [4, 5], radar: [4, 5],
};

export const NAMES: Partial<Record<KindId, string[]>> = {};
