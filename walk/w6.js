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
const tau=2*Math.PI
const smooth=x=>T.MathUtils.smoothstep(x,0,1)
export function mount({site,group,ground,at,state,reduced}){
  if(site!=='kjerag')return
  const wool=new T.InstancedMesh(new T.SphereGeometry(1,10,7),
    new T.MeshLambertMaterial(),flocks.flat().length*36)
  wool.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Distance culling happens per flock, since these instances move.
  wool.frustumCulled=false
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
  let count,shadowIndex
  function animal([cx,cz,size],time,far){
    const seed=cx*3.27+cz*7.13
    // Smoothly accelerate, walk a short arc, then browse for several seconds.
    const t=(time+Math.abs(seed)%40)/(9+Math.sin(seed)*2)
    const u=t%1,walk=smooth(u/.38),speed=4*walk*(1-walk)
    const phase=Math.floor(t)+walk,angle=seed+phase*1.14
    const sign=cx%2?1:-1
    const x=cx+size*Math.cos(angle),z=cz+sign*size*Math.sin(angle)
    const yaw=-sign*(angle+Math.PI/2),c=Math.cos(yaw),s=Math.sin(yaw)
    const y=ground(x,z)
    const floor=(a,b)=>(ground(x+size*(a*c+b*s),z+size*(b*c-a*s))-y)/size
    matrix.makeRotationY(yaw).scale(new T.Vector3(size,size,size)).setPosition(x,y,z)
    function oval(a,b,h,l,r,w,tint,tilt=0){
      dummy.position.set(a,b,h)
      dummy.rotation.z=tilt
      dummy.scale.set(l,r,w)
      dummy.updateMatrix()
      dummy.matrix.premultiply(matrix)
      wool.setMatrixAt(count,dummy.matrix)
      wool.setColorAt(count++,color.setHex(tint))
    }
    const dark=cx%7===0
    const fleece=dark?0x66554b:[0xf3ebd7,0xe9dec3,0xfff9eb][cx%3]
    const face=dark?0x372e2c:0xe7d9bf
    const stride=phase*tau*2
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
      oval(-.51,hip-.51*slope,0,.082,.145,.076,fleece,.25+.12*Math.sin(time*4+seed))
      for(const side of [-1,1])for(const end of [-1,1]){
        const a=end*.31,b=side*.153
        const gait=stride+(side===1?Math.PI:0)+(end===1?2.6:0)
        const dx=.115*speed*Math.sin(gait)
        const foot=floor(a+dx,b)+.05*speed*Math.max(0,Math.cos(gait))
        const top=hip+slope*a
        oval(a,top-.105,b,.135,.205,.12,fleece)
        oval(a+dx/2,(foot+top-.13)/2,b,.046,(top-.13-foot)/2,.041,face,Math.atan2(dx,top-.13-foot))
        oval(a+dx+.01,foot+.033,b,.054,.051,.043,0x443934)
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
      for(const side of [-1,1]){
        oval(hx+.078,hy+.008,hz+side*.108,.024,.021,.014,0x201710)
        oval(hx+.196,hy-.164,hz+side*.05,.014,.009,.009,0x3d2920)
        oval(hx-.053,hy+.068,hz+side*.172,.057,.035,.112,face)
        oval(hx-.018,hy+.038,hz+side*.213,.01,.038,.026,cx%2?0xffbc16:0xe85430)
      }
    }
    for(let j=0;j<=segments;j++){
      const a=j ? .94*Math.cos(j*tau/segments):0,b=j ? .57*Math.sin(j*tau/segments):0
      const X=x+size*(a*c+b*s-.14),Z=z+size*(b*c-a*s-.1)
      pos.setXYZ(shadowIndex++,X,ground(X,Z)+.019,Z)
    }
  }
  let last=-Infinity
  function update(){
    if(state.time>=last&&state.time-last<.067)return
    last=state.time
    const p=at?.(state.d)
    count=shadowIndex=0
    for(const flock of flocks){
      const [x,z]=flock[0]
      const distance=p?Math.hypot(x-p.x,z-p.z):Infinity
      if(p&&distance>285)continue
      for(const sheep of flock)animal(sheep,reduced?0:state.time,distance>58)
    }
    shadows.visible=wool.visible=count>0
    if(!count)return
    wool.count=count
    wool.instanceMatrix.needsUpdate=wool.instanceColor.needsUpdate=true
    shade.setDrawRange(0,shadowIndex/(segments+1)*segments*3)
    pos.needsUpdate=true
  }
  return {group,update,dispose(){wool.dispose()}}
}
