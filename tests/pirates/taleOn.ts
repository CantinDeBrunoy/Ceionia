import { beforeEach } from 'vitest';
import { setTale } from '../../src/sim/tale';

/** Les tests importés après ce module se jouent sur la carte pirate : le récit des Septi et des Écumeurs, avant chaque test */
setTale({ isles: { kind: 'pirates' } } as never);
beforeEach(() => setTale({ isles: { kind: 'pirates' } } as never));
