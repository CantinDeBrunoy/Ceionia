import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { getModel, setModelAlly } from '../src/render/models';
import { Parts } from '../src/render/parts';
import { KINDS, KIND_ORDER, type KindId } from '../src/build/catalog';
import { setTale } from '../src/sim/tale';
import { houseScene } from '../src/render/buildings';

/**
 * Les bâtiments refaits façon maquette (chantier du 20 déc. 2026) : plus riches que le plafond d'une case (3 000 triangles),
 * ils ont une version de loin (`Model.far`), dix fois plus légère, que le jeu prend au-delà de la distance des détails
 */
// Une couleur absente (`[a, b, c][v]` au-delà de trois) donne une pièce blanche, sans erreur
let missing = 0;
for (const m of ['add', 'water'] as const) {
  const orig = Parts.prototype[m] as (...a: unknown[]) => void;
  Parts.prototype[m] = function (this: Parts, ...a: unknown[]) { if (!Number.isFinite(a[4])) missing++; orig.apply(this, a); } as never;
}
const tris = (g: THREE.BufferGeometry | null | undefined) => (g ? g.attributes.position.count / 3 : 0);
// [sorte, âges, taille, plafond de près, débord de la version de loin hors de la case]. Le port, 3 × 3, était à 10 000-14 000
// triangles avant sa refonte : il redescend sous 9 500. Son môle et le platelage de la jetée s'avancent sur l'eau
// Le moulin compte ses ailes (`rotor`, environ 460 triangles) : 7 000. L'aéroport, 4 × 4, était à 7 400-7 900 triangles
// (800 par case) : 12 500
const MAQUETTE: [KindId, number[], number, number?, number?][] = [['quarry', [1, 2, 3, 4, 5], 1], ['lumber', [1, 2, 3, 4, 5], 1], ['apiary', [1, 2, 3], 1], ['mill', [2, 3, 4, 5], 2, 7000], ['mine', [2, 3, 4, 5], 2], ['police', [1], 2], ['aerodrome', [3, 4, 5], 3, 9500], ['school', [5], 2], ['oilwell', [3, 4, 5], 1], ['carworks', [3, 4, 5], 2], ['workshop', [4, 5], 2], ['tradepost', [2, 3, 4, 5], 2], ['shipyard', [2, 3, 4, 5], 3, 9500], ['heliport', [4, 5], 2], ['station', [3, 4, 5], 2], ['maglev', [5], 2], ['airport', [4, 5], 4, 12500],
  // lot 3 : commerces et loisirs
  ['tavern', [2, 3, 4, 5], 1], ['baths', [2, 3, 4, 5], 2], ['barber', [1, 2, 3, 4, 5], 1], ['tennis', [3, 4, 5], 1], ['basket', [4, 5], 1],
  ['alpine', [3, 4, 5], 2],
  ['theater', [2, 3, 4, 5], 2],
  ['arena', [1, 2, 3, 4, 5], 3, 9500],
  // lot 4 : services
  ['health', [0, 2, 3, 4, 5], 2], ['school', [0, 3], 2], ['research', [5], 2], ['observatory', [4, 5], 1],
  ['police', [2, 3, 4, 5], 2],
  ['fire', [0, 2, 3, 4, 5], 2],
  ['lab', [3, 4, 5], 1],
  // lot 5 : campagne
  ['stable', [1, 2, 3, 4, 5], 2], ['pen', [0, 1, 2, 3, 4, 5], 2], ['farm', [0, 1, 2, 3, 4, 5], 1, 4000], ['apiary', [4, 5], 1], ['vfarm', [5], 1],
  // lot 6a : temple, ambassade, manoir
  ['temple', [2, 3, 4, 5], 2],
  ['embassy', [2, 3, 4, 5], 2],
  ['manor', [2, 3, 4, 5], 2],
  // lot 6b : place et monuments
  ['senate', [1], 2],
  ['concord', [2, 3, 4, 5], 2],
  ['triumph', [2], 2],
  ['gather', [0, 1, 2, 3, 4, 5], 3, 9500], ['zoo', [4, 5], 3, 9500],
  // lots 6c et 7 : fusion, arcologie, eau
  ['well', [0, 1, 2, 3, 4, 5], 1, 3000], ['watertower', [3, 4, 5], 1], ['fusion', [5], 3, 9500], ['arcology', [5], 3, 9500],
  // lot 8a : tours de garde, caserne, batterie
  ['watchtower', [0, 1, 2, 3, 4, 5], 1], ['frontTower', [2, 3, 4, 5], 1], ['barracks', [1, 2, 3, 4, 5], 2], ['battery', [3, 4, 5], 2],
  // lot 8b : ville de garnison
  ['garrison', [4, 5], 2], ['milHospital', [4, 5], 2], ['soldierClub', [4, 5], 2], ['milHeliport', [4, 5], 2], ['radar', [4, 5], 2],
  // lot 8c : tête de pont
  ['frontInfirmary', [2, 3, 4, 5], 2], ['frontForge', [3, 4, 5], 2], ['fort', [3, 4, 5], 6, 12500],
  // lot 9a : alliés, la guerre
  ['allyBarracks', [2, 3, 4, 5], 2], ['allyShipyard', [2, 3, 4, 5], 2], ['allyHospital', [2, 3, 4, 5], 2],
  // lot 9b : alliés, le commerce et les Jeux
  ['merchantPort', [3, 4, 5], 3, 9500],
  ['exchangeHall', [3, 4, 5], 2],
  ['gamesSite', [4, 5], 3, 9500],
  // lot 9c : alliés, l'école et la science
  ['commonSchool', [3, 4, 5], 2], ['dispensary', [3, 4, 5], 2], ['researchCenter', [4, 5], 2],
  // lot 10 : la Préhistoire restante
  ['workshop', [0], 2], ['lumber', [0], 1], ['quarry', [0], 1], ['apiary', [0], 1], ['pier', [0], 1, 6500, 0.35],
  // lot 11 : les maisons (de une à trois cents dans un village : plafond bas, version de loin très légère)
  ['house', [0, 1, 2, 3, 4, 5], 1, 3200], ['garrisonHouse', [4, 5], 1, 3200],
  // lot 14a : l’acropole et le forum
  ['acropolis', [1, 2, 3, 4, 5], 3, 9500],
  ['forum', [1, 2, 3, 4, 5], 3, 9500],
  // lot 14b : le pouvoir et les monuments
  ['senate', [2, 3, 4, 5], 2],
  ['triumph', [3, 4, 5], 2],
  ['landmark', [2, 3, 4, 5], 2],
  // lot 14c : l’Antiquité, la forge et l’école
  ['workshop', [1, 2, 3], 2],
  ['school', [1, 2, 4], 2],
  ['fire', [1], 2],
  ['health', [1], 2],
  ['temple', [1], 2],
  ['theater', [1], 2],
  ['baths', [1], 2],
  // lot 14d : le cimetière et les explorateurs
  ['cemetery', [0, 1, 2, 3, 4, 5], 2],
  ['explorers', [2, 3, 4, 5], 2],
  // lot 14e : la mer
  ['lighthouse', [2, 3, 4, 5], 2],
  ['fishmarket', [2, 3, 4, 5], 2],
  ['offshore', [4, 5], 3, 9500],
  // lot 14f : l’industrie
  ['refinery', [3, 4, 5], 3, 9500], ['brickworks', [3, 4, 5], 2], ['powerplant', [4, 5], 3, 9500],
  // lot 14g : le sport
  ['football', [3, 4, 5], 3, 12500], ['stadium', [3, 4, 5], 3, 11000], ['racetrack', [4, 5], 3, 11000],
  // lot 14h : les fêtes
  ['circus', [2, 3, 4, 5], 3, 11500], ['funfair', [3, 4, 5], 3, 11500], ['waterpark', [4, 5], 3, 11500],
  // lot 14i : la gare, le cosmodrome, la caserne, la place et le zoo
  ['terminal', [3, 4, 5], 3, 9500], ['spaceport', [5], 4, 12500],
  // ports
  ['harbor', [1, 2, 3, 4, 5], 3, 9500, 1.4], ['pier', [1, 2, 3, 4, 5], 1, 6500, 0.35]];

/** Les bâtiments au style de l'allié : dessinés une fois par allié (les Septi : la place `asie`, sur la carte des pirates) */
const ALLIED = new Set<KindId>(['allyBarracks', 'allyShipyard', 'allyHospital', 'merchantPort', 'exchangeHall', 'commonSchool', 'dispensary', 'researchCenter', 'gamesSite']);
type Ally = 'orient' | 'asie' | 'septi';
const withAlly = (ally: Ally, fn: () => void) => {
  setModelAlly(ally === 'orient' ? 'orient' : 'asie');
  setTale(ally === 'septi' ? { isles: { kind: 'pirates' } } as never : null);
  try { fn(); } finally { setModelAlly(null); setTale(null); }
};

describe('bâtiments façon maquette', () => {
  it('l’antenne du radar et les rotors de l’héliport militaire tournent', () => {
    const turns = (kind: KindId, age: number) => (getModel(kind, age, { v: 0, L: false, R: false, F: true }).sways ?? []).filter((w) => w.spin).length;
    for (const age of [4, 5]) expect(turns('radar', age), `radar à l’âge ${age}`).toBeGreaterThan(0);
    expect(turns('milHeliport', 4)).toBeGreaterThanOrEqual(2);
  });

  it('tout modèle qui a une version de loin est dans la liste ci-dessus, donc sous son plafond', () => {
    for (const kind of KIND_ORDER)
      for (let age = KINDS[kind].minAge; age < 6; age++)
        if (getModel(kind, age, { v: 0, L: false, R: false, F: true }).far) expect(MAQUETTE.some(([k, ages]) => k === kind && ages.includes(age)), `${kind} à l’âge ${age}`).toBe(true);
  });

  for (const [kind, ages, size, cap = 6500, over = 0] of MAQUETTE)
    it(`${kind} : sous ${cap} triangles de près, une version de loin légère, sur sa parcelle`, () => {
      for (const ally of (ALLIED.has(kind) ? ['orient', 'asie', 'septi'] : ['orient']) as Ally[]) withAlly(ally, () => {
      for (const age of ages)
        // le jeu tire six variantes, `getModel` en range trois en mémoire : partir de la dernière, pour qu'elle soit dessinée
        for (let v = 5; v >= 0; v--) {
          missing = 0;
          const m = getModel(kind, age, { v, L: false, R: false, F: true });
          const near = tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s, w) => s + tris(w.geo) + tris(w.glow), 0) + tris(m.rotor?.geo);
          const label = `${kind} à l’âge ${age}, variante ${v}${ALLIED.has(kind) ? `, allié ${ally}` : ''}`;
          expect(missing, `${label} : pièces sans couleur`).toBe(0);
          expect(near, label).toBeLessThan(cap);
          expect(m.far, label).toBeTruthy();
          const far = tris(m.far!.body) + tris(m.far!.glow);
          expect(far, label).toBeLessThan(Math.min(1500, near / 4));
          const p = m.far!.body.attributes.position;
          for (let i = 0; i < p.count; i++) expect(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))), label).toBeLessThan(size / 2 + 0.02 + over);
        }
      });
    });

  /** Les maisons façon maquette : par âge, la hauteur au-dessus de laquelle il n'y a que le toit, et celle du toit au bord de la case */
  // (la hauteur des toits au bord de la case, là où deux maisons se touchent ; 0 : la hutte ne touche pas ses voisines ; la tour futuriste se tient par sa passerelle, à la même hauteur aux quatre rangs)
  const HOUSES: [age: number, above: number, top: (v: number) => number][] = [[0, 0.55, () => 0], [1, 0.4, (v) => [0.48, 0.64, 0.51][v % 3]], [2, 0.55, () => 1], [3, 0.55, (v) => (v % 3 === 1 ? 0.72 : 0.77)], [4, 0.45, (v) => [0.65, 0.67, 1.03][v % 3]], [5, 0.5, () => 1.14]];
  for (const [age, above, tall] of HOUSES)
    it(`les maisons de l’âge ${age} se rejoignent, de près comme de loin, et restent légères dans tous leurs voisinages, avec et sans scène`, () => {
      const reach = (g: THREE.BufferGeometry, side: number) => { const a = g.attributes.position; let m = -9; for (let i = 0; i < a.count; i++) if (a.getY(i) > above) m = Math.max(m, side * a.getX(i)); return m; };
      const top = (g: THREE.BufferGeometry, side: number) => { const a = g.attributes.position; let m = 0; for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - side * 0.5) < 1e-3) m = Math.max(m, a.getY(i)); return m; };
      for (const scene of [false, true]) for (let v = 0; v < 6; v++) for (let row = 0; row < (age === 2 ? 4 : 1); row++) for (let tier = 0; tier < (age === 5 ? 4 : 1); tier++) for (const L of [false, true]) for (const R of [false, true]) for (const F of [false, true]) {
        const m = getModel('house', age, { v, L, R, F, row, tier, scene }), height = tall(v), id = `variante ${v}, bloc ${row}, rang ${tier}, ${+L}${+R}${+F}${scene ? ', scène' : ''}`;
        expect(tris(m.body) + tris(m.glow), id).toBeLessThan(3200);
        expect(tris(m.far!.body) + tris(m.far!.glow), `${id}, de loin`).toBeLessThanOrEqual(250);
        expect(m.sways ?? [], id).toHaveLength(0); expect(m.crowd ?? null, id).toBeNull(); expect(m.smoke.length / 4, id).toBeLessThanOrEqual(1);
        for (const g of [m.body, m.far!.body]) for (const [side, joined] of [[-1, L], [1, R]] as [number, boolean][]) {
          // accolée : le toit va jusqu'au bord de la case, à la même hauteur chez les deux ; libre : il s'arrête avant
          if (joined && height) { expect(reach(g, side), id).toBeGreaterThan(0.499); expect(top(g, side), id).toBeCloseTo(height, 1); } else expect(reach(g, side), id).toBeLessThan(0.48);
        }
      }
    });

  it('les maisons de la garnison restent légères et immobiles, à nos couleurs, dans leurs douze variantes, avec et sans scène', () => {
    for (const age of [4, 5]) for (const scene of [false, true]) for (let v = 0; v < 12; v++) {
      const m = getModel('garrisonHouse', age, { v, L: false, R: false, F: false, scene }), id = `âge ${age}, variante ${v}${scene ? ', scène' : ''}`;
      expect(tris(m.body) + tris(m.glow), id).toBeLessThan(3200);
      expect(tris(m.far!.body) + tris(m.far!.glow), `${id}, de loin`).toBeLessThanOrEqual(250);
      expect(m.sways ?? [], id).toHaveLength(0); expect(m.crowd ?? null, id).toBeNull(); expect(m.smoke.length / 4, id).toBeLessThanOrEqual(1);
      for (const g of [m.body, m.far!.body]) {
        const p = g.attributes.position, c = g.attributes.color; let blason = false;
        for (let i = 0; i < p.count; i++) { expect(Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))), id).toBeLessThan(0.51); if (c.getZ(i) < -0.45) blason = true; }
        expect(blason, id).toBe(true);
      }
    }
    const o = { v: 1, L: false, R: false, F: false }; expect(getModel('garrisonHouse', 4, { ...o, scene: true })).not.toBe(getModel('garrisonHouse', 4, o));
  });

  it('une maison sur dix environ porte une petite scène, rarement deux voisines, et la clé du modèle les distingue', () => {
    let n = 0, pairs = 0; const N = 200;
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) if (houseScene(x, z)) { n++; if (houseScene(x + 1, z)) pairs++; }
    expect(n / (N * N)).toBeGreaterThan(0.08); expect(n / (N * N)).toBeLessThan(0.12); expect(pairs / (N * N)).toBeLessThan(0.02);
    const o = { v: 1, L: false, R: false, F: true, row: 0 };
    expect(getModel('house', 2, { ...o, scene: true })).not.toBe(getModel('house', 2, o));
    expect(getModel('house', 2, { ...o, scene: false })).toBe(getModel('house', 2, o));
  });
});
