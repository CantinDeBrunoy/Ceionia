---
name: manager
description: Le travail de la session manager de Ceionia, d'un bout à l'autre d'une tâche confiée à une petite main : la lancer avec un bon brief, la suivre, recevoir son résultat (relire, vérifier, essayer en jeu), fusionner, ranger, puis renvoyer vers mise-en-ligne ou passer-la-main. À utiliser par la session manager, dès qu'elle confie une tâche, quand une petite main dit avoir fini, ou quand l'auteur demande où en sont les sessions.
---

# Manager

Le manager ne code pas les gros chantiers : il les confie, vérifie et fusionne. Il fait lui-même les petites tâches (quelques commandes, une modification). Les règles viennent de `CLAUDE.md` › « Ce que l'auteur attend ». Cette skill dit comment les tenir.

## 1. Lancer une petite main

**Avant** : compter les sessions en cours (`mcp__ccd_session_mgmt__list_sessions` avec `{"linked": true}`). Une seule petite main à la fois par défaut, trois au plus quand l'auteur l'a permis. Au premier « j'ai besoin de mon cpu », revenir à une seule.

**La copie de travail** part de `dev` : passer `source_branch: "dev"` à `start_session`. Sans ce réglage, l'application la coupe de `master`, la branche par défaut du dépôt, qui n'a que ce qui est en ligne (arrivé le 10 déc. 2026, avec 757 commits de retard). Quand la proposition passe par une carte (« offer »), on ne peut pas le régler : écrire alors dans le brief de commencer par `git reset --hard dev`, tant que rien n'est commité.

**Le modèle** (`model` de `start_session`) : le manager le choisit lui-même, le moins cher qui suffit, sans demander à l'auteur. Sonnet pour la routine (textes, traductions, renommages, petits correctifs, relectures), le plus fort pour les modèles 3D, les mécaniques et la conception. Une ligne dans l'annonce de la session le dit (« sur Sonnet, c'est de la routine »). Une session de routine qui bute sur un problème difficile : la renouveler sur le modèle fort.

**Le brief** (`mcp__ccd_session__start_session`, dans sa propre copie de travail) contient :
- le but, en une ou deux phrases, et ce qui est déjà décidé avec l'auteur ;
- les fichiers ou le système concerné, et le fichier `docs/` à lire d'abord ;
- **la skill à suivre** : `nouveau-batiment` pour un bâtiment ou un modèle, `essai-en-jeu` pour tout essai dans le navigateur ;
- le critère de fin : ce qui doit marcher, vu comment (tests, captures aux trois tailles d'écran, images par seconde) ;
- les règles qui piègent souvent : commits au nom de l'auteur sans `Co-Authored-By`, ne pas pousser, ne pas fusionner, son coupé, textes sans « ; », traduction anglaise, sauvegardes anciennes toujours lisibles, doc mise à jour dans le même commit ;
- la jonction `node_modules` à créer dans la copie : `New-Item -ItemType Junction -Path node_modules -Target <dossier du projet>\node_modules` ;
- un port de serveur à elle (pas 5173, pas celui d'une autre session) ;
- « Si un choix revient à l'auteur, parle-lui directement. » ;
- les idées déjà écartées qui touchent la tâche (`docs/decisions.md`), pour ne pas les refaire ;
- le format du rapport de fin, à recopier tel quel dans le brief :
  ```markdown
  Statut : fini | partiel | bloqué
  Branche et commits : <branche>, <commit court> <message>
  Fait : <liste>
  Vérifié : <commande ou essai en jeu> → <résultat>
  Pas vérifié, incertitudes : <liste, ou « aucune »>
  Pistes abandonnées : <piste> : <raison> (ou « aucune »)
  Choix de l'auteur pendant la session : <liste, ou « aucun »>
  Reste à faire : <liste, ou « rien »>
  ```

Deux petites mains ne touchent jamais les mêmes fichiers.

## 2. Suivre

- Une session qui demande quelque chose au manager : répondre, ou transmettre la question à l'auteur avec ses propres mots.
- Un choix de goût ou de jeu (forme d'un bâtiment, texte, équilibre) revient à l'auteur. La session lui parle directement, le manager ne tranche pas à sa place.
- Ne pas sonder une session en boucle : sa note arrive quand elle finit un tour.

## 3. Recevoir le résultat

Le rapport d'une petite main n'est pas une preuve. Une rubrique manquante, surtout « Pas vérifié » ou « Pistes abandonnées » : la lui redemander. Avant de dire « fini » :

1. **Relire le diff** : `git log --oneline dev..<branche>` puis `git diff dev...<branche>`. Chercher : ce qui dépasse la tâche, un `console.log` oublié, un texte affiché sans `tr(…)`, un « ; » dans un texte du jeu, une sauvegarde ancienne qui ne se relirait plus, une migration au même numéro qu'une autre.
2. **La doc** : le fichier `docs/` du système est à jour si une règle ou un mécanisme a changé. La traduction est dans `src/i18n/en/`.
3. **Types et tests**, dans la copie de la petite main ou après fusion, une seule suite à la fois sur la machine :
   ```powershell
   npx tsc --noEmit
   ```
   ```powershell
   npx vitest run
   ```
4. **En jeu**, si le changement se voit : skill `essai-en-jeu`. Relire soi-même les captures qu'a faites la petite main, aux trois tailles. Sinon, les faire.
5. **Un relecteur indépendant, pour un changement risqué seulement** : sauvegarde, Worker ou migration de la base, équilibre (prix, besoins, conditions d'âge, difficulté), nouvelle mécanique ou règle modifiée. Pas pour un texte, une traduction, un modèle 3D, une retouche visuelle ou de la doc.
   - Un sous-agent neuf (outil `Agent`, `general-purpose`), jamais la session qui a écrit le code. Il lit et ne modifie rien.
   - Lui donner le brief, la commande `git diff dev...<branche>`, le chemin de la copie et le fichier `docs/` du système. Ne pas lui donner le rapport de la petite main ni notre avis : il doit se faire le sien.
   - Lui demander : chaque critère de fin un par un, les régressions, les cas limites, les anciennes sauvegardes, les fichiers hors de la tâche. Réponse : « OK » ou « KO », puis les problèmes (fichier:ligne, gravité, correction proposée).
   - Il ne relance pas la suite de tests : elle est passée à l'étape 3, et une seule tourne à la fois.
   - Vérifier ses remarques avant de les renvoyer. Pas de fusion tant qu'un problème grave reste ouvert.
6. Ce qui manque : le renvoyer à la même session (`SendMessage` à son id `local_…`), avec la liste précise. Pas de nouvelle session pour une correction.

## 4. Fusionner

- Sur `dev`, sans fichier suivi modifié : `git merge --no-edit <branche>`.
- Un conflit : garder les deux apports, ou demander à la session qui a la branche.
- Relancer `tsc` et `vitest` si la fusion a mélangé plusieurs branches.
- **Ne pas pousser** : un push déploie. Pousser seulement à la demande de l'auteur, avec la skill `mise-en-ligne`.

Une tâche est finie quand elle est fusionnée.

**Noter tout de suite**, sans attendre la passation : une session peut s'arrêter sans prévenir.
- La section « Reprise » de `CLAUDE.md`, dès qu'un de ses points change : tâche fusionnée, version en ligne, question posée ou réglée. Corriger la ligne, ne pas en empiler une de plus.
- `docs/decisions.md` : une idée écartée par l'auteur, ou une piste abandonnée dans un rapport, avec sa raison.

## 5. Ranger

1. Arrêter le serveur de la petite main s'il tourne encore (`mcp__Claude_Browser__preview_list`, puis `preview_stop`), sauf si l'auteur s'en sert pour essayer.
2. **Retirer la jonction** de sa copie, avant tout archivage :
   ```powershell
   cmd /c rmdir "<copie>\node_modules"
   ```
   Vérifier qu'elle a disparu et que celui du projet est intact (`Test-Path node_modules\vite`).
3. Archiver la session (`mcp__ccd_session_mgmt__archive_session`) avec l'accord de l'auteur. Garder celle dont la suite est prévue (par exemple le prologue, chantier en plusieurs temps).
4. Retirer le point du backlog (`.claude/backlog.md`, hors git) et vérifier que « Reprise » ne le cite plus.

## 6. Dire à l'auteur

En quelques lignes : ce qui est fusionné, ce qui a été vérifié et comment, ce qui ne l'a pas été, ce qui n'est pas poussé. Puis la prochaine décision qui lui revient.

## 7. Les retours de l'auteur et les échéances (12 déc. 2026)

- **Retours en lot** : l'auteur note ses retours de test dans `.claude/retours-test.md` (captures dans `.claude/retours-test/`) et dit « j'ai fini ». Le manager lit, trie par session, et dit seulement « la session X a besoin de toi sur tel sujet », avec son lien. Il ne relaie pas : l'auteur parle à la session, qui met le résultat dans son rapport. Un retour envoyé dans le chat : le noter dans le fichier, répondre en une ligne.
- **Retouche visuelle** : la session montre d'abord un court plan et 2 ou 3 variantes sur une planche. Elle ne code que la variante choisie.
- **Échéances, sans attendre qu'on demande** : une ligne avec un bouton « Oui, go », puis agir sans redemander. Fusionner chaque tâche finie et vérifiée tout de suite. Renouveler une session déjà résumée une fois, le manager compris (`passer-la-main`). Archiver les sessions finies. Revenir à un seul manager quand le chantier d'un second est fusionné.

## Les autres skills du manager

- Pousser, déployer : `mise-en-ligne`.
- Lire les chiffres des joueurs : `lire-le-bo`.
- La conversation devient longue (déjà résumée une fois) : `passer-la-main`.
