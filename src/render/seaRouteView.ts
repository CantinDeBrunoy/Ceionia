import * as THREE from 'three';
import { World, SEA } from '../world/world';
import { sizeOf, type Building } from '../build/catalog';
import { mats, mergeLit, LIGHTS } from './materials';
import { Parts } from './parts';
import { Puffs } from './particles';
import { beamMaterial } from './beacon';
import { waterAt } from './berths';
import type { BuildingView } from './buildings';
import { cargoModel, type Load } from './models/cargoShips';
import { cargoAt, cargoOf, destPeople, litPath, pointAt, routePath, type RouteDest, type RoutePath } from '../sim/seaRoutes';

/**
 * Les routes de la mer à l'écran (voir docs/routes-maritimes.md) : le cargo de chaque route, qui charge au quai, file vers
 * son île en laissant un sillage, y mouille, et revient chargé (sa cargaison sur le pont) ; le vapeur fume. Sur une petite
 * île, un ponton de bois, ses caisses et sa lanterne attendent le cargo. Chaque route éclairée a le feu de son phare,
 * pointé vers elle (un long faisceau fixe qui balaie doucement la passe), et ses bouées lumineuses le long du chenal, dont
 * l'éclat court du phare vers l'île. On les voit surtout la nuit
 */

const SMOKE = new THREE.Color(0.32, 0.3, 0.3), FOAM = new THREE.Color(0.95, 0.97, 1);
/** Les bouées d'une route éclairée : une tous les tant de cases, la première et la dernière à quelques cases des bouts */
const BUOY_STEP = 7, BUOY_FROM = 4, BUOY_TO = 3;
/** Le faisceau d'une route : jusqu'à tant de cases sur la route, pointé à mi-chemin de là */
const BEAM_REACH = 22;

interface Ship {
  root: THREE.Group;
  mesh: THREE.Mesh;
  key: string;
  funnel: THREE.Vector3 | null;
  heading: number;
  scale: number;
}
interface Lamp {
  key: string;
  beam: THREE.Mesh | null;
  /** le cap du faisceau (vers la route) */
  yaw: number;
  /** les bouées : leurs places (pour l'éclat qui court) */
  buoys: THREE.InstancedMesh | null;
  halos: THREE.InstancedMesh | null;
  at: { x: number; z: number; s: number }[];
}
interface Pier { key: string; mesh: THREE.Mesh }

const LOAD_ORDER: Load[] = ['gold', 'ore', 'fuel', 'brick', 'wood', 'stone'];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

let buoyGeo: THREE.BufferGeometry | null = null;
/** Une bouée de chenal : flotteur rouge et blanc, cage et lanterne au sommet (elle luit la nuit) */
function buoyGeometry() {
  if (buoyGeo) return buoyGeo;
  const p = new Parts();
  p.cyl(0.09, 0.12, 0.08, 8, 0, -0.04, 0, 0xc8392c);
  p.cyl(0.07, 0.09, 0.06, 8, 0, 0.04, 0, 0xf4f2ec);
  p.cyl(0.05, 0.07, 0.05, 8, 0, 0.1, 0, 0xc8392c);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; p.add(new THREE.BoxGeometry(0.008, 0.16, 0.008).translate(0, 0.08, 0), Math.sin(a) * 0.035, 0.15, Math.cos(a) * 0.035, 0x3a3c40, 0, false, Math.sin(a) * 0.15, Math.cos(a) * 0.15); }
  p.cyl(0.028, 0.028, 0.012, 8, 0, 0.3, 0, 0x3a3c40);
  p.add(new THREE.OctahedronGeometry(0.03), 0, 0.33, 0, 0xffd86b, 0, 'neon');
  p.cyl(0.01, 0.02, 0.025, 6, 0, 0.36, 0, 0x3a3c40);
  const b = p.build(false);
  return (buoyGeo = mergeLit(b.body, b.glow) ?? b.body);
}

let pierGeo: THREE.BufferGeometry | null = null;
/**
 * Le ponton d'une petite île, là où mouille le cargo (repère : la terre vers +z) : platelage sur pilotis, bittes, caisses,
 * tonneaux et sacs à charger, un mât à fanion et une lanterne
 */
function pierGeometry() {
  if (pierGeo) return pierGeo;
  const p = new Parts(), WOOD = 0x8a6040, DARK = 0x5a3e2e;
  p.box(0.5, 0.04, 1.4, 0, 0.06, 0.2, WOOD);
  for (let k = 0; k < 8; k++) p.box(0.52, 0.006, 0.012, 0, 0.1, -0.42 + k * 0.17, DARK);
  for (const x of [-0.22, 0.22]) for (let k = 0; k < 4; k++) p.cyl(0.03, 0.03, 0.5, 6, x, -0.38, -0.4 + k * 0.4, DARK);
  for (const x of [-0.2, 0.2]) { p.cyl(0.022, 0.026, 0.05, 6, x, 0.1, -0.42, 0x3c3c40); p.cyl(0.03, 0.03, 0.01, 6, x, 0.15, -0.42, 0x3c3c40); }
  for (const [x, z, c] of [[-0.12, 0.45, 0x9a6a44], [0.1, 0.55, 0x8a5a3a], [-0.1, 0.62, 0xa07850]] as number[][]) p.box(0.14, 0.12, 0.14, x, 0.1, z, c);
  for (const [x, z] of [[0.14, 0.3], [0.16, 0.18]]) { p.cyl(0.045, 0.045, 0.12, 8, x, 0.1, z, 0x6a4a34); p.cyl(0.048, 0.048, 0.01, 8, x, 0.14, z, 0x2a2a2c); }
  p.add(new THREE.CapsuleGeometry(0.04, 0.08, 2, 6).rotateZ(Math.PI / 2), -0.1, 0.15, 0.25, 0xd8c8a0);
  p.cyl(0.012, 0.016, 0.9, 5, 0.2, 0.1, 0.75, DARK);
  p.box(0.005, 0.1, 0.18, 0.2, 0.86, 0.66, 0xe8c66a);
  p.box(0.005, 0.03, 0.18, 0.2, 0.9, 0.66, 0xb8322c);
  p.cyl(0.03, 0.03, 0.06, 6, -0.2, 0.1, 0.05, 0x3a3c40);
  p.box(0.04, 0.04, 0.04, -0.2, 0.16, 0.05, 0xffd86b, 0, true);
  const b = p.build(false);
  return (pierGeo = mergeLit(b.body, b.glow) ?? b.body);
}

/** (le shader du phare éteint le faisceau à son bout : celui de la route, bien plus long, s’éteint plus doucement) */
const FADE = 0.7;
/** Un long faisceau couché le long de +x, qui descend de `drop` à son bout (mêmes attributs que celui du phare, `beacon.ts`) */
function routeBeam(len: number, drop: number, spread: number) {
  const pos: number[] = [], t: number[] = [], kind: number[] = [], corner: number[] = [], side: number[] = [];
  const seg = 10, rings = 6;
  for (let r = 0; r < rings; r++) {
    const t0 = r / rings, t1 = (r + 1) / rings;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      const P = (tt: number, a: number) => { const rad = 0.03 + spread * tt; return [len * tt, Math.sin(a) * rad * 0.6 + drop * tt, Math.cos(a) * rad]; };
      const q = [[t0, a0], [t1, a0], [t1, a1], [t0, a1]] as const;
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P(q[i][0], q[i][1])); t.push(q[i][0] * FADE); kind.push(0); corner.push(0, 0); side.push(1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.computeBoundingSphere();
  return g;
}

export class SeaRouteView {
  group = new THREE.Group();
  private ships = new Map<number, Ship>();
  private lamps = new Map<number, Lamp>();
  private piers = new Map<string, Pier>();
  private smoke = new Puffs(100, 0);
  private foam = new Puffs(260, 0);
  private v = new THREE.Vector3();
  private clock = 0;
  private haloMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  private dummy = new THREE.Object3D();
  private col = new THREE.Color();

  constructor(private world: World, private buildings: BuildingView) {
    this.group.add(this.smoke.mesh, this.foam.mesh);
  }

  /** La place d'un cargo (pour la caméra qui le suit), null s'il n'y en a pas */
  shipAt(port: number): [number, number] | null {
    const s = this.ships.get(port);
    return s && s.root.visible ? [s.root.position.x, s.root.position.z] : null;
  }

  /** Les cargos et les feux, à chaque image (`dt` : le temps de jeu, pour le sillage et la fumée ; `show` : la surface) */
  update(dt: number, age: number, show: boolean) {
    const w = this.world;
    this.group.visible = show;
    this.clock += dt;
    if (!show) return;
    const live = new Set<number>(), piers = new Set<string>();
    for (const r of w.routes) {
      const b = w.buildings.get(r.port), p = b ? routePath(w, b, r.dest) : null;
      if (!b || !p) continue;
      live.add(r.port);
      if (!destPeople(r.dest)) piers.add(r.dest);
      this.stepShip(b, r.dest, p, cargoAt(r, p.len), Math.max(age, b.age), dt);
    }
    for (const [id, s] of this.ships) if (!live.has(id)) { this.group.remove(s.root); this.ships.delete(id); }
    // les pontons des petites îles où mène une route
    for (const d of piers) this.pier(d as RouteDest);
    for (const [d, pr] of this.piers) if (!piers.has(d)) { this.group.remove(pr.mesh); this.piers.delete(d); }
    // les routes éclairées
    const lit = new Set<number>();
    for (const l of w.lit) {
      const t = w.buildings.get(l.tower), p = t?.kind === 'lighthouse' ? litPath(w, t, l.dest) : null;
      if (!t || !p) continue;
      lit.add(l.tower);
      this.stepLamp(t, l.dest, p);
    }
    for (const [id, lp] of this.lamps) if (!lit.has(id)) { this.dropLamp(lp); this.lamps.delete(id); }
    this.smoke.update(dt);
    this.foam.update(dt);
  }

  private stepShip(b: Building, d: RouteDest, p: RoutePath, at: ReturnType<typeof cargoAt>, age: number, dt: number) {
    const w = this.world, big = sizeOf(b) >= 3;
    const load = at.laden ? LOAD_ORDER.filter((r) => (cargoOf(d, w.diplo.ally, age, p.len)[r] ?? 0) > 0) : [];
    const key = `${Math.min(5, age)}|${load.join(',')}`;
    let s = this.ships.get(b.id);
    if (s && s.key !== key) {
      // (chargé ou déchargé, ou d'une autre époque : le modèle change, le navire reste où il est)
      const m = cargoModel(age, load), lit = mergeLit(m.geo, m.glow);
      s.mesh.geometry = lit ?? m.geo; s.mesh.material = lit ? mats.lit : mats.body;
      s.key = key; s.funnel = m.funnel ? new THREE.Vector3(...m.funnel) : null;
    }
    if (!s) {
      const m = cargoModel(age, load), lit = mergeLit(m.geo, m.glow), root = new THREE.Group(), mesh = new THREE.Mesh(lit ?? m.geo, lit ? mats.lit : mats.body);
      mesh.castShadow = true;
      root.add(mesh);
      this.group.add(root);
      s = { root, mesh, key, funnel: m.funnel ? new THREE.Vector3(...m.funnel) : null, heading: (b.rot * Math.PI) / 2 + Math.PI / 2, scale: big ? 2 : age >= 4 ? 1.15 : 1 };
      this.ships.set(b.id, s);
    }
    // sa place : au quai le long du quai, sur l'île au mouillage, en mer sur le trajet (proue vers où il va)
    const q = pointAt(p, at.s), quay = (b.rot * Math.PI) / 2 + Math.PI / 2;
    let want: number;
    if (at.moored === 'quay') want = Math.abs(wrap(quay - s.heading)) < Math.PI / 2 ? quay : quay + Math.PI;
    else want = at.outbound ? q.dir : q.dir + Math.PI;
    // (au départ du quai, il tourne en douceur vers le chenal)
    s.heading += wrap(want - s.heading) * Math.min(1, dt * 1.2 + 0.02);
    const now = this.clock;
    s.root.position.set(q.x, waterAt(w, q.x, q.z) + Math.sin(now * 1.1 + b.id) * 0.008, q.z);
    s.root.rotation.set(Math.sin(now * 0.77 + b.id) * 0.012, s.heading, Math.sin(now * 0.9) * 0.018);
    s.root.scale.setScalar(s.scale);
    s.root.visible = true;
    const moving = !at.moored;
    // le sillage : de l'écume à la poupe et le long des flancs ; la fumée de la cheminée
    if (moving && Math.random() < dt * 9) {
      const L = 0.45 * s.scale, back = s.heading + Math.PI, side = (Math.random() - 0.5) * 0.2 * s.scale;
      const x = q.x + Math.sin(back) * L + Math.cos(s.heading) * side, z = q.z + Math.cos(back) * L - Math.sin(s.heading) * side;
      this.foam.spawn(x, waterAt(w, x, z) + 0.01, z, Math.sin(back) * 0.15, 0.02, Math.cos(back) * 0.15, 0.1 * s.scale, 2.4, FOAM, 0, { grow: 3.5, drag: 0.6, wind: 0.02, alpha: 0.55, fade: 0.4 });
    }
    if (s.funnel && Math.random() < dt * (moving ? 6 : 1.5)) {
      s.root.updateMatrixWorld();
      this.v.copy(s.funnel).applyMatrix4(s.root.matrixWorld);
      this.smoke.spawn(this.v.x, this.v.y, this.v.z, 0, 0.35, 0, 0.06 * s.scale, 3.5, SMOKE, 0, { grow: 3, drag: 0.2, wind: 0.25, alpha: 0.55 });
    }
  }

  /** Le ponton d'une petite île : au mouillage, tourné vers la terre la plus proche */
  private pier(d: RouteDest) {
    const w = this.world;
    // (le mouillage est le bout de n'importe quel trajet vers cette île : on prend celui d'une route qui y mène)
    const r = w.routes.find((x) => x.dest === d), b = r ? w.buildings.get(r.port) : null, p = b ? routePath(w, b, d) : null;
    if (!p) return;
    const [ax, az] = p.pts[p.pts.length - 1], key = `${ax.toFixed(1)}|${az.toFixed(1)}|${w.visVersion}`;
    const old = this.piers.get(d);
    if (old && old.key === key) return;
    if (old) this.group.remove(old.mesh);
    // la terre la plus proche du mouillage (8 directions, 6 cases au plus)
    let best = Infinity, yaw = 0, dist = 1;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      for (let s = 0.5; s <= 6; s += 0.5) {
        const x = ax + Math.sin(a) * s, z = az + Math.cos(a) * s;
        if (w.inCells(Math.floor(x), Math.floor(z)) && w.cellAvg(Math.floor(x), Math.floor(z)) > SEA + 0.05) { if (s < best) { best = s; yaw = a; dist = s; } break; }
      }
    }
    const mesh = new THREE.Mesh(pierGeometry(), mats.lit);
    mesh.castShadow = true;
    // le ponton va du mouillage jusqu'à la rive, entre le cargo et la terre
    const off = Math.max(0.6, dist - 0.9);
    const x = ax + Math.sin(yaw) * off, z = az + Math.cos(yaw) * off;
    mesh.position.set(x, waterAt(w, x, z), z);
    mesh.rotation.y = yaw;
    mesh.scale.setScalar(1.4);
    this.group.add(mesh);
    this.piers.set(d, { key, mesh });
  }

  private dropLamp(lp: Lamp) {
    if (lp.beam) { this.group.remove(lp.beam); lp.beam.geometry.dispose(); }
    if (lp.buoys) { this.group.remove(lp.buoys); lp.buoys.dispose(); }
    if (lp.halos) { this.group.remove(lp.halos); lp.halos.geometry.dispose(); lp.halos.dispose(); }
  }

  /** Le feu d'un phare sur sa route : le faisceau vers la route, les bouées le long du chenal */
  private stepLamp(t: Building, d: RouteDest, p: RoutePath) {
    const w = this.world, e = this.buildings.entries.get(t.id);
    const a = Math.min(5, Math.max(2, t.age)), key = `${t.x}|${t.z}|${t.rot}|${a}|${d}|${w.visVersion}|${!!e?.beam}`;
    let lp = this.lamps.get(t.id);
    if (lp && lp.key !== key) { this.dropLamp(lp); lp = undefined; }
    if (!lp) {
      lp = { key, beam: null, yaw: 0, buoys: null, halos: null, at: [] };
      // les bouées, tous les BUOY_STEP cases le long de la route
      for (let s = BUOY_FROM; s < p.len - BUOY_TO; s += BUOY_STEP) { const q = pointAt(p, s); lp.at.push({ x: q.x, z: q.z, s }); }
      if (lp.at.length) {
        lp.buoys = new THREE.InstancedMesh(buoyGeometry(), mats.lit, lp.at.length);
        lp.buoys.castShadow = false;
        lp.halos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), this.haloMat, lp.at.length);
        lp.halos.renderOrder = 3;
        lp.halos.frustumCulled = lp.buoys.frustumCulled = false;
        lp.halos.setColorAt(0, this.col.setRGB(0, 0, 0));
        this.group.add(lp.buoys, lp.halos);
      }
      // le faisceau : de la lanterne vers un point de la route, à mi-chemin de BEAM_REACH cases
      if (e?.beam) {
        e.group.updateMatrixWorld();
        const from = e.beam.mesh.getWorldPosition(new THREE.Vector3());
        const reach = Math.min(BEAM_REACH, p.len * 0.6), aim = pointAt(p, reach);
        const dx = aim.x - from.x, dz = aim.z - from.z, len = Math.hypot(dx, dz) || 1;
        const col = a <= 2 ? 0xffc070 : a >= 5 ? 0xbff4ff : 0xfff0c8;
        const beam = new THREE.Mesh(routeBeam(len, -(from.y - SEA - 0.15), 0.9 + len * 0.05), beamMaterial(col));
        beam.castShadow = beam.receiveShadow = false;
        beam.renderOrder = 2;
        beam.position.copy(from);
        lp.yaw = Math.atan2(-dz, dx);
        beam.rotation.y = lp.yaw;
        this.group.add(beam);
        lp.beam = beam;
      }
      this.lamps.set(t.id, lp);
    }
    // le faisceau balaie doucement la passe ; les bouées dansent, leur éclat court du phare vers l'île
    if (lp.beam) lp.beam.rotation.y = lp.yaw + Math.sin(this.clock * 0.35 + t.id) * 0.07;
    if (lp.buoys && lp.halos) {
      const night = LIGHTS.night.value, k = Math.min(1, Math.max(0, (night - 0.15) / 0.5));
      lp.halos.visible = k > 0.01;
      const warm = a <= 2 ? [1, 0.72, 0.38] : a >= 5 ? [0.6, 0.95, 1] : [1, 0.9, 0.62];
      lp.at.forEach((q, i) => {
        const y = waterAt(w, q.x, q.z), bob = Math.sin(this.clock * 1.3 + i * 1.7) * 0.02;
        this.dummy.position.set(q.x, y + bob, q.z);
        this.dummy.rotation.set(Math.sin(this.clock * 0.9 + i) * 0.08, i * 0.7, Math.cos(this.clock * 0.8 + i) * 0.08);
        this.dummy.scale.setScalar(1.6);
        this.dummy.updateMatrix();
        lp!.buoys!.setMatrixAt(i, this.dummy.matrix);
        // (l'éclat : une vague de lumière qui part du phare et file vers l'île, puis revient)
        const wave = Math.max(0, Math.cos((q.s * 0.09 - this.clock * 1.6) % (Math.PI * 2))), f = k * (0.16 + 0.5 * Math.pow(wave, 6));
        this.dummy.position.y = y + bob + 0.55;
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(0.55 + 0.45 * Math.pow(wave, 6));
        this.dummy.updateMatrix();
        lp!.halos!.setMatrixAt(i, this.dummy.matrix);
        lp!.halos!.setColorAt(i, this.col.setRGB(warm[0] * f, warm[1] * f, warm[2] * f));
      });
      lp.buoys.instanceMatrix.needsUpdate = true;
      lp.halos.instanceMatrix.needsUpdate = true;
      if (lp.halos.instanceColor) lp.halos.instanceColor.needsUpdate = true;
    }
  }
}
