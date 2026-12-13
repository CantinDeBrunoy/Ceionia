import type { Parts } from '../parts';

/**
 * Le signe de l'école (retour n° 5 de l'auteur, 12 déc. 2026) : un clocheton de l'âge, d'un bleu sourd, avec un petit pennon au livre,
 * pour que l'école se distingue des autres bâtiments sans crier. Préhistoire : un poteau peint. Mahina : un poteau sculpté.
 * La pierre du fût suit l'âge (bois, pierre, calcaire, brique, béton, blanc).
 */
const BLUE = 0x2f6fb5, MUTED = 0x4f6f96, NAVY = 0x2e4668, PAGE = 0xf4ecd8, WOOD = 0x6e4f33;
/** la pierre de la tour, par âge (bois, pierre, calcaire, brique, béton, blanc) */
const SHAFT = [0xa07050, 0xcfc6b4, 0xe6dccb, 0xc98a72, 0xc9ccd0, 0xf0f2f5];

/** le pennon au livre : une étoffe bleue et une page blanche */
function pennon(p: Parts, x: number, y: number, z: number, w: number) {
  p.box(w, w * 0.62, 0.012, x + w / 2, y, z, BLUE);
  p.box(w * 0.5, w * 0.22, 0.016, x + w * 0.5, y + w * 0.04, z, PAGE);
}

export function schoolSignParts(p: Parts, age: number, mahina: boolean) {
  if (mahina) {
    // le poteau du savoir : bas, sculpté, peint de bandes bleues et blanches, un petit fanion au livre
    const x = 0.64, z = -0.8, h = 0.95;
    p.cyl(0.045, 0.06, h, 6, x, 0, z, 0x5a3a24);
    for (let i = 0; i < 3; i++) p.cyl(0.05, 0.05, 0.1, 5, x, 0.2 + i * 0.28, z, i % 2 ? PAGE : MUTED);
    p.cone(0.055, 0.1, 6, x, h, z, NAVY);
    pennon(p, x + 0.03, h - 0.24, z, 0.22);
    return;
  }
  if (age === 0) {
    // préhistoire : un poteau de bois peint, un fanion au livre, pas de toit
    const x = 0.68, z = -0.78;
    p.cyl(0.035, 0.05, 0.9, 6, x, 0, z, WOOD);
    for (let i = 0; i < 3; i++) p.cyl(0.042, 0.042, 0.07, 6, x, 0.25 + i * 0.22, z, i % 2 ? PAGE : MUTED);
    p.cone(0.05, 0.09, 6, x, 0.9, z, NAVY);
    pennon(p, x + 0.02, 0.66, z, 0.2);
    return;
  }
  // la tour du savoir : un clocheton de l'âge, à peine plus haut que le toit, bande et toit d'un bleu sourd, petit pennon
  const x = 0.68, z = -0.78, a = Math.max(0, Math.min(5, age)), c = SHAFT[a];
  p.box(0.26, 0.06, 0.26, x, 0, z, 0x8a8478);
  p.box(0.2, 0.62, 0.2, x, 0.06, z, c);
  p.box(0.22, 0.04, 0.22, x, 0.4, z, MUTED);
  p.box(0.22, 0.03, 0.22, x, 0.68, z, 0x8a8478);
  for (const [dx, dz] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) p.box(0.035, 0.2, 0.035, x + dx, 0.71, z + dz, c);
  p.pyramid(0.28, 0.2, 0.28, x, 0.91, z, MUTED);
  p.cyl(0.015, 0.015, 0.3, 5, x, 1.1, z, WOOD);
  pennon(p, x + 0.01, 1.26, z, 0.2);
}
