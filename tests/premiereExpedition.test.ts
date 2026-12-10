import { describe, it, expect } from 'vitest';
import { World, N, MOUNTAIN_H, setMapSize } from '../src/world/world';
import { newWorld } from '../src/world/mapgen';
import { MISSIONS, readExpState, TRY_FAIL, TRY_LOST, TRY_OK, TRY_SENT } from '../src/sim/missions';
import { Expeditions, ActiveExpedition, readTeamNote } from '../src/sim/expeditions';
import { Agents } from '../src/sim/agents';

/**
 * La première expédition d'une partie ne peut pas échouer, quelle que soit la mission (décision de l'auteur du 9 déc. 2026 :
 * rapprocher l'Antiquité, dont le mammouth reste la seule expédition obligatoire)
 */
const mission = (id: string) => MISSIONS.find((m) => m.id === id)!;

/** Un village de quelques huttes, ses habitants dehors ; le hasard des expéditions donné par `rnd` */
function village(rnd: () => number) {
  setMapSize(192);
  const w = new World();
  newWorld(w, 3, 2026);
  w.updateVis();
  const ok = (x: number, z: number) => w.cellSlope(x, z) < 0.2 && !w.veg[w.ci(x, z)] && !w.decor[w.ci(x, z)] && w.canPlace('house', x, z) === null;
  let at: [number, number] | null = null;
  for (let z = 10; z < N - 10 && !at; z++)
    for (let x = 10; x < N - 10 && !at; x++)
      if (w.cellAvg(x, z) > 0.6 && w.cellAvg(x, z) < MOUNTAIN_H - 0.4 && [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => ok(x + dx, z + dz)))) at = [x, z];
  const [x, z] = at!;
  for (const [dx, dz] of [[0, 0], [2, 0], [0, 2], [2, 2], [4, 0], [4, 2]]) if (w.canPlace('house', x + dx, z + dz) === null) w.place('house', x + dx, z + dz, 0, true, 0, false);
  const agents = new Agents(w);
  for (let i = 0; i < 20; i++) agents.update(0.1, 10, 0, false, 40, 0);
  const ex = new Expeditions(w, agents, () => 100, rnd);
  ex.pop = () => 60;
  return { w, agents, ex };
}

/** Joue l'expédition jusqu'à son retour ; les imprévus se tranchent d'eux-mêmes (première option) */
function play(v: ReturnType<typeof village>, a: ActiveExpedition) {
  for (let i = 0; i < 80000 && v.ex.active.includes(a); i++) {
    v.agents.update(0.05, 10, a.age, false, 40, 0);
    v.ex.update(0.05);
    if (a.wait) v.ex.decide(a, 0);
  }
}

describe('la première expédition d’une partie', () => {
  it('ne peut pas échouer, même avec un hasard qui fait tout rater ; la suivante, si', () => {
    // (un tirage à 0 : toute expédition qui a une chance d'échouer échoue)
    const v = village(() => 0);
    expect(v.w.exp.sent).toBe(0);
    const first = v.ex.start(mission('mammoth'), 1, 0)!;
    expect(first.sure).toBe(true);
    expect(v.ex.chance(first)).toBe(0);
    expect(v.w.exp.sent).toBe(1);
    play(v, first);
    expect(v.w.exp.done).toContain('mammoth');
    const next = v.ex.start(mission('herd'), 2, 0)!;
    expect(next.sure).toBeFalsy();
    expect(v.ex.chance(next)).toBeGreaterThan(0);
    play(v, next);
    expect(v.w.exp.done).not.toContain('herd');
  });

  it('vaut pour toutes les missions, pas seulement le mammouth ; une seule par partie', () => {
    const v = village(() => 0);
    const a = v.ex.start(mission('berries'), 0, 0)!;
    expect(a.sure).toBe(true);
    // (deux équipes parties ensemble : seule la première est assurée)
    const b = v.ex.start(mission('flint'), 0, 0)!;
    expect(b.sure).toBeFalsy();
    play(v, a);
    expect(v.w.exp.done).toContain('berries');
  });

  it('se souvient après un rechargement : la note de l’équipe la garde, la relance ne compte pas un nouveau départ', () => {
    const v = village(() => 0);
    const a = v.ex.start(mission('mammoth'), 0, 0)!;
    const notes = v.ex.teamNotes();
    expect(notes[0].sure).toBe(true);
    const note = readTeamNote(JSON.parse(JSON.stringify(notes[0])))!;
    expect(note.sure).toBe(true);
    expect(readTeamNote({ ...notes[0], sure: 'oui' })!.sure).toBeUndefined();
    // la partie rechargée : l'équipe n'est plus là, son compte de départs est sauvegardé
    const w = new World();
    w.fromJSON(JSON.parse(JSON.stringify(v.w.toJSON())));
    expect(w.exp.sent).toBe(1);
    v.ex.active.splice(v.ex.active.indexOf(a), 1);
    const { back } = v.ex.resume([note], 'reload');
    expect(back).toBe(1);
    const again = v.ex.active[v.ex.active.length - 1];
    expect(again.sure).toBe(true);
    expect(v.w.exp.sent).toBe(1);
  });

  it('une ancienne sauvegarde : déjà une expédition réussie, plus de première à venir ; aucune, la prochaine est assurée', () => {
    expect(readExpState({ done: ['herd'] }).sent).toBe(1);
    expect(readExpState({ done: [] }).sent).toBe(0);
    expect(readExpState({ done: ['herd'], sent: 4 }).sent).toBe(4);
    expect(readExpState({ sent: 'x' }).sent).toBe(0);
    expect(readExpState(undefined).sent).toBe(0);
  });
});

describe('la première chasse au mammouth', () => {
  it('ne peut pas échouer, même si la première expédition de la partie était la cueillette du tutoriel', () => {
    const v = village(() => 0);
    const berries = v.ex.start(mission('berries'), 0, 0)!;
    expect(berries.sure).toBe(true);
    play(v, berries);
    // (la suivante, autre que le mammouth, peut échouer)
    expect(v.ex.sureNext(mission('flint'))).toBe(false);
    expect(v.ex.sureNext(mission('mammoth'))).toBe(true);
    const hunt = v.ex.start(mission('mammoth'), 1, 0)!;
    expect(hunt.sure).toBe(true);
    expect(v.ex.chance(hunt)).toBe(0);
    play(v, hunt);
    expect(v.w.exp.done).toContain('mammoth');
    // réussie : la chasse refaite n'est plus assurée
    expect(v.ex.sureNext(mission('mammoth'))).toBe(false);
  });

  it('une chasse ratée (ancienne partie) : plus d’assurance ; une chasse perdue au rechargement ne la prend pas', () => {
    const v = village(() => 0);
    v.w.exp.sent = 3;
    v.w.exp.tries.mammoth = [2, 0, 0, 2];
    expect(v.ex.sureNext(mission('mammoth'))).toBe(true);
    v.w.exp.tries.mammoth = [1, 0, 1, 0];
    expect(v.ex.sureNext(mission('mammoth'))).toBe(false);
    const a = v.ex.start(mission('mammoth'), 1, 0)!;
    expect(a.sure).toBeFalsy();
    expect(v.ex.chance(a)).toBeGreaterThan(0);
  });

  it('une ancienne sauvegarde, sans compte, a droit à une chasse assurée si le mammouth n’est pas réussi', () => {
    const v = village(() => 0);
    v.w.exp = readExpState({ done: ['herd', 'berries'] });
    expect(v.w.exp.sent).toBe(2);
    expect(v.w.exp.tries).toEqual({});
    expect(v.ex.sureNext(mission('mammoth'))).toBe(true);
    v.w.exp = readExpState({ done: ['mammoth'] });
    expect(v.ex.sureNext(mission('mammoth'))).toBe(false);
  });
});

describe('le compte des expéditions par mission (mesure d’audience)', () => {
  it('lancées, réussies, ratées ; une relance après rechargement ne compte pas un départ ; une équipe qui ne repart pas est perdue', () => {
    const v = village(() => 0);
    const a = v.ex.start(mission('berries'), 0, 0)!;
    play(v, a);
    const b = v.ex.start(mission('herd'), 2, 0)!;
    play(v, b);
    expect(v.w.exp.tries.berries).toEqual([1, 1, 0, 0]);
    expect(v.w.exp.tries.herd).toEqual([1, 0, 1, 0]);
    // la chasse en route, notée puis relancée : toujours un seul départ
    const c = v.ex.start(mission('mammoth'), 0, 0)!;
    const note = readTeamNote(JSON.parse(JSON.stringify(v.ex.teamNotes()[0])))!;
    v.ex.active.splice(v.ex.active.indexOf(c), 1);
    v.w.exp.out.splice(v.w.exp.out.indexOf('mammoth'), 1);
    expect(v.ex.resume([note], 'reload').back).toBe(1);
    expect(v.w.exp.tries.mammoth[TRY_SENT]).toBe(1);
    // une équipe qui ne peut pas repartir (déjà en route) : perdue
    const lost = v.ex.resume([note], 'reload');
    expect(lost.lost).toEqual(['mammoth']);
    expect(v.w.exp.tries.mammoth[TRY_LOST]).toBe(1);
    play(v, v.ex.active[v.ex.active.length - 1]);
    expect(v.w.exp.tries.mammoth[TRY_OK]).toBe(1);
    expect(v.w.exp.tries.mammoth[TRY_FAIL]).toBe(0);
  });

  it('relu d’une sauvegarde : quatre entiers par mission connue, le reste oublié ; les anciennes sauvegardes n’en ont pas', () => {
    const s = readExpState({ tries: { mammoth: [2, 0, 1, 1], herd: [1, 'x', 0, 0], inconnue: [1, 0, 0, 0], flint: [1, 0, 0], honey: [1, 0, -1, 0] } });
    expect(s.tries).toEqual({ mammoth: [2, 0, 1, 1] });
    expect(readExpState({}).tries).toEqual({});
    expect(readExpState({ tries: 'x' }).tries).toEqual({});
  });
});

describe('les équipes en route, gardées avec la partie', () => {
  it('la sauvegarde les garde, le chargement les relit et les relance, même dans un autre onglet', () => {
    const v = village(() => 0);
    const a = v.ex.start(mission('mammoth'), 0, 0)!;
    v.w.exp.teams = v.ex.teamNotes();
    // la partie rouverte ailleurs : la sauvegarde seule
    const w = new World();
    w.fromJSON(JSON.parse(JSON.stringify(v.w.toJSON())));
    expect(w.exp.out).toEqual(['mammoth']);
    const notes = w.exp.teams.map(readTeamNote).filter((n) => !!n);
    expect(notes).toHaveLength(1);
    expect(notes[0]!).toMatchObject({ m: 'mammoth', c: 0, sure: true });
    // (relancée dans le village d'origine, l'équipe d'avant partie)
    v.ex.active.splice(v.ex.active.indexOf(a), 1);
    v.w.exp.out.splice(0);
    expect(v.ex.resume([notes[0]!], 'reload').back).toBe(1);
    // une ancienne sauvegarde n'en a pas ; une note abîmée est oubliée
    expect(readExpState({}).teams).toEqual([]);
    expect(readExpState({ teams: [null, 3, { m: 'mammoth' }] }).teams.map(readTeamNote).filter(Boolean)).toEqual([]);
  });
});
