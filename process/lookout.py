"""Run with blender -b -P process/lookout.py from the repository root."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=defaultdict(list)
def face(col,*points):
    parts[col].append([(x,-z,h) for x,z,h in points])
def beam(a,b,w,col):
    p,q=Vector(a),Vector(b)
    axis=(q-p).normalized()
    u=axis.cross(Vector((0,0,1))).normalized() if abs(axis.z)<.99 else Vector((1,0,0))
    v=axis.cross(u)
    ring=[(u*i+v*j)*w/2 for i,j in ((1,1),(-1,1),(-1,-1),(1,-1))]
    for i,r in enumerate(ring):
        t=ring[i-1]
        face(col,p+t,q+t,q+r,p+r)
    face(col,*[q+r for r in ring])
wood='b77d4f'; light='dbac77'; dark='573929'; glass='243440'
def p(t,r,h):return (-.7+r*math.cos(t),5.95+r*math.sin(t),h)
def angle(i):return -2.02+2.31*i/24
def strip(i,r,h,R,H,col):
    a,b=angle(i),angle(i+1)
    face(col,p(a,r,h),p(b,r,h),p(b,R,H),p(a,R,H))
for i in range(24):
    a,b=angle(i),angle(i+1)
    strip(i,.01,0,16.9,0,'ae8969')
    strip(i,16.9,0,16.9,-.44,dark)
    strip(i,14,0,14,.9,wood)
    strip(i,14,.9,14,3.52,[glass,'344654','26333d'][i%3])
    strip(i,14,3.52,14,4.15,dark)
    strip(i,14.84,3.72,14.84,4.04,wood)
    for j in range(3):
        r=14.84-j*4.94
        strip(i,r,4.04+j*.96,r-4.94,5+j*.96,['aa9180','b39b87','bca590','bba18b'][i%4])
        strip(i,r,4.05+j*.96,r-.1,4.07+j*.96,'735c4d')
    beam(p(a,14.84,4.06),p(a,1,6.75),.052,'765e4d')
    beam(p(a,14,0),p(a,14,4),.19,wood)
    beam(p(a,16.76,0),p(a,16.76,1),.09,dark)
    for h in (.35,.68,1):beam(p(a,16.76,h),p(b,16.76,h),.08,light)
    if i%3==0:
        beam(p(a,13,-24),p(a,13,0),.48,dark)
        beam(p(a,13,-4),p(a,16.5,-.22),.26,wood)
        beam(p(a,10,-.26),p(a,16.8,-.26),.36,wood)
for t in [angle(0),angle(24)]:
    face(wood,p(t,0,0),p(t,14,0),p(t,14,4.2),p(t,0,6.94))
    for j in range(1,14):beam(p(t,j,0),p(t,j,6.94-.195*j),.07,light)
# Rear entrance wing and stepped gable
def wing(x,z,h):return (-.65+.79*x-.613*z,5.95+.613*x+.79*z,h)
for side in (-1,1):
    z=side*4.1
    face(wood,wing(-15,z,-5),wing(0,z,-5),wing(0,z,4.7),wing(-15,z,4.7))
    face('927764',wing(-15.55,z*1.13,4.54),wing(.35,z*1.13,4.54),wing(.35,0,7.08),wing(-15.55,0,7.08))
    for i in range(32):beam(wing(-15.5+i*.5,z*1.13,4.55),wing(-15.5+i*.5,0,7.1),.045,'c6ad90')
    for j in range(5):
        x=-13+j*2.5
        face(glass,*[wing(x+u,z*1.012,h) for u,h in ((0,1.8),(1.35,1.8),(1.35,3.46),(0,3.46))])
        beam(wing(x+.68,z*1.02,1.8),wing(x+.68,z*1.02,3.46),.09,light)
for x in [-15,0]:
    face(wood,*[wing(x,z,h) for z,h in ((-4.1,-4),(4.1,-4),(4.1,4.7),(0,7),(-4.1,4.7))])
face(dark,*[wing(-15.1,z,h) for z,h in ((-1,0),(1,0),(1,3),(-1,3))])
# Export the same triangulated Blender faces used in the editable file.
output=[]
for tint,faces in parts.items():
    mesh=bpy.data.meshes.new(tint)
    vertices=[];indices=[]
    for f in faces:
        indices.append(list(range(len(vertices),len(vertices)+len(f))))
        vertices.extend(f)
    mesh.from_pydata(vertices,[],indices);mesh.update()
    obj=bpy.data.objects.new('Øygardstøl '+tint,mesh)
    bpy.context.collection.objects.link(obj)
    material=bpy.data.materials.new(tint)
    material.diffuse_color=tuple((b/255)**2.2 for b in bytes.fromhex(tint))+(1,)
    mesh.materials.append(material)
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        n=tri.normal
        output.append([tint,round(.7+.26*abs(n.z)+.12*abs(n.x),2),*[[round(v,3) for v in (x,h,-y)] for x,y,h in (mesh.vertices[i].co for i in tri.vertices)]])
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sources/oygardstol.blend'))
(root/'lookout.js').write_text('export default '+json.dumps(output,separators=(',',':'))+'\n')
