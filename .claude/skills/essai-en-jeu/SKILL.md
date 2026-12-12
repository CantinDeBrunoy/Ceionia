---
name: essai-en-jeu
description: Essayer Ceionia dans le navigateur sans déranger l'auteur, son coupé, serveur sans rechargement, aux trois tailles d'écran de son public, puis tout ranger. À utiliser pour toute vérification en jeu, capture, reproduction d'un bug ou mesure d'images par seconde.
---

# Essai en jeu

L'auteur entend le panneau du navigateur et a besoin de son processeur. Un essai : **son coupé, un seul onglet, un seul serveur, tout fermé à la fin.**

## 1. Le serveur d'essai (jamais `dev`)
Le serveur `dev` (5173) recharge la page à chaque fichier touché : le remplacement du son est perdu et la musique part. On passe toujours par la config muette de cette skill, `vite-muet.config.ts`. Elle injecte en tête de page un `AudioContext` qui se suspend et dont `resume()` ne fait rien. Elle rend les vidéos muettes et coupe le rechargement automatique.

Ajouter une entrée à `.claude/launch.json` (fichier hors git, à créer dans une copie de travail), sur un port libre, autre que 5173 et que ceux des autres sessions :

```json
{ "name": "essai-<port>", "runtimeExecutable": "npx",
  "runtimeArgs": ["vite", "--config", ".claude/skills/essai-en-jeu/vite-muet.config.ts", "--port", "<port>", "--strictPort"],
  "port": <port> }
```

Puis `preview_start` avec ce nom. Le serveur garde ses modules en cache : **le redémarrer après chaque retouche du code** (`preview_stop` puis `preview_start`). Une copie de travail sans `node_modules` : la jonction de CLAUDE.md d'abord.

Si l'auteur veut jouer lui-même : un serveur ordinaire (`npx vite <dossier> --port <port>`), avec le son, et ne plus toucher au code tant qu'il joue.

## 2. Préparer une situation
- Chaque port a son propre `localStorage` : un port neuf, c'est un joueur neuf.
- Lancer une partie sans passer par l'accueil : `sessionStorage.setItem('village-lowpoly:autostart', '3|fresh|sandbox|0')` puis `location.reload()` (forme : `carte|fresh|difficulté|âge` ou `carte|continue`).
- `window.__game` donne l'objet `Game` pour mettre en place une situation (poser, changer d'âge, finir une expédition). Jamais pour juger de l'équilibre.
- Le panneau doit être affiché, sinon le chargement attend sans fin : `mcp__ccd_view__show_pane` (panneau `preview`) si `tabs_context` le dit caché.

## 3. Les trois tailles d'écran
Le public est sur ordinateur, pas sur téléphone. Toute retouche de l'interface se vérifie en **1366 × 768, 1280 × 720 et 1024 × 768** (`resize_window`). Une taille plus grande que le panneau est réduite et les clics tombent à côté : vérifier avec `tabs_context`.

Pour trouver ce qui déborde, se chevauche ou défile : `await import('/.claude/skills/essai-en-jeu/audit.js')` puis `__audit()` dans la page.

Revenir à `preset: "desktop"` à la fin.

## 4. Les images par seconde
L'auteur parle en **images par seconde**, jamais en millisecondes : la moyenne, la part sous 50 et sous 30, et le pire 1 %. Mesurer dans une situation chargée (village avancé, vue large), pas sur une carte vide.

**Le panneau doit être affiché** pendant la mesure (`tabs_context` le dit). Caché, le navigateur freine la page et les chiffres ne valent rien (arrivé le 12 déc. 2026 : 28 images par seconde mesurées au lieu d'environ 90).

## 5. Ranger
- Fermer l'onglet (`tabs_close`) et arrêter le serveur (`preview_stop`) dès qu'ils ne servent plus.
- Ne jamais retoucher le code pendant qu'un onglet de jeu est ouvert sur un serveur qui recharge.
- Rendre au manager une capture par point vérifié, avec ce qui a été essayé.
