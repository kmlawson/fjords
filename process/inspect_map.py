"""Generate local click metadata using the same metre grids as roads and routes."""
from pathlib import Path
from urllib.request import urlretrieve
import xml.etree.ElementTree as ET
import json
import numpy as np
import rasterio
from rasterio.warp import transform
from shapely.geometry import shape, mapping, box
from shapely.ops import transform as project

def cached(path,url):
    p=Path('sources',path)
    if not p.exists():
        p.parent.mkdir(exist_ok=True,parents=True)
        urlretrieve(url,p)
    return p
def save(path,obj):
    Path(path).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
def local(crs,x,y):
    e,n=transform(crs,25832,x,y)
    return np.rint(np.array(e)-329000).astype(int),np.rint(6556000-np.array(n)).astype(int)
roads=json.load(open('roads.json'))['lines']
info=[]
for way in json.load(open('sources/roads.json'))['elements']:
    t=way['tags']
    if t.get('tunnel','no')!='no' or t.get('covered')=='yes':continue
    xy=np.array(local(4326,*zip(*[(a['lon'],a['lat']) for a in way['geometry']]))).T
    if not np.any(np.all((xy>=0)&(xy<[45000,36000]),axis=1)):continue
    assert roads[len(info)][3]==xy.ravel().tolist()
    info.append([t.get('name',''),t.get('ref',''),way['id']])
assert len(info)==len(roads)
save('road-info.json',info)
features={}
for route in ET.parse('sources/routes/trails').findall('.//{*}Fotrute'):
    for line in route.findall('.//{*}LineString'):
        pts=np.fromstring(line.findtext('{*}posList'),sep=' ')
        xy=np.array(local(4258,pts[1::2],pts[::2])).T
        if not np.any(np.all((xy>=0)&(xy<[45000,36000]),axis=1)):continue
        def vals(name):
            return list(dict.fromkeys(el.text for el in route.findall('.//{*}'+name) if el.text and el.text.lower()!='ukjent'))
        features[next(iter(line.attrib.values()))]=(xy.ravel().tolist(),[vals('rutenavn'),vals('rutenummer'),vals('vedlikeholdsansvarlig'),route.findtext('{*}merking')])
lines,info=zip(*features.values())
assert list(lines)==json.load(open('trails.json'))
save('trail-info.json',info)
towns={}
for f in json.load(open(cached('towns.json','https://kart.ssb.no/api/ogc/v1/tettsted_ogc_api/collections/tettsted_2026/items?bbox=6,58.78,6.86,59.16&limit=100')))['features']:
    geom=project(lambda x,y:local(25833,x,y),shape(f['geometry'])).buffer(0).simplify(4)
    if not geom.intersects(box(-1500,-1500,46500,37500)):continue
    print(f['properties']['tettstedsnavn'],geom.bounds)
    towns[f['properties']['tettstedsnavn']]=mapping(geom)['coordinates'] if geom.geom_type=='MultiPolygon' else [mapping(geom)['coordinates']]
x,y=np.meshgrid(np.arange(24)*2000,np.arange(19)*2000)
ll=np.array(transform(25832,4326,329000+x.ravel(),6556000-y.ravel())).T.reshape(19,24,2)
save('locations.json',dict(towns=towns,grid=ll.round(8).tolist()))
# Negative seabed values only. No interpolation over land or missing cells.
src=cached('depth/mean.tif','https://ows.emodnet-bathymetry.eu/wcs?service=WCS&request=GetCoverage&version=2.0.1&coverageId=emodnet__mean&subset=Long(6,6.86)&subset=Lat(58.78,59.16)&format=image/tiff')
with rasterio.open(src) as f:
    depth=-f.read(1)
    depth[(depth<=0)|(depth>1000)]=0
    np.rint(depth).astype('<u2').tofile('depth.bin')
    print(f.transform,f.shape)

# Clip interpolated depths to NVE's lake polygons at the survey date.
from scipy.interpolate import LinearNDInterpolator
from rasterio.features import geometry_mask
def lakes(i):
    url=f'https://kart.nve.no/enterprise/rest/services/Innsjodatabase2/MapServer/{i}/query?where=1%3D1&geometry=329000,6520000,374000,6556000&geometryType=esriGeometryEnvelope&inSR=25832&spatialRel=esriSpatialRelIntersects&outFields=*&outSR=25832&f=json'
    return json.load(open(cached(f'depth/nve{i}',url)))['features']
samples={}
for i in (1,2):
    for f in lakes(i):
        attr=f['attributes']
        g=f['geometry']
        for line in (g['paths'] if i==2 else [[[g['x'],g['y']]]]):
            samples.setdefault(attr['vatnlnr'],[]).extend([x,y,attr['dybde_m']] for x,y in line)
grids=[]
for f in lakes(3):
    rings=f['geometry']['rings']
    a=np.vstack(rings)
    x0,y0=np.maximum([329000,6520000],np.floor(a.min(axis=0)/10)*10)
    x1,y1=np.minimum([374000,6556000],np.ceil(a.max(axis=0)/10)*10)
    if x0>=x1 or y0>=y1:continue
    attrs=f['attributes']
    points=np.array(samples[attrs['vatnlnr']])
    fn=LinearNDInterpolator(points[:,:2],points[:,2],fill_value=0)
    y,x=np.mgrid[y1-5:y0:-10,x0+5:x1:10]
    a=fn(x,y)
    a[geometry_mask([dict(type='Polygon',coordinates=rings)],a.shape,rasterio.transform.from_origin(x0,y1,10,10))]=0
    print(attrs['innsjonavn'],a.max(),a.shape)
    if a.max()<1:continue
    grids.append([attrs['innsjonavn'],x0-329000,6556000-y1,np.rint(a).astype(int).tolist()])
save('lake-depths.json',grids)
