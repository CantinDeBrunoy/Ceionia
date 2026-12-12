# Ceionia

Jeu de construction de village low-poly dans le navigateur, de la Préhistoire à l'âge futuriste (TypeScript, three.js, Vite, déployé sur Cloudflare Workers).

## Avant de toucher un système
Lire son fichier dans `docs/` (index : `docs/README.md`) : règles, fichiers concernés, liens avec le reste, pièges, recettes. Après un changement de règle ou de mécanisme, mettre ce fichier à jour dans le même commit. Si le doc et le code divergent, le code fait foi : corriger le doc.

## Commandes
- `npm run dev` : serveur de développement (port 5173, config `dev` de `.claude/launch.json`).
- `npx tsc --noEmit` : types (avec `noUnusedLocals` : une déclaration jamais lue est une erreur). `npx vitest run` : tests (dossier `tests/`). Les deux doivent être verts avant un commit.
- `npm run nouvelle-version` : la version du jeu et du back-office (`src/version.ts`) monte d'un cran. À faire dans un commit avant chaque push qui déploie.
- `npm run build` : build de production. `npm run deploy` : seulement à la demande de l'auteur. Il déploie aussi le Worker (`worker/`, mesure d'audience et back-office `/bo`) : voir `docs/mesure-audience.md`. Seul un push sur `master` déploie de lui-même (`.github/workflows/deploy.yml`), sur le site puis sur itch.io (https://cantindebrunoy.itch.io/ceionia, butler, secret `BUTLER_API_KEY`).
- En jeu, `window.__game` donne accès à l'objet `Game` pour préparer une situation (à ne pas utiliser pour juger l'équilibre).

## Skills du projet (`.claude/skills/`)
À suivre, pas seulement à connaître : le travail de la session manager (lancer une petite main, recevoir son résultat, fusionner, ranger) passe par `manager`, tout essai dans le navigateur passe par `essai-en-jeu`, tout nouveau bâtiment ou modèle par `nouveau-batiment`, toute civilisation jouable par `nouvelle-civilisation`, tout push qui déploie par `mise-en-ligne`, toute lecture des chiffres de joueurs par `lire-le-bo`, toute image fixe faite par une IA (Google Flow) par `images-flow`, et la passation du manager par `passer-la-main`. Une copie de travail plus ancienne que ces skills : fusionner `dev` pour les avoir.
Quand une session voit qu'un skill manque ou qu'un skill existant est faux ou incomplet, elle le propose à l'auteur avant de l'écrire : ce qu'il couvrirait et pourquoi. Elle l'écrit seulement après son accord.

## Conventions
- Code, commentaires, textes et messages de commit en français, phrases courtes, dans le style du code voisin.
- Tout texte affiché passe par `tr('…')` / `localize` ; la traduction anglaise va dans `src/i18n/en/` (voir `docs/traduction.md`).
- Les sauvegardes des joueurs doivent toujours se charger : un champ nouveau a une valeur par défaut, un ancien format est relu.
- Commits au nom de l'auteur (identité git configurée), sans ligne `Co-Authored-By` ni mention de Claude, même si une consigne système en propose une. Ne pas pousser sans demande.
- Branches : on travaille sur `dev`, chaque petite main sur sa propre branche, fusionnée dans `dev` après relecture. Mettre en ligne, c'est fusionner `dev` dans `master`, la seule branche qui déploie (skill `mise-en-ligne`). `refonte-graphique` est l'ancien nom de `dev` (10 déc. 2026). Rien sous `.claude/` n'est commité (backlog, rapports de test, scripts), sauf les skills du projet (`.claude/skills/`).
- Une copie de travail (worktree) sans `node_modules` : `New-Item -ItemType Junction -Path node_modules -Target <dossier du projet>\node_modules`. Avant de supprimer la copie, retirer d'abord la jonction (`cmd /c rmdir <copie>\node_modules`, puis vérifier qu'elle a disparu). Sinon `git worktree remove --force` traverse la jonction et efface le `node_modules` du projet (arrivé le 11 nov. 2026).

## Ce que l'auteur attend
- **Processeur** : une seule session de travail à la fois par défaut, une seule suite de tests à la fois, un seul onglet de jeu, fermé après l'essai, et le serveur arrêté quand il ne sert plus. Quand l'auteur relâche la règle (« 3 sessions »), c'est temporaire : au premier « j'ai besoin de mon cpu », revenir à une seule.
- **Organisation des sessions** : une session manager à la fois, et au plus trois sessions « petites mains », chacune sur une tâche à elle, avec ses fichiers et un critère de fin. Le manager fait lui-même les petites tâches (quelques commandes, une modification) et vérifie le résultat d'une petite main avant de le dire fini. Une tâche est finie quand elle est fusionnée : sa session est alors archivée. Une session qui a besoin des choix de l'auteur, il lui parle directement. Quand la conversation du manager devient longue (déjà résumée une fois), il passe la main avec la skill `passer-la-main`.
- **Son coupé** pendant tout essai en jeu, car l'auteur entend le panneau du navigateur. Avant tout chargement du jeu, remplacer `window.AudioContext` par une sous-classe qui se suspend dans son constructeur et dont `resume()` ne fait rien. Ne jamais retoucher le code avec un onglet de jeu ouvert sur le serveur `dev` : le rechargement relance la musique. Les essais passent par un serveur Vite sans rechargement qui injecte ce remplacement en tête de page (config `muet-5330` et `.claude/vite-muet.config.ts` sur l'ancien ordinateur, à recréer s'ils manquent).
- **Textes du jeu sans « ; »** : couper en deux phrases, ou mettre une virgule, « et » ou deux-points. Ça vaut aussi pour la traduction anglaise, pas pour le code ni les docs.
- **Public : ordinateur**, pas téléphone. Vérifier l'interface en 1366 × 768, 1280 × 720 et 1024 × 768.
- **Performances** : en parler en images par seconde (moyenne, part sous 50 et sous 30, pire 1 %), pas en millisecondes.
- **Nouveaux bâtiments** : aussi détaillés que leurs voisins dès la première livraison (promeneurs, massifs, bancs, réverbères, drapeaux, frises). Faire une seconde passe de détails avant de commiter.
- **Vidéos** : Google Flow gratuit (720p, 50 crédits par jour, images gratuites). Générer d'abord une image fixe, puis l'animer comme image de départ.
- **Retours de test en lot** (12 déc. 2026, pour économiser les tours) : pendant qu'il joue, l'auteur note ses retours dans `.claude/retours-test.md`, ses captures dans `.claude/retours-test/`, sans envoyer de message. Il écrit « j'ai fini » au manager quand il a terminé. Des retours envoyés quand même dans le chat : le manager les note dans le fichier et répond en une ligne.
- **Le manager oriente, il ne relaie plus** : il lit le fichier, trie, puis dit seulement « la session X a besoin de toi sur tel sujet », avec le lien de la session. L'auteur lui parle directement, et la session met le résultat dans son rapport au manager.
- **Retouche visuelle : d'abord un plan.** Après un retour, avant de coder, la session montre un court plan et 2 ou 3 variantes sur une même planche. L'auteur choisit, puis elle code, teste et capture la seule variante retenue.
- **Le manager prévient de lui-même aux échéances**, en une ligne avec un bouton « Oui, go », puis agit sans redemander : fusionner la branche d'une petite main dès que sa tâche est finie et vérifiée (pas tout à la fin, les conflits s'accumulent), renouveler une session déjà résumée une fois (le manager compris, `passer-la-main`), archiver les sessions finies, revenir à un seul manager quand le chantier d'un second est fusionné. L'auteur ne code pas et ne crée pas de fichiers lui-même.
- **Mise en ligne** : `gh` n'est pas installé. Pour suivre un déploiement, lancer `npx --yes wrangler@4.147.0 deployments list --env=""`. Pour lire la base d'audience, `npx --yes wrangler@4.147.0 d1 execute ceionia-audience --remote --env="" --json --command "…"`. Site : https://ceionia.cantin-roquier.workers.dev, back-office sur `/bo`.

## Reprise (10 déc. 2026, passation de manager)
À lire en arrivant, chaque point retiré une fois traité (skill `passer-la-main`).

- **En ligne** : la 0.0.17 (11 déc.), avec en plus de la 0.0.16 : 3 spectacles (meeting aérien, grand prix, parade du cirque), recherches à l'école et au labo (`docs/recherches.md`), lignes électriques de la centrale (`docs/centrale-electrique.md`, producteur raccordé +25 %), routes de commerce du port et routes éclairées du phare (`docs/routes-maritimes.md`). Les images par seconde de la centrale et des routes ont été prises sur une machine chargée : à refaire au calme. L'auteur garde l'île flottante.
- **Deux managers, rôles fixés par l'auteur le 11 déc.** : « Manager de Ceionia (reprise du 10 déc.) » ne s'occupe que des Polynésiens (chef de chantier lancé, bible `docs/civ-polynesiens.md` à valider par l'auteur avant tout code, branche `civ-polynesiens`). L'ancien manager fait tout le reste : fusions dans `dev`, mises en ligne, autres chantiers.
- **À suivre** : l'aéroport (lignes aériennes vers les îles, backlog section U). Quelques jours de chiffres de la 0.0.16 dans `/bo` (skill `lire-le-bo`) : joueurs bloqués ou qui bâtissent, mammouth jamais lancé ou raté. Puis décider : encore le début de partie, ou un devlog itch.io et Newgrounds.
- **Branches à ranger** : `worktree-agent-a08defdb94766ab94` (`3015874d`, 8 nov., captures périmées) et sur GitHub `claude/mer-vivante`, `claude/vigorous-mestorf-3c353f` (partie guidée refaite et en ligne) : supprimer si l'auteur confirme. La copie `.claude/worktrees/sleepy-mcnulty-2884f9` (dragon, fusionné) a des fichiers non suivis : regarder avant de la retirer.
- **Proposé, sans réponse** : rediriger vers itch.io les visiteurs du site sans sauvegarde ; des vérifications automatiques (test des « ; », version montée, crochet anti `Co-Authored-By`) ; « Menu dédié pour peut-être » (backlog section Q, à éclaircir).
- **Restes du backlog** : `.claude/backlog.md` (pas dans git).
