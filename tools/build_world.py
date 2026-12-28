#!/usr/bin/env python3
"""The map of all regions at once: data/world.json and one picture per region in data/world/.

    python3 tools/build_world.py TILES

TILES holds the folders vanilla-1.9.07b and msc-1.9.07b with at least the tiles of zoom -4 and the region.json files.
Needs Pillow. The layout is computed: regions keep their rough place in the world, gates come as close together as they can,
and nothing overlaps. The same input gives the same layout."""
import concurrent.futures, hashlib, json, math, pathlib, random, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCALE = 16  # map units per pixel of zoom -4
VANILLA = ('white', 'yellow', 'red')
# Rough centers in thousands of map units, y grows upwards. Late versions of a region take the place of the early one.
PLACE = {'SU': (0, 0), 'HI': (45, 5), 'DS': (20, -25), 'GW': (85, -20), 'SL': (150, -15), 'SH': (100, 12), 'CC': (50, 38), 'SI': (5, 50), 'LF': (-45, 15), 'SB': (25, -65), 'UW': (105, 52),
         'SS': (115, 98), 'VS': (80, -48), 'OE': (-70, -35), 'MS': (165, -62), 'LC': (60, 105), 'HR': (45, -100)}
SAME = {'LM': 'SL', 'DM': 'MS', 'RM': 'SS', 'CL': 'SH', 'UG': 'DS'}
MARGIN, TITLE = 2500, 5200  # free space around a region, and above it for its name


def boxes_and_gates(slug, drawn):
    """The box of each region: its rooms and everything on its picture."""
    rooms = json.loads((ROOT / f'data/index/{slug}.json').read_text())['rooms']
    box, gates = {}, {}
    for name, region, x1, y1, x2, y2, tags in rooms:
        if name.startswith('OffScreen'):
            continue
        b = box.setdefault(region, [x1, y1, x2, y2])
        box[region] = [min(b[0], x1), min(b[1], y1), max(b[2], x2), max(b[3], y2)]
        if 'gate' in tags:
            gates.setdefault(name.upper(), []).append((region, (x1 + x2) / 2, (y1 + y2) / 2))
    for region, p in drawn.items():
        b = box[region]
        box[region] = [min(b[0], p[0]), min(b[1], p[1]), max(b[2], p[2]), max(b[3], p[3])]
    return box, [g for g in gates.values() if len(g) == 2 and g[0][0] != g[1][0]]


def solve(box, gates, start, heat, steps, seed=7):
    rnd, names = random.Random(seed), sorted(box)
    size = {r: (b[2] - b[0] + MARGIN, b[3] - b[1] + MARGIN + TITLE) for r, b in box.items()}
    pos = dict(start)  # the lower left corner of each region
    links = {r: [] for r in names}
    for (a, ax, ay), (b, bx, by) in gates:
        links[a].append((ax - box[a][0], ay - box[a][1], b, bx - box[b][0], by - box[b][1]))
        links[b].append((bx - box[b][0], by - box[b][1], a, ax - box[a][0], ay - box[a][1]))

    def cost(r, p):
        total = 0
        for ax, ay, o, bx, by in links[r]:
            total += math.hypot(p[0] + ax - pos[o][0] - bx, p[1] + ay - pos[o][1] - by)
        w, h = size[r]
        total += 0.35 * math.hypot(p[0] - start[r][0], p[1] - start[r][1])
        for o in names:
            if o != r:
                ow, oh = size[o]
                x = min(p[0] + w, pos[o][0] + ow) - max(p[0], pos[o][0])
                y = min(p[1] + h, pos[o][1] + oh) - max(p[1], pos[o][1])
                if x > 0 and y > 0:
                    total += 20000 + 12 * min(x, y)
        return total

    best, now = None, 0
    for i in range(steps):
        t = heat * (1 - i / steps) ** 2 + 1
        r = names[rnd.randrange(len(names))]
        old = pos[r]
        if rnd.random() < 0.06:  # two regions change places
            o = names[rnd.randrange(len(names))]
            if o == r:
                continue
            was, po = cost(r, old) + cost(o, pos[o]), pos[o]
            pos[r], pos[o] = po, old
            d = cost(r, pos[r]) + cost(o, pos[o]) - was
            if d > 0 and rnd.random() > math.exp(-d / t):
                pos[r], pos[o] = old, po
        else:
            step = max(150, 30000 * (1 - i / steps) ** 2) if heat > 5000 else max(150, 9000 * (1 - i / steps) ** 2)
            new = (old[0] + rnd.gauss(0, step), old[1] + rnd.gauss(0, step))
            d = cost(r, new) - cost(r, old)
            if d <= 0 or rnd.random() < math.exp(-d / t):
                pos[r] = new
    return pos


def overlaps(box, pos):
    out, names = [], sorted(box)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            wa, ha, wb, hb = box[a][2] - box[a][0], box[a][3] - box[a][1], box[b][2] - box[b][0], box[b][3] - box[b][1]
            if pos[a][0] < pos[b][0] + wb and pos[b][0] < pos[a][0] + wa and pos[a][1] < pos[b][1] + hb + TITLE * 0.8 and pos[b][1] < pos[a][1] + ha + TITLE * 0.8:
                out.append(a + '/' + b)
    return out


def corner(box, r, center):
    return center[0] - (box[r][2] - box[r][0]) / 2, center[1] - (box[r][3] - box[r][1]) / 2


def layout(slug, drawn, base=None, seed=7):
    """Places of the regions of one slugcat. With base (centers from the first slugcat) they stay close to those."""
    box, gates = boxes_and_gates(slug, drawn)
    def start(r):
        x, y = PLACE[SAME.get(r, r)]
        return corner(box, r, base and (base.get(r) or base.get(SAME.get(r))) or (x * 1000, y * 1000))
    pos = solve(box, gates, {r: start(r) for r in box}, 3000 if base else 30000, 60000 if base else 120000, seed)
    length = sum(math.hypot(pos[a][0] + ax - box[a][0] - pos[b][0] - bx + box[b][0], pos[a][1] + ay - box[a][1] - pos[b][1] - by + box[b][1]) for (a, ax, ay), (b, bx, by) in gates)
    return box, pos, len(overlaps(box, pos)), length


def layouts(slugs, drawn):
    with concurrent.futures.ProcessPoolExecutor(6) as pool:
        box, pos, *_ = min(pool.map(layout, [slugs[0]] * 6, [drawn[slugs[0]]] * 6, [None] * 6, range(6)), key=lambda x: x[2:])
        base = {r: (pos[r][0] + (box[r][2] - box[r][0]) / 2, pos[r][1] + (box[r][3] - box[r][1]) / 2) for r in box}
        done = dict(zip(slugs, [(box, pos)] + [x[:2] for x in pool.map(layout, slugs[1:], [drawn[s] for s in slugs[1:]], [base] * (len(slugs) - 1))]))
    for slug, (box, pos) in done.items():
        assert not overlaps(box, pos), (slug, overlaps(box, pos))
    # What to add to a room's place in its region to get its place in the world.
    return {slug: {r: [round(pos[r][0] - box[r][0]), round(pos[r][1] - box[r][1])] for r in sorted(box)} for slug, (box, pos) in done.items()}


def stitch(tiles, slug, region):
    folder = lambda s: tiles / ('vanilla-1.9.07b' if s in VANILLA else 'msc-1.9.07b') / s / region.lower()
    info = json.loads((folder(slug) / 'region.json').read_text())
    source = folder(info.get('copyingrooms', slug)) / '-4'
    parts = {tuple(int(n) for n in p.stem.split('_')): p for p in source.glob('*.png')}
    x0, y0 = min(x for x, _ in parts), min(y for _, y in parts)
    x1, y1 = max(x for x, _ in parts) + 1, max(y for _, y in parts) + 1
    whole = Image.new('RGBA', ((x1 - x0) * 256, (y1 - y0) * 256))
    for (x, y), p in parts.items():
        whole.paste(Image.open(p).convert('RGBA'), ((x - x0) * 256, (y - y0) * 256))
    l, t, r, b = whole.getbbox()
    left, top = x0 * 256 + l, y0 * 256 + t
    return whole.crop((l, t, r, b)), [left * SCALE, -(top + b - t) * SCALE, (left + r - l) * SCALE, -top * SCALE], info['bgcolor']


def main(tiles):
    slugs = list(json.loads((ROOT / 'slugcats.json').read_text()))
    slugs.sort(key=lambda s: s != 'white')
    folder, world = ROOT / 'data/world', {}
    folder.mkdir(exist_ok=True)
    kept, jobs = set(), [(slug, region) for slug in slugs for region in json.loads((ROOT / 'slugcats.json').read_text())[slug]['regions']]

    def draw(job):
        picture, box, color = stitch(tiles, *job)
        name = f'{job[1].lower()}-{hashlib.sha1(picture.tobytes()).hexdigest()[:8]}'
        if name not in kept:
            kept.add(name)
            picture.save(folder / f'{name}.webp', quality=70, method=4)
        return name, box, color

    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        pictures = dict(zip(jobs, pool.map(draw, jobs)))
    drawn = {slug: {r: box for (s, r), (_, box, _) in pictures.items() if s == slug} for slug in slugs}
    places = layouts(slugs, drawn)
    for (slug, region), (name, box, color) in sorted(pictures.items(), key=lambda x: slugs.index(x[0][0])):
        world.setdefault(slug, {})[region] = {'at': places[slug][region], 'image': name, 'box': box, 'color': color}
    for old in folder.glob('*.webp'):
        if old.stem not in kept:
            old.unlink()
    lines = ',\n'.join(f'  {json.dumps(s)}: {{\n' + ',\n'.join(f'    {json.dumps(r)}: {json.dumps(v)}' for r, v in rs.items()) + '\n  }' for s, rs in world.items())
    (ROOT / 'data/world.json').write_text('{\n' + lines + '\n}\n')
    print(len(kept), 'pictures')


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
