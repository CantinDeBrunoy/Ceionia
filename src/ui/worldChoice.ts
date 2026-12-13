import { tr } from '../i18n';
import { currentCiv } from '../civ';
import type { Way, WayState } from '../sim/crossroads';
import { hudPic } from './pics';
import { pirateWay, worldWayPic } from './ways';

/** Ce que la carte demande au jeu */
export interface WorldChoiceHost {
  click(): void;
  /** où en sont les deux voies (voir `sim/crossroads.ts`) */
  ways(): { hell: WayState; world: WayState };
  /** « Les Enfers » : le portail s'ouvre, le joueur affronte les démons */
  hell(): void;
  /** « Explorer le monde » : la cinématique, puis le monde agrandi */
  world(): void;
  /** « Ni l'un ni l'autre » : on reste sur son île (le grand choix est fait) */
  neither(): void;
  /**
   * les démons ont volé le bâton du fondateur (et il n'est pas encore repris) : la voie des Enfers devient « Reprendre le
   * bâton ». Sur la place, elle dit la menace qui gronde dessous : le vol se joue quand on la prend (voir `docs/lore-enfers.md`)
   */
  staffLost(): boolean;
}

/**
 * La carte du grand choix, à la fin de l'Antiquité (au passage au Médiéval, ou au chargement d'une partie qui l'a passé sans
 * l'avoir vue) : une seule fois par partie, trois réponses. « Les Enfers » ouvre le portail et lance le volet PvE ;
 * « Explorer le monde » agrandit la carte à l'archipel ; « Ni l'un ni l'autre » garde la partie telle quelle. Rien n'est
 * exclusif : la voie non prise se lance plus tard depuis l'onglet « Grands choix » des expéditions, qui rouvre cette carte sur une
 * seule voie (`show(way)` : la voie et « Pas maintenant »). Même habillage que la carte du portail (`portalChoice.ts`)
 */
export class WorldChoice {
  private el: HTMLElement;

  constructor(root: HTMLElement, private host: WorldChoiceHost) {
    this.el = document.createElement('div');
    this.el.id = 'worldChoice';
    this.el.className = 'panel';
    this.el.style.display = 'none';
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-a]');
      const a = b?.dataset.a;
      if (!a || b.disabled) return;
      this.host.click();
      this.hide();
      if (a === 'hell') this.host.hell();
      else if (a === 'world') this.host.world();
      else if (a === 'neither') this.host.neither();
    });
    root.append(this.el);
  }

  get visible() { return this.el.style.display !== 'none'; }

  /** Ouvre la carte : le grand choix (sans `way`), ou une seule voie à prendre (depuis l'onglet des expéditions) */
  show(way?: Way) {
    this.el.innerHTML = way ? this.single(way) : this.grand();
    this.el.classList.toggle('grand', !way);
    this.el.classList.toggle('hellOne', way === 'hell');
    this.el.style.display = '';
  }

  hide() { this.el.style.display = 'none'; }

  /** Les trois réponses : les deux voies en tuiles illustrées, puis « Ni l'un ni l'autre » sur toute la largeur */
  private grand() {
    const ways = this.host.ways(), lost = this.host.staffLost(), mah = currentCiv() === 'polynesiens';
    const tile = (a: Way, img: string, icon: string, title: string, text: string, none: string) => {
      const off = ways[a] === 'none';
      return `<button data-a="${a}" class="wcWay ${a}"${off ? ' disabled' : ''}><img src="${img}" alt="" draggable="false"><span class="wcT">${hudPic(icon, 26)}<b>${title}</b></span><small>${off ? none : text}</small></button>`;
    };
    return `<button class="x wcX" data-a="close" aria-label="${tr('Fermer')}" title="${tr('Fermer : la carte se rouvre depuis la condition de l’âge suivant')}">✕</button>
      <h4>${tr('Le grand choix')}</h4>
      <p class="pcSub">${lost ? (mah ? tr('Le Temps des Chefferies s’achève, et le bâton du fondateur a disparu sous terre. Quelle voie pour votre peuple ?') : tr('L’Antiquité s’achève, et le bâton du fondateur a disparu sous terre. Quelle voie pour votre peuple ?')) : (mah ? tr('Le Temps des Chefferies s’achève. Quelle voie pour votre peuple ?') : tr('L’Antiquité s’achève. Quelle voie pour votre peuple ?'))}</p>
      <div class="wcWays">
        ${lost ? tile('hell', './ui/portail.webp', 'militaire', tr('Reprendre le bâton'), tr('Les démons l’ont emporté aux Enfers. Le portail de l’île au large s’ouvre : une petite troupe part le reprendre.'), tr('Cette carte n’a pas d’île du portail.'))
          : tile('hell', './ui/portail.webp', 'militaire', tr('Les Enfers'), tr('Sous la grande place, la terre gronde. Le portail de l’île au large s’ouvre : une petite troupe passe aussitôt chez les démons.'), tr('Cette carte n’a pas d’île du portail.'))}
        ${pirateWay() ? tile('world', worldWayPic(), 'boussole', tr('Affronter les pirates'), tr('Les Écumeurs de Coque-Noire pillent les Septi. Prenez la mer pour les défendre : la carte s’agrandit.'), tr('Ce monde ne peut plus s’agrandir.'))
          : tile('world', worldWayPic(), 'boussole', tr('Explorer le monde'), tr('La carte s’agrandit : au-delà de l’horizon, deux grandes îles et leurs peuples.'), tr('Ce monde ne peut plus s’agrandir.'))}
      </div>
      <small class="pcNote">${lost ? (mah ? tr('Il faut choisir pour passer à l’Âge des Grands Voyages. Rien n’est définitif : le bâton attendra aux Enfers, et l’autre voie restera ouverte.') : tr('Il faut choisir pour passer au Médiéval. Rien n’est définitif : le bâton attendra aux Enfers, et l’autre voie restera ouverte.')) : (mah ? tr('Il faut choisir pour passer à l’Âge des Grands Voyages. Rien n’est définitif : l’autre voie restera ouverte.') : tr('Il faut choisir pour passer au Médiéval. Rien n’est définitif : l’autre voie restera ouverte.'))}</small>
      <div class="pcBtns"><button data-a="neither" class="pcNo">${hudPic('village', 34)}<span><b>${tr('Ni l’un ni l’autre')}</b><small>${tr('rester sur mon île et bâtir en paix')}</small></span></button></div>`;
  }

  /** Une seule voie, prise plus tard : son illustration, ce qu'elle fait, et « Pas maintenant » */
  private single(way: Way) {
    const choice = (a: string, cls: string, icon: string, title: string, sub: string) => `<button data-a="${a}" class="${cls}">${hudPic(icon, 34)}<span><b>${title}</b><small>${sub}</small></span></button>`;
    const later = choice('later', 'pcNo', 'village', tr('Pas maintenant'), tr('rester sur mon île'));
    const lost = way === 'hell' && this.host.staffLost();
    if (way === 'hell') return `<img class="pcDio" src="./ui/portail.webp" alt="" draggable="false">
      <h4>${lost ? tr('Reprendre le bâton') : tr('Les Enfers')}</h4>
      <p class="pcSub">${tr('Ouvrir le portail de l’île au large ?')}</p>
      <div class="pcHow"><p>${lost ? tr('Les démons gardent le bâton du fondateur au fond des Enfers, aux mains de leur roi. Une petite troupe passe aussitôt, avec un camp et une caserne pour en recruter d’autres.') : tr('Sous la grande place, la terre gronde autour du bâton du fondateur. Des démons rôdent de l’autre côté. Une petite troupe passe aussitôt, avec un camp et une caserne pour en recruter d’autres.')}</p></div>
      <div class="pcBtns">${choice('hell', 'pcGo', 'militaire', tr('Ouvrir le portail'), tr('Enfers, base, royaume'))}${later}</div>`;
    if (pirateWay()) return `<img class="pcDio" src="${worldWayPic()}" alt="" draggable="false">
      <h4>${tr('Affronter les pirates ?')}</h4>
      <p class="pcSub">${tr('Les Écumeurs de Coque-Noire pillent les Septi.')}</p>
      <div class="pcHow"><p>${tr('Le monde s’agrandit : votre île reste telle quelle, et la mer s’ouvre sur l’île des pirates, celle des Septi et quelques îlots.')}</p></div>
      <div class="pcBtns">${choice('world', 'pcGo', 'boussole', tr('Affronter les pirates'), tr('prendre la mer pour défendre les Septi'))}${later}</div>`;
    return `<img class="pcDio" src="${worldWayPic()}" alt="" draggable="false">
      <h4>${tr('Explorer le monde ?')}</h4>
      <p class="pcSub">${tr('Au-delà de l’horizon, d’autres îles et d’autres peuples.')}</p>
      <div class="pcHow"><p>${tr('Le monde s’agrandit : votre île reste telle quelle, et la mer s’ouvre sur deux grandes îles, chacune avec son peuple, et quelques îlots.')}</p></div>
      <div class="pcBtns">${choice('world', 'pcGo', 'boussole', tr('Explorer le monde'), tr('de nouvelles terres à découvrir'))}${later}</div>`;
  }
}
