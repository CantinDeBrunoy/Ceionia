// Le jeu dans un Chrome sans fenêtre, son coupé, sur un serveur neuf (donc toujours le code du moment). Chrome est cherché à sa place sur Mac : ailleurs, donner son chemin dans la variable `CHROME`.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
export const RACINE = resolve(new URL('../../../..', import.meta.url).pathname);
export const SORTIE = join(RACINE, '.claude/maquette/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function ouvrir(large = 1366, haut = 768) {
  const srv = await createServer({ configFile: join(RACINE, '.claude/skills/essai-en-jeu/vite-muet.config.ts'), cacheDir: join(RACINE, '.claude/maquette/.vite'), logLevel: 'error', server: { host: '127.0.0.1', port: 5400 + Math.floor(Math.random() * 500) } });
  await srv.listen();
  const url = `http://127.0.0.1:${srv.httpServer.address().port}/`;
  const port = 9400 + Math.floor(Math.random() * 500), profil = mkdtempSync(join(tmpdir(), 'ceionia-maquette-'));
  const proc = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--headless=new', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1600,900', 'about:blank'], { stdio: 'ignore' });
  let ws, fini = false;
  const fermer = async (code = 0) => { if (fini) return; fini = true; try { ws?.close(); proc.kill(); } catch { /* déjà fermé */ } await srv.close().catch(() => {}); await sleep(700); try { rmSync(profil, { recursive: true, force: true }); } catch { /* encore tenu */ } process.exit(code); };
  process.on('uncaughtException', (e) => { console.error(e); fermer(1); }); process.on('unhandledRejection', (e) => { console.error(e); fermer(1); });
  process.on('SIGINT', () => fermer(1)); process.on('SIGTERM', () => fermer(1));
  let but = null;
  for (let i = 0; i < 80 && !but; i++) { try { but = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* pas encore prêt */ } if (!but) await sleep(250); }
  if (!but) throw new Error('Chrome ne répond pas');
  ws = new WebSocket(but); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map(), erreurs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data), w = wait.get(m.id);
    if (w) { wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); }
    else if (m.method === 'Runtime.exceptionThrown') erreurs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) erreurs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  };
  const send = (method, params = {}) => { const i = ++id; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((res, rej) => wait.set(i, [res, rej])); };
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const taille = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send('Page.enable'); await send('Runtime.enable'); await taille(large, haut);
  // partie de bac à sable lancée d'office : `3|fresh|sandbox|<âge>` et, pour une autre civilisation, `||polynesiens`
  let boot = null;
  const partie = async (age, civ = '') => {
    if (boot) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: boot });
    boot = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') { localStorage.clear(); localStorage.setItem('village-lowpoly:v1:settings', JSON.stringify({ noIntro: true, quality: 'high' })); localStorage.setItem('ceionia.audience', JSON.stringify({ off: true })); sessionStorage.setItem('village-lowpoly:autostart', '3|fresh|sandbox|${age}${civ ? `||${civ}` : ''}'); }` })).identifier;
    await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url });
    for (let i = 0; i < 240; i++) { await sleep(500); if (await ev('!!window.__game && window.__game.loadStats?.warmUp > 0 && !document.getElementById("loadScreen")').catch(() => false)) { await ev('void (__game.saveNow = () => {})'); return; } }
    throw new Error('le jeu ne démarre pas');
  };
  const photo = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64');
  return { ev, send, taille, partie, photo, fermer, erreurs, sleep };
}
