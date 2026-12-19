import * as T from '../vendor/three.module.min.js'

// Low, broken mats between the outcrops in IMG_3339 and IMG_6877.
// All leaf and stem triangles for each species share a single instance batch.
function specimen(kind,variant=0){
  const positions=[],colors=[]
  let seed=7455+kind+variant*6911
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  function face(a,b,c,color,light){
    positions.push(...a,...b,...c)
    const tint=new T.Color(color).multiplyScalar(light)
    for(const p of [a,b,c]){
      const tone=.34+.78*Math.max(0,p[1])
      colors.push(tint.r*tone,tint.g*tone,tint.b*tone)
    }
  }
  if(variant)closeSpecimen(kind,variant,r,face)
  // Bent blades, woody spires and arching fern fronds respectively.
  else for(let i=0;i<[15,8,5][kind];i++){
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

// Close plants share the same local height convention as the wind shader.
function closeSpecimen(kind,variant,r,face){
  const grass=kind===0,fern=kind===2
  for(let i=0;i<[19,9,6][kind];i++){
    const angle=i*2.4+r()*.6,c=Math.cos(angle),s=Math.sin(angle)
    // Young inner fronds stand upright while older ones spread out.
    const age=fern?i/5:0
    const h=fern?1.04-.38*age+.13*r():.63+.48*r()
    const reach=fern?.38+.57*age+.12*r():(1.25-h)*.86+.19*r()
    const bend=fern?.22+.28*age+.09*r():grass?.32*reach:.035
    const light=.75+.42*r()
    const curve=(t,w=0,y=0,out=0)=>{
      const d=(fern?reach*t:.09+reach*t*t)+out
      return [c*d-s*w,h*t-bend*t*t*t+y,s*d+c*w]
    }
    const seedhead=grass&&variant===2&&i%9===0
    const tint=grass?(r()<.22?0xb09a55:0x849444):fern?(r()<.5?0x739838:0x668938):(r()<.4?0x78803c:0x626f31)
    const stem=seedhead?0xb5a36a:fern?0x98a953:grass?tint:0x836333
    const width=seedhead?.007:grass?.014+.012*r():fern?.012:.019
    const steps=fern?7:4
    // Anchor leaves to the actual segmented stalk between its joints.
    const point=(t,w=0,y=0,out=0)=>{
      const f=t*steps,j=Math.floor(f)
      const p=curve(j/steps,w,y,out),q=curve((j+1)/steps,w,y,out)
      if(!j)p[1]-=.14
      return p.map((v,k)=>v+(q[k]-v)*(f-j))
    }
    let a=point(0,-width),b=point(0,width)
    for(let j=1;j<=steps;j++){
      const t=j/steps,w=width*(1-t*t)
      const twist=grass?.016*Math.sin(t*4+i*1.7):0
      const u=point(t,-w,-twist*w/width),v=point(t,w,twist*w/width)
      face(a,b,u,stem,light)
      if(j<steps)face(b,v,u,stem,light*.93)
      a=u
      b=v
    }
    if(grass){
      // Loose panicles above a subset of the tussocks.
      if(seedhead)for(let j=0;j<7;j++){
        const t=.65+.05*j,w=(j%2?1:-1)*(.11-.009*j)
        face(point(t),point(t+.105,w),point(t+.06,w*.42),0xd2b577,light)
      }
      continue
    }
    const bloom=!fern&&variant===2&&r()<.55
    if(bloom){
      // Closed buds taper above the open bells, with a green calyx at the base.
      for(let n=0;n<3;n++){
        const t=.91+n*.045,w=(n-1)*.046
        const base=point(t),tip=point(t,w,.084)
        const ring=[point(t,w-.021,.043),point(t,w,.043,.021),
          point(t,w+.021,.043),point(t,w,.043,-.021)]
        for(let k=0;k<4;k++){
          const next=ring[(k+1)%4]
          face(base,ring[k],next,0x88704e,light)
          face(ring[k],tip,next,k<2?0xe9afc6:0xb06791,light)
        }
      }
    }
    for(let j=0;j<9;j++){
      const t=.2+j*.084+.012*r()
      for(const sign of [-1,1]){
        if(fern){
          // Stagger the two rows and shrink the whole fold toward the apex.
          const root=t+sign*.012
          const taper=Math.sin(Math.PI*(.1+.88*root))
          const len=sign*(.16+.05*age+.035*r())*taper
          const sweep=Math.min(1-root,.065+.04*root+.025*r())
          const droop=(.012+.045*r())*taper*age
          const roll=len*.24*Math.sin(angle+root*3)
          const mid=root+sweep*.44,span=.035*Math.sqrt(taper)
          const tip=point(root+sweep,len,roll-droop)
          const ridge=point(mid,len*.46,roll*.46+.023*taper)
          const base=point(root),rear=point(mid-span,len*.44,roll*.44)
          const front=point(mid+span,len*.44,roll*.44+.006*taper)
          face(base,rear,ridge,tint,light*.84)
          face(rear,tip,ridge,tint,light)
          face(base,ridge,front,tint,light*1.11)
          face(front,ridge,tip,tint,light*1.28)
        }else{
          // Opposite pairs of scale leaves alternate by a quarter turn.
          const w=sign*(.105-.05*t)*(.8+.4*r()),side=j%2?w:0,out=j%2?0:w
          const tip=point(t+.054,side,.03+.03*r(),out)
          face(point(t),tip,point(t+.03,side*.5-out*.34,.014,out*.5+side*.34),tint,light)
          face(point(t),tip,point(t+.03,side*.5+out*.34,.014,out*.5-side*.34),tint,light*1.24)
          if(bloom&&j>=5){
            // Heather bells open from dark throats into four pink lobes.
            const radius=.022+.013*r(),phase=r()*Math.PI
            const rim=Array.from({length:4},(_,k)=>{
              const a=phase+k*Math.PI/2
              return point(t+.054,side+radius*Math.cos(a),.082+.009*(k%2),out+radius*Math.sin(a))
            })
            const throat=point(t+.054,side,.067,out)
            for(let k=0;k<4;k++){
              const next=rim[(k+1)%4]
              face(tip,rim[k],next,k%2?0xbe7097:0xda90ae,light)
              face(throat,next,rim[k],k%2?0x9c476d:0xf1bacb,light)
            }
          }
        }
      }
    }
  }
}

export function mount(ctx){
  const {group,ground,at,site,width,height,state,plantSite}=ctx
  const {green,water,close}=plantSite
  const pulpit=site==='preikestolen'
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const batches=[4800,1550,900].map((capacity,kind)=>{
    const mesh=new T.InstancedMesh(specimen(kind),material,capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    group.add(mesh)
    return mesh
  })
  const matrix=new T.Matrix4(),color=new T.Color(),scale=new T.Vector3()
  let last=-1e6,cover,near=[],active=batches
  // Keep the expensive fronds and flower clusters within five metres.
  ctx.onQuality(tier=>{
    if((tier===3)===!!near.length)return
    if(tier===3){
      near=[1,2].map(variant=>[850,420,420].map((capacity,kind)=>{
        const mesh=new T.InstancedMesh(specimen(kind,variant),material,capacity)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.count=0
        group.add(mesh)
        return mesh
      }))
    }else{
      for(const mesh of near.flat()){
        group.remove(mesh)
        mesh.geometry.dispose()
        mesh.dispose()
      }
      near=[]
    }
    active=batches.concat(...near)
    last=-1e6
  })
  function update(){
    const p=state.roam||at(state.d),key=green(100,100)
    if(Math.abs(last-(state.roam?-100-state.travel:state.d))<1.8&&key===cover)return
    last=state.roam?-100-state.travel:state.d
    cover=key
    for(const mesh of active)mesh.count=0
    const cx=Math.floor(p.x/.62),cz=Math.floor(p.z/.62)
    for(let j=cz-25;j<=cz+25;j++)for(let i=cx-25;i<=cx+25;i++){
      let seed=Math.imul(i,982451653)^Math.imul(j,32452843)
      const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      const x=(i+r())*.62,z=(j+r())*.62
      const dist=Math.hypot(x-p.x,z-p.z)
      if(dist>15||x<2||z<2||x>width-2||z>height-2)continue
      const y=ground(x,z)
      if(pulpit?x>3100:y>945)continue
      const meadow=!pulpit&&((x>3620&&x<3810&&y<752)||(x>2860&&x<3000&&y<847))
      const growth=green(x,z)
      const density=meadow?.98:T.MathUtils.smoothstep(growth,.21,.54)*(pulpit?1-T.MathUtils.smoothstep(x,2110,3030):.47)
      if(r()>density||water(x,z)>.035||close(x,z,.6))continue
      const slope=Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
      if(slope>.69)continue
      const kind=meadow||r()<.55?0:pulpit&&x<1970&&r()<.33?2:1
      const size=(.7+.56*r())*[.205,.33,.39][kind]
      // A shared axis and colour tie the shoots into one irregular patch.
      // On exposed rock, low woody mats spread further than they rise.
      const axis=6.283*r(),dx=Math.cos(axis),dz=Math.sin(axis)
      const spread=.24+.32*r(),depth=spread*(.34+.52*r())
      const woody=kind===1,russet=r()*(pulpit?.36:.68)
      const stature=woody?(pulpit?.65:.43)+.45*r():1
      const light=(.69+.22*Math.sin(.92*x+.5*z)+.22*r())*(1-.14*slope)
      // Nearby heather flowers in drifts. Keep the pattern fixed in world
      // space and independent of the random stream used for placement.
      const drift=near.length&&woody
        ? .5+.24*Math.sin(1.8*x+.83*z)+.19*Math.cos(2.4*z-1.1*x)+.07*Math.sin(5*x+4*z)
        :0
      for(let k=0;k<Math.ceil((kind===0?6:3)*(1-.82*T.MathUtils.smoothstep(dist,4,15)));k++){
        const variant=woody?Number(drift>.28+.2*((i+j+k)%3)):(i+j+k)&1
        const detail=near.length&&dist<5?near[variant][kind]:null
        const batch=detail&&detail.count<detail.instanceMatrix.count?detail:batches[kind]
        if(batch.count>=batch.instanceMatrix.count)break
        const radius=k===0?0:Math.sqrt(r()),angle=k*2.4+r()
        const u=radius*spread*Math.cos(angle),v=radius*depth*Math.sin(angle)
        const X=x+dx*u-dz*v,Z=z+dz*u+dx*v
        if(water(X,Z)>.035||close(X,Z,1.05+size))continue
        const h=size*(.85+.42*r())*(1-.36*radius)
        const w=h*(woody?1.15+.38*r():.88+.32*r())
        matrix.makeRotationY(6.283*r()).scale(scale.set(w,h*stature,w*(.68+.44*r()))).setPosition(X,ground(X,Z)-.018,Z)
        batch.setMatrixAt(batch.count,matrix)
        // Cooler flowering mats break up bronze foliage on the exposed slopes.
        const warmth=russet*(1-.75*drift)
        batch.setColorAt(batch.count++,color.setRGB(1+warmth,.99-.21*warmth,1-.33*warmth).multiplyScalar(light*(.8+.4*r())))
      }
    }
    for(const mesh of active){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      // Replace pending ranges too, since culled patches may skip uploads.
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
      mesh.computeBoundingSphere()
    }
  }
  return {update,dispose(){for(const batch of active)batch.dispose()}}
}
