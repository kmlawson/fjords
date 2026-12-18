"""After water.py, derive fine relief shading and a continuous shoreline guard."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image
import rasterio

def read(x):
    with rasterio.open(f'sources/check{x}_6520000.tif') as src:
        return src.read(1)
z=np.hstack([read(329000),read(351500)])
# Extract fine slopes without doubling the large-scale shading in surface.webp.
def lighting(a):
    dy,dx=np.gradient(a,10)
    return (.8-.55*dy+.55*dx)/np.sqrt(1+dx*dx+dy*dy)
fine=lighting(gaussian_filter(z,.55))-lighting(gaussian_filter(z,3))
Image.fromarray(np.clip(128+145*fine,0,255).astype('uint8')).resize((4000,3200)).save('relief.webp',quality=89)

# Compare sampled water to the interpolated mesh. Feather mismatches rather
# than cutting out whole triangles by normal, which produces angular notches.
base=np.fromfile('height.bin','<u2').reshape(721,901).astype('f')
mask=np.asarray(Image.open('shore.png').resize((4500,3600)),dtype='f')/255
for i in range(0,3600,200):
    y,x=np.mgrid[i:i+200,0:4500].astype('f')
    coarse=map_coordinates(base,[(y+.5)/5,(x+.5)/5],order=1,mode='nearest')
    mismatch=abs(coarse-z[i:i+200])
    mask[i:i+200]*=np.clip((22-mismatch)/15,0,1)
# 10 m survey void inside the lake near 59.0866 N, 6.1185 E.
# Only repair the enclosed component on the flat 41 m regional mesh.
# The nearby island reaches 56 m in the source and stays intact.
from scipy.ndimage import label
holes,_=label(mask<.5)
void=holes[278,590]
assert void and (holes==void).sum()<1800
mask[holes==void]=1
mask=gaussian_filter(mask,1.25)
Image.fromarray((mask*255).round().astype('uint8')).resize((3601,2881)).save('smooth-shore.png')

# Rebase the 10 m island to the regional lake height (41 m vs 39 m).
import json
island=np.clip(z[240:261,609:627]-39,0,20)
with open("island.js","w") as out:
    out.write("export default "+json.dumps(np.rint(island*10).astype(int).tolist())+"\n")
