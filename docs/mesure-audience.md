# Mesure d'audience et back-office

> Fichiers : `src/audience.ts` (côté jeu : identifiant, signaux, refus), `worker/index.ts` (le Worker : `/api/ping`, `/bo`,
> purge planifiée), `worker/ping.ts` (forme et validation d'un signal, jours de Paris, plafonds), `worker/stats.ts` (rapport
> calculé par D1, purge), `worker/auth.ts` (connexion GitHub et session signée), `worker/bo.ts` (pages HTML), `worker/d1.ts` (types),
> `migrations/` (schéma D1), `wrangler.jsonc`, `.github/workflows/deploy.yml` (migrations avant le déploiement),
> `vite.config.ts` (`__BUILD__`, proxy `/api`), `public/polices/` (polices servies par le jeu)
> Tests : `tests/mesureAudience.test.ts` (sur une vraie base SQLite en mémoire, `node:sqlite`)
> Voir aussi : [interface.md](interface.md) (Paramètres › Divers, Crédits), [sauvegarde.md](sauvegarde.md)

## En bref
Pour savoir combien de joueurs différents jouent, combien de temps et jusqu'à quel âge ils vont, le jeu envoie un petit signal
anonyme à l'ouverture de la page, puis pendant une partie. Un Worker Cloudflare le range dans une base D1. L'auteur lit les chiffres sur `/bo`, réservée à son
compte GitHub, et à quelques comptes en lecture seule (l'ambassadrice indonésienne, voir « Les lecteurs »). Le joueur peut refuser la mesure (Paramètres › Divers), et les Crédits disent ce qui est mesuré, pourquoi, et combien
de temps c'est gardé. La même carte s'ouvre depuis l'accueil, par le lien « Confidentialité » en bas à droite, avec là son propre bouton « Mesure d'audience » (Activée / Désactivée, `privacyCard(home)` : Paramètres › Divers ne s'ouvre pas de l'accueil, testeurs du 27 nov. 2026) (`showPrivacy`,
`privacyCard` dans `ui/ui.ts`) : l'information est à portée dès l'accueil (audit du 26 nov. 2026). Depuis la version 0.0.9, le
premier signal (la visite) part à l'ouverture de la page, avant même l'accueil : un joueur qui refuse la mesure n'en envoie plus
aucun aux visites suivantes.

## Ce qui est mesuré
Un signal (`POST /api/ping`, texte JSON de 1 300 octets au plus, `MAX_BODY` ; 600 avant la version 0.0.16, 1 000 avant la 0.1.10) contient :

| Champ | Sens |
|---|---|
| `p` | joueur : UUID tiré au hasard, gardé dans le `localStorage` (clé `ceionia.audience`, avec sa date de création), retiré au bout de 13 mois |
| `s` | partie : UUID tiré à chaque lancement (partie neuve ou reprise) |
| `k` | `visit` à l'ouverture de la page (voir plus bas), `start` au lancement, `tick` toutes les 60 s de jeu, `age` à chaque passage d'âge |
| `t` | secondes de jeu depuis le signal précédent |
| `a` | âge du village (0 Préhistoire … 5 Futuriste) |
| `m` | `normal`, `sandbox`, `hell` (Enfers), `isle` (commandement sur l'île) |
| `d` | difficulté : `normal`, `easy`, `sandbox` |
| `l` | langue : `fr`, `en` |
| `b` | version du jeu (`VERSION` de `src/version.ts`, par exemple `0.0.3`) |
| `r` | au lancement : `new` ou `continue` |
| `g` | `1` : la partie guidée (« Nouvelle partie guidée », Paramètres › Divers, à part du vrai village, voir [tutoriel.md](tutoriel.md)) ; absent : une partie ordinaire. Facultatif, ajouté le 9 déc. 2026 : `parsePing` l'accepte (toute autre valeur est refusée), `recordPing` le range dans `sessions.guided` (migration 0007). Le rapport compte ces parties à part (voir « Le back-office ») |
| `n` | le nom de l'île, choisi par le joueur avec son blason (`world.isleName`, « Ceionia » par défaut). Le Worker le nettoie comme le jeu (`cleanIsle`, 22 caractères, sans contrôle ni chevron). Facultatif : absent ou illisible, le signal passe sans lui |
| `f` | au lancement : l'hôte du site d'où vient le joueur (`document.referrer`, sans « www. », par exemple `youtube.com`), seulement s'il vient d'un autre site que celui du jeu, jamais sur itch.io (`referrerHost`). Le Worker le nettoie (`cleanHost`). Facultatif, comme `n` |
| `u` | l'état du tutoriel (`Tutorial.audienceState`) : l'étape en cours de la suite principale (`welcome` … `expeditions`), `done` (fini), `skip:<étape>` (« Passer le tutoriel », ou coupé dans les réglages, à cette étape), `off` (désactivé à l'accueil). Absent au bac à sable et dans une partie reprise sans état. Un chapitre en cours ne change rien. Le Worker ne garde qu'une forme lisible (`cleanTuto`). Facultatif (depuis 0.0.9) |
| `c`, `q` | les conditions remplies vers l'âge suivant et leur nombre (`Sim.ageProgress`, une condition est remplie quand `have >= need`). Absents au dernier âge et au bac à sable. Gardés seulement si `0 ≤ c ≤ q ≤ 64`. Facultatifs (depuis 0.0.9) |
| `x` | les conditions de l'âge suivant qui manquent encore, en clés stables séparées par des virgules (`ageKey`, `src/sim/sim.ts` : `house`, `exp:mammoth`, `pop`…, voir [ages.md](ages.md)), vide quand tout est rempli ; envoyé avec `c` et `q`, 16 clés et 300 caractères au plus. Le serveur le lit seulement avec `c` et `q`, garde les clés lisibles (`cleanMissing`, sans doublon), et le range dans `sessions.cond_missing` (migration 0008, en tableau JSON). Facultatif (depuis 0.0.12, demande du 9 déc. 2026 : vérifier que l'allègement de l'Antiquité suffit) |
| `v` | le peuple joué s'il n'est pas l'Europe : `polynesiens` (les Mahina, `src/civ.ts`, `AudienceState.civ`). Facultatif (depuis 0.0.17) : un peuple inconnu est laissé de côté sans refuser le signal (`PEOPLES` de `worker/ping.ts`). Rangé dans `sessions.civ` (migration 0011, le premier reçu gagne) ; la fiche d'un joueur marque la partie « Mahina », la liste des joueurs a une colonne « Peuple » et « Audience » compte les parties par peuple depuis la 0.1.0 |
| (pays) | pas un champ du signal : le Worker lit le pays de la connexion que Cloudflare lui donne (`request.cf.country`, deux lettres ISO 3166-1, `countryOf` de `worker/index.ts`), pour chaque signal, visite comprise. « XX » (inconnu), « T1 » (Tor), une valeur illisible ou pas de `cf` (essai local, tests) : rien, sans refuser le signal. Rangé sur le joueur, la partie et la visite (`country`, migration 0012, le premier reçu gagne). Demande de l'auteur du 14 déc. 2026 : voir les joueurs d'Indonésie. La carte de confidentialité le dit (« le serveur n'en garde que le pays ») |
| `hab`, `bat`, `bois`, `pierre` | le village : habitants (`Sim.pop`), bâtiments hors décorations (`cat` autre que `deco`), bois et pierre en réserve, en entiers (`village` de `AudienceState`, bornés côté jeu par `COUNT_MAX` et `STOCK_MAX`). Facultatifs (depuis 0.0.16, demande du 10 déc. 2026 : savoir si un joueur arrêté à une condition bâtit encore ou piétine). Présent mais pas un entier de 0 à 100 000 (habitants, bâtiments) ou à 1 000 000 000 (réserves) : signal refusé (400, `village`) |
| `exp` | les expéditions par mission, depuis le début du village (`ExpState.tries`, voir [expeditions.md](expeditions.md)) : `mammoth:2.0.1.1,berries:1.1.0.0` (lancées, réussies, ratées, perdues), seulement les missions déjà lancées, celles de l'âge du village d'abord, 300 caractères au plus (`EXP_CHARS`). Le serveur garde les entrées lisibles (`cleanExp` : identifiant court, quatre entiers de 0 à 9 999, 24 missions au plus, sans doublon) et laisse les autres de côté. Facultatif (depuis 0.0.16) |
| `ips`, `lent` | la fluidité depuis le signal précédent : images par seconde en moyenne (1 à 500), et part (0 à 100) des images affichées à moins de 30 par seconde (`FpsMeter`, `src/render/adaptive.ts`). Ni chargement, ni fenêtre ouverte, ni cinématique, ni onglet caché (`Game.fairFrame`). Absents au lancement et tant que moins de 10 s sont jugées. Facultatifs (depuis 0.1.6, demande du 17 déc. 2026 : un joueur dont le portable ne tenait pas le jeu) : illisibles, ils sont laissés de côté sans refuser le signal |
| `gfx` | le réglage des graphismes : `high`, `medium`, `low` (choisis à la main), `auto`, `light` (« Auto » passé de lui-même en mode léger, voir [rendu-modeles.md](rendu-modeles.md)). Facultatif, comme `ips` |
| `puce` | la sorte de puce graphique (`chipOf`, `src/render/gpu.ts`), jamais son nom : `soft` (le navigateur dessine sans carte graphique, le jeu rame partout), `weak` (puce intégrée), `strong`. Facultatif (depuis 0.1.10, audit du 22 déc. 2026) |
| `err` | le message d'une erreur du jeu, 120 caractères au plus, sur une ligne. Le signal part tout de suite (`Audience.bug`), une fois par erreur différente et cinq au plus par partie : erreurs de la boucle (`Game.trip`) et des boutons, celles du jeu seulement, pas d'une extension du navigateur. Facultatif (depuis 0.1.10), nettoyé par `cleanErr` |

**Le signal de visite** (`k: 'visit'`, `sendVisit`, tout au début de `boot` dans `main.ts`, avant le chargement des modèles) ne porte
que `p`, `l`, `b` et `f` : ni partie, ni âge, ni temps. Il compte les joueurs qui ouvrent la page, y compris ceux qui partent
pendant l'écran de chargement (le jeu pèse environ 200 Mo) ou à l'accueil sans lancer de partie. Un retour à l'accueil recharge
la page : il en envoie un de plus (compté dans `visits.visits`). Il respecte le refus de la mesure, comme les autres.

**Jamais** : le nom du joueur, une empreinte du navigateur, le contenu de la partie (hors les quelques chiffres ci-dessus : âge, conditions, taille du village, expéditions). Le nom de l'île est tapé par le joueur : il peut contenir n'importe quoi, le back-office l'échappe toujours. **L'adresse IP** n'est jamais écrite : elle sert seulement de
clé aux limiteurs de Cloudflare, qui comptent en mémoire quelques secondes. Seul le pays qu'en déduit Cloudflare est gardé. Le jeu ne contacte aucun autre site : les polices
(Fraunces, Manrope, licence SIL OFL 1.1, `public/polices/OFL-*.txt`) sont servies par le jeu, plus par Google Fonts.

**Conservation** : 13 mois. L'identifiant du joueur est tiré de nouveau au bout de 13 mois (`ID_DAYS`, `src/audience.ts`).
Une tâche planifiée du Worker, chaque nuit, efface les parties et les jours de plus de 13 mois, et les joueurs sans visite
depuis 13 mois (`KEEP_DAYS`, `worker/ping.ts`, `purge`). Au refus, l'identifiant est effacé du navigateur.

## Côté jeu
- `sendVisit` part au tout début de `boot`, avant tout chargement (voir le signal de visite plus haut).
- `startAudience` est appelé par `Game.startAudience`, dans `boot` › `start`, une fois l'écran de chargement parti : il n'y a
  pas de `Game` au menu (retour au menu = rechargement de la page), donc rien ne part au menu.
- Une horloge de 5 s (`setInterval`, sans lien avec les images par seconde) ajoute le temps écoulé quand l'onglet est visible
  **et** qu'un geste du joueur (souris, clavier, toucher, molette) a eu lieu dans les 2 dernières minutes (`IDLE_AFTER`) : un
  joueur parti l'onglet ouvert ne compte plus. Au plus 10 s par pas (ordinateur en veille). À 60 s, un `tick` part. L'onglet
  caché : le reste part tout de suite, puis le compte s'arrête. Un passage d'âge (`sim.onAgeUp`) envoie un signal `age`.
- Envoi par `navigator.sendBeacon` (texte brut, sans requête préalable), sinon `fetch` avec `keepalive`. Toute erreur est
  avalée : rien de visible si le serveur ne répond pas.
- Refus : `setAudienceOff` (bouton « Mesure d'audience » de Paramètres › Divers). Il arrête aussi les envois de la partie en
  cours et efface l'identifiant (`{ off: true }` seul). Réactivée, un identifiant neuf est tiré. Ce choix est gardé à part des
  réglages (`ceionia.audience`), pour ne pas toucher au format des sauvegardes.
- Rien ne part en développement (`npm run dev`) ni dans les tests (`import.meta.env.MODE === 'test'`). Pour l'essayer en
  développement : `?mesure` dans l'adresse, avec `wrangler dev --env essai` sur le port 8787 (Vite y renvoie `/api`).

## Côté serveur
- `wrangler.jsonc` : `main: worker/index.ts`, et `assets.run_worker_first: ["/api/*", "/bo", "/bo/*"]`. Seules ces adresses
  passent par le Worker, et celles qui n'ont pas de fichier (`not_found_handling: none`, puis `missing` : une 404 jamais gardée,
  ou le retour au jeu pour une page). Tout le reste (le jeu) est servi directement par les fichiers statiques : il ne ralentit
  pas et ne coûte pas d'appel au Worker.
- **Sans base** : tant que `d1_databases` n'est pas déclaré au premier niveau de `wrangler.jsonc`, le Worker accepte les
  signaux et les ignore (204), et `/bo` le dit. Le déploiement automatique marche donc avant la création de la base.
- `recordPing` : un `SELECT` sur la partie, puis une transaction (`batch`) de trois `INSERT … ON CONFLICT` : le joueur, la
  partie, le jour. Une visite passe par `recordVisit` : un `SELECT` (plafond) et un `INSERT … ON CONFLICT` dans `visits`, sans
  joueur ni partie (les comptes de joueurs ne bougent pas). **Seul un signal `start` crée une partie**, et il ne crédite rien. Un `tick` ou un `age` d'une partie
  inconnue est refusé (409). Une partie qui appartient à un autre joueur aussi (409).
- Contre les abus, dans l'ordre (`ping`) :
  1. méthode `POST` seulement (405) ;
  2. un en-tête `Origin` d'un autre site est refusé (403) : une page tierce ne peut pas faire envoyer de signaux par ses
     visiteurs (un script sans `Origin` passe aux limites suivantes). Seule exception, `pingOrigin` : le jeu servi par
     itch.io (`https://<nom>.itch.zone`, par exemple html.itch.zone), qui reçoit en plus `access-control-allow-origin`.
     Côté jeu, `pingUrl` envoie le signal à côté de la page sur le site et en développement, et vers `HOME` (le site)
     depuis un portail ;
  3. 30 signaux par minute et par adresse IP (`PING_IP`, 429), la limite qui ne dépend pas du client ;
  4. corps lu en flux, coupé au-delà de 1 200 octets, même sans `content-length` (413, `readBody`) ;
  5. validation stricte (`parsePing` : UUID, listes fermées, entiers bornés, version `[A-Za-z0-9._-]{1,32}`, 400) ;
  6. 10 signaux par minute et par joueur (`PING_LIMIT`, 429) ;
  7. plafonds par jour (heure de Paris) : 3 000 nouveaux joueurs, 15 000 nouvelles parties et 5 000 nouvelles visites
     (`MAX_NEW_PLAYERS_DAY`, `MAX_NEW_SESSIONS_DAY`, `MAX_NEW_VISITS_DAY`, 429). Au-delà, plus aucune écriture de création jusqu'à minuit : le quota d'écritures D1 de
     l'offre gratuite (100 000 lignes par jour) reste hors d'atteinte ;
  8. secondes créditées bornées à 120 et au temps réel écoulé depuis le signal précédent de la partie, plus 10 s
     (`creditedSeconds`) : un faux joueur ne rapporte du temps qu'en attendant vraiment ;
  9. une base en panne répond 503, sans erreur non gérée.
- Au bac à sable, l'âge de départ se choisit : il ne compte pas dans l'âge le plus haut du joueur (`max_age` reste à -1 s'il
  n'a joué qu'au bac à sable).
- **L'âge atteint du rapport** (`REACHED_SQL`, `worker/stats.ts`) se calcule sur les parties : le plus haut des parties neuves (`launch` = `new`) ou de celles où l'âge a monté. Rouvrir une vieille sauvegarde ne compte pas : le 27 nov. 2026, un joueur qui avait ouvert 20 s une partie au Moderne puis mené une partie neuve de la Préhistoire au Médiéval apparaissait « Moderne ». Sans partie de ce genre, l'âge le plus haut de ses parties hors bac à sable, et sans partie du tout (purgées), `players.max_age`.
- **Le temps passé dans chaque âge** (table `player_ages`, remplie par `recordPing`) : chaque signal crédite ses secondes à l'âge du joueur, hors bac à sable. Le signal `age` porte le temps joué avant le changement : il va à l'âge d'avant (le `max_age` de la partie). Le rapport en fait une barre par âge, un morceau par joueur, de la couleur du joueur. Un joueur compte ainsi dans chaque âge joué (demande de l'auteur, 27 nov. 2026). Les parties d'avant ont été reprises par la migration 0003 : leur temps partagé à parts égales entre les âges traversés, donc approché.
- **Couleurs et noms des joueurs** (`worker/bo.ts`) : chaque joueur a la même couleur partout sur la page (barres de l'âge atteint, temps par âge, pastille de la liste). `playerColor` la tire de son rang d'arrivée (`Report.reached`, trié par `first_at`) en tournant la teinte de l'angle d'or, pour que deux joueurs voisins ne se ressemblent pas. Une couleur tirée de l'identifiant donnait des teintes trop proches. Le rang ne change qu'à la purge des plus anciens. `playerName` donne un surnom tiré de l'identifiant (animal et adjectif invariable, « Loutre agile »), stable. Deux joueurs peuvent porter le même : les 8 premiers caractères de l'identifiant restent affichés à côté.
- **Un joueur renommé** (demande de l'auteur du 10 déc. 2026) : sa fiche (`/bo?joueur=…`) a un champ « Renommer ». Le formulaire part en POST vers `/bo/nom` (champs `joueur` et `nom`), qui demande la session, refuse ce qui ne vient pas de `/bo` lui-même (403, `sameSiteForm` : `Sec-Fetch-Site` autre que `same-origin`, ou un `Origin` réel d'un autre site ; un `Origin` absent ou `null` passe, car les pages de `/bo` ont `referrer-policy: no-referrer` et le navigateur envoie alors `Origin: null`, ce qui donnait un 403 en 0.0.13) et un identifiant hors `PLAYER_RE` (400), puis revient à la fiche (303). Le nom est nettoyé (`cleanName`, `worker/stats.ts` : sans contrôle ni chevron, 40 caractères) et rangé dans `player_names` (`setPlayerName`). Un nom vide le retire : le joueur reprend son surnom. Le nom donné remplace le surnom partout sur la page (liste, fiche, jour, survol des barres), toujours échappé. Il n'est connu que du back-office : le jeu n'envoie jamais de nom.
- **Un joueur choisi d'un clic** : son nom dans la liste et ses morceaux dans les barres sont des liens vers `/bo?joueur=<id>` (pas de script, la CSP les interdit). Le Worker n'accepte qu'un identifiant de chiffres hexadécimaux et de tirets (8 à 64), sinon il l'ignore. `loadReport` charge alors sa fiche et ses 100 dernières parties (`Report.focus`), affichées en haut. Dans les barres, les autres joueurs pâlissent. Les chiffres globaux ne changent pas.
- **Un jour choisi d'un clic** : chaque barre de « Joueurs par jour » mène à `/bo?jour=AAAA-MM-JJ` (format vérifié par le Worker). Le rapport montre alors ses joueurs et leur temps ce jour-là (`Report.day`, table `days`), et la barre du jour passe en couleur. Dans les barres des âges, les joueurs absents ce jour-là pâlissent, sauf si un joueur est aussi choisi.
- **La version du jeu** (`src/version.ts`) est la même pour le jeu (Crédits, champ `b` des signaux) et le back-office (en-tête, colonne « Version » de la liste et des parties). Bêta depuis le 27 nov. 2026 : 0.0.1, puis un cran de plus à chaque mise en ligne avec `npm run nouvelle-version` (src/version.ts et package.json). Avant, les signaux portaient « jour.commit » (par exemple `2026-11-27.1d8efb4`) : ces valeurs restent dans la base.
- **La source du joueur** (demande de l'auteur du 6 déc. 2026) : le Worker la déduit de l'en-tête `Origin`, posé par le navigateur (`sourceOf`) : `itch` pour le jeu servi par itch.io (`*.itch.zone`), `site` pour le site, `site:<hôte>` quand le joueur arrive sur le site depuis un autre (champ `f`, par exemple `site:youtube.com`). Sans `Origin`, aucune. Gardée sur le joueur (la première connue, `COALESCE`) et sur chaque partie (colonne `source`, migration `0005_source.sql`). Le back-office montre « D'où jouent-ils ? » (joueurs par source, survol : leur temps), et une colonne « Source » dans la liste, la fiche et les parties. Comme elle vient de l'en-tête, les builds d'avant (0.0.7 sur itch) la donnent aussi, sauf `f`.
- **Le début de partie** (demande de l'auteur du 9 déc. 2026, étape 0 du plan « début de partie » : mesurer avant de corriger).
  Sur chaque partie, le dernier état du tutoriel reçu (`tuto`), le rang le plus loin atteint (`tuto_rank` : 0 pour `welcome`, 9
  pour `expeditions`, 10 fini ; une étape passée compte comme atteinte, `tutoRank`), et les dernières conditions de l'âge reçues
  (`cond_met`, `cond_total`). Un signal sans ces champs (build d'avant) garde les anciens. `TUTO_STEPS` (`worker/ping.ts`) suit
  `TUTO_TEXT.steps` de `src/ui/tutorial.ts` (un test les compare).
- **Le village et les expéditions** (demande du 10 déc. 2026 : le joueur 0c268c56 a passé 1 h 29 à 5 conditions sur 6 en Préhistoire, il ne lui manquait que le mammouth, et rien ne disait s'il était bloqué ou s'il bâtissait à son rythme ; l'auteur ne veut pas d'activité à la minute). Sur chaque partie, le dernier village reçu (`pop`, `buildings`, `wood`, `stone`) et celui du premier signal qui le portait, le lancement (`pop_start`, `buildings_start`) : comparés, ils disent si le village a grandi pendant la partie. Les expéditions (`expeditions`, objet JSON) : chaque signal remplace les comptes des missions qu'il porte et garde les autres (`json_patch`), car un signal plein laisse de côté les missions des âges passés. Un signal sans ces champs (build d'avant) garde les anciens.
- **Le nom de l'île** (champ `n`, demande de l'auteur du 5 déc. 2026) : le dernier reçu est gardé sur le joueur et sur la partie (`isle`, un signal sans nom garde l'ancien). Le back-office le montre dans la liste des joueurs, sur la fiche et pour chaque partie, et dans le panneau du jour. « – » : un joueur qui n'a pas joué depuis la version 0.0.3, la première à l'envoyer.
- Les limiteurs (`ratelimits` de `wrangler.jsonc`) sont approximatifs et propres à chaque lieu de Cloudflare : ce sont des
  freins, pas des comptes exacts. Les plafonds par jour, eux, sont comptés dans la base.

### Schéma D1 (base `ceionia-audience`)
- `players` : `id`, `first_at`, `last_at` (secondes Unix), `seconds`, `max_age` (hors bac à sable, -1 sinon), `lang`,
  `version`, `sessions` (compteur gardé, le rapport compte les parties par `COUNT(*)`), `isle` (nom de l'île, migration 0004),
  `source` (la première connue, migration 0005).
- `sessions` : `id`, `player`, `started_at`, `last_at`, `seconds`, `start_age`, `max_age`, `mode` (le dernier), `difficulty`,
  `launch` (`new` ou `continue`), `version`, `isle` (migration `0004_nom_ile.sql`), `source` (migration `0005_source.sql`).
- `days` : `day` (AAAA-MM-JJ, heure de Paris), `player`, `seconds`. Sert aux joueurs par jour.
- `0002_index_rapport.sql` : index sur `last_at`, `first_at`, `started_at` et `seconds`, pour le rapport, les plafonds et la
  purge.
- `player_ages` (`0003_temps_par_age.sql`) : `player`, `age`, `seconds`, clé (`player`, `age`). La purge efface les lignes des
  joueurs effacés.
- `visits` (`0006_visites_tutoriel.sql`) : `player` (clé), `first_at`, `last_at`, `visits` (pages ouvertes), `lang`, `version`,
  `source` (la première connue). La purge efface celles sans visite depuis 13 mois. La même migration ajoute à `sessions` :
  `tuto`, `tuto_rank`, `cond_met`, `cond_total`.
- `0007_partie_guidee.sql` ajoute à `sessions` : `guided` (1 : partie guidée, un de ses signaux portait `g: 1` ; 0 par défaut,
  et pour toutes les parties d'avant).
- `0008_conditions_manquantes.sql` ajoute à `sessions` : `cond_missing` (les conditions qui manquaient au dernier signal qui les
  portait, tableau JSON de clés, `[]` quand tout était rempli ; NULL avant 0.0.12). Un signal sans `x` garde l'ancienne liste.
- `player_names` (`0009_noms_joueurs.sql`) : `player` (clé), `name`. Les noms donnés depuis le back-office. La purge efface ceux
  des joueurs effacés.
- `0010_village_expeditions.sql` ajoute à `sessions` : `pop`, `buildings`, `wood`, `stone` (le village au dernier signal qui le
  portait), `pop_start`, `buildings_start` (au premier), `expeditions` (objet JSON `{ "mammoth": [lancées, réussies, ratées,
  perdues] }`). NULL avant 0.0.16.
- `0012_pays.sql` ajoute `country` à `players`, `sessions` et `visits` (deux lettres ; NULL : inconnu, et tout ce qui précède
  la migration).
- `0013_images_par_seconde.sql` ajoute à `sessions` : `fps` et `fps_slow` (moyennes des signaux qui portaient `ips` et `lent`),
  `fps_n` (leur nombre, 0 par défaut) et `gfx` (le dernier réglage reçu). NULL : partie d'avant, ou trop courte.
- `0015_puce_erreurs.sql` ajoute à `sessions` : `chip` (la dernière `puce` reçue), `errors` (nombre d'erreurs différentes, 0 par
  défaut) et `error` (le message de la dernière). NULL : partie d'avant, ou sans erreur.
- `itch_views` (`0014_vues_itch.sql`) : `day` (clé, jour UTC), `views` (les vues de la page itch.io ce jour-là ; NULL : pas
  relevées), `total` (le total relevé juste après ce jour ; NULL : jour recopié à la main). La migration recopie les jours du
  8 au 18 déc. 2026 du tableau de bord d'itch.io. Pas de donnée de joueur : la purge n'y touche pas.
- `0011_peuple_joue.sql` ajoute à `sessions` : `civ` (le peuple joué, `polynesiens` ; NULL : l'Europe, et toutes les parties
  d'avant 0.0.17). La carte de confidentialité le cite (« le peuple joué »).

### Le back-office `/bo`
- **Connexion par GitHub (OAuth)**, réservée au compte de l'auteur et aux lecteurs (plus bas). Plus de clé à garder.
  1. `/bo` sans session : un bouton « Se connecter avec GitHub » (un lien vers `/bo/login`).
  2. `/bo/login` tire un `state` de 32 octets au hasard, le garde dans le cookie `ceionia_bo_etat` (`Path=/bo/callback`,
     `HttpOnly`, `Secure`, `SameSite=Lax` pour revenir de github.com, 10 minutes) et renvoie vers
     `https://github.com/login/oauth/authorize` avec `client_id`, `redirect_uri` (`<origine>/bo/callback`), le `state`,
     `allow_signup=false` et **aucun scope** : l'identifiant public du compte suffit.
  3. `/bo/callback` vérifie le `state` contre le cookie, à temps constant (absent ou faux : 400, GitHub n'est pas appelé),
     échange le `code` contre un jeton (`POST https://github.com/login/oauth/access_token` avec `GITHUB_CLIENT_SECRET`), lit
     `GET https://api.github.com/user` (`User-Agent: ceionia-back-office`), puis **révoque le jeton**
     (`DELETE /applications/{client_id}/token`) : il sert une fois et n'est gardé nulle part.
  4. Seul l'**identifiant numérique** du compte compte, comparé à `BO_GITHUB_ID` (le login peut changer de nom, pas
     l'identifiant), puis à `BO_READER_IDS` (les lecteurs). Tout autre compte : 403, « Ce compte GitHub n'a pas accès au back-office. », sans rien dire des comptes admis.
     Connexion annulée sur GitHub : 403. GitHub en panne ou code refusé : 502. Le cookie `state` est effacé à chaque retour.
  5. Compte admis : le cookie de session est posé, et une petite page renvoie vers `/bo` (balise `meta refresh`). Une
     redirection 303 directe ne marcherait pas : venue de github.com, elle est vue comme une navigation d'un autre site, et le
     navigateur n'enverrait pas le cookie `SameSite=Strict` tout juste posé.
- `/bo/login` et `/bo/callback` passent par le limiteur `BO_LOGIN` : 10 par minute et par adresse IP (429). Une connexion en
  coûte deux.
- **Session** : cookie signé `échéance.HMAC` (`worker/auth.ts`), valable 7 jours, `HttpOnly`, `Secure`, `SameSite=Strict`,
  limité à `/bo`. La signature mêle `GITHUB_CLIENT_SECRET`, `BO_GITHUB_ID` et `BO_SALT`. **Révoquer toutes les sessions** :
  changer le secret `BO_SALT` (ou régénérer le secret de l'application GitHub). Déconnexion : bouton (POST `/bo/sortie`).
- **Les lecteurs** (demande de l'auteur du 14 déc. 2026 : Septi, l'ambassadrice indonésienne, avec son propre compte GitHub).
  `BO_READER_IDS` : des identifiants numériques GitHub séparés par des virgules, vide par défaut (`readerIds`, `worker/auth.ts` ;
  ce qui n'est pas un nombre est ignoré, l'identifiant de l'auteur aussi). Un lecteur voit le même rapport que l'auteur, avec
  « Lecture seule » dans la barre du haut, mais :
  - jamais les noms que l'auteur a donnés à ses proches : le Worker vide `Report.names` avant de bâtir la page (`backOffice`),
    tout ce qui nomme un joueur (liste, fiche, jour, survol des barres, carrés) reprend le surnom automatique (`playerName`) ;
  - pas de formulaire « Renommer » (`reportPage(r, reader)`), et `POST /bo/nom` répond 403 à sa session. Rien d'autre n'écrit.
  Sa session a sa forme à elle, `échéance.l<identifiant>.signature` (celle de l'auteur reste `échéance.signature`), et
  `sessionRole` vérifie qu'il est encore dans `BO_READER_IDS` : le retirer de la liste lui ferme le bo tout de suite. Le bo
  existe en français et en indonésien (voir « La langue du bo »).
- **La langue du bo** (14 déc. 2026, pour que Septi le lise) : français (`fr`) ou indonésien (`id`). Un sélecteur « FR | ID » dans la
  barre du haut (et sous le bouton de connexion) : un lien `/bo?lang=id` que le Worker (`backOffice`) transforme en cookie
  `ceionia_bo_langue` (`Path=/bo`, un an, `Secure`, `SameSite=Lax`, rien de secret), puis en redirection 303 vers la même page
  sans `lang` (le reste de la requête, joueur, jour ou source, est gardé). La langue d'une page (`boLang`, `worker/index.ts`) :
  le cookie, sinon **l'indonésien pour un lecteur et le français pour l'auteur**, et sans session (connexion, erreurs) la langue
  du navigateur si elle commence par `id`, sinon le français. Une valeur de cookie ou de `lang` inconnue est ignorée.
  **Tout ce qui s'affiche** passe par `worker/boText.ts` : un objet par langue (`fr`, `id`) aux mêmes clés (TypeScript refuse
  la langue qui en manque une, un test compare aussi les clés), des textes simples ou des fonctions pour ce qui s'interpole.
  `bo.ts` prend `lang` en dernier paramètre (`reportPage(r, reader, lang, here)`, `loginPage(note, lang)`, `duration(s, lang)`,
  `tutoLabel`, `triesLabel`, `villageLabel`, `condName`, `missionName`, `countryName`, `sourceLabel`), le français par défaut.
  Ce qui ne se traduit pas : les surnoms automatiques (`playerName`), les noms d'îles tapés par les joueurs, le nom d'un site
  d'origine, un identifiant de mission ou de condition que le bo ne connaît pas, et les codes de langue et de version.
  Les noms des âges viennent de `ages` de `boText.ts` (pas de `AGE_NAMES`, qui reste la liste du signal). Les noms de pays :
  `Intl.DisplayNames` dans la langue de la page, sinon la petite table `countries` de la langue, sinon le code. Les dates gardent
  l'heure de Paris, en chiffres (`14/12/26 22:13`, aussi en indonésien). Les mots du jeu suivent `src/i18n/id/GLOSSAIRE.md`.
  **Ajouter un libellé** : sa clé et son texte français dans `fr`, puis son texte dans `id` (rien d'autre à brancher), l'utiliser par
  `TEXTS[lang]` ou `const L = TEXTS[lang]`. **Une langue de plus** (l'anglais) : un objet `en: BoText`, `'en'` dans `Lang`,
  `BO_LANGS`, `TEXTS`, le formateur de dates de `WHEN` (`bo.ts`) et le test « aucun libellé français ».
  Le jeu d'essai du test (`aucun libellé français connu`) vérifie qu'une page en indonésien ne contient plus aucun des mots témoins
  français : en ajouter un quand un libellé change.
- **Plus de clé `BO_KEY`**, ni en secours : une clé de plus serait un mot de passe de plus à deviner et à perdre. Si GitHub
  ne répond pas, `/bo` attend, les signaux des joueurs, eux, continuent d'être enregistrés.
- Variables : `BO_READER_IDS` (facultatif, voir « Ajouter un lecteur »), `BO_GITHUB_ID` dans `wrangler.jsonc` (`vars`, public : `https://api.github.com/users/CantinDeBrunoy`, champ
  `id`, aujourd'hui 90508998). Secrets Wrangler : `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `BO_SALT`.
- **Calcul** (`loadReport`) : tout est calculé par D1, en un seul aller-retour (`batch`) : comptes et sommes, médianes
  (`ORDER BY seconds LIMIT 1 ou 2 OFFSET n/2`), répartition des âges (`GROUP BY`), 30 derniers jours (`GROUP BY day`), et une
  page de 100 joueurs (`?page=`). Le Worker ne reçoit que ces totaux : son temps de calcul ne grandit pas avec la base. Un seul
  formateur de dates par langue et par module (`Intl.DateTimeFormat`), réutilisé. Essai local : 20 000 joueurs et 60 000 parties, page en
  130 ms, requêtes comprises.
- **Mise en page** (refaite le 11 déc. 2026, « ça commence à devenir illisible ») : une barre du haut qui reste visible
  (titre, sommaire, version, date, déconnexion), la fiche du joueur ou du jour choisi, un résumé de six chiffres, puis quatre
  parties nommées : **Audience**, **Le début de partie**, **Progression**, **Joueurs**. Des graphiques plutôt que des listes de
  nombres, tous en HTML et CSS (et un `<svg>` en ligne pour les courbes), sans script : les détails longs se replient
  (`<details>`). Couleurs : le bleu pour les chiffres, l'orange pour ce qu'on met en avant, le gris pour l'inconnu ou le reste,
  et la couleur de chaque joueur (`playerColor`) partout où un joueur a sa marque. Thème sombre par `prefers-color-scheme`.
  Vérifiée en 1366 × 768, 1280 × 720 et 1024 × 768. Maquettes : l'artefact « Ceionia : refonte du back-office ».
- **Le résumé** : joueurs différents aujourd'hui, sur 7 jours, en tout (selon la dernière visite), parties lancées aujourd'hui
  et en tout, temps médian par joueur, joueurs sans une minute de jeu (une hausse soudaine trahit une rafale de faux joueurs).
- **Audience** : joueurs par jour sur 30 jours (une colonne par jour, cliquable, et la moyenne sur 7 jours en courbe), les
  sources en barre découpée avec leurs joueurs et leur temps de jeu, le temps total, moyen et médian par joueur et par partie
  (un tableau), et les joueurs par tranche de temps de jeu total (`BANDS` : moins de 5 min, 5 à 15, 15 à 30, 30 min à 1 h,
  1 h et plus, hors ceux sans une minute de jeu ; `Report.bands`, une requête de plus dans le batch), et « Quel peuple ? » : les
  parties, joueurs différents et temps de jeu par peuple depuis la 0.1.0 (`Report.civs`, `SINCE_PEOPLES` écarte les 0.0.x et
  les builds de travail, toutes européennes), et « Quel pays ? » (`Report.countries`) : une ligne de tête pour l'Indonésie
  (`HI_COUNTRY`, en orange : joueurs, parties, joueurs qui ont ouvert la page, temps de jeu, même à zéro), puis un tableau par
  pays, du plus de joueurs au moins, l'Indonésie surlignée, les dix premiers visibles et les autres repliés, « Inconnu » en
  dernier. Les noms des pays viennent de `Intl.DisplayNames` dans la langue de la page (`countryName`, voir « La langue du bo »). « Ont ouvert
  la page » compte les lignes de `visits` : ceux qui partent pendant le chargement aussi (utile pour une connexion lente).
  « Le jeu est-il fluide ? » (`Report.fps`, `FPS_BANDS` : moins de 20, 20 à 30, 30 à 50, 50 images par seconde et plus) : par
  tranche, les joueurs, les parties, leur durée moyenne (ceux qui rament partent-ils plus tôt ?) et celles passées d'elles-mêmes
  en mode léger. La fiche d'un joueur donne les images par seconde de chaque partie.
  « Sur quels ordinateurs ? » (`Report.chips`) : par sorte de puce, joueurs, parties, durée et images par seconde moyennes.
  « Le jeu tombe-t-il en panne ? » (`Report.errors`) : les dix messages d'erreur qui touchent le plus de joueurs, avec la
  version et la dernière fois.
- **Progression** : l'âge le plus haut atteint, un carré par joueur à sa couleur (survol : son nom, clic : sa fiche) et « bac
  à sable seul » ; le temps passé dans chaque âge, une barre par âge, un morceau par joueur à la taille de son temps ; puis
  ce qui manque pour l'âge suivant (plus bas).
- **Joueurs** : la liste (identifiant court, source, île, dernière et première visite, temps, parties, âge max, peuple, pays,
  langue, version), par pages. Le peuple : « Ceioniens », « Mahina » ou « les deux », d'après ses parties chez les Mahina
  (`PlayerRow.mahina`).
- **Le début de partie** (`FUNNEL_SQL`, `Report.funnel`) : un entonnoir joueur par joueur, parmi ceux dont une visite est connue
  (depuis 0.0.9 : les joueurs d'avant n'y sont pas) : pages ouvertes → parties lancées hors bac à sable → chaque étape du
  tutoriel atteinte (dans n'importe laquelle de ses parties) → tutoriel fini → Antiquité → Médiéval (l'âge atteint en jouant,
  `REACHED_SQL`). Affiché en colonnes pour les grandes marches (pages ouvertes, parties lancées, tutoriel fini, Antiquité, Médiéval), avec la part
  des pages ouvertes et, en rouge, ce qu'on perd depuis la marche d'avant (en gris « +… % » quand une marche en a plus, par
  exemple l'Antiquité atteinte sans finir le tutoriel). Les étapes du tutoriel ont leur graphique à côté : une courbe des
  joueurs encore là, et dessous, étape par étape, leur nombre et ceux qui l'ont passé là. Le nombre de joueurs qui avaient
  désactivé le tutoriel à l'accueil est dit dessous.
- **Le tutoriel** (`Report.tuto`) : parmi les joueurs dont une partie hors bac à sable donne l'état du tutoriel, la part de ceux
  qui l'ont passé au moins une fois, leur nombre, celui de ceux qui l'ont suivi sans jamais le passer (fini ou non), le temps de
  jeu total moyen des uns et des autres (une barre découpée, puis trois barres de temps moyen), ceux qui l'avaient désactivé.
  L'étape où il a été passé est dans le graphique du tutoriel, étape par étape.
- **Ce qui manque pour l'âge suivant** (`BLOCKED_SQL`, `Report.blocked`, demande du 9 déc. 2026) : joueur par joueur, d'après
  sa dernière partie qui l'a dit (hors bac à sable et partie guidée) : une carte par âge où en sont les joueurs (« Préhistoire →
  Antiquité : 12 joueur(s) »), une barre par condition qui manque, de la plus fréquente à la moins fréquente, avec le nombre de
  joueurs à qui elle seule manquait (« dont 3 seule », la part foncée de la barre). Les quatre plus fréquentes sont visibles,
  les autres repliées. Les clés sont nommées par `conds` de `worker/boText.ts` (et `exp:<mission>` par le nom de la mission), une clé inconnue
  s'affiche telle quelle. Un joueur parti tôt reste compté là où il s'est arrêté : c'est la condition qui l'a arrêté, ou qu'il
  n'avait pas encore remplie. SQLite découpe la liste (`json_each`), le Worker ne reçoit que les comptes.
- **Filtre par source** : `/bo?source=itch`, `site` (compte aussi `site:<hôte>`) ou `site:<hôte>` (`SOURCE_RE`, sinon ignoré),
  par des pastilles dans le titre « Le début de partie ». Il ne change que l'entonnoir (source de la visite), le tutoriel et ce qui manque
  (source du joueur), pas le reste de la page.
- **Revenu** (liste des joueurs, demande de l'auteur du 17 déc. 2026) : « oui, 3 jours » si le joueur a lancé une partie un autre jour,
  sinon « non ». Compté sur les lancements (`sessions.started_at`, jour de Paris, `play_days`), pas sur la table `days` : une partie qui
  passe minuit y laisse deux jours alors que le joueur n'est pas revenu. Une page ouverte sans lancer de partie ne compte pas.
- **Fiche d'un joueur** : en tête, son nom (à renommer), ses faits en grille (dont le pays), son temps par âge en barre découpée. Puis
  une carte par partie : une ligne d'en-tête (lancement, durée, âges, mode, difficulté, nouvelle partie ou sauvegarde, et en
  petit l'île, la source, la version, le dernier signal), et trois colonnes : tutoriel et conditions (ce qui manque en
  pastilles), village, expéditions. Le reste de la page suit, le joueur mis en avant, les autres pâlis.
- **Fiche d'une partie** : « Tutoriel » (« 4. Maison et puits », « fini », « passé à 5. La production », « désactivé »,
  `tutoLabel`) et « Conditions » (« 3 / 7 », puis ce qui manque depuis 0.0.12). Depuis 0.0.16, une expédition qui manque dit ce
  qu'il en est (« Expédition « Chasser le mammouth » (jamais lancée) », ou « (2 lancées, 1 ratée, 1 en route) », `triesLabel`),
  la colonne « Village » montre habitants et bâtiments du lancement au dernier signal (« 10 → 34 habitants, 6 → 27 bâtiments »,
  puis bois et pierre, `villageLabel`), et la colonne « Expéditions » une ligne par mission lancée (« aucune » pour un build
  qui les envoie sans en avoir, « – » avant). Les noms des missions : `missions` de `worker/boText.ts` (`MISSION_NAMES` en français, un test les compare à
  `MISSIONS`) ; une mission des îles garde son identifiant. Pour lire le cas d'un joueur arrêté : un village qui grandit et un
  mammouth jamais lancé, il bâtit à son rythme ; un village qui ne bouge plus, il piétine ; un mammouth raté, c'est le hasard. Une partie guidée porte la pastille « partie guidée ».
- **Les parties guidées** (`sessions.guided`, `Report.guided`) : sorties de l'entonnoir, des chiffres du tutoriel (passé,
  suivi, désactivé, étape) et de l'âge atteint (`PLAYED` et `REACHED_SQL` exigent `guided = 0`). Le joueur y rejoue le
  tutoriel exprès, à côté de son vrai village : les compter fausserait le début de partie. Une ligne sous « Passer ou suivre le tutoriel » dit
  leur nombre, celui des joueurs et leur temps de jeu. Le reste (joueurs, temps de jeu, joueurs par jour) les compte.
- **La page itch.io donne-t-elle envie ?** (demande du 19 déc. 2026 : le ratio joueurs / vues, `Report.itch`) : sur 30 jours
  UTC (ceux du tableau de bord d'itch.io), les vues de la page et les nouveaux joueurs venus d'itch.io (`first_at`, source
  `itch`), puis le ratio des 7 et des 30 derniers jours, sur les seuls jours relevés. Un jour sans relevé après le premier :
  pointillés. Les vues : itch.io ne donne que le total (`views_count` de `https://api.itch.io/profile/games`, `ceioniaViews`).
  La tâche planifiée `ITCH_CRON` (`5 0 * * *`, `wrangler.jsonc`) le relève juste après minuit UTC avec le secret
  `ITCH_API_KEY` (`itchSnapshot`), et `recordItchViews` met la différence avec le relevé de la nuit d'avant sur le jour qui
  vient de finir. Une nuit manquée laisse ses jours inconnus plutôt que de tout mettre sur un seul. Sans le secret, rien n'est
  relevé et la carte le dit. Les vues comptent aussi celles de l'auteur et de ses proches.
- Page sans script, `noindex`, `no-store`, CSP stricte. Sans `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` ou `BO_GITHUB_ID` : 503.

## Mise en service
**Dans cet ordre**, la base d'abord : chaque push sur `master` déploie
(`.github/workflows/deploy.yml`). Fusionner avant ne casse rien (le Worker ignore les signaux), mais rien n'est compté.

1. Créer la base (une fois), en Europe de l'Ouest :
   `npx wrangler@4.147.0 d1 create ceionia-audience --location weur`
2. Déclarer la base au **premier niveau** de `wrangler.jsonc` (le modèle est en commentaire), avec l'id affiché :
   `"d1_databases": [{ "binding": "DB", "database_name": "ceionia-audience", "database_id": "<id>", "migrations_dir": "migrations" }],`
   (deux espaces d'indentation : le workflow cherche cette ligne pour appliquer les migrations).
3. Appliquer le schéma : `npx wrangler@4.147.0 d1 migrations apply ceionia-audience --remote --env=""`
4. Le sel des sessions (une valeur longue et aléatoire, par exemple `openssl rand -base64 32`), puis la connexion GitHub
   (voir plus bas) :
   `npx wrangler@4.147.0 secret put BO_SALT`
5. Donner au jeton `CLOUDFLARE_API_TOKEN` de GitHub le droit « D1 : modifier » (le workflow applique les migrations avant
   chaque déploiement).
6. Commiter `wrangler.jsonc`, fusionner, pousser : le workflow applique les migrations puis déploie (ou `npm run deploy` à la
   main).
7. Ouvrir https://ceionia.cantin-roquier.workers.dev/bo et se connecter avec GitHub.
8. Conseillé : une alerte d'usage D1 et Workers dans le tableau de bord Cloudflare.

Une nouvelle migration : un fichier `migrations/000N_….sql`. Le workflow l'applique au prochain push.

## Connexion GitHub : mise en service
Sur la machine de l'auteur, PowerShell bloque `npx.ps1` : écrire `npx.cmd`.

1. **Créer l'OAuth App** : GitHub › Settings › Developer settings › OAuth Apps › New OAuth App.
   - Application name : `Ceionia back-office` ; Homepage URL : `https://ceionia.cantin-roquier.workers.dev`
   - Authorization callback URL : `https://ceionia.cantin-roquier.workers.dev/bo/callback`
   - « Enable Device Flow » : non coché.
   Puis « Generate a new client secret » et le copier tout de suite (GitHub ne le remontre pas).
2. **Poser les secrets** (wrangler les demande, ils n'apparaissent nulle part) :
   `npx.cmd wrangler@4.147.0 secret put GITHUB_CLIENT_ID` (le « Client ID » de l'application)
   `npx.cmd wrangler@4.147.0 secret put GITHUB_CLIENT_SECRET`
   `BO_SALT` est déjà posé. Pour le changer : `npx.cmd wrangler@4.147.0 secret put BO_SALT`.
   Facultatif, l'ancienne clé ne sert plus : `npx.cmd wrangler@4.147.0 secret delete BO_KEY`
3. **Pousser** `dev`, puis le fusionner dans `master` (skill `mise-en-ligne`) : le workflow déploie. `BO_GITHUB_ID` part avec `wrangler.jsonc`.
4. Ouvrir https://ceionia.cantin-roquier.workers.dev/bo, « Se connecter avec GitHub », accepter.

Avant les secrets, `/bo` répond 503 (« la connexion GitHub n'est pas configurée ») : rien ne casse si l'on pousse d'abord.
Changer de compte admis : son identifiant dans `BO_GITHUB_ID` de `wrangler.jsonc` (les deux environnements).

### Ajouter un lecteur
1. Son identifiant numérique : `https://api.github.com/users/<son login>`, champ `id` (public, pas besoin de son mot de passe).
2. Le poser en secret Wrangler (rien dans le dépôt, son compte n'y est pas nommé), plusieurs séparés par des virgules :
   `npx.cmd wrangler@4.147.0 secret put BO_READER_IDS --env=""` (wrangler demande la valeur, par exemple `12345678`).
   Un secret prend effet tout de suite, sans redéployer.
3. Elle ouvre https://ceionia.cantin-roquier.workers.dev/bo et se connecte avec GitHub : « Hanya baca » (« Lecture seule ») en haut, le bo en indonésien tant qu'elle n'a pas choisi le français.
Retirer un lecteur : reposer le secret sans son identifiant (ou `secret delete BO_READER_IDS`) : sa session ne vaut plus rien.
En essai local : `BO_READER_IDS=…` dans `.dev.vars`.

### Brancher les vues d'itch.io
1. Sur itch.io, compte de l'auteur : Settings, API keys, « Generate new API key ».
2. La poser en secret Wrangler (jamais dans le dépôt) : `npx.cmd wrangler@4.147.0 secret put ITCH_API_KEY --env=""`
   (wrangler demande la valeur). Le premier relevé a lieu la nuit suivante, à 0 h 05 UTC, les vues du jour d'après la nuit
   d'après (il faut deux relevés).
3. Pour retirer la clé : `secret delete ITCH_API_KEY`, et la révoquer sur itch.io.

## Essai en local
1. `npx vite build` (le Worker sert `dist`), `.dev.vars` avec `GITHUB_CLIENT_ID=…`, `GITHUB_CLIENT_SECRET=…` et
   `BO_SALT=…` (fichier ignoré par git). GitHub n'accepte que l'adresse de retour déclarée dans l'application : pour aller
   jusqu'au bout en local, une seconde OAuth App avec `http://127.0.0.1:8787/bo/callback`. Sans elle, `/bo/login` et le refus
   d'un `state` faux s'essaient quand même. Le cookie `Secure` passe en `http://127.0.0.1` (Chrome et Firefox l'admettent).
2. `npx wrangler@4.147.0 d1 migrations apply ceionia-audience --local --env essai`
3. `npx wrangler@4.147.0 dev --env essai --port 8787` : le jeu de production sur http://127.0.0.1:8787 (il envoie ses signaux),
   et http://127.0.0.1:8787/bo. L'environnement `essai` de `wrangler.jsonc` déclare une base locale. Il n'est jamais déployé.
4. Des données d'essai : `npx wrangler@4.147.0 d1 execute ceionia-audience --local --env essai --file essai.sql` (une
   instruction fait 100 Ko au plus : des lots de 100 lignes).
La base locale vit dans `.wrangler/` (ignoré par git).

## Pièges et invariants
- Le Worker ne doit répondre qu'aux adresses de `run_worker_first` : élargir la liste ferait passer chaque fichier du jeu par
  lui (plus lent, et des appels facturés).
- `AGE_NAMES` (`worker/ping.ts`) suit `AGES` de `src/build/catalog.ts` (un test les compare) : un âge ajouté se reporte dans les
  deux, la validation refuse sinon les signaux de ce nouvel âge.
- Une étape ajoutée à la suite principale du tutoriel : l'ajouter à `TUTO_STEPS` et à `tutoNames` de chaque langue (`worker/boText.ts`) à sa place.
  Le rang « fini » vaut `TUTO_STEPS.length` : les parties déjà rangées gardent l'ancien (10), à corriger par une migration.
- Un champ ajouté au signal : le lire dans `parsePing` (les champs inconnus sont ignorés), l'ajouter au schéma par une nouvelle
  migration, et garder les anciens builds valides (champ facultatif). Vérifier que le signal le plus lourd reste sous `MAX_BODY`
  (test « le signal le plus lourd ») : le serveur refuse au-delà. Les tests qui écrivent dans `sessions` par `VALUES` sans noms de
  colonnes prennent une valeur de plus par colonne ajoutée.
- Une mission ajoutée au jeu : son nom dans `missions` de chaque langue (`worker/boText.ts`), sinon le back-office montre son identifiant.
- Le signal de lancement perdu (réseau coupé à ce moment), la partie n'est pas comptée : ses `tick` sont refusés. C'est le prix
  du refus des parties inconnues.
- Les tests du Worker passent par `node:sqlite` (Node 22.13 ou plus). GitHub y est simulé en remplaçant `fetch`
  (`vi.stubGlobal`).
- Le bouton de connexion est un lien, pas un formulaire : la CSP (`form-action 'self'`) bloquerait la redirection d'un
  formulaire vers github.com.
