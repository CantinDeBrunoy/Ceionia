# La pose libre : des bâtiments qui suivent les rues

> Fichiers : `src/build/pose.ts` (géométrie d'une pose), `src/build/snap.ts` (où l'outil propose de poser), `src/world/world.ts` (`occ`, `foot`, `canPlace`, `place`, `openPoint`), `src/build/tools.ts` (`poseMode`, `aim`), `src/build/access.ts` (tracé d'un chemin entre les murs), `src/build/autoroads.ts` (`freeAccess`, `clearYaw`), `src/render/roads.ts` (dalles et bouts de chemin), `src/sim/agents.ts` (trajets)
> Tests : `tests/poseLibre.test.ts` (géométrie, refus, terrain, sauvegarde), `tests/poseRues.test.ts` (collage aux rues, habitants), `tests/poseVillages.test.ts` (chemins automatiques de soixante villages simulés)
> Voir aussi : [placement-construction.md](placement-construction.md), [routes.md](routes.md), [monde-carte.md](monde-carte.md), [sauvegarde.md](sauvegarde.md)

## En bref
Demande de l'auteur, 24 déc. 2026 : « tout est un peu cubique ». Un bâtiment peut se poser n'importe où et à n'importe quel angle. Près d'une rue, il se colle à elle, façade parallèle à sa ligne, et s'accole au voisin. Les cases restent dessous : la simulation, les routes et les anciennes sauvegardes continuent de s'en servir.

## Règles du jeu
- **Deux modes**, au bas du menu Bâtir quand un bâtiment est en main : « Au fil des rues » (`poseMode = 'free'`, par défaut) et « Sur la grille » (`'grid'`, la pose d'avant, inchangée).
- **Près d'une rue** (moins de `PULL = 1,6` case entre la souris et l'endroit où il la toucherait) : la façade est à `STREET = 0,5` case de la ligne de la rue. Un seul clic : la rue donne déjà le sens de l'entrée. Place prise : il glisse le long de la rue, et s'il n'y en a nulle part tout près, il se pose contre le voisin ou là où pointe la souris, et reçoit son chemin. Voisin à moins de `CLOSE = 0,35` : ils se touchent. Au bout d'une impasse, il la ferme.
- **Loin des rues** : contre le mur d'un voisin s'il y en a un tout près, dans son alignement ; sinon juste sous la souris. Deux clics : l'endroit, puis le côté de l'entrée. `autoRoad` trace alors un chemin en courbe depuis la porte.
- **Porte au mur** : si l'entrée visée donne sur un mur, l'eau ou une cour sans issue, le fantôme la montre du côté dégagé le plus proche, un quart de tour plus loin (`clearYaw`). `R` a le dernier mot.
- `R` tourne d'un quart de tour par rapport à la pose proposée.
- **Restent sur la grille** (`onGrid` de `catalog.ts`) : remparts, portes et tours de garde, décorations, ponton, ports et chantiers navals, gares. Leur modèle se raccorde à des cases voisines, à la rive ou aux rails.
- Refus : sur un voisin, sur une rue (moins de `STREET_NEAR = 0,42` de sa ligne), devant la porte d'un autre (il reste `DOOR_ROOM = 0,38` case autour de son pas, de quoi y passer une rue), et tout ce que la grille refuse déjà.

## Fonctionnement dans le code
- **Les champs** : `px`, `pz` (centre, au centième) et `yaw` (cap, au millième de radian, 0 vers +z) sur `Building`. Absents : bâtiment de la grille. Présents (`isFree`) : `x`, `z`, `rot` n'en sont que l'arrondi. Toujours passer par `midX`, `midZ`, `yawOf`, `frontOf`, qui valent pour les deux.
- **Deux couches de cases** : `World.occ` donne le bâtiment d'une case (une case n'est à un bâtiment libre que si son centre est enfoncé de `DEEP = 0,21` dans ses murs ; il en a toujours une au moins, `lastCell`). `World.foot` compte les bâtiments qui touchent la case. « À qui est cette case ? » : `occ`. « Le sol est-il entièrement libre ? » (arbre, bête, tente, torrent) : `foot`.
- **Mesures exactes** : `builtAt` (le bâtiment sous un point), `freeDist` (distance aux murs libres), `openPoint` (le point d'une case à l'écart des murs), `neighbours`, `cellsOf`, `entryCell`, `doorCellOf`, `groundOf`, `footHeights`.
- **Le terrain** : `vertsUnder` prend les sommets sous le carré et à `VERT_REACH = 0,45` autour, pour que le sol affiché soit plat jusqu'aux coins. Un sommet tenu par un voisin ne bouge pas (`vertexHeld`). Contre un voisin (moins de `TOUCH = 0,3`), il prend son niveau, comme sur la grille : trop de pente entre les deux, et la pose est refusée. `updateVis` étend l'aplat affiché à `FLAT_REACH = 0,45` des murs, à la hauteur `groundOf` (la médiane, la même que `BuildingView`).
- **Les rues** : une case que le bâtiment effleure reste praticable si sa ligne passe à `STREET_MIN = 0,3` du mur. Tracée en courbe, la rue s'écarte (`openPoint`), tracée case par case, elle suit le milieu de la case.
- **Les chemins automatiques** (`access.ts`, 24 déc. 2026) : la recherche va de quart de case en quart de case, à la distance exacte des murs, jamais de case en case. Elle préfère le milieu des ruelles (`ROOMY`) et ne longe pas une rue (`BESIDE`). La ligne trouvée est ensuite tendue (`finish`), menée d'équerre sur la rue (`square`), puis chaque virage prend le plus grand arrondi qui tient (`ROUND`). Une ligne qui touche un mur n'est jamais posée : pas de chemin plutôt qu'un chemin dans une maison.
- **Un carrefour, pas un coude** (`junction`, `access.ts`, choix de l'auteur, 24 déc. 2026) : un chemin qui arriverait de biais sur le bout d'une impasse rejoint la rue un peu avant (`BACK`, 1,2 case, sinon 0,85), et ce bout reste devant sa porte. Dans l'axe (`ELBOW`), il la prolonge. Faute de place, ou si le détour dépasse `ASIDE = 2,5` cases, le coude reste : surtout les rues très courtes entre deux portes.
- **Sans réseau à portée** : le chemin va à la porte la plus proche qui n'en a pas non plus. Un bâtiment qui n'a pas pu être relié attend (`waiting`, en mémoire seulement) et reçoit son chemin quand une rue arrive près de lui.
- **Affichage** : maisons accolées par `freeRow` (même cap, mur contre mur). En ville, une dalle à l'angle du bâtiment va de sa façade à la rue (`Pad`, `padSdf`) ; à la campagne, un bout de chemin (`freePath`).

## Pièges et invariants
- Seul `world.ts` écrit `occ` et `foot`, toujours ensemble (`occupy`, `vacate`). Un test qui pose un bâtiment à la main doit remplir les deux.
- Ne jamais écrire `b.x + taille / 2`, `b.rot * Math.PI / 2` ou `FRONT[b.rot]` pour un bâtiment quelconque : c'est faux dès qu'il est libre.
- Après un chargement, les cases `occ` d'un bâtiment libre peuvent différer d'une ou deux si un voisin a disparu entre-temps. Rien ne doit en dépendre.
- Une ligne de sauvegarde dont la pose est abîmée revient sur la grille (`readFree`). Tout ce qui décale les bâtiments d'une sauvegarde décale donc aussi `px` et `pz` : « Explorer le monde » (`expandWorld`) l'oubliait, et toutes les poses libres étaient perdues (corrigé le 25 déc. 2026).
- Une rue passe jusqu'à 0,3 d'un mur, une pose neuve en veut 0,42 : un bâtiment ramassé puis lâché (Échap) revient par `fitsBack`, pas par `canPlace`, sinon il disparaissait.
- Le port descend au fond de son bassin d'un côté : `groundOf` rend la hauteur de son quai, et `besideLevels` l'ignore.
- `freeDoor` garde une liste par case : deux portes face à face donnent sur la même.
- Connu, sans gravité : sur une pente, un bâtiment libre peut changer un peu de hauteur au premier rechargement (17 sur 805 dans un essai, 0,19 au pire), puis plus jamais (`repairFootprints`).
- **Une route libre tracée à la main** (corrigé le 25 déc. 2026) : deux cases praticables ne suffisent pas, le trait de l'une à l'autre peut couper le coin d'un mur en biais. `link` (`src/build/freeRoad.ts`) vérifie chaque pas de la recherche, et fait un petit détour autour du coin quand il y a la place (`World.pushOut`). Avant, dans des villages denses, 186 routes sur 1 440 entraient dans un mur ; depuis, aucune. Restent des refus (« Pas de passage ») là où un piéton passerait : 27 tracés sur 224 quand les maisons sont aussi serrées que possible, tous dans un couloir plus étroit que la chaussée, et 2 sur 677 où la rue aurait tenu, dans les villages plus aérés.
- Connu : une maison libre a plus souvent un voisin trop près pour devenir manoir (un tiers des cas dans des villages tirés au hasard, un dixième sur la grille). À trancher avec l'auteur s'il s'en plaint.

- Une petite maison à cheval sur quatre cases n'en prend qu'une dans `occ` (`lastCell`) : jamais celle de sa porte, sinon aucune route n'y arriverait.
- Un point au bord d'une case peut en changer une fois arrondi au centième : les lignes se vérifient sur les points arrondis, ceux que garde `addCurve`.
- Deux courbes qui se rejoignent tout près n'ont pas besoin d'un raccord de plus entre leurs cases voisines (`World.spliced`, lu par `roadPoints` et par `RoadView`).

## Images par seconde
Mesurées le 25 déc. 2026 (Mac branché, village médiéval de 260 bâtiments, le même sur la grille et en pose libre, le meilleur de deux tours). La pose libre coûte peu : autant de triangles et d'appels de dessin que sur la grille.

| | ancien code, grille | nouveau code, grille | nouveau code, pose libre |
|---|---|---|---|
| Haute, vue fixe | 132 | 125 | 114 |
| Haute, en tournant | 80 | 79 | 102 |
| Réduite, vue fixe | 146 | 140 | 154 |
| Réduite, en tournant | 143 | 142 | 202 |

Images sous 50 par seconde dans ces tours, en Haute : 2 % sur la grille et 6 % en pose libre en vue fixe, 10 à 13 % en tournant partout. Un des deux tours de la pose libre en Réduite est tombé à 50 en vue fixe, sans cause trouvée (l'autre : 154). Les chiffres varient d'une série à l'autre (194 en Haute dans une autre) : ne comparer que des relevés d'une même série.

## Pour modifier
- Un bâtiment dont le modèle doit rester sur les cases : l'ajouter à `ON_GRID` (`catalog.ts`).
- Le mode par défaut : `ToolController.poseMode`.
- L'allure des chemins automatiques : `TIGHT`, `ALONG` et `ROUND` (`access.ts`), la distance d'un carrefour au bout de la rue : `BACK`, leur longueur : `MAX_FREE` (`autoroads.ts`). Relancer `tests/poseVillages.test.ts`, qui refuse un chemin dans un mur, une porte oubliée ou un angle cassé.
- La distance aux rues : `STREET` (`world.ts`). En dessous de 0,42, les trottoirs de la ville passent sous les façades.
