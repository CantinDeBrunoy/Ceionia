---
name: nouvelle-civilisation
description: Rendre Ceionia jouable avec une autre civilisation (Polynésiens, Méso-Américains, Sahel, ou les Jadéens et les Sablais des îles) : la bible du peuple, l'inventaire des modèles par sorte et par âge, le découpage en vagues, la planche de contrôle, tout ce qui n'est pas un bâtiment (habitants, navires, soldats, textes, cinématiques, archipel, sauvegarde, bo) et le test de couverture. À utiliser par le manager pour préparer le chantier, et par chaque session qui en fait une vague. Chaque bâtiment se dessine ensuite avec la skill batiment-maquette.
---

# Nouvelle civilisation

Une civilisation jouable, c'est le village du joueur dessiné dans un autre style, de la Préhistoire au Futuriste : environ 135 sortes de bâtiments (`getModel` de `src/render/models.ts`, plus `futureModel` pour l'âge 5), et tout ce qui les entoure. Le risque n'est pas un bâtiment raté, c'est un ensemble **incohérent** : cent modèles faits par plusieurs sessions qui ne se ressemblent pas. Cette skill sert à l'éviter. Pour chaque bâtiment, la skill `batiment-maquette` s'applique en plus : c'est la norme de détail de tous les bâtiments, quel que soit le peuple (décision de l'auteur, 24 déc. 2026), avec sa version de loin et ses budgets.

Idée de l'auteur notée au backlog (section R de `.claude/backlog.md`). Règle de l'auteur pour tout ajout : que du bonus, jamais de malus. Jouer une autre civilisation ne doit rien retirer à qui joue l'Europe.

## 0. Ce qui existe déjà (à lire avant tout)
- **Les peuples des îles** : `src/world/archipelago.ts` (`type People = 'orient' | 'asie'`), les villes rivales (`docs/iles.md`, `src/render/townModels.ts`, `rivalTowns.ts`, `world/rivalTown.ts`). Leurs modèles : `src/render/models/oriental.ts` (Sablais : sable, faïence turquoise, arcs brisés, coupoles) et `asian.ts` (Jadéens : brique grise, laque rouge, toits courbes). Chacun a sa **palette** en tête de fichier (`O`, `A`) et son **kit d'outils** (`hipRoof`, `lantern`, `Face`, `bay`, `dome`…). Ils ne couvrent que les sortes d'une ville (maison, temple, palais, marché, atelier, jardin, port, rempart, tour, porte, champ), et seulement à partir de l'Antiquité.
- **La concession** (`models/concession.ts`, `setModelAlly` de `models.ts`, clé de cache `ZONE_STYLED`) : des bâtiments du joueur qui prennent **déjà** le style d'un autre peuple. C'est le modèle à suivre pour aiguiller un modèle selon le peuple.
- **Les repères** (`models/landmarks.ts`, `pal` par peuple), les **navires** (`asianShips.ts`, `orientShips.ts`, `ourShips.ts`), les **soldats** (`render/soldiers.ts`, `PeopleRole`, `peopleSoldiers.ts`), la **guerre des villes** (`models/townWar.ts`).
- **Les Mahina** (Polynésiens), jouables depuis la 0.1.0 (13 déc. 2026) : l'exemple complet, à relire avant tout. La bible : `docs/civ-polynesiens.md`. Le peuple joué : `src/civ.ts` (`Civ`, `CIVS`, `civ`, `setCiv`, `CIV_NAME`, `CIV_DONE`, `civDone`), choisi à la création de la partie et gardé dans `world.civ`. Les modèles : `src/render/models/civ-polynesiens.ts` (`civTint`, `mahinaModel`) et `src/render/models/mahina/vagueN.ts`. Les noms et les paires dessinées de chaque vague : `src/civ-mahina/vagueN.ts`. Le reste : `civFolk.ts`, `civShips.ts`, `civSoldiers.ts`, `hellBaseMahina.ts` (`src/render/`), `missionsMahina.ts` (`src/sim/`). Les tests : `tests/civ-polynesiens.test.ts` et ses voisins.
- **Leur archipel** : à la place des Sablais et des Jadéens, l'île des pirates et les Septi (`docs/histoire-pirates-mahina.md`).

## 1. La bible du peuple (avant toute ligne de code)
Un fichier `docs/civ-<peuple>.md`, cité dans `docs/README.md`, validé par l'auteur avant la première vague. Il contient :
- **L'idée en une phrase**, et ce qui le distingue de l'Europe, des Sablais et des Jadéens. S'il ressemble trop à l'un d'eux, le dire à l'auteur.
- **La palette par âge** : murs, toits, bois, accents, verre, néon, en constantes hexadécimales (comme `O` et `A`). Une palette par âge, pas une seule pour tous.
- **Les formes signatures**, trois ou quatre par âge, qu'on retrouve sur presque tous les bâtiments : un toit, un ornement, un matériau, un motif. Exemple pour des Polynésiens : grands toits de palmes à faîte relevé, pilotis, sculptures en bois (tikis), tapa à motifs, puis bois et verre, puis cités-récifs.
- **Les inspirations réelles** (lieux, époques, images à regarder) et ce qu'on évite : pas de caricature, pas de cliché, pas d'emprunt sacré traité à la légère. En cas de doute, choisir le plus respectueux.
- **Les noms** : des âges (s'ils changent) et des bâtiments, pour chaque sorte qui change de nom (`names` de `KINDS`), en français puis en anglais.
- **Le futur** : à quoi ressemble ce peuple au Moderne et au Futuriste, pour que les derniers âges ne redeviennent pas européens.

## 2. L'aiguillage (il existe, l'étendre avant les vagues)
Fait pour les Mahina : un troisième peuple s'ajoute à ces endroits, il ne les réinvente pas. Chercher `'polynesiens'` et `currentCiv` dans `src/` donne la liste de ce qui ne connaît encore que deux peuples.
- `Civ`, `CIVS`, `CIV_NAME`, `CIV_ORIGIN` (`src/civ.ts`) : ajouter le peuple. Le champ `world.civ` est déjà sauvegardé, **absent = l'Europe**. Une vieille sauvegarde se charge en Europe (`docs/sauvegarde.md`).
- Le choix : à la création d'une partie, seulement si l'auteur a décidé qu'il se débloque (par exemple une fois le jeu fini). Le dire dans la bible.
- `getModel` aiguille vers le fichier du peuple (`src/render/models/civ-<peuple>.ts`, ou un dossier si plus de 2 000 lignes) quand il a un modèle pour cette sorte et cet âge, **sinon le modèle commun avec la palette du peuple**. Le jeu reste donc jouable à chaque étape : une sorte pas encore faite garde le modèle européen recoloré, jamais un trou. La clé de cache inclut le peuple (comme `ZONE_STYLED`).
- `CIV_DONE[peuple]` (rempli par les fichiers de vagues, `WAVES` de `src/civ.ts`) liste les paires sorte × âge déjà dessinées : il sert au test de couverture (étape 6) et à la planche.

## 3. L'inventaire et les vagues
Un tableau dans la bible : chaque sorte de `KINDS` × chaque âge où elle existe, avec trois états : **propre** (à dessiner), **repris** (un modèle des îles à adapter, par exemple la maison ou le temple des Jadéens), **commun recoloré** (le modèle européen à la palette du peuple suffit : décorations, routes, petits équipements).

Les vagues, dans cet ordre. Chacune est une session, se fusionne seule, et laisse le jeu jouable :
1. **Ce qu'on voit le plus** : maisons (toutes les variantes), place du village, temple, atelier, champs, bûcheron, pierrier, aux six âges.
2. **Les bâtiments exigés pour passer les âges** (`AGES[].reqKinds`), puis les monuments et merveilles.
3. **La production et les services** : mine, moulin, puits, soins, école, marché, port, chantier naval…
4. **Les loisirs et le reste** : stade, cirque, arène, parc…
5. **Les décorations** : souvent « commun recoloré », à vérifier sur la planche.

Pas plus de 8 à 12 modèles (sorte × âge) par session, puis une session neuve : au-delà, la seconde passe de détails est bâclée. Les Mahina, faits avant la norme par vagues de 15 à 20, sont à refaire (`docs/chantier-maquette.md`).

## 4. La planche de contrôle (à chaque vague)
Une image par âge, tous les bâtiments déjà faits côte à côte, avec deux bâtiments européens au bord pour l'échelle. Elle se fait avec les outils de `batiment-maquette` (étape 4) et se range dans `.claude/civ-<peuple>/planche-age<N>-vague<V>.png`.
- **Ce qu'on regarde** : les formes signatures sont-elles partout ? Les couleurs restent-elles dans la palette ? Un bâtiment paraît-il plus pauvre que ses voisins ? Un âge ressemble-t-il trop au précédent ?
- Un bâtiment qui détonne se reprend avant la fin de la vague, pas plus tard.
- Le manager montre la planche à l'auteur avant de fusionner la vague.

## 5. Ce qui n'est pas un bâtiment
À répartir dans les vagues (la dernière au plus tard), chacun noté dans la bible :
- **Les habitants** : costumes et couleurs par âge (`render/folk.ts`, `figure` des modèles), les promeneurs des bâtiments.
- **Les navires** de pêche, de commerce et de guerre (comme `asianShips.ts`), et les **soldats** (`soldiers.ts`).
- **Le blason** par défaut (`docs/blason.md`) et le nom de l'île proposé.
- **Les textes** : noms des bâtiments et des âges, conseils et tutoriel qui citent un bâtiment par son nom, en français et en anglais (`src/i18n/en/`). Pas de « ; » dans les textes du jeu.
- **Les cinématiques** : l'ouverture, la traversée, le portail, la fin montrent l'Europe. Décider avec l'auteur lesquelles se refont (images Flow, voir la mémoire « Vidéos en gratuit : 720p ») et lesquelles restent neutres.
- **L'archipel** : si le peuple joué est un des peuples des îles (Jadéens, Sablais), l'Europe prend sa place sur son île (modèles européens dans `townModel`). Pour un peuple nouveau, les deux peuples des îles restent.
- **La musique** (`docs/audio.md`), si l'auteur le souhaite : des morceaux par âge au caractère du peuple.
- **La mesure d'audience** : le peuple joué dans le signal de partie et la fiche du bo (`docs/mesure-audience.md`, carte de confidentialité).

## 5 bis. Les expéditions (trier avant la première vague)
Leçon des Mahina : les trous des expéditions se sont trouvés un par un, aux essais de l'auteur. Faire ce tri d'un coup, dans la bible, et le faire valider :
- **Le tri** : chaque mission de `src/sim/missions.ts` est **universelle** (même histoire, seulement les personnages et les navires du peuple), **à adapter** (même règle, autre histoire : `MAHINA_RETOLD`, `MAHINA_SWAPPED` de `missionsMahina.ts`) ou **réservée** à un peuple (ni mission ni bâtiment chez l'autre, comme les jongleurs et le cirque chez les Mahina). L'auteur tranche.
- **Pour chaque mission à adapter** : le texte FR et EN, l'icône, le **diorama** (`dio-{id}-{peuple}.webp`, skill `images-flow`), la **scène 3D** (`expeditionScenes.ts`) et les noms que sa carte débloque (un bâtiment européen cité par son nom est un oubli).
- **Les universelles aussi** ont besoin d'un diorama du peuple : les originales montrent des Européens (habits, galères, maisons).
- **Les bandeaux** de la fenêtre Expéditions, un par âge et par peuple (`expBanner`).
- **Les voies du scénario** : une mission de paix n'a pas de sens face à un ennemi sans paix possible (émissaires, ambassade, candidature des Jeux sur la carte pirate).
- **Les restes européens à chercher** : bateaux de rivière et d'expédition, chevaux (cavalerie, charrettes, éclaireurs), mot « galère » dans les textes, flèches tirées par des bâtiments qui devraient tirer des boulets.
- **Un test** qui vérifie que chaque id de `MAHINA_DIO` (ou son équivalent) a son fichier.

## 6. Le test de couverture
Un test (`tests/civ-<peuple>.test.ts`) qui, pour chaque sorte et chaque âge où elle existe :
- construit le modèle du peuple sans erreur, sous le budget de triangles de `batiment-maquette`, avec une version de loin ;
- vérifie que les paires de `CIV_DONE` ont bien un modèle propre (pas le repli recoloré) ;
- vérifie qu'une sauvegarde sans `civ` se charge en Europe, et qu'une sauvegarde du peuple se recharge dans son peuple.

À la dernière vague, le test exige que **toutes** les sortes « propres » de l'inventaire soient dans `CIV_DONE`.

## 7. L'organisation : un chef de chantier (décision de l'auteur, 10 déc. 2026)
- Pas de second manager. Le manager lance **une** session « chef de chantier » pour tout le peuple. Elle compte pour une petite main.
- Le chef de chantier a sa branche longue, `civ-<peuple>`, partie de `dev`. Il garde le contexte de tout le chantier (bible, inventaire, planches, retours de l'auteur) et fait les vagues **l'une après l'autre**, lui-même. Il ne lance pas d'autres sessions.
- Il parle directement à l'auteur : la bible à valider, la planche de chaque vague.
- À chaque vague validée par l'auteur, il le dit au manager, qui relit, fusionne `civ-<peuple>` dans `dev` et décide de la mise en ligne. Le chef de chantier ne pousse jamais et ne touche ni à `dev` ni à `master`. Avant la vague suivante, il fusionne `dev` dans sa branche pour rester à jour.
- Sa conversation devient longue (déjà résumée une fois) : il écrit l'état du chantier dans la bible (vagues faites, prochaine vague, retours de l'auteur), et le manager lance un nouveau chef de chantier qui repart de là.

## 8. Ce qu'on attend de chaque vague
Le chef de chantier part de : la bible (`docs/civ-<peuple>.md`), la liste exacte des modèles de la vague, la dernière planche, cette skill et `batiment-maquette`. Son critère de fin : les modèles de sa liste faits avec leur seconde passe, la planche de chaque âge touché refaite, le test de couverture vert, `npx tsc --noEmit` et `npx vitest run` verts, les images par seconde mesurées sur un village de ce peuple (moyenne, part sous 50 et sous 30, pire 1 %), tout commité sur `civ-<peuple>`. Puis la planche à l'auteur, et le manager fusionne (skill `manager`).
