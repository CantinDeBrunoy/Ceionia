-- La fluidité de la partie (docs/mesure-audience.md, demande du 17 déc. 2026 : le jeu ne tenait pas sur le portable d'un
-- joueur) : images par seconde en moyenne, et part (0 à 100) des images affichées à moins de 30 par seconde, moyennes des
-- `fps_n` signaux qui les portaient. NULL : partie d'avant, ou trop courte pour en juger
ALTER TABLE sessions ADD COLUMN fps REAL;
ALTER TABLE sessions ADD COLUMN fps_slow REAL;
ALTER TABLE sessions ADD COLUMN fps_n INTEGER NOT NULL DEFAULT 0;
-- Le réglage des graphismes au dernier signal : high, medium, low (choisis à la main), auto, light (« Auto » passé en mode léger)
ALTER TABLE sessions ADD COLUMN gfx TEXT;
