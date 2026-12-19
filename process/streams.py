"""NVE ELVIS (N50) centre lines, excluding lake and fictional connections."""
import json,subprocess
from pathlib import Path
from shapely.geometry import LineString,box
root=Path('sources/hydro')
root.mkdir(exist_ok=True,parents=True)
area=box(329000,6518000,374000,6556000)
lines=[]
url='https://kart.nve.no/enterprise/rest/services/Elvenett1/MapServer/2/query'
seen=set()
while True:
 file=root/f'river{len(seen)}'
 if not file.exists():
  subprocess.run(['curl','-fsSLG','--retry','3',url,'--data',f'geometry=329000,6518000,374000,6556000&geometryType=esriGeometryEnvelope&inSR=25832&outSR=25832&outFields=objectid,objekttype,elvenavn,elveordenstrahler&f=json&returnGeometry=true&orderByFields=objectid&resultOffset={len(seen)}','-o',str(file)],check=True)
 page=json.loads(file.read_text())
 for f in page['features']:
  a=f['attributes']
  assert a['objectid'] not in seen
  seen.add(a['objectid'])
  if a['objekttype'] not in ['ElvBekk','ElvBekkMidtlinje']:continue
  for path in f['geometry']['paths']:
   shape=area.intersection(LineString(path))
   for g in getattr(shape,'geoms',[shape]):
    if g.length<.5:continue
    points=[c for x,y in g.coords for c in (round(x-329000),round(6556000-y))]
    lines.append([a['elveordenstrahler'] or 1,a['elvenavn'],points])
 if not page.get('exceededTransferLimit'):break
print(len(seen),len(lines))
Path('streams.json').write_text(json.dumps(lines,ensure_ascii=False,separators=(',',':')))
