"""Build a WorldCover tree/bare-ground mask and distance to mapped shore.
Run after build.py and relief.py. No depth information is encoded."""
from PIL import Image
import rasterio as rio
from rasterio.warp import reproject, Resampling
from scipy.ndimage import distance_transform_edt, gaussian_filter
import numpy as np
cover=np.zeros((1800,2250),'uint8')
with rio.open('sources/cover.tif') as src:
    reproject(rio.band(src,1),cover,dst_transform=rio.transform.from_origin(329000,6556000,20,20),
              dst_crs='EPSG:32632',resampling=Resampling.mode)
water=np.asarray(Image.open('smooth-shore.png').resize((2250,1800)))>110
dist=distance_transform_edt(water)*20
def mask(code):
    return gaussian_filter(((cover==code)&~water).astype('f'),.52)
Image.fromarray((np.stack([mask(10),mask(60),1-np.exp(-dist/210)],axis=2)*255).astype('uint8')).save('habitat.png',optimize=True)
for x,y in [(337900,6541400),(361400,6545700)]:
    i,j=(6556000-y-1000)//20,(x-329000)//20
    print(np.unique(cover[i:i+50,j:j+50],return_counts=True))

# Multi-scale exposure of the 1 m terrain. Compare each point to the
# surrounding slopes to darken recesses and bring out convex ledges.
for name in ['preikestolen','kjerag']:
    h=np.fromfile('detail/'+name+'.bin','<u2').reshape(1001,1001).astype('f')/20
    light=np.zeros_like(h)
    for radius,weight in [(2,.25),(10,.32),(36,.43)]:
        smooth=gaussian_filter(h,radius)
        dy,dx=np.gradient(smooth)
        length=np.sqrt(dx**2+dy**2+1)
        light+=weight*(.5+.45*(dy-dx)/length+.28*np.tanh((h-smooth)/radius))
    Image.fromarray((light.clip(0,1)*255).astype('uint8')).save('detail/'+name+'-exposure.webp',quality=92)
