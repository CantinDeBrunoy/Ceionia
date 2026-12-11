# Le grand arbre, Damaris et Captain

> Fichiers : `src/world/giantTree.ts` (place de l'arbre : `placeGiantTree`, `giantFits`, `giantCenter`), `src/world/world.ts` (`giant`, `VEG_GIANT`, `GIANT_R`, `giantCells`, `underGiant`, protections), `src/world/terraform.ts` (`locked`, `brushOnGiant`), `src/render/giantTree.ts` (modèle `giantTreeGeo`, vue `GiantTreeView` : arbre, feuilles qui tombent, Damaris et Captain), `src/render/beasts.ts` (la bête `captain`), `src/ui/giantCard.ts` (les deux fiches), `src/main.ts` (création de la vue, clic, suivi par la caméra).
> Tests : `tests/grandArbre.test.ts`.
> Voir aussi : [vegetation-biomes.md](vegetation-biomes.md), [monde-carte.md](monde-carte.md), [sauvegarde.md](sauvegarde.md), [outils-terrain.md](outils-terrain.md), [habitants.md](habitants.md), [faune.md](faune.md), [rendu-modeles.md](rendu-modeles.md), [saisons.md](saisons.md).

## En bref
Un clin d'œil : un très vieux camphrier, plusieurs fois plus haut que les autres arbres, seul dans une prairie loin du village. Une corde de paille tressée (shimenawa) et ses papiers en zigzag entourent son tronc. À son pied, Damaris joue avec son chien Captain : elle lance un bâton (une balle dès l'âge 3), il court, le prend dans la gueule, le rapporte, saute autour d'elle. La nuit, elle s'assoit contre le tronc, Captain couché à côté. Rien de tout cela ne compte dans la simulation.

## Règles du jeu
- **Un seul arbre par partie**, posé à la création du monde. Les anciennes parties le reçoivent au chargement, sur une place libre trouvée alors (jamais sous un bâtiment ou une route).
- **Où** : sur l'île principale (pas l'île du portail), en climat tempéré ou taïga, dans une prairie (forêt et rochers acceptés, puis retirés sous l'arbre), loin de l'eau (`waterDist ≥ 3`), sur un sol presque plat (pente ≤ 0,4), sous les montagnes. Le plus loin possible du village : au moins 34 cases de la place (`GIANT_FAR`), sinon 24, sinon 18. Au-delà de 70 cases (`GIANT_FAR_MAX`), la place perd des points. Les places les moins boisées et les moins accidentées l'emportent. Un hachage de la graine départage : même graine, même place.
- **Intouchable** : on ne peut ni bâtir, ni poser de route ou de pavé, ni planter, ni gommer, ni raser, ni sculpter le relief sous l'arbre (disque de `GIANT_R` = 3,3 cases). Le refus dit « Le grand arbre est ici » ou, pour le pinceau du relief, qu'il touche le grand arbre.
- **Saisons** : la couronne a sa propre palette de saison (`trees.giant` dans `seasonConfig.ts`), une teinte par groupe de touffes. Au printemps, en été et en hiver, ce sont les feuillus tirés à 30 % vers un vert persistant (le camphrier ne perd pas ses feuilles). En automne, une seule couleur, un orangé doré, à peine nuancée d'une touffe à l'autre : les couleurs franches des feuillus, posées touffe par touffe sur un seul arbre, faisaient une mosaïque (choix de l'auteur, 10 déc. 2026). Les feuilles qui tombent prennent ces mêmes teintes. Neige sur l'écorce, la couronne et le sol en hiver. Feuilles qui tombent : 24 en automne, 5 sinon, aucune sous la neige.
- **Damaris** : habillée selon l'âge du village (`makeFolk`, apparence `damarisLook` : une femme brune à la peau blanche bronzée, `DAMARIS_SKIN` et `DAMARIS_HAIR`. Dans une partie mahina, où ce teint n'existe pas, la première jeune femme du tirage mahina. Le tirage est gardé par peuple et la recherche est bornée : sans borne, elle tournait sans fin et figeait le chargement d'une partie mahina). Elle n'a pas de métier et ne compte pas dans la population. Son jouet : un bâton jusqu'à l'âge 2, une balle ensuite (lumineuse à l'âge 5).
- **Nuit** : de 19 h 30 à 6 h, et seulement quand il fait nuit (`env.night > 0.5`). Une pluie de fin d'après-midi ne l'envoie pas s'asseoir.
- **Fiches** : outil Voir. Un clic sur Damaris ou Captain ouvre la fiche de Damaris (une phrase selon ce qu'elle fait, quelques mots sur Captain, bouton Suivre). Un clic sur l'arbre ouvre la sienne (« Personne ne sait depuis quand il est là. »). Chaque fiche a un bouton vers l'autre.

## Fonctionnement dans le code
### Place et données
- `World.giant` : la case du centre de l'arbre, `-1` sans arbre. Sauvé dans `world.giant` seulement s'il existe. `fromJSON` refuse une valeur qui n'est pas une case de la carte (→ `-1`). `expand.ts` le recopie dans la grande carte.
- `computeDecor` écrit `VEG_GIANT` (9) dans `decor` sur `giantCells()`. Toutes les protections lisent ce marquage : `canPlace`, `pavingWhy`, `canRoad` (par `decor`), `setVeg`, `erase`, le bulldozer (qui saute le décor), `locked` du relief.
- `placeGiantTree(w)` : ne fait rien si l'arbre existe. Sinon calcule biomes et décor, balaie une case sur deux, garde la meilleure place (`giantFits`, `score`), retire forêt et rochers sous l'arbre, refait le décor. Appelé à la fin de `newWorld` (générateurs version 3 et plus : les versions 1 et 2 sont les continents de référence des tests, qui ne doivent pas bouger) et après `addDefaultDecor` au chargement.

### La vue (`GiantTreeView`)
- `sync()` refait l'arbre quand `giant` change. La trouée (`gap`) est la direction la plus dégagée autour du tronc : les racines et les fougères l'évitent, c'est là que Damaris joue.
- `giantTreeGeo(sol, trouée, graine)` : tronc noueux à contreforts, creux, sept maîtresses branches, onze racines serpentines, couronne en dôme de cinq étages de touffes, mousse qui pend, shimenawa (deux torons, nœud, glands de paille, quatre shide), rochers moussus, champignons, fougères. Géométries fusionnées par matériau, couleurs par sommet.
- Damaris : machine à états `ready → windup → chase → grab → return → drop`, puis un tour de course ensemble (tous les 4 lancers) ou des sauts de Captain (tous les 3). La nuit : `back → tonight → night`, au matin `wake`. Lancers entre 2,1 et 4,1 cases, dans la trouée, à plus de 3,1 du tronc.
- Captain : `makeBeast('captain')`, un chien de berger noir à foulard bleu, avec les gestes `Sit`, `Bow`, `Hop`, `Rest` et `Grab`. Le jouet passe de la main au sol puis à l'os `jaw`.
- `pickAt` : Damaris et Captain par projection à l'écran (18 px), l'arbre par lancer de rayon. Leurs numéros sont négatifs (`DAMARIS_ID` = −1951, `GIANT_ID` = −1952) : `renderCitizen` envoie les numéros négatifs à `giantCard`, `citizenPos` à `giantView.posOf`.
- Loin de la caméra (plus de 70 cases, `FAR`, multiplié par le détail de la faune), Damaris et Captain sont cachés. Leur jeu continue, seul leur dessin s'arrête. Les feuilles qui tombent s'arrêtent au-delà de 70 cases.

## Pièges et invariants
- `decor` n'est calculé que par `computeDecor` (appelé par `updateVis`) : après `fromJSON`, l'arbre n'est protégé qu'une fois `updateVis` passé.
- `placeGiantTree` a besoin des biomes et des distances à l'eau : il les calcule lui-même, ne pas l'appeler avant `restore`.
- Les numéros négatifs de fiche sont réservés à cette vue : un habitant a toujours un numéro positif.
- Les parts de `trees.giant` (0,4 / 0,3 / 0,2 / 0,1) sont celles du tirage des touffes dans `giantTreeGeo` et de `newLeaf` : changer l'un, c'est changer les trois. La quatrième teinte habille aussi les mousses pendantes.
- Les teintes d'une palette `giant` restent voisines : des couleurs franches, une par touffe, font une mosaïque sur un arbre aussi grand.

## Pour modifier
- Changer la distance au village : `GIANT_FAR`, la liste `[34, 24, 18]` de `placeGiantTree`, `GIANT_FAR_MAX`.
- Agrandir l'arbre : `GIANT_R` (emprise protégée) et les constantes de `giantTreeGeo` (`TRUNK_H`, `CY`, `RH`, `RV`) ensemble, sinon la couronne déborde de la zone protégée.
- Changer les couleurs de la couronne : `trees.giant` de chaque saison dans `seasonConfig.ts` (printemps, été et hiver : les teintes de `leafy` tirées à 30 % vers `#3F7A2C`, calculées une fois et recopiées, à refaire si `leafy` change).
- Ajouter un geste à Captain : un clip dans `captain()` (`beasts.ts`), puis un état dans `GiantTreeView.update`.
