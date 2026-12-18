"""Simplify OSM building outlines to oriented rectangles for instancing."""
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode
import json,math
from rasterio.warp import transform
from shapely.geometry import Polygon
from shapely.ops import polygonize
from shapely.geometry import LineString
import numpy as np

path=Path('sources/buildings.json')
if not path.exists():
    query='[out:json][timeout:100];way["building"](58.78,6.0,59.16,6.86);out tags geom;'
    req=Request('https://overpass-api.de/api/interpreter?'+urlencode({'data':query}),headers={'User-Agent':'LysefjordTerrain/1.0 (https://github.com/kmlawson/fjords)'})
    path.write_bytes(urlopen(req).read())
data=json.loads(path.read_text())
assert 'remark' not in data
relations=Path('sources/relations.json')
if not relations.exists():
    query='[out:json][timeout:90];rel["building"](58.78,6.0,59.16,6.86);out geom;'
    req=Request('https://overpass-api.de/api/interpreter?'+urlencode({'data':query}),headers={'User-Agent':'LysefjordTerrain/1.0 (https://github.com/kmlawson/fjords)'})
    relations.write_bytes(urlopen(req).read())
multi=json.loads(relations.read_text())
assert 'remark' not in multi
from southern_osm import ways as extend_ways
ways=extend_ways('buildings')
known={w['id'] for w in ways if w['geometry'][0]==w['geometry'][-1]}
for relation in multi['elements']:
    outer=[m for m in relation['members'] if m['role']=='outer' and m['type']=='way' and m['ref'] not in known]
    lines=[LineString([(p['lon'],p['lat']) for p in m['geometry']]) for m in outer]
    for polygon in polygonize(lines):
        ways.append(dict(tags=relation['tags'],geometry=[dict(lon=x,lat=y) for x,y in polygon.exterior.coords]))
# Sentinel-2 true colour at 10 m. A broad brightness/warmth cue only.
image=np.concatenate([np.load('sources/TCI.npy'),np.load('sources/southTCI.npy')],axis=1)
from landmarks import styles
out=[]
custom={}
for way in ways:
    tags=way['tags']
    if tags['building'] in ['no','ruins','construction','demolished'] or tags.get('location')=='underground':continue
    lat,lon=zip(*[(p['lat'],p['lon']) for p in way['geometry']])
    if len(lat)<4 or (lat[0],lon[0])!=(lat[-1],lon[-1]):continue
    x,y=transform(4326,25832,lon,lat)
    poly=Polygon(np.column_stack((x,y)))
    if poly.area<5:continue
    rect=poly.minimum_rotated_rectangle
    a,b=rect.centroid.coords[0]
    if not(329000<a<374000 and 6518000<b<6556000):continue
    edges=np.diff(np.asarray(rect.exterior.coords),axis=0)
    lengths=np.linalg.norm(edges,axis=1)
    dx,dy=edges[lengths.argmax()]
    factor=math.sqrt(poly.area/rect.area)
    col,row=int((a-329000)/10),int((6556000-b)/10)
    r,g,blue=map(int,image[:,row,col])
    cue=0 if g>r+6 or min(lengths)<6 else (3 if r>g+15 else 2 if min(r,g)>89 else 1)
    if way.get('id') in styles:
        # Rotate the actual outline into the roof frame. Inverting the local
        # northing keeps these vertices aligned with the web map's south axis.
        theta=round(math.atan2(dy,dx),3)
        cs,sn=math.cos(theta),math.sin(theta)
        ring=[[round((u-a)*cs+(v-b)*sn,2),round((u-a)*sn-(v-b)*cs,2)]
              for u,v in list(poly.simplify(.13).exterior.coords)[:-1]]
        custom[len(out)]=[way['id'],styles[way['id']],ring]
    out.append([round(a-329000,1),round(6556000-b,1),round(lengths.max()*factor,1),round(lengths.min()*factor,1),
                round(math.atan2(dy,dx),3),tags['building'],float(tags.get('building:levels',0)),tags.get('roof:shape',''),cue])
assert len(custom)==len(styles),set(styles)-{v[0] for v in custom.values()}
print(len(custom),'custom models')
print(len(out),'buildings',sum(bool(r[6]) for r in out),'levels',sum(math.hypot(r[0]-1135,r[1]-9680)<2000 for r in out),'near town')
Path('buildings.json').write_text(json.dumps(dict(credit='© OpenStreetMap contributors, ODbL 1.0',date=data['osm3s']['timestamp_osm_base'],format='metres east and south of 329000 6556000 EPSG:25832, length, width, angle radians, building type, levels (0 unknown), roof style (empty unknown), Sentinel-2 colour cue (0 unknown, 1 muted, 2 bright, 3 warm)',buildings=out,landmarks=custom),separators=(',',':')))
