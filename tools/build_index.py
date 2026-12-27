#!/usr/bin/env python3
"""Build data/index/<slugcat>.json from the published region.json files and an installed copy of the game.

    python3 tools/build_index.py "<game>/RainWorld_Data/StreamingAssets" --cache <folder>

Only facts are written: names, positions, links and gate karma. No game text or art.
"""
import argparse, collections, concurrent.futures, glob, json, os, re, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAGS = {'SHELTER': 'shelter', 'ANCIENTSHELTER': 'shelter', 'GATE': 'gate', 'SCAVOUTPOST': 'toll', 'SCAVTRADER': 'trader', 'SWARMROOM': 'swarm'}


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def fetch(url, cache):
    path = os.path.join(cache, re.sub(r'\W+', '_', url.split('githubusercontent.com/')[1]) + '.json')
    if not os.path.exists(path):
        body = urllib.request.urlopen(url, timeout=60).read()
        json.loads(body)
        with open(path, 'wb') as f:
            f.write(body)
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def world_links(game):
    """Pairs of rooms the game itself links. Merged files win over the originals they replace."""
    links = set()
    for base in ('world', 'mods/moreslugcats/world', 'mergedmods/world'):
        for path in glob.glob(f'{game}/{base}/*/world_*.txt'):
            section = None
            for line in open(path, encoding='utf-8-sig', errors='replace'):
                line = line.strip()
                if line in ('ROOMS', 'CONDITIONAL LINKS'):
                    section = line
                elif line.startswith('END '):
                    section = None
                elif section == 'ROOMS' and ' : ' in line:
                    room, targets = (line.split(' : ') + [''])[:2]
                    links |= {frozenset((room.upper(), t.strip().upper())) for t in targets.split(',') if t.strip() and t.strip() != 'DISCONNECTED'}
                elif section == 'CONDITIONAL LINKS' and ' : ' in line:
                    part = [p.strip() for p in line.split(' : ')]
                    if len(part) == 4:
                        links.add(frozenset((part[1].upper(), part[3].upper())))
    return links


def gate_locks(game):
    locks = {}
    for path in ('world/gates/locks.txt', 'mergedmods/world/gates/locks.txt'):
        if os.path.exists(f'{game}/{path}'):
            for line in open(f'{game}/{path}', encoding='utf-8-sig'):
                part = [p.strip() for p in line.split(':')]
                if len(part) >= 3:
                    locks[part[0].upper()] = part[1:3]
    return locks


def room_origins(game, names):
    """For a point (x, y) in game pixels: map x = room left + dx + x, map y = room top + dy + y.
    -7 and 24 were measured: they fit all 332 placed objects that are alone of their kind in a room."""
    out = {}
    for base in ('world', 'mods/moreslugcats/world'):
        for path in glob.glob(f'{game}/{base}/*-rooms/*.txt') + glob.glob(f'{game}/{base}/gates/*.txt'):
            name = names.get(os.path.basename(path)[:-4].upper())
            if not name:
                continue
            lines = open(path, encoding='utf-8').read().split('\n')
            height = int(re.match(r'\d+\*(\d+)', lines[1])[1])
            cams = [[float(v) for v in c.split(',')] for c in lines[3].strip().split('|')]
            out[name] = [round(-min(c[0] for c in cams) - 7), round(min(c[1] for c in cams) - height * 20 + 24)]
    return dict(sorted(out.items()))


def details(props):
    data = props.get('data')
    return data if isinstance(data, dict) else {}  # a few objects store a bare list


def hidden(props, slug):
    data = details(props)
    names = [n.lower() for n in (props.get('filterToPlayers') or []) + (data.get('availableToPlayers') or [])]
    return slug in names or (props['object'] == 'WhiteToken' and slug != 'spear')


def build(slug, info, sources, cache, layer_of, links, locks, stats):
    rooms, index, edges, items, creatures = [], {}, [], [], []
    gates = collections.defaultdict(list)
    for region in info['regions']:
        get = lambda s: fetch(f'{sources[s]}/{region.lower()}/region.json', cache)
        own = get(slug)
        shape = get(own['copyingrooms']) if 'copyingrooms' in own else own
        boxes = {}
        for f in shape['room_features']:
            name = f['properties']['name']
            xs, ys = zip(*f['geometry']['coordinates'][0])
            boxes[name] = (min(xs), min(ys), max(xs), max(ys))
            if name.lower().startswith('offscreen'):
                continue
            index[region, name.upper()] = len(rooms)
            rooms.append([name, region, *(round(v) for v in boxes[name]), []])
            if name.upper().startswith('GATE_'):
                gates[name.upper()].append(len(rooms) - 1)
        for f in own['roomtag_features']:
            tag, at = TAGS.get(f['properties']['tag']), index.get((region, f['properties']['room'].upper()))
            if tag and at is not None and tag not in rooms[at][6]:
                rooms[at][6].append(tag)

        def near(p):
            return [n for n, b in boxes.items() if b[0] - 25 <= p[0] <= b[2] + 25 and b[1] - 25 <= p[1] <= b[3] + 25]

        overlapping = []
        for f in shape['connection_features']:
            a, b = f['geometry']['coordinates'][0], f['geometry']['coordinates'][-1]
            pairs = [(x, y) for x in near(a) for y in near(b) if x != y]
            if len(pairs) > 1:
                # Rooms overlap on the map here: the game's own links tell which pairs are real.
                pairs = [p for p in pairs if frozenset((p[0].upper(), p[1].upper())) in links]
                if len(pairs) != 1:
                    overlapping.append((pairs, a, b))
                    continue
            elif not pairs:
                stats['orphan'] += 1
            for x, y in pairs:
                if frozenset((x.upper(), y.upper())) not in links:
                    stats['not in game files'] += 1
                edges.append([index[region, x.upper()], index[region, y.upper()], *(round(v) for v in (*a, *b))])

        have = {frozenset(e[:2]) for e in edges}
        for pairs, a, b in overlapping:
            for x, y in pairs:
                ends = [index[region, x.upper()], index[region, y.upper()]]
                if frozenset(ends) not in have:
                    have.add(frozenset(ends))
                    stats['resolved'] += 1
                    edges.append([*ends, *(round(v) for v in (*a, *b))])

        for f in own['placedobject_features']:
            p = f['properties']
            kind = p['object']
            layer = layer_of.get(kind, 'technical')
            at = index.get((region, p['room'].upper()))
            if layer == 'technical' or at is None or hidden(p, slug):
                continue
            data = details(p)
            x, y = f['geometry']['coordinates']
            items.append([kind, at, round(x), round(y), data.get('pearlType') or data.get('tokenString') or ''])
        for f in own['creatures_features']:
            p = f['properties']
            at = index.get((region, p['room'].upper()))
            if at is None:
                continue
            kinds = []
            for c in p['creatures']:
                kinds += c['lineage'] if c.get('is_lineage') else [c['creature']]
            kinds = [k for k in dict.fromkeys(kinds) if k and k.upper() != 'NONE']
            x, y = f['geometry']['coordinates']
            if kinds:
                creatures.append([at, round(x), round(y), kinds])

    # Karma to leave a region through a gate. The two numbers in locks.txt are for the left and the right door,
    # and the side is known from where the region's own passage joins the gate room.
    karma = {}
    door = {}
    for e in edges:
        for room, x in ((e[0], e[2]), (e[1], e[4])):
            door.setdefault(room, x)
    for name, ids in gates.items():
        for i, a in enumerate(ids):
            for b in ids[i + 1:]:
                edges.append([a, b])  # same gate seen from two regions
        for i in ids:
            if name in locks and i in door:
                karma[i] = locks[name][0 if door[i] < (rooms[i][2] + rooms[i][4]) / 2 else 1]
            else:
                stats['gate without karma'] += 1
    return {'rooms': rooms, 'edges': edges, 'gates': karma, 'items': items, 'creatures': creatures}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('game')
    ap.add_argument('--cache', required=True)
    args = ap.parse_args()
    os.makedirs(args.cache, exist_ok=True)
    os.makedirs(f'{ROOT}/data/index', exist_ok=True)
    slugcats = json.loads(read('slugcats.json'))
    sources = dict(re.findall(r'(\w+)": "(https[^"]+)"', read('js/sources.js')))
    layers = json.loads(read('data/layers.json'))
    layer_of = {o: k for k, v in layers.items() for o in v['objects']}
    with concurrent.futures.ThreadPoolExecutor(10) as ex:
        list(ex.map(lambda sr: fetch(f'{sources[sr[0]]}/{sr[1].lower()}/region.json', args.cache),
                    [(s, r) for s in slugcats for r in slugcats[s]['regions']]))
    links, locks = world_links(args.game), gate_locks(args.game)
    print(len(links), 'links and', len(locks), 'gate locks in the game files')
    names = {}
    for slug, info in slugcats.items():
        stats = collections.Counter()
        out = build(slug, info, sources, args.cache, layer_of, links, locks, stats)
        with open(f'{ROOT}/data/index/{slug}.json', 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        names.update({r[0].upper(): r[0] for r in out['rooms']})
        print(slug, {k: len(v) for k, v in out.items()}, dict(stats))
    origins = room_origins(args.game, names)
    with open(f'{ROOT}/data/origins.json', 'w', encoding='utf-8') as f:
        json.dump(origins, f, separators=(',', ':'))
    print(len(origins), 'room origins of', len(names))


if __name__ == '__main__':
    main()
