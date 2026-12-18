"""Build 1 km Kartverket DTM patches aligned to the regional mesh."""
from urllib.request import urlretrieve
from pathlib import Path
import rasterio
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image

for name,x,y in [('preikestolen',337900,6541400),('kjerag',361000,6546100)]:
    w=1801 if name=='kjerag' else 1001
    raw=Path('sources','kjerag-north.tif' if name=='kjerag' else name+'.tif')
    if not raw.exists():
        box=f'{x-.5},{y-.5},{x+w-.5},{y+1000.5}'
        url='https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832'
        urlretrieve(url+f'&BBOX={box}&WIDTH={w}&HEIGHT=1001&FORMAT=GeoTIFF',raw)
    with rasterio.open(raw) as src:
        z=src.read(1)
        print(name,src.res,z.min(),z.max())
        assert src.res==(1,1) and z.shape==(1001,w) and z.min()>-10 and z.max()<1500
    z=z.clip(0)
    (z*20).round().astype('<u2').tofile('detail/'+name+'.bin')
    dy,dx=np.gradient(gaussian_filter(z,1))
    light=(.8-.55*dy+.55*dx)/np.sqrt(1+dx*dx+dy*dy)
    rock=np.array([170,164,151])
    rgb=rock*np.clip(.55+.62*light,.35,1.22)[:,:,None]
    rgb[z<.5]=[37,107,125]
    Image.fromarray(rgb.astype('uint8')).save('detail/'+name+'.webp',quality=94)
