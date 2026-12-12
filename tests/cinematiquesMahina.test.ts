import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'fs';
import { OPEN_FILM, OPEN_FILM_MAHINA, OPEN_LIVE_CAPTION, openFilmsFor, openFilmCaptionAt, openFallbackPlan } from '../src/openingCine';
import { VOY_FILM, VOY_FILM_MAHINA, VOY_FILM_PIRATES, VOY_WAIT, voyFilmsFor, voyFilmCaptionAt } from '../src/voyageCine';
import { fetchFirstFilm, filmChain, notFilm } from '../src/ui/filmLoad';
import { CIV_OPEN, peopleOf } from '../src/civ';
import { DIFFICULTIES } from '../src/sim/difficulty';
import { tr, setLang } from '../src/i18n';
import '../src/i18n/en';

/** un faux site : chaque fichier, sa taille ; un fichier absent rend la page du jeu (200, HTML), comme Cloudflare et Vite */
const site = (sizes: Record<string, number>, seen: string[] = []) => (async (url: string, init?: { signal?: AbortSignal }) => {
  seen.push(url);
  if (init?.signal?.aborted) throw new Error('coupé');
  const n = sizes[url];
  if (n === undefined) return new Response('<!doctype html><title>Ceionia</title>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response(new Uint8Array(n), { headers: { 'content-length': String(n), 'content-type': url.endsWith('.webm') ? 'video/webm' : 'video/mp4' } });
}) as unknown as typeof fetch;
const webmOk = (t: string) => (t.includes('webm') ? 'probably' : 'maybe');

describe('les cinématiques des Mahina : le film du peuple', () => {
  it('l’ouverture : celle des Mahina d’abord, puis l’européenne de repli ; l’Europe garde la sienne seule', () => {
    expect(openFilmsFor('europe')).toEqual([OPEN_FILM]);
    expect(openFilmsFor('polynesiens')).toEqual([OPEN_FILM_MAHINA, OPEN_FILM]);
    expect(OPEN_FILM_MAHINA.webm).toBe('./ouverture/ouverture-mahina.webm');
    expect(OPEN_FILM_MAHINA.mp4).toBe('./ouverture/ouverture-mahina.mp4');
    expect(OPEN_FILM_MAHINA.still).toBe('./ouverture/lagon.webp');
  });

  it('la traversée : celle des Mahina d’abord, puis l’européenne de repli', () => {
    expect(voyFilmsFor('europe')).toEqual([VOY_FILM]);
    expect(voyFilmsFor('polynesiens')).toEqual([VOY_FILM_PIRATES, VOY_FILM_MAHINA, VOY_FILM]);
    expect(VOY_FILM_MAHINA.webm).toBe('./voyage/traversee-mahina.webm');
    expect(VOY_FILM_MAHINA.mp4).toBe('./voyage/traversee-mahina.mp4');
  });

  it('l’ouverture mahina : environ 17,5 s, un bandeau dans chaque plan, le second fini avant la nuée', () => {
    // (l'océan, 10 s, puis les navigateurs, 8 s, collés par un fondu d'une demi-seconde à 9,5 s ; la dernière seconde fond vers la nuée)
    const PLAN2 = 9.5;
    expect(OPEN_FILM_MAHINA.dur).toBeGreaterThanOrEqual(15);
    expect(OPEN_FILM_MAHINA.dur).toBeLessThanOrEqual(22);
    const [a, b] = OPEN_FILM_MAHINA.captions;
    expect(a.at + a.dur).toBeLessThanOrEqual(PLAN2);
    expect(b.at).toBeGreaterThanOrEqual(PLAN2);
    expect(b.at + b.dur).toBeLessThanOrEqual(OPEN_FILM_MAHINA.dur - 1);
  });

  it('ses fichiers sont là, sous 16 Mo chacun, avec l’image du fondu de remplacement', () => {
    for (const u of [OPEN_FILM_MAHINA.webm, OPEN_FILM_MAHINA.mp4]) {
      const size = statSync(`public/${u.slice(2)}`).size;
      expect(size, u).toBeGreaterThan(200_000);
      expect(size, u).toBeLessThan(16 * 1024 * 1024);
    }
    expect(existsSync(`public/${OPEN_FILM_MAHINA.still!.slice(2)}`)).toBe(true);
  });

  it('la traversée mahina (sans pirates) : 15,5 s, deux plans collés à 7,5 s, le second bandeau dans le plan 2', () => {
    const PLAN2 = 7.5;
    expect(VOY_FILM_MAHINA.dur).toBe(15.5);
    const [a, b] = VOY_FILM_MAHINA.captions;
    expect(a.at + a.dur).toBeLessThanOrEqual(PLAN2 + 0.5);
    expect(b.at).toBeGreaterThanOrEqual(PLAN2);
    expect(b.at + b.dur).toBeLessThanOrEqual(VOY_FILM_MAHINA.dur - 0.5);
    for (const u of [VOY_FILM_MAHINA.webm, VOY_FILM_MAHINA.mp4]) expect(statSync(`public/${u.slice(2)}`).size, u).toBeGreaterThan(200_000);
  });

  it('la traversée des pirates : 19,6 s (trois plans, 20 s au plus), un bandeau par plan, le dernier fini avant la brume', () => {
    // (le départ 0 à 6,5 s, la haute mer 6,5 à 13,1 s, la voile noire 13,1 à 19,6 s, fondus d'une demi-seconde)
    expect(VOY_FILM_PIRATES.dur).toBeLessThanOrEqual(20);
    expect(VOY_FILM_PIRATES.dur).toBeGreaterThanOrEqual(18);
    const [a, b, c] = VOY_FILM_PIRATES.captions;
    expect(a.at + a.dur).toBeLessThanOrEqual(7);
    expect(b.at).toBeGreaterThanOrEqual(6.5);
    expect(b.at + b.dur).toBeLessThanOrEqual(13.6);
    expect(c.at).toBeGreaterThanOrEqual(13.1);
    expect(c.at + c.dur).toBeLessThanOrEqual(VOY_FILM_PIRATES.dur - 0.5);
    for (const u of [VOY_FILM_PIRATES.webm, VOY_FILM_PIRATES.mp4]) {
      const size = statSync(`public/${u.slice(2)}`).size;
      expect(size, u).toBeGreaterThan(200_000);
      expect(size, u).toBeLessThan(16 * 1024 * 1024);
    }
  });

  it('les bons bandeaux pour chaque film', () => {
    expect(openFilmCaptionAt(3, OPEN_FILM_MAHINA)).toMatchObject({ text: 'Il y a très longtemps…', sub: 'L’océan était sans fin' });
    expect(openFilmCaptionAt(13, OPEN_FILM_MAHINA)).toMatchObject({ text: 'Un peuple voguait', sub: 'cherchant sa terre' });
    expect(openFilmCaptionAt(13)).toMatchObject({ text: 'Un peuple errait' });
    expect(openFallbackPlan(OPEN_FILM_MAHINA).captions.map((c) => c.sub)).toEqual(['L’océan était sans fin', 'cherchant sa terre']);
    expect(voyFilmCaptionAt(3, false, VOY_FILM_MAHINA)).toEqual({ at: 1.2, dur: 5.6, text: 'Les pirogues prennent la mer', sub: 'Cap sur l’inconnu' });
    expect(voyFilmCaptionAt(3, false)!.text).toBe('Un navire prend la mer');
    expect(voyFilmCaptionAt(10, false, VOY_FILM_MAHINA)!.text).toBe('La brume se lève…');
    expect(voyFilmCaptionAt(15, false, VOY_FILM_PIRATES)!.text).toBe('Une voile noire à l’horizon');
    expect(voyFilmCaptionAt(3, true, VOY_FILM_MAHINA)).toEqual(VOY_WAIT);
    // (le plan en direct ne change pas : le chef plante aussi son bâton sur le sable du lagon)
    expect(OPEN_LIVE_CAPTION.text).toBe('Ici, le chef planta son bâton');
  });

  it('les fichiers à essayer, dans l’ordre : ceux du peuple, puis ceux du repli, chacun avec son film', () => {
    expect(filmChain(openFilmsFor('polynesiens'), webmOk).map((x) => [x.url, x.film === OPEN_FILM_MAHINA])).toEqual([
      ['./ouverture/ouverture-mahina.webm', true], ['./ouverture/ouverture-mahina.mp4', true],
      ['./ouverture/ouverture.webm', false], ['./ouverture/ouverture.mp4', false],
    ]);
    expect(filmChain(voyFilmsFor('polynesiens'), (t) => (t.includes('webm') ? '' : 'maybe')).map((x) => x.url))
      .toEqual(['./voyage/traversee-pirates.mp4', './voyage/traversee-mahina.mp4', './voyage/traversee.mp4']);
  });

  it('le fichier des Mahina manque (le site rend sa page) : le film européen et ses bandeaux', async () => {
    const real = globalThis.fetch, seen: string[] = [];
    globalThis.fetch = site({ './voyage/traversee.webm': 4000, './voyage/traversee.mp4': 4000 }, seen);
    try {
      const got = await fetchFirstFilm(voyFilmsFor('polynesiens'), webmOk, () => {}, new AbortController().signal);
      expect(got?.film).toBe(VOY_FILM);
      expect(seen).toEqual(['./voyage/traversee-pirates.webm', './voyage/traversee-pirates.mp4', './voyage/traversee-mahina.webm', './voyage/traversee-mahina.mp4', './voyage/traversee.webm']);
      URL.revokeObjectURL(got!.url);
    } finally { globalThis.fetch = real; }
    expect(notFilm('text/html; charset=utf-8')).toBe(true);
    expect(notFilm('video/mp4')).toBe(false);
    expect(notFilm(null)).toBe(false);
  });

  it('le fichier des Mahina est là : le sien', async () => {
    const real = globalThis.fetch;
    globalThis.fetch = site({ './voyage/traversee-pirates.mp4': 4000, './voyage/traversee.webm': 4000 });
    try {
      const got = await fetchFirstFilm(voyFilmsFor('polynesiens'), webmOk, () => {}, new AbortController().signal);
      expect(got?.film).toBe(VOY_FILM_PIRATES);
      URL.revokeObjectURL(got!.url);
      // (l'Europe n'essaie jamais le film des Mahina)
      const eu = await fetchFirstFilm(voyFilmsFor('europe'), webmOk, () => {}, new AbortController().signal);
      expect(eu?.film).toBe(VOY_FILM);
      URL.revokeObjectURL(eu!.url);
    } finally { globalThis.fetch = real; }
  });

  it('le peuple d’une partie neuve : celui choisi, dans tous les modes (ouvert le 12 déc. 2026)', () => {
    expect(CIV_OPEN).toBe(true);
    for (const d of DIFFICULTIES) expect(peopleOf(d, 'polynesiens'), d).toBe('polynesiens');
    expect(peopleOf('normal', 'europe')).toBe('europe');
  });

  it('les films européens de repli sont bien là', () => {
    for (const f of [OPEN_FILM, VOY_FILM]) for (const u of [f.webm, f.mp4]) expect(existsSync(`public/${u.slice(2)}`), u).toBe(true);
    expect(existsSync('public/ouverture/vallee.webp')).toBe(true);
  });

  it('les bandeaux des Mahina ont leur anglais, sans point-virgule', () => {
    const texts = [...OPEN_FILM_MAHINA.captions, ...VOY_FILM_MAHINA.captions, ...VOY_FILM_PIRATES.captions].flatMap((c) => [c.text, ...(c.sub ? [c.sub] : [])]);
    for (const t of texts) expect(t).not.toContain(';');
    setLang('en', false);
    try {
      for (const t of texts) { expect(tr(t)).not.toBe(t); expect(tr(t)).not.toContain(';'); }
    } finally { setLang('fr', false); }
  });
});
