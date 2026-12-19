"""Kjerag · Earth Search Sentinel-2 Level-2A scene classifications, native 20 m."""
import json,subprocess,concurrent.futures as cf
from pathlib import Path
import numpy as np,rasterio
from rasterio.windows import Window
from scipy.ndimage import maximum_filter
from PIL import Image
cache=Path('sources/hydro')
cache.mkdir(exist_ok=True,parents=True)
def fetch(file,url):
 if not file.exists() or file.stat().st_size<500:
  subprocess.run(['curl','--retry','2','--max-time','55','-fsSL',url,'-o',str(file)],check=True)
 return file
def observe(f):
 a=f['assets']['scl']
 file=cache/(f['id']+'.tif')
 try:
  with rasterio.open(fetch(file,a['href'])) as src:
   assert src.crs.to_epsg()==32632 and src.res==(20,20)
   row,col=src.index(360000,6548000)
   img=src.read(1,window=Window(col-1,row-1,302,202))
  # Exclude dark, unclassified, cloud, cirrus, shadow, saturated and missing
  # pixels plus one 20 m cell around them. Retain water separately.
  valid=maximum_filter(~np.isin(img,[4,5,6,11]),3)==0
  data=np.where(valid,np.where(img==11,3,np.where(img==6,2,1)),0)[1:-1,1:-1]
  return data,f
 except Exception as e:print(f['id'],e,flush=True)
jobs={}
for year in range(2020,2027):
 url=f'https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=6.54,59.02,6.65,59.06&datetime={year}-04-01T00:00:00Z/{year}-07-31T23:59:59Z&limit=100'
 seen=set()
 for f in json.loads(fetch(cache/f's{year}',url).read_text())['features']:
  day=f['properties']['datetime'][:10]
  if day in seen or '32VLL' not in f['id']:continue
  seen.add(day)
  key=year,(int(day[5:7])-4)*2+int(int(day[8:])>15)
  jobs.setdefault(key,[]).append(f)
def choose(item):
 key,fs=item
 options=[]
 for f in sorted(fs,key=lambda f:f['properties']['eo:cloud_cover']):
  result=observe(f)
  if result is None:continue
  options.append(result)
  if np.mean(result[0]>0)>.86:break
 if not options:return
 data,f=max(options,key=lambda o:np.count_nonzero(o[0]))
 name=f['id']
 out=Path('snow');out.mkdir(exist_ok=True)
 im=Image.fromarray(data.astype('uint8'),'P')
 im.putpalette([134,139,142,125,101,65,36,110,148,231,249,255])
 im.save(out/(name+'.png'))
 print(key,name,np.bincount(data.ravel()),flush=True)
 return dict(id=name,date=f['properties']['datetime'][:10],slot=key[1],counts=np.bincount(data.ravel(),minlength=4).tolist())
with cf.ThreadPoolExecutor(5) as pool:
 results=list(filter(None,pool.map(choose,sorted(jobs.items()))))
Path('snow/index.json').write_text(json.dumps(results,indent=1))
