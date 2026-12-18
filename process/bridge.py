"""Blender --background --factory-startup --python process/bridge.py.
Lysefjordbrua: illustrative reconstruction. OSM way 34098876 (ODbL).
https://www.aas-jakobsen.com/wp-content/uploads/2017/09/Lysefjord_referanse_eng.pdf
https://www.kartverket.no/globalassets/til-sjos/nautiske-publikasjoner/den-norske-los-bind3.pdf
Local engine axes X along bridge, Y up, Z across. Portal opens towards +Z.
"""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
from collections import defaultdict
from itertools import accumulate
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parents[1]
parts=defaultdict(list)
def tri(a,b,c,col):
    parts[col].extend([a,b,c])
def quad(a,b,c,d,col):
    tri(a,b,c,col);tri(a,c,d,col)
def strip(a,b,cols):
    for i,col in enumerate(cols):
        j=(i+1)%len(a)
        quad(a[i],a[j],b[j],b[i],col)
def cap(r,col):
    for j in range(1,len(r)-1):tri(r[0],r[j],r[j+1],col)
def beam(a,b,r,color,n=5):
    a,b=Vector(a),Vector(b)
    w=(b-a).normalized()
    u=w.orthogonal().normalized()*r;v=w.cross(u)
    offsets=[u*cos(2*pi*i/n)+v*sin(2*pi*i/n) for i in range(n)]
    strip([a+x for x in offsets],[b+x for x in offsets],[color]*n)
def save(name):
    data=[]
    for col,points in parts.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(x,-z,y) for x,y,z in points],[],[(i,i+1,i+2) for i in range(0,len(points),3)])
        assert not mesh.validate()
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        mat=bpy.data.materials.new(hex(col))
        mat.diffuse_color=tuple(((col>>k)&255)/255 for k in (16,8,0))+(1,)
        mesh.materials.append(mat)
        data.append(dict(color=col,positions=[round(x,3) for v in mesh.vertices for x in (v.co.x,v.co.z,-v.co.y)]))
    dest=root/'models'/(name+'.json')
    dest.write_text(json.dumps(dict(parts=data),separators=(',',':')))
    print(name,dest.stat().st_size)
    parts.clear()
path=[Vector(p) for p in [[-307.132,0],[-287.229,-.885],[-70.017,-8.691],[36.679,-12.527],[158.829,-17.399],[207,-18.257],[229.957,-17.449],[242.122,-16.373],[254.034,-14.871],[265.141,-13.051],[288.084,-7.188],[299.256,-3.204],[307.132,0]]]
dist=[0]+list(accumulate((b-a).length for a,b in zip(path,path[1:])))
L=dist[-1]
def point(s,h,d=0):
    i=next((i for i,k in enumerate(dist[1:]) if s<=k),len(path)-2)
    t=(path[i+1]-path[i]).normalized()
    x,z=path[i]+t*(s-dist[i])+Vector((-t.y,t.x))*d
    return (x,h,z)
def height(s):return 44+9*4*(s/L)*(1-s/L)
light=0xe1dcd0;concrete=0xbebcb3;shade=0x8a8c89;steel=0x55616a;dark=0x333f44
def post(s,d,bot,top,r,q):
    def ring(h,w):return [point(s+x*w,h,d+z*w) for x,z in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    a,b=ring(bot,r),ring(top,q)
    strip(a,b,[shade,light,concrete,0xa19e97]);cap(b,light);cap(a,shade)
def deck(s):
    return [point(s,height(s)+y,z) for z,y in [(-6.15,0),(6.15,0),(6.15,-.65),(3,-2.76),(-3,-2.76),(-6.15,-.65)]]
nodes=sorted(set([*dist,*range(0,int(L),10)]))
for s,t in zip(nodes,nodes[1:]):
    strip(deck(s),deck(t),[0x696d70,light,steel,dark,shade,concrete])
    for d in [-5.96,5.96]:
        beam(point(s,height(s)+1,d),point(t,height(t)+1,d),.17,light,4)
        beam(point(s,height(s),d),point(s,height(s)+1,d),.13,steel,4)
    for d,col in [(-4.7,light),(0,0xead18a),(4.7,light)]:
        quad(point(s,height(s)+.06,d-.09),point(s,height(s)+.06,d+.09),point(t,height(t)+.06,d+.09),point(t,height(t)+.06,d-.09),col)
for s in (36,482):
    print('tower',point(s,0))
    for d in [-8,8]:
        post(s,d,-3,5,4,4);post(s,d,5,107,2.9,1.65)
    for y in [height(s)-5.2,72,99]:
        beam(point(s,y,-8),point(s,y,8),2.25,concrete,4)
for s in [524,563,598]:
    post(s,0,-2,height(s)-2,2.2,1.8)
for d in [-6.85,6.85]:
    def cable(s):
        y=61+45*((s-259)/223)**2
        return point(s,y,d)
    for s in [36+446*i/44 for i in range(44)]:beam(cable(s),cable(s+446/44),.44,0x414b4f)
    for i in range(-17,18):
        s=259+i*12
        beam(cable(s),point(s,height(s),d*.89),.17,0x535d5e,4)
    beam(cable(36),point(-17,43,d),.46,dark)
    beam(cable(482),point(580,38,d),.46,dark)
save('bridge')
# Arch, reveal, inner bore, curb and contrasting portal lip.
def arch(radius,z):
    return [(radius,0,z)]+[(radius*cos(i*pi/16),2.3+radius*sin(i*pi/16),z) for i in range(17)]+[(-radius,0,z)]
a,b,c,d=arch(4.4,0),arch(5.2,0),arch(5.2,-6),arch(4.4,-5)
strip(a,b,[light]*18);strip(b,c,[shade]*18);strip(a,d,[0x353a39]*18)
cap(d,0x0e1315)
quad((-4.4,.02,1),(4.4,.02,1),(4.4,.02,-5),(-4.4,.02,-5),0x4e5251)
for x in (-4.15,4.15):
    beam((x,.1,-5),(x,.1,1),.13,light,4)
    for i in range(3):beam((x,.2+i*.57,.08),(x,.55+i*.57,.08),.15,0xffba42,4)
save('portal')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sources/bridge/structures.blend'))
