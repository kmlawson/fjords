"""Project connected OSM ferry ways and check channel clearance against local terrain."""
import json,numpy as np
from pathlib import Path
from rasterio.warp import transform
ways={w['id']:w['geometry'] for w in json.load(open('sources/overpass-api.de.json'))['elements']}
h=np.fromfile('height.bin','uint16').reshape(721,901)
routes=[]
for ids in [[34099315],[1466384817,1466384818,898471848,898471845,898471846,898471847,712461889,898471849]]:
 pts=[]
 for i in ids:
    line=ways[i]
    if pts:assert pts[-1]==line[0]
    pts.extend(line[bool(pts):])
 x,y=transform(4326,25832,[p['lon'] for p in pts],[p['lat'] for p in pts])
 p=np.column_stack([np.array(x)-329000,6556000-np.array(y)]).round().astype(int)
 routes.append(p.tolist())
 d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
 s=np.arange(0,d[-1],10)
 xx,yy=[np.interp(s,d,v) for v in p.T]
 z=h[np.rint(yy/50).astype(int),np.rint(xx/50).astype(int)]
 print(d[-1],s[z>0][:60],p[0],p[-1])
Path('ferries.js').write_text('// © OpenStreetMap contributors, ODbL 1.0. Metres from regional NW corner.\nexport const routes='+json.dumps(routes,separators=(',',':'))+'\n')
