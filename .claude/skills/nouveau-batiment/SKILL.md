---
name: nouveau-batiment
description: Ajouter un bâtiment à Ceionia de bout en bout (catalogue, terrain, modèle par âge, icône, traduction, besoins, prix, tests, doc), puis la seconde passe de détails que l'auteur attend avant tout commit. À utiliser pour un nouveau bâtiment ou une nouvelle variante. La refonte d'un modèle existant passe par batiment-maquette.
---

# Nouveau bâtiment

Pour un bâtiment qui n'existe pas encore. Refaire un modèle existant : skill `batiment-maquette`, qui a ses propres budgets.

L'auteur trouve les nouveaux bâtiments trop nus à chaque première livraison. Un bâtiment n'est fini qu'après **deux passes de détails**, vu au studio à côté d'un voisin comparable.

## 0. Avant de coder
- Lire `docs/batiments-catalogue.md` (section « Pour modifier »), `docs/rendu-modeles.md` et, selon le bâtiment, `docs/placement-construction.md`, `docs/besoins-population.md`, `docs/economie-ressources.md`, `docs/ages.md`.
- Choisir un **voisin de référence** : un bâtiment existant de même taille et de même rôle, déjà riche (par exemple `landmark`, `concord`, un bâtiment de `render/models/frontline.ts`). On le comparera au studio.
- Noter les **budgets de triangles** des tests de modèles : 3 000 en 1 × 1, 4 500 en 2 × 2, 6 500 en 3 × 3 (9 000 en 4 × 4, 12 000 en 6 × 6). Un bâtiment dessiné d'emblée façon maquette, avec une version de loin (`Model.far`), suit les budgets de `batiment-maquette`.

## 1. Le brancher dans le jeu
Dans l'ordre de `docs/batiments-catalogue.md` › « Ajouter un bâtiment de bout en bout » :
1. `src/build/catalog.ts` : `KindId`, l'entrée dans `KINDS` (taille, `minAge`, `cat`, `names` sur 6 âges, apports, `perk`, `reqMission` / `reqKind`), `KIND_ORDER`, `KIND_SUB`, `KIND_LABEL`, et `UPGRADES` s'il vient d'une amélioration.
2. Terrain : `World.canPlace` (`world.ts`) et `ZONED` (`zones.ts`) s'il a une contrainte, `SEASIDE` pour la mer.
3. Modèle : un `case` de `getModel` (`render/models.ts`), `futureModel` pour l'âge 5, et au besoin `IMPORTED`, `UPSCALE`, `YARD`.
4. Icône : `KIND_ICON` (`ui/icons.ts`).
5. Besoins et production : `housing / food / water / jobs / joy / health`, `YIELD`, et `AGES[].reqKinds` ou une mission s'il est exigé.
6. Prix : `BRICK_PRICE` s'il coûte des briques, sinon `costOf` suffit.
7. Textes : tout ce qui s'affiche passe par `tr()`. Anglais dans `src/i18n/en/catalog.ts` et indonésien dans `src/i18n/id/catalog.ts` (clé = le français exact). **Pas de « ; »** dans les textes du jeu, en français comme dans les traductions.
8. S'il a un geste à lancer (fête, match…), voir `docs/spectacles.md`.

## 2. Le modèle, première passe
Un modèle par âge où il existe, à la DA low-poly de ses voisins (mêmes palettes, mêmes kits : personnages, fumées, drapeaux qui ondulent). La façade regarde vers +z.

## 3. La seconde passe de détails (obligatoire)
Reprendre chaque âge et ajouter ce qui manque par rapport au voisin de référence :
- **la vie** : promeneurs, habitants à l'ouvrage, animaux s'il y a lieu ;
- **les abords** : massifs fleuris, haies, bancs, pavés, cour ;
- **le mobilier** : réverbères dès l'Industriel, caisses, tonneaux, panneaux ;
- **les ornements** : drapeaux qui ondulent, frises, corniches, joints suggérés, fenêtres éclairées la nuit ;
- **l'âge** : ce qui change d'un âge à l'autre doit se voir (matériaux, toits, éclairage).

Puis le rendre au **studio**, à côté du voisin : `.claude/studio/index.html?list=<âge>:<sorte>` servi par le serveur d'essai (skill `essai-en-jeu`). Le studio est dans `.claude/studio/` du projet principal, hors git : dans une copie de travail, recopier ce dossier. Si le nouveau paraît plus pauvre que le voisin, refaire une passe.

## 4. Vérifier
- En jeu (skill `essai-en-jeu`) : la pose, la vignette de la barre du bas, la fiche, le modèle à chaque âge, de jour et de nuit, les images par seconde avec quelques exemplaires posés.
- Tests : un test de pose (modèle : `tests/place.test.ts`), le budget de triangles s'il y a un test de modèles pour sa famille, `tests/i18n.test.ts`.
- `npx tsc --noEmit` et `npx vitest run` verts (une seule suite de tests à la fois sur la machine).

## 5. Finir
- Mettre à jour `docs/batiments-catalogue.md` (et `docs/rendu-modeles.md` pour le modèle) dans le même commit.
- Commit en français, au nom de l'auteur, sans ligne `Co-Authored-By`. Ne pas pousser.
- Au manager : une capture du studio (le nouveau à côté du voisin) et une en jeu.
