# Traduction (français, anglais, indonésien)

> Fichiers : `src/i18n/index.ts` (`tr`, `localize`, `plural`, langue, dictionnaires), `src/i18n/data.ts` (localise le catalogue, les âges, les saisons, les missions), `src/i18n/load.ts` (charge les dictionnaires à la demande), `src/i18n/en/*.ts` (les dictionnaires anglais, un par zone), `src/i18n/id/*.ts` (les dictionnaires indonésiens, mêmes zones, remplis depuis l'anglais, glossaire dans `src/i18n/id/GLOSSAIRE.md`), `src/i18n/README.md` (convention détaillée)
> Tests : `tests/i18n.test.ts`, `tests/i18nOublis.test.ts`, `tests/i18nMissions.test.ts`, `tests/i18nEquipement.test.ts`
> Voir aussi : [interface.md](interface.md), [architecture.md](architecture.md), [sauvegarde.md](sauvegarde.md), et `src/i18n/README.md` (la référence : lire d'abord ce fichier-ci, puis celui-là pour le détail)

## En bref
Le français est la **langue source** : le code garde ses textes français et les enveloppe de `tr('texte français')`. Dans une autre langue, `tr` cherche ce texte exact dans la `Map` de cette langue (tous ses dictionnaires fusionnés), puis dans celle de sa **langue de repli**, et rend le français tel quel en dernier. Rien ne casse jamais par manque de traduction. Trois langues : `LANGS = ['fr', 'en', 'id']`. L'indonésien (`id`) se traduit depuis l'anglais : un texte sans indonésien s'affiche **en anglais**, jamais directement en français (repli `id → en → fr`).

**L'indonésien est ouvert aux joueurs depuis le 14 déc. 2026** (traduit en entier, 6 042 entrées sur 6 042) : un seul interrupteur, `INDONESIAN_OPEN` dans `src/i18n/index.ts`, à `true`. À `false`, il n'a pas de bouton dans le sélecteur et la langue du navigateur ne le choisit pas. `setLang('id')` dans la console marche quand même, pour les essais (le sélecteur montre alors un bouton indonésien, enfoncé).

## Règles du jeu
Côté joueur : un sélecteur en boutons côte à côte (Français · English, et Bahasa Indonesia quand `INDONESIAN_OPEN`), chacun avec son drapeau, à l'écran d'accueil (Options) et dans Réglages › Divers. La langue est retenue dans le navigateur (`localStorage`, clé `ceionia.lang`). Au premier lancement (`firstLang`) : la première des langues du navigateur que le jeu propose (`fr`, `en`, et `id` ou son ancien code `in` quand l'indonésien est ouvert : `browserLang`), sinon l'anglais (`fr` jusqu'à la 0.1.4 : deux visiteurs du Japon ont eu le jeu en français). Si le jeu s'ouvre dans une autre langue alors que l'ordinateur est à l'heure de l'Indonésie (`ID_ZONES`) ou que l'indonésien est parmi les langues du navigateur, l'accueil le propose sous les boutons (`suggestIndonesian`, `.mIdHint`), en indonésien et sans `tr`. Oui : la langue passe à l'indonésien. La croix : la proposition ne revient plus (`ceionia.saranId`). Rien si le joueur a déjà choisi une langue (18 déc. 2026 : un joueur d'Indonésie au navigateur en anglais avait eu le jeu en anglais). En jeu, changer de langue **sauvegarde la partie puis recharge la page**, qui reprend la partie dans la nouvelle langue (`AUTOSTART`, voir [architecture.md](architecture.md)). À l'accueil, l'écran est redessiné à chaud.

## Fonctionnement dans le code

### Les fonctions (`index.ts`)
| Fonction | Rôle |
|---|---|
| `tr(fr, params?)` | traduit un littéral dans la langue courante, sinon dans sa langue de repli (`CHAIN` : `id → en`), sinon rend le français ; `{nom}` remplacés par `params` (un `{nom}` sans valeur reste tel quel : `fmt`). `trf` en est un alias |
| `trs(liste)` | traduit chaque texte d'une liste |
| `plural(n, un, plusieurs)` / `nplural(n, un, plusieurs)` | singulier ou pluriel selon la langue : en français 0 et 1 sont au singulier, en anglais et en indonésien seul 1 l'est ; `nplural` ajoute le nombre. Les deux formes françaises sont deux entrées du dictionnaire. **En indonésien le nom ne varie pas** : le dictionnaire donne le même mot aux deux formes (`'habitant': 'penduduk'`, `'habitants': 'penduduk'`) ; une forme qui manque se replie sur l'anglais, au bon nombre |
| `colon()` | le deux-points de la langue : ` : ` en français (espace avant), `: ` en anglais et en indonésien |
| `pct(n)` | « 20 % » en français, « 20% » en anglais et en indonésien |
| `decimalSep()` | le séparateur décimal : `,` en français et en indonésien, `.` en anglais |
| `getLang()` | la langue courante. Pour un choix de grammaire, ne jamais tester « anglais ou pas » : écrire un cas par langue (une table `Record<Lang, …>`, comme `STYLE` dans `index.ts` ou `NAME_LIST` dans `citizens.ts`) |
| `textLang(fr)` | la langue dans laquelle `tr(fr)` s'affiche vraiment (`id`, `en` ou `fr`) : `zoneThe` (`world/hell.ts`) met « the » devant un nom de zone qui s'affiche en anglais, rien devant un nom indonésien |
| `LANGS`, `PLAYER_LANGS`, `INDONESIAN_OPEN`, `browserLang(code)` | les langues connues, celles proposées aux joueurs (le sélecteur), l'interrupteur de l'indonésien, la langue proposée qui correspond à un code du navigateur |
| `setLang(l, persist = true)` | change la langue, la mémorise, met `<html lang>` à jour, prévient les abonnés ; sans effet si elle ne change pas |
| `onLangChange(fn)` | abonnement, rend la fonction de désabonnement |
| `registerDict(nom, { fr: traduction }, langue = 'en')` | enregistre un dictionnaire d'une langue ; une clé déjà connue dans cette langue avec une autre valeur est notée comme doublon, la dernière l'emporte |
| `localize(objet, champs)` | remplace des champs de texte (chaîne ou tableau de chaînes, ou des indices) par des accesseurs qui rendent la langue courante, avec cache invalidé à chaque changement de langue ou de dictionnaire |
| `registerKeys` / `t(clé)` | clés stables `{ fr, en, id? }`, avec le même repli que `tr`, rares (un seul usage : `kingdom.skip` dans `ui/kingdom.ts`) |
| `i18nMissing(langue?)`, `i18nDuplicates()`, `i18nDicts(langue?)`, `i18nEntries(langue?)` | contrôle, sur l'anglais par défaut (`i18nMissing` : sur la langue en cours, l'anglais quand on joue en français) ; `i18nMissing`, `setLang`, `getLang`, `i18nDuplicates` sont aussi sur `window` |
| `bothLangs(fr)`, `bothOf(objet, champ)` | un texte dans toutes les langues (pour la recherche de la barre de construction) |

### Données localisées
`localize` est appelé **à la fin du fichier qui définit les données** : `src/i18n/data.ts` pour `KINDS` (`names`, `desc`, `perk`), `AGES` (`name`, `tagline`), `SEASONS`, `BUILD_CATS`, `BUILD_SUBS`, `MISSIONS` (titre, intro, et pour chaque choix libellé, texte, ce que fait l'équipe, récits de réussite et d'échec, y compris ceux qui changent avec l'âge) ; et dans `sim/army.ts`, `sim/events.ts`, `sim/gear.ts`, `sim/hell.ts`, `sim/hellBase.ts`, `world/hell.ts`, `world/mapgen.ts`, `ui/kingdom.ts`, `ui/tutorial.ts`, `ui/warTips.ts`. Tout code qui lit `KINDS.house.names[age]` reçoit donc la bonne langue sans rien changer. `DIFF_TEXT` (`sim/difficulty.ts`) se traduit à la lecture.

### Les dictionnaires (`src/i18n/en/`, `src/i18n/id/`)
Un fichier par zone et par langue, chacun `registerDict('zone', { 'texte français': 'English text' })` en anglais, `registerDict('zone', { 'texte français': 'teks Indonesia' }, 'id')` en indonésien. Les deux dossiers ont **les mêmes zones, les mêmes noms de fichiers** : on traduit `id/<zone>.ts` en lisant `en/<zone>.ts`, mêmes clés françaises. Les zones :
- `catalog` : catalogue (noms par âge, descriptions, atouts), bâtiments et leurs fiches ;
- `missions` : titres, récits, choix, résultats, résumés d'effets ; `events` : imprévus d'expédition ; `expeditions` : messages et comptes rendus ;
- `gear` : équipement, onglet Équipement et messages divers (incendies, pose, lieux) ; `army` : troupes, recrutement, commandement ;
- `war` : guerre, Enfers, nouvelles du front, barre de commandement, base avancée ; `fleet` : la flotte de guerre, la bataille navale, l'escorte du convoi ;
- `tutorial` : tutoriel, aides (`warTips`), conseils du village, bannières, écrans de victoire, royaume des Enfers ;
- `menu` : accueil, réglages, difficultés, crédits ; `ui` : barre du haut, barre de construction, fenêtres, notifications ; `citizens` : fiche d'un habitant, arrivées de nouveaux venus, décorations ; `misc` : le reste.

Les noms des habitants ne passent pas par `tr` : `citizens.ts` a ses listes en français et en anglais, choisies par `NAME_LIST` (l'indonésien prend la liste anglaise, pour l'instant).

`en/index.ts` importe `../data` puis chaque zone, `id/index.ts` chaque zone ; **un nouveau fichier de zone doit être importé dans les deux** (et créé vide côté `id`). 
**Les dictionnaires se chargent à la demande** (`src/i18n/load.ts`, 22 déc. 2026) : `boot` attend `loadLang(getLang())`, la langue du joueur et sa langue de repli. Un changement de langue passe par `changeLang` (`ui/parts.ts`) : les boutons attendent `loadLang(l)`, puis `setLang(l)` ; rien ne change si les textes ne viennent pas (`loadLang` rend faux) ou si la fenêtre a été fermée. Une clé choisie par une condition (`tr(x ? 'Aucune' : 'Fines')`) n'est pas vue par le contrôle des textes : l'ajouter aux deux dictionnaires à la main. Le reste vient 20 s après le début de la partie (`loadRest`), pour la recherche dans toutes les langues (`bothLangs`). Conséquence : **pas de `tr` au niveau d'un module** gardé dans une constante, le texte y resterait en français ; `localize`, ou une fonction. Les tests importent `src/i18n/en` et `src/i18n/id` directement.

### Contrôles automatiques (`tests/i18n.test.ts`)
- les `{placeholders}` sont les mêmes en français et en anglais, et en français et en indonésien, pour chaque entrée ;
- aucune traduction vide, aucune clé dans deux dictionnaires d'une même langue avec deux valeurs ;
- chaque clé indonésienne existe aussi en anglais (une clé inconnue de l'anglais est une faute de frappe dans la clé) ;
- le repli `id → en → fr`, le pluriel, le deux-points, les pourcentages, les décimales, les noms des habitants et les zones des Enfers en indonésien ;
- aucun `tr()` avec une interpolation `${…}` (le test lit tout `src/` avec une expression régulière) ;
- couverture : les littéraux de `tr('…')` trouvés dans `src/` sans traduction sont listés (informatif) ; `I18N_STRICT=1 npx vitest run tests/i18n.test.ts` fait échouer le test s'il en reste. La couverture indonésienne (entrées de l'anglais qui ont leur indonésien) est affichée aussi, en informatif.
Les autres fichiers de test gardent des textes précis (textes jadis oubliés, missions, équipement) : un texte français affiché en anglais s'y ajoute comme cas.

### Exemple
```ts
// dans le code
this.ui.toast(tr('{name} est déjà sur la ligne.', { name }));
// dans src/i18n/en/expeditions.ts (la zone du système concerné)
'{name} est déjà sur la ligne.': '{name} is already on the line.',
```
Un pluriel : `nplural(n, 'habitant', 'habitants')` avec `'habitant': 'inhabitant'` et `'habitants': 'inhabitants'` au dictionnaire.

## Liens avec les autres systèmes
- L'interface passe tout par `tr` ([interface.md](interface.md)) ; les notifications traduisent le texte qu'on leur donne (un message à variables doit être construit avec `tr('… {n} …', { n })` avant l'appel).
- Les regex de `levelOf` (`ui/notifs.ts`) connaissent des mots anglais et indonésiens (`DANGER_ID`, `INFO_ID`, mots entiers) pour classer un message déjà traduit.
- La langue n'est pas dans la sauvegarde de la partie (clé séparée, voir [sauvegarde.md](sauvegarde.md)).
- La mesure d'audience envoie la langue (`l`) : le serveur accepte `fr`, `en`, `id` (`LANGS` de `worker/ping.ts`, comparé à celui du jeu par un test). Un signal d'une langue inconnue est refusé en entier : une langue nouvelle s'ajoute aux deux listes.

## Pièges et invariants
- **Premier argument de `tr` = un littéral**, à l'identique du dictionnaire, apostrophes comprises : `’` (typographique) et `'` sont deux clés différentes. Jamais de `${…}` dans `tr` : un `{placeholder}` et `params`.
- **Pas de `tr()` sur une valeur évaluée une seule fois à l'import** (la langue n'est pas encore connue, ou changera) : on traduit à l'affichage (`tr(KINDS[k].names[age])`) ou on `localize`.
- Le test de couverture ne voit que `tr('littéral'` (ou `trf(`). `main.ts` et `ui/voyageArt.ts` importent `tr` sous son nom (les variables de trains de `main.ts` s'appellent `train`, la traînée de lumière de `voyageArt.ts` `trail`). Un fichier qui a une variable `tr` masque la fonction : la renommer. Un choix entre deux textes s'écrit `a ? tr('…') : tr('…')`, jamais `tr(a ? '…' : '…')`.
- Les entrées doivent être dans le dictionnaire **exactement** comme dans le code ; une faute de frappe donne un texte français en anglais, sans erreur. Vérifier en jeu avec `setLang('en')` puis `i18nMissing()` dans la console (liste des textes passés à `tr` sans traduction depuis le lancement ; avec `setLang('id')`, ceux sans indonésien).
- **Ne pas reconnaître un message à ses mots** : un texte déjà passé par `tr` est dans la langue du joueur. Préférer un champ posé là où le message naît (`WarNews.alarm` dans `sim/war.ts`, lu par `main.ts`). Restent deux endroits qui lisent des mots français et anglais : `shortWhy` (`sim/recruitPlan.ts`, la raison courte d'un refus de recrutement) et `noCraft` (`ui/command.ts`, « (à fabriquer…) »). Tant que ces textes s'affichent en anglais en indonésien, ils marchent. Quand on les traduit, ajouter leurs mots indonésiens à ces expressions régulières, et un cas dans `tests/recrutementEnfers.test.ts`.
- Une grammaire qui dépend de la langue (articles, prépositions, raccourcis) : un cas par langue, jamais « anglais ou pas ». `shortStop` (`ui/brief.ts`) raccourcit les noms de gares anglais hors du français ; un nom indonésien qui n'a pas « station » reste entier (à compléter si la traduction le demande).
- Un `{nom}` doit exister des deux côtés ; un pluriel s'écrit avec `plural` / `nplural`, pas avec un `s` collé.
- Les noms propres, nombres et unités sans mot ne se traduisent pas.
- `localize` pose des accesseurs : une copie de l'objet (`{ ...KINDS.house }`, `structuredClone`) fige la langue du moment.

## Pour modifier
**Traduire un nouveau texte** : (1) écrire le texte en français dans `tr('…')` (ou dans la donnée, si elle est localisée) ; (2) l'ajouter au dictionnaire de la zone dans `src/i18n/en/<zone>.ts` ; (3) `npx vitest run tests/i18n.test.ts`.

**Ajouter des données avec des textes** (un tableau de bâtiments, de troupes…) : laisser les textes français dans la donnée et appeler `localize(objet, ['champ', …])` à la fin du fichier (ou ajouter une ligne dans `i18n/data.ts` pour le catalogue) ; les traductions vont dans le dictionnaire.

**Traduire en indonésien** (la session de traduction) : remplir `src/i18n/id/<zone>.ts` en lisant `src/i18n/en/<zone>.ts` : mêmes clés françaises (copiées à l'identique), la valeur en indonésien. Les pluriels : le même mot aux deux formes. Les noms propres (Ceionia, Mahina…) restent tels quels. Quand le dictionnaire est assez rempli pour être montré : passer `INDONESIAN_OPEN` à `true` dans `src/i18n/index.ts`. Cela fait apparaître le bouton « Bahasa Indonesia » et choisit l'indonésien pour un navigateur en `id` ou `in`. Puis vérifier le sélecteur à trois boutons (accueil › Options, Réglages › Divers) en 1366 × 768, 1280 × 720 et 1024 × 768. À voir aussi à ce moment : les mots indonésiens de `levelOf` (`ui/notifs.ts`) face aux vrais textes, le raccourci des gares (`shortStop`), et si les noms des habitants gardent la liste anglaise (`NAME_LIST`).

**L'indonésien est fait (14 déc. 2026)** : traduit depuis l'anglais, glossaire dans `src/i18n/id/GLOSSAIRE.md` (« Anda », noms propres tels quels, pas de pluriel marqué, pas de « ; »). Une retouche passe par le fichier de la zone, comme l'anglais. Un nom de mission cité entre guillemets dans une autre phrase (« Débloqué par l'expédition “…” ») doit avoir la même traduction qu'à son titre : l'anglais lui-même n'est pas toujours cohérent, pas l'indonésien. Les mots de `levelOf` (`ui/notifs.ts`) ont été vérifiés contre ces textes (« api » seul est du feu, pas « kereta api » ni « batu api »). Les noms d'habitants gardent la liste anglaise (`NAME_LIST`).

**Ajouter une langue** : l'ajouter à `Lang`, `LANGS`, `TARGET_LANGS`, `CHAIN` (sa langue de repli) et `STYLE` (deux-points, pourcentage, décimales, singulier) dans `index.ts`, aux tables `DICT`, `OWNER`, `missing` du même fichier, à `LANG_NAME` et `LANG_FLAG` (`ui/ui.ts`), à `NAME_LIST` (`sim/citizens.ts`), à `zoneGram` (`world/hell.ts`), à `LANGS` du serveur (`worker/ping.ts`) ; créer `src/i18n/<langue>/` avec les mêmes zones et l'importer dans `main.ts` ; ajouter ses mots aux regex de `notifs.ts` ; la cacher derrière un interrupteur comme `INDONESIAN_OPEN` tant qu'elle est vide.

**Nouvelle zone de dictionnaire** : `registerDict('zone', {…})` dans `src/i18n/en/zone.ts`, import ajouté à `src/i18n/en/index.ts` ; le même fichier vide `registerDict('zone', {}, 'id')` dans `src/i18n/id/zone.ts`, importé dans `src/i18n/id/index.ts`.

## À montrer d'abord à la relectrice (Septi)
La traduction indonésienne est complète, elle n'a pas encore été relue en jouant. Les points douteux, à retirer une fois tranchés :
- les noms d'habitants restés en anglais (« Mira of the Bison ») : une liste à décider avec elle ;
- « Lubang air », « Pesta Olahraga », « Puskesmas », « Konsesi », « Kepala jembatan », « Mulai ulang », « Markas » ;
- les unités « h » écrites en dur, les chemins de menu cités en partie en anglais, les longues phrases des missions.

L'essai en jeu en indonésien a été fait en 1024 × 768 et 1280 × 720 (pas en 1366 × 768), jusqu'à l'étape 5 du tutoriel.
