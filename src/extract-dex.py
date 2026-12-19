"""Builds data/dex.json (the Pokédex tab's wild locations) from PokeMMO Hub's monster.json.

    python3 src/extract-dex.py path/to/monster.json [data/shiny-wars-2026.json]

monster.json is src/data/pokemmo/monster.json in github.com/PokeMMO-Tools/pokemmo-hub (game data dumped
from the PokeMMO client, one entry per floor or part of an area, per season). The game's Pokédex
"Wild Locations" tab shows one row per area instead, so this script folds the parts together the same way:
the levels are the lowest and highest of all parts, and each time of day shows the lowest and highest
chance over every part of the area (a part without the Pokémon, or without that kind of encounter, counts as 0).
That is why Clefairy shows "0–1%" for the Mt. Moon horde (only B2F has it) and "0–10%" in Mt. Coronet's caves
(the grassy mountainsides are parts of Mt. Coronet too); checked against the game's Clefairy page.

Output (kept small, it is inlined into the page):
  regions: region names, in the game's order
  kinds:   encounter kinds ("Grass", "Cave", ...)
  places:  [region index, area name, [its parts, when it has some]]
  mons:    { dex number: [row, ...] }, a row being
           [kind, flag, place, min level, max level, seasons, floors, morning, day, night]
           floors: 0, or for an area made of parts, the row part by part:
           [[index into the place's parts, min level, max level, morning, day, night (, hordes out of 100%)], ...]
           flag: 0 normal, 1 horde of 3, 2 horde of 5, 3 Sweet Scent, 4 Lure, 5 special, 6 Honey Tree
           seasons: bit mask, 1 Spring, 2 Summer, 4 Autumn, 8 Winter
           morning/day/night: a chance in %, or [low, high], or null for "--", or a word ("Lure", "Special", "???")
           Horde rows add three more cells: the same chances out of the hordes only (the game's horde chances
           are a share of all encounters, and the hordes of a spot add up to 5%), for the "out of 100%" switch.
  info:    { dex number: [EVs, items] } for every Pokémon met in the wild, for the Encounters filters:
           EVs the six EVs it gives when beaten as a string ("000002" = 2 Speed, HP Atk Def SpA SpD Spe),
           items what it can hold in the wild (the game's names, without the hub's "(Bug)"/"(EVO)" notes)
  tiers:   { dex number: Shiny Wars tier 0-7 } from data/shiny-wars-2026.json (the event's tier chart names one
           Pokémon per evolution line; every Pokémon of the line gets its tier, babies included, but a Pokémon the
           chart names itself keeps its own: Shedinja is tier 0, the rest of Nincada's line tier 2). Pokémon the
           chart leaves out (legendaries, mythicals) are untiered and not listed.
  tierInfo: { source, points per tier }
"""
import json
import re
import sys

SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter']
REGIONS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova']
FLAGS = {0: 0, 512: 1, 1024: 2, 2560: 3, 256: 4, 64: 5, 32: 6}
TIMES = ['rarity_morning', 'rarity_day', 'rarity_night']


def pct(v):
    return float(v[:-1]) if v.endswith('%') else None


def num(x):
    x = round(x, 2)
    return int(x) if x == int(x) else x


def part_order(name):
    # 1F, 2F... then basements B1F, B2F..., then rooms, then other names; numbers in number order (#2 before #10)
    import re
    nat = tuple((0, int(t), '') if t.isdigit() else (1, 0, t) for t in re.findall(r'\d+|\D+', name))
    m = re.match(r'^(B?)(\d+)F', name)
    if m:
        return (0 if not m.group(1) else 1, int(m.group(2)), nat)
    return (2 if name.startswith('Room ') else 3, 0, nat)


# the chart's names that differ from the game data's
TIER_NAMES = {'Nidoran [M]': 'Nidoran\u2642', 'Nidoran [F]': 'Nidoran\u2640'}


def shiny_tiers(mons, path):
    chart = json.load(open(path, encoding='utf-8'))
    ids = {m['name']: m['id'] for m in mons if m['id'] <= 649}
    tier, named = {}, set()
    for t, names in enumerate(chart['tiers']):
        for n in names:
            i = ids[TIER_NAMES.get(n, n)]
            tier[i] = t
            named.add(i)
    edges = [(m['id'], e['id']) for m in mons if m['id'] <= 649 for e in m.get('evolutions') or [] if e['id'] <= 649]
    # down the line first (Charmander's tier to Charmeleon and Charizard), then up to babies (Pikachu's to Pichu)
    for down in (True, False):
        changed = True
        while changed:
            changed = False
            for a, b in edges:
                src, dst = (a, b) if down else (b, a)
                if src in tier and dst not in tier and dst not in named:
                    tier[dst] = tier[src]
                    changed = True
    return {str(i): t for i, t in sorted(tier.items())}, {'source': chart['source'], 'points': chart['points']}


# Area names the hub's data spells oddly, as the game shows them
AREA_NAMES = {"Diglett'S Cave": "Diglett's Cave", 'Cave Of Origin': 'Cave of Origin', 'SLOWPOKE Well': 'Slowpoke Well'}


def main(path, tiers_path='data/shiny-wars-2026.json'):
    mons = json.load(open(path, encoding='utf-8'))
    for m in mons:
        for l in m.get('locations') or []:
            name = l['location_name']
            if name in AREA_NAMES:
                l['location_name'] = AREA_NAMES[name]
                l['location_name_full'] = AREA_NAMES[name] + l['location_name_full'][len(name):]
    # The parts (floors, rooms, sides) of each area, and what the hordes of each part add up to.
    parts, horde_sum = {}, {}
    for m in mons:
        for l in m.get('locations') or []:
            parts.setdefault((l['region_name'], l['location_name']), set()).add(l['location_id'])
            if FLAGS[l['rarity_flags']] in (1, 2):
                for s in (SEASONS if l['season'] == 'Any' else [l['season']]):
                    sums = horde_sum.setdefault((l['region_name'], l['location_name'], l['location_id'], l['type'], s), [0.0, 0.0, 0.0])
                    for i, t in enumerate(TIMES):
                        if l[t].endswith('%'):
                            sums[i] += float(l[t][:-1])
    # location_id is only unique inside an area (257 is Mt. Moon 1F and a part of other areas too), so parts
    # are always looked up with their region and area.
    # Each part's short name ("B1F", "main" for the area itself). Some areas have rooms the data gives one
    # name (Seafloor Cavern, the Johto Safari Zone's zones, Relic Castle's B3F rooms): those are numbered in
    # id order, "Room 1", "Room 2" or "B3F #1", "B3F #2", so every room still gets its own row.
    # Rooms the data calls "???" (Lost Cave, Turnback Cave) count as unnamed: "Room 1", "Room 2"...
    pid_name, area_parts = {}, {}
    ids = {}
    for m in mons:
        for l in m.get('locations') or []:
            key = (l['region_name'], l['location_name'])
            ids.setdefault(key, {})[l['location_id']] = l['location_name_full'][len(l['location_name']):].strip(' ()').replace('???', '') or 'main'
    for key, by_id in ids.items():
        same = {}
        for pid in sorted(by_id):
            same.setdefault(by_id[pid], []).append(pid)
        for name, pids in same.items():
            for k, pid in enumerate(pids):
                if len(pids) == 1:
                    pid_name[key + (pid,)] = name
                else:
                    pid_name[key + (pid,)] = f'Room {k + 1}' if name == 'main' else f'{name} #{k + 1}'
        area_parts[key] = sorted({pid_name[key + (pid,)] for pid in by_id}, key=part_order)
    kinds, places, out = [], [], {}
    for m in mons:
        locs = m.get('locations') or []
        if not locs:
            continue
        rows = {}   # (region, area, kind, flag, season) -> {part: [m, d, n]}, levels, words
        order = []
        for l in locs:
            flag = FLAGS[l['rarity_flags']]
            for s in (SEASONS if l['season'] == 'Any' else [l['season']]):
                key = (l['region_name'], l['location_name'], l['type'], flag, s)
                if key not in rows:
                    rows[key] = {'parts': {}, 'plv': {}, 'lv': [l['min_level'], l['max_level']], 'word': [None, None, None]}
                    order.append(key)
                r = rows[key]
                r['lv'] = [min(r['lv'][0], l['min_level']), max(r['lv'][1], l['max_level'])]
                plv = r['plv'].setdefault(l['location_id'], [l['min_level'], l['max_level']])
                r['plv'][l['location_id']] = [min(plv[0], l['min_level']), max(plv[1], l['max_level'])]
                p = r['parts'].setdefault(l['location_id'], [0.0] * 6)
                sums = horde_sum.get((l['region_name'], l['location_name'], l['location_id'], l['type'], s))
                for i, t in enumerate(TIMES):
                    v = l[t]
                    if v.endswith('%'):
                        p[i] += float(v[:-1])   # Unown: its letters add up
                        if sums and sums[i]:
                            p[3 + i] += float(v[:-1]) * 100 / sums[i]
                    elif v != '--':
                        r['word'][i] = v
        # Fold each area into one row per season, then merge seasons that read the same.
        merged = {}
        morder = []
        for key in order:
            region, area, kind, flag, season = key
            r = rows[key]
            every = parts[(region, area)]
            cells = []
            for i in range(6 if flag in (1, 2) else 3):
                if r['word'][i % 3]:
                    cells.append(r['word'][i % 3])
                    continue
                vals = [r['parts'].get(pid, [0] * 6)[i] for pid in every]
                hi, lo = max(vals), min(vals)
                cells.append(None if hi == 0 else num(hi) if lo == hi else [num(lo), num(hi)])
            if all(c is None for c in cells[:3]):
                continue
            # Floor by floor, for areas made of parts: [part index, min level, max level, cells...] for each part
            # it is on (parts with the same name, like two "Cave" rooms, read as one: their highest chance).
            names = area_parts[(region, area)]
            split = 0
            if len(names) > 1:
                split = []
                for ni, name in enumerate(names):
                    pids = [pid for pid in r['parts'] if pid_name[(region, area, pid)] == name]
                    if not pids:
                        continue
                    pc = []
                    for i in range(len(cells)):
                        if r['word'][i % 3]:
                            pc.append(r['word'][i % 3])
                            continue
                        v = max(r['parts'][pid][i] for pid in pids)
                        pc.append(None if v == 0 else num(v))
                    if all(c is None for c in pc[:3]):
                        continue
                    split.append([ni, min(r['plv'][pid][0] for pid in pids), max(r['plv'][pid][1] for pid in pids)] + pc)
            if kind not in kinds:
                kinds.append(kind)
            pk = [REGIONS.index(region), area]
            if pk not in places:
                places.append(pk)
            sig = json.dumps([kinds.index(kind), flag, places.index(pk), r['lv'], split, cells])
            if sig not in merged:
                merged[sig] = 0
                morder.append(sig)
            merged[sig] |= 1 << SEASONS.index(season)
        out_rows = []
        for sig in morder:
            k, f, p, lv, split, cells = json.loads(sig)
            out_rows.append([k, f, p, lv[0], lv[1], merged[sig], split] + cells)
        # Game order: by region (Kanto, Johto, Hoenn, Sinnoh, Unova), then as the data lists them.
        out_rows.sort(key=lambda r: places[r[2]][0])
        out[str(m['id'])] = out_rows
    # an area made of parts lists them: [region, area, [part, ...]]
    for p in places:
        names = area_parts[(REGIONS[p[0]], p[1])]
        if len(names) > 1:
            p.append(names)
    info = {}
    for m in mons:
        k = str(m['id'])
        if k not in out or k in info:
            continue
        y = m.get('yields') or {}
        evs = ''.join(str(y.get('ev_' + st, 0)) for st in ('hp', 'attack', 'defense', 'sp_attack', 'sp_defense', 'speed'))
        items = []
        for it in m.get('held_items') or []:
            name = re.sub(r'\s*\(.*$', '', it['name']).strip()
            if name and name not in items:
                items.append(name)
        info[k] = [evs, items] if items else [evs]
    data = {'source': 'PokeMMO Hub (github.com/PokeMMO-Tools/pokemmo-hub), dumped from the PokeMMO client',
            'regions': REGIONS, 'kinds': kinds, 'places': places, 'mons': out, 'info': info}
    data['tiers'], data['tierInfo'] = shiny_tiers(mons, tiers_path)
    sys.stdout.write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main(*sys.argv[1:3])
