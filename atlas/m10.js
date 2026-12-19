import * as T from '../vendor/three.module.min.js'

// Langavatn. Two cabins and the south steps in Stavanger Turistforening's photo
// https://media.snl.no/media/61972/standard_langavatn-4403.jpg
// Entrance recess, lower store roof and boardwalk
// https://res.cloudinary.com/ntb/image/upload/w_1024%2Cq_70/v1/cabins/qawbsjogyye4zw0mvwts
// Rear openings, foundation depths and heights estimated from visible elevations.
const source='https://snl.no/Langavatn'
export const sites=[
  {x:33946.6,z:14436.6,r:8,source,build:()=>hut(false)},
  {x:33904.1,z:14385.4,r:6,source,build:()=>hut(true)}
]

function hut(annex){
  const group=new T.Group(), cube=new T.BoxGeometry(), materials=new Map()
  group.rotation.y=Math.PI-(annex?1.514:1.469)
  function box(color,x,y,z,w,h,d){
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color}))
    const part=new T.Mesh(cube,materials.get(color))
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    group.add(part)
    return part
  }
  const wall=annex?0x984737:0x9d3024,trim=0x71221b,iron=0x343337,glass=0x34494d,
        steel=0x999997,deck=0x94806b,shade=0x372321
  const bays=annex?4:6, pitch=annex?2.625:2.3, start=annex?-5.25:-7.7,
        length=bays*pitch, end=start+length, mid=(start+end)/2,
        half=annex?2.7:3.35, floor=annex ? .57 : .74,eave=floor+2.27,
        slope=.53, peak=eave+half*slope, reach=half+.48, angle=Math.atan(slope)
  box(shade,mid,floor-.15,0,length,.28,half*2)
  for(const side of [-1,1]){
    const z=side*half
    for(let i=0;i<=bays;i++){
      const x=start+i*pitch
      box(trim,x,(eave-1.35)/2,z,eave*.047,eave+1.35,.17)
      if(i===bays)continue
      const c=x+pitch/2
      if(!annex && side===1 && i===4){
        box(shade,c,floor+1.13,z-1.1,pitch,2.26,.14)
        box(iron,c,floor+1,z-1,.94,2,.08)
        for(const s of [-1,1])box(trim,c+s*pitch/2,floor+1.12,z-.57,.12,2.24,1.15)
        for(let t=0;t<3;t++)box(deck,c,floor-.09-t*.21,z+.12+t*.33,pitch-.14,.16,.35)
        for(let k=0;k<9;k++)box(deck,c,.09,z+1+k*.185,pitch+.4,.17,.174)
        continue
      }
      box(wall,c,floor+.6,z,pitch,1.2,.095)
      for(let k=-2;k<6;k++)box(k<0?trim:wall,c,floor+.10+k*.204,z+side*.054,pitch-.09,.18,.055)
      const panes=annex||i<2||i===5?2:1
      box(iron,c,floor+1.72,z,pitch,1.09,.11)
      for(let row=0;row<panes;row++)for(const s of [-1,1])
        box(glass,c+s*(pitch-.18)/4,floor+1.445+row*.51,z+side*.064,(pitch-.32)/2,.413,.045)
      if(panes===1)box(wall,c,floor+1.99,z+side*.06,pitch-.14,.52,.06)
    }
    const y=peak-slope*reach/2
    box(steel,mid,y,side*reach/2,length+.95,.135,reach/Math.cos(angle)).rotation.x=side*angle
    for(let i=0;i<=bays*6;i++)
      box(0x626365,start-.4+i*(length+.8)/(bays*6),y+.092,side*reach/2,.045,.063,reach/Math.cos(angle)).rotation.x=side*angle
    for(const x of [start-.49,end+.49])
      box(trim,x,y-.065,side*reach/2,.13,.23,reach/Math.cos(angle)).rotation.x=side*angle
  }
  box(iron,mid,peak+.087,0,length+1,.08,.2)
  for(const x of [start,end]){
    box(wall,x,floor+1.13,0,.11,2.26,half*2)
    for(let k=-17;k<=17;k++){
      const z=k*half/17.5,h=peak-floor-slope*Math.abs(z)
      box(k%3?wall:trim,x,floor+h/2,z,.15,h,half/17.5)
    }
  }
  for(const x of (annex?[1.85]:[-3.95,.88])){
    box(iron,x,peak,.34,.4,1.24,.41)
    box(0x222425,x,peak+.6,.34,.54,.09,.54)
  }
  const dir=annex?1:-1, edge=annex?end:start
  box(iron,edge+dir*.1,floor+1.05,.72,.09,2.1,1.17)
  box(glass,edge+dir*.16,floor+1.31,.72,.05,1.29,.93)
  box(deck,edge+dir*.56,floor-.055,1,.98,.12,half+1)
  for(let i=0;i<9;i++){
    const x=edge+dir*(1.18+i*.3)
    box(deck,x,floor-.18-i*.15,.72,.305,.125,1.39)
    if(i%4===0)for(const z of [.03,1.41])box(trim,x,(floor-.18-i*.15)/2,z,.105,floor+2.15-i*.15,.105)
  }
  for(const z of [.03,1.41]){
    box(trim,edge+dir*2.38,floor+.18,z,3.05,.09,.1).rotation.z=-dir*Math.atan(.5)
    box(shade,edge+dir*2.38,floor-.94,z,3.05,.22,.12).rotation.z=-dir*Math.atan(.5)
  }
  if(!annex){
    box(wall,6.9,1.18,1.61,1.6,2.58,3.45)
    box(iron,6.94,2.67,1.62,2,.13,3.88).rotation.z=-.21
    box(trim,6.62,1.25,3.38,.97,2.3,.09)
    for(let k=0;k<4;k++)box(steel,6.86,.41+k*.52,3.44,.43,.033,.04)
    box(0xd4bc98,7.38,2.09,3.38,.52,.15,.06)
    for(let i=0;i<6;i++)box(deck,4.81,.085,5.15+i*.18,4.78,.14,.17)
    box(deck,6.64,.088,4.19,1.05,.14,1.68)
    box(trim,-8.46,1.46,half,.15,5.35,.15)
    for(const y of [3.08,3.72])box(0x273754,-8.46,y,half+.22,1.02,.57,.085).rotation.x=-.39
    for(const y of [floor+.45,floor+.88])box(trim,-8.55,y,2.39,.08,.075,1.94)
  }
  return group
}
