#!/bin/sh
# Extrait l'ancien code dans .claude/maquette/avant, pour les planches avant / après.
#   sh .claude/skills/batiment-maquette/avant.sh <commit d'avant la refonte>      extraire
#   sh .claude/skills/batiment-maquette/avant.sh                                  effacer, à la fin
cd "$(dirname "$0")/../../.." || exit 1
rm -rf .claude/maquette/avant
[ -z "$1" ] && exit 0
mkdir -p .claude/maquette/avant .claude/maquette/out
git archive "$1" src | tar -x -C .claude/maquette/avant || exit 1
# les pièces .glb sont celles, déjà chargées, de la page
echo "export * from '../../../../../src/render/assets';" > .claude/maquette/avant/src/render/assets.ts
# l'entrée lue par planche.ts : giantTree d'abord, à cause du cycle d'imports entre world.ts et giantTree.ts
printf "import './src/world/giantTree';\nexport { getModel } from './src/render/models';\nexport { setCiv } from './src/civ';\n" > .claude/maquette/avant/entree.ts
