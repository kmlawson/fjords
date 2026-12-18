"""After water.py, derive fine relief shading and a continuous shoreline guard."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image
import rasterio

def read(x):
    with rasterio.open(f'sources/check{x}_6520000.tif') as src:
        return src.read(1)
z=np.hstack([read(329000),read(351500)])
# Extract fine slopes without doubling the large-scale shading in surface.webp.
def lighting(a):
    dy,dx=np.gradient(a,10)
    return (.8-.55*dy+.55*dx)/np.sqrt(1+dx*dx+dy*dy)
fine=lighting(gaussian_filter(z,.55))-lighting(gaussian_filter(z,3))
Image.fromarray(np.clip(128+145*fine,0,255).astype('uint8')).resize((4000,3200)).save('relief.webp',quality=89)

# Compare sampled water to the interpolated mesh. Feather mismatches rather
# than cutting out whole triangles by normal, which produces angular notches.
base=np.fromfile('height.bin','<u2').reshape(721,901).astype('f')
mask=np.asarray(Image.open('shore.png').resize((4500,3600)),dtype='f')/255
for i in range(0,3600,200):
    y,x=np.mgrid[i:i+200,0:4500].astype('f')
    coarse=map_coordinates(base,[(y+.5)/5,(x+.5)/5],order=1,mode='nearest')
    mismatch=abs(coarse-z[i:i+200])
    mask[i:i+200]*=np.clip((22-mismatch)/15,0,1)
# Tysdalsvatnet (NVE 1681). A zero-elevation void and a spurious
# interpolated mound are both inside the continuous surveyed lake polygon.
# Restore only enclosed gaps where independent water coverage agrees.
from scipy.ndimage import label
from pathlib import Path
from urllib.request import urlretrieve
from rasterio.features import geometry_mask
import json
path=Path('sources/tys-water.json')
if not path.exists():
    urlretrieve('https://kart.nve.no/enterprise/rest/services/Innsjodatabase2/MapServer/5/query?where=vatnlnr%3D1681&outFields=vatnlnr&outSR=25832&f=json',path)
rings=json.loads(path.read_text())['features'][0]['geometry']['rings']
lake=geometry_mask([dict(type='Polygon',coordinates=rings)],mask.shape,rasterio.transform.from_origin(329000,6556000,10,10),invert=True)
holes,_=label(mask<.5)
for row,col in [(278,590),(250,618)]:
    component=holes[row,col]
    assert component and (holes==component).sum()<1800 and lake[row,col]
    mask[(holes==component)&lake]=1
mask=gaussian_filter(mask,1.25)
Image.fromarray((mask*255).round().astype('uint8')).resize((3601,2881)).save('smooth-shore.png')
