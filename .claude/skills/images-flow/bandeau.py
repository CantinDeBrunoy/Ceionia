# Recadre une image 4:1 de Flow (1600 × 397) au format des bandeaux d'expédition (6:1, 1500 × 250).
# Usage : python -I bandeau.py <source> <destination.webp> [hauteur du cadre, 0 = haut, 1 = bas, défaut 0.42]
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
pos = float(sys.argv[3]) if len(sys.argv) > 3 else 0.42
im = Image.open(src).convert('RGB')
w, h = im.size
ch = round(w / 6)
y = round((h - ch) * pos)
im.crop((0, y, w, y + ch)).resize((1500, 250), Image.LANCZOS).save(dst, quality=82, method=6)
