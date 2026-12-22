# Ceionia

Un jeu de construction de village low-poly, dans le navigateur. On sculpte le terrain, on bâtit, et on regarde son village traverser **6 âges**, de la Préhistoire au Futuriste, au fil de **4 saisons**, jusqu'à la colonisation d'une autre planète.

- **Jouer** : https://ceionia.cantin-roquier.workers.dev ou https://cantindebrunoy.itch.io/ceionia
- **Pour qui** : ordinateur, dans un navigateur récent avec la 3D (WebGL 2). Le tactile marche, mais le téléphone n'est pas le public visé.
- **Langues** : français, anglais, indonésien.

## Le jeu en bref

- **Trois modes** : *Bac à sable* (tout est gratuit, on choisit son âge), *Facile* (conseillé), *Normal* (chaque bâtiment se paie).
- **Deux peuples** : les Ceioniens, d'inspiration européenne, et les Mahina, un peuple de navigateurs inspiré de la Polynésie, avec leur île, leurs bâtiments, leurs expéditions et leurs adversaires.
- **Le village** : une place, des maisons, de quoi manger, boire, travailler, se soigner. Les habitants vont et viennent vraiment. Quand la population et les bâtiments d'un âge sont réunis, c'est le joueur qui choisit le moment de passer au suivant.
- **Les expéditions** : des équipes partent chasser, explorer, commercer, avec des imprévus à trancher, et rapportent des ressources ou des savoir-faire.
- **Le monde** : un continent tiré au hasard, des rivières, des biomes, des animaux, une météo, des catastrophes naturelles qu'on peut couper.
- **La suite** : les îles voisines (alliances, paix ou guerre), le portail et les Enfers, puis la fusée.

## Installation

```bash
npm install
npm run dev        # serveur de développement (http://localhost:5173)
npx tsc --noEmit   # types
npx vitest run     # tests
npm run build      # build de production, dans dist/
```

`dist/` est statique : il se dépose tel quel sur n'importe quel hébergeur.

## Mise en ligne

Un push sur **`master`**, et lui seul, met le jeu en ligne : `.github/workflows/deploy.yml` lance les tests et le build, passe les migrations de la base, déploie sur Cloudflare Workers (`wrangler.jsonc`), puis envoie le même dossier sur itch.io. Le travail se fait sur `dev`.

Les secrets du dépôt GitHub (*Settings → Secrets and variables → Actions*) : `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` pour le site, `BUTLER_API_KEY` pour itch.io. Le Worker (`worker/`) porte aussi la mesure d'audience anonyme et le back-office : voir [docs/mesure-audience.md](docs/mesure-audience.md).

## Contrôles

| Action | Souris / clavier | Tactile |
|---|---|---|
| Utiliser l'outil | clic gauche (glisser pour sculpter, tracer une route…) | un doigt |
| Choix des contrôles | au premier lancement : à la souris ou au clavier (ZQSD en AZERTY, WASD en QWERTY) ; puis Paramètres › Partie | — |
| Tourner la caméra | clic droit + glisser, ou A / E (Q / E en QWERTY) si le clavier est choisi | deux doigts (rotation) |
| Déplacer la caméra | clic milieu ou Maj + clic droit, ou flèches ; au clavier : ZQSD (WASD en QWERTY) ; à la souris : la souris au bord de l'écran, ou glisser le terrain avec l'outil « Voir » | deux doigts (glisser) |
| Zoom | molette, vers le point visé par la souris, ou + / − du pavé numérique (on peut s'approcher tout près des habitants) | pincement |
| Revenir au village | V ou Origine, ou le bouton ◎ de la barre (une seconde fois : vue d'ensemble) ; la vue cesse alors de suivre une équipe, un train ou une intervention | bouton ◎ |
| Relief | 1 monter, 2 baisser, 3 aplanir, 4 falaise, 5 creuser (eau), 0 montagne ; volcan (un clic) depuis l'onglet. Le cercle du pinceau rougit quand il touche un bâtiment : il ne modifie alors rien ; les routes gardent leur niveau, et le volcan ne se pose qu'à l'écart du village | onglet Relief |
| Nature | 6 forêt, 7 champ, 9 gomme ; biome, rochers et faille depuis l'onglet ; grotte en deux clics (sa place, puis le côté de son ouverture) | onglet Nature |
| Bâtir | un bâtiment à porte se pose en deux clics : l'endroit, puis le côté de l'entrée (marquée en or) ; Ctrl+F ou / cherche un bâtiment par son nom ; B bâtiment, R route (outil Route en main : R passe du tracé en ligne au tracé libre ; Échap oublie le point A d'une route libre), X démolir, M déplacer ; bâtiment en main : R (ou T) le tourne | onglet Bâtir (le bâtiment est posé au relâchement du doigt) |
| Fiche d'un bâtiment | outil « Voir » : clic sur le bâtiment (son emprise s'éclaire) ; Déplacer, Tourner (R), Démolir ; clic à côté ou Échap pour fermer | toucher le bâtiment |
| Taille du pinceau | [ et ] (^ et $ en AZERTY) | curseur « Taille » |
| Annuler / rétablir | Ctrl+Z / Ctrl+Y | boutons ↩️ ↪️ |
| Pause | Espace (le jeu se met aussi en pause le temps d'une décision d'expédition) | bouton ⏸ |
| Fermer une fenêtre | Échap | ✕ |
| Replier la barre du bas | recliquer l'onglet ouvert (Relief, Nature ou Bâtir) | idem |
| Mode photo | P (H masque l'interface) | bouton 📷 |

## Sauvegarde

La partie se sauvegarde seule, dans le navigateur (`localStorage`), toutes les 15 secondes et à la fermeture de l'onglet. Paramètres › Partie permet de l'exporter dans un fichier et de l'importer. Une expédition en route n'est pas gardée : au rechargement, l'équipe est rentrée. Le détail : [docs/sauvegarde.md](docs/sauvegarde.md).

## Le code

TypeScript, [three.js](https://threejs.org) et Vite, sans moteur de jeu. Les bâtiments sont dessinés par le code, un modèle par âge.

| Dossier | Contenu |
|---|---|
| `src/main.ts` | la classe `Game` : démarrage, boucle de jeu, raccourcis |
| `src/world/` | la carte : relief, eau, biomes, routes, génération du continent |
| `src/build/` | le catalogue des bâtiments et des âges, les outils de construction |
| `src/sim/` | les règles : besoins, population, missions, expéditions, guerre, ressources |
| `src/render/` | l'affichage 3D : modèles, terrain, habitants, faune, ciel, effets |
| `src/ui/` | l'interface : barres, fenêtres, tutoriel, accueil |
| `src/i18n/` | les traductions |
| `src/audio/`, `src/save/`, `src/core/` | le son, la sauvegarde, la caméra et le temps |
| `worker/`, `migrations/` | la mesure d'audience et le back-office |
| `tests/` | les tests (Vitest) |

**Pour comprendre un système, lire son fichier dans [docs/](docs/README.md)** : règles, fichiers concernés, pièges. Les consignes de travail sont dans `CLAUDE.md`.

## Crédits

Modèles 3D de [Quaternius](https://quaternius.com), licence **CC0** (domaine public), récupérés sur [Poly Pizza](https://poly.pizza/u/Quaternius) et placés dans `public/models/` : biche et cerf. Faune marine de Quaternius également (dauphin, baleine, raie manta, poissons), comme les modèles des biomes : palmiers, cactus, saule, arbres de **Ultimate Nature** (bouleau, bouleau nu, arbre commun, arbre rond, bosquet de sapins, sapin enneigé), arbre mort, nénuphars et loup ; de l'**Animated Animal Pack** : renard, cheval bai et cheval blanc, alpaga, vache, shiba et husky. Détails et souterrain, Quaternius encore : tronc moussu, souche, fougère, fleurs, champignon, minéral, toile d'araignée, et les créatures animées (zombie, squelette, araignée, slime, champignon vivant « Mushnub », fantôme). Faute de modèle animé libre de droits pour eux, le mouton, le cochon, la poule, le lapin, les canards, l'oie, la grenouille, le bouquetin, l'ours, l'éléphant, la girafe, le chameau, l'élan, le crocodile, le lézard, la tortue et le crabe sont dessinés par le jeu sur un vrai squelette (pattes en deux segments, cou, tête, mâchoire, oreilles, queue, trompe, pinces…) et animés par des clips qu'il calcule : marche, course, repos, broutage, sommeil et gestes propres (l'ours se dresse et fouille, l'éléphant barrit, la girafe écarte les pattes pour boire, le crocodile bâille au soleil, le crabe marche de côté). Les habitants, eux, sont tous dessinés par le jeu, dans le même style que les soldats, gendarmes, pompiers et ambulanciers : tenue de leur époque (peaux de bêtes, tunique drapée et sandales, cotte, chaperon et guimpe, gilet, casquette et jupe longue, tee-shirt, sweat et jean), cheveux, barbe, coiffe et couleurs propres à chacun, gestes pour marcher, courir, travailler, s'asseoir, applaudir, parler ; et les figures qu'on croise en expédition (moine, jongleur, sage, savant, nomade, tambour, pêcheur en ciré). Autres modèles CC0 récupérés sur Poly Pizza : épave de navire par Kenney, coraux par MiniPoly, algues par Mohabins, cristaux par iPoly3D, crâne, cage thoracique et os par Kay Lousberg. Les bâtiments des packs KayKit (Medieval Hexagon, City Builder Bits) et des City Kits de Kenney, d'un autre style, ont laissé la place aux modèles dessinés par le jeu : maisons à colombages, forge à l'appareil de pierre, marché, église romane à clocher-porche, moulin, château fort à créneaux et mâchicoulis, taverne, mine, tour de guet ; maison cube bardée de bois, pavillon à garage, petit immeuble à balcons et tour de bureaux à mur-rideau à l'époque moderne. Les modèles importés qui restent ont leurs couleurs d'atlas cuites en couleurs de sommets et sont mis à l'échelle de leur parcelle. Préhistoire : point d'eau d'après le **puits** de Quaternius (toit recoloré en chaume) ; atelier du tailleur de pierre (appentis, établi, meule, blocs de pierre) et camp du guérisseur (tentes de peaux, feu et marmite, couchages de fourrure) composés de pièces du **Survival Kit** de [Kenney](https://kenney.nl/assets/survival-kit) (CC0, bois et toiles recolorés), avec seau et rondins de Quaternius. Antiquité : temple et asclépiéion d'après le **Greek Temple** d'[Alexandre Thomas (Ashtom)](https://poly.pizza/m/cdMQnl19MB9) (licence **CC-BY 3.0**, marbre réchauffé ; toit de tuiles ajouté par le jeu : rangées de couvre-joints, faîtage, antéfixes et acrotères) ; atelier du potier avec l'**Amphora** de [Bruno Oliveira](https://poly.pizza/m/7Q8MkXjALbL) et les **Eight Vases** de [Paul Spooner](https://poly.pizza/m/083bnosQpkP) (CC-BY 3.0), jarre de MilkAndBanana et cruche de reyshapes (CC0), échoppe de Quaternius ; agora d'après la place à fontaine et l'étal de marché de Quaternius ; fermes d'après les petites fermes de Quaternius (CC0) ; poste des vigiles d'après la tour de pierre de Quaternius et statue de la cour de l'académie, de Quaternius aussi (CC0). Enclos : abri ouvert sur poteaux (Antiquité, toit recoloré en chaume), écurie, grange ouverte, poulailler, gerbes de foin, barrique, banc et chien de berger de Quaternius (CC0). Huttes, pontons, lampadaires et places des autres âges restent procéduraux. Chaque modèle absent ou illisible est remplacé par sa version procédurale.
