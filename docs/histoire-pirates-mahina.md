# L'archipel des Mahina : les Écumeurs de Port-Épave (la bible)

> Fichiers (rien n'est codé : cette bible prépare le chantier) : ce qu'il faudra habiller, `src/sim/diplomacy.ts` (`peopleName`, `isleName`, `People`), `src/sim/saga.ts` (les chapitres, inchangés), `src/sim/campaign.ts`, `src/sim/rivalBattle.ts`, `src/sim/islandGames.ts`, `src/sim/isleMissions.ts`, `src/sim/peoples.ts`, `src/ui/diploChoice.ts` (cartes, blasons `crest`, `pirateCrest`), `src/ui/peoples.ts`, `src/sim/diploRoad.ts`, `src/world/archipelago.ts`, `src/world/rivalTown.ts`, `src/world/townCampaign.ts`, `src/render/townModels.ts`, `src/render/models/townWar.ts`, `src/render/townRuins.ts`, `src/render/rivalTowns.ts`, `src/render/peopleSoldiers.ts`, `src/render/navalConflict.ts`, `src/render/models/ourShips.ts` (`pirateLook`), `src/render/models/civShips.ts`, `src/voyageStage.ts` (le survol en direct), `src/i18n/en/finales.ts`, `src/i18n/en/fleet.ts`
> Voir aussi : [civ-polynesiens.md](civ-polynesiens.md) (le peuple), [diplomatie.md](diplomatie.md) (le conflit des deux îles, qu'on habille), [iles.md](iles.md) (les villes de décor), [grand-choix.md](grand-choix.md) (« Explorer le monde »), [flotte.md](flotte.md) (les batailles navales, l'escorte contre les pirates), [trafic.md](trafic.md) (le conflit vivant), [expeditions.md](expeditions.md) (les visites sur les îles), skill `nouvelle-civilisation`

**État** (11 déc. 2026) : bible **réécrite** après un malentendu, **à valider par l'auteur**. Ses mots : « on laisse les enfers tels quels et au lieu d'avoir le conflit entre les deux îles, là on met les pirates avec une île de pirates et tout, et une aventure comme le conflit des deux îles ». La première version habillait les Enfers (la Mer d'Ombre) : elle est abandonnée, voir les sections 8 et 9. La grande question à trancher d'abord : deux voies ou une seule (section 8, question 1).

**La règle** : que du bonus, jamais de malus. Dans une partie mahina, la branche « Explorer le monde » ne mène plus aux deux îles rivales (Sablais et Jadéens) mais à **une île de pirates et à une île amie**, avec une aventure de la même ampleur : **les mêmes règles de fond, les mêmes chapitres, les mêmes conditions d'âge, les mêmes batailles, les mêmes chiffres**. Tout est habillage. Le code garde ses noms (`diplo`, `rival`, `ally`, `People` `orient` et `asie` comme places sur la carte). Les Ceioniens gardent les Sablais et les Jadéens, rien ne change pour eux. **Les Enfers ne changent pas** : le vol du bâton par les démons, le portail, les zones et la fin sont les mêmes chez les Ceioniens et chez les Mahina.

## 0. L'idée en une phrase

**Au-delà de l'horizon, les Mahina retrouvent les Marama, les descendants d'une pirogue perdue le jour de la fondation. Leurs cousins vivent sous la menace des Écumeurs, des pillards de mer réunis à Port-Épave autour du capitaine Coque-Noire. Les Mahina les aident : par la guerre, jusqu'à la chute de Port-Épave, ou par la paix, jusqu'à la Grande Régate des trois peuples.**

Pourquoi ça colle au peuple : les Mahina sont des navigateurs. Retrouver des cousins de l'autre côté de la mer est le récit des grands voyages polynésiens, sans en recopier aucun. L'ennemi vient de la mer, là où les Mahina sont chez eux. Les Marama portent l'autre nom de la lune (Mahina en hawaïen, Marama en maori) : deux peuples de la même lune.

## 1. Ce qui remplace quoi

| Aujourd'hui (Ceioniens) | Mahina (à faire) |
|---|---|
| Deux îles rivales, en guerre l'une contre l'autre | **L'île des Marama** (amie, cousine) et **l'île des Écumeurs** (les pirates), qui pillent les Marama. Mêmes places sur la carte, mêmes zones, même générateur |
| Les Sablais (île sèche, `orient`) | **Les Écumeurs**, sur l'île sèche et rocheuse (la limite de leur zone est une arête, comme aujourd'hui) |
| Les Jadéens (île humide, `asie`) | **Les Marama**, sur l'île humide (la limite de leur zone est une ria, comme aujourd'hui) |
| La carte du choix de l'allié (obligatoire, définitif) | selon la question 1 : une carte de rencontre (« Nos cousins les Marama ») qui fait d'eux l'allié, ou le choix du camp comme aujourd'hui |
| La paix ou la guerre avec le rival | la guerre aux Écumeurs, ou la paix avec eux (les amadouer, question 1) |
| Les trois chapitres (Médiéval, Industriel, Moderne) | les mêmes, mêmes étapes, mêmes conditions d'âge, titres habillés (section 2) |
| La concession chez l'allié | la concession chez les Marama, mêmes bâtiments, au style mahina |
| La tête de pont chez le rival | la tête de pont sur l'île des Écumeurs, mêmes bâtiments, à nos couleurs |
| La campagne de l'île rivale (débarquement, port, tour du rempart, sorties, assaut) | la campagne de Port-Épave, mêmes batailles, mêmes chiffres |
| La bataille des deux îles | la bataille de Port-Épave, le chef est le capitaine Coque-Noire |
| La paix des vainqueurs (reconstruire ou le tribut) | « Faire d'eux des marins » (reconstruire) ou « Rendre les prises » (le tribut), mêmes effets |
| Les Jeux des îles | **la Grande Régate des îles**, mêmes étapes, mêmes effets |
| Les batailles navales (le bras de mer, le blocus, l'escorte du convoi) | les mêmes, contre la flotte des Écumeurs. L'escorte se bat déjà contre des pirates : chez les Mahina, ce sont ceux de Coque-Noire |
| Les visites sur les îles (la foire, les maîtres artisans, l'espionnage du port, les semences) | les mêmes, habillées (section 2) |
| Les villes de décor (mosquée, pagode) | **le village des Marama** (les modèles mahina, dans le plan des villes) et **Port-Épave** (modèles neufs, section 3) |
| Le conflit vivant en mer (escarmouches, incursions, commerce, patrouilles) | les mêmes : navires pirates contre pirogues des Marama, barques de pillards sur leurs plages |
| Le panneau « Peuples » | deux fiches, les Marama et les Écumeurs, mêmes humeurs, mêmes gestes |
| Le survol de l'arrivée (l'île d'Orient, l'île d'Asie, les flottes) | l'île des Marama, l'île des Écumeurs, les pirogues contre les voiles noires (section 5) |
| L'obélisque de la victoire | la cloche de la Grande Épave sur son portique (question 6) |
| Le monument de la concorde, l'ambassade | inchangés dans leurs règles et leurs modèles (la concorde est déjà recolorée dans une partie mahina). Leurs textes disent le pacte de la passe |
| Le cosmodrome chez l'allié | chez les Marama |

## 2. Le récit

### L'arrivée
« Explorer le monde » : la carte s'agrandit, le film de la traversée (refait pour les Mahina par une autre session) puis le survol en direct (section 5). Le survol fini, la carte de la rencontre s'ouvre : les Marama accueillent les Mahina sur leur plage. Ils racontent que leurs ancêtres sont partis avec ceux des Mahina, qu'une tempête a écarté une pirogue de la flotte, et qu'elle a fondé leur île. Depuis des lunes, les Écumeurs de Port-Épave volent leurs pirogues, leurs filets et leurs perles. Bannière : « Une alliance ! · Les Marama sont nos cousins ».

Puis, comme aujourd'hui, le chapitre « L'or des voisins » du tutoriel : un port chez soi, un port et un comptoir chez les Marama.

### Les Écumeurs
Des pillards de mer, venus de tous les rivages, réunis autour du capitaine Coque-Noire dans une ville faite d'épaves, Port-Épave. Ils ne prennent que des choses : des pirogues, des filets, des perles, des cordages, jamais des gens. Ils sont cartoon, un peu ridicules, jamais effrayants pour de vrai (section 4). Sur la voie de la paix, ils peuvent devenir des marins honnêtes : c'est la fin heureuse des deux voies.

### La voie de la guerre (mêmes étapes que la guerre d'aujourd'hui)

| Âge | Titre | Étapes |
|---|---|---|
| Médiéval | « La tête de pont » | les éclaireurs de nuit sur la plage des Écumeurs, la bataille du bras de mer contre leur flotte, le débarquement, tenir le camp (la première sortie des Écumeurs repoussée) |
| Industriel | « Les avant-postes » | le blocus de Port-Épave, la prise du carénage (le port), la tour de guet du rempart (un grand mât de hune), le fort dans la tête de pont |
| Moderne | « La chute de Port-Épave » | la ville de garnison, puis la bataille de Port-Épave : le passage, les remparts de coques, la Grande Épave où le capitaine Coque-Noire se bat (le chef de la bataille, `warlord`), son cri (une corne de brume), sa garde qui se rend |

La victoire : « Port-Épave est tombée », la flotte des Marama salue. La dernière carte : **« Faire d'eux des marins »** (reconstruire : la ville se relève en port honnête, un peu d'or chaque jour, les Écumeurs passent Neutres puis Amicaux) ou **« Rendre les prises »** (le tribut : ils rendent ce qu'ils ont volé, doublé, la ville reste en ruine plus longtemps, ils restent Méfiants). Mêmes chiffres qu'aujourd'hui.

### La voie de la paix (mêmes étapes que la paix d'aujourd'hui)

| Âge | Titre | Étapes |
|---|---|---|
| Médiéval | « Le pacte de la passe » | l'escorte du premier convoi des Marama (contre les Écumeurs), les émissaires (on parle à Coque-Noire sur la plage de Port-Épave, sur un îlot ou à bord), la trêve (le pacte : les Écumeurs ne pillent plus les Marama) |
| Industriel | « Le commerce des trois îles » | le port marchand partagé chez les Marama, puis deux des trois maisons communes |
| Moderne | « La Grande Régate des îles » | la candidature, le site de la Régate, le chantier, l'accueil, les épreuves (la course des pirogues doubles, la course sur le récif, la lutte), la cérémonie (le défilé des trois flottes : les nôtres, les pirogues des Marama, les navires des Écumeurs pavoisés), puis la dernière carte : « Le traité des îles » ou « L'union des îles » |

La cinématique de la trêve : « Le pacte de la passe · Coque-Noire a juré de laisser les Marama en paix », les flottes se saluent, la fête des trois peuples au village.

### Les visites sur les îles (mêmes effets, mêmes quatre visites proposées)

| Visite (id) | Aujourd'hui | Mahina |
|---|---|---|
| `isleFair` | la foire de nos alliés | la fête des Marama sur leur place des danses (troquer des étoffes, parier aux osselets) |
| `isleSmiths` | chez leurs maîtres artisans | chez leurs maîtres navigateurs (le savoir-faire garde son effet sur l'équipement) |
| `isleSpy` | espionner leur port | espionner le carénage de Port-Épave |
| `isleSeeds` | le secret de leurs jardins (acheter ou voler) | la carte des récifs des Écumeurs (l'acheter ou la voler), même dilemme, même effet sur les champs |

Les quatre visites retirées restent retirées. Leurs textes ne sont donc pas à habiller.

## 3. Les deux îles

### L'île des Marama
Une île haute et verte, son lagon, sa ville de décor **en modèles mahina**, posés sur le plan des villes (`townPlan`, le même squelette) : pas de modèles neufs à dessiner, seulement l'aiguillage et les tailles de lots. Ils se distinguent des Mahina par leur blason (question 4) et par la couleur de leurs voiles et de leurs ligatures.

| Lot du plan | Chez les Marama |
|---|---|
| le temple, au centre | le marae (le lieu de culte mahina de l'âge) |
| le palais, sur le point haut | la résidence du grand chef (les trois gradins de basalte et les deux poteaux gardiens) |
| le marché | la place des danses, puis le marché couvert, puis le marché du lagon |
| le port | le port des pirogues de l'âge |
| les remparts, les tours, les portes | la palissade du pā et ses plates-formes de combat, puis les murs de la base mahina |
| les maisons | les maisons mahina de l'âge (douze variantes) |
| les champs | les tarodières |
| les repères des âges récents | les bâtiments mahina du même rôle (usine, gare, tour, arcologie-récif) |

Les lots de la campagne chez l'allié (poste de garde, ponton, pont, faubourg, quartier moderne, avenue, mât aux trois drapeaux) au style mahina.

### L'île des Écumeurs : Port-Épave
Une île sèche, rocheuse, ses criques, et Port-Épave, une ville faite de navires échoués et de morceaux de coques. **Modèles neufs**, au même plan et aux mêmes budgets que les villes de décor ([iles.md](iles.md)), avec leurs états de ruine et de reconstruction (`townRuins.ts`).

| Lot du plan | À Port-Épave |
|---|---|
| le palais, sur le point haut | **la Grande Épave** : un grand navire de toutes les époques échoué sur la colline, ponts superposés, coque noire de goudron, voiles noires en lambeaux, lanternes. Le palais du capitaine Coque-Noire |
| le temple, au centre | la place des prises : une estrade à criée sous un portique de mâts, la grande cloche de Port-Épave, des tas de butin (caisses, cordages, filets, tonneaux) |
| le marché | le marché aux prises : étals sous des voiles tendues, un treuil, une balance |
| le port | le carénage : des navires couchés sur la grève, échafaudages, cabestans, quai de planches |
| les remparts | une palissade de bordages et de mâts plantés, chemin de ronde de planches |
| les tours | des mâts de hune plantés, leur nid-de-pie et une lanterne |
| les portes | une porte faite de deux proues dressées l'une contre l'autre, sans figure de proue sculptée d'un peuple réel |
| les maisons | des cabanes faites de morceaux de coques (bordages, sabords, une poupe retournée en toit), du linge, des lanternes vertes |
| les ateliers | voilerie, corderie, forge de ferraille |
| les champs | des potagers clos de filets, des chèvres |

**Par âge** (la ville suit l'âge du village, au moins le Médiéval, comme aujourd'hui) :
- **Médiéval** : bois, toile, cordages, lanternes à huile ;
- **Industriel** : tôle rivetée, chaudières récupérées qui fument, une grue de mât de charge ; la gare devient un funiculaire de chargement vers le carénage, l'usine un chantier de démolition de navires ;
- **Moderne** : conteneurs empilés en maisons, coques d'acier rouillé, projecteurs ; le gratte-ciel devient une tour de conteneurs ;
- **Futuriste** : ferraille et néon vert pâle, drones de récupération ; l'arcologie devient une cité-épave, un empilement de coques sous une voile solaire rapiécée.

Les lots de la campagne chez le rival en guerre (bastions, batterie du quai, casemates, canons, barbelés, radar) faits d'épaves : bastions de tonneaux et de bordages, canons de toutes les époques, casemates dans des coques retournées, radar sur un mât de la Grande Épave. Vaincue, Port-Épave passe par la ruine puis la reconstruction comme aujourd'hui. Sur « Faire d'eux des marins », la ville relevée prend nos drapeaux et des filets de pêche.

## 4. Les Écumeurs

**Décision de l'auteur (11 déc. 2026, transposée)** : les pirates sont **humains**, et le capitaine s'appelle **Coque-Noire**.

### Qui ils sont
Un équipage **humain, inventé, mêlé**, venu de tous les rivages. Ils ne viennent d'aucun pays et ne ressemblent à aucun peuple réel : leurs habits sont **faits de voiles rapiécées gris-vert et de cordages goudronnés**, et ils portent du **butin dépareillé** en guise d'armure (une casserole en casque, un seau, un bout de coque en bouclier). Ils sont **cartoon**, comme les démons : grosses bottes à revers, têtes rondes, nez forts, barbes en broussaille et moustaches, ventres ronds ou silhouettes en fil de fer, gestes larges. Leurs peaux sont de tons variés et mêlés, sans traits pris à un peuple réel. Plus de brume surnaturelle ni d'yeux qui luisent : ce ne sont plus des créatures d'un autre monde, mais des pillards qu'on peut combattre ou ramener à la raison.

Leur nom : **les Écumeurs** (EN « the Reavers »). Leur ville : **Port-Épave** (EN « Wreckport »). Leur chef : **le capitaine Coque-Noire** (EN « Captain Blackhull »), nommé d'après la coque noire de goudron de son navire, **la Grande Épave**, échouée sur la colline et devenue son palais.

### Ce qu'on évite (les garde-fous de la première version, gardés)
- **La colonisation** : pas de galion à croix, pas d'uniforme ni de tricorne de marine, pas de conquistador, pas de mousquet de conquête, pas de pavillon d'un pays réel, pas de chaînes sur des gens, pas de verroterie ni de « troc » de dupes, pas de mission. Les Écumeurs ne s'installent pas chez les Marama : ils pillent et repartent.
- **Pas d'enlèvement** : ils volent des choses, jamais des gens. Aucune scène de captifs.
- **Un « mélange » fait de costumes réels** : pas de turban, de kimono, de coiffe de plumes, de sombrero, de pareu ni de tapa chez les Écumeurs. Tout ce qu'ils portent vient de la mer : toile de voile, cordage, filet, goudron, butin de métal.
- **Les animaux respectés des Polynésiens** : aucun requin, tortue, raie, baleine, anguille ou pieuvre chez les méchants, ni en dessin, ni en mascotte, ni sur le drapeau, ni en trophée. Pas de harpon (il rappelle la chasse à la baleine).
- **Les clichés de pirate** lourds : pas de rhum ni de bouteille, pas de crâne sur le drapeau, pas de planche, pas de perroquet, pas de jambe de bois ni de crochet. Un bandeau sur l'œil et un foulard suffisent.
- **Le macabre** : pas d'os, pas de cages pendues. Les vaincus tombent et disparaissent comme les soldats des autres peuples.
- **Les tatouages recopiés** : aucun chez les Écumeurs. Chez les Mahina et les Marama, seulement les frises génériques de la bible du peuple.

### Le drapeau et le blason
Noir délavé, rapiécé, frangé. **Une arête de poisson blanche croisée avec un grappin** (« l'Arête et le Grappin »). Pas de crâne. C'est leur blason (`crest`) dans les cartes et le panneau « Peuples », et le drapeau de leurs navires et de Port-Épave. Le blason pirate de l'escorte (`pirateCrest`) devient celui-là dans une partie mahina.

### Les soldats (rôles de `peopleSoldiers.ts`, une tenue par âge, mêmes statistiques)
Dans les batailles, un ennemi prend la forme de notre troupe du même âge (`foeOf`) avec la tenue de son peuple : seuls le dessin et le nom changent.

| Âge | Au corps à corps | Au tir |
|---|---|---|
| Médiéval | sabreur : gilet de toile goudronnée, large ceinture, sabre courbe, une poêle en bouclier | lanceur de grappins : chapeau mou, rouleau de corde, il fait tournoyer un grappin (le projectile reste celui du moteur, seul le dessin change) |
| Industriel | cogneur : maillot rayé gris, bras énormes, une clé de chaudière | tireur au tromblon : manteau de toile cirée, tromblon évasé (pas de fusil d'une armée réelle) |
| Moderne | docker en ciré gris-vert, gilet de liège, casque de chantier, gaffe | lanceur d'amarres : fusil lance-amarre de sauvetage, lunettes de plongée sur le front |
| Futuriste | exo-armure de ferraille rivetée, néon vert pâle | canon à rivets sur l'épaule, masque de soudeur |

**Le capitaine Coque-Noire**, le chef des batailles (`warlord`, `CHIEF_HP`, `EPIC_CHIEF`) : le plus grand de tous, cartoon. Long manteau taillé dans des voiles noires goudronnées, bicorne usé (pas de tricorne) à plume grise, barbe noire tressée de cordelettes et de petites lanternes, **un petit canon sanglé sur l'épaule**, un grand sabre. Le même à tous les âges : c'est sa silhouette qu'on reconnaît. Son cri, à mi-vie : il souffle dans une corne de brume.

**Les Marama** au combat, nos alliés : les troupes mahina de l'âge (frondeurs, guerriers, puis les formes communes), avec la couleur des Marama.

### La flotte
- **Les navires des Écumeurs** (les batailles navales, le conflit vivant, l'escorte) : des **épaves rafistolées**, une coque faite de morceaux de plusieurs coques, voiles rapiécées grises et brunes, lanternes, le drapeau de l'Arête et du Grappin. Par âge, comme les navires des peuples : brigantin rapiécé (Médiéval), vapeur de tôle dépareillée à roues (Industriel), vedettes rouillées (Moderne), hydroglisseurs de ferraille et drones de récupération (Futuriste). Aucune silhouette de navire de conquête reconnaissable. Le caravelle et le boutre aux voiles noires de l'escorte d'aujourd'hui (`pirateLook`) deviennent le brigantin rapiécé.
- **Les navires des Marama** : les navires de guerre mahina (`civWarship` : pirogue double de guerre, vapeur à balancier, catamaran à moteur), voiles et coques à leurs couleurs.

## 5. La cinématique d'arrivée, les textes, la musique

### La cinématique d'arrivée
**Le film** de la traversée est l'affaire de la session qui refait les cinématiques mahina (`src/ui/voyage.ts`, `src/voyageCine.ts`) : il faut seulement qu'il finisse en mer, sans montrer d'île, pour que le survol prenne la suite.

**Le survol en direct** (`VOY_ACT2`, mêmes durées, `voyageStage.ts`), trois plans :
1. **L'île des Marama** (7 s) : la ville vue de la mer, du marae vers le port des pirogues, d'où sortent deux pirogues doubles. Bandeau : « Une île sœur · Les Marama, nos cousins de la pirogue perdue ».
2. **L'île des Écumeurs** (7 s) : Port-Épave vue de la mer, de la Grande Épave sur sa colline vers le carénage, d'où sortent deux navires rapiécés. Bandeau : « Port-Épave · Le repaire du capitaine Coque-Noire ».
3. **Les flottes** (7 s) : trois pirogues des Marama et trois navires des Écumeurs s'avancent les uns vers les autres au milieu du bras de mer. Bandeau : « Les pirogues contre les voiles noires · Les Écumeurs pillent nos cousins ».
4. **Le retour** au village, sans bandeau.

Pas de film Flow pour les pirates dans un premier temps (question 7).

### Les textes
Tous passent par `tr()` ou `localize`, l'anglais dans `src/i18n/en/` ([traduction.md](traduction.md)). **Pas de « ; »**, en français comme en anglais. Les textes de l'archipel nomment les peuples par `peopleName` et `isleName` : beaucoup changeront seuls. Les autres (cartes, feuille de route, bannières, nouvelles des batailles, Jeux, imprévus de la diplomatie) ont leur version pirate, choisie d'après la distribution de l'archipel (section 6), pas d'après le peuple joué.

| Aujourd'hui | Mahina (FR) | EN |
|---|---|---|
| les Sablais, l'île des Sables | les Écumeurs, l'île des Écumeurs | the Reavers, the Reavers' Isle |
| les Jadéens, l'île de Jade | les Marama, l'île de Marama | the Marama, Marama Isle |
| le conflit des deux îles | les Écumeurs de Port-Épave | the Reavers of Wreckport |
| la ville rivale, le palais | Port-Épave, la Grande Épave | Wreckport, the Great Hulk |
| le chef rival | le capitaine Coque-Noire | Captain Blackhull |
| la bataille des deux îles | la bataille de Port-Épave | the battle of Wreckport |
| le port de l'île de Jade (bataille) | le carénage de Port-Épave | the Wreckport careenage |
| la tour du rempart | le mât de guet du rempart | the rampart lookout mast |
| la trêve des deux îles | le pacte de la passe | the Pact of the Pass |
| les Jeux des îles | la Grande Régate des îles | the Great Island Regatta |
| reconstruire leur ville, le tribut | faire d'eux des marins, rendre les prises | make sailors of them, return the plunder |

Où sont les textes : `ui/diploChoice.ts`, `sim/diploRoad.ts`, `sim/peoples.ts`, `ui/peoples.ts`, `ui/ways.ts`, `sim/isleMissions.ts`, `sim/missions.ts` (`envoys`, `truce`, `allywar`, `gamesBid`), `sim/events.ts` (imprévus de la diplomatie), `sim/islandGames.ts`, `sim/navalBattle.ts`, `main.ts` (bannières), `voyageCine.ts` (bandeaux du survol). L'inventaire exact se fait au début de la vague 1.

### La musique
Rien d'obligatoire : les batailles de l'archipel et la trêve gardent leurs morceaux. Si l'auteur veut un air pirate pour les batailles contre les Écumeurs, la sélection de la première version reste bonne (Kevin MacLeod, CC BY 4.0, rien de téléchargé) : « Netherworld Shanty » (accordéon, flûte, marche cartoon sans paroles) et « Celtic Impulse » (air folk entraînant) pour les batailles, « Mischief Maker » en réserve. Liens d'écoute : [Netherworld Shanty](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Netherworld%20Shanty.mp3), [Celtic Impulse](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Celtic%20Impulse.mp3), [Mischief Maker](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mischief%20Maker.mp3).

## 6. Ce qui ne change pas, et la sauvegarde

- **Les Enfers** : rien ne change, chez personne (le vol du bâton par les démons, le portail, les zones, le roi, la fin, le bonus). Le bâton des Mahina reste dessiné en bâton d'orateur sculpté, comme le dit la bible du peuple ([civ-polynesiens.md](civ-polynesiens.md)) : c'est l'affaire de ce chantier-là, pas de celui-ci.
- **Les règles et les chiffres de l'archipel** : chapitres (`sagaSteps`), conditions d'âge (`chapterItem`), arrivée tardive, bac à sable, campagne, batailles (`OURS`, `FOES`, `EPIC_*`, `CORPS`, `RAID_*`), batailles navales, avantages des visites (`BOON_MAX`), risque des pourparlers, Jeux (`DELIVERIES`, `HOST_DAYS`, l'or), paix des vainqueurs, tribut, concession et tête de pont, cosmodrome. Les tests d'équilibre (`batailleArchipel`, `campagneIle`, `batailleNavale`, `jeuxDesIles`, `saga`) restent tels quels, et tournent une fois de plus avec la distribution pirate.
- **Les Ceioniens** : rien ne change chez eux.
- **La sauvegarde** : **un seul champ nouveau**, la distribution de l'archipel, posée une fois pour toutes quand la carte s'agrandit (`expandWorld`) : par exemple `isles.cast = 'pirates'` pour une partie mahina, absent pour les autres. C'est lui, pas le peuple joué, qui dit quelles îles on voit : une partie ne change jamais d'îles en cours de route.
  - Absent (toutes les parties d'aujourd'hui, et les **parties mahina déjà dans l'archipel**, au bac à sable) : les Sablais et les Jadéens, la partie se recharge à l'identique (question 5).
  - Les ids gardent leur sens de place sur la carte : `orient` est l'île sèche (les Écumeurs), `asie` l'île humide (les Marama). `diplo.ally`, `diplo.met`, `camp`, `games`, `victors` se relisent sans conversion.
  - Les clés de cache des villes, des soldats et des navires portent la distribution, comme `townModel` porte le peuple.
  - Un test : une partie mahina aux pirates, au milieu de la campagne (la plage et le port tenus, une sortie annoncée), se recharge à l'identique. Une partie mahina sans le champ garde ses Sablais et ses Jadéens.

## 7. L'inventaire et les vagues

Tout passe derrière un interrupteur (`PIRATE_ISLES`, faux) jusqu'à la dernière vague : on ne montre pas des Écumeurs dans une ville à coupoles. Chaque vague se fait sur la branche du chef de chantier, se fusionne seule et laisse le jeu jouable. Chaque vague finit avec `npx tsc --noEmit` et `npx vitest run` verts, sa planche montrée à l'auteur, une seconde passe de détails, et tout commité.

**Vague 1 : la distribution, les noms et les textes**
- Le champ `isles.cast` (posé par `expandWorld` d'après le peuple, l'interrupteur ouvert), relu, sauvegardé. `peopleName`, `isleName`, les blasons (`crest` : l'Arête et le Grappin, le blason des Marama) selon la distribution.
- La carte de rencontre (ou le choix du camp, selon la question 1).
- Tous les textes de l'archipel en version pirate, français et anglais (section 5).
- Tests : la sauvegarde (section 6) ; aucun texte de l'archipel pirate ne dit « Sablais », « Jadéens », « Sables », « Jade », « mosquée » ou « pagode » (et pas de « ; ») ; les chapitres et les batailles donnent les mêmes résultats avec les deux distributions.

**Vague 2 : le village des Marama**
- L'aiguillage des lots du plan vers les modèles mahina, les couleurs des Marama, les lots de la campagne chez l'allié au style mahina, la concession au style mahina.
- Critère de fin : planche de la ville par âge (Médiéval à Futuriste), budgets de triangles et images par seconde comme les villes d'aujourd'hui.

**Vague 3 : Port-Épave**
- Les modèles de Port-Épave par âge (section 3), la Grande Épave, les repères des âges récents, les états de ruine et de reconstruction, les lots de la campagne chez le rival en guerre.
- Critère de fin : planche par âge et par état, budgets de triangles, images par seconde.

**Vague 4 : l'équipage et la flotte**
- Les tenues des Écumeurs par âge, le capitaine Coque-Noire, la couleur des Marama au combat, les navires des Écumeurs par âge, le conflit vivant (escarmouches, incursions, commerce, patrouilles) et l'escorte.
- Critère de fin : planche des soldats avec deux soldats mahina pour l'échelle (vérifier qu'aucun Écumeur ne se lit comme un peuple réel), une bataille de chaque sorte vue en jeu, images par seconde de la bataille de Port-Épave égales à celles de la bataille des deux îles.

**Vague 5 : l'arrivée, la Régate, l'interrupteur**
- Le survol de l'arrivée (section 5), la cinématique de la trêve, la cérémonie de la Régate (trois flottes), la musique si l'auteur en veut une.
- L'interrupteur ouvert.
- Critère de fin : un essai complet en jeu, son coupé (skill `essai-en-jeu`), d'« Explorer le monde » à la fin de chaque voie dans une partie mahina (au bac à sable pour aller vite), et une partie européenne qui n'a pas bougé.

## 8. Les questions à trancher par l'auteur

1. **Deux voies ou une seule ?** La grande question. Trois réponses possibles :
   - **a. Une seule voie : la guerre aux Écumeurs.** Plus simple, plus lisible (des pirates, on les combat). Mais on perd la moitié de l'aventure (la trêve, le commerce, la Régate), et le joueur n'a plus de choix.
   - **b. Deux voies, toujours aux côtés des Marama : combattre les Écumeurs ou les amadouer.** La guerre comme aujourd'hui, ou la paix : un pacte, le commerce, puis la Grande Régate où les Écumeurs deviennent le troisième peuple de l'archipel. Le choix de l'allié disparaît (les Marama sont nos cousins), remplacé par une carte de rencontre.
   - **c. Comme aujourd'hui, choisir son camp : les Marama ou les Écumeurs.** Le code le permet déjà. Mais s'allier aux pirates, c'est mener la guerre contre nos propres cousins, qui n'ont rien fait : le récit ne tient plus, et le ton non plus.
   **Ma recommandation : b.** Elle garde toute l'ampleur d'aujourd'hui (deux voies, six chapitres), elle offre une fin sans violence, et elle laisse aux pirates leur chance d'être des marins honnêtes, ce qui va avec le côté cartoon.
2. **Le peuple ami** : des cousins mahina (les Marama), dessinés avec les modèles mahina déjà faits, ou un peuple nouveau avec ses propres modèles ? **Ma recommandation : les cousins.** Le récit des retrouvailles est fort, et c'est beaucoup moins de travail. Le risque : une ville qui ressemble trop à la nôtre. Les couleurs et le blason l'en distinguent.
3. **Quelle île est à qui ?** Les Écumeurs sur l'île sèche et rocheuse (où sont les Sablais), les Marama sur l'île humide (où sont les Jadéens). **Ma recommandation : ainsi**, l'arête rocheuse va aux pirates, la ria et le lagon aux cousins.
4. **Les noms** : les Marama et l'île de Marama, les Écumeurs, Port-Épave, le capitaine Coque-Noire, la Grande Épave (maintenant son palais), le pacte de la passe, la Grande Régate des îles. Le blason des Marama : à dessiner (une lune et une pirogue, aux couleurs des Mahina inversées ?). **Ma recommandation : les garder** sauf avis contraire.
5. **Les parties mahina déjà dans l'archipel** (seulement au bac à sable : le peuple n'est pas ouvert à tous) : elles gardent les Sablais et les Jadéens, ou elles passent aux pirates ? **Ma recommandation : elles les gardent.** Changer d'îles au milieu d'une campagne casserait ce qu'on y a bâti, et ces parties sont rares.
6. **Le trophée de la guerre** : l'obélisque de la victoire devient, dans une partie mahina aux pirates, **la cloche de la Grande Épave** sur un portique de mâts (ce qui se transpose de la décision 8 du matin, même effet) ? **Ma recommandation : oui.**
7. **Un film pour les pirates ?** Rien dans un premier temps : le survol en direct les montre. Un film Flow de la chute de Port-Épave pourrait venir plus tard. **Ma recommandation : pas de film pour l'instant.**
8. **Ouvrir les Mahina à tous** : la décision 6 du matin les liait à la vague 1 de l'ancienne bible. Les Enfers ne changeant plus, une partie mahina est complète sans les pirates (elle aurait les Sablais et les Jadéens tant que l'interrupteur est fermé). **Ma recommandation : ouvrir les Mahina quand leur chantier à eux est prêt**, sans attendre les pirates, qui arriveront comme un bonus.
9. **La musique** : un air pirate pour les batailles contre les Écumeurs, ou les morceaux d'aujourd'hui ? La sélection est en section 5. **Ma recommandation : écouter « Netherworld Shanty » d'abord.**

## 9. Les retours de l'auteur

- 11 déc. 2026, première version (l'histoire des Enfers habillée en Mer d'Ombre) : **abandonnée** le jour même, après un malentendu. L'auteur : « on laisse les enfers tels quels et au lieu d'avoir le conflit entre les deux îles, là on met les pirates avec une île de pirates et tout, et une aventure comme le conflit des deux îles ».
- Ce qui reste des décisions de ce matin :
  - **Décision 1** (les pirates sont des humains) : **vaut toujours**, avec les mêmes garde-fous (section 4).
  - **Décision 2** (on garde le bâton du fondateur, dessiné en bâton d'orateur et planté par le chef dans le sable à la fin du plan 2 de l'ouverture mahina) : **vaut toujours**, mais relève de la bible du peuple et des cinématiques, plus de celle-ci. Les monuments du bâton mahina dessinés puis jetés avec la vague 1 de l'ancienne version sont gardés hors du dépôt, dans les notes du manager (`vague1-abandonnee/`), pour qui les reprendra.
  - **Décision 3** (le portail et la fin s'habillent) : **ne vaut plus**. Le portail et la fin restent neutres, les mêmes que chez les Ceioniens.
  - **Décision 4** (le capitaine Coque-Noire garde son nom) : **se transpose** au chef de Port-Épave.
  - **Décision 5** (un film Flow pour la chute du capitaine) : **ne vaut plus**. Il n'y a plus de chute du capitaine aux Enfers (question 7 pour un film de Port-Épave).
  - **Décision 6** (ouvrir les Mahina après la vague 1) : à revoir, voir la question 8.
  - **Décision 7** (la musique : écouter d'abord) : la sélection reste, réduite aux batailles (question 9).
  - **Décision 8** (la cloche de la Grande Épave en trophée, la forge des épaves en récompense) : **ne vaut plus** pour les Enfers (la couronne et la forge infernale restent). La cloche se transpose peut-être en trophée de la guerre aux pirates (question 6).
