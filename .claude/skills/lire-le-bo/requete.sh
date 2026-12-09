#!/usr/bin/env bash
# Une ou plusieurs requêtes SQL sur la base d'audience en ligne, affichées en tableaux.
# Usage (Git Bash, depuis le dossier du projet) : bash .claude/skills/lire-le-bo/requete.sh "SELECT …; SELECT …"
# Les requêtes tiennent sur UNE ligne : sous Windows, wrangler perd une commande sur plusieurs lignes.
set -u
Q=$(printf '%s' "$1" | tr '\n' ' ')
OUT=$(mktemp)
npx --yes wrangler@4.147.0 d1 execute ceionia-audience --remote --env="" --json --command="$Q" > "$OUT" 2>/dev/null
node -e "
const t = require('fs').readFileSync(process.argv[1], 'utf8');
let r; try { r = JSON.parse(t); } catch { console.log(t); process.exit(1); }
if (!Array.isArray(r)) { console.log(JSON.stringify(r, null, 2)); process.exit(1); }
r.forEach((x, i) => { console.log('--- ' + (i + 1)); console.table(x.results); });
" "$OUT"
rm -f "$OUT"
