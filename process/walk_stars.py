"""Build northern walk sky. See walk/stars-LICENSE.txt for redistribution terms."""
import json
from pathlib import Path
from urllib.request import urlopen

url = 'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.6.json'
catalog = json.load(urlopen(url))
rows = []
for star in catalog['features']:
    ra, dec = star['geometry']['coordinates']
    if dec < -33:  # Always below the horizon from both hikes.
        continue
    p = star['properties']
    rows.append([ra, dec, p['mag'], float(p['bv'] or .55)])
Path('walk/star-data.js').write_text(
    '// D3-Celestial stars.6.json, Olaf Frohn. See stars-LICENSE.txt and process/walk_stars.py.\n'
    '// J2000 right ascension and declination in degrees, magnitude, B-V.\n'
    'export const catalog=[\n' + ',\n'.join(map(json.dumps, rows)) + '\n]\n')
print(len(rows))
