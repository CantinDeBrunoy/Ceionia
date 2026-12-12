# Routes maritimes : routes de commerce du port, routes éclairées du phare

Deux gestes sur la carte, comme les lignes de la gare ([chemin-de-fer.md](chemin-de-fer.md)). Depuis la fiche d'un port, on ouvre une route de commerce vers une île de l'archipel : un cargo de l'époque fait l'aller-retour depuis le quai et rapporte une cargaison. Depuis la fiche d'un phare, on éclaire la route d'une île : les expéditions qui y vont et les cargos qui y passent vont plus vite, les expéditions risquent moins.

## En bref
Que du bonus : sans route, tout marche comme avant. Rien ne se perd, aucune cargaison ne coule. Archipel ouvert seulement (`w.isles`), à partir du Médiéval (`ROUTE_AGE` = 2).

## Règles du jeu

### Les îles d'une route (`routeDests`, `destOpen`)
- L'île de l'allié (`diplo.ally`), toujours ouverte.
- L'île rivale, ouverte après ses émissaires (`rivalPost`), pendant la trêve, en paix (`conflict` autre que `'open'`) ou quand son port est pris (`camp.held` contient `'port'`). Fermée sinon, la fiche dit pourquoi (`destWhy`).
- Les petites îles sans peuple (`isles.small`, de une à trois), toujours ouvertes. Leurs noms : l'île aux Palmes, aux Coraux, aux Mouettes, aux Tortues (`destName`). Un ponton de bois y attend le cargo.

### Routes de commerce
- Une route par port (`ROUTES_PER_PORT`). Ouvrir une autre île ferme l'ancienne route.
- Le cargo charge au quai (`LOAD_S` = 20 s de jeu), part, reste à l'île (`STAY_S` = 14 s), revient et livre au quai. Les étapes : `load`, `out`, `stay`, `back`.
- Vitesse (`CARGO_SPEED`, cases par seconde de jeu, par âge) : 1,4 / 1,4 / 1,6 / 2,2 / 3 / 3,6. Trajet : le chenal du port vers le large (`shipRoute`), puis l'eau jusqu'au mouillage de l'île (`waterPath`). Un port sans passage par la mer n'ouvre aucune route. Le mouillage (`destAnchor`) : devant le quai de la ville, devant la passe de la crique pour l'île des pirates. Les visites par mer et les pourparlers suivent ce même trajet depuis leur port (voir [expeditions.md](expeditions.md)).
- Cargaison par voyage, du Médiéval au Futuriste (`CARGO_ALLY`, `CARGO_RIVAL`, `CARGO_ISLE`) :

| Île | Cargaison |
|---|---|
| Allié | or 4 / 6 / 8 / 10 |
| Sablais (`orient`) | minerai 5 / 8 / 12 / 15, carburant 0 / 0 / 4 / 6, or 2 / 3 / 4 / 5 |
| Jadéens (`asie`) | bois 12 / 14 / 16 / 18, briques 0 / 6 / 9 / 12, or 2 / 3 / 4 / 5 |
| Petite île | bois 14 / 18 / 24 / 30, pierre 10 / 14 / 18 / 24 |

- La distance compte : la cargaison est multipliée par la longueur du trajet sur `REF_LEN` = 150 cases, bornée entre `DIST_MIN` = 0,6 et `DIST_MAX` = 2, puis par `ecoPace` (comme le reste de l'économie aux grandes vitesses). Au moins 1 par ressource présente (`cargoOf`).
- Pas de doublon avec le comptoir ([economie-ressources.md](economie-ressources.md)) : le comptoir livre une ressource choisie chaque jour, la route rapporte la marchandise de l'île, au rythme du cargo.
- Rien ne se perd : fermer la route, changer d'île, démolir le port ou voir l'île se fermer pendant que le cargo rentre livre sa cargaison tout de suite (`deliver`). Un cargo à l'aller ou au chargement n'a rien encore.
- Un message « ⚓ Le cargo rentre de … » au plus toutes les 20 s, les cargaisons s'additionnent entre deux (`main.ts`).

### Routes éclairées
- Une route par phare (`LIT_PER_TOWER`), et une île n'est éclairée que par un phare à la fois. Il faut que le phare voie la mer ouverte à 12 cases au plus (`litPath`).
- Cargos vers l'île éclairée : `LIT_SPEED` = ×1,25 plus rapides.
- Expéditions qui vont sur l'île éclairée (`expeditionDest`, `litChoice` dans `expeditions.ts`) : risque ×`LIT_RISK` = 0,8, en plus du ×0,88 que donne déjà tout phare (`LIGHTHOUSE_RISK`), et traversée ×`LIT_SAIL` = 1,25 plus rapide. Les visites vont chez l'allié ou le rival, les émissaires, la trêve et la guerre avec l'allié chez le rival (sauf leurs variantes îlot et navire).
- Un phare démoli éteint sa route.

## Fonctionnement dans le code
- `src/sim/seaRoutes.ts` : règles, barèmes, trajets (en cache par port, île et `visVersion`), `stepRoutes` (8 étapes au plus par pas : un très grand pas ne saute aucune livraison), sauvegarde.
- `src/world/world.ts` : `routes: SeaRoute[]` et `lit: LitRoute[]`.
- `src/main.ts` : `stepRoutes` après `stepFleet`, gestes `openRoute`, `closeRoute`, `lightRoute`, `unlightRoute`, `followCargo` (la caméra suit le cargo, un déplacement de la vue la lâche).
- `src/ui/ui.ts` : `routeBlock` (fiche du port : une case par île avec cargaison et durée du voyage, état du cargo, retour, « Suivre le cargo », « Fermer la route ») et `litBlock` (fiche du phare). Styles `.passive.routes` dans `style.css`.
- `src/render/seaRouteView.ts` : cargos, sillage et fumée, pontons des petites îles, faisceau et bouées.
- `src/render/models/cargoShips.ts` : le cargo de l'époque (`freighter` de la cogue au porte-conteneurs, liseré néon et coupole au Futuriste), feux de route rouge et vert, feux blancs, flamme et pavillon, cargaison sur le pont selon ce qu'il rapporte. Aux Mahina, la coque vient de `civFreighter` et ses mesures de `civCargoDims` (`models/civShips.ts`), sans le liseré cyan du Futuriste européen.
- Traduction : `src/i18n/en/fleet.ts`.

## À l'écran
- Onglet Commerce des expéditions (`seaHtml`, `ui.ts`) : une carte par route de commerce (port, île, état et retour du cargo, « Suivre le cargo ») et par route éclairée, sous les lignes de train. Il s'ouvre dès le Médiéval dans l'archipel.
- Un cargo par route, à l'échelle 2 au grand port. Il remplace le navire de commerce du port (`Transports.update` saute les ports qui ont une route, `routedPorts`).
- Faisceau de la route : `routeBeam`, le shader des faisceaux du phare (`beamMaterial`, `beacon.ts`), de la lanterne vers la route à `BEAM_REACH` = 22 cases, qui balaie de ±0,07 rad. `FADE` = 0,7 étire l'extinction du faisceau, bien plus long que celui du phare.
- Bouées tous les `BUOY_STEP` = 7 cases du chenal (InstancedMesh), avec un halo additif dont l'éclat court du phare vers l'île la nuit.
- Coût mesuré (10 déc. 2026) : la vue des routes 0,07 ms par image avec trois routes et deux phares éclairés, la simulation presque rien.

## Sauvegarde
`world.routes` : `[{ p, d, l, s }]` (rang du port dans `buildings`, île, étape, avancée) et `world.lit` : `[{ t, d }]`, écrits seulement s'il y en a (`saveRoutes`, `readRoutes`). Absents : aucune route. Une entrée dont le bâtiment manque est oubliée.

## Pièges et invariants
- Les bâtiments sont repérés par leur rang à la sauvegarde, comme les lignes de train.
- La cargaison se compte à la livraison, avec l'âge (le plus haut de la partie et du port) et le rythme du moment. Rien n'est gardé dans la route : la sauvegarde n'a que l'étape et l'avancée.
- Le cargo doit charger au quai du port (`quayOf`, le même point que le navire de `Transports`).
- Le faisceau prend la position de la lanterne dans `BuildingView.entries` : un phare sans modèle chargé n'a pas de faisceau, mais sa route marche.

## Pour modifier
- Un barème : `CARGO_*` dans `seaRoutes.ts`, puis les tests `tests/routesMaritimes.test.ts`.
- Plus de routes par port : `ROUTES_PER_PORT`, et `openRoute` qui ferme aujourd'hui l'ancienne.
