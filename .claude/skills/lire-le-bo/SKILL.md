---
name: lire-le-bo
description: Lire et analyser la mesure d'audience de Ceionia (la base D1 derrière /bo) : qui joue, d'où, combien de temps, jusqu'où, où ils s'arrêtent. À utiliser quand l'auteur dit « analyse le bo », demande des chiffres de joueurs, ou après une mise en ligne pour vérifier une migration.
---

# Lire le back-office

`/bo` (https://ceionia.cantin-roquier.workers.dev/bo) demande la connexion GitHub de l'auteur. On lit donc la base directement, en lecture seule.

## 1. Avant
Lire `docs/mesure-audience.md` : les champs des signaux et le sens de chaque colonne. Le schéma fait foi dans `migrations/`.

## 2. Interroger
```bash
bash .claude/skills/lire-le-bo/requete.sh "SELECT COUNT(*) joueurs FROM players; SELECT source, COUNT(*) n FROM players GROUP BY source"
```
Plusieurs requêtes séparées par `;`, **sur une seule ligne** (sous Windows, wrangler perd une commande sur plusieurs lignes et répond « Missing required option --command »). Jamais d'`INSERT`, `UPDATE` ou `DELETE` : la base est celle des vrais joueurs.

## 3. Les tables
| Table | Une ligne par | À savoir |
|---|---|---|
| `players` | joueur (UUID tiré au hasard) | `seconds` de jeu, `max_age` (-1 : bac à sable seulement), `source` (`itch`, `site`, `site:<hôte>`, vide avant la 0.0.8), `lang`, `isle` |
| `sessions` | partie lancée (neuve ou reprise) | `mode`, `difficulty`, `launch` (`new` / `continue`), `start_age`, `max_age`, `tuto` (étape, `done`, `skip:<étape>`, `off`), `tuto_rank`, `cond_met` / `cond_total`, `cond_missing` (clés JSON de ce qui manque), `guided` (1 : prologue rejoué à part), depuis 0.0.16 `pop` / `buildings` / `wood` / `stone` (village au dernier signal), `pop_start` / `buildings_start` (au lancement), `expeditions` (JSON `{ id: [lancées, réussies, ratées, perdues] }`) |
| `visits` | joueur qui a ouvert la page (depuis la 0.0.9) | compte aussi ceux qui partent pendant le chargement |
| `days` | joueur et jour (heure de Paris) | temps de jeu du jour |
| `player_ages` | joueur et âge | temps passé dans chaque âge |

Les instants sont en secondes Unix (`date(x,'unixepoch')`), les âges de 0 (Préhistoire) à 5 (Futuriste).

## 4. Lire juste
- **Séparer les sources.** Les joueurs sans source sont surtout l'auteur et ses testeurs (avant la 0.0.8, en français, versions de travail `2026-11-…`). Les vrais joueurs extérieurs : `source = 'itch'` ou `site:<hôte>`. Ne pas conclure sur un mélange.
- **Ne pas deviner qui est un proche.** Une longue partie peut venir d'un inconnu (« Biche libre », 4 h 57, le 7 déc. 2026). Demander à l'auteur avant d'écarter quelqu'un.
- **Le bac à sable à part** (`mode = 'sandbox'`), les parties guidées à part (`guided = 1`).
- **Comparer par version** (`sessions.version`) quand un changement du début de partie vient d'être mis en ligne. Les versions sont du texte : `'0.0.10' < '0.0.9'`, et les builds de travail s'appellent `2026-11-…`. Filtrer par liste (`version IN ('0.0.9', '0.0.10')`), jamais par `>=`.
- Peu de joueurs, ce sont des tendances : dire les nombres (« 4 sur 6 »), pas seulement des pourcentages. Mais ne pas minimiser : pour un jeu jeune, 24 joueurs venus d'eux-mêmes, c'est bien.

## 5. Les questions utiles
- Combien partent tôt : joueurs par tranche de temps (`< 5 min`, `5-15`, `15-30`, `30-60`, `60+`), par source.
- Jusqu'où ils vont : `max_age` des joueurs, et le temps par âge (`player_ages`).
- Où ils s'arrêtent : la dernière partie de chaque joueur (`tuto`, `cond_met / cond_total`, `max_age`).
- L'entonnoir : `visits` → parties lancées hors bac à sable → étapes du tutoriel (`tuto_rank`) → `done` → Antiquité → Médiéval.
- Le tutoriel passé : part des `skip:%`, à quelle étape, et le temps de jeu de ceux qui le passent comparé aux autres.
- Le détail d'un joueur : ses parties dans l'ordre (`WHERE player = '…' ORDER BY started_at`), par exemple pour repérer un joueur qui relance plusieurs parties sans avancer.

## 6. Rendre compte
Un tableau court, puis trois à cinq constats, chacun avec ses nombres, puis ce qu'ils suggèrent pour le jeu. Dire ce que les chiffres ne permettent pas de savoir.
