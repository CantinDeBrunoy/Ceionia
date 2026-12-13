import { currentCiv } from '../civ';
import type { Choice, DestKind, Effect, HerdKind, Mission } from './missions';

/**
 * Les expéditions des Mahina (la bible : `docs/civ-polynesiens.md`, section 10, « Expéditions », décision de l'auteur du
 * 11 déc. 2026). Dans une partie mahina, cinq expéditions européennes ont un équivalent de même rôle : même mission (même
 * id), même âge, même statut, mêmes récompenses, même difficulté, même déblocage. Seuls changent l'histoire, la bête, la
 * scène, les textes et le trophée :
 * - `mammoth` : la chasse au moa, l'oiseau géant de trois mètres ;
 * - `dragon` : le Pouākai, l'aigle géant des falaises, son nid au sommet d'un piton et le piège du treillis ;
 * - `stag` : la raie géante du lagon, chassée en pirogue (une scène en mer, non plus en forêt) ;
 * - `wolf` : les sangliers sauvages ;
 * - `caravel` : le grand voyage aux étoiles en pirogue double.
 * Le kraken et le mégalodon restent pour tous. Comme l'id ne change pas, la sauvegarde n'a rien à convertir : une mission
 * réussie dans une partie compte pour son équivalent, les objectifs, le tutoriel et la mesure (`exp.tries`) gardent leurs clés.
 *
 * Les textes passent par les accesseurs de `i18n/data.ts` (`byCiv`) ; leur traduction est dans `i18n/en/missions.ts` et
 * `i18n/en/events.ts`. Ce module ne dépend que du peuple joué : `missions.ts` y lit les noms des savoir-faire
 */

/** Les textes d'un choix mahina, dans l'ordre des choix européens */
export interface CivChoiceText { label: string; text: string; doing: string; winText: string; loseText: string }
/**
 * Une mission racontée à la mahina. `icon` absent : celle des Européens. `herd` : les bêtes ramenées, changées d'espèce
 * (autant de bêtes, donc les mêmes gains)
 */
export interface CivMission { icon?: string; title: string; intro: string; choices: CivChoiceText[]; dest?: DestKind; sea?: boolean; herd?: Partial<Record<HerdKind, HerdKind>> }

/** Les missions remplacées dans une partie mahina */
export const MAHINA_SWAPPED = ['mammoth', 'dragon', 'stag', 'wolf', 'caravel'] as const;
export type SwappedId = (typeof MAHINA_SWAPPED)[number];

export const MAHINA_MISSIONS: Record<SwappedId, CivMission> = {
  mammoth: {
    icon: '🐦', title: 'Chasser le moa',
    intro: 'Des moa, ces oiseaux géants plus hauts que deux hommes, fouillent les fougères non loin du camp. Un seul nourrirait tout le monde, et ses plumes feraient des capes pour tous… mais il frappe fort du pied, et ça se chasse à plusieurs.',
    choices: [
      {
        label: 'Collets et fosses', text: 'Long mais sûr : on creuse des fosses sur le sentier des moa.',
        doing: 'creuse des fosses sur le sentier des moa et les guette',
        winText: 'Le grand moa s’est pris les pattes dans une fosse : les chasseurs rentrent, la civière chargée de viande et de plumes. Ce soir, grande fête autour du four de terre !',
        loseText: 'Les moa ont flairé les fosses et fait un grand détour. Les chasseurs rentrent les mains vides, mais les fosses attendront la prochaine fois.',
      },
      {
        label: 'Rabattre les moa vers le ravin', text: 'Rapide mais risqué : torches et cris, vers un ravin.',
        doing: 'rabat les moa vers le ravin, torches et lances en main',
        winText: 'Les moa ont dévalé la pente et le plus grand est resté coincé au fond du ravin : jamais le camp n’a vu autant de viande et de plumes !',
        loseText: 'Le grand moa a fait volte-face et frappé les rabatteurs de ses pattes : deux chasseurs sont blessés, et les moa se sont enfuis dans la montagne.',
      },
      {
        label: 'Suivre les moa à distance', text: 'Patient : on les suit sans se montrer.',
        doing: 'suit les moa à distance et encercle le plus grand',
        winText: 'Le grand moa, à bout de souffle, s’est couché loin derrière les autres : les chasseurs rentrent, la civière pleine de viande et de plumes.',
        loseText: 'Une averse a effacé les traces : les moa se sont évanouis au-delà des collines, et un chasseur rentre en boitant.',
      },
    ],
  },
  dragon: {
    icon: '🦅', title: 'Chasser le Pouākai',
    intro: 'Le Pouākai, l’aigle géant des falaises, a fait son nid au sommet d’un piton de la montagne : il fond sur les cochons et emporte les poules. On dit que son nid regorge de nacre et de pierres taillées… Les guerriers ont tressé un treillis pour le prendre au piège, comme Hau-o-Tawera autrefois.',
    choices: [
      {
        label: 'L’attirer sous le treillis', text: 'Un appât à découvert, les guerriers cachés sous le treillis. Court et dangereux.',
        doing: 'tend le piège du treillis au Pouākai, un appât à découvert',
        winText: 'Les serres du Pouākai se sont prises dans le treillis, et les lances ont fait le reste ! Les guerriers rentrent avec le trésor de son nid : nacre, basalte et herminettes plein la civière.',
        loseText: 'Le Pouākai a arraché le treillis et regagné son nid, une lance dans les serres : deux guerriers blessés, et l’aigle rôde toujours.',
      },
      {
        label: 'L’enfumer sur son nid', text: 'Un grand feu au pied de la falaise l’affaiblit. Plus long, plus sûr.',
        doing: 'enfume le nid du Pouākai et l’attend sous le treillis, frondes et lances prêtes',
        winText: 'Le Pouākai, à demi étouffé, a plongé droit dans le treillis, et les frondes ont fait le reste ! Son trésor rentre au village sur la civière.',
        loseText: 'Le Pouākai a jailli de la fumée, arraché le treillis et regagné son nid : un guerrier griffé.',
      },
    ],
  },
  stag: {
    icon: '🐋', title: 'Nager avec la raie géante', dest: 'river', sea: true,
    intro: 'Une raie immense, large comme une pirogue, glisse dans le lagon. Les anciens disent qu’elle porte chance au village qu’elle laisse nager près d’elle. La conque sonne.',
    choices: [
      {
        label: 'L’accompagner en pirogue', text: 'Audacieux : on la suit jusqu’au récif, puis on plonge nager à ses côtés.',
        doing: 'nage autour de la raie géante, les mains nues',
        winText: 'Les nageurs ont glissé à ses côtés le long du récif : la raie géante les a laissés l’accompagner, aile contre épaule. Au retour, les anciens peignent son image sur un grand tapa, qu’on tendra à l’entrée de la place.',
        loseText: 'D’un coup d’aile, la raie géante a filé sous le récif. On a repêché un nageur blessé, la main entaillée sur le corail.',
      },
      {
        label: 'L’attendre au-dessus du corail', text: 'Prudent : on l’attend sans bruit, prêts à plonger.',
        doing: 'attend la raie géante sans bruit, prêt à plonger',
        winText: 'Au petit matin, la raie géante est venue glisser sous la pirogue : tous ont plongé et nagé avec elle jusqu’à la passe. Les anciens peindront son image sur un grand tapa, qu’on tendra à l’entrée de la place.',
        loseText: 'La raie géante s’est éloignée sans hâte, sans se laisser approcher. On l’a vue, au moins.',
      },
    ],
  },
  wolf: {
    icon: '🐗', title: 'Les sangliers sauvages',
    intro: 'Des sangliers sauvages retournent les champs de taro la nuit et effraient les cochons du village. Les cultivateurs ne dorment plus.',
    choices: [
      {
        label: 'Les chasser avec les chiens', text: 'Il faudra les pister loin dans la forêt.',
        doing: 'piste les sangliers avec les chiens',
        winText: 'Les sangliers sont partis loin dans la montagne : les cultivateurs dorment enfin.',
        loseText: 'Le vieux mâle s’est défendu : un chasseur blessé par ses défenses, et les sangliers toujours là.',
      },
      {
        label: 'Bâtir des murets de pierre sèche', text: 'Pas de chasse : on protège les champs de taro.',
        doing: 'monte des murets de pierre sèche autour des champs de taro',
        winText: 'De beaux murets de pierre : les sangliers peuvent toujours rôder.',
        loseText: 'Les pierres manquaient : les murets attendront.',
      },
    ],
  },
  caravel: {
    icon: '🛶', title: 'Le grand voyage aux étoiles',
    intro: 'Les charpentiers ont lié une grande pirogue double, faite pour la haute mer. Avant son chantier, il faut l’essayer et tracer une première route, guidée par les étoiles.',
    choices: [
      {
        label: 'Longer la côte à la voile', text: 'Prudent : on garde la terre en vue, les étoiles pour guide.',
        doing: 'longe la côte en pirogue double, le navigateur lisant la houle',
        winText: 'La pirogue double a tenu la mer : la côte est connue, les marins sont fiers. Les charpentiers réclament leur chantier.',
        loseText: 'Un grain a déchiré la voile et brisé un espar. Un marin s’est blessé. La pirogue est rentrée à la pagaie.',
      },
      {
        label: 'Prendre le large, cap sur une étoile', text: 'Audacieux : trois nuits hors de vue de la terre.',
        doing: 'file droit sur l’étoile du soir, loin de toute terre',
        winText: 'Cap sur l’étoile, la pirogue double a trouvé des eaux riches et des îles nouvelles. Le village veut son chantier pour en bâtir d’autres !',
        loseText: 'La tempête a repoussé la pirogue : deux marins blessés, mais les deux coques ont tenu.',
      },
    ],
  },
};

/**
 * Les missions racontées à la mahina sans changer de rôle (lot validé par l'auteur le 12 déc. 2026) : même id, mêmes règles,
 * mêmes gains, même déblocage. Seuls changent les textes, et parfois l'icône. Les bêtes ramenées par « Apprivoiser des
 * bêtes » sont des cochons (pas de moutons ni de vaches sur l'île), autant qu'en Europe
 */
export const MAHINA_RETOLD: Record<string, CivMission> = {
  herd: {
    icon: '🐖', title: 'Apprivoiser des bêtes', herd: { sheep: 'pig', cow: 'pig' },
    intro: 'Des cochons à demi sauvages fouillent la lisière, des poules picorent sous les arbres à pain, et des chiens rôdent autour du camp. Si on les gardait près des fares, on aurait de la viande et des œufs toute l’année.',
    choices: [
      {
        label: 'Suivre les cochons dans la plaine', text: 'Long mais sûr : on marche avec la bande de cochons.',
        doing: 'marche avec les cochons jusqu’à ce qu’ils se laissent approcher',
        winText: 'Les cochons ont suivi les chasseurs jusqu’au camp, sans se presser, et les poules derrière eux. Ils fouillent maintenant près des fares.',
        loseText: 'Un orage a éclaté et dispersé la bande. Les chasseurs rentrent bredouilles, mais ils retenteront leur chance.',
      },
      {
        label: 'Bâtir un enclos de bambou en lisière', text: 'On rabat les cochons de la forêt dans un enclos.',
        doing: 'rabat les cochons dans un enclos de bambou',
        winText: 'L’enclos a tenu : les cochons ont été menés au village, et les chiens les gardent déjà.',
        loseText: 'Un vieux verrat a forcé l’enclos et blessé un chasseur. Il se repose au fare.',
      },
      {
        label: 'Attirer les cochons avec des noix de coco', text: 'Rapide mais risqué : les cochons viennent se régaler au bord de l’eau.',
        doing: 'attend, cachée, que les cochons viennent fouiller les noix de coco',
        winText: 'Les noix de coco ont fait merveille : les cochons, doux comme des chiots, ont suivi les chasseurs jusqu’au camp.',
        loseText: 'Un verrat a chargé ! Un chasseur est blessé, et le camp a eu très peur.',
      },
    ],
  },
  flint: {
    icon: '🪨', title: 'La pierre à herminette',
    intro: 'Au pied du volcan, une coulée de basalte noir se fend en belles lames, et la rivière en roule des galets. Avec de bonnes herminettes, tout le monde travaillerait mieux.',
    choices: [
      {
        label: 'Escalader la coulée de basalte', text: 'Les plus belles lames sont en hauteur.',
        doing: 'détache les lames de basalte de la coulée',
        winText: 'Des lames de basalte magnifiques : herminettes et grattoirs pour tout le village.',
        loseText: 'Une pierre a roulé sur la coulée : un grimpeur est blessé.',
      },
      {
        label: 'Ramasser des galets de basalte à la rivière', text: 'Plus petits, mais sans danger.',
        doing: 'trie les galets de basalte sur la berge',
        winText: 'Des galets de basalte, petits mais durs : de bonnes herminettes pour tous.',
        loseText: 'Rien que de la pierre ponce… il faudra chercher ailleurs.',
      },
    ],
  },
  honey: {
    icon: '🥥', title: 'La sève du cocotier',
    intro: 'Les anciens savent tirer du cocotier une sève douce et sucrée. Si l’on apprenait leur secret, on aurait du sirop et du sucre toute l’année.',
    choices: [
      {
        label: 'Grimper au plus vieux cocotier', text: 'La sève y coule fort… mais il est haut, et les fourmis veillent.',
        doing: 'grimpe au vieux cocotier et entaille la tige des fleurs',
        winText: 'La tige entaillée a pleuré toute la nuit : des calebasses de sève sucrée rentrent au camp.',
        loseText: 'Les fourmis rouges gardaient l’arbre : des piqûres en pagaille, un grimpeur gonflé comme une outre.',
      },
      {
        label: 'Suivre les anciens dans la cocoteraie', text: 'Patient : on apprend leurs gestes, arbre après arbre.',
        doing: 'suit les anciens de cocotier en cocotier, calebasses à la main',
        winText: 'Au bout de la cocoteraie, les anciens ont montré chaque geste : la sève coule maintenant près du camp.',
        loseText: 'La sève ne coulait pas cette saison : les calebasses sont restées vides.',
      },
    ],
  },
  seeds: {
    icon: '🌱', title: 'Les boutures de taro',
    intro: 'Au-delà des collines, un village cultive un taro géant dans ses tarodières. Il faudrait en rapporter des boutures.',
    choices: [
      {
        label: 'Partir avec des nattes à échanger', text: 'Le plus long chemin, mais on arrive en amis.',
        doing: 'troque ses nattes tressées contre des boutures de taro',
        winText: 'Les nattes ont fait forte impression : les paniers de boutures sont arrivés. Les tarodières donneront davantage.',
        loseText: 'Les gens des collines ont refusé l’échange. Il faudra revenir avec d’autres présents.',
      },
      {
        label: 'Descendre la rivière jusqu’aux tarodières', text: 'Rapide… si l’on passe les rapides.',
        doing: 'descend la rivière en pirogue jusqu’aux tarodières',
        winText: 'Le courant a porté les pirogues jusqu’au village voisin, et les boutures sont rentrées bien fraîches.',
        loseText: 'Une pirogue a chaviré dans les rapides : un rameur blessé, les boutures perdues.',
      },
      {
        label: 'Couper par le col de la montagne', text: 'Le sentier des cochons sauvages : on pourrait y trouver autre chose.',
        doing: 'franchit le col et ramasse les pierres vertes',
        winText: 'Par le col, on a trouvé les boutures… et des pierres vertes qui sentent le cuivre !',
        loseText: 'Le col était pris dans la brume. Un marcheur s’est blessé en glissant.',
      },
    ],
  },
  pugilat: {
    icon: '🤼', title: 'L’école de lutte',
    intro: 'Un vieux champion, les épaules couvertes de tatouages, enseigne la lutte aux jeunes gens sur le sable. Apprenons de lui : le village rêve déjà d’une arène des champions.',
    choices: [
      {
        label: 'Suivre ses leçons de lutte', text: 'Prises, appuis, chutes : on apprend sans casse.',
        doing: 's’entraîne à la lutte dans le cercle de sable',
        winText: 'Nos jeunes tiennent leurs appuis et renversent leurs aînés : le village veut une arène des champions pour les voir lutter.',
        loseText: 'Une chute mal amortie, une épaule froissée : on rentre penauds.',
      },
      {
        label: 'Lutter contre ses élèves', text: 'De vrais combats, au loin. Plus de gloire, plus de bosses.',
        doing: 'lutte contre les élèves du champion devant la foule',
        winText: 'Trois chutes à une devant toute la vallée ! On parle déjà de bâtir l’arène des champions.',
        loseText: 'Nos lutteurs sont rentrés couverts de bosses : deux blessés.',
      },
    ],
  },
  mine: {
    icon: '⛰️', title: 'La carrière de basalte',
    intro: 'Les tailleurs d’herminettes manquent de bonne pierre. Au cœur de la montagne, dit-on, une veine de basalte bleu sonne comme une cloche.',
    choices: [
      {
        label: 'Ouvrir une carrière dans la falaise', text: 'Du travail de carrier, long et solide.',
        doing: 'fend la falaise et descend les blocs sur des traîneaux',
        winText: 'La carrière a percé la veine : les traîneaux rentrent chargés de basalte, les tailleurs vont chanter.',
        loseText: 'Un éboulement a bloqué la carrière. Un carrier blessé, et seulement quelques blocs.',
      },
      {
        label: 'Explorer la grotte de lave', text: 'On raconte qu’elle cache une veine… et qu’on s’y perd.',
        doing: 'explore la grotte de lave à la lueur des torches',
        winText: 'Au fond de la grotte, une veine de basalte grosse comme une pirogue ! Le village fête ses explorateurs.',
        loseText: 'Les torches se sont éteintes dans la grotte de lave. Deux explorateurs se sont blessés en ressortant.',
      },
      {
        label: 'Troquer la pierre aux tailleurs de l’autre vallée', text: 'Sans danger, mais ils voudront beaucoup de vivres.',
        doing: 'échange des vivres contre les blocs des tailleurs',
        winText: 'Les tailleurs ont échangé leur pierre contre des vivres : il faudra se serrer un peu la ceinture.',
        loseText: 'Les tailleurs n’ont rien voulu échanger : leur pierre partira ailleurs.',
      },
    ],
  },
  brewer: {
    icon: '🥣', title: 'Le maître du kava',
    intro: 'Dans le village voisin, un vieux maître prépare un kava dont on parle sur toutes les îles. S’il nous apprenait la cérémonie, le village aurait son fare des conteurs.',
    choices: [
      {
        label: 'Assister à sa cérémonie', text: 'Une longue route, et un maître qui aime qu’on l’écoute.',
        doing: 'assiste à la cérémonie du kava et boit à la coupe',
        winText: 'Le maître a tout montré, de la racine pilée à la coupe partagée : le premier fare des conteurs peut ouvrir.',
        loseText: 'Le maître n’a rien voulu dire de son secret : le fare des conteurs attendra.',
      },
      {
        label: 'Arracher le kava sauvage au bord de l’eau', text: 'On rapporte les racines d’abord. Le maître viendra goûter.',
        doing: 'arrache les racines de kava sauvage',
        winText: 'Des paniers de racines odorantes : le maître est venu en personne, et le fare des conteurs a ouvert le soir même.',
        loseText: 'Une glissade sur la berge : un cueilleur blessé, les racines perdues.',
      },
    ],
  },
  spice: {
    icon: '🪶', title: 'Le voyage des plumes rouges',
    intro: 'Le but : rapporter des plumes rouges, le trésor des chefs. Une pirogue double troque nattes et herminettes contre les plumes d’une île lointaine, puis revient. Route courte et sûre, ou longue et risquée mais plus riche.',
    choices: [
      {
        label: 'Troquer aux îles proches', text: 'Traversée courte : nattes et herminettes contre des plumes rouges.',
        doing: 'troque nattes et herminettes contre des plumes rouges',
        winText: 'Des paquets de plumes rouges plein les coques : les capes des chefs flamboient, et les marchands sont ravis.',
        loseText: 'Prise dans la brume, la pirogue double a perdu sa route et elle est rentrée à vide.',
      },
      {
        label: 'Pousser jusqu’à l’île lointaine', text: 'Longue route, tempêtes peut-être, mais les plus belles plumes.',
        doing: 'pousse jusqu’à l’île lointaine et charge les coques',
        winText: 'L’île lointaine ! Les coques débordent de plumes rouges et de nacre : le marché du village n’a jamais été aussi animé.',
        loseText: 'Une tempête a pris la pirogue double en chasse : deux marins blessés, la cargaison jetée à la mer.',
      },
    ],
  },
  railway: {
    icon: '🚂', title: 'Le petit train de la canne',
    intro: 'Les planteurs de canne à sucre veulent un petit train pour descendre la récolte jusqu’au village. Des géomètres doivent repérer le meilleur tracé.',
    choices: [
      {
        label: 'Par la plaine, entre les champs de canne', text: 'Le plus long, le plus sûr.',
        doing: 'pose la voie étroite entre les champs de canne',
        winText: 'Le tracé le plus long, mais le plus sûr : les wagons de canne arrivent, et les ouvriers avec eux.',
        loseText: 'Les relevés des géomètres étaient faux : il faudra recommencer.',
      },
      {
        label: 'Percer un tunnel sous le volcan', text: 'Audacieux, et les déblais pourraient rapporter.',
        doing: 'perce le tunnel sous le volcan et sort les déblais',
        winText: 'Le tunnel est percé ! En prime, les déblais regorgent de bonne pierre.',
        loseText: 'Un éboulement sous le volcan : deux ouvriers blessés.',
      },
      {
        label: 'Jeter un pont sur la rivière pour le petit train', text: 'Un ouvrage d’art qu’on viendra voir de loin.',
        doing: 'jette le pont du petit train sur la rivière',
        winText: 'Le pont de fer enjambe la rivière, et le petit train y passe chargé de canne : on vient l’admirer de toutes les îles !',
        loseText: 'Une poutre a glissé du pont : un ouvrier blessé.',
      },
    ],
  },
  coal: {
    title: 'Le charbon du volcan',
    intro: 'Les machines à vapeur ont faim. On murmure qu’une veine de charbon affleure au flanc du volcan, sous les fougères.',
    choices: [
      {
        label: 'Sonder le flanc du volcan', text: 'Des carottages patients, entre les fougères.',
        doing: 'carotte la roche du volcan à la recherche du charbon',
        winText: 'Une belle veine sous les fougères : les paniers rentrent pleins.',
        loseText: 'Rien que de la roche volcanique.',
      },
      {
        label: 'Descendre dans le tunnel de lave', text: 'Plus riche, plus dangereux.',
        doing: 'descend dans le tunnel de lave, torche au poing',
        winText: 'Le tunnel de lave cachait une veine énorme !',
        loseText: 'Une poche de gaz s’est enflammée : un prospecteur blessé.',
      },
    ],
  },
  motorcar: {
    icon: '🏎️', title: 'La course de la route côtière',
    intro: 'Un ingénieur de passage a monté une drôle de voiture à moteur. Il cherche une équipe pour la mener à la grande course, tout autour du lagon par la route côtière.',
    choices: [
      {
        label: 'Rouler prudemment autour du lagon', text: 'Finir la course, c’est déjà la gagner.',
        doing: 'prépare la voiture et file sur la route côtière',
        winText: 'La voiture franchit la ligne sous les vivats, au bout du lagon : l’ingénieur ouvre une usine au village, et les premières automobiles remplacent les charrettes à bras.',
        loseText: 'Une roue cassée dans le sable : la voiture rentre en remorque.',
      },
      {
        label: 'Pousser la machine à fond sur la côte', text: 'La victoire, ou le fossé.',
        doing: 'pousse la voiture à fond sur la route côtière',
        winText: 'Première sur la ligne ! Toutes les îles parlent de la voiture du village : une usine automobile s’y installe, et les charrettes cèdent la route aux autos.',
        loseText: 'Un tête-à-queue dans un virage au-dessus des vagues : le pilote est blessé.',
      },
    ],
  },
  // (une première version : le chef dessine le deltaplane et précisera le texte)
  flight: {
    icon: '🪁', title: 'Le deltaplane de bambou',
    intro: 'Des jeunes gens ont lié une grande aile de bambou tendue de tapa. Ils veulent planer jusqu’au lagon. Il leur faut des bras pour la porter, et du cran pour s’y suspendre.',
    choices: [
      {
        label: 'S’élancer de la dune, face au vent du large', text: 'Par temps calme, au ras de la plage.',
        doing: 'porte l’aile de bambou en haut de la dune et guette la brise',
        winText: 'L’aile de tapa glisse au-dessus du village sous les applaudissements : un terrain d’envol s’ouvre, d’autres ailes y viendront.',
        loseText: 'Un coup de vent a couché l’aile sur le sable : un poignet foulé.',
      },
      {
        label: 'Décoller de la falaise, dans les vents de la montagne', text: 'Plus haut, plus loin, plus risqué.',
        doing: 'hisse l’aile de bambou en haut de la falaise et guette le vent',
        winText: 'L’aile a survolé toute l’île, et de là-haut on a repéré une veine de pierre. Le terrain d’envol ouvre ses portes.',
        loseText: 'Atterrissage dans les rochers : un pilote blessé.',
      },
    ],
  },
  oil: {
    title: 'L’or noir du lagon',
    intro: 'Un pêcheur a vu un liquide noir remonter à la surface du lagon, près des rochers. S’il y a là du pétrole, un ingénieur viendra bâtir une raffinerie au village : on en tirera le carburant des futures automobiles.',
    choices: [
      {
        label: 'Forer un trou d’essai sur la grève', text: 'Court et sans danger.',
        doing: 'fore un trou d’essai là où le brut suinte sur la grève',
        winText: 'Le pétrole jaillit sur la grève ! L’ingénieur promet sa raffinerie : bâtissez-la, avec des puits de pétrole sur les taches sombres.',
        loseText: 'Rien que de l’eau saumâtre : il faudra forer ailleurs.',
      },
      {
        label: 'Suivre les suintements jusqu’à l’autre rive', text: 'Plus loin, un gisement plus riche.',
        doing: 'suit les suintements jusqu’à l’autre rive et fore au cœur du gisement',
        winText: 'Un geyser de pétrole sur l’autre rive ! Toutes les îles en parlent, et l’ingénieur promet sa raffinerie au village.',
        loseText: 'Le trépan s’est brisé sur le corail : un foreur blessé à la main.',
      },
    ],
  },
};

/** Toutes les missions qui ont leurs textes mahina : les cinq remplacées, puis celles racontées autrement */
export const MAHINA_TOLD: Record<string, CivMission> = { ...MAHINA_MISSIONS, ...MAHINA_RETOLD };

/** Les imprévus propres à ces missions, racontés à la mahina (mêmes options, dans le même ordre, mêmes effets) */
/** `herd` : les bêtes que rapporte une option (`bonus`), changées d'espèce comme celles des missions */
export interface CivEventText { title: string; text: string; options: { label: string; text: string }[]; herd?: Partial<Record<HerdKind, HerdKind>> }
export const MAHINA_EVENTS: Record<string, CivEventText> = {
  tusks: {
    title: 'Le grand moa frappe',
    text: 'Le plus grand moa a vu les chasseurs : il se dresse de toute sa hauteur… et fonce droit sur eux, le pied levé !',
    options: [
      { label: 'Se jeter derrière les rochers', text: 'Tout le monde s’est jeté derrière les rochers : le grand moa est passé en trombe, sans toucher personne.' },
      { label: 'Serrer les rangs, armes pointées', text: 'Serrés en hérisson, armes pointées : le grand moa a pilé net, puis fait demi-tour en sifflant.' },
      { label: 'Tenir bon en criant plus fort que lui', text: 'On a tenu bon en criant à pleins poumons : le grand moa a fait demi-tour… à deux pas des chasseurs.' },
    ],
  },
  blizzard: {
    title: 'Une averse tropicale',
    text: 'Le vent tourne et une pluie chaude tombe à verse : on ne voit plus les moa, et leurs traces s’effacent dans la boue.',
    options: [
      { label: 'Se serrer sous les nattes autour du feu', text: 'Serrés sous les nattes autour du feu, on a laissé passer l’averse.' },
      { label: 'Suivre les traces avant qu’elles s’effacent', text: 'On a suivi les grandes traces dans la boue fraîche : les moa n’étaient pas loin.' },
    ],
  },
  bones: {
    title: 'Des ossements au pied de la falaise',
    text: 'Des os rongés et des boucliers brisés jonchent le pied de la falaise : d’autres sont venus avant vous…',
    options: [
      { label: 'Fouiller les boucliers brisés', text: 'Sous les os, de bonnes pierres à tailler.' },
      { label: 'Serrer les rangs, boucliers levés', text: 'Boucliers levés, rangs serrés : la troupe a avancé sans trembler.' },
      { label: 'Avancer sans un regard', text: 'On a enjambé les os sans un mot.' },
    ],
  },
  flames: {
    title: 'Le Pouākai fond sur la troupe',
    text: 'Le Pouākai déploie ses ailes immenses : il fond du haut de sa falaise, serres en avant, dans un tourbillon de poussière !',
    options: [
      { label: 'Lever les boucliers', text: 'Les serres ont griffé les boucliers sans les percer.' },
      { label: 'Se jeter derrière les rochers', text: 'Tout le monde s’est jeté derrière les rochers : l’aigle est passé au-dessus des têtes.' },
      { label: 'Charger sous ses ailes', text: 'On a chargé sous ses ailes, dans la poussière et les plumes.' },
    ],
  },
  gaze: {
    title: 'Le regard de la raie géante',
    text: 'La raie géante remonte au milieu des nageurs et les regarde. Une lumière pâle l’entoure. Personne n’ose bouger.',
    options: [
      { label: 'Tendre la main sans bruit', text: 'On a tendu la main sans un bruit, immobiles dans l’eau.' },
      { label: 'Baisser la tête et la saluer', text: 'On a baissé la tête et salué la raie géante. Le village ne parle que de ce moment.' },
    ],
  },
  // les sources chaudes (mission commune) : des cochons sauvages à la place des cerfs
  deer: {
    title: 'Des cochons sauvages à la source',
    text: 'Une petite bande de cochons sauvages descend se vautrer dans l’eau chaude, sans se soucier de l’équipe.',
    options: [
      { label: 'Les regarder en silence', text: 'On a regardé les cochons se vautrer sans faire un bruit : un moment drôle et paisible.' },
      { label: 'Les chasser pour la viande', text: 'Une chasse rapide : de la viande pour le retour.' },
      { label: 'Les faire fuir', text: 'Un grand cri, et les cochons ont détalé dans la fougère.' },
    ],
  },
  // dans l'aire du Pouākai et les grottes des îles : des oiseaux de mer qui nichent dans les rochers, pas des chauves-souris
  bats: {
    title: 'Une nuée d’oiseaux de mer',
    text: 'Un grand battement d’ailes : des centaines d’oiseaux de mer jaillissent des rochers en criant !',
    options: [
      { label: 'Se coucher entre les rochers', text: 'Couchés entre les rochers, on a laissé passer la nuée blanche.' },
      { label: 'Agiter les torches vers la nuée', text: 'Les torches agitées ont chassé les oiseaux vers la mer.' },
      { label: 'Foncer à travers les ailes', text: 'On a foncé à travers les ailes et les cris, les bras devant les yeux.' },
    ],
  },
  // ---- la mission des bêtes (lot 3 du 13 déc. 2026) : des cochons à la place du bélier, de l'agneau et de l'aurochs ----
  ram: {
    title: 'La vieille truie de tête', herd: { sheep: 'pig' },
    text: 'Une vieille truie mène la bande, et grogne en baissant la tête dès qu’on approche.',
    options: [
      { label: 'Lui tendre une noix de coco ouverte', text: 'Une noix de coco ouverte, et la vieille truie s’est laissé gratter le dos.' },
      { label: 'La mener à la corde', text: 'Une corde de bourre au cou, la truie a suivi… et toute la bande derrière elle.' },
      { label: 'La laisser filer', text: 'On a laissé partir la vieille truie, et la bande s’est un peu dispersée.' },
    ],
  },
  lamb: {
    title: 'Un porcelet dans les ronces', herd: { sheep: 'pig' },
    text: 'Un porcelet s’est pris dans un fourré d’épines et couine à fendre l’âme. Sa mère tourne autour, affolée.',
    options: [
      { label: 'Le libérer doucement', text: 'Libéré des épines, le porcelet ne nous a plus quittés.' },
      { label: 'Laisser la mère s’en charger', text: 'La truie a fini par tirer son petit des épines.' },
    ],
  },
  bull: {
    title: 'Le grand verrat', herd: { cow: 'pig' },
    text: 'Un verrat énorme, défenses en avant, fouille le sol près des noix de coco et souffle bruyamment.',
    options: [
      { label: 'Rester cachés jusqu’à ce qu’il se calme', text: 'Cachés dans les fougères, on a attendu que le grand verrat se calme.' },
      { label: 'Le mener à la corde', text: 'Une corde passée au cou : le grand verrat a suivi, doux comme un chiot.' },
      { label: 'Le chasser à grands cris', text: 'Le verrat a détalé à nos cris… et les cochons l’ont suivi un moment.' },
    ],
  },
  // le petit train de la canne : des cochons sur le tracé, pas des vaches
  cows: {
    title: 'Des cochons sur le tracé',
    text: 'Des cochons fouillent en plein sur le tracé de la voie, et ne comptent pas bouger.',
    options: [
      { label: 'Attendre qu’ils passent', text: 'On a attendu que les cochons finissent de fouiller.' },
      { label: 'Les mener plus loin', text: 'On a mené les cochons un peu plus loin, sous les cocotiers.' },
      { label: 'Faire siffler la locomotive', text: 'Un coup de sifflet : les cochons ont détalé en couinant, et tout le chantier a ri.' },
    ],
  },
  // pas de loups sur l'île : des chiens à demi sauvages
  wolves: {
    title: 'Des chiens sauvages rôdent',
    text: 'Des silhouettes fauves tournent autour de l’équipe : une bande de chiens à demi sauvages, qui garde ses distances… pour l’instant.',
    options: [
      { label: 'Monter la garde, armes en main', text: 'Les veilleurs armés ont tenu la bande à distance, et elle a fini par filer.' },
      { label: 'Allumer un grand feu', text: 'Un grand feu bien nourri : les chiens n’ont pas osé approcher.' },
      { label: 'Plier bagage sur-le-champ', text: 'On a plié bagage en vitesse, les chiens sur les talons.' },
    ],
  },
  pack: {
    title: 'Les traces des sangliers',
    text: 'Les traces sont fraîches, et deux autres sangliers sortent des fourrés : le vieux mâle n’est pas seul, toute la harde est là.',
    options: [
      { label: 'Les traquer armes à la main', text: 'Armes au poing, on a acculé la harde au fond du vallon.' },
      { label: 'Poser des pièges', text: 'Les pièges de corde ont fait le reste.' },
      { label: 'Suivre les traces sans bruit', text: 'On a suivi la harde sans un bruit.' },
    ],
  },
};

/**
 * Les bêtes que rapportent les imprévus (`bonus`), changées d'espèce dans une partie mahina (`herd` de `MAHINA_EVENTS`), par
 * un accesseur comme celui des missions
 */
export function installCivEvents(events: { id: string; options: { bonus?: Effect[] }[] }[]) {
  for (const e of events) {
    const sw = MAHINA_EVENTS[e.id]?.herd;
    if (!sw) continue;
    for (const o of e.options) {
      const eu = o.bonus;
      if (!eu) continue;
      const mh: Effect[] = eu.map((x) => (x.t === 'herd' ? { ...x, kinds: x.kinds.map((k) => sw[k] ?? k) } : x));
      Object.defineProperty(o, 'bonus', { enumerable: true, configurable: true, get: () => (mahina() ? mh : eu) });
    }
  }
}

/** Les savoir-faire et trophées de ces missions, nommés à la mahina (`effectSummary`) */
export const MAHINA_PERKS: Record<string, string> = {
  furs: 'plumes de moa : des capes de plumes pour tout le camp',
  dragon: 'le trésor du Pouākai : sa légende court sur toutes les îles',
  stag: 'le grand tapa de la raie géante : un trophée à l’entrée de la place',
  caravel: 'la pirogue double a tenu la mer : le chantier naval est ouvert',
  seeds: 'boutures de taro : champs +30 %',
  spices: 'les plumes rouges de l’île lointaine parent les fêtes : chaque taverne +2 bien-être',
};

/** Les noms courts des savoir-faire (« Débloque : … » sur la carte de la mission, `legacy.ts`), nommés à la mahina */
export const MAHINA_LEGACY: Record<string, string> = { spices: 'plumes rouges' };

/** La partie en cours est-elle mahina ? */
export const mahina = () => currentCiv() === 'polynesiens';

/**
 * Ce qui reste aux Européens (décision de l'auteur, 12 déc. 2026) : la troupe de jongleurs du carrefour et son cirque. Dans
 * une partie mahina, ni la mission ni le bâtiment ne sont proposés. Un cirque déjà bâti dans une ancienne partie reste, avec
 * sa parade, et une équipe déjà en route revient
 */
export const EUROPE_ONLY_MISSIONS: ReadonlySet<string> = new Set(['fair']);
export const EUROPE_ONLY_KINDS: ReadonlySet<string> = new Set(['circus']);
/** Cette mission est-elle cachée au peuple joué ? */
export const hiddenMission = (id: string) => mahina() && EUROPE_ONLY_MISSIONS.has(id);
/** Ce bâtiment est-il caché au peuple joué ? */
export const hiddenKind = (k: string) => mahina() && EUROPE_ONLY_KINDS.has(k);

/** L'équivalent mahina de cette mission, si la partie est mahina et qu'elle en a un */
export function civMission(id: string): CivMission | null {
  return mahina() ? MAHINA_TOLD[id] ?? null : null;
}

/**
 * Les champs du jeu (pas des textes) qui changent avec le peuple : la pastille, le lieu de la raie géante (en mer, au lieu
 * de la forêt du cerf blanc) et l'espèce des bêtes ramenées. Appelée une fois par `missions.ts`, sur ses missions : un
 * accesseur rend la valeur du peuple
 */
export function installCivMissions(missions: Mission[]) {
  const field = <T extends object>(o: T, f: keyof T, alt: () => unknown) => {
    const eu = o[f];
    Object.defineProperty(o, f, { enumerable: true, configurable: true, get() { const v = alt(); return v === undefined ? eu : v; } });
  };
  for (const m of missions) {
    const cm = MAHINA_TOLD[m.id];
    if (!cm) continue;
    if (cm.icon) field(m, 'icon', () => (mahina() ? cm.icon : undefined));
    for (const c of m.choices as Choice[]) {
      if (cm.dest) field(c, 'dest', () => (mahina() ? cm.dest : undefined));
      if (cm.sea !== undefined) field(c, 'sea', () => (mahina() ? cm.sea : undefined));
      if (cm.herd) {
        // (un seul tableau changé par choix : les vues qui le gardent le retrouvent à l'identique)
        const sw = cm.herd, mahinaWin: Effect[] = c.win.map((e) => (e.t === 'herd' ? { ...e, kinds: e.kinds.map((k) => sw[k] ?? k) } : e));
        field(c, 'win', () => (mahina() ? mahinaWin : undefined));
      }
    }
  }
}
