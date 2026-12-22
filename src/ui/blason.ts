import { currentCiv } from '../civ';
import { tr } from '../i18n';
import {
  Blason, BlasonColor, BLASON_COLORS, COLOR_KEYS, COLOR_NAME, CIV_EMBLEMS, EMBLEM_NAME, EMBLEM_PATH, EMBLEM_HOLE, CIV_SHAPES, SHAPE_NAME,
  emblemSvg, flagSvg, hex, randomBlason, ISLE_MAX, randomIsleName, readIsleName,
} from '../sim/blason';
import { ic } from './icons';
import { menuPop } from './menu';

/**
 * Un soldat de face aux couleurs du blason : casque et cotte de mailles d'acier (ils ne changent pas), tabard de la couleur
 * principale à l'emblème, bouclier, panache et ceinture de la couleur de l'emblème
 */
export function soldierSvg(bl: Blason, h = 170) {
  if (currentCiv() === 'polynesiens') return warriorSvg(bl, h);
  const A = hex(BLASON_COLORS[bl.a]), B = hex(BLASON_COLORS[bl.b]);
  const steel = '#9aa3ad', steelD = '#6b737c', skin = '#e7b98f', boot = '#4a3626';
  const hole = (fill: string) => (EMBLEM_HOLE[bl.e] ? `<path d="${EMBLEM_HOLE[bl.e]}" fill="${fill}"/>` : '');
  return `<svg viewBox="0 0 100 150" width="${(h * 100) / 150}" height="${h}" aria-hidden="true">
    <ellipse cx="50" cy="145" rx="30" ry="4" fill="rgba(60,40,20,.18)"/>
    <path d="M37 112 h10 v28 h-12 z M53 112 h10 l2 28 h-12 z" fill="#5d4a3a"/>
    <path d="M33 136 h15 v6 h-17 z M52 136 h15 l2 6 h-17 z" fill="${boot}"/>
    <path d="M28 52 Q50 44 72 52 L76 82 L24 82 Z" fill="${steel}"/>
    <path d="M20 54 L28 52 L26 86 L18 84 Z M80 54 L72 52 L74 86 L82 84 Z" fill="${steelD}"/>
    <circle cx="19" cy="88" r="4" fill="${skin}"/><circle cx="81" cy="88" r="4" fill="${skin}"/>
    <path d="M32 50 H68 L70 118 H30 Z" fill="${A}"/>
    <path d="M30 82 H70 V88 H30 Z" fill="${B}"/>
    <g transform="translate(37 56) scale(0.26)"><path d="${EMBLEM_PATH[bl.e]}" fill="${B}"/>${hole(A)}</g>
    <path d="M44 38 h12 v12 h-12 z" fill="${skin}"/>
    <path d="M36 32 Q36 14 50 14 Q64 14 64 32 V38 H36 Z" fill="${steel}"/>
    <path d="M38 28 H62 V34 H38 Z" fill="#3a3f46"/>
    <path d="M49 30 h2 v12 h-2 z" fill="${steelD}"/>
    <path d="M50 14 Q44 2 54 0 Q50 6 58 8 Q52 10 50 14 Z" fill="${B}"/>
    <path d="M84 40 V110" stroke="#6b4a2a" stroke-width="3"/><path d="M84 30 l4 12 h-8 z" fill="${steel}"/>
    <path d="M4 66 H32 V92 Q32 108 18 114 Q4 108 4 92 Z" fill="${A}" stroke="${B}" stroke-width="2.5"/>
    <g transform="translate(9 74) scale(0.18)"><path d="${EMBLEM_PATH[bl.e]}" fill="${B}"/>${hole(A)}</g>
  </svg>`;
}

/**
 * Un guerrier des Mahina de face, aux couleurs du blason (pas de chevalier ni d'écu chez eux) : chignon et crête de plumes
 * noires, poncho de tapa (tiputa) de la couleur principale à l'emblème et sa bordure de dents, pagne, bras nus, long bâton
 * sculpté (taiaha) à la ligature de la couleur de l'emblème, bouclier ovale de pandanus tressé à l'emblème
 */
function warriorSvg(bl: Blason, h: number) {
  const A = hex(BLASON_COLORS[bl.a]), B = hex(BLASON_COLORS[bl.b]);
  const skin = '#a8724c', skinD = '#8e5e40', hair = '#1e1a18', wood = '#6b4a32', mat = '#cdb27a', matD = '#a88e58';
  const hole = (fill: string) => (EMBLEM_HOLE[bl.e] ? `<path d="${EMBLEM_HOLE[bl.e]}" fill="${fill}"/>` : '');
  const teeth = Array.from({ length: 7 }, (_, i) => `<path d="M${31 + i * 5.6} 92 l2.8 5 l2.8 -5 z" fill="${B}"/>`).join('');
  return `<svg viewBox="0 0 100 150" width="${(h * 100) / 150}" height="${h}" aria-hidden="true">
    <ellipse cx="50" cy="145" rx="30" ry="4" fill="rgba(60,40,20,.18)"/>
    <path d="M38 108 h10 v32 h-11 z M52 108 h10 l1 32 h-11 z" fill="${skin}"/>
    <path d="M36 138 h12 v4 h-13 z M52 138 h12 l1 4 h-13 z" fill="${skinD}"/>
    <path d="M34 92 H66 L68 116 H32 Z" fill="#7a3f22"/>
    <path d="M34 112 H66 V116 H34 Z" fill="${B}"/>
    <path d="M24 56 L32 52 L30 88 L22 86 Z M76 56 L68 52 L70 88 L78 86 Z" fill="${skin}"/>
    <circle cx="22" cy="90" r="4" fill="${skin}"/><circle cx="78" cy="90" r="4" fill="${skin}"/>
    <path d="M30 52 Q50 46 70 52 L70 96 H30 Z" fill="${A}"/>
    ${teeth}
    <path d="M44 48 h12 v6 h-12 z" fill="#2a2624"/>
    <g transform="translate(37 60) scale(0.26)"><path d="${EMBLEM_PATH[bl.e]}" fill="${B}"/>${hole(A)}</g>
    <path d="M44 36 h12 v12 h-12 z" fill="${skin}"/>
    <path d="M37 32 Q37 16 50 16 Q63 16 63 32 V36 H37 Z" fill="${skin}"/>
    <path d="M37 26 Q37 14 50 14 Q63 14 63 26 V24 Q50 20 37 24 Z" fill="${hair}"/>
    <circle cx="50" cy="12" r="5" fill="${hair}"/>
    <path d="M46 10 L42 -2 L49 8 Z M50 8 L50 -4 L53 8 Z M54 10 L60 -1 L55 9 Z" fill="${hair}"/>
    <path d="M44 28 h4 v2 h-4 z M52 28 h4 v2 h-4 z" fill="${hair}"/>
    <path d="M47 34 h6 v1.5 h-6 z" fill="${skinD}"/>
    <path d="M85 18 V140" stroke="${wood}" stroke-width="3.2"/>
    <path d="M82 40 h6 v6 h-6 z M82 50 h6 v3 h-6 z" fill="${B}"/>
    <path d="M85 8 l3 4 l-3 8 l-3 -8 z" fill="${wood}"/><circle cx="85" cy="12" r="1.2" fill="#ece6e2"/>
    <ellipse cx="17" cy="92" rx="13" ry="21" fill="${mat}" stroke="${B}" stroke-width="2.5"/>
    <path d="M7 80 L27 104 M7 92 L22 110 M10 72 L27 92 M27 80 L7 104 M27 92 L12 110 M24 72 L7 92" stroke="${matD}" stroke-width="1.2" fill="none"/>
    <g transform="translate(8 83) scale(0.18)"><path d="${EMBLEM_PATH[bl.e]}" fill="${B}"/>${hole(mat)}</g>
  </svg>`;
}

const swatch = (slot: 'a' | 'b', k: BlasonColor) =>
  `<button type="button" class="blSw" data-${slot}="${k}" title="${tr(COLOR_NAME[k])}" aria-label="${tr(COLOR_NAME[k])}" style="--c:${hex(BLASON_COLORS[k])}"><i></i></button>`;

/** Le corps du choix : l'aperçu (drapeau, soldat) et les rangées de teintes, d'emblèmes et de formes */
export function blasonPickerHtml() {
  return `<div class="blWrap">
        <div class="blShow"><div class="blFlag"></div><div class="blMan"></div></div>
        <div class="blPick">
          <h4><label for="blIsleIn">${tr('Nom de l’île')}</label></h4><div class="blRow blIsle"><input id="blIsleIn" type="text" data-isle maxlength="${ISLE_MAX}" spellcheck="false" autocomplete="off"><small class="blCount" aria-hidden="true"></small></div>
          <h4>${tr('Couleur du champ')}</h4><div class="blRow">${COLOR_KEYS.map((k) => swatch('a', k)).join('')}</div>
          <h4>${tr('Couleur de l’emblème')}</h4><div class="blRow">${COLOR_KEYS.map((k) => swatch('b', k)).join('')}</div>
          <h4>${tr('Emblème')}</h4><div class="blRow blEmb">${CIV_EMBLEMS[currentCiv()].map((e) => `<button type="button" data-e="${e}" title="${tr(EMBLEM_NAME[e])}" aria-label="${tr(EMBLEM_NAME[e])}">${emblemSvg(e, 'currentColor', 30, 'transparent')}</button>`).join('')}</div>
          <h4>${tr('Forme du drapeau')}</h4><div class="blRow blShape">${CIV_SHAPES[currentCiv()].map((s) => `<button type="button" data-s="${s}">${tr(SHAPE_NAME[s])}</button>`).join('')}</div>
        </div>
      </div>`;
}

/**
 * Branche le choix rendu par `blasonPickerHtml` dans `el` (et son bouton `[data-rand]` « Au hasard » s'il y en a un) : chaque
 * clic redessine l'aperçu et appelle `change` avec le nouveau blason. Rend de quoi relire le blason en cours
 */
export function bindBlasonPicker(el: HTMLElement, cur: Blason, change: (b: Blason) => void, isle?: { name: string; change: (n: string) => void }) {
  const bl: Blason = { ...cur };
  // le nom de l'île : retenu à chaque frappe (nettoyé : `readIsleName`), dit à `isle.change` quand il change vraiment
  const field = el.querySelector<HTMLInputElement>('[data-isle]');
  let name = readIsleName(isle?.name);
  if (field) {
    // (les chevrons, refusés dans le nom, s'effacent dans la case même, et le compteur dit la limite : un nom collé
    // « <b>Chelou</b> … » devenait « bChelou/b … », coupé sans prévenir, testeur du 26 nov. 2026)
    const count = el.querySelector<HTMLElement>('.blCount');
    const tally = () => { if (count) count.textContent = `${field.value.length}/${ISLE_MAX}`; };
    field.value = name;
    tally();
    field.oninput = () => {
      const clean = field.value.replace(/[\u0000-\u001f\u007f<>]/g, '');
      if (clean !== field.value) { const at = Math.max(0, (field.selectionStart ?? clean.length) - (field.value.length - clean.length)); field.value = clean; field.setSelectionRange(at, at); }
      tally();
      const n = readIsleName(field.value); if (n !== name) { name = n; isle?.change(n); }
    };
    field.onblur = () => { field.value = name; tally(); };
    // (les touches du jeu ne doivent pas partir pendant qu'on tape le nom)
    field.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') field.blur(); };
  }
  const draw = (tell = true) => {
    el.querySelectorAll<HTMLButtonElement>('[data-a]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.a === bl.a)));
    el.querySelectorAll<HTMLButtonElement>('[data-b]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.b === bl.b)); b.disabled = b.dataset.b === bl.a; });
    el.querySelectorAll<HTMLButtonElement>('[data-e]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.e === bl.e)));
    el.querySelectorAll<HTMLButtonElement>('[data-s]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === bl.s)));
    (el.querySelector('.blFlag') as HTMLElement).innerHTML = flagSvg(bl, 210);
    (el.querySelector('.blMan') as HTMLElement).innerHTML = soldierSvg(bl, 170);
    if (tell) change({ ...bl });
  };
  el.querySelectorAll<HTMLButtonElement>('[data-a]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.a as BlasonColor;
    // la même teinte que l'emblème : ils échangent leurs couleurs
    if (k === bl.b) bl.b = bl.a;
    bl.a = k; draw();
  }));
  el.querySelectorAll<HTMLButtonElement>('[data-b]').forEach((b) => (b.onclick = () => { bl.b = b.dataset.b as BlasonColor; draw(); }));
  el.querySelectorAll<HTMLButtonElement>('[data-e]').forEach((b) => (b.onclick = () => { bl.e = b.dataset.e as Blason['e']; draw(); }));
  el.querySelectorAll<HTMLButtonElement>('[data-s]').forEach((b) => (b.onclick = () => { bl.s = b.dataset.s as Blason['s']; draw(); }));
  const rand = el.querySelector<HTMLButtonElement>('[data-rand]');
  if (rand) rand.onclick = () => {
    Object.assign(bl, randomBlason(Math.random, currentCiv()));
    if (field) { name = randomIsleName(Math.random, name); field.value = name; isle?.change(name); field.dispatchEvent(new Event('blur')); }
    draw();
  };
  draw(false);
  return () => ({ ...bl });
}

/**
 * Le choix du blason du village dans sa fenêtre : le nom de l'île, deux couleurs, un emblème, la forme du drapeau, avec
 * l'aperçu du drapeau et d'un soldat. `preview` est appelé à chaque changement (le village se teint aussitôt) ; à la fermeture, la promesse rend le
 * blason choisi et le nom de l'île, ou null si le joueur renonce (« Plus tard » au premier lancement, la croix ensuite : `preview` est alors
 * rappelé avec le blason de départ)
 */
export function chooseBlason(root: HTMLElement, cur: Blason, first = false, preview?: (b: Blason) => void, isle = ''): Promise<{ blason: Blason; isle: string } | null> {
  return new Promise((resolve) => {
    let done: { blason: Blason; isle: string } | null = null, name = readIsleName(isle);
    const { ov, close } = menuPop(root, 'blasonPick', 'options', tr('Le blason du village'), `${blasonPickerHtml()}
      <p class="hint">${tr('Il flotte sur vos tours, vos navires et vos bannières. Le nom de l’île s’affiche en haut à gauche. Tout se change dans l’onglet Blason des expéditions.')}</p>
      <div class="popFoot"><button type="button" data-rand>${ic('dice', 16, 2)}${tr('Au hasard')}</button>${first ? `<button type="button" data-later>${tr('Plus tard')}</button>` : ''}<button type="button" data-r="1">${ic('check', 15, 2.2)}${tr('Valider')}</button></div>`,
    () => { if (!done) preview?.(cur); resolve(done); }, tr('Ses couleurs flottent sur vos drapeaux et habillent vos troupes.'));
    ov.style.zIndex = '40';
    const now = bindBlasonPicker(ov, cur, (b) => preview?.(b), { name, change: (n) => { name = n; } });
    const later = ov.querySelector('[data-later]') as HTMLButtonElement | null;
    if (later) later.onclick = () => close();
    (ov.querySelector('[data-r="1"]') as HTMLButtonElement).onclick = () => { done = { blason: now(), isle: name }; close(); };
  });
}
