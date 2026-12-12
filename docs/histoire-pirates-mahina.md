# L'île des pirates (la bible, partie septi)

> Fichiers (rien n'est codé : cette bible prépare le chantier) : ce qu'il faudra toucher, `src/world/archipelago.ts` (la place des îles, une île neuve), `src/world/expand.ts` (`expandWorld`), `src/world/concession.ts` et `zoneSite` (la tête de pont), `src/sim/diplomacy.ts`, `src/sim/saga.ts` (les étapes, inchangées dans leurs règles), `src/sim/campaign.ts`, `src/sim/rivalBattle.ts`, `src/sim/navalBattle.ts`, `src/sim/isleMissions.ts`, `src/sim/peoples.ts`, `src/sim/diploRoad.ts`, `src/ui/diploChoice.ts`, `src/ui/peoples.ts`, `src/world/rivalTown.ts`, `src/world/townCampaign.ts`, `src/render/townModels.ts`, `src/render/townRuins.ts`, `src/render/rivalTowns.ts`, `src/render/peopleSoldiers.ts`, `src/render/navalConflict.ts`, `src/render/models/ourShips.ts` (`pirateLook`), `src/voyageStage.ts`, `src/voyageCine.ts`
> Voir aussi : [civ-polynesiens.md](civ-polynesiens.md) (le peuple), [diplomatie.md](diplomatie.md) et [iles.md](iles.md) (l'archipel d'aujourd'hui, dont on garde les règles), [grand-choix.md](grand-choix.md), [flotte.md](flotte.md), [trafic.md](trafic.md), [expeditions.md](expeditions.md), skill `nouvelle-civilisation`

**État** (12 déc. 2026) : troisième version, **validée par l'auteur** (ses réponses en sections 8 et 9). **Vague 1 faite** (l'île et son générateur, derrière l'interrupteur fermé), à montrer à l'auteur : voir la section 7. Ses mots : « il faut réinventer le truc, on fait une seule île pirate un peu comme dans Anno, et on reste juste : les pirates volent et pillent. Ils doivent avoir une île dans leur DA aussi, pas reprendre les îles d'avant. » Elle remplace la version des Marama et des Écumeurs (a3978c11) et la première, celle des Enfers habillés (section 9). **Notre peuple s'appelle désormais les Septi** (l'auteur : « les Mahina, on les renomme en Septi », 11 déc. 2026, EN « the Septi », invariable). Le code garde `polynesiens`, et les noms de fichiers en « mahina » ne changent pas.

**La règle** : que du bonus, jamais de malus. Les pirates prennent et pillent dans le récit, jamais dans les stocks du joueur (décision 2). Mêmes conditions d'âge, mêmes chiffres de bataille qu'aujourd'hui. **Les Enfers ne changent pas**, chez personne. Les Ceioniens gardent les Sablais et les Jadéens.

## 0. L'idée en une phrase

**Au bout d'« Explorer le monde », les Septi découvrent que l'horizon cache un repaire : l'île des Écumeurs, une crique fermée de falaises où le capitaine Coque-Noire entasse tout ce qu'il vole sur nos côtes. On repousse ses pillards, puis on va les chercher chez eux, jusqu'à la chute du repaire.**

Un seul ennemi, pas d'allié, pas de diplomatie. L'histoire est simple et se lit de loin : une île repaire qu'on voit depuis la mer, et le butin qu'on va reprendre.

## 1. Ce qui remplace quoi

| Aujourd'hui (Ceioniens) | Partie septi |
|---|---|
| Deux îles rivales (Sablais, Jadéens), la moitié de notre île chacune | **une seule île, l'île des Écumeurs**, générée pour elle (section 3), au même endroit de la mer que les deux îles d'aujourd'hui. Les petites îles et les îlots restent |
| Le survol de l'arrivée, puis la carte du choix de l'allié | le survol de l'île repaire, puis une carte d'annonce : « Les Écumeurs · Ils pillent nos côtes », sans choix |
| « L'or des voisins » (un port, un comptoir chez l'allié) | « Le butin des Écumeurs » : un port chez soi, puis aller voir la crique (le premier pas des éclaireurs). Pas de comptoir : il n'y a personne avec qui commercer |
| La paix ou la guerre | **une seule voie, la guerre** (décision 1). La carte du dénouement disparaît, les chapitres s'enchaînent seuls |
| Les trois chapitres | les mêmes conditions d'âge, les mêmes étapes de guerre, habillées (section 2) |
| La concession chez l'allié | **aucune**. La caserne avancée, le chantier naval et l'hôpital de la concession vont sur notre île |
| La tête de pont chez le rival | la même, sur la plage extérieure de l'île repaire, séparée de la crique par la falaise et un seul passage (une gorge) |
| La bataille des deux îles | **la bataille du repaire** : la gorge, les remparts de la crique, le port-forteresse, Coque-Noire |
| La paix des vainqueurs | même carte, deux réponses : « Faire de la crique notre port » (reconstruire : un port franc, un peu d'or chaque jour) ou « Reprendre le butin » (le tribut, doublé). Mêmes chiffres |
| Les batailles navales | le bras de mer devient **la bataille de la passe** (devant l'entrée de la crique), le blocus devient **le blocus de la crique**. L'escorte du convoi reste, transposée : **escorter des pirogues septi contre les navires pirates**, au Médiéval (section 2, décision 3) |
| Les visites sur les îles | deux restent, deux changent de lieu (section 2) |
| Les villes de décor | **le repaire**, modèles neufs (section 3) |
| Le conflit vivant (deux flottes) | les navires des Écumeurs rôdent et filent vers nos côtes, nos patrouilles les chassent. Après la chute, nos navires marchands vont au port franc |
| Le panneau « Peuples » | une seule fiche, les Écumeurs : Hostiles jusqu'à la chute, puis Neutres (« notre port ») ou Méfiants (le butin repris) |
| Le monument de la concorde, l'ambassade | absents (ils naissent de la paix) |
| L'obélisque de la victoire | la cloche du repaire sur son portique de mâts, même effet (décision 4) |
| Le cosmodrome chez l'allié | sur notre île, comme dans une partie sans archipel |

## 2. Le récit

### L'arrivée
« Explorer le monde » : la carte s'agrandit, le film de la traversée (refait pour les Septi par une autre session), puis le survol en direct (`VOY_ACT2`) :
1. **Le repaire** (7 s) : la caméra longe les falaises, passe l'entrée étroite et découvre la crique, le port sur pilotis, les navires amarrés. Bandeau : « L'île des Écumeurs · Le repaire du capitaine Coque-Noire ».
2. **Les pillards** (7 s) : trois navires des Écumeurs sortent de la passe et filent vers notre île. Bandeau : « Ils pillent nos côtes · Nos filets, nos pirogues, nos récoltes ».
3. Le retour au village, sans bandeau.

Puis la carte d'annonce (pas de choix) et le chapitre du tutoriel « Le butin des Écumeurs ».

### Les pillages (le fil du récit, avant et pendant les chapitres)
Dès l'arrivée, les Écumeurs viennent. **Les pillages sont du décor et des nouvelles, jamais une perte** (décision 2) :
- de temps en temps, un navire des Écumeurs s'approche de notre côte, une chaloupe touche une plage loin du village, des pillards repartent avec des caisses et des filets. Une nouvelle : « Des Écumeurs ont pillé la côte nord ». Rien ne quitte nos stocks ;
- le panneau des Écumeurs tient **le compte du butin** : ce qu'ils disent avoir pris (filets, pirogues, perles, récoltes), qui monte avec les pillages. C'est ce butin qu'on reprend à la fin ;
- nos patrouilles (la flotte, si on en a) chassent les navires pillards, comme dans le conflit vivant d'aujourd'hui. Un pillard coulé donne un peu d'or.

### Les trois chapitres (mêmes étapes que la guerre d'aujourd'hui, mêmes chiffres)

| Âge | Titre | Étapes |
|---|---|---|
| Médiéval | « La plage des pillards » | les éclaireurs de nuit sur la plage extérieure, la bataille de la passe contre la flotte des Écumeurs, le débarquement, **l'escorte des pirogues** (ci-dessous), tenir le camp (la première sortie des pillards repoussée) |
| Industriel | « Le blocus de la crique » | le blocus de la crique, la prise du mouillage extérieur (le port), la tour à canons de l'éperon (la tour du rempart), le fort dans la tête de pont |
| Moderne | « La chute du repaire » | la ville de garnison, puis la bataille du repaire : forcer la gorge, les remparts de la baie et leurs casemates, le port-forteresse sur pilotis où Coque-Noire se bat (le chef de la bataille), son cri (une corne de brume), sa garde qui se rend |

**L'escorte des pirogues** (décision 3 de l'auteur, 12 déc. 2026 : « on doit escorter des pirogues contre des pirates ») : l'escorte du convoi d'aujourd'hui (`convoy`, [flotte.md](flotte.md)), passée de la paix à la guerre. Au Médiéval, après le débarquement et avant de tenir le camp : trois pirogues septi chargées de vivres et de bois partent de notre port pour le camp de la plage extérieure, et les navires des Écumeurs sortent de la passe pour les prendre. Le camp tient grâce à ce qu'elles apportent. **Mêmes chiffres** que l'escorte d'aujourd'hui : trois marchands (`MERCHANTS`, dessinés ici en pirogues doubles septi de charge), `CONVOY_T` = 96 s, `PIRATES` (3 au Médiéval, 4 après pour une arrivée tardive), `PIRATE_K` = 0,8, les deux cartes (« Serrer le convoi » ou « Éclairer en avant », puis « Repousser », « Leurrer » ou « Payer le passage » à `PAY_GOLD`). Une pirogue arrivée rapporte `MERCHANT_GAIN` = 8 or, et la dernière ne coule jamais. **Une pirogue coulée ne coûte rien** (décision de l'auteur, 12 déc. 2026 : `MERCHANT_LOSS` ne vaut pas dans la version septi). L'escorte des Européens ne change pas. La bataille se pose sur l'eau entre notre port et la plage extérieure (`navalFrame`, sans port allié). Bandeau : « Les pirogues du ravitaillement · Les Écumeurs sortent de la passe ». Le chapitre du Médiéval compte ainsi cinq étapes au lieu de quatre.

La victoire : « Le repaire est tombé · Le butin revient aux Septi ». Le butin revient en gerbe dorée sur la place (les mêmes gains qu'aujourd'hui : le compte du butin n'est qu'un habillage), puis la carte des vainqueurs.

Arrivée tardive, bac à sable, sorties ennemies, corps de 25, 30, 35, nouvel essai après `RETRY_DAYS`, bataille toujours gagnable sans ordres : comme aujourd'hui.

### Les visites sur les îles (Médiéval, facultatives, mêmes effets, `BOON_MAX` inchangés)

| Visite (id) | Aujourd'hui | Partie septi |
|---|---|---|
| `isleSpy` | espionner leur port | espionner la crique depuis les falaises |
| `isleSeeds` | le secret de leurs jardins (acheter ou voler) | la carte des récifs (la racheter à un pillard ou la voler), même dilemme, même effet |
| `isleFair` | la foire de nos alliés | **le marché des épaves** : sur une petite île, les Écumeurs revendent ce qu'ils ont pris, on y rachète en douce |
| `isleSmiths` | chez leurs maîtres artisans | **les épaves de la passe** : nos plongeurs remontent du fer et des canons des navires coulés (même effet sur l'équipement) |

## 3. L'île des Écumeurs

**Une île neuve**, générée pour eux : ni l'île d'Orient ni l'île d'Asie. L'ambiance vient d'une capture montrée par l'auteur, prise comme inspiration et redessinée dans le style low-poly du jeu, sans rien recopier.

### Sa forme (le générateur)
- Une île **haute et ronde**, d'environ 1,3 fois la surface d'une île rivale d'aujourd'hui (décision 5), posée là où sont aujourd'hui les deux îles, tournée vers notre île.
- **La crique** : une baie profonde au cœur de l'île, d'eau navigable, fermée par une **couronne de hautes falaises de roche grise** couvertes de forêt sur le dessus.
- **La passe** : une seule entrée, étroite, tournée vers notre île. Deux **éperons rocheux** la gardent.
- **La plage extérieure** : un replat doux au pied des falaises, côté mer, pour la tête de pont. La falaise la sépare de la crique, avec un seul passage, **la gorge** (la limite d'aujourd'hui, ria ou arête, devient la falaise).
- Le fond de la crique assez plat pour le port-forteresse.
- Tout se tire de la graine, d'un générateur à lui, comme la zone d'aujourd'hui. La place est gardée dans la sauvegarde (`World.isles`).

### Ce qu'on y voit (le repaire, modèles neufs, mêmes budgets que les villes de décor)
- **Le port-forteresse** au fond de la crique : pontons et maisons **sur pilotis**, en bois et en pierre, quais, grues de mât de charge, **des navires amarrés**. Le palais du capitaine en est le cœur : une grande coque noire de goudron échouée et bâtie en dur (la Grande Épave).
- **Les passerelles de bois** accrochées aux falaises, des escaliers taillés, des cabanes en nid sous les surplombs.
- **Les tours à canons** sur les éperons de la passe, et **le phare** sur le plus haut.
- **Les remparts** autour de la baie, de pierre grise et de bordages, avec leurs portes.
- **Des ruines** sur les hauteurs : un vieux fort écroulé, des murs couverts de lierre.
- Le drapeau de l'Arête et du Grappin partout, des lanternes, du linge, des tas de butin (caisses, tonneaux, filets, cordages).

**Par âge** (le repaire suit l'âge du village, au moins le Médiéval, comme les villes d'aujourd'hui) :
- **Médiéval** : bois, pierre sèche, toile, lanternes à huile, couleuvrines sur les éperons, phare à feu de bois ;
- **Industriel** : tôle rivetée, chaudières qui fument, grue à vapeur, canons de fonte, phare à lentille ;
- **Moderne** : béton coulé dans la roche, conteneurs en maisons sur les pilotis, projecteurs, batteries côtières, antennes ;
- **Futuriste** : ferraille et néon vert pâle, drones de récupération, coupole de verre rapiécée sur le palais.

Les lots de la campagne (bastions, batterie du quai, casemates, barbelés, radar) faits à la manière du repaire. Vaincu, le repaire passe par la ruine puis la reconstruction comme les villes d'aujourd'hui. Sur « Faire de la crique notre port », il prend nos drapeaux, nos pirogues et un marché.

On le **voit de loin** : le phare et les éperons dépassent les falaises, et le phare s'allume la nuit.

## 4. Les Écumeurs

**Décisions de l'auteur gardées (11 déc. 2026)** : des pirates **humains**, et leur chef s'appelle **le capitaine Coque-Noire**.

### Qui ils sont
Un équipage **humain, inventé, mêlé**, venu de tous les rivages, **cartoon** : grosses bottes à revers, têtes rondes, nez forts, barbes en broussaille, ventres ronds ou silhouettes en fil de fer, gestes larges. Leurs habits sont **faits de voiles rapiécées gris-vert et de cordages goudronnés**, leur armure de **butin dépareillé** (une casserole en casque, un seau, un bout de coque en bouclier). Peaux de tons variés et mêlés, sans traits pris à un peuple réel. Un peu ridicules, jamais effrayants pour de vrai.

Leur nom : **les Écumeurs** (EN « the Reavers »). Leur chef : **le capitaine Coque-Noire** (EN « Captain Blackhull »), nommé d'après la coque noire de son navire. Leur repaire : **le Repaire de Coque-Noire** (EN « Blackhull's Den »).

**Coque-Noire** : le plus grand de tous. Long manteau taillé dans des voiles noires goudronnées, bicorne usé (pas de tricorne) à plume grise, barbe noire tressée de cordelettes et de petites lanternes, **un petit canon sanglé sur l'épaule**, un grand sabre. Le même à tous les âges.

### Les garde-fous
- **La colonisation** : pas de galion à croix, pas d'uniforme ni de tricorne de marine, pas de conquistador, pas de pavillon d'un pays réel, pas de chaînes sur des gens, pas de mission. Les Écumeurs ne s'installent pas chez nous : ils pillent et repartent.
- **Pas d'enlèvement** : ils volent des choses, jamais des gens.
- **Pas de costume réel** : ni turban, ni kimono, ni coiffe de plumes, ni sombrero, ni pareu, ni tapa. Tout vient de la mer : toile, cordage, filet, goudron, métal.
- **Les animaux respectés des Polynésiens** : aucun requin, tortue, raie, baleine, anguille ou pieuvre chez les méchants (dessin, mascotte, drapeau, trophée). Pas de harpon.
- **Les clichés lourds** : pas de rhum ni de bouteille, pas de crâne, pas de planche, pas de perroquet, pas de jambe de bois ni de crochet. Un bandeau sur l'œil et un foulard suffisent.
- **Le macabre** : pas d'os, pas de cages pendues. Les vaincus tombent comme les soldats des autres peuples.
- **Pas de tatouage** chez les Écumeurs.

### Le drapeau
Noir délavé, rapiécé, frangé, **une arête de poisson blanche croisée avec un grappin** (« l'Arête et le Grappin »). Pas de crâne. C'est leur blason dans les cartes et le panneau, et le pavillon de leurs navires et du repaire. Le blason pirate de l'escorte d'aujourd'hui (`pirateCrest`) devient celui-là dans une partie septi.

### Les soldats (une tenue par âge, mêmes statistiques)
Dans les batailles, l'ennemi prend la forme de notre troupe du même âge (`foeOf`) : seuls le dessin et le nom changent.

| Âge | Au corps à corps | Au tir |
|---|---|---|
| Médiéval | sabreur : gilet de toile goudronnée, sabre courbe, une poêle en bouclier | lanceur de grappins : chapeau mou, rouleau de corde |
| Industriel | cogneur : maillot rayé gris, bras énormes, une clé de chaudière | tireur au tromblon : manteau de toile cirée |
| Moderne | docker en ciré gris-vert, casque de chantier, gaffe | lanceur d'amarres : fusil lance-amarre, lunettes de plongée |
| Futuriste | exo-armure de ferraille rivetée, néon vert pâle | canon à rivets sur l'épaule, masque de soudeur |

### Leurs navires
Des **épaves rafistolées** : coques faites de plusieurs coques, voiles rapiécées grises et brunes, lanternes, le drapeau. Par âge : brigantin rapiécé, vapeur de tôle dépareillée à roues, vedettes rouillées, hydroglisseurs de ferraille. Aucune silhouette de navire de conquête reconnaissable. La caravelle et le boutre aux voiles noires d'aujourd'hui (`pirateLook`) deviennent le brigantin rapiécé dans une partie septi.

## 5. Les textes et la musique

Tous par `tr()` ou `localize`, l'anglais dans `src/i18n/en/` ([traduction.md](traduction.md)), **pas de « ; »**. Les textes de l'archipel ont une version « île des pirates », choisie d'après la carte de la partie (section 6), pas d'après le peuple joué.

| Aujourd'hui | Partie septi (FR) | EN |
|---|---|---|
| les deux îles, l'île des Sables, l'île de Jade | l'île des Écumeurs | the Reavers' Isle |
| les Sablais, les Jadéens | les Écumeurs | the Reavers |
| la ville rivale, le palais | le repaire, la Grande Épave | the den, the Great Hulk |
| le chef rival | le capitaine Coque-Noire | Captain Blackhull |
| la bataille des deux îles | la bataille du repaire | the battle of the den |
| le bras de mer | la passe | the pass |
| le port de l'île (bataille) | le mouillage extérieur | the outer anchorage |
| la tour du rempart | la tour à canons de l'éperon | the spur gun tower |
| reconstruire leur ville, le tribut | faire de la crique notre port, reprendre le butin | make the cove our port, take back the plunder |

La musique : rien d'obligatoire. Pour un air pirate dans les batailles contre les Écumeurs, la sélection reste (Kevin MacLeod, CC BY 4.0, rien de téléchargé) : [Netherworld Shanty](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Netherworld%20Shanty.mp3), [Celtic Impulse](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Celtic%20Impulse.mp3), [Mischief Maker](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mischief%20Maker.mp3).

## 6. La sauvegarde

- **Un champ nouveau**, la sorte d'archipel, posé une fois pour toutes par `expandWorld` : par exemple `isles.kind = 'pirates'` dans une partie septi, absent ailleurs. C'est lui, pas le peuple, qui dit quelle carte et quels textes on voit.
- Absent (toutes les parties d'aujourd'hui, et **les parties septi déjà dans l'archipel**) : les deux îles rivales, la partie se recharge à l'identique.
- L'île des Écumeurs garde, dans le code, la place d'un rival (`orient`), pour que la campagne, `camp`, `battle`, `retry`, `victors` et `wonAt` se relisent sans conversion. `ally` reste vide, `path` vaut toujours la guerre, `games` et les champs de la paix gardent leur valeur par défaut.
- Le compte du butin se déduit des jours écoulés depuis l'arrivée (pas de champ), ou un petit compteur avec une valeur par défaut nulle.
- Tests : une partie septi pirate au milieu de la campagne se recharge à l'identique. Une partie septi sans le champ garde ses deux îles. Une carte pirate a une crique navigable reliée à la mer par la passe, une plage extérieure, et la gorge comme seul passage terrestre entre les deux.

## 7. Les vagues

Tout derrière un interrupteur (`PIRATE_ISLE`, faux) jusqu'à la dernière vague. Chaque vague se fusionne seule, finit avec `npx tsc --noEmit` et `npx vitest run` verts, sa planche montrée à l'auteur, une seconde passe de détails.

1. **L'île** : le générateur (crique, falaises, passe, éperons, plage extérieure, gorge), la sorte d'archipel dans la sauvegarde, la tête de pont posée dessus. Critère de fin : captures de cinq graines, la crique toujours navigable, la passe et la gorge toujours ouvertes, images par seconde comme l'archipel d'aujourd'hui.
   **Faite le 12 déc. 2026** (détails dans [iles.md](iles.md), « L'île des pirates ») : `archLayout(seed, n, 'pirates')`, `pirateIsle`, `placeCove`, `pirateHeight`, `deepenCove`, `nearCove` dans `world/archipelago.ts` ; `isleKindFor` et l'interrupteur `PIRATE_ISLE` (faux) ; la sorte gardée dans `isles.kind`, relue par `readIsleKind`. Tests : `tests/ilePirates.test.ts` (cinq graines). L'île ne change pas avec l'âge tant que le repaire (vague 3) n'est pas fait. Pas encore fait : la mesure des images par seconde. Vu en jeu (partie fabriquée, interrupteur forcé) : la carte de l'allié et le survol parlent encore des Sablais et des Jadéens, c'est la vague 2.
2. **Le récit et les règles** : la voie unique, les étapes et leurs textes, l'escorte des pirogues passée dans la guerre, la carte d'annonce, les pillages en décor et en nouvelles, le compte du butin, le panneau à une fiche, les visites déplacées, le cosmodrome sur notre île, en français et en anglais. Critère de fin : les tests d'équilibre (`batailleArchipel`, `campagneIle`, `batailleNavale`, `saga`) verts avec la carte pirate, aucun texte ne parle d'allié, de Sablais ou de Jadéens.
3. **Le repaire** : port-forteresse sur pilotis, Grande Épave, passerelles, tours, phare, remparts, ruines, par âge, avec ruine et reconstruction. Critère de fin : planche par âge et par état, budgets de triangles.
   **Faite le 12 déc. 2026, avant la vague 2, à la demande de l'auteur** (détails dans [iles.md](iles.md), « Le repaire ») : le plan dans `world/pirateLair.ts`, les modèles dans `render/models/pirate.ts`, la vue dans `render/pirateLair.ts`. Le repaire suit l'âge (Médiéval au Futuriste), passe par la ruine puis la reconstruction après la victoire, et s'allume la nuit. Tests : `tests/repairePirates.test.ts`. Pas encore faits : les lots de la campagne à la manière du repaire (bastions, batterie du quai, casemates, barbelés, radar) et « Faire de la crique notre port », qui suivent la guerre (vagues 2 et 4), et la cloche (décision 4, vague 2). Les falaises de la crique gardent la couleur craie des pentes basses du rendu du terrain, pas encore la roche grise de la bible.
4. **L'équipage et les navires** : les tenues par âge, Coque-Noire, les navires, le conflit vivant (pillards et patrouilles). Critère de fin : planche des soldats avec deux soldats septi pour l'échelle, la bataille du repaire en jeu, images par seconde égales à celles de la bataille des deux îles.
5. **L'arrivée et l'ouverture** : le survol, l'interrupteur ouvert. Critère de fin : un essai complet en jeu, son coupé (skill `essai-en-jeu`), d'« Explorer le monde » à la chute du repaire, et une partie européenne qui n'a pas bougé.

## 8. Les décisions de l'auteur

Toutes tranchées le 12 déc. 2026. Il ne reste aucune question ouverte.

1. **Une seule voie : la guerre.** Pas de voie douce. La fin garde son côté doux avec « Faire de la crique notre port ».
2. **Les pillages ne coûtent rien** : du décor et des nouvelles, un compte du butin qu'on reprend à la fin, et un peu d'or par pillard coulé.
3. **L'escorte du convoi est gardée, transposée** : on escorte des pirogues septi contre les navires pirates. Placée au Médiéval, entre le débarquement et tenir le camp, avec les mêmes chiffres que l'escorte d'aujourd'hui (section 2), sauf un : **une pirogue coulée ne coûte pas 10 or** (« on la retire », 12 déc. 2026). Chaque pirogue arrivée rapporte toujours 8 or. Ma recommandation était de laisser partir l'escorte.
4. **La cloche du repaire** à la place de l'obélisque de la victoire, même effet.
5. **L'île fait environ 1,3 fois une île rivale** d'aujourd'hui.
6. **Les noms** : les Écumeurs, le capitaine Coque-Noire, le Repaire de Coque-Noire, la Grande Épave, la passe, la gorge.

## 9. Les retours de l'auteur

- 11 déc. 2026, première version (les Enfers habillés en Mer d'Ombre) : abandonnée. « On laisse les enfers tels quels. »
- 11 déc. 2026, deuxième version (a3978c11 : les Marama, nos cousins, et les Écumeurs à la place des deux îles, deux voies) : abandonnée. « Il faut réinventer le truc, on fait une seule île pirate un peu comme dans Anno […] les pirates volent et pillent. Ils doivent avoir une île dans leur DA aussi, pas reprendre les îles d'avant. »
- Ce qui reste des décisions du matin :
  - les pirates humains (1) et le nom de Coque-Noire (4) : **gardés** ;
  - le bâton du fondateur dessiné en bâton d'orateur (2) : **vaut toujours**, mais relève de la bible du peuple. Le travail jeté (le bâton et ses six monuments) est hors du dépôt, dans les notes du manager (`vague1-abandonnee/`) ;
  - le portail et la fin habillés (3), le film de la chute du capitaine aux Enfers (5), la cloche et la forge des épaves aux Enfers (8) : **ne valent plus**. La cloche se transpose en trophée de la guerre aux pirates (décision 4) ;
  - ouvrir les Septi à tous après la vague 1 (6) : à revoir, les pirates ne bloquant plus rien (une partie septi sans eux a l'archipel d'aujourd'hui) ;
  - la musique (7) : la sélection reste, pour les batailles seulement.
- 11 déc. 2026, le nom du peuple : « les Mahina, on les renomme en Septi ». Les Septi (EN « the Septi »), le code garde `polynesiens`.
- 12 déc. 2026, les six questions de la troisième version : la guerre seule, des pillages sans perte, l'escorte des pirogues gardée (« on doit escorter des pirogues contre des pirates »), la cloche du repaire en trophée, une île d'environ 1,3 fois une île rivale, les noms gardés. Bible validée, prête pour la vague 1.
- 12 déc. 2026, la perte de l'escorte des pirogues : « on la retire ». Une pirogue coulée ne coûte plus 10 or dans la version septi, une pirogue arrivée rapporte toujours 8 or. L'escorte des Européens ne change pas.
