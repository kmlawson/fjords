"""Estimate lowland field patches from ESA WorldCover, DTM and Sentinel-2."""
import numpy as np, rasterio as rio, json
from rasterio.warp import reproject,Resampling
from scipy import ndimage as nd
from PIL import Image
from pathlib import Path
cover=np.zeros((3600,4500),'uint8')
with rio.open('sources/cover.tif') as src:
    reproject(rio.band(src,1),cover,dst_transform=rio.transform.from_origin(329000,6556000,10,10),
              dst_crs='EPSG:32632',resampling=Resampling.nearest)
r,g,b=np.load('sources/TCI.npy').astype('int16')
h=np.fromfile('height.bin','<u2').reshape(721,901).astype('f')
dy,dx=np.gradient(h,50)
def full(a):
    return np.asarray(Image.fromarray(a).resize((4500,3600)))
low=(full(h)<350)&(full(np.hypot(dx,dy))<.32)
farm=np.zeros_like(cover)
for x,z,l,d,angle,kind,*_ in json.load(open('buildings.json'))['buildings']:
    if kind in ('farm','farm_auxiliary','barn','cowshed','stable'):farm[int(z/10),int(x/10)]=1
near=nd.maximum_filter(farm,121)>0
possible=low&np.isin(cover,[30,40])&(near|(cover==40))&(g>b+12)&(g>46)
out=np.zeros((*cover.shape,3),'uint8')
tractors=[]
for ripe in [True,False]:
    mask=possible&((r>g*.94) if ripe else (r<g*.90))
    labels,count=nd.label(nd.binary_opening(mask,structure=np.ones((3,3))))
    for n,sl in enumerate(nd.find_objects(labels),1):
        region=labels[sl]==n
        if region.sum()<22:continue
        y,x=np.where(region)
        axis=np.linalg.eigh(np.cov([x,y]))[1][:,1]
        angle=np.arctan2(axis[1],axis[0])%np.pi
        out[sl][region]=[255,255 if ripe else 0,int(angle*255/np.pi)]
        if region.sum()<65:continue
        distance=nd.distance_transform_edt(np.pad(region,1))[1:-1,1:-1]
        j,i=np.unravel_index(distance.argmax(),region.shape)
        if distance[j,i]<4:continue
        X,Z=(sl[1].start+i)*10+5,(sl[0].start+j)*10+5
        tractors.append((int(region.sum()),X,Z,round(float(angle),3)))
pick=[]
for size,x,z,a in sorted(tractors,key=lambda p:(abs(p[1]-3900)<450 and abs(p[2]-23250)<450,p[0]),reverse=True):
    if len(pick)<16 and all((x-u)**2+(z-v)**2>2900**2 for u,v,_ in pick):pick.append([int(x),int(z),a])
print('tractor locations',len(pick),pick[:5])
Path('fields.js').write_text('export default '+json.dumps(pick)+'\n')
Image.fromarray(out).resize((2250,1800),Image.Resampling.BILINEAR).save('fields.png',optimize=True)
