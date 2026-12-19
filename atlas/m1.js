import * as T from '../vendor/three.module.min.js'

// Flørli. Fjord elevation and loading door photo references, respectively
// https://media1.thrillophilia.com/filestore/rkpvxt0rbi4e7vkkbwzthrmy0g3x_Fl%C3%B8rli_power_station.jpg
// https://lysefjorden365.com/wp-content/uploads/2021/07/galleri-florli4x4-2.jpg
export const sites=[{x:23403.2,z:11480.6,r:6,build,source:'https://lysefjorden365.com/de/florli/den-besuch-in-florli-planen/'}]

function build(){
  const group=new T.Group(), unit=new T.BoxGeometry(), paints=new Map()
  group.rotation.y=Math.PI+.271
  const wall=0xf5f3eb, trim=0xe1dfd6, glass=0x26343d, steel=0x859094, copper=0x475955
  function mesh(geo,c,x,y,z){
    if(!paints.has(c)) paints.set(c,new T.MeshStandardMaterial({color:c,roughness:.86}))
    const obj=new T.Mesh(geo,paints.get(c))
    obj.position.set(x,y,z)
    group.add(obj)
    return obj
  }
  function box(c,x,y,z,w,h,d){
    const obj=mesh(unit,c,x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  box(0x797773,0,-2,0,66.6,4,14)
  box(wall,0,3.95,0,66.5,7.9,14)
  const gable=new T.Shape()
  gable.moveTo(-7,0);gable.lineTo(0,2.75);gable.lineTo(7,0);gable.closePath()
  mesh(new T.ExtrudeGeometry(gable,{depth:66.5,bevelEnabled:false}),trim,33.25,7.9,0).rotation.y=-Math.PI/2
  for(const s of [-1,1]){
    box(0x595858,0,9.29,s*3.55,66.88,.19,7.65).rotation.x=s*Math.atan2(2.75,7)
    box(trim,0,7.57,s*7,66.65,.27,.45)
    box(wall,0,7.77,s*7,66.8,.15,.62)
    box(copper,0,7.94,s*7.25,66.83,.12,.14)
    const x=s*32.07
    box(wall,x,5.23,5.85,2.43,10.46,2.45)
    box(trim,x,10.46,5.85,2.7,.2,2.7)
    mesh(new T.ConeGeometry(2,1.22,4),copper,x,11.17,5.85).rotation.y=Math.PI/4
    box(0x986955,x,11.9,5.85,.08,.4,.08)
    for(const z of [-1.7,1.35])for(const y of [2.72,7.03]){
      if(y<3 && z>0)continue
      box(glass,s*33.28,y,z,.1,3.57,1.8)
      box(steel,s*33.35,y,z,.07,3.57,.07)
      for(const dy of [-.6,.6])box(steel,s*33.35,y+dy,z,.07,.06,1.8)
    }
    box(steel,s*33.3,2.03,3.31,.14,4.06,4.55)
    box(glass,s*33.38,2,3.31,.07,4,.05)
    box(trim,s*33.39,4.13,3.31,.52,.14,4.8)
  }
  box(copper,0,10.69,0,67,.16,.28)
  // Seventeen recessed bays. Entrance in the twelfth.
  for(let i=0;i<17;i++){
    const x=-26+i*3.5
    box(0xe5e5df,x,3.18,7.017,2.23,5.4,.05)
    box(trim,x,5.98,7.08,2.26,.16,.2)
    if(i===11||i===12){
      box(steel,x,3.78,7.1,1.23,1.04,.14)
      box(glass,x,1.07,7.13,1.52,2.14,.21)
      box(i===11?0x784331:trim,x,1,7.25,.12,2,.09)
      box(steel,x,2.24,7.5,1.94,.13,1)
    }else{
      box(glass,x,2.7,7.09,1.22,3.54,.12)
      box(steel,x,2.7,7.17,.062,3.54,.07)
      for(const y of [2.11,3.29])box(steel,x,y,7.17,1.22,.058,.07)
      box(steel,x,.9,7.18,1.44,.12,.38)
    }
    if(i>=11&&i<=14)box(glass,x,6.66,7.05,1.09,.45,.12)
  }
  box(0x4199ac,-32.1,3.93,7.13,1,5.1,.1)
  for(let i=0;i<5;i++)box(0x245264,-32.5+i*.2,1.83+i*.19,7.2,.2,.9+i*.38,.06)
  // Painted lettering from narrow strokes, read from the fjord
  const letters=[
    [[0,0,0,1],[0,1,.62,1],[0,.54,.51,.54]],
    [[0,1,0,0],[0,0,.6,0]],
    Array.from({length:10},(_,i)=>[i,i+1].flatMap(j=>[.33+.34*Math.cos(j*Math.PI/5),.5+.48*Math.sin(j*Math.PI/5)])).concat([[0,-.11,.67,1.11]]),
    [[0,0,0,1],[0,1,.5,1],[.5,1,.62,.78],[.62,.78,.5,.53],[.5,.53,0,.53],[.22,.53,.68,0]],
    [[0,1,0,0],[0,0,.6,0]],
    [[.32,0,.32,1],[.05,0,.58,0],[.05,1,.58,1]]
  ]
  letters.forEach((strokes,i)=>strokes.forEach(([a,b,c,d])=>{
    box(0x192129,-31.06+.58*i+.32*(a+c),3.05+.32*(b+d),7.105,.64*Math.hypot(c-a,d-b)+.05,.09,.04).rotation.z=Math.atan2(d-b,c-a)
  }))
  box(0x95928a,0,-.13,8.25,67,.34,2.6)
  for(let x=-32;x<=32;x+=4){
    box(0x757570,x,-1.86,9.05,.5,4,.52)
    box(steel,x,.49,9.47,.08,.89,.08)
  }
  for(const y of [.47,.93])box(steel,0,y,9.47,64,.055,.055)
  return group
}
