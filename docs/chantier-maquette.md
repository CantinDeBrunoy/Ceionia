# Chantier : les bâtiments « maquette »

> Demandé par l'auteur le 20 déc. 2026 : refaire les bâtiments les plus pauvres, plus détaillés, avec une scène de travail vivante. Inspiration Foundation, rien de copié. La recette est dans la skill `batiment-maquette`, le fonctionnement dans [rendu-modeles.md](rendu-modeles.md) (« Les bâtiments façon maquette »). Ce fichier dit seulement où en est le chantier. Le supprimer quand tout est refait.

## Où ça en est (24 déc. 2026)

| Lot | État |
|---|---|
| Premier lot (carrière, scierie, rucher, moulin, éolienne, mine, port, jetée, poste des gardes, aérodrome, campus) | dans `dev` |
| 1. Travail et industrie (1a et 1b) | dans `dev` |
| 2. Transports (1c) | dans `dev` |
| 3. Commerces et loisirs | fini et fusionné dans `claude/xenodochial-mendel-9a8146` (taverne, bains, barbier, tennis, basket, club alpin, théâtre, arène) |
| 4. Services | fini et fusionné (police, pompiers, laboratoire, santé, école, laboratoire quantique, observatoire) |
| 5. Campagne | fini et fusionné (écurie, enclos, ferme, rucher, ferme verticale) |
| 6. Prestige | 6a et 6b finis et fusionnés (temple, ambassade, manoir, Sénat, Concorde, obélisque, place). 6c en cours, avec le lot 7 : `well`, `watertower`, `fusion`, `arcology` |
| 8. Militaire | 8a en cours : `watchtower` (et `frontTower`, même modèle), `barracks`, `battery`. 8b en cours : `garrison`, `milHospital`, `soldierClub`, `milHeliport`, `radar`. 8c ensuite : `frontInfirmary`, `frontForge`, `fort` |
| 9 à 11 | à faire |
| 12. Mahina (Polynésiens) | à faire, compté le 24 déc. : 77 modèles pauvres d'abord, puis 142 autres. Juste après le lot 8, avant les lots 9 à 11 (choix de l'auteur, 24 déc.) |

Rien de tout cela n'est en ligne, et l'auteur ne veut rien déployer pour l'instant (24 déc.).

À demander à l'auteur : le texte du catalogue dit encore de la ferme verticale « une tour de verre » (`src/build/catalog.ts`, traduit en anglais et en indonésien). C'est maintenant une commode géante aux tiroirs plantés.

## Comment continuer
- Accord de l'auteur du 24 déc. : le manager fusionne chaque bâtiment vérifié dans `claude/xenodochial-mendel-9a8146`, sans redemander. Ni dans `dev`, ni en ligne.
- 8 à 12 modèles au plus par session, puis une session neuve, sur le modèle fort.
- Trois petites mains à la fois depuis le 23 déc. (demande de l'auteur, pour aller plus vite), chacune sur son lot et sa branche, coupée de `claude/xenodochial-mendel-9a8146` où le manager les fusionne. Pour ne pas se gêner :
  - les fichiers communs sont rangés par lot : imports et aiguillages de `models.ts` (« façon maquette, lot N »), liste de `tests/maquette.test.ts`, rubriques « Lot N » de `docs/rendu-modeles.md`. Chacune n'écrit que dans son lot ;
  - `maquette.ts` ne change pas pendant un lot : une pièce nouvelle reste dans le fichier du bâtiment, le manager la remonte ensuite si elle resservira. `neonWord` a maintenant toutes les lettres et les chiffres, en néon ou peintes ;
  - ce fichier et `CLAUDE.md` sont tenus par le manager, qui mesure aussi les images par seconde à la fusion.
- L'auteur a dit « n'attends pas mon go » (confirmé le 22 déc.) : la session choisit seule une version par âge et montre le résultat. Les lots s'enchaînent jusqu'à son « stop » (redit le 24 déc. au matin : « continue, n'attends pas mon go pour enchaîner les bâtiments »).
- Un commit par bâtiment, doc comprise.

### Leçons des lots faits
- Une pièce animée par `K.fan` ne luit pas : un néon y est dessiné comme une couleur ordinaire (corrigé le 24 déc., avant il disparaissait sans erreur). Pour qu'il luise, le mettre dans une pièce fixe, `K.turn` ou `K.sway`.
- Deux branches qui suppriment chacune une ancienne fonction voisine de `models.ts` se gênent à la fusion : supprimer les deux, puis les aides que plus personne ne lit (`npx tsc --noEmit` les nomme).
- Au plus une ou deux pièces qui se balancent (`K.sway`) par bâtiment : elles coûtent du processeur à chaque image. Les drapeaux restent immobiles.
- Pas plus de quatre ou cinq fumées (`K.smoke`) par bâtiment : sept sur le spa se voyaient sur les pires images par seconde.
- Dessiner avec `Lean` (`maquette.ts`) plutôt qu'avec `Fr` : il retire les faces cachées, 700 à 900 triangles rendus par modèle.
- Un test de recoloriage mahina ne doit pas prendre un bâtiment façon maquette.
- Le banc de mesure ne pose ni un bâtiment réservé à une île alliée, ni un bâtiment qui veut de l'eau. Le noter « pas mesuré » et avancer.
- Lots 8 et 9 : ces modèles passent par `zoneModel` (`src/render/models/`), pas par le `switch` de `getModel`, avec un style par peuple. Leur nombre réel peut dépasser le compte.
- Trop de choses tue la scène : la miellerie moderne a perdu la moitié de ses scènes (24 déc., « trop chargée »), et le toit de l'hôtel-Dieu tout en gros losanges faisait « pixels ». Un grand pan uni et une seule frise se lisent mieux.
- Maisons, ferme et puits : très nombreux dans un village. En refaire un seul, le mesurer, puis fixer le plafond de triangles.
- À alléger plutôt qu'à enrichir : le stade de football (52 000 triangles aux âges 4 et 5, compte du 22 déc.).

### Avant de mettre en ligne
- Mesurer les images par seconde sur une petite carte graphique, ou une carte ralentie.
- Regarder en jeu les quais du chantier naval (les navires s'amarrent-ils au bon endroit ?) et la mine du Moyen Âge, sombre la nuit.
- Pas mesurés : le comptoir et la tour de bureaux du futur.

## Ce qui reste

Triangles comptés le 22 déc., hors du jeu : les modèles de Préhistoire et d'Antiquité qui utilisent des pièces `.glb` en ont plus que le chiffre écrit.

### 6. Lieux de prestige : 2 bâtiments, 2 modèles (en cours)

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Centrale à fusion (`fusion`) | 3×3 | Fut. | 3936 |
| Arcologie (`arcology`) | 3×3 | Fut. | 7648 |

### 7. Eau : 2 bâtiments, 9 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Point d’eau / Puits / Puits couvert / Pompe / Fontaine / Capteur de brume (`well`) | 1×1 | Préh., Ant., Méd., Ind., Mod., Fut. | 76, 2614, 1802, 1278, 1538, 1558 |
| Château d’eau / Réservoir suspendu (`watertower`) | 1×1 | Ind., Mod., Fut. | 3790, 1916, 3640 |

### 8. Militaire : 12 bâtiments, 34 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Caserne de la garnison (`garrison`) | 2×2 | Mod., Fut. | 4328, 3682 |
| Hôpital militaire (`milHospital`) | 2×2 | Mod., Fut. | 4116, 3280 |
| Foyer du soldat (`soldierClub`) | 2×2 | Mod., Fut. | 4166, 3428 |
| Héliport militaire (`milHeliport`) | 2×2 | Mod., Fut. | 3824, 2912 |
| Station radar (`radar`) | 2×2 | Mod., Fut. | 3398, 3494 |
| Batterie côtière / Batterie de lanceurs (`battery`) | 2×2 | Ind., Mod., Fut. | 3848, 3400, 3000 |
| Forge du front / Atelier d’armement (`frontForge`) | 2×2 | Ind., Mod., Fut. | 4164, 4124, 3692 |
| Infirmerie de campagne / Poste de secours / Module médical (`frontInfirmary`) | 2×2 | Méd., Ind., Mod., Fut. | 3912, 4258, 4164, 3564 |
| Fort de la tête de pont / Citadelle de la tête de pont (`fort`) | 6×6 | Ind., Mod., Fut. | 8362, 8594, 8524 |
| Base militaire / Base de défense (`barracks`) | 2×2 | Mod., Fut. | 3734, 5066 |
| Tour de garde / Tour de guet / Poste de défense / Tour de défense (`watchtower`) | 1×1 | Ant., Méd., Ind., Mod., Fut. | 3660, 4480, 5024, 2254, 3000 |
| Tour de guet du camp / Mirador blindé / Tour de défense du camp (`frontTower`) | 1×1 | Méd., Ind., Mod., Fut. | 4480, 5024, 2254, 3000 |

### 9. Alliés et bâtiments communs : 9 bâtiments, 28 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Caserne alliée (`allyBarracks`) | 2×2 | Méd., Ind., Mod., Fut. | 4020, 4274, 3306, 3418 |
| Chantier naval allié (`allyShipyard`) | 2×2 | Méd., Ind., Mod., Fut. | 3598, 3326, 2780, 2816 |
| Hôpital allié (`allyHospital`) | 2×2 | Méd., Ind., Mod., Fut. | 3632, 3692, 3042, 3480 |
| Port marchand partagé (`merchantPort`) | 3×3 | Ind., Mod., Fut. | 6186, 5224, 5590 |
| Halle des échanges / Bourse des îles (`exchangeHall`) | 2×2 | Ind., Mod., Fut. | 4332, 4000, 4188 |
| École commune (`commonSchool`) | 2×2 | Ind., Mod., Fut. | 3822, 3800, 4016 |
| Dispensaire (`dispensary`) | 2×2 | Ind., Mod., Fut. | 3306, 3284, 3556 |
| Centre de recherche commun (`researchCenter`) | 2×2 | Mod., Fut. | 2856, 3116 |
| Site des Jeux des îles (`gamesSite`) | 3×3 | Mod., Fut. | 5048, 4576 |

### 10. Préhistoire restante : 5 bâtiments, 5 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Tailleur de silex (`workshop`) | 2×2 | Préh. | 82 |
| Abri de bûcheron (`lumber`) | 1×1 | Préh. | 2615 |
| Pierrier (`quarry`) | 1×1 | Préh. | 2480 |
| Ruches de troncs (`apiary`) | 1×1 | Préh. | 2377 |
| Coin de pêche (`pier`) | 1×1 | Préh. | 1607 |

### 11. Maisons (à part) : 2 bâtiments, 8 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Hutte / Maison antique / Maison à colombages / Maison de brique / Résidence / Tour d’habitation (`house`) | 1×1 | Préh., Ant., Méd., Ind., Mod., Fut. | 2882, 1560, 2382, 1554, 2450, 2574 |
| Maison de la garnison (`garrisonHouse`) | 1×1 | Mod., Fut. | 1502, 1436 |

### 12. Les Mahina (Polynésiens) : 64 sortes, 219 modèles à eux

Compté le 24 déc. 2026 (`.claude/skills/batiment-maquette/outils/mahina.ts`), à la demande de l'auteur : la norme de détail vaut aussi pour eux. Les Mahina ont 219 modèles de bâtiments à eux, faits avant la norme, **aucun n'a de version de loin** (plus 38 décorations et remparts, qui restent). Pour les autres paires, ils prennent le modèle commun recoloré, donc déjà ceux du chantier.

À faire d'abord, les plus pauvres : 77 modèles de 42 sortes (sous 2 500 triangles en 1 × 1, 4 000 en 2 × 2, 6 000 en 3 × 3), le Futur presque partout. À voir au passage : la râperie et l'huilerie (`mill`) paraissent deux fois trop petites.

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

Ensuite, les 142 autres, moins pressés : le reste des âges ci-dessus, et `acropolis`, `aerodrome`, `arcology`, `arena`, `barracks`, `carworks`, `cemetery`, `commonSchool`, `embassy`, `explorers`, `farm`, `fishmarket`, `fort`, `harbor`, `health`, `landmark`, `lighthouse`, `mill`, `pier`, `refinery`, `tradepost`, `triumph`.

Le terrain est prêt (24 déc.) : un modèle refait est un fichier neuf de `src/render/models/mahina/maquette/`, chargé tout seul, avec sa version de loin, vérifié par `tests/maquetteMahina.test.ts`. Voir « Les bâtiments mahina façon maquette » dans `docs/rendu-modeles.md`. Les 77 en huit sessions :

| Lot | Thème | Bâtiments (âges) | Modèles |
|---|---|---|---|
| 12a | production, et les pièces communes à tous | `lumber` (0 à 3), `quarry` (0, 2), `mine` (3), `brickworks` (3), `shipyard` (3, 5) | 10 |
| 12b | défenses | `watchtower` (2, 3, 5), `frontTower` (2 à 5), `battery` (3 à 5), `radar` (4, 5) | 12 |
| 12c | garnison | `frontForge` et `frontInfirmary` (3 à 5), `soldierClub` et `milHeliport` (4, 5), `garrison` et `milHospital` (5) | 12 |
| 12d | place, marché, pouvoir et sacré | `temple` (1, 5), `gather` (4, 5), `forum` (1, 3), `concord` (3 à 5), `senate` (3), `manor` (5) | 11 |
| 12e | ateliers et bêtes | `workshop` (0, 3 à 5), `stable` (3 à 5), `pen` (4, 5), `barber` (1, 2, 5) | 12 |
| 12f | eau et services | `well` (0), `watertower` (3 à 5), `fire`, `police`, `school`, `baths`, `lab`, `research` (5) | 10 |
| 12g | transports et loisirs du futur | `station`, `terminal`, `maglev`, `offshore`, `alpine`, `tavern`, `theater` (5) | 7 |
| 12h | maisons, avec le lot 11 seulement : à mesurer d'abord | `house` (4), `garrisonHouse` (4, 5) | 3 |

Le 12a part le premier : il écrit les pièces communes (`mahina/pieces.ts`), les autres partent après leur fusion. Les anciens dessins des vagues sont retirés par le manager à la fusion, pas par les sessions. La râperie et l'huilerie (`mill`) à agrandir : à confier au premier lot des 142 autres.

### Déjà assez riches, à garder : 89 modèles

- Acropole (`acropolis`) : Ant., Méd., Ind., Mod., Fut.
- Colisée (`arena`) : Ant.
- Caserne (`barracks`) : Ant., Méd., Ind.
- Thermes (`baths`) : Ant.
- Briqueterie (`brickworks`) : Ind., Mod., Fut.
- Usine de voitures volantes (`carworks`) : Fut.
- Tertre des ancêtres (`cemetery`) : Préh., Ant., Méd., Ind., Mod., Fut.
- Chapiteau de la troupe (`circus`) : Méd., Ind., Mod., Fut.
- Maison des explorateurs (`explorers`) : Méd., Ind., Mod., Fut.
- Poste des vigiles (`fire`) : Ant.
- Halle aux poissons (`fishmarket`) : Méd., Ind., Mod., Fut.
- Stade de football (`football`) : Ind., Mod., Fut.
- Forum (`forum`) : Ant., Méd., Ind., Mod., Fut.
- Fête foraine (`funfair`) : Ind., Mod., Fut.
- Agora (`gather`) : Ant.
- Asclépiéion (`health`) : Ant.
- Château (`landmark`) : Méd., Ind., Mod., Fut.
- Phare (`lighthouse`) : Méd., Ind., Mod., Fut.
- Plateforme offshore (`offshore`) : Mod., Fut.
- Centrale électrique (`powerplant`) : Mod., Fut.
- Circuit automobile (`racetrack`) : Mod., Fut.
- Raffinerie (`refinery`) : Ind., Mod., Fut.
- Académie (`school`) : Ant., Méd., Mod.
- Palais du conseil (`senate`) : Méd., Ind., Mod., Fut.
- Cosmodrome (`spaceport`) : Fut.
- Stade d’athlétisme (`stadium`) : Ind., Mod., Fut.
- Temple (`temple`) : Ant.
- Gare centrale (`terminal`) : Ind., Mod., Fut.
- Théâtre antique (`theater`) : Ant.
- Arc de triomphe (`triumph`) : Ind., Mod., Fut.
- Parc aquatique (`waterpark`) : Mod., Fut.
- Atelier de poterie (`workshop`) : Ant., Méd., Ind.
- Zoo (`zoo`) : Mod., Fut.

### Hors liste

Décorations, murs et portes.
