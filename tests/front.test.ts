import { describe, it, expect } from 'vitest';
import { HellMap, HW, HELL_ZONES, Z_EMBER, Z_RIVER } from '../src/world/hell';
import { Hell, FRONT_RESPITE, RAID_FIRST } from '../src/sim/hell';
import { troopStats } from '../src/sim/army';
import { HellBase, RECLAIM_FIRST, COUNTER_FIRST, COUNTER_WARN, FRONT_GRACE, HellBaseSave, HOLD_R } from '../src/sim/hellBase';

/** La faction, la base ; les zones 1 à `upTo` conquises */
const setup = (upTo: number, seed = 1) => {
  const m = new HellMap(seed), h = new Hell(m), b = new HellBase(h, m);
  for (let z = 1; z <= upTo; z++) {
    for (const s of h.standing(z)) h.damage(s, 1e6, -1);
    for (const u of h.garrison(z)) u.hp = 0;
  }
  h.events.length = 0;
  return { m, h, b };
};
/** Fait tourner `t` secondes ; rend les événements de la base, dans l'ordre (« type:zone » quand il y a une zone) */
const run = (h: Hell, b: HellBase, t: number, until?: () => boolean) => {
  const seen: string[] = [];
  for (let i = 0; i < t * 10; i++) {
    h.step(0.1); b.step(0.1); h.events.length = 0;
    for (const e of b.events.splice(0)) seen.push('zone' in e ? `${e.type}:${e.zone}` : e.type);
    if (until?.()) break;
  }
  return seen;
};
const cellPos = (m: HellMap, k: number): [number, number] => [(k % HW) + 0.5, Math.floor(k / HW) + 0.5];

describe('le front : les démons reprennent les postes un par un', () => {
  it('tant qu’un poste avancé tient, aucune incursion ne vise l’île ; un répit après le dernier', () => {
    const { h, b } = setup(Z_RIVER);
    run(h, b, 0.2);
    expect(h.frontPosts).toBe(2);
    expect(h.raidDue(0)).toBe(false);
    expect(h.raidDue(RAID_FIRST * 5)).toBe(false);
    // le dernier poste tombe : le répit, puis l'incursion
    h.retake(Z_RIVER); h.retake(Z_EMBER);
    run(h, b, 0.2);
    expect(h.frontPosts).toBe(0);
    const t = RAID_FIRST * 5;
    expect(h.raidDue(t)).toBe(false);
    expect(h.raidDue(t + FRONT_RESPITE - 1)).toBe(false);
    expect(h.raidDue(t + FRONT_RESPITE + 1)).toBe(true);
  });

  it('sans aucun poste avancé, les incursions reprennent comme avant', () => {
    const { h, b } = setup(0);
    run(h, b, 0.2);
    expect(b.outposts()).toBe(0);
    expect(h.raidDue(10)).toBe(false);
    expect(h.raidDue(10 + RAID_FIRST)).toBe(true);
  });

  it('le poste le plus profond est repris d’abord, puis le suivant, puis le front est revenu au portail', () => {
    const { h, b } = setup(Z_RIVER);
    expect(b.deepestPost()).toBe(Z_RIVER);
    const seen = run(h, b, (RECLAIM_FIRST + 700) * 3, () => h.conquered[Z_EMBER] === false);
    // la rivière d'abord, puis les grottes ; jamais l'inverse
    expect(seen.indexOf(`zoneLost:${Z_RIVER}`)).toBeGreaterThanOrEqual(0);
    expect(seen.indexOf(`zoneLost:${Z_RIVER}`)).toBeLessThan(seen.indexOf(`zoneLost:${Z_EMBER}`));
    expect(h.conquered[Z_RIVER]).toBe(false);
    seen.push(...run(h, b, 1));
    expect(h.frontPosts).toBe(0);
    expect(seen).toContain('frontCleared');
  });

  it('un poste en retrait n’est jamais repris tant qu’un poste plus avancé tient (des troupes le gardent)', () => {
    const { m, h, b } = setup(Z_RIVER);
    const [x, z] = cellPos(m, m.nearestWalkable(m.spine[60] + 0.5, 60.5, 4));
    h.order([h.addPlayerUnit("knight", { ...troopStats("knight", 2), hp: 1e6 }, x, z).id], { kind: "hold" });
    for (const u of h.alive('hell')) u.hp = 0;
    run(h, b, RECLAIM_FIRST * 3);
    expect(h.conquered[Z_EMBER]).toBe(true);
    expect(h.conquered[Z_RIVER]).toBe(true);
  });

  it('un assaut sur des troupes qui tiennent un poste sans camp : annoncé à l’avance, et les troupes comptent pour la défense', () => {
    const { m, h, b } = setup(Z_EMBER);
    const [x, z] = cellPos(m, m.nearestWalkable(m.spine[30] + 0.5, 30.5, 4));
    const guards = [0, 1, 2, 3].map(() => h.addPlayerUnit('knight', { ...troopStats('knight', 2), hp: 2000, dmg: 40 }, x, z));
    for (const u of guards) h.order([u.id], { kind: 'hold' });
    for (const d of h.alive('hell')) d.home = [d.x, d.z];
    const seen = run(h, b, COUNTER_FIRST + 200);
    expect(seen).toContain(`counterWarn:${Z_EMBER}`);
    expect(seen.indexOf(`counterWarn:${Z_EMBER}`)).toBeLessThan(seen.indexOf(`counter:${Z_EMBER}`));
    expect(COUNTER_WARN).toBeLessThan(COUNTER_FIRST);
    expect(h.conquered[Z_EMBER]).toBe(true);
    expect(seen).not.toContain(`zoneLost:${Z_EMBER}`);
  });

  it('un poste assiégé que ses troupes ont déserté est perdu après un délai ; le joueur peut le reconquérir', () => {
    const { h, b } = setup(Z_EMBER);
    // un assaut en cours, sans personne sur place
    const u = h.addRaider('imp', { hp: 1e6, dmg: 0, range: 0.5, speed: 0.01, cooldown: 1, sight: 1, radius: 0.2 }, 30, 30);
    b.attackers.set(u.id, Z_EMBER);
    const seen = run(h, b, FRONT_GRACE + 5);
    expect(seen).toContain(`zoneLost:${Z_EMBER}`);
    expect(h.conquered[Z_EMBER]).toBe(false);
    // il reprend la forteresse : le terrain regagné
    for (const s of h.standing(Z_EMBER)) h.damage(s, 1e6, -1);
    expect(h.conquered[Z_EMBER]).toBe(true);
    run(h, b, 0.2);
    expect(h.frontPosts).toBe(1);
  });

  it('une ancienne sauvegarde (sans le front) se charge', () => {
    const { m, h, b } = setup(Z_EMBER);
    const old = { ...b.save() } as Partial<HellBaseSave>;
    delete old.reclaim;
    const h2 = Hell.load(m, h.save());
    const b2 = HellBase.load(h2, m, old);
    run(h2, b2, 0.5);
    expect(h2.frontPosts).toBe(1);
  });
});

describe('le front qui recule (testeur des Enfers, 27 nov. 2026)', () => {
  it('le camp d’une zone abattu par une contre-attaque : ses démons repartent, la zone n’a que la garnison de la reprise', () => {
    const { h, b } = setup(Z_RIVER);
    const camp = b.raise(Z_RIVER)!;
    expect(camp).toBeTruthy();
    (b as unknown as { counter(z: number): void }).counter(Z_RIVER);
    const raiders = h.alive('hell').filter((u) => u.zone < 0);
    expect(raiders.length).toBeGreaterThan(3);
    h.damage(camp, 1e6, -1);
    const seen = run(h, b, 0.2);
    expect(seen).toContain(`zoneLost:${Z_RIVER}`);
    expect(h.conquered[Z_RIVER]).toBe(false);
    // la reprise : un gardien, une brute, deux diablotins ; aucun démon de la contre-attaque n'est devenu garnison
    expect(h.garrison(Z_RIVER).length).toBeLessThanOrEqual(4);
    expect(raiders.every((u) => u.leave)).toBe(true);
    // ils marchent vers les profondeurs puis disparaissent ; une sauvegarde ne les garde pas
    expect(h.save().units.some((r) => r.zone < 0)).toBe(false);
    run(h, b, 90);
    expect(raiders.some((u) => h.units.has(u.id))).toBe(false);
  });

  it('au Seuil, les démons de la contre-attaque gardent les ruines du camp, comme avant', () => {
    const { h, b } = setup(0);
    const [x, z] = h.map.arrival;
    const camp = b.place('camp', x, z + 4);
    (b as unknown as { counter(z: number): void }).counter(0);
    h.damage(camp, 1e6, -1);
    const seen = run(h, b, 0.2);
    expect(seen).toContain('occupied:0');
    expect(h.alive('hell').some((u) => u.leave)).toBe(false);
  });
});

describe('une zone conquise reste un appui (testeur des Enfers, 27 nov. 2026 ; 10 déc. 2026)', () => {
  /** Une troupe solide qui tient sa place dans une zone (au milieu de la faille) */
  const holdIn = (m: HellMap, h: Hell, zone: number) => {
    const z = HELL_ZONES[zone].z0 + 8, [x, zz] = cellPos(m, m.nearestWalkable(m.spine[z] + 0.5, z + 0.5, 4));
    // (elle ne frappe rien : aucune alerte, aucun renfort ne vient brouiller le test)
    const u = h.addPlayerUnit('knight', { ...troopStats('knight', 2), hp: 1e6, sight: 0, range: 0 }, x, zz);
    for (const s of h.standing(zone)) s.power = 0;
    h.order([u.id], { kind: 'hold' });
    return u;
  };

  it('la contre-attaque attend que l’armée revienne du siège de la zone d’après, puis s’annonce de nouveau', () => {
    const { m, h, b } = setup(Z_EMBER);
    b.raise(Z_EMBER);
    const u = holdIn(m, h, Z_RIVER);
    let seen = run(h, b, COUNTER_FIRST + 300);
    expect(seen).not.toContain(`counter:${Z_EMBER}`);
    expect(b.attackers.size).toBe(0);
    // l'heure recule à chaque pas : l'alerte de la frise se tait (elle restait figée à 45 s)
    expect(b.counterHeld(Z_EMBER)).toBe(true);
    // l'armée revient au camp : un préavis, puis la contre-attaque
    const camp = b.camp(Z_EMBER)!;
    u.x = camp.site.x; u.z = camp.site.z - 2;
    expect(b.counterHeld(Z_EMBER)).toBe(false);
    seen = run(h, b, COUNTER_WARN + 5);
    expect(seen).toContain(`counterWarn:${Z_EMBER}`);
    expect(seen).toContain(`counter:${Z_EMBER}`);
    expect(seen.indexOf(`counterWarn:${Z_EMBER}`)).toBeLessThan(seen.indexOf(`counter:${Z_EMBER}`));
  });

  it('le camp tombé pendant que l’armée tient le front plus loin : la zone reste conquise, le camp se relève au retour', () => {
    const { m, h, b } = setup(Z_EMBER);
    const camp = b.raise(Z_EMBER)!;
    const ruins = h.standing().length;
    (b as unknown as { counter(z: number): void }).counter(Z_EMBER);
    const raiders = h.alive('hell').filter((u) => u.zone < 0);
    const u = holdIn(m, h, Z_RIVER);
    h.damage(camp, 1e6, -1);
    const seen = run(h, b, 0.2);
    expect(seen).toContain(`campLost:${Z_EMBER}`);
    expect(seen).not.toContain(`zoneLost:${Z_EMBER}`);
    expect(h.conquered[Z_EMBER]).toBe(true);
    expect(h.standing().length).toBeLessThan(ruins);
    // ses démons repartent, la zone n'a pas de nouvelle garnison
    expect(raiders.every((r) => r.leave)).toBe(true);
    expect(h.garrison(Z_EMBER)).toHaveLength(0);
    // la zone n'est pas reprise faute de garde tant que l'armée tient plus loin
    run(h, b, RECLAIM_FIRST + 100);
    expect(h.conquered[Z_EMBER]).toBe(true);
    expect(b.camp(Z_EMBER)).toBeNull();
    // l'armée revient sur les ruines de la forteresse : le camp s'y relève
    const fort = [...h.buildings.values()].find((x) => x.side === 'hell' && x.zone === Z_EMBER && x.kind === 'fortress')!;
    u.x = fort.site.x; u.z = fort.site.z - HOLD_R / 2;
    const back = run(h, b, 1);
    expect(back).toContain(`raised:${Z_EMBER}`);
    expect(b.camp(Z_EMBER)).not.toBeNull();
  });

  it('sans troupe plus loin, le camp tombé reperd la zone, comme avant', () => {
    const { h, b } = setup(Z_EMBER);
    const camp = b.raise(Z_EMBER)!;
    h.damage(camp, 1e6, -1);
    const seen = run(h, b, 0.2);
    expect(seen).toContain(`zoneLost:${Z_EMBER}`);
    expect(h.conquered[Z_EMBER]).toBe(false);
  });
});
