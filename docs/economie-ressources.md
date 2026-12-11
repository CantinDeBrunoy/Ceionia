# Économie et ressources

> Fichiers : `src/sim/economy.ts` (coûts, `YIELD`, raffinage, carburant), `src/sim/ledger.ts` (livre de comptes affiché : production et consommation par bâtiment, goulot de l'âge suivant), `src/sim/expeditions.ts` (`yields`, `daily`, `mineStep` : versement au fil du temps), `src/sim/freight.ts` (`railBoost`), `src/sim/difficulty.ts` (barèmes), `src/sim/gear.ts` (prix de l'équipement), `src/build/catalog.ts` (taille, âge minimal, `reqKind`), `src/build/tools.ts` (paiement à la pose et à l'amélioration), `src/build/rampart.ts` (prix des murs), `src/sim/trade.ts` (or et comptoir des voisins), `src/world/world.ts` (stocks, sauvegarde), `src/ui/ui.ts` (`#res`, `RES_META`, `renderRes`, `renderTrade`).
> Tests : `tests/chiffresEconomie.test.ts`, `tests/vitesseEconomie.test.ts`, `tests/difficulty.test.ts`, `tests/briques.test.ts`, `tests/rail.test.ts`, `tests/or.test.ts`, `tests/comptoirLivraison.test.ts`.
> Voir aussi : [difficulte.md](difficulte.md), [ages.md](ages.md), [chemin-de-fer.md](chemin-de-fer.md), [equipement.md](equipement.md), [placement-construction.md](placement-construction.md), [besoins-population.md](besoins-population.md).

## En bref
Sept ressources en stock dans `World` : `wood`, `stone`, `ore`, `brick`, `crude`, `fuel`, et `gold` dans une partie qui a accepté l'archipel (type `Resource`). Le bois et la pierre servent à **bâtir** ; le minerai à **fabriquer l'équipement** et à **passer certains âges** ; les briques à bâtir quelques grands bâtiments industriels et à passer à l'époque moderne ; le brut devient du carburant à la raffinerie ; le carburant fait rouler les automobiles ; l'or, qui vient du comptoir des voisins et des routes de commerce des ports, sert à passer les âges. Rien ne se consomme « par habitant » : la nourriture et l'eau sont des besoins (voir [besoins-population.md](besoins-population.md)), pas des stocks.

## Règles du jeu

- **Patrouilles des postes** : une dépense de plus, hors bâtiments : chaque patrouille d'un poste de police ou d'une caserne coûte une, deux puis trois fois le prix du poste, avec des briques dès l'âge industriel (voir [incidents.md](incidents.md)).

### Production par jour (`YIELD`, `economy.ts`)
Tableaux par âge (0 à 5) et par bâtiment, en unités **par jour de jeu** (un jour = `time.dayLen` secondes de jeu, 100 par défaut).

| Bâtiment | Ressource | Par âge 0 … 5 |
|---|---|---|
| `lumber` (bûcheron) | bois | 12, 14, 16, 22, 28, 34 |
| `quarry` (carrière) | pierre | 6, 10, 14, 18, 24, 30 |
| `mine` | minerai | 0, 0, 6, 10, 16, 20 |
| `mine` | pierre | 0, 0, 4, 6, 8, 10 |
| `gather` (place, âge 2 : marché) | bois / pierre | 3 / 2 à l'âge 2 seulement (troc) |
| `oilwell` | brut | 0, 0, 0, 3, 4, 5 |
| `brickworks` | briques | 0, 0, 0, 8, 12, 16 |

- Un bâtiment compte avec son `b.age`.
- **Le bois avant l'Antiquité** (19 nov. 2026, testeurs v6 : en Normal, on attendait le bois sans rien faire, à +8 par jour, une hutte à 5 bois, et les lances des premières expéditions vidaient le stock) : bûcheron 8 → 12 à la Préhistoire et 12 → 14 à l'Antiquité, 60 bois au départ en Normal (50 avant), lance à 1 bois (2 avant). Mesuré par un joueur simulé (`tests/bilanBois.test.ts` : il comble les besoins, bâtit ce que demande l'Antiquité, envoie les deux expéditions obligatoires dès que la population le permet, 300 s de jeu chacune) : en Normal, l'Antiquité à 4,3 jours au lieu de 4,7, et 2 jours passés à attendre du bois au lieu de 3,8 (la pierre devient alors le frein, 1,4 jour) ; en Facile, 2,6 jours avant comme après. Avec des expéditions plus courtes (180 s), l'Antiquité ne vient pas plus tôt (2,8 jours en Normal) : ce sont elles qui tiennent le rythme, mais le village a 23 habitants au lieu de 15.
- **Gare de marchandises voisine** (`railBoost`, `freight.ts`) : la production des bâtiments de `FREIGHT_KINDS` (briqueterie, mine, carrière, bûcheron, puits de pétrole, raffinerie) est multipliée par `1 + FREIGHT_BONUS = 1,75` (`FREIGHT_BONUS = 0,75`, `RAIL_REACH = 8` cases ; ×2 avec le grand tracé). Voir [chemin-de-fer.md](chemin-de-fer.md).
- **Courant d'une centrale** (`powerBonus`, `sim/power.ts`) : un producteur de `FREIGHT_KINDS` raccordé par une ligne électrique produit `POWER_BONUS` = 25 % de plus. Le bonus s'ajoute à celui de la gare : `(railBoost + powerBonus) × perkYield`, donc ×2 avec gare et courant (×2,25 avec le grand tracé). Même calcul dans `Expeditions.yields`, `refining` et `flowOfBuilding`. Voir [centrale-electrique.md](centrale-electrique.md).
- **Savoir-faire des expéditions** (`perkYield`, `legacy.ts`, dans `Expeditions.yields` et `flowOfBuilding`) : mines ×1,3 avec le soufre du cratère (« Monter au cratère »), briqueteries ×1,3 avec les fourneaux au charbon (« Prospection de charbon »). Le bâton du fondateur repris au roi démon : bûcherons, carrières, mines et briqueteries ×1,2 (`staffYield`, `STAFF_YIELD`, cumulé aux autres ; voir [lore-enfers.md](lore-enfers.md)).
- **Aux grandes vitesses** (`ecoPace`, `ECO_PACE` de `economy.ts`, 25 nov. 2026, retour de l'auteur : « en plus de ×4, on a trop de ressources », son choix : « en ×4 les ressources en ×3 et en ×8 en ×4 ») : `mineStep` compte `ecoPace(vitesse)` jour par jour de jeu : 1 à ×1 et ×2, 0,75 à ×4, 0,5 à ×8. En temps réel, les ressources viennent donc 3 fois plus vite qu'à ×1 à ×4, 4 fois à ×8. Tout `mineStep` suit ce rythme (production, raffinerie, carburant brûlé, cours du comptoir, or du tribut et du port). Les gains des expéditions, eux, ne changent pas. Les fiches (« +22 bois / jour », solde, goulot) gardent le rendement à ×1 : à ×4, un jour de jeu donne les trois quarts de ce qui est affiché.
- **Raffinerie** : traite au plus `REFINE_CRUDE = 12` barils de brut par jour (× `railBoost`) et tire `FUEL_PER_CRUDE = 0,75` carburant par baril.
- **Voitures** : chaque usine automobile (`carworks`) brûle `CAR_FUEL = 2` carburant par jour. Sans carburant (et hors ressources illimitées), les automobiles restent au garage (`Expeditions.cars()`), ce qui coupe aussi les véhicules motorisés du village et des secours.

### Stocks de départ
- Nouvelle partie (`Game` constructeur, `main.ts`) : bois et pierre = `startWood` / `startStone` de la difficulté : 60 / 60 en Bac à sable et Facile, 60 / 40 en Normal. Minerai, briques, brut, carburant : 0.
- `START_WOOD = START_STONE = 100` (`economy.ts`) ne servent que de valeur par défaut du `World` brut et de relecture d'une ancienne sauvegarde sans champ `wood` / `stone`.

### Coûts de construction (`costOf`, `priceIn`)
`age` = âge du village, borné en dessous par `minAge` du bâtiment (`a = max(age, minAge)`).
- **Facile** (`price: null`) : seuls les bâtiments d'emprise `size >= 2` se paient, sauf la place du village (`gather`, gratuite) : bois `8 + 4a`, pierre `6 + 4a` (enclos et écuries : `2 + a`). Les petits bâtiments sont gratuits.
- **Normal** (barème `price` de `difficulty.ts`) : tout se paie. `s` = emprise (`size`), 1 pour la place du village, 0,34 pour un pan de rempart (`wall`), 0,25 pour une décoration (`isDecor`, lampadaire compris). Bois `max(1, round(s × (5 + 3a)))`, pierre `max(1, round(s × (3 + 3a)))` ; enclos et écuries : `round(s × (1 + a))` de pierre. Exemples : maison âge 0 = 5 bois et 3 pierre ; bâtiment 2 × 2 à l'âge 3 = 28 bois et 24 pierre.
- **Briques** (`BRICK_PRICE`) : `station` 10, `terminal` 30, `carworks` 20, `refinery` 30 ; en Normal ×1,5 arrondi (15, 45, 30, 45). La briqueterie elle-même n'en demande pas.
- **Offerts en Normal** : le premier `lumber` et la première `quarry` (`PRODUCERS`, `owned === 0`) sont gratuits, pour ne jamais rester sans moyen de bâtir. `priceIn` compte les exemplaires déjà bâtis. Ce qui est offert se voit (testeurs du 27 nov. 2026, le premier bûcheron semblait payant) : une pastille dorée « Offert » sur la vignette du menu Bâtir (`UI.giftOf`, `.giftMk`) et, sur la fiche, « Offert : la première pose du village » (ou « Offert : le village n'a plus de place » pour une place refaite). En Facile, la fiche d'un bâtiment gratuit le dit : « Gratuit : en Facile, les petits bâtiments ne coûtent rien » (la place : « … la place du village ne coûte rien »).
- **Pas de piège** : ce qui produit une matière ne la demande pas (`costOf`). Le bûcheron ne coûte jamais de bois, la carrière jamais de pierre (seulement l'autre matière, en Normal) ; la briqueterie ne demande pas de briques, la mine pas de minerai, le puits de pétrole ni brut ni carburant (aucun bâtiment ne se paie en carburant).
- **Illimité** (Bac à sable, ou réglage « Ressources » en Facile) : `priceIn` renvoie `null`, tout est gratuit, l'équipement aussi, les voitures ne brûlent rien, la fiche affiche ∞. En Normal, le réglage « Ressources » est sans effet (`unlimited: false`). La production continue d'être versée au stock même en illimité.
- **Amélioration** (`Tools.upgradeSelected`) : coûte le prix du **nouveau** bâtiment à l'âge du village ; l'ancien n'est pas remboursé. **Démolir rend** une part de son prix à son âge (`refund` de `economy.ts`, part `refund` de la table `DIFFICULTY`) : tout en Facile, la moitié en Normal (arrondie vers le bas, briques comprises), rien en bac à sable ni en ressources illimitées ; un premier producteur offert en Normal ne rend rien, ni la seule place du village. **Une pose regrettée est rendue en entier** : un bâtiment payé et posé il y a moins de `FRESH_S` = 15 secondes de jeu (`World.fresh`, rempli par `tryPlace`, vieilli par `ageFresh` dans `Sim.update`, arrêté par la pause ; un déplacement n'en est pas) rend tout son prix (« …, tout le prix (posé à l'instant) »). Non sauvegardé : au rechargement, la règle ordinaire. Testeurs du 27 nov. 2026 : une hutte posée au mauvais endroit, jeu en pause, ne rendait que la moitié. Avant le clic, l'outil Démolir dit sous le curseur ce que rendrait le bâtiment visé, ou au pinceau large tous les petits bâtiments du disque (« Démolir « Hutte » : rend 2 bois et 1 pierre », « ne rend rien (il était offert) » ; `Tools.bulldozeTargets`, `refundTotal` de `ledger.ts`, `UI.demolishHint`). Ce qui est rendu se dit aussi à la fin du geste (« Démolition : … rendus. », `ToolController.strokeBack`, un total pour tout un glissé du pinceau large) ; Ctrl+Z le reprend avec le reste.
- **Remparts** (`rampart.ts` › `rampartCost`) : prix d'un `wall` × nombre de pans neufs ; la pose s'arrête quand l'argent manque.
- **Équipement** (`gear.ts` › `gearCost`) : toujours du minerai (et du carburant pour certaines pièces) ; bois et pierre seulement en Normal (`gearPrice`). Détail dans [equipement.md](equipement.md).

### L'or et le comptoir des voisins (`trade.ts`)
- L'or n'existe que si l'**archipel est accepté** : `archipelagoOn(world)` (`world/expand.ts` : `world.isles` non nul, le monde agrandi à l'archipel). Sans archipel, ni stock affiché, ni condition d'âge.
- **Pas de mine d'or** : on n'en obtient qu'en vendant au peuple allié. Aucun `YIELD` n'en donne (`daily().gold` vaut toujours 0).
- **Le comptoir, bâtiment** (`tradepost`, voir [batiments-catalogue.md](batiments-catalogue.md)) : il se bâtit sur l'île de l'allié et **ouvre l'échange** : pas de comptoir, pas d'or (`tradeOpen`, `Sim.tradeOpen`). Un clic sur l'or de la barre des stocks (`#res`) ouvre la fiche « Les voisins » s'il existe ; sinon la fiche dit qu'il faut en bâtir un (ou d'abord choisir l'allié), avec « Voir l'île alliée » (la vue y va, `Game.goAlly`) et « Bâtir « Comptoir » ». Le conseil et la ligne « or » du panneau d'âge y mènent aussi ; sans comptoir, le conseil propose de le bâtir.
- **Anciennes parties** : une partie déjà agrandie à l'archipel avant le comptoir bâti (sauvegarde sans `trade.v`) garde l'échange sans comptoir (`trade.legacy`) tant qu'elle n'en a pas bâti ; le premier comptoir prend le relais (`Sim.update` efface le drapeau). La fiche y ajoute « Bâtissez un comptoir sur l'île de votre allié… ». C'est la solution la plus douce : rien ne lui est retiré, aucun tutoriel ne s'impose au milieu d'une partie, et l'or déjà gagné reste. Le chapitre du tutoriel ne se lance qu'au choix de l'allié (voir [tutoriel.md](tutoriel.md)).
- Cours de départ (l'auteur équilibrera) :

  | Ressource | Vendre : pour 1 or (`SELL`) | Acheter : 1 or donne (`BUY`) |
  |---|---|---|
  | bois | 10 | 6 |
  | pierre | 10 | 6 |
  | minerai | 3 | 2 |
  | briques | 4 | 2 |
  | carburant | 2 | 1 |

- **Saturation** : chaque or vendu d'une ressource baisse son cours de 1 % (`SAT_STEP`), jusqu'à −40 % (`SAT_MAX`) : il faut alors `SELL / (1 − saturation)` unités pour 1 or (10 bois, puis 10,1, … jusqu'à 16,7). Le cours remonte de 5 % par jour de jeu (`SAT_RECOVER`, `recover`, appelé par `Expeditions.mineStep`). L'achat ne touche pas les cours.
- On échange par lot de 1 ou de 10 or ; un lot de 10 se vend or après or, chacun saturant le suivant (`sellQuote`). Les briques n'apparaissent au comptoir qu'à l'âge industriel (ou si l'on en a), le carburant à l'époque moderne.
- Condition d'âge `reqGold`, en réserve : voir [ages.md](ages.md).
- **La livraison du comptoir** (idée de l'auteur, 27 nov. 2026, faite le 10 déc.) : sur la fiche du comptoir, le joueur choisit une ressource, et l'allié en livre chaque jour (`TradeState.passive`, `PASSIVE`, `passiveOf`, `passiveChoices` de `trade.ts` ; clic `UI.choosePassive`). Sur la carte du bâtiment choisi (`UI.passiveBlock`) : une rangée de boutons (icône, nom, « +N / jour »), le choisi doré, et une phrase qui dit ce qui arrive, ou de choisir. Dans la fiche « Les voisins » (`UI.passiveCell`), une colonne « Livraison » au bout de chaque ligne d'échange (« +N par jour »), la fiche passant de 360 à 420 px (`.tradePass`) : un bloc à part la faisait descendre sur la barre du bas en 1280 × 720. Le choix se change à tout moment et vaut pour le village : **un seul comptoir livre**, le premier bâti (`passivePost`), même avec deux. Rien de choisi (un comptoir neuf, une ancienne partie) : rien n'arrive. Quantités par jour selon l'âge du comptoir (il évolue avec le village), la moitié du producteur de la même époque, sans gare ni savoir-faire :

  | Ressource | Médiéval | Industriel | Moderne | Futuriste | Producteur comparé |
  |---|---|---|---|---|---|
  | bois | 8 | 11 | 14 | 17 | bûcheron 16, 22, 28, 34 |
  | pierre | 7 | 9 | 12 | 15 | carrière 14, 18, 24, 30 |
  | minerai | 3 | 5 | 8 | 10 | mine 6, 10, 16, 20 |
  | briques | – | 4 | 6 | 8 | briqueterie 8, 12, 16 |
  | carburant | – | – | 3 | 4 | raffinerie 9, 9 (un tiers) |

  Pas d'or : il ne vient que de l'échange. La livraison passe par `Expeditions.yields` (donc `mineStep`, au rythme `ecoPace`, et `daily`) et par `flowOfBuilding` (la pastille « +8 bois / jour » de la carte du comptoir, la ligne « Comptoir × 1 » de la fiche de la ressource). Le carburant livré entre au fil des heures, comme le bois (la boucle des matériaux de `mineStep` compte `fuel`, qui n'y vient que du comptoir). Tests : `tests/comptoirLivraison.test.ts`.

### Les routes de commerce des ports
Un port de l'archipel peut ouvrir une route vers une île : son cargo rapporte à chaque voyage de l'or (l'allié), du minerai, du carburant, du bois, des briques et de l'or (les rivaux), du bois et de la pierre (les petites îles), selon l'âge et la distance, au rythme `ecoPace`. Ce n'est pas un doublon du comptoir, qui livre chaque jour la ressource choisie. Barèmes et règles : [routes-maritimes.md](routes-maritimes.md).

### Usages du minerai et des briques
- Minerai : équipement des expéditions, condition d'âge (réserve `reqOre` : 12, 30, 50) ; la base avancée des Enfers puise aussi dans une bourse (`hellBase.ts`, `Purse`).
- Briques : bâtir (voir ci-dessus) et condition d'âge (`reqBrick` : 40, 80).
- Les conditions d'âge regardent la **réserve** : en dépenser fait reculer la barre (voir [ages.md](ages.md)).

### Les chiffres montrés au joueur (`ledger.ts`)
Demande de Karim (testeur v6, joueur de stratégie) : « un jeu de gestion qui ne me donne pas ses chiffres, je le joue à l'aveugle ». Les chiffres paraissent au survol et dans les fiches, rien de plus sur l'écran.
- **Fiche d'un bâtiment** (survol d'une vignette, bâtiment choisi) : une pastille dorée par ressource produite ou consommée par jour (« +8 bois / jour », en rose « −2 carburant / jour »), avant ses autres apports. `flowOf(sorte, âge, gare, illimité)` pour la vignette (sans gare), `flowOfBuilding` pour un bâtiment posé (gare de marchandises comprise). La raffinerie s'affiche à pleine capacité.
- **Fiche d'une ressource** (survol ou clic d'un stock de la barre du haut) : « Production par jour » ligne par sorte de bâtiment (nom de l'âge, × nombre, débit), puis « Consommation » (raffinerie pour le brut, usines automobiles pour le carburant), puis le **solde** (`ledgerOf`). Le solde est celui de `Expeditions.daily` (vérifié par le test).
- **Goulot** (`shortages(world, âge, conditions)`, calculé par `Sim` avec le conseil, champ `sim.shortages`) : les bâtiments qui manquent aux conditions de l'âge suivant, payés au prix du jour (le premier producteur offert compté gratuit), plus le minerai et les briques demandés en réserve. Une matière « manque » si la réserve ne suffit pas et qu'il faudrait au moins un jour pour la réunir (ou que rien n'en produit). Alors : son débit passe en orange avec un point dans la barre (`.res.short`), sa fiche le dit (« Le bois manque : il en faut encore 37 pour l'âge suivant, environ 5 jours à ce rythme. Un « Abri de bûcheron » de plus ne coûte que 3 pierre (+8 par jour). », `shortText`), et le conseil d'un bâtiment à bâtir ajoute la phrase courte (`Sim.computeMessage` › `build`). Rien en ressources illimitées ni au bac à sable ; pas de producteur conseillé tant qu'il est verrouillé (âge, expédition).

## Fonctionnement dans le code
- `Expeditions.yields()` : somme `YIELD[b.kind][r][b.age] × railBoost` sur tous les bâtiments (par jour).
- `Expeditions.daily()` : affichage de la production nette. Brut moins ce que raffinent les raffineries (`use = min(capacité, brut >= 1 ? capacité : production)`), carburant produit moins `burning()`.
- `Expeditions.mineStep(dt)` (appelée par `Expeditions.update` avec le temps de jeu) : `day = dt / dayLen × ecoPace(speed)` (`Expeditions.speed`, posé par `Game` à chaque image). Bois, pierre, minerai, briques : `stock += day × taux` en continu (petites parts, l'affichage arrondit). Brut : on cumule dans `prodT.crude` et on ne verse que des barils entiers. Carburant : `fuel = max(0, fuel − day × burn)`. Raffinerie : `refineT += day × capacité` ; à chaque unité et tant que `crude >= 1`, un baril part et `prodT.fuel += 0,75` ; seuls les entiers atteignent `world.fuel`.
- `canPay(w, cost)` / `pay(w, cost)` : comparent et retranchent bois, pierre, briques. `tools.ts` paie **après** la pose réussie (`place`, `upgradeSelected`) ; `rampart.ts` pan par pan.
- UI : `renderResources` (`#res`) affiche stock et taux du jour ; briques dès l'âge 3 (ou dès qu'on en a) ; brut et carburant dès l'âge 4 ou dès qu'il y en a (ou après l'expédition `oil`). `renderRes` donne la fiche d'une ressource (`RES_META`, livre `ledgerOf` : production, consommation, solde, goulot). Le conseil `Sim.computeMessage` / `build()` s'appuie sur `Sim.producing`.
- Sauvegarde : `World.toJSON` / `fromJSON` (`wood`, `stone`, `ore`, `crude`, `fuel`, `brick`, `gold`, `trade`) ; un champ absent vaut 0, sauf bois et pierre qui valent `START_*` (anciennes parties). `trade` (`TradeState`) : saturation de chaque ressource, relue par `readTradeState`.
- Comptoir : `renderTrade` (fiche, classe `#needInfo.trade` ; fermé : `renderTradeShut`) et `tradeClick` (`ui.ts`) appellent `sell` / `buy` de `trade.ts`, qui vérifient la réserve avant de rien prélever ; fermé, aucun bouton d'échange. En ressources illimitées, l'or s'affiche ∞ et les boutons restent ouverts.

## Liens avec les autres systèmes
- Rail : bonus de production, raffinerie et fret ([chemin-de-fer.md](chemin-de-fer.md)).
- Âges : minerai et briques en réserve, briqueterie et raffinerie exigées ([ages.md](ages.md)).
- Difficulté : barèmes, stocks de départ, `gearPrice`, `unlimited` ([difficulte.md](difficulte.md)).
- Véhicules : `Expeditions.cars()` pilote `traffic.motor` et `emergencies.motor` ([trafic.md](trafic.md), [incidents.md](incidents.md)).
- Conseil du village : explique d'où vient le bois, la pierre, les briques, le carburant ([besoins-population.md](besoins-population.md)).

## Pièges et invariants
- Les stocks sont des flottants ; l'UI affiche `floor`. `canPay` compare le flottant : « 99,9 de bois » ne paie pas 100.
- Le prix dépend de l'âge du village **et** de `minAge` : un bâtiment ne devient pas moins cher en reculant.
- Ne pas prélever avant d'avoir posé : `tools.ts` vérifie `canPay`, pose, puis `pay`. Une pose qui échoue ne doit rien coûter (cas de l'amélioration sans place).
- En Normal, les producteurs offerts se déduisent du nombre déjà posé : démolir le seul bûcheron rend le suivant gratuit.
- **La place du village offerte quand il n'y en a plus** (`GIFTS` = producteurs + `gather`, 27 nov. 2026). Le chasseur de bugs avait démoli son feu de camp en Normal sans 5 bois et 3 pierres pour le refaire : le village vide verrouille tout sauf la place (`startLock.ts`), rien ne rapportait de bois, la partie était perdue sans le dire. Choix : la refaire est gratuite (à tous les âges, et donc aussi la toute première pose), une seconde place se paie comme avant, la seule place démolie ne rend rien. Plutôt qu'une double confirmation (retirée du village, Ctrl+Z annule), on prévient : la bulle de l'outil Démolir dit « le village n'aura plus de place. La refaire sera gratuit. » (`lastPlace`, `UI.demolishHint`), et après la démolition, « Le village n'a plus de place : … se refait gratuitement. Ctrl+Z annule la démolition. » (`ToolController.placeGone`). La fiche de la place dit « Offert : le village n'a plus de place ». Tests : `feuDeCamp.test.ts`.
- `FREIGHT_BONUS = 0,75` (donc ×1,75) : le commentaire de `railBoost`, la fiche du carburant (`RES_META.fuel.more`, `ui.ts`, « 75 % de plus », texte écrit en dur) et le conseil du rail (calculé depuis la constante) disent la même chose. En changeant la constante, changer aussi la fiche (`tests/bugsManuel.test.ts` le vérifie).
- Le texte de `RES_META.ore.use` dit « sert à passer les âges et à fabriquer l'équipement » ; la mine produit aussi de la pierre (`YIELD.mine.stone`), dite seulement dans `RES_META.stone.more`.
- Le marché (`gather` âge 2) produit du bois et de la pierre : `Sim.producing` le compte comme producteur.

## Pour modifier
- **Changer un rendement** : `YIELD` dans `economy.ts` (les fiches suivent seules : `ledger.ts` lit `YIELD`) ; adapter `tests/briques.test.ts` si c'est la briqueterie ; vérifier `RES_META` (`ui.ts`) et les conseils.
- **Ajouter une ressource** : `Resource`, `World` (champ + sauvegarde), `RES_NAME`, `Expeditions.yields` / `mineStep` / `prodT`, `RES_PIC`, `RES_META` et `renderResources` dans `ui.ts`, traduction. (L'or n'a pas de `RES_META` : sa fiche est le comptoir.)
- **Changer un cours** : `SELL`, `BUY`, `SAT_*` dans `trade.ts` ; mettre à jour `tests/or.test.ts` et le tableau ci-dessus.
- **« Archipel accepté »** : `archipelagoOn` (`world/expand.ts`, vrai si la carte a ses îles) et `goldSince` (`trade.ts`, lit `world.exploredAt`). `trade.ts` n'importe pas `expand.ts` (qui importe `world.ts` : cycle).
- **Changer un prix** : barème `price` dans `difficulty.ts` (Normal) ou formule de Facile dans `costOf` ; `BRICK_PRICE` pour les briques ; mettre à jour `tests/difficulty.test.ts`.
- **Faire payer un bâtiment en briques** : l'ajouter à `BRICK_PRICE` ; `canPay`, `shortLabel` et la fiche suivent.
