import * as T from '../vendor/three.module.min.js'

// Small dry terraces along the two early descents. Each centre leaves room
// for a grazing circuit, off the trail and clear of the mapped water.
const flocks=[
  [[3752,910,1.03],[3748,895,1.06],[3743,901,0.76],[3725,911,0.97],[3754,900,0.77],[3757,909,0.83],[3749,905,0.96],[3739,903,1.06]],
  [[3705,940,0.9],[3733,920,0.87],[3732,925,0.85],[3722,936,1.0],[3726,939,0.85],[3709,947,0.89],[3708,936,0.86],[3697,940,1.04],[3713,940,0.83]],
  [[3682,958,0.79],[3685,954,1.02],[3683,977,0.85],[3690,952,0.98],[3687,966,0.85],[3669,974,0.79],[3672,945,1.02],[3691,960,0.86],[3693,973,1.02],[3680,970,0.76],[3680,962,1.01]],
  [[3642,988,0.86],[3669,993,0.76],[3660,986,0.96],[3645,1000,0.95],[3656,992,0.95],[3681,984,1.02],[3654,997,1.05],[3654,985,0.98],[3672,996,0.99],[3652,990,0.91],[3660,979,0.94],[3657,1004,0.93]],
  [[3706,1014,0.87],[3693,1017,0.85],[3705,1001,0.87],[3701,977,0.91],[3700,1018,0.82],[3696,1010,1.03],[3685,985,0.99]],
  [[3764,958,1.03],[3755,962,0.86],[3763,942,0.93],[3747,936,0.9],[3767,945,1.03],[3763,968,0.88],[3764,938,0.84],[3771,953,0.91]],
  [[2943,865,1.05],[2953,870,0.94],[2956,886,1.01],[2954,877,0.76],[2945,878,0.96],[2947,892,0.96],[2940,858,0.86],[2947,883,0.93],[2944,871,0.91]],
  [[2941,893,0.77],[2923,897,0.88],[2948,910,0.87],[2941,910,0.92],[2912,909,0.79],[2922,907,1.02],[2929,887,0.98],[2933,906,0.92],[2929,908,0.88],[2931,891,0.85],[2933,897,0.96],[2936,890,0.85]],
  [[2923,933,0.79],[2919,934,0.88],[2923,942,0.87],[2920,928,0.94],[2932,932,0.95],[2913,937,0.86],[2917,942,1.02],[2905,929,0.89],[2929,951,0.97],[2926,923,1.02]],
  [[2886,956,0.8],[2911,959,0.78],[2914,963,0.74],[2907,946,1.05],[2916,959,0.99],[2887,948,1.02],[2914,951,0.81],[2912,968,0.82],[2907,952,0.96],[2899,957,0.9]],
  [[2881,994,1.04],[2889,982,0.79],[2887,986,1.0],[2882,985,0.84],[2878,1002,0.99],[2879,998,0.77],[2901,966,0.83],[2882,990,0.87]],
  [[2992,906,0.91],[2987,923,0.75],[2988,908,0.76],[2993,917,1.04],[2992,911,0.74],[2949,905,0.83]]
]
const tau=2*Math.PI,bodyLocks=68,ruffLocks=12
const smooth=x=>T.MathUtils.smoothstep(x,0,1)
// A shared scalloped surface gives each lock smaller curls. Sample by
// direction so duplicated vertices at triangle boundaries stay together.
function lockGeometry(){
  const geo=new T.IcosahedronGeometry(1,3)
  const {position:pos,normal}=geo.attributes,colors=[]
  const radial=new T.Vector3(),gradient=new T.Vector3()
  function curl(x,y,z){
    return Math.sin(7*x+3*y)*Math.cos(8*y-2*z)*Math.sin(6*z+4*x)
      +.28*Math.sin(13*x-9*z+4*y)*Math.cos(12*y+3*z)
  }
  for(let i=0;i<pos.count;i++){
    const {x,y,z}=radial.fromBufferAttribute(pos,i)
    const wave=curl(x,y,z),r=1+.085*wave
    pos.setXYZ(i,x*r,y*r,z*r)
    // Local +Y points out of the coat. Deep folds shade the roots.
    const root=1-smooth(y),light=1+.12*wave-.21*root
    colors.push(light,light-.025*root,light-.055*root)
    // Sample the tangent slope once so shared edges have matching normals.
    const d=.015
    gradient.set(curl(x+d,y,z)-curl(x-d,y,z),
      curl(x,y+d,z)-curl(x,y-d,z),curl(x,y,z+d)-curl(x,y,z-d))
    gradient.addScaledVector(radial,-gradient.dot(radial))
    radial.addScaledVector(gradient,-.045/(2*d*r)).normalize()
    normal.setXYZ(i,radial.x,radial.y,radial.z)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}
// Sample the coat once per nearby sheep. Advancing by a golden turn
// between locks keeps the edges of neighbouring curls from lining up.
function coat(seed,fleece){
  const tint=new T.Color(fleece)
  let n=0
  function jitter(){
    const v=Math.sin(seed+ ++n*12.9898)*43758.5453
    return v-Math.floor(v)-.5
  }
  const start=jitter()+.5
  return Array.from({length:bodyLocks},(_,i)=>{
    const a=((i+.5+jitter())/bodyLocks-.5)*.96
    const arc=((start+i*.618034)%1-.5)*5.6+.26*jitter()
    const radius=Math.sqrt(1-3*a*a)
    // Wrap down the flanks and tuck the lower locks into the belly.
    const depth=.258+.038*jitter()
    // Warm, dusty tips along the belly and lower flanks.
    const dust=smooth(.15-Math.cos(arc)+.18*jitter())
    const shade=tint.clone().multiplyScalar(1.015+.145*jitter())
    shade.r*=1-.12*dust
    shade.g*=1-.18*dust
    shade.b*=1-.25*dust
    return {a,y:.025+(depth+.027)*radius*Math.cos(arc),z:depth*radius*Math.sin(arc),
      length:.119+.062*jitter(),height:.089+.038*jitter(),width:.105+.036*jitter(),
      tilt:.77*jitter(),roll:arc+.5*jitter(),
      tint:shade.getHex()}
  })
}
export function mount({site,group,ground,at,state,reduced,onQuality,ultraGeometry}){
  if(site!=='kjerag')return
  const herds=flocks.map(flock=>flock.map(home=>({home,x:home[0],z:home[1]})))
  if(at)state.sheep=herds.flat()
  const wool=new T.InstancedMesh(new T.SphereGeometry(1,10,7),
    new T.MeshLambertMaterial(),flocks.flat().length*36)
  wool.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Distance culling happens per flock, since these instances move.
  wool.frustumCulled=false
  wool.userData.sheep=true
  ultraGeometry?.(wool,()=>new T.SphereGeometry(1,16,11))
  const shade=new T.BufferGeometry(),vertices=[],indices=[],rgba=[]
  const segments=16
  for(let i=0;i<flocks.flat().length;i++){
    const base=vertices.length/3
    for(let j=0;j<=segments;j++){
      vertices.push(0,0,0)
      rgba.push(.025,.018,.012,j?0:.55)
      if(j)indices.push(base,base+j%segments+1,base+j)
    }
  }
  shade.setIndex(indices)
  const pos=new T.Float32BufferAttribute(vertices,3)
  shade.setAttribute('position',pos)
  shade.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  const shadows=new T.Mesh(shade,new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }))
  shadows.frustumCulled=false
  group.add(wool,shadows)
  const dummy=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color()
  let count,shadowIndex,detailCount,details,lockCount,locks,ultra=false,last=-Infinity
  onQuality?.(i=>{
    ultra=i===3
    if(ultra&&!details){
      // Separate the textured fleece from smooth facial features and legs.
      details=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshLambertMaterial(),herds.flat().length*64)
      details.instanceMatrix.setUsage(T.DynamicDrawUsage)
      details.frustumCulled=false
      locks=new T.InstancedMesh(lockGeometry(),new T.MeshLambertMaterial({vertexColors:true}),herds.flat().length*(bodyLocks+ruffLocks+5))
      locks.instanceMatrix.setUsage(T.DynamicDrawUsage)
      locks.frustumCulled=false
      group.add(details,locks)
    }
    if(!ultra&&details){
      group.remove(details,locks)
      locks.geometry.dispose()
      locks.material.dispose()
      locks.dispose()
      locks=null
      details.geometry.dispose()
      details.material.dispose()
      details.dispose()
      details=null
    }
    last=-Infinity
  })
  function animal(animal,time,far,close){
    if(animal.eatenUntil>time)return
    const [cx,cz,size]=animal.home
    const seed=cx*3.27+cz*7.13
    // Smoothly accelerate, walk a short arc, then browse for several seconds.
    const t=(time+Math.abs(seed)%40)/(9+Math.sin(seed)*2)
    const u=t%1,walk=smooth(u/.38),speed=animal.flee!=null?1:4*walk*(1-walk)
    const phase=Math.floor(t)+walk,angle=seed+phase*1.14
    const sign=cx%2?1:-1
    const x=animal.x=cx+size*Math.cos(angle)+(animal.dx||0),z=animal.z=cz+sign*size*Math.sin(angle)+(animal.dz||0)
    const yaw=animal.flee??(-sign*(angle+Math.PI/2)),c=Math.cos(yaw),s=Math.sin(yaw)
    const y=ground(x,z)
    const floor=(a,b)=>(ground(x+size*(a*c+b*s),z+size*(b*c-a*s))-y)/size
    matrix.makeRotationY(yaw).scale(new T.Vector3(size,size,size)).setPosition(x,y,z)
    function oval(a,b,h,l,r,w,tint,tilt=0,extra=false,roll=0){
      dummy.position.set(a,b,h)
      dummy.rotation.set(roll,0,tilt,extra==='lock'?'ZXY':'XYZ')
      dummy.scale.set(l,r,w)
      dummy.updateMatrix()
      dummy.matrix.premultiply(matrix)
      const batch=extra==='lock'?locks:extra?details:wool
      const index=extra==='lock'?lockCount++:extra?detailCount++:count++
      batch.setMatrixAt(index,dummy.matrix)
      batch.setColorAt(index,color.setHex(tint))
    }
    const dark=cx%7===0
    const fleece=dark?0x66554b:[0xf3ebd7,0xe9dec3,0xfff9eb][cx%3]
    const pied=ultra&&!dark&&cz%4===0
    const face=dark?0x372e2c:pied?0x55443c:0xe7d9bf
    const ram=ultra&&size>=.97&&(cx+cz)%3===0
    const stride=animal.flee!=null?time*13:phase*tau*2
    const hip=.54+.012*speed*Math.sin(2*stride)+.004*Math.sin(time*2+seed)
    const slope=Math.atan((floor(.32,0)-floor(-.32,0))/.64)
    oval(0,hip,0,.55,.34,.305,fleece,slope)
    if(far){
      oval(.56,hip-.12+.13*Math.sin(phase*4),0,.16,.18,.14,face)
      for(const a of [-.3,.3])oval(a,.22+slope*a,0,.08,.25,.13,face)
    }else{
      for(let i=0;i<9;i++){
        const a=(i-4)*.087
        oval(a,hip+.09+a*slope,0,.21,.264-.55*a*a,.304-.56*a*a,fleece,slope)
      }
      if(close){
        animal.coat??=coat(seed,fleece)
        // Rotate the coat with the body on steep grazing slopes.
        const cos=Math.cos(slope),sin=Math.sin(slope)
        for(const lock of animal.coat)
          oval(lock.a*cos-lock.y*sin,hip+lock.a*sin+lock.y*cos,lock.z,lock.length,lock.height,lock.width,
            lock.tint,slope+lock.tilt,'lock',lock.roll)
      }
      oval(-.51,hip-.51*slope,0,.082,.145,.076,fleece,.25+.12*Math.sin(time*4+seed))
      for(const side of [-1,1])for(const end of [-1,1]){
        const a=end*.31,b=side*.153
        const gait=stride+(side===1?Math.PI:0)+(end===1?2.6:0)
        const dx=.115*speed*Math.sin(gait)
        const contact=floor(a+dx,b)
        const foot=contact+.05*speed*Math.max(0,Math.cos(gait))
        const top=hip+slope*a
        oval(a,top-.105,b,.135,.205,.12,fleece)
        if(close){
          // The hock bends backwards and the front knee bends forward.
          const knee=a+dx*.46+end*(.032+.039*speed*Math.max(0,Math.cos(gait)))
          const joint=foot+(top-.13-foot)*.5
          oval((a+knee)/2,(top-.13+joint)/2,b,.056,(top-.13-joint)/2+.036,.05,face,Math.atan2(knee-a,top-.13-joint))
          oval(knee,joint,b,.05,.058,.046,face,0,true)
          oval((knee+a+dx)/2,(joint+foot)/2,b,.036,(joint-foot)/2+.014,.033,face,Math.atan2(a+dx-knee,joint-foot),true)
        }else oval(a+dx/2,(foot+top-.13)/2,b,.046,(top-.13-foot)/2,.041,face,Math.atan2(dx,top-.13-foot))
        if(close){
          // A short pastern meets the two claws. Seat both on the local slope.
          const grade=Math.atan2(floor(a+dx+.05,b)-contact,.05)
          const crossSlope=floor(a+dx,b+.022)-contact
          oval(a+dx-.006,foot+.055,b,.041,.036,.04,dark||pied?face:0xcab89c,grade,true)
          for(const toe of [-1,1]){
            const lateral=b+toe*.022
            oval(a+dx+.014,foot+.028+toe*crossSlope,lateral,.058,.031,.023,
              toe===side?0x51433c:0x3e332f,grade-.13,true)
          }
        }else oval(a+dx+.01,foot+.033,b,.054,.051,.043,0x443934)
      }
      const lift=Math.max(1-smooth((u-.29)/.16),smooth((u-.88)/.12))
      const neckY=hip+.36*slope
      const hx=.72-.085*lift,hz=.048*Math.sin(time*1.6+seed)
      const hy=T.MathUtils.lerp(floor(.83,hz)+.216+.014*Math.sin(5*time+seed),neckY+.32,lift)
      const tilt=Math.atan2(hy-neckY,hx-.33)
      oval((hx+.33)/2,(hy+neckY)/2,hz/2,Math.hypot(hx-.33,hy-neckY)/2+.085,.158,.156,fleece,tilt)
      oval(hx,hy,hz,.158,.158,.127,face)
      oval(hx+.091,hy-.066,hz,.156,.092,.093,face,-.73)
      oval(hx+.177,hy-.153,hz,.052,.045,.069,dark?0x1f1917:0xb88d80,-.63)
      oval(hx-.028,hy+.113,hz,.127,.074,.126,fleece)
      if(close){
        // Stagger two rings of fleece along the moving neck, from shoulder to poll.
        for(let j=0;j<ruffLocks;j++){
          const arc=j*tau/ruffLocks+seed
          const along=.49+.23*(j%2),out=.132*Math.cos(arc)
          oval(.33+(hx-.33)*along-out*Math.sin(tilt),
            neckY+(hy-neckY)*along+out*Math.cos(tilt),hz*along+.132*Math.sin(arc),
            .112,.062,.091,animal.coat[j].tint,tilt,'lock',arc)
        }
        for(let j=-2;j<=2;j++)
          oval(hx+.037-.013*j*j,hy+.148-.006*j*j,hz+.046*j,.067,.049,.045,
            fleece,.35*Math.sin(seed+j),'lock',j*.42)
        oval(hx+.123,hy-.025,hz,.056,.032,.039,pied?0xe8dbc5:face,-.84,true)
      }
      for(const side of [-1,1]){
        oval(hx+.078,hy+.008,hz+side*.108,.024,.021,.014,0x201710)
        oval(hx+.196,hy-.164,hz+side*.05,.014,.009,.009,0x3d2920)
        const ear=close?side*(.17+.12*Math.sin(time*3+seed+side)):0
        oval(hx-.053,hy+.068,hz+side*.172,.057,.035,.112,face,0,false,ear)
        if(close){
          oval(hx-.027,hy+.069,hz+side*.209,.032,.023,.066,dark||pied?0x906961:0xd6a293,0,true,ear)
          // Amber irises, horizontal pupils and a small corneal reflection.
          oval(hx+.079,hy+.008,hz+side*.118,.019,.016,.008,0x976639,0,true)
          oval(hx+.08,hy+.008,hz+side*.125,.015,.005,.003,0x1b1411,0,true)
          oval(hx+.073,hy+.03,hz+side*.112,.034,.009,.012,face,-.18,true)
          oval(hx+.081,hy+.014,hz+side*.128,.005,.005,.004,0xfffcea,0,true)
          oval(hx+.152,hy-.171,hz+side*.035,.061,.021,.036,face,-.48,true)
          oval(hx+.177,hy-.187,hz+side*.058,.033,.004,.006,0x493029,-.38,true)
          if(ram){
            // Taper from the poll around the ear towards the cheek.
            for(let k=0;k<11;k++){
              const theta=.95+k*.46,r=.15-.007*k,w=.046-.0027*k
              oval(hx-.028+r*Math.cos(theta),hy+.03+r*Math.sin(theta),hz+side*(.128+.009*k),
                r*.32+.012,w,w,k<4?0x9b8061:0xc7ae86,theta+Math.PI/2,true)
            }
          }
        }
        const tagY=hy+.038-side*.041*Math.sin(ear)
        oval(hx-.018,tagY,hz+side*.213,.01,.038,.026,cx%2?0xffbc16:0xe85430)
        if(close){
          oval(hx-.008,tagY+.021,hz+side*.213,.006,.009,.009,0x584636,0,true)
          oval(hx-.003,tagY+.021,hz+side*.213,.003,.005,.005,0xd3b982,0,true)
        }
      }
    }
    for(let j=0;j<=segments;j++){
      const a=j ? .94*Math.cos(j*tau/segments):0,b=j ? .57*Math.sin(j*tau/segments):0
      const X=x+size*(a*c+b*s-.14),Z=z+size*(b*c-a*s-.1)
      pos.setXYZ(shadowIndex++,X,ground(X,Z)+.019,Z)
    }
  }
  function update(){
    if(state.time>=last&&state.time-last<.067)return
    last=state.time
    const p=state.roam||at?.(state.d)
    count=shadowIndex=detailCount=lockCount=0
    for(const flock of herds){
      const [x,z]=flock[0].home
      const distance=p?Math.hypot(x-p.x,z-p.z):Infinity
      if(p&&distance>285)continue
      for(const sheep of flock)animal(sheep,reduced?0:state.time,distance>58,
        ultra&&distance<=58&&Math.hypot(sheep.x-p.x,sheep.z-p.z)<32)
    }
    if(details){
      locks.visible=lockCount>0
      locks.count=lockCount
      if(lockCount)locks.instanceMatrix.needsUpdate=locks.instanceColor.needsUpdate=true
      details.visible=detailCount>0
      details.count=detailCount
      if(detailCount)details.instanceMatrix.needsUpdate=details.instanceColor.needsUpdate=true
    }
    shadows.visible=wool.visible=count>0
    if(!count)return
    wool.count=count
    wool.instanceMatrix.needsUpdate=wool.instanceColor.needsUpdate=true
    shade.setDrawRange(0,shadowIndex/(segments+1)*segments*3)
    pos.needsUpdate=true
  }
  return {group,update,dispose(){wool.dispose();details?.dispose();locks?.dispose()}}
}
