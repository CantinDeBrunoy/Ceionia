---
name: mise-en-ligne
description: Mettre en ligne Ceionia (site et itch.io) : fusionner dans dev, vérifier types et tests, monter la version, pousser dev puis le porter sur master, suivre le déploiement et les migrations de la base. Seulement quand l'auteur demande de pousser ou de mettre en ligne.
---

# Mise en ligne

On travaille sur `dev`, qui ne déploie pas. Seul un push sur `master` **déploie** : `.github/workflows/deploy.yml` applique les migrations D1, déploie le site sur Cloudflare, puis envoie le jeu sur itch.io. On ne pousse `master` que si l'auteur a demandé la mise en ligne. `dev` peut se pousser sans déployer, pour le sauvegarder sur GitHub (avec l'accord de l'auteur, comme tout push).

## 1. Fusionner
- Être sur `dev`, sans fichier suivi modifié (`git status --short | grep -v '^??'`). Rien sous `.claude/` n'est commité, sauf `.claude/skills/`.
- Avant de fusionner une branche, relire son diff (`git diff dev...<branche>`) : une petite main ne dit pas toujours tout.
- `git merge --no-edit <branche>` pour chaque branche. Un conflit : le résoudre en gardant les deux apports, ou demander à la session qui a la branche.
- Une branche avec une migration : vérifier son numéro (`migrations/000N_…`). Deux branches avec le même numéro : renuméroter avant de pousser.

## 2. Vérifier
```powershell
npx tsc --noEmit
```
```powershell
npx vitest run
```
Les deux verts, sinon on ne pousse pas. Une seule suite de tests à la fois sur la machine (environ 4 minutes).

## 3. La version
```powershell
npm run nouvelle-version
```
Puis `git add package.json src/version.ts` et un commit « Version 0.x.N ». Le script ne monte que le dernier chiffre (0.1.0 → 0.1.1). Un saut de version voulu par l'auteur (0.0.18 → 0.1.0 pour les Mahina, 13 déc. 2026) se pose à la main dans `src/version.ts` et `package.json`, sans lancer le script. Prendre N dans `package.json` (`node -p "require('./package.json').version"`), pas avec un `grep` sur `src/version.ts` : son commentaire cite « 0.0.1 » avant la vraie version (le commit de la 0.0.11 s'est appelé « Version 0.0.1 »). Chaque push qui déploie a sa version : `/bo` et itch.io la lisent.

## 4. Pousser
```powershell
git push origin dev
```
Puis porter `dev` sur `master`, ce qui déploie (une avance rapide : `master` n'a jamais de commit à lui) :
```powershell
git push origin dev:master
```
```powershell
git branch -f master dev
```
Un refus « non-fast-forward » : quelqu'un a commité sur `master`. Ne pas forcer : fusionner `origin/master` dans `dev`, revérifier, recommencer.
Les commits sont au nom de l'auteur, sans ligne `Co-Authored-By`.

## 5. Suivre le déploiement
`gh` n'est pas installé. Le déploiement prend quelques minutes. Le suivre en fond, sans boucle d'attente dans la conversation :

```bash
START=$(date -u +%Y-%m-%dT%H:%M); for i in $(seq 1 30); do d=$(npx --yes wrangler@4.147.0 deployments list --env="" 2>/dev/null | grep -E "^Created" | tail -1 | awk '{print $2}'); if [[ "$d" > "$START" ]]; then echo "DEPLOYE $d"; exit 0; fi; sleep 30; done; echo "PAS ENCORE après 15 min"
```

(lancé avec `run_in_background`). Si `npx wrangler` ne rend rien depuis Git Bash (code de sortie 4 ou 107, arrivé le 10 déc. 2026), la même boucle sous PowerShell :

```powershell
$start = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm"); for ($i = 0; $i -lt 30; $i++) { $l = npx --yes wrangler@4.147.0 deployments list --env="" | Select-String "^Created" | Select-Object -Last 1; $d = ("$l" -split '\s+')[1]; if ($d -gt $start) { "DEPLOYE $d"; break }; Start-Sleep 30 }; if ($i -ge 30) { "PAS ENCORE après 15 min" }
```

Après 15 minutes sans déploiement, le workflow a sans doute échoué : le dire à l'auteur, il le verra sur GitHub.

## 6. Vérifier en ligne
- Une migration nouvelle : interroger ce qu'elle crée (skill `lire-le-bo`), par exemple `SELECT COUNT(*) n FROM <table>`. Une erreur « no such table / column » veut dire que la migration n'est pas passée.
- Le site : https://ceionia.cantin-roquier.workers.dev. itch.io : https://cantindebrunoy.itch.io/ceionia (envoyé juste après le site).
- Dire à l'auteur : la version, l'heure de mise en ligne (heure de Paris), ce qu'elle contient en quelques lignes.

## 7. Ranger
- Les sessions dont la branche est fusionnée : retirer la jonction `node_modules` de leur copie (`cmd /c rmdir <copie>\node_modules`, puis vérifier qu'elle a disparu et que `node_modules` du projet est intact), puis proposer à l'auteur de les archiver.
- Mettre à jour la section « Reprise » de CLAUDE.md si une branche qui y était listée est fusionnée.
