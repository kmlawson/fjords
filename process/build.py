"""Run with rasterio, scipy and Pillow from the project root."""
from pathlib import Path
from urllib.request import urlretrieve
import numpy as np
import rasterio as rio
from rasterio.warp import reproject, Resampling
from scipy.ndimage import gaussian_filter
from PIL import Image

def grid(name,url,method):
    path=Path('sources',name+'.tif')
    path.parent.mkdir(exist_ok=True)
    if not path.exists():
        urlretrieve(url,path)
    out=np.full((1441,1801),-9999,'f')
    with rio.open(path) as src:
        reproject(rio.band(src,1),out,dst_transform=rio.transform.from_origin(328987.5,6556012.5,25,25),
                  dst_crs='EPSG:32632',dst_nodata=-9999,resampling=method)
    return out

h=np.full((1441,1801),-9999,'f')
for n in ('58','59'):
    key=f'Copernicus_DSM_COG_10_N{n}_00_E006_00_DEM'
    tile=grid(n,f'https://copernicus-dem-30m.s3.amazonaws.com/{key}/{key}.tif',Resampling.bilinear)
    h=np.maximum(h,tile)
print(h.min(),h.max())
assert h.min()>-100
cover=grid('cover','https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N57E006_Map.tif',Resampling.mode)
assert cover.min()>0
water=(cover==80)|(h<1)
h[h<1]=0
h[::2,::2].round().astype('<u2').tofile('height.bin')
dy,dx=np.gradient(gaussian_filter(h,0.8),25)
slope=np.hypot(dx,dy)
light=(.8-.55*dy+.55*dx)/np.sqrt(1+slope*slope)
rgb=np.full((*h.shape,3),[177,171,144],dtype='f')
for code,color in [(10,[75,110,78]),(20,[142,152,101]),(30,[164,166,113]),(40,[190,181,119]),(60,[172,166,155]),(70,[241,243,240]),(100,[151,153,121])]:
    rgb[cover==code]=color
rgb=gaussian_filter(rgb,(.8,.8,0))
rgb*=np.clip(.52+.65*light,.45,1.25)[:,:,None]
rgb[water]=[37,107,125]
Image.fromarray(rgb.clip(0,255).astype('uint8')).save('land.webp',quality=94)
