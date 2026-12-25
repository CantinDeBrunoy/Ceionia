# Chantier : les bâtiments « maquette »

> Demandé par l'auteur le 20 déc. 2026 : refaire les bâtiments les plus pauvres, plus détaillés, avec une scène de travail vivante. Inspiration Foundation, rien de copié. La recette est dans la skill `batiment-maquette`, le fonctionnement dans [rendu-modeles.md](rendu-modeles.md) (« Les bâtiments façon maquette »). Ce fichier dit seulement où en est le chantier. Le supprimer quand tout est refait.

## Où ça en est (25 déc. 2026) : tous les lots sont finis, 1 à 14j

| Lot | État |
|---|---|
| Premier lot (carrière, scierie, rucher, moulin, éolienne, mine, port, jetée, poste des gardes, aérodrome, campus) | dans `dev` |
| 1. Travail et industrie (1a et 1b) | dans `dev` |
| 2. Transports (1c) | dans `dev` |
| 3. Commerces et loisirs | fini et fusionné dans `claude/xenodochial-mendel-9a8146` (taverne, bains, barbier, tennis, basket, club alpin, théâtre, arène) |
| 4. Services | fini et fusionné (police, pompiers, laboratoire, santé, école, laboratoire quantique, observatoire) |
| 5. Campagne | fini et fusionné (écurie, enclos, ferme, rucher, ferme verticale) |
| 6. Prestige | fini et fusionné (temple, ambassade, manoir, Sénat, Concorde, obélisque, place, centrale à fusion, arcologie) |
| 7. Eau | fini et fusionné (puits, château d'eau) |
| 8. Militaire | fini et fusionné (tours de garde et du camp, caserne, batterie, ville de garnison, infirmerie, forge et fort de la tête de pont) |
| 9. Alliés et bâtiments communs | fini et fusionné (caserne, chantier naval et hôpital alliés, port marchand, halle, stade des Jeux, école commune, dispensaire, centre de recherche), 28 modèles |
| 10. Préhistoire restante | fini et fusionné (tailleur de silex, bûcheron, pierrier, ruches, coin de pêche) |
| 11. Maisons | fini et fusionné : la maison aux six âges et la maison de la garnison, six façades par âge, une petite scène sur une maison sur dix, et enfin une version de loin (60 à 250 triangles) |
| 12. Mahina (Polynésiens) | **12a fini et fusionné** (24 déc., production et pièces communes, dix modèles). 12b à 12h finis et fusionnés le même jour : les 77 modèles les plus pauvres. Le reste des Mahina est découpé en lots 13a à 13m : 13a (coin de pêche et port, dix modèles) fini et fusionné, 13b (terre et bêtes, douze), 13c (savoir, huit), 13d (services, douze), 13e (sacré et fêtes, douze), 13f (pouvoir, dix), 13g (places et commerce, onze), 13h (loisirs, douze), 13i (grands lieux, huit), 13j (industrie, dix), 13k (transports, huit), 13l (gardiens, onze) et 13m (phare et résidence, huit) finis et fusionnés (25 déc.) : **les Mahina sont finis**. Il reste d'anciens dessins aux remparts et aux décors (statues, fontaine, lampes, bancs, dallages), hors du chantier. Compté le 24 déc. : 77 modèles pauvres d'abord, puis 142 autres. Juste après le lot 8, avant les lots 9 à 11 (choix de l'auteur, 24 déc.) |
| 14. Les modèles « déjà assez riches » | fini et fusionné : 91 modèles de notre peuple, en dix lots (14a à 14j, plus bas). 89 « déjà riches », demandés par l'auteur le 25 déc., puis la carrière et l'aérodrome du futur, les deux derniers qui reprenaient l'âge moderne avec des néons |

Rien de tout cela n'est en ligne, et l'auteur ne veut rien déployer pour l'instant (24 déc.).

### Reste à l'auteur (rien d'urgent, à ne pas décider à sa place)
- Le texte du catalogue dit encore de la ferme verticale « une tour de verre » (`src/build/catalog.ts`, traduit en anglais et en indonésien). C'est maintenant une commode géante aux tiroirs plantés.
- Le néon du forum du futur dit « OPEN », en anglais.
- L'hôpital allié du futur est très haut à côté de ses voisins.
- La skill `batiment-maquette` a une ligne périmée sur `UPSCALE` (« Agrandissement ») : ce réglage n'existe plus dans le code. La corriger demande son accord.
- 30 fichiers `.glb` de `public/models/` ne sont plus appelés par aucun modèle : les retirer ou non. Sept sont encore chargés pour rien au lancement, 950 Ko (`NAMES` de `src/render/assets.ts` : `a_statue`, `a_temple`, `a_tower`, `a_vases`, `f_barrel`, `p_bucket`, `tree_round`).
- Les décorations, les remparts et les portes n'étaient pas dans la liste : les refaire ou non.

### Connu, sans gravité
- La carrière (Moyen Âge) et la mine (Industriel) des Mahina sont assez nues de loin.
- Les pièces qui tournent s'ajoutent à la version de loin : la fête foraine moderne monte à 3 865 triangles.
- Le Colisée est près du plafond (9 325 triangles sur 9 500).
- Les ouvriers des deux coins avant de la carrière du futur, et sa troisième teinte, n'ont pas été regardés de près en jeu.
- `tests/charrettes.test.ts` a échoué une fois au hasard, puis est repassé.

## Comment continuer
- Accord de l'auteur du 24 déc. : le manager fusionne chaque bâtiment vérifié dans `claude/xenodochial-mendel-9a8146`, sans redemander. Ni dans `dev`, ni en ligne.
- 8 à 12 modèles au plus par session, puis une session neuve, sur le modèle fort.
- Jusqu'à six petites mains à la fois depuis le 25 déc. (accord de l'auteur, « si t'as assez de puissance », trois avant). Les tests restent chacun leur tour, deux pages de jeu au plus en même temps. Les deux points qui suivent valent pour toutes, chacune sur son lot et sa branche, coupée de `claude/xenodochial-mendel-9a8146` où le manager les fusionne. Pour ne pas se gêner :
  - les fichiers communs sont rangés par lot : imports et aiguillages de `models.ts` (« façon maquette, lot N »), liste de `tests/maquette.test.ts`, rubriques « Lot N » de `docs/rendu-modeles.md`. Chacune n'écrit que dans son lot ;
  - `maquette.ts` ne change pas pendant un lot : une pièce nouvelle reste dans le fichier du bâtiment, le manager la remonte ensuite si elle resservira. `neonWord` a maintenant toutes les lettres et les chiffres, en néon ou peintes ;
  - ce fichier et `CLAUDE.md` sont tenus par le manager, qui mesure aussi les images par seconde à la fusion.
- L'auteur a dit « n'attends pas mon go » (confirmé le 22 déc.) : la session choisit seule une version par âge et montre le résultat. Les lots s'enchaînent jusqu'à son « stop » (redit le 24 déc. au matin : « continue, n'attends pas mon go pour enchaîner les bâtiments »).
- Un commit par bâtiment, doc comprise.

### Leçons des lots faits
- Une pièce animée (`K.turn`, `K.sway`) faite seulement de lumière n'était pas dessinée, sans erreur (trouvé par le lot 14h). Corrigé le 25 déc. dans `getModel` : elle reçoit un point mat invisible. Il en manquait une au chantier naval, à l'école et à la statue du futur, et à l'héliport moderne.
- Une pièce animée par `K.fan` ne luit pas : un néon y est dessiné comme une couleur ordinaire (corrigé le 24 déc., avant il disparaissait sans erreur). Pour qu'il luise, le mettre dans une pièce fixe, `K.turn` ou `K.sway`.
- Deux branches qui suppriment chacune une ancienne fonction voisine de `models.ts` se gênent à la fusion : supprimer les deux, puis les aides que plus personne ne lit (`npx tsc --noEmit` les nomme).
- Au plus une ou deux pièces qui se balancent (`K.sway`) par bâtiment : elles coûtent du processeur à chaque image. Les drapeaux restent immobiles.
- Une mesure avant / après ne vaut que sur la même carte, avec les mêmes bâtiments posés. Regarder la graine (`seed`) et la liste des bâtiments posés dans les deux relevés avant de lire les images par seconde : le 24 déc., deux mesures avaient l'air bonnes et ne valaient rien.
- Mesurer le Mac branché, et entre deux vagues de sessions, pas pendant : sur une batterie presque vide, avec trois sessions au travail, l'ancien code lui-même tombait à 90 ou 100 images par seconde en Haute, au lieu d'environ 200.
- Pas plus de quatre ou cinq fumées (`K.smoke`) par bâtiment : sept sur le spa se voyaient sur les pires images par seconde.
- Dessiner avec `Lean` (`maquette.ts`) plutôt qu'avec `Fr` : il retire les faces cachées, 700 à 900 triangles rendus par modèle.
- Un test de recoloriage mahina ne doit pas prendre un bâtiment façon maquette.
- Le banc de mesure du manager (`.claude/maquette/banc/`, hors git, corrigé le 24 déc.) remet la même carte à chaque essai et pose aussi les bâtiments réservés à une île, si leurs cases sont libres. `tools/bench/leger.mjs` n'a pas ces corrections : un seul bâtiment refusé y bloque toute la liste. Un bâtiment qui veut de l'eau : le noter « pas mesuré » et avancer.
- Voir en jeu un bâtiment réservé à une île (tête de pont, concession) : `jeu.mjs` le pose quand même au village d'essai si ses cases sont libres (24 déc.).
- Une pièce qui tourne est dessinée aussi de loin : elle s'ajoute aux triangles de la version de loin, que le test ne compte pas (le radar moderne : 489 + 1 018). La garder légère.
- Lots 8 et 9 : ces modèles passent par `zoneModel` (`src/render/models/`), pas par le `switch` de `getModel`, avec un style par peuple. Leur nombre réel peut dépasser le compte.
- Trop de choses tue la scène : la miellerie moderne a perdu la moitié de ses scènes (24 déc., « trop chargée »), et le toit de l'hôtel-Dieu tout en gros losanges faisait « pixels ». Un grand pan uni et une seule frise se lisent mieux.
- Une scène drôle sur chaque maison lasse vite : une maison sur dix, au hasard (choix de l'auteur, 24 déc., voir `docs/decisions.md`).
- Maisons, ferme et puits : très nombreux dans un village. En refaire un seul, le mesurer, puis fixer le plafond de triangles.

### Avant de mettre en ligne
- **Images par seconde des lots 14a à 14i** : mesurées le 25 déc. à 19 h 25. 1 à 6 % de mieux en Haute, 8 à 18 % de mieux en Réduite, et pareil qu'avant pour le lot 14j (détail en tête de la rubrique des lots 14 de `docs/rendu-modeles.md`).
- **Images par seconde des lots 13f à 13m** : mesurées le 25 déc. à 13 h 30. Au plus 1 % de moins en Haute, jusqu'à 8 % de mieux en Réduite (détail à la fin de la rubrique « Lot 13m » de `docs/rendu-modeles.md`).
- **Images par seconde des lots 12h, 13d et 13e** : mesurées le 24 déc. à 23 h. Au plus 4 % de moins en Haute, 3 à 10 % de mieux en Réduite, et 25 % de mieux dans une ville de 371 maisons mahina (détail à la fin de la rubrique « Lot 13e » de `docs/rendu-modeles.md`).
- **Images par seconde des lots 9 à 13c** : mesurées le 24 déc. à 22 h. Pas de perte en Haute (au plus 1 % de moins), 2 à 7 % de mieux en Réduite, et 20 % de mieux dans une ville de 367 maisons (détail à la fin de la rubrique « Lot 11 » de `docs/rendu-modeles.md`). Batterie presque vide, une mesure ne vaut rien : à 19 %, le même code donnait 178 puis 126 images par seconde.
- Mesurer les images par seconde sur une petite carte graphique, ou une carte ralentie.
- Regarder en jeu les quais du chantier naval (les navires s'amarrent-ils au bon endroit ?) et la mine du Moyen Âge, sombre la nuit.
- Pas mesurés : le comptoir et la tour de bureaux du futur.
- **Images par seconde des lots 8c et 12b à 12g** : mesurées le 24 déc. à 17 h, machine au repos. Au plus 4 % de moins en Haute, rien de net en Réduite (détail à la fin de la rubrique « Lot 12g » de `docs/rendu-modeles.md`). Une mesure ne vaut rien pendant que des sessions travaillent, ou sur batterie.

## Ce qui reste

Triangles comptés le 22 déc., hors du jeu : les modèles de Préhistoire et d'Antiquité qui utilisent des pièces `.glb` en ont plus que le chiffre écrit.

### 9. Alliés et bâtiments communs : fini le 24 déc. 2026

Les 28 modèles sont refaits en trois lots (9a, 9b, 9c), dans les trois styles d'allié (Sablais, Jadéens, Septi) : voir `docs/rendu-modeles.md`.

### 11. Maisons : fini le 24 déc. 2026

Les huit modèles sont refaits : voir la rubrique « Lot 11 » de `docs/rendu-modeles.md`.

### 12. Les Mahina (Polynésiens) : 64 sortes, 219 modèles à eux, finis le 25 déc. 2026

Compté le 24 déc. 2026 (`.claude/skills/batiment-maquette/outils/mahina.ts`), à la demande de l'auteur : la norme de détail vaut aussi pour eux. Les Mahina ont 219 modèles de bâtiments à eux, faits avant la norme, **aucun n'a de version de loin** (plus 38 décorations et remparts, qui restent). Pour les autres paires, ils prennent le modèle commun recoloré, donc déjà ceux du chantier.

À faire d'abord, les plus pauvres : 77 modèles de 42 sortes (sous 2 500 triangles en 1 × 1, 4 000 en 2 × 2, 6 000 en 3 × 3), le Futur presque partout. La râperie et l'huilerie (`mill`), deux fois trop petites, sont refaites à leur taille (13b).

| Bâtiment | Taille | Âges à refaire d'abord | Triangles à chacun de leurs âges |
|---|---|---|---|
| Tour de défense du camp (`frontTower`) | 1×1 | Méd., Ind., Mod., Fut. | 2498, 2244, 1521, 1332 |
| Chantier des pirogues (`lumber`) | 1×1 | Préh., Ant., Méd., Ind. | 2179, 2135, 2157, 1706 |
| Atelier des sculpteurs (`workshop`) | 2×2 | Préh., Ind., Mod., Fut. | 3355, 4750, 4047, 3976, 3028, 1862 |
| Salon sous voile (`barber`) | 1×1 | Ant., Méd., Fut. | 2198, 2340, 2946, 1722 |
| Batterie de lanceurs (`battery`) | 2×2 | Ind., Mod., Fut. | 2582, 2262, 2936 |
| Cercle de la paix (`concord`) | 2×2 | Ind., Mod., Fut. | 5454, 3806, 3024, 2918 |
| Atelier d’armement (`frontForge`) | 2×2 | Ind., Mod., Fut. | 1988, 2200, 2034 |
| Module médical (`frontInfirmary`) | 2×2 | Ind., Mod., Fut. | 4170, 3118, 2752, 2628 |
| Manège de nacre (`stable`) | 2×2 | Ind., Mod., Fut. | 4729, 4794, 2885, 3075, 2756 |
| Tour de défense (`watchtower`) | 1×1 | Méd., Ind., Fut. | 2841, 2498, 2244, 1332 |
| Citerne du village (`watertower`) | 1×1 | Ind., Mod., Fut. | 2482, 2037, 2472 |
| Marché du rivage (`forum`) | 3×3 | Ant., Ind. | 5426, 7650, 5761 |
| Maison de la garnison (`garrisonHouse`) | 1×1 | Mod., Fut. | 693, 738 |
| Marché couvert (`gather`) | 3×3 | Mod., Fut. | 8153, 7842, 8270, 6736, 5102, 5630 |
| Héliport militaire (`milHeliport`) | 2×2 | Mod., Fut. | 2806, 2243 |
| Porcherie de la plantation (`pen`) | 2×2 | Mod., Fut. | 4636, 4859, 4917, 4134, 2908, 3516 |
| Carrière de corail (`quarry`) | 1×1 | Préh., Méd. | 1744, 2713, 1916 |
| Station radar (`radar`) | 2×2 | Mod., Fut. | 2085, 2098 |
| Chantier des va’a (`shipyard`) | 3×3 | Ind., Fut. | 7789, 5639, 5466 |
| Foyer du soldat (`soldierClub`) | 2×2 | Mod., Fut. | 3424, 2940 |
| Dôme des étoiles (`temple`) | 2×2 | Ant., Fut. | 3439, 5156, 4013, 5471, 3834 |
| Station des crêtes (`alpine`) | 2×2 | Fut. | 5242, 4042, 3694 |
| Bains de source (`baths`) | 2×2 | Fut. | 4830, 4273, 5187, 2520 |
| Briqueterie automatisée (`brickworks`) | 2×2 | Ind. | 3003 |
| Poste des vigies (`fire`) | 2×2 | Fut. | 5060, 5005, 5316, 4785, 2150 |
| Caserne de la garnison (`garrison`) | 2×2 | Fut. | 4281, 3872 |
| Tour-récif (`house`) | 1×1 | Mod. | 2741, 2978, 3104, 2533, 2024, 3232 |
| Laboratoire de biotech (`lab`) | 1×1 | Fut. | 2767, 1642 |
| Gare maglev (`maglev`) | 2×2 | Fut. | 3362 |
| Maison du chef (`manor`) | 2×2 | Fut. | 5045, 4885, 4822, 3558 |
| Hôpital militaire (`milHospital`) | 2×2 | Fut. | 4487, 2584 |
| Grotte aux herminettes (`mine`) | 2×2 | Ind. | 5545, 2654 |
| Ferme marine (`offshore`) | 3×3 | Fut. | 5634 |
| Centrale de sécurité (`police`) | 2×2 | Fut. | 5788, 6039, 5109, 2388 |
| Institut de recherche (`research`) | 2×2 | Fut. | 3526 |
| Maison du savoir (`school`) | 2×2 | Fut. | 5960, 5111, 5451, 5880, 5862, 3946 |
| Fale fono (`senate`) | 2×2 | Ind. | 5713, 5684, 3935, 5049, 4304 |
| Gare à grande vitesse (`station`) | 2×2 | Fut. | 4489, 4397, 2506 |
| Fale du kava (`tavern`) | 1×1 | Fut. | 2974, 3589, 3083, 2108 |
| Gare intermodale (`terminal`) | 3×3 | Fut. | 7465, 7461, 4076 |
| Maison des danses (`theater`) | 2×2 | Fut. | 5476, 5132, 5323, 4498, 3946 |
| Citerne de pierre (`well`) | 1×1 | Préh. | 2207, 3229, 3193 |

Ensuite, les 142 autres (lots 13a à 13m, finis le 25 déc.) : le reste des âges ci-dessus, et `acropolis`, `aerodrome`, `arcology`, `arena`, `barracks`, `carworks`, `cemetery`, `commonSchool`, `embassy`, `explorers`, `farm`, `fishmarket`, `fort`, `harbor`, `health`, `landmark`, `lighthouse`, `mill`, `pier`, `refinery`, `tradepost`, `triumph`.

Le terrain est prêt (24 déc.) : un modèle refait est un fichier neuf de `src/render/models/mahina/maquette/`, chargé tout seul, avec sa version de loin, vérifié par `tests/maquetteMahina.test.ts`. Voir « Les bâtiments mahina façon maquette » dans `docs/rendu-modeles.md`. Les 77 en huit sessions :

| Lot | Thème | Bâtiments (âges) | Modèles |
|---|---|---|---|
| 12a (fini) | production, et les pièces communes à tous | `lumber` (0 à 3), `quarry` (0, 2), `mine` (3), `brickworks` (3), `shipyard` (3, 5) | 10 |
| 12b (fini) | défenses | `watchtower` (2, 3, 5), `frontTower` (2 à 5), `battery` (3 à 5), `radar` (4, 5) | 12 |
| 12c (fini) | garnison | `frontForge` et `frontInfirmary` (3 à 5), `soldierClub` et `milHeliport` (4, 5), `garrison` et `milHospital` (5) | 12 |
| 12d (fini) | place, marché, pouvoir et sacré | `temple` (1, 5), `gather` (4, 5), `forum` (1, 3), `concord` (3 à 5), `senate` (3), `manor` (5) | 11 |
| 12e (fini) | ateliers et bêtes | `workshop` (0, 3 à 5), `stable` (3 à 5), `pen` (4, 5), `barber` (1, 2, 5) | 12 |
| 12f (fini) | eau et services | `well` (0), `watertower` (3 à 5), `fire`, `police`, `school`, `baths`, `lab`, `research` (5) | 10 |
| 12g (fini) | transports et loisirs du futur | `station`, `terminal`, `maglev`, `offshore`, `alpine`, `tavern`, `theater` (5) | 7 |
| 12h (fini) | maisons et puits, avec ceux des 142 autres | `house` (0 à 5), `garrisonHouse` (4, 5), `well` (1, 2) | 10 |

Les pièces communes (`mahina/pieces.ts`), écrites par le 12a, sont dans la branche de travail. Les anciens dessins des vagues sont retirés par le manager à la fusion, pas par les sessions. À chaque fusion d'un lot mahina, la suite complète : les Septi reprennent certains modèles avec un plafond plus bas (`tests/villeSepti.test.ts`).

### 14. Les modèles « déjà assez riches » : 89, à refaire aussi

Choix de l'auteur, 25 déc. 2026 : « Oui, refais-les ». Recomptés ce jour-là : aucun n'a de version de loin, et beaucoup dépassent les plafonds d'aujourd'hui (stade de football 52 000 triangles, cirque, fête foraine et parc aquatique 16 000 à 19 000, raffinerie 15 000, halle aux poissons 12 000 à 13 000). Garder leur âme, les rendre plus beaux, et plus légers de loin. Consigne : `.claude/maquette/consigne-riches.md`, un brief par lot (`briefs/lot14a.md` à `lot14i.md`).

| Lot | Thème | Bâtiments (âges) | Modèles | État |
|---|---|---|---|---|
| 14a | l'acropole et le forum | `acropolis`, `forum` (1 à 5) | 10 | fini et fusionné |
| 14b | le pouvoir et les monuments | `senate` (2 à 5), `triumph` (3 à 5), `landmark` (2 à 5) | 11 | fini et fusionné |
| 14c | l'Antiquité, la forge et l'école | `workshop` (1 à 3), `school` (1, 2, 4), `fire`, `health`, `temple`, `theater`, `baths` (1) | 11 | fini et fusionné |
| 14d | le cimetière et les explorateurs | `cemetery` (0 à 5), `explorers` (2 à 5) | 10 | fini et fusionné |
| 14e | la mer | `lighthouse`, `fishmarket` (2 à 5), `offshore` (4, 5) | 10 | fini et fusionné |
| 14f | l'industrie | `refinery`, `brickworks` (3 à 5), `powerplant` (4, 5), `carworks` (5) | 9 | fini et fusionné |
| 14g | le sport | `football`, `stadium` (3 à 5), `racetrack` (4, 5), `arena` (1) | 9 | fini et fusionné |
| 14h | les fêtes | `circus` (2 à 5), `funfair` (3 à 5), `waterpark` (4, 5) | 9 | fini et fusionné |
| 14i | gare, cosmodrome, caserne, place, zoo | `terminal` (3 à 5), `spaceport` (5), `barracks` (1 à 3), `gather` (1), `zoo` (4, 5) | 10 | fini et fusionné |
| 14j | les deux derniers du futur | `quarry`, `aerodrome` (5) | 2 | fini et fusionné |

### Hors liste

Décorations, murs et portes.
