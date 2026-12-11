import { tr } from '../i18n';
import { portrait } from './citizenCard';
import { ic } from './icons';
import { pic } from './pics';
import { DAMARIS_ID, GIANT_ID, damarisLook } from '../render/giantTree';
import type { UIHost } from './ui';

/**
 * Les fiches du grand arbre et de Damaris (un clic avec l'outil Voir, dans la même carte que celle d'un habitant) : elles ne
 * sont pas des habitants du village, leurs identifiants sont négatifs (`DAMARIS_ID`, `GIANT_ID`, `render/giantTree.ts`).
 * Dans une partie mahina, le grand arbre est une chute d'eau (`render/giantFalls.ts`) : les fiches en parlent
 */

/** Une partie mahina : la vue dessine la chute d'eau à la place du grand camphrier */
const isFalls = (h: UIHost) => h.giantView.waterfall;

/** Ce que dit Damaris, selon ce qu'elle fait */
function damarisSays(h: UIHost): string {
  const d = h.giantView.doing();
  if (d === 'night') return isFalls(h) ? tr('On est bien, au bord de l’eau. Captain dort déjà.') : tr('On est bien, contre le vieil arbre. Captain dort déjà.');
  if (d === 'hop') return tr('Doucement, Captain, tu vas me faire tomber !');
  if (d === 'lap') return tr('Attrape-moi si tu peux !');
  if (d === 'cheer') return tr('Bravo, mon grand !');
  if (d === 'wait') return tr('Prêt ? Assis… Attends…');
  return tr('Va chercher, Captain !');
}

/** Ce qu'on dit du grand arbre, selon la saison */
const SEASON_LINE = ['Ses jeunes feuilles brillent au soleil.', 'Son ombre est la plus fraîche de l’île.', 'Ses feuilles tombent en pluie dorée.', 'La neige s’accroche à ses branches.'];
/** Ce qu'on dit de la chute d'eau, selon la saison du lagon (sortie des pluies, saison sèche, son cœur, saison des pluies) */
const FALLS_LINE = ['Gonflée par les dernières pluies, elle gronde encore.', 'Son bassin est le plus frais de l’île.', 'Même au cœur de la saison sèche, elle ne tarit pas.', 'Les pluies la font gronder jour et nuit.'];

/** La fiche de Damaris ou du grand arbre (null : ce n'en est pas une, ou l'arbre n'est pas là) */
export function giantCard(h: UIHost, id: number): { key: string; html: string } | null {
  const v = h.giantView;
  if (!v.present || (id !== DAMARIS_ID && id !== GIANT_ID)) return null;
  const close = `<button class="x" data-act="close" title="${tr('Fermer (Échap)')}" aria-label="${tr('Fermer')}">${ic('close', 16, 2)}</button>`;
  if (id === DAMARIS_ID) {
    const age = h.sim.age, says = damarisSays(h), followed = h.citizenCam === id;
    const toy = v.withStick ? tr('le bâton') : tr('la balle');
    const key = `dam|${age}|${says}|${followed}`;
    const html = `<div class="ihead"><div class="xth">${portrait(damarisLook(), age, false)}</div><div class="grow"><h4>Damaris</h4><small class="xsub">${isFalls(h) ? tr('Joue avec son chien près de la chute d’eau') : tr('Joue avec son chien sous le grand arbre')}</small></div>${close}</div>
    <blockquote class="cwish t-good">« ${says} »</blockquote>
    <p class="stat">${ic('heart', 14, 2)} ${tr('Captain, son chien, ne se lasse jamais de courir après {toy}. Il le rapporte toujours, couvert de bave.', { toy })}</p>
    <p class="stat">${ic('eye', 14, 2)} ${tr('Elle ne travaille pas au village et ne compte pas parmi ses habitants. Elle a mieux à faire.')}</p>
    <div class="acts xacts"><button data-act="follow" class="${followed ? '' : 'primary'}">${ic('eye', 16, 2)} ${tr(followed ? 'Ne plus suivre' : 'Suivre')}</button><button data-act="pick:${GIANT_ID}">${isFalls(h) ? `${ic('drop', 16, 2)} ${tr('La chute d’eau')}` : `${ic('tree', 16, 2)} ${tr('Le grand arbre')}`}</button></div>`;
    return { key, html };
  }
  if (isFalls(h)) {
    const season = h.time.season;
    const html = `<div class="ihead"><div class="xth">${pic('💧', 56)}</div><div class="grow"><h4>${tr('La chute d’eau')}</h4><small class="xsub">${tr('Une cascade sur la falaise de basalte')}</small></div>${close}</div>
    <blockquote class="cwish t-good">« ${tr('Personne ne sait d’où vient son eau.')} »</blockquote>
    <p class="stat">${ic(['spring', 'sun', 'sun', 'drop'][season] ?? 'drop', 14, 2)} ${tr(FALLS_LINE[season] ?? FALLS_LINE[1])}</p>
    <p class="stat">${ic('leaf', 14, 2)} ${tr('Des fougères géantes poussent dans sa bruine. Le soir, les lucioles dansent sur le bassin.')}</p>
    <p class="stat">${ic('alert', 14, 2)} ${tr('On ne peut ni bâtir, ni tracer de route autour de son bassin.')}</p>
    <div class="acts xacts"><button data-act="pick:${DAMARIS_ID}" class="primary">${ic('eye', 16, 2)} ${tr('Damaris et Captain')}</button></div>`;
    return { key: `falls|${season}`, html };
  }
  const season = h.time.season;
  const key = `giant|${season}`;
  const html = `<div class="ihead"><div class="xth">${pic('🌳', 56)}</div><div class="grow"><h4>${tr('Le grand arbre')}</h4><small class="xsub">${tr('Un très vieux camphrier')}</small></div>${close}</div>
    <blockquote class="cwish t-good">« ${tr('Personne ne sait depuis quand il est là.')} »</blockquote>
    <p class="stat">${ic(['spring', 'sun', 'leaf', 'snowflake'][season] ?? 'leaf', 14, 2)} ${tr(SEASON_LINE[season] ?? SEASON_LINE[1])}</p>
    <p class="stat">${ic('rope', 14, 2)} ${tr('Une corde de paille tressée entoure son tronc. Personne ne se souvient de qui l’a nouée.')}</p>
    <p class="stat">${ic('alert', 14, 2)} ${tr('On ne peut ni le raser, ni bâtir sous ses branches.')}</p>
    <div class="acts xacts"><button data-act="pick:${DAMARIS_ID}" class="primary">${ic('eye', 16, 2)} ${tr('Damaris et Captain')}</button></div>`;
  return { key, html };
}
