---
name: images-flow
description: Générer les images du jeu dans Google Flow (bandeaux d'expédition, dioramas des expéditions et des visites, images d'interface), dans la direction artistique de Ceionia, puis les détourer, les recadrer, les nommer et les montrer à l'auteur avant de les intégrer. À utiliser pour toute image fixe faite par une IA d'image. Les vidéos suivent la mémoire « Vidéos en gratuit : 720p ».
---

# Images dans Google Flow

L'auteur rejette ce qui « fait trop IA » (peinture lisse, lumière de film, détails inventés). Une image du jeu doit avoir l'air **sortie du jeu** : low-poly, couleurs franches, petits personnages. La règle : toujours partir d'une image existante du jeu, jamais d'un texte seul.

## 1. Les deux styles du jeu
- **Bandeaux et grandes vues** (`public/expeditions/banniere-*.webp`, 1500 × 250) : un village **low-poly vu de haut**, façon city-builder, toute la scène dans le cadre, lumière dorée, quelques palmiers ou arbres au premier plan, minuscules habitants. Référence de style : une **capture du jeu** jointe au message (par exemple `.claude/planches-septi/jeu-village-medieval.jpg`). Validé par l'auteur le 12 déc. 2026 (variante « vue haute de tout le village »).
- **Dioramas** (`public/expeditions/dio-*.webp`, 512 ou 640 carrés, fond transparent) : un îlot rond et épais, dessiné, vu en trois quarts, avec une scène qui raconte la mission. On part **toujours** du diorama existant à retoucher (« edit this exact diorama »), pour garder le style de la série.

## 2. Préparer
- Un seul onglet Flow dans Chrome (extension Claude in Chrome), un seul projet pour la série.
- **Le modèle** : Nano Banana 3 a peu de crédits par jour. Une fois épuisés, Nano Banana 2.1 suffit pour retoucher un diorama. Le bandeau « plus de crédits » ne bloque pas la 2.1.
- **Le format** : Flow ne fait pas de 6:1. Demander du **4:1** (sort en 1600 × 397) puis recadrer (`bandeau.py`). Les dioramas en 1:1.
- **Téléchargements** : demander d'abord à l'auteur d'autoriser les téléchargements automatiques de flow.google.com dans Chrome, sinon seul le premier fichier passe.

## 3. Importer les images de départ
Le bouton « Importer » ouvre une fenêtre de fichiers qu'on ne peut pas piloter. L'astuce :
1. Dans la page : remplacer `HTMLInputElement.prototype.click` pour qu'un clic sur un `input[type=file]` le garde dans `window.__fileInput` sans ouvrir la fenêtre.
2. Ouvrir le menu « + » du chat, puis « Importer ».
3. Si `find` ne trouve pas le champ : lui donner un style visible et un `aria-label`, puis `read_page` (filtre `interactive`) le montre avec son `ref`.
4. `file_upload` avec ce `ref`, jusqu'à 17 fichiers et 10 Mo par appel.

## 4. Générer une série
- **Premier message** : les règles de toute la série, écrites une fois (« New series. Rules for the whole series: keep exactly the same … style, camera, framing, background. Only change … »), puis le premier sujet.
- **Messages suivants** : « Same series and same rules, edit this exact diorama, 1:1: … », avec l'image de départ jointe par la recherche du menu « + » (taper le nom du fichier, choisir, « Ajouter au prompt »).
- Une image par message, environ 30 secondes d'attente. Toujours dire **ce qu'il faut enlever** (« no European ship, no beer barrels, no pagoda ») : sinon le contenu européen reste.
- Après chaque lot de trois, une capture d'écran : une image peut partir sans son image de départ (le chat répond alors « upload the … »). On la relance.

## 5. Récupérer
- Dans la page, une boucle sur les `img` de la grille (carrés ou larges selon la série) : `fetch` en blob, puis un lien `download` par image, avec 300 ms entre deux. Les fichiers arrivent dans `~/Downloads`. Les ranger tout de suite dans un dossier à eux sous `.claude/maquettes-hud/…`.
- La grille n'est pas dans l'ordre d'envoi : faire une **planche numérotée** (PIL, `python -I`) et reconnaître chaque image à l'œil avant de la nommer.

## 6. Finir
- **Dioramas** : Flow rend un fond blanc. `python -I detoure.py <source> <dest.webp>` le rend transparent (seulement le blanc relié aux bords, quelques secondes par image, en arrière-plan pour un lot). Vérifier sur fond sombre : la neige ou un ciel clair qui touche le bord peuvent partir avec le fond.
- **Bandeaux** : `python -I bandeau.py <source> <dest.webp> [0.42]` recadre en 6:1 et réduit en 1500 × 250. Le titre de la fenêtre est à gauche : rien d'important dans le tiers gauche.
- **Noms** : ceux que le code attend. `banniere-{âge}.webp` et `banniere-mahina-{âge}.webp` (`expBanner`), `dio-{id}.webp`, `dio-{id}-{peuple}.webp` (`MAHINA_DIO` de `src/ui/dio.ts`), `dio-isle{X}-pirates.webp` (`PIRATE_DIO`).
- **Planche pour l'auteur** dans `.claude/planches-septi/` (avant/après si l'image en remplace une), envoyée avant d'intégrer. Puis l'intégration va à la session qui tient le fichier du code, avec un test qui vérifie que chaque fichier existe.

## 7. Ranger
Fermer l'onglet Flow à la fin du chantier, vider les restes de `~/Downloads`, recharger la page pour retirer le remplacement de `click`.
