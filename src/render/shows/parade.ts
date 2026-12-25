import * as THREE from 'three';
import { Parts } from '../parts';
import { mats } from '../materials';
import { DOOR } from '../circus';
import { makeFolk, folkStep, holdFolk, type Folk, type FolkPose, type FolkRole } from '../folk';
import { tr } from '../../i18n';
import { Puffs, disposeTree, glowSprite, type Kit, type ShowView } from './common';

/**
 * La grande parade du cirque (repère du cirque, l'entrée du chapiteau face à +z, voir `DOOR` de circus.ts) : la troupe sort
 * du chapiteau et fait le tour des rues du village, en file : Monsieur Loyal en habit rouge et haut-de-forme, le tambour, deux
 * clowns (nez rouge, collerette, grandes chaussures) qui lancent des confettis, deux jongleurs, le cracheur de feu qui
 * souffle de grandes flammes, et l'éléphant de la ménagerie, sa couverture brodée et l'écuyère sur son dos. La musique joue
 * tout le long, l'éléphant barrit. Le parcours (`route`, dans le repère du cirque, hauteur du terrain comprise) suit les
 * routes du village, calculé par le directeur ; les habitants l'attendent sur le pas des portes. De retour sur le parvis, la
 * troupe s'aligne face au public, salue sous un canon à confettis, et rentre
 */

const PI = Math.PI;
/** l'attente du public (au plus), la vitesse de la troupe (cases par seconde), le salut */
const GATHER = 9, SPEED = 0.34, BOW = 7;
/** l'écart entre deux artistes dans la file (cases), et autour de l'éléphant */
const GAP = 0.3, BIG_GAP = 0.46;
const CONF = [0xff4a6a, 0x4aa8ff, 0x6ad86a, 0xffd04a, 0xd06aff, 0xffffff, 0xff8a3a];
const CONF_CAP = 900;

type Who = 'loyal' | 'drum' | 'clown' | 'juggler' | 'fire' | 'elephant';

interface Member {
  who: Who; f: Folk | null; root: THREE.Object3D; gap: number; s: number; heading: number; phase: number; x: number; y: number; z: number;
  /** ce qu'il tient ou fait en plus : balles du jongleur, flamme de la torche, bras de l'éléphant */
  balls?: THREE.Mesh[]; torch?: THREE.Sprite; next: number; line: [number, number];
}

export interface ParadeEvents { music?: () => void; drum?: () => void; trumpet?: () => void; flame?: () => void; roar?: (k: number) => void; applause?: (k: number) => void }

export class ParadeView implements ShowView {
  group = new THREE.Group();
  done = false;
  phase: 'gather' | 'parade' | 'bow' | 'end' = 'gather';
  private members: Member[] = [];
  private path: THREE.Vector3[] = [];
  private cum: number[] = [];
  private len = 0;
  private lead = 0;
  private t = 0;
  private musicT = 0;
  private elephant!: { root: THREE.Group; legs: THREE.Object3D[]; trunk: THREE.Object3D[]; ears: THREE.Object3D[]; rider: Folk };
  private flames: { s: THREE.Sprite; t: number; life: number; vx: number; vy: number; vz: number }[] = [];
  private puffs = new Puffs();
  private conf: THREE.Points;
  private bits: { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; c: number }[] = [];
  private rnd: () => number;
  private gotReady = false;
  private entry: THREE.Vector3;

  constructor(private kit: Kit, route: [number, number, number][], private ev: ParadeEvents = {}) {
    let s = (kit.seed >>> 0) || 17;
    this.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    // le chapiteau : le seuil de son entrée, le parvis devant
    const tf = DOOR[Math.max(0, Math.min(5, kit.age))];
    this.entry = new THREE.Vector3(0, 0.012, tf - 0.1);
    const pts: THREE.Vector3[] = [this.entry.clone(), new THREE.Vector3(0, 0.012, tf + 0.35)];
    for (const [x, y, z] of route) pts.push(new THREE.Vector3(x, y, z));
    pts.push(new THREE.Vector3(0, 0.012, tf + 0.45));
    this.setPath(pts);
    const ws = kit.age;
    const cast: [Who, number][] = [['loyal', 0], ['drum', GAP], ['clown', GAP], ['juggler', GAP], ['fire', GAP], ['clown', GAP], ['juggler', GAP], ['elephant', BIG_GAP]];
    let gap = 0;
    // la place de chacun au salut, en ligne sur le parvis
    const line = (i: number): [number, number] => i === 7 ? [0.72, tf + 0.62] : [-0.58 + i * 0.17, tf + 0.5 + (i % 2) * 0.05];
    cast.forEach(([who, g], i) => {
      gap += g;
      if (who === 'elephant') {
        this.elephant = this.makeElephant();
        this.members.push({ who, f: null, root: this.elephant.root, gap: gap + 0.1, s: -1, heading: 0, phase: 0, x: 0, y: 0, z: 0, next: 0, line: line(i) });
        return;
      }
      const role: FolkRole = who === 'juggler' && ws <= 3 ? 'juggler' : 'villager';
      const f = makeFolk({ age: ws, v: kit.seed * 3 + i * 31, size: 0.92, woman: who === 'juggler' ? i === 6 : who === 'fire' ? false : this.rnd() < 0.35, role });
      const m: Member = { who, f, root: f.root, gap, s: -1, heading: 0, phase: this.rnd() * 6, x: 0, y: 0, z: 0, next: 2 + this.rnd() * 3, line: line(i) };
      this.costume(m, i);
      this.members.push(m);
      this.group.add(f.root);
    });
    for (const m of this.members) { m.root.visible = false; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CONF_CAP * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(CONF_CAP * 3), 3));
    g.setDrawRange(0, 0);
    this.conf = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.03, vertexColors: true, sizeAttenuation: true }));
    this.conf.frustumCulled = false;
    this.group.add(this.conf, this.puffs.group);
  }

  /** Le parcours : ses points, leurs distances cumulées */
  private setPath(pts: THREE.Vector3[]) {
    this.path = pts;
    this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    this.len = this.cum[this.cum.length - 1];
  }

  /** Le point du parcours à la distance d (et le sens de la marche) */
  private at(d: number): [number, number, number, number] {
    d = Math.max(0, Math.min(this.len, d));
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < d) i++;
    const a = this.path[i - 1], b = this.path[i], k = (d - this.cum[i - 1]) / Math.max(1e-6, this.cum[i] - this.cum[i - 1]);
    return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, Math.atan2(b.x - a.x, b.z - a.z)];
  }

  /** Les costumes : par-dessus les habits de l'époque, comme les maillots des sportifs */
  private costume(m: Member, i: number) {
    const f = m.f!, p = new Parts(), hat = new Parts(), fut = this.kit.age >= 5;
    const body = (c: number, w = 0.1) => p.box(w, 0.11, 0.075, 0, 0.09, 0, c);
    const shoes = (c: number, big: number) => f.legs.forEach((l) => { const sp = new Parts(); sp.box(0.03 * big, 0.022, 0.05 * big, 0, -0.092, 0.012 * big, c); const sm = new THREE.Mesh(sp.build(false).body, mats.body); l.add(sm); });
    if (m.who === 'loyal') {
      // l'habit rouge à brandebourgs d'or, le plastron blanc, le haut-de-forme noir, la canne
      body(fut ? 0x7a4ae0 : 0xc8202a);
      p.box(0.03, 0.08, 0.004, 0, 0.12, 0.039, 0xf4f4f0);
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) p.box(0.018, 0.005, 0.004, sx * 0.03, 0.1 + k * 0.025, 0.039, 0xf2c23a);
      p.box(0.06, 0.07, 0.02, 0, 0.03, -0.035, fut ? 0x7a4ae0 : 0xc8202a);
      hat.cyl(0.026, 0.026, 0.06, 10, 0, 0.26, 0, 0x1a1a1e); hat.cyl(0.042, 0.042, 0.006, 12, 0, 0.258, 0, 0x1a1a1e); hat.cyl(0.027, 0.027, 0.01, 10, 0, 0.27, 0, 0xc8202a);
      const cane = new Parts(); cane.cyl(0.004, 0.004, 0.16, 5, 0, -0.06, 0, 0x1a1a1e); cane.sphere(0.009, 0, 0.02, 0, 0xf2c23a);
      holdFolk(f, 0, new THREE.Mesh(cane.build(false).body, mats.body), 'upright');
      shoes(0x1a1a1e, 1);
    } else if (m.who === 'drum') {
      // la veste de fanfare à galons, le shako à plumet, la grosse caisse sur le ventre, les deux baguettes
      body(fut ? 0x2a6ae8 : 0x2a3a8a);
      for (let k = 0; k < 4; k++) p.box(0.1, 0.006, 0.077, 0, 0.08 + k * 0.025, 0, 0xf2c23a);
      p.add(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14).rotateZ(PI / 2), 0, 0.1, 0.075, 0xf4f0e4);
      for (const sx of [-1, 1]) p.add(new THREE.CylinderGeometry(0.062, 0.062, 0.008, 14).rotateZ(PI / 2), sx * 0.032, 0.1, 0.075, 0xc8202a);
      for (let k = 0; k < 6; k++) p.add(new THREE.BoxGeometry(0.06, 0.003, 0.003).rotateZ(k % 2 ? 0.6 : -0.6), 0, 0.1 + Math.sin(k) * 0.03, 0.075 + Math.cos((k / 6) * PI * 2) * 0.061, 0xf2c23a);
      hat.cyl(0.028, 0.024, 0.07, 10, 0, 0.26, 0, 0xc8202a); hat.cyl(0.029, 0.029, 0.01, 10, 0, 0.33, 0, 0xf2c23a); hat.sphere(0.014, 0, 0.35, 0, 0xf4f4f0, 0, 1.6);
      hat.box(0.04, 0.006, 0.02, 0, 0.262, 0.028, 0x1a1a1e);
      for (const sd of [0, 1] as const) { const st = new Parts(); st.cyl(0.003, 0.003, 0.08, 4, 0, 0.02, 0, 0xe8d8b0); st.sphere(0.007, 0, 0.06, 0, 0xf4f4f0); holdFolk(f, sd, new THREE.Mesh(st.build(false).body, mats.body), 'tool'); }
      shoes(0x1a1a1e, 1);
    } else if (m.who === 'clown') {
      // le costume à gros pois, les gros boutons, la collerette, le nez rouge, le petit chapeau pointu, les grandes chaussures
      const c = i === 2 ? 0xf2c23a : 0x4aa8e8, dots = i === 2 ? 0xe8322a : 0xf4f4f0;
      body(c, 0.11);
      p.box(0.1, 0.05, 0.075, 0, 0.04, 0, c);
      for (const [x, y] of [[-0.03, 0.06], [0.025, 0.12], [-0.02, 0.15], [0.03, 0.04], [0.0, 0.1]]) p.sphere(0.009, x, y, 0.04, dots);
      for (let k = 0; k < 3; k++) p.sphere(0.01, 0, 0.09 + k * 0.03, 0.041, i === 2 ? 0x3a6ae8 : 0xe8322a);
      p.cyl(0.05, 0.05, 0.016, 12, 0, 0.192, 0, 0xf4f4f0);
      hat.sphere(0.012, 0, 0.232, 0.034, 0xe8202a);
      hat.cone(0.022, 0.06, 8, 0.008, 0.27, 0, i === 2 ? 0x3a6ae8 : 0xe8322a); hat.sphere(0.01, 0.008, 0.305, 0, 0xf4f4f0);
      for (const sx of [-1, 1]) hat.sphere(0.017, sx * 0.03, 0.24, -0.01, i === 2 ? 0xe86a2a : 0xd06aff, 0, 0.8);
      shoes(0xe8322a, 1.6);
    } else if (m.who === 'juggler') {
      // costume pailleté (le bouffon de la troupe aux premiers âges : `role` juggler), les balles
      if (this.kit.age > 3) { body(i === 6 ? 0xd06aff : 0x2ab88a); for (let k = 0; k < 6; k++) p.sphere(0.006, -0.03 + (k % 3) * 0.03, 0.08 + Math.floor(k / 3) * 0.05, 0.04, 0xf2c23a); hat.box(0.05, 0.012, 0.05, 0, 0.255, 0, 0xf2c23a); }
      m.balls = [0, 1, 2].map((k) => { const pp = new Parts(); pp.sphere(0.014, 0, 0, 0, CONF[(k + i) % CONF.length], 1); const b = new THREE.Mesh(pp.build(false).body, mats.body); f.root.add(b); return b; });
    } else if (m.who === 'fire') {
      // le cracheur de feu : torse nu sous un gilet noir à flammes, pantalon bouffant, bandeau rouge, la torche
      p.box(0.1, 0.11, 0.075, 0, 0.09, 0, 0xe8b894);
      for (const sx of [-1, 1]) p.box(0.03, 0.1, 0.077, sx * 0.035, 0.095, 0, 0x1a1a1e);
      for (const sx of [-1, 1]) p.add(new THREE.ConeGeometry(0.01, 0.03, 4), sx * 0.035, 0.07, 0.04, 0xe8642a);
      p.box(0.1, 0.05, 0.076, 0, 0.035, 0, 0xc8202a);
      hat.box(0.05, 0.01, 0.05, 0, 0.244, 0, 0xe8322a);
      const tp = new Parts(); tp.cyl(0.005, 0.004, 0.09, 5, 0, -0.02, 0, 0x6a4a30); tp.cyl(0.009, 0.007, 0.02, 6, 0, 0.03, 0, 0x2a2a2e);
      const torch = new THREE.Mesh(tp.build(false).body, mats.body);
      const flame = glowSprite(0xffa040, 0.09, 0.95);
      flame.position.y = 0.06;
      torch.add(flame);
      holdFolk(f, 0, torch, 'upright');
      m.torch = flame;
      shoes(0x2a2a2e, 1);
    }
    if (p.body.length) { const pm = new THREE.Mesh(p.build(false).body, mats.body); pm.castShadow = true; f.body.add(pm); }
    if (hat.body.length) f.body.add(new THREE.Mesh(hat.build(false).body, mats.body));
  }

  /** L'éléphant de la ménagerie : corps, tête et grandes oreilles, trompe en trois pièces, défenses, pattes, couverture brodée, l'écuyère */
  private makeElephant() {
    const root = new THREE.Group(), grey = 0x8e8a92, dkg = 0x6e6a72, fut = this.kit.age >= 5;
    const blanket = fut ? 0x3a2a8a : 0xc8202a, trim = fut ? 0x4ae8ff : 0xf2c23a;
    const mesh = (p: Parts) => { const m = new THREE.Mesh(p.build(false).body, mats.body); m.castShadow = true; return m; };
    const b = new Parts();
    b.add(new THREE.SphereGeometry(0.13, 10, 8).scale(0.95, 0.85, 1.45), 0, 0.27, 0, grey);
    b.add(new THREE.SphereGeometry(0.09, 10, 8).scale(1, 1, 0.95), 0, 0.33, 0.2, grey);
    // la couverture et sa frange d'or, la coiffe du front, la selle
    b.box(0.2, 0.012, 0.22, 0, 0.385, -0.02, blanket);
    for (const sx of [-1, 1]) { b.box(0.012, 0.12, 0.22, sx * 0.106, 0.32, -0.02, blanket); b.box(0.014, 0.014, 0.23, sx * 0.108, 0.26, -0.02, trim); for (let k = 0; k < 5; k++) b.sphere(0.008, sx * 0.112, 0.3, -0.1 + k * 0.05, trim); }
    b.box(0.1, 0.07, 0.012, 0, 0.38, 0.27, blanket); b.box(0.1, 0.012, 0.014, 0, 0.35, 0.275, trim); b.sphere(0.012, 0, 0.39, 0.28, trim);
    b.box(0.09, 0.03, 0.1, 0, 0.4, -0.04, fut ? 0x4ae8ff : 0xf2c23a);
    // la queue, les yeux, les défenses
    b.add(new THREE.CylinderGeometry(0.006, 0.004, 0.12, 4).rotateX(0.3), 0, 0.24, -0.2, dkg);
    for (const sx of [-1, 1]) { b.sphere(0.009, sx * 0.06, 0.36, 0.27, 0x1a1a1e); b.add(new THREE.ConeGeometry(0.012, 0.09, 6).rotateX(PI / 2 + 0.5), sx * 0.04, 0.27, 0.3, 0xf4f0e0); }
    root.add(mesh(b));
    const ears: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * 0.07, 0.35, 0.17);
      const ep = new Parts(); ep.add(new THREE.SphereGeometry(0.07, 8, 6).scale(0.18, 1.1, 0.9), sx * 0.03, -0.02, -0.03, dkg);
      e.add(mesh(ep)); root.add(e); ears.push(e);
    }
    // la trompe : trois pièces accrochées l'une à l'autre
    const trunk: THREE.Object3D[] = [];
    let parent: THREE.Object3D = root, at = new THREE.Vector3(0, 0.3, 0.28);
    for (let k = 0; k < 3; k++) {
      const seg = new THREE.Group(); seg.position.copy(at); parent.add(seg);
      const sp = new Parts(); sp.add(new THREE.CylinderGeometry(0.03 - k * 0.007, 0.034 - k * 0.007, 0.08, 7), 0, -0.04, 0, grey);
      seg.add(mesh(sp)); trunk.push(seg); parent = seg; at = new THREE.Vector3(0, -0.075, 0);
    }
    const legs: THREE.Object3D[] = [];
    for (const [x, z] of [[-0.07, 0.12], [0.07, 0.12], [-0.07, -0.12], [0.07, -0.12]]) {
      const l = new THREE.Group(); l.position.set(x, 0.2, z);
      const lp = new Parts(); lp.cyl(0.04, 0.042, 0.2, 8, 0, -0.2, 0, grey); lp.cyl(0.045, 0.045, 0.012, 8, 0, -0.2, 0, 0xd8d0c0);
      l.add(mesh(lp)); root.add(l); legs.push(l);
    }
    // l'écuyère sur son dos, en costume pailleté
    const rider = makeFolk({ age: this.kit.age, v: this.kit.seed + 77, size: 0.85, woman: true });
    const rp = new Parts(); rp.box(0.09, 0.1, 0.07, 0, 0.1, 0, fut ? 0x4ae8ff : 0xf2a0c8); for (let k = 0; k < 5; k++) rp.sphere(0.005, -0.03 + k * 0.015, 0.12, 0.036, 0xf4f4f0);
    rp.cyl(0.03, 0.03, 0.006, 10, 0, 0.27, 0, 0xf2c23a); rp.sphere(0.012, 0, 0.29, -0.01, 0xf4f4f0, 0, 1.8);
    rider.body.add(mesh(rp));
    rider.root.position.set(0, 0.36, -0.03);
    root.add(rider.root);
    root.scale.setScalar(1.05);
    this.group.add(root);
    return { root, legs, trunk, ears, rider };
  }

  /** Le public est sur le pas des portes : la parade peut partir */
  ready() { this.gotReady = true; }

  update(dt: number) {
    if (this.done) return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (this.phase === 'gather') {
      if (this.t > 1.5 && Math.floor((this.t - dt) * 3) !== Math.floor(this.t * 3)) this.ev.drum?.();
      if (this.gotReady && this.t > 3 || this.t > GATHER) { this.phase = 'parade'; this.t = 0; this.ev.roar?.(0.6); this.ev.music?.(); this.musicT = 3.2; }
    } else if (this.phase === 'parade') {
      this.lead += SPEED * dt;
      this.musicT -= dt;
      if (this.musicT <= 0) { this.musicT = 3.2; this.ev.music?.(); }
      const last = this.members[this.members.length - 1];
      if (this.lead - last.gap >= this.len + 0.6) { this.phase = 'bow'; this.t = 0; this.ev.roar?.(1); this.ev.applause?.(1); this.burst(220); this.ev.trumpet?.(); }
    } else if (this.phase === 'bow') {
      if (this.t > 1.5 && this.t - dt <= 1.5) this.burst(260);
      if (this.t > BOW) { this.phase = 'end'; this.t = 0; }
    } else if (this.t > 1.2) this.done = true;
    for (const m of this.members) this.step(m, dt);
    this.fx(dt);
  }

  /** Un artiste avance à sa place dans la file (caché tant qu'il n'est pas sorti du chapiteau), et fait son numéro */
  private step(m: Member, dt: number) {
    const bow = this.phase === 'bow' || this.phase === 'end';
    let pose: FolkPose = 'walk', tx: number, ty: number, tz: number, head: number;
    m.s = this.lead - m.gap;
    if (!bow && m.s < this.len) {
      m.root.visible = this.phase === 'parade' && m.s > 0.02;
      [tx, ty, tz, head] = this.at(m.s);
      if (this.phase === 'gather' || m.s <= 0) pose = 'idle';
      m.x = tx; m.y = ty; m.z = tz;
      let da = head - m.heading; da = Math.atan2(Math.sin(da), Math.cos(da));
      m.heading += da * Math.min(1, dt * 6);
    } else {
      // au salut : chacun va à sa place sur le parvis, face au public, et s'incline
      m.root.visible = this.phase !== 'end' || this.t < 1;
      if (!bow && m.s >= this.len) m.root.visible = true;
      const [lx, lz] = m.line, dx = lx - m.x, dz = lz - m.z, d = Math.hypot(dx, dz);
      if (d > 0.01) { const v = Math.min(0.35, d * 3) * dt; m.x += (dx / d) * v; m.z += (dz / d) * v; head = Math.atan2(dx, dz); }
      else head = 0;
      m.y += (0.012 - m.y) * Math.min(1, dt * 4);
      let da = head - m.heading; da = Math.atan2(Math.sin(da), Math.cos(da));
      m.heading += da * Math.min(1, dt * 6);
      pose = d > 0.01 ? 'walk' : 'idle';
    }
    m.root.position.set(m.x, m.y, m.z);
    m.root.rotation.y = m.heading;
    if (m.who === 'elephant') { this.stepElephant(m, dt, pose === 'walk', bow); return; }
    const f = m.f!;
    m.phase += dt * (pose === 'walk' ? 6.5 : 3);
    const walking = pose === 'walk';
    folkStep(f, m.phase, pose);
    const sw = Math.sin(m.phase);
    if (m.who === 'clown') {
      // il sautille, agite les bras et lance des confettis de temps en temps
      f.body.position.y += walking ? Math.abs(Math.sin(m.phase)) * 0.018 : 0;
      f.arms[0].rotation.x = -1.6 + Math.sin(m.phase * 1.3) * 1; f.arms[1].rotation.x = -1.6 - Math.sin(m.phase * 1.3) * 1;
      m.next -= dt;
      if (m.next <= 0 && m.root.visible) { m.next = 1.6 + this.rnd() * 2; this.toss(m, 40); }
    } else if (m.who === 'drum') {
      const beat = Math.max(0, Math.sin(m.phase * 2.2)), beat2 = Math.max(0, Math.sin(m.phase * 2.2 + PI));
      f.arms[0].rotation.x = -0.9 - beat * 0.6; f.arms[1].rotation.x = -0.9 - beat2 * 0.6;
      f.arms[0].rotation.z = -0.3; f.arms[1].rotation.z = 0.3;
    } else if (m.who === 'loyal') {
      // il salue le public du haut-de-forme, la canne levée
      f.arms[0].rotation.x = -0.5 - Math.max(0, Math.sin(m.phase * 0.35)) * 1.6;
      f.arms[1].rotation.x = -sw * 0.3;
    } else if (m.who === 'juggler') {
      f.arms[0].rotation.x = -1.15 + Math.sin(m.phase * 2.6) * 0.3; f.arms[1].rotation.x = -1.15 - Math.sin(m.phase * 2.6) * 0.3;
      // la cascade : trois balles qui passent d'une main à l'autre en arc
      m.balls!.forEach((b, k) => {
        const u = ((this.t * 1.3 + k / 3) % 1), side = Math.floor((this.t * 1.3 + k / 3) * 2) % 2 ? 1 : -1, x = side * (0.04 - 0.08 * ((u * 2) % 1));
        b.position.set(x, 0.2 + Math.sin(((u * 2) % 1) * PI) * 0.14, 0.07);
      });
    } else if (m.who === 'fire') {
      // de temps en temps, il porte la torche à la bouche et souffle une grande flamme vers le ciel
      m.next -= dt;
      const breathing = m.next < 0.9 && m.next > 0;
      f.arms[0].rotation.x = breathing ? -2.4 : -0.9 - sw * 0.1;
      f.body.rotation.x = breathing ? -0.35 : 0;
      if (m.torch) m.torch.scale.setScalar(0.08 + Math.sin(this.t * 30) * 0.01);
      if (breathing && m.root.visible && this.rnd() < dt * 40) this.flame(m);
      if (m.next < 0.5 && m.next + dt >= 0.5 && m.root.visible) this.ev.flame?.();
      if (m.next <= 0) m.next = 2.4 + this.rnd() * 1.6;
    }
    // au salut : penchés en avant, ensemble
    if (bow && pose === 'idle' && this.phase === 'bow') {
      const k = Math.max(0, Math.sin(Math.min(1, (this.t - 1.2) / 2.5) * PI));
      f.body.rotation.x = 0.5 * k;
      if (m.who === 'loyal') f.arms[0].rotation.x = -2.6 * (1 - k) - 0.4;
    }
  }

  private stepElephant(m: Member, dt: number, walking: boolean, bow: boolean) {
    const e = this.elephant;
    m.phase += dt * (walking ? 4.2 : 1.2);
    const sw = Math.sin(m.phase);
    e.legs.forEach((l, k) => { l.rotation.x = walking ? (k === 0 || k === 3 ? sw : -sw) * 0.32 : 0; });
    e.root.children[0].position.y = walking ? Math.abs(sw) * 0.01 : 0;
    // la trompe se balance, et se lève pour barrir
    const up = bow && this.phase === 'bow' ? Math.max(0, Math.sin(Math.min(1, this.t / 3) * PI)) : 0;
    e.trunk.forEach((t, k) => { t.rotation.x = -0.15 + Math.sin(this.t * 1.6 - k * 0.6) * 0.18 - up * (0.9 + k * 0.4); t.rotation.z = Math.sin(this.t * 1.1 - k) * 0.12; });
    e.ears.forEach((ear, k) => { ear.rotation.y = (k ? -1 : 1) * (0.2 + Math.sin(this.t * 2.2 + k) * 0.2); });
    folkStep(e.rider, m.phase, 'ride');
    e.rider.arms[0].rotation.x = -2.6 + Math.sin(this.t * 3) * 0.2;
    m.next -= dt;
    if (m.next <= 0 && m.root.visible && this.phase === 'parade') { m.next = 9 + this.rnd() * 6; this.ev.trumpet?.(); }
  }

  /** Une flamme soufflée vers le ciel, devant le cracheur */
  private flame(m: Member) {
    const f = new THREE.Vector3(Math.sin(m.heading), 0, Math.cos(m.heading));
    for (let k = 0; k < 2; k++) {
      const s = glowSprite(this.rnd() < 0.5 ? 0xffa040 : 0xffd060, 0.06, 0.95);
      s.position.set(m.x + f.x * 0.05, m.y + 0.25, m.z + f.z * 0.05);
      this.group.add(s);
      const v = 0.35 + this.rnd() * 0.2;
      this.flames.push({ s, t: 0, life: 0.6 + this.rnd() * 0.3, vx: f.x * v * 0.6 + (this.rnd() - 0.5) * 0.08, vy: v, vz: f.z * v * 0.6 + (this.rnd() - 0.5) * 0.08 });
    }
    if (this.rnd() < 0.3) this.puffs.add(m.x + f.x * 0.1, m.y + 0.45, m.z + f.z * 0.1, 0x6a6a6a, { life: 2, vy: 0.08, s0: 0.05, s1: 0.25, opacity: 0.35 }, this.rnd);
  }

  /** Une poignée de confettis lancée en l'air */
  private toss(m: Member, n: number) {
    for (let i = 0; i < n; i++) this.bits.push({ x: m.x, y: m.y + 0.25, z: m.z, vx: (this.rnd() - 0.5) * 0.5, vy: 0.5 + this.rnd() * 0.4, vz: (this.rnd() - 0.5) * 0.5, life: 2.5 + this.rnd() * 1.5, c: CONF[Math.floor(this.rnd() * CONF.length)] });
    if (this.bits.length > CONF_CAP) this.bits.splice(0, this.bits.length - CONF_CAP);
  }

  /** Le canon à confettis du salut, au-dessus du parvis */
  private burst(n: number) {
    const z = this.entry.z + 0.5;
    for (let i = 0; i < n; i++) this.bits.push({ x: (this.rnd() - 0.5) * 0.3, y: 0.5, z, vx: (this.rnd() - 0.5) * 1.1, vy: 0.6 + this.rnd() * 0.8, vz: (this.rnd() - 0.3) * 0.8, life: 3 + this.rnd() * 2, c: CONF[Math.floor(this.rnd() * CONF.length)] });
    if (this.bits.length > CONF_CAP) this.bits.splice(0, this.bits.length - CONF_CAP);
  }

  private fx(dt: number) {
    this.flames = this.flames.filter((f) => {
      f.t += dt;
      if (f.t > f.life) { this.group.remove(f.s); f.s.material.dispose(); return false; }
      const k = f.t / f.life;
      f.s.position.x += f.vx * dt; f.s.position.y += f.vy * dt; f.s.position.z += f.vz * dt;
      f.s.scale.setScalar(0.06 + k * 0.22);
      f.s.material.opacity = 0.95 * (1 - k);
      f.s.material.color.setHex(k > 0.55 ? 0xff5a20 : 0xffb040);
      return true;
    });
    this.puffs.update(dt);
    const pos = this.conf.geometry.getAttribute('position') as THREE.BufferAttribute, col = this.conf.geometry.getAttribute('color') as THREE.BufferAttribute, c = new THREE.Color();
    this.bits = this.bits.filter((b) => (b.life -= dt) > 0);
    this.bits.forEach((b, i) => {
      b.vy -= dt * 0.9; b.vx *= 1 - dt * 1.4; b.vz *= 1 - dt * 1.4; b.vy = Math.max(b.vy, -0.14);
      b.x += (b.vx + Math.sin(this.t * 3 + i) * 0.03) * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      pos.setXYZ(i, b.x, Math.max(0.015, b.y), b.z);
      c.setHex(b.c); col.setXYZ(i, c.r, c.g, c.b);
    });
    pos.needsUpdate = true; col.needsUpdate = true;
    this.conf.geometry.setDrawRange(0, this.bits.length);
  }

  /** Où regarder : la tête du cortège (repère du cirque) */
  focus() {
    const mid = this.members[Math.min(this.members.length - 1, 3)];
    return new THREE.Vector3(mid.x, mid.y, mid.z);
  }

  /** Le tableau : la troupe se prépare, la parade, le salut */
  board() {
    if (this.phase === 'gather') return `🎪 <b>${tr('La troupe se prépare…')}</b>`;
    if (this.phase === 'parade') return `🎪 <b>${tr('La grande parade !')}</b><small>${tr('{n} % du parcours', { n: Math.min(100, Math.round((this.lead / (this.len + this.members[this.members.length - 1].gap)) * 100)) })}</small>`;
    return `🎪 <b>${tr('Le salut de la troupe')}</b>`;
  }

  /** la longueur du parcours (cases), pour les essais */
  get length() { return this.len; }

  dispose() {
    for (const f of this.flames) f.s.material.dispose();
    for (const m of this.members) m.torch?.material.dispose();
    this.puffs.dispose();
    this.conf.geometry.dispose(); (this.conf.material as THREE.Material).dispose();
    disposeTree(this.group);
  }
}

