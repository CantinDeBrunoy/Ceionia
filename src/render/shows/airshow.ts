import * as THREE from 'three';
import { Parts } from '../parts';
import { mats } from '../materials';
import { tr } from '../../i18n';
import { Puffs, disposeTree, glowSprite, puffTexture, type Kit, type ShowView } from './common';

/**
 * Le meeting aérien de l'aéroport (repère du bâtiment, la piste le long de x, devant) : cinq avions de la patrouille
 * acrobatique sont alignés au seuil de la piste. Ils décollent ensemble, en formation, font un grand virage et reviennent en V
 * au-dessus de l'aéroport en traînées de couleur, enchaînent un looping, puis se séparent : deux d'entre eux dessinent un cœur
 * dans le ciel, que le leader transperce d'une flèche, pendant que les deux derniers se croisent en rase-mottes. Puis ils
 * rentrent se poser un à un et s'alignent sur la piste. Tout le ciel est tracé face à la caméra (son œil, `eye`, que le
 * directeur recalcule à chaque image) : le looping et le cœur se voient de face
 */

const PI = Math.PI;
/** l'attente des spectateurs, la course au décollage (secondes de jeu) */
const WAIT = 5, ROLL = 2.4;
/** vitesses en vol (cases par seconde) : en formation, dans le looping, en dessinant le cœur */
const FLY = 2.4, LOOP = 2.2, DRAW = 1.15;
/**
 * le looping : rayon, hauteur du bas ; le cœur : échelle, hauteur de sa pointe. (À la vue du spectacle, à une dizaine de
 * cases, ce qui monte plus haut que 3 cases au-dessus de l'aéroport sort par le haut de l'écran)
 */
const LOOP_R = 1.0, LOW = 0.95, HEART_K = 0.072, HEART_Y = 0.95;
/** la fumée : un point tous les `SPACING` de trajet, au plus `CAP` points, vie (s) */
const SPACING = 0.035, CAP = 9000, LIFE = 13;
/** la fin : après le dernier posé, le temps de saluer */
const END = 5;

/** Les livrées et les fumées, selon l'âge (4 : moderne, 5 : futur) */
const LIVERY: Record<number, { body: number; belly: number; trim: number; fin: number[]; smoke: number[]; heart: number; arrow: number; burner: number }> = {
  4: { body: 0x23418f, belly: 0xf4f4f0, trim: 0xe8322a, fin: [0x23418f, 0xf4f4f0, 0xe8322a], smoke: [0xf4f4f0, 0x3a6ae8, 0x3a6ae8, 0xe8322a, 0xe8322a], heart: 0xe8324a, arrow: 0xf4f4f0, burner: 0xffa040 },
  5: { body: 0xeef2f8, belly: 0x2a3a5a, trim: 0x4ae8ff, fin: [0x4ae8ff, 0xff4aa8, 0x9a6aff], smoke: [0xf4f4ff, 0x4ae8ff, 0x4ae8ff, 0xff4ad8, 0xff4ad8], heart: 0xff4ad8, arrow: 0x4ae8ff, burner: 0x6ae4ff },
};

/** Une étape du vol : une courbe parcourue à vitesse régulière (ou en accélérant, en freinant), de `t0` à `t0 + dur` */
interface Leg { c: THREE.Curve<THREE.Vector3>; t0: number; dur: number; ease?: 'in' | 'out'; smoke?: number }

interface Jet {
  mesh: THREE.Group; burner: THREE.Sprite; legs: Leg[];
  /** sa place dans la formation : à droite, en arrière (cases) */
  slot: [number, number];
  /** dernier point de fumée posé, et la couleur de sa fumée en formation */
  last: THREE.Vector3 | null; smoke: number;
  landed: boolean; touch: number;
}

/** Un cercle vertical (le looping) dans le plan (u, haut), parcouru depuis le bas, dans le sens de u */
class LoopCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private c: THREE.Vector3, private u: THREE.Vector3, private r: number) { super(); }
  getPoint(k: number, out = new THREE.Vector3()) {
    const a = -PI / 2 + k * PI * 2;
    return out.copy(this.c).addScaledVector(this.u, Math.cos(a) * this.r).add(new THREE.Vector3(0, Math.sin(a) * this.r, 0));
  }
}

export interface AirshowEvents { jet?: (k: number) => void; roar?: (k: number) => void; applause?: (k: number) => void }

export class AirshowView implements ShowView {
  group = new THREE.Group();
  done = false;
  phase: 'wait' | 'roll' | 'sky' | 'land' | 'end' = 'wait';
  /** où est l'œil (la caméra), dans le repère du bâtiment : le looping et le cœur se dessinent face à lui */
  eye = new THREE.Vector3(0, 10, 10);
  private jets: Jet[] = [];
  private lead: Leg[] = [];
  private t = 0;
  private split = 1e9;
  private landAt = 1e9;
  private endAt = 1e9;
  private planned = false;
  private cues: { at: number; fn: () => void }[] = [];
  private liv: typeof LIVERY[4];
  /** la fumée : des points qui grossissent, dérivent et s'effacent (leur âge se calcule sur la carte graphique) */
  private smoke: THREE.Points;
  private sPos: Float32Array;
  private sCol: Float32Array;
  private sBorn: Float32Array;
  private sLife: Float32Array;
  private sN = 0;
  private uni = { uTime: { value: 0 }, uScale: { value: 400 }, uTex: { value: puffTexture() } };
  private puffs = new Puffs();
  private rz: number;
  private x0: number;
  private hw: number;
  /** la course au décollage, le point de posé, l'arrêt du premier posé et l'écart entre deux (en x) */
  private run: number;
  private tdX: number;
  private stopX: number;
  private gap: number;
  /** la fumée de la formation : de quand à quand */
  private smokeOn = 1e9;
  private v = new THREE.Vector3();
  private rnd: () => number;

  constructor(private kit: Kit, big: boolean, private ev: AirshowEvents = {}) {
    let s = (kit.seed >>> 0) || 11;
    this.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    this.liv = LIVERY[Math.min(5, Math.max(4, kit.age))];
    // la piste : grand aéroport (4 × 4) ou plan d'un aéroport de 3 × 3
    this.rz = big ? 1.12 : 0.8; this.x0 = big ? -0.75 : -0.55; this.hw = big ? 0.3 : 0.2;
    this.run = big ? 2.4 : 1.9; this.tdX = big ? -1.7 : -1.25; this.stopX = big ? 0.95 : 0.7; this.gap = big ? 0.4 : 0.3;
    const slots: [number, number][] = [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2]];
    slots.forEach((sl, i) => {
      const mesh = this.jetMesh();
      const burner = glowSprite(this.liv.burner, 0.16, 0);
      burner.position.set(0, 0.035, -0.22);
      mesh.add(burner);
      this.group.add(mesh);
      this.jets.push({ mesh, burner, legs: [], slot: sl, last: null, smoke: this.liv.smoke[i], landed: false, touch: 0 });
    });
    // la fumée
    const g = new THREE.BufferGeometry();
    this.sPos = new Float32Array(CAP * 3); this.sCol = new Float32Array(CAP * 3); this.sBorn = new Float32Array(CAP).fill(-1e3); this.sLife = new Float32Array(CAP).fill(1);
    g.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.sCol, 3));
    g.setAttribute('born', new THREE.BufferAttribute(this.sBorn, 1));
    g.setAttribute('life', new THREE.BufferAttribute(this.sLife, 1));
    this.smoke = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.uni, transparent: true, depthWrite: false, vertexColors: true,
      vertexShader: `
        attribute float born; attribute float life; uniform float uTime; uniform float uScale;
        varying vec3 vC; varying float vA;
        void main() {
          float age = uTime - born, k = clamp(age / life, 0.0, 1.0);
          vec3 p = position + vec3(0.05, 0.03, 0.02) * age;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (0.11 + 0.55 * sqrt(k)) * uScale / -mv.z;
          vC = color; vA = age < 0.0 || k >= 1.0 ? 0.0 : min(1.0, age * 6.0) * pow(1.0 - k, 1.4) * 0.85;
        }`,
      fragmentShader: `
        uniform sampler2D uTex; varying vec3 vC; varying float vA;
        void main() { vec4 t = texture2D(uTex, gl_PointCoord); if (t.a * vA < 0.01) discard; gl_FragColor = vec4(vC, t.a * vA); }`,
    }));
    this.smoke.frustumCulled = false;
    const sz = new THREE.Vector2();
    this.smoke.onBeforeRender = (r) => { r.getDrawingBufferSize(sz); this.uni.uScale.value = sz.y / 2; };
    this.group.add(this.smoke, this.puffs.group);
    // au seuil de la piste, en formation serrée
    for (const j of this.jets) this.place(j, this.groundSlot(j, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  }

  /** Un avion de la patrouille, le nez vers +z : fuselage, verrière, ailes en flèche, dérive aux couleurs, tuyère */
  private jetMesh() {
    const L = this.liv, p = new Parts(), fut = this.kit.age >= 5;
    const tube = (r0: number, r1: number, len: number, z: number, y: number, c: number) => p.add(new THREE.CylinderGeometry(r1, r0, len, 10).rotateX(PI / 2), 0, y, z, c);
    tube(0.03, 0.032, 0.26, -0.02, 0.035, L.body);
    p.add(new THREE.ConeGeometry(0.03, 0.12, 10).rotateX(PI / 2), 0, 0.035, 0.17, L.body);
    p.add(new THREE.ConeGeometry(0.008, 0.03, 6).rotateX(PI / 2), 0, 0.035, 0.235, L.trim);
    // le ventre clair et la bande de couleur le long du flanc
    p.box(0.045, 0.012, 0.26, 0, 0.012, 0.0, L.belly);
    for (const s of [-1, 1]) p.box(0.004, 0.012, 0.22, s * 0.031, 0.04, 0.0, L.trim);
    // la verrière et le pilote
    p.add(new THREE.SphereGeometry(0.024, 10, 6).scale(0.8, 0.7, 2.2), 0, 0.064, 0.07, fut ? 0x9fe8ff : 0x2a3a4a);
    p.add(new THREE.SphereGeometry(0.011, 8, 6), 0, 0.072, 0.065, 0xf4f4f0);
    // les ailes en flèche et les stabilisateurs (des plaques épaisses)
    const wing = (pts: [number, number][], y: number, c: number, mirror: boolean) => {
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(mirror ? -x : x, z)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.007, bevelEnabled: false }).rotateX(PI / 2);
      p.add(g, 0, y + 0.0035, 0, c);
    };
    for (const m of [false, true]) {
      wing([[0.02, 0.07], [0.2, -0.07], [0.2, -0.1], [0.02, -0.1]], 0.03, L.body, m);
      wing([[0.17, -0.07], [0.2, -0.07], [0.2, -0.1], [0.17, -0.1]], 0.031, L.trim, m);
      wing([[0.02, -0.12], [0.09, -0.17], [0.09, -0.19], [0.02, -0.18]], 0.04, L.body, m);
    }
    // la dérive, à trois bandes, et le numéro de l'avion
    const fin = (z0: number, z1: number, h0: number, h1: number, c: number) => {
      const sh = new THREE.Shape([new THREE.Vector2(z0, h0), new THREE.Vector2(z1, h0), new THREE.Vector2(z1 - 0.03, h1), new THREE.Vector2(z0 - 0.04, h1)]);
      p.add(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }).rotateY(-PI / 2), 0.003, 0, 0, c);
    };
    fin(-0.18, -0.08, 0.05, 0.09, L.fin[0]); fin(-0.2, -0.11, 0.09, 0.12, L.fin[1]); fin(-0.22, -0.14, 0.12, 0.15, L.fin[2]);
    p.box(0.008, 0.02, 0.02, 0, 0.1, -0.15, 0xf4f4f0);
    // la tuyère
    tube(0.026, 0.022, 0.03, -0.165, 0.035, 0x3a3e44);
    // le train (rentré en vol : on le laisse, il se voit à peine)
    for (const [x, z] of [[0, 0.12], [-0.05, -0.04], [0.05, -0.04]]) p.box(0.006, 0.025, 0.006, x, 0.0, z, 0x3a3e44);
    const m = new THREE.Mesh(p.build(false).body, mats.body);
    m.castShadow = true;
    const g = new THREE.Group();
    // (agrandi : il doit se lire dans le ciel, vu de loin)
    m.scale.setScalar(1.35);
    g.add(m);
    return g;
  }

  /** Où se tient l'avion au sol, à la part `k` de sa course de décollage (0 : aligné au seuil) */
  private groundSlot(j: Jet, x: number) {
    return new THREE.Vector3(this.x0 + x - j.slot[1] * 0.36, 0.03, this.rz + j.slot[0] * this.hw / 2);
  }

  private place(j: Jet, p: THREE.Vector3, fwd: THREE.Vector3, up: THREE.Vector3) {
    j.mesh.position.copy(p);
    const z = fwd.clone().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x);
    j.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }

  /** Le repère du ciel : u vers la droite de l'écran, w vers la caméra (à plat), l'origine au-dessus de l'aéroport */
  private sky() {
    const w = new THREE.Vector3(this.eye.x, 0, this.eye.z).normalize();
    if (!isFinite(w.x) || w.lengthSq() < 0.5) w.set(0, 0, 1);
    const u = new THREE.Vector3(0, 1, 0).cross(w).normalize();
    const S = (a: number, b: number, c: number) => new THREE.Vector3().addScaledVector(u, a).addScaledVector(w, c).setY(b);
    return { u, w, S };
  }

  /**
   * Le programme, tracé au moment du décollage (la caméra est alors posée) : la formation décolle, fait son grand virage,
   * passe en V au-dessus de l'aéroport et boucle son looping ; puis chacun son numéro, et le retour à la piste
   */
  private plan() {
    this.planned = true;
    const { u, S } = this.sky(), T0 = WAIT;
    const cr = (pts: THREE.Vector3[]) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const len = (c: THREE.Curve<THREE.Vector3>) => c.getLength();
    // le leader : la course au décollage, le grand virage, le passage en V, le looping, la sortie
    const a = new THREE.Vector3(this.x0, 0.03, this.rz), b = new THREE.Vector3(this.x0 + this.run, 0.03, this.rz);
    const roll = new THREE.LineCurve3(a, b);
    const climb = new THREE.Vector3(b.x + 2.8, 1.2, this.rz + 0.4);
    const far = S(-9.5, 2.3, -3.2), mid = climb.clone().lerp(far, 0.5);
    const out = new THREE.Vector3(mid.x, 0, mid.z).normalize();
    if (!isFinite(out.x)) out.set(1, 0, 0);
    mid.addScaledVector(out, 3.5).setY(2.6);
    const turn = cr([b, new THREE.Vector3(b.x + 1, 0.3, this.rz), climb, mid, far, S(-6.5, LOW + 0.1, -0.6), S(-3.5, LOW, 0), S(0, LOW, 0)]);
    const loop = new LoopCurve(S(0, LOW + LOOP_R, 0), u, LOOP_R);
    const exit = new THREE.LineCurve3(S(0, LOW, 0), S(6, LOW + 0.2, 0));
    let t = T0;
    const push = (c: THREE.Curve<THREE.Vector3>, dur: number, ease?: Leg['ease']) => { const leg: Leg = { c, t0: t, dur, ease }; this.lead.push(leg); t += dur; return leg; };
    push(roll, ROLL, 'in');
    const tl = push(turn, len(turn) / FLY);
    // la fumée s'ouvre à l'entrée du passage (la part du virage qui reste)
    const smokeOn = tl.t0 + tl.dur * (1 - (len(new THREE.LineCurve3(S(-6.5, LOW, 0), S(0, LOW, 0))) + 0.3) / len(turn));
    const lp = push(loop, len(loop) / LOOP);
    push(exit, len(exit) / FLY);
    this.split = t;
    this.cue(T0 + 0.2, () => this.ev.jet?.(1));
    this.cue(smokeOn, () => { this.ev.jet?.(0.9); this.ev.roar?.(0.5); });
    this.cue(lp.t0 + lp.dur * 0.5, () => this.ev.roar?.(0.8));
    this.cue(lp.t0 + lp.dur, () => this.ev.jet?.(0.8));
    this.smokeOn = smokeOn;
    // le cœur : deux avions remontent ensemble au milieu, se séparent au creux et se rejoignent à la pointe
    const hp = (s: number, side: number) => S(side * 16 * Math.sin(s) ** 3 * HEART_K, HEART_Y + (13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s) + 17) * HEART_K, 0);
    const dip = hp(0, 1);
    const heartAt = this.split + 9.5;
    const lobe = (side: number) => cr(Array.from({ length: 25 }, (_, k) => hp((k / 24) * PI, side)));
    const hDur = len(lobe(1)) / DRAW;
    const solo = (j: Jet, pts: THREE.Vector3[], until: number, then: Leg[]) => {
      const p0 = this.posAt(j, this.split), f = this.fwdAt(j, this.split);
      const c = cr([p0, p0.clone().addScaledVector(f, 1.4), ...pts]);
      j.legs = [{ c, t0: this.split, dur: until - this.split }, ...then];
    };
    [1, 2].forEach((k) => {
      const j = this.jets[k], side = k === 1 ? -1 : 1, dz = side * 0.06;
      const up = [S(8.6, LOW + 0.8, -1.8), S(6, LOW + 0.5, -3.6), S(2.2, 0.75, -2.2), S(0.6 * side, 0.55, -0.6 + dz), S(0.05 * side, 0.9, 0), S(0, dip.y - 0.35, 0), dip];
      const l = lobe(side), afterP = hp(PI, side).clone();
      const away = cr([afterP, S(-side * 0.9, HEART_Y - 0.5, 0.3), S(-side * 4, HEART_Y - 0.1, 1.2), S(-side * 8, 1.8, 1)]);
      solo(j, up, heartAt, [{ c: l, t0: heartAt, dur: hDur, smoke: this.liv.heart }, { c: away, t0: heartAt + hDur, dur: len(away) / FLY }]);
    });
    this.cue(heartAt, () => { this.ev.jet?.(0.7); });
    this.cue(heartAt + hDur, () => { this.ev.roar?.(1); this.ev.applause?.(0.8); });
    // la flèche du leader, qui traverse le cœur de bas en haut
    const arrowAt = heartAt + hDur + 0.6;
    {
      const j = this.jets[0], A = S(-2.8, HEART_Y + 0.15, 0.25), B = S(2.8, HEART_Y + 2.15, 0.25);
      const arrow = new THREE.LineCurve3(A, B), past = cr([B, S(4.8, HEART_Y + 2.7, 0.2), S(7.5, HEART_Y + 2.8, -1)]);
      solo(j, [S(9, 2.6, -2.4), S(4, 3, -4.5), S(-4, 2.2, -3.8), S(-6.5, HEART_Y, -1), S(-4.6, HEART_Y + 0.05, 0.2), A], arrowAt, [
        { c: arrow, t0: arrowAt, dur: len(arrow) / FLY, smoke: this.liv.arrow },
        { c: past, t0: arrowAt + len(arrow) / FLY, dur: len(past) / FLY },
      ]);
      this.cue(arrowAt, () => this.ev.jet?.(0.9));
      this.cue(arrowAt + len(arrow) / FLY, () => this.ev.roar?.(0.9));
    }
    // le croisement des deux derniers, en rase-mottes devant le cœur
    const crossAt = heartAt + hDur * 0.35;
    [3, 4].forEach((k) => {
      const j = this.jets[k], side = k === 3 ? -1 : 1;
      const A = S(side * 7, 0.7, 0.9), B = S(-side * 7, 0.7, 0.9);
      const line = new THREE.LineCurve3(A, B), d = len(line) / (FLY * 1.15);
      const pre = side < 0 ? [S(9, 2, -2.5), S(3, 2.6, -5), S(-6, 1.8, -3.5), S(-9, 1.2, 0.2), A] : [S(10, 1.6, -1), S(10.5, 1.3, 1.4), A];
      solo(j, pre, crossAt - d / 2, [{ c: line, t0: crossAt - d / 2, dur: d, smoke: this.liv.smoke[k] }]);
    });
    this.cue(crossAt, () => { this.ev.jet?.(1); this.ev.roar?.(0.7); });
    // le retour : chacun rejoint l'approche, se pose dans l'axe de la piste et vient s'aligner, l'un après l'autre
    this.landAt = arrowAt + 7;
    const order = [3, 4, 1, 2, 0];
    order.forEach((k, n) => {
      const j = this.jets[k], from = j.legs[j.legs.length - 1], t1 = from.t0 + from.dur, p1 = from.c.getPointAt(1), f1 = from.c.getTangentAt(1);
      const touch = this.landAt + n * 1.7, stop = new THREE.Vector3(this.stopX - n * this.gap, 0.03, this.rz + (n % 2 ? 1 : -1) * (n ? this.hw / 2 : 0));
      const td = new THREE.Vector3(this.tdX, 0.03, this.rz);
      const app = cr([p1, p1.clone().addScaledVector(f1, 1.5), new THREE.Vector3(this.tdX - 6.5 - n * 1.6, 1.6 + n * 0.25, this.rz + 2.5 - n * 0.4), new THREE.Vector3(this.tdX - 3.3, 0.55, this.rz), new THREE.Vector3(this.tdX - 1.3, 0.12, this.rz), td]);
      const rollOut = cr([td, new THREE.Vector3(stop.x - 0.4, 0.03, this.rz + (stop.z - this.rz) * 0.3), stop]);
      j.legs.push({ c: app, t0: t1, dur: Math.max(2, touch - t1) }, { c: rollOut, t0: touch, dur: 2.4, ease: 'out' });
      j.touch = touch;
    });
    this.endAt = this.landAt + 4 * 1.7 + 2.4 + END;
  }

  private cue(at: number, fn: () => void) { this.cues.push({ at, fn }); }

  /** Le point d'une étape à l'heure t */
  private legAt(l: Leg, t: number, out = new THREE.Vector3()) {
    let k = Math.min(1, Math.max(0, (t - l.t0) / l.dur));
    if (l.ease === 'in') k = k * k; else if (l.ease === 'out') k = 1 - (1 - k) * (1 - k);
    return l.c.getPointAt(k, out);
  }

  /** Le leader à l'heure t */
  private leadAt(t: number) {
    if (!this.planned || t <= this.lead[0].t0) return new THREE.Vector3(this.x0, 0.03, this.rz);
    for (const l of this.lead) if (t <= l.t0 + l.dur) return this.legAt(l, t);
    const l = this.lead[this.lead.length - 1], p = l.c.getPointAt(1);
    return p.addScaledVector(l.c.getTangentAt(1), (t - l.t0 - l.dur) * FLY);
  }

  /** Le repère du leader : sa direction, et son haut (la portance : ce qui le fait tourner, plus la pesanteur) */
  private leadFrame(t: number) {
    const h = 0.06, p = this.leadAt(t), a = this.leadAt(t - h), b = this.leadAt(t + h);
    const fwd = b.clone().sub(a);
    if (fwd.lengthSq() < 1e-8) fwd.set(1, 0, 0);
    fwd.normalize();
    const acc = b.clone().add(a).addScaledVector(p, -2).divideScalar(h * h);
    acc.addScaledVector(fwd, -acc.dot(fwd)).add(new THREE.Vector3(0, 2.6, 0));
    const up = p.y < 0.12 ? new THREE.Vector3(0, 1, 0) : acc.normalize();
    return { p, fwd, up };
  }

  /** Où est l'avion j à l'heure t : à sa place dans la formation, ou sur son propre trajet */
  private posAt(j: Jet, t: number): THREE.Vector3 {
    if (t < this.split || !j.legs.length) {
      const { p, fwd, up } = this.leadFrame(t), right = fwd.clone().cross(up).normalize();
      // en l'air, la formation s'ouvre : plus large et plus longue qu'au sol
      const air = Math.min(1, Math.max(0, (p.y - 0.05) / 0.6)), side = j.slot[0] * (this.hw / 2 + air * (0.3 - this.hw / 2)), back = j.slot[1] * (0.36 - air * 0.08);
      return p.addScaledVector(right, side).addScaledVector(fwd, -back).addScaledVector(up, -j.slot[1] * 0.04 * air);
    }
    for (const l of j.legs) if (t <= l.t0 + l.dur) return this.legAt(l, t);
    return this.legAt(j.legs[j.legs.length - 1], t);
  }

  private fwdAt(j: Jet, t: number) { const a = this.posAt(j, t - 0.05), b = this.posAt(j, t + 0.05); return b.sub(a).normalize(); }

  /** La fumée que l'avion laisse à l'heure t (couleur), ou rien */
  private smokeOf(j: Jet, t: number) {
    if (t < this.split) return t > this.smokeOn ? j.smoke : 0;
    for (const l of j.legs) if (t >= l.t0 && t <= l.t0 + l.dur) return l.smoke ?? 0;
    return 0;
  }

  update(dt: number) {
    if (this.done) return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const T = this.t;
    this.uni.uTime.value = T;
    if (this.phase === 'wait' && T >= WAIT - 0.5 && !this.planned) this.plan();
    if (this.phase === 'wait' && T >= WAIT) this.phase = 'roll';
    if (this.phase === 'roll' && T >= WAIT + ROLL + 1) this.phase = 'sky';
    if (this.phase === 'sky' && T >= this.landAt - 1.5) this.phase = 'land';
    if (this.phase === 'land' && T >= this.endAt - END) { this.phase = 'end'; this.ev.roar?.(1); this.ev.applause?.(1); }
    if (T >= this.endAt) this.done = true;
    this.cues = this.cues.filter((c) => { if (c.at <= T) { c.fn(); return false; } return true; });
    for (const j of this.jets) this.stepJet(j, T, dt);
    this.puffs.update(dt);
    const g = this.smoke.geometry;
    (g.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('born') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('life') as THREE.BufferAttribute).needsUpdate = true;
  }

  private stepJet(j: Jet, T: number, dt: number) {
    if (!this.planned) return;
    const h = 0.06, p = this.posAt(j, T), a = this.posAt(j, T - h), b = this.posAt(j, T + h);
    const fwd = b.clone().sub(a), speed = fwd.length() / (2 * h);
    // au sol et à l'arrêt, il garde son cap
    if (fwd.lengthSq() < 1e-7) fwd.copy(new THREE.Vector3(0, 0, 1).applyQuaternion(j.mesh.quaternion));
    fwd.normalize();
    const acc = b.clone().add(a).addScaledVector(p, -2).divideScalar(h * h);
    acc.addScaledVector(fwd, -acc.dot(fwd)).add(new THREE.Vector3(0, 2.6, 0));
    const up = p.y < 0.1 ? new THREE.Vector3(0, 1, 0) : acc.normalize();
    // (au décollage, il cabre un peu : le nez se lève avant la roue arrière)
    if (p.y < 0.4 && p.y > 0.035 && fwd.y > 0) fwd.y += 0.15;
    this.place(j, p, fwd, up);
    // la postcombustion : forte au décollage, une lueur en vol, éteinte au sol à l'arrêt
    const boost = T > WAIT && T < WAIT + ROLL + 1.5 ? 1 : speed > 0.5 ? 0.45 : 0;
    j.burner.material.opacity = boost * (0.75 + 0.25 * Math.sin(T * 40 + j.slot[0]));
    j.burner.scale.setScalar(0.12 + boost * 0.12);
    // le posé : une bouffée de gomme
    if (!j.landed && j.touch && T >= j.touch) {
      j.landed = true;
      for (let i = 0; i < 4; i++) this.puffs.add(p.x - i * 0.05, 0.05, p.z, 0xd8d8d8, { life: 1.6, vy: 0.05, s0: 0.08, s1: 0.35, opacity: 0.7 }, this.rnd);
      this.ev.jet?.(0.45);
    }
    // la fumée : des points semés le long du trajet depuis le dernier, à pas réguliers
    const c = this.smokeOf(j, T);
    const tail = p.clone().addScaledVector(fwd, -0.26);
    if (!c) { j.last = null; return; }
    if (!j.last) { j.last = tail.clone(); return; }
    const d = tail.distanceTo(j.last), n = Math.floor(d / SPACING);
    if (n <= 0) return;
    const col = new THREE.Color(c);
    for (let i = 1; i <= n; i++) {
      const q = this.v.copy(j.last).lerp(tail, (i * SPACING) / d);
      this.emit(q, col, T - dt * (1 - i / n), c === this.liv.heart || c === this.liv.arrow ? LIFE + 5 : LIFE);
    }
    j.last.lerp(tail, (n * SPACING) / d);
  }

  private emit(p: THREE.Vector3, c: THREE.Color, born: number, life: number) {
    const i = this.sN++ % CAP;
    this.sPos[i * 3] = p.x + (this.rnd() - 0.5) * 0.02; this.sPos[i * 3 + 1] = p.y + (this.rnd() - 0.5) * 0.02; this.sPos[i * 3 + 2] = p.z + (this.rnd() - 0.5) * 0.02;
    this.sCol[i * 3] = c.r; this.sCol[i * 3 + 1] = c.g; this.sCol[i * 3 + 2] = c.b;
    this.sBorn[i] = born; this.sLife[i] = life;
    this.smoke.geometry.setDrawRange(0, Math.min(CAP, this.sN));
  }

  /** Le tableau : la patrouille au sol, puis rien pendant le vol (il cacherait le ciel), le retour, et le salut */
  board() {
    if (this.phase === 'wait') return `✈️ <b>${tr('La patrouille se prépare…')}</b>`;
    if (this.phase === 'roll') return `✈️ <b>${tr('Décollage !')}</b>`;
    if (this.phase === 'land') return `✈️ <b>${tr('Retour sur la piste')}</b>`;
    if (this.phase === 'end') return `✈️ <b>${tr('Bravo à la patrouille !')}</b>`;
    return '';
  }

  /** combien de points de fumée ont été semés (pour les essais) */
  get smoked() { return this.sN; }
  /** combien d'avions se sont posés */
  get landed() { return this.jets.filter((j) => j.landed).length; }

  dispose() {
    this.puffs.dispose();
    for (const j of this.jets) j.burner.material.dispose();
    this.smoke.geometry.dispose(); (this.smoke.material as THREE.Material).dispose();
    disposeTree(this.group);
  }
}
