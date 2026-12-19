"""Build the EMODnet 2024 depth grid and source footprint flags together."""
import json
from pathlib import Path
from urllib.request import urlretrieve

import numpy as np
import rasterio
from rasterio.features import rasterize


def build():
    cache = Path('sources/depth')
    cache.mkdir(parents=True, exist_ok=True)
    mean = cache / 'mean.tif'
    refs = cache / 'refs.json'
    host = 'https://ows.emodnet-bathymetry.eu/'
    if not mean.exists():
        urlretrieve(host + 'wcs?service=WCS&request=GetCoverage&version=2.0.1&coverageId=emodnet__mean&subset=Long(6,6.86)&subset=Lat(58.78,59.16)&format=image/tiff', mean)
    if not refs.exists():
        urlretrieve(host + 'ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:source_references&bbox=6,58.78,6.86,59.16,CRS:84&outputFormat=application/json&srsName=CRS:84', refs)
    response = json.loads(refs.read_text())
    if len(response['features']) != response['numberMatched']:
        raise ValueError('Incomplete source index')
    features = [f for f in response['features'] if f['properties']['release'] == '2024']
    with rasterio.open(mean) as f:
        expected = rasterio.transform.from_origin(6, 59.16041666666666, 1/960, 1/960)
        if f.shape != (365, 826) or not f.transform.almost_equals(expected, precision=1e-10) or f.crs.to_epsg() != 4326:
            raise ValueError('Unexpected EMODnet grid')
        d = -f.read(1, masked=True).filled(0)
        depth = np.rint(np.where((d > 0) & (d <= 1000), d, 0)).astype('<u2')
        flags = np.zeros(f.shape, dtype='uint8')
        for bit, kind in [(1, 'DTM'), (2, 'CDI')]:
            polygons = [a['geometry'] for a in features if a['properties']['type'] == kind]
            flags |= rasterize(polygons, f.shape, transform=f.transform, default_value=bit, dtype='uint8')
    flags[depth == 0] = 0
    print('Unindexed, DTM, survey, both:', np.bincount(flags[depth > 0], minlength=4))
    depth.tofile('depth.bin')
    flags.tofile('depth-source.bin')


if __name__ == '__main__':
    build()
