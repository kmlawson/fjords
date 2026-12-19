import * as T from '../vendor/three.module.min.js'

// Bakken gard, viewed uphill from the approach to the south.
// Farmhouse, flag and solar array https://www.komoot.com/de-de/highlight/871173
// Log store and stonework https://www.dnt.no/dnt-der-du-er/stavanger-turistforening/lokale-turtips/barnevennlige-hytter/
// Plans from buildings.json. Heights and unseen elevations are estimates.
const source='https://www.komoot.com/de-de/highlight/871173'
const storePhoto='https://www.dnt.no/dnt-der-du-er/stavanger-turistforening/lokale-turtips/barnevennlige-hytter/'
export const sites=[
  {x:15287,z:11052.5,r:4,source,build:()=>farm(10.9,8.3,.211,4.55,3.15,'house')},
  {x:15287.2,z:11033.4,r:4,source,build:()=>farm(9.4,6.9,Math.PI-3.075,2.85,2,'solar')},
  {x:15278.2,z:11018.8,r:2,source:storePhoto,build:()=>farm(4.5,4.2,.643,3.65,1.65,'store')}
]
function farm(l,w,angle,eave,rise,kind){
  const g=new T.Group(),cube=new T.BoxGeometry(),paints=new Map()
  g.rotation.y=angle
  const white=0xf6f2e6,red=0x98382b,slate=0x35444a,stone=0x817972
  const store=kind==='store',house=kind==='house',base=store?1.72:house?1.35:.38
  const siding=store?0x76695e:house?0xe5e3d7:0xb6b4a6
  const end=l/2,side=w/2
  function block(x,y,z,a,b,c,color,rx=0,ry=0,rz=0){
    if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color}))
    const m=new T.Mesh(cube,paints.get(color))
    m.position.set(x,y,z)
    m.scale.set(a,b,c)
    m.rotation.set(rx,ry,rz,'YXZ')
    g.add(m)
  }
  function windowAt(x,y,z,width,height,turn=0,trim=white){
    const pane=(dx,dy,d,a,b,c,color)=>block(x+Math.cos(turn)*dx+Math.sin(turn)*d,y+dy,z+Math.cos(turn)*d-Math.sin(turn)*dx,a,b,c,color,0,turn)
    pane(0,0,.045,width+.18,height+.18,.15,trim)
    pane(0,0,.128,width,height,.035,slate)
    pane(0,0,.152,.065,height,.04,trim)
    if(height>.8)for(const s of [-1,1])pane(0,height*s/6,.153,width,.045,.04,trim)
    pane(0,-height/2-.07,.13,width+.27,.09,.22,trim)
  }
  block(0,(base-2)/2,0,l,base+2,w,stone)
  block(0,(base+eave)/2,0,l,eave-base,w,siding)
  const pitch=Math.atan2(rise,side),span=side+.36
  const depth=span/Math.cos(pitch),ridge=eave+rise
  // Horizontal courses follow the rake of both gables.
  for(let j=0;j<16;j++){
    const dz=w*(1-j/16)
    block(0,eave+rise*(j+.5)/16,0,l,rise/16,dz,siding)
  }
  for(const s of [-1,1]){
    const y=ridge-span/2*Math.tan(pitch)
    block(0,y,span*s/2,l+.62,.19,depth,store?0xa1513e:0xc96142,pitch*s)
    block(0,ridge-rise*span/side-.07,span*s,l+.65,.17,.12,store?red:white)
    for(const t of [-1,1]){
      block(t*(end+.32),y,span*s/2,.12,.26,depth,store?red:white,pitch*s)
      block(t*end,(base+eave)/2,s*side,.15,eave-base,.15,store?0x60554c:white)
    }
    for(let j=1;j<depth/.37;j++){
      const z=j*.37*Math.cos(pitch)
      block(0,ridge-z*Math.tan(pitch)+.117,z*s,l+.6,.039,.056,store?0xb96d52:0xdb7953,pitch*s)
    }
    for(let i=0;i<(base+.65)/.34;i++){
      const n=Math.ceil(l/.84)+i%2
      for(let j=0;j<n;j++){
        const x=l*((j+.5)/n-.5)
        block(x,base-.18-.34*i,s*side,l/n-.025,.31,.085,[0x948f86,0xa9a498,0x79766f,0x90877b][(j*3+i*7+j*i)%4])
      }
    }
  }
  block(0,ridge+.105,0,l+.78,.19,.23,0xb14a36)
  if(store){
    for(let i=0;i<11;i++)block(0,base+.08+i*.17,0,l+.14,.14,w+.09,i%2?0x71665e:0x827568)
    block(0,.8,side+.09,1.65,1.8,.15,0x605248)
    for(let i=-3;i<=3;i++)block(i*.22,.8,side+.18,.205,1.78,.04,0x867567)
    windowAt(0,3.08,side+.04,1,.46,0,red)
    return g
  }
  const chimneyX=house?-.78:1.62
  block(chimneyX,ridge-.42,.12,.71,2.58,.67,red)
  block(chimneyX,ridge+.92,.12,.83,.14,.78,0x48423e)
  if(!house){
    for(let j=0;j<8;j++){
      const x=(j-3.5)*1.01
      block(x,ridge-.87,1.9,.99,.09,2.48,0xabaeac,pitch)
      block(x,ridge-.81,1.93,.92,.055,2.39,0x21354c,pitch)
    }
    block(-2.7,1.39,side+.07,1.2,2.14,.12,0x5d5043)
    windowAt(1.65,1.69,side,2.25,1.04)
    block(0,2.53,side+1.13,l,.17,2.48,0x615e59,.105)
    for(const x of [-4.4,-1.45,1.45,4.4])block(x,1.2,side+2.15,.14,2.5,.14,0x907258)
    block(0,.16,side+1.18,l,.34,2.55,0xa98d72)
    return g
  }
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      windowAt(3.13*t,2.99,s*side,1.54,1.47,s<0?Math.PI:0)
      windowAt(s*end,3,2.08*t,1.18,1.42,s*Math.PI/2)
      windowAt(s*end,5.54,2.22*t,.68,.86,s*Math.PI/2)
    }
    windowAt(s*end,5.65,0,1.23,1.44,s*Math.PI/2)
  }
  // South-facing shed dormer and paired casements.
  block(0,5.82,2.24,4.05,1.57,2.75,siding)
  block(0,6.91,2.76,4.54,.2,2.48,0xb85339,.29)
  block(0,6.55,3.94,4.55,.17,.13,white)
  for(const x of [-.69,.69])windowAt(x,5.87,3.62,1.07,.93)
  block(0,2.57,side+.05,1.07,2.22,.15,red)
  block(3.98,.52,side+.09,1.14,1.91,.14,red)
  windowAt(-1.84,.64,side,.97,.65)
  block(-.55,1.42,side+.78,2.69,.19,1.56,0xaaa297)
  for(let j=0;j<11;j++)block(.93+.26*j,1.4-j*.181,side+.79,.29,.15,1.34,0x92887c)
  for(const z of [side+.15,side+1.44]){
    block(2.21,1.36,z,3.51,.86,.105,white,0,0,-.605)
    block(-1.76,.17,z,.14,2.56,.14,white)
  }
  block(-.58,1.95,side+1.5,2.74,.97,.11,white)
  block(7.8,3.04,7,.095,9.1,.095,white)
  block(8.52,6.15,7,1.37,2.75,.04,0xc33639)
  block(8.51,6.99,7,.83,.17,.07,white)
  block(8.51,6.61,7,.18,.69,.07,white)
  return g
}
