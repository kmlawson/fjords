import bpy,json,math
from mathutils import Vector
from pathlib import Path
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
blue=0x093e94; cobalt=0x1253ad; navy=0x072152; red=0xe42a32
white=0xf6f7f4; trim=0xbcc8ce; deck=0x87959b; dark=0x101923
glass=0x192a3a; silver=0xced5d4; gold=0xffb228
materials={}
def mesh(name,verts,faces,col):
    g=bpy.data.meshes.new(name);g.from_pydata(verts,[],faces);g.update()
    o=bpy.data.objects.new(name,g);bpy.context.collection.objects.link(o)
    if col not in materials:
        m=bpy.data.materials.new(hex(col))
        m.diffuse_color=tuple(((col>>k)&255)/255 for k in (16,8,0))+(1,)
        materials[col]=m
    g.materials.append(materials[col])
    return o
def loft(name,rings,c):
    n=len(rings[0]);v=sum(rings,[])
    f=[list(reversed(range(n))),list(range(len(v)-n,len(v)))]
    for j in range(0,len(v)-n,n):
        for i in range(n):
            k=(i+1)%n;f.append((i+j,k+j,k+j+n,i+j+n))
    return mesh(name,v,f,c)
def level(a,b,w,h,y=0,t=.2):
    return [(x,y+d,h) for x,d in [(a,-w+t),(a+t,-w),(b-t,-w),(b,-w+t),(b,w-t),(b-t,w),(a+t,w),(a,w-t)]]
def box(name,x,y,z,l,w,h,c):
    loft(name,[level(x-l/2,x+l/2,w/2,z+d,y,min(.025,w/5,l/5)) for d in (-h/2,h/2)],c)
def rod(a,b,r,c,name='Rail'):
    a,b=Vector(a),Vector(b);axis=(b-a).normalized()
    u=axis.orthogonal().normalized()*r;v=axis.cross(u)
    loft(name,[[tuple(p+u*math.cos(i*math.pi/3)+v*math.sin(i*math.pi/3)) for i in range(6)] for p in [a,b]],c)
def panel(v,c,name='Panel'):mesh(name,v,[list(range(len(v)))],c)
def lettering(text,x,y,h,size,s,c):
    curve=bpy.data.curves.new(text,'FONT');curve.body=text;curve.align_x='CENTER';curve.align_y='CENTER'
    curve.size=size;curve.space_character=1.16;curve.resolution_u=2
    obj=bpy.data.objects.new(text,curve);bpy.context.collection.objects.link(obj)
    obj.location=(x,y,h);obj.rotation_euler=(math.pi/2,0,math.pi if s==1 else 0)
    if c not in materials:
        m=bpy.data.materials.new(hex(c));materials[c]=m
        m.diffuse_color=tuple(((c>>k)&255)/255 for k in (16,8,0))+(1,)
    curve.materials.append(materials[c])
def rail(a,b,z,y):
    rod((a,y,z+.93),(b,y,z+.93),.038,silver)
    rod((a,y,z+.48),(b,y,z+.48),.018,trim)
    for i in range(math.ceil(b-a)+1):
        x=a+(b-a)*i/math.ceil(b-a);rod((x,y,z),(x,y,z+.94),.027,silver)
def save(name):
    bpy.ops.wm.save_as_mainfile(filepath=str(root/('sources/'+name+'.blend')))
    # Bake face light into a single indexed mesh for mobile.
    deps=bpy.context.evaluated_depsgraph_get()
    verts=[];indices=[];palette=[];lookup={}
    for obj in bpy.context.scene.objects:
        ev=obj.evaluated_get(deps);g=ev.to_mesh();g.calc_loop_triangles()
        c=g.materials[0].diffuse_color
        for tri in g.loop_triangles:
            normal=tri.normal @ obj.matrix_world.to_3x3().transposed()
            factor=.8+.2*normal.z+.09*normal.x-.09*normal.y
            color=sum(round(min(1,c[i]*factor)*255)<<(16-8*i) for i in range(3))
            for j in tri.vertices:
                x,y,z=obj.matrix_world@g.vertices[j].co
                key=(round(x,3),round(z,3),round(-y,3),color)
                if key not in lookup:
                    lookup[key]=len(palette);verts.extend(key[:3]);palette.append(color)
                indices.append(lookup[key])
        ev.to_mesh_clear()
    (root/('models/'+name.lower()+'.json')).write_text(json.dumps(dict(vertices=verts,colors=palette,indices=indices),separators=(',',':')))
    print(len(palette),len(indices)//3)
