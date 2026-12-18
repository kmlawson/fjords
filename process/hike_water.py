"""Derive lake outlines from connected, level DTM surfaces. Use regional
water only as a seed. No per-triangle slope cutoff in the renderer."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
for site,left,top,w,h in [('preikestolen',6300,13000,3600,1600),('kjerag',32000,8100,4600,2000)]:
    z=np.fromfile('detail/'+site+'-hike.bin','<u2').reshape(h+1,w+1).astype('i')
    src=Image.open('smooth-shore.png')
    seeds=np.array(src.transform((w+1,h+1),Image.Transform.AFFINE,(.08,0,left*.08+.46,0,.08,top*.08+.46),Image.Resampling.BILINEAR))>127
    # An almost level lake can oscillate a few cm from raster interpolation.
    flat=(nd.maximum_filter(z,3)-nd.minimum_filter(z,3))<=3
    labels,n=nd.label(flat)
    sizes=np.bincount(labels.ravel())
    hits=np.bincount(labels[seeds],minlength=n+1)
    keep=(sizes>=100)&(hits>=50)
    keep[0]=False
    mask=keep[labels]
    for i,sl in enumerate(nd.find_objects(labels),1):
        if not keep[i]:continue
        area=tuple(slice(max(0,a.start-25),a.stop+25) for a in sl)
        level=np.median(z[sl][labels[sl]==i])
        grown=nd.binary_propagation(labels[area]==i,mask=np.abs(z[area]-level)<=3)
        mask[area]|=grown
        if sizes[i]>500:print(site,level/20,sizes[i],grown.sum())
    mask|=z<=1
    mask=nd.binary_closing(mask,iterations=2,border_value=0)|mask
    Image.fromarray(np.rint(nd.gaussian_filter(mask.astype('f'),1)*255).astype('uint8')).save('detail/'+site+'-hike-water.png')
