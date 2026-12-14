-- Le pays du joueur (docs/mesure-audience.md), donné par Cloudflare (`request.cf.country`, deux lettres, ISO 3166-1),
-- jamais l'adresse IP. Sur le joueur, la partie et la visite : le premier reçu gagne. NULL : inconnu, et tout ce qui
-- précède cette migration
ALTER TABLE players ADD COLUMN country TEXT;
ALTER TABLE sessions ADD COLUMN country TEXT;
ALTER TABLE visits ADD COLUMN country TEXT;
