"""Run after build.py and detail.py. Use 10 m Sentinel-2 colour on both meshes."""
from pathlib import Path
import rasterio as rio
from rasterio.windows import from_bounds
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt, maximum_filter
from PIL import Image

def band(name):
    path=Path('sources',name+'.npy')
    if not path.exists():
        url='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/V/LL/2025/8/S2A_32VLL_20250817_1_L2A/'+name+'.tif'
        with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rio.open(url) as f:
            np.save(path,f.read(window=from_bounds(329000,6520000,374000,6556000,f.transform)))
    return np.load(path)

# Replace clouds, snow and cloud shadows with nearby clear samples.
scl=band('SCL')[0]
mask=maximum_filter(np.isin(scl,[0,1,3,8,9,10,11]),size=25)
y,x=np.where(mask)
iy,ix=distance_transform_edt(mask,return_distances=False,return_indices=True)
rgb=band('TCI').transpose(1,2,0).copy()
for i in (0,1):
    for j in (0,1):
        rgb[2*y+i,2*x+j]=rgb[2*iy[y,x]+i,2*ix[y,x]+j]
# Lift deep shadows and reduce the green cast of the true-colour composite.
rgb=(np.sqrt(rgb.astype('f')/255)*222+13)
# Restore chroma after shadow lifting, with gentler contrast at the extremes.
rgb[:,:,2]+=5
luma=rgb[:,:,0:1]*.213+rgb[:,:,1:2]*.715+rgb[:,:,2:3]*.072
rgb=luma+1.05*(rgb-luma)
rgb+=.09*(luma-110)*np.clip(1-((luma-110)/110)**2,0,1)+2
rgb=Image.fromarray(rgb.clip(0,255).astype('uint8'))
def shade(image,z,spacing,amount):
    dy,dx=np.gradient(gaussian_filter(z,1),spacing)
    light=(.8-.55*dy+.55*dx)/np.sqrt(1+dx*dx+dy*dy)
    gain=np.clip(1+amount*(light-.73),.51,1.27)
    return Image.fromarray((np.asarray(image)*gain[:,:,None]).clip(0,255).astype('uint8'))

z=np.fromfile('height.bin','<u2').reshape(721,901).astype('f')
size=(3600,2880)
z=np.asarray(Image.fromarray(z).resize(size))
overview=shade(rgb.resize(size),z,12.5,.55)
overview.save('surface.webp',quality=85)
overview.paste((37,85,108),(0,0,*size),Image.open('shore.png').resize(size))
overview.resize((900,720)).save('land.webp',quality=82)
for name,x,y in [('preikestolen',337900,6541400),('kjerag',361000,6546100)]:
    w=1801 if name=="kjerag" else 1001
    u,v=(x-329000)/10,(6556000-y-1000)/10
    tile=rgb.resize((w,1001),Image.Resampling.BICUBIC,(u-.05,v-.05,u+(w-1)/10+.05,v+100.05))
    z=np.fromfile('detail/'+name+'.bin','<u2').reshape(1001,w).astype('f')/20
    tile=shade(tile,z,1,.64)
    tile.paste((37,85,108),(0,0,w,1001),Image.fromarray(z<.5))
    tile.save('detail/'+name+'.webp',quality=94)
