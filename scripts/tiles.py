"""Build the four biome tile sets from a directory of numbered JPEGs."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUTPUT = Path(__file__).resolve().parents[1] / 'assets' / 'tiles'
BIOMES = ('forest', 'lava', 'glacier', 'desert')
KINDS = ('floor_a', 'floor_b', 'wall', 'wedge')
SIZE = 160


def cut_wedge(image):
    # Only the lower right corner is background. Keep pale stones on the TL side.
    n = 1024
    rgb = np.asarray(image.resize((n, n), Image.Resampling.LANCZOS), dtype=np.float32)
    bg = rgb[-1, -1]
    distance = np.linalg.norm(rgb - bg, axis=2)
    mask = Image.fromarray(np.uint8(distance < 29)).copy()
    ImageDraw.floodfill(mask, (n-1, n-1), 2)
    outside = np.asarray(mask) == 2
    border = Image.fromarray(np.uint8(outside)*255).filter(ImageFilter.MaxFilter(5))
    alpha = np.where(np.asarray(border) > 0, np.clip((distance-29)/106, 0, 1), 1)
    y, x = np.ogrid[:n, :n]
    alpha[outside | (x+y >= n)] = 0
    # Remove the white matte before resampling the premultiplied edge.
    rgb = bg + (rgb-bg)/np.maximum(.05, alpha[:, :, None])
    tile = Image.fromarray(np.uint8(np.clip(rgb, 0, 255)))
    tile.putalpha(Image.fromarray(np.uint8(alpha*255)))
    return tile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    folder = parser.parse_args().source
    for index in range(16):
        kind = KINDS[index % 4]
        name = f'{BIOMES[index // 4]}_{kind}.webp'
        with Image.open(folder / f'{index + 1}.jpeg') as source:
            if source.width != source.height:
                raise ValueError(f'Expected square tile {source.filename}')
            tile = source.convert('RGB')
        if kind == 'wedge':
            tile = cut_wedge(tile)
        tile = tile.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
        if kind == 'wedge':
            tile.putalpha(tile.getchannel('A').point(lambda v: 0 if v < 6 else 255 if v > 249 else v))
        tile.save(OUTPUT / name, quality=85, method=6)


if __name__ == '__main__':
    main()
