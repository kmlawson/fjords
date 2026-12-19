import * as T from '../vendor/three.module.min.js'

// Skåpet. KOKO's Hovedbygning plans and sections, Tõnu Tunnel photographs
// TT82075 and TT61113 at the link below. Sleeping cabin elevations also at
// https://www.behance.net/gallery/44527455/Skapet-Mountain-Lodges-Koko-Architects
// https://www.domusweb.it/en/architecture/2016/09/26/skapet_mountain_lodges.html
const source='https://koko.ee/projects/architecture/skapet'
const zinc=0x46525c, rib=0x687580, trim=0x20292f, pine=0xb17b49
function site(x,z,angle,width,main=false){
  return {x,z,r:main?5:2,source,build(){
    const root=new T.Group()
    root.rotation.y=angle
    function wing(parent,length,w,base,h,slope){
      function part(g,c,x,y,z){
        const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}))
        m.position.set(x,y,z)
        parent.add(m)
        return m
      }
      function box(x,y,z,a,b,d,c){
        return part(new T.BoxGeometry(a,b,d),c,x,y,z)
      }
      const l=length/2,b=w/2
      // Continuously sloping folded zinc skin. Front is local +X.
      const skin=new T.BoxGeometry(length,h,w)
      const pos=skin.attributes.position
      for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setY(i,h/2+pos.getX(i)*slope)
      skin.computeVertexNormals()
      part(skin,zinc,0,base+h/2,0)
      box(0,base,0,length,.19,w,trim)
      const roof=(z,d,c,dy)=>box(0,base+h+dy,z,(length+.09)*Math.hypot(1,slope),.085,d,c).rotation.z=Math.atan(slope)
      roof(0,w+.06,0x78848b,0)
      for(let j=-4;j<=4;j++)roof(j*w/9,.036,rib,.055)
      for(const sign of [-1,1]){
        for(let i=0;i<=11;i++){
          const x=length*(i/11-.5),y=h+x*slope
          box(x,base+y/2,sign*b,.03,y,.055,rib)
        }
        for(const end of [-1,1]){
          box(end*(l-.32),base-1.65,sign*(b-.27),.17,3.3,.17,trim)
        }
      }
      function glass(end,bottom,top,n){
        const x=end*(l+.04), span=w-.52, mid=(top+bottom)/2
        box(x,base+mid,0,.08,top-bottom+.15,span+.16,trim)
        for(let i=0;i<n;i++){
          const z=span*((i+.5)/n-.5)
          box(x+end*.052,base+mid,z,.04,top-bottom,span/n-.043,[0x6b8692,0x8ba4ae,0x748f9c][i%3])
          box(x+end*.074,base+bottom+.21,z,.02,.41,span/n-.044,0x485a61)
        }
      }
      glass(1,.28,h+l*slope-.3,3)
      if(!main){
        box(l+.125,base+2.7,0,.055,.14,w-.5,0xc0ad8f)
        glass(-1,2.45,h-l*slope-.28,2)
      }
      if(!main||slope>0){
        const high=main?h-l*slope-.2:2.31
        for(let i=0;i<24;i++)box(-l-.04,base+high/2,(w-.4)*((i+.5)/24-.5),.09,high,(w-.4)/24-.01,i%3?pine:0x98603b)
        box(-l-.106,base+1.05,0,.055,2.1,1,trim)
        box(-l-.14,base+1.02,0,.05,2.04,.92,0x92603c)
        box(-l-.19,base+1,.32,.07,.04,.18,0xd8d7c9)
        box(-l-.55,base-.105,0,1.13,.18,w,0x8a6449)
        for(let i=0;i<3;i++)box(-l-1.25-.28*i,base-.31-.2*i,0,.3,.16,1.6,pine)
        const flue=(y,r,height)=>part(new T.CylinderGeometry(r,r,height,10),trim,-l*.67,base+h+y,b*.69)
        flue(.37,.112,1.68)
        flue(1.23,.16,.08)
      }
    }
    if(main){
      // Two intersecting halls, the gallery stepping down toward the lake.
      for(const side of [-1,1]){
        const arm=new T.Group()
        arm.rotation.y=side*Math.PI/2
        arm.position.z=-side*4.95
        root.add(arm)
        wing(arm,5.5,4.65,.66,3.36,-.145)
      }
      wing(root,13.9,5.05,.72,3.74,.038)
    }else wing(root,5.7,width,.72,4.64,.113)
    return root
  }}
}
// Orient each glazed end toward Soddatjørna. Angles in buildings.json
// describe an unoriented long axis with either sign.
export const sites=[
  site(18275.9,14382.2,1.229-Math.PI/4,10.8,true),
  site(18249.9,14378.6,Math.PI-.9,3.9),
  site(18261.6,14375.2,1.117,3.8),
  site(18244.2,14397.5,Math.PI-1.699,3.8),
  site(18249.6,14395.6,1.35,3.9),
  site(18239.1,14397.2,1.491,3.9),
  site(18255.1,14373.7,Math.PI-1.466,3.9)
]
