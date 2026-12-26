"""Build the four biome tile sets from a directory of numbered JPEGs."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

OUTPUT = Path(__file__).resolve().parents[1] / 'assets' / 'tiles'
BIOMES = ('forest', 'lava', 'glacier', 'desert')
KINDS = ('floor_a', 'floor_b', 'wall', 'wedge')
SIZE = 320


def cut_wedge(image):
    # All four sources have the same TL diagonal. Replace JPEG ringing with
    # interior samples before filtering the premultiplied edge down to size.
    pixels = np.array(image)
    n = image.width
    y, x = np.indices((n, n), dtype=np.int32)
    inside = n - 1 - x - y
    edge = (inside >= 0) & (inside < 6)
    pixels[edge] = pixels[np.maximum(y[edge] - 6, 0), np.maximum(x[edge] - 6, 0)]
    tile = Image.fromarray(pixels)
    tile.putalpha(Image.fromarray(np.where(inside > 0, 255, np.where(inside == 0, 128, 0)).astype('uint8')))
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
        tile.save(OUTPUT / name, quality=91, method=6)


if __name__ == '__main__':
    main()
