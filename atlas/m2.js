import * as T from '../vendor/three.module.min.js'

// Byrkjedalstunet, guest buildings west of the former dairy.
// Courtyard and stepped turf roofs https://www.visitnorway.dk/listings/byrkjedalstunet-hotell/14565/
// Stone basement and loft https://assets.simpleviewcms.com/simpleview/image/fetch/c_fill%2Ch_1080%2Cw_1920/f_jpg/q_65/https%3A/res.cloudinary.com/djew0njor/image/upload/v1625829181/m-OiueOddzeKuozaVDXvr.jpg
// Overview https://images.trvl-media.com/lodging/2000000/1720000/1710900/1710854/033b025a.jpg
// Heights, individual doors and obscured elevations are inferred.
const source='https://www.visitnorway.dk/listings/byrkjedalstunet-hotell/14565/'
export const sites=[
  [15788,37386.3,24,10.9,.204,'barn'],
  [15814,37383.3,15.1,10.5,-.058,'loft'],
  [15824.8,37397.9,23.1,7.6,-.04,'rooms'],
  [15796.8,37398.3,17.4,7.2,-3.05,'tile'],
  [15813.7,37405.3,10.3,4.6,.01,'cabin'],
  [15814.4,37413.4,9.4,5.4,2.623,'cabin'],
  [15830.3,37420.6,9.8,4.4,-2.941,'cabin']
].map(([x,z,l,d,a,type])=>({x,z,r:2,source,build:()=>house(l,d,a,type)}))

const cube=new T.BoxGeometry(),materials=new Map()
function house(l,d,a,type){
  const root=new T.Group()
  root.rotation.y=a
  function box(x,y,z,w,h,b,color,rot=0,geo=cube){
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}))
    const m=new T.Mesh(geo,materials.get(color))
    m.position.set(x,y,z)
    m.scale.set(w,h,b)
    m.rotation.x=rot
    root.add(m)
  }
  const barn=type==='barn',loft=type==='loft',rooms=type==='rooms',tile=type==='tile'
  const wall=barn?0x80382e:loft?0x78543c:0x563928,edge=0x38251e,trim=0xeee3c9
  const levels=barn||loft||tile?2:1
  const h=levels*2.52+.32,side=d/2,base=loft?2.7:.36
  box(0,(base-3)/2,0,l-.16,base+3,d-.16,0x797369)
  box(0,(h+base)/2,0,l,h-base,d,wall)
  for(const s of [-1,1]){
    if(loft){
      for(let j=0;j<6;j++)for(let k=0;k<15;k++){
        box((k-7)*.96+.21*(j%2),.23+j*.44,s*(side-.08),.935,.407,.04,
          [0x989182,0x817c74,0xada496,0x726964][(j*j+k*7+j*k)%4])
      }
    }
    for(let y=base+.12;y<h;y+=.24)box(0,y,s*side,l,.036,.044,edge)
    for(const end of [-1,1])box(end*(l/2-.08),(base+h)/2,s*side,.17,h-base,.15,edge)
    const count=Math.round(l/3)
    for(let k=0;k<count;k++){
      const x=l*((k+.5)/count-.5)
      for(let j=0;j<levels;j++){
        const y=j*2.52+1.52,z=s*side
        if(!j && (k===Math.floor(count/2)||rooms&&k===1)){
          box(x,1.28,z,1.42,2.35,.25,edge)
          box(x,1.26,z+s*.14,1.07,2.12,.08,0x25473d)
          box(x,1.86,z+s*.2,.36,.35,.06,0xe6b874)
          box(x,.12,z+s*.36,1.56,.26,.81,0x908476)
          box(x+1,1.96,z+s*.13,.64,.19,.09,0xc38d50)
        }else{
          box(x,y,z,1.18,1.36,.27,edge)
          box(x,y,z+s*.145,.97,1.17,.06,trim)
          box(x,y,z+s*.18,.83,1.02,.03,0x293639)
          box(x,y,z+s*.21,.05,1.04,.04,trim)
          box(x,y,z+s*.21,.88,.045,.04,trim)
        }
      }
    }
  }
  const runs=rooms?3:1,len=l/runs
  for(let n=0;n<runs;n++){
    const x=(n-(runs-1)/2)*len,rise=side*(barn?.65:tile?.58:.48)+(rooms?n*.27:0)
    const pitch=Math.atan(rise/side),span=(side+.44)/Math.cos(pitch)
    const gable=new T.CylinderGeometry(1,1,1,3)
    gable.rotateZ(Math.PI/2)
    gable.rotateX(-Math.PI/2)
    box(x,h+rise/3,0,len,2*rise/3,d/Math.sqrt(3),wall,0,gable)
    for(const s of [-1,1]){
      const angle=s*pitch,y=h+rise/2-.22*rise/side,z=s*(side+.44)/2
      const width=len+(rooms?.03:.74)
      box(x,y,z,width,.25,span,edge,angle)
      box(x,y+.19,z,width-.13,.24,span-.13,barn?0x737577:tile?0x9f5840:[0x83833b,0x93944d,0x717839][n],angle)
      if(barn||tile){
        const strips=Math.floor(width/.65)
        for(let i=1;i<strips;i++)box(x+width*(i/strips-.5),y+.34,z,.045,.058,span-.16,barn?0x515357:0x753d32,angle)
        if(barn)for(let i=-2;i<=2;i++)box(i*3.7,y+.4,z,2.3,.12,1.55,0x36454c,angle)
      }
      for(const t of [-1,1])box(x+t*(width/2-.04),y+.13,z,.1,.42,span+.06,edge,angle)
      if(n===(s>0?runs-1:0)&&rise>1.5){
        box(s*l/2,h+.52,0,.15,.86,.89,trim)
        box(s*(l/2+.09),h+.52,0,.06,.71,.72,0x283536)
        box(s*(l/2+.14),h+.52,0,.05,.72,.055,trim)
        box(s*(l/2+.14),h+.52,0,.05,.05,.74,trim)
      }
    }
  }
  return root
}
