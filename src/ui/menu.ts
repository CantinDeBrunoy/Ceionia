/** L’accueil : le menu principal et ses fenêtres (options, contrôles, crédits, confidentialité, choix du peuple), et la fenêtre d’arrêt */
import { loadLang } from '../i18n/load';
import { tr, plural, getLang, setLang, suggestIndonesianHere, ID_HINT_KEY } from '../i18n';
import { type Civ, CIVS, CIV_NAME, CIV_OPEN, mahinaIsNew } from '../civ';
import { AGES } from '../build/catalog';
import { type Controls, type CamControl, type KbLayout, layoutKeys } from '../core/controls';
import { readSlot, SaveData, savedAgo, Quality } from '../save/save';
import { MAPS, newSeed } from '../world/mapgen';
import { Difficulty, DIFFICULTIES, DIFF_TEXT, DEFAULT_DIFFICULTY, readDifficulty } from '../sim/difficulty';
import { ic } from './icons';
import type { Guide } from '../build/prologue';
import { menuBg, LOGO_PEAKS } from './loading';
import { audienceOff, setAudienceOff } from '../audience';
import { VERSION } from '../version';
import { $, attr, qualityBtns, qualitySay, LANG_FLAG, langPicker, bindLangPicker, newTag, ageNameOf, modal } from './parts';

// ---------------- Menu principal ----------------
export interface MenuHost {
  /** `seed` : graine d'une nouvelle partie (celle du continent montré en aperçu) ; `difficulty` : celle qu'a choisie le joueur */
  start(map: number, mode: 'continue' | 'new', seed?: number, difficulty?: Difficulty, age?: number, guide?: Guide | null, civ?: Civ): void;
  importFile(f: File): void;
  /** le volume de la musique (0 à 1) et sa coupure, réglés depuis les options de l'accueil (même réglage qu'en jeu) */
  music: { vol: number; muted: boolean; setVol(v: number): void; setMuted(on: boolean): void };
  /** le réglage des graphismes de cet ordinateur (le même qu'en jeu) ; `light` : « Auto » est passé de lui-même en mode léger */
  /** `soft` : le navigateur dessine sans carte graphique (`softGpu`), l'accueil le dit */
  graphics: { quality: Quality; light: boolean; soft: boolean; set(q: Quality): void };
}

export function drawPreview(canvas: HTMLCanvasElement, heights: ArrayLike<number>) {
  // côté de la grille (chaque carte a sa taille), aperçu d'environ 290 pixels
  const S = Math.round(Math.sqrt(heights.length)), K = Math.max(1, Math.round(290 / S)), P = S * K;
  canvas.width = canvas.height = P;
  const g = canvas.getContext('2d')!;
  const img = g.createImageData(P, P);
  for (let y = 0; y < P; y++)
    for (let x = 0; x < P; x++) {
      const fx = Math.min(S - 1.001, x / K), fz = Math.min(S - 1.001, y / K);
      const ix = Math.floor(fx), iz = Math.floor(fz);
      const at = (a: number, b: number) => heights[Math.min(S - 1, b) * S + Math.min(S - 1, a)];
      const h = at(ix, iz);
      const dx = at(ix + 1, iz) - at(ix - 1 < 0 ? 0 : ix - 1, iz), dz = at(ix, iz + 1) - at(ix, iz - 1 < 0 ? 0 : iz - 1);
      const shade = 1 + (-dx * 0.6 - dz * 0.4) * 0.15;
      let r: number, gg: number, b: number;
      if (h < 0) { const d = Math.min(1, -h / 1.5); r = 170 - 80 * d; gg = 214 - 50 * d; b = 215 - 20 * d; }
      else if (h < 0.3) { r = 238; gg = 220; b = 170; }
      else {
        // herbe → roche, puis neiges éternelles sur les sommets
        const k = Math.min(1, h / 5), sn = Math.min(1, Math.max(0, (h - 7) / 1.2));
        r = 150 + 60 * k + 40 * sn; gg = 207 - 20 * k + 50 * sn; b = 126 + 30 * k + 80 * sn;
      }
      const i = (y * P + x) * 4;
      img.data[i] = Math.min(255, r * shade); img.data[i + 1] = Math.min(255, gg * shade); img.data[i + 2] = Math.min(255, b * shade); img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
}

/**
 * La carte de la mesure d'audience : ce qui est mesuré et pourquoi (Crédits, et lien « Confidentialité » de l'accueil). Depuis
 * l'accueil (`home`), le bouton pour refuser est sur la carte même : le texte renvoyait à Paramètres › Divers, qu'on
 * n'atteint pas avant de lancer une partie (testeurs du 27 nov. 2026)
 */
const privacyCard = (home = false) => `<section class="credCard">
      <h4>${ic('heart', 18, 2)}${tr('Statistiques anonymes')}</h4>
      <p>${tr('Pour savoir combien de personnes jouent, combien de temps et jusqu’à quel âge elles vont, le jeu envoie à son serveur un signal à l’ouverture de la page, puis, pendant une partie, un petit signal par minute de jeu : un numéro tiré au hasard, l’âge du village, le mode, la difficulté, la langue, la version du jeu, le nom de votre île, le peuple joué, l’étape du tutoriel, les conditions de l’âge suivant déjà remplies et celles qui manquent encore, la taille du village (habitants, bâtiments, bois et pierre en réserve), le compte de vos expéditions (lancées, réussies, ratées ou perdues), la fluidité du jeu (images par seconde, réglage des graphismes, puce graphique absente, modeste ou solide) et, si le jeu tombe en panne, le message de l’erreur. Jamais votre nom, ni d’empreinte du navigateur. Votre adresse IP sert un instant à bloquer les abus, elle n’est jamais enregistrée : le serveur n’en garde que le pays. Le numéro change au bout de 13 mois, et les chiffres de plus de 13 mois sont effacés. Ils servent seulement à améliorer le jeu. Les polices viennent aussi du serveur du jeu.')}</p>
      ${home ? `<div class="row"><label>${tr('Mesure d’audience')}</label><button id="pAudience" class="${audienceOff() ? '' : 'active'}">${tr(audienceOff() ? 'Désactivée' : 'Activée')}</button></div>
      <p class="hint">${tr('Un clic la coupe ou la rallume. En partie, le même bouton est dans Paramètres › Divers.')}</p>` : `<p>${tr('Vous pouvez refuser dans Paramètres › Divers.')}</p>`}
    </section>`;

/**
 * La confidentialité, depuis l'accueil (audit du 26 nov. 2026 : l'information doit être à portée dès l'accueil ; depuis la
 * version 0.0.9, un signal de visite part à l'ouverture de la page) : la même carte que dans les Crédits, dans la même fenêtre peinte
 */
export function showPrivacy(root: HTMLElement) {
  const r = menuPop(root, 'credits privacy', 'credits', tr('Confidentialité'), `<div class="credPane">${privacyCard(true)}</div>`, undefined, tr('Ce que le jeu mesure, et pourquoi.'));
  const b = $<HTMLButtonElement>('#pAudience', r.ov);
  b.onclick = () => {
    setAudienceOff(!audienceOff());
    b.textContent = tr(audienceOff() ? 'Désactivée' : 'Activée');
    b.classList.toggle('active', !audienceOff());
  };
  return r;
}

/**
 * Les crédits : les modèles 3D et les licences (les auteurs sous licence CC-BY doivent être cités). Même fenêtre peinte que
 * les paramètres (`menuPop`) : losange des crédits, titre et sous-titre, une carte par licence, paysage en bas
 */
export function showCredits(root: HTMLElement) {
  const a = (href: string, t: string) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  // titres des morceaux, entre les guillemets de la langue
  const q = (...ts: string[]) => ts.map((t) => tr('« {t} »', { t })).join(', ');
  menuPop(root, 'credits', 'credits', tr('Crédits'), `<div class="credPane">
    <p class="credIntro">${tr('Ceionia est un jeu libre de droits d’image et de son : la géométrie des bâtiments, des habitants, de nombreuses bêtes (mouton, cochon, poule, lapin, canards, oie, grenouille, bouquetin…), des véhicules et la plupart des sons sont dessinés et générés par le jeu lui-même. Certains modèles 3D, des cris d’animaux et les musiques, gratuits, viennent d’artistes à qui nous disons merci.')}</p>
    <section class="credCard">
      <h4>${ic('heart', 18, 2)}${tr('Musiques, en attendant celles composées pour le jeu')}</h4>
      <ul class="credits">
        <li>${tr('{author}, licence {lic} : {titles}.', { author: a('https://incompetech.com', 'Kevin MacLeod (incompetech.com)'), lic: a(tr('https://creativecommons.org/licenses/by/4.0/deed.fr'), 'CC BY 4.0'), titles: q('The Sky of our Ancestors', 'Thunderbird', 'Temple of the Manes', 'Enchanted Journey', 'Suonatore di Liuto', 'Peaceful Desolation', 'Teller of the Tales') + `, ${q('Toccata and Fugue in D Minor')} (Jean-Sébastien Bach), ${q('Gymnopedie No 1', 'Gymnopedie No 3')} (Erik Satie), ${q('Danse Morialta', 'Frost Waltz', 'The Parting')}, ${q('Thaxted')} (Gustav Holst), ${q('Oppressive Gloom', 'Crusade', 'Ritual')}, ${q('Adding the Sun')}, ${q('Egmont Overture Finale')} (Ludwig van Beethoven), ${q('Master of the Feast', 'Discovery Hit')}, ${q('Carefree', 'Moonlight Beach', 'Island Meet and Greet', 'Dreamy Flashback', 'Floating Cities', 'Healing', 'Meditation Impromptu 01', 'Meditation Impromptu 02')}` })}</li>
        <li>${tr('{author}, licence {lic} : {titles}.', { author: a('https://opengameart.org/users/matthew-pablo', 'Matthew Pablo'), lic: a(tr('https://creativecommons.org/licenses/by/3.0/deed.fr'), 'CC BY 3.0'), titles: q('Beyond The Clouds', 'Theme of Com-Mecha') })}</li>
        <li>${tr('Via {src}, en CC0 : {list}.', { src: a('https://opengameart.org', 'OpenGameArt'), list: [[q('Tribal'), 'Of Far Different Nature'], [q('Medieval: Exploration', 'Medieval: The Old Tower Inn'), 'RandomMind'], [q('A cup of tea', 'Florist', 'Bartender', 'Cat caffe'), 'TAD'], [q('Calm Ambient 1 (Synthwave 4k)', 'Another August', 'Calm Ambient 3 (Lifewave 2k)'), 'The Cynic Project']].map(([t, by]) => tr('{titles} par {author}', { titles: t, author: by })).join('. ') })}</li>
      </ul>
    </section>
    <section class="credCard">
      <h4>${ic('heart', 18, 2)}${tr('Modèles sous licence CC0 (domaine public)')}</h4>
      <ul class="credits">
        <li>${a('https://quaternius.com', 'Quaternius')} : ${tr('Animated Animal Pack (cheval, alpaga, vache, shiba, husky, biche, cerf, renard), loup, faune marine, arbres (Ultimate Nature), palmiers, cactus, créatures des grottes, décors, puits, fermes, tour de pierre, enclos.')}</li>
        <li>${a('https://kenney.nl', 'Kenney')} : ${tr('Survival Kit, épave de navire.')}</li>
        <li>${tr('Kay Lousberg (crâne, os), MiniPoly (coraux), Mohabins (algues), iPoly3D (cristaux), MilkAndBanana (jarre), reyshapes (cruche), via {src}.', { src: a('https://poly.pizza', 'Poly Pizza') })}</li>
      </ul>
    </section>
    <section class="credCard">
      <h4>${ic('heart', 18, 2)}${tr('Cris d’animaux enregistrés')}</h4>
      <ul class="credits">
        <li>${tr('Via {src}, en CC0 ou domaine public : bêlement de mouton (aussi pour le bouquetin), hennissement, caquètement de poule (alys, PDSounds), hurlement d’une meute de loups, de l’US Fish and Wildlife Service.', { src: a('https://commons.wikimedia.org', 'Wikimedia Commons') })}</li>
        <li>${tr('« Single Cow Moo » par {author}, licence {lic} : meuglement de la vache.', { author: a('https://commons.wikimedia.org/wiki/File:Single_Cow_Moo.ogg', 'MichaeltheFox8621'), lic: a('https://creativecommons.org/licenses/by-sa/4.0/deed.fr', 'CC BY-SA 4.0') })}</li>
      </ul>
    </section>
    <section class="credCard">
      <h4>${ic('heart', 18, 2)}${tr('Modèles sous licence CC-BY 3.0')}</h4>
      <ul class="credits">
        <li>${tr('« Greek Temple » par {author} : temple et asclépiéion de l’Antiquité.', { author: a('https://poly.pizza/m/cdMQnl19MB9', 'Alexandre Thomas (Ashtom)') })}</li>
        <li>${tr('« Amphora » par {a1} et « Eight Vases » par {a2} : atelier du potier.', { a1: a('https://poly.pizza/m/7Q8MkXjALbL', 'Bruno Oliveira'), a2: a('https://poly.pizza/m/083bnosQpkP', 'Paul Spooner') })}</li>
      </ul>
    </section>
    ${privacyCard()}
    <p class="hint">${tr('Version {v}, bêta.', { v: VERSION })}</p>
    <p class="hint">${tr('Les modèles ont été retouchés (couleurs, échelle) pour s’accorder au style du jeu. Les licences : {cc0} et {ccby}.', { cc0: a(tr('https://creativecommons.org/publicdomain/zero/1.0/deed.fr'), 'CC0'), ccby: a(tr('https://creativecommons.org/licenses/by/3.0/deed.fr'), 'CC-BY 3.0') })}</p>
  </div>`, undefined, tr('Les artistes des modèles 3D, des sons et des musiques, et leurs licences.'));
}

/** le triangle plein des boutons « Nouvelle partie » et « Continuer », et le chevron des cartes */
const playIcon = (s = 30) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M6 3.5l15 8.5-15 8.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
const CHEVRON = '<svg class="mChev" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';


/**
 * L'écran d'accueil, sur un paysage animé (la vidéo `MENU_VIDEO` de `loading.ts`, ou l'image fixe) : le titre, les
 * trois modes en cartes illustrées (un clic choisit le mode, la carte choisie grandit ; un double-clic lance), « Nouvelle
 * partie » dans le mode choisi (le bac à sable demande d'abord l'âge de départ ; une confirmation si la sauvegarde de la
 * carte serait écrasée) et, s'il existe une sauvegarde, son résumé en bas à gauche avec « Continuer ».
 * L'engrenage ouvre les options : langue, tutoriel guidé, carte (s'il y en a plusieurs), import, crédits, commandes.
 */
export function showMenu(root: HTMLElement, host: MenuHost, map = MAPS[0].id): HTMLElement {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.id = 'menu';
  ov.innerHTML = `${menuBg('mBg')}
    <button class="mGear" title="${tr('Options')}" aria-label="${tr('Options')}">${ic('gear', 30, 1.9)}</button>
    <div class="mInner">
      <header class="mTitle">${LOGO_PEAKS}<h1>Ceionia</h1>
        <p class="sub"><span>${tr('Bâtissez')}</span><i>◆</i><span>${tr('Équilibrez')}</span><i>◆</i><span>${tr('Façonnez votre monde')}</span></p></header>
      <div class="mModes" role="radiogroup" aria-label="${tr('Mode')}">${DIFFICULTIES.map((d) => `<button type="button" role="radio" class="mMode ${d}${d === DEFAULT_DIFFICULTY ? ' rec' : ''}" data-d="${d}" title="${attr(DIFF_TEXT.points[d].join(' · '))}">
        <span class="mGem" aria-hidden="true"></span>
        <span class="mArt"><img src="./menu/mode-${d}.webp" alt="" decoding="async"></span>
        <span class="mRec${d === 'normal' && d !== DEFAULT_DIFFICULTY ? ' alt' : ''}">${d === DEFAULT_DIFFICULTY ? DIFF_TEXT.recommended : d === 'normal' ? DIFF_TEXT.challenge : ''}</span>
        <h2>${DIFF_TEXT.mode(d)}</h2><em>${DIFF_TEXT.blurb[d]}</em>${CHEVRON}</button>`).join('')}</div>
      <div class="mPlay"><button class="mResume" hidden>${playIcon()}<span>${tr('Continuer')}</span></button><button class="mGo">${playIcon()}<span>${tr('Nouvelle partie')}</span>${CIV_OPEN && mahinaIsNew() ? newTag() : ''}</button></div>
      <p class="mSave" hidden></p>
      ${suggestIndonesianHere() ? ID_HINT : ''}
      ${host.graphics.soft ? `<p class="mIdHint mSoft"><span>${tr('Votre navigateur n’utilise pas la carte graphique : le jeu va ramer. Activez « l’accélération matérielle » (ou « graphique ») dans ses paramètres, puis relancez-le.')}</span></p>` : ''}
    </div>
    <button class="mPrivacy" type="button">${tr('Confidentialité')}</button>
    <input type="file" id="mFile" accept="application/json,.json" style="display:none">`;
  // la carte choisie (le continent par défaut) : sa sauvegarde, et la graine de sa prochaine partie (chacune a son continent)
  let save: SaveData | null = null, seed = newSeed(), pick: Difficulty = DEFAULT_DIFFICULTY;
  const status = $('.mSave', ov), resume = $<HTMLButtonElement>('.mResume', ov);
  const select = (d: Difficulty) => {
    pick = d;
    ov.querySelectorAll<HTMLElement>('.mMode').forEach((b) => { b.classList.toggle('sel', b.dataset.d === d); b.setAttribute('aria-checked', `${b.dataset.d === d}`); });
  };
  const draw = () => {
    const slot = readSlot(map);
    save = slot.save;
    seed = newSeed();
    resume.hidden = !save;
    ov.classList.toggle('hasSave', !!save);
    // le mode choisi d'avance : celui de la sauvegarde, sinon le mode conseillé
    const d = save ? readDifficulty(save.world.difficulty, save.world.diffV) : DEFAULT_DIFFICULTY;
    select(d);
    // une sauvegarde illisible : on le dit (elle sera gardée de côté au lancement, pas écrasée)
    status.hidden = !save && !slot.error;
    if (slot.error) { status.textContent = tr('⚠️ Votre sauvegarde n’a pas pu être lue ({why}). Elle sera gardée de côté : une nouvelle partie ne l’écrasera pas.', { why: slot.error }); return; }
    if (!save) return;
    // sous les boutons, le résumé de la partie : mode, âge, habitants, « il y a… »
    const when = savedAgo(save.savedAt), pop = Math.floor(save.pop);
    status.textContent = `${tr('Votre monde vous attend…')} ${[DIFF_TEXT.name[d], AGES[save.age] ? ageNameOf(save.age, (save.world as { civ?: unknown }).civ === 'polynesiens' ? 'polynesiens' : 'europe') : '', `${pop} ${plural(pop, 'habitant', 'habitants')}`, when].filter(Boolean).join(' · ')}`;
  };
  draw();
  resume.onclick = () => host.start(map, 'continue');
  const play = async () => {
    const d = pick;
    // le peuple d'abord, quand son choix est ouvert à tous (`CIV_OPEN`), dans la même grande fenêtre pour tous les modes.
    // En bac à sable, ensuite, l'âge où la partie commence
    const people = CIV_OPEN ? await pickPeople(root, d === 'sandbox') : { age: 0, civ: 'europe' as Civ };
    const got = people && d === 'sandbox' ? await pickAge(root, people.civ) : people;
    if (got === null) return;
    const { age, civ } = got;
    // hors bac à sable, toujours le prologue guidé : le joueur qui n'en veut pas fait « Passer le tutoriel » (demande de
    // l'auteur, 9 déc. 2026 : plus de fenêtre « Comment commencer ? »)
    const guide: Guide | null = d === 'sandbox' ? null : 'prologue';
    // seule une sauvegarde de la carte que la nouvelle partie écraserait demande confirmation
    if (save && !(await menuConfirm(root, DIFF_TEXT.overwrite, DIFF_TEXT.play(d)))) return;
    host.start(map, 'new', seed, d, age, guide, civ);
  };
  $('.mGo', ov).onclick = play;
  // la proposition de l'indonésien : oui, l'accueil se redessine en indonésien ; non, elle ne revient plus
  const idHint = ov.querySelector<HTMLElement>('.mIdHint');
  if (idHint) {
    $('.mIdYes', idHint).onclick = () => void loadLang('id').then(() => { setLang('id'); ov.remove(); showMenu(root, host, map); });
    $('.mIdNo', idHint).onclick = () => { try { localStorage.setItem(ID_HINT_KEY, '1'); } catch { /* ignoré */ } idHint.remove(); };
  }
  $('.mPrivacy', ov).onclick = () => showPrivacy(root);
  ov.querySelectorAll<HTMLButtonElement>('.mMode').forEach((b) => {
    b.onclick = () => select(b.dataset.d as Difficulty);
    b.ondblclick = () => { select(b.dataset.d as Difficulty); void play(); };
  });
  const f = $<HTMLInputElement>('#mFile', ov);
  f.onchange = () => { const x = f.files?.[0]; if (x) host.importFile(x); f.value = ''; };
  // les options : langue, musique, tutoriel, carte, import (les crédits sont dans les paramètres du jeu)
  $('.mGear', ov).onclick = () => {
    const { ov: m, close } = menuPop(root, 'menuOpts', 'options', tr('Options'), `
      <div class="row"><span class="popKey">${popIc('langue')}<label>${tr('Langue')}</label></span>${langPicker(getLang(), 'mLang')}</div>
      <div class="row mMusic"><span class="popKey">${ic('volume', 26)}<label for="mVol">${tr('Musique')}</label></span><input id="mVol" type="range" min="0" max="1" step="0.05" value="${host.music.vol}"><button class="mMute${host.music.muted ? ' active' : ''}" aria-label="${tr('Couper la musique')}" title="${tr('Couper la musique')}">${ic(host.music.muted ? 'mute' : 'volume', 18)}</button></div>
      <div class="row mGfx"><span class="popKey">${ic('screen', 26)}<label>${tr('Graphismes')}</label></span><div class="qPick">${qualityBtns(host.graphics.quality)}</div><p class="hint"></p></div>
      ${MAPS.length > 1 ? `<div class="row"><span class="popKey"><label for="mMapSel">${tr('Carte')}</label></span><select id="mMapSel">${MAPS.map((x) => `<option value="${x.id}"${x.id === map ? ' selected' : ''}>${x.name}</option>`).join('')}</select></div>` : ''}
      <div class="mBtns"><button class="mImport">${popIc('importer')}${tr('Importer une sauvegarde')}</button></div>`);
    // la musique de l'accueil : le curseur s'entend aussitôt ; le bouton la coupe ou la rend
    const vol = $<HTMLInputElement>('#mVol', m), mute = $<HTMLButtonElement>('.mMute', m);
    vol.oninput = () => host.music.setVol(+vol.value);
    mute.onclick = () => {
      host.music.setMuted(!host.music.muted);
      mute.innerHTML = ic(host.music.muted ? 'mute' : 'volume', 18);
      mute.classList.toggle('active', host.music.muted);
    };
    // les graphismes : gardés tout de suite, la partie lancée ensuite les reprend
    const gfx = host.graphics, sayGfx = () => { $('.mGfx .hint', m).textContent = qualitySay(gfx.quality, gfx.light); };
    m.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => (b.onclick = () => {
      gfx.set(b.dataset.q as Quality);
      m.querySelectorAll('[data-q]').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      sayGfx();
    }));
    sayGfx();
    const sel = m.querySelector<HTMLSelectElement>('#mMapSel');
    if (sel) sel.onchange = () => { map = +sel.value; draw(); };
    $('.mImport', m).onclick = () => { close(); f.click(); };
    // la langue change à chaud : l'accueil est redessiné dans la nouvelle langue
    // les options se rouvrent aussitôt dans la nouvelle langue, sans animation : elles restent ouvertes pour le joueur
    bindLangPicker(m, () => {
      close(); ov.remove();
      $<HTMLButtonElement>('.mGear', showMenu(root, host, map)).click();
      const pop = [...root.querySelectorAll<HTMLElement>('.menuOpts')].pop();
      if (pop) pop.style.animation = 'none';
    });
  };
  // Échap ferme la fenêtre ouverte par-dessus l'accueil (le clavier du jeu n'est pas encore branché)
  const onKey = (e: KeyboardEvent) => {
    if (!ov.isConnected) { window.removeEventListener('keydown', onKey); return; }
    if (e.key !== 'Escape') return;
    const top = [...root.querySelectorAll<HTMLElement & { close?: () => void }>('.overlay:not(#menu)')].pop();
    top?.close?.();
  };
  window.addEventListener('keydown', onKey);
  root.appendChild(ov);
  return ov;
}

/**
 * La proposition de l'indonésien à l'accueil (`suggestIndonesian`). Écrite en indonésien quelle que soit la langue du jeu, sans
 * `tr` : elle s'adresse à qui lit l'indonésien, comme le nom des langues du sélecteur
 */
const ID_HINT = `<p class="mIdHint" lang="id"><span class="flag" aria-hidden="true">${LANG_FLAG.id}</span><span>Ceionia tersedia dalam Bahasa Indonesia.</span>`
  + `<button type="button" class="mIdYes">Main dalam Bahasa Indonesia</button><button type="button" class="mIdNo" aria-label="Tidak, terima kasih" title="Tidak, terima kasih">×</button></p>`;

/** Les images des fenêtres de l'accueil (public/menu/popup/) */
const POP = './menu/popup/';
const popIc = (f: string, cls = 'popIc') => `<img class="${cls}" src="${POP}icone_${f}.webp" alt="" decoding="async">`;
/** l'icône de chaque âge, dans l'ordre de AGES */
const AGE_ICON = ['prehistoire', 'antiquite', 'medieval', 'industriel', 'moderne', 'futuriste'];

/**
 * Fenêtre de l'accueil (options, âge de départ, confirmation) : fond crème bordé d'or, petites montagnes au-dessus,
 * paysage peint en bas (montagnes lointaines, prairie). `icon` : le losange du titre (un fichier icone_*.webp) ; `sub` : sous-titre.
 * Sert aussi en jeu (les paramètres) : le style vaut pour toute fenêtre `.cePop` de #ui
 */
export function menuPop(root: HTMLElement, cls: string, icon: string, title: string, body: string, onClose?: () => void, sub = '') {
  const head = `<span class="popTi">${title}${sub ? `<small>${sub}</small>` : ''}</span>`;
  const r = modal(root, `cePop ${cls}`, icon ? `${popIc(icon, 'popBadge')}${head}` : title, body, onClose);
  $('.modal', r.ov).insertAdjacentHTML('afterbegin', `<img class="popCrest" src="${POP}montagnes_entete.webp" alt="" aria-hidden="true">`
    + `<div class="popLand" aria-hidden="true"><img class="popFar" src="${POP}montagnes_lointaines.webp" alt=""><img class="popMeadow" src="${POP}prairie_collines.webp" alt=""></div>`);
  return r;
}

/** Confirmation sur l'accueil (une sauvegarde va être écrasée) : l'avertissement, le message, « Annuler » et `ok` */
export function menuConfirm(root: HTMLElement, message: string, ok: string): Promise<boolean> {
  return new Promise((resolve) => {
    let r = false;
    const { ov, close } = menuPop(root, 'menuConfirm', '', '',
      `${popIc('avertissement', 'popWarn')}<p class="popMsg"></p><div class="popFoot"><button data-r="0">${tr('Annuler')}</button><button data-r="1">${ic('play', 15, 2)}${ok}</button></div>`, () => resolve(r));
    ov.style.zIndex = '40';
    $('.popMsg', ov).textContent = tr(message);
    ov.querySelectorAll<HTMLButtonElement>('[data-r]').forEach((b) => (b.onclick = () => { r = b.dataset.r === '1'; close(); }));
  });
}

/**
 * Le jeu s'est arrêté (panne, partie ouverte dans un autre onglet, pas de 3D) : une fenêtre qu'on ne peut pas écarter, un titre,
 * une phrase et ses boutons. Rien d'autre du jeu ne doit marcher pour qu'elle s'affiche
 */
export function haltPop(root: HTMLElement, title: string, text: string, acts: [string, () => void][]) {
  // (les autres fenêtres s'en vont : la partie derrière ne répond plus)
  root.querySelectorAll('.overlay').forEach((o) => o.remove());
  const { ov } = modal(root, 'cePop menuConfirm haltPop', '', `${popIc('avertissement', 'popWarn')}<p class="popMsg"></p><p class="haltSay"></p><div class="popFoot">${acts.map(([l], i) => `<button data-i="${i}" data-r="${i === acts.length - 1 ? 1 : 0}">${l}</button>`).join('')}</div>`, undefined, true);
  ov.style.zIndex = '90';
  $('.popMsg', ov).textContent = title;
  $('.haltSay', ov).textContent = text;
  ov.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) => (b.onclick = acts[+b.dataset.i!][1]));
}

/** La souris dessinée de la fenêtre des contrôles (le bouton gauche en or) */
const MOUSE_SVG = '<svg viewBox="0 0 48 64" width="44" height="58" aria-hidden="true"><rect x="6" y="4" width="36" height="56" rx="18" fill="#fffaf0" stroke="#7a5a32" stroke-width="3"/><path d="M24 4v20M6 24h36" stroke="#7a5a32" stroke-width="3"/><path d="M8.5 22V22a15.5 15.5 0 0 1 14-17v17z" fill="#e9b949"/><path d="M30 34l8 0M34 30l4 4-4 4" stroke="#7a5a32" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** Les touches de la vue, en croix comme sur le clavier (la ligne du haut : tourner, avancer, tourner) */
const keyCaps = (l: KbLayout) => { const k = layoutKeys(l); return `<span class="kcaps"><span><kbd class="t">${k.turn[0]}</kbd><kbd>${k.move[0]}</kbd><kbd class="t">${k.turn[1]}</kbd></span><span><kbd>${k.move[1]}</kbd><kbd>${k.move[2]}</kbd><kbd>${k.move[3]}</kbd></span></span>`; };
/** La phrase de chaque façon de déplacer la vue (fenêtre du premier lancement, paramètres) */
export const controlText = (m: CamControl, l: KbLayout) => {
  const k = layoutKeys(l);
  return m === 'mouse'
    ? tr('Approchez la souris du bord de l’écran pour faire défiler la vue. Avec l’outil Voir, faites glisser le terrain.')
    : tr('{move} déplacent la vue, {turn} la tournent.', { move: k.move.join(''), turn: k.turn.join(' / ') });
};

/**
 * Comment déplacer la vue : à la souris ou au clavier (ZQSD en AZERTY, WASD en QWERTY). Au premier lancement (`first`), le
 * bouton dit « Jouer » ; fermer la fenêtre garde le choix en cours
 */
export function chooseControls(root: HTMLElement, cur: Controls, first = false): Promise<Controls> {
  return new Promise((resolve) => {
    const c: Controls = { ...cur };
    const { ov, close } = menuPop(root, 'ctlPick', 'options', tr('Déplacer la vue'), `
      <div class="ctlCards">
        <button type="button" class="ctlCard" data-m="mouse"><span class="ctlArt">${MOUSE_SVG}</span><b>${tr('À la souris')}</b><span class="ctlTxt"></span></button>
        <button type="button" class="ctlCard" data-m="keys"><span class="ctlArt"></span><b>${tr('Au clavier')}</b><span class="ctlTxt"></span></button>
      </div>
      <div class="ctlLay"><span>${tr('Votre clavier')}</span><button type="button" data-l="azerty">AZERTY</button><button type="button" data-l="qwerty">QWERTY</button></div>
      <p class="hint">${tr('Dans les deux cas : la molette zoome, le clic droit glissé tourne la vue, les flèches la déplacent. Vous pourrez changer d’avis dans Paramètres › Partie.')}</p>
      <div class="popFoot"><button type="button" data-ok data-r="1">${ic('play', 15, 2)}${tr(first ? 'Jouer' : 'Valider')}</button></div>`,
    () => resolve(c), first ? tr('Choisissez comment vous déplacez la vue.') : '');
    ov.style.zIndex = '40';
    const draw = () => {
      ov.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => { b.classList.toggle('on', b.dataset.m === c.mode); b.setAttribute('aria-pressed', String(b.dataset.m === c.mode)); $('.ctlTxt', b).textContent = controlText(b.dataset.m as CamControl, c.layout); });
      ov.querySelectorAll<HTMLButtonElement>('[data-l]').forEach((b) => { b.classList.toggle('on', b.dataset.l === c.layout); b.setAttribute('aria-pressed', String(b.dataset.l === c.layout)); });
      $('[data-m="keys"] .ctlArt', ov).innerHTML = keyCaps(c.layout);
      ($('.ctlLay', ov) as HTMLElement).classList.toggle('dim', c.mode !== 'keys');
    };
    ov.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => { b.onclick = () => { c.mode = b.dataset.m as CamControl; draw(); }; b.ondblclick = () => close(); });
    ov.querySelectorAll<HTMLButtonElement>('[data-l]').forEach((b) => (b.onclick = () => { c.layout = b.dataset.l as KbLayout; c.mode = 'keys'; draw(); }));
    $('[data-ok]', ov).onclick = () => close();
    draw();
  });
}

/** Bac à sable : l'âge où commence la partie du peuple déjà choisi (`civ`) ; null si le joueur renonce */
function pickAge(root: HTMLElement, civ: Civ): Promise<{ age: number; civ: Civ } | null> {
  return new Promise((resolve) => {
    let got: { age: number; civ: Civ } | null = null;
    const btns = AGES.map((a, i) => `<button type="button" class="ageBtn" data-a="${i}" aria-pressed="${i === 0}">${AGE_ICON[i] ? popIc(`epoque_${AGE_ICON[i]}`) : ''}<span class="ageNm">${a.name}</span></button>`).join('');
    const { ov, close } = menuPop(root, 'agePick', 'age_calendrier', DIFF_TEXT.startAge,
      `<p class="hint">${DIFF_TEXT.points.sandbox[0]}</p><div class="ageBtns">${btns}</div>`, () => resolve(got));
    ov.querySelectorAll<HTMLButtonElement>('.ageBtn').forEach((b) => (b.onclick = () => { got = { age: +b.dataset.a!, civ }; close(); }));
  });
}
/** La phrase de chaque peuple, sous son nom, sur sa carte de « Votre peuple » */
const CIV_LINE: Record<Civ, string> = {
  europe: 'Bâtisseurs de pierre, des huttes aux châteaux forts, puis aux villes de verre.',
  polynesiens: 'Navigateurs des îles, de la pirogue à balancier aux cités-récifs de nacre.',
};
/**
 * Quand le choix est ouvert à tous : le peuple de la nouvelle partie ; null si le joueur renonce. En bac à sable (`next`),
 * le bouton dit « Continuer » : le choix de l'âge suit. Deux
 * grandes cartes (le schéma de l'auteur, 12 déc. 2026) : l'habitant en pied (`public/menu/peuple-*.webp`, 600 × 800, ciel
 * libre en haut), le nom et sa phrase par-dessus. Un clic choisit, un double clic lance. Au clavier : les flèches passent
 * d'une carte à l'autre, Entrée lance la partie
 */
function pickPeople(root: HTMLElement, next = false): Promise<{ age: number; civ: Civ } | null> {
  return new Promise((resolve) => {
    let got: { age: number; civ: Civ } | null = null, civ: Civ = 'europe';
    const cards = CIVS.map((c) => `<button type="button" class="civCard" data-c="${c}" role="radio" aria-checked="${c === civ}" tabindex="${c === civ ? 0 : -1}">`
      + `<img src="./menu/peuple-${c === 'polynesiens' ? 'mahina' : 'europe'}.webp" alt="" draggable="false">`
      + `<span class="civTxt"><b>${tr(CIV_NAME[c])}</b><em>${tr(CIV_LINE[c])}</em></span>`
      + `${c === 'polynesiens' && mahinaIsNew() ? newTag() : ''}<i class="civTick" aria-hidden="true">${ic('check', 18, 3)}</i></button>`).join('');
    const { ov, close } = menuPop(root, 'civPick', 'tutoriel', tr('Votre peuple'),
      `<p class="hint">${tr('Chaque peuple bâtit à sa façon. Le choix vaut pour toute la partie.')}</p><div class="civCards" role="radiogroup" aria-label="${tr('Votre peuple')}">${cards}</div>`
      + `<div class="popFoot"><button type="button" class="active" data-ok>${ic('play', 15, 2)}${tr(next ? 'Continuer' : 'Jouer')}</button></div>`, () => resolve(got));
    const btns = [...ov.querySelectorAll<HTMLButtonElement>('.civCard')];
    const go = () => { got = { age: 0, civ }; close(); };
    const pick = (b: HTMLButtonElement, focus = false) => {
      civ = b.dataset.c as Civ;
      for (const x of btns) { x.setAttribute('aria-checked', `${x === b}`); x.tabIndex = x === b ? 0 : -1; }
      if (focus) b.focus();
    };
    btns.forEach((b, i) => {
      b.onclick = () => pick(b);
      b.ondblclick = go;
      b.onkeydown = (e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); pick(btns[(i + d + btns.length) % btns.length], true); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(b); go(); }
      };
    });
    $('[data-ok]', ov).onclick = go;
    requestAnimationFrame(() => btns[0]?.focus());
  });
}
