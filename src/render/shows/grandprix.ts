import * as THREE from 'three';
import { Parts } from '../parts';
import { mats } from '../materials';
import { makeFolk, folkStep, holdFolk, type Folk, type FolkPose } from '../folk';
import { racer, gpSeats, R, CARS, TOP } from '../racetrack';
import { firstName } from '../../sim/citizens';
import { GP_LAPS, type GrandPrixPlan } from '../../sim/shows';
import { tr } from '../../i18n';
import { Sparks, Puffs, StandsFx, disposeTree, glowSprite, type Kit, type ShowView, type Spot } from './common';

/**
 * Le grand prix du circuit automobile (repère du bâtiment, voir `racetrack` de racetrack.ts) : six bolides sur la grille,
 * derrière la ligne en damier. Cinq feux rouges s'allument un à un sous le portique, s'éteignent ensemble : c'est parti.
 * Cinq tours de piste, des dépassements par l'extérieur, un arrêt au stand chacun (il quitte la piste par la voie des stands,
 * s'arrête devant son garage, les mécaniciens changent les roues, il repart), le drapeau à damier agité au passage du
 * vainqueur. Les temps sont tirés d'avance (`planGrandPrix`) : chacun passe la ligne à son heure, arrêt compris. Après la
 * ligne, ils ralentissent et se rangent ; les trois premiers pilotes vont au podium dressé sur la pelouse et s'arrosent de
 * champagne. Au futur, les bolides antigravité glissent sur la piste suspendue
 */

const PI = Math.PI, TAU = PI * 2;
/** l'attente des spectateurs, les feux (un toutes les `LIGHT` s, puis une pause), l'après-course, le podium */
const GRID = 6, LIGHT = 0.8, AFTER = 5, PODIUM = 10;
/** la voie des stands : où elle quitte et rejoint la piste (angle depuis la ligne), sa vitesse limitée */
const PIT_IN = PI - 0.62, PIT_OUT = PI + 0.62, PIT_V = 0.7, PIT_Z = -0.37;
/** les garages (x) : un par bolide, les mêmes que dans racetrack.ts */
const GARAGE = (i: number) => -0.46 + i * 0.184;
/** le podium sur la pelouse (repère du bâtiment), ses marches : décalage en x, hauteur */
const POD: [number, number] = [0.14, 0.5];
const STEPS: [number, number][] = [[0, 0.08], [-0.11, 0.055], [0.11, 0.04]];
const MEDALS = [0xf2c23a, 0xdfe4ea, 0xd08a4a];
/** les bolides, plus grands que ceux du modèle : ils doivent se lire à la vue du spectacle */
const SCALE = 1.45;

interface Car {
  i: number; mesh: THREE.Group; name: string; color: number;
  /** son temps (s de jeu, arrêt compris), son arrêt : tour, durée à l'arrêt ; sa place à l'arrivée */
  T: number; lap: number; stop: number; rank: number;
  /** la place sur la grille (angle, couloir) */
  a0: number; lane: number; lat: number; latT: number; switchT: number;
  /** la course hors arrêt : sa distance (radians de piste), son temps ; l'arrêt : quand il entre, combien de temps */
  D: number; Tr: number; wob: number; tIn: number; pitDur: number; d1: number; d2: number; sStop: number;
  /** où il en est : angle parcouru depuis la ligne (θ), dans les stands, arrivé (heure), rangé */
  th: number; inPit: boolean; fin: number; crossed: number; crew: boolean;
}

/** Les places des tribunes du fond : deux spectateurs sur trois de ceux que le modèle assoit (`gpSeats` de racetrack.ts) */
export function gpSpots(age = 4): Spot[] {
  return gpSeats(age).filter((s) => (s.i + s.row) % 3 !== 0).map((s) => ({ x: s.x, y: s.y + 0.097, z: s.z, side: s.x < 0 ? 0 : 1 }));
}

export interface GrandPrixEvents { beep?: (go: boolean) => void; engine?: (k: number) => void; roar?: (k: number) => void; pop?: () => void }

export class GrandPrixView implements ShowView {
  group = new THREE.Group();
  done = false;
  phase: 'grid' | 'lights' | 'race' | 'after' | 'podium' = 'grid';
  /** feux allumés (0 à 5) */
  lit = 0;
  private cars: Car[] = [];
  private t = 0;
  private race = 0;
  private hold: number;
  /** la hauteur où glissent les bolides, celle du terre-plein (la pelouse, ou le cadran de la montre) */
  private y: number;
  private floor: number;
  private fut: boolean;
  private pit: THREE.CatmullRomCurve3;
  private pitLen: number;
  private lamps: { m: THREE.Mesh; g: THREE.Sprite }[] = [];
  private flag: THREE.Group;
  private flagger: { f: Folk; phase: number };
  private wave = 0;
  private podium: THREE.Mesh;
  private drivers: { f: Folk; car: Car; x: number; z: number; tx: number; tz: number; heading: number; phase: number; bottle: THREE.Mesh }[] = [];
  private crew: THREE.Mesh[] = [];
  private stands: StandsFx;
  private spray = new Sparks(900, 0.025);
  private sparks = new Sparks(300, 0.03);
  private puffs = new Puffs();
  private lastEngine = 0;
  private finished = 0;
  private rnd: () => number;

  constructor(plan: GrandPrixPlan, kit: Kit, private ev: GrandPrixEvents = {}) {
    let s = (kit.seed >>> 0) || 13;
    this.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    this.fut = kit.age >= 5;
    this.y = TOP(kit.age) + 0.002;
    this.floor = this.fut ? 0.071 : 0.012;
    this.hold = 0.6 + this.rnd() * 1;
    // la voie des stands : elle quitte la piste au fond à droite, longe les garages, et la rejoint au fond à gauche
    const ring = (a: number, r = R) => new THREE.Vector3(Math.sin(a) * r, this.y, Math.cos(a) * r);
    this.pit = new THREE.CatmullRomCurve3([ring(PIT_IN), ring(PIT_IN + 0.12, R - 0.1), new THREE.Vector3(0.56, this.y, PIT_Z - 0.04), new THREE.Vector3(0.4, this.y, PIT_Z),
      new THREE.Vector3(-0.4, this.y, PIT_Z), new THREE.Vector3(-0.56, this.y, PIT_Z - 0.04), ring(PIT_OUT - 0.12, R - 0.1), ring(PIT_OUT)], false, 'centripetal');
    this.pitLen = this.pit.getLength();
    const ws = Math.max(4, kit.age);
    for (let i = 0; i < plan.times.length; i++) {
      const color = CARS[i], p = new Parts();
      racer(p, 0, 0, 0, 0, color, this.fut);
      // le numéro sur le capot
      if (!this.fut) p.box(0.03, 0.003, 0.026, 0.04, 0.032, 0, 0xf4f4f0);
      const m = new THREE.Mesh(p.build(false).body, mats.body);
      m.castShadow = true;
      const g = new THREE.Group(); g.add(m); g.scale.setScalar(SCALE);
      this.group.add(g);
      const woman = this.rnd() < 0.3;
      // (des prénoms différents : deux « Emma » sur le podium, on ne savait plus qui avait gagné)
      let name = firstName(kit.seed + i * 11, ws, woman);
      for (let k = 1; k < 30 && this.cars.some((o) => o.name === name); k++) name = firstName(kit.seed + i * 11 + k * 101, ws, woman);
      const a0 = -0.1 - i * 0.15, lane = i % 2 ? 1 : -1;
      const c: Car = {
        i, mesh: g, name, color, T: plan.times[i], lap: plan.pit[i].lap, stop: plan.pit[i].stop, rank: plan.order.indexOf(i),
        a0, lane, lat: lane * 0.065, latT: lane * 0.065, switchT: 0, D: 0, Tr: 0, wob: (this.rnd() - 0.5) * 2, tIn: 0, pitDur: 0, d1: 0, d2: 0, sStop: 0,
        th: a0, inPit: false, fin: 0, crossed: 0, crew: false,
      };
      this.prepare(c);
      this.cars.push(c);
      this.placeCar(c, this.ringPos(a0, c.lat), a0 + PI / 2);
    }
    // les cinq feux sous le portique, tournés vers la grille
    const lp = new Parts();
    lp.box(0.03, 0.06, 0.28, -0.03, 0.3, R, 0x1a1a1e);
    const lamp = new THREE.MeshBasicMaterial({ color: 0x3a1010 });
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), lamp.clone());
      m.position.set(-0.047, 0.33, R - 0.1 + k * 0.05);
      const g = glowSprite(0xff2a1a, 0.12, 0);
      g.position.copy(m.position).x -= 0.01;
      this.group.add(m, g);
      this.lamps.push({ m, g });
    }
    const lm = new THREE.Mesh(lp.build(false).body, mats.body);
    this.group.add(lm);
    // le commissaire au grand drapeau à damier, au bord de la ligne
    const ff = makeFolk({ age: ws, v: kit.seed + 3, size: 0.9, woman: false });
    this.dress(ff, 0xf4f4f0, true);
    this.flag = new THREE.Group();
    const fp = new Parts();
    fp.cyl(0.004, 0.004, 0.22, 4, 0, -0.1, 0, 0xc8ccd0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) fp.box(0.03, 0.03, 0.003, 0.015 + i * 0.03, 0.08 - j * 0.03, 0, (i + j) % 2 ? 0x1a1a1e : 0xf4f4f0);
    this.flag.add(new THREE.Mesh(fp.build(false).body, mats.body));
    holdFolk(ff, 0, this.flag, 'upright');
    ff.root.position.set(0.16, this.y, R + 0.21);
    ff.root.rotation.y = PI;
    this.group.add(ff.root);
    this.flagger = { f: ff, phase: 0 };
    // le podium sur la pelouse : trois marches blanches à liseré, et le panneau derrière
    const pp = new Parts();
    STEPS.forEach(([dx, h], i) => {
      pp.box(0.1, h, 0.09, POD[0] + dx, 0, POD[1], 0xf4f2ee); pp.box(0.102, 0.01, 0.092, POD[0] + dx, h - 0.006, POD[1], MEDALS[i]);
      pp.box(0.02, 0.026, 0.003, POD[0] + dx, h * 0.35, POD[1] + 0.046, 0x2a2a2e);
    });
    pp.box(0.4, 0.2, 0.012, POD[0], 0, POD[1] - 0.07, this.fut ? 0x2a3a5a : 0x1a1a1e);
    for (let i = 0; i < 6; i++) pp.box(0.05, 0.04, 0.004, POD[0] - 0.15 + i * 0.06, 0.12, POD[1] - 0.062, CARS[i]);
    this.podium = new THREE.Mesh(pp.build(false).body, mats.body);
    this.podium.castShadow = true;
    this.podium.position.y = this.floor;
    this.podium.visible = false;
    this.group.add(this.podium);
    // les trois premiers pilotes, en combinaison de leur écurie, qui attendent l'arrivée pour paraître
    for (let r = 0; r < 3; r++) {
      const car = this.cars[plan.order[r]];
      const f = makeFolk({ age: ws, v: kit.seed * 3 + car.i * 13, size: 0.9, woman: false });
      this.dress(f, car.color, false);
      const bp = new Parts(); bp.cyl(0.008, 0.01, 0.045, 6, 0, -0.02, 0, 0x1f5a2a); bp.cyl(0.004, 0.004, 0.015, 5, 0, 0.025, 0, 0xf2c23a);
      const bottle = new THREE.Mesh(bp.build(false).body, mats.body);
      holdFolk(f, 0, bottle, 'upright');
      f.root.visible = false;
      this.group.add(f.root);
      this.drivers.push({ f, car, x: 0, z: 0, tx: 0, tz: 0, heading: 0, phase: this.rnd() * 6, bottle });
    }
    // les mécaniciens de l'arrêt (quatre aux roues, un devant, à la sucette), cachés en dehors des arrêts
    for (let k = 0; k < 5; k++) {
      const cp = new Parts(); cp.box(0.022, 0.035, 0.018, 0, 0.012, 0, 0xe8e4dc); cp.box(0.016, 0.016, 0.016, 0, 0.05, 0, 0xe8b894); cp.box(0.017, 0.008, 0.017, 0, 0.06, 0, 0x2a2a2e);
      if (k === 4) { cp.cyl(0.002, 0.002, 0.07, 4, 0.02, 0.02, 0, 0x8a929a); cp.cyl(0.018, 0.018, 0.004, 10, 0.02, 0.09, 0, 0xe8322a); }
      const m = new THREE.Mesh(cp.build(false).body, mats.body);
      m.visible = false;
      this.group.add(m); this.crew.push(m);
    }
    this.stands = new StandsFx(kit, [CARS[plan.order[0]], CARS[plan.order[1]]]);
    this.group.add(this.stands.group, this.spray.points, this.sparks.points, this.puffs.group);
  }

  /** La combinaison du pilote (ou la tenue blanche du commissaire) : buste et jambes de sa couleur, casquette */
  private dress(f: Folk, c: number, marshal: boolean) {
    const p = new Parts();
    p.box(0.1, 0.11, 0.075, 0, 0.09, 0, c);
    p.box(0.1, 0.012, 0.077, 0, 0.1, 0, marshal ? 0xe8642a : 0xf4f4f0);
    p.box(0.08, 0.04, 0.076, 0, 0.04, 0, c);
    const m = new THREE.Mesh(p.build(false).body, mats.body);
    m.castShadow = true;
    f.body.add(m);
  }

  /** Les heures d'un bolide : sa distance de course hors stands, son temps hors arrêt, l'heure où il entre aux stands */
  private prepare(c: Car) {
    // sur la voie des stands : il ralentit jusqu'à son garage, s'arrête, repart
    let best = 0, bd = 1e9;
    for (let k = 0; k <= 200; k++) { const p = this.pit.getPointAt(k / 200), d = Math.hypot(p.x - GARAGE(c.i), p.z - PIT_Z); if (d < bd) { bd = d; best = k / 200; } }
    c.sStop = best;
    c.d1 = (best * this.pitLen / PIT_V) * 1.15; c.d2 = ((1 - best) * this.pitLen / PIT_V) * 1.15;
    c.pitDur = c.d1 + c.stop + c.d2;
    c.D = TAU * GP_LAPS - c.a0 - (PIT_OUT - PIT_IN);
    c.Tr = c.T - c.pitDur;
    const sIn = TAU * (c.lap - 1) + PIT_IN - c.a0;
    let lo = 0, hi = c.Tr;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (this.progress(c, m) * c.D < sIn) lo = m; else hi = m; }
    c.tIn = (lo + hi) / 2;
  }

  /** La part de course faite au temps de course τ (hors arrêt) : un départ en accélération, de petits écarts qui se font et se défont */
  private progress(c: Car, tau: number) {
    const u = Math.min(1, Math.max(0, tau / c.Tr));
    const acc = u < 0.06 ? (u * u) / 0.12 : u - 0.03;
    return Math.min(1, acc / 0.97 + c.wob * 0.018 * Math.sin(PI * u) * Math.sin(PI * u * 3));
  }

  private ringPos(a: number, lat: number) { const r = R + lat; return new THREE.Vector3(Math.sin(a) * r, this.y, Math.cos(a) * r); }

  private placeCar(c: Car, p: THREE.Vector3, heading: number) {
    c.mesh.position.copy(p);
    c.mesh.rotation.y = heading - PI / 2;
  }

  update(dt: number) {
    if (this.done) return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.stands.update(dt);
    if (this.phase === 'grid' && this.t > GRID) { this.phase = 'lights'; this.t = 0; }
    else if (this.phase === 'lights') {
      const n = Math.min(5, Math.floor(this.t / LIGHT) + 1);
      if (n > this.lit) { this.lit = n; this.ev.beep?.(false); }
      if (this.t > 5 * LIGHT + this.hold) {
        // les feux s'éteignent : c'est parti
        this.lit = 0; this.phase = 'race'; this.t = 0; this.ev.beep?.(true); this.ev.engine?.(1); this.ev.roar?.(0.8); this.stands.cheer(-1, 1);
        for (const c of this.cars) for (let k = 0; k < 3; k++) this.puffs.add(c.mesh.position.x - 0.1, this.y + 0.02, c.mesh.position.z, 0xc8c8c8, { life: 1.4, vy: 0.06, s0: 0.05, s1: 0.22, opacity: 0.5 }, this.rnd);
      }
    } else if (this.phase === 'race') {
      this.race = this.t;
      if (this.finished === this.cars.length && this.cars.every((c) => this.t - c.fin > 2.5)) { this.phase = 'after'; this.t = 0; }
    } else if (this.phase === 'after') {
      if (this.t > AFTER - 3 && !this.podium.visible) this.toPodium();
      if (this.t > AFTER) { this.phase = 'podium'; this.t = 0; this.ev.pop?.(); this.ev.roar?.(1); this.stands.cheer(-1, 1.1); }
    } else if (this.phase === 'podium' && this.t > PODIUM) this.done = true;
    for (let k = 0; k < 5; k++) {
      const on = k < this.lit;
      (this.lamps[k].m.material as THREE.MeshBasicMaterial).color.setHex(on ? 0xff2a1a : 0x3a1010);
      this.lamps[k].g.material.opacity = on ? 0.95 : 0;
    }
    if (this.phase === 'race' || this.phase === 'after' || this.phase === 'podium') for (const c of this.cars) this.drive(c, this.phase === 'race' ? this.t : this.race + 99, dt);
    this.lanes(dt);
    this.stepFlag(dt);
    this.stepDrivers(dt);
    this.spray.update(dt); this.sparks.update(dt); this.puffs.update(dt);
  }

  /** Où est le bolide à l'heure t (depuis le départ) : en piste, aux stands, ou après la ligne à ralentir */
  private drive(c: Car, t: number, dt: number) {
    let p: THREE.Vector3, head: number;
    const pitEnd = c.tIn + c.pitDur;
    if (t >= c.tIn && t < pitEnd) {
      // aux stands
      c.inPit = true;
      const u = t - c.tIn;
      let k: number;
      if (u < c.d1) { const x = u / c.d1; k = c.sStop * (1 - (1 - x) * (1 - x)); }
      else if (u < c.d1 + c.stop) k = c.sStop;
      else { const x = (u - c.d1 - c.stop) / c.d2; k = c.sStop + (1 - c.sStop) * x * x; }
      p = this.pit.getPointAt(Math.min(1, k));
      const tg = this.pit.getTangentAt(Math.min(1, k));
      head = Math.atan2(tg.x, tg.z);
      const stopped = u >= c.d1 && u < c.d1 + c.stop;
      if (stopped !== c.crew) { c.crew = stopped; this.pitCrew(stopped ? p : null); }
      if (stopped && this.rnd() < dt * 14) this.sparks.burst(4, p.x + (this.rnd() - 0.5) * 0.14, p.y + 0.02, p.z + (this.rnd() < 0.5 ? -0.06 : 0.06), 0xffd070, 0.25, 0.3, 0.1, 1.2, this.rnd);
      this.placeCar(c, p, head);
      c.th = TAU * (c.lap - 1) + PIT_IN + (PIT_OUT - PIT_IN) * k;
      return;
    }
    c.inPit = false;
    const tau = t < c.tIn ? t : t - c.pitDur;
    let th: number;
    if (tau < c.Tr) th = c.a0 + this.progress(c, tau) * c.D + (t >= pitEnd ? PIT_OUT - PIT_IN : 0);
    else {
      // après la ligne : il ralentit et se range, chacun à sa place, sans rattraper celui qui le précède
      if (!c.fin) { c.fin = this.t; this.finished++; this.arrive(c); }
      const v0 = c.D / c.Tr, stop = 1.25 - c.rank * 0.15, after = tau - c.Tr, k = v0 / stop;
      th = TAU * GP_LAPS + stop * (1 - Math.exp(-k * after));
    }
    // un tour de plus : le bruit du moteur qui passe devant la tribune
    const lapNow = Math.floor((th + 0.3) / TAU);
    if (lapNow > c.crossed && th < TAU * GP_LAPS) { c.crossed = lapNow; if (this.t - this.lastEngine > 0.3) { this.lastEngine = this.t; this.ev.engine?.(c.rank < 2 ? 0.8 : 0.5); } }
    c.th = th;
    p = this.ringPos(th, c.lat);
    // le cap : la tangente de l'anneau, un peu tournée vers le couloir où il se rend
    head = th + PI / 2 + (c.latT - c.lat) * 2.5;
    this.placeCar(c, p, head);
  }

  /** Les dépassements : un bolide qui rattrape celui de devant dans son couloir passe de l'autre côté */
  private lanes(dt: number) {
    if (this.phase !== 'race') return;
    for (const c of this.cars) {
      if (c.inPit || c.fin) { c.lat += (c.latT - c.lat) * Math.min(1, dt * 4); continue; }
      c.switchT -= dt;
      const ahead = this.cars.find((o) => o !== c && !o.inPit && o.th > c.th && o.th - c.th < 0.3 && Math.sign(o.latT) === Math.sign(c.latT));
      if (ahead && c.switchT <= 0) { c.latT = -c.latT; c.switchT = 1.2; }
      c.lat += (c.latT - c.lat) * Math.min(1, dt * 4);
    }
  }

  /** L'équipe de l'arrêt paraît autour du bolide arrêté (null : elle se retire) */
  private pitCrew(p: THREE.Vector3 | null) {
    if (!p) { for (const m of this.crew) m.visible = false; return; }
    const spots: [number, number][] = [[0.08, -0.07], [0.08, 0.07], [-0.07, -0.07], [-0.07, 0.07], [0.0, 0.12]];
    // (le bolide va vers -x dans la voie des stands : son avant est à -x)
    spots.forEach(([dx, dz], k) => { const m = this.crew[k]; m.visible = true; m.position.set(p.x - dx * SCALE, p.y, p.z + dz * SCALE); m.rotation.y = Math.atan2(-dx, -dz); });
    this.puffs.add(p.x, p.y + 0.03, p.z, 0xd8d8d8, { life: 1, vy: 0.08, s0: 0.04, s1: 0.16, opacity: 0.5 }, this.rnd);
  }

  /** Un bolide passe la ligne d'arrivée : le drapeau s'agite ; pour le vainqueur, la foule se lève */
  private arrive(c: Car) {
    this.wave = 3;
    if (c.rank === 0) { this.ev.roar?.(1); this.stands.cheer(-1, 1.1); this.ev.engine?.(1); }
    else this.stands.cheer(c.rank % 2 ? 1 : 0, 0.7);
  }

  private stepFlag(dt: number) {
    const fl = this.flagger;
    fl.phase += dt * 3;
    // il agite le drapeau au dernier tour et à chaque arrivée, bras levé ; sinon, le drapeau baissé
    const lead = this.cars.find((c) => c.rank === 0)!;
    const lastLap = this.phase === 'race' && lead.th > TAU * (GP_LAPS - 1) - 0.4;
    this.wave = Math.max(0, this.wave - dt);
    const waving = this.wave > 0 || lastLap && lead.th > TAU * GP_LAPS - 0.8;
    folkStep(fl.f, fl.phase, waving ? 'cheer' : 'idle');
    if (waving) { fl.f.arms[1].rotation.x = 0; fl.f.arms[0].rotation.x = -2.9 + Math.sin(this.t * 14) * 0.5; }
    this.flag.rotation.z = waving ? Math.sin(this.t * 14) * 0.5 : 0.2;
  }

  /** Le podium paraît ; les trois premiers descendent de leur bolide et y vont */
  private toPodium() {
    this.podium.visible = true;
    this.drivers.forEach((d, r) => {
      const p = d.car.mesh.position;
      d.x = p.x * 0.9; d.z = p.z * 0.9; d.f.root.visible = true;
      d.tx = POD[0] + STEPS[r][0]; d.tz = POD[1];
    });
    this.ev.roar?.(0.7);
  }

  private stepDrivers(dt: number) {
    if (!this.podium.visible) return;
    this.drivers.forEach((d, r) => {
      const dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz), on = dist < 0.01;
      if (!on) { const v = Math.min(0.3, dist * 3); d.x += (dx / dist) * v * dt; d.z += (dz / dist) * v * dt; d.heading = Math.atan2(dx, dz); }
      else d.heading += (0 - d.heading) * Math.min(1, dt * 4);
      const spraying = this.phase === 'podium' && on && this.t < PODIUM - 2;
      const pose: FolkPose = on ? (spraying ? 'cheer' : r === 0 ? 'cheer' : 'idle') : 'run';
      d.phase += dt * (pose === 'run' ? 10 : 4);
      folkStep(d.f, d.phase, pose);
      if (spraying) d.f.arms[0].rotation.x = -2.2 + Math.sin(d.phase * 3) * 0.3;
      d.f.root.position.set(d.x, this.floor + (on ? STEPS[r][1] : 0), d.z);
      d.f.root.rotation.y = d.heading;
      // le champagne jaillit de la bouteille, vers les deux autres et vers la foule
      if (spraying) {
        d.bottle.updateWorldMatrix(true, false);
        const w = new THREE.Vector3(0, 0.03, 0).applyMatrix4(d.bottle.matrixWorld);
        this.group.worldToLocal(w);
        this.spray.burst(Math.max(1, Math.round(dt * 150)), w.x, w.y, w.z, r === 0 ? 0xfff2c8 : 0xfff8e0, 0.32, 1, 0.35, 1.1, this.rnd);
      }
    });
  }

  /** Le tableau : la grille, les feux, le tour et la tête de course, puis les trois premiers */
  board() {
    const chip = (c: number) => `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>`;
    if (this.phase === 'grid') return `🏁 <b>${tr('Les bolides sur la grille')}</b>`;
    if (this.phase === 'lights') return `🏁 <span class="sc">${'🔴'.repeat(this.lit)}${'⚫'.repeat(5 - this.lit)}</span>`;
    if (this.phase === 'race') {
      const order = [...this.cars].sort((a, b) => (b.fin ? 1e3 - b.rank : b.th) - (a.fin ? 1e3 - a.rank : a.th));
      const lead = order[0], lap = Math.min(GP_LAPS, Math.max(1, Math.floor(lead.th / TAU) + 1));
      const pit = this.cars.find((c) => c.inPit);
      const head = lead.fin ? tr('Drapeau à damier !') : tr('Tour {n} / {m}', { n: lap, m: GP_LAPS });
      const small = pit ? tr('Arrêt au stand : {name}', { name: pit.name }) : tr('En tête : {name}', { name: lead.name });
      return `🏁 <b>${head}</b>${chip(lead.color)}<small>${small}</small>`;
    }
    const top = [...this.cars].filter((c) => c.rank < 3).sort((a, b) => a.rank - b.rank);
    return `<ol>${top.map((c) => `<li>${['🥇', '🥈', '🥉'][c.rank]}</li><li>${chip(c.color)} ${c.name}</li><li>${lapTime(c.T)}</li>`).join('')}</ol>`;
  }

  /** le vainqueur et son temps affiché */
  winner() { const c = this.cars.find((x) => x.rank === 0)!; return { name: c.name, time: lapTime(c.T) }; }
  /** les arrêts au stand faits (pour les essais) */
  get pits() { return this.cars.filter((c) => c.th > TAU * (c.lap - 1) + PIT_OUT).length; }
  /** l'ordre d'arrivée (numéros des bolides), pour les essais */
  get finishOrder() { return this.cars.filter((c) => c.fin).sort((a, b) => a.fin - b.fin || a.rank - b.rank).map((c) => c.i); }
  /** les arrivés */
  get arrivals() { return this.finished; }

  dispose() {
    this.spray.dispose(); this.sparks.dispose(); this.puffs.dispose(); this.stands.dispose();
    for (const l of this.lamps) { (l.m.material as THREE.Material).dispose(); l.g.material.dispose(); }
    disposeTree(this.group);
  }
}

/** « 1:34,52 » : le temps de course affiché (trois fois celui du spectacle, comme une vraie course de quelques tours) */
export function lapTime(t: number) {
  const s = t * 3, m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r.toFixed(2).padStart(5, '0').replace('.', tr(','))}`;
}
