import * as THREE from 'three';
import { describe, it, expect, afterEach } from 'vitest';
import '../src/i18n/data';
import { World } from '../src/world/world';
import { AGES, KINDS, KindId } from '../src/build/catalog';
import { getModel, type Model } from '../src/render/models';
import { makeRider, makeDraftHorse } from '../src/render/riders';
import { unitGeo } from '../src/render/emergency';
import { MAHINA_SCENE_PROPS, EUROPE_SCENE_PROPS } from '../src/render/expeditionScenes';
import { EVENTS } from '../src/sim/events';
import { MAHINA_EVENTS } from '../src/sim/missionsMahina';
import { CIV_DONE, CIVS, MAHINA_AGES, MAHINA_NAMES, readCiv, setCiv } from '../src/civ';
import { P0, P1, P2, P3, P4, P5, civTint } from '../src/render/models/civ-polynesiens';
import { CIV_BLASON, CIV_EMBLEMS, CIV_SHAPES, DEFAULT_BLASON, EMBLEM_PATH, SHAPE_PATH, randomBlason, readBlason } from '../src/sim/blason';

/**
 * Les Mahina, le peuple polynésien jouable (docs/civ-polynesiens.md) : sauvegarde, noms des âges, blason, et la couverture
 * des modèles (chaque sorte à chaque âge se construit, les paires de `CIV_DONE` ont leur modèle propre sous le budget)
 */

/** Triangles au plus d'un modèle propre, selon son emprise (skill nouvelle-civilisation, section 6) */
const BUDGET: Record<number, number> = { 1: 3000, 2: 4500, 3: 6500, 4: 9000, 6: 12000 };
const tris = (m: Model) => (m.body.attributes.position.count + (m.glow?.attributes.position.count ?? 0)) / 3;
/** Les couleurs d'un modèle, en entiers 0xRRGGBB (arrondies) */
function colors(m: Model): Set<number> {
  const c = m.body.attributes.color, out = new Set<number>();
  for (let i = 0; i < c.count; i++) out.add((Math.round(c.getX(i) * 255) << 16) | (Math.round(c.getY(i) * 255) << 8) | Math.round(c.getZ(i) * 255));
  return out;
}
/** Une couleur telle que les sommets la portent (l'espace linéaire de three.js), arrondie comme dans `colors` */
const stored = (hex: number) => { const c = new THREE.Color(hex); return (Math.round(c.r * 255) << 16) | (Math.round(c.g * 255) << 8) | Math.round(c.b * 255); };
const opts = { v: 0, L: false, R: false, F: true };
const pairs = (): [KindId, number][] => (Object.keys(KINDS) as KindId[]).flatMap((k) => AGES.map((_, a) => [k, a] as [KindId, number]).filter(([, a]) => a >= KINDS[k].minAge));

afterEach(() => setCiv('europe'));

describe('les Mahina : la partie', () => {
  it('une sauvegarde sans peuple se charge en Europe, une partie mahina se recharge mahina', () => {
    const w = new World();
    const d = w.toJSON() as Record<string, unknown>;
    expect(d.civ).toBeUndefined();
    const w2 = new World();
    w2.fromJSON(d);
    expect(w2.civ).toBe('europe');
    w.civ = 'polynesiens';
    const w3 = new World();
    w3.fromJSON(w.toJSON());
    expect(w3.civ).toBe('polynesiens');
    expect(readCiv('martiens')).toBe('europe');
    expect(CIVS).toEqual(['europe', 'polynesiens']);
  });

  it('les âges des Mahina ont leur nom et leur phrase, seulement dans une partie mahina', () => {
    expect(AGES[1].name).toBe('Antiquité');
    setCiv('polynesiens');
    expect(AGES.map((a) => a.name)).toEqual(MAHINA_AGES.map((a) => a.name));
    expect(AGES[5].tagline).toBe('Cités-récifs, nacre et voiles solaires');
    setCiv('europe');
    expect(AGES[1].name).toBe('Antiquité');
    // pas de « ; » dans les textes du jeu
    for (const a of MAHINA_AGES) expect(`${a.name} ${a.tagline}`).not.toContain(';');
  });

  it('les noms des bâtiments des Mahina : six âges, sans « ; »', () => {
    for (const names of Object.values(MAHINA_NAMES)) {
      expect(names!.length).toBe(6);
      for (const n of names!) expect(n).not.toContain(';');
    }
  });

  it('les imprévus de la mission des bêtes ramènent des cochons, et pas de loups sur l’île (lot 3)', () => {
    const kinds = (id: string) => EVENTS.find((e) => e.id === id)!.options.flatMap((o) => (o.bonus ?? []).flatMap((b) => (b.t === 'herd' ? b.kinds : [])));
    setCiv('polynesiens');
    for (const id of ['ram', 'lamb', 'bull']) expect(kinds(id), id).toEqual(['pig']);
    for (const id of ['ram', 'lamb', 'bull', 'wolves', 'cows']) expect(EVENTS.find((e) => e.id === id)!.options.length, id).toBe(MAHINA_EVENTS[id].options.length);
    setCiv('europe');
    expect(kinds('bull')).toEqual(['cow']);
    expect(kinds('lamb')).toEqual(['sheep']);
  });
});

describe('les Mahina : le blason', () => {
  it('bleu nuit et argent au croissant de lune, en voile de grande pirogue, pour une partie mahina', () => {
    expect(CIV_BLASON.polynesiens).toEqual({ a: 'nuit', b: 'argent', e: 'lune', s: 'voile' });
    expect(readBlason(undefined, 'polynesiens')).toEqual(CIV_BLASON.polynesiens);
    expect(readBlason(undefined)).toEqual(DEFAULT_BLASON);
    // une partie mahina sauvée sans blason (impossible aujourd'hui, mais lisible) prend le sien
    const w = new World();
    w.civ = 'polynesiens';
    const d = w.toJSON() as Record<string, unknown>;
    delete d.blason;
    const w2 = new World();
    w2.fromJSON(d);
    expect(w2.blason).toEqual(CIV_BLASON.polynesiens);
  });

  it('le soleil des îles (des Septi, le peuple ami de l’île pirate) : dessiné, absent des listes du joueur, relu dans une sauvegarde', () => {
    expect(EMBLEM_PATH.ra).toMatch(/^M/);
    for (const c of CIVS) expect(CIV_EMBLEMS[c]).not.toContain('ra');
    expect(readBlason({ a: 'nuit', b: 'or', e: 'ra', s: 'voile' }, 'polynesiens').e).toBe('ra');
  });

  it('chaque peuple a ses symboles et ses formes, tous dessinés ; le hasard reste chez le peuple', () => {
    for (const c of CIVS) {
      expect(CIV_EMBLEMS[c].length).toBe(8);
      expect(CIV_SHAPES[c].length).toBe(3);
      for (const e of CIV_EMBLEMS[c]) expect(EMBLEM_PATH[e]).toMatch(/^M/);
      for (const s of CIV_SHAPES[c]) expect(SHAPE_PATH[s]).toMatch(/^M/);
    }
    // ni écu ni chevalier : aucun symbole européen chez les Mahina, sauf les vagues
    expect(CIV_EMBLEMS.polynesiens.filter((e) => CIV_EMBLEMS.europe.includes(e))).toEqual(['vague']);
    for (let i = 0; i < 40; i++) {
      const b = randomBlason(Math.random, 'polynesiens');
      expect(CIV_EMBLEMS.polynesiens).toContain(b.e);
      expect(CIV_SHAPES.polynesiens).toContain(b.s);
    }
  });
});

describe('les Mahina : les modèles', () => {
  it('la palette : jamais de turquoise (Sablais) ni de rouge laqué (Jadéens)', () => {
    const banned = [0x2f9e9a, 0x5cc4b9, 0x1f7470, 0x2aa8a0, 0xa8352a, 0xb8402f, 0xc0392e, 0x86c4b8];
    for (const P of [P0, P1, P2, P3, P4, P5]) for (const v of Object.values(P)) expect(banned).not.toContain(v);
    for (let a = 0; a < 6; a++) for (const v of civTint(a).values()) expect(banned).not.toContain(v);
  });

  it('une sorte pas encore dessinée prend le modèle européen à la palette des Mahina, en cache à part', () => {
    // la fontaine de l'époque moderne, qu'aucune vague ne dessine (elle passe une fois recolorée). Pas un bâtiment façon
    // maquette : leurs figurants prennent la tenue mahina, qui n'a pas le même nombre de pièces
    const eu = getModel('fountain', 4, opts), school = getModel('commonSchool', 5, opts);
    setCiv('polynesiens');
    const ma = getModel('fountain', 4, opts);
    expect(ma).not.toBe(eu);
    expect(ma.body.attributes.position.count).toBe(eu.body.attributes.position.count);
    expect(colors(ma)).not.toEqual(colors(eu));
    // le turquoise européen a disparu (celui de l'école commune du futur)
    expect([...colors(school)]).toContain(stored(0x86c4b8));
    expect([...colors(getModel('commonSchool', 5, opts))]).not.toContain(stored(0x86c4b8));
    setCiv('europe');
    expect(getModel('fountain', 4, opts)).toBe(eu);
  });

  it('chaque sorte à chaque âge se construit chez les Mahina ; les paires dessinées ont leur modèle propre, sous le budget', () => {
    setCiv('polynesiens');
    for (const [k, a] of pairs()) {
      const m = getModel(k, a, opts);
      expect(m.body.attributes.position.count, `${k} ${a}`).toBeGreaterThan(0);
    }
    for (const [k, ages] of Object.entries(CIV_DONE.polynesiens) as [KindId, number[]][]) {
      for (const a of ages) {
        setCiv('europe');
        const eu = getModel(k, a, opts);
        setCiv('polynesiens');
        const own = getModel(k, a, opts);
        expect(own.body.attributes.position.count, `${k} ${a} : le repli européen`).not.toBe(eu.body.attributes.position.count);
        // (un modèle à la norme de détail, avec sa version de loin, a ses plafonds dans maquetteMahina.test.ts)
        if (!own.far) expect(tris(own), `${k} ${a}`).toBeLessThanOrEqual(BUDGET[KINDS[k].size]);
      }
    }
  });

  it('les chevaux des Mahina : cavaliers, chevaux de trait et voitures des secours ont leur dessin (retour n° 13)', () => {
    const verts = (o: { root: import('three').Object3D }) => { let n = 0; o.root.traverse((m) => { const g = (m as import('three').Mesh).geometry; if (g) n += g.attributes.position.count; }); return n; };
    const draw = () => [1, 2, 3].map((a) => verts(makeRider(a, 1))).concat(verts(makeDraftHorse(1)), ...(['fire', 'health', 'police'] as const).map((sv) => unitGeo(sv, 3, false).body.attributes.position.count));
    setCiv('europe');
    const eu = draw();
    setCiv('polynesiens');
    const mh = draw();
    mh.forEach((n, i) => expect(n, `pièce ${i}`).not.toBe(eu[i]));
  });

  it('le port resté en 2 × 2 d\'une vieille partie a son modèle mahina à chaque âge, sans entrepôt européen, sous le budget', () => {
    for (let a = 1; a < AGES.length; a++) {
      setCiv('europe');
      const eu = getModel('harbor', a, { ...opts, small: true });
      setCiv('polynesiens');
      const own = getModel('harbor', a, { ...opts, small: true });
      expect(own.body.attributes.position.count, `port ${a}`).not.toBe(eu.body.attributes.position.count);
      expect(tris(own), `port ${a}`).toBeLessThanOrEqual(BUDGET[2]);
    }
  });

  it('les scènes des missions racontées ont leurs accessoires mahina, chacun à la place d’un européen (lots 1 à 3)', () => {
    expect(Object.keys(MAHINA_SCENE_PROPS).sort()).toEqual(Object.keys(EUROPE_SCENE_PROPS).sort());
    // (lot 3, les bêtes : les cocos de la harde, la palissade de l'enclos, l'appât de cocos fendues et la cachette de fougères)
    for (const k of ['fallenCocos', 'palisade', 'cocoBait', 'fernClump']) expect(MAHINA_SCENE_PROPS, k).toHaveProperty(k);
    for (const [k, make] of Object.entries(MAHINA_SCENE_PROPS)) {
      const g = make(), eu = EUROPE_SCENE_PROPS[k]();
      // (une géométrie colorée sommet par sommet : sans couleur, elle sort noire)
      expect(g.attributes.color, k).toBeTruthy();
      expect(g, k).not.toBe(eu);
      expect(g.attributes.position.count / 3, k).toBeLessThan(1500);
    }
  });
});
