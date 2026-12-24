// Planches de vignettes sans fenêtre : node .claude/skills/batiment-maquette/outils/planche.mjs <plan.json>
// plan.json : [{ "out": "barbier.jpg", "cols": 3, "cw": 620, "ch": 460, "night": false, "dir": [0.95, 0.85, 1.3], "same": false, "civ": "polynesiens",
//                "items": [[sorte, âge, variante, "titre", rayon|null, deLoin, ancien]] }, …]
// `civ` : les modèles d'un autre peuple (à retirer pour les nôtres). `dir` : d'où regarde la caméra ([-0.95, 0.85, -1.3] pour le dos). `ancien` : après avant.sh <commit>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ouvrir, SORTIE } from './navigateur.mjs';
mkdirSync(SORTIE, { recursive: true });
const plans = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const n = await ouvrir(); await n.partie(4);
for (const p of [plans].flat()) {
  p.cols ??= 3; p.cw ??= 620; p.ch ??= 460; p.items = p.items.map((i) => i.map((x) => x ?? undefined));
  await n.ev(`(async () => { window.__planche = ${JSON.stringify(p)}; __planche.items = __planche.items.map((i) => i.map((x) => x ?? undefined)); await import('/.claude/skills/batiment-maquette/outils/planche-page.ts?t=' + Date.now()); })()`);
  writeFileSync(join(SORTIE, p.out), Buffer.from((await n.ev('window.__image')).split(',')[1], 'base64')); console.log('écrit', join(SORTIE, p.out));
}
const e = n.erreurs.filter((x) => !/GPU stall|THREE.THREE/.test(x)); if (e.length) console.log('console :', [...new Set(e)].slice(0, 8).join('\n'));
await n.fermer();
