# Makes the Gen 5 box icon sheets: data/gen5-icons.png (normal) and data/gen5-shiny-icons.webp (shiny), laid out
# exactly like data/box-icons.png (25 per row, 40x30 cells, dex number N at index N-1, the "?" icon at 649).
# These are the DS icons PokeMMO itself shows in the PC box, taken from a Pokémon Black/White ROM:
# a/0/0/7 holds the 3 shared icon palettes (file 0) and two 32x32 frames per species (file 7 + 2*dex).
# Which of the 3 palettes a species uses isn't in that NARC; PALETTE below holds it, one digit per dex number
# (1-493 from pret/pokeplatinum's res/pokemon/*/data.json icon_palette, 494-649 from BluRosie/hgss-monexpansion's
# data/iconpalettetable.s, which ports the Black/White icons; the two agree on 1-493).
# The DS has no shiny icons. PokeMMO draws its own; here each icon colour is matched to the nearest colour of the
# battle sprite's normal palette and moved by the same amount that colour moves in the shiny palette
# (file 20*dex + 19). Close to the game, not exact.
# An icon sits like the costume icons (src/build-costume-icons.py): at (2,2) in a 36x36 square, 3 rows cut off the top.
# Usage: python3 build-gen5-icons.py <Black or White .nds> data/box-icons.png <out.png> <out-shiny.webp> [<check.png>]
import importlib.util, os, sys
from PIL import Image

spec = importlib.util.spec_from_file_location('cos', os.path.join(os.path.dirname(__file__), 'build-costume-icons.py'))
cos = importlib.util.module_from_spec(spec); spec.loader.exec_module(cos)
W, H, COLS, N, TOP = 40, 30, 25, 649, 3
PALETTE = ''.join('''1110000221101220002100222022222222002100221000002221112120000022202011122111000000122222222222221220
0011122122110010000220121022002220000002201000002201111112222222001022000122002001221111221110022200
0010222002001200200220000200000002122111110201010111010000002222020211111102200111201122111102221200
2222220010000201200201010211111100021000001020002001000010002022000010220000220022010011110022000022
0000010001111000000100022222010202200100000002221102001000110010210211022010220000220000000100111000
0022222200112200000000000000000111220101111001111011000102100102200110000222111020001100000000001100
0000022221120000120200000010212022200021102202012'''.split())


def nclr(d):
    o = d.find(b'TTLP')
    size, off = int.from_bytes(d[o + 16:o + 20], 'little'), int.from_bytes(d[o + 20:o + 24], 'little')
    raw = d[o + 8 + off:o + 8 + off + size]
    out = []
    for i in range(0, len(raw), 2):
        c = raw[i] | raw[i + 1] << 8
        out.append(((c & 31) * 255 // 31, ((c >> 5) & 31) * 255 // 31, ((c >> 10) & 31) * 255 // 31))
    return out


def icon_px(icons, dex, frame=0):
    """The 32x32 icon as palette numbers (0 = clear)."""
    g = icons[7 + 2 * dex]
    o = g.find(b'RAHC')
    size = int.from_bytes(g[o + 24:o + 28], 'little')
    data = g[o + 0x20:o + 0x20 + size]
    px = [[0] * 32 for _ in range(32)]
    for i in range(1024):
        j = i + 1024 * frame
        v = (data[j // 2] >> (4 * (j % 2))) & 15
        t, r, c = i // 64, (i % 64) // 8, i % 8
        px[(t // 4) * 8 + r][(t % 4) * 8 + c] = v
    return px


def d2(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2


def main(rom, box_sheet, out, out_shiny, check=None):
    icons = cos.narc(cos.nds_file(rom, 'a/0/0/7'))
    sprites = cos.narc(cos.nds_file(rom, 'a/0/0/4'))
    pals = nclr(icons[0])
    rows = (N + 1 + COLS - 1) // COLS
    sheet = Image.new('RGBA', (W * COLS, H * rows))
    shiny = Image.new('RGBA', (W * COLS, H * rows))
    for dex in range(1, N + 1):
        px = icon_px(icons, dex)
        normal, shin = nclr(sprites[20 * dex + 18])[1:16], nclr(sprites[20 * dex + 19])[1:16]
        used = {}
        for row in px:
            for v in row:
                if v: used[v] = used.get(v, 0) + 1
        p = int(PALETTE[dex - 1])
        # shiny colour per palette number
        sh = {}
        for v in used:
            c = pals[16 * p + v]
            k = min(range(15), key=lambda k: d2(c, normal[k]))
            if normal[k] == shin[k] or d2(c, normal[k]) > 60 ** 2:
                sh[v] = c
            else:
                sh[v] = tuple(max(0, min(255, c[i] + shin[k][i] - normal[k][i])) for i in range(3))
        i = dex - 1
        x0, y0 = (i % COLS) * W + 2, (i // COLS) * H
        for y in range(TOP - 2, 32):
            for x in range(32):
                v = px[y][x]
                if v and 0 <= y + 2 - TOP < H:
                    sheet.putpixel((x0 + x + 2 - 2, y0 + y + 2 - TOP), pals[16 * p + v] + (255,))
                    shiny.putpixel((x0 + x + 2 - 2, y0 + y + 2 - TOP), sh[v] + (255,))
    # the "?" icon from the Gen 7 sheet
    q = Image.open(box_sheet).convert('RGBA').crop(((N % COLS) * W, (N // COLS) * H, (N % COLS + 1) * W, (N // COLS + 1) * H))
    sheet.paste(q, ((N % COLS) * W, (N // COLS) * H)); shiny.paste(q, ((N % COLS) * W, (N // COLS) * H))
    sheet.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out, optimize=True)
    shiny.save(out_shiny, lossless=True, quality=100, method=6)
    if check:  # gen7 | gen5 | gen5 shiny | gen7 shiny, side by side, for looking over
        g7 = Image.open(box_sheet).convert('RGBA')
        g7s = Image.open(os.path.join(os.path.dirname(box_sheet), 'shiny-icons.webp')).convert('RGBA')
        im = Image.new('RGBA', (W * 4 * 10, H * ((N + 9) // 10)), (200, 205, 210, 255))
        for i in range(N):
            box = ((i % COLS) * W, (i // COLS) * H, (i % COLS + 1) * W, (i // COLS + 1) * H)
            for k, s in enumerate((g7, sheet, shiny, g7s)):
                im.alpha_composite(s.crop(box), ((i % 10) * W * 4 + k * W, (i // 10) * H))
        im.save(check)


if __name__ == '__main__':
    main(*sys.argv[1:6])
