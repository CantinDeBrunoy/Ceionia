import { describe, it, expect, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { setCiv } from '../src/civ';
import { MISSION_DIO, MAHINA_DIO, dioSrc, dioFallback } from '../src/ui/dio';

/** Le fichier servi pour un chemin `./expeditions/…` (dossier `public/`) */
const onDisk = (src: string) => existsSync(new URL(`../public/${src.slice(2)}`, import.meta.url));

/** Les dioramas des expéditions d'une partie mahina (bible `docs/civ-polynesiens.md`, sections 9 et 10) */
describe('les dioramas des Mahina', () => {
  afterEach(() => setCiv('europe'));

  it('les cinq expéditions remplacées et les 34 autres ont leur diorama mahina, et chaque fichier existe', () => {
    expect(MAHINA_DIO.size).toBe(39);
    setCiv('polynesiens');
    for (const id of MAHINA_DIO) {
      expect(MISSION_DIO.has(id)).toBe(true);
      const src = dioSrc(id);
      expect(src).toMatch(/-mahina\.webp$/);
      expect(onDisk(src), src).toBe(true);
      // (repli sur celui des Européens si le fichier manquait)
      expect(dioFallback(id)).toContain(`dio-${id}.webp`);
    }
  });

  it('les autres missions et les Européens gardent les dioramas d’origine', () => {
    setCiv('polynesiens');
    expect(dioSrc('fair')).toBe('./expeditions/dio-fair.webp');
    expect(dioFallback('fair')).toBe('');
    setCiv('europe');
    for (const id of MISSION_DIO) {
      expect(dioSrc(id)).toBe(`./expeditions/dio-${id}.webp`);
      expect(onDisk(dioSrc(id)), id).toBe(true);
    }
  });
});
