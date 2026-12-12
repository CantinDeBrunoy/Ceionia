# Saisons

> Fichiers : `src/render/seasonConfig.ts` (les quatre fiches, palette de départ, proportions des essences), `src/render/season.ts` (`SeasonState`, `computeSeason`, `seasonOf`), `src/render/seasonShaders.ts` (`addPalette`, `addCover`, `pickPalette`), `src/core/time.ts` (`GameTime.mix`), et les vues qui lisent l'état : `vegetation.ts`, `terrainView.ts`, `streams.ts`, `env.ts`, `atmosphere.ts`, `life.ts`, `gardens.ts`.
> Tests : `tests/saisons.test.ts`, `tests/saisonsChoisies.test.ts`, `tests/neigeRoutes.test.ts`, `tests/glaceBiomes.test.ts`.
> Voir aussi : [vegetation-biomes.md](vegetation-biomes.md), [eau-rivieres.md](eau-rivieres.md), [ciel-meteo.md](ciel-meteo.md), [chargement-performances.md](chargement-performances.md)

## En bref
Chaque saison a une **fiche** dans `seasonConfig.ts` : sol, arbres, végétation basse, eau, lumière, effets. Les couleurs s'y écrivent `'#rrggbb'`. `computeSeason` interpole chaque nombre et chaque couleur d'une fiche à la suivante pendant la transition (`GameTime.mix`), sur place, dans un `SeasonState` que toutes les vues lisent. Les **teintes** passent par des uniforms (rien à reconstruire) ; la **forme et le nombre** des décors (feuillage, neige, fleurs, herbe, champignons, feuilles mortes, roseaux) passent par la reconstruction des tuiles de végétation, déjà étalée sur les images.

## Règles du jeu
- Printemps : cerisiers roses et blancs en bosquets, jeunes verts, prairies fleuries par taches, buissons fleuris, pétales qui tombent et dérivent sur les rivières, courant plus vif.
- Été : feuillage dense et vert soutenu, quelques plaques d'herbe sèche, eau turquoise, soleil plus fort (ombres plus marquées).
- Automne : feuillus orange, jaunes, rouges, quelques-uns restés verts ; chute des feuilles décalée d'un arbre à l'autre ; litière rousse sous les forêts, tas de feuilles, champignons ; feuilles qui dérivent sur l'eau ; lumière plus douce et orangée.
- Hiver : feuillus nus (quelques-uns gardent des feuilles sèches), neige sur le sol, les branches, les buissons et les rochers ; l'eau gèle depuis les rives, le courant fort reste libre, rien ne gèle sous les tropiques ni au désert ; les lacs gardent des trous d'eau libre, les chutes coulent encore ; lumière froide, ombres bleutées, quelques flocons par temps clair.
- La neige ne tient que la première moitié de l'hiver (fonte de `seasonT` 3,5 à 3,9) ; la glace suit la neige (`iceNow`).
- Rien ne gèle au désert ni sous les tropiques, ni à moins de 4 cases d'eux : un fond de canyon vert au milieu du désert reste liquide.
- Désert et tropiques gardent leurs buissons (couche `shrubDry`) et leurs fleurs propres ; les palettes ne s'appliquent qu'aux biomes à saisons.

### Saisons jouées (réglage du joueur, 22 nov. 2026)
- Paramètres › Temps et météo › « Saisons jouées » : chaque saison s'éteint ou se rallume (un joueur qui n'aime que l'été ne joue qu'en été). La dernière allumée ne s'éteint pas (« Gardez au moins une saison. »). Les boutons « Saison et heure » des saisons éteintes sont grisés.
- `GameTime.off` (quatre booléens) ; `setOff(liste)`, `offList()`, sauvés dans les réglages (`seasonsOff`, liste d'indices ; absent : aucune, `readSeasonsOff` écarte le reste).
- `GameTime.update` › `skipOff` : entré dans une saison éteinte, `seasonT` passe au début de la prochaine allumée (`nextOn`, en gardant au plus 0,05 de l'avance). Une seule allumée : elle recommence à son début, sans fin.
- `GameTime.mix` : le décor va d'une saison allumée (`a`) à la prochaine allumée (`b = nextOn(a)`) ; juste après un saut, la fin de la transition part de la dernière allumée (`prevOn`). Une seule allumée : `a = b`, rien ne bouge.
- L'hiver éteint : l'objectif « Passer votre premier hiver » ne se propose pas (`GoalCtx.noWinter`, voir [objectifs.md](objectifs.md)), il serait resté bloqué.
- **Aucune saison allumée** (sauvegarde trafiquée, ou plus tard un autre chemin) : `isOn` les dit toutes allumées, l'année tourne comme avant. Test : `tests/saisonsChoisies.test.ts`.

### L'île de lagon des Mahina (vague 11)
Sur une partie `World.carte = 'lagon'`, `setTropicSeasons(true)` (`season.ts`, appelé par `Game` au chargement) remplace les fiches par `SEASONS_LAGON` (`seasonConfig.ts`) : printemps (fin des pluies), été et automne (saison sèche, l'herbe jaunit par plaques à l'automne, les arbres restent verts), hiver (saison des pluies : verts profonds, ciel voilé). Jamais de neige ni de glace, pas de feuilles mortes, le lagon turquoise toute l'année. Les cultures (`growth`) gardent le calendrier européen. Le temps de neige de l'hiver tombe en averses tièdes (`Env.tropic`) : seulement à l'écran, `rainK` (que lit la simulation) ne change pas, ni les crues. Les noms des saisons ne changent pas.

## Fonctionnement dans le code

### Fiche et état
- `SeasonDef` : `snow`, `leaf`, `growth` ; `terrain` (herbe, plaques, terre apparente, litière, berges, cultures) ; `trees` (palettes `blossom`, `leafy`, `conifer`, écart de feuillage `leafSpread`, couronne du grand arbre `giant`) ; `ground` (palettes des touffes, buissons, fleurs ; hauteur de l'herbe, buissons fleuris, densité des fleurs, fougère, champignons, tas de feuilles, mousse des rochers, roseaux des berges) ; `water` (hauts-fonds, grand fond, limpidité, reflets, rugosité, courant, gel, débris qui dérivent) ; `light` (soleil, ciel, ambiance, sol, brouillard, brume) ; `fx` (pétales, feuilles, vent, couleurs des feuilles, flocons).
- `SEASONS` : les quatre fiches dans l'ordre du temps (0 printemps … 3 hiver). `SNOW_COLORS`, `ICE_COLOR`, `PETAL_COLORS`, `SPECIES` (parts des sapins, des arbres à fleurs, de leurs bosquets) ne changent pas avec la saison.
- `SeasonState` = fiche vivante (couleurs en `THREE.Color`) + `index` (saison qui domine) + `iceNow` (gel du moment, nul sous 0,35 de neige) + raccourcis d'origine (`grass`, `foliage`, `foliage2`, `crop`, `tint`) qui **pointent** sur les objets de la fiche. `seasonOf(i)` donne l'état d'une saison franche.

### Palettes par instance (`addPalette`)
- Quatre teintes et leurs parts. Le shader de sommet tire une valeur par instance : mélange d'un hachage par arbre et d'un bruit doux à l'échelle de quelques cases (`cluster`), étirée pour garder à peu près les parts. Les bords entre deux teintes sont fondus : aucun arbre ne change d'un coup quand les parts bougent.
- La case 3 est celle des « retardataires » : bourgeons clairs au printemps, arbres restés verts à l'automne. Une place garde la même case toute l'année.
- La couleur du matériau est mise à blanc ; la teinte multiplie les couleurs de sommet (ombre du modèle) et d'instance (éclat, teinte du biome : `SHRUB_TINT`, `TUFT_TINT`).
- Branché par `VegView.applySeason` (`pals.*.set(...)`) : feuillus à fleurs, autres feuillus, saules, sapins, touffes, buissons. Fleurs et tas de feuilles prennent leur teinte à la construction (`pickPalette`).

### Le reste
- Sol (`TerrainView.update`) : plaques `terrain.patch` (bruit `patch`), taches `terrain.soil` (bruit `wobble`, sur le plat), litière `terrain.litter` sous les forêts, haut des berges `terrain.bank` entre le sable et l'herbe ; neige aux couleurs `SNOW_COLORS`.
- Neige au sol, en low-poly à facettes nettes (`terrainView.ts`) :
  - **Couverture** par sous-sommet (`cover`, 4e valeur de `surf`) : plaques, moins sous les arbres et sur les pentes.
  - **Bord** tracé au pixel dans le shader : la couverture des sommets sert de seuil, un bruit (`snN`) le découpe en plaques dentelées où le sol perce (`smoothstep(0.47, 0.52)`), avec l'ombre de la « marche » sur le sol et une lèvre claire en haut. Le sol sous la neige se retrouve en ôtant `SNOW_COLORS.base` du mélange des sommets (juste tant que la neige y est mince ; au-delà le bord est tout blanc).
  - **Facettes** : sous la neige, la normale tend vers celle de la facette (`FACE_MIX` 0,3 → `SNOW_FACE_MIX` 0,8).
  - **Nuances** : facette au soleil crème, à contre-jour bleutée (`SNOW_SUN`, direction de la lumière principale, tenue par `env.ts`) ; par grandes zones, un blanc un peu plus chaud ou plus froid. `addSnow` (toits, rochers, sapins) a la même nuance.
  - **Épaisseur**, affichage seul (le relief du jeu, `vis` et `hAt`, ne bouge pas) : `lift` = couverture × (`SNOW_DEPTH` 0,025 + `SNOW_DRIFT` 0,05 × bruit `drift` des bourrelets + `SNOW_BANK` 0,06 sur le rang de sous-sommets qui entoure un bâtiment). Nulle sur et au bord des bâtiments, des routes, des champs, des lacs, des torrents (`wetCell`, branché sur `Streams.covers` dans `main.ts`), à moins de 2 cases de l'eau, dans les ravins et sous 0,15 d'altitude.
  - **Volcan** : jamais de neige sur le cône, même l'hiver : il garde son brun (choix de l'auteur, une neige par facettes a
    été essayée puis retirée). La couverture de saison s'efface au pied (`cover × (1 - smoothstep(0.1, 0.4, part du cône))`),
    et pas de neiges éternelles, même au-dessus de `SNOW_LINE` (ni teinte, ni couverture).
  - Bruits de la neige projetés d'en haut (congères, traînées) : effacés sur les facettes raides (`snFlat`), où ils
    s'étiraient en longues stries.
  - Positions et normales du sol se refont donc aussi à chaque bande de reteinte (`update(…, colorsOnly)`), pas seulement les couleurs.
- Eau de mer et rivières (`TerrainView.seasonWater`, appelée par `animateWater`) : `uShallow`/`uDeep` pointent sur la fiche ; `uFlowT` cumule `dt × water.flow` (la vitesse change sans faire sauter les stries) ; débris qui dérivent (`uFloat`, `uFloatK`) ; glace (`uIce`) selon la profondeur, le courant et le froid de la carte de neige (`SNOW_U`, canal g).
- Carte de neige (`snow.ts` › `setSnowMap`, appelée par `main.ts` à chaque pas de saison et quand les biomes changent ; elle ne refait la carte que si une case a changé, et rend alors `true`) : texture `RG` d'une valeur par case, tirée de `SNOWY[biome]` (`snowMapData`). Canal r : neige que retient la case, floutée sur `SNOW_BLUR` = 2 cases (toits, rochers, sapins : `addSnow`). Canal g : froid qui laisse geler l'eau, le **minimum** sur `ICE_ERODE` = 4 cases alentour, flouté pareil (mer et rivières, lacs et torrents de `Streams`). Les shaders d'eau ajoutent un bruit au seuil (`smoothstep(0.35, 0.75, g + bruit)`) : une limite naturelle, pas des marches au pas de la grille. Test : `tests/glaceBiomes.test.ts`.
- Lacs et torrents (`Streams.update(dt, saison, …)`) : voir [eau-rivieres.md](eau-rivieres.md).
- Rochers : `addCover` (mousse ou feuilles sur le dessus, plus épaisse près de l'eau, uniforms `COVER`), posé après `addSnow` pour passer dessous.
- Lumière (`Environment.update`) : soleil `light.sun × sunK`, ciel teinté `light.sky × skyK`, ambiance (`hemi`) mêlée de `light.ambient`, sol `light.ground`, brouillard × `haze` ; flocons par temps clair (`fx.flurries`, 18 % des points de neige). Brume : `light.mist` (`atmosphere.ts`).
- Pétales et feuilles qui tombent (`life.ts`) : taux `fx.petals + fx.leaves`, dérive `fx.wind`, couleurs `PETAL_COLORS` ou `fx.leafColors`.
- Reconstruction (`VegView.applySeason`) : signature de 10 réglages (feuillage, neige, croissance, fleurs, hauteur de l'herbe, champignons, tas de feuilles, buissons fleuris, écart de feuillage, roseaux) ; dès que l'un bouge de plus de 0,03, toutes les tuiles repartent en file.

## Liens avec les autres systèmes
- [ciel-meteo.md](ciel-meteo.md) : temps de jeu, transition `mix()`, météo par saison.
- [vegetation-biomes.md](vegetation-biomes.md) : couches de végétation, biomes, facteurs de neige.
- [eau-rivieres.md](eau-rivieres.md) : courant (`flowTex`), lacs, torrents.

## Pièges et invariants
- `lerpInto` interpole sur place les objets de l'état : ne jamais remplacer une couleur de l'état par une autre (`s.grass = …`) : les uniforms et les raccourcis pointent dessus.
- Une palette a toujours 4 teintes et des parts qui font 1 (test).
- Un nombre qui pilote une animation (courant) se cumule côté processeur ; ne pas multiplier un temps absolu par un réglage de saison dans un shader (les stries sauteraient pendant la transition).
- Un réglage qui change la forme ou le nombre des décors doit entrer dans la signature de `applySeason`, sinon il ne s'applique qu'à la prochaine reconstruction.
- Une case seule interpolée entre deux voisines n'est pas un bord doux : avant le flou, la glace d'une rivière de canyon (fond peint en prairie, parois en désert) suivait les cases en escalier. Ne pas lire `SNOWY` case par case dans un shader : passer par `SNOW_U`.
- L'épaisseur de la neige enfonce ce qui est posé à `hAt` (0,075 au plus, 0,135 sur le rang autour des bâtiments) (arbres, cailloux, personnages) : voulu. Ce qui est posé à fleur de sol et doit rester visible (clôtures, pavés, voies) a besoin d'une exclusion dans `openW` ou d'un `yardW` non nul ; les clôtures de 0,12 au bord des bâtiments disparaissaient avec une congère contre les murs.
- La neige des sommets (`cover`) et leur teinte doivent rester à 0 sur le cône : sinon le shader retire la neige du mélange
  (`under`) sur un sol brun et laisse des bavures rouge-noir au bord, et la couverture interpolée sur des pentes raides
  dessine des stries. Les neiges éternelles y peignaient tout le cône en blanc, cratère compris, même l'été.
- Les shaders ajoutés se posent à la construction des matériaux, jamais à la volée (voir [chargement-performances.md](chargement-performances.md)) ; `addPalette` et `addCover` enchaînent l'`onBeforeCompile` précédent, `addWind` l'écrase : `addWind` d'abord.

## Pour modifier
- **Une teinte, une densité, une lumière** : la fiche de la saison dans `seasonConfig.ts` ; lancer `tests/saisons.test.ts`.
- **La part des cerisiers, des sapins, la taille des bosquets** : `SPECIES`.
- **Un nouveau réglage** : l'ajouter à `SeasonDef` et aux quatre fiches (TypeScript l'exige), le lire dans la vue ; s'il change la forme des décors, l'ajouter à la signature de `applySeason`.
- **Une nouvelle matière teintée par saison** : `addPalette(mat, cluster)` à la construction, puis `handle.set(s.…)` dans `applySeason`.
