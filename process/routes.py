"""Rasterise Kartverket Turrutebasen paths into terrain-aligned layer masks."""
from pathlib import Path
from urllib.request import urlretrieve
import xml.etree.ElementTree as ET
from rasterio.warp import transform
from PIL import Image,ImageDraw
import numpy as np
file=Path('sources/routes/trails')
file.parent.mkdir(exist_ok=True,parents=True)
if not file.exists():
    urlretrieve('https://wfs.geonorge.no/skwms1/wfs.turogfriluftsruter?service=WFS&version=2.0.0&request=GetFeature&typeNames=app:Fotrute&bbox=58.81,6.0,59.14,6.83,urn:ogc:def:crs:EPSG::4258',file)
features={}
for line in ET.parse(file).iter('{http://www.opengis.net/gml/3.2}LineString'):
    coords=np.fromstring(line.findtext('{*}posList'),sep=' ')
    features[line.attrib['{http://www.opengis.net/gml/3.2}id']]=np.array(transform(4258,25832,coords[1::2],coords[::2])).T
for name,x,y,span,w,h,stroke in [('trails',329000,6556000,45000,4000,3200,8),('detail/preikestolen-trails',337900,6542400,1000,1600,1600,10),('detail/kjerag-trails',361400,6546700,1000,1600,1600,10)]:
    image=Image.new('L',(w*2,h*2))
    d=ImageDraw.Draw(image)
    for line in features.values():
        points=(line-[x,y])*[2*w/span,-2*w/span]
        d.line(points.ravel().tolist(),fill=255,width=stroke,joint='curve')
    print(name,image.getbbox())
    image.resize((w,h),Image.Resampling.LANCZOS).save(name+'.png')
np.save('sources/routes/vertices',np.vstack(list(features.values())))
