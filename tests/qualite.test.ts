import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { graphicsOf, settingsForSave, withQuality } from '../src/save/save';
import { AdaptiveQuality, FpsMeter, LightStart, paramsAt, PRESETS, MAX_LEVEL } from '../src/render/adaptive';
import { isSpare } from '../src/render/fauna';
import { aimShadow, strideOf } from '../src/render/vegetation';
import { EmptyLots } from '../src/render/still';
import { Lot, type Plot } from '../src/render/vegLots';

/** `n` images de `ms` : le dernier palier annoncé (-1 si aucun changement) */
function feed(a: AdaptiveQuality, ms: number, n: number) {
  let last = -1;
  for (let i = 0; i < n; i++) { const l = a.step(ms); if (l >= 0) last = l; }
  return last;
}

describe('réglages effectifs par palier', () => {
  it('le palier 0 est le préréglage tel quel', () => {
    for (const p of ['high', 'medium', 'low'] as const) expect(paramsAt(p, 0)).toEqual(PRESETS[p]);
  });
  it('chaque palier rogne sans jamais remonter : finesse, ombres, distance des bêtes et des arbres', () => {
    for (const p of ['high', 'medium', 'low'] as const) {
      let prev = paramsAt(p, 0);
      for (let l = 1; l <= MAX_LEVEL; l++) {
        const cur = paramsAt(p, l);
        expect(cur.pixelRatio).toBeLessThanOrEqual(prev.pixelRatio);
        expect(cur.shadowSize).toBeLessThanOrEqual(prev.shadowSize);
        expect(cur.shadowEvery).toBeGreaterThanOrEqual(prev.shadowEvery);
        expect(cur.faunaDetail).toBeLessThanOrEqual(prev.faunaDetail);
        expect(cur.vegLod).toBeLessThanOrEqual(prev.vegLod);
        expect(cur.density).toBeLessThanOrEqual(prev.density);
        if (prev.glow === false) expect(cur.glow).toBe(false);
        if (prev.mist === false) expect(cur.mist).toBe(false);
        prev = cur;
      }
      // le dernier palier coûte nettement moins de pixels que le premier, sans tomber dans la bouillie
      expect(paramsAt(p, MAX_LEVEL).pixelRatio).toBeLessThanOrEqual(PRESETS[p].pixelRatio * 0.55);
      expect(paramsAt(p, MAX_LEVEL).pixelRatio).toBeGreaterThanOrEqual(0.5);
    }
  });
  it('le premier palier est discret (l’image à peine moins fine, rien d’autre)', () => {
    const p = paramsAt('high', 1);
    expect(p.pixelRatio).toBeCloseTo(1.35, 2);
    expect(p.shadowSize).toBe(2048);
    expect(p.glow).toBe(true);
    expect(p.faunaDetail).toBe(1);
  });
  it('le halo de nuit saute dès le deuxième palier', () => {
    expect(paramsAt('high', 2).glow).toBe(false);
  });
  it('un palier hors bornes est ramené dans les bornes', () => {
    expect(paramsAt('high', -3)).toEqual(PRESETS.high);
    expect(paramsAt('high', 99)).toEqual(paramsAt('high', MAX_LEVEL));
  });
});

describe('contrôleur Auto', () => {
  it('des images fluides ne changent rien', () => {
    const a = new AdaptiveQuality();
    expect(feed(a, 16, 2000)).toBe(-1);
    expect(a.level).toBe(0);
  });
  it('des images lentes pendant quelques secondes font descendre d’un palier, pas plus d’un à la fois', () => {
    const a = new AdaptiveQuality();
    // trois secondes de 40 ms : un palier
    expect(feed(a, 40, 75)).toBe(1);
    expect(a.level).toBe(1);
    // le temps de repos (3 s) : pas de second palier tout de suite
    expect(feed(a, 40, 50)).toBe(-1);
    // toujours lent : un palier de plus
    expect(feed(a, 40, 100)).toBe(2);
  });
  it('un à-coup isolé ne compte pas', () => {
    const a = new AdaptiveQuality();
    feed(a, 16, 300);
    a.step(400);
    expect(feed(a, 16, 300)).toBe(-1);
    expect(a.level).toBe(0);
  });
  it('ne descend jamais sous le dernier palier', () => {
    const a = new AdaptiveQuality();
    feed(a, 60, 20000);
    expect(a.level).toBe(MAX_LEVEL);
  });
  it('remonte doucement quand tout est stable, un palier à la fois', () => {
    const a = new AdaptiveQuality();
    feed(a, 40, 200);
    expect(a.level).toBe(2);
    // dix secondes de calme (plus le repos) : un palier remonté
    expect(feed(a, 10, 1500)).toBe(1);
    expect(a.level).toBe(1);
    expect(feed(a, 10, 1800)).toBe(0);
  });
  it('une remontée qui fait aussitôt traîner les images n’est retentée qu’après une attente doublée', () => {
    const a = new AdaptiveQuality();
    feed(a, 40, 200);
    const l = a.level;
    feed(a, 10, 1500);
    expect(a.level).toBe(l - 1);
    // ça traîne de nouveau : on redescend (huit secondes, repos compris : un seul palier)
    feed(a, 40, 200);
    expect(a.level).toBe(l);
    // dix secondes de calme ne suffisent plus
    expect(feed(a, 10, 1200)).toBe(-1);
    expect(a.level).toBe(l);
    // vingt, oui
    expect(feed(a, 10, 1200)).toBe(l - 1);
  });
  it('sur un écran à 60 images par seconde, « Auto » remonte', () => {
    const a = new AdaptiveQuality();
    feed(a, 40, 200);
    expect(a.level).toBe(2);
    feed(a, 1000 / 60, 60 * 60);
    expect(a.level).toBe(0);
  });
  it('une remontée qui coûte la fluidité est reprise, et n’est plus tentée après la deuxième fois', () => {
    const a = new AdaptiveQuality();
    a.level = 3;
    // une machine fluide au palier 3, à 40 images par seconde au palier 2
    let ups = 0, was = 3;
    for (let t = 0; t < 600_000;) {
      const ms = a.level >= 3 ? 1000 / 60 : 25;
      a.step(ms); t += ms;
      if (a.level < was) ups++;
      was = a.level;
    }
    expect(a.level).toBe(3);
    expect(ups).toBe(2);
  });
  it('un navigateur plafonné à 30 images par seconde ne perd aucun palier', () => {
    const a = new AdaptiveQuality();
    feed(a, 1000 / 30, 30 * 120);
    expect(a.level).toBe(0);
    // (branché de nouveau, puis vraiment lent : les paliers reprennent)
    feed(a, 1000 / 60, 60 * 30);
    feed(a, 60, 200);
    expect(a.level).toBeGreaterThan(0);
  });
  it('une machine lente calée sur l’écran (33,3 ms jusqu’au bon palier) n’est pas prise pour un navigateur plafonné', () => {
    const a = new AdaptiveQuality();
    // une image de 28 ms, un dixième de moins à chaque palier ; l'écran n'affiche qu'à 60 ou à 30 images par seconde
    const ms = () => (28 * 0.9 ** a.level <= 1000 / 60 ? 1000 / 60 : 1000 / 30);
    for (let t = 0; t < 60_000; t += ms()) a.step(ms());
    expect(ms()).toBeCloseTo(1000 / 60);
  });
  it('30, puis 60, puis 30 images par seconde : le palier reste entre 0 et le dernier', () => {
    const a = new AdaptiveQuality();
    for (let i = 0; i < 12; i++) {
      const ms = i % 2 ? 1000 / 60 : 1000 / 30;
      for (let t = 0; t < 7000 + 3000 * i; t += ms) { a.step(ms); expect(a.level).toBeGreaterThanOrEqual(0); expect(a.level).toBeLessThanOrEqual(a.max); }
    }
  });
  it('vue proche puis vue large, toutes les 40 secondes : pas de va-et-vient d’un palier à l’autre', () => {
    const a = new AdaptiveQuality();
    let changes = 0, was = 0;
    for (let t = 0; t < 900_000;) {
      const ms = Math.floor(t / 40_000) % 2 ? 34 * 0.9 ** a.level : 12;
      a.step(ms); t += ms;
      if (a.level !== was) changes++;
      was = a.level;
    }
    expect(changes).toBeLessThanOrEqual(10);
  });
  it('une fenêtre ouverte ne fait pas remonter', () => {
    const a = new AdaptiveQuality();
    a.level = 2;
    for (let i = 0; i < 6000; i++) a.step(10, false);
    expect(a.level).toBe(2);
  });
  it('le dernier palier coupe les ombres, aucun autre', () => {
    for (const p of ['high', 'medium', 'low'] as const) for (let l = 0; l <= MAX_LEVEL; l++) expect(paramsAt(p, l).shadows).toBe(l < MAX_LEVEL);
  });
  it('entre les deux seuils, rien ne bouge', () => {
    const a = new AdaptiveQuality();
    expect(feed(a, 20, 5000)).toBe(-1);
    feed(a, 40, 200);
    const l = a.level;
    expect(feed(a, 20, 5000)).toBe(-1);
    expect(a.level).toBe(l);
  });
});

describe('mode léger au départ (réglage « Auto »)', () => {
  /** `sec` secondes d'images de `ms` : le mode léger est-il demandé ? */
  const play = (l: LightStart, ms: number, sec: number, fair = true) => {
    let hit = 0;
    for (let t = 0; t < sec * 1000; t += ms) if (l.step(ms, fair)) hit++;
    return hit;
  };
  it('une partie à 22 images par seconde y passe en une douzaine de secondes, une seule fois', () => {
    const l = new LightStart();
    expect(play(l, 45, 8)).toBe(0);
    expect(play(l, 45, 5)).toBe(1);
    expect(l.watching).toBe(false);
    expect(play(l, 45, 60)).toBe(0);
  });
  it('une partie fluide, ou plafonnée à 30 par le navigateur, n’y passe jamais', () => {
    for (const ms of [8, 16.7, 25, 33.4]) expect(play(new LightStart(), ms, 60)).toBe(0);
  });
  it('un à-coup isolé, même long, ne compte pas', () => {
    const l = new LightStart();
    play(l, 16.7, 5);
    for (let i = 0; i < 4; i++) { expect(l.step(800, true)).toBe(false); expect(play(l, 16.7, 3)).toBe(0); }
  });
  it('une seule période lente ne suffit pas', () => {
    const l = new LightStart();
    play(l, 16.7, 3.1);
    expect(play(l, 45, 4.1)).toBe(0);
    expect(play(l, 16.7, 60)).toBe(0);
  });
  it('chargement, fenêtre ouverte, onglet caché : rien n’est jugé, et le jugement reprend de zéro', () => {
    const l = new LightStart();
    expect(play(l, 45, 60, false)).toBe(0);
    expect(l.watching).toBe(true);
    play(l, 45, 9);
    // (l'onglet revient après une longue absence)
    expect(l.step(60000, true)).toBe(false);
    expect(play(l, 45, 8)).toBe(0);
    expect(play(l, 45, 5)).toBe(1);
  });
  it('passées les premières secondes, un ralentissement ne concerne plus que les paliers', () => {
    const l = new LightStart();
    play(l, 16.7, 45);
    expect(l.watching).toBe(false);
    expect(play(l, 60, 60)).toBe(0);
  });
});

describe('images par seconde de la partie', () => {
  it('moyenne et part sous 30, rien avant dix secondes jugées, puis repart de zéro', () => {
    const f = new FpsMeter();
    for (let i = 0; i < 100; i++) f.add(50, true);
    expect(f.read()).toBeNull();
    for (let i = 0; i < 600; i++) f.add(10, true);
    for (let i = 0; i < 100; i++) f.add(50, false);
    f.add(5000, true);
    const r = f.read()!;
    expect(r.fps).toBeCloseTo(700 / 11, 5);
    expect(r.slow).toBeCloseTo(100 / 7, 5);
    expect(f.read()).toBeNull();
  });
});

describe('ce que « Réduite » allège', () => {
  it('« Haute » et « Normale » gardent toute l’herbe et toutes les bêtes, à tous les paliers', () => {
    for (const p of ['high', 'medium'] as const) for (let l = 0; l <= MAX_LEVEL; l++) expect(paramsAt(p, l)).toMatchObject({ grass: 1, beasts: 1 });
    expect(PRESETS.low).toMatchObject({ grass: 0.5, beasts: 0.6, frugal: true });
  });
  it('jamais la première bête d’un groupe, ni celles que le joueur compte', () => {
    for (const s of [0.1, 0.6, 1]) expect(isSpare('deer-3', 0, s)).toBe(false);
    for (let i = 0; i < 12; i++) { expect(isSpare('herd-1', i, 0.1)).toBe(false); expect(isSpare('field-1', i, 0.1)).toBe(false); expect(isSpare('deer-3', i, 1)).toBe(false); }
    expect(Array.from({ length: 10 }, (_, i) => isSpare('deer-3', i, 0.6)).filter(Boolean)).toHaveLength(3);
  });
  it('l’herbe gardée est semée dans toute la tuile : le pas parcourt toutes les plantes une fois', () => {
    for (const n of [1, 2, 7, 48, 100]) {
      const seen = new Set<number>();
      for (let i = 0, j = 0; i < n; i++, j = (j + strideOf(n)) % n) seen.add(j);
      expect(seen.size).toBe(n);
    }
  });
});

describe('végétation réunie en lots', () => {
  const plot = (n: number, v: number): Plot => ({ m: new Float32Array(n * 16).fill(v), c: new Float32Array(n * 3).fill(v), n, rev: 1 });
  const make = () => new Lot(new THREE.Group(), [new THREE.BufferGeometry()], [new THREE.MeshBasicMaterial()], 0, false);
  const at = (l: Lot) => Array.from({ length: l.n }, (_, i) => (l.meshes[0].instanceMatrix.array as Float32Array)[i * 16]);
  it('les tuiles vues seulement, et un lot vide ne se dessine pas', () => {
    const l = make(), plots = [plot(3, 1), plot(40, 2), plot(2, 3)], count = (ch: number) => plots[ch].n;
    l.sync(plots, count, [0, 0, 0]);
    expect(l.meshes[0].visible).toBe(false);
    l.sync(plots, count, [1, 0, 1]);
    expect(at(l)).toEqual([1, 1, 1, 3, 3]);
    // (une grosse tuile : le tampon grandit)
    l.sync(plots, count, [1, 1, 1]);
    expect(l.n).toBe(45);
    expect(at(l).sort()).toEqual([...Array(3).fill(1), ...Array(40).fill(2), 3, 3]);
    // (elle sort du champ : trop de place perdue, on range)
    l.sync(plots, count, [1, 0, 1]);
    expect(at(l)).toEqual([1, 1, 1, 3, 3]);
    expect(l.meshes[0].count).toBe(5);
  });
  it('une tuile refaite est réécrite, même de la même taille', () => {
    const l = make(), plots = [plot(3, 1), plot(2, 3)], count = (ch: number) => plots[ch].n;
    l.sync(plots, count, [1, 1]);
    plots[0].m.fill(7); plots[0].rev++;
    l.sync(plots, count, [1, 1]);
    expect(at(l)).toEqual([7, 7, 7, 3, 3]);
    plots[1] = plot(4, 5);
    l.sync(plots, count, [1, 1]);
    expect(at(l)).toEqual([7, 7, 7, 5, 5, 5, 5]);
  });
});

describe('lots vides', () => {
  it('sortis des calques tant qu’ils sont vides, dessinés dès qu’ils se remplissent', () => {
    const s = new THREE.Scene(), m = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 4), e = new EmptyLots();
    s.add(m);
    m.count = 0;
    e.update(s);
    expect(m.layers.mask).toBe(0);
    m.count = 2;
    e.update(s);
    expect(m.layers.mask).toBe(1);
    // (une autre scène : il retrouve son calque)
    m.count = 0;
    e.update(s);
    e.update(new THREE.Scene());
    expect(m.layers.mask).toBe(1);
  });
});

describe('cadre des ombres', () => {
  it('la caméra des ombres est placée comme par three, sans toucher à la matrice que lisent les shaders', () => {
    const sun = new THREE.DirectionalLight();
    sun.position.set(40, 60, 10); sun.target.position.set(12, 0, 30);
    sun.shadow.camera.updateProjectionMatrix();
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
    const drawn = sun.shadow.matrix.clone();
    // (le soleil avance, sans passe d'ombres)
    sun.position.set(45, 50, 14);
    aimShadow(sun);
    expect(sun.shadow.matrix.equals(drawn)).toBe(true);
    const aimed = sun.shadow.camera.matrixWorldInverse.clone();
    sun.shadow.updateMatrices(sun);
    expect(sun.shadow.camera.matrixWorldInverse.elements).toEqual(aimed.elements);
    expect(sun.shadow.matrix.equals(drawn)).toBe(false);
  });
});

describe('mode léger propre à l’ordinateur', () => {
  it('ne part pas dans la sauvegarde, le reste oui', () => {
    const s = { quality: 'auto', autoLevel: 3, autoLight: true, speed: 2 } as Parameters<typeof settingsForSave>[0];
    expect(settingsForSave(s)).toEqual({ quality: 'auto', autoLevel: 3, speed: 2 });
    expect(s.autoLight).toBe(true);
  });
  it('une partie s’ouvre avec les graphismes du navigateur, ceux de la sauvegarde seulement s’il n’a rien réglé', () => {
    const save = { quality: 'high', autoLevel: 5, autoLight: true } as const;
    expect(graphicsOf({ quality: 'low' }, save).quality).toBe('low');
    expect(graphicsOf({ quality: 'auto', autoLevel: 1, autoLight: true }, save)).toEqual({ quality: 'auto', autoLevel: 1, autoLight: true });
    expect(graphicsOf({ musicVol: 0.2 }, save)).toEqual({ quality: 'high', autoLevel: 5, autoLight: undefined });
    expect(graphicsOf({})).toEqual({ quality: undefined, autoLevel: undefined, autoLight: undefined });
  });
  it('choisi à l’accueil : « Auto » repart de zéro, les autres réglages restent', () => {
    const local = { quality: 'auto', autoLevel: 4, autoLight: true, musicVol: 0.3 } as const;
    expect(withQuality(local, 'auto')).toEqual({ quality: 'auto', musicVol: 0.3 });
    expect(withQuality(local, 'low')).toMatchObject({ quality: 'low', musicVol: 0.3 });
  });
});
