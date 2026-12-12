import type { Civ } from '../civ';

/**
 * Le blason du village du joueur : deux couleurs (le champ du drapeau, l'emblème), un emblème et une forme de drapeau. Il
 * teint tous les drapeaux du joueur et les tissus de ses troupes (voir `render/teamPaint.ts`). Sauvé avec la partie
 * (`World.blason`) ; une ancienne partie prend `DEFAULT_BLASON`
 */

/** Les teintes proposées. Ni turquoise ni rouge laqué : ce sont les couleurs des Sablais et des Jadéens */
export const BLASON_COLORS = {
  azur: 0x2f5fa8,
  nuit: 0x22355c,
  pourpre: 0x6b3a8c,
  bordeaux: 0x7a2433,
  rouge: 0xb8342c,
  vert: 0x2e6b3f,
  ocre: 0xc07a2a,
  or: 0xe2b443,
  argent: 0xe8e4da,
  noir: 0x2b2a2e,
} as const;
export type BlasonColor = keyof typeof BLASON_COLORS;
export const COLOR_KEYS = Object.keys(BLASON_COLORS) as BlasonColor[];

/** Noms des teintes, à traduire au moment de l'affichage (`tr`) */
export const COLOR_NAME: Record<BlasonColor, string> = {
  azur: 'Azur', nuit: 'Bleu nuit', pourpre: 'Pourpre', bordeaux: 'Bordeaux', rouge: 'Gueules', vert: 'Sinople',
  ocre: 'Ocre', or: 'Or', argent: 'Argent', noir: 'Sable',
};

/**
 * Tous les emblèmes : ceux de l'Europe, puis ceux des Mahina (`docs/civ-polynesiens.md` : de la mer, du ciel, des plantes et
 * des frises de tapa, rien de sacré). Chaque peuple n'en propose que les siens (`CIV_EMBLEMS`) ; les vagues sont aux deux
 */
export const EMBLEMS = ['montagne', 'soleil', 'arbre', 'epis', 'etoile', 'vague', 'tour', 'couronne',
  'lune', 'compas', 'pirogue', 'fregate', 'tiare', 'cocotier', 'tapa',
  // (le soleil des îles : réservé aux Septi, le peuple ami de l'île pirate. Aucun peuple jouable ne le propose encore, mais un
  // blason qui le porte se relit)
  'ra'] as const;
export type Emblem = (typeof EMBLEMS)[number];
export const EMBLEM_NAME: Record<Emblem, string> = {
  montagne: 'Montagne', soleil: 'Soleil', arbre: 'Arbre', epis: 'Épis', etoile: 'Étoile', vague: 'Vagues', tour: 'Tour', couronne: 'Couronne',
  lune: 'Croissant de lune', compas: 'Étoile de navigation', pirogue: 'Pirogue double', fregate: 'Frégate', tiare: 'Fleur de tiaré',
  cocotier: 'Cocotier', tapa: 'Frise de tapa', ra: 'Soleil des îles',
};

/**
 * Forme du drapeau. L'Europe : droit, à queue d'aronde, en flamme (pointe). Les Mahina : voile de grande pirogue (en pince
 * de crabe, deux cornes au bout), disque de lune, pale de pagaie. L'ordre compte : le shader lit l'index (`uTeamShape`)
 */
export const SHAPES = ['droit', 'aronde', 'flamme', 'voile', 'lune', 'pagaie'] as const;
export type FlagShape = (typeof SHAPES)[number];
export const SHAPE_NAME: Record<FlagShape, string> = {
  droit: 'Droit', aronde: 'À queue d’aronde', flamme: 'En flamme', voile: 'Voile de pirogue', lune: 'Lune', pagaie: 'Pagaie',
};

/** Les emblèmes et les formes que propose la fenêtre du blason à chaque peuple */
export const CIV_EMBLEMS: Record<Civ, readonly Emblem[]> = {
  europe: ['montagne', 'soleil', 'arbre', 'epis', 'etoile', 'vague', 'tour', 'couronne'],
  polynesiens: ['lune', 'compas', 'vague', 'pirogue', 'fregate', 'tiare', 'cocotier', 'tapa'],
};
export const CIV_SHAPES: Record<Civ, readonly FlagShape[]> = { europe: ['droit', 'aronde', 'flamme'], polynesiens: ['voile', 'lune', 'pagaie'] };

/** Une forme découpée met l'emblème vers la hampe (le disque de lune le garde au milieu) */
export const shapeCut = (s: FlagShape) => s !== 'droit' && s !== 'lune';

export interface Blason { a: BlasonColor; b: BlasonColor; e: Emblem; s: FlagShape }

/** Azur et or à la montagne, comme les sommets du titre du jeu */
export const DEFAULT_BLASON: Blason = { a: 'azur', b: 'or', e: 'montagne', s: 'droit' };
/** Le blason d'une partie neuve de chaque peuple : les Mahina, bleu nuit et argent au croissant de lune, en voile de grande pirogue */
export const CIV_BLASON: Record<Civ, Blason> = { europe: DEFAULT_BLASON, polynesiens: { a: 'nuit', b: 'argent', e: 'lune', s: 'voile' } };

/** Relit un blason sauvé (absent, abîmé ou d'une ancienne version : le blason par défaut du peuple, champ par champ) */
export function readBlason(v: unknown, civ: Civ = 'europe'): Blason {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Record<keyof Blason, unknown>>;
  const pick = <T extends string>(x: unknown, list: readonly T[], d: T): T => (list.includes(x as T) ? (x as T) : d);
  const D = CIV_BLASON[civ];
  const a = pick(o.a, COLOR_KEYS, D.a);
  let b = pick(o.b, COLOR_KEYS, D.b);
  // deux fois la même teinte : l'emblème ne se verrait plus
  if (b === a) b = a === 'or' ? 'argent' : 'or';
  return { a, b, e: pick(o.e, EMBLEMS, D.e), s: pick(o.s, SHAPES, D.s) };
}

/**
 * Le nom de l'île du joueur, choisi avec son blason (retour de joueurs, décision de l'auteur du 22 nov. 2026 : « affiché en
 * jeu »). Il remplace le titre du jeu en haut à gauche. Une ancienne partie, ou un joueur qui n'y touche pas : `DEFAULT_ISLE`
 */
export const DEFAULT_ISLE = 'Ceionia';
/** Longueur maximale du nom (il tient dans la carte du village, en haut à gauche) */
export const ISLE_MAX = 22;
/** Des noms à tirer au hasard (« Au hasard » de la fenêtre du blason) : des noms propres, non traduits */
export const ISLE_NAMES = [
  'Aubrelune', 'Brumeval', 'Clairmer', 'Ombrecime', 'Solmarée', 'Pierrelune', 'Galéane', 'Ventebrume', 'Hautepierre', 'Mirevague',
  'Ardéline', 'Belcime', 'Roche-Aurore', 'Verdane', 'Port-Écume', 'Lunerive', 'Orvane', 'Sablemont', 'Bois-Doré', 'Valmarine',
];

/** Relit ou nettoie un nom d'île : sans caractères de contrôle ni chevrons, espaces resserrés, `ISLE_MAX` au plus ; vide : le nom par défaut */
export function readIsleName(v: unknown): string {
  if (typeof v !== 'string') return DEFAULT_ISLE;
  const n = v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, ISLE_MAX).trim();
  return n || DEFAULT_ISLE;
}

/** Un nom d'île au hasard, autre que `avoid` */
export function randomIsleName(rnd = Math.random, avoid = ''): string {
  const pool = ISLE_NAMES.filter((n) => n !== avoid);
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

/** Un tirage au hasard (bouton « Au hasard » de la fenêtre), parmi les emblèmes et les formes du peuple */
export function randomBlason(rnd = Math.random, civ: Civ = 'europe'): Blason {
  const at = <T>(l: readonly T[]) => l[Math.floor(rnd() * l.length) % l.length];
  const a = at(COLOR_KEYS);
  // l'emblème clair sur un champ sombre et l'inverse, pour qu'il se lise de loin
  const light = (k: BlasonColor) => k === 'or' || k === 'argent' || k === 'ocre';
  const b = at(COLOR_KEYS.filter((k) => k !== a && light(k) !== light(a)));
  return { a, b, e: at(CIV_EMBLEMS[civ]), s: at(CIV_SHAPES[civ]) };
}

// ── les emblèmes, en tracés SVG dans un carré de 100 : les mêmes servent à la fenêtre (SVG) et à la texture des drapeaux
// (canvas, `Path2D`)
const poly = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
const star = (cx: number, cy: number, ro: number, ri: number, n: number, rot = -Math.PI / 2) =>
  poly(Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number]; }));
/** un grain d'épi : une amande penchée */
const grain = (x: number, y: number, side: number) => {
  const dx = side * 9, dy = -7;
  return `M${x} ${y} Q${x + dx * 0.2 + side * 6} ${y + dy * 0.1 + 3} ${x + dx} ${y + dy} Q${x + dx * 0.2 - side * 1} ${y + dy - 4} ${x} ${y} Z`;
};
const ear = (x: number, lean: number) => {
  let d = poly([[x - 1.6, 92], [x + 1.6, 92], [x + 1.6 + lean, 30], [x - 1.6 + lean, 30]]);
  for (let k = 0; k < 5; k++) { const y = 74 - k * 10, xx = x + (lean * (92 - y)) / 62; d += grain(xx, y, -1) + grain(xx, y, 1); }
  return d + grain(x + lean, 30, -0.4) ;
};

export const EMBLEM_PATH: Record<Emblem, string> = {
  montagne: poly([[6, 84], [36, 30], [47, 46], [62, 20], [94, 84]]),
  soleil: circle(50, 50, 19) + Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6, c = Math.cos(a), s = Math.sin(a), w = 0.16;
    return poly([[50 + Math.cos(a - w) * 24, 50 + Math.sin(a - w) * 24], [50 + c * 42, 50 + s * 42], [50 + Math.cos(a + w) * 24, 50 + Math.sin(a + w) * 24]]);
  }).join(''),
  arbre: poly([[44, 92], [56, 92], [55, 62], [45, 62]]) + circle(50, 38, 26) + circle(30, 52, 14) + circle(70, 52, 14),
  epis: ear(50, 0) + ear(32, -6) + ear(68, 6),
  etoile: star(50, 52, 44, 18, 5),
  vague: [24, 50, 76].map((y) => `M6 ${y} Q19 ${y - 14} 32 ${y} T58 ${y} T84 ${y} T96 ${y - 4} V${y + 9} Q90 ${y + 5} 84 ${y + 9} T58 ${y + 9} T32 ${y + 9} Q19 ${y - 5} 6 ${y + 9} Z`).join(''),
  tour: poly([[26, 92], [74, 92], [70, 36], [76, 36], [76, 16], [66, 16], [66, 24], [56, 24], [56, 16], [44, 16], [44, 24], [34, 24], [34, 16], [24, 16], [24, 36], [30, 36]]),
  couronne: poly([[16, 70], [10, 30], [32, 50], [50, 20], [68, 50], [90, 30], [84, 70]]) + poly([[16, 76], [84, 76], [84, 88], [16, 88]]),
  // (les Mahina)
  lune: 'M62 12 A40 40 0 1 0 62 88 A42 42 0 0 1 62 12 Z',
  compas: star(50, 50, 46, 11, 4) + star(50, 50, 30, 8, 4, -Math.PI / 4),
  pirogue: poly([[6, 72], [94, 72], [86, 84], [14, 84]]) + poly([[48, 72], [52, 72], [51, 30], [49, 30]])
    + poly([[50, 66], [22, 12], [40, 28], [60, 24], [82, 8]]),
  fregate: poly([[2, 38], [28, 46], [44, 40], [50, 48], [56, 40], [72, 46], [98, 38], [72, 55], [56, 53], [53, 64], [59, 80], [50, 70], [41, 80], [47, 64], [44, 53], [28, 55]]),
  tiare: Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 - Math.PI / 2, P = (r: number, da: number): [number, number] => [50 + Math.cos(a + da) * r, 50 + Math.sin(a + da) * r];
    return poly([P(4, -0.9), P(30, -0.32), P(44, 0.02), P(36, 0.36), P(6, 0.9)]);
  }).join('') + circle(50, 50, 8),
  cocotier: poly([[42, 94], [54, 94], [56, 70], [60, 44], [55, 42], [50, 68]])
    + [[16, 50], [22, 24], [52, 10], [82, 22], [90, 50]].map(([x, y]) => {
      const mx = (57 + x) / 2, my = Math.min(40, y) - 6;
      return poly([[57, 40], [mx, my - 4], [x, y], [mx, my + 5]]);
    }).join('') + circle(53, 45, 5) + circle(62, 45, 5),
  tapa: Array.from({ length: 5 }, (_, i) => poly([[8 + i * 17, 10], [24 + i * 17, 10], [16 + i * 17, 32]])
    + poly([[8 + i * 17, 90], [24 + i * 17, 90], [16 + i * 17, 68]])).join('') + poly([[6, 44], [94, 44], [94, 56], [6, 56]]),
  // le soleil des îles (les Septi, peuple ami de l'île pirate) : un disque et seize rayons en dents de tapa, longs et courts tour à tour
  ra: circle(50, 50, 17) + Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 - Math.PI / 2, r = i % 2 ? 34 : 46, w = i % 2 ? 0.17 : 0.21;
    return poly([[50 + Math.cos(a - w) * 20, 50 + Math.sin(a - w) * 20], [50 + Math.cos(a) * r, 50 + Math.sin(a) * r], [50 + Math.cos(a + w) * 20, 50 + Math.sin(a + w) * 20]]);
  }).join(''),
};
/** L'ouverture des emblèmes (porte de la tour, fenêtre) : percée dans la couleur du champ */
export const EMBLEM_HOLE: Partial<Record<Emblem, string>> = {
  tour: `M43 92 V72 A7 7 0 0 1 57 72 V92 Z`,
};

/** Le contour du drapeau dans un rectangle de 100 × 66 (hampe à gauche) */
export const SHAPE_PATH: Record<FlagShape, string> = {
  droit: 'M0 0 H100 V66 H0 Z',
  aronde: 'M0 0 H100 L76 33 L100 66 H0 Z',
  flamme: 'M0 0 L100 24 L100 42 L0 66 Z',
  voile: 'M0 13 L100 0 Q66 33 100 66 L0 53 Z',
  lune: 'M17 33 A33 33 0 1 0 83 33 A33 33 0 1 0 17 33 Z',
  pagaie: 'M0 28 Q20 2 64 4 Q92 6 100 33 Q92 60 64 62 Q20 64 0 38 Z',
};

export const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

/** L'emblème seul, en SVG (dans `size` pixels), de la couleur `fill` */
export function emblemSvg(e: Emblem, fill: string, size = 28, holeFill = 'none') {
  const hole = EMBLEM_HOLE[e] ? `<path d="${EMBLEM_HOLE[e]}" fill="${holeFill}"/>` : '';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><path d="${EMBLEM_PATH[e]}" fill="${fill}" fill-rule="nonzero"/>${hole}</svg>`;
}

/** Le drapeau entier en SVG, comme il flotte en jeu : le champ découpé à sa forme, l'emblème au milieu (vers la hampe pour une forme découpée) */
export function flagSvg(bl: Blason, width = 160) {
  const A = hex(BLASON_COLORS[bl.a]), B = hex(BLASON_COLORS[bl.b]);
  // mêmes proportions que le shader (render/teamPaint.ts) : un carré de 0,74 de la hauteur, centré à 0,5 ou 0,42 de la longueur
  const side = 66 * 0.74, cx = shapeCut(bl.s) ? 42 : 50, k = side / 100;
  const hole = EMBLEM_HOLE[bl.e] ? `<path d="${EMBLEM_HOLE[bl.e]}" fill="${A}"/>` : '';
  return `<svg viewBox="-2 -2 104 70" width="${width}" height="${(width * 70) / 104}" aria-hidden="true">
    <path d="${SHAPE_PATH[bl.s]}" fill="${A}" stroke="rgba(0,0,0,.2)" stroke-width="1" stroke-linejoin="round"/>
    <g transform="translate(${cx - side / 2} ${33 - side / 2}) scale(${k})"><path d="${EMBLEM_PATH[bl.e]}" fill="${B}"/>${hole}</g></svg>`;
}
