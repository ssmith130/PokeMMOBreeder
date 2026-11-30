# Makes data/shiny-icons.webp: the shiny box icons, laid out exactly like data/box-icons.png (25 per row,
# 40x30 cells, dex number N at index N-1). Shiny icons come from msikma/pokesprite (pokemon-gen7x, the same
# Gen 7 icons on a 68x56 canvas, with "regular" and "shiny" folders). Each icon sits at (14, 25) on that canvas.
# Only the pixels the shiny icon recolours are taken from it; every other pixel stays as in box-icons.png,
# so outlines and shading match the normal sheet.
# Usage: python3 build-shiny-sprites.py <regular dir> <shiny dir> data/box-icons.png data/shiny-icons.webp
# (<dir>/<dex>.png, 1..649; fetch them by slug from pokesprite's data/pokemon.json)
import sys
from PIL import Image

reg_dir, shiny_dir, sheet_path, out = sys.argv[1:5]
W, H, COLS, N = 40, 30, 25, 649
OFFSETS = {25: (16, 24)}  # pokesprite's Pikachu sits 2px right, 1px up
sheet = Image.open(sheet_path).convert('RGBA')
res = sheet.copy()
for n in range(1, N + 1):
    ox, oy = OFFSETS.get(n, (14, 25))
    reg = Image.open(f'{reg_dir}/{n}.png').convert('RGBA').crop((ox, oy, ox + W, oy + H))
    shi = Image.open(f'{shiny_dir}/{n}.png').convert('RGBA').crop((ox, oy, ox + W, oy + H))
    i = n - 1
    x0, y0 = (i % COLS) * W, (i // COLS) * H
    rp, sp, cp = reg.load(), shi.load(), res.load()
    for y in range(H):
        for x in range(W):
            a = cp[x0 + x, y0 + y]
            if a[3] and rp[x, y] != sp[x, y] and sp[x, y][3]:
                cp[x0 + x, y0 + y] = sp[x, y][:3] + (a[3],)
res.save(out, lossless=True, quality=100, method=6)  # lossless WebP: ~1/3 the size of a PNG
