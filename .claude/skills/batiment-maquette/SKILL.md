---
name: batiment-maquette
description: La norme de détail de tous les bâtiments de Ceionia, et la façon de l'atteindre (« façon maquette » : bien plus détaillé, une scène vivante, éclairé la nuit, avec une version de loin légère), de la lecture de l'ancien modèle au commit. Contient la recette, les budgets de triangles, les pièges, les planches jour, nuit et avant / après, et la mesure d'images par seconde. À utiliser pour tout modèle 3D de bâtiment, refait ou neuf, notre peuple ou un autre, et par le manager pour lancer un lot du chantier. Un bâtiment qui n'existe pas encore passe d'abord par nouveau-batiment (catalogue, textes, règles), puis par celle-ci pour son modèle.
---

# Bâtiment façon maquette

But : chaque bâtiment raconte un lieu où l'on travaille, comme une petite maquette. Inspiration Foundation, **rien de copié**. Dans le style low-poly et les couleurs du jeu.

## La norme (décision de l'auteur, 24 déc. 2026)
Le niveau de détail atteint par le chantier « maquette » est la norme de **tout** nouveau bâtiment, de toute refonte et de toute civilisation jouable. Un modèle est à la norme quand :
- il raconte un lieu où il se passe quelque chose, avec un détail qui fait sourire, et chaque âge a sa propre histoire ;
- **une seule idée forte se lit d'un coup d'œil**, à la distance du jeu. Trop de scènes la noient : la miellerie moderne a perdu la moitié des siennes (« trop chargée »), et un toit tout en gros losanges faisait « pixels » (un grand pan uni et une seule frise se lisent mieux) ;
- rien ne flotte, ne se traverse ni ne bouche une porte, vu de face, de dos et de dessus ;
- il est éclairé la nuit, il a trois teintes (`v`), et sa version de loin garde sa silhouette ;
- il tient les budgets de l'étape 2 et il est dans la liste de `tests/maquette.test.ts`.

Exemples à regarder avant de dessiner : `barber.ts`, `observatory.ts` (1 × 1), `police.ts`, `temple.ts`, `embassy.ts` (2 × 2), `plaza.ts`, `harbor.ts` (3 × 3).

## 0. Avant de coder
- Lire la section « Les bâtiments façon maquette » de `docs/rendu-modeles.md`, puis un modèle déjà refait de la même taille (exemples ci-dessus).
- Lire l'ancienne fonction dans `src/render/models.ts` et chercher la sorte dans tout `src/` et `tests/` : navires à quai, pièces animées, fumées, tests de hauteur. Garder ce qui faisait l'âme de l'ancien modèle (la voiture qui tourne sur sa piste, la table du changeur).
- Compiler la référence de la mesure **avant de toucher au code** : `sh .claude/skills/batiment-maquette/mesure.sh build avant <dossier temporaire>`.
- Choix de la variante : la règle de CLAUDE.md (plan court, 2 ou 3 variantes sur une planche, l'auteur choisit), sauf si le brief dit que l'auteur laisse la session choisir.

## 1. Écrire l'histoire du lieu
En quelques lignes, avant le code : qui travaille là, à quoi, avec quelle machine, par où entre la matière et où sort le produit. C'est ce qui fait la différence, bien plus que le nombre de pièces.

Composition qui marche :
- au fond, une grande masse, et un élément haut qui donne la silhouette (tour, grue, cheminée) ;
- devant, la scène de travail, puis un chemin et une lisière. La façade regarde vers +z ;
- du sol visible entre les scènes : trop rempli, on ne lit plus rien. Pas de dalle verte sur toute la parcelle.

**Un âge ne recopie pas le précédent** : la machine, les matériaux, le toit, la tenue des ouvriers et l'éclairage changent. Les variantes (`v % 3`) changent les couleurs.

## 2. Dessiner
- Un fichier neuf `src/render/<nom>.ts`, fonction `xxxModel(p, age, K: ModelKit, v)`. Il n'importe pas `models.ts` : les aides arrivent par `K`.
- **`Lean`** (`maquette.ts`) : `new Lean(p, x0, z0, ry, k)`. C'est `Fr` (`frame.ts`) sans les faces cachées, 700 à 900 triangles rendus par modèle. Il a aussi `shell`, `plate`, `wall`, `cup`. Puis `box`, `cyl`, `cone`, `ball`, `tube`, `add`, `gable`, `sub`, `w`. `person(f, x, z, ry, couleur, { y, arms, hat, hatColor, legs, pack })` : le personnage regarde vers (sin ry, cos ry).
- `maquette.ts` : couleurs `C`, `slab` (faces vues seulement, économique), `rock`, `beam`, `ladder`, `mason` (ouvrier animé), `tiledRoof`, `ox`, `lantern`, `brazier`, `CREW` (tenue par âge), `H` (hasard stable), `dk` (assombrir). Y mettre toute pièce qui resservira (à la fin d'un lot, par le manager). `folk` (`barber.ts`) : un figurant dont on place les mains et dont un bras travaille. `neonWord` : un mot en néon ou peint.
- `TEAM_FLAG`, `TEAM_BANNER`, `TEAM_A`, `TEAM_B` : drapeaux aux couleurs du joueur.
- **Vie** : 2 à 4 pièces animées (`K.turn`, `K.sway`, `K.fan`, `mason`, `K.smoke`), dont deux `K.sway` et quatre fumées au plus : elles coûtent du processeur à chaque image. Une pièce animée par `K.fan` ne luit pas la nuit : un néon va dans une pièce fixe, `K.turn` ou `K.sway`.
- **Nuit** : `glow` à `true` (lumière de nuit) ou `'neon'`. Avant l'électricité, lanternes, lampes d'argile et brasero, sinon le lieu est noir la nuit.
- **Seconde passe, obligatoire** : outils posés, caisses, enseigne, bancs, réverbères, fleurs, animaux, joints et rangs de tuiles, une petite scène amusante.

### Budgets de triangles
| | Plafond du test | À viser |
|---|---|---|
| De près, 1 × 1 et 2 × 2 (animations et personnages compris) | 6 500 | 5 000 à 6 200 |
| De près, 3 × 3 | 9 500 | 7 000 à 9 000 |
| De loin | 1 500, et moins du quart de la version de près | 200 à 800 |

**Maison, ferme, puits** : un village en compte beaucoup. En refaire un seul, le mesurer, puis fixer un plafond plus bas avant de faire les autres.

### La version de loin
`if (K.far) far(K.far(), age, v)` : les grandes masses seulement, mêmes couleurs, même silhouette, dans la parcelle. Sans elle, le réglage « Réduite » et les petites machines paieraient tout le détail.

## 3. Brancher
- Dans le `switch` de `getModel` (`models.ts`), avec `MAQUETTE_KIT`. Supprimer l'ancien code devenu inutile (`noUnusedLocals`). Garder l'ancien modèle des âges non refaits.
- **Futur** : si `futureModel` ne connaît pas la sorte, le jeu prend l'âge 4 et ajoute `futureExtras` (cadre néon, enseigne). Un vrai modèle du futur se branche dans `futureModel`, ou par `extras ? 5 : age` en excluant la sorte de la ligne `if (extras && …)`.
- **Agrandissement** : `UPSCALE` (temple, workshop, mill) grossit de 1,85 un modèle dessiné pour une case. Un modèle dessiné de -1 à 1 doit y échapper : ligne `const up = …` de `getModel`, comme `mill`.
- **Zones des îles** (front, concession, bâtiments alliés) : elles passent par `zoneModel` et les fichiers de `src/render/models/`, avec un style par peuple.
- `tests/maquette.test.ts` : ajouter la sorte, ses âges, sa taille. La retirer des listes à ancien plafond de `tests/rendu.test.ts`.

## 4. Les planches
Sans fenêtre et sans son, depuis la racine de la copie de travail (Mac ou Linux). `tour.py` fait la queue entre les sessions : une seule page de jeu et une seule suite de tests à la fois.
```bash
python3 .claude/skills/batiment-maquette/outils/tour.py page node .claude/skills/batiment-maquette/outils/planche.mjs plan.json
```
- `plan.json` : une ou plusieurs planches par passage (format en tête de `planche.mjs`), environ 7 secondes. Les images vont dans `.claude/maquette/out/` (hors git).
- **En jeu**, le bâtiment dans une rue avec ses voisins, de jour, de nuit et de plus loin, aux trois tailles d'écran : `… tour.py page node …/outils/jeu.mjs <sorte> <âges> [voisins] [polynesiens]`, environ 15 secondes par âge.
- **Triangles**, avec les lignes qui en coûtent le plus : `npx vite-node …/outils/compte.ts <sorte> <âges> <fichier.ts>`. Ceux des Mahina, à côté des modèles communs : `…/outils/mahina.ts`.
- **Avant / après** : `sh .claude/skills/batiment-maquette/avant.sh <commit d'avant>`, puis `true` en septième valeur des vignettes de l'ancien modèle. À la fin, `avant.sh` sans argument efface l'ancien code.
- Sans Chrome ni Python (l'ancienne façon, dans le panneau du navigateur) : `recepteur.mjs` reçoit les images et `planche.ts` les dessine, voir l'en-tête de ces fichiers.

Regarder chaque planche en grand et corriger ce qui se chevauche, flotte ou dépasse. Compter deux ou trois tours. Faire le jour, la nuit, les trois variantes et la version de loin. La planche de nuit est plus sombre que le jeu : elle montre quelles fenêtres s'allument, l'ambiance se juge en jeu.

## 5. Vérifier
- **En jeu** (skill `essai-en-jeu`), à côté des voisins, jour et nuit, aux trois tailles. `w.place` ramène l'âge du bâtiment à celui de la partie : lancer une partie à l'âge voulu. `g.saveNow = () => {}` protège les sauvegardes.
- **Mahina** : un modèle commun refait se voit aussi chez eux, recoloré. Un modèle à eux est un fichier de `src/render/models/mahina/maquette/`, chargé tout seul (`docs/rendu-modeles.md`, « Les bâtiments mahina façon maquette »). Pour le voir et le compter : `"civ": "polynesiens"` dans la planche, `CIV=polynesiens` devant `compte.ts`, `polynesiens` à la fin de `jeu.mjs`.
- **Images par seconde** : `mesure.sh build apres <dossier>`, puis `mesure.sh <sorte> <âge> <dossier>` en arrière-plan. Les images par seconde sont bruitées : regarder d'abord les triangles par image. Repère des bâtiments déjà refaits : +2 à +5 % en Haute, -3 à +1 % en Réduite. « Réduite » ne doit pas reculer.
- `npx tsc --noEmit` et la suite complète (`… tour.py tests npx vitest run`), une seule suite à la fois. Pendant le dessin, `tests/maquette.test.ts` et `tests/rendu.test.ts` suffisent.

## 6. Pièges déjà rencontrés
- Des pièces ajoutées après le modèle, dans `getModel` : `schoolSignParts` pose un clocheton sur toutes les écoles, qui a traversé la tour du campus. Juger la planche entière, pas seulement son fichier.
- Un arbre derrière un bâtiment a l'air de pousser de son toit. Le mettre sur le côté ou devant.
- Les modèles d'Antiquité et de Préhistoire faits de pièces `.glb` sont sous-comptés en triangles par les tests, où ces pièces ne sont pas chargées.
- `rendu.test.ts` compare des hauteurs d'un âge à l'autre (tours du futur) : garder la silhouette au moins aussi haute.
- Chantier naval et port : `seaTraffic.ts` et `navalBattleView.ts` y amarrent des navires. Revoir les quais après une refonte.

## 7. Finir
- Un commit par bâtiment, en français, au nom de l'auteur, sans mention de Claude, avec `docs/rendu-modeles.md` à jour (fichier, variante choisie, ce qu'on y voit, triangles, mesure).
- Dossier de notes : planche avant / après et captures en jeu.
- Onglet fermé, serveur et récepteur arrêtés, `avant/` effacé.
- Rapport : Statut / Branche et commits / Fait / Vérifié / Pas vérifié, incertitudes / Pistes abandonnées / Choix de l'auteur / Reste à faire.

## Pour le manager : lancer un lot
- 8 à 12 modèles par session, puis une session neuve. Modèle le plus fort.
- Plusieurs sessions en même temps touchent toutes `models.ts`, `tests/maquette.test.ts` et `docs/rendu-modeles.md` : y préparer d'avance la place de chaque lot (un commentaire « façon maquette, lot N »), chacune n'écrit que dans la sienne. Au conflit, deux fonctions voisines supprimées de chaque côté : les supprimer toutes les deux.
- Dans le brief : les bâtiments et leurs âges, qui choisit la variante, et cette skill.
