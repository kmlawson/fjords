"""Extend the 36 km regional rasters south 2 km before running overview.py.
Use the same August Sentinel scene, NHM WCS and ESA classes as the north."""
import numpy as np, rasterio as rio
from rasterio.windows import from_bounds
from rasterio.warp import reproject,Resampling
from scipy import ndimage as nd
from PIL import Image
from pathlib import Path
from urllib.request import urlretrieve

def dtm(x):
    p=Path(f'sources/check{x}_6518000.tif')
    if not p.exists():
        urlretrieve(f'https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832&BBOX={x},6518000,{x+22500},6520000&WIDTH=2250&HEIGHT=200&FORMAT=GeoTIFF',p)
    with rio.open(p) as f:return f.read(1)
def band(name):
    p=Path('sources/south'+name+'.npy')
    if not p.exists():
        url='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/V/LL/2025/8/S2A_32VLL_20250817_1_L2A/'+name+'.tif'
        with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'),rio.open(url) as f:
            np.save(p,f.read(window=from_bounds(329000,6518000,374000,6520000,f.transform)))
    return np.load(p).astype('f')
def extend(name,data,rows):
    source=Image.open(name)
    if source.height!=rows:return
    target=(source.width,round(rows*38/36))
    strip=Image.fromarray(np.clip(data,0,255).astype('uint8')).resize((target[0],target[1]-rows))
    out=Image.new(source.mode,target)
    out.paste(source);out.paste(strip,(0,rows))
    out.save(name,quality=93)
z=np.hstack([dtm(329000),dtm(351500)])
assert np.all((z>0)&(z<2000))
old=np.fromfile('height.bin','<u2').reshape(-1,901)[:721]
y,x=np.mgrid[5:201:5,0:4501:5]
new=nd.map_coordinates(nd.gaussian_filter(z,1.3),[y-.5,x-.5],order=1,mode='nearest')
np.vstack((old,new.round())).astype('<u2').tofile('height.bin')
cover=np.zeros(z.shape,'uint8')
with rio.open('sources/cover.tif') as src:
    reproject(rio.band(src,1),cover,dst_transform=rio.transform.from_origin(329000,6520000,10,10),dst_crs='EPSG:32632',resampling=Resampling.nearest)
def slopes(s):
    dy,dx=np.gradient(nd.gaussian_filter(z,s),10)
    length=np.sqrt(1+dx*dx+dy*dy)
    return np.stack([-dx/length,1/length,-dy/length],2),(.8-.55*dy+.55*dx)/length
norm,light=slopes(1.05)
extend('normals.webp',(norm+1)*127.5,3200)
extend('relief.webp',128+145*(slopes(.55)[1]-slopes(3)[1]),3200)
red,nir=band('B04')[0],band('B08')[0]
veg=(nir-red)/np.maximum(nir+red,1)
extend('vegetation.webp',veg*255,3200)
rgb=np.sqrt(band('TCI').transpose(1,2,0)/255)*222+13
rgb[:,:,2]+=5
rgb+=.09*(rgb-110)*np.clip(1-((rgb-110)/110)**2,0,1)+2
rgb*=np.clip(1+.55*(slopes(2.5)[1]-.73),.51,1.27)[:,:,None]
extend('surface.webp',rgb,2880)
wet=cover==80
extend('smooth-shore.png',nd.gaussian_filter(wet.astype('f'),.65)*255,2881)
extend('habitat.png',np.stack([cover==10,cover==60,1-np.exp(-nd.distance_transform_edt(wet)/21)],2)*255,1800)
farm=((cover==40)|((cover==30)&(veg>.56)))&(norm[:,:,1]>.979)&(z<430)
extend('fields.png',np.stack([farm*255,farm*(red>950)*255,farm*55],2),1800)
with Image.open('surface.webp') as surface:
    surface.paste((37,85,108),(0,0,*surface.size),Image.open('smooth-shore.png').resize(surface.size))
    surface.resize((900,760)).save('land.webp',quality=83)
