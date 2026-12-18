"""Supplement the original Overpass snapshot at the southern edge."""
import json, re
from pathlib import Path
from urllib.request import urlretrieve

def ways(layer):
    result=json.load(open('sources/'+layer+'.json'))['elements']
    seen={w['id'] for w in result}
    for west in [6.30,6.25,6.35]:
        path=Path(f'sources/south-{west}.json')
        if not path.exists():
            urlretrieve(f'https://api.openstreetmap.org/api/0.6/map.json?bbox={west:.2f},58.772,{west+.05:.2f},58.791',path)
        data=json.load(open(path))['elements']
        nodes={n['id']:dict(lon=n['lon'],lat=n['lat']) for n in data if n['type']=='node'}
        for w in data:
            if w['type']!='way' or w['id'] in seen:continue
            t=w.get('tags',{})
            if layer=='buildings':
                if 'building' not in t:continue
            elif not re.fullmatch('(trunk|primary|secondary|tertiary|unclassified|residential|service|track|living_street|road)(_link)?',t.get('highway','')):continue
            w['geometry']=[nodes[i] for i in w['nodes']]
            result.append(w)
            seen.add(w['id'])
    return result
