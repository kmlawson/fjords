"""Build one-metre trail terrain from Kartverket NHM DTM, ETRS89 UTM32."""
from pathlib import Path
from urllib.request import urlretrieve
from scipy.ndimage import gaussian_filter
from PIL import Image
import rasterio
import numpy as np
import json

for name,left,top,width,height,tag in [
    ('kjerag',32000,8100,4600,2000,'Kjeragbolten-Øygarsstøl'),
    ('preikestolen',6300,13000,3600,1600,'Preikestolen')]:
    z=np.zeros((height+1,width+1),'f')
    for i in range(0,width,1600):
        w=min(1600,width-i)
        x=329000+left+i
        y=6556000-top
        path=Path(f'sources/{name}-{x}-{y}-{w}-{height}.tif')
        if not path.exists():
            url='https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832'
            urlretrieve(url+f'&BBOX={x-.5},{y-height-.5},{x+w+.5},{y+.5}&WIDTH={w+1}&HEIGHT={height+1}&FORMAT=GeoTIFF',path)
        with rasterio.open(path) as src:
            data=src.read(1)
            print(path,src.res,data.min(),data.max())
            assert src.res==(1,1) and data.min()>-10 and data.max()<1500
            z[:,i:i+w+1]=data.clip(0)
    for line,meta in zip(json.load(open('trails.json')),json.load(open('trail-info.json'))):
        if tag in meta[0]:
            assert all(left<=a<=left+width and top<=b<=top+height for a,b in zip(line[::2],line[1::2])),line[:2]
    dest='detail/'+name+'-hike'
    (z*20).round().astype('<u2').tofile(dest+'.bin')
    dy,dx=np.gradient(gaussian_filter(z,1))
    light=(.8-.55*dy+.55*dx)/np.sqrt(1+dx*dx+dy*dy)
    rgb=np.array([170,164,151])*np.clip(.55+.62*light,.35,1.22)[:,:,None]
    rgb[z<.5]=[37,107,125]
    Image.fromarray(rgb.astype('uint8')).save(dest+'.webp',quality=94)
    light=np.zeros_like(z)
    for radius,weight in [(2,.25),(10,.32),(36,.43)]:
        smooth=gaussian_filter(z,radius)
        dy,dx=np.gradient(smooth)
        length=np.sqrt(dx**2+dy**2+1)
        light+=weight*(.5+.45*(dy-dx)/length+.28*np.tanh((z-smooth)/radius))
    Image.fromarray((light.clip(0,1)*255).astype('uint8')).save(dest+'-exposure.webp',quality=92)
