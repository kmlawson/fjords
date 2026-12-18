"""Build small first-view textures from the published terrain rasters."""
from PIL import Image
from pathlib import Path

Path('overview').mkdir(exist_ok=True)
for name,width in [('surface.webp',1440),('vegetation.webp',1024),('normals.webp',1280),
                   ('relief.webp',1280),('habitat.png',900),('canopy.webp',384)]:
    with Image.open(name) as im:
        im.thumbnail((width,width),Image.Resampling.LANCZOS)
        im.save('overview/'+name,quality=87)
