-- La sorte de puce graphique (docs/mesure-audience.md, audit du 22 déc. 2026 : sept joueurs d'itch.io sur dix sous 20 images par
-- seconde) : soft (le navigateur dessine sans carte graphique), weak (puce modeste), strong. Jamais le nom de la carte.
-- NULL : partie d'avant
ALTER TABLE sessions ADD COLUMN chip TEXT;
-- Les erreurs du jeu pendant la partie : combien de différentes, et le message de la dernière. NULL : aucune
ALTER TABLE sessions ADD COLUMN errors INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN error TEXT;
