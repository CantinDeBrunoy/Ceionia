/*
 * Banc « petite machine » : le début d'une partie neuve (carte 192, une dizaine de bâtiments), processeur bridé, en images par
 * seconde, qualité par qualité. Chrome sans fenêtre, son coupé, profil neuf, build servi par ce script.
 *
 *   npx vite build --minify false --outDir <dist>     (non minifié : les noms du profil restent lisibles)
 *   node tools/bench/leger.mjs --dist <dist> [--throttle 4] [--q high,low] [--seconds 15] [--tours 1] [--village neuve|petit]
 *                              [--profil] [--shot dossier] [--out rapport.json] [--avant "code"] [--eval fichier.js]
 *                              [--village maquette --kind quarry --age 2 --nb 36] [--zoom 14,70]
 *
 * Chaque qualité se mesure vue fixe puis vue en rotation : images par seconde (moyenne, part sous 50 et sous 30, pire 1 %),
 * puis le détail du script par poste, dans une passe à part. `--profil` ajoute le profil par fonction (vue fixe).
 * `--eval` : sans rien mesurer, évalue ce fichier dans la page à chaque qualité et affiche ce qu'il rend (recensements).
 * `--avant` : du code évalué après chaque réglage de qualité (essayer un allègement sans refaire le build)
 * `--village maquette` : bac à sable à l'âge `--age`, `--nb` exemplaires de `--kind` serrés autour de la vue, entre des maisons
 * (pour mesurer un bâtiment refait façon maquette, avant et après). `--kind` accepte une liste (`quarry,sawmill,mill`) : les
 * sortes alternent.
 * `--zoom a,b` : en plus, une passe où la caméra va et vient entre a et b cases (une fois toutes les 4 s), pour mesurer les
 * à-coups des bâtiments qui passent de leur version de près à celle de loin. `pire` : la plus longue image, en images par seconde.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, existsSync, statSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, extname, resolve, sep } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a, i, all) => (a.startsWith('--') ? [a.slice(2), all[i + 1] === undefined || all[i + 1].startsWith('--') ? true : all[i + 1]] : null)).filter(Boolean));
const dist = resolve(String(args.dist)), throttle = Number(args.throttle ?? 4), seconds = Number(args.seconds ?? 15), tours = Number(args.tours ?? 1);
const qualities = String(args.q ?? 'high,low').split(','), village = String(args.village ?? 'neuve');
const mKind = String(args.kind ?? 'quarry'), mAge = Number(args.age ?? 2), mNb = Number(args.nb ?? 36);
const PORT = Number(args.port ?? 5351), chrome = args.chrome ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = resolve(join(dist, p));
  if (!f.startsWith(dist + sep) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
}).listen(PORT, '127.0.0.1');

// son coupé, hasard reproductible (la même carte à chaque essai), partie neuve lancée d'office sans la cinématique d'ouverture
const BOOT = `(() => {
  const Base = window.AudioContext || window.webkitAudioContext;
  if (Base) { class Muet extends Base { constructor(...a) { super(...a); try { super.suspend(); } catch (e) {} } resume() { return Promise.resolve(); } } window.AudioContext = Muet; window.webkitAudioContext = Muet; }
  const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return play.call(this); };
  let s = 2026; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  localStorage.setItem('village-lowpoly:v1:settings', JSON.stringify({ noIntro: true, quality: 'high' }));
  localStorage.setItem('ceionia.audience', JSON.stringify({ off: true }));
  sessionStorage.setItem('village-lowpoly:autostart', '${village === 'maquette' ? `3|fresh|sandbox|${mAge}` : '3|fresh|normal|0'}');
})();`;

const port = 9400 + Math.floor(Math.random() * 400), profile = mkdtempSync(join(tmpdir(), 'ceionia-leger-'));
const proc = spawn(chrome, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--headless=new', '--use-angle=d3d11', '--enable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1600,900', 'about:blank'], { stdio: 'ignore' });
const done = (c) => { try { proc.kill(); } catch { /* déjà fermé */ } srv.close(); setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch { /* encore tenu */ } process.exit(c); }, 800); };
process.on('uncaughtException', (e) => { console.error(e); done(1); });
process.on('unhandledRejection', (e) => { console.error(e); done(1); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* pas encore prêt */ } if (!wsUrl) await sleep(250); }
const ws = new WebSocket(wsUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data), w = wait.get(m.id); if (w) { wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } };
const send = (method, params = {}) => { const i = ++id; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((res, rej) => wait.set(i, [res, rej])); };
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: 1920, screenHeight: 1080 });
await send('Page.addScriptToEvaluateOnNewDocument', { source: BOOT });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
let ready = false;
for (let i = 0; i < 360 && !ready; i++) { await sleep(500); ready = await ev('!!window.__game && window.__game.loadStats?.warmUp > 0 && !document.getElementById("loadScreen")').catch(() => false); }
if (!ready) throw new Error('le jeu ne démarre pas');
await sleep(2000);
await ev(readFileSync(new URL('./page.js', import.meta.url), 'utf8'));

// outils dans la page : fenêtres fermées, petit village autour de la vue, rotation, relevé des images, chronos par poste
await ev(`(() => {
  const g = __game, X = (window.__x = {});
  g.saveNow = () => {};
  for (const [o, ms] of [[g.worldChoice, ['show']], [g.portalChoice, ['show']], [g.diploChoice, ['showAlly', 'showPath']]]) for (const m of ms) if (o && typeof o[m] === 'function') o[m] = () => {};
  X.clear = () => { document.querySelectorAll('#ui .overlay:not(#menu)').forEach((e) => e.remove()); g.time.paused = false; g.time.speed = 1; return g.ui.menuOpen(); };
  let spin = 0, zoom = null, zt = 0; const cu = g.cam.update;
  g.cam.update = function (dt, ...a) {
    if (spin) this.goal.yaw += spin * dt;
    // va-et-vient du zoom : triangle de 4 s entre a et b cases
    if (zoom) { zt += dt; const k = Math.abs(((zt / 4) % 1) * 2 - 1); this.goal.dist = zoom[0] + (zoom[1] - zoom[0]) * k; }
    return cu.call(this, dt, ...a);
  };
  X.spin = (v) => { spin = v; };
  X.zoom = (z) => { zoom = z; zt = 0; if (!z) X.home(); };
  // toujours la même vue au départ : la rotation laisse la caméra n'importe où
  const home = { x: g.cam.target.x, z: g.cam.target.z };
  X.home = () => { const c = __bench.center(), x = c ? c[0] : home.x, z = c ? c[1] : home.z; g.cam.jump({ x, z, dist: 34, yaw: 0.75, pitch: 0.85 }, g.world.hAt(x, z)); };
  X.start = () => {
    const w = g.world, t = g.cam.target, cx = Math.floor(t.x), cz = Math.floor(t.z), put = [];
    for (const kind of ['gather', 'house', 'house', 'house', 'house', 'well', 'lumber', 'farm', 'quarry', 'house']) {
      let ok = false;
      for (let r = kind === 'gather' ? 0 : 2; r < 30 && !ok; r++) for (let a = 0; a < 24 && !ok; a++) {
        const x = cx + Math.round(Math.cos(a * 0.2618) * r), z = cz + Math.round(Math.sin(a * 0.2618) * r);
        if (w.canPlace(kind, x, z) === null) { w.place(kind, x, z, 0, true, 0, false); put.push(kind); ok = true; }
      }
    }
    g.sim.pop = 12;
    return put;
  };
  // le village de mesure d'un bâtiment refait : nb exemplaires serrés autour de la vue, une maison sur trois cases libres
  X.maquette = (kinds, nb) => {
    const w = g.world, t = g.cam.target, cx = Math.floor(t.x), cz = Math.floor(t.z), ks = kinds.split(','), got = {};
    let n = 0, h = 0;
    for (let r = 1; r < 40 && n < nb; r++) for (let a = 0; a < 8 * r && n < nb; a++) {
      const x = cx + Math.round(Math.cos(a * Math.PI / (4 * r)) * r), z = cz + Math.round(Math.sin(a * Math.PI / (4 * r)) * r), kind = ks[n % ks.length];
      if (w.canPlace(kind, x, z) === null) { if ((x + z) % 3 === 0) { if (w.canPlace('house', x, z) === null) { w.place('house', x, z, 0, true, 0, false); h++; } } else { w.place(kind, x, z, 0, true, 0, false); n++; got[kind] = (got[kind] ?? 0) + 1; } }
    }
    return { ...got, house: h };
  };
  // les images pendant s secondes : durée entre deux images
  X.images = (s) => new Promise((res) => {
    const d = [], longues = []; let last = 0, t0 = 0;
    const f = (t) => { if (last) { d.push(t - last); if (t - last > 60 && longues.length < 20) longues.push([Math.round((t - t0) / 100) / 10, Math.round(t - last), Math.round(g.cam.dist), (g.glow?.renderer ?? g.thumbs.renderer).info.programs?.length, Math.round(g.time.hour * 10) / 10, g.env?.weather]); } else t0 = t; last = t; if (t - t0 < s * 1000) requestAnimationFrame(f); else {
      const sum = d.reduce((a, b) => a + b, 0), o = [...d].sort((a, b) => b - a), w = o.slice(0, Math.max(1, Math.round(d.length / 100)));
      const r1 = (v) => Math.round(v * 10) / 10;
      res({ images: d.length, moyenne: r1(1000 * d.length / sum), sous50: Math.round(100 * d.filter((v) => v > 20.5).length / d.length), sous30: Math.round(100 * d.filter((v) => v > 34).length / d.length), pire1: r1(1000 * w.length / w.reduce((a, b) => a + b, 0)), pire: r1(1000 / o[0]), mediane: r1(1000 / o[o.length >> 1]), longues, menu: g.ui.menuOpen() });
    } };
    requestAnimationFrame(f);
  });
  // le script par poste (ms par image)
  X.postes = async (s) => {
    const r = g.glow?.renderer ?? g.thumbs.renderer, t = {}, undo = [];
    const wrap = (o, name, label) => { if (!o || typeof o[name] !== 'function') return; const f = o[name], own = Object.prototype.hasOwnProperty.call(o, name); undo.push(() => { if (own) o[name] = f; else delete o[name]; }); o[name] = function (...a) { const a0 = performance.now(); try { return f.apply(this, a); } finally { t[label] = (t[label] ?? 0) + performance.now() - a0; } }; };
    wrap(g, 'frame', 'TOTAL'); wrap(g, 'renderer_render', 'rendu'); wrap(g, 'advance', 'logique'); wrap(r.shadowMap, 'render', '· ombres'); wrap(g.scene, 'updateMatrixWorld', '· matrices');
    wrap(g, 'refreshSeason', 'saison'); wrap(g.terrain, 'stepRecolor', 'sol : teintes'); wrap(g.terrain, 'animateWater', 'eau'); wrap(g.terrain, 'update', 'sol : relief');
    for (const [k, v] of Object.entries(g)) if (v && typeof v === 'object' && k !== 'world' && k !== 'scene' && k !== 'time') { for (const m of ['update', 'animate', 'step', 'pump', 'frame', 'render']) if (typeof v[m] === 'function' && !(k === 'glow') && !(k === 'cam' && m !== 'update')) wrap(v, m, k + (m === 'update' ? '' : '.' + m)); }
    let n = 0, calls = 0, tris = 0; r.info.autoReset = false; r.info.reset();
    const t0 = performance.now();
    await new Promise((res) => { const f = () => { n++; calls += r.info.render.calls; tris += r.info.render.triangles; r.info.reset(); performance.now() - t0 < s * 1000 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
    r.info.autoReset = true; for (const u of undo.reverse()) u();
    const out = {}; for (const [k, v] of Object.entries(t).sort((a, b) => b[1] - a[1])) if (v / n >= 0.05) out[k] = Math.round(v / n * 100) / 100;
    let objs = 0, vis = 0; const walk = (o, v) => { objs++; v = v && o.visible; if (v) vis++; for (const c of o.children) walk(c, v); }; walk(g.scene, true);
    return { postes: out, appels: Math.round(calls / n), triangles: Math.round(tris / n), objets: objs, visibles: vis, bêtes: g.fauna.critters?.length, acteurs: g.fauna.critters?.filter((c) => c.actor?.root.parent).length, habitants: g.agents.agents.length };
  };
  return X.clear();
})()`);

const info = await ev(`(() => { const gl = document.getElementById('view').getContext('webgl2'), d = gl.getExtension('WEBGL_debug_renderer_info'); return { gpu: gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER), N: Math.round(Math.sqrt(__game.world.occ.length)), seed: __game.world.seed, dist: __game.cam.dist }; })()`);
const built = village === 'petit' ? await ev('__bench.setup({ buildings: 25, pop: 40, age: 0 })') : village === 'maquette' ? await ev(`__x.maquette('${mKind}', ${mNb})`) : await ev('__x.start()');
console.log(JSON.stringify(info), JSON.stringify(built));
// le monde se pose (routes, végétation, habitants) avant de brider
await ev('(async () => { await __bench.frames(600); __x.clear(); try { __game.tutorial?.stop(); } catch {} await __bench.frames(60); })()');
const out = { date: new Date().toISOString(), info, built, throttle, village, runs: [] };
const fmt = (m) => `${m.moyenne} images/s | sous 50 : ${m.sous50} % | sous 30 : ${m.sous30} % | pire 1 % : ${m.pire1} | pire : ${m.pire}${m.menu ? ' | FENÊTRE OUVERTE' : ''}`;
for (let k = 0; k < tours; k++) for (const q of qualities) {
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ev(`(async () => { const g = __game; g.setQuality('${q}'); g.time.hour = 11; g.time.seasonT = 1.4; g.env.setWeather('clear'); __x.spin(0); __x.home(); __x.clear(); ${args.avant ? String(args.avant) : ''}; await __bench.frames(240); })()`);
  if (args.shot && k === 0) { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(String(args.shot), `${village}-${q}.png`), Buffer.from(s.data, 'base64')); }
  if (args.eval) { console.log(`\n${q}\n${JSON.stringify(await ev(readFileSync(String(args.eval), 'utf8')), null, 1)}`); continue; }
  await send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await ev('__bench.frames(60)');
  const run = { q, tour: k, fixe: await ev(`__x.images(${seconds})`) };
  console.log(`\n${q} (×${throttle}, tour ${k + 1})\n  fixe     ${fmt(run.fixe)}`);
  run.détail = await ev('__x.postes(6)');
  if (args.profil) {
    await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 500 }); await send('Profiler.start'); await sleep(8000);
    const { profile: p } = await send('Profiler.stop'); await send('Profiler.disable');
    const self = new Map(), byId = new Map(p.nodes.map((n) => [n.id, n])), time = new Map();
    p.samples.forEach((s, i) => time.set(s, (time.get(s) ?? 0) + p.timeDeltas[i]));
    const total = new Map(), parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const name = (n) => `${n.callFrame.functionName || '(anonyme)'}:${n.callFrame.lineNumber + 1}`;
    let all = 0; for (const [nid, t] of time) { all += t; const n = byId.get(nid); self.set(name(n), (self.get(name(n)) ?? 0) + t); const seen = new Set(); for (let i = nid; i; i = parent.get(i)) { const l = name(byId.get(i)); if (!seen.has(l)) { seen.add(l); total.set(l, (total.get(l) ?? 0) + t); } } }
    const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([l, t]) => [l, Math.round(1000 * t / all) / 10]);
    run.profil = { propre: top(self, 60), inclus: top(total, 120) };
  }
  await ev('__x.spin(0.5)'); await ev('__bench.frames(20)');
  run.rotation = await ev(`__x.images(${Math.max(6, Math.round(seconds * 0.6))})`);
  run.détailRotation = await ev('__x.postes(4)');
  await ev('__x.spin(0)');
  if (args.zoom) {
    // à 11 h : vers 17 h, les lumières du soir compilent leurs programmes (une image de 1 à 2 s, sans lien avec la bascule)
    await ev(`(() => { __game.time.hour = 11; __x.zoom([${String(args.zoom)}]); })()`); await ev('__bench.frames(20)');
    // ce que les bascules font faire au lot des corps pendant la passe (copies de géométrie, tassements, agrandissements)
    await ev(`(() => { const m = __game.buildings.batch.mesh, c = (window.__lot = { ajouts: 0, sommets: 0, tassements: 0, agrandis: 0 });
      for (const [k, f] of [['addGeometry', (g) => { c.ajouts++; c.sommets += g.attributes.position.count; }], ['optimize', () => c.tassements++], ['setGeometrySize', () => c.agrandis++]]) { const o = m[k]; m[k] = function (...a) { f(...a); return o.apply(this, a); }; } })()`);
    run.zoom = await ev(`__x.images(${Math.max(8, seconds)})`);
    run.zoom.lot = await ev('window.__lot');
    await ev('__x.zoom(null)'); await ev('__bench.frames(60)');
    console.log(`  zoom     ${fmt(run.zoom)} | lot : ${JSON.stringify(run.zoom.lot)}`);
  }
  console.log(`  rotation ${fmt(run.rotation)}\n  fixe : ${JSON.stringify(run.détail)}\n  rotation : ${JSON.stringify(run.détailRotation)}`);
  out.runs.push(run);
  if (args.out) writeFileSync(String(args.out), JSON.stringify(out, null, 1));
}
done(0);
