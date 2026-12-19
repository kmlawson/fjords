import * as T from '../vendor/three.module.min.js'

// Håheller. Lysefjorden 365 photo gallery, Haheller_01 through _04 and Haheller-loa.
// https://lysefjorden365.com/no/kulturarv/haheller/
// Plan from buildings.json. Heights and unseen openings are estimates.
// Local +X points towards the eastern gables, +Z faces the water.
function farm(barn) {
  const group=new T.Group(), cube=new T.BoxGeometry(), paints=new Map()
  group.rotation.y=(barn?2.85:2.685)-Math.PI
  function box(x,y,z,w,h,d,c,tilt=0) {
    if(!paints.has(c)) paints.set(c,new T.MeshLambertMaterial({color:c}))
    const part=new T.Mesh(cube,paints.get(c))
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.rotation.x=tilt
    group.add(part)
    return part
  }
  const l=barn?19.6:19.4, b=barn?3.4:4.35, floor=barn?1.1:.48
  const eave=barn?3.95:3.8, top=eave+b, timber=barn?0x997350:0xb9b9a8
  const trim=0x524439, stone=0x757169, dark=0x333537
  box(0,(floor-3)/2,0,l-.08,floor+3,2*b-.06,stone)
  box(0,(floor+eave)/2,0,l,eave-floor,2*b,timber)
  box(0,eave,0,l-.012,b*Math.SQRT2,b*Math.SQRT2,timber,Math.PI/4)
  for(const s of [-1,1]){
    const run=b+(!barn&&s<0?1.05:.36), pitch=s*Math.PI/4
    const roof=barn?0xa35438:0x44454a
    box(0,top-run/2+.085,s*run/2,l+.5,.16,run*Math.SQRT2,roof,pitch)
    for(const end of [-1,1])
      box(end*(l/2+.25),top-run/2,s*run/2,.11,.27,run*Math.SQRT2,0x696361,pitch)
    if(barn){
      for(let i=1;i<=15;i++){
        const t=run*(i-.4)/15
        box(0,top-t+.13,s*(t+.13),l+.4,.055,.09,i%3?0x88432e:0xb56542,pitch)
      }
      for(let i=-38;i<=38;i++)
        box(i*.254,(floor+eave)/2,s*b,.081,eave-floor,.07,i%3?0xab8460:0x87694c)
      for(let i=-12;i<=12;i++){
        const h=top-floor-Math.abs(i*.26)
        box(s*l/2,floor+h/2,i*.26,.075,h,.09,0x836949)
      }
      box(s*(l/2+.055),eave,0,.1,.1,2*b,trim)
      box(s*(l/2+.075),floor+1.1,-.3,.1,2.2,1.06,trim)
      box(s*(l/2+.13),floor+1.06,-.3,.06,2.1,.91,0x795332)
      box(s*(l/2+.07),eave+1.19,0,.09,1.32,.94,trim)
      box(s*(l/2+.13),eave+1.19,0,.05,1.15,.8,0xa58963)
      box(-2.6,2.3,s*(b+.085),2.3,2.48,.11,trim)
      for(const j of [-1,1]) box(-2.6+j*.53,2.28,s*(b+.16),1.02,2.36,.08,0xb08a62)
      const w=s>0?2.62:1.32
      box(6,3,s*(b+.08),w+.16,.76,.1,0xd5bd91)
      box(6,3,s*(b+.14),w,.6,.045,0x31434c)
      for(let i=-w/2;i<w/2;i+=.33) box(6+i,3,s*(b+.17),.038,.6,.04,0xd8caa7)
      box(6,3,s*(b+.17),w,.04,.04,0xd8caa7)
    }else{
      for(let i=-16;i<=16;i++)
        box(i*.592,top-run/2+.13,s*(run/2+.13),.045,.05,run*Math.SQRT2,0x58585c,pitch)
      for(let i=1;i<38;i++){
        const y=floor+i*.2, span=Math.min(b,top-y)
        box(s*l/2,y,0,.05,.09,2*span,i%3?0xa3a69c:0xcac8b9)
        if(y<eave) box(0,y,s*b,l,.04,.045,0x9e9f91)
      }
      for(const [z,y,w] of [[-2.12,1.95,1.45],[0,5.06,1.16]]){
        box(s*(l/2+.05),y,z,.08,w+.25,w+.18,trim)
        box(s*(l/2+.11),y,z,.06,w+.1,w,0x899ea0)
      }
      const x=s*4.05
      box(x,top-.15,-.21,1.28,2.55,.94,dark)
      box(x,top+1.12,-.21,1.4,.14,1.05,0x26272a)
      for(const a of [-8,-5.9,-3.3,2,4,7.7]){
        box(a,2,s*(b+.05),1.38,1.74,.11,0xe3dfcd)
        box(a,2,s*(b+.13),1.15,1.49,.08,s>0?0x394b51:0x849292)
        box(a,2,s*(b+.18),.067,1.5,.04,0xd3d0c0)
        for(const y of [1.75,2.25]) box(a,y,s*(b+.18),1.16,.05,.04,0xd3d0c0)
      }
      box(-.55,1.61,s*(b+.08),1.48,2.3,.14,trim)
      box(-.55,1.59,s*(b+.17),1.24,2.19,.07,0x684639)
      box(-.55,.14,s*(b+.6),1.95,.58,1.2,stone)
    }
  }
  box(0,top+.11,0,l+.6,.19,.23,barn?0x783f32:0x686764)
  if(barn){
    box(-2.6,-.61,b+1,3,3,2,stone)
    box(-2.6,.96,b+1,3.3,.17,2.2,trim)
    for(let i=0;i<24;i++) for(let j=0;j<4;j++)
      box((i-11.5)*.804, .85-j*.51,b,.79,.49,.28,[0x858176,0x625f59,0x939087,0x74756c,0x998a79][(i*3+j*2)%5])
  }else{
    for(let i=-4;i<=4;i++) box(i*2.23,2.22,-b-.47,.12,1.47,.12,trim,-.71)
  }
  return group
}
const source='https://lysefjorden365.com/no/kulturarv/haheller/'
export const sites=[
  {x:28357.3,z:8728.7,r:6,build:()=>farm(false),source},
  {x:28321.5,z:8676.4,r:6,build:()=>farm(true),source}
]
