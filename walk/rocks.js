import * as T from '../vendor/three.module.min.js'

// Matrix, dark minerals and feldspar for three kinds of fjord gravel.
const gravels=[
  [0x908678,0x453d37,0xd7b399], // pink granite
  [0x747777,0x343840,0xd2cdc1], // banded gneiss
  [0x515757,0x292d31,0x939d91]  // amphibolite
]
function mineralStone(kind){
  const geometry=new T.IcosahedronGeometry(.105,8)
  const position=geometry.attributes.position,colors=[]
  const [matrix,mica,spar]=gravels[kind].map(hex=>new T.Color(hex))
  const quartz=new T.Color(0xede2ca),tint=new T.Color()
  const phase=kind*2.3
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)/.105,y=position.getY(i)/.105,z=position.getZ(i)/.105
    // Sample in local space so shared edges stay closed as the stone spins.
    const grain=Math.sin(19*x+13*z+phase)*Math.cos(17*y-11*z)
    const band=y+(.38-.32*kind)*x+.095*Math.sin(5*z+phase)+.026*Math.sin(9*x+3*z)
    const layers=Math.sin(22*band+phase)
    // A tapered quartz seam with a thinner branch along a cross fracture.
    const seam=band-.18+.035*grain
    const vein=Math.max(0,1-Math.abs(seam)*(8+3*Math.sin(4*z+phase)),
      .68-12*Math.abs(seam+.34*(x-.15))-Math.max(0,-3*x))
    const relief=.065*Math.sin(4*x+2*y+phase)*Math.cos(5*z-phase)
      +.055*Math.sin(2*z+phase)*Math.cos(2*x-y)
    // Worn fracture planes interrupt the rounded silhouette.
    const radius=.105*Math.min(.99+relief+.016*grain+.012*vein,
      .86/Math.max(.1,x*.8+y*.6),.9/Math.max(.1,-z*.8-y*.6),
      (.83+.04*kind)/Math.max(.1,-.8*x+.6*z))
    position.setXYZ(i,x*radius,y*radius*(1-.065*kind),z*radius)
    tint.copy(matrix).lerp(mica,Math.max(0,kind===1 ? .72*layers-.23*grain : -grain))
    tint.lerp(spar,Math.max(0,(grain-.3)*1.35))
    tint.multiplyScalar(.95+.13*layers)
    tint.lerp(quartz,vein)
    colors.push(tint.r,tint.g,tint.b)
  }
  geometry.computeVertexNormals()
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return {geometry,material:new T.MeshStandardMaterial({vertexColors:true,roughness:.83,flatShading:true})}
}

export function rocks(ctx,walkers){
  const {group,root,camera,state,ground,nb}=ctx
  const button=document.createElement('button')
  button.className='throw-rock'
  button.hidden=true
  button.textContent=nb?'Kast stein':'Throw rock'
  const health=document.createElement('div')
  health.className='troll-health'
  health.hidden=true
  health.setAttribute('role','meter')
  health.setAttribute('aria-label',nb?'Trollets helse':'Troll health')
  health.setAttribute('aria-valuemin','0')
  health.setAttribute('aria-valuemax','10')
  health.innerHTML='<span>Troll</span><div><i></i></div>'
  const fill=health.querySelector('i')
  let target,emptyTime=0
  root.append(button,health)
  // Reuse inactive projectiles. A miss never consumes ammunition and
  // throwing again does not cancel a rock that is still in the air.
  const shots=[],shape=new T.DodecahedronGeometry(.105),material=new T.MeshLambertMaterial({color:0x998c76,flatShading:true})
  const minerals=[]
  let nextKind=0
  const active=()=>state.chased&&!state.caught&&!state.fall&&state.roam
  ctx.throwRock=button.onclick=()=>{
    if(!active())return
    let shot=shots.find(q=>!q.stone.visible)
    if(!shot){
      const stone=new T.Mesh(shape,material)
      stone.scale.set(1,.74,.88)
      group.add(stone)
      shot={stone,velocity:new T.Vector3(),axis:new T.Vector3()}
      shots.push(shot)
    }
    shot.stone.position.copy(group.worldToLocal(camera.position.clone()))
    camera.getWorldDirection(shot.velocity).multiplyScalar(48)
    shot.kind=nextKind
    shot.axis.set(1,.33*Math.sin(nextKind*2),.42*Math.cos(nextKind*2)).normalize()
    nextKind=(nextKind+1)%gravels.length
    shot.age=0
    shot.stone.visible=true
  }
  function hit(w,p){
    target=w
    w.hits=(w.hits||0)+1
    w.recoil={age:0,duration:.32+.39*Math.random(),side:Math.random()<.5?-1:1,
      duck:.07+.17*Math.random(),guard:.33+.67*Math.random()}
    // Some hits shorten the stride briefly, but never freeze the chase.
    w.recoil.slow=Math.random()<.4?0:.18+.34*Math.random()
    const remaining=10-w.hits
    health.hidden=false
    health.setAttribute('aria-valuenow',remaining)
    fill.style.transform='scaleX('+remaining/10+')'
    emptyTime=remaining===0?.65:0
    const eye=group.worldToLocal(camera.position.clone())
    ctx.impact?.(eye.distanceTo(p),w.hits===10)
    if(w.hits<10)return
    w.chasing=false
    w.retreat=9
    w.hits=0
    const away=Math.atan2(w.x-eye.x,w.z-eye.z)
    w.escape={x:w.x+85*Math.sin(away),z:w.z+85*Math.cos(away)}
  }
  function update(dt){
    for(const shot of shots){
      if(!active())shot.stone.visible=false
      if(shot.stone.visible){
        const mineral=state.quality===3?(minerals[shot.kind]??=mineralStone(shot.kind)):null
        shot.stone.geometry=mineral?.geometry??shape
        shot.stone.material=mineral?.material??material
        advance(shot,dt)
      }
    }
    state.chased=!!active()&&walkers.some(w=>w.chasing)
    button.hidden=!state.chased
    root.classList.toggle('aiming',state.chased)
    if(target){
      emptyTime=Math.max(0,emptyTime-dt)
      if(!state.roam||state.caught||state.fall||(!emptyTime&&(!state.chased||!target.chasing))){
        health.hidden=true
        target=null
      }
    }
  }
  function advance(shot,dt){
    const {stone,velocity}=shot
    // Integrate in sub-metre steps so slower devices cannot skip a target.
    const p=stone.position
    while(stone.visible&&dt>0){
      const step=Math.min(.01,dt)
      dt-=step
      shot.age+=step
      velocity.y-=9.81*step
      p.addScaledVector(velocity,step)
      if(state.quality===3)stone.rotateOnAxis(shot.axis,step*(9+2*shot.kind))
      else stone.rotation.x+=step*10
      if(shot.age>2.2||p.y<ground(p.x,p.z)){stone.visible=false;break}
      for(const w of walkers){
        if(!w.chasing)continue
        const y=p.y-ground(w.x,w.z)
        const radius=y<1.5?1.05:y<4.6?1.87:1.36
        if(y<0||y>6.7||Math.hypot(p.x-w.x,p.z-w.z)>radius)continue
        stone.visible=false
        hit(w,p)
        break
      }
    }
  }
  function dispose(){
    minerals.forEach(m=>{
      m.geometry.dispose()
      m.material.dispose()
    })
    button.remove()
    health.remove()
    delete ctx.throwRock
  }
  return {update,dispose}
}
