"""Build close-zoom label index from Kartverket Stedsnavn for vanlig bruk."""
from pathlib import Path
from zipfile import ZipFile
from urllib.request import urlretrieve
import json
import xml.etree.ElementTree as ET

source = Path("sources/ssr.zip")
if not source.exists():
    urlretrieve("https://nedlasting.geonorge.no/geonorge/Basisdata/Stedsnavn/GML/Basisdata_11_Rogaland_25832_Stedsnavn_GML.zip", source)
groups = "stilleståendeVann farvann rennendeVann høyder senkninger kystkontur skråninger ferskvannskontur terrengdetaljer terrengområder gardsbebyggelse kulturminner våtmark vegetasjon dyrkamark bebyggelsesområder".split()
rows = []
with ZipFile(source) as z, z.open(z.namelist()[0]) as f:
    for _, item in ET.iterparse(f):
        if not item.tag.endswith('}Sted'):
            continue
        group = item.findtext('{*}navneobjektgruppe')
        point = item.findtext('.//{*}pos')
        name = item.findtext('.//{*}komplettskrivemåte')
        item.clear()
        if group not in groups or not name or not point:
            continue
        x, y = map(float, point.split()[:2])
        x, y = round(x - 329000), round(6556000 - y)
        if 0 <= x < 45000 and 0 <= y < 38000:
            rows.append((groups.index(group),x,y,name))
print(len(rows),sum(r[0]<3 for r in rows))
Path("atlas/names.json").write_text(json.dumps(sorted(set(rows)),ensure_ascii=False,separators=(',',':')))
