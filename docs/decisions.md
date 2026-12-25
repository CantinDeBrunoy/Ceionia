# Décisions et idées écartées

À lire avant de proposer quelque chose de nouveau : ce que l'auteur a déjà tranché, et pourquoi.

## Ce qui va ici
- Une **idée écartée** par l'auteur, ou une **piste abandonnée** par une session, avec la raison.
- Une **décision qui ne tient pas à un seul système** (public, outils, plateformes).

Une décision sur un seul système reste dans son fichier `docs/`, avec la mention « décision de l'auteur » et la date. Une envie sans décision va dans `.claude/backlog.md`. Une façon de travailler va dans `CLAUDE.md`.

## Comment l'écrire
Les plus récentes en haut, trois lignes au plus. « Raison inconnue » vaut mieux qu'une raison devinée. Si l'auteur change d'avis, corriger l'entrée au lieu d'en ajouter une.

```markdown
### <date> : <décision>
Raison : <pourquoi>.
Écarté : <l'autre choix>. À rouvrir si : <condition, ou « à la demande de l'auteur »>.
```

## Journal

### 24 déc. 2026 : une petite scène sur une maison sur dix, au hasard
Raison : une maison est posée par centaines. Avec une scène sur chacune, on revoyait toujours les mêmes (le chat aux saucisses, le toit rapiécé). Vaut pour les maisons de tous les âges et de tous les peuples (`house`, `garrisonHouse`), pas pour les autres bâtiments.
Écarté : une scène drôle sur chaque maison (première version de `timberhouse.ts`). Les neuf autres sont simples et belles : fleurs, banc, bois, volets.

### 24 déc. 2026 : le détail du chantier « maquette » devient la norme
Raison : « ce niveau de détails qu'on arrive à atteindre devra être la nouvelle norme pour les prochains bâtiments ». Elle vaut pour tout bâtiment neuf ou refait, Mahina compris, et s'écrit à un seul endroit : la skill `batiment-maquette`.
Écarté le même jour : tout remplir. La miellerie moderne était « trop chargée », et le toit de l'hôtel-Dieu tout en gros losanges « pas très beau ». Une idée forte, un grand pan calme.

### 24 déc. 2026 : les bâtiments suivent les rues (pose libre)
Raison : « tout est un peu cubique » (l'auteur). Les cases restent dessous, pour la simulation et les anciennes parties.
Écarté : des cases plus fines (tout le jeu à recalculer), et tourner seulement le modèle dans ses cases (l'option 1, moins libre). À rouvrir si : à la demande de l'auteur.

### 13 déc. 2026 : cinq choix de jeu des Mahina et des pirates
La raie géante se **nage**, elle ne se chasse pas (animal respecté). Le mégalodon, lui, se chasse. La Cloche du repaire n'arrive qu'après la prise du repaire. Pas d'ambassade sur la route pirate (il n'y a pas de paix possible). « Hallebardiers » reste le nom de la troupe européenne à l'Industriel, sauf avis contraire.

### 16 déc. 2026 : le protocole général « Orchestration manager et sous-agents » n'est pas repris tel quel
Raison : les skills `manager` et `passer-la-main` en couvrent l'essentiel. Quatre idées en viennent : relecteur indépendant pour les changements risqués, rapport au format fixe, ce journal, état tenu au fil de l'eau.
Écarté : le dossier `.manager/` (il doublerait « Reprise » et le backlog), un relecteur pour chaque changement (trop de jetons et de processeur), un manager qui ne fait rien lui-même.

### 9 déc. 2026 : le début de partie d'abord, les autres plateformes ensuite
Raison : 16 joueurs d'itch.io sur 33 partaient avant 5 minutes. Envoyer du monde plus tôt, c'est perdre ces joueurs.
Écarté : Poki, dont le public est surtout sur téléphone. À rouvrir si : le début de partie allégé est mesuré et tient les joueurs (ordre prévu : Newgrounds et Reddit, puis CrazyGames, Steam plus tard).

### 9 déc. 2026 : les modèles restent dessinés par le code
Raison : des mois de travail pour le même style à faces plates, et les données du jeu (lumières, blason, neige, animations) sont dans les sommets.
Écarté : une refonte générale sous Blender. Un `.glb` reste possible pour quelques pièces choisies.

### 19 nov. 2026 : le public est sur ordinateur
Raison : le jeu se joue dans un navigateur d'ordinateur, souvent sur un petit écran de portable.
Écarté : un mode tactile et des testeurs sur téléphone. À rouvrir si : à la demande de l'auteur.
