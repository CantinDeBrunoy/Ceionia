-- Le peuple joué (docs/civ-polynesiens.md, src/civ.ts) : « polynesiens » pour une partie des Mahina, si l'un de ses signaux
-- porte `v`. NULL : l'Europe, et toutes les parties d'avant la 0.0.17. La fiche d'un joueur le montre à côté de la partie
ALTER TABLE sessions ADD COLUMN civ TEXT;
