import * as T from '../vendor/three.module.min.js'

// Jacket, pack, skin and cap.
const outfits=[
  [0xc94926,0x294659,0xd79870,0x253544],
  [0x167777,0x7f332d,0x93573b,0xe1ac44],
  [0x2e5586,0x33383a,0xefba93,0xb83829],
  [0xc38b28,0x344841,0xbf8056,0x253345],
  [0x833949,0x244465,0xf3bb99,0xced2c0]
]

export function mount({group,at,state,length,ground,site,reduced}){
  const end=at(length)
  // Offsets from the last mapped point on the two rock shelves.
  const visitors=site==='kjerag'
    ? [[4,3,.8],[5,4,-2.4]]
    : [[-6,2,-1.4],[-7.4,2.2,1.8],[-7,3.5,2.9]]
  const bodies=new T.InstancedMesh(new T.SphereGeometry(1,9,7),new T.MeshLambertMaterial(),300)
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage)
  bodies.frustumCulled=false
  group.add(bodies)
  const pose=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),paint=new T.Color()
  let count
  function piece(color,x,y,z,w,h,r,angle=0,roll=0){
    part.position.set(x,y,z)
    part.rotation.set(angle,0,roll)
    part.scale.set(w,h,r)
    part.updateMatrix()
    bodies.setMatrixAt(count,matrix.multiplyMatrices(pose.matrix,part.matrix))
    bodies.setColorAt(count++,paint.setHex(color))
  }

  function draw(id,x,z,yaw,travel=null){
    const [coat,pack,skin,hat]=outfits[id%outfits.length]
    const size=.94+.035*(id%4),pants=0x292f38,boot=0x392f28
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    const floor=(a,b)=>ground(x+size*(a*cos+b*sin),z+size*(b*cos-a*sin))
    const y=floor(0,0)
    pose.position.set(x,y,z)
    pose.rotation.y=yaw
    pose.scale.setScalar(size)
    pose.updateMatrix()
    const walking=travel!==null&&!reduced
    const phase=walking?travel/(1.16*size)+id*.21:0
    const sway=Math.sin(phase*Math.PI*2)
    const hip=.86+.032*sway*sway
    const idle=Math.sin(state.time*1.4+id)
    const top=hip+.006*idle
    piece(pants,0,hip,0,.185,.135,.139)
    piece(coat,0,top+.28,.025,.223,.347,.157,.12)
    piece(coat,0,top+.51,.05,.235,.126,.155)
    piece(skin,0,top+.704,.075,.107,.145,.116)
    piece(skin,0,top+.682,.184,.023,.029,.028)
    piece(hat,0,top+.79,.063,.121,.094,.134)
    piece(hat,0,top+.757,.153,.113,.015,.103)
    piece(pack,0,top+.32,-.173,.196,.321,.139,.12)
    piece(pack,0,top+.25,-.276,.152,.174,.07,.12)
    piece(0xb8b8ab,0,top+.306,-.344,.097,.013,.008)
    for(const side of [-1,1]){
      piece(0x222b33,side*.138,top+.422,.136,.032,.159,.028,-.3)
      piece(0x222b33,side*.134,top+.548,.014,.036,.053,.139)
      piece(0x15191e,side*.046,top+.707,.181,.039,.023,.015)
      const swing=walking?sway*side*.17:idle*.016
      piece(coat,side*.238,top+.383,.027-swing*.5,.075,.193,.082,swing*3,side*.12)
      piece(coat,side*.258,top+.105,.083-swing,.062,.162,.067,swing*2-.47)
      piece(skin,side*.26,top-.031,.154-swing*1.3,.047,.079,.05)
      // During stance the boot travels backwards at walking speed. During
      // swing it catches up on a smooth arc, bending the knee to clear rock.
      const t=(phase+(side===1?.5:0))%1
      const f=walking?.29-1.16*t+1.16*T.MathUtils.smoothstep(t,.5,1):side*.065
      const lift=t>.5?.13*Math.sin((t-.5)*Math.PI*2):0
      const a=side*.109
      const ankle=T.MathUtils.clamp((floor(a,f)-y)/size,-.32,.32)+.098+lift
      const span=hip-ankle
      const knee=f*.5+Math.sqrt(Math.max(.003,.408**2-(span*span+f*f)/4))
      const mid=(hip+ankle)*.5+f*.12
      piece(pants,a,(hip+mid)/2,knee/2,.09,Math.hypot(hip-mid,knee)/2+.055,.095,-Math.atan2(knee,hip-mid))
      piece(pants,a,(mid+ankle)/2,(knee+f)/2,.068,Math.hypot(mid-ankle,knee-f)/2+.051,.074,Math.atan2(knee-f,mid-ankle))
      const incline=Math.atan2(floor(a,f-.07)-floor(a,f+.16),size*.23)
      piece(boot,a,ankle-.022,f+.041,.078,.085,.148,incline)
      piece(0x171719,a,ankle-.067,f+.041,.081,.031,.154,incline)
    }
  }
  function update(){
    const here=at(state.d)
    count=0
    // Two streams spaced along the trail. Only sample nearby walkers.
    for(const sign of [-1,1]){
      const travel=(reduced?0:state.time)*(sign<0?1.08:.91)
      const start=(sign<0?14:39)+sign*travel
      const gap=site==='kjerag'?147:115
      for(let i=Math.ceil((state.d-105-start)/gap);i*gap+start<state.d+105;i++){
        const d=start+i*gap
        if(d<0||d>length-3)continue
        const p=at(d),a=at(d-sign*.85),b=at(d+sign*.85)
        const yaw=Math.atan2(b.x-a.x,b.z-a.z)
        let dx=Math.cos(yaw)*.81,dz=-Math.sin(yaw)*.81
        if(Math.abs(ground(p.x+dx,p.z+dz)-p.y)>.66){dx*=.62;dz*=.62}
        draw(Math.abs(i*2+(sign+1)/2),p.x+dx,p.z+dz,yaw,travel)
      }
    }
    if(Math.hypot(end.x-here.x,end.z-here.z)<125)
      visitors.forEach(([x,z,yaw],i)=>draw(i+2,end.x+x,end.z+z,yaw))
    bodies.count=count
    bodies.visible=count>0
    if(count)bodies.instanceMatrix.needsUpdate=bodies.instanceColor.needsUpdate=true
  }
  update()
  return {update,dispose(){bodies.dispose()}}
}
