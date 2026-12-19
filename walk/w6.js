import * as T from '../vendor/three.module.min.js'

// Small dry terraces along the two early descents. Each centre leaves room
// for a grazing circuit, off the trail and clear of the mapped water.
const flocks=[
  [[3755,873,1],[3741,872,.93],[3723,879,.81],[3694,919,1],[3669,919,.97],[3655,936,1]],
  [[3058,836,1],[3044,853,.88],[3018,853,1],[3008,864,.86],[2984,853,1]],
  [[2945,841,.91],[2954,825,1],[2937,810,1],[2951,805,.79]],
  [[3757,882,1],[3753,886,.77],[3745,881,1.04],[3749,883,.93]],
  [[3713,891,.98],[3716,890,.72],[3703,912,1],[3699,910,.83],[3688,932,1.02]],
  [[2954,855,1.04],[2956,857,.73],[2952,856,.95],[2953,853,.79]]
]
const tau=2*Math.PI
const smooth=x=>T.MathUtils.smoothstep(x,0,1)
export function mount({site,group,ground,at,state,reduced}){
  if(site!=='kjerag')return
  const wool=new T.InstancedMesh(new T.SphereGeometry(1,10,7),
    new T.MeshLambertMaterial(),flocks.flat().length*64)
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
  function animal([cx,cz,size],time){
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
    for(let j=0;j<=segments;j++){
      const a=j ? .94*Math.cos(j*tau/segments):0,b=j ? .57*Math.sin(j*tau/segments):0
      const X=x+size*(a*c+b*s-.14),Z=z+size*(b*c-a*s-.1)
      pos.setXYZ(shadowIndex++,X,ground(X,Z)+.019,Z)
    }
  }
  function update(){
    const p=at?.(state.d)
    count=shadowIndex=0
    for(const flock of flocks){
      const [x,z]=flock[0]
      if(p&&Math.hypot(x-p.x,z-p.z)>155)continue
      for(const sheep of flock)animal(sheep,reduced?0:state.time)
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
