# L'histoire des Mahina : le bâton volé et les Écumeurs (la bible)

> Fichiers (rien n'est codé : cette bible prépare le chantier) : ce qu'il faudra habiller, `src/sim/staff.ts`, `src/render/founderStaff.ts`, `src/staffCine.ts`, `src/staffStage.ts`, `src/portalCine.ts`, `src/portalStage.ts`, `src/sim/hell.ts` (`DEMONS`), `src/world/hell.ts` (`HELL_ZONES`, sites), `src/render/battleUnits.ts` (`demonParts`), `src/render/hellView.ts`, `src/render/hellSites.ts`, `src/render/hellDecor.ts`, `src/render/hellCritters.ts`, `src/kingdomEnd.ts`, `src/kingdomStage.ts`, `src/ui/command.ts` (frise), `src/ui/staffIcon.ts`, `src/audio/audio.ts`, `src/i18n/data.ts` (`byCiv`), `src/i18n/en/war.ts`
> Voir aussi : [civ-polynesiens.md](civ-polynesiens.md) (le peuple), [lore-enfers.md](lore-enfers.md) (le bâton et le vol), [enfers.md](enfers.md) (zones, bastions, base), [fin-du-royaume.md](fin-du-royaume.md) (le roi, la chute), [grand-choix.md](grand-choix.md), [portail-ile.md](portail-ile.md), [ouverture.md](ouverture.md), skill `nouvelle-civilisation`

**État** (11 déc. 2026) : bible **complète**, en attente seulement du choix des musiques par l'auteur. Ses choix vont en section 8 (questions) et 9. Tranché le 11 déc. 2026 : **on garde le bâton du fondateur** (pas de pagaie), **les pirates sont humains**, **le portail et la fin s'habillent**, **le capitaine Coque-Noire garde son nom**. Toutes les questions sont tranchées. Reste le choix des musiques par l'auteur, sur la sélection de la section 5. Idée de l'auteur du 11 déc. 2026 : donner aux Mahina une autre histoire principale, avec des pirates.

**La règle** : que du bonus, jamais de malus. Dans une partie mahina, la descente aux Enfers devient une expédition dans l'archipel des pirates. **Tout est habillage** : les mêmes zones, les mêmes bastions, les mêmes unités avec les mêmes statistiques, les mêmes coûts, le même bonus. Le code garde ses noms (`hell`, `demon`, `staff`, `king`). Les Ceioniens (Europe) gardent les Enfers, rien ne change pour eux.

## 0. L'idée en une phrase

**La nuit, des pillards de la brume volent le bâton du fondateur, planté dans le sable par le chef des premiers Mahina le jour où leurs pirogues ont touché l'île. Pour la reprendre, la flotte passe l'arche de l'île au large et traverse la Mer d'Ombre, un archipel d'épaves et de récifs, jusqu'au repaire du capitaine Coque-Noire.**

Pourquoi ça colle au peuple : les Mahina sont des navigateurs de nuit (« la lune »). Le nouveau film d'ouverture les montre arriver en pirogues doubles (décidé le 11 déc. 2026). Le bâton reste le même que chez les Ceioniens (son nom, ses règles, son bonus), et l'ennemi vient de la mer, là où les Mahina sont chez eux. La lune sert de fil : la brume des Écumeurs la cache, et elle revient quand le capitaine tombe.

## 1. Le récit moment par moment, en face des Enfers

| Moment | Ceioniens (aujourd'hui) | Mahina (à faire) |
|---|---|---|
| La fondation | le chef des nomades plante son bâton au bord de la rivière | les pirogues doubles touchent la plage, et à la fin du plan 2 du nouveau film d'ouverture, **le chef plante son bâton dans le sable**. Bandeau du direct : « Ici, le chef planta son bâton » (inchangé) |
| La relique sur la place | le bâton sur son monument, habillé à la mode de l'âge | le bâton sur son monument mahina, à chaque âge (ci-dessous) |
| Le grand choix | « Sous la grande place, la terre gronde… » | « Au large, la brume monte sur le lagon. L'arche de l'île au large s'éveille… » La carte de la voie seule et l'onglet « Grands choix » disent que la brume rôde autour du bâton |
| Le vol | un chef démon sort d'une faille sous la place et arrache le bâton | à la nuit, la brume roule depuis le lagon et cache la lune. Un navire rapiécé glisse dans le lagon. Le second du capitaine, le sabreur, arrache le bâton, la brume se retire avec lui |
| La traversée | le portail aux runes, le tourbillon violet puis rouge, le canyon de lave | la grande pirogue double passe sous l'arche, entre dans un mur de brume qui tourne en remous, et débouche sur la Mer d'Ombre : récifs, épaves, fort-épave aux voiles noires |
| Le monde | sept zones de cavernes | sept zones d'un archipel d'épaves (section 3) |
| Le chef | le roi démon, sur son trône, brandit le bâton | le capitaine Coque-Noire, colosse à la barbe tressée et au manteau de voiles noires, brandit le bâton |
| La reconquête | le roi tombe, la citadelle s'effondre, la lave engloutit le royaume | le capitaine tombe, la Grande Épave sombre, la brume se lève et **la lune revient** |
| Le retour | le bâton remonte de terre sur la place dans une gerbe dorée | le bâton remonte sur son monument dans la même gerbe dorée, sous la lune. Bandeau : « Le bâton du fondateur revient sur la place » (inchangé) |

### La relique : le bâton du fondateur
**Décision de l'auteur (11 déc. 2026) : on garde le bâton.** Même nom, même état (`World.staff`), même bonus, même icône (`staffIcon.ts`). Comme le dit la bible du peuple ([civ-polynesiens.md](civ-polynesiens.md), section 5), il est dessiné dans une partie mahina comme un **bâton d'orateur sculpté**, à la même taille (`STAFF_K` = 0,8, deux habitants de haut) : bois sombre gravé d'une frise de chevrons et de vagues (tapa, jamais un tatouage recopié), ligatures de fibre noire et rouge, deux plumes, et la même pierre bleue qui luit la nuit au sommet (on le repère de loin, et l'icône reste juste). Il ne change pas d'un âge à l'autre.

La légende dite en jeu, une phrase : « Tant que le bâton se dresse sur la place, le village garde sa terre. » C'est la raison du vol : les Écumeurs pillent tout ce qui fait tenir une île.

Le monument suit l'âge **du modèle** de la place (`plaza.age`), comme aujourd'hui, à la même place (`STAFF_SLOTS`) :

| Âge | Monument mahina | Vide (bâton volé) |
|---|---|---|
| 0 Premiers Rivages | planté dans le sable devant une petite pirogue tirée au sec, cercle de coquillages et de galets, feuilles de ti, une calebasse | le trou dans le sable, les coquillages éparpillés |
| 1 Chefferies | dressé sur un petit paepae de basalte entre deux pierres levées, une natte, une guirlande de feuilles, une lampe de bancoulier | les deux pierres et la natte, la lampe éteinte |
| 2 Grands Voyages | lié contre un poteau sculpté sous un petit toit de palmes, ligatures noires et rouges, deux fanions de tapa | les ligatures coupées qui pendent |
| 3 Vapeur | dans une vitrine de bois peint sur un socle de chaux de corail, plaque de laiton, petite grille | la vitrine ouverte, une vitre brisée |
| 4 Lagons | sous un pavillon de côtes de bois lamellé, posé sur un lutrin, spot, cordon | le lutrin vide sous le spot |
| 5 Cités-Récifs | il flotte au centre d'un anneau du compas d'étoiles en néon violet, au-dessus d'un bassin de nacre | l'anneau éteint, le bassin sombre |

### Les textes qui disent le but (en face de [lore-enfers.md](lore-enfers.md), point 5)
Le film du portail : « L'arche s'éveille · Au-delà, le bâton volé ». La bannière d'arrivée : « Le bâton du fondateur est tout au fond, aux mains du capitaine Coque-Noire. » La frise nomme la dernière zone « Le bâton » avec l'icône du bâton (inchangée, halo bleu qui bat). L'objectif final : « Couler la Grande Épave et reprendre le bâton ».

## 2. Les Écumeurs

**Décision de l'auteur (11 déc. 2026) : les pirates sont humains.** La première version de cette bible proposait des crustacés : abandonnée.

### Qui ils sont
Un équipage **humain, inventé, venu de nulle part, mêlé**. Derrière le mur de brume, à l'horizon où aucun navigateur ne va, s'étend la Mer d'Ombre. Tout ce qui s'y perd finit sur ses récifs : navires, cordages, cloches, objets de tous les âges. Les Écumeurs y sont nés, on ne sait de qui. Ils ne viennent d'aucun pays et ne ressemblent à aucun peuple réel : leurs habits sont **faits de voiles rapiécées gris-vert et de cordages goudronnés**, et ils portent du **butin dépareillé** en guise d'armure (une casserole en casque, un seau, une cloche, un bout de coque en bouclier). **Leurs yeux luisent d'un vert pâle** dans l'ombre des chapeaux et des foulards : c'est leur signe, celui de la brume, qui dit tout de suite qu'ils ne sont pas des marins ordinaires.

Ils sont **cartoon**, comme les démons : grosses bottes à revers, têtes rondes, nez forts, barbes en broussaille et moustaches, ventres ronds ou silhouettes en fil de fer, gestes larges. Un peu ridicules, jamais effrayants pour de vrai. Leurs peaux sont de tons variés et mêlés, un peu grisés par la brume, sans traits pris à un peuple réel.

Leur nom : **les Écumeurs** (EN « the Reavers »), du vieux « écumeur des mers ». Leur monde : **la Mer d'Ombre** (EN « the Shadow Sea »). Leur chef : **le capitaine Coque-Noire** (EN « Captain Blackhull »), nommé d'après la coque noire de goudron de son navire, la Grande Épave (nom validé par l'auteur, 11 déc. 2026).

### Ce qu'on évite
- **La colonisation** : pas de galion à croix, pas d'uniforme ni de tricorne de marine, pas de conquistador, pas de mousquet de conquête, pas de pavillon d'un pays réel, pas de chaînes sur des gens, pas de verroterie ni de « troc », pas de mission, pas de carte qu'on plante. Les Écumeurs ne débarquent pas pour s'installer : ils pillent et repartent dans la brume. Leurs navires sont des épaves rafistolées (section « Navires »).
- **Un « mélange » fait de costumes réels** : « mêlé » ne veut pas dire un collage de vêtements de peuples réels. Pas de turban, de kimono, de coiffe de plumes, de sombrero, de pareu ni de tapa chez les Écumeurs. Tout ce qu'ils portent vient de la mer : toile de voile, cordage, filet, goudron, butin de métal.
- **Les animaux respectés des Polynésiens** : aucun requin, tortue, raie, baleine, anguille ou pieuvre chez les méchants, ni en dessin, ni en mascotte, ni sur le drapeau, ni en trophée. Ce sont des ancêtres protecteurs, des figures de récits (Hina et l'anguille, la pieuvre des origines) ou des bêtes qu'on respecte (la raie et la baleine, voir les expéditions). Pas de harpon non plus (il rappelle la chasse à la baleine).
- **Les clichés de pirate** lourds : pas de rhum ni de bouteille, pas de crâne sur le drapeau, pas de planche au-dessus des requins, pas de perroquet, pas de jambe de bois ni de crochet. Un bandeau sur l'œil et un foulard suffisent.
- **Le macabre** : les crânes et les cages pendues des Enfers deviennent des tonneaux, des ancres, des casiers et des lanternes. Les « carcasses » sont des carcasses de navires (membrures), jamais des os. Les Écumeurs vaincus tombent et disparaissent dans la brume, comme les démons.
- **Les tatouages recopiés** : ni sur les Écumeurs, ni sur les Mahina. Pas de tatouage du tout chez les Écumeurs. Chez les Mahina, seulement des frises géométriques génériques (dents, chevrons, vagues), comme dans la bible du peuple.
- **Le sacré** : l'arche et la Mer d'Ombre ne sont pas le Pō (le monde des morts polynésien). Les Écumeurs ne sont ni des morts, ni des esprits, ni des ancêtres : juste des pillards de la brume.

### Le drapeau
Noir délavé, rapiécé, frangé. **Une arête de poisson blanche croisée avec un grappin** (« l'Arête et le Grappin »). Pas de crâne. Il remplace le trident de la bannière de la frise (`icons/hell/banniere.webp`) et flotte sur les forts-épaves, les mâts-vigies et la Grande Épave.

### Les unités, en face de chaque démon (mêmes statistiques)
Mêmes ids (`DemonKind`), mêmes `DEMONS` (vie, dégâts, portée, allure, cadence, vue, rayon), mêmes `SCALE` et `CAP` : seuls le dessin, le nom et le projectile changent. Les tailles suivent `SCALE` : les petits sont de petits gabarits (mousses), les gros des colosses cartoon, comme les démons. Les pièces articulées restent celles de `demonParts` (tête, buste, bras, jambes), sans cornes, crocs ni griffes.

| Démon (id) | Vie, dégâts, portée | Écumeur (FR) | EN | Allure |
|---|---|---|---|---|
| diablotin (`imp`) | 30, 4, 0,5 | mousse | deckhand | petit gabarit maigre en foulard et culotte rapiécée, un couteau, une poêle en bouclier. Il court à petits bonds (au lieu de flotter) |
| brute (`brute`) | 130, 14, 0,6 | cogneur | brawler | gros matelot à ventre rond et bras énormes, maillot rayé gris, il frappe avec une petite ancre |
| archer de braise (`archer`) | 40, 7, 6 | lanceur de grappins | hook-slinger | maigre et long, chapeau mou, rouleau de corde à l'épaule : il fait tournoyer un petit grappin et le lance (le projectile : un grappin et sa corde, pas de feu) |
| démon-chef (`chief`) | 220, 16, 0,7 | sabreur | cutlass mate | gilet de toile goudronnée, large ceinture, sabre courbe, bandeau sur l'œil. C'est **le second du capitaine**, celui qui arrache le bâton dans le film du vol |
| gardien de la zone (`guardian`) | 650, 28, 0,9 | maître d'équipage | boatswain | colosse barbu, une cloche de navire en bouclier, une chaîne d'ancre en fléau, un sifflet au cou. Un par zone |
| roi des Enfers (`king`) | 1600 × 2,8, 40 × 1,35, 1,2 | capitaine Coque-Noire | Captain Blackhull | le plus grand de tous, cartoon. Long manteau taillé dans des voiles noires goudronnées, bicorne usé (pas de tricorne) à plume grise, barbe noire tressée de cordelettes et de petites lanternes vertes, un **petit canon sanglé sur l'épaule**. Il tient **le bâton du fondateur** levé dans une main, un grand sabre dans l'autre |
| garde d'élite (`elite`) | 300, 18, 0,8 | garde de la Coque | Hull guard | casque de marmite, cuirasse de tonneau cerclé de fer, grande gaffe. La garde du capitaine |
| golem de lave (`golem`, Médiéval) | 340, 24, 0,8 | colosse des cales | hold colossus | énorme matelot couvert de bernacles et d'algues, des chaînes aux poignets, un mât brisé en massue |
| démon cornu (`horned`, Industriel) | 620, 36, 0,9 | cuirassé à vapeur | steam ironclad | colosse dans une armure de chaudière rivetée qui fume, une hélice au dos |
| seigneur-démon (`lord`, Moderne) | 1100, 52, 1,0 | scaphandrier géant | giant diver | colosse en scaphandre de cuivre à hublot, tuyaux, une ancre en masse |
| titan infernal (`titan`, Futuriste) | 2200, 85, 1,3 | colosse de ferraille | scrap colossus | machine de guerre faite d'épaves, pilotée par un Écumeur dans une cabine de verre sur sa poitrine, yeux de néon vert pâle (pas le violet des Mahina) |

**L'allure par âge** : comme les démons, chaque sorte a un seul dessin. L'âge se voit aux colosses qui arrivent avec lui (`zoneTier`) et à leur butin, de plus en plus récent : bernacles et chaînes au Médiéval, chaudière et hélice à l'Industriel, scaphandre au Moderne, ferraille pilotée et néon au Futuriste. Les petits (mousse, cogneur, lanceur, sabreur) restent hors du temps : toile, corde, métal martelé.

**Les gardiens** (`guardian`, un par zone, et ceux de la reprise d'une zone) : le maître d'équipage. Il se tient devant le fort-épave de sa zone et tombe avec lui (même règle qu'aujourd'hui). Pour qu'on le reconnaisse dans chaque zone, son foulard prend la couleur de l'ornement de la zone (corail, pierre de la corniche, bois des membrures, vert des coraux qui luisent) : un détail de teinte, sans nouvelle forme.

**Le combat du capitaine** (`KingFight`, mêmes phases, mêmes chiffres) : il siffle et des **mousses** accourent (au lieu des diablotins invoqués, même nombre, même plafond). Ses boules de feu deviennent des **boulets du canon de son épaule** (même cercle d'alerte, même rayon, même retard). En rage, les plaques de sol qui s'embrasent deviennent des **flaques de goudron enflammé** (même rougeoiement, même brûlure par ticks). Son cri fait trembler la vue : il **souffle dans une corne de brume** au lieu de rugir.

**La couleur d'équipe** : les Écumeurs gardent le rouge des ennemis (cercle au sol, barre de vie `HELL_C`) : c'est une règle de lecture du combat, pas un habillage.

### Navires
Les Écumeurs n'ont pas de navire qui se bat : leurs navires sont du décor et des films. Ce sont des **épaves rafistolées** : une coque faite de morceaux de plusieurs coques (planches, tôle, bambou), des voiles rapiécées grises et brunes, des lanternes vertes, le drapeau de l'Arête et du Grappin. Aucune silhouette de navire européen de conquête reconnaissable. La Grande Épave, le navire du capitaine, a la coque noire de goudron qui lui donne son nom.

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
| forge (`forge`) | embarcadère | landing jetty | un ponton de planches sur pilotis, une chaloupe amarrée, un treuil et des lanternes : les renforts y débarquent de la brume (des chaloupes qui accostent au lieu des étincelles). Même règle `FORGE_EVERY` |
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

**L'ouverture mahina** (chantier à part, déjà décidé dans [civ-polynesiens.md](civ-polynesiens.md), section 10) : ce récit lui demande une seule chose. À la fin du plan 2, quand les pirogues doubles ont touché la plage, **le chef plante son bâton dans le sable** (un bâton d'orateur sculpté, comme sur la place). Le direct qui suit garde son bandeau « Ici, le chef planta son bâton ».

Méthode de l'auteur (Google Flow gratuit, 720p, 50 crédits par jour) : **d'abord une image fixe** (gratuite) faite avec les références, **puis l'animer** en la donnant comme image de départ. Plans de 8 s. Puis la recette de [lore-enfers.md](lore-enfers.md), « La vidéo » : images en PNG 1280 × 720, Real-ESRGAN ×2, remontage 1920 × 1080 à 24 images/s, fondus, WebM VP9 (`out_range=tv`, `-color_range tv`) et MP4 H.264, muets, sous 25 Mio chacun.

**Les références** : de vrais modèles du jeu sur fond crème, rendus au studio (`.claude/studio/`) : le bâton mahina seul, son monument de l'âge 1, la place des danses mahina, le sabreur, deux mousses, le capitaine, un fort-épave, la grande pirogue double. À faire à la vague 2, rangées dans `.claude/maquettes-hud/pirates/` (hors dépôt). Leçon du vol des Ceioniens : Veo raccorde mal des plans faits à part et perd l'objet dès qu'il y a de l'action. Donc **peu de plans**, et le plan d'action part d'une image où le bâton est déjà dans la main du sabreur.

### Le vol (`STAFF_FILM` de la partie mahina, ≈ 10 s, deux plans)
1. **La place au clair de lune** (≈ 3,5 s) : la place des danses mahina la nuit, le bâton sur son paepae, sa pierre bleue qui luit, la lune ronde au-dessus du lagon. La brume commence à rouler sur l'eau. Bandeau : « Le bâton du fondateur · Planté le premier jour du village » (inchangé).
2. **Le vol** (≈ 7 s), image de départ : le sabreur tient déjà le bâton, devant le paepae, la brume tout autour, un navire rapiécé aux lanternes vertes dans le lagon derrière. Il court vers l'eau, la brume l'avale et se retire, le paepae est vide, la lune revient à moitié. Bandeaux : « Les Écumeurs surgissent de la brume · Ils emportent le bâton », puis « Le bâton est en Mer d'Ombre · Au-delà de l'arche, chez le capitaine Coque-Noire ».

Prompt de l'image fixe du plan 2 (à ajuster avec les références) : *Low-poly stylized 3D game scene at night, moonlit Polynesian-inspired village plaza with a small black basalt platform, a cartoon pirate with a grey-green patched canvas vest, a headscarf, an eye patch, pale green glowing eyes and a curved cutlass, holding a tall carved wooden orator's staff with black and red lashings, two feathers and a glowing blue stone on top, thick grey-green sea fog rolling in, a patched ramshackle ship with green lanterns in the lagoon behind, soft blue light, no villagers, no skulls, no tattoos, no national flags, no galleon.*

Prompt de l'animation : *The pirate runs toward the water carrying the staff, the fog swallows it and slowly withdraws, revealing the empty platform, the moon reappears through the mist. Slow camera, no cuts.*

**Le remplacement en direct** (`THEFT_PLAN`, s'il n'y a pas de film, ou s'il est illisible) : la place peut être loin de l'eau, donc pas de navire en direct. Les mêmes plans : `calm` (la vue descend vers le bâton, le ciel s'assombrit), `rift` devient la **brume** (un nuage gris-vert qui roule au sol, à la place de la faille, au même endroit), `demons` (un sabreur, un cogneur et un mousse sortent de la brume, le sabreur arrache le bâton et le brandit), `gone` (ils rentrent dans la brume, qui se dissipe). Sons : vagues et corne de brume au lieu de grondement et de rugissement.

### La traversée de l'arche (`PORTAL_FILM` de la partie mahina, ≈ 16 à 20 s, deux plans)
1. **L'arche** (8 s) : la grande pirogue double mahina, voile en pince de crabe, file vers l'arche de corail noir sur l'île au large. Le remous de brume s'allume dans l'arche. Bandeau : « L'arche s'éveille · Au-delà, le bâton volé ».
2. **La Mer d'Ombre** (8 s), image de départ : la pirogue sort de la brume sur une mer sombre. Récifs, épaves échouées, un fort-épave aux voiles noires et au drapeau de l'Arête et du Grappin au loin, la lune voilée. Fondu au noir de 1,2 s, d'où part le direct (`PORTAL_LIVE`, inchangé : « La Mer d'Ombre · La Passe de brume »).

**Le remplacement** (`PORTAL_FALLBACK`) : le même fondu, avec un tourbillon gris-vert et bleu nuit au lieu du violet, magenta et orange.

### La chute du capitaine : un film, puis le direct habillé
**Décision de l'auteur (11 déc. 2026)** : un film Flow ouvre la fin, puis la scène en direct (`END_PLAN`) se joue comme aujourd'hui, habillée. Il souhaite aussi « peut-être une vidéo pour la fin des deux royaumes » : **la vidéo de fin des Enfers des Ceioniens est souhaitée**, mais elle ne relève pas de ce chantier.

**Le film** (≈ 15 s, deux plans de 8 s collés par un fondu d'une demi-seconde, muet). Il se joue à la chute de la Grande Épave, à la place du plan `collapse`. **Le capitaine n'y paraît pas** : il est déjà tombé dans le jeu (phase 3 du combat), et Veo perd les personnages dès qu'il y a de l'action. Le bâton non plus : il revient en direct, sur la place.
1. **La Grande Épave sombre** (8 s). Image fixe : la Grande Épave la nuit sur son récif, coque noire de goudron, ponts superposés, voiles noires en lambeaux, lanternes vertes, drapeau de l'Arête et du Grappin, deux mâts-vigies autour du lagon intérieur, brume épaisse, la lune cachée. Animation : les mâts craquent et penchent, les lanternes s'éteignent l'une après l'autre, la coque se fend et glisse du récif dans le lagon à remous, la brume tourbillonne autour. Bandeau : « Le capitaine Coque-Noire est tombé · La Grande Épave sombre ».
2. **La lune revient** (8 s). Image fixe : le lagon plus calme, couvert de brume, des planches et des voiles qui flottent, le **bicorne du capitaine** qui dérive au premier plan (le seul signe de lui, cartoon, sans corps), la lune pâle derrière la brume. Animation : la brume se déchire et se retire vers l'horizon, la pleine lune paraît et se reflète dans l'eau, la caméra monte lentement vers elle, la lumière de lune envahit l'image. Bandeau : « La brume se lève · La lune revient sur la Mer d'Ombre ».

Prompt de l'image fixe du plan 1 (à ajuster avec les références : un rendu de la Grande Épave et d'un mât-vigie du jeu sur fond crème) : *Low-poly stylized 3D game scene at night, a huge patched shipwreck fortress with a black tarred hull and stacked decks stranded on a coral reef, tattered black sails, green lanterns, a flag with a white fish bone crossed with a grappling hook, two tall crow's-nest masts around an inner lagoon, thick grey-green fog, the moon hidden, cartoon mood, no people, no skulls, no national flags, no galleon.*

Prompt de l'animation du plan 1 : *The masts crack and lean, the green lanterns go out one by one, the black hull splits and slowly slides off the reef into the swirling lagoon, fog swirling around it. Slow steady camera, no cuts.*

Prompt de l'image fixe du plan 2 : *Low-poly stylized 3D game scene at night, a calm dark lagoon covered in grey-green fog, floating planks and torn black sails, a worn black bicorne hat drifting in the foreground, a pale full moon faintly visible behind the mist, no people.*

Prompt de l'animation du plan 2 : *The fog tears apart and drifts away toward the horizon, the full moon appears and reflects on the water, the camera slowly rises toward the moon until soft white moonlight fills the frame. No cuts.*

**L'enchaînement avec le direct** (rien ne doit gêner) :
- Le film finit sur un **fondu vers la lumière** (ajouté à l'encodage, comme le noir de la fin du portail), de la couleur du voile de lumière du plan `travel`. Le direct part alors de `travel` (le mécanisme existe déjà : `endShotStart`, qui saute les premiers plans quand la fin se lance de la surface). Le plan `collapse` n'est pas rejoué, puisque le film l'a montré.
- Pendant le film, la vue du jeu passe sous lui à l'état englouti (`HellView.startCollapse` posé d'un coup), pour qu'un retour aux ruines ou une partie reprise montre le même monde que le film.
- Sans film (fichier absent, illisible, lecture refusée, ou rien qui joue au bout de quelques secondes, comme `STAFF_FILM_WAIT`) : la fin d'aujourd'hui, `collapse` compris, habillée. Rien ne bloque.
- Lancée de la surface (partie quittée aux Enfers, voir [fin-du-royaume.md](fin-du-royaume.md)) : le film, puis le direct à partir de `portal`, comme aujourd'hui.
- La musique (« Egmont », scène `king`) commence avec le film et continue d'un seul tenant dans le direct, comme le vol et le portail partagent leur morceau. Bruitages calés sur le film : craquements, vagues, une dernière corne de brume qui s'éteint.
- Passer : comme les autres cinématiques, en deux temps. Passer le film mène au direct, qu'on peut passer à son tour.
- Une seule fois : `endSeen` est posé au lancement, comme aujourd'hui.
- Fichiers : `public/fin-mahina/` (WebM VP9 et MP4 H.264, 1920 × 1080, recette du début de la section 4).

**Le direct habillé** (`END_PLAN`, ce qui reste après le film) :
- `collapse` (seulement sans film) : la Grande Épave sombre, la mer monte au lieu de la lave, la brume se déchire, la lune reparaît.
- `travel`, `portal`, `isle` : inchangés, sauf le remous de brume qui s'éteint dans l'arche (l'explosion dorée reste).
- `village`, `staff` : la fête, puis le bâton qui remonte sur son monument, sous la lune.
- Bandeaux du direct : « L'arche s'éteint », « L'île est sauvée », « Le bâton du fondateur revient sur la place ». « Le capitaine Coque-Noire est tombé » passe dans le film (il reste dans le direct quand le film manque).

## 5. La musique et les textes

### La musique
Mêmes scènes (`theft`, `portal`, `hell`, `king`), un aiguillage par peuple. Morceaux libres de droits (CC BY ou domaine public, comme Kevin MacLeod), **instrumentaux**, avec de la mer dedans : percussions de bois, cordes graves, cuivres sourds, un peu de bizarrerie cartoon pour les Écumeurs. Pas de chant de marins européen ni de « shanty » à paroles. **Une sélection est proposée à l'auteur avant tout téléchargement**, comme pour la musique des âges 0 à 2 ([civ-polynesiens.md](civ-polynesiens.md), section 10). Le morceau de la fin (« Egmont », scène `king`) peut rester : il est neutre.

**La sélection à écouter** (11 déc. 2026, demandée par l'auteur) : dix morceaux de Kevin MacLeod (incompetech.com), aucun déjà utilisé dans le jeu. Licence lue sur incompetech : Creative Commons By Attribution 4.0 (CC BY 4.0), comme ses autres morceaux du jeu. Chaque mp3 répond, **rien n'est téléchargé**. Les morceaux n'ont pas été écoutés : le caractère vient des fiches du catalogue. Les pages de morceau se remplissent en JavaScript : les ouvrir dans un navigateur pour revoir la licence. Écartés : « Creeping to Ship » (mp3 introuvable), « Secret of Tiki Island » et « Spellbound » (voix), « Clash Defiant » (chœur, trop lourd).

| Moment | Morceau | Durée | Écouter | Caractère (d'après la fiche) |
|---|---|---|---|---|
| La Mer d'Ombre | « The Path of the Goblin King » | 3:26 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100873) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/The%20Path%20of%20the%20Goblin%20King.mp3) | cordes, flûte, clarinette, hautbois, célesta : sombre mais espiègle, boucle bien |
| La Mer d'Ombre | « Myst on the Moor » | 3:49 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600007) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Myst%20on%20the%20Moor.mp3) | percussions, marimba de verre, flûtes : la brume et la nuit, reste léger |
| La Mer d'Ombre (réserve) | « Comfortable Mystery » | 3:56 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100287) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Comfortable%20Mystery.mp3) | piano électrique seul, lent et étrange : à alterner avec les deux autres |
| Les combats | « Netherworld Shanty » | 3:15 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100138) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Netherworld%20Shanty.mp3) | accordéon, flûte irlandaise, kalimba, basson : petite marche cartoon et discordante, sans paroles malgré son titre |
| Les combats | « Celtic Impulse » | 2:38 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100297) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Celtic%20Impulse.mp3) | dulcimer, harpe, bouzouki, flûte : air folk entraînant, sans orchestre lourd |
| Les combats | « Darkling » | 2:50 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700050) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Darkling.mp3) | cordes, flûtes, percussions : poussé, boucle, pour le duel contre le capitaine |
| Les combats (réserve) | « Mischief Maker » | 3:22 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700009) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mischief%20Maker.mp3) | virginal, xylophone, batterie : le plus comique |
| Le vol et l'arche | « The Other Side of the Door » | 2:48 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100744) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/The%20Other%20Side%20of%20the%20Door.mp3) | harpe, hautbois, flûte, cordes : du mystère à l'élan. Recommandé : le seul qui contient la tension et le départ |
| Le vol et l'arche | « Hidden Agenda » | 2:15 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200102) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hidden%20Agenda.mp3) | violoncelles, basson, xylophone : le rôdeur de nuit, sans départ en mer (à enchaîner) |
| Le vol et l'arche | « Sneaky Snitch » | 2:17 | [page](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100772) · [mp3](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Sneaky%20Snitch.mp3) | hautbois, cordes, caisse claire : le vol le plus cartoon, sans départ en mer |

Pour le vol et l'arche, le passage d'environ 30 s qui va de la tension à l'élan est à repérer à l'oreille. Le choix fait, le crédit va dans `docs/audio.md` et l'écran des crédits, comme les autres morceaux de Kevin MacLeod.

### Les textes
Tous passent par `tr()` ou `localize`, la traduction anglaise dans `src/i18n/en/` ([traduction.md](traduction.md)). **Pas de « ; »** dans les textes du jeu, en français comme en anglais. L'aiguillage se fait comme les noms des troupes (`MAHINA_TROOPS`, `byCiv` de `src/i18n/data.ts`) : chaque phrase qui change a sa version mahina. Pas de remplacement mot à mot : le genre et les articles changent (« le roi » → « le capitaine », « la citadelle » → « la Grande Épave », « les Enfers » → « la Mer d'Ombre »).

Le lexique :

| Ceioniens | Mahina (FR) | EN |
|---|---|---|
| les Enfers | la Mer d'Ombre | the Shadow Sea |
| les démons | les Écumeurs | the Reavers |
| le roi démon, le roi des Enfers | le capitaine Coque-Noire | Captain Blackhull |
| le bâton du fondateur | le bâton du fondateur (inchangé, décision du 11 déc. 2026) | the founder's staff |
| le portail | l'arche | the arch |
| la faille, la terre gronde | la brume, la brume monte | the mist, the mist rises |
| la forteresse | le fort-épave | the hulk fort |
| la citadelle | la Grande Épave | the Great Hulk |
| le royaume démoniaque | le Repaire de Coque-Noire | Blackhull's Lair |
| la couronne du roi (trophée) | la cloche de la Grande Épave | the Great Hulk's bell |
| la forge infernale (récompense) | la forge des épaves (la récompense, à ne pas confondre avec l'embarcadère, le bastion ennemi qui remplace la forge des Enfers) | the wreck forge |
| « Le portail est éteint : la guerre est finie » | « L'arche est éteinte : la guerre est finie » | (même sens) |

Où sont les textes : environ 620 mentions de « démon », « Enfers » ou « bâton » dans une trentaine de fichiers (dont `sim/war.ts`, `ui/command.ts`, `main.ts`, `sim/hell.ts`, `sim/hellBase.ts`, `founderStaff.ts`, `staffCine.ts`, `portalCine.ts`, `kingdomEnd.ts`, `ui/kingdom.ts`, `ui/worldChoice.ts`, `ui/ways.ts`, `ui/portalChoice.ts`, `ui/tutorialChapters.ts`, `ui/warTips.ts`, `sim/objective.ts`, `world/hell.ts`). Beaucoup sont des commentaires : l'inventaire exact des textes affichés se fait au début de la vague 1. Le bouton rond « Les Enfers » du village (flamme) prend une voile. « Revoir la cinématique » joue le vol et la traversée des Mahina.

## 6. Ce qui ne change pas

- **Les règles** : zones, ouverture par l'âge (`ZONE_AGE`), conquête, garnisons, renforts, alertes, contre-attaques, front, reprise, adoucissement, base avancée et ses coûts, recrutement, passage direct, dons de l'arrivée, combat du capitaine (phases, invocations, tirs, plaques), récompenses de la victoire.
- **Les statistiques** : `DEMONS`, `SITES`, `demonStats`, `KingFight`, `hellBalance.ts`. Les tests d'équilibre (`equilibreBatailles`, `equilibreZone5`, `arriveeTardive`, `royaume`…) restent tels quels.
- **Le bonus** : le bâton repris donne exactement le même bonus (perk `staff`, `STAFF_YIELD` = 1,2 sur bois, pierre, minerai et briques), ni plus ni moins. Même moment du vol (`theftBeforePortal`), mêmes gardes, même « Passer ».
- **Les Ceioniens** : rien ne change chez eux.
- **La sauvegarde** : **aucun champ nouveau**. `World.staff` garde `home`, `stolen`, `back`. Les perks gardent `staff` et `hellking`. La faction, la base et le roi se sauvegardent comme aujourd'hui : ce sont les mêmes ids. Le dessin, les noms et la musique se choisissent au chargement d'après `world.civ`.
  - Une partie mahina **déjà aux Enfers** se recharge en Mer d'Ombre, au même endroit, avec les mêmes Écumeurs en vie. Les films déjà vus ne se rejouent pas (`intro = 'seen'`, `World.staff` déjà `stolen`), ni la fin (`endSeen`).
  - La relique reste le bâton : une partie mahina le voit seulement redessiné en bâton d'orateur, sur un monument mahina. Son nom, son icône et son état ne changent pas.
  - Toutes les clés de cache des formes (unités, bastions, décor, monument) portent le peuple, comme `geoOf` et `wallShape` de la base mahina.

## 7. L'inventaire et les vagues

Chaque vague se fait sur la branche du chef de chantier, se fusionne seule et laisse le jeu jouable (une partie mahina sans la vague garde les Enfers d'aujourd'hui). Chaque vague finit avec `npx tsc --noEmit` et `npx vitest run` verts, sa planche montrée à l'auteur, une seconde passe de détails, et tout commité.

**Vague 1 : le récit et la relique**
- Le bâton d'orateur sculpté de la partie mahina (un modèle, même taille et même pied que le bâton de tous) et ses six monuments mahina, avec leurs six états vides (`founderStaff.ts`, `STAFF_FOOT`, `STAFF_SLOTS` vérifiés en jeu). L'icône du bâton (`staffIcon.ts`) ne change pas.
- Tous les textes du récit en version mahina, français et anglais : grand choix, onglet « Grands choix », carte du portail, bannières, frise, objectif, infobulles, nouvelles du combat, noms des unités, des zones et des bastions, tutoriel « Les Enfers », écran de la victoire, bandeaux des trois cinématiques (le direct seulement, les films à la vague 5).
- Un test : dans une partie mahina, aucun texte affiché du récit ne dit « démon », « Enfers », « roi démon », « faille » ou « portail » (et pas de « ; »). « Bâton » reste. Un test de sauvegarde : une partie mahina aux Enfers se recharge à l'identique.
- Critère de fin : une partie mahina du grand choix à la victoire ne parle plus que des Écumeurs et du bâton. Planche des six monuments, le bâton mahina à côté du bâton de tous.

**Vague 2 : l'équipage**
- Les onze Écumeurs (`pirateParts` à côté de `demonParts`, mêmes pièces articulées, mêmes pivots, mêmes `SCALE` et `CAP`), leurs projectiles (grappin du lanceur, boulet du canon du capitaine et des postes de guet), les flaques de goudron et les sons (corne de brume, vagues).
- Le vol en direct (`StaffStage`) : la brume au lieu de la faille, le trio d'Écumeurs.
- Les images de référence pour les films (section 4).
- Critère de fin : planche des onze unités avec deux soldats mahina pour l'échelle (vérifier qu'aucun Écumeur ne se lit comme un peuple réel), une bataille de la zone 1 vue en jeu, images par seconde d'une grosse bataille (moyenne, part sous 50 et sous 30, pire 1 %) égales à celles des démons.

**Vague 3 : les bastions et l'arche**
- Poste de guet, embarcadère, fort-épave et ses cinq ornements de zone, mât-vigie, Grande Épave (`hellSites.ts`).
- L'arche de corail noir et son remous sur l'île, la contamination en brume et algues noires, le fondu de remplacement du portail.
- La frise : sept médaillons et la bannière à l'Arête et au Grappin (`public/icons/hell/`, version mahina), à faire dans ChatGPT au style minimaliste des dioramas, découpés par `.claude/decoupe-enfers.py`.
- Critère de fin : planche des bastions par zone, frise vue aux trois tailles d'écran (1366 × 768, 1280 × 720, 1024 × 768).

**Vague 4 : la Mer d'Ombre**
- Le sol, l'eau à remous, les falaises de récif, les passerelles, le ciel de nuit sous la brume, la lumière (`hellView.ts`), la brume des zones fermées.
- Le décor (`HellDecor`) et les petites bêtes (`HellCritters`), en face de la table de la section 3.
- La chute habillée : la Grande Épave qui sombre, la mer qui monte, la lune qui revient (`HellView.startCollapse`, `kingdomEnd.ts`), le monde englouti d'une partie reprise.
- Critère de fin : captures des sept zones, images par seconde aux Enfers d'une partie mahina contre la même partie européenne (pas plus de quelques images de moins).

**Vague 5 : les films et la musique**
- Les films faits par l'auteur dans Flow (vol, traversée et chute), branchés dans des dossiers à eux (`public/vol-mahina/`, `public/portail-mahina/`, `public/fin-mahina/`), le départ du direct de la fin à `travel` après le film, leurs bandeaux et bruitages recalés (`STAFF_FILM`, `PORTAL_FILM` par peuple), tests des bandeaux dans la durée.
- La musique choisie par l'auteur sur la sélection, par scène.
- Critère de fin : un essai complet en jeu, son coupé (skill `essai-en-jeu`), du vol à la victoire, dans une partie mahina, et une partie européenne qui n'a pas bougé.

## 8. Les questions à trancher par l'auteur

1. **Qui sont les pirates ?** **Tranché par l'auteur le 11 déc. 2026 : des humains**, pas des crustacés (ma recommandation). Un équipage inventé, mêlé, venu de nulle part, un peu cartoon, avec les mêmes garde-fous (section 2).
2. **La relique** : **tranché par l'auteur le 11 déc. 2026 : « on garde le bâton »**. Ma recommandation était la pagaie du fondateur. La relique reste le bâton du fondateur, dessiné en bâton d'orateur sculpté dans une partie mahina, et le chef le plante dans le sable à la fin du plan 2 de l'ouverture mahina.
3. **Le portail et la fin** : **tranché par l'auteur le 11 déc. 2026 : on les habille** (traversée de l'arche refaite, chute en direct habillée). Ils ne restent pas neutres, contrairement à ce que disait [civ-polynesiens.md](civ-polynesiens.md) le matin même.
4. **Les noms** : **tranché pour le capitaine le 11 déc. 2026** (« Capitaine Coque-Noire, pas mal ») : le nom reste, pour un capitaine humain, d'après la coque noire de son navire. La Mer d'Ombre, les Écumeurs et la Grande Épave restent tant que l'auteur ne dit rien contre, comme les noms des zones et des unités des sections 2 et 3.
5. **La chute du capitaine** : **tranché par l'auteur le 11 déc. 2026 : un film Flow**, joué avant la scène en direct, qui reste habillée (ma recommandation était le direct seul). Scénario et plans en section 4. Il souhaite aussi une vidéo de fin pour les Enfers des Ceioniens, hors de ce chantier.
6. **Quand ouvrir le peuple à tous ?** **Tranché par l'auteur le 11 déc. 2026** : on ouvre les Mahina à tous les joueurs (`CIV_OPEN`) **au plus tôt après la vague 1**, comme je le recommandais. Les vagues 2 à 5 arrivent ensuite comme un bonus.
7. **La musique** : **l'auteur veut écouter avant de choisir** (11 déc. 2026). La sélection, avec un lien d'écoute par morceau, est en section 5. Ma recommandation : « The Path of the Goblin King » et « Myst on the Moor » pour la Mer d'Ombre, « Netherworld Shanty » et « Darkling » pour les combats, « The Other Side of the Door » pour le vol et l'arche, et garder « Egmont » pour la fin.
8. **Le trophée et la récompense** : **tranché par l'auteur le 11 déc. 2026**, comme je le recommandais : **la cloche de la Grande Épave** (la cloche du navire du capitaine) à la place de la couronne du roi sur la place, et **la forge des épaves** à la place de la forge infernale, mêmes effets. La forge des épaves est la récompense du village. L'embarcadère, lui, est le bastion des Écumeurs qui remplace la forge des Enfers. Les deux noms restent.

## 9. Les retours de l'auteur
(à remplir à la validation de la bible, puis à chaque vague)

- 11 déc. 2026, la relique (question 2) : « on garde le bâton ». Pas de pagaie : le bâton du fondateur reste, dessiné en bâton d'orateur sculpté, planté dans le sable par le chef à la fin du plan 2 de l'ouverture mahina. Les sept autres questions attendent.
- 11 déc. 2026, les pirates (question 1) : des **humains**, plus des crustacés. Un équipage inventé, mêlé, venu de nulle part, un peu cartoon, jamais lisible comme une colonisation (ni galion, ni pavillon d'un pays réel, pas de crâne, pas de tatouage recopié, aucun animal respecté par les Polynésiens chez les méchants).
- 11 déc. 2026, le portail et la fin (question 3) : on les habille, ils ne restent pas neutres.
- 11 déc. 2026, les noms (question 4) : « Capitaine Coque-Noire, pas mal ». Le nom reste, pour un capitaine humain nommé d'après la coque noire de son navire. Les autres noms restent tant qu'il ne dit rien contre.
- 11 déc. 2026, la musique (question 7) : il veut écouter avant de choisir. Une sélection de morceaux composés par des gens, libres de droits, avec un lien d'écoute chacun, est en section 5. Rien n'est téléchargé.
- 11 déc. 2026, la chute du capitaine (question 5) : une vidéo Flow, jouée avant la scène en direct, qui reste habillée (section 4). Il veut « peut-être une vidéo pour la fin des deux royaumes et de l'arc pirate » : celle des Enfers des Ceioniens est souhaitée, hors de ce chantier.
- 11 déc. 2026, l'ouverture du peuple (question 6) : les Mahina s'ouvrent à tous au plus tôt après la vague 1.
- 11 déc. 2026, le trophée et la récompense (question 8) : la cloche de la Grande Épave et la forge des épaves, mêmes effets.
