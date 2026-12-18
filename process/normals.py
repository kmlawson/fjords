"""Continuous normals from the 10 m Kartverket grid, aligned with overview UVs."""
import rasterio
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def read(x):
    with rasterio.open(f'sources/check{x}_6520000.tif') as src:
        return src.read(1)

h=np.hstack([read(329000),read(351500)])
dz,dx=np.gradient(gaussian_filter(h,1.05),10)
length=np.sqrt(1+dx*dx+dz*dz)
normals=np.stack([-dx/length,1/length,-dz/length],axis=2)
Image.fromarray(np.rint((normals+1)*127.5).astype('uint8')).resize((4000,3200)).save('normals.webp',quality=91)
