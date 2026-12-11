# Civilisation jouable : les Polynésiens (la bible)

> Fichiers : `src/render/civFolk.ts` (les habitants), `src/sim/citizens.ts` (leurs prénoms et noms), `src/civ.ts` (le peuple joué, `CIV_OPEN`, noms des âges et des bâtiments, `CIV_DONE`), `src/render/models/civ-polynesiens.ts` (table de recoloration `civTint`, aiguillage `mahinaModel`), `src/render/models/mahina/kit.ts` (palettes et formes signatures communes), `src/render/models/mahina/vagueN.ts` (les modèles d'une vague), `src/civ-mahina/vagueN.ts` (ses paires dessinées et ses noms), `src/render/models.ts` (`getModel` aiguille), `src/render/parts.ts` (`setTint`), `src/world/world.ts` (`world.civ`, `world.carte`), `src/world/lagoon.ts` (l'île de lagon), `src/i18n/data.ts` (`byCiv` : noms selon le peuple), `src/sim/blason.ts` (formes et symboles des Mahina), `src/ui/ui.ts` (le choix « Peuple » au bac à sable)
> Tests : `tests/civ-polynesiens.test.ts` (sauvegarde, âges, blason, palette, couverture et budgets), `tests/civ-polynesiens-habitants.test.ts` (habitants et prénoms), `tests/carteLagon.test.ts` (la carte de lagon : mêmes règles que le continent, sauvegarde), `tests/mesureAudience.test.ts` (le peuple dans le signal)
> Voir aussi : skill `nouvelle-civilisation` (la méthode), skill `nouveau-batiment` (chaque modèle), [iles.md](iles.md) (Sablais et Jadéens), [rendu-modeles.md](rendu-modeles.md), [batiments-catalogue.md](batiments-catalogue.md), [blason.md](blason.md)

**État du chantier** (11 déc. 2026) : bible validée par l'auteur (ses retours en section 11). **Vagues 0 à 9 et 11 faites et réunies** (la 10 en cours) sur la branche du chef de chantier, pas encore dans `dev`. Vagues 1 à 5 **validées par l'auteur**, vagues 0, 6, 7, 8, 9 et 11 à valider (planches des vagues dans `.claude/civ-polynesiens/`). Le choix du peuple reste au bac à sable (`CIV_OPEN = false` dans `src/civ.ts`). Avant de l'ouvrir à tous : la mesure des images par seconde d'un village mahina avancé contre le même village européen, après les costumes ; la validation de la vague 0 par l'auteur et une ancienne sauvegarde rechargée. Peuvent attendre : les reprises lourdes du commun et les noms des Enfers (section 10), les points **[À décider]** (cinématiques, musique). Le peuple s'appelle **les Mahina** dans le jeu, `polynesiens` dans le code.

Choix de l'auteur (10 déc. 2026) : les Polynésiens, première civilisation jouable en plus de l'Europe. Règle : que du bonus, jamais de malus. Jouer ce peuple ne retire rien à qui joue l'Europe, et les règles du jeu (coûts, effets, conditions d'âge) ne changent pas : seuls les dessins, les noms et l'ambiance changent.

## 1. L'idée

**Un peuple de navigateurs qui bâtit en bois, en palmes et en pierre volcanique sur des plateformes, et dont les grands toits de palmes arrondis deviennent, au fil des âges, des toits de bois lamellé puis des coques tressées de nacre au-dessus du lagon.**

Ce qui le distingue :

| | Europe (le joueur aujourd'hui) | Sablais (`oriental.ts`) | Jadéens (`asian.ts`) | Polynésiens |
|---|---|---|---|---|
| Matière | enduits pastel, colombages, brique | brique crue, enduit blanc, sable | brique grise, enduit blanc, bois laqué | palmes, bois brut, basalte noir, corail blanc |
| Toit | tuiles en pente, ardoise | terrasses plates, coupoles | tuiles en couvre-joints, coins relevés | chaume épais **arrondi aux bouts**, sans tuiles ni coins relevés, avant-toits bas |
| Sol | de plain-pied | de plain-pied, patios | socle de pierre | **plateforme de pierre** (paepae) ou **pilotis** |
| Ornement | frises, balcons, fleurs | faïence en losanges, arcs | consoles peintes, lanternes | **poteaux sculptés**, frises de tapa, ligatures de fibre |
| Couleur d'accent | vives et pastel | **turquoise**, cobalt, or | **rouge laqué**, vert de tuile | **noir et brun de tapa**, crème, **nacre**, bleu de nuit |
| Silhouette | clochers, cheminées | coupoles, minarets | pagodes, toits à étages | toits en coque renversée, voiles, mâts, pirogues partout |

Deux risques de ressemblance, et comment on les évite :
- **Avec les Jadéens** : un toit à faîte relevé aux coins se lirait comme un toit chinois. Nos toits sont **arrondis aux deux bouts** (comme le fare pote'e), épais, sans tuiles, et c'est le faîtage (une perche ligaturée qui dépasse) qui se relève, pas les coins. Pas de rouge laqué, pas de lanterne de papier.
- **Avec les Sablais** : le lagon appelle le turquoise, qui est leur couleur. **Pas de turquoise dans nos bâtiments** : l'eau de la carte le donne déjà. Notre accent clair est la **nacre** (blanc rosé irisé), et le bleu est un **bleu de nuit** de navigateur.

## 2. Les inspirations réelles, et ce qu'on évite

Le peuple est **inventé à partir du triangle polynésien**, comme les Sablais et les Jadéens le sont à partir de leurs mondes : on puise dans plusieurs archipels sans prétendre en dessiner un.

**À regarder** :
- **Maisons** : le fare et le fare pote'e de Tahiti (plan ovale, toit de pandanus arrondi), le fale de Samoa (rond, ouvert sur les côtés, poteaux, stores de palmes tressées), les maisons des Marquises sur leur paepae de basalte, le grenier sur pilotis.
- **Lieux de réunion** : le marae (une place pavée, bordée de pierres, avec sa plateforme au bout : un lieu respecté), le tahua (place des danses), la grande maison de réunion maorie (wharenui : poteaux et planches sculptés, motifs abstraits), le fale fono (maison du conseil de Samoa, et sa version moderne, le Parlement d'Apia).
- **Pierre** : le basalte noir en assises, les dalles de corail taillées des tombeaux royaux de Tonga (langi), le trilithe de Ha'amonga 'a Maui (Tonga).
- **Mer** : la pirogue à balancier (va'a), la grande pirogue double à voile en pince de crabe, les parcs à poissons de pierre dans le lagon, les tarodières en terrasses irriguées (lo'i kalo).
- **Savoir** : la navigation aux étoiles (le compas d'étoiles, la renaissance de la pirogue Hōkūle'a), la maison du savoir (whare wānanga).
- **Artisanat** : le tapa (étoffe d'écorce battue, motifs géométriques bruns et noirs sur crème), les nattes de pandanus, les ligatures de fibre de coco (magimagi, dessins noirs et rouges), l'herminette de basalte, la nacre et la perle noire.
- **XIXe siècle** : les églises de chaux de corail blanche (appelées « temples » à Tahiti), les maisons de bois à véranda, les séchoirs à coprah.
- **Moderne** : le Centre culturel Tjibaou (Nouméa, côtes de bois lamellé en forme de cases), le Parlement de Samoa, les toits en coque de béton blanc, les brise-soleil de bois.
- **Futur** : les projets de villes flottantes du Pacifique, les coques tressées, les voiles solaires, la bioluminescence du lagon.

**Ce qu'on évite** (en cas de doute, le plus respectueux l'emporte) :
- **Les clichés touristiques** : pas de jupes d'herbe ni de soutiens-gorge de noix de coco, pas de « bar tiki », pas de colliers de fleurs sur tout le monde, pas de planches de surf posées partout, pas de danseuse de tableau de bord.
- **Le sacré traité à la légère** : le marae est un lieu respecté, jamais un décor de jeu ni de fête foraine, rien de macabre. **Pas de moai** (Rapa Nui, trop précis et trop cliché). Les figures sculptées (tiki) restent des **gardiens sobres** sur les poteaux des grandes maisons et de rares sculptures de pierre, jamais grimaçantes ni comiques, jamais en série sur des lampadaires. Pas de capes de plumes royales. Pas de tatouages recopiés : seulement des frises géométriques génériques (dents, chevrons, vagues), qu'on retrouve sur le tapa.
- **Les récits coloniaux** : pas de « sauvages », pas de cannibales, pas de sacrifices. Les âges modernes ne sont pas une « civilisation apportée de l'extérieur » : ce peuple modernise ses propres formes.
- **Les voisins** : pas de toits en selle de Sulawesi ou de Palau (Asie du Sud-Est, Micronésie), qui feraient jadéens.

## 3. La palette par âge

Comme `O` (Sablais) et `A` (Jadéens), en tête de `civ-polynesiens.ts`. Une palette par âge : chaque âge garde la base du précédent et ajoute sa matière.

```ts
/** Préhistoire : palmes, bois de cocotier, basalte, tapa naturel */
const P0 = {
  thatch: 0xbfa26a, thatchD: 0x8f7448, thatchL: 0xd6be86, // palmes sèches (plus grises que le chaume européen 0xdcc080)
  post: 0x8a6e52, postD: 0x5e4a38, bamboo: 0xb9a86a,       // bois de cocotier, perches
  basalt: 0x4a4744, basaltL: 0x6a6660, sand: 0xe6dcc2,      // pierre volcanique, sable corallien
  tapa: 0xe9dcc0, tapaBrown: 0x7a3f22, tapaBlack: 0x2a2624, // étoffe d'écorce, ses deux encres
  sennit: 0xc8a878, leaf: 0x5e8f3e, fire: 0xffb15c,          // ligatures de fibre, feuillage, feu
};
/** Antiquité : la pierre taillée des paepae, le bois sculpté, la nacre */
const P1 = { ...P0,
  coral: 0xdcd4c0, coralD: 0xc2b8a2, carved: 0x6b4a32, carvedD: 0x4a3324,
  ochre: 0xb0683a, nacre: 0xece6e2, nightBlue: 0x24466e, mat: 0xcdb27a, // natte de pandanus
};
/** Médiéval : les chefferies (pirogues doubles, pā fortifiés), ligatures noires et rouges, plumes rares */
const P2 = { ...P1,
  lashRed: 0x8e3a24, lashBlack: 0x1f1c1a, palisade: 0x7c6448, earth: 0x8a6a4a,
  sail: 0xd8c49a, pearl: 0x3c3a44, // perle noire (gris-violet)
};
/** Industriel : chaux de corail, bois peint, tôle ondulée peinte, coprah et vapeur */
const P3 = { ...P2,
  lime: 0xf1ede4, limeD: 0xd9d3c6, paintGreen: 0x4f7a5a, paintRust: 0x9a4a32, paintBlue: 0x3e5f86,
  iron: 0x8a8f94, ironRust: 0xa65a3a, copra: 0xb89a6a, win: 0x9db4c6, // fenêtres : le bleu-gris du village
};
/** Moderne : béton blanc en coque, bois lamellé clair, brise-soleil, verre bleu de nuit */
const P4 = { ...P3,
  concrete: 0xece8e0, concreteD: 0xc9c4ba, glulam: 0xc89a6a, glulamD: 0xa07850,
  glass: 0x7fa3bf, steel: 0x9aa3a8, solar: 0x2c3a52,
};
/** Futuriste : coques tressées nacrées, verre perle, voiles solaires, néon d'étoiles */
const P5 = { ...P4,
  shell: 0xf4f0ee, shellD: 0xd8d0d4, weave: 0xe2d6c6, pearlGlass: 0xc8d2e0,
  neon: 0x9a8cff,      // violet-bleu des étoiles (ni le cyan des Jadéens, ni le turquoise des Sablais)
  neon2: 0xfff0d8,     // blanc de nacre
  algae: 0x6e9a5a,     // jardins et algues des cités-récifs
};
```

Règles de couleur :
- **Jamais de turquoise** (Sablais) ni de **rouge laqué vif** (Jadéens). Le rouge des ligatures (`lashRed`) est un brun-rouge sourd.
- Les fenêtres et le verre restent dans le bleu-gris du village (une couleur chaude se prendrait pour une flamme qui vacille).
- Une calotte bleue se grise un peu (le shader de l'eau la prendrait pour de l'eau, piège déjà vu chez les Sablais).
- Le **commun recoloré** (sortes sans modèle propre) passe par une table : murs européens (`WALLS` : crème, rose, menthe, ciel, beurre, lavande) → `tapa`, `coral`, `lime`, `mat`, `sand`, `glulam` selon l'âge ; toits (`ROOFS` : terre cuite, sarcelle, rouge, ardoise, brun, chaume) → `thatch`, `thatchD`, `paintRust`, `paintGreen`, `iron`, `carved`. Le turquoise européen (`C.teal`) disparaît.

## 4. Les formes signatures

Trois ou quatre par âge, sur presque chaque bâtiment. Ce qui reste d'un âge à l'autre : **la plateforme** et **le grand toit arrondi**.

| Âge | Formes signatures |
|---|---|
| Préhistoire | toit de palmes jusqu'au sol, arrondi aux bouts ; perches ligaturées ; foyer de pierres ; pirogue à balancier tirée sur le sable |
| Antiquité | **paepae** de basalte sous chaque bâtiment ; fare ovale à poteaux, côtés ouverts et stores de nattes ; frise de tapa brune et noire ; poteaux sculptés aux entrées des grands bâtiments |
| Médiéval | grandes maisons à planches de rive sculptées et faîte qui dépasse ; **ligatures noires et rouges** en motifs sur les poutres ; palissades et terrasses des pā ; grande pirogue double à voile en pince de crabe |
| Industriel | murs de **chaux de corail blanche** sur paepae ; toits de palmes ou de tôle peinte (rouille, vert, bleu) qui gardent la forme arrondie ; vérandas à poteaux sculptés ; frises de tapa peintes ; vapeurs à balancier |
| Moderne | **toits en coque** de béton blanc ou de bois lamellé, inspirés du fale ; côtes de bois dressées (Tjibaou) ; brise-soleil de lattes ; grands motifs de tapa sur les façades ; panneaux solaires |
| Futuriste | **coques tressées nacrées** posées sur des pilotis au-dessus de l'eau ou des jardins ; voiles solaires comme des voiles de pirogue ; anneaux du compas d'étoiles en néon violet ; jardins d'algues et de taro en terrasses |

## 5. Les âges et les noms

**Les âges ont leur propre nom** dans une partie mahina (décision de l'auteur, 11 déc. 2026 : « le nom mahina », seul, sans le nom commun dessous). Ailleurs (conditions, tutoriel, `/bo`, code), l'âge commun reste l'index 0 à 5. Seul l'affichage d'une partie mahina change : nom de l'âge et phrase de l'âge (`tagline`).

Noms choisis par l'auteur (11 déc. 2026), dans cet ordre : les chefferies à l'Antiquité, les grands voyages au Médiéval. La phrase du Médiéval parle donc des pirogues doubles et des voyages.

| Âge | Nom européen | Nom mahina (FR) | EN | Phrase mahina (FR) | EN |
|---|---|---|---|---|---|
| 0 | Préhistoire | Les Premiers Rivages | The First Shores | Pirogues et fare de palmes | Canoes and palm fare |
| 1 | Antiquité | Le Temps des Chefferies | The Time of Chiefdoms | Paepae, marae et tarodières | Paepae, marae and taro terraces |
| 2 | Médiéval | L'Âge des Grands Voyages | The Age of Great Voyages | Pirogues doubles, grands voyages et pā | Double canoes, great voyages and pā |
| 3 | Industriel | L'Âge de la Vapeur | The Age of Steam | Corail, coprah et vapeurs | Coral, copra and steamers |
| 4 | Moderne | Le Temps des Lagons | The Time of Lagoons | Grands toits de bois, béton et lagons | Great timber roofs, concrete and lagoons |
| 5 | Futuriste | Les Cités-Récifs | The Reef Cities | Cités-récifs, nacre et voiles solaires | Reef cities, nacre and solar sails |

**Le nom du peuple affiché** (décision de l'auteur, 11 déc. 2026) : **« les Mahina »** (EN « the Mahina »). Mahina veut dire « la lune » : ça évoque la navigation de nuit. L'auteur trouvait que « Nacréens », proposé d'abord, ne sonnait pas polynésien. La nacre reste leur couleur d'accent. Le code garde `polynesiens`.

Peu de mots polynésiens, et seulement des mots répandus : fare, paepae, marae, va'a, tapa, pā, fono. Ils gardent leur forme en anglais.

Les noms des bâtiments qui changent (`names` de `KINDS`, par âge ; « = » : le nom européen reste). La traduction anglaise suit la même table.

| Sorte | Noms FR (âge 0 → 5) | EN |
|---|---|---|
| house | Fare de palmes / Fare sur paepae / Maison du pā / Maison de corail / Résidence à grand toit / Tour-récif | Palm fare / Fare on a paepae / Pā house / Coral house / Great-roof residence / Reef tower |
| farm | Jardin d'ignames / Tarodière / Jardins en terrasses / Séchoir à coprah / = / = | Yam garden / Taro patch / Terraced gardens / Copra dryer / = / = |
| gather | Feu de camp / Place des danses / Grande place des fêtes / Marché couvert / = / = | = / Dance ground / Great festival ground / Covered market / = / = |
| temple | — / Marae / Grand marae / Temple de corail / Centre culturel / Dôme des étoiles | — / Marae / Great marae / Coral church / Cultural centre / Dome of the stars |
| workshop | Tailleur d'herminettes / Atelier de tapa / Atelier des sculpteurs / = / = / = | Adze maker / Tapa workshop / Carvers' workshop / = / = / = |
| lumber | Abri du bûcheron / Coupe des cocotiers / Chantier des pirogues / = / = / = | = / Palm cutters / Canoe yard / = / = / = |
| quarry | Pierrier / Taille du basalte / Carrière de corail / = / = / = | = / Basalt cutting / Coral quarry / = / = / = |
| well | Point d'eau / Source captée / Citerne de pierre / = / = / = | = / Tapped spring / Stone cistern / = / = / = |
| pier | Coin de pêche / Ponton des pirogues / Parc à poissons / Port de pêche / = / Port aquacole | = / Canoe landing / Stone fish weir / = / = / = |
| harbor | — / Mouillage des pirogues / Port des pirogues doubles / = / = / Port-récif | — / Canoe anchorage / Double-canoe harbour / = / = / Reef harbour |
| shipyard | — / — / Chantier des va'a / = / = / = | — / — / Va'a yard / = / = / = |
| lighthouse | — / — / Feu de la passe / = / = / = | — / — / Pass beacon / = / = / = |
| fishmarket | — / — / Halle aux poissons / = / Marché du lagon / = | — / — / = / = / Lagoon market / = |
| health | Camp du guérisseur / Fare des remèdes / Maison des soins / = / = / = | = / House of remedies / House of care / = / = / = |
| school | Cercle des anciens / École des navigateurs / Maison du savoir / = / = / = | = / School of navigators / House of learning / = / = / = |
| landmark | — / — / Résidence du grand chef / Palais du roi / Musée des voyages / Musée des voyages | — / — / High chief's residence / King's palace / Museum of voyages / Museum of voyages |
| mill | — / — / Râperie de coco / Huilerie de coprah / = / = | — / — / Coconut grater / Copra oil mill / = / = |
| manor | — / — / Fare du chef / Maison du chef / = / = | — / — / Chief's fare / Chief's house / = / = |
| senate | — / Maison du conseil / Fale fono / = / = / = | — / Council house / Fale fono / = / = / = |
| fire | Guetteurs / Poste des vigies / = / = / = / = | = / Lookouts' post / = / = / = / = |
| police | — / Poste des gardes / = / = / = / = | (inchangé) |
| arena | — / Terrain de lutte / Joutes de pirogues / = / = / = | — / Wrestling ground / Canoe jousts / = / = / = |
| theater | — / Place des chants / Maison des danses / = / = / = | — / Song ground / House of dances / = / = / = |
| baths | — / Bassins d'eau douce / Bains de source / = / = / = | — / Freshwater pools / Spring baths / = / = / = |
| acropolis | — / Plateforme des chefs / … (même nom) | — / Chiefs' platform / … |
| forum | — / Marché du rivage / Halle du marché / = / = / = | — / Shore market / = / = / = / = |
| tavern | — / — / Fare des conteurs / = / = / = | — / — / Storytellers' fare / = / = / = |
| triumph | — / — / Trilithe de la victoire / = / = / = | — / — / Victory trilithon / = / = / = |
| cemetery | Tertre des ancêtres / Paepae des ancêtres / = / = / = / = | = / Ancestors' paepae / = / = / = / = |
| statue | Pierre dressée / Poteau sculpté / Sculpture de pierre / = / = / = | Standing stone / Carved post / Stone sculpture / = / = / = |
| fence | Palissade de bambou / Muret de basalte / Clôture de roseaux / = / = / = | Bamboo fence / Basalt wall / Reed fence / = / = / = |
| lamp | Torche / Torche de bambou / Lampe de bancoulier / = / = / = | = / Bamboo torch / Candlenut lamp / = / = / = |
| wall, gate | — / Palissade / Remblai du pā / = / = / = (porte : Porte de palissade / Porte du pā / =) | — / Palisade / Pā earthwork / … |
| arcology | — / … / Arcologie-récif | Reef arcology |

Le **bâton du fondateur** ([lore-enfers.md](lore-enfers.md)) reste un bâton, dessiné comme un bâton d'orateur sculpté. Son nom ne change pas.

## 6. Le Moderne et le Futuriste

Pour que les derniers âges ne redeviennent pas européens :
- **Moderne** : le village ressemble à une ville du Pacifique d'aujourd'hui qui assume ses formes. Les maisons sont des résidences sous un grand toit en coque (béton blanc ou tôle peinte), à brise-soleil de lattes et vérandas. Les grands bâtiments (temple devenu centre culturel, école devenue université, hôpital, musée) ont des **côtes de bois lamellé dressées** et des toits en coque, comme le Centre Tjibaou et le Parlement de Samoa. Les façades portent de grands motifs de tapa. Les infrastructures sans modèle propre (raffinerie, gare, aéroport, stades) gardent le modèle commun, recoloré.
- **Futuriste** : les **cités-récifs**. Les tours d'habitation sont des coques tressées nacrées empilées, ceinturées de jardins de taro et d'algues, sur des pilotis qui descendent dans les bassins. Les toits sont des **voiles solaires** tendues comme des voiles de pirogue. Les anneaux du compas d'étoiles brillent en néon violet. L'arcologie est un récif habité en gradins arrondis. Pas de cyan (Jadéens), pas de coupole (Sablais).

## 7. Le choix du peuple (comment il se débloque)

- Champ `world.civ` : `'polynesiens'`, absent = l'Europe. Une vieille sauvegarde se charge en Europe ; une partie polynésienne se recharge polynésienne.
- Le choix se fait **à la création d'une partie** (une ligne « Peuple » dans la fenêtre de la nouvelle partie, les Ceioniens par défaut). Il ne change plus ensuite. Les boutons disent **« Les Ceioniens (Europe) »** et **« Les Mahina (Polynésie) »**, l'origine en plus petit (`CIV_NAME` et `CIV_ORIGIN` de `src/civ.ts`). Dans les menus, on ne dit pas « Europe » pour le peuple. Le code garde `europe` (pas de `world.civ`), et `/bo` peut dire « Europe ». Une **pastille « Nouveau »** (dorée, `.newTag`) marque le bouton des Mahina, et « Nouvelle partie » de l'accueil quand `CIV_OPEN` est vrai, pour que les anciens joueurs sachent où cliquer (demande de l'auteur, 11 déc. 2026). Elle s'en va dès qu'une partie mahina est lancée ou rechargée (`mahinaIsNew`, clé `village-lowpoly:mahina-jouee` du stockage local, absente par défaut).
- **Pour tout le monde, au lancement d'une nouvelle partie** (décision de l'auteur, 11 déc. 2026). Pas de condition pour le débloquer.
- **Avant la fin des vagues 1 à 3** (décision de l'auteur, 11 déc. 2026) : le choix reste **caché** dans la fenêtre de la nouvelle partie. Il n'existe qu'au **bac à sable**, pour essayer. Raison : une sorte sans modèle propre garde le modèle européen recoloré, et un village à moitié européen décevrait. Le choix s'ouvre à tous quand la vague 3 est fusionnée (un drapeau dans le code, `CIV_OPEN`).

## 8. L'inventaire (sorte × âge)

**P** : propre (à dessiner) · **R** : repris (un modèle existant à adapter) · **C** : commun recoloré (le modèle européen avec la palette) · **Z** : bâti dans une zone de l'allié ou du rival, garde le style de la zone (inchangé) · **—** : n'existe pas à cet âge.

| Sorte | 0 | 1 | 2 | 3 | 4 | 5 | Remarque |
|---|---|---|---|---|---|---|---|
| house | P | P | P | P | P | P | toutes les variantes, et les maisons accolées qui fusionnent |
| gather | P | P | P | P | P | P | 3 × 3 |
| temple | — | P | P | P | P | P | |
| workshop | P | P | P | R | P | P | 3 : l'usine des repères (`landmarks.ts`, `pal` polynésienne) ; 5 : rang de la ligne d'horizon (`tier`) |
| farm | P | R | R | P | C | C | 1-2 : les rizières des Jadéens (`aField`) en tarodières |
| lumber | P | P | P | C | C | C | |
| quarry | P | P | P | C | C | C | |
| well | P | P | P | C | C | C | |
| health | P | P | P | P | C | P | |
| school | P | P | P | P | P | P | |
| landmark | — | — | P | P | P | P | |
| mill | — | — | P | P | C | C | |
| manor | — | — | P | P | P | P | |
| pier | P | P | P | P | C | P | |
| harbor | — | P | P | P | C | P | |
| shipyard | — | — | P | P | C | P | |
| lighthouse | — | — | P | P | C | P | |
| fishmarket | — | — | P | P | C | P | |
| pen | P | P | P | C | C | C | |
| fire | P | P | P | C | C | C | |
| police | — | P | P | C | C | C | |
| explorers | — | — | P | P | C | C | |
| senate | — | P | P | C | P | C | 4 : le fale fono moderne |
| theater | — | P | P | C | P | C | |
| arena | — | P | P | C | C | C | |
| baths | — | P | P | C | C | C | |
| acropolis | — | P | P | C | C | C | |
| forum | — | P | P | P | C | C | |
| tavern | — | — | P | C | C | C | |
| triumph | — | — | P | P | C | C | |
| cemetery | P | P | C | C | C | C | sobre, rien de macabre |
| arcology | — | — | — | — | — | P | |
| research | — | — | — | — | — | P | |
| offshore | — | — | — | — | C | P | |
| terminal | — | — | — | P | C | C | la gare de brique gothique ferait trop européenne |
| station | — | — | — | R | R | R | la gare des repères (`landmarks.ts`, `pal` polynésienne) |
| maglev | — | — | — | — | — | R | la gare futuriste des repères |
| watchtower, barracks, wall, gate | — | P | P | C | C | C | pā, palissades, terrasses |
| lamp, fence, statue | P | P | P | C | C | C | |
| pond | — | R | C | C | C | C | 1 : l'étang des jardins jadéens, sans pont en arc |
| commonSchool | — | — | — | R | R | R | Z, sauf « notre aile » de l’école commune, à notre style (un seul modèle repris pour les trois âges) |
| stable, apiary, mine, oilwell, refinery, brickworks, carworks, lab, watertower, observatory, airport, heliport, powerplant, racetrack, aerodrome, alpine, stadium, football, basket, tennis, waterpark, funfair, circus, zoo, barber, vfarm, fusion, concord, embassy, tradepost, hedge, flowerbed, bench, paving, fountain, coralpool | C | C | C | C | C | C | aux âges où ils existent |
| spaceport, frontTower, frontInfirmary, fort, battery, frontForge, garrison, milHospital, soldierClub, garrisonHouse, milHeliport, radar, allyBarracks, allyShipyard, allyHospital, merchantPort, exchangeHall, dispensary, researchCenter, gamesSite | Z | | | | | | chez l'allié ou le rival : inchangés (les bâtiments militaires de la tête de pont prennent la palette) |

Bilan : environ **123 modèles propres** et **9 repris** sur 393 paires. Le reste est recoloré ou garde le style de sa zone. À 15 à 20 modèles par vague, **8 vagues**.

## 9. Les vagues

Vague 0, l'aiguillage (pas de modèle), **faite le 11 déc. 2026** : `world.civ` et sa sauvegarde, la table de recoloration du commun (`civTint`, appliquée par `setTint` dans `Parts.add`), l'aiguillage de `getModel` (clé de cache avec le peuple, `mahinaModel` pour les paires de `CIV_DONE`), le test de couverture, le choix « Peuple » au bac à sable (fenêtre de l'âge de départ à l'accueil, et « Nouvelle partie » en jeu ; les noms des âges des boutons suivent le peuple), les noms des âges des Mahina partout dans l'interface (`byCiv`), le mécanisme des noms de bâtiments (`MAHINA_NAMES`, vide : chaque vague ajoute les siens), le blason des Mahina (trois formes, sept symboles à eux et les vagues, défaut bleu nuit et argent au croissant de lune, en voile), le peuple dans le signal de partie (`v`), la base (migration 0011) et la fiche de `/bo`, la carte de confidentialité.

Pour l'essayer : accueil › Bac à sable › Jouer, choisir « Les Mahina » au-dessus des âges. Pour l'ouvrir à tous après la vague 3 : `CIV_OPEN = true` dans `src/civ.ts`, puis montrer la rangée « Peuple » hors du bac à sable (fenêtre de l'accueil et `chooseDifficulty`).

Vague 1, **faite le 11 déc. 2026** (18 modèles, `mahinaModel`) :
- **Maisons** : fare de palmes jusqu'au sol, fale rond ou fare et son grenier sur pilotis (0) ; fare de nattes sur paepae, poteaux sculptés et frise de tapa à l'entrée, carré de taros (1) ; maison du pā (2) : maison à pignon et porche (whare) sur une terrasse de terre, murs de planches, toit de roseaux, planches de rive rouges aux points de nacre, tête de faîte aux yeux de nacre, palissade de pieux pointus derrière, buttes de patates douces, et selon la variante un grenier sur un poteau, un abri du four ou un poteau sculpté. L'auteur trouvait l'Antiquité et le Médiéval trop proches (11 déc.) : le Médiéval quitte les fare ovales et les paepae pour les pā ; maison de chaux de corail, toit de tôle peinte arrondi, véranda à poteaux sculptés, cuisine de palmes et citerne derrière (3) ; résidence à grand toit en coque (bois lamellé ou béton), côtes de bois, brise-soleil, grand motif de tapa au pignon, panneaux solaires (4) ; tour-récif de coques nacrées empilées sur pilotis, jardins d'algues et de taros, néon violet, voile solaire au sommet, trois variantes (5). Une maison accolée prolonge sa plateforme jusqu'à la voisine (âges 1 à 4, passerelle vitrée au Futuriste).
- **Place du village** (3 × 3, une place restée en 2 × 2 garde le modèle commun recoloré) : grand feu, bancs de troncs, tambours, pirogues tirées au sec (0) ; place des danses dallée de corail et sa plateforme des anciens (1) ; grande place des fêtes en pā : terrasse et palissade, grande maison de réunion à pignon et porche, deux greniers sur poteau, place nue devant et sa porte sculptée rouge, danse d'accueil, grande pirogue double, bannières aux couleurs du blason (2) ; marché couvert de chaux et de tôle (3) ; parc au pavillon de côtes de bois lamellé et au dallage à motif de tapa (4) ; agora des cités-récifs en gradins, coque nacrée, voiles solaires, compas d'étoiles en néon (5).
- **Bûcheron** : abri de palmes et troncs de cocotiers, faisceau de perches dressées en cône, séchoir des perches fendues, poteau sculpté (0) ; coupe des cocotiers à ciel ouvert (pas de fare sur paepae : c'est la maison), chevalets en croix chargés de troncs, haut séchoir des cordes de coco entre deux poteaux sculptés, le grimpeur et son échelle à encoches (1) ; chantier des pirogues sous un abri à pignon ouvert, le tronc qu'on creuse, l'étrave et les hautes poupes rouges qui attendent, la grande pirogue double finie, voile dressée (2).
- Règle des planches d'ensemble (relecture du 11 déc.) : chaque modèle a quelque chose qui monte (falaise, perches, poteau, voile), jamais seulement des palmiers sur un sol plat.
- **Carrière** : pierrier de basalte et tailleur d'herminettes (0) ; taille du basalte : haute falaise d'orgues, chèvre de levage qui monte un bloc, statue d'ancêtre qu'on dégage du bloc, traîneau tiré à la corde (1) ; carrière de corail, chèvre de levage, four à chaux (2).
- Noms (`MAHINA_NAMES`) : Fare de palmes, Fare sur paepae, Maison du pā, Maison de corail, Résidence à grand toit, Tour-récif ; Place des danses, Grande place des fêtes, Marché couvert ; Coupe des cocotiers, Chantier des pirogues ; Taille du basalte, Carrière de corail.
- Planche : le studio du projet (`.claude/studio/`, `?civ=polynesiens&planche=<nom>&list=<âge>:house#0,…,house@eu`), l'image enregistrée par `.claude/studio/save-server.mjs`.

Vague 2, **faite le 11 déc. 2026** (18 modèles, `mahina/vague2.ts`), planches dans `.claude/civ-polynesiens/planche-age<N>-vague2.png`, à montrer à l'auteur :
- **Lieu de culte** (dessiné pour une case, agrandi ×1,85 comme le temple européen) : marae, cour de corail bordée de pierres dressées, ahu de basalte à deux gradins et ses planches sculptées sobres (unu), estrade aux offrandes, petit fare des gardiens, grand arbre du lieu (1) ; grand marae du pā : une cour sacrée de pierre et non une maison (la maison du pā est déjà un whare sur terrasse), ahu de basalte à trois gradins, cinq grands poteaux rouges sculptés et leurs planches, autel, fidèles assis face à l'ahu, petite maison du prêtre, porte rouge (waharoa), arbres rouges en fleurs (2) ; temple de corail : nef ovale de chaux au toit de tôle peinte arrondi, clocher et sa flèche, rosace, frises de tapa, enclos de chaux, presbytère à véranda, fidèles et couronnes de fleurs (3) ; centre culturel : trois cases de côtes de bois lamellé ouvertes devant, comme le Centre Tjibaou, galerie basse, tapa incrusté dans le parvis, scène en plein air, jardin des plantes du pays, pirogue sculptée (4) ; dôme des étoiles : deux coques nacrées croisées sur pilotis, nervures tressées, compas d'étoiles en couronne de piliers et de néon violet, voiles solaires (5). Rien de grimaçant ni de macabre, pas de moai.
- **Atelier** (agrandi ×1,85) : tailleur d'herminettes sous un appentis de palmes haut au dos (pas de hutte ronde : c'est la maison), meule dormante, haut râtelier à deux étages entre deux poteaux sculptés (0) ; atelier de tapa en plein air sur sa grande natte (pas de fare sur paepae : c'est la maison), trois hauts cadres où sèchent de grandes étoffes peintes, enclume de bois et batteuses, auge des écorces, étoffes qui sèchent à terre et sur des cordes, mûriers à papier, peintre, grenier (1) ; atelier des sculpteurs du pā : abri à pignon ouvert sur sa terrasse, palissade, coque qu'on creuse, poteaux et panneaux rouges, pataka (2) ; huilerie de coprah reprise de l'usine des repères (`landmarks.ts`), redessinée ici : halle de chaux en dents de scie de tôle peinte, cheminée de corail, citerne, wagonnet de coprah (3) ; bureaux sur quatre étages, brise-soleil de lattes, toit en coque, côtes dressées au pignon, grand tapa sur le mur aveugle (4) ; grande voûte ouverte d'arches de nacre tressée en file, deux travées de verre perle, établis allumés, coque qu'on tresse tenue en l'air par une grue de nacre, voile solaire (5). Ce n'est plus une tour (relecture du 11 déc.) : la tour-récif est la maison, l'atelier s'étale, et il ne suit donc pas le rang de la ligne d'horizon (`tier`).
- **Champ** : jardin d'ignames, buttes et perches, bananiers (0) ; tarodière reprise des rizières des Jadéens (`aField`) : deux ou trois bassins à diguettes, canal bordé de basalte, grenier sur pilotis (1) ; jardins du pā : deux terrasses de kūmara, une tarodière en contrebas, petit whare-cellier, pataka, palissade (2) ; séchoir à coprah au toit de tôle roulé sur ses rails, magasin à coprah sur pilotis bas, en tôle peinte verte ou bleue (jamais rouille : c'est la maison), bascule, tas de bourres, clôture chaulée (3).
- **Point d'eau** : source entre les pierres, bambou qui amène l'eau d'en haut sur des fourches de plus en plus hautes, poteau gardien, calebasses (0) ; source captée : mur de basalte, gouttière de bambou, bassin dallé, trop-plein vers les taros, poteau gardien, abri des calebasses, pierre à laver, linge sur la corde (1) ; citerne de pierre du pā sous un whare ouvert, terrasse et palissade, perche à balancier, chéneau de bambou, porteurs d'eau (2).
- Noms : Marae, Grand marae, Temple de corail, Dôme des étoiles (le centre culturel garde le nom européen) ; Tailleur d’herminettes, Atelier de tapa, Atelier des sculpteurs ; Jardin d’ignames, Tarodière, Jardins en terrasses, Séchoir à coprah ; Source captée, Citerne de pierre.
- Densité : chaque modèle vise le nombre de triangles du modèle européen de la même paire (mesuré, 84 % au moins). L'âge 2 reprend les formes de `pa.ts`.
- Reste de la vague 2 selon la section 10 : **les habitants** (costumes par âge), pas faits dans cette session.

Vague 3, **faite le 11 déc. 2026** (17 modèles, `mahina/vague3.ts`, paires et noms dans `civ-mahina/vague3.ts`), tous en 2 × 2 :
- **Lieu de soins** : camp du guérisseur, hutte à vapeur de nattes sur ses arceaux (pas de fare jusqu'au sol, c'est la maison), abri ouvert où il masse les malades, jardin de cordylines et de noni clos de bambou, feu des tisanes (0) ; long appentis des malades au toit plat de palmes penché vers l'avant sur ses poteaux sculptés (pas de fare ovale, c'est la maison), hutte à vapeur, bassin d'eau douce, carrés de remèdes bordés de basalte (1) ; lieu du guérisseur, sans maison : grand bassin d'eau chaude cerclé de basalte qui fume, ses baigneurs, abri ouvert à pignon des malades, plus haut, sur leurs nattes, haut séchoir des herbes à trois perches, jardins des plantes qui soignent, grenier aux herbes sur son poteau, palissade basse (2) ; hôpital en pavillons de chaux de corail autour d'une cour plantée, toits de tôle peints en bleu (les maisons les ont rouille), vérandas à poteaux sculptés, enseigne à la croix (3) ; le Moderne reste recoloré ; clinique des cités-récifs, pavillon nacré sous sa lentille de verre perle et son haut mât à la croix de lumière (pas de tour de coques, c'est la maison), nacelles de repos sur les bassins de soins (5).
- **École** : cercle des anciens sous le grand banian, haut poteau sculpté des ancêtres, étoiles dessinées dans le sable, tronc qu'on creuse en pirogue (0) ; école des navigateurs, grande natte d'ombre tendue à plat sur six poteaux sculptés (pas de fare), **compas d'étoiles** de pierres devant, pirogue double d'étude voile dressée sur ses chevalets (1) ; école des navigateurs en plein air : grand compas d'étoiles de pierres à deux cercles, le maître au centre et les élèves assis autour, abri ouvert des leçons derrière, poteaux gardiens, pirogue double en modèle sur ses chevalets (2) ; école de chaux, cloche sous son toit de palmes, jardin de taros, petit fare où l'ancien raconte les étoiles (3) ; université sous un toit en coque de béton blanc enjambé de côtes de bois, amphithéâtre rond couronné de lattes, théâtre de plein air (4) ; campus des cités-récifs, planétarium en longue coque (jamais une coupole) ceint des anneaux du compas d'étoiles, aile des salles en longue coque tressée couchée sur pilotis au-dessus du bassin, voiles solaires sur son dos (pas de tour de coques, c'est la maison) (5).
- **Résidence du grand chef**, qu'on garde à travers les âges comme le château européen : les **mêmes trois gradins de basalte** et les deux poteaux gardiens à tous les âges. Au Médiéval, le grand pā fortifié sur sa colline : les trois gradins en hautes terrasses de terre herbue aux talus raides (0,72 au sommet), hauts pieux, double palissade, grande porte sculptée rouge (waharoa), plates-formes de combat sur poteaux (plus de 1), grande maison du chef au sommet, grand poteau sculpté et mât à bannière (vers 1,6), tambours d'alarme, bannières (2) ; palais du roi à deux étages de galeries, toit de tôle arrondi, grille de chaux et de fer (3) ; musée des voyages, verrière sous un toit en coque de bois lamellé comme tous les toits du Moderne, que distinguent sa forme et le très haut bouquet de côtes dressées (vers 1,7) qui se voit de loin, pirogue double voile hissée devant (4) ; musée en immense pirogue double de nacre posée sur pylônes au-dessus d'un bassin de lagon, ses deux coques pour galeries, sous deux voiles géantes en pince de crabe tissées de bandes bleu nuit, tressage et verre perle (vers 1,7), gradin de basalte gardé en relique, compas d'étoiles et vraie pirogue d'origine sur le parvis (5, refait le 11 déc. : l'ancienne coque à mât ne marquait pas assez, et seule la maison est une tour). Le nom « Musée des voyages » reste au Futuriste : « Musée du château » n'aurait pas de sens chez les Mahina.
- **Moulin** : râperie de coco à ciel ouvert, sans maison : grande aire de séchage aux nattes couvertes de demi-noix, haut trépied où l'on tord la fibre pour presser la crème, mortiers et longs pilons, auvent de palmes plat des râpeuses, grenier à coprah sur ses hauts pilotis, palissade (2) ; huilerie de coprah aux toits de tôle peints en vert (la maison les a rouille, le soin bleus), salle des machines et cheminée, séchoirs à toits de tôle roulants, wagonnet vers le port (3).
- L'âge 2 reprend les formes des pā (`mahina/pa.ts`), mais chacun a sa silhouette : pas de maison à pignon au centre du soin, de l'école, du monument ni du moulin (le reproche fait au lieu de culte de la vague 2). Même règle aux autres âges : chaque modèle se distingue de la maison du même âge et des autres de la vague, sur une planche où la maison est posée à côté. La vie autour vient de `mahina/vie.ts` : cochons, poules, chiens, filets, nattes roulées, calebasses, linge de tapa, vélos, lanternes de nacre, jardins de coraux, planches de surf, enfants. Densité : de 62 à 340 % du modèle européen de la même paire, toutes sous le plafond de 4 500 triangles (l'école et l'université européennes le dépassent).
- Petites formes propres à la vague (dans `vague3.ts`, à verser au kit si une autre vague en a besoin) : `starCompass`, `fightStage` (plate-forme de combat), `paGate` (porte sculptée rouge), `pole` et `mortar` (trépied, pilons), `bigTree`, `herbBed` et `ti` (cordylines), `hullRibs` (côtes sur un `hullRoof`), `holoCanoe`, `gasLamp`, `flag`, `banner`.
- Planches : `.claude/civ-polynesiens/planche-age<N>-vague3.png` (studio sur le port 5302 dans la copie de la vague).

Vague 4, la mer, **faite le 11 déc. 2026** (18 modèles, `mahina/vague4.ts`, et les navires), planches dans `.claude/civ-polynesiens/planche-age<N>-vague4.png` :
- **Coin de pêche** : plage, piège de pierres en pointe dans l'eau, pirogue tirée au sec, séchoir, four de terre, poste du guetteur sur trois perches liées (0) ; ponton des pirogues : plate-forme de basalte et jetée de rondins sur pieux, deux va'a amarrés, abri à pirogues (1) ; parc à poissons du pā : enclos de deux murets de basalte dans l'eau, poissons et nasse, pêcheurs au filet tendu, terrasse au whare et au pataka (2) ; port de pêche : wharf de planches peintes, hangar de chaux au toit de tôle arrondi, va'a de pêche à quai, citerne (3) ; port aquacole : passerelle de nacre, cages flottantes cerclées de néon, pavillon de nacre sur pilotis, jardins de coraux (5).
- **Port** (3 × 3, il garde le plan du port européen que le jeu suppose : quai au bord +z, jetée à droite, voir `berths.ts` et `seaRoutes.ts`) : mouillage des pirogues, margelle de corail, jetée de basalte et son feu, maison des pirogues (fare va'a) et sa pirogue double, magasin sur paepae, tambour d'arrivée (1) ; port des pirogues doubles du pā : quai de pieux, jetée de rondins et tour de guet, terrasses et palissade, grande maison des pirogues ouverte, pataka, porte rouge (2) ; port de commerce : quai de chaux de corail, entrepôts au toit de tôle, grue à vapeur, rails et coprah (3) ; port-récif : quai de nacre, entrepôts en coques tressées, portique de côtes, capsules, compas d'étoiles (5).
- **Chantier naval** : chantier des va'a du pā, la pirogue double qu'on achève sur sa cale, échafaudage lié, grande maison ouverte où l'on creuse un tronc, fosse à chauffer les bordés (2) ; cale de fer, vapeur à balancier en chantier, atelier de chaux (3) ; dock de nacre, catamaran à foils sur sa cale, bras articulés, arches de côtes tressées (5).
- **Phare** (son faisceau passe par `K.beam`, comme le phare européen) : feu de la passe, tour de quatre perches liées sur un cairn, grand feu sous un toit de palmes, maison des guetteurs (2) ; tour de chaux à bandes bleu de nuit et frises de tapa, lanterne et coupole verte, logis du gardien, jardin, mât de signaux, cloche de brume (3) ; tour de nacre en coques empilées, nervures en spirale, compas d'étoiles au sol où l'on apprend les étoiles aux enfants (5).
- **Halle aux poissons** : auvent de nattes sur poteaux rouges, poissons sur les nattes, fumoir, et le whata : plate-forme haute sur quatre poteaux sculptés où sèche le poisson (2) ; criée de chaux au toit de tôle arrondi sur poteaux sculptés, tables, bascule, étals, réverbères (3) ; marché du lagon : grande coque tressée, bassins de verre perle, étals sous auvents de nacre (5).
- **Navires** (`src/render/models/civShips.ts`) : pirogue à balancier (pêche), grande pirogue double (commerce et guerre, Antiquité et Médiéval), vapeur à balancier (Industriel), catamaran à moteur (Moderne), catamaran à foils et voile solaire (Futuriste). Ils remplacent nos navires seulement, ceux des autres peuples gardent les leurs. Aiguillage, Europe inchangée : `freighter` de `models.ts` (navire du port, `cargoShip`, étape du voyage), `vesselModel` de `seaTraffic.ts` (pêche et commerce, la clé de cache porte le peuple), `ourShipModel` d'`ourShips.ts` (notre flotte : `galleon` en pirogue double de guerre, `ironclad` en vapeur, `destroyer` en catamaran à moteur, au Moderne comme au Futuriste), `cargoModel` de `cargoShips.ts` (cargos des routes de commerce, mesures de `civCargoDims`). Tous sous les 3 500 triangles de `flotte.test.ts`.
- Noms : Ponton des pirogues, Parc à poissons ; Mouillage des pirogues, Port des pirogues doubles, Port-récif ; Chantier des va’a ; Feu de la passe ; Marché du lagon.
- Densité : le budget de la taille (3 000, 4 500, 6 500 triangles) passe avant le modèle européen, plus lourd que lui pour le port (13 700 à l'Antiquité), la halle (11 000 à 12 000) et le phare (5 800 à 7 000). Chaque modèle approche alors le budget (de 93 à 100 %). Comme aux vagues 1 à 3, chacun a quelque chose qui monte et aucun ne reprend la silhouette de la maison de son âge.

Vague 5, services et maisons du chef, **faite le 11 déc. 2026** (17 modèles, `mahina/vague5.ts`, paires et noms dans `civ-mahina/vague5.ts`), tous en 2 × 2, planches dans `.claude/civ-polynesiens/planche-age<N>-vague5.png` (studio sur le port 5304 dans la copie de la vague) :
- **Enclos** : enclos ovale de branches liées, cochons et porcelets, appentis, vieil arbre mort où dorment les poules, bananiers (0) ; deux enclos ronds de basalte sec, poulailler sur pilotis sous son petit toit de palmes, poteau sculpté, fosse où fermente le fruit de l'arbre à pain (1) ; terrasse et palissade du pā, cour des cochons, fosse à kūmara (rua) sous un toit au ras du sol, pataka, cour des poules (2).
- **Maison du chef** (la plus belle maison de son âge) : deux terrasses du pā, grand whare au porche profond et aux panneaux sculptés (poupou), pataka sur la cour basse, haut poteau sculpté, bannière, pirogue (2) ; maison en U sur son paepae, deux ailes et pavillon d'entrée à deux étages et balcon, toits de tôle peints en vert et bleu (jamais rouille, c'est la maison), citerne dans la cour, grille de chaux et de fer, massifs, poteaux gardiens (3) ; trois pavillons sous des coques de bois lamellé, le grand sur un socle de basalte, bassin, pavillon sur pilotis, abri à voiture en lattes (4) ; lentille de nacre basse sur pilotis au toit-jardin, deux voiles solaires, pavillon des invités, gradins en arcs, bassin de pluie cerclé de néon, éolienne (5).
- **Poste des pompiers** : tour de guet liée sur un tertre de pierres sous un dais de palmes, bûcher d'alerte, bambous d'eau, battes à feu (0) ; cairn de basalte à trois gradins, abri du guetteur et corbeille à feu au sommet, bassin de pierre et aqueduc de bambou (1) ; haute tour liée du pā (vers 1,16) et son petit whare ouvert, citerne et balancier à eau, chaîne de trois porteurs, abri à fumer (2).
- **Poste de garde** : cour de corail, muret de basalte, deux abris en A face à face, siège du juge, rahui (pieu d'interdit), râtelier de lances, gardes (1) ; plate-forme de garde haute sur six poteaux sculptés et son petit whare ouvert, gong, rahui, aire d'entraînement, banc des juges (2).
- **Société des explorateurs** : terrasse et palissade, long whare ouvert des vivres, mât de voyage à la voile en pince de crabe, perchoir des oiseaux qu'on emporte pour trouver la terre, pirogue double chargée sur ses rouleaux, plants et cochon (2) ; maison de chaux aux toits de tôle peints, tour carrée et lanterne vitrée, girouette, anémomètre, lunette, mât de signaux, rose des vents au sol, véranda à poteaux sculptés, table des cartes, abri météo (3).
- **Conseil** (le lieu respecté où l'on parle) : fale fono ovale ouvert sur deux gradins de corail, couronne de poteaux, chefs assis, bol à kava, malae devant (1) ; pas de maison (la maison de l'âge a le grand toit à pignon) : place du conseil ouverte, le malae bordé de pierres blanches, entouré sur trois côtés de longs abris bas sans murs au toit de palmes d'un seul pan, où s'assoient les anciens, tribune de basalte des orateurs au fond et son panneau sculpté, très haut poteau des ancêtres (vers 1,5) à la vergue et aux deux bannières qu'on voit de loin, tambours (2) ; salle ovale de verre sous une coupole de bois lamellé en bardeaux, colonnade, tentures de tapa, bassins en croissant, et dans le jardin le petit fale rond d'autrefois (4).
- Noms : Fare du chef, Maison du chef ; Maison du conseil, Fale fono ; Poste des vigies.
- Densité : chaque modèle approche le budget de 4 500 triangles (de 3 174 pour la maison du chef du Futuriste à 4 490), au-dessus du modèle européen sauf la société des explorateurs et le conseil du Moderne, dont les modèles européens dépassent le budget (5 200 à 5 400).
- Petites formes propres à la vague (dans `vague5.ts`) : `birdPerch`, `voyageMast`, `rahui`, `spearRack`, `lashedTower`, `poupou`, `pyre`, `gong`, `judgeSeat`, `guard`, `pavilion`, `councilShed`.

Vague 6, loisirs et vie publique, **faite le 11 déc. 2026** (17 modèles, `mahina/vague6.ts`, paires et noms dans `civ-mahina/vague6.ts`), planches dans `.claude/civ-polynesiens/planche-age<N>-vague6.png` (studio sur le port 5305 dans la copie de la vague) :
- **Théâtre** : place des chants, gradins de terre en demi-cercle, aire de danse de corail, scène de basalte, trois grandes étoffes de tapa pendues au linteau entre deux poteaux sculptés, frange de feuilles (1) ; maison des danses du pā, scène en terrasse, whare ouvert aux poupou et au mur de tukutuku, aire de danse, porte sculptée, perches à flammes (2) ; conque de spectacle, demi-coque de béton doublée de bois lamellé, pelouse et sa foule, foyer de verre, mâts d'éclairage, pylône de tapa (4).
- **Arène** : terrain de lutte en ellipse, gradins de terre herbue qui finissent en talus (pas de mur, pas de colisée), dais des chefs, lutteurs au centre (1) ; joutes de pirogues, trois terrasses du pā pleines de monde, bassin du lagon, deux pirogues doubles qui joutent, tour des juges (2). Le spectacle du tournoi (`o.bare`) retire les lutteurs : il fait encore paraître ses chevaliers ou ses boxeurs européens.
- **Thermes** : bassins d'eau douce, falaise de basalte et cascade, trois bassins qui descendent, gouttière de bambou sur fourches, baigneurs, femmes qui lavent le tapa, linge qui sèche, bananiers (1) ; bains de source du pā, terrasses de pierre blanche et rose qui débordent, geyser, panier qui cuit dans l'eau qui bout (2).
- **Acropole** : la plateforme des chefs, la même aux deux âges, quatre gradins de dalles de corail sur un socle de basalte, escalier de face et ses bornes, grand banian au sommet, siège du chef, kava, allée de pierres dressées, foule de la cérémonie assise, tambours, conque, offrandes (1) ; le pā s'y installe : panneaux sculptés rouges, palissade au sommet, porte, plates-formes de combat, haut poteau des ancêtres, pirogue de guerre, haka (2).
- **Forum** : marché du rivage, nattes de marchandises sous des auvents de nattes, pirogues tirées sur le sable (1) ; cour du pā, long whare ouvert, séchoir, pataka (2) ; halles de fer à la mode de Papeete, voûte, lanterne, pignons à éventail, fronton et horloge, marchandes de fleurs, camion (3).
- **Taverne** : fare des conteurs, hutte ronde ouverte en roseaux sur une terrasse, feu, conteur (2).
- **Cimetière** (sobre) : tertre herbu cerclé de pierres dressées et de galets blancs, tertres des familles, arbre à fer (toa), abri de nattes de ceux qui veillent (0) ; paepae des ancêtres, enclos de pierres sèches, plate-forme de la famille du chef en dalles de corail, tombes couvertes de galets blancs, frangipaniers (1).
- **Monument de la victoire** : trilithe de pierres effilées et usées au lichen, sur un paepae, étraves sculptées et armes prises, haka, tambours (2) ; le trilithe refait en chaux sur des socles de basalte, ligatures de sennit, linteau débordant à grande frise de tapa, croissant de nacre cornes en haut, massifs, réverbères, ancre et hélice (3).
- Noms : Place des chants, Maison des danses ; Terrain de lutte, Joutes de pirogues ; Bassins d'eau douce, Bains de source ; Plateforme des chefs ; Marché du rivage ; Fare des conteurs ; Paepae des ancêtres ; Trilithe de la victoire.
- Densité : de 2 092 triangles (taverne) à 6 438 (terrain de lutte), tous sous leur budget. De 50 à 170 % du modèle européen, moins pour l'acropole (le modèle européen dépasse 10 000) et le cimetière de l'âge 1.
- Petites formes propres à la vague (dans `vague6.ts`) : `arcSteps` (gradins en ellipse, talus herbu en option), `fan` et `crowdArc` (foule assise bon marché), `banner`, `streamers`, `gate`, `banyan`, `ti`, `plumeria`, `banana`, `matAwning`, `bed`, `goodsMat`, `slitDrum`, `beached`, `stadiumWater`, `stonePool`, `slabTier`, `fightStage`, `monolith`, `grave`, `truck`, `umbrella`, `anchor`.

Vague 7, le futur et la défense, **faite le 11 déc. 2026** (16 modèles, `mahina/vague7.ts`, paires et noms dans `civ-mahina/vague7.ts`, et les soldats), planches dans `.claude/civ-polynesiens/planche-age<N>-vague7.png` (âges 1, 2, 3-4 et 5) et `soldats-vague7.png` (studio sur le port 5366, enregistrement sur le 5306, dans la copie de la vague) :
- **Rempart** (Palissade, Remblai du pā) et **porte** (Porte de palissade, Porte du pā) : ils se raccordent comme les européens, avec le même mécanisme refait dans `vague7.ts` (masque des côtés et des tours voisines de `ramparts.ts`, bras du centre au bord, miroirs, soudure aux tours de garde) et les mêmes hauteurs de chemin de ronde (`WALK`, que lisent les sentinelles) et rayons de tour (`TOWER_R`). Antiquité : pied de basalte sec, palissade de pieux aux pointes durcies et ses ligatures, chemin de ronde de perches au dedans, échelle taillée ou tapa pendu, pieux plantés en biais au dehors ; aux bouts et aux angles une tour de basalte et son abri de palmes, en ligne droite un poteau sculpté et sa torche ; la porte : deux piliers de basalte, passerelle liée où marche le guetteur, linteau à frise de tapa, battants de perches ouverts vers le dedans. Pā : remblai de terre en deux gradins à banquettes herbues (`bank`), palissade au bord du dehors, fossé et ses pieux, marches de rondins ; aux bouts et aux angles une plate-forme de combat (pūwhara) sur sa butte, en ligne droite un grand pieu à tête rouge ; la porte : la grande porte rouge sculptée (waharoa) entre deux buttes, plate-forme de combat au-dessus du passage, battants de planches.
- **Tour de garde** : tour carrée de basalte en assises, plate-forme de perches qui déborde, abri de palmes, guetteur, conque, râtelier, pierres de fronde, bannière (1) ; plate-forme de combat haute sur sa butte du pā, quatre poteaux rouges, petit whare ouvert, palissade, gong et trompe (2).
- **Caserne** : terrain des guerriers dans un enclos de basalte, abri des tambours à fente (lali) au toit de palmes en pyramide, tour de guet liée, appentis des massues, deux qui s'exercent au bâton, rang de frondeurs face aux calebasses, pierre qu'on soulève (1) ; terrasse du pā à palissade (`stakeFence`, haute au fond et à gauche, basse devant et à droite pour qu'on voie la cour), porte rouge, plate-forme de combat, long whare ouvert de l'armurerie et ses deux râteliers, grande pirogue de guerre (waka taua) au haut étambot sculpté tirée sur ses rouleaux, terrain d'entraînement de sable bordé de pierres (deux paires au bâton, le maître d'armes), pas de tir de trois frondeurs face aux calebasses et leur tas de pierres, haka en rangs face au chef de guerre, gong, râtelier près de la porte (2). Les guerriers y sont dessinés torse nu (teint et pagne rouge) plutôt qu'aux habits sombres de l'âge.
- **Gare centrale** (3 × 3, mêmes trois voies en cul-de-sac que l'européenne) : quais de corail, halle de chaux sous une voûte de tôle peinte verte à nervures sur arcs de fer et verrière au faîte, bâtiment des voyageurs au toit de tôle, véranda à poteaux sculptés, tour de l'horloge, voyageurs, coprah, grue à eau (3).
- **Petites gares** (reprises, la voie et les quais à la place de l'européenne) : gare de chaux au toit de tôle bleu, auvent de tôle à lambrequin sur poteaux sculptés, abri de palmes en face (3) ; toit papillon de tôle et de bois lamellé (pas la coque, c'est la maison), citerne, auvent de lattes, grand tapa sur le mur aveugle, planches de surf (4) ; hall en lentille de nacre, long auvent de nacre tressée en coque renversée au-dessus du quai, néons violets (5). **Gare maglev** (reprise) : côtes de nacre qui enjambent la voie, hall de deux lentilles, tour de l'ascenseur au compas d'étoiles (5).
- **Arcologie-récif** : un récif habité en cinq gradins arrondis sur pilotis dans un lagon, bandeaux de verre perle, jardins de taro et d'algues, bulles d'habitation, tubes d'ascenseur, couronne du compas d'étoiles et voiles solaires au sommet, quai et va'a devant (5). **Institut de recherche** : grand anneau dressé du compas d'étoiles sur son socle de basalte, laboratoires en coques sur pilotis, bassin à vagues et sa pirogue d'essai, serre (5). **Ferme marine** : ferme perlière, lignes de perles noires et blanches, maison de greffe sur pilotis, radeau de travail, bacs de bénitiers, halle de tri tressée, séchoirs d'algues, grande voile-éolienne, pirogue à voile (5).
- Noms : Arcologie-récif ; Remblai du pā ; Porte du pā (les autres gardent le nom européen).
- Densité : budgets tenus (6 361 pour la gare centrale, 4 402 et 4 364 pour les casernes), la ferme marine reste sous l'européenne (4 938 contre 13 154, qui dépasse le budget).
- **Soldats** : `render/civSoldiers.ts`, appelé par `makeSoldier` quand la partie est mahina (clé du cache de géométrie préfixée `mahina|`, teints à eux, portraits des troupes rangés par peuple). Les rôles, l'arme tenue et le geste ne changent pas (`hold`). Préhistoire au Médiéval, chaque rôle a sa silhouette : le fantassin à la massue et au chignon (buste nu et collier, puis cuirasse de bourre de coco tressée et écharpe au blason, puis aux pā manteau de lin à bordure au blason et massue courte de pierre verte, mere) ; le lancier à la crête de plumes noires et à la pèlerine de tapa brune, lance barbelée, bouclier tressé de pandanus dès l'Antiquité (aux pā : bouclier de lin à bossette de jade, crête noire et blanche) ; le frondeur (à la place de l'archer) au poncho de tapa crème à motifs (tiputa, teint à l'ocre aux pā), fronde enroulée sur la tête, bourse de pierres ; le champion (le rôle du chevalier) à la cape de plumes, au pendentif de jade et au long bâton sculpté (taiaha). Dès l'Industriel : vareuse au blason et sulu à liseré, chapeau tressé, puis béret, puis armure de nacre à liseré violet, sur l'arme européenne du rôle. Les gendarmes, pompiers, mineurs et soignants gardent la tenue commune. Le frondeur et la tour de garde lancent une pierre ronde (`CombatFx.stone`, choisie dans `battleUnits.ts` quand la partie est mahina) au lieu de la flèche.
- Petites formes propres à la vague (dans `vague7.ts`) : `prismX`, `vault`, `vaultRib`, `starRing`, `butterflyRoof`, `stakeFence`, `bank`, `warCanoe`, `waharoa`, `fightStage`, `slitDrum`, `drumHouse`, `lashedTower`, `weaponRack`, `slinger`, `slingTarget`, `hakaRows`, `stationTrack`.

Vague 8, décorations et finitions, **faite le 11 déc. 2026** (11 modèles, `mahina/vague8.ts`, paires et noms dans `civ-mahina/vague8.ts`), planches dans `.claude/civ-polynesiens/planche-age<N>-vague8.png` (âges 0, 1 et 2), `planche-ecole-commune-vague8.png` et `commun-age<N>.png` (la relecture du commun, âges 0 à 5) (studio sur le port 5367, enregistrement sur le 5307, dans la copie de la vague) :
- **Réverbère** : torche de frondes liées, petite torche et fagots, pêcheur assis (0) ; Torche de bambou à nœuds sur un petit paepae de corail, coupe d'huile, ligatures, tapa qui flotte, tī (1) ; Lampe de bancoulier pendue à la potence d'un poteau rouge du pā, ihoiho de noix enfilées, mortier (2).
- **Clôture** (se raccorde par le masque des côtés comme l'européenne) : Palissade de bambou à deux traverses liées et gros pieu central (0) ; Muret de basalte en blocs, couvertine de dalles de corail, mousse et fougères, pilier central plus haut (1) ; Clôture de roseaux : pieux à tête rouge, panneau de roseaux, lattes liées noir et rouge, lin et buttes de kūmara (2).
- **Statue** : Pierre dressée émoussée (pas de pointe d'obélisque), collier de feuilles, cercle de galets blancs, offrande (0) ; Poteau sculpté sur paepae, chevrons, bande de tapa, tête de gardien aux yeux de nacre, bol à kava (1) ; Sculpture de pierre : gardien assis sur deux gradins de basalte, poteaux rouges, palissade basse (2).
- **Mare aux taros** (reprise, 1) : eau cerclée de basalte, dalles de corail, chute d'un bambou sur fourches, poteau gardien, taros, joncs, nénuphars, poissons, femme assise.
- **École commune** (3 à 5) : notre aile est mahina, celle de l'allié garde son style. `ConcessionKit.ourSide` (nouveau, facultatif) remplace l'aile, le préau et l'arbre européens ; `MahinaKit.zone()` donne l'allié et le kit de la concession. Aile de chaux à deux niveaux sur socle de basalte, volets verts, frise de tapa, porte sculptée, véranda à poteaux sculptés, auvent de tôle bleue à lambrequin, toit de tôle (`ironRoof`), cheminée de corail ; à l'Industriel un fale ouvert des leçons et ses élèves ; compas d'étoiles et cocotier.
- **Cimetière du Médiéval** : il reprend le paepae des ancêtres de la vague 6 (la chapelle et ses croix juraient), nom « Paepae des ancêtres ».
- **Relecture du commun recoloré** : la table exacte de `civTint` laissait passer les nuances voisines. `civRecolor` (dans `civ-polynesiens.ts`, appliquée par `setTint` dans `models.ts`) garde la table exacte et y ajoute les nuances de même teinte et saturation (écart de teinte ≤ 0,022, de saturation ≤ 0,14, clarté de 0,55 à 1,2 fois), recolorées à leur propre clarté ; les réponses sont gardées en mémoire. Les briques industrielles (`0xa8502e` et voisines) passent en chaux, béton ou coquillage selon l'âge, leur mortier en corail, la brique sombre en basalte : la mine, la briqueterie, le château d'eau, les thermes, la police, les pompiers, la taverne, le barbier et le laboratoire de l'Industriel ne sont plus en brique rouge. `civTint` reste une Map (le test s'en sert).
- **Restes européens réglés** : la description du monument de la victoire dit un trilithe chez les Mahina (`byCiv` dans `i18n/data.ts`) ; le tournoi de l'arène mahina montre des lutteurs torse nu au pagne, chignon et ceinture de sennit (âges 1 et 2, en terrain de sable à l'âge 2), puis des boxeurs au sulu bleu nuit ou rouille (3 et 4), couronne de fleurs au vainqueur jusqu'au Médiéval (`arena.ts`, `shows/tourney.ts`) ; l'aperçu de la fenêtre du blason montre un guerrier au chignon, tiputa aux couleurs du blason, taiaha et bouclier tressé (`warriorSvg` dans `ui/blason.ts`).
- **Vérifié en jeu** (bac à sable mahina, âge 2) : bataille aux Enfers, guerriers à crête de plumes et bouclier tressé en pose de combat, les frondeurs lancent des pierres (15 pierres, aucune flèche de notre côté : les flèches enflammées sont celles des démons) ; le tournoi, le blason, la description du monument. Les personnages sans tête des planches venaient seulement du studio, qui ne rendait pas la foule animée (`m.crowd`) : corrigé dans le studio, rien à faire dans le jeu.
- Noms : Torche de bambou, Lampe de bancoulier ; Palissade de bambou, Muret de basalte, Clôture de roseaux ; Pierre dressée, Poteau sculpté, Sculpture de pierre ; Mare aux taros. Le réverbère de la Préhistoire garde son nom.
- Densité : budgets tenus (clôtures à quatre bras de 2 190 à 2 486 triangles, école commune 4 420).

Vague 9, les habitants et leurs prénoms, **faite le 11 déc. 2026** (pas de modèle de bâtiment), planche dans `.claude/civ-polynesiens/habitants-vague9.png` (par âge, sept habitants mahina à gauche et sept européens à droite : deux hommes, deux femmes, deux aux champs, un enfant ; studio `.claude/studio/habitants.html`, port 5368, enregistrement sur le 5308, dans la copie de la vague) :
- **Aiguillage** : `makeFolk` (`render/folk.ts`) demande à `render/civFolk.ts` le buste (`mahinaWear`), la coiffe (`mahinaHat`), la tenue et le chapeau des champs (`mahinaFarm`, `mahinaFarmHat`) quand la partie est mahina, pour les habitants (`villager`) et le tambour des fêtes (`mahinaDrummer`). Les autres figures (moine, sage, nomade, astronaute…) restent communes. `folk.ts` prête ses outils de dessin par `FolkKit` (pas d'import circulaire). Le teint (`MAHINA_FOLK_SKINS`, sept bruns) et les cheveux noirs (`MAHINA_HAIRS`) passent aussi par `folkTraits`, donc par le portrait de la fiche, dont les étoffes suivent le peuple (`MAHINA_CLOTH` dans `ui/citizenCard.ts`). Les métiers se reconnaissent comme chez les Européens : l'outil en main ne change pas (houe, hache, pic, canne à pêche…), et ceux des champs ont leur tenue.
- **Tenues** : Premiers Rivages, pagne de tapa pour les hommes, pareu noué sous les bras pour les femmes, ceinture de bourre de coco, colliers de coquillages ou de graines, pèlerine de tapa des vieux, pieds nus (`shoe: 'bare'`) ; Chefferies, tapa imprimé de dents, poncho de tapa (tiputa) ou écharpe de natte, pendentif de nacre ; Grands Voyages, pareu rouge d'ocre, noir fumé ou crème, manteau de lin doré à bordure tressée noire, rouge et blanche (tāniko), pendentif de pierre verte, sandales de lin ; Vapeur, chemise claire ou à petites fleurs et sulu (ou pantalon), robe mission à empiècement et volant blancs, chapeau tressé de pandanus (pāpale) ; Lagons, chemise à grandes fleurs à pétales (les pétales foncés sur une étoffe claire), tee-shirt, sulu sombre, short, puletasi ou robe-pareu, tongs (`shoe: 'flip'`) ; Cités-Récifs, combinaison nacrée à chevrons tressés, empiècement tressé, liseré violet et pendentif de nacre qui luisent, jupe-pareu ou pan de sulu. Le tapa se tire surtout clair (crème, beige, sable), pour se détacher de la peau.
- **Coiffures** : chignon noué des hommes jusqu'aux Grands Voyages (peigne de bois sculpté planté dedans), cheveux longs ou en chignon des femmes, bandeau de tapa ou de feuilles de tī. Couronne de fleurs (tiare, frangipanier, hibiscus) **rare** : un habitant sur douze, un sur trois les jours de fête (`FolkLook.festive`, posé par les danseurs et musiciens des fêtes dans `festivities.ts` et les figurants du défilé dans `parade.ts`) ; une fleur à l'oreille pour quelques femmes.
- **Aux champs** : natte de pandanus nouée sur le pareu et grand chapeau tressé aux tarodières (1 et 2), manches roulées et pāpale à la Vapeur, short et bottes de caoutchouc au Moderne.
- **Prénoms et noms** (`sim/citizens.ts`, `MAHINA_FIRST` et `MAHINA_FAMILY`, choisis par `currentCiv()`) : homme, femme en alternance comme les européens. Courts et tirés de la nature aux Premiers Rivages (Tavi, Vai, Manu, Tiare), tahitiens aux Chefferies (Teiva, Vaimiti), hawaïens et maoris aux Grands Voyages (Kekoa, Aroha), prénoms de la mission à la Vapeur (Ioane, Mere, Tavita), prénoms d'aujourd'hui aux Lagons (Raihau, Heiata, Sione), mots de la mer et du ciel aux Cités-Récifs (Kaiao, Mareva). Noms : le clan d'un animal ou d'une plante aux Premiers Rivages (« du Requin », « de la Frégate »), puis des noms de lignée (Faatau, Te Awa, Leota, Fonoti, Te Fetia). Aucun nom de dieu (ni Hina, Maui, Tane, Tangaroa), de héros, de personne célèbre, ni Moana. Les mêmes en anglais (les clans traduits). Les champions du tournoi, les coureurs et les pilotes les prennent aussi (`firstName`).
- **Reste à vérifier en jeu** (bac à sable mahina à deux ou trois âges, une fiche d'habitant) : l'essai n'a pas pu se faire, le panneau du navigateur était caché et le jeu ne se chargeait pas. Le test `civ-polynesiens-habitants` construit tous les habitants et vérifie les prénoms.
- Densité : 846 triangles en moyenne par habitant sur la planche, contre 652 pour les européens (les frises de tapa et les fleurs) ; 1 600 au plus (test).

Vague 11, la carte propre aux Mahina, **faite le 11 déc. 2026** (choix de l'auteur : « Carte propre aux Mahina », la carte européenne ne change pas). Captures dans `.claude/civ-polynesiens/carte-vague11/` (vue de haut, village et récif, mahina et européen de la même graine, aux trois tailles d'écran) :
- **L'île de lagon** (`world/lagoon.ts`, détail dans [monde-carte.md](monde-carte.md)) : une partie mahina neuve garde le continent de sa graine, et seule la mer change. Lagon peu profond et turquoise entre la côte et le récif, récif à fleur d'eau où les vagues cassent, ouvert de passes (chaque partie du lagon a la sienne vers le large), tombant au-delà, 5 à 9 motu de sable à cocotiers sur le récif. Plages de sable de corail plus larges, falaises et montagnes de basalte sombre moussu.
- **Décor** (voir [vegetation-biomes.md](vegetation-biomes.md)) : cocotiers et pandanus sur le rivage, arbres à pain dans les plaines, fougères arborescentes en altitude (`render/tropicalTrees.ts`), rochers de basalte, coraux sur le récif. Plus de sapins, de feuillus, de cerisiers, de saules ni de cactus.
- **Saisons** (voir [saisons.md](saisons.md)) : saison humide et saison sèche, sans neige ni feuilles mortes. Le temps de neige de l'hiver tombe en averses, à l'écran seulement.
- **Règles inchangées**, vérifiées par `tests/carteLagon.test.ts` sur 6 graines : mêmes forêts (les motu en ajoutent un peu), rochers, grottes, épaves, pétrole, surface constructible (+1 % au plus), même village, même île du portail, au moins autant de place pour le port et ses routes vers le large. La pluie que lit la simulation ne change pas.
- **Sauvegardes** : `World.carte` (`carte: 'lagon'`, absent : le continent). Une partie mahina d'avant la vague garde son continent et son décor européen. L'archipel (après « Explorer le monde ») garde le lagon de l'île.
- **Reste à voir** : la faune (cerfs, ours…) et la station de ski restent européennes sur le lagon ; la cinématique d'ouverture montre encore des montagnes enneigées et des nomades (point **[À décider]**, section 10) ; les noms des saisons restent « Hiver » et « Printemps ». Les images par seconde n'ont pas pu être prises (panneau du navigateur caché) : seul le coût du décor est mesuré (vue de haut 2,04 M triangles en 486 maillages contre 1,73 M en 636 en Europe, vue du village égale).

**Une vague, un fichier** (pour que plusieurs sessions avancent en parallèle sans conflit) : les modèles dans `src/render/models/mahina/vagueN.ts`, qui exporte `draw(F, kind, age, o, size)` (vrai s'il a dessiné la paire) ; ses paires (`DONE`) et ses noms (`NAMES`) dans `src/civ-mahina/vagueN.ts`. Les deux dossiers sont chargés d'eux-mêmes (`import.meta.glob`) : on ne touche ni `civ-polynesiens.ts` ni `civ.ts`. Les formes des pā (Médiéval : `whare`, `terrace`, `palisade`, `pataka`, `doubleCanoe`, `kumara`, couleurs `PA`) sont dans `mahina/pa.ts`, à reprendre pour tout bâtiment de l'âge 2. Les petits objets de vie (cochons, poules, chiens, filets, linge, calebasses, nattes, hamacs, planches de surf, arbres à pain, étals, lanternes, jardins de coraux, vélos) sont dans `mahina/vie.ts`. **Densité** : l'auteur trouvait les modèles mahina moins détaillés que les européens (11 déc.) : un modèle doit approcher le nombre de triangles du modèle européen de la même paire (après la passe de détails de la vague 1 : de 60 à 170 %), et la vie autour compte autant que le bâtiment. **Toits** : l'auteur trouvait surtout les toits trop lisses (11 déc.). Un toit mahina se pose en bottes ou en pièces visibles, comme le chaume européen : `fareRoof` en rangs de bottes inégales qui montrent leur tranche (`thatchRows`), le toit du pā en rangs de roseaux (`reedRows` dans `pa.ts`), la tôle avec ses nervures, ses joints, sa rouille et ses gouttières (`ironRoof`, nervures et rouille en bandes plates de deux triangles pour tenir le budget), la coque du Moderne en bardeaux avec lucarnes, et les coques nacrées en rangs de tressage. Piège : le `rx` de `Parts.add` tourne autour de l'axe x du monde, appliqué après le cap. Dans un repère tourné (`F.sub(…, ry)`), une pièce penchée part de travers : cuire la pente dans la géométrie (`.rotateX(a)`) avant de la poser. Les formes partagées vont dans `mahina/kit.ts` (palettes `P0` à `P5`, repère `Fr`, `shell`, `fareRoof`, `paepae`, `stilts`, `carvedPost`, `tapa`, `vaa`, `umu`, `fareBody`, `granary`, `ironRoof`, `hullRoof`, `nacreShell`, `solarSail`…) : une forme ajoutée là sert à tous, une forme retouchée là se revoit sur les planches de toutes les vagues. Seule la traduction anglaise des noms se partage (`i18n/en/catalog.ts`, à la fin).

| Vague | Modèles | Nombre |
|---|---|---|
| 1. Ce qu'on voit le plus (1) | house 0-5, gather 0-5, lumber 0-2, quarry 0-2 | 18 |
| 2. Ce qu'on voit le plus (2) | temple 1-5, workshop 0-5 (3 repris), farm 0-3 (1-2 repris), well 0-2 | 18 |
| 3. Les passages d'âge et les monuments | health 0-3 et 5, school 0-5, landmark 2-5, mill 2-3 | 17 |
| 4. La mer | pier 0-3 et 5, harbor 1-3 et 5, shipyard 2-3 et 5, lighthouse 2-3 et 5, fishmarket 2-3 et 5 | 18 |
| 5. Services et maisons du chef | pen 0-2, manor 2-5, fire 0-2, police 1-2, explorers 2-3, senate 1-2 et 4 | 17 |
| 6. Loisirs et vie publique | theater 1-2 et 4, arena 1-2, baths 1-2, acropolis 1-2, forum 1-3, tavern 2, cemetery 0-1, triumph 2-3 | 17 |
| 7. Le futur et la défense | arcology 5, research 5, offshore 5, terminal 3, station 3-5 (repris), maglev 5 (repris), watchtower 1-2, barracks 1-2, wall 1-2, gate 1-2 | 16 |
| 8. Décorations et finitions | lamp 0-2, fence 0-2, statue 0-2, pond 1 (repris), notre aile de l'école commune (repris), relecture de tout le commun recoloré sur les planches | 11 et la relecture |
| 9. Les habitants et leurs prénoms | costumes des habitants par âge (`render/folk.ts`), prénoms et noms mahina par âge (`sim/citizens.ts`) ; puis la mesure des images par seconde | à venir |
| 10. Le commun qui jure | les reprises lourdes de la section 10 (toits européens de l'Antiquité au Moderne, gare gothique, tours à néons du Futuriste, noms des Enfers) | à venir |
| 11. La carte des Mahina | une île de lagon pour les parties mahina | à venir |
| 12. Les expéditions des Mahina | les cinq expéditions remplacées (section 10, « Expéditions ») | à venir, **ne pas coder avant son lancement** |

## 10. Ce qui n'est pas un bâtiment (et sa vague)

- **Habitants** (vague 9, **faits**, `civFolk.ts`, voir section 9) : pareu et étoffes de tapa aux premiers âges (couleurs : crème, brun, ocre, noir), manteau de lin des pā, chemises à fleurs, robes mission, sulu et pareu à l'Industriel et au Moderne, tenues à motifs tressés au Futuriste. Couronnes de fleurs rares (plus souvent les jours de fête). Rien du cliché « jupe d'herbe », ni cape de plumes, ni tatouage. Leurs prénoms et noms sont mahina (section 9).
- **Navires** (vague 4, **faits**) : pêche en pirogue à balancier, commerce et guerre en grande pirogue double (Antiquité, Médiéval), puis vapeur à balancier (Industriel), catamaran à moteur (Moderne), catamaran à foils et voile solaire (Futuriste). Fichier `civShips.ts`, aiguillage décrit à la vague 4 (section 9).
- **Soldats** (vague 7, **faits**, `civSoldiers.ts`, voir section 9) : les rôles et leurs règles ne changent pas, seuls les dessins. Guerriers à massue et lance, frondeurs à la place des archers, cavaliers inchangés (les chevaux viennent des expéditions), puis uniformes aux couleurs du blason. Pas de peinture de guerre caricaturale.
- **Blason** (vague 0) : bleu nuit et argent au **croissant de lune**, en **voile de grande pirogue** (validé par l'auteur, 11 déc. 2026). Les Mahina ont leurs propres formes (voile en pince de crabe, disque de lune, pale de pagaie, fanion de pirogue) et symboles, pas d'écu de chevalier : voir [blason.md](blason.md), « À venir : le blason des Mahina ». Le nom d'île par défaut reste « Ceionia ».
- **Textes** (chaque vague, pour ses bâtiments ; les âges à la vague 0) : noms, phrases des âges, conseils et tutoriel qui citent un bâtiment par son nom, en français et en anglais, sans « ; ».
- **Cinématiques** (vague 8, **[À décider]** avec l'auteur) : je propose de refaire **l'ouverture** (des voyageurs arrivent en pirogues doubles et s'installent sur l'île, au lieu des nomades : ça colle parfaitement au peuple) et **la traversée** (une flotte de va'a). Le portail et la fin restent neutres. Images Google Flow gratuites (720p : une image fixe, puis l'animer).
- **Expéditions** (vague 12, **décision de l'auteur du 11 déc. 2026**, « Oui je pense que c'est bien » ; pas encore codé) : dans une partie mahina, chaque expédition qui leur va mal est remplacée par un équivalent **de même rôle** : même âge, même statut (obligatoire ou légendaire), mêmes récompenses, même difficulté. Seuls changent l'histoire, la bête, la scène, les textes et le trophée.
  - mammouth (obligatoire, Préhistoire) → **chasse au moa**, l'oiseau géant de 3 m ;
  - dragon (obligatoire, Médiéval) → **le Pouākai**, l'aigle géant des falaises, qui reprend les scènes du dragon (vol, aire en falaise, fumée) ;
  - cerf blanc (légendaire, Médiéval) → **la raie géante du lagon** (pas de baleine : les Polynésiens la respectent, on ne la chasse pas) ;
  - loup → **les sangliers sauvages** ;
  - caravelle (obligatoire, Médiéval) → **le grand voyage aux étoiles** en pirogue double.
  - **Le kraken et le mégalodon restent pour tous**, Européens compris : c'est le jeu de base. Les Européens gardent toutes leurs expéditions.
  - Sauvegarde : une partie mahina qui a déjà fait une expédition remplacée (le mammouth, par exemple) compte son équivalent comme fait, et inversement.
- **Archipel** : les Sablais et les Jadéens restent sur leurs îles, rien ne change chez eux.
- **Musique** (facultatif, **[À décider]**) : des morceaux par âge aux percussions de bois (tambours à fente, pahu) et chants, si l'auteur le souhaite. Sinon la musique actuelle reste.
- **Mesure d'audience** (vague 0) : le peuple joué dans le signal de partie et la fiche de `/bo`.
- **À vérifier avec le panneau visible, au retour de l'auteur** (11 déc. 2026 : les fenêtres des sessions étaient cachées, le jeu ne s'y chargeait pas) :
  - l'essai en jeu des habitants de la vague 9 : un bac à sable mahina à deux ou trois âges, et une fiche d'habitant (portrait, prénom, nom) ;
  - toutes les mesures d'images par seconde : un village mahina avancé contre le même village européen, vue large (moyenne, part sous 50 et sous 30, pire 1 %), et la carte de lagon de la vague 11.
- **Restes européens** relevés à la relecture de la vague 6 (monument, tournoi, aperçu du blason) et points à vérifier de la vague 7 (bataille, personnages sans tête) : **réglés à la vague 8** (section 9).
- **Reprises lourdes, relevées à la relecture du commun de la vague 8** (planches `commun-age<N>.png`), à faire dans une vague de plus si l'auteur le souhaite :
  - Antiquité et Médiéval : l'écurie et le barbier gardent formes et toits de tuiles européens ; au Médiéval, le comptoir à colombages, l'ambassade néoclassique et la fontaine de pierre.
  - Industriel : toits d'ardoise à pignon (teints en tôle mais de forme européenne) sur la taverne, le barbier, la police, les pompiers, les thermes, la caserne ; grange rouge de l'enclos ; drapeaux et tuiles rouges çà et là.
  - Moderne et Futuriste : la gare de brique gothique à horloge (terminal 4 et 5, on pourrait y reprendre la gare centrale de la vague 7) ; l'arc de triomphe (prévu tel quel) ; toits bleu nuit (`roofdark`) sur l'enclos, l'écurie, le bûcheron, la taverne ; au Futuriste, les tours sombres à néons magenta et cyan (taverne, barbier, police, pompiers, laboratoire, thermes, théâtre) et les murs et portes au liseré cyan, proche du turquoise qu'on évite chez les Mahina.
  - Les prénoms et noms des habitants : **réglés à la vague 9** (listes mahina par âge).
  - Aux Enfers, les noms des troupes (« Archers », « Chevaliers ») et la base avancée restent européens.

## 11. Les retours de l'auteur
(à remplir à chaque validation : bible, planches des vagues)

- 11 déc. 2026 : bible validée. Le peuple s'appelle **les Mahina** (« la lune »), pas les Nacréens. Le choix du peuple se fait **au lancement d'une nouvelle partie, pour tous**, caché jusqu'à la vague 3 (bac à sable seulement d'ici là). Le blason : **bleu nuit et argent au croissant de lune**, formes et symboles mahina, pas d'écu. Les âges prennent **leur nom mahina**, seul.
- 11 déc. 2026, vagues 1 à 5 : les toits manquaient de relief à côté des européens (rangs de chaume, nervures de tôle, tuiles de bois, voir « Toits » en section 9). Les planches d'ensemble des âges 0 à 5 sont validées, l'église de mission à clocher et croix du temple de l'Industriel est gardée telle quelle. Seul le monument du Futuriste était « pas ouf » : refait en grande pirogue double de nacre sous deux voiles en pince de crabe (section 9), il est **validé**. Les vagues 1 à 5 sont donc validées.
- 11 déc. 2026, le nom du peuple européen : « je ne pense pas qu'il faut les appeler les européens dans le menu, il faut trouver un truc un peu comme les Teutons, Bourbon… et on peut mettre entre parenthèses Europe, Polynésie ou autre ». Il choisit **les Ceioniens** : « Les Ceioniens (Europe) » et « Les Mahina (Polynésie) » (en anglais « The Ceionians (Europe) », « The Mahina (Polynesia) »). Le nom d'île par défaut reste « Ceionia ».
