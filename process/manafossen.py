"""Extract a 150 m square from Kartverket's NHM DTM 1 m grid, UTM 32N."""
from urllib.request import urlretrieve
from pathlib import Path
import rasterio
import numpy as np

path=Path('sources/mana.tif')
if not path.exists():
    urlretrieve('https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832&BBOX=348950,6526950,349250,6527250&WIDTH=300&HEIGHT=300&FORMAT=GeoTIFF',path)
with rasterio.open(path) as src:
    z=src.read(1)
    assert src.res==(1,1)
# Nodes from x=20050 z=28750
z=(z[0:151,99:250]+z[0:151,100:251])*.5
z[1:]=(z[1:]+z[:-1])*.5
np.rint(z*20).astype('<u2').tofile('atlas/mana.bin')
