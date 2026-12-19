-- Les vues de la page itch.io du jeu (docs/mesure-audience.md, demande du 19 déc. 2026 : le ratio joueurs / vues). itch.io ne
-- donne que le total (`views_count` de son API, clé dans le secret Wrangler ITCH_API_KEY) : le Worker le relève chaque nuit à
-- 0 h 05 UTC, et la différence avec le relevé de la nuit d'avant donne les vues du jour UTC qui vient de finir (les jours du
-- tableau de bord d'itch.io). `views` NULL : pas de relevé la nuit d'avant. `total` NULL : jour recopié à la main
CREATE TABLE itch_views (day TEXT PRIMARY KEY, views INTEGER, total INTEGER);
-- Les jours d'avant, recopiés du graphique « Views » du tableau de bord d'itch.io le 19 déc. 2026
INSERT INTO itch_views (day, views) VALUES ('2026-12-08', 30), ('2026-12-09', 31), ('2026-12-10', 12), ('2026-12-11', 18),
  ('2026-12-12', 14), ('2026-12-13', 20), ('2026-12-14', 5), ('2026-12-15', 10), ('2026-12-16', 7), ('2026-12-17', 13),
  ('2026-12-18', 9);
