# Centrale électrique et lignes électriques

> Fichiers : `src/sim/power.ts` (lignes, règles du tracé, bonus), `src/render/powerLines.ts` (pylônes, poteaux, câbles, coffrets ; `layPower`, `PowerView`), `src/main.ts` (`startPowerEdit`, `powerPick`, `powerFinish`, `powerCancel`, `removePower`, `powerCands`), `src/ui/ui.ts` (`powerBlock` : fiche de la centrale ; `powerStat` : pastille d'un bâtiment raccordé ; `powerTip` ; `renderPowerEdit` : panneau du tracé), `src/world/world.ts` (`World.power`, `powerVersion`, sauvegarde, annuler, amélioration), `src/sim/expeditions.ts` (`yields`, `refining`, `craftStep`), `src/sim/ledger.ts` (`flowOfBuilding`), `src/sim/sim.ts` (bien-être des maisons raccordées), `src/hudTheme.css` (bouton or, pastille)
> Tests : `tests/centraleLignes.test.ts`
> Voir aussi : [chemin-de-fer.md](chemin-de-fer.md), [economie-ressources.md](economie-ressources.md), [batiments-catalogue.md](batiments-catalogue.md), [besoins-population.md](besoins-population.md), [sauvegarde.md](sauvegarde.md)

## En bref
Demande de l'auteur (10 déc. 2026) : des bâtiments qui changent la partie, comme la gare. Depuis la fiche d'une centrale (`powerplant`, époque moderne), « Nouvelle ligne » en or : on clique dans l'ordre les bâtiments à raccorder, la ligne se pose (pylônes ou poteaux, câbles qui pendent). Raccordés, les producteurs produisent 25 % de plus, les ateliers fabriquent l'équipement 25 % plus vite, les maisons gagnent un peu de bien-être. **Que du bonus** (règle de l'auteur) : sans ligne, tout marche comme avant. Pas de panne, pas de surcharge, pas d'entretien, rien ne se paie.

Un petit chapitre du tutoriel (`power`, voir [tutoriel.md](tutoriel.md)) guide la pose de la première centrale : fiche, « Nouvelle ligne », ce que donne une ligne.

## Règles du jeu
- **Ce qui se raccorde** (`powerUse`) :
  - producteurs `POWER_PROD` = `FREIGHT_KINDS` (briqueterie, mine, carrière, bûcheron, puits, raffinerie) : `POWER_BONUS` = +25 % de production (la raffinerie : +25 % de capacité) ;
  - ateliers `POWER_SHOP` (atelier, usine automobile) : un seul atelier raccordé suffit, l'équipement se fabrique `POWER_CRAFT` = 25 % plus vite (`shopPowered`, multiplié dans `craftStep`) ;
  - logements `POWER_HOME` (maison, manoir, arcologie) : `POWER_JOY` = +1 de bien-être par maison, `POWER_JOY_ARCO` = 4 pour une arcologie (ligne « Maisons raccordées au courant » de la fiche du bien-être, clé `power` de `Sim.src`).
  Les autres bâtiments sont refusés au clic (« … ne tire rien du courant »).
- **Avec la gare** : les deux bonus s'additionnent, `(railBoost + powerBonus) × perkYield` : ×1,75 avec la gare, ×1,25 avec le courant, ×2 avec les deux. Chiffres proposés à l'auteur, à équilibrer.
- **Portée** : `POWER_SPAN` = 10 cases vides au plus entre deux bâtiments qui se suivent sur la ligne (d'un bord à l'autre, `gap` de `freight.ts`, comme la gare). Une ligne peut donc aller loin, de bâtiment en bâtiment.
- **Capacité** : une centrale alimente `POWER_CAP` = 8 bâtiments (12 pour la centrale à hydrogène, âge 5), toutes ses lignes ensemble. Plusieurs lignes par centrale.
- **Un bâtiment, une ligne** : déjà raccordé ailleurs, il est refusé. Une centrale ne se raccorde pas à une autre.
- **Bâtiment démoli** : sauté, la ligne continue (pas de coupure : la portée n'est vérifiée qu'au tracé). La centrale démolie : ses lignes n'alimentent plus rien, la production revient à ce qu'elle était. Une maison devenue manoir reste raccordée (`World.upgrade`).

**Le geste** (`Game.startPowerEdit`) : fiche de la centrale › « Nouvelle ligne ». Les bâtiments qu'on peut ajouter portent l'anneau doré pulsant de la gare (`RailView.setCandidates`, liste `powerCands`). Clic : ajouté (`powerPick`, refus en toast avec la raison, `pickWhy`) ; recliquer le dernier le retire. La ligne se dessine pendant le tracé. Panneau `#railEdit` (même parchemin que la gare, classe `power`) : le trajet, l'aide, « Bâtiments alimentés : n sur max », Retirer le dernier, Annuler (Échap), Valider (Entrée). La fiche de la centrale liste ses lignes (une rangée chacune : les bâtiments, Modifier, Retirer), avec une jauge du nombre de raccordés. La fiche d'un bâtiment raccordé porte la pastille dorée « Raccordé : +25 % » (ou « +1 bien-être ») ; sans ligne, et si le village a une centrale, « À raccorder ». La fiche d'un bâtiment à bâtir le dit dès l'époque moderne (`powerTip`).

## Fonctionnement dans le code
- Données : `World.power: PowerLine[]` (`id`, `stops` : la centrale en tête, puis les bâtiments). `powerVersion` change à chaque modification (la clé de `Sim` pour refaire ses comptes, celle de `PowerView`).
- `powered(w)` : `Map` bâtiment raccordé → centrale, en appliquant le plafond (les derniers raccordés au-delà ne comptent pas). Appelé une fois par calcul (`yields`, `ledgerOf`, `recalc`), pas par bâtiment.
- Rendu (`layPower`, pur calcul, testé) : pour chaque tronçon, un support juste hors de chaque bâtiment (`OUT` = 0,5 case de son bord, sur l'axe des deux centres), et des supports intermédiaires tous les `TOWER_STEP` = 3,4 cases (pylônes) ou `POLE_STEP` = 2,3 (poteaux). Un tronçon qui touche une maison prend des poteaux, le dernier poteau d'une ligne porte le transformateur (`poleTx`). Un support se plante sur une case libre (`free` : ni bâtiment, ni route, ni eau), décalé au besoin (`NUDGE`), à découvert de préférence : abattre les arbres retirerait le bien-être des forêts, un malus. Au bout de chaque tronçon, un coffret au pied du bâtiment et son câble de branchement.
- Modèles : treillis d'acier de l'époque moderne (membrures, entretoises, croix, deux consoles, chaînes d'isolateurs, fil de garde, massifs, plaque de danger, ceinture anti-escalade, échelle ; 1 750 triangles), mât blanc du futur (traverse en aile, néons, anneaux lumineux, feu rouge), poteau de béton (ou blanc à néons au futur) à traverse et trois isolateurs, transformateur, lampadaire et hauban, coffret à l'éclair. Câbles : tubes à trois pans en parabole (flèche selon la portée), amortisseurs près des pinces, boules de balisage rouges et blanches sur le fil de garde des grandes portées, quelques oiseaux posés ; cyan lumineux au futur.
- Un `InstancedMesh` par sorte de support (corps `mats.body`, lumières `MeshBasicMaterial`), un maillage pour les câbles. Reconstruit seulement quand les lignes, le village (`world.version`) ou l'âge (moderne / futur) changent : 2 à 5 ms pour onze lignes.

## Performances (10 déc. 2026)
Village de 141 bâtiments, trois centrales, onze lignes (22 pylônes, 22 poteaux), vue large, 1366 × 768, en bac à sable. Mesures très bruitées (deux autres sessions tournaient, panneau du navigateur caché) : entre 25 et 29 images par seconde en moyenne sans lignes, entre 20 et 28 avec, l'écart d'une mesure à l'autre dépassant celui des lignes. Les lignes ajoutent 6 appels de dessin et 44 000 triangles. À refaire sur une machine au calme.

## Pièges et invariants
- Les textes de la fiche de la centrale (`perk` dans `catalog.ts` et sa traduction) citent « 25 % », « 10 cases », « 8 bâtiments (12 au futur) » en dur : en changeant `POWER_BONUS`, `POWER_SPAN` ou `POWER_CAP`, les changer aussi.
- Un id de bâtiment ne se garde pas dans la sauvegarde : `power` est écrit en rangs (comme `lines`), relu par `ids[i]`. Un champ abîmé est ignoré.
- `World.upgrade` doit garder la ligne sur le nouveau bâtiment (les ids changent).
- Le tracé partage `tools.pickStop` et `#railEdit` avec la gare : `powerCancel` rend `pickStop` à `railPick`, `startRailEdit` annule un tracé électrique en cours et l'inverse.

## Pour modifier
- **Changer un bonus, la portée, la capacité** : constantes de `power.ts`, textes du `perk` de la centrale, test `centraleLignes.test.ts`, ce fichier.
- **Raccorder un nouveau genre** : `POWER_PROD`, `POWER_SHOP` ou `POWER_HOME` (et l'effet là où il compte).
- **Une autre source de courant** (réacteur à fusion…) : `PLANT_KINDS`, un `POWER_CAP` selon l'âge, la fiche (`isPlant` y suffit).
