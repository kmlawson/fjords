"""Refine the Lysebotn water mask using the OSM quay and coastline (ODbL).
Run after relief.py. Coastline ways have land to their left.
"""
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode
import json
import numpy as np
from PIL import Image,ImageDraw
from rasterio.warp import transform
src=Path('sources/lysebotncoast.json')
if not src.exists():
    q='[out:json][timeout:70];way["natural"="coastline"](59.045,6.61,59.065,6.665);out geom;'
    src.write_bytes(urlopen(Request('https://overpass-api.de/api/interpreter?'+urlencode({'data':q}),headers={'User-Agent':'LysefjordTerrain/1.0'})).read())
ways={w['id']:w['geometry'] for w in json.loads(src.read_text())['elements']}
line=[]
for i in [1095480583,711959221,711959220,1312547445,1312540112,1312540116,1312540107,1312540106,1312540105]:
    if line:assert line[-1]==ways[i][0]
    line+=ways[i]
x,y=transform(4326,25832,[p['lon'] for p in line],[p['lat'] for p in line])
coords=list(zip(np.array(x)-329000-35400,6556000-np.array(y)-6900))
img=Image.new('L',(1400,1200))
draw=ImageDraw.Draw(img)
draw.polygon(coords+[(-3000,2300),(-3000,-1000)],fill=255)
# Slight overhangs on generalised boathouse footprints should still meet land.
for x,z,l,d,angle,*_ in json.loads(Path('buildings.json').read_text())['buildings']:
    if not(35400<x<36800 and 6900<z<8100):continue
    c,s=np.cos(angle),np.sin(angle)
    draw.polygon([(x-35400+a*c+b*s,z-6900-a*s+b*c) for a,b in [(l/2,d/2),(l/2,-d/2),(-l/2,-d/2),(-l/2,d/2)]],fill=0)
assert img.getpixel((400,550))==255 and img.getpixel((800,550))==0
img.save('lysebotn-shore.png')
