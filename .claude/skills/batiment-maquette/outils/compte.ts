// Triangles d'un modèle, par âge et par variante, et les lignes qui en coûtent le plus.
//   npx vite-node .claude/skills/batiment-maquette/outils/compte.ts <sorte> <âges, ex. 2,3,4,5> <fichier du modèle, ex. baths.ts>
//   CIV=polynesiens devant la commande : le modèle des Mahina
import { getModel } from '../../../../src/render/models';
import { Parts } from '../../../../src/render/parts';
import { setCiv } from '../../../../src/civ';
if (process.env.CIV) setCiv(process.env.CIV as never);
const [kind, ages, fichier] = process.argv.slice(-3), re = new RegExp(fichier.replace('.', '\\.') + ':(\\d+)');
const tris = (g: any) => (g ? g.attributes.position.count / 3 : 0), parLigne = new Map<number, number>();
let on = false;
for (const name of ['add', 'water'] as const) {
  const old = (Parts.prototype as any)[name];
  (Parts.prototype as any)[name] = function (g: any, ...a: any[]) {
    if (on) {
      const n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      const ls = (new Error().stack ?? '').split('\n').map((l) => +(re.exec(l)?.[1] ?? 0)).filter(Boolean);
      const top = ls.length > 1 ? ls[ls.length - 3] ?? ls[0] : ls[0] ?? 0;
      parLigne.set(top, (parLigne.get(top) ?? 0) + n);
    }
    return old.call(this, g, ...a);
  };
}
for (const age of ages.split(',').map(Number)) for (let v = 0; v < 3; v++) {
  parLigne.clear(); on = v === 0;
  const m: any = getModel(kind as any, age, { v, L: false, R: false, F: true }); on = false;
  const sw = (m.sways ?? []).reduce((s: number, w: any) => s + tris(w.geo) + tris(w.glow), 0);
  const near = tris(m.body) + tris(m.glow) + tris(m.crowd) + sw + tris(m.rotor?.geo), far = tris(m.far?.body) + tris(m.far?.glow);
  m.body.computeBoundingBox(); const b = m.body.boundingBox;
  console.log(`${kind} ${age} v${v} : près ${near}, loin ${far}, haut ${b.max.y.toFixed(2)}, x ${b.min.x.toFixed(2)} à ${b.max.x.toFixed(2)}, z ${b.min.z.toFixed(2)} à ${b.max.z.toFixed(2)}, pièces animées ${(m.sways ?? []).length}, fumées ${m.smoke.length / 4}`);
  if (!v) console.log('   ', [...parLigne].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([l, n]) => `l${l}:${n}`).join('  '));
}
