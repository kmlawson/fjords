"""Run between build.py and colour.py to screen WorldCover against Kartverket terrain."""
from pathlib import Path
from urllib.request import urlretrieve
import numpy as np
from scipy.ndimage import gaussian_filter,minimum_filter,maximum_filter,binary_propagation
from PIL import Image
import rasterio as rio

def terrain(x):
    path=Path('sources',f'check{x}_6520000.tif')
    if not path.exists():
        service='https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832'
        urlretrieve(service+f'&BBOX={x},6520000,{x+22500},6556000&WIDTH=2250&HEIGHT=3600&FORMAT=GeoTIFF',path)
    with rio.open(path) as f:
        assert f.res==(10,10)
        return f.read(1)
h=np.hstack([terrain(329000),terrain(351500)])
assert np.isfinite(h).all() and h.min()>-10 and h.max()<2000
# Retain connected shore pixels near a flat water core, never extend up steep faces.
relief=maximum_filter(h,3)-minimum_filter(h,3)
water=np.asarray(Image.open('shore.png').resize((4500,3600)))>=128
core=water & (relief<1.2)
allowed=water & (minimum_filter(relief,3)<2) & (relief<8)
keep=binary_propagation(core,mask=allowed)
print('Water samples before/after, steep samples before/after:',water.sum(),keep.sum(),(water&(relief>=8)).sum(),(keep&(relief>=8)).sum())
assert not (keep&(relief>=8)).any()
assert keep.sum()>.7*water.sum()
mask=gaussian_filter(keep.astype('f'),1.2)
Image.fromarray((mask*255).round().astype('uint8')).resize((3601,2881)).save('shore.png')
