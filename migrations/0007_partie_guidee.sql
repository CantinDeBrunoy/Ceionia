-- La partie guidée (« Nouvelle partie guidée », à part du vrai village, docs/tutoriel.md) : 1 si les signaux de la partie
-- portent `g: 1`. Le back-office la sort de l'entonnoir du début de partie et des chiffres du tutoriel, et la compte à part.
-- 0 pour les parties d'avant (aucune partie guidée n'était marquée)
ALTER TABLE sessions ADD COLUMN guided INTEGER NOT NULL DEFAULT 0;
