-- Le début de partie (docs/mesure-audience.md) : les pages ouvertes, même sans partie lancée, l'état du tutoriel et les
-- conditions de l'âge suivant. Rien de neuf sur la personne : le même identifiant tiré au hasard.

-- Une visite : la page ouverte (avant le chargement), par joueur. Compte ceux qui ouvrent la page sans lancer de partie.
-- Vide pour les builds d'avant la version 0.0.9
CREATE TABLE IF NOT EXISTS visits (
  player TEXT PRIMARY KEY,
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  -- le nombre de pages ouvertes (un retour à l'accueil recharge la page : il compte aussi)
  visits INTEGER NOT NULL DEFAULT 1,
  lang TEXT NOT NULL,
  version TEXT NOT NULL,
  -- comme `players.source` : « itch », « site », « site:<hôte> » ; la première connue
  source TEXT
);
CREATE INDEX IF NOT EXISTS visits_first ON visits (first_at);
CREATE INDEX IF NOT EXISTS visits_last ON visits (last_at);

-- Sur la partie : le dernier état du tutoriel reçu (étape, « done », « skip:<étape> », « off »), le rang le plus loin atteint
-- (0 pour la première étape, 10 : fini), et les conditions de l'âge suivant remplies et leur nombre, au dernier signal
ALTER TABLE sessions ADD COLUMN tuto TEXT;
ALTER TABLE sessions ADD COLUMN tuto_rank INTEGER;
ALTER TABLE sessions ADD COLUMN cond_met INTEGER;
ALTER TABLE sessions ADD COLUMN cond_total INTEGER;
