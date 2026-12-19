import * as T from '../vendor/three.module.min.js'

// Songesand. Photo references for the white quay buildings and camp
// https://st4.depositphotos.com/1655313/22970/i/450/depositphotos_229705948-stock-photo-songesand-norway-june-2018-pier.jpg
// https://lysefjorden365.com/wp-content/uploads/2022/08/Songesand.jpeg
// https://lysefjorden365.com/wp-content/uploads/2021/02/songesand-camp.jpg
// Dimensions in plan from buildings.json. Heights, pitches, openings and
// details of the unseen elevations are illustrative estimates.
const quay='https://lysefjorden365.com/getting-here/'
export const sites=[
  {x:17315.4,z:11037.7,r:4,source:quay,build:()=>house(8.9,6.4,-.347,2.95,1.65,'quay')},
  {x:17315.7,z:11056.2,r:2,source:quay,build:()=>house(4.2,3.1,2.75-Math.PI,2.35,.86,'shed')},
  {x:19980.1,z:9833.8,r:5,source:'https://lysefjorden365.com/pys/songesand-camp/',build:()=>house(11,8.9,Math.PI-2.772,4.15,3.3,'school')}
]

function house(length,width,angle,h,rise,type){
  const g=new T.Group(),cube=new T.BoxGeometry(),paints=new Map()
  g.rotation.y=angle
  function add(color,x,y,z,geometry=cube){
    if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.87}))
    const mesh=new T.Mesh(geometry,paints.get(color))
    mesh.position.set(x,y,z)
    g.add(mesh)
    return mesh
  }
  function block(c,x,y,z,l,a,d){
    const mesh=add(c,x,y,z)
    mesh.scale.set(l,a,d)
    return mesh
  }
  const school=type==='school',shed=type==='shed',a=length/2,b=width/2
  const white=0xfffef6,siding=0xe7e6dc,slate=0x43484a,glass=0x365262,stone=0x938f87
  const roof=school?slate:0x80888a
  block(stone,0,-1.33,0,length-.12,3.34,width-.12)
  block(siding,0,(h+.34)/2,0,length,h-.34,width)
  const triangle=new T.Shape()
  triangle.moveTo(-b,0)
  triangle.lineTo(0,rise)
  triangle.lineTo(b,0)
  triangle.closePath()
  add(siding,a,h,0,new T.ExtrudeGeometry(triangle,{depth:length,bevelEnabled:false})).rotation.y=-Math.PI/2
  const pitch=Math.atan2(rise,b),slope=(b+.26)/Math.cos(pitch)
  for(const s of [-1,1]){
    const z=s*(b+.26)/2,y=h+rise+.06-slope*Math.sin(pitch)/2
    block(roof,0,y,z,length+.56,.15,slope).rotation.x=s*pitch
    for(const side of [-1,1]){
      block(white,side*(a+.29),y,z,.1,.24,slope+.09).rotation.x=s*pitch
      block(white,side*a,(h+.33)/2,s*b,.14,h-.33,.15)
    }
    block(slate,0,h-.26*Math.tan(pitch),s*(b+.28),length+.58,.11,.13)
    block(0xbcbdb7,s*(a-.19),h/2,s*(b+.09),.1,h-.17,.1)
    for(let j=.56;j<h-.12;j+=.23)block(0xd6d6cf,0,j,s*b,length,.027,.043)
  }
  block(roof,0,h+rise+.13,0,length+.69,.14,.24)
  function windowAt(x,y,z,w,t,end=false){
    const frame=(c,u,v,l,d,p)=>end?
      block(c,x+Math.sign(x)*p,y+v,z+u,.055,d,l):
      block(c,x+u,y+v,z+Math.sign(z)*p,l,d,.055)
    frame(white,0,0,w+.21,t+.21,.054)
    frame(glass,0,0,w,t,.09)
    frame(white,0,0,.059,t,.129)
    frame(white,0,t*.13,w,.052,.129)
    frame(white,0,-t/2-.05,w+.26,.085,.155)
  }
  for(const s of [-1,1]){
    if(school){
      for(const x of [-2.1,-.33,1.44,3.21])windowAt(x,2.26,s*b,1.39,2.05)
      for(const z of [-2.25,2.25])windowAt(s*a,2.26,z,1.24,2.05,true)
      windowAt(s*a,h+1.01,0,1.18,1.31,true)
    }else if(!shed){
      for(const x of [-.76,1.15,3.06])windowAt(x,1.68,s*b,1.51,1.28)
      windowAt(s*a,1.68,0,1.63,1.28,true)
      for(let i=0;i<4;i++)block(slate,s*(a+.04),h+.39+.085*i,0,.09,.043,.62)
    }
  }
  const entry=shed?0:school?-4:-2.89
  block(white,entry,1.38,b+.06,1.42,2.26,.1)
  block(school?0x773e34:0x495e62,entry,1.37,b+.13,1.15,2.07,.08)
  if(!shed)block(glass,entry,1.86,b+.18,.86,.75,.04)
  block(0xd2bc89,entry+.4,1.27,b+.22,.18,.05,.08)
  for(let i=0;i<2;i++)block(stone,entry,.08+i*.16,b+(school?1:.47)-i*.17,school?2.2:1.7,.16,(school?2:.94)-i*.34)
  if(school){
    block(slate,entry,2.88,b+.68,2.31,.17,1.74).rotation.x=.16
    for(const s of [-1,1])block(white,entry+s*.93,1.37,b+1.33,.14,2.74,.14)
    block(0x886253,2.86,h+rise-.16,-.67,.74,2.65,.77)
    block(slate,2.86,h+rise+1.2,-.67,.89,.15,.92)
  }
  return g
}
