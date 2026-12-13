import { AGES, KINDS } from '../build/catalog';
import { tr, localize, fmt } from '../i18n';
import type { Chapter, ChapterId, Step, StepText, Tutorial } from './tutorial';
import type { UI } from './ui';

/**
 * Les chapitres du tutoriel : de courtes suites d'étapes qu'un événement lance, une seule fois (voir `Tutorial.chapter`).
 * « Affronter les démons » guidait sur l'île du portail (sa caserne, la garnison, l'envoi aux Enfers) : il n'est plus lancé,
 * le choix « Les Enfers » mène tout droit aux Enfers (décision de l'auteur, 22 nov. 2026). « Les Enfers », à la première
 * entrée : la cible, les troupes, l'attaque, les renforts, le retour. « L'or des voisins », quand le joueur choisit son allié : un port chez
 * soi, un port et un comptoir chez l'allié, puis à quoi sert l'or. Le tutoriel principal n'en dépend pas (le PvE et
 * l'archipel sont facultatifs)
 */

/** Les textes des chapitres (une phrase courte par étape ; `{tower}`, `{barracks}`, `{n}` : remplis selon la partie) */
export const CHAPTER_TEXT = {
  pve: {
    title: 'Affronter les démons',
    goIsle: 'Aller sur l’île',
    command: 'Commander la garnison',
    defenses: {
      title: 'La caserne de l’île',
      text: 'Vos soldats partent de l’île du portail : bâtissez {barracks} sur son île, pas au village.',
      tasks: ['{barracks} sur l’île'],
      village: 'Au village, elle ne mène pas au portail : il la faut sur l’île.',
    },
    recruit: {
      title: 'La garnison',
      text: 'Recrutez des soldats à la caserne de l’île, dans l’onglet « Recruter » de « Ma garnison ».',
      tasks: ['Recruter un soldat'],
    },
    send: {
      title: 'Aux Enfers',
      text: 'Choisissez vos soldats (« Tous »), puis « Envoyer aux Enfers » : ils passent le portail.',
      tasks: ['Choisir des soldats', 'Les envoyer aux Enfers'],
      wait: 'Vos recrues arrivent bientôt sur l’île.',
    },
  },
  arch: {
    title: 'L’or des voisins',
    goAlly: 'Aller sur l’île alliée',
    /** la vignette du bâtiment est plus loin dans la rangée : la flèche la fait venir */
    arrow: 'Cliquez sur la flèche › pour faire venir {name}, puis sur sa vignette.',
    arrowBack: 'Cliquez sur la flèche ‹ pour faire revenir {name}, puis sur sa vignette.',
    home: {
      title: 'Relier les deux îles',
      text: 'Pour commercer avec vos alliés, reliez vos îles : un port chez vous, puis un port chez eux.',
      tasks: ['{harbor} sur votre île', '{harbor} sur l’île alliée'],
    },
    allyHarbor: {
      title: 'Un port chez l’allié',
      text: 'Maintenant {harbor} sur la rive dorée de {isle}, à la balise ⚓ : les navires relieront les deux ports.',
      tasks: ['{harbor} sur l’île alliée'],
    },
    post: {
      title: 'Le comptoir',
      text: 'Pour finir, {post} sur {isle}, près du port : c’est là qu’on échangera avec vos alliés.',
      tasks: ['{post} sur l’île alliée'],
    },
    gold: {
      title: 'L’or',
      text: 'L’or fait passer les âges : {a} pour l’Industriel, {b} pour le Moderne, {c} pour le Futuriste.',
      tasks: [] as string[],
      how: 'Un clic sur l’or ouvre le comptoir : vendez-y du bois, de la pierre ou du minerai pour en gagner.',
    },
  },
  // les deux petits chapitres de la pose d'un bâtiment (voir `tutorialBuild.ts`) : l'école et ses recherches, la centrale et ses lignes
  school: {
    title: 'Les recherches',
    open: {
      title: 'La fiche de l’école',
      text: 'Cliquez sur l’école : sa fiche propose des recherches, des bonus pour tout le village.',
      tasks: ['Ouvrir la fiche de l’école'],
    },
    pick: {
      title: 'Choisir une recherche',
      text: 'Dans la fiche, « Choisir une recherche », puis l’une des trois : elle avance avec le temps.',
      tasks: ['Lancer une recherche'],
    },
    done: {
      title: 'Un bonus pour toujours',
      text: 'Une fois finie, la recherche donne son bonus pour toujours, et l’école peut en lancer une autre.',
      tasks: [] as string[],
    },
  },
  power: {
    title: 'Le courant',
    open: {
      title: 'La fiche de la centrale',
      text: 'Cliquez sur la centrale : depuis sa fiche, on tire des lignes électriques vers vos bâtiments.',
      tasks: ['Ouvrir la fiche de la centrale'],
    },
    line: {
      title: 'Une ligne électrique',
      text: '« Nouvelle ligne », puis cliquez les bâtiments à raccorder (anneau doré), et « Valider ».',
      tasks: ['Cliquer « Nouvelle ligne »', 'Raccorder des bâtiments et valider'],
    },
    done: {
      title: 'Du courant partout',
      text: 'Les producteurs raccordés produisent {p} % de plus, et les ateliers et les maisons en profitent aussi.',
      tasks: [] as string[],
    },
  },
  // la première ligne de train (voir `tutorialRail.ts`) : {terminal}, {station}, {kiln}, {n} remplis selon la partie
  rail: {
    title: 'La première ligne',
    forMe: 'Relier pour moi',
    resume: 'Reprendre le tracé',
    follow: 'Suivre le train',
    place: 'Un clic pour l’endroit, un second pour le côté de l’entrée (vers la route).',
    stuck: 'Vous bloquez ? « Relier pour moi » choisit les deux gares les plus proches et prépare la ligne.',
    terminal: {
      title: 'La gare centrale',
      text: 'Les trains partent de {terminal}, la grande gare : posez-la près du village.',
      tasks: ['Bâtir {terminal}'],
      kiln: 'Il faut d’abord {kiln} : ses briques bâtissent les gares.',
      bricks: 'Il faut {n} briques : la briqueterie en fait chaque jour.',
    },
    station: {
      title: 'Une deuxième gare',
      text: 'Le train fera la navette : posez {station} un peu plus loin, là où il doit aller.',
      tasks: ['Bâtir {station}'],
    },
    open: {
      title: 'L’outil des lignes',
      text: 'Cliquez sur la gare centrale, entourée d’or, puis sur « Nouvelle ligne » dans sa fiche.',
      tasks: ['Ouvrir la fiche de la gare', 'Cliquer « Nouvelle ligne »'],
    },
    pick: {
      title: 'Les gares à relier',
      text: 'Cliquez sur les gares à relier, l’une après l’autre : l’anneau doré montre la suivante.',
      tasks: ['Une première gare', 'Une deuxième gare'],
      closed: 'Le tracé s’est fermé : « Reprendre le tracé » le rouvre.',
    },
    track: {
      title: 'La voie',
      text: 'La voie prévue se dessine en couleur : validez-la, ou glissez-la pour la faire passer ailleurs.',
      tasks: ['Valider la ligne'],
      helped: 'Le jeu a choisi les deux gares les plus proches : il ne reste qu’à valider.',
      bad: 'En rouge, la voie ne passe pas : « Tracé auto » la repose d’elle-même.',
    },
    train: {
      title: 'Le premier train',
      text: 'La ligne est ouverte : le train attend ses voyageurs en gare, puis part vers l’autre gare.',
      tasks: ['Voir partir le train'],
      done: 'Les autres lignes se tracent de la même façon, depuis la fiche d’une gare.',
    },
  },
  hell: {
    title: 'Les Enfers',
    goal: {
      title: 'Où attaquer',
      text: 'Le 🎯 montre où attaquer, un avant-poste puis la forteresse : l’objectif en haut y centre la vue.',
      tasks: ['Centrer la vue sur la cible'],
    },
    pick: {
      title: 'Vos troupes',
      text: 'Cliquez sur une troupe, glissez un cadre autour d’elles, ou prenez « Tous ».',
      tasks: ['Choisir des troupes'],
      none: 'Aucune troupe ici : recrutez-en dans « Recruter », à la caserne avancée.',
    },
    move: {
      title: 'Se déplacer',
      text: 'Faites un clic droit sur le sol : les troupes choisies y marchent, en formation.',
      tasks: ['Déplacer les troupes d’un clic droit'],
    },
    attack: {
      title: 'À l’attaque',
      text: 'Faites un clic droit sur la cible 🎯 : vos troupes y marchent et l’attaquent.',
      tasks: ['Attaquer d’un clic droit'],
    },
    retreat: {
      title: 'Revenir au camp',
      text: 'La touche R replie les troupes choisies au camp, sans combattre : elles s’y soignent.',
      tasks: ['Se replier avec R'],
    },
    camp: {
      title: 'Le camp de base',
      text: 'Votre camp est là, au Seuil : vos troupes s’y soignent, et « Bâtir » pose d’autres bâtiments autour.',
      tasks: [] as string[],
    },
    recruit: {
      title: 'Des renforts',
      text: 'D’autres troupes se recrutent ici, dans « Recruter » : elles sortent de la caserne avancée, près du camp.',
      tasks: [] as string[],
    },
    back: {
      title: 'Le retour',
      text: '« Village », ou un clic sur le portail, vous ramène au village, mais vos troupes restent ici.',
      tasks: [] as string[],
    },
  },
};

// lus dans la langue courante (voir `localize`, src/i18n/index.ts)
{
  const texts = (o: object) => Object.keys(o).filter((k) => { const v = (o as Record<string, unknown>)[k]; return typeof v === 'string' || Array.isArray(v); });
  for (const c of Object.values(CHAPTER_TEXT)) {
    localize(c, texts(c) as never);
    for (const v of Object.values(c)) if (v && typeof v === 'object' && !Array.isArray(v)) localize(v, texts(v) as never);
  }
}

/** Ce que les chapitres regardent de la partie (fourni par le jeu, voir `main.ts`) */
export interface ChapterHost {
  root: HTMLElement;
  age(): number;
  /** tours de garde et casernes debout sur l'île du portail, et au village */
  isle(): { towers: number; barracks: number };
  village(): { towers: number; barracks: number };
  /** soldats de l'armée et recrues en route */
  army(): number;
  /** soldats envoyés aux Enfers : déjà passés, ou en marche vers le portail */
  sent(): number;
  /** le joueur affronte les démons (faux : portail refermé) */
  pve(): boolean;
  /** où l'on commande (l'île, les Enfers, rien) et le monde à l'écran */
  theater(): 'isle' | 'hell' | null;
  mode(): string;
  /** la vue regarde l'île du portail */
  atIsle(): boolean;
  /** troupes choisies ; le dernier ordre donné (un objet neuf à chaque ordre) */
  selected(): number;
  lastOrder(): { kind: string } | null;
  /** replis ordonnés (touche R) depuis le début de la partie */
  retreats(): number;
  /** prendre le commandement de l'île (la vue y va) */
  commandIsle(): void;
  /** l'archipel et un allié choisi ; le nom de son île */
  arch(): boolean;
  allyIsle(): string;
  /** ports bâtis sur notre île et sur celle de l'allié ; comptoirs chez l'allié */
  harbors(): { home: number; ally: number };
  posts(): number;
  /** la vue regarde l'île de l'allié ; l'y mener */
  atAlly(): boolean;
  goAlly(): void;
  /** le joueur a la main sur la carte (un outil en main, un clic à l'instant) : la vue ne part pas d'elle-même */
  handsBusy(): boolean;
}

/** Une étape de chapitre : ses textes et sa logique */
const step = (id: string, t: StepText, s: Omit<Step, 'id' | 't'>): Step => ({ id, t, ...s });

/** Les deux chapitres */
export function chapters(tuto: Tutorial, ui: UI, h: ChapterHost): Record<Exclude<ChapterId, 'rail' | 'school' | 'power'>, Chapter> {
  const P = CHAPTER_TEXT.pve, E = CHAPTER_TEXT.hell, q = (s: string) => h.root.querySelector(s);
  const name = (k: 'watchtower' | 'barracks') => tr('« {name} »', { name: KINDS[k].names[Math.max(h.age(), KINDS[k].minAge)] });
  const names = (s: string) => fmt(s, { barracks: name('barracks') });
  /** un bouton de la barre des troupes */
  const bar = (a: string) => q(`#troopBar [data-a="${a}"]`);
  /** l'onglet du menu de l'île, s'il n'est pas déjà ouvert */
  const tab = (t: 'build' | 'rec') => { const b = bar(`tab:${t}`); return b && !b.classList.contains('on') ? b : null; };
  const isle = () => h.theater() === 'isle';
  const goIsle = () => (!isle() && !h.atIsle() ? { label: P.goIsle, run: () => h.commandIsle() } : null);
  const command = () => (!isle() ? { label: P.command, run: () => h.commandIsle() } : null);
  let village = { towers: 0, barracks: 0 }, troops = 0, order: object | null = null, retreats = 0;
  const A = CHAPTER_TEXT.arch;
  const kname = (k: 'harbor' | 'tradepost') => tr('« {name} »', { name: KINDS[k].names[Math.max(h.age(), KINDS[k].minAge)] });
  const arch = (s: string) => fmt(s, { harbor: kname('harbor'), post: kname('tradepost'), isle: h.allyIsle(), a: AGES[3].reqGold ?? 0, b: AGES[4].reqGold ?? 0, c: AGES[5].reqGold ?? 0 });
  /** l'onglet Bâtir, le rayon Production, puis la vignette du bâtiment */
  /** l'onglet Bâtir, le rayon Production, puis la vignette du bâtiment ; cachée dans la rangée qui défile : la flèche */
  const tile = (k: 'harbor' | 'tradepost') => ui.buildAnchor(k).el;
  /** la ligne qui dit de cliquer sur la flèche, tant que la vignette est cachée */
  const arrow = (k: 'harbor' | 'tradepost') => { const hid = ui.buildAnchor(k).hidden; return hid ? fmt(hid === 'next' ? A.arrow : A.arrowBack, { name: kname(k) }) : ''; };
  const goAlly = () => (!h.atAlly() ? { label: A.goAlly, run: () => h.goAlly() } : null);

  const pve: Step[] = [
    step('pveDefenses', P.defenses, {
      begin: () => (village = h.village()),
      text: () => names(P.defenses.text),
      tasks: () => P.defenses.tasks.map(names),
      check: () => [h.isle().barracks > 0],
      // au commandement de l'île : l'onglet Bâtir puis la tuile ; la vue sur l'île : l'outil de construction du village
      anchor: () => {
        const k = !h.isle().barracks ? 'barracks' : null;
        if (!k) return null;
        if (isle()) return tab('build') ?? bar(`ibuild:${k}`);
        if (!h.atIsle()) return null;
        return ui.tab !== 'build' ? q('#modes [data-t="build"]') : ui.cat !== 'war' ? q('#subcats [data-c="war"]') : q(`#items [data-kind="${k}"]`);
      },
      // posée au village pendant l'étape : elle ne compte pas
      note: () => (!h.isle().barracks && h.village().barracks > village.barracks ? P.defenses.village : ''),
      act: goIsle,
    }),
    step('pveRecruit', P.recruit, {
      begin: () => (troops = h.army()),
      check: () => [h.army() > troops],
      anchor: () => (isle() ? tab('rec') ?? q('#troopBar .trb.go[data-a^="rec:"]') ?? q('#troopBar [data-a^="rec:"]') : null),
      act: command,
    }),
    // (plus d'invasion à repousser : les soldats recrutés passent tout de suite le portail)
    step('pveSend', P.send, {
      check: () => { const n = h.sent(); return [h.selected() > 0 || n > 0, n > 0]; },
      anchor: () => (isle() ? (!h.selected() ? q('#troopBar .tall') ?? q('#troopBar .tcard') : bar('portal')) : null),
      note: () => (isle() && !q('#troopBar .tcard') && !h.sent() ? P.send.wait : ''),
      act: command,
    }),
  ];

  const archSteps: Step[] = [
    step('archHome', A.home, {
      text: () => arch(A.home.text), tasks: () => A.home.tasks.map(arch),
      // (les deux ports dès la première étape, pour qu'on voie le but ; la sienne passe avec le premier)
      check: () => [h.harbors().home > 0, h.harbors().ally > 0], need: 1,
      anchor: () => (h.harbors().home ? null : tile('harbor')),
      note: () => (h.harbors().home ? '' : arrow('harbor')),
    }),
    step('archAllyHarbor', A.allyHarbor, {
      // (pas en pleine pose : la vue partait sous la souris ; le bouton « Aller sur l'île alliée » de la bulle y mène)
      begin: () => { if (!h.atAlly() && !h.handsBusy()) h.goAlly(); },
      text: () => arch(A.allyHarbor.text), tasks: () => A.allyHarbor.tasks.map(arch),
      check: () => [h.harbors().ally > 0],
      anchor: () => (h.atAlly() && !h.harbors().ally ? tile('harbor') : null),
      note: () => (h.atAlly() && !h.harbors().ally ? arrow('harbor') : ''),
      act: goAlly,
    }),
    step('archPost', A.post, {
      text: () => arch(A.post.text), tasks: () => A.post.tasks.map(arch),
      check: () => [h.posts() > 0],
      // (le port se pose dès l'Antiquité, le comptoir seulement au Médiéval : choix de l'auteur, 20 nov. 2026. Avant, l'étape
      // attend cachée, pour les deux peuples, et revient d'elle-même au Médiéval, retour de l'auteur du 12 déc. 2026)
      wait: () => h.age() < KINDS.tradepost.minAge,
      anchor: () => (h.atAlly() && !h.posts() ? tile('tradepost') : null),
      note: () => (h.atAlly() && !h.posts() ? arrow('tradepost') : ''),
      act: goAlly,
    }),
    step('archGold', A.gold, {
      read: true, check: () => [],
      text: () => arch(A.gold.text),
      note: () => A.gold.how,
      anchor: () => q('#res .res[data-r="gold"]'),
    }),
  ];

  const hell: Step[] = [
    // (le 🎯 à l'écran, ou sa flèche au bord quand la cible est hors de vue ; sinon l'objectif de la frise)
    step('hellGoal', E.goal, {
      check: () => [tuto.clicked('goal')],
      anchor: () => q('#hellGoal.show .hgPin') ?? bar('goal') ?? q('#troopBar .tgoal'),
    }),
    step('hellPick', E.pick, {
      check: () => [h.selected() > 0],
      anchor: () => q('#troopBar .tall') ?? q('#troopBar .tcard') ?? bar('garrison'),
      note: () => (q('#troopBar .tcard') ? '' : E.pick.none),
    }),
    // (la bulle se tient à l'écart : le sol et la cible doivent rester libres sous le curseur). Tout ordre du clic droit compte :
    // un clic au sol près d'un démon devient une attaque, et la case restait vide alors que les troupes marchaient (testeur,
    // 26 nov. 2026)
    step('hellMove', E.move, {
      begin: () => (order = h.lastOrder()),
      check: () => { const o = h.lastOrder(); return [!!o && o !== order]; },
      anchor: () => null,
      note: () => (h.selected() ? '' : E.pick.text),
    }),
    // (le 🎯 montré : un ordre dessus, ou un clic droit armé d'attaque)
    step('hellAttack', E.attack, {
      begin: () => (order = h.lastOrder()),
      check: () => { const o = h.lastOrder(); return [!!o && o !== order && o.kind === 'attack']; },
      anchor: () => null,
      note: () => (h.selected() ? '' : E.pick.text),
    }),
    step('hellRetreat', E.retreat, {
      begin: () => (retreats = h.retreats()),
      check: () => [h.retreats() > retreats],
      anchor: () => null,
      note: () => (h.selected() ? '' : E.pick.text),
    }),
    // (le camp offert à l'arrivée : la vue y est déjà, la bulle montre l'onglet Bâtir)
    step('hellCamp', E.camp, { read: true, check: () => [], anchor: () => tab('build') ?? q('#troopBar [data-a="build:camp"]') }),
    // (au passage direct, plus de garnison sur l'île : les renforts se recrutent ici)
    step('hellRecruit', E.recruit, { read: true, check: () => [], anchor: () => tab('rec') ?? q('#troopBar [data-a^="rech:"]') }),
    step('hellBack', E.back, { read: true, check: () => [], anchor: () => bar('leave') }),
  ];

  return {
    pve: { title: () => P.title, steps: pve, live: () => h.pve(), away: () => h.mode() !== 'surface' },
    // le chapitre des Enfers s'achève quand on les quitte (il ne se joue qu'une fois, à la première entrée)
    hell: { title: () => E.title, steps: hell, live: () => h.mode() === 'hell' },
    // l'archipel : tant qu'il a un sens (un allié), à la surface
    arch: { title: () => A.title, steps: archSteps, live: () => h.arch(), away: () => h.mode() !== 'surface' },
  };
}

/** Les textes des étapes de tous les chapitres (pour les tests) */
export function chapterTexts(): StepText[] {
  return Object.values(CHAPTER_TEXT).flatMap((c) => Object.values(c).filter((v): v is StepText => !!v && typeof v === 'object' && 'text' in v));
}
