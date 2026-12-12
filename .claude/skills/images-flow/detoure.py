# Détoure une image de Flow : le fond blanc relié aux bords devient transparent.
# Usage : python -I detoure.py <source> <destination.webp>  (quelques secondes par image)
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
src,dst=sys.argv[1],sys.argv[2]
im=Image.open(src).convert('RGB'); w,h=im.size
r,g,b=[c.point(lambda v:255 if v>232 else 0) for c in im.split()]
fill=ImageChops.multiply(ImageChops.multiply(r,g),b)
for p in [(0,0),(w-1,0),(0,h-1),(w-1,h-1),(w//2,0),(w//2,h-1),(0,h//2),(w-1,h//2)]:
  if fill.getpixel(p)==255: ImageDraw.floodfill(fill,p,128)
bgm=fill.point(lambda v:255 if v==128 else 0).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
out=im.convert('RGBA'); out.putalpha(ImageChops.invert(bgm)); out.save(dst,quality=86,method=6)
