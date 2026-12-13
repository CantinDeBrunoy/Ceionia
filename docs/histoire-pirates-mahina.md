# L'île des pirates et les Septi (la bible, partie mahina)

> Fichiers : déjà faits, `src/world/archipelago.ts` (l'île des pirates, `pirateIsle`, `isles.kind`), `src/world/expand.ts` (`isleKindFor`), `src/world/pirateLair.ts`, `src/render/pirateLair.ts`, `src/render/models/pirate.ts` (le repaire). À toucher : `src/world/concession.ts` et `zoneSite` (la concession chez les Septi, la tête de pont), `src/sim/diplomacy.ts`, `src/sim/saga.ts` (les étapes, inchangées dans leurs règles), `src/sim/campaign.ts`, `src/sim/rivalBattle.ts`, `src/sim/navalBattle.ts`, `src/sim/isleMissions.ts`, `src/sim/peoples.ts`, `src/sim/diploRoad.ts`, `src/ui/diploChoice.ts`, `src/ui/peoples.ts`, `src/world/rivalTown.ts`, `src/world/townCampaign.ts`, `src/render/townModels.ts`, `src/render/townRuins.ts`, `src/render/rivalTowns.ts`, `src/render/peopleSoldiers.ts`, `src/render/navalConflict.ts`, `src/render/models/ourShips.ts` (`pirateLook`), `src/voyageStage.ts`, `src/voyageCine.ts`
> Voir aussi : [civ-polynesiens.md](civ-polynesiens.md) (les Mahina), [diplomatie.md](diplomatie.md) et [iles.md](iles.md) (l'archipel d'aujourd'hui, dont on garde les règles), [grand-choix.md](grand-choix.md), [flotte.md](flotte.md), [trafic.md](trafic.md), [expeditions.md](expeditions.md), skill `nouvelle-civilisation`

**État** (12 déc. 2026) : quatrième version, **validée par l'auteur le 12 déc. 2026** (« 1 a, 2 oui, 3 oui », section 9) : les Septi ont leur île, nos modèles recolorés avec le soleil, la carte des vainqueurs tournée vers eux. Elle reprend la troisième (validée le 12 déc. : une seule île pirate, la guerre seule) et y remet **un peuple ami, les Septi**, après une correction de l'auteur : « remettre un peuple ami, les Septi, dans l'histoire de l'île pirate. Il leur faut une île à eux, ou un village sur l'île pirate (…) car on va les aider vu qu'ils se font piller et tout ». **Notre peuple reste les Mahina** : le renommage en Septi du 11 déc. était un malentendu, défait par le chef de chantier. Le code garde `polynesiens`.

**Ouverte le 12 déc. 2026**, avec les Mahina (`PIRATE_ISLE` vrai) : une partie mahina qui s'agrandit reçoit l'île des pirates. **Déjà fait** : la vague 1 (l'île des pirates et son générateur) et la vague 3 (le repaire de Coque-Noire, par âge, avec ruine et reconstruction). Section 9.

**La règle** : que du bonus, jamais de malus. Les pirates pillent dans le récit, jamais dans les stocks du joueur. Mêmes conditions d'âge, mêmes chiffres de bataille qu'aujourd'hui. **Les Enfers ne changent pas**, chez personne. Les Ceioniens gardent les Sablais et les Jadéens.

## 0. L'idée en une phrase

**Au bout d'« Explorer le monde », les Mahina découvrent deux îles : celle des Septi, un peuple de pêcheurs de perles que les pirates pillent sans relâche, et l'île des Écumeurs, une crique fermée de falaises où le capitaine Coque-Noire entasse ce qu'il leur vole. Les Mahina aident les Septi, qui deviennent leurs alliés, et ensemble ils vont chercher les pirates chez eux, jusqu'à la chute du repaire.**

Un ennemi, un ami, une seule voie : la guerre. L'histoire se lit de loin : une île qu'on protège, une île repaire qu'on voit depuis la mer, et le butin qu'on rend aux Septi.

## 1. Ce qui remplace quoi

La structure d'aujourd'hui revient presque entière : un allié, un rival, une concession, une tête de pont. Ce qui change, c'est que l'allié n'est pas choisi (on le rencontre) et qu'il n'y a pas de paix avec le rival.

| Aujourd'hui (Ceioniens) | Partie mahina |
|---|---|
| Deux îles rivales (Sablais, Jadéens) | **l'île des Septi** (amie, neuve, section 3) et **l'île des Écumeurs** (le repaire, déjà faite). Selon la question 1, les Septi ont leur île ou un village sur l'île pirate. Les petites îles et les îlots restent |
| Le survol de l'arrivée, puis la carte du choix de l'allié | le survol des deux îles, puis **une carte de rencontre** : « Les Septi · Les Écumeurs pillent leurs villages », un seul bouton, « Les aider ». Les Septi deviennent l'allié (`diplo.ally`) |
| « L'or des voisins » (un port, un comptoir chez l'allié) | le même : un port chez soi, un port et un comptoir chez les Septi |
| La paix ou la guerre | **une seule voie, la guerre** (décision 1). La carte du dénouement disparaît, les chapitres s'enchaînent seuls |
| Les trois chapitres | les mêmes conditions d'âge, les mêmes étapes de guerre, habillées (section 2) |
| La concession chez l'allié | **la concession chez les Septi**, mêmes bâtiments (caserne, chantier naval, hôpital alliés), mêmes effets |
| La tête de pont chez le rival | la même, sur la plage extérieure de l'île des Écumeurs, séparée de la crique par la falaise et la gorge (déjà faite) |
| La bataille des deux îles | **la bataille du repaire** : la gorge, les remparts de la baie, le port-forteresse, Coque-Noire. Les Septi y combattent à nos côtés |
| La paix des vainqueurs | même carte, deux réponses : « Faire de la crique un port des Septi » (reconstruire) ou « Rendre le butin aux Septi » (le tribut). Mêmes chiffres (question 3) |
| Les batailles navales | **les pêcheurs de la passe** (à la place du bras de mer : une carte à choix, ci-dessous), **le blocus de la crique**. Les pirogues de guerre des Septi s'y joignent, comme la flotte de l'allié aujourd'hui. **L'escorte des pirogues septi**, au Médiéval (décision 3) |
| Les visites sur les îles | deux chez les Septi, deux chez les Écumeurs (section 2) |
| Les villes de décor | **le village des Septi** (modèles mahina recolorés, section 3) et **le repaire** (fait) |
| Le conflit vivant (deux flottes) | les navires des Écumeurs filent vers les côtes des Septi, leurs pirogues fuient ou se défendent, nos patrouilles chassent les pillards |
| Le panneau « Peuples » | deux fiches : les Septi (Amicaux, puis Alliés) et les Écumeurs (Hostiles jusqu'à la chute, puis Neutres ou Méfiants) |
| Le monument de la concorde, l'ambassade | absents (ils naissent de la paix) |
| L'obélisque de la victoire | la cloche du repaire sur son portique de mâts, même effet (décision 4) |
| Le cosmodrome chez l'allié | chez les Septi, comme aujourd'hui |

## 2. Le récit

### L'arrivée
« Explorer le monde » : la carte s'agrandit, le film de la traversée des Mahina, puis le survol en direct (`VOY_ACT2`) :
1. **Les Septi** (7 s) : leur village vu de la mer, les pirogues aux voiles jaunes sur le lagon, puis une barque de pillards qui s'éloigne d'une plage avec des caisses. Bandeau : « Les Septi · Un peuple de pêcheurs de perles ».
2. **Le repaire** (7 s) : la caméra longe les falaises, passe l'entrée étroite et découvre la crique, la Grande Épave, les navires amarrés. Bandeau : « L'île des Écumeurs · Le repaire du capitaine Coque-Noire ».
3. **Les pillards** (6 s) : trois navires des Écumeurs sortent de la passe et filent vers l'île des Septi. Bandeau : « Ils pillent les Septi · Leurs filets, leurs pirogues, leurs perles ».
4. Le retour au village, sans bandeau.

Puis **la carte de rencontre** : le chef des Septi accueille les Mahina sur sa plage. Depuis des lunes, les Écumeurs volent leurs pirogues, leurs filets et leurs perles. Un seul bouton : « Les aider ». Bannière : « Une alliance ! · Les Septi sont nos amis ». Puis, comme aujourd'hui, le chapitre « L'or des voisins » du tutoriel.

### Les pillages (le fil du récit)
Dès l'arrivée, les Écumeurs pillent **les Septi**. **Du décor et des nouvelles, jamais une perte pour le joueur** (décision 2) :
- de temps en temps, un navire des Écumeurs s'approche de l'île des Septi, une chaloupe touche une plage loin de leur village, des pillards repartent avec des caisses et des filets. Une nouvelle : « Les Écumeurs ont pillé un village des Septi ». Rien ne quitte nos stocks ;
- la fiche des Écumeurs tient **le compte du butin** : ce qu'ils ont pris aux Septi (filets, pirogues, perles), qui monte avec les pillages. C'est ce butin qu'on leur rend à la fin ;
- nos patrouilles chassent les navires pillards, comme dans le conflit vivant d'aujourd'hui. Un pillard coulé donne un peu d'or.

### Les trois chapitres (mêmes étapes que la guerre d'aujourd'hui, mêmes chiffres)

| Âge | Titre | Étapes |
|---|---|---|
| Médiéval | « La plage des pillards » | les éclaireurs de nuit sur la plage extérieure, **les pêcheurs de la passe** (ci-dessous), le débarquement, **l'escorte des pirogues septi** (ci-dessous), tenir le camp |
| Industriel | « Le blocus de la crique » | le blocus de la crique, la prise du mouillage extérieur (le port), la tour à canons de l'éperon (la tour du rempart), le fort dans la tête de pont |
| Moderne | « La chute du repaire » | la ville de garnison, puis la bataille du repaire : forcer la gorge, les remparts de la baie, le port-forteresse où Coque-Noire se bat (le chef de la bataille), son cri (une corne de brume), sa garde qui se rend |

**Les pêcheurs de la passe** (retour n° 3 de l'auteur, 12 déc. 2026, variante C, `src/sim/conch.ts`) : à la place de la bataille navale du bras de mer, les Écumeurs fondent sur les pêcheurs septi dans la passe. Le clic sur l'étape (`strait`, même id, les sauvegardes n'y voient rien) ouvre la carte « La conque sonne », sans bataille en temps réel :
- **Envoyer notre flotte** : il faut `MIN_FLEET` navires de guerre à flot. 90 % de réussite, les Septi offrent `CONCH_GOLD` = 40 or ;
- **Armer les pirogues des Septi** : sans navire. 55 % de réussite, réussi : `CONCH_ALLIES` = 2 points d'alliés (`addBoon`, borné par `BOON_MAX`) ;
- **Faire fuir les pêcheurs vers la côte** : toujours sûr, rien de plus.

Un bandeau raconte le dénouement. Réussi, l'étape est faite (`seaWon`) et la carte du débarquement s'ouvre. Raté, on retente après `SEA_RETRY_DAYS` (`seaLost`), la feuille de route dit « les Septi se refont ». L'étape ne demande plus de navires sur cette carte (`diploRoad`). Hors de l'île des pirates, la bataille du bras de mer ne change pas.

**L'escorte des pirogues septi** (décision 3) : l'escorte du convoi d'aujourd'hui (`convoy`, [flotte.md](flotte.md)), passée dans la guerre. Au Médiéval, après le débarquement et avant de tenir le camp, trois pirogues des Septi chargées de vivres et de bois partent de leur île pour le camp de la plage extérieure. Les navires des Écumeurs sortent de la passe pour les prendre. **Mêmes chiffres** que l'escorte d'aujourd'hui (`MERCHANTS` = 3, `CONVOY_T` = 96 s, `PIRATES`, `PIRATE_K`, les deux cartes, `PAY_GOLD`). Une pirogue arrivée rapporte `MERCHANT_GAIN` = 8 or, la dernière ne coule jamais. **Une pirogue coulée ne coûte rien** (décision de l'auteur, 12 déc. 2026 : `MERCHANT_LOSS` ne vaut pas ici). L'escorte des Européens ne change pas. Bandeau : « Les pirogues des Septi · Les Écumeurs sortent de la passe ».

La victoire : « Le repaire est tombé · Le butin revient aux Septi ». La flotte des Septi salue, le butin revient en gerbe dorée (les mêmes gains qu'aujourd'hui), puis la carte des vainqueurs.

Arrivée tardive, bac à sable, sorties ennemies, corps de 25, 30, 35, nouvel essai après `RETRY_DAYS`, bataille toujours gagnable sans ordres : comme aujourd'hui.

### Les visites sur les îles (Médiéval, facultatives, mêmes effets, `BOON_MAX` inchangés)

| Visite (id) | Aujourd'hui | Partie mahina |
|---|---|---|
| `isleFair` | la foire de nos alliés | **la fête des Septi** : la fête des perles sur leur plage (troquer des étoffes, parier à la course des pirogues) |
| `isleSmiths` | chez leurs maîtres artisans | **chez leurs maîtres plongeurs** (le savoir-faire garde son effet sur l'équipement) |
| `isleSpy` | espionner leur port | espionner la crique depuis les falaises |
| `isleSeeds` | le secret de leurs jardins (acheter ou voler) | la carte des récifs des Écumeurs (la racheter à un pillard ou la voler), même dilemme, même effet |

## 3. Les Septi

### Qui ils sont
Un peuple de **pêcheurs de perles et de passeurs de récifs**, voisins des Mahina par la mer, de la même grande famille de navigateurs, mais pas les mêmes. Paisibles, joueurs, rieurs, ils vivent du lagon : les perles, les nasses, les parcs à poissons de pierre. Ils n'ont pas d'armée, seulement des pirogues de guerre et des guerriers de village : c'est pourquoi les Écumeurs les pillent, et pourquoi ils ont besoin des Mahina. Au combat, ils sont nos alliés, comme les Sablais ou les Jadéens quand on les choisit.

Leur nom : **les Septi** (EN « the Septi », invariable), leur île **l'île des Septi** (EN « the Septi Isle »). **Les Septi, c'est le soleil** (l'auteur, 12 déc. 2026), comme les Mahina sont la lune.

### Leur allure : les modèles mahina, recolorés
Comme les Marama de la deuxième version (a3978c11) : **aucun modèle neuf**. Leur village prend les modèles mahina de l'âge, posés sur le plan des villes (`townPlan`, le même squelette que les Sablais et les Jadéens), et une table de recoloration à eux (comme `civTint`). Ils se distinguent des Mahina par **leurs couleurs** et **leur blason**.

| Lot du plan | Chez les Septi |
|---|---|
| le temple, au centre | le marae de l'âge |
| le palais, sur le point haut | la résidence du chef (les trois gradins de basalte, les deux poteaux gardiens) |
| le marché | la place des danses, puis le marché couvert, puis le marché du lagon |
| le port | le port des pirogues de l'âge, avec des parcs à poissons de pierre |
| les remparts, les tours, les portes | la palissade du pā et ses plates-formes, puis les murs de la base mahina |
| les maisons | les maisons mahina de l'âge (douze variantes) |
| les champs | les tarodières |
| les repères des âges récents | les bâtiments mahina du même rôle (usine, gare, tour, arcologie-récif) |

Les lots de la campagne chez l'allié (poste de garde, ponton, pont, faubourg, quartier moderne, avenue, mât aux trois drapeaux) au style mahina, la concession aussi.

### Leurs couleurs
Les Mahina portent le noir et le brun de tapa, la crème, la nacre et le bleu de nuit. Les Septi prennent **l'ocre rouge et le jaune curcuma**, avec le blanc de corail :
- les voiles des pirogues : **jaune curcuma**, une bande ocre ;
- les ligatures et les frises de tapa : **ocre rouge** au lieu du noir ;
- le bleu de nuit des Mahina devient un **vert d'algue** sombre ;
- pas de turquoise (les Sablais) ni de rouge laqué (les Jadéens).

### Leur blason
L'emblème **« Soleil des îles »** (`ra` : un disque et seize rayons en dents de tapa, déjà dessiné par le chef de chantier dans `13ee2987`), en jaune curcuma sur ocre rouge, porté en voile de pirogue ([blason.md](blason.md), formes du Pacifique). C'est leur blason, fixe, dans les cartes, la fiche et les navires. Les Mahina gardent la lune et composent leur blason eux-mêmes, comme les Européens (décision de l'auteur, 12 déc. 2026).

### Au combat et en mer
- **Les guerriers septi** : les troupes mahina de l'âge (frondeurs, guerriers, puis les formes communes), à leurs couleurs.
- **Leurs navires** : les navires de guerre mahina (`civWarship` : pirogue double de guerre, vapeur à balancier, catamaran à moteur), voiles jaunes et coques à leurs couleurs. Ils se joignent aux batailles navales comme la flotte de l'allié aujourd'hui (le chantier naval de la concession ajoute son navire).
- Les garde-fous de la bible des Mahina valent pour eux (pas de costume ni de tatouage recopié d'un peuple réel).

## 4. Où vivent les Septi (question 1)

### a. Une île à eux (ma recommandation)
**Une île neuve**, générée pour eux, à la place de la seconde île d'aujourd'hui, sans reprendre l'île des Sables ni l'île de Jade : une île **basse et verte**, un grand lagon fermé d'un récif, des motu (îlots de sable) sur le récif, une colline au centre. Environ **0,7 fois une île rivale** (la place de deux îles rivales porte alors l'île des pirates, 1,3 fois, et celle des Septi). Leur village est près du lagon, la concession sur la côte tournée vers notre île.

Ce que ça coûte et change :
- **Vague 1 (l'île des pirates)** : l'île ne prend plus la place des deux îles, mais celle de la première (le nord ou le sud selon la graine). Son générateur reste (`pirateIsle`, `placeCove`, `pirateHeight`), seuls son centre et son rayon bougent. Les tests (`tests/ilePirates.test.ts`) passent de « une île » à « deux îles », le reste se garde. Environ une demi-journée.
- **Vague 3 (le repaire)** : rien. Son plan se tire de la crique, où qu'elle soit. Les tests restent, la planche se refait.
- **Le neuf** : le générateur de l'île des Septi (lagon, récif, motu), la recoloration des modèles mahina. Leur zone (la concession) vient du générateur d'aujourd'hui (`zoneSite`, la limite en ria).
- **Le code des deux îles revient presque tel quel** : un allié (`asie`, les Septi), un rival (`orient`, les Écumeurs), chacun son île, sa zone, sa ville. La concession, la flotte alliée, les soldats alliés, le cosmodrome chez l'allié, les fiches et le conflit vivant marchent déjà ainsi. La vague du récit n'a plus qu'à habiller et à fermer la voie de la paix.

### b. Un village sur l'île pirate
Un village septi sur la côte opposée au repaire, sous sa coupe. L'île des pirates garde la place des deux îles.

Ce que ça coûte et change :
- **Vagues 1 et 3** : l'île et le repaire restent, mais l'île doit faire de la place : un replat pour le village de l'autre côté du plateau, une seconde zone (la concession) à côté. Sur une île déjà occupée par la crique, la gorge et la tête de pont, la place manque. L'île grandirait encore, ou tout serait serré.
- **Le code des deux îles ne marche plus tel quel** : il suppose un peuple par île (`People` par île, `zoneOf`, `townPlans`, les cartes des batailles, le conflit vivant entre deux îles, `allyView`). Deux peuples sur une île, c'est reprendre tous ces endroits, avec le risque de casser l'archipel des Ceioniens. La vague du récit grossit d'au moins deux ou trois jours.
- **Le récit** y gagne une image forte (le village sous la coupe du repaire, libéré à la fin), mais il perd la mer entre l'ami et l'ennemi, où se jouent les pillages et l'escorte des pirogues.

**Ma recommandation : a.** Elle coûte une demi-journée sur ce qui est fait et remet en marche presque tout le code de l'allié d'aujourd'hui. La b demande de refaire ce code pour un seul cas.

## 5. L'île des Écumeurs (faite, vagues 1 et 3)

**Une île neuve**, générée pour eux, d'environ **1,3 fois une île rivale** (décision 5), puis amincie le 12 déc. 2026 à environ 0,78 fois (40 % de terre en moins tout autour de la crique, retour de l'auteur, voir `docs/iles.md`). L'ambiance vient d'une capture montrée par l'auteur, redessinée dans le style low-poly du jeu, sans rien recopier.

### Sa forme (le générateur, vague 1)
- Une île **haute et ronde**, un plateau boisé bordé de falaises.
- **La crique** : une baie profonde au cœur de l'île, d'eau navigable, fermée par une couronne de falaises.
- **La passe** : une seule entrée, étroite, tournée vers notre île. Deux **éperons rocheux** la gardent.
- **La plage extérieure** : un replat au pied des falaises, côté mer, pour la tête de pont. La falaise la sépare de la crique, avec un seul passage, **la gorge**.
- Le fond de la crique a un replat pour le port-forteresse.
- Détails dans [iles.md](iles.md), « L'île des pirates ».

### Ce qu'on y voit (le repaire, vague 3)
- **Le port-forteresse** au fond de la crique : le quai de pierre, les pontons, les navires amarrés et à l'ancre, les grues, les cabanes et les tas de butin, la porte de la gorge. Le palais du capitaine est **la Grande Épave**, une grande coque noire échouée et bâtie en dur.
- **Les maisons sur pilotis** et **les passerelles** au pied des falaises, **les cabanes en nid** au bord du plateau.
- **Les remparts de la baie** et leurs bastions, **la tour à canons** et **le phare** sur les éperons.
- **Le vieux fort** écroulé, couvert de lierre, sur les hauteurs.
- Le drapeau de l'Arête et du Grappin partout, des lanternes, du linge, des écumeurs.
- **Par âge** : bois, pierre sèche et toile (Médiéval), tôle rouillée et vapeur (Industriel), béton et conteneurs (Moderne), ferraille et néon vert pâle, coupole de verre sur l'épave (Futuriste). Vaincu, il passe par la ruine puis la reconstruction.
- Détails dans [iles.md](iles.md), « Le repaire ».

Avec la guerre (faits le 12 déc. 2026) : les lots de la campagne à la manière du repaire (barricades, batteries du quai, projecteurs), le repaire repris (« Faire de la crique un port des Septi » : leurs bannières, leurs pirogues, un marché), la cloche. Le port des Septi vient dès la reconstruction de la crique, échafaudages compris (`lairRoles`, retour n° 17 de l'auteur). Il a son propre décor depuis le 12 déc. 2026 (variante B, `pirate.ts`, rôle `port`, `tests/portSepti.test.ts`) :
- la Grande Épave porte la halle de leur marché (`hall`) : un grand toit de palmes, deux étals, des guirlandes de tapa, des marchandes. Coque-Noire n'y est plus ;
- les cabanes deviennent des fare (`septiFare`, la maison du village septi posée sur le socle) ;
- au bout des pontons, deux pêcheurs à la ligne, un séchoir où pend un filet, parfois une pirogue à balancier (`fishers`) ;
- le butin devient des paniers de poisson, des noix de coco et des perles (`goods`), et les gens du port sont des Septi (`reaver`) ;
- les pavillons noirs deviennent les bannières du soleil.

La crique entière pèse au pire 20 000 triangles de plus, sans perte d'images par seconde mesurée. Les falaises sont en roche grise sombre depuis le 12 déc. 2026 (`PIRATE_CLIFF` dans le rendu du terrain, limité à l'île pirate).

## 6. Les Écumeurs

Des pirates **humains**, et leur chef s'appelle **le capitaine Coque-Noire** (décisions du 11 déc. 2026).

### Qui ils sont
Un équipage **humain, inventé, mêlé**, venu de tous les rivages, **cartoon** : grosses bottes à revers, têtes rondes, nez forts, barbes en broussaille, gestes larges. Leurs habits sont **faits de voiles rapiécées gris-vert et de cordages goudronnés**, leur armure de **butin dépareillé** (une casserole en casque, un seau, un bout de coque en bouclier). Un peu ridicules, jamais effrayants pour de vrai.

Leur nom : **les Écumeurs** (EN « the Reavers »). Leur chef : **le capitaine Coque-Noire** (EN « Captain Blackhull »). Leur repaire : **le Repaire de Coque-Noire** (EN « Blackhull's Den »).

**Coque-Noire** : le plus grand de tous. Long manteau taillé dans des voiles noires goudronnées, bicorne usé à plume grise, barbe noire tressée de cordelettes et de petites lanternes, **un petit canon sanglé sur l'épaule**, un grand sabre. Le même à tous les âges.

### Les garde-fous
- **La colonisation** : pas de galion à croix, pas d'uniforme ni de tricorne de marine, pas de conquistador, pas de pavillon d'un pays réel, pas de chaînes, pas de mission. Les Écumeurs ne s'installent pas chez les Septi : ils pillent et repartent.
- **Pas d'enlèvement** : ils volent des choses, jamais des gens.
- **Pas de costume réel** : ni turban, ni kimono, ni coiffe de plumes, ni sombrero, ni pareu, ni tapa. Tout vient de la mer : toile, cordage, filet, goudron, métal.
- **Les animaux respectés des Polynésiens** : aucun requin, tortue, raie, baleine, anguille ou pieuvre chez les méchants. Pas de harpon.
- **Les clichés lourds** : pas de rhum, pas de crâne, pas de planche, pas de perroquet, pas de jambe de bois ni de crochet.
- **Le macabre** : pas d'os, pas de cages pendues.
- **Pas de tatouage** chez les Écumeurs.

### Le drapeau
Noir délavé, rapiécé, **une arête de poisson blanche croisée avec un grappin** (« l'Arête et le Grappin »). Pas de crâne. Leur blason dans les cartes et la fiche, le pavillon de leurs navires et du repaire (déjà dessiné, `lairFlag`). Le blason pirate de l'escorte d'aujourd'hui (`pirateCrest`) devient celui-là dans une partie mahina.

### Les soldats (une tenue par âge, mêmes statistiques)
L'ennemi prend la forme de notre troupe du même âge (`foeOf`) : seuls le dessin et le nom changent.

| Âge | Au corps à corps | Au tir |
|---|---|---|
| Médiéval | sabreur : gilet de toile goudronnée, sabre courbe, une poêle en bouclier | lanceur de grappins : chapeau mou, rouleau de corde |
| Industriel | cogneur : maillot rayé gris, une clé de chaudière | tireur au tromblon : manteau de toile cirée |
| Moderne | docker en ciré gris-vert, casque de chantier, gaffe | lanceur d'amarres : fusil lance-amarre, lunettes de plongée |
| Futuriste | exo-armure de ferraille rivetée, néon vert pâle | canon à rivets sur l'épaule, masque de soudeur |

### Leurs navires
Des **épaves rafistolées** : brigantin rapiécé, vapeur de tôle à roues, vedettes rouillées, hydroglisseurs de ferraille (ceux du repaire sont déjà dessinés, `models/pirate.ts`). La caravelle et le boutre aux voiles noires d'aujourd'hui (`pirateLook`) deviennent le brigantin rapiécé dans une partie mahina. Le vapeur et la vedette, trop nus aux essais de l'auteur (retours n° 9 et 9b, 12 déc. 2026), sont refaits en détail : le vapeur (`steamer`) avec ses roues à aubes sous des tambours peints d'une tête de mort, son rouf de tôles dépareillées, sa passerelle vitrée, sa cheminée cerclée de rouille (deux sur le cuirassé), sa misaine à voile noire rapiécée, ses sabords à canons, son canot, son charbon ; la vedette (`smuggler`) en bateau de contrebandiers, coque rouillée bandée de noir et de rouge, tête de mort à l'étrave, mitrailleuse sous bouclier, mât radar, conteneurs sanglés, fûts, mât de charge et canot pneumatique. Les pièces des flancs suivent la courbe de la coque (`beam`, `strake`, `deckRail`). Environ 3 900 et 2 500 triangles dans le repaire (budget du navire : 4 000). Planche : `verifs-mahina/planche-navires-pirates.png`.

## 7. Les textes et la musique

Tous par `tr()` ou `localize`, l'anglais dans `src/i18n/en/` ([traduction.md](traduction.md)), **pas de « ; »**. Les textes de l'archipel ont une version « île des pirates », choisie d'après la carte de la partie (section 8), pas d'après le peuple joué.

| Aujourd'hui | Partie mahina (FR) | EN |
|---|---|---|
| l'île de Jade, les Jadéens (l'allié possible) | l'île des Septi, les Septi | the Septi Isle, the Septi |
| l'île des Sables, les Sablais (le rival possible) | l'île des Écumeurs, les Écumeurs | the Reavers' Isle, the Reavers |
| la ville rivale, le palais | le repaire, la Grande Épave | the den, the Great Hulk |
| le chef rival | le capitaine Coque-Noire | Captain Blackhull |
| la bataille des deux îles | la bataille du repaire | the battle of the den |
| le bras de mer | la passe | the pass |
| le port de l'île (bataille) | le mouillage extérieur | the outer anchorage |
| la tour du rempart | la tour à canons de l'éperon | the spur gun tower |
| reconstruire leur ville, le tribut | faire de la crique un port des Septi, rendre le butin aux Septi | make the cove a Septi port, return the plunder to the Septi |

La musique : rien d'obligatoire. Pour un air pirate dans les batailles contre les Écumeurs, la sélection reste (Kevin MacLeod, CC BY 4.0, rien de téléchargé) : [Netherworld Shanty](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Netherworld%20Shanty.mp3), [Celtic Impulse](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Celtic%20Impulse.mp3), [Mischief Maker](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mischief%20Maker.mp3).

## 8. La sauvegarde

- **La sorte d'archipel** (`isles.kind = 'pirates'`, déjà faite) est posée une fois pour toutes par `expandWorld`, dans une partie mahina, l'interrupteur ouvert. C'est elle, pas le peuple, qui dit quelle carte et quels textes on voit. **Aucune partie n'a ce champ aujourd'hui** (l'interrupteur est fermé) : son sens peut changer (deux îles au lieu d'une) sans conversion.
- Absent (toutes les parties d'aujourd'hui, et les parties mahina déjà dans l'archipel) : les deux îles rivales, la partie se recharge à l'identique.
- Les places gardent leur sens de code : `orient` est l'île des Écumeurs, `asie` celle des Septi. `diplo.ally` vaut `asie` dès la rencontre, `path` vaut toujours la guerre. `camp`, `battle`, `retry`, `victors`, `wonAt` se relisent sans conversion. Les champs de la paix gardent leur valeur par défaut.
- Le compte du butin se déduit des jours écoulés depuis l'arrivée (pas de champ).
- Tests : une partie mahina pirate au milieu de la campagne se recharge à l'identique. Une partie mahina sans le champ garde ses deux îles d'aujourd'hui. Une carte pirate a une crique navigable reliée à la mer par la passe, une plage extérieure, la gorge, et (option a) l'île des Septi avec sa concession.

## 9. Les vagues et les questions

Tout derrière l'interrupteur (`PIRATE_ISLE`, faux) jusqu'à la dernière vague, puis ouvert le 12 déc. 2026. Chaque vague se fusionne seule, finit avec `npx tsc --noEmit` et `npx vitest run` verts, sa planche montrée à l'auteur, une seconde passe de détails.

1. **L'île des pirates** : **faite le 12 déc. 2026** (`tests/ilePirates.test.ts`). Avec l'option a, une retouche : l'île passe à la place d'une seule île rivale.
2. **L'île des Septi** (option a) : **faite le 12 déc. 2026** (`tests/ileSepti.test.ts`, `tests/villeSepti.test.ts`, détail dans [iles.md](iles.md)). Son générateur (lagon, récif, passes, motu), sa zone, son village (petits lots dessinés pour eux, monuments mahina recolorés), leurs couleurs, le soleil sur les bannières, les portes et les voiles du port. Les lots de la campagne sont à leur allure depuis le 12 déc. 2026 (`render/models/septiWar.ts`, `tests/septiCampagne.test.ts`).
3. **Le repaire** : **fait le 12 déc. 2026** (`tests/repairePirates.test.ts`), à revoir en planche après la retouche de la vague 1.
4. **Le récit et les règles** : **en grande partie fait le 12 déc. 2026** (`sim/tale.ts`, `tests/recitPirates.test.ts`, détail dans [diplomatie.md](diplomatie.md), « L'île des pirates ») : les noms, les deux blasons, la carte de rencontre et « Les aider », la voie unique, les trois chapitres et leurs étapes, l'escorte des pirogues septi sans perte d'or, les pillages en nouvelles et en incursions, le compte du butin, les deux fiches, la carte des vainqueurs et ses bannières, en français et en anglais. Les restes faits le 12 déc. 2026 (`tests/restesPirates.test.ts`, `tests/equilibrePirates.test.ts`) : les textes des visites, la cloche du repaire, les lots de la campagne au repaire et le port des Septi, l'or d'un pillard coulé, les textes du conflit qui restaient, les batailles navales et le fil de la guerre rejoués sur la carte pirate. Les batailles à terre faites le 12 déc. 2026 : le repaire tient lieu de ville (`world/lairTown.ts`, `tests/bataillesRepaire.test.ts`). Le survol garde ses bandeaux d'aujourd'hui (vague 6). La carte de rencontre, la voie unique, les étapes et leurs textes, l'escorte des pirogues septi, les pillages en décor et en nouvelles, le compte du butin, les deux fiches, les visites, la carte des vainqueurs, la cloche, les lots de la campagne au repaire, en français et en anglais. Critère de fin : les tests d'équilibre (`batailleArchipel`, `campagneIle`, `batailleNavale`, `saga`) verts avec la carte pirate, aucun texte ne parle de Sablais ou de Jadéens.
5. **L'équipage et les navires** : **en grande partie fait le 12 déc. 2026** (`tests/equipagePirates.test.ts`). Les soldats : `render/reaverSoldiers.ts`, quatre rôles de troupe (`reaver`, `reaverArcher`, `septi`, `septiArcher`), une tenue par époque, que `peopleRole` donne sur la carte pirate (pillages, débarquements, batailles). Les Écumeurs : matelot à bandeau et sabre d'abordage, flibustier en casaque goudronnée et tricorne, canonnier au long manteau, pillard en treillis et tôle, ferrailleur au casque à fente vert pâle. Les Septi : guerrier au pagne de tapa, à la lance et au bouclier du soleil, puis fusilier en gilet ocre, soldat en treillis ocre clair, garde en armure de nacre au soleil lumineux. Ils prennent les teints des Mahina. Coque-Noire (`blackhull`, `models/pirate.ts`) : manteau noir à revers rouges, tricorne et plume rouge (néon au Futuriste), barbe, crochet, sabre, l'Arête brodée dans le dos, sur la galerie de la Grande Épave. Les navires (`models/pirateShips.ts`, branché dans `warshipModel`) : ceux du repaire réduits à une case pour les Écumeurs, la pirogue double de guerre pour les Septi au Médiéval, puis les navires des Jadéens à leurs couleurs. **Les navires agrandis (retour de l'auteur, 12 déc. 2026)** : les navires des Écumeurs sont 1,5 fois plus grands, au repaire (lot de 1,95 × 6, `SHIP_LAIR_K`, modèle dessiné à 1,3 × 4 puis agrandi par `lairScale`) comme en mer (`REAVER_SEA`, ×1,5 dans `navalConflict`), et leurs marins gardent leur taille (`ck`, l'échelle de `reaver`). Le brigantin du Médiéval (`brig`) : bordé à virures, préceinte, sabords et canons, château de poupe aux fenêtres allumées, fanal, gouvernail, beaupré, voiles noires rapiécées et trouées, haubans et enfléchures, hune et vigie, pavillon, pont encombré, équipage. La tête de mort en figure de proue, et sur **le vaisseau amiral de Coque-Noire** (`flagship`, 1,4 × 4 agrandi de `FLAG_K` = 1,75) la sirène dorée, trois mâts, un château à deux étages doré, trois fanaux et Coque-Noire sur la dunette. Il mouille en travers devant la Grande Épave, avant les pontons. **Les navires bougent** (12 déc. 2026) : sur un navire, le pavillon flotte autour de sa hampe, les marins tanguent, et un marin du pont fait les cent pas (un arc autour d'un pivot pris sur son côté). Ces pièces sont mises à part par `shipAnim` (`models/pirate.ts`) et animées par le shader des foules (`crowdMat`, temps `CROWD`), sans rien coûter au processeur : au repaire, un second lot (`PirateLair.crowd`, `lairAnimGeo`) ; en mer, `WarshipModel.crowd`, un maillage de plus par navire. Les pavillons à terre restent fixes. Sans la place, un navire de ponton ou à l'ancre ne se pose pas (`afloat`). En mer, il mène chaque bataille : le premier navire des Écumeurs (`warshipModel(…, flag)`, `FLAG_SEA`). Au Médiéval : 2 600 triangles le navire, 4 200 le vaisseau amiral. L'escorte : les pirogues septi (`septiPirogue`, une case, le soleil ocre sur la voile curcuma) à la place des navires marchands, les navires des Écumeurs en face. Images par seconde pendant l'escorte : 59 en moyenne, 0,3 % sous 50 et sous 30, pire 1 % à 59,5. La bataille du repaire se joue depuis le 12 déc. 2026 (le repaire comme ville). Le détail d'origine : les tenues des Écumeurs par âge, Coque-Noire, leurs navires, les guerriers et les pirogues septi à leurs couleurs, le conflit vivant. Critère de fin : planche des soldats avec deux soldats mahina pour l'échelle, la bataille du repaire en jeu, images par seconde égales à celles de la bataille des deux îles.
6. **L'arrivée et l'ouverture** : **le survol fait le 12 déc. 2026** (`tests/survolPirates.test.ts`). Sur la carte pirate, `voyAct()` (`voyageCine.ts`) donne ses plans à lui, `VOY_ACT2_PIRATES` : le repaire vu de haut autour de la Grande Épave, la crique au ras de l'eau depuis sa passe, l'île des Septi, le retour, avec leurs bandeaux (`VOY_CAPTIONS_PIRATES`, en anglais dans `i18n/en/pirates.ts`). Pas de plan des deux flottes. `VoyageStage` lit les plans à chaque image et prépare les siens sous la brume (`PRIME_PIRATES`). **L'essai complet de l'arc fait le 12 déc. 2026**, de la rencontre des Septi à la paix des vainqueurs, et **l'interrupteur ouvert le même jour** (`PIRATE_ISLE` vrai, `world/archipelago.ts`) : `isleKindFor` donne l'île des pirates aux parties polynésiennes qui agrandissent leur monde. Le détail d'origine : le survol, l'interrupteur ouvert. Critère de fin : un essai complet en jeu, son coupé, d'« Explorer le monde » à la chute du repaire, et une partie européenne qui n'a pas bougé.

**Les questions à l'auteur** (réponses du 12 déc. 2026 : « 1 a, 2 oui, 3 oui ») :
1. **Où vivent les Septi ?** (a) une île à eux, neuve, à la place de la seconde île, ou (b) un village sur l'île pirate. **Retenu : a** (section 4).
2. **Leur allure** : les modèles mahina recolorés en ocre rouge et jaune curcuma, avec leur soleil (section 3) ? **Retenu : oui.**
3. **La carte des vainqueurs** : « Faire de la crique un port des Septi » (reconstruire) ou « Rendre le butin aux Septi » (le tribut), mêmes chiffres qu'aujourd'hui ? **Retenu : oui.**

## 10. Les décisions de l'auteur

Toutes du 12 déc. 2026, gardées dans cette version :
1. **Une seule voie : la guerre.**
2. **Les pillages ne coûtent rien** : du décor et des nouvelles, un compte du butin, un peu d'or par pillard coulé.
3. **L'escorte des pirogues** est gardée, au Médiéval, mêmes chiffres, **sans perte d'or** pour une pirogue coulée (« on la retire »). Chaque pirogue arrivée rapporte 8 or. L'escorte des Européens ne change pas.
4. **La cloche du repaire** à la place de l'obélisque de la victoire, même effet.
5. **L'île des pirates fait environ 1,3 fois une île rivale**, avec son repaire. Amincie le 12 déc. 2026 : environ 0,78 fois, une couronne plus fine autour de la crique.
6. **Les noms** : les Écumeurs, le capitaine Coque-Noire, le Repaire de Coque-Noire, la Grande Épave, la passe, la gorge.
7. **Un peuple ami, les Septi**, qu'on aide parce que les pirates les pillent. **Notre peuple reste les Mahina.**
8. **Les Septi, c'est le soleil** : leur blason porte l'emblème « Soleil des îles » (`ra`). Les Mahina gardent la lune et composent leur blason eux-mêmes.
9. **Les Septi vivent sur une île à eux**, neuve, basse, lagon et récif, à la place de la seconde île rivale. Leur village prend nos modèles recolorés, ocre et curcuma. La carte des vainqueurs : « Faire de la crique un port des Septi » ou « Rendre le butin aux Septi », mêmes chiffres.

## 11. Les retours de l'auteur

- 11 déc. 2026, première version (les Enfers habillés en Mer d'Ombre) : abandonnée. « On laisse les enfers tels quels. »
- 11 déc. 2026, deuxième version (a3978c11 : les Marama, nos cousins, et les Écumeurs à la place des deux îles, deux voies) : abandonnée. « Il faut réinventer le truc, on fait une seule île pirate un peu comme dans Anno […] les pirates volent et pillent. Ils doivent avoir une île dans leur DA aussi, pas reprendre les îles d'avant. »
- Ce qui reste des décisions du 11 déc. au matin : les pirates humains et le nom de Coque-Noire, **gardés**. Le bâton du fondateur relève de la bible du peuple (le travail jeté est dans les notes du manager, `vague1-abandonnee/`). Le portail, la fin, le film et la forge aux Enfers **ne valent plus**. La cloche devient le trophée de la guerre aux pirates.
- 12 déc. 2026, la troisième version (une seule île, pas d'allié) : validée, avec les six décisions. Vague 1 faite, puis la vague 3 à la demande de l'auteur.
- 12 déc. 2026, l'escorte : « on la retire ». Une pirogue coulée ne coûte plus 10 or.
- 12 déc. 2026, la correction du nom : le renommage des Mahina en Septi était un malentendu. **Notre peuple reste les Mahina.** Les Septi sont **un peuple ami** : « remettre un peuple ami, les Septi, dans l'histoire de l'île pirate. Il leur faut une île à eux, ou un village sur l'île pirate (…) car on va les aider vu qu'ils se font piller et tout ». D'où cette quatrième version.
- 12 déc. 2026, le blason : « les Septi c'est le soleil ». Leur blason porte l'emblème « Soleil des îles » (`ra`), les Mahina gardent la lune et composent leur blason eux-mêmes, comme chez les Européens.
- 12 déc. 2026, les réponses aux trois questions : « 1 a, 2 oui, 3 oui ». La vague 1 est retouchée (l'île pirate à une seule place), puis la vague 2 (l'île des Septi).
- 13 déc. 2026, les trois restes visuels de l'essai pirates (B8, B9, B0), variantes choisies sur planche :
  - **La tête de pont** (B8) « comme le village » : bâtie aux matières du village mahina à chaque âge, murs arrondis, voir la vague 16 de [civ-polynesiens.md](civ-polynesiens.md). Le camp de plage reste le pā.
  - **La concession chez les Septi** (B0) « formes gardées, à la septi » : mêmes bâtiments (cour d'exercice et soldats alliés, cale et navire, brancards, nos deux drapeaux), mais murs et toits des Septi. Toits arrondis de palmes dorées liés d'ocre (Grands Voyages), de tôle ocre (Vapeur), coques claires (Lagons), nacre et néon or (Cités-Récifs). Soldats en tenue curcuma, drapeau de l'allié au soleil curcuma, cocotiers. Notre aile de l'école commune prend les couleurs mahina (chaux de corail, tôle verte, bois lamellé, nacre), sans turquoise. Code : `setConcessionSepti` (`render/models/concession.ts`, la table `SEPTI_A` remplace celle des Jadéens), posé par `getModel` quand l'allié est `asie` sur une carte pirate (`pirateTale()`), clé de cache à part. Toits allégés pour tenir le budget (`tests/modelesConcession.test.ts` passe les Septi aussi).
  - **L'île des Écumeurs** (B9) « l'île sèche des pirates » : à la place des bouleaux et des sapins, des cocotiers et des pandanus clairsemés, des arbres morts gris, une herbe jaunie (voir [vegetation-biomes.md](vegetation-biomes.md)).
