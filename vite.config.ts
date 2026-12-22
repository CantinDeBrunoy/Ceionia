/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { configDefaults } from 'vitest/config';

/**
 * Les textes de la langue du joueur partent dès l'ouverture de la page, en même temps que le jeu, au lieu d'attendre qu'il les
 * demande (`src/i18n/load.ts`). Le script choisit la langue comme `detect` de `src/i18n/index.ts` ; s'il se trompe, le jeu
 * demande la bonne ensuite
 */
const langPreload = (): Plugin => ({
  name: 'textes-en-avance',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle }) {
      const file = (l: string) => Object.values(bundle ?? {}).find((c) => c.type === 'chunk' && c.facadeModuleId?.replace(/\\/g, '/').endsWith(`/src/i18n/${l}/index.ts`))?.fileName;
      const en = file('en'), id = file('id');
      if (!en || !id) throw new Error('textes-en-avance : dictionnaires introuvables dans le build');
      return [{ tag: 'script', injectTo: 'head', children: `try{var f={en:'./${en}',id:'./${id}'},s=localStorage.getItem('ceionia.lang'),c=s?[s]:navigator.languages||[navigator.language],l='en';`
        + "for(var i=0;i<c.length;i++){var k=(c[i]||'').slice(0,2).toLowerCase();if(k==='in')k='id';if(k==='fr'||f[k]){l=k;break}}"
        + "({fr:[],en:['en'],id:['id','en']})[l].forEach(function(x){var e=document.createElement('link');e.rel='modulepreload';e.href=f[x];document.head.appendChild(e)})}catch(e){}" }];
    },
  },
});

export default defineConfig({
  plugins: [langPreload()],
  base: './',
  // la mesure d'audience essayée en développement (`?mesure`) : /api va au Worker de `wrangler dev`
  server: { proxy: { '/api': 'http://localhost:8787' } },
  // three.js à part : il change rarement, le navigateur le garde en cache d'une version à l'autre
  build: { chunkSizeWarningLimit: 700, rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
  // les copies de travail rangées dans .claude/ ont leurs propres tests : on ne lance que ceux du projet
  // (un délai large : en suite complète, plusieurs fichiers tournent en parallèle et certains tests dépassaient 5 s sans être en défaut ;
  // la moitié des cœurs seulement : à pleine charge, un long test sans pause bloquait son processus et vitest le croyait muet, « Timeout calling onTaskUpdate »)
  test: { exclude: [...configDefaults.exclude, '.claude/**'], testTimeout: 60000, maxWorkers: '50%' },
});
