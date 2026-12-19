"""Estimate slope-guard effects at shore.png texel centres. Run from repo root
with sources/env/bin/python process/audit_water.py after process/water.py.
Counts use the binary mask at full resolution, excluding mipmaps and edge AA.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image
import rasterio
from scipy.ndimage import map_coordinates

out = Path("sources/watercheck")
out.mkdir(parents=True, exist_ok=True)
mask = np.asarray(Image.open("shore.png")) >= 128
assert mask.shape == (2881, 3601)
r, c = np.nonzero(mask)
y, x = r * 12.5, c * 12.5  # metres south and east of upper-left
with rasterio.open("sources/check329000_6520000.tif") as west, rasterio.open(
    "sources/check351500_6520000.tif"
) as east:
    assert west.bounds.right == east.bounds.left and west.res == east.res == (10, 10)
    dtm = np.hstack([west.read(1), east.read(1)])
assert dtm.shape == (3600, 4500)
old = np.fromfile("height.bin", "<u2").reshape(721, 901).astype("f")
# A centered difference at the reference grid avoids flagging solely because
# a low-angle, but nonflat, triangle passes the shader's visual guard.
dy, dx = np.gradient(dtm, 10)
flat = map_coordinates(np.hypot(dx, dy), [y/10-.5, x/10-.5], order=1, mode="nearest") < .02
del dy, dx

def test(grid, step, origin):
    # Three.js PlaneGeometry cuts each cell along its SW-NE diagonal.
    u = np.clip((x-origin)/step, 0, grid.shape[1]-1)
    v = np.clip((y-origin)/step, 0, grid.shape[0]-1)
    i = np.minimum(v.astype(int), grid.shape[0]-2)
    j = np.minimum(u.astype(int), grid.shape[1]-2)
    nw, ne, sw, se = grid[i,j], grid[i,j+1], grid[i+1,j], grid[i+1,j+1]
    corner = np.where((u-j)+(v-i) <= 1, nw, se)
    grade = np.hypot(ne-corner, sw-corner)/step
    up = 1/np.sqrt(1+grade**2)
    blocked = up <= .985
    sloping = (grade > .05) & (up >= .992)  # at least 50% slope factor
    return dict(blocked=int(blocked.sum()), blocked_on_flat=int((flat & blocked).sum()),
                sloping_visible=int(sloping.sum())), blocked

a, blocked50 = test(old, 50, 0)
b, blocked10 = test(dtm, 10, 5)
report = dict(mask_samples=len(r), flat_samples=int(flat.sum()), current50=a,
              candidate10=b, recovered_flat=int((blocked50 & ~blocked10 & flat).sum()))
text = json.dumps(report, indent=2)
print(text)
(out/"report.json").write_text(text+"\n")
# Cyan = retained mask, red = suppressed by 50 m mesh despite flat local DTM,
# orange = other suppressed samples.
rgb = np.zeros((*mask.shape, 3), dtype="uint8")
rgb[mask] = [40,140,170]
rgb[r[blocked50],c[blocked50]] = [255,160,30]
red = blocked50 & flat
rgb[r[red],c[red]] = [255,0,0]
Image.fromarray(rgb).save(out/"alignment.png")
