# Measures where each box icon's visible pixels sit in its 40x30 cell and writes data/sprite-centers.json,
# so a sprite shown on its own in a frame (the Catch rate tab) can be moved to the frame's centre.
# The game's icons stand on the bottom of the cell, so most look 2 to 8 sprite pixels low when centred as a cell.
#
# Each entry is the move that centres the visible pixels, in half sprite pixels (x then y; negative = left/up):
#   sheet    data/box-icons.png, 650 cells in sheet order (dex number - 1; the shiny sheet has the same shapes)
#   gen5     data/gen5-icons.png, the same for the Gen 5 icons
#   unknown  data/unknown-icon.png, the "?" icon
#   costume  data/costume-icons.png, in COSTUME_ICONS order
# Run again whenever one of those images changes:  python3 src/build-sprite-centers.py
import json
import os

from PIL import Image

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 40, 30


def shifts(path, count, cols):
    alpha = Image.open(os.path.join(here, 'data', path)).convert('RGBA').split()[3]
    out = []
    for i in range(count):
        x, y = (i % cols) * W, (i // cols) * H
        box = alpha.crop((x, y, x + W, y + H)).getbbox()
        # centre of the cell minus centre of the visible box, doubled so it stays a whole number
        out += [W - box[0] - box[2], H - box[1] - box[3]] if box else [0, 0]
    return out


costume_cells = Image.open(os.path.join(here, 'data', 'costume-icons.png')).size[0] // W
data = {'sheet': shifts('box-icons.png', 650, 25), 'gen5': shifts('gen5-icons.png', 650, 25), 'unknown': shifts('unknown-icon.png', 1, 1),
        'costume': shifts('costume-icons.png', costume_cells, costume_cells)}
with open(os.path.join(here, 'data', 'sprite-centers.json'), 'w', encoding='utf-8') as f:
    json.dump(data, f, separators=(',', ':'))
    f.write('\n')
moved = sum(1 for i in range(0, len(data['sheet']), 2) if data['sheet'][i] or data['sheet'][i + 1])
print(f'wrote data/sprite-centers.json: {moved} of 650 sheet icons are off centre')
