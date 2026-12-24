# Chantier : les bâtiments « maquette »

> Demandé par l'auteur le 20 déc. 2026 : refaire les bâtiments les plus pauvres, plus détaillés, avec une scène de travail vivante. Inspiration Foundation, rien de copié. La recette est dans la skill `batiment-maquette`, le fonctionnement dans [rendu-modeles.md](rendu-modeles.md) (« Les bâtiments façon maquette »). Ce fichier dit seulement où en est le chantier. Le supprimer quand tout est refait.

## Où ça en est (24 déc. 2026)

| Lot | État |
|---|---|
| Premier lot (carrière, scierie, rucher, moulin, éolienne, mine, port, jetée, poste des gardes, aérodrome, campus) | dans `dev` |
| 1. Travail et industrie (1a et 1b) | dans `dev` |
| 2. Transports (1c) | dans `dev` |
| 3. Commerces et loisirs | en cours, branche `claude/xenodochial-mendel-9a8146` : la taverne, les bains, le barbier, le tennis et le basket sont fusionnés. En cours : `alpine`, `theater`, `arena` (dernière vague du lot) |
| 4. Services | la police, les pompiers et le laboratoire sont fusionnés. En cours : `health`, `school`, `research`, `observatory` (dernière vague du lot) |
| 5. Campagne | l'écurie et l'enclos sont fusionnés. En cours : `farm`, `apiary`, `vfarm` (dernière vague du lot) |
| 6 à 11 | à faire |

Rien de tout cela n'est en ligne, et l'auteur ne veut rien déployer pour l'instant (24 déc.).

**En pause depuis le 24 déc. à 1 h 45, à la demande de l'auteur. Ne reprendre qu'à son signal.** Rien de cette vague n'est encore relu ni fusionné. Les copies de travail et les sessions restent en place :
- lot 3, `claude/maquette-lot3-spectacles-bba4a1` : `alpine` (`5ff7bfa4`) et `theater` (`8030b790`) commités ; `arena` en cours, pas commité (`arena.ts`, `champions.ts`).
- lot 4, `claude/maquette-lot4-savoir-5b44fb` : `health` (`8a81b5a5`), `school` (`5c52892b`) et `research` (`6c1033b1`) commités ; `observatory` dessiné, pas commité, sa suite de tests arrêtée avant la fin (à relancer).
- lot 5, `claude/maquette-lot5-fermes-4f10d7` : `farm` (`aca93e4f`), `apiary` (`0ea292bb`) et `vfarm` (`938690aa`) finis. À la fusion, corriger dans `docs/rendu-modeles.md` les phrases sur les fermes et le rucher (lignes 20, 22, 44, 61). À demander à l'auteur : le texte du catalogue dit encore de la ferme verticale « une tour de verre » (`src/build/catalog.ts`).
- À corriger aussi : `fishmarket` prend une couleur absente pour certains poissons (indice négatif dans `FC[… % 5]`, `models.ts`), donc des poissons blancs.

## Comment continuer
- Accord de l'auteur du 24 déc. : le manager fusionne chaque bâtiment vérifié dans `claude/xenodochial-mendel-9a8146`, sans redemander. Ni dans `dev`, ni en ligne.
- 8 à 12 modèles au plus par session, puis une session neuve, sur le modèle fort.
- Trois petites mains à la fois depuis le 23 déc. (demande de l'auteur, pour aller plus vite), chacune sur son lot et sa branche, coupée de `claude/xenodochial-mendel-9a8146` où le manager les fusionne. Pour ne pas se gêner :
  - les fichiers communs sont rangés par lot : imports et aiguillages de `models.ts` (« façon maquette, lot N »), liste de `tests/maquette.test.ts`, rubriques « Lot N » de `docs/rendu-modeles.md`. Chacune n'écrit que dans son lot ;
  - `maquette.ts` ne change pas pendant un lot : une pièce nouvelle reste dans le fichier du bâtiment, le manager la remonte ensuite si elle resservira. `neonWord` a maintenant toutes les lettres et les chiffres, en néon ou peintes ;
  - ce fichier et `CLAUDE.md` sont tenus par le manager, qui mesure aussi les images par seconde à la fusion.
- L'auteur a dit « n'attends pas mon go » (confirmé le 22 déc.) : la session choisit seule une version par âge et montre le résultat. Les lots s'enchaînent jusqu'à son « stop ».
- Un commit par bâtiment, doc comprise.

### Leçons des lots faits
- Deux branches qui suppriment chacune une ancienne fonction voisine de `models.ts` se gênent à la fusion : supprimer les deux.
- Au plus une ou deux pièces qui se balancent (`K.sway`) par bâtiment : elles coûtent du processeur à chaque image. Les drapeaux restent immobiles.
- Pas plus de quatre ou cinq fumées (`K.smoke`) par bâtiment : sept sur le spa se voyaient sur les pires images par seconde.
- Dessiner avec `Lean` (`maquette.ts`) plutôt qu'avec `Fr` : il retire les faces cachées, 700 à 900 triangles rendus par modèle.
- Un test de recoloriage mahina ne doit pas prendre un bâtiment façon maquette.
- Le banc de mesure ne pose ni un bâtiment réservé à une île alliée, ni un bâtiment qui veut de l'eau. Le noter « pas mesuré » et avancer.
- Lots 8 et 9 : ces modèles passent par `zoneModel` (`src/render/models/`), pas par le `switch` de `getModel`, avec un style par peuple. Leur nombre réel peut dépasser le compte.
- Maisons, ferme et puits : très nombreux dans un village. En refaire un seul, le mesurer, puis fixer le plafond de triangles.
- À alléger plutôt qu'à enrichir : le stade de football (52 000 triangles aux âges 4 et 5, compte du 22 déc.).

### Avant de mettre en ligne
- Mesurer les images par seconde sur une petite carte graphique, ou une carte ralentie.
- Regarder en jeu les quais du chantier naval (les navires s'amarrent-ils au bon endroit ?) et la mine du Moyen Âge, sombre la nuit.
- Pas mesurés : le comptoir et la tour de bureaux du futur.

## Ce qui reste

Triangles comptés le 22 déc., hors du jeu : les modèles de Préhistoire et d'Antiquité qui utilisent des pièces `.glb` en ont plus que le chiffre écrit.

### 3. Commerces et loisirs : 3 bâtiments, 11 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Club alpin / Station de montagne / Station d’altitude (`alpine`) | 2×2 | Ind., Mod., Fut. | 2874, 2700, 3140 |
| Théâtre de tréteaux / Opéra / Salle de spectacle / Salle immersive (`theater`) | 2×2 | Méd., Ind., Mod., Fut. | 4112, 4462, 4302, 3250 |
| Champ de joute / Arène de lutte / Palais de la boxe / Arène des robots (`arena`) | 3×3 | Méd., Ind., Mod., Fut. | 5288, 5320, 5322, 4914 |

### 4. Services : 4 bâtiments, 10 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Camp du guérisseur / Hôtel-Dieu / Hôpital / Centre hospitalier / Clinique du futur (`health`) | 2×2 | Préh., Méd., Ind., Mod., Fut. | 3222, 4820, 4238, 4476, 4044 |
| Cercle des anciens / École (`school`) | 2×2 | Préh., Ind. | 3160, 4692 |
| Institut de recherche (`research`) | 2×2 | Fut. | 3594 |
| Observatoire / Radiotélescope (`observatory`) | 1×1 | Mod., Fut. | 2866, 3106 |

### 5. Campagne : 3 bâtiments, 9 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Séchoir à grains / Ferme / Grange / Ferme à silo / Serre / Ferme hydroponique (`farm`) | 1×1 | Préh., Ant., Méd., Ind., Mod., Fut. | 1899, 436, 1896, 2704, 2042, 2416 |
| Miellerie / Rucher connecté (`apiary`) | 1×1 | Mod., Fut. | 2723, 2963 |
| Ferme verticale (`vfarm`) | 1×1 | Fut. | 2096 |

### 6. Lieux de prestige : 9 bâtiments, 25 modèles

| Bâtiment | Taille | Âges à refaire | Triangles aujourd'hui |
|---|---|---|---|
| Église / Cathédrale / Centre culturel / Dôme des arts (`temple`) | 2×2 | Méd., Ind., Mod., Fut. | 3260, 2536, 4212, 2142 |
| Ambassade / Palais des nations / Siège des Nations unies (`embassy`) | 2×2 | Méd., Ind., Mod., Fut. | 2642, 4706, 3104, 3544 |
| Manoir / Hôtel particulier / Villa / Villa bioclimatique (`manor`) | 2×2 | Méd., Ind., Mod., Fut. | 2760, 3338, 3172, 2156 |
| Sénat (`senate`) | 2×2 | Ant. | 4245 |
| Monument de la concorde (`concord`) | 2×2 | Méd., Ind., Mod., Fut. | 3174, 3174, 3550, 3990 |
| Obélisque de la victoire (`triumph`) | 2×2 | Méd. | 3920 |
| Feu de camp / Marché / Parc / Place / Agora holographique (`gather`) | 3×3 | Préh., Méd., Ind., Mod., Fut. | 4872, 5622, 5840, 5344, 5726 |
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

Décorations, murs et portes. Les bâtiments mahina ont leurs propres modèles, à regarder à part.
