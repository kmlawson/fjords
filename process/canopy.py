"""Synthetic seamless summer canopy. 512 m square at four pixels per metre."""
import numpy as np
from scipy.ndimage import gaussian_filter,shift
from PIL import Image
rng=np.random.default_rng(481)
n=2048
def lumps(scale):
    a=gaussian_filter(rng.normal(size=(n,n)),scale,mode='wrap')
    return a/a.std()
groves=lumps(42)
h=np.zeros((n,n))
colour=np.zeros((n,n,3))
y,x=np.mgrid[-21:22,-21:22]
for _ in range(39500):
    i,j=rng.integers(0,n,2)
    pine=rng.normal()+groves[i,j]>.64
    r=rng.uniform(4,11) if pine else rng.uniform(5,15)
    theta=rng.uniform(0,6.28)
    ax=x*np.cos(theta)-y*np.sin(theta)
    ay=y*np.cos(theta)+x*np.sin(theta)
    top=rng.uniform(6,12)+.27*r
    angle=np.arctan2(ay,ax)
    edge=1+.12*np.sin(angle*3+theta)+.08*np.sin(angle*7-theta)
    d=np.hypot(ax,ay*rng.uniform(.68,1.4))/(r*edge)
    crown=top-(d*7 if pine else 5*(1-np.sqrt(np.maximum(0,1-d*d))))
    a,b=(y+i)%n,(x+j)%n
    hit=(d<1)&(crown>h[a,b])
    h[a[hit],b[hit]]=crown[hit]
    hue=np.array([55,79,60] if pine else [100,117,78])
    colour[a[hit],b[hit]]=hue*rng.uniform(.78,1.22)+rng.normal(size=3)*4
h=gaussian_filter(h,.9,mode='wrap')+.32*lumps(1.1)
dy,dx=np.gradient(h)
light=(.8+.64*dy+.45*dx)/np.sqrt(1+dx*dx+dy*dy)
shadow=np.maximum.reduce([np.roll(h,(k,k//2),(0,1))-.22*k for k in range(0,25,2)])
shade=(.67+.47*light)*np.exp(-.17*np.minimum(6,shadow-h))
rgb=colour*shade[:,:,None]+[7,12,8]
# Encode the relative crown height in alpha for parallax occlusion.
rgba=np.dstack((rgb.clip(0,255),np.clip((h-4)*19,1,255))).astype('uint8')
Image.fromarray(rgba).save('canopy.webp',quality=91)
