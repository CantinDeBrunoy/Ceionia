/**
 * Les textes du back-office `/bo`, par langue : français (l'auteur) et indonésien (Septi, lectrice). Le Worker ne charge pas
 * `src/i18n` : un dictionnaire à part, un objet par langue avec les mêmes clés. Ajouter un libellé : sa clé dans `fr`, puis
 * dans `id` (TypeScript refuse la langue qui en manque une). Une langue de plus (l'anglais) : un objet `en` du même type,
 * `'en'` dans `Lang` et `BO_LANGS`. Voir docs/mesure-audience.md. Les mots du jeu suivent src/i18n/id/GLOSSAIRE.md.
 *
 * Ne se traduisent pas : les surnoms des joueurs (`playerName`), les noms d'îles tapés par les joueurs, les noms de lieux
 * d'itch.io ou de sites, les identifiants inconnus (mission, condition).
 */

export type Lang = 'fr' | 'id';
export const BO_LANGS: readonly Lang[] = ['fr', 'id'];
export const isLang = (v: string | null | undefined): v is Lang => BO_LANGS.includes(v as Lang);

const fr = {
  htmlLang: 'fr',
  /** pour `toLocaleString` et les dates */
  locale: 'fr-FR',
  /** l'espace avant le « % » */
  pct: ' %',
  /** séparateur des milliers dans les durées (« 27 664 h 28 ») */
  thousands: '\u202f',
  dur: { s: 's', min: 'min', h: 'h' },

  // ---- pages hors rapport
  loginTitle: 'Ceionia : back-office',
  loginIntro: 'La mesure d\'audience du jeu. Connectez-vous avec un compte GitHub autorisé pour voir les chiffres.',
  loginButton: 'Se connecter avec GitHub',
  loginNotes: {
    lent: 'Trop d’essais. Réessayez dans une minute.',
    expire: 'La connexion a expiré ou n’a pas été lancée depuis cette page. Recommencez.',
    annule: 'Connexion annulée sur GitHub.',
    refuse: 'Ce compte GitHub n’a pas accès au back-office.',
    github: 'GitHub ne répond pas comme prévu. Réessayez dans un moment.',
  },
  connected: 'Connecté.',
  connectedLink: 'Voir les chiffres',
  noDb: 'La base D1 n’est pas encore branchée : les signaux sont ignorés. Voir la mise en service dans docs/mesure-audience.md.',
  closed: 'Back-office fermé : la connexion GitHub n’est pas configurée (voir docs/mesure-audience.md).',
  dbDown: 'La base ne répond pas (schéma appliqué ?). Voir docs/mesure-audience.md.',
  dbDownName: 'La base ne répond pas (migration 0009 appliquée ?). Voir docs/mesure-audience.md.',
  unknownPage: 'Page inconnue.',

  // ---- barre du haut
  reportTitle: 'Ceionia : audience',
  topTitle: 'Ceionia : audience',
  nav: { audience: 'Audience', start: 'Début de partie', progress: 'Progression', players: 'Joueurs' },
  readOnly: 'Lecture seule',
  gameVersion: 'Version du jeu en ligne :',
  beta: '(bêta)',
  todayParis: (day: string) => `aujourd'hui ${day}, heure de Paris`,
  logout: 'Se déconnecter',
  langLabel: 'Langue',

  // ---- mots communs
  unknownShort: '–',
  players: (k: number) => `${k} joueur(s)`,
  games: (k: number) => `${k} partie(s)`,
  playTime: (d: string) => `${d} de jeu`,
  sandbox: 'bac à sable',
  sandboxOnly: 'Bac à sable seul',
  nobodyYet: 'Personne encore.',
  seeAll: 'Tout voir',
  source: { itch: 'itch.io', site: 'Site', siteFrom: (host: string) => `Site, venu de ${host}`, unknown: 'Inconnue' },
  ages: ['Préhistoire', 'Antiquité', 'Médiéval', 'Industriel', 'Moderne', 'Futuriste'],
  /** les valeurs de `mode` et de `difficulty` d'une partie ; une valeur absente s'affiche telle quelle */
  modes: {} as Record<string, string>,
  people: { europe: 'Ceioniens (Europe)', polynesiens: 'Mahina (Polynésie)', short: { europe: 'Ceioniens', mahina: 'Mahina', both: 'les deux' } },
  /** noms de pays quand `Intl.DisplayNames` manque : le code seul (français) */
  countries: {} as Record<string, string>,

  // ---- tutoriel, expéditions, village
  tutoNames: {
    welcome: 'Bienvenue', camera: 'Regarder autour', fire: 'Feu de camp', habitat: 'Maison et puits', food: 'La production',
    road: 'La route', time: 'Le temps', ages: 'Les âges', gear: 'L’équipement', expeditions: 'Les expéditions',
  },
  tuto: { done: 'fini', off: 'désactivé', skipped: (step: string) => `passé à ${step}` },
  expedition: (name: string) => `Expédition « ${name} »`,
  /** une clé de condition d'âge (`ageKey`) qui n'est pas une expédition (`exp:…`) */
  conds: {
    pop: 'Habitants', ore: 'Minerai', brick: 'Briques', gold: 'Or (archipel)', choice: 'Le grand choix', conflict: 'Le conflit des deux îles',
    rail: 'Chemin de fer : une ligne', railLinked: 'Chemin de fer : deux gares reliées',
    house: 'Huttes, maisons', farm: 'Ferme', well: 'Puits', workshop: 'Atelier', temple: 'Lieu de culte', gather: 'Lieu de rassemblement',
    mill: 'Moulin', quarry: 'Carrière', landmark: 'Monument', health: 'Lieu de soins', school: 'École', brickworks: 'Briqueterie',
    lab: 'Laboratoire', refinery: 'Raffinerie', oilwell: 'Puits de pétrole', airport: 'Aéroport', racetrack: 'Circuit automobile', powerplant: 'Centrale électrique',
  } as Record<string, string>,
  /** le nom court des missions (`MISSIONS`, src/sim/missions.ts) ; un test le compare aux titres du jeu */
  missions: {
    herd: 'Apprivoiser des bêtes', berries: 'La grande cueillette', flint: 'La chasse au silex', honey: 'Le miel sauvage', mammoth: 'Chasser le mammouth',
    seeds: 'Le blé des collines', horses: 'Les chevaux sauvages', fishing: 'Les grands bancs', springs: 'Les sources chaudes', pugilat: 'L’école du pugilat',
    kraken: 'Chasser le kraken', portal: 'Le portail de l’autre rive', megalodon: 'Chasser le mégalodon', obsidian: 'La pierre noire du volcan',
    mine: 'Le filon de la montagne', wolf: 'Le loup des bois', fair: 'Les jongleurs du carrefour', brewer: 'Le maître brasseur', dragon: 'Chasser le dragon',
    stag: 'La chasse au cerf blanc', caravel: 'La caravelle', spice: 'La route des épices', envoys: 'Les émissaires', truce: 'L’ambassade de la paix',
    gamesBid: 'La candidature des Jeux', allywar: 'Envoyer des éclaireurs', ascent: 'Monter au cratère', railway: 'Le tracé du chemin de fer',
    coal: 'Prospection de charbon', motorcar: 'La course automobile', flight: 'Le premier envol', oil: 'L’or noir', galleon: 'Le galion englouti',
    eruption: 'Le village sous le volcan', summit: 'Expédition au sommet', reef: 'Le récif', stars: 'La pluie d’étoiles', games: 'Organiser les JO',
    trawl: 'La pêche en haute mer', seafarm: 'Les îles flottantes', rocket: 'Premier vol de fusée', moon: 'Un homme sur la Lune', colony: 'Coloniser une autre planète',
  } as Record<string, string>,
  /** les sorts d'une mission : [au singulier, au pluriel] ; « en route » ne varie pas */
  tries: { sent: ['lancée', 'lancées'], ok: ['réussie', 'réussies'], fail: ['ratée', 'ratées'], lost: ['perdue', 'perdues'], away: ['en route', 'en route'], never: 'jamais lancée' },
  village: { pop: 'habitants', buildings: 'bâtiments', wood: 'bois', stone: 'pierre' },

  // ---- fiche d'un joueur ou d'un jour
  day: {
    title: (day: string, k: number, dur: string) => `Le ${day} : ${k} joueur(s), ${dur} de jeu`,
    player: 'Joueur', isle: 'Île', time: 'Temps ce jour-là', nobody: 'Personne ce jour-là.',
    keepLit: 'Ces joueurs restent vifs dans les graphiques, les autres pâlissent. ',
    clickName: 'Un clic sur un nom montre sa fiche. ',
  },
  game: {
    launchedOn: 'Lancée le', lastSignal: 'dernier signal', fps: (f: string, slow: string) => `${f} images par seconde (${slow} % sous 30)`, light: 'mode léger',
    soft: 'sans carte graphique', error: (k: string, m: string) => `${k} erreur${k === '1' ? '' : 's'} : ${m}`, guided: 'partie guidée',
    launchNew: 'nouvelle partie', launchContinue: 'sauvegarde reprise', launchUnknown: 'lancement inconnu',
    tutoAndConds: 'Tutoriel et conditions', tuto: 'Tutoriel :', conds: (met: number | null, total: number | null) => `<b>${met} / ${total}</b> conditions de l'âge suivant`, condsNone: 'Conditions : –',
    missing: 'Manque :', village: 'Village', expeditions: 'Expéditions', none: 'aucune',
  },
  focus: {
    nameLabel: 'Nom du joueur', rename: 'Renommer', renameHint: (nick: string) => `Vide : son surnom, ${nick}.`,
    playTime: 'Temps de jeu', playTimeValue: (dur: string, k: number) => `<b>${dur}</b> en ${k} partie(s)`, upTo: 'Jusqu\'à', cameOn: 'Venu le', lastVisit: 'Dernière visite',
    isle: 'Île', source: 'Source', country: 'Pays', lang: 'Langue', version: 'Version',
    byAge: 'Temps par âge', noAgeTime: 'Pas de temps compté hors bac à sable.',
    games: 'Ses parties', gamesOrder: 'de la plus récente à la plus ancienne', noGames: 'Aucune partie gardée.',
    keepLit: 'Ce joueur est mis en avant dans les graphiques, les autres pâlissent. ',
  },

  // ---- résumé
  kpi: {
    today: 'joueurs différents aujourd\'hui', week: 'sur les 7 derniers jours', total: 'joueurs en tout',
    games: 'parties lancées aujourd\'hui / en tout', median: 'temps médian par joueur', idle: 'sans une minute de jeu',
    note: 'Mesure anonyme, sans nom ni adresse IP enregistrée. « Sans une minute de jeu » : partis avant le premier signal de la minute, ou faux joueurs envoyés par un script. Une hausse soudaine trahit une rafale.',
  },

  // ---- audience
  audience: {
    perDay: 'Joueurs par jour, sur 30 jours',
    dayTitle: (day: string, k: number, dur: string, avg: string) => `${day} : ${k} joueur(s), ${dur}, moyenne sur 7 jours ${avg}`,
    legendDay: 'joueurs du jour', legendAvg: 'moyenne sur 7 jours', legendClick: 'Un clic sur un jour : ses joueurs.',
    whereFrom: 'D\'où jouent-ils ?',
    whereNote: 'itch.io : le jeu sur la page itch. Site : avec le site d\'où ils viennent s\'ils viennent d\'un autre (YouTube, Reddit…). Inconnue : pas revenus depuis la 0.0.8.',
    playTime: 'Temps de jeu', mean: 'Moyen', median: 'Médian', perPlayer: 'par joueur', perGame: 'par partie', inTotal: 'en tout',
    whichPeople: 'Quel peuple ?', whichPeopleNote: 'parties lancées depuis la 0.1.0, où l\'on choisit son peuple',
    noPeopleGames: 'Aucune partie depuis la 0.1.0.', peopleBoth: 'Un joueur qui a joué les deux peuples compte dans chacun.',
    whichCountry: 'Quel pays ?', whichCountryNote: 'donné par Cloudflare, sans adresse IP, depuis la 0.1.2',
    countryHead: { country: 'Pays', players: 'Joueurs', games: 'Parties', opened: 'Ont ouvert la page', time: 'Temps de jeu' },
    countryLead: (name: string, p: string, g: string, o: string, d: string) => `${name} : <b>${p}</b> joueur(s) · ${g} partie(s) · ${o} ont ouvert la page · ${d} de jeu`,
    otherCountries: (k: number) => `${k} autre(s) pays`, unknownCountry: 'Inconnu',
    countryNote: '« Ont ouvert la page » : joueurs différents, y compris ceux partis pendant le chargement. Inconnu : pas revenus depuis, ou pays que Cloudflare ne connaît pas.',
    smooth: 'Le jeu est-il fluide ?', smoothNote: 'images par seconde, en moyenne par partie, depuis la 0.1.6',
    smoothBands: ['moins de 20 : ça rame', '20 à 30 : jouable', '30 à 50 : correct', '50 et plus : fluide'],
    smoothHead: { fps: 'Images par seconde', players: 'Joueurs', games: 'Parties', mean: 'Temps moyen par partie', light: 'En mode léger' },
    smoothNone: 'Aucune partie mesurée pour le moment.',
    smoothEnd: 'En mode léger : le jeu ramait au départ et a allégé ses graphismes tout seul. Un joueur dont les parties diffèrent compte dans plusieurs lignes.',
    chipTitle: 'Sur quels ordinateurs ?', chipNote: 'depuis la 0.1.10',
    chipHead: { chip: 'Carte graphique' }, chips: ['aucune : le navigateur ne s’en sert pas', 'modeste : intégrée à un portable', 'solide'],
    chipEnd: 'Sans carte graphique, le jeu rame sur n’importe quel ordinateur. L’accueil dit alors au joueur quoi activer dans son navigateur.',
    errorTitle: 'Le jeu tombe-t-il en panne ?', errorHead: { error: 'Message', version: 'Version', last: 'Dernière fois' },
    errorNone: 'Aucune erreur reçue.', errorEnd: 'La dernière erreur de chaque partie.',
    stay: 'Combien de temps ils restent', stayNote: (idle: string) => `joueurs par temps de jeu total, hors les ${idle} sans une minute de jeu`,
    bands: ['moins de 5 min', '5 à 15 min', '15 à 30 min', '30 min à 1 h', '1 h et plus'],
    timeNote: 'Le temps compte pendant une partie (pas au menu), onglet visible, avec un geste du joueur (souris, clavier) dans les 2 dernières minutes.',
    sourceLine: (label: string, p: string, d: string) => `${label} · <b>${p}</b> joueur(s) · ${d} de jeu`,
    itchTitle: 'La page itch.io donne-t-elle envie ?', itchSub: 'vues de la page et nouveaux joueurs venus d\'itch.io, par jour',
    itchWeek: '7 derniers jours', itchAll: '30 derniers jours',
    itchRatio: (v: string, p: string, r: string) => `<b>${v}</b> vues · <b>${p}</b> nouveaux joueurs · <b>${r}</b> des vues deviennent un joueur`,
    itchDay: (day: string, v: string, p: string, r: string) => `${day} : ${v} vues, ${p} nouveau(x) joueur(s), ${r}`,
    itchViews: 'vues de la page', itchPlayers: 'nouveaux joueurs',
    itchNone: 'Pas encore de vues relevées : il manque la clé d\'API d\'itch.io (docs/mesure-audience.md).',
    itchNote: 'Jours UTC, comme le tableau de bord d\'itch.io. Les vues sont relevées chaque nuit, celles d\'aujourd\'hui demain (pointillés : pas relevées). Elles comptent aussi les visites de l\'auteur et de ses proches. Avant le 19 déc. : recopiées du tableau de bord. Le ratio ne compte que les jours relevés.',
    peopleLine: (label: string, g: string, p: string, d: string) => `${label} · <b>${g}</b> partie(s) · ${p} joueur(s) · ${d} de jeu`,
  },

  // ---- début de partie
  start: {
    title: 'Le début de partie',
    funnelTitle: 'L\'entonnoir',
    steps: ['Pages ouvertes', 'Parties lancées', 'Tutoriel fini', 'Antiquité', 'Médiéval'],
    fromPrev: 'de la marche d’avant',
    funnelNote: 'Joueur par joueur, parmi ceux dont la page ouverte est connue (depuis la 0.0.9), dans n\'importe laquelle de leurs parties. En gris : part des pages ouvertes. En rouge : perdus depuis la marche d\'avant.',
    funnelOff: (k: string) => `${k} joueur(s) avaient désactivé le tutoriel à l'accueil.`,
    source: 'Source :', all: 'Toutes', sourceNote: '(vaut pour le début de partie et ce qui manque)', srcNote: (label: string) => ` Source : ${label}.`,
    tutoTitle: 'Le tutoriel, étape par étape', step: 'Étape', stillThere: 'Encore là', skippedHere: 'L\'ont passé ici',
    stepTitle: (step: string, pct: string) => `Tutoriel ${step} : ${pct} des pages ouvertes`, skipTitle: (step: string) => `Passé à ${step}`,
    tutoNote: 'Encore là : joueurs qui ont atteint l\'étape (une étape compte aussi quand le tutoriel a été passé là). L\'ont passé ici : joueurs différents.',
    passOrFollow: 'Passer ou suivre le tutoriel',
    kinds: { skip: 'passé', follow: 'suivi', off: 'désactivé' }, nobodyYet: 'personne encore',
    passNote: (pct: string, off: string) => `${pct} l'ont passé (« Passer le tutoriel ») au moins une fois. « Suivi » : jamais passé, fini ou non. ${off} l'avaient désactivé.`,
    meanTime: (kind: string) => `Temps moyen, ${kind}`,
    passNote2: 'Joueurs dont une partie hors bac à sable a donné l\'état du tutoriel (depuis la 0.0.9). Le temps est leur temps de jeu total.',
    guidedNote: (g: string, p: string, d: string) => `Parties guidées (« Nouvelle partie guidée », à part du vrai village), hors de l'entonnoir, du tutoriel et de l'âge atteint : ${g} partie(s), ${p} joueur(s), ${d} de jeu.`,
  },

  // ---- progression
  progress: {
    keyNote: 'un carré ou un morceau de barre par joueur, toujours de sa couleur · survol : son nom · clic : sa fiche',
    highest: 'Âge le plus haut atteint',
    highestNote: 'Là où chacun s\'est arrêté en jouant, hors bac à sable (où l\'on choisit son âge de départ).',
    timeInAge: 'Temps passé dans chaque âge',
    timeNote: 'Chaque morceau est un joueur, à la taille de son temps. Un joueur compte dans chaque âge qu\'il a joué, hors bac à sable. Avant le 27 nov. 2026, le temps d\'une partie est partagé à parts égales entre les âges qu\'elle a traversés.',
    missingTitle: 'Ce qui manque pour l\'âge suivant',
    blockedTitle: (a: string, b: string, k: number) => `${a} → ${b} : ${k} joueur(s)`,
    barTitle: (pct: string) => `${pct} des joueurs de cet âge`, alone: (k: string) => `dont ${k} seule`,
    otherConds: (k: number) => `${k} autre(s) condition(s)`, nothingMissing: 'Rien ne leur manque : tous pouvaient passer.',
    noneYet: 'Aucune partie ne l’a encore dit (depuis la version 0.0.12).',
    legendAlone: 'la seule condition qui manquait', legendWith: 'manquait avec d\'autres',
    note: 'Joueur par joueur, d\'après sa dernière partie (hors bac à sable et partie guidée) : l\'âge où il en est, et les conditions du passage qui lui manquaient à son dernier signal. Un joueur parti tôt reste compté là où il s\'est arrêté. Depuis la version 0.0.12.',
  },

  // ---- liste des joueurs
  list: {
    title: 'Joueurs',
    pageNote: (page: number, pages: number) => `du dernier venu au plus ancien · page ${page} sur ${pages}`,
    head: { player: 'Joueur', source: 'Source', isle: 'Île', lastVisit: 'Dernière visite', time: 'Temps total', games: 'Parties', back: 'Revenu', maxAge: 'Âge max', people: 'Peuple', country: 'Pays', firstVisit: 'Première visite', lang: 'Langue', version: 'Version' },
    back: (days: string) => `<span class="chip hi">oui, ${days} jours</span>`, notBack: 'non',
    backNote: '« Revenu » : le joueur a lancé une partie un autre jour (heure de Paris), avec le nombre de jours en tout. Une partie qui passe minuit compte pour un seul jour.',
    prev: '← Page précédente', next: 'Page suivante →',
  },
};

export type BoText = typeof fr;

const id: BoText = {
  htmlLang: 'id',
  locale: 'id-ID',
  pct: '%',
  thousands: '.',
  dur: { s: 'dtk', min: 'mnt', h: 'jam' },

  loginTitle: 'Ceionia: back-office',
  loginIntro: 'Pengukuran audiens permainan. Masuk dengan akun GitHub yang berwenang untuk melihat angkanya.',
  loginButton: 'Masuk dengan GitHub',
  loginNotes: {
    lent: 'Terlalu banyak percobaan. Coba lagi dalam satu menit.',
    expire: 'Proses masuk sudah kedaluwarsa atau tidak dimulai dari halaman ini. Mulai lagi.',
    annule: 'Proses masuk dibatalkan di GitHub.',
    refuse: 'Akun GitHub ini tidak punya akses ke back-office.',
    github: 'GitHub tidak merespons seperti yang diharapkan. Coba lagi sebentar lagi.',
  },
  connected: 'Berhasil masuk.',
  connectedLink: 'Lihat angkanya',
  noDb: 'Basis data D1 belum terhubung: sinyal diabaikan. Lihat bagian pemasangan di docs/mesure-audience.md.',
  closed: 'Back-office ditutup: koneksi GitHub belum diatur (lihat docs/mesure-audience.md).',
  dbDown: 'Basis data tidak merespons (skema sudah diterapkan?). Lihat docs/mesure-audience.md.',
  dbDownName: 'Basis data tidak merespons (migrasi 0009 sudah diterapkan?). Lihat docs/mesure-audience.md.',
  unknownPage: 'Halaman tidak ditemukan.',

  reportTitle: 'Ceionia: audiens',
  topTitle: 'Ceionia: audiens',
  nav: { audience: 'Audiens', start: 'Awal permainan', progress: 'Kemajuan', players: 'Pemain' },
  readOnly: 'Hanya baca',
  gameVersion: 'Versi permainan yang online:',
  beta: '(beta)',
  todayParis: (day) => `hari ini ${day}, waktu Paris`,
  logout: 'Keluar',
  langLabel: 'Bahasa',

  unknownShort: '–',
  players: (k) => `${k} pemain`,
  games: (k) => `${k} permainan`,
  playTime: (d) => `${d} bermain`,
  sandbox: 'bebas',
  sandboxOnly: 'Hanya mode Bebas',
  nobodyYet: 'Belum ada siapa pun.',
  seeAll: 'Lihat semua',
  source: { itch: 'itch.io', site: 'Situs', siteFrom: (host) => `Situs, datang dari ${host}`, unknown: 'Tidak diketahui' },
  ages: ['Prasejarah', 'Zaman Kuno', 'Abad Pertengahan', 'Industri', 'Modern', 'Futuristik'],
  modes: { normal: 'normal', sandbox: 'bebas', hell: 'neraka', isle: 'pulau', easy: 'mudah' },
  people: { europe: 'Bangsa Ceionia (Eropa)', polynesiens: 'Bangsa Mahina (Polinesia)', short: { europe: 'Bangsa Ceionia', mahina: 'Bangsa Mahina', both: 'keduanya' } },
  countries: {
    ID: 'Indonesia', FR: 'Prancis', US: 'Amerika Serikat', GB: 'Inggris Raya', DE: 'Jerman', NL: 'Belanda', MY: 'Malaysia', SG: 'Singapura',
    AU: 'Australia', JP: 'Jepang', IN: 'India', BR: 'Brasil', CA: 'Kanada', ES: 'Spanyol', IT: 'Italia', PH: 'Filipina', TH: 'Thailand',
    VN: 'Vietnam', RU: 'Rusia', CN: 'Tiongkok', KR: 'Korea Selatan', BE: 'Belgia', CH: 'Swiss', PT: 'Portugal', TR: 'Turki', SA: 'Arab Saudi',
  },

  tutoNames: {
    welcome: 'Selamat datang', camera: 'Melihat sekitar', fire: 'Api unggun', habitat: 'Rumah dan sumur', food: 'Produksi',
    road: 'Jalan', time: 'Waktu', ages: 'Zaman', gear: 'Perlengkapan', expeditions: 'Ekspedisi',
  },
  tuto: { done: 'selesai', off: 'dinonaktifkan', skipped: (step) => `dilewati di ${step}` },
  expedition: (name) => `Ekspedisi « ${name} »`,
  conds: {
    pop: 'Penduduk', ore: 'Bijih', brick: 'Batu bata', gold: 'Emas (kepulauan)', choice: 'Pilihan besar', conflict: 'Konflik dua pulau',
    rail: 'Kereta api: satu jalur', railLinked: 'Kereta api: dua stasiun terhubung',
    house: 'Gubuk, rumah', farm: 'Ladang', well: 'Sumur', workshop: 'Bengkel', temple: 'Tempat ibadah', gather: 'Tempat berkumpul',
    mill: 'Penggilingan', quarry: 'Penggalian', landmark: 'Monumen', health: 'Tempat perawatan kesehatan', school: 'Sekolah', brickworks: 'Pabrik batu bata',
    lab: 'Laboratorium', refinery: 'Kilang', oilwell: 'Sumur minyak', airport: 'Bandara', racetrack: 'Lintasan balap', powerplant: 'Pembangkit listrik',
  },
  missions: {
    herd: 'Jinakkan Hewan', berries: 'Perburuan Beri Besar', flint: 'Perburuan Batu Api', honey: 'Madu Liar', mammoth: 'Berburu Mamut',
    seeds: 'Gandum Perbukitan', horses: 'Kuda Liar', fishing: 'Gerombolan Ikan Besar', springs: 'Mata Air Panas', pugilat: 'Sekolah Tinju',
    kraken: 'Berburu Kraken', portal: 'Portal di Pantai Seberang', megalodon: 'Berburu Megalodon', obsidian: 'Batu Hitam Gunung Berapi',
    mine: 'Urat Bijih Gunung', wolf: 'Serigala Hutan', fair: 'Para Pemain Sulap di Persimpangan', brewer: 'Ahli Pembuat Bir', dragon: 'Berburu Naga',
    stag: 'Perburuan Rusa Putih', caravel: 'Karavel', spice: 'Jalur Rempah', envoys: 'Para Utusan', truce: 'Kedutaan Perdamaian',
    gamesBid: 'Pencalonan tuan rumah Pesta Olahraga', allywar: 'Kirim Pengintai', ascent: 'Mendaki ke Kawah', railway: 'Survei Jalur Kereta',
    coal: 'Penjelajahan Batu Bara', motorcar: 'Balap Motor', flight: 'Penerbangan Pertama', oil: 'Emas Hitam', galleon: 'Galiung yang Tenggelam',
    eruption: 'Desa di Bawah Gunung Berapi', summit: 'Ekspedisi ke Puncak', reef: 'Terumbu Karang', stars: 'Hujan Meteor', games: 'Tuan Rumah Pesta Olahraga',
    trawl: 'Memancing di Laut Dalam', seafarm: 'Pulau-pulau Terapung', rocket: 'Penerbangan Roket Pertama', moon: 'Seorang Manusia di Bulan', colony: 'Jajah Planet Lain',
  },
  tries: { sent: ['dikirim', 'dikirim'], ok: ['berhasil', 'berhasil'], fail: ['gagal', 'gagal'], lost: ['hilang', 'hilang'], away: ['dalam perjalanan', 'dalam perjalanan'], never: 'belum pernah dikirim' },
  village: { pop: 'penduduk', buildings: 'bangunan', wood: 'kayu', stone: 'batu' },

  day: {
    title: (day, k, dur) => `Tanggal ${day}: ${k} pemain, ${dur} bermain`,
    player: 'Pemain', isle: 'Pulau', time: 'Waktu bermain hari itu', nobody: 'Tidak ada siapa pun hari itu.',
    keepLit: 'Pemain ini tetap terang di grafik, yang lain memudar. ',
    clickName: 'Klik sebuah nama untuk melihat profilnya. ',
  },
  game: {
    launchedOn: 'Dimulai pada', lastSignal: 'sinyal terakhir', fps: (f, slow) => `${f} gambar per detik (${slow}% di bawah 30)`, light: 'mode ringan',
    soft: 'tanpa kartu grafis', error: (k, m) => `${k} galat: ${m}`, guided: 'permainan terpandu',
    launchNew: 'permainan baru', launchContinue: 'melanjutkan simpanan', launchUnknown: 'cara mulai tidak diketahui',
    tutoAndConds: 'Tutorial dan syarat', tuto: 'Tutorial:', conds: (met, total) => `<b>${met} / ${total}</b> syarat untuk zaman berikutnya`, condsNone: 'Syarat: –',
    missing: 'Kurang:', village: 'Desa', expeditions: 'Ekspedisi', none: 'tidak ada',
  },
  focus: {
    nameLabel: 'Nama pemain', rename: 'Ganti nama', renameHint: (nick) => `Kosong: nama panggilannya, ${nick}.`,
    playTime: 'Waktu bermain', playTimeValue: (dur, k) => `<b>${dur}</b> dalam ${k} permainan`, upTo: 'Sampai', cameOn: 'Datang pada', lastVisit: 'Kunjungan terakhir',
    isle: 'Pulau', source: 'Sumber', country: 'Negara', lang: 'Bahasa', version: 'Versi',
    byAge: 'Waktu per zaman', noAgeTime: 'Tidak ada waktu yang dihitung di luar mode Bebas.',
    games: 'Permainannya', gamesOrder: 'dari yang terbaru sampai yang terlama', noGames: 'Tidak ada permainan yang disimpan.',
    keepLit: 'Pemain ini disorot di grafik, yang lain memudar. ',
  },

  kpi: {
    today: 'pemain berbeda hari ini', week: 'dalam 7 hari terakhir', total: 'pemain seluruhnya',
    games: 'permainan dimulai hari ini / seluruhnya', median: 'waktu tengah per pemain', idle: 'belum bermain semenit pun',
    note: 'Pengukuran anonim, tanpa nama dan tanpa alamat IP yang dicatat. « Belum bermain semenit pun »: pergi sebelum sinyal pertama menit itu, atau pemain palsu kiriman skrip. Lonjakan mendadak menandakan serbuan.',
  },

  audience: {
    perDay: 'Pemain per hari, selama 30 hari',
    dayTitle: (day, k, dur, avg) => `${day}: ${k} pemain, ${dur}, rata-rata 7 hari ${avg}`,
    legendDay: 'pemain hari itu', legendAvg: 'rata-rata 7 hari', legendClick: 'Klik sebuah hari: pemainnya.',
    whereFrom: 'Dari mana mereka bermain?',
    whereNote: 'itch.io: permainan di halaman itch. Situs: bersama situs asal mereka jika datang dari situs lain (YouTube, Reddit…). Tidak diketahui: belum kembali sejak versi 0.0.8.',
    playTime: 'Waktu bermain', mean: 'Rata-rata', median: 'Tengah', perPlayer: 'per pemain', perGame: 'per permainan', inTotal: 'seluruhnya',
    whichPeople: 'Bangsa mana?', whichPeopleNote: 'permainan yang dimulai sejak versi 0.1.0, saat pemain memilih bangsanya',
    noPeopleGames: 'Belum ada permainan sejak versi 0.1.0.', peopleBoth: 'Pemain yang memainkan kedua bangsa dihitung di masing-masing.',
    whichCountry: 'Negara mana?', whichCountryNote: 'diberikan oleh Cloudflare, tanpa alamat IP, sejak versi 0.1.2',
    countryHead: { country: 'Negara', players: 'Pemain', games: 'Permainan', opened: 'Membuka halaman', time: 'Waktu bermain' },
    countryLead: (name, p, g, o, d) => `${name}: <b>${p}</b> pemain · ${g} permainan · ${o} membuka halaman · ${d} bermain`,
    otherCountries: (k) => `${k} negara lain`, unknownCountry: 'Tidak diketahui',
    countryNote: '« Membuka halaman »: pemain berbeda, termasuk yang pergi saat halaman masih dimuat. Tidak diketahui: belum kembali sejak itu, atau negara yang tidak dikenal Cloudflare.',
    smooth: 'Apakah permainan lancar?', smoothNote: 'gambar per detik, rata-rata per permainan, sejak versi 0.1.6',
    smoothBands: ['di bawah 20: tersendat', '20–30: bisa dimainkan', '30–50: cukup baik', '50 ke atas: lancar'],
    smoothHead: { fps: 'Gambar per detik', players: 'Pemain', games: 'Permainan', mean: 'Waktu rata-rata per permainan', light: 'Dalam mode ringan' },
    smoothNone: 'Belum ada permainan yang diukur.',
    smoothEnd: 'Dalam mode ringan: permainan tersendat di awal, lalu meringankan tampilannya sendiri. Pemain yang permainannya berbeda-beda dihitung di beberapa baris.',
    chipTitle: 'Di komputer seperti apa?', chipNote: 'sejak versi 0.1.10',
    chipHead: { chip: 'Kartu grafis' }, chips: ['tidak ada: tidak dipakai peramban', 'sederhana: bawaan laptop', 'kuat'],
    chipEnd: 'Tanpa kartu grafis, permainan tersendat di komputer apa pun. Halaman awal lalu memberi tahu pemain apa yang harus diaktifkan di perambannya.',
    errorTitle: 'Apakah permainan mengalami galat?', errorHead: { error: 'Pesan', version: 'Versi', last: 'Terakhir kali' },
    errorNone: 'Belum ada galat yang diterima.', errorEnd: 'Galat terakhir dari setiap permainan.',
    stay: 'Berapa lama mereka bertahan', stayNote: (idle) => `pemain menurut total waktu bermain, tidak termasuk ${idle} yang belum bermain semenit pun`,
    bands: ['kurang dari 5 mnt', '5–15 mnt', '15–30 mnt', '30 mnt–1 jam', '1 jam lebih'],
    timeNote: 'Waktu dihitung selama permainan berlangsung (bukan di menu), saat tab terlihat, dan pemain bergerak (mouse, papan ketik) dalam 2 menit terakhir.',
    sourceLine: (label, p, d) => `${label} · <b>${p}</b> pemain · ${d} bermain`,
    itchTitle: 'Apakah halaman itch.io menarik?', itchSub: 'kunjungan halaman dan pemain baru dari itch.io, per hari',
    itchWeek: '7 hari terakhir', itchAll: '30 hari terakhir',
    itchRatio: (v, p, r) => `<b>${v}</b> kunjungan · <b>${p}</b> pemain baru · <b>${r}</b> kunjungan menjadi pemain`,
    itchDay: (day, v, p, r) => `${day}: ${v} kunjungan, ${p} pemain baru, ${r}`,
    itchViews: 'kunjungan halaman', itchPlayers: 'pemain baru',
    itchNone: 'Belum ada kunjungan yang dicatat: kunci API itch.io belum dipasang.',
    itchNote: 'Hari UTC, seperti dasbor itch.io. Kunjungan dicatat setiap malam, kunjungan hari ini besok (garis putus-putus: belum dicatat). Termasuk kunjungan pembuat game dan orang terdekatnya. Sebelum 19 Des.: disalin dari dasbor. Rasio hanya menghitung hari yang dicatat.',
    peopleLine: (label, g, p, d) => `${label} · <b>${g}</b> permainan · ${p} pemain · ${d} bermain`,
  },

  start: {
    title: 'Awal permainan',
    funnelTitle: 'Corong',
    steps: ['Halaman dibuka', 'Permainan dimulai', 'Tutorial selesai', 'Zaman Kuno', 'Abad Pertengahan'],
    fromPrev: 'dari tahap sebelumnya',
    funnelNote: 'Pemain demi pemain, dari mereka yang halamannya diketahui terbuka (sejak versi 0.0.9), di permainan mana pun. Abu-abu: bagian dari halaman yang dibuka. Merah: yang hilang sejak tahap sebelumnya.',
    funnelOff: (k) => `${k} pemain menonaktifkan tutorial di layar awal.`,
    source: 'Sumber:', all: 'Semua', sourceNote: '(berlaku untuk awal permainan dan bagian yang kurang)', srcNote: (label) => ` Sumber: ${label}.`,
    tutoTitle: 'Tutorial, langkah demi langkah', step: 'Langkah', stillThere: 'Masih ada', skippedHere: 'Lewati di sini',
    stepTitle: (step, pct) => `Tutorial ${step}: ${pct} dari halaman yang dibuka`, skipTitle: (step) => `Dilewati di ${step}`,
    tutoNote: 'Masih ada: pemain yang mencapai langkah itu (langkah juga dihitung jika tutorial dilewati di sana). Melewatinya di sini: pemain berbeda.',
    passOrFollow: 'Melewati atau mengikuti tutorial',
    kinds: { skip: 'dilewati', follow: 'diikuti', off: 'dinonaktifkan' }, nobodyYet: 'belum ada siapa pun',
    passNote: (pct, off) => `${pct} pernah melewatinya (« Lewati tutorial ») setidaknya sekali. « Diikuti »: tidak pernah dilewati, selesai atau tidak. ${off} menonaktifkannya.`,
    meanTime: (kind) => `Waktu rata-rata, ${kind}`,
    passNote2: 'Pemain yang salah satu permainannya di luar mode Bebas melaporkan status tutorial (sejak versi 0.0.9). Waktunya adalah total waktu bermain mereka.',
    guidedNote: (g, p, d) => `Permainan terpandu (« Permainan baru terpandu », terpisah dari desa sungguhan), di luar corong, tutorial, dan zaman yang dicapai: ${g} permainan, ${p} pemain, ${d} bermain.`,
  },

  progress: {
    keyNote: 'satu kotak atau satu potongan batang per pemain, selalu dengan warnanya · arahkan kursor: namanya · klik: profilnya',
    highest: 'Zaman tertinggi yang dicapai',
    highestNote: 'Tempat setiap pemain berhenti saat bermain, di luar mode Bebas (tempat memilih zaman awal).',
    timeInAge: 'Waktu yang dihabiskan di tiap zaman',
    timeNote: 'Setiap potongan adalah satu pemain, sebesar waktunya. Seorang pemain dihitung di setiap zaman yang ia mainkan, di luar mode Bebas. Sebelum 27 Nov 2026, waktu satu permainan dibagi rata ke zaman-zaman yang dilaluinya.',
    missingTitle: 'Yang kurang untuk zaman berikutnya',
    blockedTitle: (a, b, k) => `${a} → ${b}: ${k} pemain`,
    barTitle: (pct) => `${pct} dari pemain di zaman ini`, alone: (k) => `termasuk ${k} yang hanya kurang ini`,
    otherConds: (k) => `${k} syarat lain`, nothingMissing: 'Tidak ada yang kurang: semuanya bisa naik zaman.',
    noneYet: 'Belum ada permainan yang melaporkannya (sejak versi 0.0.12).',
    legendAlone: 'satu-satunya syarat yang kurang', legendWith: 'kurang bersama yang lain',
    note: 'Pemain demi pemain, menurut permainan terakhirnya (di luar mode Bebas dan permainan terpandu): zaman tempat ia berada, dan syarat naik zaman yang masih kurang pada sinyal terakhirnya. Pemain yang pergi cepat tetap dihitung di tempat ia berhenti. Sejak versi 0.0.12.',
  },

  list: {
    title: 'Pemain',
    pageNote: (page, pages) => `dari yang terbaru sampai yang terlama · halaman ${page} dari ${pages}`,
    head: { player: 'Pemain', source: 'Sumber', isle: 'Pulau', lastVisit: 'Kunjungan terakhir', time: 'Total waktu', games: 'Permainan', back: 'Kembali', maxAge: 'Zaman tertinggi', people: 'Bangsa', country: 'Negara', firstVisit: 'Kunjungan pertama', lang: 'Bahasa', version: 'Versi' },
    back: (days) => `<span class="chip hi">ya, ${days} hari</span>`, notBack: 'tidak',
    backNote: '“Kembali”: pemain memulai permainan pada hari lain (waktu Paris), beserta jumlah harinya. Permainan yang melewati tengah malam dihitung satu hari.',
    prev: '← Halaman sebelumnya', next: 'Halaman berikutnya →',
  },
};

export const TEXTS: Record<Lang, BoText> = { fr, id };
