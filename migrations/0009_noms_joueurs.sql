-- Les noms donnés aux joueurs depuis le back-office (docs/mesure-audience.md) : à la place du surnom tiré de l'identifiant
-- (« Loutre agile »). Un nom par joueur, choisi par l'auteur, jamais envoyé par le jeu. La purge efface ceux des joueurs effacés
CREATE TABLE IF NOT EXISTS player_names (
  player TEXT PRIMARY KEY,
  name TEXT NOT NULL
);
