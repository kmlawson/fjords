"""Correct a false land spike inside NVE's Røssdalsvatnet polygon after south.py."""
from pathlib import Path
from urllib.request import urlretrieve
import json
import numpy as np
import rasterio
from rasterio.features import geometry_mask
from PIL import Image
from scipy.ndimage import gaussian_filter

p=Path('sources/rosslake.json')
if not p.exists():
    urlretrieve('https://kart.nve.no/enterprise/rest/services/Innsjodatabase2/MapServer/5/query?geometry=345605,6534325&geometryType=esriGeometryPoint&inSR=25832&outSR=25832&outFields=*&f=json',p)
lake=json.loads(p.read_text())['features'][0]
assert lake['attributes']['navn']=='Røssdalsvatnet'
rings=lake['geometry']['rings']
assert len(rings)==1
a=np.array(Image.open('smooth-shore.png'))
# Subpixel shoreline coverage, restricted to the affected western basin.
j,i=1724,1318
step=12.5
mask=geometry_mask([dict(type='Polygon',coordinates=rings)],(176,176),rasterio.transform.from_origin(329000+(i-.5)*step,6556000-(j-.5)*step,step/8,step/8),invert=True)
fraction=gaussian_filter(mask.astype(float),5).reshape(22,8,22,8).mean(axis=(1,3))
view=a[j:j+22,i:i+22]
view[:]=np.maximum(view,np.rint(fraction*255))
Image.fromarray(a).save('smooth-shore.png')
# The blue habitat channel drives bank foam and must follow the new shoreline.
from scipy.ndimage import distance_transform_edt
habitat=np.array(Image.open('habitat.png'))
water=np.asarray(Image.open('smooth-shore.png').resize((2250,1900)))>110
distance=distance_transform_edt(water[1050:1110,800:880])*20
habitat[1070:1095,825:845,2]=((1-np.exp(-distance[20:45,25:45]/210))*255).astype('uint8')
im=Image.fromarray(habitat)
im.save('habitat.png',optimize=True)
small=Image.open('overview/habitat.png')
rect=(328,426,340,440)
small.paste(im.resize(small.size).crop(rect),rect)
small.save('overview/habitat.png',optimize=True)
