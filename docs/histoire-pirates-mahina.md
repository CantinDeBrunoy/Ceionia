# L'histoire des Mahina : la pagaie volée et les Écumeurs (la bible)

> Fichiers (rien n'est codé : cette bible prépare le chantier) : ce qu'il faudra habiller, `src/sim/staff.ts`, `src/render/founderStaff.ts`, `src/staffCine.ts`, `src/staffStage.ts`, `src/portalCine.ts`, `src/portalStage.ts`, `src/sim/hell.ts` (`DEMONS`), `src/world/hell.ts` (`HELL_ZONES`, sites), `src/render/battleUnits.ts` (`demonParts`), `src/render/hellView.ts`, `src/render/hellSites.ts`, `src/render/hellDecor.ts`, `src/render/hellCritters.ts`, `src/kingdomEnd.ts`, `src/kingdomStage.ts`, `src/ui/command.ts` (frise), `src/ui/staffIcon.ts`, `src/audio/audio.ts`, `src/i18n/data.ts` (`byCiv`), `src/i18n/en/war.ts`
> Voir aussi : [civ-polynesiens.md](civ-polynesiens.md) (le peuple), [lore-enfers.md](lore-enfers.md) (le bâton et le vol), [enfers.md](enfers.md) (zones, bastions, base), [fin-du-royaume.md](fin-du-royaume.md) (le roi, la chute), [grand-choix.md](grand-choix.md), [portail-ile.md](portail-ile.md), [ouverture.md](ouverture.md), skill `nouvelle-civilisation`

**État** (11 déc. 2026) : bible écrite, **à valider par l'auteur** avant toute ligne de code. Ses choix vont en section 9. Idée de l'auteur du 11 déc. 2026 : donner aux Mahina une autre histoire principale, avec des pirates.

**La règle** : que du bonus, jamais de malus. Dans une partie mahina, la descente aux Enfers devient une expédition dans l'archipel des pirates. **Tout est habillage** : les mêmes zones, les mêmes bastions, les mêmes unités avec les mêmes statistiques, les mêmes coûts, le même bonus. Le code garde ses noms (`hell`, `demon`, `staff`, `king`). Les Ceioniens (Europe) gardent les Enfers, rien ne change pour eux.

## 0. L'idée en une phrase

**La nuit, des pillards de la brume volent la pagaie du fondateur, celle qui a guidé les premiers Mahina jusqu'à l'île. Pour la reprendre, la flotte passe l'arche de l'île au large et traverse la Mer d'Ombre, un archipel d'épaves et de récifs, jusqu'au repaire du capitaine Coque-Noire.**

Pourquoi ça colle au peuple : les Mahina sont des navigateurs de nuit (« la lune »). Le nouveau film d'ouverture les montre arriver en pirogues doubles (décidé le 11 déc. 2026). La relique devient donc l'outil du voyage, et l'ennemi vient de la mer, là où les Mahina sont chez eux. La lune sert de fil : la brume des Écumeurs la cache, et elle revient quand le capitaine tombe.

## 1. Le récit moment par moment, en face des Enfers

| Moment | Ceioniens (aujourd'hui) | Mahina (à faire) |
|---|---|---|
| La fondation | le chef des nomades plante son bâton au bord de la rivière | le premier navigateur tire sa pirogue sur le sable et **plante sa pagaie de gouverne** devant elle (nouveau film d'ouverture). Bandeau du direct : « Ici, le navigateur planta sa pagaie » |
| La relique sur la place | le bâton sur son monument, habillé à la mode de l'âge | la pagaie sur son monument mahina, à chaque âge (ci-dessous) |
| Le grand choix | « Sous la grande place, la terre gronde… » | « Au large, la brume monte sur le lagon. L'arche de l'île au large s'éveille… » La carte de la voie seule et l'onglet « Grands choix » disent que la brume rôde autour de la pagaie |
| Le vol | un chef démon sort d'une faille sous la place et arrache le bâton | à la nuit, la brume roule depuis le lagon et cache la lune. Un navire rapiécé glisse dans le lagon. Le second du capitaine (crabe-sabre) arrache la pagaie, la brume se retire avec lui |
| La traversée | le portail aux runes, le tourbillon violet puis rouge, le canyon de lave | la grande pirogue double passe sous l'arche, entre dans un mur de brume qui tourne en remous, et débouche sur la Mer d'Ombre : récifs, épaves, fort-épave aux voiles noires |
| Le monde | sept zones de cavernes | sept zones d'un archipel d'épaves (section 3) |
| Le chef | le roi démon, sur son trône, brandit le bâton | le capitaine Coque-Noire, bernard-l'ermite géant dont la coquille est une proue de navire, tient la pagaie dans sa pince |
| La reconquête | le roi tombe, la citadelle s'effondre, la lave engloutit le royaume | le capitaine tombe, la Grande Épave sombre, la brume se lève et **la lune revient** |
| Le retour | le bâton remonte de terre sur la place dans une gerbe dorée | la pagaie remonte sur son monument dans la même gerbe dorée, sous la lune. Bandeau : « La pagaie du fondateur revient sur la place » |

### La relique : la pagaie du fondateur
Une pagaie de gouverne de grande pirogue, plus haute qu'un habitant (comme le bâton, `STAFF_K` = 0,8, deux habitants de haut). Pale large en forme de feuille, gravée d'une frise de chevrons et de vagues (tapa, jamais un tatouage recopié). Manche ligaturé de fibre noire et rouge, poignée en croissant de lune, **une perle de nacre** au collet qui luit la nuit (elle remplace la pierre bleue du bâton : on la repère de loin). Elle ne change pas d'un âge à l'autre.

La légende dite en jeu, une phrase : « Celui qui tient la pagaie retrouve toutes les îles. » C'est la raison du vol : les Écumeurs veulent toutes les îles à piller.

Le monument suit l'âge **du modèle** de la place (`plaza.age`), comme aujourd'hui, à la même place (`STAFF_SLOTS`) :

| Âge | Monument mahina | Vide (pagaie volée) |
|---|---|---|
| 0 Premiers Rivages | plantée dans le sable devant une petite pirogue tirée au sec, cercle de coquillages et de galets, feuilles de ti, une calebasse | le trou dans le sable, les coquillages éparpillés |
| 1 Chefferies | dressée sur un petit paepae de basalte entre deux pierres levées, une natte, une guirlande de feuilles, une lampe de bancoulier | les deux pierres et la natte, la lampe éteinte |
| 2 Grands Voyages | liée contre un poteau sculpté sous un petit toit de palmes, ligatures noires et rouges, deux fanions de tapa | les ligatures coupées qui pendent |
| 3 Vapeur | dans une vitrine de bois peint sur un socle de chaux de corail, plaque de laiton, petite grille | la vitrine ouverte, une vitre brisée |
| 4 Lagons | sous un pavillon de côtes de bois lamellé, posée sur un lutrin, spot, cordon | le lutrin vide sous le spot |
| 5 Cités-Récifs | elle flotte au centre d'un anneau du compas d'étoiles en néon violet, au-dessus d'un bassin de nacre | l'anneau éteint, le bassin sombre |

### Les textes qui disent le but (en face de [lore-enfers.md](lore-enfers.md), point 5)
Le film du portail : « L'arche s'éveille · Au-delà, la pagaie volée ». La bannière d'arrivée : « La pagaie du fondateur est tout au fond, dans la pince du capitaine Coque-Noire. » La frise nomme la dernière zone « La pagaie » avec l'icône de la pagaie (halo de nacre qui bat). L'objectif final : « Couler la Grande Épave et reprendre la pagaie ».

## 2. Les Écumeurs

### Qui ils sont
Un équipage **inventé, venu de nulle part, et pas humain**. Derrière le mur de brume, à l'horizon où aucun navigateur ne va, s'étend la Mer d'Ombre. Tout ce qui s'y perd finit sur ses récifs : navires, cordages, cloches, objets de tous les âges et de tous les peuples. Ses habitants sont des **crabes, homards, crevettes et bernard-l'ermite** qui ont appris à piller. Ils portent des bouts de butin dépareillés : un bandeau, un foulard, un seau en casque, une cloche en coquille. Ils sont cartoon, un peu ridicules, jamais effrayants pour de vrai, comme les démons.

Pourquoi des crustacés :
- ils marchent sur la terre ferme : ils se battent comme les démons, sur les mêmes cases ;
- aucun peuple réel ne s'y reconnaît : **ni colons, ni marins européens, ni voisins du Pacifique**. Le récit ne se lit pas comme une colonisation ;
- le bernard-l'ermite qui vit dans une épave donne un capitaine qu'on n'oublie pas.

Leur nom : **les Écumeurs** (EN « the Reavers »), du vieux « écumeur des mers ». Leur monde : **la Mer d'Ombre** (EN « the Shadow Sea »). Leur chef : **le capitaine Coque-Noire** (EN « Captain Blackhull »).

### Ce qu'on évite
- **La colonisation** : pas de galion à croix, pas de tricorne de marine, pas de conquistador, pas de mousquetaire, pas de pavillon d'un pays réel, pas de chaînes sur des gens, pas de verroterie ni de « troc », pas de mission. Leurs navires sont des épaves rafistolées qui mêlent toutes les époques (section « Navires »).
- **Les animaux respectés des Polynésiens** : **pas de requin, pas de tortue, pas de raie, pas de baleine, pas d'anguille, pas de pieuvre** chez les méchants. Ce sont des ancêtres protecteurs, des figures de récits (Hina et l'anguille, la pieuvre des origines) ou des bêtes qu'on respecte (la raie et la baleine, voir les expéditions). Les crabes, homards, crevettes et bernacles ne posent pas ce problème.
- **Les clichés de pirate** lourds : pas de rhum ni de bouteille, pas de crâne sur le drapeau, pas de planche au-dessus des requins, pas de jambe de bois. Un bandeau sur l'œil et un foulard suffisent.
- **Le macabre** : les crânes et les cages pendues des Enfers deviennent des tonneaux, des ancres, des casiers et des lanternes. Les « carcasses » sont des carcasses de navires (membrures), jamais des os.
- **Les tatouages recopiés** : ni sur les Écumeurs, ni sur les Mahina. Seulement des frises géométriques génériques (dents, chevrons, vagues), comme dans la bible du peuple.
- **Le sacré** : l'arche et la Mer d'Ombre ne sont pas le Pō (le monde des morts polynésien). Les Écumeurs ne sont ni des morts ni des esprits, juste des pillards.

### Le drapeau
Noir délavé, rapiécé, frangé. **Une pince de crabe blanche croisée avec une arête de poisson** (« la Pince et l'Arête »). Pas de crâne. Il remplace le trident de la bannière de la frise (`icons/hell/banniere.webp`) et flotte sur les forts-épaves, les mâts-vigies et la Grande Épave.

### Les unités, en face de chaque démon (mêmes statistiques)
Mêmes ids (`DemonKind`), mêmes `DEMONS` (vie, dégâts, portée, allure, cadence, vue, rayon), mêmes `SCALE` et `CAP` : seuls le dessin, le nom et le projectile changent.

| Démon (id) | Vie, dégâts, portée | Écumeur (FR) | EN | Allure |
|---|---|---|---|---|
| diablotin (`imp`) | 30, 4, 0,5 | crabillon | crab-scamp | petit crabe rouge à foulard, un couteau dans la pince. Il court de côté (au lieu de flotter) |
| brute (`brute`) | 130, 14, 0,6 | homard cogneur | brawler lobster | gros homard qui frappe avec une petite ancre |
| archer de braise (`archer`) | 40, 7, 6 | crevette-pistolet | pistol shrimp | crevette au bandana, sa pince claque un jet d'eau (le projectile : une bulle qui éclate, pas de feu) |
| démon-chef (`chief`) | 220, 16, 0,7 | crabe-sabre | sabre crab | crabe violoniste dont la grande pince est un sabre, gilet et foulard. C'est le second du capitaine, celui du vol |
| gardien de la zone (`guardian`) | 650, 28, 0,9 | crabe-araignée | spider crab | crabe aux longues pattes, carapace couverte d'algues, une cloche de navire sur le dos |
| roi des Enfers (`king`) | 1600 × 2,8, 40 × 1,35, 1,2 | capitaine Coque-Noire | Captain Blackhull | bernard-l'ermite géant dans une **proue de navire** en coquille (figure de proue brisée, hublots, un petit mât au drapeau). La pagaie dans sa grande pince. Un bicorne usé, pas un tricorne |
| garde d'élite (`elite`) | 300, 18, 0,8 | garde de la Coque | Hull guard | bernard-l'ermite casqué d'une marmite, coquille de tonneau cerclé |
| golem de lave (`golem`, Médiéval) | 340, 24, 0,8 | colosse de bernacles | barnacle colossus | tas de rochers et de bernacles qui marche, des cordages pendus |
| démon cornu (`horned`, Industriel) | 620, 36, 0,9 | crabe-cuirassé | ironclad crab | gros crabe à plaques rivetées et petite chaudière qui fume dans le dos |
| seigneur-démon (`lord`, Moderne) | 1100, 52, 1,0 | homard-scaphandrier | diver lobster | homard géant dans un scaphandre de cuivre à hublot |
| titan infernal (`titan`, Futuriste) | 2200, 85, 1,3 | crabe-titan des abysses | abyssal titan crab | crabe colosse de ferraille et de corail, yeux de néon vert pâle (pas le violet des Mahina) |

**L'allure par âge** : comme les démons, chaque sorte a un seul dessin. L'âge se voit aux grosses sortes qui arrivent avec lui (`zoneTier`) et à leur butin : bernacles et cordages au Médiéval, chaudière à l'Industriel, scaphandre au Moderne, ferraille et néon au Futuriste.

**Le combat du capitaine** (`KingFight`, mêmes phases, mêmes chiffres) : il invoque des crabillons (au lieu de diablotins). Ses boules de feu deviennent des **boulets de canon** tirés par les sabords de sa coquille (même cercle d'alerte, même rayon). En rage, les plaques de sol qui s'embrasent deviennent des **flaques de goudron qui fument** (même rougeoiement, même brûlure par ticks, couleur ambre sombre). Son cri fait trembler la vue (une corne de brume au lieu du rugissement).

**Les peintures de guerre** : la couleur d'équipe des Écumeurs reste le rouge des ennemis (cercle au sol, barre de vie `HELL_C`) : c'est une règle de lecture du combat, pas un habillage.

### Navires
Les Écumeurs n'ont pas de navire qui se bat : leurs navires sont du décor et des films. Ce sont des **épaves rafistolées** : une coque faite de morceaux de plusieurs coques (planches, tôle, bambou), des voiles rapiécées grises et brunes, des lanternes vertes, le drapeau de la Pince et l'Arête. Aucune silhouette de navire européen de conquête reconnaissable.

## 3. La carte : la Mer d'Ombre

**La même grille** (`HellMap`, 64 × 184 cases, même graine, mêmes cases praticables) : c'est ce qui garde les règles, la sauvegarde et l'équilibre. Seul le rendu change :
- la **paroi** des cavernes devient des **falaises de récif** et l'eau profonde du large, toujours infranchissable ;
- les **bassins de lave** deviennent des **bassins d'eau sombre à remous** (infranchissables), les **ponts** des **passerelles d'épaves** (planches, cordes, morceaux de coque) ;
- le sol : sable noir et gris, coquillages, galets, flaques ;
- le ciel : la **nuit sous la brume**, lune voilée, au lieu du plafond de caverne. Lumière froide et bleue, lanternes vertes et feux de camp ambrés à la place des braises ;
- la **brume rouge** qui ferme une zone devient une **brume de mer gris-vert** qui roule. Mêmes règles, mêmes messages (« 🔒 Zone fermée… »).

| n° | Enfers | Mer d'Ombre (FR) | EN | Âge | Ce qu'on y voit |
|---|---|---|---|---|---|
| 0 | Seuil du portail | la Passe de brume | the Mist Pass | 1 | banc de sable où débouche l'arche, sans ennemi |
| 1 | Grottes de braise | les Récifs des épaves | the Wreck Reefs | 1 | chenaux entre coraux morts, épaves échouées, lanternes |
| 2 | Rivière de lave (deux ponts) | le Chenal noir | the Black Channel | 1 | un bras de mer sombre à remous, deux passerelles d'épaves |
| 3 | Falaises cendrées (corniche) | la Corniche des naufrageurs | the Wreckers' Ledge | 2 | corniche au-dessus d'une fosse, fausses lanternes qui attirent les navires |
| 4 | Gorge des os | le Goulet des carcasses | the Hulk Narrows | 3 | gorge étroite bordée de membrures de navires échoués |
| 5 | Forêt de cristaux | la Forêt de corail | the Coral Forest | 4 | coraux géants qui luisent (vert d'eau et blanc), émergés à marée basse |
| 6 | Royaume démoniaque | le Repaire de Coque-Noire | Blackhull's Lair | 5 | lagon intérieur à remous (les douves), la Grande Épave sur son récif |

Les articles comptent pour `zoneThe`, `zoneOf`, `zoneTo` : la Passe, les Récifs, le Chenal, la Corniche, le Goulet, la Forêt, le Repaire.

### Les bastions (mêmes vies, armures, tirs, emprises, places)

| Enfers (`HellSiteKind`) | Mer d'Ombre (FR) | EN | Allure |
|---|---|---|---|
| avant-poste (`outpost`) | poste de guet | lookout post | un mât planté dans le récif, son nid-de-pie, une couleuvrine. Il tire des boulets |
| forge (`forge`) | vivier | crab pen | grand casier à crabes à moitié dans l'eau, d'où sortent les renforts (bulles au lieu d'étincelles). Même règle `FORGE_EVERY` |
| forteresse (`fortress`) | fort-épave | hulk fort | un navire échoué changé en fort : coque couchée, sabords, palissade de planches, drapeau. Un ornement par zone, comme aujourd'hui (corail, corniche, membrures, coraux qui luisent) |
| tour de la citadelle (`spire`) | mât-vigie | crow's-nest mast | haut mât à hune et lanterne verte, autour du lagon intérieur |
| citadelle (`kingdom`) | la Grande Épave | the Great Hulk | un grand navire de toutes les époques échoué sur son récif, ponts superposés, voiles noires en lambeaux, lanternes. C'est elle qu'on coule |

Les noms communs gardent leur rôle dans les textes : « abattre la forteresse » devient « abattre le fort-épave », « la citadelle » devient « la Grande Épave ».

### Le décor et les petites bêtes (`HellDecor`, `HellCritters`), en face

| Enfers | Mer d'Ombre |
|---|---|
| arbres calcinés, ronces, fleurs de feu | palmiers morts, filets déchirés, anémones |
| champignons, cristaux géants qui luisent | coraux, coraux géants qui luisent |
| cendres, cailloux, crânes épars | sable noir, coquillages, tonneaux, boulets, caisses brisées |
| cages et chaînes pendues aux parois | casiers et cordages pendus aux falaises |
| torches contre les parois | lanternes vertes sur des perches |
| obélisques à runes à l'entrée des zones | balises et bouées à l'entrée des zones |
| pieux à crânes devant les forteresses | pieux à drapeaux et ancres plantées |
| crânes de géants (gorge des os) | membrures de grands navires (Goulet des carcasses) |
| colonnes brisées (falaises) | mâts brisés |
| cascades de lave | vagues qui se brisent en écume contre les falaises |
| fumerolles | souffleurs d'écume dans les rochers |
| cendre qui tombe | embruns et pluie fine |
| chauves-souris de feu, charognards | mouettes, frégates |
| salamandres, poissons de lave | crabes de sable, poissons volants |
| feux follets (forêt de cristaux) | plancton qui luit au bord de l'eau |

Comme aujourd'hui, rien de ce décor ne bloque, et ce qui est au sol disparaît sous la base (`DecorSweep`).

### L'arche sur l'île au large
La même île, la même arche (`world.portal`) : dans une partie mahina, la pierre devient du **corail noir** et le tourbillon violet un **remous de brume** gris-vert où tourne de l'eau. La contamination de l'île (`blight.ts`) devient une **brume basse et des algues noires**. La victoire la lève comme aujourd'hui.

### La base avancée
Inchangée : elle est déjà mahina aux âges 1 et 2 ([civ-polynesiens.md](civ-polynesiens.md), section 10), puis celle de tous. Ses noms restent (camp, caserne avancée, etc.).

## 4. Les films à refaire

Méthode de l'auteur (Google Flow gratuit, 720p, 50 crédits par jour) : **d'abord une image fixe** (gratuite) faite avec les références, **puis l'animer** en la donnant comme image de départ. Plans de 8 s. Puis la recette de [lore-enfers.md](lore-enfers.md), « La vidéo » : images en PNG 1280 × 720, Real-ESRGAN ×2, remontage 1920 × 1080 à 24 images/s, fondus, WebM VP9 (`out_range=tv`, `-color_range tv`) et MP4 H.264, muets, sous 25 Mio chacun.

**Les références** : de vrais modèles du jeu sur fond crème, rendus au studio (`.claude/studio/`) : la pagaie seule, son monument de l'âge 1, la place des danses mahina, le crabe-sabre, deux crabillons, le capitaine, un fort-épave, la grande pirogue double. À faire à la vague 2, rangées dans `.claude/maquettes-hud/pirates/` (hors dépôt). Leçon du vol des Ceioniens : Veo raccorde mal des plans faits à part et perd l'objet dès qu'il y a de l'action. Donc **peu de plans**, et le plan d'action part d'une image où la pagaie est déjà dans la pince.

### Le vol (`STAFF_FILM` de la partie mahina, ≈ 10 s, deux plans)
1. **La place au clair de lune** (≈ 3,5 s) : la place des danses mahina la nuit, la pagaie sur son paepae, sa perle qui luit, la lune ronde au-dessus du lagon. La brume commence à rouler sur l'eau. Bandeau : « La pagaie du fondateur · Elle guida les premiers Mahina jusqu'ici ».
2. **Le vol** (≈ 7 s), image de départ : le crabe-sabre tient déjà la pagaie, devant le paepae, la brume tout autour, un navire rapiécé aux lanternes vertes dans le lagon derrière. Il détale de côté vers l'eau, la brume l'avale et se retire, le paepae est vide, la lune revient à moitié. Bandeaux : « Les Écumeurs surgissent de la brume · Ils emportent la pagaie », puis « La pagaie est en Mer d'Ombre · Au-delà de l'arche, chez le capitaine Coque-Noire ».

Prompt de l'image fixe du plan 2 (à ajuster avec les références) : *Low-poly stylized 3D game scene at night, moonlit Polynesian-inspired village plaza with a small black basalt platform, a cartoon red crab pirate with a sword-shaped claw and a headscarf holding a tall carved steering paddle with a glowing pearl, thick grey-green sea fog rolling in, a patched ramshackle ship with green lanterns in the lagoon behind, soft blue light, no humans, no skulls, no European flags.*

Prompt de l'animation : *The crab scuttles sideways toward the water carrying the paddle, the fog swallows it and slowly withdraws, revealing the empty platform, the moon reappears through the mist. Slow camera, no cuts.*

**Le remplacement en direct** (`THEFT_PLAN`, s'il n'y a pas de film, ou s'il est illisible) : la place peut être loin de l'eau, donc pas de navire en direct. Les mêmes plans : `calm` (la vue descend vers la pagaie, le ciel s'assombrit), `rift` devient la **brume** (un nuage gris-vert qui roule au sol, à la place de la faille, au même endroit), `demons` (un crabe-sabre, un homard cogneur et un crabillon sortent de la brume, le crabe-sabre arrache la pagaie et la brandit), `gone` (ils rentrent dans la brume, qui se dissipe). Sons : vagues et corne de brume au lieu de grondement et de rugissement.

### La traversée de l'arche (`PORTAL_FILM` de la partie mahina, ≈ 16 à 20 s, deux plans)
1. **L'arche** (8 s) : la grande pirogue double mahina, voile en pince de crabe, file vers l'arche de corail noir sur l'île au large. Le remous de brume s'allume dans l'arche. Bandeau : « L'arche s'éveille · Au-delà, la pagaie volée ».
2. **La Mer d'Ombre** (8 s), image de départ : la pirogue sort de la brume sur une mer sombre. Récifs, épaves échouées, un fort-épave aux voiles noires et au drapeau de la Pince et l'Arête au loin, la lune voilée. Fondu au noir de 1,2 s, d'où part le direct (`PORTAL_LIVE`, inchangé : « La Mer d'Ombre · La Passe de brume »).

**Le remplacement** (`PORTAL_FALLBACK`) : le même fondu, avec un tourbillon gris-vert et bleu nuit au lieu du violet, magenta et orange.

### La chute du capitaine (`END_PLAN`, 30 s, en direct)
Elle se joue déjà dans le jeu, sans film : on garde le direct et on l'habille (pas de film à faire, voir la question 5).
- `collapse` : la Grande Épave sombre, la mer monte au lieu de la lave, la brume se déchire, la lune reparaît.
- `travel`, `portal`, `isle` : inchangés, sauf le remous de brume qui s'éteint dans l'arche (l'explosion dorée reste).
- `village`, `staff` : la fête, puis la pagaie qui remonte sur son monument, sous la lune.
- Bandeaux : « Le capitaine Coque-Noire est tombé », « L'arche s'éteint », « L'île est sauvée », « La pagaie du fondateur revient sur la place ».

## 5. La musique et les textes

### La musique
Mêmes scènes (`theft`, `portal`, `hell`, `king`), un aiguillage par peuple. Morceaux libres de droits (CC BY ou domaine public, comme Kevin MacLeod), **instrumentaux**, avec de la mer dedans : percussions de bois, cordes graves, cuivres sourds, un peu de bizarrerie cartoon pour les Écumeurs. Pas de chant de marins européen ni de « shanty » à paroles. **Une sélection est proposée à l'auteur avant tout téléchargement**, comme pour la musique des âges 0 à 2 ([civ-polynesiens.md](civ-polynesiens.md), section 10). Le morceau de la fin (« Egmont », scène `king`) peut rester : il est neutre.

### Les textes
Tous passent par `tr()` ou `localize`, la traduction anglaise dans `src/i18n/en/` ([traduction.md](traduction.md)). **Pas de « ; »** dans les textes du jeu, en français comme en anglais. L'aiguillage se fait comme les noms des troupes (`MAHINA_TROOPS`, `byCiv` de `src/i18n/data.ts`) : chaque phrase qui change a sa version mahina. Pas de remplacement mot à mot : le genre et les articles changent (« le roi » → « le capitaine », « la citadelle » → « la Grande Épave », « les Enfers » → « la Mer d'Ombre »).

Le lexique :

| Ceioniens | Mahina (FR) | EN |
|---|---|---|
| les Enfers | la Mer d'Ombre | the Shadow Sea |
| les démons | les Écumeurs | the Reavers |
| le roi démon, le roi des Enfers | le capitaine Coque-Noire | Captain Blackhull |
| le bâton du fondateur | la pagaie du fondateur | the founder's paddle |
| le portail | l'arche | the arch |
| la faille, la terre gronde | la brume, la brume monte | the mist, the mist rises |
| la forteresse | le fort-épave | the hulk fort |
| la citadelle | la Grande Épave | the Great Hulk |
| le royaume démoniaque | le Repaire de Coque-Noire | Blackhull's Lair |
| la couronne du roi (trophée) | la cloche de la Grande Épave | the Great Hulk's bell |
| la forge infernale (récompense) | la forge des épaves | the wreck forge |
| « Le portail est éteint : la guerre est finie » | « L'arche est éteinte : la guerre est finie » | (même sens) |

Où sont les textes : environ 620 mentions de « démon », « Enfers » ou « bâton » dans une trentaine de fichiers (dont `sim/war.ts`, `ui/command.ts`, `main.ts`, `sim/hell.ts`, `sim/hellBase.ts`, `founderStaff.ts`, `staffCine.ts`, `portalCine.ts`, `kingdomEnd.ts`, `ui/kingdom.ts`, `ui/worldChoice.ts`, `ui/ways.ts`, `ui/portalChoice.ts`, `ui/tutorialChapters.ts`, `ui/warTips.ts`, `sim/objective.ts`, `world/hell.ts`). Beaucoup sont des commentaires : l'inventaire exact des textes affichés se fait au début de la vague 1. Le bouton rond « Les Enfers » du village (flamme) prend une voile. « Revoir la cinématique » joue le vol et la traversée des Mahina.

## 6. Ce qui ne change pas

- **Les règles** : zones, ouverture par l'âge (`ZONE_AGE`), conquête, garnisons, renforts, alertes, contre-attaques, front, reprise, adoucissement, base avancée et ses coûts, recrutement, passage direct, dons de l'arrivée, combat du capitaine (phases, invocations, tirs, plaques), récompenses de la victoire.
- **Les statistiques** : `DEMONS`, `SITES`, `demonStats`, `KingFight`, `hellBalance.ts`. Les tests d'équilibre (`equilibreBatailles`, `equilibreZone5`, `arriveeTardive`, `royaume`…) restent tels quels.
- **Le bonus** : la pagaie reprise donne exactement le bonus du bâton (perk `staff`, `STAFF_YIELD` = 1,2 sur bois, pierre, minerai et briques), ni plus ni moins. Même moment du vol (`theftBeforePortal`), mêmes gardes, même « Passer ».
- **Les Ceioniens** : rien ne change chez eux.
- **La sauvegarde** : **aucun champ nouveau**. `World.staff` garde `home`, `stolen`, `back`. Les perks gardent `staff` et `hellking`. La faction, la base et le roi se sauvegardent comme aujourd'hui : ce sont les mêmes ids. Le dessin, les noms et la musique se choisissent au chargement d'après `world.civ`.
  - Une partie mahina **déjà aux Enfers** se recharge en Mer d'Ombre, au même endroit, avec les mêmes Écumeurs en vie. Les films déjà vus ne se rejouent pas (`intro = 'seen'`, `World.staff` déjà `stolen`), ni la fin (`endSeen`).
  - Une partie mahina où la relique est sur la place la voit en pagaie. Le peuple n'étant ouvert qu'au bac à sable (`CIV_OPEN` faux), aucun joueur ne voit la relique changer sous ses yeux.
  - Toutes les clés de cache des formes (unités, bastions, décor, monument) portent le peuple, comme `geoOf` et `wallShape` de la base mahina.

## 7. L'inventaire et les vagues

Chaque vague se fait sur la branche du chef de chantier, se fusionne seule et laisse le jeu jouable (une partie mahina sans la vague garde les Enfers d'aujourd'hui). Chaque vague finit avec `npx tsc --noEmit` et `npx vitest run` verts, sa planche montrée à l'auteur, une seconde passe de détails, et tout commité.

**Vague 1 : le récit et la relique**
- La pagaie (un modèle) et ses six monuments mahina, avec leurs six états vides (`founderStaff.ts`, `STAFF_FOOT`, `STAFF_SLOTS` vérifiés en jeu), l'icône de la pagaie (`staffIcon.ts`, halo de nacre).
- Tous les textes du récit en version mahina, français et anglais : grand choix, onglet « Grands choix », carte du portail, bannières, frise, objectif, infobulles, nouvelles du combat, noms des unités, des zones et des bastions, tutoriel « Les Enfers », écran de la victoire, bandeaux des trois cinématiques (le direct seulement, les films à la vague 5).
- Un test : dans une partie mahina, aucun texte affiché du récit ne dit « démon », « Enfers », « roi démon » ou « bâton » (et pas de « ; »). Un test de sauvegarde : une partie mahina aux Enfers se recharge à l'identique.
- Critère de fin : une partie mahina du grand choix à la victoire ne parle plus que des Écumeurs et de la pagaie. Planche des six monuments.

**Vague 2 : l'équipage**
- Les onze Écumeurs (`pirateParts` à côté de `demonParts`, mêmes pièces articulées, mêmes pivots, mêmes `SCALE` et `CAP`), leurs projectiles (bulle de la crevette-pistolet, boulet du capitaine et des postes de guet), les flaques de goudron et les sons (corne de brume, vagues).
- Le vol en direct (`StaffStage`) : la brume au lieu de la faille, le trio d'Écumeurs.
- Les images de référence pour les films (section 4).
- Critère de fin : planche des onze unités avec deux soldats mahina pour l'échelle, une bataille de la zone 1 vue en jeu, images par seconde d'une grosse bataille (moyenne, part sous 50 et sous 30, pire 1 %) égales à celles des démons.

**Vague 3 : les bastions et l'arche**
- Poste de guet, vivier, fort-épave et ses cinq ornements de zone, mât-vigie, Grande Épave (`hellSites.ts`).
- L'arche de corail noir et son remous sur l'île, la contamination en brume et algues noires, le fondu de remplacement du portail.
- La frise : sept médaillons et la bannière à la Pince et l'Arête (`public/icons/hell/`, version mahina), à faire dans ChatGPT au style minimaliste des dioramas, découpés par `.claude/decoupe-enfers.py`.
- Critère de fin : planche des bastions par zone, frise vue aux trois tailles d'écran (1366 × 768, 1280 × 720, 1024 × 768).

**Vague 4 : la Mer d'Ombre**
- Le sol, l'eau à remous, les falaises de récif, les passerelles, le ciel de nuit sous la brume, la lumière (`hellView.ts`), la brume des zones fermées.
- Le décor (`HellDecor`) et les petites bêtes (`HellCritters`), en face de la table de la section 3.
- La chute habillée : la Grande Épave qui sombre, la mer qui monte, la lune qui revient (`HellView.startCollapse`, `kingdomEnd.ts`), le monde englouti d'une partie reprise.
- Critère de fin : captures des sept zones, images par seconde aux Enfers d'une partie mahina contre la même partie européenne (pas plus de quelques images de moins).

**Vague 5 : les films et la musique**
- Les films faits par l'auteur dans Flow (vol et traversée), branchés dans des dossiers à eux (`public/vol-mahina/`, `public/portail-mahina/`), leurs bandeaux et bruitages recalés (`STAFF_FILM`, `PORTAL_FILM` par peuple), tests des bandeaux dans la durée.
- La musique choisie par l'auteur sur la sélection, par scène.
- Critère de fin : un essai complet en jeu, son coupé (skill `essai-en-jeu`), du vol à la victoire, dans une partie mahina, et une partie européenne qui n'a pas bougé.

## 8. Les questions à trancher par l'auteur

1. **Qui sont les pirates ?** Recommandation : **un équipage de crustacés cartoon** (crabes, homards, crevettes, bernard-l'ermite), les Écumeurs. Ils marchent, ne ressemblent à aucun peuple réel et évitent toute lecture coloniale. L'autre voie : des pillards humains inventés, mêlés, venus de partout. Plus « pirates », mais plus risqués (on y verra vite des marins européens ou des voisins du Pacifique).
2. **La relique** : recommandation, **la pagaie du fondateur**, qui colle au nouveau film d'ouverture (les pirogues doubles). La bible du peuple disait « le bâton reste un bâton, son nom ne change pas » : c'est à revoir. Autres voies : garder le bâton d'orateur (moins de travail, moins d'histoire), ou une pierre de navigation (belle idée, mais un petit objet se voit mal sur la place).
3. **Le portail et la fin** : décidés « neutres » le 11 déc. 2026. Avec les pirates, ils ne le sont plus (les démons du film du portail ne collent pas). Recommandation : **les habiller aussi** (traversée de l'arche refaite, chute en direct habillée).
4. **Les noms** : recommandation, **la Mer d'Ombre**, **les Écumeurs**, **le capitaine Coque-Noire**, **la Grande Épave**, et les noms des zones et des unités des sections 2 et 3. À changer librement.
5. **La chute du capitaine** : recommandation, **la garder en direct** dans le jeu, habillée (vague 4), sans film à faire. L'autre voie : un film de 8 s de la Grande Épave qui sombre avant le direct (un plan Flow de plus).
6. **Quand ouvrir le peuple à tous ?** Recommandation : **ne pas attendre tout le chantier**, mais faire au moins la vague 1 avant d'ouvrir (`CIV_OPEN`), pour que la relique d'un joueur ne passe pas de bâton à pagaie en pleine partie. Les vagues 2 à 5 arrivent ensuite comme un bonus, sans rien casser.
7. **La musique** : recommandation, des morceaux instrumentaux libres, mer et percussions de bois, sans chant de marins, et garder « Egmont » pour la fin. Une sélection d'abord, comme pour les âges.
8. **Le trophée et la récompense** : recommandation, **la cloche de la Grande Épave** à la place de la couronne du roi sur la place, et **la forge des épaves** à la place de la forge infernale (mêmes effets).

## 9. Les retours de l'auteur
(à remplir à la validation de la bible, puis à chaque vague)
