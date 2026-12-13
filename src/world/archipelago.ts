import { Simplex } from './noise';
import { mulberry32, smoothstep, lerp, wrapAngle } from '../core/rng';

/**
 * L'archipel (version 4 du générateur, carte de `ARCH_N` cases) : l'île principale garde le continent de la version 3 à sa
 * taille d'origine, dans un carré de `MAIN_N` cases (son « cadre ») ; de l'autre côté de la mer, deux îles rivales, chacune
 * d'environ la moitié de sa surface, séparées par un bras de mer, et une à trois petites îles. Tout se tire de la graine ; la
 * sauvegarde garde aussi la place des îles (`World.isles`) pour les systèmes qui en auront besoin
 */

/** Côté de la carte de l'archipel */
export const ARCH_N = 384;
/** Côté du cadre de l'île principale : le continent de la version 3, à la taille de la carte de 192 */
export const MAIN_N = 192;

/** Peuple d'une île rivale : style oriental ou style chinois / asiatique (voir `.claude/ile-secondaire.md`) */
export type People = 'orient' | 'asie';

/** Une île : centre et rayon moyen (cases, coordonnées du monde) */
export interface Isle { x: number; z: number; r: number }
/**
 * Île rivale : son peuple, la place plate de son village (centre, rayon) et sa forme, l'union de quelques lobes (le premier
 * porte le village) : presqu'îles et baies, et une surface tenue à environ `RIVAL_LAND` cases de terre
 */
export interface RivalIsle extends Isle { people: People; village: Isle; lobes: Isle[]; cove?: Cove; lagoon?: Lagoon }

/**
 * L'île des pirates (partie mahina, `docs/histoire-pirates-mahina.md`) : à la place d'une des deux îles rivales (l'autre place
 * est celle de l'île des Septi), haute et ronde, creusée d'une crique fermée de falaises. Ses repères, en cases du monde :
 * - `k` : la crique, une eau navigable au cœur de l'île ;
 * - `mouth` : le bout de la passe, la seule entrée de la crique, tournée vers notre île ;
 * - `spurs` : les deux éperons rocheux qui gardent la passe ;
 * - `port` : le replat du port-forteresse, au bord de la crique (c'est aussi le `village` de l'île) ;
 * - `beach` : la plage extérieure, la tête de pont, au pied des falaises ; la gorge la relie au port, seul passage par la terre
 */
export interface Cove { k: Isle; mouth: { x: number; z: number }; spurs: Isle[]; port: Isle; beach: Isle }
/**
 * L'île des Septi, le peuple ami de l'île des pirates (`docs/histoire-pirates-mahina.md`) : basse et verte, fermée d'un grand
 * lagon. Ses repères, en cases du monde :
 * - `reef` : la distance de la côte à la crête du récif (le lagon entre les deux, peu profond mais navigable) ;
 * - `passes` : les ouvertures du récif, un cap vu du centre de l'île et une demi-largeur (cases) ; la première fait face à la
 *   concession (les navires de notre île y passent), la deuxième au port de leur village ;
 * - `motu` : les îlots de sable à cocotiers posés sur le récif, chacun allongé le long du récif (`a` : son axe) ;
 * - `lake` : le lac des hauteurs, sur le flanc de la colline, loin du village et de la concession (`r` son rayon, `a` le cap
 *   de sa cascade, vers la colline ; `y` la hauteur du sol à son centre, tirée une fois)
 */
export interface Lagoon { reef: number; passes: { a: number; w: number }[]; motu: (Isle & { a: number })[]; lake?: SeptiLake }
/** Le lac des Septi : son centre, son rayon, le cap de sa cascade (vers le haut de la colline) */
export interface SeptiLake { x: number; z: number; r: number; a: number; y?: number }
/** Échelle de la cascade des Septi : la chute d'eau des Mahina (`giantFalls.ts`), en plus petit */
export const SEPTI_FALLS = 0.62;
/** Hauteur de la falaise de la chute des Mahina (`CLIFF_H` de `giantFalls.ts`, qui ne s'importe pas d'ici) */
const FALLS_CLIFF = 3.3;
/** Le pied de la cascade des Septi : au bord du lac, dans l'eau, du côté de la colline (la falaise sort du lac) */
export function septiFalls(lk: SeptiLake): { x: number; z: number; gap: number } {
  // (la rive du côté de la chute est à 1,12 fois le rayon : le pied du voile tombe une demi-case dans l'eau, la falaise sort du lac)
  const d = lk.r * 1.12 - 1.5;
  return { x: lk.x + Math.cos(lk.a) * d, z: lk.z + Math.sin(lk.a) * d, gap: lk.a + Math.PI };
}
/** La sorte d'archipel : absente, les deux îles rivales ; `pirates`, l'île des pirates */
export type IsleKind = 'pirates';
/**
 * L'interrupteur de l'île des pirates : ouvert (12 déc. 2026, avec les Mahina), une partie mahina qui s'agrandit la reçoit.
 * Fermé, aucune partie ne la reçoit et une partie mahina agrandie garde les deux îles rivales
 */
export const PIRATE_ISLE = true;
/** Cases de terre d'une île rivale : la moitié de l'île principale */
export const RIVAL_LAND = 11900;
/** Surface de l'île des pirates, première version : 1,3 fois une île rivale (décision de l'auteur, 12 déc. 2026) */
export const PIRATE_LAND = RIVAL_LAND * 1.3;
/**
 * Surface de l'île des pirates amincie (`thin`) : 40 % de terre en moins (retour de l'auteur, 12 déc. 2026 : « trop grande »).
 * La bande extérieure s'en va tout autour, la crique garde sa place et sa taille
 */
export const PIRATE_RING_LAND = PIRATE_LAND * 0.6;
/** Surface de l'île des Septi, lagon non compris : 0,7 fois une île rivale (les deux îles tiennent la place de deux îles rivales) */
export const SEPTI_LAND = RIVAL_LAND * 0.7;
/**
 * Les îles de la carte pirate, troisième version (`size: 2`) : la terre de l'île des pirates (son anneau autour de la crique)
 * et celle de l'île des Septi réduites d'un quart (retour de l'auteur, 12 déc. 2026 : encore trop grandes)
 */
export const ISLES_V2 = 0.75;
/**
 * La version des îles de la carte pirate : 0, la première (grande île des pirates) ; 1, l'île des pirates amincie (`thin`) ;
 * 2, les deux îles réduites d'un quart (`size: 2`, une partie neuve)
 */
export type IsleSize = 0 | 1 | 2;
/** Cadre : coin et côté d'un carré de la carte (cases) */
export interface Frame { x: number; z: number; n: number }

/**
 * Toute petite île : rocher, îlot (1 à 6 cases), banc de sable allongé (`a` : son axe) ou atoll (anneau de récif et son
 * lagon). Plus nombreuses près des côtes des îles, quelques-unes au large ; jamais dans le cadre de l'île principale
 */
export interface TinyIsle extends Isle { kind: 'rock' | 'islet' | 'sandbar' | 'atoll'; a: number }

export interface ArchLayout {
  /** la sorte d'archipel (absente : les deux îles rivales) */
  kind?: IsleKind;
  /**
   * l'île des pirates amincie autour de sa crique (`PIRATE_RING_LAND`). Absent d'une partie pirate : la première version, plus
   * grande, celle du terrain de sa sauvegarde (`World.fromJSON`)
   */
  thin?: true;
  /** la troisième version des îles de la carte pirate (voir `IsleSize`) ; absente : celle que dit `thin` */
  size?: 2;
  /** cadre de l'île principale */
  main: Frame;
  rivals: RivalIsle[];
  small: Isle[];
  tiny: TinyIsle[];
}

/**
 * Place des îles pour une graine. Le tirage se fait dans un repère où l'île principale est à l'ouest et les îles rivales à
 * l'est, l'une au nord, l'autre au sud ; puis le tout est tourné ou retourné (huit orientations)
 */
const layouts = new Map<string, ArchLayout>();
export function archLayout(seed: number, n = ARCH_N, kind?: IsleKind, size: IsleSize = 2): ArchLayout {
  const key = `${seed}|${n}|${kind ?? ''}|${kind === 'pirates' ? size : ''}`;
  let lay = layouts.get(key);
  if (!lay) { lay = drawLayout(seed, n, kind, size); layouts.set(key, lay); }
  return lay;
}
/**
 * La version des îles d'une sauvegarde de la carte pirate : `size: 2`, la troisième ; `thin`, la deuxième ; sinon la première.
 * Son terrain enregistré est celui de cette version : les repères du repaire et du lagon doivent le suivre
 */
export const isleSize = (saved: { thin?: unknown; size?: unknown } | null | undefined): IsleSize => (saved?.size === 2 ? 2 : saved?.thin ? 1 : 0);

/** La sorte d'archipel lue dans une sauvegarde (toute autre valeur : les deux îles rivales) */
export const readIsleKind = (v: unknown): IsleKind | undefined => (v === 'pirates' ? 'pirates' : undefined);

function drawLayout(seed: number, n: number, kind?: IsleKind, size: IsleSize = 2): ArchLayout {
  const wide = size === 0, v2 = size === 2 ? ISLES_V2 : 1;
  const rnd = mulberry32(seed * 613 + 2027), R = (a: number, b: number) => lerp(a, b, rnd());
  const k = n / ARCH_N, m = MAIN_N;
  const ox = Math.round(R(0, 12) * k), oz = Math.round(R(80, 112) * k);
  const rival = (x: number, z: number, people: People, toward: number): RivalIsle => {
    const r = 66 * k, cx = x * k, cz = z * k;
    // le village : un replat vers le bras de mer qui sépare les deux îles, sur le premier lobe (au centre)
    const lobes: Isle[] = [{ x: cx, z: cz, r: r * R(0.62, 0.72) }];
    for (let i = 2 + Math.floor(rnd() * 3), a0 = rnd() * 6.28; i > 0; i--) {
      const a = a0 + i * R(1.2, 2.2), d = r * R(0.35, 0.6);
      lobes.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, r: r * R(0.32, 0.55) });
    }
    // (rayon 15 : la ville d'un peuple, temple ou mosquée au centre, palais sur un point haut, marché, remparts, port sur la côte
    // à 20 ou 25 cases)
    return { x: cx, z: cz, r, people, village: { x: cx, z: cz + toward * r * 0.42, r: 15 }, lobes };
  };
  const first: People = rnd() < 0.5 ? 'orient' : 'asie', second: People = first === 'orient' ? 'asie' : 'orient';
  let rivals = [rival(R(278, 290), R(90, 106), first, 1), rival(R(278, 290), R(278, 294), second, -1)];
  // petites îles : une à trois, parmi quelques places libres (au nord et au sud de l'île principale, au large des rivales)
  const spots: [number, number][] = [[100, 40], [100, 350], [345, 192], [226, 192]];
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  let small = spots.slice(0, 1 + Math.floor(rnd() * 3)).map(([x, z]) => ({ x: (x + R(-6, 6)) * k, z: (z + R(-6, 6)) * k, r: R(16, 22) * k }));
  const o = Math.floor(rnd() * 8);
  // l'île des pirates : à la place de l'île rivale du peuple oriental (au nord ou au sud selon la graine), tirée d'un
  // générateur à part (le cadre de l'île principale, les petites îles et l'orientation restent ceux de la graine) ; l'autre
  // place est celle de l'île des Septi ; les petites îles qui la toucheraient s'effacent
  if (kind === 'pirates') {
    const slot = rivals.find((q) => q.people === 'orient')!, other = rivals.find((q) => q.people === 'asie')!;
    const p = pirateIsle(seed, k, slot.z / k), sp = septiIsle(seed, k, other);
    rivals = [p, sp];
    small = small.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) > p.r * 1.3 + q.r * 1.3 && Math.hypot(q.x - sp.x, q.z - sp.z) > sp.r * 1.5 + q.r * 1.3);
  }
  // orientation : chaque point passe par le même miroir / échange d'axes que le plan du continent
  const turn = (x: number, z: number): [number, number] => {
    let a = o & 1 ? n - x : x, b = o & 2 ? n - z : z;
    if (o & 4) [a, b] = [b, a];
    return [a, b];
  };
  const isle = <T extends { x: number; z: number }>(q: T): T => { const [x, z] = turn(q.x, q.z); return { ...q, x, z }; };
  const cove = (c: Cove): Cove => ({ k: isle(c.k), mouth: isle(c.mouth), spurs: c.spurs.map(isle), port: isle(c.port), beach: isle(c.beach) });
  const [ax, az] = turn(ox, oz), [bx, bz] = turn(ox + m, oz + m);
  const out: ArchLayout = {
    ...(kind ? { kind } : {}),
    ...(kind === 'pirates' && size === 1 ? { thin: true as const } : {}),
    ...(kind === 'pirates' && size === 2 ? { size: 2 as const } : {}),
    main: { x: Math.min(ax, bx), z: Math.min(az, bz), n: m },
    rivals: rivals.map((q) => ({ ...isle(q), village: isle(q.village), lobes: q.lobes.map(isle), ...(q.cove ? { cove: cove(q.cove) } : {}), ...(q.lagoon ? { lagoon: q.lagoon } : {}) })),
    small: small.map(isle),
    tiny: [],
  };
  // surface des îles rivales : les lobes grandissent ou rétrécissent (autour du centre) jusqu'à environ RIVAL_LAND cases
  const { s, s2 } = noises(seed);
  for (const q of out.rivals)
    for (let pass = 0, target = q.cove ? PIRATE_LAND : q.lagoon ? SEPTI_LAND * v2 : RIVAL_LAND; pass < 3; pass++) {
      let land = 0;
      const R = Math.ceil(q.r * 2);
      for (let z = Math.max(0, Math.floor(q.z - R)); z < Math.min(n, q.z + R); z++)
        for (let x = Math.max(0, Math.floor(q.x - R)); x < Math.min(n, q.x + R); x++)
          // (l'île des pirates : sa terre seule, sans l'eau de la crique)
          if (lobeT(q.lobes, x + 0.5, z + 0.5, s, s2) < 1.02 && !(q.cove && Math.hypot(x + 0.5 - q.cove.k.x, z + 0.5 - q.cove.k.z) < q.cove.k.r)) land++;
      const f = Math.sqrt((target * k * k) / Math.max(1, land));
      if (Math.abs(f - 1) < 0.02) break;
      const sc = <T extends { x: number; z: number }>(l: T): T => ({ ...l, x: q.x + (l.x - q.x) * f, z: q.z + (l.z - q.z) * f });
      q.lobes = q.lobes.map((l) => ({ ...sc(l), r: l.r * f }));
      q.r *= f;
      // (l'île des pirates : sa crique, sa passe, ses éperons, son port et sa plage suivent, à l'échelle)
      if (q.cove) {
        const c = q.cove;
        q.cove = { k: { ...sc(c.k), r: c.k.r * f }, mouth: sc(c.mouth), spurs: c.spurs.map((e) => ({ ...sc(e), r: e.r * f })), port: sc(c.port), beach: sc(c.beach) };
        q.village = q.cove.port;
      } else if (q.lagoon) q.village = { ...sc(q.village), r: q.village.r };
    }
  // l'île des pirates amincie : la bande extérieure s'en va tout autour, les lobes se resserrent vers le centre de la crique,
  // qui garde sa place et sa taille, jusqu'à `PIRATE_RING_LAND` cases ; la passe, les éperons, la plage et le port se
  // reposent ensuite sur la nouvelle côte (`placeCove`)
  if (!wide) for (const q of out.rivals) if (q.cove) {
    const kc = q.cove.k;
    for (let pass = 0; pass < 4; pass++) {
      let land = 0;
      const R = Math.ceil(q.r * 2);
      for (let z = Math.max(0, Math.floor(q.z - R)); z < Math.min(n, q.z + R); z++)
        for (let x = Math.max(0, Math.floor(q.x - R)); x < Math.min(n, q.x + R); x++)
          if (lobeT(q.lobes, x + 0.5, z + 0.5, s, s2) < 1.02 && Math.hypot(x + 0.5 - kc.x, z + 0.5 - kc.z) >= kc.r) land++;
      // (la terre d'un anneau : à peu près proportionnelle au carré du rayon, moins la crique, qui reste)
      const cove = Math.PI * kc.r * kc.r, g = Math.sqrt((PIRATE_RING_LAND * k * k + cove) / Math.max(1, land + cove));
      if (Math.abs(g - 1) < 0.01) break;
      const sc = <T extends { x: number; z: number }>(l: T): T => ({ ...l, x: kc.x + (l.x - kc.x) * g, z: kc.z + (l.z - kc.z) * g });
      q.lobes = q.lobes.map((l) => ({ ...sc(l), r: l.r * g }));
      Object.assign(q, sc({ x: q.x, z: q.z }));
      q.r *= g;
      const c: Cove = q.cove;
      q.cove = { ...c, mouth: sc(c.mouth), spurs: c.spurs.map(sc), beach: sc(c.beach) };
    }
  }
  // la troisième version : l'île des pirates amincie, réduite tout entière d'un quart autour du centre de sa crique (la crique,
  // la passe, les éperons, le port et la plage aussi : la même île, plus petite, la plage extérieure garde sa place)
  if (size === 2) for (const q of out.rivals) if (q.cove) {
    const kc = q.cove.k, f = Math.sqrt(v2), c: Cove = q.cove;
    const sc = <T extends { x: number; z: number }>(l: T): T => ({ ...l, x: kc.x + (l.x - kc.x) * f, z: kc.z + (l.z - kc.z) * f });
    q.lobes = q.lobes.map((l) => ({ ...sc(l), r: l.r * f }));
    Object.assign(q, sc({ x: q.x, z: q.z }));
    q.r *= f;
    q.cove = { k: { ...kc, r: kc.r * f }, mouth: sc(c.mouth), spurs: c.spurs.map((e) => ({ ...sc(e), r: e.r * f })), port: { ...sc(c.port), r: c.port.r * f }, beach: { ...sc(c.beach), r: c.beach.r * f } };
    q.village = q.cove.port;
  }
  // (l'île des pirates, plus grande qu'une île rivale : ramenée à 8 cases au moins du bord de la carte, avec tous ses repères)
  for (const q of out.rivals) if (q.cove) {
    const ext = (f: (l: Isle) => number) => Math.min(...q.lobes.map(f));
    const dx = Math.max(0, 8 * k - ext((l) => l.x - l.r * 1.22)) - Math.max(0, 8 * k - ext((l) => n - l.x - l.r * 1.22));
    const dz = Math.max(0, 8 * k - ext((l) => l.z - l.r * 1.22)) - Math.max(0, 8 * k - ext((l) => n - l.z - l.r * 1.22));
    if (dx || dz) {
      const mv = <T extends { x: number; z: number }>(l: T): T => ({ ...l, x: l.x + dx, z: l.z + dz });
      const c = q.cove;
      Object.assign(q, mv({ x: q.x, z: q.z }));
      q.lobes = q.lobes.map(mv);
      q.cove = { k: mv(c.k), mouth: mv(c.mouth), spurs: c.spurs.map(mv), port: mv(c.port), beach: mv(c.beach) };
      q.village = q.cove.port;
    }
  }
  for (const q of out.rivals) if (q.cove) placeCove(q, k, s, s2);
  for (const q of out.rivals) if (q.lagoon) placeLagoon(q, seed, k, out.main, s, s2);
  out.tiny = drawTiny(seed, n, out, s, s2);
  return out;
}

/**
 * L'île des pirates, avant l'orientation (notre île à l'ouest) : ronde, quelques lobes pour casser le cercle ; la passe tournée
 * vers le milieu du bras de mer, face à notre île, à un tiers de radian près ; le port sur le bord de la crique, du côté de la plage extérieure, qui est sur un flanc
 * de l'île. Son générateur à elle : rien d'autre ne bouge sur la carte. `z0` : la place de l'île rivale qu'elle remplace
 * (au nord ou au sud), un peu ramenée vers le milieu, car elle est plus grande
 */
function pirateIsle(seed: number, k: number, z0: number): RivalIsle {
  const rnd = mulberry32(seed * 977 + 5), R = (a: number, b: number) => lerp(a, b, rnd());
  const r = 66 * k * Math.sqrt(1.3), cx = R(284, 290) * k, cz = Math.max(100, Math.min(284, z0 + R(-4, 4))) * k;
  const lobes: Isle[] = [{ x: cx, z: cz, r: r * 0.8 }];
  for (let i = 2 + Math.floor(rnd() * 2), a0 = rnd() * 6.28; i > 0; i--) {
    const a = a0 + i * R(1.6, 2.4), d = r * R(0.25, 0.4);
    lobes.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, r: r * R(0.4, 0.5) });
  }
  const at = (a: number, t: number, x = cx, z = cz) => ({ x: x + Math.cos(a) * t, z: z + Math.sin(a) * t });
  // (la passe regarde le milieu du bras de mer, face à la côte de notre île)
  const a = Math.atan2(192 * k - cz, 212 * k - cx) + R(-0.3, 0.3), side = rnd() < 0.5 ? -1 : 1, ab = a + side * R(1.7, 2.1);
  const kr = r * 0.22, kc = at(a, r * 0.1);
  const k0 = { ...kc, r: kr }, mouth = at(a, r * 1.08);
  // les éperons, de part et d'autre de la passe, à l'entrée
  const px = -Math.sin(a), pz = Math.cos(a), m0 = at(a, r * 0.86);
  const spurs = [-1, 1].map((sg) => ({ x: m0.x + px * sg * 7 * k, z: m0.z + pz * sg * 7 * k, r: R(4, 5.5) * k }));
  const port = { ...at(ab, kr + 2 * k, kc.x, kc.z), r: 8 * k };
  const beach = { ...at(ab, r * 0.86), r: ZONE_R + 2 };
  return { x: cx, z: cz, r, people: 'orient', village: port, lobes, cove: { k: k0, mouth, spurs, port, beach } };
}

/**
 * L'île des Septi, avant l'orientation : à la place de l'île rivale du peuple asiatique (`slot`, son centre et le côté de son
 * village), neuve, tirée d'un générateur à part. Basse et ronde, deux ou trois lobes doux ; le village vers le bras de mer
 * (face à l'île des pirates), comme celui d'une île rivale. Le lagon et ses repères se posent une fois la surface ajustée
 * (`placeLagoon`)
 */
function septiIsle(seed: number, k: number, slot: RivalIsle): RivalIsle {
  const rnd = mulberry32(seed * 619 + 37), R = (a: number, b: number) => lerp(a, b, rnd());
  const r = 66 * k * Math.sqrt(0.7), cx = slot.x + R(-3, 3) * k, cz = slot.z + R(-3, 3) * k;
  const lobes: Isle[] = [{ x: cx, z: cz, r: r * R(0.7, 0.78) }];
  for (let i = 1 + Math.floor(rnd() * 2), a0 = rnd() * 6.28; i > 0; i--) {
    const a = a0 + i * R(2, 2.6), d = r * R(0.3, 0.45);
    lobes.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, r: r * R(0.42, 0.55) });
  }
  // (le village : du côté du bras de mer, comme celui de l'île rivale qu'elle remplace)
  const toward = Math.sign(slot.village.z - slot.z) || 1;
  return { x: cx, z: cz, r, people: 'asie', village: { x: cx, z: cz + toward * r * 0.4, r: 15 }, lobes, lagoon: { reef: 0, passes: [], motu: [] } };
}

/** Fond du lagon des Septi et crête de leur récif : ceux de l'île de lagon des Mahina (`LAGOON_FLOOR`, `REEF_TOP` de
 * `lagoon.ts`, qui dépend du monde et ne s'importe pas d'ici) */
const LAGOON_FLOOR = -0.42, REEF_TOP = -0.06;

/**
 * Écart d'un point au bord d'une île faite de lobes, négatif sur la terre (même bruit que `lobeT`) : pas une vraie distance.
 * Sans `fine`, sans les petites anses du bruit : la côte lissée, que suit le récif des Septi
 */
function lobeGap(lobes: Isle[], x: number, z: number, s: Simplex, s2: Simplex, fine = true) {
  const warp = 0.9 + 0.24 * s2.fbm(x * 0.018 + 7, z * 0.018 - 3, 3) + (fine ? 0.07 * s.fbm(x * 0.07 + 13, z * 0.07 + 5, 2) : 0);
  let d = Infinity;
  for (const l of lobes) d = Math.min(d, Math.hypot(x - l.x, z - l.z) - l.r * warp);
  return d;
}
/** Les distances à la côte lissée de chaque île des Septi, par case, en cache (`lobeD`) */
const coastGrids = new WeakMap<Lagoon, { x0: number; z0: number; n: number; d: Float32Array }>();
/**
 * Distance (cases) d'un point à la côte lissée (`lobeGap` sans les petites anses) de l'île des Septi, 0 sur la terre : une
 * carte des distances (chanfrein 1 / √2), tirée une fois par île, lue entre ses cases. Le lagon et le récif la suivent, d'une
 * même largeur tout autour
 */
function lobeD(q: RivalIsle, x: number, z: number, s: Simplex, s2: Simplex) {
  let g = coastGrids.get(q.lagoon!);
  if (!g) {
    const R = Math.ceil(q.r * 1.8 + 30), x0 = Math.floor(q.x) - R, z0 = Math.floor(q.z) - R, n = 2 * R + 1, d = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = lobeGap(q.lobes, x0 + i, z0 + j, s, s2, false) < 0 ? 0 : 1e6;
    const D = Math.SQRT2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i;
      let v = d[k];
      if (i > 0) v = Math.min(v, d[k - 1] + 1);
      if (j > 0) { v = Math.min(v, d[k - n] + 1); if (i > 0) v = Math.min(v, d[k - n - 1] + D); if (i < n - 1) v = Math.min(v, d[k - n + 1] + D); }
      d[k] = v;
    }
    for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) {
      const k = j * n + i;
      let v = d[k];
      if (i < n - 1) v = Math.min(v, d[k + 1] + 1);
      if (j < n - 1) { v = Math.min(v, d[k + n] + 1); if (i < n - 1) v = Math.min(v, d[k + n + 1] + D); if (i > 0) v = Math.min(v, d[k + n - 1] + D); }
      d[k] = v;
    }
    g = { x0, z0, n, d };
    coastGrids.set(q.lagoon!, g);
  }
  const u = x - g.x0, v = z - g.z0;
  if (u < 0 || v < 0 || u > g.n - 2 || v > g.n - 2) return 1e3;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * g.n + i;
  return lerp(lerp(g.d[k], g.d[k + 1], fu), lerp(g.d[k + g.n], g.d[k + g.n + 1], fu), fv);
}

/**
 * Le lagon de l'île des Septi, une fois sa surface ajustée et l'archipel tourné : la distance du récif, trois passes (la
 * première face à la concession, la deuxième face au village, la troisième au hasard, loin des deux autres) et cinq à huit
 * motu sur la crête du récif, à l'écart des passes
 */
function placeLagoon(q: RivalIsle, seed: number, k: number, main: Frame, s: Simplex, s2: Simplex) {
  const rnd = mulberry32(seed * 619 + 91), R = (a: number, b: number) => lerp(a, b, rnd());
  const reef = R(11, 14) * k, z = zoneSite(seed, q, main);
  const cap = (x: number, zz: number) => Math.atan2(zz - q.z, x - q.x);
  const passes = [{ a: cap(z.x, z.z), w: 5 * k }, { a: cap(q.village.x, q.village.z), w: 3.5 * k }];
  for (let i = 0; i < 20; i++) {
    const a = R(-Math.PI, Math.PI);
    if (passes.every((p) => Math.abs(wrapAngle(a - p.a)) > 1.2)) { passes.push({ a, w: 3 * k }); break; }
  }
  // la crête du récif dans la direction a : la côte, puis le lagon
  const crest = (a: number) => {
    const c = Math.cos(a), sn = Math.sin(a);
    let t = 0;
    while (t < q.r * 2 && lobeGap(q.lobes, q.x + c * t, q.z + sn * t, s, s2) < 0) t += 0.5;
    for (let u = t; u < t + reef * 3; u += 0.25) if (lobeD(q, q.x + c * u, q.z + sn * u, s, s2) >= reef) return u;
    return t + reef;
  };
  const motu: Lagoon['motu'] = [], want = 5 + Math.floor(rnd() * 4);
  for (let i = 0; i < 60 && motu.length < want; i++) {
    const a = R(-Math.PI, Math.PI), t = crest(a), x = q.x + Math.cos(a) * t, zz = q.z + Math.sin(a) * t;
    // (loin des passes : à 9 cases au moins de leur bord, le long du récif)
    if (passes.some((p) => Math.abs(wrapAngle(a - p.a)) * t < p.w + 9 * k)) continue;
    if (motu.some((m) => Math.hypot(m.x - x, m.z - zz) < 20 * k)) continue;
    motu.push({ x, z: zz, r: R(3.2, 5) * k, a: a + Math.PI / 2 });
  }
  // le lac : sur le flanc de la colline, du côté le plus loin du village et de la concession, sa cascade vers le haut
  let lake: SeptiLake | undefined, best = -Infinity;
  const r0 = R(4.2, 5.2) * k, a0 = rnd() * Math.PI * 2;
  for (let i = 0; i < 36; i++) {
    const b = a0 + (i / 36) * Math.PI * 2;
    for (const f of [0.22, 0.28]) {
      const x = q.x + Math.cos(b) * q.r * f, zz = q.z + Math.sin(b) * q.r * f;
      if (lobeGap(q.lobes, x, zz, s, s2) > -10 * k) continue;
      const dv = Math.hypot(x - q.village.x, zz - q.village.z) - q.village.r - r0, dz = Math.hypot(x - z.x, zz - z.z) - z.r - r0;
      if (dv < 14 * k || dz < 14 * k) continue;
      const sc = Math.min(dv, dz) + rnd() * 4;
      if (sc > best) { best = sc; lake = { x, z: zz, r: r0, a: Math.atan2(q.z - zz, q.x - x) }; }
    }
  }
  const grid = coastGrids.get(q.lagoon!);
  q.lagoon = { reef, passes, motu, ...(lake ? { lake } : {}) };
  if (grid) coastGrids.set(q.lagoon, grid);
}

/** La terre de l'île des Septi, sans la plage ni le lac : basse, une colline boisée au centre, loin du village */
function septiLand(q: RivalIsle, x: number, z: number, s: Simplex, s2: Simplex) {
  const t = lobeT(q.lobes, x, z, s, s2), inner = Math.max(0, 1 - t);
  const land = 0.55 + Math.pow(inner, 0.7) * (0.7 + 0.35 * s.fbm(x * 0.05 + 31, z * 0.05, 3));
  const far = smoothstep(q.village.r + 4, q.village.r + 14, Math.hypot(x - q.village.x, z - q.village.z));
  return land + smoothstep(0.42, 0.05, Math.hypot(x - q.x, z - q.z) / q.r) * (1.5 + 0.7 * s2.fbm(x * 0.04 - 9, z * 0.04 + 17, 2)) * far;
}

/**
 * Le lac des Septi dans le relief (`land`, la terre au sommet x, z) : un creux aux rives irrégulières, son eau au niveau du
 * sol en son centre ; une rive qui la retient, plus basse du côté opposé à la chute (le déversoir, d'où part le ruisseau) ;
 * derrière la cascade, la colline remonte jusqu'en haut de sa falaise
 */
function septiLake(q: RivalIsle, lk: SeptiLake, x: number, z: number, land: number, s: Simplex, s2: Simplex) {
  const dx = x - lk.x, dz = z - lk.z, d = Math.hypot(dx, dz);
  // (la colline de la chute déborde le creux : jusqu'à 10 cases de la chute)
  if (d > lk.r * 2.2 + 12) return land;
  const y0 = lk.y ?? (lk.y = septiLand(q, lk.x, lk.z, s, s2)), level = y0 - 0.05;
  const ang = Math.atan2(dz, dx), toFalls = Math.cos(ang - lk.a);
  // (des rives irrégulières, sauf du côté de la chute, où la rive est à sa place)
  const rr = lk.r * (1 + 0.12 * toFalls + 0.22 * s2.noise2(Math.cos(ang) * 1.3 + lk.x * 0.07, Math.sin(ang) * 1.3 + lk.z * 0.07) * (1 - smoothstep(0.55, 0.95, toFalls)));
  let h: number;
  // (une rive en pente douce, l'eau claire au bord, puis le creux, sombre au milieu)
  // (le fond reste au-dessus de la mer : sinon le lac compterait comme de l'eau quand l'île est mise à sa taille, et tout
  // bougerait, jusqu'au port)
  if (d < rr) h = Math.max(level - 0.1 - 1.45 * (1 - (d / rr) ** 2) ** 1.6, Math.min(level - 0.6, 0.25));
  else {
    const out = smoothstep(0.8, 0.97, -toFalls), bank = level + 0.14 - out * 0.24;
    h = lerp(Math.max(land, bank), land, smoothstep(rr + 0.5, rr + 4, d));
  }
  // la colline derrière la falaise de la chute
  const f = septiFalls(lk), fx = x - f.x, fz = z - f.z, ca = Math.cos(lk.a), sa = Math.sin(lk.a);
  const along = fx * ca + fz * sa, across = -fx * sa + fz * ca, sc = SEPTI_FALLS;
  // (large sur les côtés : ses flancs restent des pentes douces, couvertes d'herbe, pas de roche à nu)
  // (droite derrière la falaise, qui la cache ; en pente douce sur les côtés, hors de l'arc des orgues)
  const a0 = 2.3 * sc + 0.5 * Math.abs(across), a1 = a0 + 1.2 * sc + 2.8 * smoothstep(0.9, 2.6, Math.abs(across));
  const wgt = smoothstep(a0, a1, along) * (1 - smoothstep(2.4, 8.5, Math.hypot(along - 3.8 * sc, across * 0.55)));
  if (wgt > 0) h = Math.max(h, lerp(h, level + FALLS_CLIFF * sc * 0.92, wgt));
  return h;
}

/**
 * Relief de l'île des Septi au sommet (x, z) : une terre basse (moins de 1,5), une colline boisée au centre, loin du
 * village ; une plage, puis le lagon (`LAGOON_FLOOR`, navigable) jusqu'à la crête du récif (`REEF_TOP`, l'écume y casse),
 * ouverte aux passes, puis le tombant ; les motu sur le récif
 */
function septiHeight(q: RivalIsle, x: number, z: number, s: Simplex, s2: Simplex) {
  const L = q.lagoon!, gap = lobeGap(q.lobes, x, z, s, s2);
  let land = septiLand(q, x, z, s, s2);
  if (L.lake) land = septiLake(q, L.lake, x, z, land, s, s2);
  // la plage, en pente douce jusqu'à l'eau
  if (gap < 0) return lerp(land, 0.14, smoothstep(-3, 0, gap));
  const dc = lobeD(q, x, z, s, s2);
  const reef = L.reef + 1.2 * s.fbm(x * 0.03 + 3, z * 0.03, 2), floor = LAGOON_FLOOR + 0.03 * s2.noise2(x * 0.15, z * 0.15);
  let h = lerp(0.14, floor, smoothstep(0, 2.5, gap));
  h = lerp(h, -1.3, smoothstep(reef + 1.2, reef + 5, dc));
  // les passes : la crête du récif s'ouvre, le fond du lagon rejoint le large
  const a = Math.atan2(z - q.z, x - q.x), rr = Math.hypot(x - q.x, z - q.z);
  let open = 0;
  for (const p of L.passes) open = Math.max(open, smoothstep(p.w + 1.5, p.w, Math.abs(wrapAngle(a - p.a)) * rr));
  if (open > 0 && dc > reef - 1) h = Math.min(h, lerp(h, floor - 0.06, open));
  const crest = (1 - smoothstep(0.6, 2.2, Math.abs(dc - reef))) * (1 - open);
  if (h < REEF_TOP) h = lerp(h, REEF_TOP + 0.03 * s2.noise2(x * 0.4 + 30, z * 0.4), crest);
  // les motu : des îlots de sable allongés le long du récif
  for (const m of L.motu) {
    const dx = x - m.x, dz = z - m.z;
    if (Math.abs(dx) > m.r * 3 || Math.abs(dz) > m.r * 3) continue;
    const al = (dx * Math.cos(m.a) + dz * Math.sin(m.a)) / m.r, ac = (dz * Math.cos(m.a) - dx * Math.sin(m.a)) / (m.r * 0.45);
    const r2 = al * al + ac * ac, top = 0.4 + 0.08 * Math.min(1, m.r / 4.5);
    const p = r2 < 1 ? 0.06 + (top - 0.06) * Math.sqrt(1 - r2) : lerp(0.06, REEF_TOP, smoothstep(1, 2.2, r2));
    if (r2 < 2.2) h = Math.max(h, p);
  }
  return h;
}

/**
 * Les repères de l'île des pirates posés sur sa vraie côte (celle des lobes déformés par le bruit, une fois la surface
 * ajustée) : la passe sort de la crique et finit au large, les éperons tiennent sur la côte de part et d'autre, la plage
 * extérieure touche la mer, le port est au bord de la crique, du côté de la plage
 */
function placeCove(q: RivalIsle, k: number, s: Simplex, s2: Simplex) {
  const c = q.cove!, kc = c.k;
  const coast = (ux: number, uz: number) => { for (let t = kc.r; t < q.r * 2; t += 0.5) if (lobeT(q.lobes, kc.x + ux * t, kc.z + uz * t, s, s2) >= 1) return t; return q.r * 2; };
  const dir = (p: { x: number; z: number }) => { const d = Math.hypot(p.x - kc.x, p.z - kc.z) || 1; return [(p.x - kc.x) / d, (p.z - kc.z) / d]; };
  const [ax, az] = dir(c.mouth), ta = coast(ax, az);
  const mouth = { x: kc.x + ax * (ta + 8 * k), z: kc.z + az * (ta + 8 * k) };
  const spurs = c.spurs.map((e, i) => {
    const sg = i ? 1 : -1, o = 7.5 * k, t = coast(ax - az * sg * 0.12, az + ax * sg * 0.12);
    return { x: kc.x + ax * (t - 1.5 * k) - az * sg * o, z: kc.z + az * (t - 1.5 * k) + ax * sg * o, r: e.r };
  });
  const [bx, bz] = dir(c.beach), tb = coast(bx, bz);
  const beach = { x: kc.x + bx * (tb - c.beach.r * 0.75), z: kc.z + bz * (tb - c.beach.r * 0.75), r: c.beach.r };
  const port = { x: kc.x + bx * (kc.r + 2 * k), z: kc.z + bz * (kc.r + 2 * k), r: c.port.r };
  q.cove = { k: kc, mouth, spurs, port, beach };
  q.village = port;
}

/** Distance du point (x, z) au segment a-b, et où il tombe le long du segment (0 en a, 1 en b) */
function toSegment(x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }): [number, number] {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
  const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
  return [Math.hypot(x - a.x - dx * u, z - a.z - dz * u), u];
}

/**
 * Hauteur du plateau de l'île des pirates : sa forêt (sous 3,8, le sol reste vert : au-dessus, il prend la couleur de la
 * montagne) ; ses bords, des falaises de roche grise
 */
export const PIRATE_TOP = 2.9;
/** Fond de la crique et de la passe : une eau profonde, que les navires prennent */
export const COVE_H = -1.2;

/**
 * Relief de l'île des pirates au sommet (x, z) : un plateau haut aux bords en falaises (vers la mer comme vers la crique),
 * la crique et sa passe creusées dedans, les deux éperons, le replat du port et la gorge qui descend du port à la plage
 * extérieure (la plage elle-même est posée avec les zones, `addZones`)
 */
function pirateHeight(q: RivalIsle, x: number, z: number, s: Simplex, s2: Simplex) {
  const c = q.cove!, t = lobeT(q.lobes, x, z, s, s2), inner = Math.max(0, 1 - t);
  // le plateau, bosselé, qui monte encore vers le centre ; il tombe en falaise sur la mer (quelques cases)
  let h = 0.6 + smoothstep(0, 0.04, inner) * (PIRATE_TOP - 0.6 + 0.6 * s.fbm(x * 0.05 + 31, z * 0.05, 3)) + smoothstep(0.25, 0.7, inner) * 0.6;
  h = lerp(h, -1.3, smoothstep(0.985, 1.04, t));
  // les éperons : deux pitons de roche, plus hauts que le plateau, qui s'avancent dans la mer
  for (const e of c.spurs) {
    const d = Math.hypot(x - e.x, z - e.z) / (e.r * (1 + 0.15 * s2.noise2(x * 0.3, z * 0.3)));
    if (d < 1.4) h = Math.max(h, lerp(-1.3, PIRATE_TOP + 2 + 0.5 * s.noise2(x * 0.4 + 5, z * 0.4), smoothstep(1.4, 0.55, d)));
  }
  // la crique : un bassin rond déformé, bordé de falaises
  const dk = Math.hypot(x - c.k.x, z - c.k.z) / (c.k.r * (1 + 0.14 * s2.fbm(x * 0.06 + 11, z * 0.06 - 4, 2)));
  if (dk < 1.25) h = lerp(h, COVE_H, smoothstep(1.12, 0.97, dk));
  // la passe : un chenal de la crique à la mer, de 5 à 6 cases de large, entre deux murs de roche
  const [dp] = toSegment(x, z, c.k, c.mouth), w = 2.6 + 0.4 * s.noise2(x * 0.15 + 3, z * 0.15);
  if (dp < w + 2) h = lerp(h, COVE_H, smoothstep(w + 1.6, w, dp));
  // le replat du port, au bord de l'eau (ses quais à 1,3, comme le village d'une île rivale)
  const dpo = Math.hypot(x - c.port.x, z - c.port.z);
  if (dpo < c.port.r + 3) h = lerp(h, 1.3, smoothstep(c.port.r + 2.5, c.port.r - 1, dpo));
  // la gorge : une entaille étroite dans la falaise (son fond, quatre cases), du port (1,3) à la plage extérieure (1,1)
  const [dg, ug] = toSegment(x, z, c.port, c.beach), floor = lerp(1.3, 1.1, ug);
  if (dg < 3.5 && h > floor) h = lerp(h, floor, smoothstep(3.3, 1.8, dg));
  return h;
}

/**
 * Le sommet (x, z) touche-t-il un repère de l'île des pirates qu'aucun étang de montagne ne doit creuser : le port, la gorge,
 * la plage extérieure, la passe et ses éperons (à quelques cases près)
 */
export function nearCove(lay: ArchLayout | null, x: number, z: number) {
  for (const q of lay?.rivals ?? []) {
    const c = q.cove;
    if (!c) continue;
    if (Math.hypot(x - c.port.x, z - c.port.z) < c.port.r + 8 || Math.hypot(x - c.beach.x, z - c.beach.z) < c.beach.r + 8) return true;
    if (toSegment(x, z, c.port, c.beach)[0] < 8 || toSegment(x, z, c.k, c.mouth)[0] < 10) return true;
  }
  return false;
}

/** Le point (x, z) est-il près du lac des Septi ? Leur colline garde ses pentes douces : pas d'autre étang creusé à côté */
export function nearSeptiLake(lay: ArchLayout | null, x: number, z: number) {
  for (const q of lay?.rivals ?? []) {
    const lk = q.lagoon?.lake;
    if (lk && Math.hypot(x - lk.x, z - lk.z) < lk.r * 3 + 8) return true;
  }
  return false;
}

/**
 * La crique et la passe de l'île des pirates gardent leur eau profonde, une fois les biomes, les forêts et le décor posés (un
 * marais ou un étang de bord de mer les comblerait à moitié) : chaque sommet reprend au plus la hauteur de son relief. Le
 * lagon des Septi aussi : au-delà de la plage, chaque sommet reprend son relief (le lagon, le récif, les passes, les motu),
 * sauf sur la presqu'île de la concession (`zoneSite`, posée par `addZones`)
 */
export function deepenCove(hts: Float32Array, n: number, seed: number, lay: ArchLayout) {
  const { s, s2 } = noises(seed), S = n + 1;
  for (const q of lay.rivals) {
    if (q.lagoon) {
      const zs = zoneSite(seed, q, lay.main), R = Math.ceil(q.r * 1.6 + q.lagoon.reef);
      for (let z = Math.max(0, Math.floor(q.z - R)); z <= Math.min(n, Math.ceil(q.z + R)); z++)
        for (let x = Math.max(0, Math.floor(q.x - R)); x <= Math.min(n, Math.ceil(q.x + R)); x++) {
          if (lobeGap(q.lobes, x, z, s, s2) < 1 || Math.hypot(x - zs.x, z - zs.z) < zs.r + 5) continue;
          const h = septiHeight(q, x, z, s, s2);
          // (le tombant vers le large garde la mer d'alentour)
          if (h >= -0.5) hts[z * S + x] = h;
        }
    }
    if (!q.cove) continue;
    const c = q.cove, R = Math.ceil(Math.hypot(c.mouth.x - c.k.x, c.mouth.z - c.k.z) + 4);
    for (let z = Math.max(0, Math.floor(c.k.z - R)); z <= Math.min(n, Math.ceil(c.k.z + R)); z++)
      for (let x = Math.max(0, Math.floor(c.k.x - R)); x <= Math.min(n, Math.ceil(c.k.x + R)); x++) {
        const h = pirateHeight(q, x, z, s, s2);
        if (h < -0.5 && hts[z * S + x] > -1) hts[z * S + x] = Math.max(h, -1);
      }
  }
}

/**
 * Toutes petites îles : des points tirés au hasard, gardés surtout près des côtes (entre 1,15 et 1,8 fois le bord d'une île),
 * rarement au large, à l'écart les uns des autres, hors du cadre de l'île principale et loin du bord de la carte
 */
function drawTiny(seed: number, n: number, lay: ArchLayout, s: Simplex, s2: Simplex): TinyIsle[] {
  const rnd = mulberry32(seed * 733 + 41), R = (a: number, b: number) => lerp(a, b, rnd()), out: TinyIsle[] = [], f = lay.main, k = n / ARCH_N;
  const shore = (x: number, z: number) => {
    let t = Infinity;
    for (const q of lay.rivals) if (Math.hypot(x - q.x, z - q.z) < q.r * 2.4) t = Math.min(t, lobeT(q.lobes, x, z, s, s2));
    for (const q of lay.small) t = Math.min(t, Math.hypot(x - q.x, z - q.z) / q.r);
    return t;
  };
  for (let i = 0; i < 2500 && out.length < 70 * k * k; i++) {
    const x = R(10, n - 10), z = R(10, n - 10);
    if (x > f.x - 8 && z > f.z - 8 && x < f.x + f.n + 8 && z < f.z + f.n + 8) continue;
    // (pas devant la passe de l'île des pirates : son entrée reste libre)
    if (lay.rivals.some((q) => q.cove && Math.hypot(x - q.cove.mouth.x, z - q.cove.mouth.z) < 22 * k)) continue;
    // (ni dans le lagon des Septi, ni sur leur récif)
    if (lay.rivals.some((q) => q.lagoon && lobeD(q, x, z, s, s2) < q.lagoon.reef + 8 * k)) continue;
    const t = shore(x, z);
    if (t < 1.15 || rnd() > (t < 1.8 ? 0.5 : 0.035)) continue;
    const roll = rnd();
    const kind: TinyIsle['kind'] = t > 1.8 && roll < 0.22 ? 'atoll' : roll < 0.3 ? 'sandbar' : roll < 0.55 ? 'rock' : 'islet';
    const r = kind === 'atoll' ? R(4, 7) : kind === 'sandbar' ? R(3, 5) : kind === 'rock' ? R(0.6, 1.1) : R(1, 2.6);
    if (out.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 4)) continue;
    out.push({ x, z, r, kind, a: R(0, Math.PI) });
  }
  return out;
}

/** Relief d'une toute petite île au sommet (x, z) : -Infinity loin d'elle */
export function tinyHeight(q: TinyIsle, x: number, z: number, s: Simplex) {
  const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
  if (d > q.r * 2 + 3) return -Infinity;
  const j = 1 + 0.25 * s.noise2(x * 0.5 + q.x, z * 0.5 + q.z);
  switch (q.kind) {
    case 'rock': return lerp(1 + q.r * 0.5, -1, smoothstep(q.r * 0.6, q.r * 1.8, d / j));
    case 'islet': return lerp(0.45 + q.r * 0.3, -1, smoothstep(q.r * 0.5, q.r * 1.6, d / j));
    case 'sandbar': {
      // banc de sable : une longue bande basse, à peine sortie de l'eau, selon son axe
      const c = Math.cos(q.a), sn = Math.sin(q.a), al = (dx * c + dz * sn) / q.r, ac = (dz * c - dx * sn) / 1.1;
      return lerp(0.2, -1, smoothstep(0.7, 1.6, Math.hypot(al, ac) / j));
    }
    default: {
      // atoll : un anneau de récif à fleur d'eau, un lagon peu profond au milieu, la mer autour
      const ring = Math.abs(d / j - q.r);
      if (d / j < q.r) return Math.max(-0.6, lerp(0.25, -0.6, smoothstep(0.4, 1.8, ring)));
      return lerp(0.25, -1, smoothstep(0.4, 2.2, ring));
    }
  }
}

/** Bruits des îles d'une graine */
const noises = (seed: number) => ({ s: new Simplex(seed * 5 + 77), s2: new Simplex(seed * 11 + 91) });

/**
 * Distance rapportée au bord d'une île faite de lobes (1 sur la côte) : la plus petite parmi ses lobes, chacun au rayon
 * déformé par un bruit (grandes avancées et baies, petites anses)
 */
export function lobeT(lobes: Isle[], x: number, z: number, s: Simplex, s2: Simplex) {
  const warp = 0.9 + 0.24 * s2.fbm(x * 0.018 + 7, z * 0.018 - 3, 3) + 0.07 * s.fbm(x * 0.07 + 13, z * 0.07 + 5, 2);
  let t = Infinity;
  for (const l of lobes) t = Math.min(t, Math.hypot(x - l.x, z - l.z) / (l.r * warp));
  return t;
}

/**
 * Relief d'une île de l'archipel au sommet (x, z) : un plateau vallonné aux côtes découpées. Le peuple oriental a une longue
 * arête rocheuse et aride au cœur de son île ; le peuple asiatique, des pitons escarpés (loin de son village)
 */
export function isleHeight(lobes: Isle[], x: number, z: number, s: Simplex, s2: Simplex, hills: number, q?: RivalIsle) {
  if (q?.cove) return pirateHeight(q, x, z, s, s2);
  if (q?.lagoon) return septiHeight(q, x, z, s, s2);
  const t = lobeT(lobes, x, z, s, s2), inner = Math.max(0, 1 - t);
  let land = 0.7 + Math.pow(inner, 0.6) * (0.8 + hills * (0.5 + 0.5 * s.fbm(x * 0.045 + 31, z * 0.045, 3)));
  if (q) {
    const far = smoothstep(q.village.r + 6, q.village.r + 16, Math.hypot(x - q.village.x, z - q.village.z));
    if (q.people === 'orient') {
      // arête : crête du bruit, étirée, dans l'intérieur des terres
      const ridge = 1 - Math.abs(s2.fbm(x * 0.022 + 55, z * 0.011 - 21, 3));
      land += smoothstep(0.75, 0.95, ridge) * smoothstep(0.15, 0.5, inner) * 2.6 * far;
    } else {
      // pitons : sommets étroits et raides, semés par plaques
      const spot = s.fbm(x * 0.03 - 70, z * 0.03 + 12, 2), peak = Math.pow(smoothstep(0.3, 0.75, s2.noise2(x * 0.11 + 9, z * 0.11 - 40)), 1.6);
      land += peak * smoothstep(-0.1, 0.2, spot) * smoothstep(0.12, 0.4, inner) * 4.5 * far;
    }
  }
  return lerp(land, -1.3, smoothstep(0.92, 1.12, t));
}

/**
 * Jusqu'où va une petite île pour le joueur, en distance rapportée à son bord (`lobeT`) : sa terre (la côte est vers 1 à
 * 1,1) et l'eau qui la borde, assez pour les quais d'un port (3 cases environ)
 */
export const SMALL_REACH = 1.3;
const smallMasks = new WeakMap<ArchLayout, Int8Array>();
/**
 * Les cases de chaque petite île (son numéro dans `small`, -1 ailleurs), sa terre et l'eau qui la borde, pour la carte de
 * côté `n`. Le joueur y bâtit (voir `sim/allyLand.ts`). Une case d'une île rivale n'en est jamais. En cache par plan
 */
export function smallIsleCells(lay: ArchLayout, seed: number, n: number): Int8Array {
  let m = smallMasks.get(lay);
  if (m && m.length === n * n) return m;
  m = new Int8Array(n * n).fill(-1);
  const { s, s2 } = noises(seed);
  lay.small.forEach((q, i) => {
    const R = Math.ceil(q.r * SMALL_REACH * 1.25);
    for (let z = Math.max(0, Math.floor(q.z - R)); z < Math.min(n, Math.ceil(q.z + R)); z++)
      for (let x = Math.max(0, Math.floor(q.x - R)); x < Math.min(n, Math.ceil(q.x + R)); x++) {
        const cx = x + 0.5, cz = z + 0.5;
        if (lobeT([q], cx, cz, s, s2) > SMALL_REACH) continue;
        if (lay.rivals.some((r) => r.lobes.some((l) => Math.hypot(cx - l.x, cz - l.z) <= l.r + 3))) continue;
        if (m![z * n + x] < 0) m![z * n + x] = i;
      }
  });
  smallMasks.set(lay, m);
  return m;
}

/** Les îles rivales et les petites îles, posées sur le relief (le plus haut l'emporte) */
export function addIsles(hts: Float32Array, n: number, seed: number, lay: ArchLayout) {
  const { s, s2 } = noises(seed), S = n + 1;
  const all: [Isle, Isle[], number, RivalIsle?][] = [
    ...lay.rivals.map((q): [Isle, Isle[], number, RivalIsle] => [q, q.lobes, 2, q]),
    ...lay.small.map((q): [Isle, Isle[], number] => [q, [q], 1.4]),
  ];
  for (const [q, lobes, hills, rv] of all) {
    const R = Math.ceil(q.r * 2);
    for (let z = Math.max(0, Math.floor(q.z - R)); z <= Math.min(n, Math.ceil(q.z + R)); z++)
      for (let x = Math.max(0, Math.floor(q.x - R)); x <= Math.min(n, Math.ceil(q.x + R)); x++) {
        const h = isleHeight(lobes, x, z, s, s2, hills, rv);
        if (h > hts[z * S + x]) hts[z * S + x] = h;
      }
  }
  for (const q of lay.tiny) {
    const R = Math.ceil(q.r * 2 + 3);
    for (let z = Math.max(0, Math.floor(q.z - R)); z <= Math.min(n, Math.ceil(q.z + R)); z++)
      for (let x = Math.max(0, Math.floor(q.x - R)); x <= Math.min(n, Math.ceil(q.x + R)); x++) {
        const h = tinyHeight(q, x, z, s);
        if (h > hts[z * S + x]) hts[z * S + x] = h;
      }
  }
}

/**
 * Climat de fond (température, humidité) d'une case hors du cadre de l'île principale : l'île du peuple oriental est
 * chaude et sèche (sable, palmiers), celle du peuple asiatique tempérée et humide (bambous, rizières, un peu de tropiques au
 * sud), les petites îles tropicales (récifs de corail autour) ; le large tempéré
 */
export function isleClimate(lay: ArchLayout, wx: number, wz: number, st: Simplex, sm: Simplex, seed: number): [number, number] {
  const x = wx + 0.5, z = wz + 0.5, { s, s2 } = noises(seed);
  // le large : tempéré et peu humide (sous les seuils des tropiques, 0,3, et du marais, 0,32 avec le bonus du bord de l'eau) ;
  // sinon l'eau y prendrait par plaques la teinte du marais, et des récifs de corail y pousseraient
  let t = 0.02 + st.fbm(x * 0.03, z * 0.03, 3) * 0.2, m = -0.2 + sm.fbm(x * 0.04 + 50, z * 0.04, 3) * 0.2;
  for (const q of lay.rivals) {
    // (jusqu'à la côte et un peu au-delà : plus loin, l'eau garderait la teinte du marais de l'île humide)
    if (Math.hypot(x - q.x, z - q.z) > q.r * 2) continue;
    // (le climat des Septi va jusqu'au récif : sa plage et ses motu ne sont pas tempérés)
    const w = q.lagoon ? smoothstep(2.3, 1.7, lobeT(q.lobes, x, z, s, s2)) : smoothstep(1.2, 0.95, lobeT(q.lobes, x, z, s, s2));
    if (w <= 0) continue;
    // (l'île des pirates : tempérée et assez humide pour une forêt dense sur le plateau, sans bambous ni palmiers ; la crique
    // et la passe gardent leur eau profonde après coup, `deepenCove`)
    // (l'île des Septi : tropicale, comme les petites îles, palmiers et récifs de corail ; assez chaude pour le rester sur ses
    // hauteurs, autour du lac et sur l'arête de la concession : ni sapins, ni bouleaux, ni neige)
    const [qt, qm, am] = q.cove ? [0.06, 0.2, 0.12] : q.lagoon ? [0.85, 0.3, 0.2] : q.people === 'orient' ? [0.5, -0.12, 0.35] : [0.12, 0.38, 0.35];
    t = lerp(t, qt + st.fbm(x * 0.03, z * 0.03, 3) * 0.25, w);
    m = lerp(m, qm + sm.fbm(x * 0.04 + 50, z * 0.04, 3) * am, w);
    // (chez les Septi, ni désert là où il fait chaud, ni marais dans la frange plus fraîche de leur climat, sur l'eau : ses
    // mares creuseraient l'île près du port)
    if (q.lagoon) m = t > 0.3 ? Math.max(m, 0.12) : Math.min(m, 0);
  }
  for (const q of lay.tiny) {
    if (q.kind !== 'atoll') continue;
    const w = smoothstep(q.r + 5, q.r + 2, Math.hypot(x - q.x, z - q.z));
    if (w > 0) { t = lerp(t, 0.45, w); m = lerp(m, 0.3, w); }
  }
  for (const q of lay.small) {
    const w = smoothstep(1.4, 1.0, Math.hypot(x - q.x, z - q.z) / q.r);
    // (sans refroidir une île plus chaude qu'elles, celle des Septi, quand elles la touchent)
    if (w > 0) { t = Math.max(t, lerp(t, 0.42, w)); m = lerp(m, 0.3, w); }
  }
  return [t, m];
}

/**
 * Le village de chaque peuple : un replat à 1,3, tout plat au cœur (0,6 fois le rayon), qui garde 30 % du relief vers son
 * bord (un point haut pour le palais) et se raccorde en 8 cases au relief alentour, sans arbres
 * ni rochers. Fait après les dunes, les forêts et les étangs, qui le recouvriraient
 */
export function flattenVillages(hts: Float32Array, veg: Uint8Array, n: number, lay: ArchLayout) {
  const S = n + 1;
  for (const q of lay.rivals) {
    // (l'île des pirates : son port est déjà dans son relief, au bord de la crique qu'un replat comblerait)
    if (q.cove) continue;
    const v = q.village, R = v.r + 8;
    for (let z = Math.max(0, Math.floor(v.z - R)); z <= Math.min(n, Math.ceil(v.z + R)); z++)
      for (let x = Math.max(0, Math.floor(v.x - R)); x <= Math.min(n, Math.ceil(v.x + R)); x++) {
        const d = Math.hypot(x - v.x, z - v.z), i = z * S + x;
        // tout plat au cœur ; vers le bord, le replat garde 30 % du relief (un point haut pour le palais), puis se raccorde
        const w = d < v.r * 0.6 ? 1 : d < v.r ? lerp(1, 0.7, (d - v.r * 0.6) / (v.r * 0.4)) : 0.7 * smoothstep(R, v.r, d);
        hts[i] = lerp(hts[i], 1.3, w);
        if (x < n && z < n && d < v.r + 1) veg[z * n + x] = 0;
      }
  }
}

// ---------- La zone de chaque île : la concession (chez l'allié) ou la tête de pont (chez le rival) ----------

/**
 * Le nouveau monde (chantier C) : chaque île rivale reçoit une zone, sur la côte tournée vers notre île, à côté de la ville,
 * séparée d'elle par une limite nette et un seul passage. Sur les cartes créées depuis (`World.zoneGen`), la limite est dans
 * le relief : une ria (un bras de mer étroit, chez le peuple asiatique) ou une arête et son col (chez le peuple oriental), et
 * la zone un replat doux, une presqu'île au besoin. Tout se tire d'un générateur à part : la place des îles et des villages ne
 * bouge pas, ni le plan des villes (la limite passe au-delà de leurs champs). Les anciennes cartes gardent leur relief : la
 * zone y est cherchée sur le relief existant et bornée par un décor (voir `world/concession.ts`)
 */
export interface ZoneSite {
  /** centre et rayon de la zone (cases du monde) */
  x: number; z: number; r: number;
  /** direction de la ville vers la zone (vers notre île, tournée au besoin pour que l'île porte la limite) */
  ux: number; uz: number;
  /** la limite : à `d0` cases du centre du village, le long de la direction ; demi-longueur `half` ; le passage, à `pass` cases de son milieu */
  d0: number; half: number; pass: number;
  limit: 'ria' | 'ridge';
}
/** La limite passe à cette distance au-delà du rayon du village (ses champs, son usine et son arcologie restent en deçà) */
export const ZONE_GAP = 21;
/** Rayon de la zone (cases) */
export const ZONE_R = 11;

let zoneRelief = true;
/** Pour les tests : générer une carte sans la zone dans le relief (une « ancienne » carte) */
export function setZoneRelief(on: boolean) { zoneRelief = on; }
export const zoneReliefOn = () => zoneRelief;

/** La place de la zone d'une île rivale (pure : la graine et la place des îles ; son propre générateur) */
export function zoneSite(seed: number, q: RivalIsle, main: Frame): ZoneSite {
  // l'île des pirates : la plage extérieure, de l'autre côté de la falaise ; la limite barre la gorge, le passage est la gorge
  if (q.cove) {
    const { port: p, beach: b } = q.cove, d = Math.hypot(b.x - p.x, b.z - p.z), ux = (b.x - p.x) / d, uz = (b.z - p.z) / d;
    return { x: b.x, z: b.z, r: b.r, ux, uz, d0: Math.max(p.r + 4, d - b.r - 1.5), half: b.r + 5, pass: 0, limit: 'ridge' };
  }
  const { s, s2 } = noises(seed), rnd = mulberry32(seed * 389 + (q.people === 'orient' ? 71 : 173));
  const v = q.village, d0min = v.r + ZONE_GAP, a0 = Math.atan2(main.z + main.n / 2 - v.z, main.x + main.n / 2 - v.x);
  const along = (a: number, t: number): [number, number] => [v.x + Math.cos(a) * t, v.z + Math.sin(a) * t];
  /** la côte, dans la direction a, en partant de la limite */
  const coast = (a: number) => { for (let t = d0min; t < 90; t += 0.5) if (lobeT(q.lobes, ...along(a, t), s, s2) >= 1) return t; return 90; };
  // la mer la plus proche du village (à peu près celle que prend le plan de la ville : son port, sa plage à 60° au plus)
  let sea = 0, sd = Infinity;
  for (let i = 0; i < 72; i++) {
    const b = (i / 72) * Math.PI * 2;
    for (let t = 4; t < sd; t += 0.5) if (lobeT(q.lobes, ...along(b, t), s, s2) >= 1) { sd = t; sea = b; break; }
  }
  // vers notre île ; tournée (jusqu'à ±1,5 radian) si l'île n'y porte pas la limite, si la mer est trop loin, ou pour rester
  // à l'écart de la plage et du port de la ville (le plan de la ville ne bouge pas)
  let a = a0, best = Infinity, ct = coast(a0);
  for (let k = 0; k <= 30; k++) {
    const da = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.1, c = coast(a0 + da), off = Math.abs(wrapAngle(a0 + da - sea));
    const sc = Math.abs(da) * 10 + (c < d0min + 8 ? 1000 : 0) + Math.max(0, c - d0min - 26) * 3 + Math.max(0, 1.6 - off) * 400;
    if (sc < best) { best = sc; a = a0 + da; ct = c; }
  }
  const ux = Math.cos(a), uz = Math.sin(a), r = ZONE_R * (0.96 + rnd() * 0.1);
  // la zone touche la côte (sa pointe s'avance un peu sur la mer : la plage, l'eau profonde) ; la limite la suit, au-delà des champs de la ville
  const dc = Math.max(d0min + 9, ct - r * 0.75), d0 = Math.max(d0min, dc - r - 1.5);
  // la limite barre toute la largeur de l'île à cet endroit : le passage est le seul chemin de la ville à la zone
  let half = r + 5;
  for (const sg of [-1, 1]) {
    let t = 0;
    while (t < 34 && lobeT(q.lobes, v.x + ux * d0 - uz * t * sg, v.z + uz * d0 + ux * t * sg, s, s2) < 1.02) t += 0.5;
    half = Math.max(half, Math.min(34, t + 2));
  }
  // le passage : le point le plus intérieur de la limite, face à la zone (à 5 cases au plus de son axe)
  let pass = 0, inner = Infinity;
  for (let sd2 = -5; sd2 <= 5; sd2 += 0.5) {
    const t = lobeT(q.lobes, v.x + ux * d0 - uz * sd2, v.z + uz * d0 + ux * sd2, s, s2) + rnd() * 0.04;
    if (t < inner) { inner = t; pass = sd2; }
  }
  // (l'île des Septi : une arête, pas une ria, qui y ferait une tranchée droite de part en part de l'île basse)
  return { x: v.x + ux * dc, z: v.z + uz * dc, r, ux, uz, d0, half, pass, limit: q.people === 'asie' && !q.lagoon ? 'ria' : 'ridge' };
}

/** Le fond de la ria : une eau qu'on voit bien, qui ne se traverse pas */
export const RIA_H = -0.75;
/** Le replat de la zone, à cette hauteur */
export const ZONE_H = 1.1;

/**
 * Pose la zone de chaque île rivale dans le relief (cartes neuves de l'archipel) : le replat (une presqu'île s'il déborde sur
 * la mer, sa plage en pente douce), puis la limite, une ria ou une arête, coupée par un passage de trois cases
 */
export function addZones(hts: Float32Array, n: number, seed: number, lay: ArchLayout) {
  if (!zoneRelief) return;
  const { s } = noises(seed), S = n + 1;
  for (const q of lay.rivals) {
    const z0 = zoneSite(seed, q, lay.main), v = q.village, R = Math.ceil(z0.r * 1.4 + z0.half);
    const wx = -z0.uz, wz = z0.ux;
    const raised: number[] = [];
    for (let z = Math.max(0, Math.floor(z0.z - R)); z <= Math.min(n, Math.ceil(z0.z + R)); z++)
      for (let x = Math.max(0, Math.floor(z0.x - R)); x <= Math.min(n, Math.ceil(z0.x + R)); x++) {
        const i = z * S + x, along = (x - v.x) * z0.ux + (z - v.z) * z0.uz, side = (x - v.x) * wx + (z - v.z) * wz;
        let h = hts[i];
        const orig = h;
        // le replat : un disque déformé, seulement au-delà de la limite (rien ne bouge du côté de la ville)
        const dz = Math.hypot(x - z0.x, z - z0.z) / (z0.r * (1 + 0.12 * s.noise2(x * 0.09 + 17, z * 0.09 - 5)));
        const wp = smoothstep(1.2, 0.8, dz) * smoothstep(z0.d0 + 0.5, z0.d0 + 3, along);
        if (wp > 0) h = lerp(h, ZONE_H + 0.18 * s.fbm(x * 0.07 - 9, z * 0.07 + 3, 2), wp);
        // la limite : une bande le long de la direction perpendiculaire, coupée au passage
        if (Math.abs(side) <= z0.half) {
          // (sur l'île des Septi, des pentes douces partout, aux bouts et au col : une pente raide se peint en roche pâle, une
          // cicatrice dans la forêt)
          const soft = !!q.lagoon;
          const end = smoothstep(z0.half, z0.half - (soft ? 7 : 3), Math.abs(side)), gap = smoothstep(1.2, soft ? 4.5 : 2.2, Math.abs(side - z0.pass));
          if (z0.limit === 'ria') {
            // une vraie eau (le plan de la ville n'y regarde pas : la zone se tient loin de sa mer, de son port et de sa plage)
            const k = smoothstep(2.3, 1.3, Math.abs(along - z0.d0)) * end * gap;
            if (k > 0 && h > RIA_H) h = lerp(h, RIA_H, k);
          } else {
            // l'arête : une crête rocheuse, au moins à 4, un col au passage ; elle descend dans l'eau peu profonde en un cap
            // rocheux (on ne la contourne pas par la plage)
            // (l'île des pirates n'en a pas besoin : sa falaise barre déjà le chemin, la gorge est le seul passage)
            // (sur l'île basse des Septi : une chaîne de buttes de basalte couvertes de forêt, plus basse, qui ondule un peu)
            const low = !!q.lagoon, wav = low ? 1.1 * s.noise2(side * 0.11 + 31, 7) : 0;
            const k = q.cove ? 0 : smoothstep(low ? 6 : 2.6, low ? 0.6 : 0.2, Math.abs(along - z0.d0 - wav)) * end * gap * (low ? smoothstep(0.15, 1.3, orig) : smoothstep(-0.7, 0.1, orig));
            const top = low ? Math.max(orig + 1.3, 2.2) + 0.7 * (0.5 + 0.5 * s.noise2(side * 0.15 - 4, 19)) : Math.max(orig + 2.4, 4);
            if (k > 0) h = lerp(h, top + (low ? 0.25 : 0.5) * s.fbm(x * 0.2 + 3, z * 0.2 - 8, 2), k);
            if (low && Math.abs(along - z0.d0) < 9) raised.push(i);
            // (le col, sur une terre déjà haute : abaissé au niveau du replat)
            const kc = smoothstep(low ? 6 : 2.6, low ? 0.6 : 0.2, Math.abs(along - z0.d0)) * end * (1 - gap);
            if (kc > 0 && h > ZONE_H + 0.6) h = lerp(h, ZONE_H + 0.6, kc);
          }
        }
        hts[i] = h;
      }
    // (les buttes des Septi et leurs abords : aucune pente plus raide que 0,55 d'un sommet à son voisin, là où elles
    // rejoignent la plage, au col, au bord du replat ; on rabote, on ne remblaie pas)
    for (let pass = 0; pass < 12; pass++)
      for (const i of raised) {
        const x = i % S, z = (i - x) / S;
        let m = hts[i];
        for (const [dx, dz, c] of [[1, 0, 0.55], [-1, 0, 0.55], [0, 1, 0.55], [0, -1, 0.55], [1, 1, 0.75], [-1, 1, 0.75], [1, -1, 0.75], [-1, -1, 0.75]]) {
          const a = x + dx, b = z + dz;
          if (a >= 0 && b >= 0 && a <= n && b <= n) m = Math.min(m, hts[b * S + a] + c);
        }
        hts[i] = m;
      }
  }
}

/**
 * Ni forêt ni rocher sur le replat de la zone ni dans la ria (cartes neuves), une fois la végétation posée. Rend le carré
 * retouché de chaque île (x0, z0, x1, z1, en cases)
 */
export function clearZones(veg: Uint8Array, n: number, seed: number, lay: ArchLayout): [number, number, number, number][] {
  if (!zoneRelief) return [];
  const out: [number, number, number, number][] = [];
  for (const q of lay.rivals) {
    const z0 = zoneSite(seed, q, lay.main), v = q.village, R = Math.ceil(z0.r * 1.4 + z0.half);
    const x0 = Math.max(0, Math.floor(z0.x - R)), zz0 = Math.max(0, Math.floor(z0.z - R)), x1 = Math.min(n - 1, Math.ceil(z0.x + R)), zz1 = Math.min(n - 1, Math.ceil(z0.z + R));
    out.push([x0, zz0, x1, zz1]);
    for (let z = zz0; z <= zz1; z++)
      for (let x = x0; x <= x1; x++) {
        const along = (x + 0.5 - v.x) * z0.ux + (z + 0.5 - v.z) * z0.uz, side = (x + 0.5 - v.x) * -z0.uz + (z + 0.5 - v.z) * z0.ux;
        const onZone = along > z0.d0 + 2 && Math.hypot(x + 0.5 - z0.x, z + 0.5 - z0.z) < z0.r * 1.2;
        const inRia = z0.limit === 'ria' && Math.abs(along - z0.d0) < 2.4 && Math.abs(side) < z0.half;
        if (onZone || inRia) veg[z * n + x] = 0;
      }
  }
  return out;
}
