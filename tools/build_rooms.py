#!/usr/bin/env python3
"""Render camera screens from an installed copy of the game into rooms/<ROOM>_<camera>.webp.

    python3 tools/build_rooms.py "<game>/RainWorld_Data/StreamingAssets" [ROOM ...]      (needs numpy and pillow)

The pictures are game art by Videocult. They are published in antonenkoo/rain-world-rooms, not in this repository.
"""
import functools, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

from game_files import ROOT, screens

GAME = sys.argv[1] if len(sys.argv) > 1 else ''
BASES = ['mods/moreslugcats/world', 'world']


@functools.lru_cache(None)
def image(name):
    for base in ('palettes', 'mods/moreslugcats/palettes'):
        path = f'{GAME}/{base}/{name}.png'
        if os.path.exists(path):
            return np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    return None


@functools.lru_cache(None)
def settings(path):
    out = {}
    if os.path.exists(path):
        for line in open(path, encoding='utf-8-sig', errors='replace'):
            key, _, value = line.partition(': ')
            out.setdefault(key.strip(), value.strip())
    return out


def setting(folder, room, region):
    own = {}
    for base in BASES:  # a Downpour picture may still use the original settings
        own = own or settings(f'{GAME}/{base}/{folder}/{room}_settings.txt')
    chain = [own]
    template = own.get('Template', '').lower()
    for base in BASES:
        if template and template != 'none':
            chain.append(settings(f'{GAME}/{base}/{region}/{template}.txt'))
    for path in [f'mergedmods/world/{region}/properties.txt'] + [f'{b}/{region}/properties.txt' for b in BASES]:
        chain.append(settings(f'{GAME}/{path}'))
    return lambda key, default=None: next((c[key] for c in chain if key in c), default)


def number(text, default):
    m = re.match(r'-?\d+', text or '')
    return int(m[0]) if m else default


def palette(get, camera):
    main = image(f"palette{number(get('Palette'), 0)}")
    if main is None:
        main = image('palette0')
    fade = [p.strip() for p in (get('FadePalette') or '').split(',') if p.strip()]
    if len(fade) > 1:
        other = image(f'palette{number(fade[0], 0)}')
        if other is not None:
            k = float(fade[min(camera, len(fade) - 1)])
            main = main * (1 - k) + other * k
    return main


def effect(get, key):
    i, colors = number(get(key), -1), image('effectcolors')
    return colors[0, min(i * 2, colors.shape[1] - 1)] if i >= 0 else np.array([128, 128, 128], np.float32)


def render(path):
    base, camera = path[:-4].rsplit('_', 1)
    folder, room = os.path.basename(os.path.dirname(base)), os.path.basename(base)
    # a gate belongs to two regions; it is drawn with the settings of the first one
    get = setting(folder, room, room.lower().split('_')[1] if folder == 'gates' else folder[:-6])
    pal = palette(get, int(camera))
    raw = np.asarray(Image.open(path).convert('RGB')).astype(int)[16:784, 17:1383]
    red, green, blue = raw[..., 0], raw[..., 1], raw[..., 2]
    sky = red == 255
    floor = green >= 16
    kind = np.where(floor, green - 16, green)
    lit = red > 90
    value = np.clip(np.where(lit, red - 90, red) - 1, 0, 89)
    row, layer = value // 30, value % 30
    color = pal[np.where(lit, 4 - row, 7 - row), np.where(floor & (layer < 10), 0, layer)]
    for k, key in ((1, 'EffectColorA'), (2, 'EffectColorB')):
        part = kind == k
        if part.any():
            shade = color[part].mean(1, keepdims=True) / 255
            color[part] += (effect(get, key) * (.35 + .65 * shade) - color[part]) * (blue[part, None] / 255)
    haze = np.clip(layer * (1 - pal[0, 9, 0] / 255) / 30, 0, 1)[..., None]
    color = color * (1 - haze) + pal[0, 1] * haze
    color[sky] = pal[0, 0]
    # Rooms that are dark in the game would be a black box on the map, so they get a soft light by depth.
    dark = 1 - np.percentile(color.max(2), 97) / 70
    if dark > 0:
        light = np.where(sky, 100, 8 + layer * 2.6 + np.where(lit, 14, 0) + (2 - row) * 5)
        color = color + dark * light[..., None] * np.array([.92, .97, 1.08])
    return Image.fromarray(np.clip(color, 0, 255).astype(np.uint8))


def work(job):
    path, name = job
    render(path).save(f'{ROOT}/rooms/{name}.webp', 'WEBP', quality=80, method=4)
    return name


def main():
    os.makedirs(f'{ROOT}/rooms', exist_ok=True)
    only = {r.upper() for r in sys.argv[2:]}
    cams, jobs = {}, []
    for (name, camera), (path, x, y) in screens(GAME).items():
        if not only or name.upper() in only:
            cams.setdefault(name, {})[camera] = [x, y]
            jobs.append((path, f'{name}_{camera}'))
    with ProcessPoolExecutor(4) as ex:
        for i, _ in enumerate(ex.map(work, jobs, chunksize=10), 1):
            if i % 500 == 0:
                print(i, 'of', len(jobs), flush=True)
    if not only:
        with open(f'{ROOT}/rooms/index.json', 'w', encoding='utf-8') as f:
            json.dump(cams, f, separators=(',', ':'))
    print(len(jobs), 'screens of', len(cams), 'rooms')


if __name__ == '__main__':
    main()
