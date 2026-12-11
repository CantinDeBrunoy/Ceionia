/**
 * Le chargement du film de la traversée : le fichier entier d'abord, en mémoire, puis la lecture (l'ouverture, elle, se lit
 * en flux depuis le 10 déc. 2026 et n'attend que d'en avoir assez pour partir : voir `opening.ts`). Mesuré le 24 nov. 2026 : la vidéo démarrait au moment même où la construction du monde prenait le processeur
 * (3 à 9 s d'un seul tenant). Le navigateur ne montre la première image d'une vidéo qu'après un passage du fil principal :
 * le joueur voyait l'image d'attente immobile (la nuée, le navire en ombre dans la brume), puis le film sautait de plusieurs
 * secondes. Maintenant : le film se télécharge en entier (rien ne peut plus l'arrêter en route), il démarre, ses premières
 * images sont à l'écran, et alors seulement le jeu se bâtit derrière lui
 */

/** Un film pas téléchargé au bout de ce temps (ms, réseau lent) : l'image de remplacement à sa place */
export const FILM_WAIT = 20000;

/**
 * Le film part quand le navigateur pense pouvoir le lire jusqu'au bout sans s'arrêter (`HAVE_ENOUGH_DATA`) et qu'il en a
 * au moins ces secondes d'avance, ou quand il est arrivé tout entier. Avant (jusqu'au 10 déc. 2026), il était téléchargé
 * en entier d'abord : 8,7 Mo, 13 s d'attente sur la nuée à 10 Mb/s
 */
export const PLAY_AHEAD = 6;
/** Le film parti, la construction du monde attend qu'il soit arrivé tout entier, au plus ce temps (ms) */
export const WHOLE_WAIT = 15000;

/** Jusqu'où la vidéo est arrivée d'un seul tenant depuis le début (s) */
export function bufferedFrom0(b: { length: number; start(i: number): number; end(i: number): number }): number {
  for (let i = 0; i < b.length; i++) if (b.start(i) <= 0.1) return b.end(i);
  return 0;
}

/** Les deux fichiers d'un film : la WebM (VP9), puis le MP4 (H.264) de secours */
export interface FilmFiles { webm: string; mp4: string }

/**
 * Les fichiers à essayer, dans l'ordre : la WebM si le navigateur sait la lire, puis le MP4. `can` : `canPlayType` d'une
 * vidéo (une chaîne vide : non)
 */
export function filmOrder(f: FilmFiles, can: (type: string) => string): string[] {
  const webm = !!can('video/webm; codecs="vp9"') || !!can('video/webm');
  return webm ? [f.webm, f.mp4] : [f.mp4];
}

/**
 * Les fichiers à essayer pour une suite de films (celui du peuple, puis le film européen de repli), chacun avec son film :
 * les bandeaux suivent le fichier qui joue vraiment
 */
export function filmChain<F extends FilmFiles>(films: readonly F[], can: (type: string) => string): { url: string; film: F }[] {
  return films.flatMap((film) => filmOrder(film, can).map((url) => ({ url, film })));
}

/**
 * Un fichier absent répond quand même : le site (et le serveur de Vite) renvoient la page du jeu à toute adresse inconnue.
 * Une réponse en HTML n'est donc pas un film
 */
export const notFilm = (type: string | null) => !!type && /^text\/html/i.test(type);

/**
 * Télécharge le film en entier et rend l'adresse de sa copie en mémoire (à rendre avec `URL.revokeObjectURL`), ou null :
 * aucun fichier lisible, ou trop lent (`signal` arrêté). `progress` : l'avancée de 0 à 1 (sans taille connue, rien)
 */
export async function fetchFilm(urls: string[], progress: (k: number) => void, signal: AbortSignal): Promise<string | null> {
  for (const url of urls) {
    if (signal.aborted) return null;
    try {
      const res = await fetch(url, { signal });
      if (!res.ok || !res.body || notFilm(res.headers.get('content-type'))) continue;
      const total = Number(res.headers.get('content-length')) || 0, reader = res.body.getReader(), parts: BlobPart[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        if (total) progress(Math.min(1, got / total));
      }
      const type = url.endsWith('.webm') ? 'video/webm' : 'video/mp4';
      progress(1);
      return URL.createObjectURL(new Blob(parts, { type }));
    } catch {
      // (coupé, ou réseau en panne : le fichier suivant)
    }
  }
  return null;
}

/**
 * Le premier film de la suite qui se télécharge (celui du peuple, puis le film européen de repli), avec son adresse en
 * mémoire ; null si aucun ne vient. Les bandeaux à poser sont ceux du film rendu
 */
export async function fetchFirstFilm<F extends FilmFiles>(films: readonly F[], can: (type: string) => string, progress: (k: number) => void, signal: AbortSignal): Promise<{ url: string; film: F } | null> {
  for (const film of films) {
    const url = await fetchFilm(filmOrder(film, can), progress, signal);
    if (url) return { url, film };
    if (signal.aborted) return null;
  }
  return null;
}

/**
 * Tenu quand la vidéo, lancée, a ses premières images à l'écran (`requestVideoFrameCallback`, puis une image de plus), ou
 * au bout de `ms` : un panneau caché ne montre aucune image, et le chargement ne doit pas attendre pour rien
 */
export function firstFrames(v: HTMLVideoElement | null, ms = 1200): Promise<void> {
  return new Promise((done) => {
    let over = false;
    const end = () => { if (over) return; over = true; clearTimeout(t); done(); };
    const t = window.setTimeout(end, ms);
    const after = () => requestAnimationFrame(() => requestAnimationFrame(end));
    // (sans vidéo, le fondu de remplacement : deux images, le temps que ses animations partent)
    if (!v) { after(); return; }
    const rv = (v as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback;
    if (rv) {
      // (deux images de la vidéo montrées : la première peut l'être avant que la lecture ne parte vraiment)
      rv.call(v, () => rv.call(v, after));
    } else if (!v.paused && v.readyState >= 3) after();
    else v.addEventListener('playing', after, { once: true });
  });
}
