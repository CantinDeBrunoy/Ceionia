-- Le nom de l'île, choisi par le joueur avec son blason (docs/mesure-audience.md) : le dernier reçu, sur le joueur et sur
-- chaque partie. Vide (NULL) pour les signaux d'avant la version 0.0.3
ALTER TABLE players ADD COLUMN isle TEXT;
ALTER TABLE sessions ADD COLUMN isle TEXT;
