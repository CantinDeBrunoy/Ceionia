# Recherches de l'école et du laboratoire

> Fichiers : `src/sim/research.ts` (la liste, l'état sauvegardé, les offres, l'avancement, les bonus), `src/ui/ui.ts` (`researchBlock` : le bloc de la fiche, actions `rpick` et `rgo:`), `src/main.ts` (`stepResearch` : le temps qui passe, la bannière de fin), `src/sim/legacy.ts` (`perkYield` multiplie par `researchYield`), `src/sim/sim.ts` (maisons, soins, champs), `src/sim/expeditions.ts` (travail sur place, risque, fabrication), `src/world/world.ts` (`research`, sauvegarde), `src/hudTheme.css` (`.research`), `src/i18n/en/research.ts` (anglais)
> Tests : `tests/recherches.test.ts`
> Voir aussi : [spectacles.md](spectacles.md) (les autres gestes des bâtiments), [expeditions.md](expeditions.md) (les savoir-faire, l'autre source de bonus durables), [besoins-population.md](besoins-population.md), [economie-ressources.md](economie-ressources.md), [sauvegarde.md](sauvegarde.md)

## En bref
L'école (`school`) et le laboratoire (`lab`, et l'institut de recherche `research` au futur, même lignée) ont un geste sur leur fiche : « Choisir une recherche », un bouton en or. Une petite carte dans la fiche en propose trois. On en choisit une, une barre avance avec le temps de jeu, la fiche dit combien de temps il reste. À la fin, une bannière annonce la recherche et son bonus en clair. Le bonus est permanent.

Demande de l'auteur (10 déc. 2026) : des bâtiments qui changent la partie, comme la gare. Sa règle : **que du bonus**. Sans recherche, le village joue exactement comme avant : chaque bonus vaut ×1 ou +0 tant qu'on ne l'a pas, et ne fait que multiplier vers le mieux ce qui existe déjà. Liste et durées validées par l'auteur le même jour.

**Signe de l'école** (`src/render/models/schoolSign.ts`, ajouté par `getModel` à tout modèle `school`) : un clocheton de l'âge d'un bleu sourd avec un petit pennon au livre, au coin du fond (préhistoire : un poteau peint, Mahina : un poteau sculpté). Il distingue l'école des autres bâtiments sans crier : l'auteur a trouvé une première version, plus haute et plus vive, « trop voyante ». Une retouche d'un modèle d'école garde ce signe.

Un petit chapitre du tutoriel (`school`, voir [tutoriel.md](tutoriel.md)) guide la pose de la première école : fiche, « Choisir une recherche », ce que donne une recherche.

## Règles du jeu
**Les recherches** (`RESEARCHES`) :

| Lignée | Recherche (`id`) | Bonus | Âge | Durée |
|---|---|---|---|---|
| École | Outils du bûcheron (`wood1`) | bûcherons +15 % de bois | Préhistoire | 1 jour |
| École | Taille de la pierre (`stone1`) | carrières +15 % de pierre | Préhistoire | 1 jour |
| École | Huttes plus grandes (`huts`) | maisons et manoirs +1 habitant | Préhistoire | 2 jours |
| École | Irrigation (`irrigation`) | champs +15 % | Antiquité | 2 jours |
| École | Herboristerie (`herbs`) | lieux de soins +20 % de soins | Antiquité | 2 jours |
| École | Cartographie (`maps`) | travail sur place des expéditions 15 % plus rapide | Antiquité | 2 jours |
| École | Outils du bûcheron II (`wood2`, après `wood1`) | bois +15 % de plus | Médiéval | 2 jours |
| École | Taille de la pierre II (`stone2`, après `stone1`) | pierre +15 % de plus | Médiéval | 2 jours |
| École | Forge (`forge`) | équipement fabriqué ×1,25 | Médiéval | 2 jours |
| Laboratoire | Métallurgie (`metal`) | mines +20 % de minerai | Industriel | 3 jours |
| Laboratoire | Béton armé (`concrete`) | maisons et manoirs +1 habitant de plus | Industriel | 3 jours |
| Laboratoire | Vaccins (`vaccines`) | lieux de soins +20 % de plus | Industriel | 3 jours |
| Laboratoire | Fours modernes (`kilns`) | briqueteries +20 % | Moderne | 3 jours |
| Laboratoire | Engrais (`fertilizer`) | champs +15 % de plus | Moderne | 3 jours |
| Laboratoire | Radio (`radio`) | risque des expéditions ×0,9 | Moderne | 3 jours |
| Laboratoire | Moteurs (`engines`) | travail sur place +15 % de plus | Moderne | 3 jours |
| Laboratoire | Robotique (`robots`) | bûcherons, carrières, mines, briqueteries +15 % | Futuriste | 4 jours |

- **Paliers** : les pourcentages d'une même chose s'additionnent entre eux (bois : 1 + 0,15 + 0,15 + 0,15 avec la robotique = ×1,45), puis se multiplient avec les autres bonus (gare de marchandises, savoir-faire des expéditions, bâton du fondateur). `need` : le palier d'avant, à finir d'abord, toujours dans la même lignée (le béton armé ne demande pas les huttes : un village qui n'a pas fait l'école le trouve quand même au laboratoire).
- **La carte** (`researchOffers`) : de la lignée du bâtiment, de l'âge du village ou d'avant, ni faites ni en cours, palier d'avant fini ; les plus récentes d'abord (puis dans l'ordre de la liste) ; trois au plus (`OFFERS`). On ne peut lancer que l'une des trois (`startResearch`).
- **Une à la fois par lignée** : l'école et le laboratoire cherchent en même temps, chacun la sienne. Plusieurs écoles ne vont pas plus vite. Le laboratoire et l'institut de recherche sont la même lignée (`LINE_KINDS`).
- **Le temps** : en jours de jeu (`GameTime.dayLen`, 130 s par défaut), au temps de jeu (rien en pause, plus vite à ×3). Une lignée dont le village n'a plus aucun bâtiment (école démolie) met sa recherche en pause, elle reprend où elle en était.
- **La fin** : bannière « Recherche finie : Irrigation » et le bonus en une phrase (« Les champs donnent 15 % de récolte en plus. »), un son d'or, le village recompté (`Sim.recalc`), la partie sauvegardée.
- **Où se voient les bonus** : sur la fiche de l'école ou du laboratoire, « Recherches faites (n) », repliable, chaque recherche et son bonus en pastille (la phrase en infobulle). La production se voit aussi dans le livre des ressources (`flowOfBuilding` passe par `perkYield`), le logement et les soins dans la fiche de leur besoin (la ligne des maisons, des lieux de soins).
- **Que du bonus**, vérifié par `tests/recherches.test.ts` : sans recherche, `researchYield`, `researchHealth`, `researchFields`, `researchWork`, `researchRisk`, `researchCraft` valent 1, `researchHousing` vaut 0.

**Pourquoi pas « la nourriture qui dure plus l'hiver »** (exemple du brief) : la nourriture ne baisse pas l'hiver dans le jeu, la recherche n'aurait rien eu à améliorer. Irrigation et engrais la remplacent.

## Fonctionnement dans le code
- `ResearchState` (`world.research`) : `cur` (la recherche en cours de chaque lignée et ses jours faits, `t`), `done` (les ids finis). Sauvegardé sous `research` seulement s'il y a quelque chose (`researchEmpty`) ; `readResearchState` relit en laissant ce qui ne se comprend pas (id inconnu, lignée fausse, temps négatif ramené à 0). Une ancienne sauvegarde n'a pas le champ : aucune recherche.
- `stepResearch(s, jours, has)` : appelé chaque image par `Game.stepResearch(gdt)` avec `gdt / dayLen` ; rend les recherches finies. `researchLeft` : l'avancement et les jours qui restent (la fiche les écrit avec `waitLabel` de `sim/shows.ts`).
- Les bonus se lisent sur le monde (`{ research?: ResearchState }`, optionnel : les tests et appels qui passent un objet sans lui gardent ×1) :
  - `researchYield` dans `perkYield` (`legacy.ts`) : `Expeditions.yields` et `flowOfBuilding` en profitent ;
  - `researchHousing` et `researchHealth` dans `Sim.recalc` (fonction `give`, pour les maisons qui logent déjà quelqu'un à leur âge ; un bâtiment abîmé n'a que la moitié du bonus logement, comme du reste) ;
  - `researchFields` dans `Sim.fieldsFood` ;
  - `researchWork` dans la phase `work` des expéditions (avec l'écurie), `researchRisk` dans `riskOf`, `researchCraft` dans `craftStep`.
- La fiche (`researchBlock`) : le titre « Recherches de l'école » ou « du laboratoire », puis, dans l'ordre, la recherche en cours (barre, pour cent, temps qui reste), la carte des trois (`researchPick`, ouverte par le bouton en or, refermée par « Annuler » ou un choix), le bouton, « Toutes les recherches … sont faites », ou « D'autres recherches viendront avec l'âge : … ». Le bloc compte dans la clé de rendu de la fiche (`selKey`) : elle se redessine à chaque pour cent.

## Pièges
- Ajouter une recherche : son entrée dans `RESEARCHES` (âge 0 à 2 pour l'école, 3 et plus pour le laboratoire : le test le vérifie), son effet dans une des fonctions `research*`, branché là où la règle se calcule, ses trois textes en anglais dans `src/i18n/en/research.ts`, sa ligne ici. Pas de « ; » dans les textes.
- Le bonus logement ne s'applique qu'aux maisons et manoirs qui logent déjà (`v('housing') > 0`) : l'arcologie n'en profite pas (150 habitants, +1 ne se verrait pas).
- `startResearch` refuse une recherche qui n'est pas parmi les trois proposées : la règle des offres et celle du lancement restent les mêmes.
