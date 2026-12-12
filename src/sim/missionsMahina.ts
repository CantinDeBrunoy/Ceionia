import { currentCiv } from '../civ';
import type { Choice, DestKind, Mission } from './missions';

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
export interface CivMission { icon: string; title: string; intro: string; choices: CivChoiceText[]; dest?: DestKind; sea?: boolean }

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
    icon: '🐋', title: 'La raie géante du lagon', dest: 'river', sea: true,
    intro: 'Une raie immense, large comme une pirogue, glisse dans le lagon. Les anciens disent qu’elle porte chance au village qui la prend. La conque sonne.',
    choices: [
      {
        label: 'La poursuivre en pirogue', text: 'Audacieux : on la rabat vers le récif, puis on plonge l’affronter, harpon au poing.',
        doing: 'plonge autour de la raie géante, harpons au poing',
        winText: 'Les chasseurs l’ont encerclée à la nage contre le récif : la raie géante est prise ! On la remorque jusqu’à la pirogue. Sa grande peau séchera à l’entrée de la place.',
        loseText: 'D’un coup d’aile, la raie géante a filé sous le récif. On a repêché un chasseur blessé, la main entaillée sur le corail.',
      },
      {
        label: 'La guetter au-dessus du corail', text: 'Prudent : on l’attend sans bruit, prêts à plonger.',
        doing: 'guette la raie géante sans bruit, prêt à plonger',
        winText: 'Au petit matin, la raie géante est venue glisser sous la pirogue : tous ont plongé d’un coup et l’ont prise. Sa grande peau séchera à l’entrée de la place.',
        loseText: 'La raie géante a senti la pirogue et s’est éloignée sans hâte. On l’a vue, au moins.',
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

/** Les imprévus propres à ces missions, racontés à la mahina (mêmes options, dans le même ordre, mêmes effets) */
export interface CivEventText { title: string; text: string; options: { label: string; text: string }[] }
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
    text: 'La raie géante remonte au milieu des chasseurs et les fixe. Une lumière pâle l’entoure. Personne n’ose bouger.',
    options: [
      { label: 'Lever le harpon sans bruit', text: 'On a levé le harpon sans un bruit, couchés au fond de la pirogue.' },
      { label: 'Baisser les harpons et la saluer', text: 'On a baissé les harpons et salué la raie géante. Le village ne parle que de ce moment.' },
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

/** Les savoir-faire et trophées de ces missions, nommés à la mahina (`effectSummary`) */
export const MAHINA_PERKS: Record<string, string> = {
  furs: 'plumes de moa : des capes de plumes pour tout le camp',
  dragon: 'le trésor du Pouākai : sa légende court sur toutes les îles',
  stag: 'la peau et le dard de la raie géante : un trophée à l’entrée de la place',
  caravel: 'la pirogue double a tenu la mer : le chantier naval est ouvert',
};

/** La partie en cours est-elle mahina ? */
export const mahina = () => currentCiv() === 'polynesiens';

/** L'équivalent mahina de cette mission, si la partie est mahina et qu'elle en a un */
export function civMission(id: string): CivMission | null {
  return mahina() && id in MAHINA_MISSIONS ? MAHINA_MISSIONS[id as SwappedId] : null;
}

/**
 * Les champs du jeu (pas des textes) qui changent avec le peuple : la pastille, et le lieu de la raie géante (en mer, au lieu
 * de la forêt du cerf blanc). Appelée une fois par `missions.ts`, sur ses missions : un accesseur rend la valeur du peuple
 */
export function installCivMissions(missions: Mission[]) {
  const field = <T extends object>(o: T, f: keyof T, alt: () => unknown) => {
    const eu = o[f];
    Object.defineProperty(o, f, { enumerable: true, configurable: true, get() { const v = alt(); return v === undefined ? eu : v; } });
  };
  for (const m of missions) {
    const cm = (MAHINA_MISSIONS as Record<string, CivMission>)[m.id];
    if (!cm) continue;
    field(m, 'icon', () => (mahina() ? cm.icon : undefined));
    for (const c of m.choices as Choice[]) {
      if (cm.dest) field(c, 'dest', () => (mahina() ? cm.dest : undefined));
      if (cm.sea !== undefined) field(c, 'sea', () => (mahina() ? cm.sea : undefined));
    }
  }
}
