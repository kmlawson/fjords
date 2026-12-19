"""Kartverket NHM, 250 m samples aligned with the regional grid (UTM 32N)."""
import subprocess
from pathlib import Path
import numpy as np
import rasterio
url='https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25832&CRS=EPSG:25832&BBOX=288875,6474875,414125,6599125&WIDTH=501&HEIGHT=497&FORMAT=GeoTIFF'
path=Path('sources/horizon.tif')
if not path.exists():
    subprocess.run(['curl','-fsSL',url,'-o',path],check=True)
with rasterio.open(path) as src:
    assert src.xy(172,160)==(329000,6556000) and src.shape==(497,501)
    np.rint(src.read(1).clip(min=0)).astype('<u2').tofile('horizon.bin')
