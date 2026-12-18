"""Stylised vehicle ferries based on the two reference photographs."""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from boat_mesh import *
for sveio in [False,True]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials.clear()
    name='Sveio' if sveio else 'Ryfylke'
    end=26 if sveio else 32
    w=6 if sveio else 7
    black=0x191d23
    def block(x,y,z,l,b,h,c,n='Cabin'):box(n,x,y,z,l,b,h,c)
    for z,h,c in [(0,.55,0xa4462d),(.36,2.67,black),(3.03,.15,deck)]:
        loft('Hull',[level(-end,end,w-.55 if z==0 else w,z,t=2.1),level(-end,end,w,z+h,t=2.1)],c)
    for s in [-1,1]:
        for z in [1.05,2.55]:block(0,s*w,z,2*end-4,.2,.19,0x393934,'Fender')
        block(0,s*(w-.58),5.21,2*end-22,1.16,4.3,white,'Vehicle deck wall')
        for t in [-1,1]:
            x=t*(end-11)
            panel([(x,s*w,3.1),(x,s*w,7.35),(x+t*4,s*w,3.1)],white)
            rail(min(x,t*(end-2)),max(x,t*(end-2)),3.2,s*(w-.28))
        for j in range(-5,6):block(j*2.25,s*(w+.04),2,.39,.11,.51,deck,'Hull port')
        lettering(name.upper(),6,s*(w+.04),5,.88,s,black)
        lettering('Tide' if sveio else 'BOREAL',-3.1,s*(w+.04),5.17,1.45,s,0x186892 if sveio else red)
        block(-end+13,s*(w-1),8.67,2.7,1.7,2.76,white,'Funnel')
        block(-end+13,s*(w-1),10.1,2.55,1.55,.22,black)
        block(-end+9,s*(w-1),7.4,5.3,1.62,.87,0xf14a19,'Rescue dinghy')
        rail(-end+13,end-12,7.4,s*(w-.3))
        for i in range(8):block(s*(end-5),i-3.5,3.22,8,.055,.026,white,'Lane')
    block(0,0,7.4,2*end-24,w*2,.28,white,'Roof')
    block(0,0,7.56,2*end-25,w*2-1,.1,deck)
    block(1,0,8.94,17,w*1.6,2.72,white)
    for s in [-1,1]:
        for i in range(9):block(-6.2+i*1.78,s*(w*.8+.02),9.17,1.4,.1,1.2,glass)
        if not sveio:
            for i in range(17):block(-15+i*1.86,s*(w+.025),6.56,1.45,.1,1.16,glass)
    block(1,0,10.38,17.5,w*1.69,.22,white)
    block(1,0,11.1,6,7,1.35,white)
    loft('Bridge glazing',[level(-2.2,4.2,4.4,11.7),level(-2.6,4.6,4.9,13.43)],glass)
    block(1,0,13.6,7.55,10,.38,0xf4d92c if sveio else white)
    for s in [-1,1]:
        for y in [-3,-1,1,3]:rod((1+s*3.2,y,11.7),(1+s*3.6,y,13.45),.065,white)
        rail(-2.6,4.6,13.82,s*4.75)
        rod((s*(end-13),0,7.6),(s*(end-13),0,16),.1,white)
        for z in [13,15]:rod((s*(end-13),-1.6,z),(s*(end-13),1.6,z),.055,trim)
    rod((1,0,13.8),(1,0,17),.24,trim)
    block(1,0,17,.68,4,.28,white,'Radar')
    for j in range(16):
        a=j*math.pi/16;b=(j+1)*math.pi/16
        def gate(t,x):return (end-x,5.6*math.cos(t),3.2+5.6*math.sin(t))
        panel([gate(a,0),gate(b,0),gate(b,1.28),gate(a,1.28)],black,'Ramp arch')
    save(name)
