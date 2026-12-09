-- Les conditions de l'âge suivant qui manquent encore (docs/mesure-audience.md), au dernier signal de la partie : un tableau
-- JSON de clés stables (« house », « exp:mammoth », « pop »…, voir `ageKey` dans src/sim/sim.ts), `[]` quand tout est
-- rempli. Le back-office montre celle qui bloque le plus de joueurs. NULL pour les parties d'avant la version 0.0.12 (qui ne
-- l'envoyaient pas), au dernier âge et au bac à sable
ALTER TABLE sessions ADD COLUMN cond_missing TEXT;
