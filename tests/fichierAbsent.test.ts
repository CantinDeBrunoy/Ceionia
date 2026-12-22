import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import worker, { missing } from '../worker/index';

/**
 * Une adresse sans fichier, sur le site : jamais gardée par le navigateur. Sinon la règle « un an » de `public/_headers`
 * retient l'erreur sous le nom d'un fichier de code, et le jeu ne s'ouvre plus chez ce joueur
 */
const site = 'https://jeu.test';

describe('un fichier absent du site', () => {
  it('un script absent : 404, jamais gardée', async () => {
    const r = await worker.fetch(new Request(`${site}/assets/index-absent.js`, { headers: { 'sec-fetch-mode': 'cors', accept: '*/*' } }), {});
    expect(r.status).toBe(404);
    expect(r.headers.get('cache-control')).toBe('no-store');
  });
  it('une page qui n’existe pas : retour au jeu, jamais gardé', () => {
    for (const headers of [{ 'sec-fetch-mode': 'navigate' }, { accept: 'text/html,*/*' }] as Record<string, string>[]) {
      const r = missing(new Request(`${site}/jeu`, { headers }));
      expect([r.status, r.headers.get('location'), r.headers.get('cache-control')]).toEqual([302, '/', 'no-store']);
    }
  });
  it('les fichiers statiques ne répondent pas à la place d’un fichier absent', () => {
    expect(readFileSync('wrangler.jsonc', 'utf8')).toContain('"not_found_handling": "none"');
    expect(readFileSync('public/_headers', 'utf8')).toContain('immutable');
  });
});
