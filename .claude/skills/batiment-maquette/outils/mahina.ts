// Compte les modèles propres aux Mahina (sorte × âge) : triangles, version de loin, et ce que vaut le modèle commun au même âge
//   npx vite-node .claude/skills/batiment-maquette/outils/mahina.ts > liste.json
import { getModel } from '../../../../src/render/models';
import { KINDS, KIND_ORDER } from '../../../../src/build/catalog';
import * as civ from '../../../../src/civ';
const tris = (g: any) => (g ? g.attributes.position.count / 3 : 0);
const compte = (k: any, a: number) => { const m: any = getModel(k, a, { v: 0, L: false, R: false, F: true }); return [Math.round(tris(m.body) + tris(m.glow) + tris(m.crowd) + (m.sways ?? []).reduce((s: number, w: any) => s + tris(w.geo) + tris(w.glow), 0) + tris(m.rotor?.geo)), m.far ? Math.round(tris(m.far.body) + tris(m.far.glow)) : 0]; };
const out: any[] = [], sortes = [...KIND_ORDER, 'manor'] as any[];
for (const k of new Set(sortes)) for (let a = KINDS[k as keyof typeof KINDS].minAge; a < 6; a++) {
  civ.setCiv('europe' as any); const e = compte(k, a);
  if (!civ.civDone('polynesiens', k, a)) { out.push({ k, a, propre: false, e, size: (KINDS as any)[k].size, cat: (KINDS as any)[k].cat }); continue; }
  civ.setCiv('polynesiens' as any); const m = compte(k, a);
  out.push({ k, a, propre: true, m, e, size: (KINDS as any)[k].size, cat: (KINDS as any)[k].cat });
}
console.log(JSON.stringify(out));
