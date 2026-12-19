"""Run at repo root with rasterio and numpy. Forsand kai, Entur NSR:StopPlace:58497."""
import json, datetime as dt, subprocess, xml.etree.ElementTree as ET
import numpy as np
from rasterio.io import MemoryFile

terrain='https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832&BBOX=332208.5,6532674.5,332308.5,6532774.5&WIDTH=100&HEIGHT=100&FORMAT=GeoTIFF'
prediction='https://vannstand.kartverket.no/tideapi.php?tide_request=locationdata&lat=58.901522&lon=6.087929&fromtime=2025-06-20T23:00&totime=2025-06-22T01:00&datatype=PRE&refcode=NN2000&lang=en&interval=10&dst=1&tzone=1'
def get(url):
    return subprocess.check_output(['curl','-fsSL',url])
with MemoryFile(get(terrain)) as mem, mem.open() as src:
    assert src.xy(36,42)==(332251,6532738)
    patch=src.read(1)[35:38,41:44]
    deck=round(float(np.median(patch))*100)
tree=ET.fromstring(get(prediction))
assert tree.findtext('.//reflevelcode')=='NN2000'
print(tree.find('.//location').attrib, patch)
start=dt.datetime.fromisoformat('2025-06-21T00:00:00+02:00')
series={dt.datetime.fromisoformat(w.get('time')):float(w.get('value')) for w in tree.iter('waterlevel')}
cm=[series[start+dt.timedelta(minutes=i*10)] for i in range(145)]
with open('atlas/tide.js','w') as out:
    for name,value in dict(deck=deck,cm=cm,terrain=terrain,prediction=prediction).items():
        print('export const', name, '=', json.dumps(value),file=out)
