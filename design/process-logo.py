# Cleans the logo: brightens it, makes the background transparent (keeping
# the white inside the shopping bags), and writes logo.png, mark.png and
# kids.png to the output folder.
# Usage: python3 design/process-logo.py design/logo-source.jpg <out-dir>
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
import numpy as np

src = Image.open(sys.argv[1]).convert('RGB')
out = sys.argv[2]

# 1. Brighten: the source is a slightly faded JPEG.
im = ImageEnhance.Color(src).enhance(1.18)
im = ImageEnhance.Contrast(im).enhance(1.06)
a = np.asarray(im).astype(float)

# 2. Background = near-white region connected to the border (flood fill),
#    so the white inside the shopping bags stays solid.
near_white = (a.min(2) > 232).astype(np.uint8) * 255
m = Image.fromarray(near_white).copy()
for seed in [(0, 0), (m.width - 1, 0), (0, m.height - 1), (m.width - 1, m.height - 1)]:
    ImageDraw.floodfill(m, seed, 128)
bg = np.asarray(m) == 128

# 3. Soft edge: in a 2px band around the background, un-mix white
#    ("colour to alpha") so edges are antialiased, not haloed.
band = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
alpha = np.ones(a.shape[:2])
c2a = ((255 - a) / 255).max(2)
edge = band & ~bg
alpha[edge] = np.clip(c2a[edge] * 1.15, 0, 1)
alpha[bg] = 0
rgb = a.copy()
safe = np.maximum(alpha, 1e-3)[..., None]
rgb[edge] = np.clip((a[edge] - 255 * (1 - safe[edge])) / safe[edge], 0, 255)

rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
full = Image.fromarray(rgba, 'RGBA')
full.save(f'{out}/logo-full-raw.png')

def trim(img, pad=6):
    bbox = img.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))

trim(full).save(f'{out}/logo.png', optimize=True)
# Mark: illustration + rainbow, no wordmark.
trim(full.crop((0, 0, full.width, 424))).save(f'{out}/mark.png', optimize=True)
# Kids only (for icons): above the rainbow.
trim(full.crop((150, 20, 520, 392)), pad=2).save(f'{out}/kids.png', optimize=True)
