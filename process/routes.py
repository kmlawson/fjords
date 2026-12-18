"""Convert Kartverket Turrutebasen paths to local metre coordinates."""
from pathlib import Path
from urllib.request import urlretrieve
import xml.etree.ElementTree as ET
from rasterio.warp import transform
import json
import numpy as np
file=Path('sources/routes/trails')
file.parent.mkdir(exist_ok=True,parents=True)
if not file.exists():
    urlretrieve('https://wfs.geonorge.no/skwms1/wfs.turogfriluftsruter?service=WFS&version=2.0.0&request=GetFeature&typeNames=app:Fotrute&bbox=58.81,6.0,59.14,6.83,urn:ogc:def:crs:EPSG::4258',file)
features={}
for line in ET.parse(file).iter('{http://www.opengis.net/gml/3.2}LineString'):
    coords=np.fromstring(line.findtext('{*}posList'),sep=' ')
    features[line.attrib['{http://www.opengis.net/gml/3.2}id']]=np.array(transform(4258,25832,coords[1::2],coords[::2])).T
lines=[]
for line in features.values():
    points=np.rint((line-[329000,6556000])*[1,-1]).astype(int)
    if np.any(np.all((points>=0)&(points<[45000,36000]),axis=1)):
        lines.append(points.ravel().tolist())
Path('trails.json').write_text(json.dumps(lines,separators=(',',':')))
