import * as T from '../vendor/three.module.min.js'

// Mån. Reference photograph for the timberwork, three flues and lean-to
// https://commons.wikimedia.org/wiki/File:Friluftsg%C3%A5rden_M%C3%A5n.jpg
// https://files.solvecms.com/jarenfri-no/a5f9fe4/IMG_8151%20%281%29.jpg?v=1560496724023
// One continuous ridge over two adjoining footprints. Rear openings inferred.
export const sites=[{x:20579.3,z:28648.9,r:15.5,build,source:'https://www.jarenfri.no/friluftsenter/friluftsgarden-man'}]

function build(){
  const group=new T.Group(),cube=new T.BoxGeometry(),paints=new Map()
  group.rotation.y=-1.774
  const red=0xae3025,ox=0x73211b,tar=0x332f2b,stone=0x817c6e,white=0xf6efda,glass=0x243237
  function part(color,x,y,z,geometry=cube){
    if(!paints.has(color)) paints.set(color,new T.MeshStandardMaterial({color}))
    const m=new T.Mesh(geometry,paints.get(color))
    m.position.set(x,y,z)
    group.add(m)
    return m
  }
  function box(color,x,y,z,w,h,d){
    const obj=part(color,x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  const base=6.15, pitch=Math.atan(2.4/3.4)
  box(stone,9.1,-1.3,0,30.5,3.4,6.8)
  box(red,0,1.8,0,12.3,2.8,6.8)
  box(0x474440,15.25,1.8,0,18.2,2.8,6.8)
  const gable=new T.Shape()
  gable.moveTo(-3.4,0)
  gable.lineTo(0,2.4)
  gable.lineTo(3.4,0)
  gable.closePath()
  for(const [x,len,c] of [[-base,12.3,ox],[base,18.2,tar]]){
    part(c,x,3.2,0,new T.ExtrudeGeometry(gable,{depth:len,bevelEnabled:false})).rotation.y=Math.PI/2
  }
  for(const s of [-1,1]){
    for(let i=1;i<15;i++)box(ox,0,.4+i*.185,s*3.41,12.29,.025,.034)
    for(let i=0;i<75;i++)box(i%3?tar:0x554f46,6.22+i*.242,1.8,s*3.43,.065,2.8,.07)
    for(const x of [-4,-1.1,3.65,7.9,10.25,14.9,17.3,19.7,22.1]){
      const w=x===-1.1?.6:1.16,h=x<6?1.26:1
      box(white,x,1.89,s*3.48,w,h,.11)
      box(glass,x,1.89,s*3.55,w-.15,h-.14,.045)
      box(white,x,1.89,s*3.58,.045,h,.036)
      for(const dy of [-.18,.18])box(white,x,1.89+dy,s*3.58,w,.042,.034)
      box(x<6?ox:tar,x,1.85-h/2,s*3.53,w+.14,.085,.24)
    }
    for(const x of [.35,12.6]){
      box(x<6?ox:tar,x,1.41,s*3.5,1.22,2.24,.21)
      box(x<6?red:0x594938,x,1.36,s*3.62,.98,2.08,.06)
      box(stone,x,.08,s*3.84,1.45,.46,.86)
    }
    box(tar,9.1,4.24,s*1.93,31,.23,4.77).rotation.x=s*pitch
    box(0x79803c,9.1,4.46,s*1.93,30.95,.26,4.76).rotation.x=s*pitch
    for(let i=0;i<40;i++){
      const z=.26+3.42*((i*17)%41)/41
      box([0x868842,0x6d773b,0x98904e][i%3],-5.9+i*.77,6.04-z*2.4/3.4,s*z,.77,.09,.52).rotation.x=s*pitch
    }
    for(const x of [-6.42,24.62])box(x<0?ox:tar,x,4.28,s*1.94,.14,.35,4.83).rotation.x=s*pitch
    box(tar,9.1,2.92,s*3.96,31,.18,.15)
    for(const x of [-5.86,6,24])box(tar,x,1.49,s*3.76,.12,3,.12)
    box(white,-6.18,4.29,0,.08,.83,.95)
    box(glass,-6.23,4.29,s*.2,.04,.67,.36)
  }
  // Low end shed with a continuous sod cap and broad boarded door
  box(0x923221,-7.31,-.25,0,2.32,4.44,6.76)
  box(red,-6.73,2.18,0,1.16,.49,6.76)
  box(red,-6.43,2.51,0,.56,.29,6.76)
  box(tar,-7.46,2.4,0,2.91,.22,7.4).rotation.z=.35
  box(0x858a43,-7.46,2.59,0,2.91,.22,7.39).rotation.z=.35
  box(ox,-7.42,1,-3.4,1.51,2,.1)
  box(red,-7.42,.94,-3.47,1.34,1.88,.08)
  box(0xd0ab65,-8.5,1.76,-2.64,.07,.18,1.2)
  for(const x of [-.43,19.8]){
    box(stone,x,5.91,0,.79,1.64,.77)
    box(tar,x,6.78,0,.98,.12,.92)
  }
  part(0x262427,-4.9,6.04,0,new T.CylinderGeometry(.129,.129,2,12))
  part(tar,-4.9,7.05,0,new T.CylinderGeometry(.18,.18,.12,12))
  return group
}
