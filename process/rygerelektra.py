"""Build an illustrative Rygerelektra from the supplied photographs.
Blender --background --factory-startup --python process/rygerelektra.py
Dimensions https://rodne.no/en/about-rodne/our-fleet/rygerelektra/
Blender +X bow, Z up. Export Y up, grouped by finish with baked lighting.
"""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from boat_mesh import *
for s in [-1,1]:
    def hull(z,bow,w):
        return [(x,s*y,z) for x,y in [(-21,4-w),(10,4-w),(bow-4,4-.65*w),(bow,3.94),(bow,4.08),(bow-3,4+.92*w),(10,4+w),(-21,4+w)]]
    loft('Twin hull',[hull(-.4,20,.75),hull(1.7,21,1.14)],blue)
    loft('Waterline',[hull(-.35,20,.78),hull(.32,20.42,.92)],navy)
    box('White boot stripe',-2,s*4.94,.4,37,.07,.084,white)
    box('Rubbing strake',-1,s*5.08,1.29,39,.13,.12,cobalt)
loft('Main deck',[level(-21,20.6,5.14,1.6,t=.52),level(-21,20.9,5.14,2.22,t=.5)],blue)
box('Foredeck',17.1,0,2.24,7.25,9.96,.1,deck)
loft('Bulwarks',[level(-21,14.2,5.14,2.2),level(-20.8,14.4,5.14,3.02)],cobalt)
loft('Panoramic windows',[level(-20.8,14.4,5.1,3.02,t=.56),level(-20.12,15.25,4.95,4.94,t=.9)],glass)
loft('Promenade fascia',[level(-20.16,15.3,5.12,4.94,t=.85),level(-19.9,15.56,5.06,5.55,t=1)],white)
box('Sun deck',-12.5,0,5.54,14,9.3,.08,deck)
loft('Upper salon',[level(-5.8,12.8,3.7,5.56,t=.72),level(-5.5,7.4,3.54,7.35,t=.63)],dark)
loft('Saloon roof',[level(-6,7.6,3.85,7.32),level(-6,7.7,3.85,7.57)],white)
loft('Raked forecabin',[level(6,14.7,3.16,5.53),level(6,10.6,3.15,7.56)],white)
loft('Wheelhouse',[level(4,10.48,3.12,7.56,t=.75),level(3.65,10.96,3.31,8.95,t=.9)],glass)
loft('Bridge roof',[level(3.4,11.2,3.56,8.95,t=1),level(3.4,11.2,3.56,9.23,t=1)],white)
for s in [-1,1]:
    y=s*5.15
    box('Red belt',-.12,y,2.14,41.5,.09,.16,red)
    box('Bow skirt',17.5,s*4.98,2.56,6.48,.19,.62,cobalt)
    rail(14.3,20.57,2.82,s*4.97)
    rail(-19.25,-5.8,5.6,s*4.7)
    rail(-5.75,3.25,7.58,s*3.63)
    rail(7.8,13.6,5.58,s*4.54)
    for i in range(22):
        x=-19.15+i*1.55
        rod((x,s*5.11,3.01),(x,s*4.97,4.95),.056,dark,'Window frame')
    for i in range(8):
        x=-4.7+i*1.52
        rod((x,s*3.71,5.57),(x,s*3.55,7.34),.04,trim)
    for x in [-14.8,12.2]:
        box('Door',x,s*5.11,3.65,1.15,.12,2.45,dark)
        box('Door glass',x,s*5.18,4.07,.82,.04,1.22,deck)
    for i in range(4):
        x=-17.6+i*2.12
        box('Bench',x,s*2.3,5.89,.88,2.6,.54,white)
        box('Backrest',x-.35,s*2.3,6.27,.16,2.6,.65,white)
    rod((5,s*2.66,9.2),(5.43,s*1.9,10.92),.19,white,'Radar arch')
    rod((8.7,s*2.7,9.2),(8.7,s*2.7,10.75),.032,white)
    for x in [-7.6,9.4]:
        bpy.ops.mesh.primitive_torus_add(major_radius=.33,minor_radius=.074,major_segments=16,minor_segments=5,location=(x,s*5.19,5.19),rotation=(math.pi/2,0,0))
        bpy.context.object.data.materials.append(materials[red])
    lettering('CRUISE  GREEN',-1.2,s*5.161,2.61,.65,s,white)
    lettering('RYGERELEKTRA',5.2,s*5.134,5.24,.42,s,navy)
    lettering('RODNE FJORD CRUISE',-2.1,s*5.134,5.24,.38,s,navy)
    box('Prow light',20.66,s*4.4,2.59,.18,.4,.25,white)
for y in [-3.9,-2.6,-1.3,0,1.3,2.6,3.9]:
    rod((14.4,y,3),(15.28,y,4.94),.061,trim)
for y in [-2.25,-.78,.78,2.25]:
    rod((10.5,y,7.56),(10.99,y,8.96),.058,dark)
box('Loading gate',20.72,0,2.86,.26,2.26,1.3,trim)
for y in [-2,2]:box('Winch',17,y,2.68,1.18,.7,.85,dark)
rod((5.43,-2,10.92),(5.43,2,10.92),.2,white)
rod((5.43,0,10.9),(5.43,0,12.24),.13,white)
box('Radar',5.43,0,12.2,.4,3.8,.28,white)
box('Radar stripe',5.65,0,12.2,.05,3,.14,red)
for y in [-1,1]:box('Vent',8.65,y,9.48,.68,.54,.52,trim)
box('Rescue craft',-17,0,6.84,1.34,4.4,.58,red)
rod((-18.7,0,5.6),(-17,0,8.56),.14,white)
rod((-17,0,8.56),(-15.4,0,7.55),.105,white)
rod((-20,0,5.5),(-20,0,9.6),.052,white)
for x,z,w,h,c in [(-20.97,9,1.96,1.27,red),(-20.98,9,1.97,.34,white),(-20.71,9,.33,1.28,white),(-20.98,9,1.98,.17,navy),(-20.71,9,.16,1.29,navy)]:
    box('Norwegian flag',x,(0 if c==red else .02 if c==white else .04),z,w,(.018 if c==red else .06 if c==white else .11),h,c)
def cable(t):return (-20+25.43*t,0,9.5+1.5*t-2*t*(1-t))
for i in range(23):
    a,b=cable(i/23),cable((i+1)/23)
    rod(a,b,.019,trim)
    panel([a,(a[0]+.61,0,a[2]),(a[0]+.24,.14,a[2]-.45)],[red,gold,white,blue][i%4])
def fore(x,y):return (x,y,7.6-(x-10.6)*2.03/4.1)
panel([fore(x,y) for x,y in [(11.25,-1),(13.38,-1),(13.38,1),(12.6,.4),(12.35,1),(11.25,1)]],red)
panel([fore(x,y) for x,y in [(11.65,-.56),(12.86,-.56),(12.86,.2),(11.65,.2)]],white)
save('Rygerelektra')
