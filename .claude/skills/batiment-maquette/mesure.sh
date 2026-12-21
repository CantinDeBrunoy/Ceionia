#!/bin/sh
# Images par seconde avant et après, avec tools/bench/leger.mjs (36 exemplaires, Haute et Réduite, séries alternées).
#   sh .claude/skills/batiment-maquette/mesure.sh build avant <dossier>      avant de toucher au code
#   sh .claude/skills/batiment-maquette/mesure.sh build apres <dossier>      une fois le bâtiment fini
#   sh .claude/skills/batiment-maquette/mesure.sh <sorte> <âge> <dossier>    en arrière-plan
# <dossier> : un dossier temporaire, chemin complet (C:/…)
cd "$(dirname "$0")/../../.." || exit 1
if [ "$1" = build ]; then exec npx vite build --minify false --outDir "$3/dist-$2" --emptyOutDir; fi
SECS=${SECONDES:-15}
for i in $(seq 1 "${SERIES:-2}"); do for d in avant apres; do
  node tools/bench/leger.mjs --dist "$3/dist-$d" --village maquette --kind "$1" --age "$2" --nb 36 --q high,low --throttle 1 --seconds "$SECS" --port 5374 --out "$3/$1-$2-$d-$i.json" > "$3/$1-$2-$d-$i.log" 2>&1 || { echo "échec : $3/$1-$2-$d-$i.log"; exit 1; }
done; done
node -e '
const fs = require("fs"), [, dir, k, a] = process.argv;
for (const f of fs.readdirSync(dir).filter((f) => f.startsWith(k + "-" + a + "-") && f.endsWith(".json")).sort())
  for (const r of JSON.parse(fs.readFileSync(dir + "/" + f)).runs) console.log(
    f.replace(".json", ""), r.q === "high" ? "Haute" : "Réduite", "| fixe", r.fixe.moyenne, "pire 1 %", r.fixe.pire1,
    "| rotation", r.rotation.moyenne, "pire 1 %", r.rotation.pire1, "| triangles par image", r["détail"].triangles);
' "$3" "$1" "$2"
