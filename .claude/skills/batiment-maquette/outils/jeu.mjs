// Captures en jeu sans fenêtre : une rue d'essai avec le bâtiment et ses voisins, à chaque âge, de jour et de nuit.
//   node .claude/skills/batiment-maquette/outils/jeu.mjs <sorte> <âges, ex. 2,3,4,5> [voisins, ex. tavern,barber] [civilisation, ex. polynesiens]
// Un bâtiment réservé à une île (tête de pont, concession) est posé quand même, si ses cases sont libres : seule l'image compte
// Par âge : jour de près (1366 × 768), nuit de près (1280 × 720), jour de plus loin (1024 × 768)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ouvrir, SORTIE } from './navigateur.mjs';
mkdirSync(SORTIE, { recursive: true });
const [sorte, ages, voisins = 'tavern,barber', civ = ''] = process.argv.slice(2);
const n = await ouvrir();
for (const age of ages.split(',').map(Number)) {
  await n.taille(1366, 768); await n.partie(age, civ);
  const put = await n.ev(`(async () => {
    const { KINDS } = await import('/src/build/catalog.ts'), g = __game, w = g.world, t = g.cam.target, k = '${sorte}', vs = '${voisins}'.split(','), s = KINDS[k].size, put = [];
    const nord = ['house', k, 'house', k, vs[0], 'house'], sud = ['house', 'house', k, 'house', vs[1] ?? 'house', 'house'];
    const taille = (q) => KINDS[q]?.size ?? 1, long = Math.max(...[nord, sud].map((l) => l.reduce((a, q) => a + taille(q), 0))), haut = Math.max(...[...nord, ...sud].map(taille)), prof = 2 * haut + 1;
    const cx = Math.floor(t.x), cz = Math.floor(t.z); let best = null;
    for (let r = 0; r < 70 && !best; r++) for (let dx = -r; dx <= r && !best; dx++) for (let dz = -r; dz <= r && !best; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      let ok = true; for (let i = 0; i < long && ok; i++) for (let j = 0; j < prof && ok; j++) ok = w.canPlace('house', cx + dx + i, cz + dz + j) === null;
      if (ok) best = [cx + dx, cz + dz];
    }
    if (!best) return ['pas de place pour la rue : essayer un autre bâtiment voisin, ou noter « pas vu en jeu »'];
    const [x0, z0] = best, zr = z0 + haut;
    for (let i = 0; i < long; i++) w.setRoad(x0 + i, zr, true);
    const pose = (l, z) => { let x = x0; for (const q of l) { const d = taille(q), libre = () => { for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) if (w.canPlace('house', x + i, z(d) + j) !== null) return false; return true; }, why = w.canPlace(q, x, z(d)); if (why === null || libre()) { const b = w.place(q, x, z(d), 0, true, g.sim.age, false); put.push(q + ' âge ' + b.age); } else put.push(q + ' REFUSÉ : ' + why); x += d; } };
    pose(nord, (d) => zr - d); pose(sud, () => zr + 1);
    window.__c = [x0 + long / 2, zr]; window.__l = long;
    const st = document.createElement('style'); st.textContent = '#ui, .overlay { visibility: hidden !important; }'; document.head.append(st);
    try { g.tutorial?.stop(); } catch {}
    return put;
  })()`);
  console.log(`âge ${age} : ${put.join(' · ')}`);
  const vue = async (w, h, heure, dist, yaw, pitch, nom) => {
    await n.taille(w, h);
    await n.ev(`(async () => { const g = __game, [x, z] = __c; document.querySelectorAll('#ui .overlay:not(#menu)').forEach((e) => e.remove()); g.time.paused = false; g.time.hour = ${heure}; g.env?.setWeather?.('clear'); g.cam.jump({ x, z, dist: ${dist} * __l, yaw: ${yaw}, pitch: ${pitch} }, g.world.hAt(x, z)); await new Promise((r) => setTimeout(r, 2500)); g.time.hour = ${heure}; await new Promise((r) => setTimeout(r, 400)); })()`);
    const f = join(SORTIE, `jeu-${sorte}${civ ? '-' + civ : ''}-a${age}-${nom}.jpg`); writeFileSync(f, await n.photo()); console.log('écrit', f);
  };
  await vue(1366, 768, 11, 0.95, 0.35, 0.62, 'jour'); await vue(1280, 720, 22, 0.95, 0.35, 0.62, 'nuit'); await vue(1024, 768, 15, 2, -0.5, 0.8, 'loin');
}
const e = n.erreurs.filter((x) => !/GPU stall/.test(x)); console.log(e.length ? 'console : ' + [...new Set(e)].slice(0, 8).join('\n') : 'console : aucune erreur');
await n.fermer();
