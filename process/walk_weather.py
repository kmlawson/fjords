"""Monthly frequencies for simulated weather, not a forecast.
ERA5 via Open-Meteo, 2015–24, 08:00 through 18:59 Europe/Oslo.
Cloud at trail level is inferred from near-saturation and low cloud.
"""
from pathlib import Path
import json, urllib.request
stats={}
for site,lat,lon in [('kjerag',59.034,6.594),('preikestolen',58.99,6.19)]:
    file=Path('sources/climate-'+site[0]+'.json')
    if not file.exists():
        urllib.request.urlretrieve(f'https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date=2015-01-01&end_date=2024-12-31&hourly=cloud_cover,cloud_cover_low,relative_humidity_2m,precipitation,temperature_2m&timezone=Europe%2FOslo&models=era5',file)
    data=json.loads(file.read_text())['hourly']
    months=[[0]*8 for _ in range(12)]
    for i,t in enumerate(data['time']):
        if not 8<=int(t[11:13])<=18:continue
        cloud,low,rh,rain,temp=[data[k][i] for k in ('cloud_cover','cloud_cover_low','relative_humidity_2m','precipitation','temperature_2m')]
        if low>=85 and rh>=97:typ=5
        elif rain>=.2:typ=4 if temp<=1 else 6 if rain<1 else 3 if rain<4 else 7
        else:typ=0 if cloud<25 else 1 if cloud<75 else 2
        months[int(t[5:7])-1][typ]+=1
    assert sum(map(sum,months))==3653*11
    stats[site]=months
Path('walk/climate.js').write_text('// Hour counts by month. See process/walk_weather.py for source and classification.\nexport const climate='+json.dumps(stats)+'\n')
