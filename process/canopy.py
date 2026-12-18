"""Synthetic seamless summer canopy. 256 m square at four pixels per metre."""
import numpy as np
from scipy.ndimage import gaussian_filter,shift
from PIL import Image
rng=np.random.default_rng(481)
n=1024
def lumps(scale):
    a=gaussian_filter(rng.normal(size=(n,n)),scale,mode='wrap')
    return a/a.std()
groves=lumps(42)
h=np.zeros((n,n))
colour=np.zeros((n,n,3))
y,x=np.mgrid[-21:22,-21:22]
for _ in range(5800):
    i,j=rng.integers(0,n,2)
    pine=rng.normal()+groves[i,j]>.64
    r=rng.uniform(7,14) if pine else rng.uniform(10,18)
    top=rng.uniform(9,15)
    d=np.hypot(x,y*rng.uniform(.8,1.2))/r
    crown=top-(d*7 if pine else 5*(1-np.sqrt(np.maximum(0,1-d*d))))
    a,b=(y+i)%n,(x+j)%n
    hit=(d<1)&(crown>h[a,b])
    h[a[hit],b[hit]]=crown[hit]
    hue=np.array([47,84,59] if pine else [91,123,60])
    colour[a[hit],b[hit]]=hue*rng.uniform(.78,1.22)+rng.normal(size=3)*4
h=gaussian_filter(h,.9,mode='wrap')+.32*lumps(1.1)
dy,dx=np.gradient(h)
light=(.8+.64*dy+.45*dx)/np.sqrt(1+dx*dx+dy*dy)
shadow=np.maximum.reduce([np.roll(h,(k,k//2),(0,1))-.22*k for k in range(0,25,2)])
shade=(.67+.47*light)*np.exp(-.17*np.minimum(6,shadow-h))
rgb=colour*shade[:,:,None]+[7,12,8]
Image.fromarray(rgb.clip(0,255).astype('uint8')).save('canopy.webp',quality=93)
