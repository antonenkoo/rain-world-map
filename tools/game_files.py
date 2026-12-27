"""Where the camera screens of the map rooms are in an installed copy of the game."""
import glob, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASES = ['world', 'mods/moreslugcats/world']  # Downpour versions replace the originals, file by file


def screens(game):
    """{(room, camera): (picture path, x, y)}: x, y is the top left corner of the screen inside the room on the map."""
    names, size = {}, {}
    for p in sorted(glob.glob(f'{ROOT}/data/index/*.json')):
        for name, _, x0, y0, x1, y1, *_ in json.load(open(p, encoding='utf-8'))['rooms']:
            names[name.upper()] = name
            w, h = size.get(name, (0, 0))
            size[name] = max(w, x1 - x0), max(h, y1 - y0)
    texts, pictures = {}, {}
    for base in BASES:
        for folder in ('*-rooms', 'gates'):
            for path in glob.glob(f'{game}/{base}/{folder}/*.txt'):
                texts[os.path.basename(path)[:-4].upper()] = path
            for path in glob.glob(f'{game}/{base}/{folder}/*_[0-9]*.png'):
                stem, camera = os.path.basename(path)[:-4].rsplit('_', 1)
                if camera.isdigit() and stem.upper() in names:
                    pictures[stem.upper(), int(camera)] = path
    out = {}
    for (key, camera), path in sorted(pictures.items()):
        if key not in texts:
            continue
        lines = open(texts[key], encoding='utf-8-sig', errors='replace').read().split('\n')
        cams = [tuple(float(v) for v in c.split(',')) for c in lines[3].strip().split('|')]
        if camera > len(cams):
            continue
        x = round(cams[camera - 1][0] - min(c[0] for c in cams))
        y = round(cams[camera - 1][1] - min(c[1] for c in cams))
        name = names[key]
        if x + 683 <= size[name][0] and y + 384 <= size[name][1]:  # a few rooms have unused cameras far outside
            out[name, camera] = path, x, y
    return out
