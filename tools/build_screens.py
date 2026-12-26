#!/usr/bin/env python3
"""Build data/screens.bin and data/screens.json: a fingerprint of every camera screen, for js/screens.js.

    python3 tools/build_screens.py "<game>/RainWorld_Data/StreamingAssets"      (needs numpy and pillow)

A fingerprint holds edge directions on a 14x8 grid, so palettes and light do not matter. No picture can be restored from it.
The arithmetic must match describe() in js/screens.js.
"""
import glob, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def depth(path):
    """Level images store depth and palette row in red; 255 is open sky."""
    red = np.asarray(Image.open(path).convert('RGB')).astype(int)[..., 0]
    layer = np.clip(np.where(red > 90, red - 90, red) - 1, 0, 89) % 30
    return np.where(red == 255, 255, np.clip(layer * 8, 0, 240)).astype(np.float64)[16:784, 17:1383]


def grid(a, width, height):
    h, w = a.shape
    total = np.zeros((h + 1, w + 1)); total[1:, 1:] = a.cumsum(0).cumsum(1)
    x0 = np.arange(width) * w // width; x1 = np.maximum(x0 + 1, (np.arange(width) + 1) * w // width)
    y0 = np.arange(height) * h // height; y1 = np.maximum(y0 + 1, (np.arange(height) + 1) * h // height)
    return (total[y1][:, x1] - total[y0][:, x1] - total[y1][:, x0] + total[y0][:, x0]) / ((y1 - y0)[:, None] * (x1 - x0)[None])


def cells(a):
    a = a / (a.std() + 1e-3)
    gx, gy = np.zeros_like(a), np.zeros_like(a)
    gx[:, 1:-1] = (a[:, 2:] - a[:, :-2]) / 2
    gy[1:-1] = (a[2:] - a[:-2]) / 2
    size = np.hypot(gx, gy)
    side = ((np.arctan2(gy, gx) % np.pi) / np.pi * 6).astype(int) % 6
    h, w = a.shape
    out = np.stack([np.where(side == k, size, 0).reshape(h // 8, 8, w // 8, 8).sum((1, 3)) for k in range(6)], 2)
    out = np.sqrt(out)
    return out / (np.linalg.norm(out, axis=2, keepdims=True) + .6 * out.mean() + 1e-6)


def fingerprint(path):
    c = cells(grid(depth(path), 112, 64))
    return np.clip(np.round((c - c.mean((0, 1))) * 160), -127, 127).astype(np.int8)


def main():
    game = sys.argv[1]
    index = [json.load(open(p, encoding='utf-8')) for p in sorted(glob.glob(f'{ROOT}/data/index/*.json'))]
    names = {r[0].upper(): r[0] for ix in index for r in ix['rooms']}
    paths, meta = [], []
    for path in sorted(glob.glob(f'{game}/world/*-rooms/*_[0-9]*.png') + glob.glob(f'{game}/mods/moreslugcats/world/*-rooms/*_[0-9]*.png')):
        base, camera = path[:-4].rsplit('_', 1)
        name = names.get(os.path.basename(base).upper())
        if not name or not camera.isdigit() or not os.path.exists(base + '.txt'):
            continue
        lines = open(base + '.txt', encoding='utf-8-sig', errors='replace').read().split('\n')
        cams = [tuple(float(v) for v in c.split(',')) for c in lines[3].strip().split('|')]
        if int(camera) > len(cams):
            continue
        x, y = cams[int(camera) - 1]
        paths.append(path)
        # middle of the screen, measured from the top left corner of the room on the map
        meta.append([name, round(x - min(c[0] for c in cams) + 683), round(y - min(c[1] for c in cams) + 384)])
    with ProcessPoolExecutor(4) as ex:
        data = np.stack(list(ex.map(fingerprint, paths, chunksize=40)))
    data.tofile(f'{ROOT}/data/screens.bin')
    with open(f'{ROOT}/data/screens.json', 'w', encoding='utf-8') as f:
        json.dump(meta, f, separators=(',', ':'))
    print(len(paths), 'screens in', len({m[0] for m in meta}), 'of', len(names), 'rooms')


if __name__ == '__main__':
    main()
