---
name: batiment-maquette
description: Refaire un bâtiment existant de Ceionia « façon maquette » (bien plus détaillé, une scène de travail vivante, éclairé la nuit, avec une version de loin légère), de la lecture de l'ancien modèle au commit. Contient la recette, les budgets de triangles, les pièges, les planches jour, nuit et avant / après, et la mesure d'images par seconde. À utiliser pour toute refonte d'un modèle 3D existant, et par le manager pour lancer un lot du chantier. Un bâtiment qui n'existe pas encore passe par nouveau-batiment.
---

# Bâtiment façon maquette

But : chaque bâtiment raconte un lieu où l'on travaille, comme une petite maquette. Inspiration Foundation, **rien de copié**. Dans le style low-poly et les couleurs du jeu.

## 0. Avant de coder
- Lire la section « Les bâtiments façon maquette » de `docs/rendu-modeles.md`, puis un modèle déjà refait de la même taille : `sawmill.ts` (1 × 1), `mine.ts` ou `guardpost.ts` (2 × 2), `harbor.ts` ou `aero.ts` (3 × 3).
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
- `frame.ts` : `new Fr(p, x0, z0, ry, k)`, puis `box`, `cyl`, `cone`, `ball`, `tube`, `add`, `gable`, `sub`, `w`. `person(f, x, z, ry, couleur, { y, arms, hat, hatColor, legs, pack })` : le personnage regarde vers (sin ry, cos ry).
- `maquette.ts` : couleurs `C`, `slab` (faces vues seulement, économique), `rock`, `beam`, `ladder`, `mason` (ouvrier animé), `tiledRoof`, `ox`, `lantern`, `brazier`, `CREW` (tenue par âge), `H` (hasard stable), `dk` (assombrir). Y mettre toute pièce qui resservira.
- `TEAM_FLAG`, `TEAM_BANNER`, `TEAM_A`, `TEAM_B` : drapeaux aux couleurs du joueur.
- **Vie** : 2 à 4 pièces animées (`K.turn`, `K.sway`, `K.fan`, `mason`, `K.smoke`).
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
Dans une copie de travail, créer `.claude/maquette/out/` (hors git) et l'entrée du serveur d'essai (skill `essai-en-jeu`).
1. En arrière-plan : `node .claude/skills/batiment-maquette/recepteur.mjs "<copie>/.claude/maquette/out"` (port 5372 : s’il est pris, un récepteur d’avant tourne encore, l’arrêter).
2. Ouvrir le jeu sur le serveur d'essai, à relancer après chaque changement de code.
3. Dans la page :
```js
window.__planche = { cols: 3, cw: 620, ch: 460, out: 'mine.jpg', night: false, items: [['mine', 3, 0, 'Mine de charbon'], ['mine', 3, 0, 'De loin', undefined, true]] };
await import('/.claude/skills/batiment-maquette/planche.ts?t=' + Date.now());
```
4. **Avant / après** : `sh .claude/skills/batiment-maquette/avant.sh <commit d'avant>`, relancer le serveur, puis mettre `true` en septième valeur des vignettes de l'ancien modèle. À la fin, `avant.sh` sans argument efface l'ancien code.

Regarder chaque planche en grand et corriger ce qui se chevauche, flotte ou dépasse. Compter deux ou trois tours. Faire le jour, la nuit, les trois variantes et la version de loin. La planche de nuit est plus sombre que le jeu : elle montre quelles fenêtres s'allument, l'ambiance se juge en jeu.

## 5. Vérifier
- **En jeu** (skill `essai-en-jeu`), à côté des voisins, jour et nuit, aux trois tailles. `w.place` ramène l'âge du bâtiment à celui de la partie : lancer une partie à l'âge voulu. `g.saveNow = () => {}` protège les sauvegardes.
- **Mahina** : un modèle commun refait se voit aussi chez eux, recoloré.
- **Images par seconde** : `mesure.sh build apres <dossier>`, puis `mesure.sh <sorte> <âge> <dossier>` en arrière-plan. Les images par seconde sont bruitées : regarder d'abord les triangles par image. Repère des bâtiments déjà refaits : +2 à +5 % en Haute, -3 à +1 % en Réduite. « Réduite » ne doit pas reculer.
- `npx tsc --noEmit` et `npx vitest run --maxWorkers=6`, une seule suite à la fois.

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
- Un lot à la fois : toutes ces sessions touchent `models.ts`, `tests/maquette.test.ts` et `docs/rendu-modeles.md`. Fusionner un lot avant de lancer le suivant.
- Dans le brief : les bâtiments et leurs âges, qui choisit la variante, et cette skill.
