// Serveur d'essai (skill essai-en-jeu) : sans rechargement automatique, et le son coupé avant tout script de la page.
// Racine : le dossier du projet ou de la copie de travail (trois niveaux au-dessus de ce fichier)
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const MUTE = `(() => {
  const Base = window.AudioContext || window.webkitAudioContext;
  if (!Base) return;
  class Muet extends Base {
    constructor(...a) { super(...a); try { super.suspend(); } catch (e) {} }
    resume() { return Promise.resolve(); }
  }
  window.AudioContext = Muet; window.webkitAudioContext = Muet;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return play.call(this); };
  // panneau caché : les images ne viennent plus, le chargement attendrait sans fin ; une minuterie les remplace
  const raf = window.requestAnimationFrame.bind(window);
  // (la page peut se dire visible sans recevoir d'images : la première des deux, l'image ou la minuterie, l'emporte)
  const caf = window.cancelAnimationFrame.bind(window), live = new Map();
  let next = 1;
  window.requestAnimationFrame = (cb) => {
    const id = next++;
    const go = (t) => { const h = live.get(id); if (!h) return; live.delete(id); caf(h[0]); clearTimeout(h[1]); cb(t); };
    live.set(id, [raf(go), setTimeout(() => go(performance.now()), 50)]);
    return id;
  };
  window.cancelAnimationFrame = (id) => { const h = live.get(id); if (h) { caf(h[0]); clearTimeout(h[1]); live.delete(id); } };
})();`;
export default defineConfig({
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  base: './',
  server: { hmr: false, watch: { ignored: ['**/*'] } },
  plugins: [{ name: 'muet', transformIndexHtml: () => [{ tag: 'script', children: MUTE, injectTo: 'head-prepend' }] }],
});
