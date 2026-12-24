# La pose libre : des bâtiments qui suivent les rues

> Fichiers : `src/build/pose.ts` (géométrie d'une pose), `src/build/snap.ts` (où l'outil propose de poser), `src/world/world.ts` (`occ`, `foot`, `canPlace`, `place`, `openPoint`), `src/build/tools.ts` (`poseMode`, `aim`), `src/build/autoroads.ts` (`freeAccess`), `src/render/roads.ts` (dalles et bouts de chemin), `src/sim/agents.ts` (trajets)
> Tests : `tests/poseLibre.test.ts` (géométrie, refus, terrain, sauvegarde), `tests/poseRues.test.ts` (collage aux rues, chemins d'accès, habitants)
> Voir aussi : [placement-construction.md](placement-construction.md), [routes.md](routes.md), [monde-carte.md](monde-carte.md), [sauvegarde.md](sauvegarde.md)

## En bref
Demande de l'auteur, 24 déc. 2026 : « tout est un peu cubique ». Un bâtiment peut se poser n'importe où et à n'importe quel angle. Près d'une rue, il se colle à elle, façade parallèle à sa ligne, et s'accole au voisin. Les cases restent dessous : la simulation, les routes et les anciennes sauvegardes continuent de s'en servir.

## Règles du jeu
- **Deux modes**, au bas du menu Bâtir quand un bâtiment est en main : « Au fil des rues » (`poseMode = 'free'`, par défaut) et « Sur la grille » (`'grid'`, la pose d'avant, inchangée).
- **Près d'une rue** (moins de `PULL = 1,6` case entre la souris et l'endroit où il la toucherait) : la façade est à `STREET = 0,5` case de la ligne de la rue. Un seul clic : la rue donne déjà le sens de l'entrée. Place prise : il glisse le long de la rue. Voisin à moins de `CLOSE = 0,35` : ils se touchent. Au bout d'une impasse, il la ferme.
- **Loin des rues** : contre le mur d'un voisin s'il y en a un tout près, dans son alignement ; sinon juste sous la souris. Deux clics : l'endroit, puis le côté de l'entrée. `autoRoad` trace alors un chemin en courbe depuis la porte.
- `R` tourne d'un quart de tour par rapport à la pose proposée.
- **Restent sur la grille** (`onGrid` de `catalog.ts`) : remparts, portes et tours de garde, décorations, ponton, ports et chantiers navals, gares. Leur modèle se raccorde à des cases voisines, à la rive ou aux rails.
- Refus : sur un voisin, sur une rue (moins de `STREET_NEAR = 0,42` de sa ligne), devant la porte d'un autre, et tout ce que la grille refuse déjà.

## Fonctionnement dans le code
- **Les champs** : `px`, `pz` (centre, au centième) et `yaw` (cap, au millième de radian, 0 vers +z) sur `Building`. Absents : bâtiment de la grille. Présents (`isFree`) : `x`, `z`, `rot` n'en sont que l'arrondi. Toujours passer par `midX`, `midZ`, `yawOf`, `frontOf`, qui valent pour les deux.
- **Deux couches de cases** : `World.occ` donne le bâtiment d'une case (une case n'est à un bâtiment libre que si son centre est enfoncé de `DEEP = 0,21` dans ses murs ; il en a toujours une au moins, `lastCell`). `World.foot` compte les bâtiments qui touchent la case. « À qui est cette case ? » : `occ`. « Le sol est-il entièrement libre ? » (arbre, bête, tente, torrent) : `foot`.
- **Mesures exactes** : `builtAt` (le bâtiment sous un point), `freeDist` (distance aux murs libres), `openPoint` (le point d'une case à l'écart des murs), `neighbours`, `cellsOf`, `entryCell`, `doorCellOf`, `groundOf`, `footHeights`.
- **Le terrain** : `vertsUnder` prend les sommets sous le carré et à `VERT_REACH = 0,45` autour, pour que le sol affiché soit plat jusqu'aux coins. Un sommet tenu par un voisin ne bouge pas (`vertexHeld`). Contre un voisin (moins de `TOUCH = 0,3`), il prend son niveau, comme sur la grille : trop de pente entre les deux, et la pose est refusée. `updateVis` étend l'aplat affiché à `FLAT_REACH = 0,45` des murs, à la hauteur `groundOf` (la médiane, la même que `BuildingView`).
- **Les rues** : une case que le bâtiment effleure reste praticable si sa ligne passe à `STREET_MIN = 0,3` du mur. Tracée en courbe, la rue s'écarte (`openPoint`), tracée case par case, elle suit le milieu de la case.
- **Affichage** : maisons accolées par `freeRow` (même cap, mur contre mur). En ville, une dalle à l'angle du bâtiment va de sa façade à la rue (`Pad`, `padSdf`) ; à la campagne, un bout de chemin (`freePath`).

## Pièges et invariants
- Seul `world.ts` écrit `occ` et `foot`, toujours ensemble (`occupy`, `vacate`). Un test qui pose un bâtiment à la main doit remplir les deux.
- Ne jamais écrire `b.x + taille / 2`, `b.rot * Math.PI / 2` ou `FRONT[b.rot]` pour un bâtiment quelconque : c'est faux dès qu'il est libre.
- Après un chargement, les cases `occ` d'un bâtiment libre peuvent différer d'une ou deux si un voisin a disparu entre-temps. Rien ne doit en dépendre.
- Une ligne de sauvegarde dont la pose est abîmée revient sur la grille (`readFree`).

## Pour modifier
- Un bâtiment dont le modèle doit rester sur les cases : l'ajouter à `ON_GRID` (`catalog.ts`).
- Le mode par défaut : `ToolController.poseMode`.
- La distance aux rues : `STREET` (`world.ts`). En dessous de 0,42, les trottoirs de la ville passent sous les façades.
