"""Local prototype. Run from project root with sources/env/bin/python process/tiles.py.
Kartverket NHM DTM, EPSG:25832. Tiles overlap by one vertex at equal resolution.
"""
import gzip
import json
from pathlib import Path

import numpy as np
import rasterio

OUT = Path("sources/tiles")


def read(name):
    with rasterio.open(Path("sources") / (name + ".tif")) as src:
        assert src.crs.to_epsg() == 25832
        values = src.read(1)
        assert np.isfinite(values).all() and values.min() > -10 and values.max() < 2000
        return values


def encode(heights):
    units = np.rint(heights * 4).astype("<i2")
    residual = units.copy()
    residual[:, 1:] -= units[:, :-1]
    return gzip.compress(residual.tobytes(), compresslevel=6, mtime=0)


def build(grid, west, north, step, cells):
    records = []
    for row in range(0, grid.shape[0]-1, cells):
        for col in range(0, grid.shape[1]-1, cells):
            z = grid[row:row+cells+1, col:col+cells+1]
            x, y = west + col*step, north - row*step
            path = f"{step}-{x}-{y}.bin"
            payload = encode(z)
            restored = np.frombuffer(gzip.decompress(payload), "<i2").reshape(z.shape).cumsum(1)
            assert np.max(abs(restored/4 - z)) <= .125
            (OUT / path).write_bytes(payload)
            records.append(dict(file=path, west=x, north=y, step=step,
                                width=z.shape[1], height=z.shape[0], bytes=len(payload)))
    print(step, len(records), sum(r['bytes'] for r in records), max(r['bytes'] for r in records))
    return records


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    dem = np.hstack([read(f"check{x}_6520000") for x in (329000, 351500)])
    assert dem.shape == (3600, 4500)
    # Average cell centres onto the overview's vertex lattice.
    padded = np.pad(dem, 1, mode="edge")
    grid = (padded[:-1,:-1]+padded[1:,:-1]+padded[:-1,1:]+padded[1:,1:])*.25
    records = build(grid, 329000, 6556000, 10, 500)
    for site, west, north in [('preikestolen',337900,6542400), ('kjerag',361400,6546700)]:
        z = read(site)
        assert z.shape == (1001, 1001)
        records.extend(build(z, west, north, 1, 500))
    (OUT / "index.json").write_text(json.dumps(records))


if __name__ == "__main__":
    main()
