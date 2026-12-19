import * as T from '../vendor/three.module.min.js'

// Low, broken mats between the outcrops in IMG_3339 and IMG_6877.
// All leaf and stem triangles for each species share a single instance batch.
function specimen(kind){
  const positions=[],colors=[]
  let seed=7455+kind
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  function face(a,b,c,color,light){
    positions.push(...a,...b,...c)
    const tint=new T.Color(color).multiplyScalar(light)
    for(const p of [a,b,c]){
      const tone=.34+.78*Math.max(0,p[1])
      colors.push(tint.r*tone,tint.g*tone,tint.b*tone)
    }
  }
  // Bent blades, woody spires and arching fern fronds respectively.
  for(let i=0;i<[15,8,5][kind];i++){
    const angle=i*2.4+r()*.75,c=Math.cos(angle),s=Math.sin(angle)
    const h=.5+.57*r(),reach=(1.18-h)*.8+r()*.24
    const tint=kind===0?(r()<.21?0xb09a55:0x849444):kind===1?0x626f31:0x739838
    const light=.69+r()*.48
    const point=(t,w=0,y=0)=>{
      const d=kind===2?.99*t:.13+reach*t*t
      return [c*d-s*w,h*t-(kind===2?.53*t*t:0)+y,s*d+c*w]
    }
    const w=kind===2?.014:.025
    const a=point(0,-w,-.14),b=point(0,w,-.14),u=point(.55,-w),v=point(.55,w)
    face(a,b,u,tint,light)
    face(u,b,v,tint,light)
    face(u,v,point(1),tint,light)
    if(kind===0)continue
    const fern=kind===2,bloom=!fern&&r()<.28
    for(let j=0;j<6;j++){
      const t=.28+j*.115
      const len=fern?.21*Math.sin(t*3.18):.14*(1.22-t)
      for(const sign of [-1,1]){
        const blade=bloom&&j>=4?0xb27b98:tint
        const tip=point(t+.06,sign*len,fern?.025:.12)
        face(point(t),tip,point(t+.093),blade,light+.15*r())
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

export function mount(ctx){
  const {group,ground,at,site,width,height,state,plantSite}=ctx
  const {green,water,close}=plantSite
  const pulpit=site==='preikestolen'
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const batches=[2600,680,380].map((capacity,kind)=>{
    const mesh=new T.InstancedMesh(specimen(kind),material,capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    group.add(mesh)
    return mesh
  })
  const matrix=new T.Matrix4(),color=new T.Color(),scale=new T.Vector3()
  let last=-1e6,cover
  function update(){
    const p=at(state.d),key=green(100,100)
    if(Math.abs(last-state.d)<1.8&&key===cover)return
    last=state.d
    cover=key
    for(const mesh of batches)mesh.count=0
    const cx=Math.floor(p.x/.88),cz=Math.floor(p.z/.88)
    for(let j=cz-18;j<=cz+18;j++)for(let i=cx-18;i<=cx+18;i++){
      let seed=Math.imul(i,982451653)^Math.imul(j,32452843)
      const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      const x=(i+r())*.88,z=(j+r())*.88
      const dist=Math.hypot(x-p.x,z-p.z)
      if(dist>15||x<2||z<2||x>width-2||z>height-2)continue
      const y=ground(x,z)
      if(pulpit?x>2690:y>886)continue
      const meadow=!pulpit&&((x>3620&&x<3810&&y<752)||(x>2860&&x<3000&&y<847))
      const growth=green(x,z)
      const density=meadow?.88:T.MathUtils.smoothstep(growth,.21,.54)*(pulpit?1-T.MathUtils.smoothstep(x,1840,2690):.24)
      if(r()>density||water(x,z)>.035||close(x,z,.6))continue
      const slope=Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
      if(slope>.69)continue
      const kind=meadow||r()<.55?0:pulpit&&x<1970&&r()<.33?2:1
      const batch=batches[kind],size=(.7+.56*r())*[.205,.33,.39][kind]
      const light=(.69+.22*Math.sin(.92*x+.5*z)+.22*r())*(1-.14*slope)
      for(let k=0;k<Math.ceil((kind===0?6:3)*(1-.82*T.MathUtils.smoothstep(dist,4,15)));k++){
        if(batch.count>=batch.instanceMatrix.count)break
        const X=x+.96*(r()-.5),Z=z+.96*(r()-.5)
        if(water(X,Z)>.035||close(X,Z,1.05+size))continue
        const h=size*(.65+.68*r())
        matrix.makeRotationY(6.283*r()).scale(scale.set(h,h,h)).setPosition(X,ground(X,Z)-.018,Z)
        batch.setMatrixAt(batch.count,matrix)
        batch.setColorAt(batch.count++,color.setScalar(light*(.73+.55*r())))
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  return {update,dispose(){for(const batch of batches)batch.dispose()}}
}
