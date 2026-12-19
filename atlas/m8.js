import * as T from '../vendor/three.module.min.js'

// Tidligere Jørpeland II kraftverk, OSM building 172194125.
// Historical west and south elevations, used as visual references only
// https://gamlekraftstasjonen.no/wp-content/uploads/2025/08/IMG_0096.jpg
// https://gamlekraftstasjonen.no/wp-content/uploads/2025/07/Kraftstasjonen.jpg
function build(){
  const group=new T.Group(), pos=[],colors=[]
  const stone=0x91897a, slate=0x48525b, flash=0x898e8b, glass=0x263438, oak=0x694637
  // Bake the masonry, roof seams and glazing bars into one draw call.
  function bake(geo,color,x,y,z,rx=0,ry=0,rz=0){
    const c=new T.Color(color)
    geo.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
    const p=geo.attributes.position
    for(let i=0;i<(geo.index?.count??p.count);i++){
      const k=geo.index?geo.index.getX(i):i
      pos.push(p.getX(k),p.getY(k),p.getZ(k))
      colors.push(c.r,c.g,c.b)
    }
    geo.dispose()
  }
  function box(x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
    bake(new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz)
  }
  function hall(x,z,width,length,angle){
    const half=width/2,rise=half*.76, pitch=Math.atan(.76)
    const along=Math.sin(angle), across=Math.cos(angle)
    function part(u,y,v,w,h,d,color,tilt=0){
      box(x+across*u+along*v,y,z+across*v-along*u,w,h,d,color,0,angle,tilt)
    }
    part(0,4,0,width,12,length,stone)
    part(0,-.8,0,width+.24,2.6,length+.24,0x635f59)
    const triangle=new T.Shape()
    triangle.moveTo(-half,0);triangle.lineTo(half,0);triangle.lineTo(0,rise);triangle.closePath()
    bake(new T.ExtrudeGeometry(triangle,{depth:length,bevelEnabled:false}),stone,x-along*length/2,10,z-across*length/2,0,angle)
    for(const s of [-1,1]){
      const len=(half+.35)/Math.cos(pitch)
      part(s*(half+.35)/2,10+rise/2-.09,0,len,.24,length+.6,slate,-s*pitch)
      for(const e of [-1,1]){
        part(s*(half+.35)/2,10+rise/2-.14,e*(length/2+.32),len,.54,.09,flash,-s*pitch)
        part(s*(half-.15),5,e*(length/2-.15),.5,10,.5,0xa49c8b)
      }
      for(let i=1;i<12;i++){
        const a=i*half/12
        part(s*a,10.09+rise-.76*a,0,.07,.09,length+.5,0x606871,-s*pitch)
      }
    }
    part(0,10+rise+.05,0,.26,.25,length+.7,flash)
  }
  hall(2.3,0,11.2,21.5,0)
  hall(-3.7,-2.45,14.3,8.4,-Math.PI/2)
  function facade(x,z,angle){
    function panel(u,y,w,h,c,depth=.08){
      box(x+Math.cos(angle)*u+Math.sin(angle)*depth,y,z-Math.sin(angle)*u+Math.cos(angle)*depth,w,h,.1,c,0,angle)
    }
    function arch(u,base,w,h,door=false){
      const rad=w/2, spring=base+h-rad
      const shape=new T.Shape()
      shape.moveTo(-rad,base);shape.lineTo(-rad,spring)
      shape.absarc(0,spring,rad,Math.PI,0,true);shape.lineTo(rad,base);shape.closePath()
      bake(new T.ShapeGeometry(shape,10),glass,x+Math.cos(angle)*u+Math.sin(angle)*.07,0,z-Math.sin(angle)*u+Math.cos(angle)*.07,0,angle)
      if(door){
        panel(u,(base+spring)/2,w-.12,spring-base,oak,.13)
        for(let j=-2;j<=2;j++)panel(u+j*w/5,(base+spring)/2,.065,spring-base,0x412d26,.2)
        panel(u,spring,w,.12,flash,.2)
        for(let j=-2;j<=2;j++){
          const height=Math.sqrt(rad*rad-(j*w/6)**2)
          panel(u+j*w/6,spring+height/2,.055,height,flash,.18)
        }
      }
    }
    function windowBay(u,y,w,h){
      panel(u,y,w+.26,h+.26,0x70695b,.06)
      panel(u,y,w,h,glass,.13)
      panel(u,y,.065,h,flash,.19)
      for(let j=-1;j<=1;j++)panel(u,y+j*h/4,w,.06,flash,.19)
      panel(u,y-h/2,w+.25,.13,0xbfb5a3,.22)
    }
    return {arch,windowBay,panel}
  }
  const west=facade(-7.9,-2.45,-Math.PI/2)
  for(const u of [-2.55,2.55])west.arch(u,0,3.15,6.2,true)
  for(const u of [-1.34,0,1.34]){
    west.panel(u,10.15,1.04,1.94,glass)
    for(let j=-2;j<=2;j++)west.panel(u,10.15+j*.31,1,.09,0x544e43,.15)
  }
  for(const sign of [-1,1]){
    const end=facade(2.3,sign*10.75,sign===1?0:Math.PI)
    for(const u of [-1.9,1.9])end.windowBay(u,3.3,1.14,2.7)
    for(let j=-2.5;j<=2.5;j++)end.arch(j*1.1,9.6,.64,1.42)
    for(let j=-1;j<=1;j++)end.arch(j*1.1,11.38,.64,1.48)
  }
  const east=facade(7.9,0,Math.PI/2)
  for(let j=-2;j<=2;j++)east.windowBay(j*3.9,5,2.2,6.6)
  const entry=facade(-3.3,7.72,-Math.PI/2)
  entry.arch(-1.25,.35,1.68,4.3,true)
  entry.windowBay(1.19,3.6,1.15,2.15)
  for(const u of [-1.25,1.19])entry.windowBay(u,7.95,1.15,1.72)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.87})))
  group.rotation.y=-.237
  return group
}
export const sites=[{x:2797.9,z:9722.5,r:10,build,source:'https://gamlekraftstasjonen.no/index.php/om_kraftstasjonen/'}]
