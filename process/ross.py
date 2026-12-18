"""Generate separate OSM paths and terrain-derived relief for Røssdalen."""
import json
from pathlib import Path
from urllib.request import urlretrieve
import rasterio
from rasterio.warp import transform
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter

raw=Path('sources/ross-osm.json')
if not raw.exists():
    urlretrieve('https://api.openstreetmap.org/api/0.6/map.json?bbox=6.285,58.917,6.391,58.928',raw)
data=json.loads(raw.read_text())['elements']
nodes={p['id']:(p['lon'],p['lat']) for p in data if p['type']=='node'}
lines=[]
for way in data:
    if way['id'] not in (106403154,80261910,138342037,857769508) or way['type']!='way':continue
    coords=zip(*(nodes[n] for n in way['nodes']))
    p=np.array(transform(4326,25832,*coords)).T
    p=np.rint((p-[329000,6556000])*[1,-1]).astype(int)
    lines.append(p.ravel().tolist())
    print(way['id'],p[0],p[-1],np.linalg.norm(np.diff(p,axis=0),axis=1).max())
Path('ross-paths.json').write_text(json.dumps(lines,separators=(',',':')))

dtm=Path('sources/ross.tif')
if not dtm.exists():
    urlretrieve('https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832&BBOX=346599.5,6534299.5,348200.5,6534900.5&WIDTH=1601&HEIGHT=601&FORMAT=GeoTIFF',dtm)
with rasterio.open(dtm) as src:h=src.read(1)
# Use convex features above local grade, excluding steep valley walls.
grade=gaussian_filter(h,12)
slope=np.hypot(*np.gradient(grade))
z,x=np.indices(h.shape)
mask=(((x-1125)/265)**2+((z-314)/121)**2<1)|(((x-697)/143)**2+((z-331)/85)**2<1)|(((x-317)/84)**2+((z-355)/45)**2<1)
stones=[]
for radius in (7,3,1.4):
    signal=gaussian_filter(h,radius*.27)-gaussian_filter(h,radius)
    peaks=mask&(slope<.55)&(signal>radius*.19)&(signal==maximum_filter(signal,round(radius*1.7)))
    for j,i in np.argwhere(peaks):
        r=min(radius*1.12,signal[j,i]*1.55+.42)
        stones.append([int(i+17600),int(j+21100),round(float(r),1)])
print(len(stones))
Path('ross-rocks.js').write_text('export default '+json.dumps(stones,separators=(',',':'))+'\n')
