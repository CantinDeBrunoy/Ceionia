-- Le village et les expéditions de la partie, au dernier signal reçu (docs/mesure-audience.md, demande du 10 déc. 2026) : de
-- quoi voir si un joueur arrêté à une condition bâtit encore à son rythme ou s'il piétine. Habitants, bâtiments (hors
-- décorations), bois et pierre en réserve : NULL avant la version 0.0.16. Un signal sans eux garde les derniers
ALTER TABLE sessions ADD COLUMN pop INTEGER;
ALTER TABLE sessions ADD COLUMN buildings INTEGER;
ALTER TABLE sessions ADD COLUMN wood INTEGER;
ALTER TABLE sessions ADD COLUMN stone INTEGER;
-- Les habitants et les bâtiments au premier signal qui les portait (le lancement) : comparés aux derniers, ils disent si le
-- village a grandi pendant la partie
ALTER TABLE sessions ADD COLUMN pop_start INTEGER;
ALTER TABLE sessions ADD COLUMN buildings_start INTEGER;
-- Les expéditions par mission : un objet JSON { "mammoth": [lancées, réussies, ratées, perdues], … }, comptées dans la
-- sauvegarde du village. Chaque signal porte les missions de l'âge du village d'abord : il remplace leurs comptes, et garde
-- ceux des autres (`json_patch`). NULL avant la version 0.0.16 ou tant qu'aucune expédition n'est partie
ALTER TABLE sessions ADD COLUMN expeditions TEXT;
