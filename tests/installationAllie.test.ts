import { describe, it, expect, afterEach } from 'vitest';
import { World, N, setMapSize } from '../src/world/world';
import { newWorld, CONTINENT } from '../src/world/mapgen';
import { GEN_ARCH } from '../src/world/continent';
import { ARCH_N } from '../src/world/archipelago';
import { KINDS } from '../src/build/catalog';
import { onRival, bindPostReady, endgameWhy } from '../src/sim/diplomacy';
import { allyIsle, allyPostReady, allyPostWhy, allyPostMissing, harborAtAlly, onAllyIsle } from '../src/sim/allyLand';
import { inAllyZone } from '../src/sim/concession';
import { setTale } from '../src/sim/diplomacy';
import { peoplesView, type PeoplesCtx } from '../src/sim/peoples';

/**
 * Retour de l'auteur (12 déc. 2026) : le jeu lui disait qu'il n'avait « pas de port ni de comptoir chez l'allié », alors qu'il
 * avait un port (chez lui, avec la route de commerce vers les Septi) et le comptoir. Le message dit maintenant ce qui manque
 * et où, et un port au bord du lagon de l'île alliée compte
 */

function europe() {
  setMapSize(ARCH_N);
  const w = new World();
  w.seed = 11;
  newWorld(w, CONTINENT, 11, GEN_ARCH);
  w.diplo.met = ['orient', 'asie']; w.diplo.ally = 'orient';
  return w;
}

function spot(w: World, kind: 'harbor' | 'tradepost', ally: boolean) {
  if (ally) {
    const isle = allyIsle(w)!;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (onRival(isle, x + 0.5, z + 0.5) && w.canPlace(kind, x, z) === null) return [x, z] as const;
    return null;
  }
  const f = w.isles!.main;
  for (let z = f.z; z < f.z + f.n; z++) for (let x = f.x; x < f.x + f.n; x++) if (w.canPlace(kind, x, z) === null) return [x, z] as const;
  return null;
}

describe('ce qui manque chez l’allié, dit exactement', () => {
  afterEach(() => bindPostReady(() => true));

  it('un port chez soi et le comptoir chez l’allié : il manque le port sur leur île, et on dit que celui de chez nous ne compte pas', () => {
    const w = europe(), age = 2;
    bindPostReady(allyPostReady, allyPostWhy);
    expect(allyPostMissing(w)).toEqual(['harbor', 'tradepost']);
    expect(endgameWhy(w, age)).toMatch(/Il manque « .+ » et « .+ » sur l’île des Sables/);
    const h = spot(w, 'harbor', false)!;
    w.place('harbor', h[0], h[1], 0, true, age, false);
    const p = spot(w, 'tradepost', true)!;
    w.place('tradepost', p[0], p[1], 0, true, age, false);
    expect(allyPostMissing(w)).toEqual(['harbor']);
    const why = endgameWhy(w, age)!;
    expect(why).toContain(`« ${KINDS.harbor.names[age]} »`);
    expect(why).toMatch(/sur l’île des Sables : votre port chez vous ne compte pas/);
    expect(allyPostWhy(w, age, true)).toBe('Il manque un port sur l’île des Sables');
    // le panneau des peuples dit la même chose, en court
    const ctx: PeoplesCtx = { age, tradeOpen: true, postReady: false, postWhy: allyPostWhy(w, age, true), canExplore: true };
    expect(JSON.stringify(peoplesView(w, ctx))).toContain('Il manque un port sur l’île des Sables');
    // le port chez l'allié : plus rien ne manque
    const a = spot(w, 'harbor', true)!;
    w.place('harbor', a[0], a[1], 0, true, age, false);
    expect(allyPostReady(w)).toBe(true);
    expect(allyPostWhy(w, age)).toBeNull();
    expect(endgameWhy(w, age)).toBeNull();
  });

  it('il manque seulement le comptoir : on le nomme', () => {
    const w = europe(), age = 3;
    const a = spot(w, 'harbor', true)!;
    w.place('harbor', a[0], a[1], 0, true, age, false);
    expect(allyPostWhy(w, age)).toBe(`Il manque « ${KINDS.tradepost.names[age]} » sur l’île des Sables.`);
  });

  it('un port au bord du lagon de l’île des Septi compte, même hors des cercles de l’île', () => {
    setMapSize(ARCH_N);
    const w = new World();
    w.seed = 2026;
    newWorld(w, CONTINENT, 2026, GEN_ARCH, 'continent', false, false, 'pirates');
    w.diplo.met = ['orient', 'asie']; w.diplo.ally = 'asie';
    const isle = allyIsle(w)!, reef = isle.lagoon!.reef, s = KINDS.harbor.size;
    expect(reef).toBeGreaterThan(5);
    // une emprise sur la rive du lagon : hors de la marge des lobes (3 cases), en deçà du récif
    let lagoon: [number, number] | null = null;
    for (let a = 0; a < 6.28 && !lagoon; a += 0.2)
      for (let d = isle.r * 0.5; d < isle.r * 2 && !lagoon; d += 0.5) {
        const x = Math.floor(isle.x + Math.cos(a) * d), z = Math.floor(isle.z + Math.sin(a) * d);
        const gap = (px: number, pz: number) => Math.min(...isle.lobes.map((l) => Math.hypot(px - l.x, pz - l.z) - l.r));
        const g0 = gap(x + 0.5, z + 0.5), g1 = gap(x + s - 0.5, z + s - 0.5);
        if (Math.min(g0, g1) > 3.5 && Math.max(g0, g1) < reef) lagoon = [x, z];
      }
    expect(lagoon).not.toBeNull();
    expect(onAllyIsle(w, lagoon![0], lagoon![1], s)).toBe(false);
    expect(harborAtAlly(w, lagoon![0], lagoon![1], s)).toBe(true);
    // au-delà du récif, en pleine mer : non
    const far = [Math.floor(isle.x + isle.r * 3), Math.floor(isle.z)] as const;
    expect(harborAtAlly(w, far[0], far[1], s)).toBe(false);
  });
});

describe('poser le port chez l’allié, dans sa concession', () => {
  afterEach(() => setTale(null));

  /** Les emprises de port qui touchent la concession de l'allié : posables, et le refus de celles qui ne le sont pas */
  function spots(w: World) {
    const ok: [number, number][] = [], why: string[] = [];
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      let any = false;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (inAllyZone(w, x + i, z + j)) any = true;
      if (!any) continue;
      const r = w.canPlace('harbor', x, z);
      if (r === null) ok.push([x, z]); else why.push(r);
    }
    return { ok, why };
  }

  for (const [seed, kind, ally, isle] of [[2026, 'pirates', 'asie', 'l’île des Septi'], [11, undefined, 'orient', 'l’île des Sables']] as const) {
    it(`${kind ? 'le port mahina chez les Septi' : 'le port européen chez l’allié'} (graine ${seed}) : il se pose au bord de l’eau, et le comptoir ouvre la suite`, () => {
      setMapSize(ARCH_N);
      const w = new World();
      w.seed = seed;
      newWorld(w, CONTINENT, seed, GEN_ARCH, 'continent', false, false, kind);
      if (kind) setTale(w);
      w.diplo.met = ['orient', 'asie']; w.diplo.ally = ally;
      const { ok, why } = spots(w);
      expect(ok.length).toBeGreaterThan(10);
      // plus de « hors de votre île » au bord de la concession : le refus dit où poser
      expect(why.some((m) => m.startsWith('Hors de votre île'))).toBe(false);
      expect(why).toContain(`Posez le port au bord de l’eau, dans l’espace réservé sur ${isle}`);
      // (au lagon des Septi, des emprises qui sortent des cercles de l'île se posent désormais)
      if (kind) expect(ok.some(([x, z]) => !onAllyIsle(w, x, z, KINDS.harbor.size))).toBe(true);
      const [x, z] = ok[0];
      w.place('harbor', x, z, 0, true, 2, false);
      expect(allyPostMissing(w)).toEqual(['tradepost']);
      const p = spot(w, 'tradepost', true)!;
      w.place('tradepost', p[0], p[1], 0, true, 2, false);
      expect(allyPostReady(w)).toBe(true);
    });
  }
});
