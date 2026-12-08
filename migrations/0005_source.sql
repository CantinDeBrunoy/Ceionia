-- La source du joueur (docs/mesure-audience.md) : « itch » (le jeu servi par itch.io), « site », ou « site:<hôte> » quand il
-- arrive sur le site depuis un autre (par exemple « site:youtube.com »). Sur le joueur, la première connue ; sur la partie, la
-- sienne. Vide (NULL) pour les signaux d'avant la version 0.0.8 ou sans en-tête Origin
ALTER TABLE players ADD COLUMN source TEXT;
ALTER TABLE sessions ADD COLUMN source TEXT;
