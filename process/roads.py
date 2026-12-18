"""Build road centrelines from an OSM Overpass export. ODbL 1.0."""
from pathlib import Path
import json
from urllib.request import Request,urlopen
from urllib.parse import urlencode
from rasterio.warp import transform
import numpy as np
from PIL import Image
from collections import defaultdict
src=Path('sources/roads.json')
if not src.exists():
    query='[out:json][timeout:90];way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential|service|track|living_street|road)(_link)?$"](58.78,6.0,59.16,6.86);out tags geom;'
    req=Request('https://overpass-api.de/api/interpreter?'+urlencode({'data':query}),headers={'User-Agent':'LysefjordTerrain/1.0 (https://github.com/kmlawson/fjords)'})
    src.write_bytes(urlopen(req).read())
data=json.loads(src.read_text())
assert 'remark' not in data
rgb=np.asarray(Image.open('surface.webp'))
colours=defaultdict(list)
lines=[]
from southern_osm import ways
for way in ways('roads'):
    tags=way['tags']
    if tags.get('tunnel','no')!='no' or tags.get('covered')=='yes':continue
    lat,lon=zip(*[(p['lat'],p['lon']) for p in way['geometry']])
    x,y=transform(4326,25832,lon,lat)
    pts=np.rint(np.column_stack((np.asarray(x)-329000,6556000-np.asarray(y)))).astype(int)
    valid=np.all((pts>=0)&(pts<[45000,38000]),axis=1)
    if not valid.any():continue
    kind=tags['highway']
    surface=tags.get('surface','unknown')
    ix,iy=(pts[valid]/12.5).astype(int).T
    colours[surface].extend(rgb[iy,ix].tolist())
    # Sample at regular distances so densely digitised bends are not overweighted.
    lengths=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    distances=np.linspace(0,lengths[-1],max(2,int(lengths[-1]/5)+1))
    samples=np.stack([np.interp(distances,lengths,axis) for axis in pts.T],axis=1)
    pixels=(samples/12.5).astype(int)
    pixels=pixels[np.all((pixels>=0)&(pixels<[3600,3040]),axis=1)]
    colour=rgb[pixels[:,1],pixels[:,0]].mean(axis=0).round().astype(int).tolist()
    lines.append([kind,surface,tags.get('bridge','no')!='no',pts.ravel().tolist(),colour])
print(len(lines))
for s in ('asphalt','gravel','unknown'):
    print(s,np.percentile(colours[s],[50,80,95],axis=0))
Path('roads.json').write_text(json.dumps(dict(credit='© OpenStreetMap contributors, ODbL 1.0',date=data['osm3s']['timestamp_osm_base'],format='highway, surface, bridge, alternating metres east and south from 329000 6556000 EPSG:25832, mean surface RGB',lines=lines),separators=(',',':')))
