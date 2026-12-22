---
name: passer-la-main
description: Passer la main à une nouvelle session manager de Ceionia. Écrire l'état du projet dans la section « Reprise » de CLAUDE.md, ranger le reste (mémoire, docs, backlog), retirer les jonctions node_modules, puis archiver les sessions finies. À utiliser quand la conversation du manager devient longue (déjà résumée une fois), à la fin d'un gros chantier, ou quand l'auteur dit « on repart d'une nouvelle session ».
---

# Passer la main

Le manager suivant ne verra pas cette conversation. Il lira `CLAUDE.md`, donc la section « Reprise », puis le code, `git log`, `docs/` et `.claude/backlog.md`. La passation ne recopie rien de ce qui y est déjà.

## En arrivant : vérifier avant de croire

Le nouveau manager lit « Reprise », puis la compare à l'état réel avant d'agir :
1. `git fetch`, puis le script `etat.ps1` ci-dessous : version, branches pas fusionnées, copies de travail. `git log --oneline -5 origin/master` dit ce qui a été poussé, pas encore ce qui est en ligne : un déploiement prend une dizaine de minutes et peut échouer (`deployments list`, voir `CLAUDE.md` › « Mise en ligne »).
2. Les sessions liées (`list_sessions`) : celles que « Reprise » cite existent-elles encore, et où en sont-elles ?
3. Un écart : git a raison. Corriger « Reprise » et le dire à l'auteur en une ligne.

## 1. Faire l'état

```powershell
powershell -ExecutionPolicy Bypass -File .claude/skills/passer-la-main/etat.ps1
```

Le script affiche :
- la version de `src/version.ts` ;
- l'écart avec `origin/dev` ;
- les fichiers suivis modifiés ;
- les branches pas fusionnées dans `dev` ;
- les copies de travail et leurs jonctions `node_modules` ;
- la longueur de la section « Reprise ».

Puis lister les sessions liées : `mcp__ccd_session_mgmt__list_sessions` avec `{"linked": true}`.

## 2. Trier ce qui reste à dire

Pour chaque information de la conversation, une seule place :

| Quoi | Où |
|---|---|
| La version en ligne, et ce qui attend dans `dev` | Reprise |
| Ce qu'apporte une version | `docs/versions.md` |
| Branche pas fusionnée : pourquoi, ce qui lui manque, son commit | Reprise |
| Décision prise avec l'auteur, pas encore dans le code | Reprise |
| Idée écartée, ou décision qui ne tient pas à un seul système, avec sa raison | `docs/decisions.md` |
| Question posée à l'auteur, restée sans réponse | Reprise |
| Essai raté qui éviterait de refaire l'erreur | `docs/decisions.md`, ou le fichier `docs/` du système |
| Préférence durable de l'auteur (façon de travailler) | mémoire (`feedback`), ou `CLAUDE.md` › « Ce que l'auteur attend » si elle vaut pour toutes les sessions |
| Fonctionnement d'un système, piège du code | `docs/<système>.md` |
| Envie pour plus tard, sans décision | `.claude/backlog.md` |
| Ce que disent déjà le code, `git log` ou `docs/` | nulle part |

## 3. Écrire la section « Reprise » de CLAUDE.md

- Elle a été tenue à jour en route (skill `manager`, « Fusionner ») : la passation la relit et la resserre, elle ne la reconstitue pas de mémoire.
- La remplacer entièrement : l'ancienne a été traitée par ce manager, ou ses points restants sont repris.
- 4 000 caractères au plus (les lignes sont longues, les compter ne dit rien : `etat.ps1` donne la longueur). Ce qu'apportait une version va dans `docs/versions.md`, pas ici. En tête, la date et la phrase « À lire en arrivant, chaque point retiré une fois traité ».
- Une branche s'écrit avec son nom complet et son commit court, par exemple `claude/vigorous-mestorf-3c353f` (`f2de4cae`).
- Nommer les sessions qui attendent l'auteur, pour qu'il leur réponde directement.

Commiter `CLAUDE.md` (avec le reste de la passation : mémoire et backlog ne sont pas dans git), au nom de l'auteur, sans `Co-Authored-By`. Ne pas pousser : un push déploie.

## 4. Archiver sans danger

1. **Retirer d'abord les jonctions** `node_modules` des copies de travail dont la session sera archivée. Un nettoyage de la copie traverserait la jonction et effacerait le `node_modules` du projet (arrivé le 11 nov. 2026) :
   ```powershell
   cmd /c rmdir "<copie>\node_modules"
   ```
   Vérifier qu'elle a disparu, et que `node_modules` du projet est toujours là (`Test-Path node_modules\vite`).
2. Archiver (`mcp__ccd_session_mgmt__archive_session`) les sessions finies : branche fusionnée, ou travail abandonné.
3. Garder les sessions qui attendent l'auteur, et celles dont la branche n'est pas fusionnée et dont le travail n'est pas décrit dans « Reprise ».
4. L'archivage se défait. Supprimer une session ou une copie de travail ne se défait pas : ne le faire qu'à la demande de l'auteur.

## 5. Dire à l'auteur

En quelques lignes : ce qui est dans « Reprise », les sessions gardées et pourquoi, et la première chose à demander à la nouvelle session.
