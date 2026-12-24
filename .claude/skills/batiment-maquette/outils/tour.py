#!/usr/bin/env python3
"""Chacun son tour sur la machine, toutes sessions confondues.
   python3 .claude/skills/batiment-maquette/outils/tour.py tests  <commande…>   une seule suite de tests à la fois
   python3 .claude/skills/batiment-maquette/outils/tour.py page   <commande…>   une seule page de jeu à la fois (planches, captures)
   python3 .claude/skills/batiment-maquette/outils/tour.py mesure <commande…>   images par seconde : la machine entière, ni tests ni page
Attend son tour, lance la commande, rend son code de sortie"""
import fcntl, os, subprocess, sys, time
# les verrous sont dans le dossier principal du projet, communs à toutes les copies de travail
DOSSIER = os.path.dirname(subprocess.check_output(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'], text=True).strip()) + '/.claude/maquette/'
os.makedirs(DOSSIER, exist_ok=True)
quoi = {'tests': ['tests'], 'page': ['page'], 'mesure': ['page', 'tests']}[sys.argv[1]]
tenus = []
for nom in quoi:
    f = open(f'{DOSSIER}tour-{nom}.verrou', 'a'); t = time.time(); tenus.append(f)
    try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print(f'({nom} : une autre session travaille, j’attends mon tour)', flush=True); fcntl.flock(f, fcntl.LOCK_EX)
        print(f'(à mon tour, après {time.time() - t:.0f} s)', flush=True)
sys.exit(subprocess.call(sys.argv[2:]))
