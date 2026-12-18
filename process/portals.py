"""Extract road tunnel ends, omitting shared underground junctions and covered sections."""
import json, math
from collections import Counter
from rasterio.warp import transform
from pathlib import Path
ways=json.loads(Path('sources/roads.json').read_text())['elements']
def node(p):return p['lon'],p['lat']
def local(p):
    x,y=transform(4326,25832,[p['lon']],[p['lat']])
    return round(x[0]-329000,2),round(6556000-y[0],2)
tunnels=[w for w in ways if w['tags'].get('tunnel')=='yes']
inside=Counter(node(p) for w in tunnels for p in w['geometry'])
surface={node(p) for w in ways if 'tunnel' not in w['tags'] for p in w['geometry']}
portals=[]
seen=set()
for w in tunnels:
    g=w['geometry']
    for line in [g,g[::-1]]:
        start=node(line[0])
        # Include isolated far mouths of short public tunnels. Private
        # underground access shafts without a surface connection remain hidden.
        if start in seen:continue
        if start not in surface and (inside[start]!=1 or w['tags'].get('access') in ('private','no')):continue
        seen.add(start)
        x,z=local(line[0])
        if not (0<x<45000 and 0<z<36000):continue
        for p in line[1:]:
            u,v=local(p)
            if math.hypot(x-u,z-v)>5:break
        angle=math.atan2(x-u,z-v)
        if inside[start]>1:
            for road in ways:
                if 'tunnel' in road['tags']:continue
                g2=road['geometry']
                if node(g2[-1])==start:g2=g2[::-1]
                if node(g2[0])!=start:continue
                a,b=local(g2[1])
                angle=math.atan2(a-x,b-z)
                break
        portals.append([x,z,round(angle,5),w['tags'].get('name','')])
print(len(portals),portals)
Path('portals.json').write_text(json.dumps(dict(credit='© OpenStreetMap contributors, ODbL 1.0',portals=portals),ensure_ascii=False))
