"""Summer vegetation signal from the same Sentinel-2 scene as colour.py."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import rasterio as rio
from rasterio.windows import from_bounds

def load(band):
    path=Path('sources',band+'.npy')
    if not path.exists():
        url='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/V/LL/2025/8/S2A_32VLL_20250817_1_L2A/'+band+'.tif'
        with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'),rio.open(url) as src:
            np.save(path,src.read(window=from_bounds(329000,6520000,374000,6556000,src.transform)))
    return np.load(path)[0].astype('f')

# Earth Search has applied the bottom-of-atmosphere offset to these COGs.
red,nir=load('B04'),load('B08')
index=(nir-red)/np.maximum(nir+red,1)
classes=load('SCL').repeat(2,0).repeat(2,1)
valid=((classes==4)|(classes==5))&(nir+red>160)
weights=gaussian_filter(valid.astype('f'),3)
near=gaussian_filter(index*valid,3)
index=np.where(valid,index,(near+.004)/(.01+weights))
Image.fromarray((index.clip(0,1)*255).astype('uint8')).resize((4000,3200)).save('vegetation.webp',quality=91)
