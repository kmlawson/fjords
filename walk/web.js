import * as T from '../vendor/three.module.min.js'

const V=T.Vector3
const smooth=T.MathUtils.smoothstep
export function mount(ctx){
  const {root,group,camera,canvas,ground,state,nb,reduced,width,height}=ctx
  const text=(en,no)=>nb?no:en
  const ui=document.createElement('div')
  ui.className='silk'
  ui.hidden=true
  ui.innerHTML=`<style>
    .silk{color:#fff;pointer-events:none;font:600 13px/1.4 system-ui}
    #journey:has(.silk:not([hidden])) :is(.roam-info,.roam-hint){display:none!important}
    .silk .sight{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#fffc;filter:drop-shadow(0 1px 2px #082529)}
    .silk .sight svg{display:block;transition:transform .16s}
    .silk[data-ready] .sight{color:#99ffde}
    .silk[data-ready] svg{transform:scale(.82)}
    .silk small{position:absolute;top:100%;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:12px;color:white;text-shadow:0 1px 3px black}
    .silk aside{position:absolute;left:50%;bottom:calc(82px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:94vw;width:max-content;background:#092b2df0;border:1px solid #b9ffe050;padding:9px 13px;box-shadow:0 3px 18px #001a2033}
    .silk strong{color:#a7ffdc;letter-spacing:.03em}
    .silk button{pointer-events:auto;background:#abffdf;color:#133832;border:0;font:inherit;padding:10px;min-height:44px}
    .silk button:disabled{opacity:.55}
    .silk button[hidden]{display:none}
    @media(max-width:720px),(max-height:500px){.silk aside{bottom:78px;font-size:11px;padding:6px;max-width:72vw}.silk aside div div{display:none}}
  </style>
  <div class="sight"><svg width="42" height="42" viewBox="-21 -21 42 42" fill="none" stroke="currentColor" stroke-width="1.8">
    <circle r="2" fill="currentColor"/><circle r="13" stroke-dasharray="12 8.42" transform="rotate(19)"/>
    <path d="M0 -20V-10M0 10V20M-20 0H-10M10 0H20"/></svg><small></small></div>
  <aside><div><strong></strong><div></div></div><button>${text('Shoot web','Skyt spinn')}</button></aside>`
  root.append(ui)
  const label=ui.querySelector('strong'),help=label.nextElementSibling
  const range=ui.querySelector('small'),button=ui.querySelector('button')
  let silk,aim,lastAim=-Infinity
  function eye(){
    return group.worldToLocal(camera.position.clone())
  }
  // March the centre ray against the same heightfield used for walking.
  // Refine the first crossing so the silk ends on the face, never behind it.
  function target(){
    const start=eye(),dir=camera.getWorldDirection(new V())
    let previous=0
    for(let d=.18;d<1900;d+=d<18?.16:d<120?.55:1.15){
      const x=start.x+dir.x*d,z=start.z+dir.z*d
      if(x<1||z<1||x>width-1||z>height-1||start.y+dir.y*d<0)return
      const y=ground(x,z)
      if(y>=start.y+dir.y*d){
        if(y<.6||d<(state.climbing?.3:.65))return
        let lo=previous,hi=d
        for(let j=0;j<10;j++){
          const m=(lo+hi)/2
          if(ground(start.x+dir.x*m,start.z+dir.z*m)>start.y+dir.y*m)hi=m
          else lo=m
        }
        const point=start.addScaledVector(dir,lo)
        point.y=ground(point.x,point.z)
        return {point,distance:lo}
      }
      previous=d
    }
  }
  // For a near-vertical face, raise the view toward the next visible
  // handhold. Maximise elevation angle along the first 35 metres of rock.
  function nextPitch(point,anchor,yaw){
    const x=point.x+anchor.x,z=point.z+anchor.z
    let angle=0
    for(let d=.5;d<=35;d+=.5){
      const height=ground(x+d*Math.sin(yaw),z-d*Math.cos(yaw))
      angle=Math.max(angle,Math.atan2(height-point.y-1.64,d))
    }
    return Math.min(1.45,angle-.018)
  }
  ctx.unlockWeb=origin=>{
    const p=state.roam,dx=origin.x-p.x,dz=origin.z-p.z
    ctx.selectSkill('web')
    state.yaw=Math.atan2(dx,-dz)
    state.pitch=Math.atan2(origin.y-p.y-4,Math.max(10,Math.hypot(dx,dz)))
    state.pitch=T.MathUtils.clamp(state.pitch,-.35,1.35)
    ctx.resetZoom()
    lastAim=-Infinity
  }
  ctx.resetWebPull=()=>{
    if(state.web){state.web.pull=null;state.web.anchor=null}
    lastAim=-Infinity
  }
  // On a wall the web takes priority over the chase's rock shortcut.
  ctx.wallWeb=()=>state.web&&(state.climbing||state.web.pull||state.web.anchor)
  ctx.shootWeb=button.onclick=()=>{
    button.blur()
    const web=state.web
    if(!web||web.pull||(state.chased&&!ctx.wallWeb())||state.fall||state.caught||ctx.walkHelp.open)return
    const hit=target()
    if(!hit)return
    ctx.webShot?.()
    const {point,distance}=hit
    const start=eye(),p=state.roam
    const approach=new V(start.x-point.x,0,start.z-point.z).normalize()
    const anchor=new V()
    // On steep walls keep the eye just outside the surface, with room
    // to look up for the next anchor. Walkable shelves need no offset.
    const slope=point.y-ground(point.x+approach.x,point.z+approach.z)
    anchor.copy(approach).multiplyScalar(Math.min(5,Math.hypot(point.x-start.x,point.z-start.z)*.94)*smooth(slope,.35,1.55))
    const pitch=state.pitch
    const toward=anchor.length()>1&&point.y>p.y&&!reduced?Math.max(.25,nextPitch(point,anchor,state.yaw)):pitch
    web.pull={point,anchor,pitch,toward,lastPitch:pitch,start:new V(p.x,p.y,p.z),offset:start.sub(new V(p.x,p.y+1.64,p.z)),
      age:0,cast:.13+Math.min(.33,distance/700),duration:.52+Math.min(8,distance/71),distance}
    state.climbing=false
    state.edgeWarning=null
    ctx.clearInput()
    silk??=strands(group,camera,canvas)
  }
  ctx.webStep=dt=>{
    const web=state.web,p=state.roam
    if(!web||!p)return
    if(state.fall||state.caught){ctx.resetWebPull();return}
    if(!web.pull){
      if(web.anchor&&Math.hypot(p.x-web.anchor.x,p.z-web.anchor.z)>.08)web.anchor=null
      return
    }
    const shot=web.pull
    shot.age+=dt
    const k=shot.k=smooth(shot.age,shot.cast,shot.cast+shot.duration)
    // A manual look always takes precedence over automatic framing.
    if(shot.lastPitch===state.pitch){
      state.pitch=shot.lastPitch=T.MathUtils.lerp(shot.pitch,shot.toward,smooth(k,.78,1))
    }else shot.lastPitch=null
    const {point,start}=shot
    const x=T.MathUtils.lerp(start.x,point.x,k),z=T.MathUtils.lerp(start.z,point.z,k)
    const y=Math.max(ground(x,z),T.MathUtils.lerp(start.y,point.y,k)+Math.sin(Math.PI*k)*Math.min(3,shot.distance*.05))
    state.travel+=Math.hypot(x-p.x,y-p.y,z-p.z)
    Object.assign(p,{x,y,z})
    if(k>=1){
      ctx.goTo(point.x,point.z)
      web.anchor={x:p.x,z:p.z,offset:shot.anchor}
    }
  }
  ctx.webEye=position=>{
    const web=state.web
    if(!web||state.fall)return
    if(web.pull){
      const {offset,anchor,k}=web.pull
      position.addScaledVector(offset,1-(k||0)).addScaledVector(anchor,k||0)
    }else if(web.anchor)position.add(web.anchor.offset)
    if(web.anchor||web.pull)position.y=Math.max(position.y,ground(position.x,position.z)+.35)
  }
  return {update(){
    const web=state.web
    ui.hidden=!web||!state.roam||!!state.fall||(state.chased&&!ctx.wallWeb())||!!state.caught
    if(silk)silk.visible=false
    if(ui.hidden)return
    const locked=document.pointerLockElement===canvas,shot=web.pull
    if(!shot&&performance.now()-lastAim>60){aim=target();lastAim=performance.now()}
    if(shot){
      silk.visible=true
      silk.draw(eye(),camera.quaternion,shot,reduced)
    }
    ui.toggleAttribute('data-ready',!!aim&&!shot)
    const status=shot?text('Pulling','Trekker'):web.anchor?text('Attached','Festet'):text('Web shooter','Spinnkaster')
    const caption=status+'  ·  '+Math.round(state.roam.y)+text(' m elevation',' moh.')
    const hint=locked?text('Click rock to pull · C release mouse · F fly','Klikk på fjell · C slipp mus · F fly'):
      text('C capture mouse · Aim at rock · F fly','C lås mus · Sikt på fjell · F fly')
    const distance=shot?shot.distance*(1-(shot.k||0)):aim?.distance
    const readout=distance?Math.ceil(distance)+' m':''
    if(range.textContent!==readout)range.textContent=readout
    if(label.textContent!==caption)label.textContent=caption
    if(help.textContent!==hint)help.textContent=hint
    button.hidden=locked
    button.disabled=!aim||!!shot
  }}
}

// A loose triple filament straightens under load. The attachment spreads
// eight radial threads and two fine rings on the last part of the cast.
function strands(group,camera,canvas){
  const rig=new T.Group(),samples=48
  group.add(rig)
  function line(n,color,opacity){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage))
    const mesh=new T.Line(geo,new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}))
    mesh.frustumCulled=false
    rig.add(mesh)
    return mesh
  }
  // WebGL lines are often fixed at one device pixel. Give the central
  // filament a camera-facing ribbon of constant apparent width instead.
  const ribbon=new T.BufferGeometry(),indices=[]
  const edges=new T.BufferAttribute(new Float32Array(6*samples),3).setUsage(T.DynamicDrawUsage)
  ribbon.setAttribute('position',edges)
  for(let i=0;i<2*samples-2;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  ribbon.setIndex(indices)
  const core=new T.Mesh(ribbon,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,depthWrite:false,toneMapped:false}))
  core.frustumCulled=false
  rig.add(core)
  const threads=[line(samples,0xffffff,.88),line(samples,0xffffff,1),line(samples,0xffffff,.88)]
  const ray=new V(),tangent=new V(),edge=new V(),forward=new V()
  const web=line(49,0xffffff,.98)
  const v=new V(),side=new V(),up=new V(),hand=new V()
  rig.draw=(eye,q,shot,reduced)=>{
    side.set(1,0,0).applyQuaternion(q)
    up.set(0,1,0).applyQuaternion(q)
    hand.set(.23,-.21,-.38).applyQuaternion(q).add(eye)
    const reach=Math.min(1,shot.age/shot.cast),load=smooth(shot.age,shot.cast,shot.cast+.3)
    for(const [j,thread] of threads.entries()){
      const pos=thread.geometry.attributes.position
      for(let i=0;i<samples;i++){
        const t=(i/(samples-1))**2,k=t*reach
        const angle=Math.sqrt(t)*22+j*2*Math.PI/3
        const radius=(.023+.095*(1-load))*Math.sin(Math.PI*Math.sqrt(t))
        v.lerpVectors(hand,shot.point,k)
        const sag=reduced?0:Math.min(2,shot.distance*.085)*(1-load)*Math.sin(Math.PI*t)
        v.addScaledVector(side,radius*Math.cos(angle)).addScaledVector(up,radius*Math.sin(angle)-sag)
        pos.setXYZ(i,v.x,v.y,v.z)
      }
      pos.needsUpdate=true
    }
    const path=threads[1].geometry.attributes.position
    forward.set(0,0,-1).applyQuaternion(q)
    const scale=1.85/(canvas.clientHeight*camera.projectionMatrix.elements[5])
    for(let i=0;i<samples;i++){
      v.fromBufferAttribute(path,i)
      ray.subVectors(v,eye)
      tangent.fromBufferAttribute(path,Math.min(i+1,samples-1))
      tangent.sub(edge.fromBufferAttribute(path,Math.max(0,i-1)))
      edge.crossVectors(ray,tangent).setLength(Math.max(0,ray.dot(forward))*scale)
      edges.setXYZ(2*i,v.x-edge.x,v.y-edge.y,v.z-edge.z)
      edges.setXYZ(2*i+1,v.x+edge.x,v.y+edge.y,v.z+edge.z)
    }
    edges.needsUpdate=true
    web.visible=reach===1
    if(!web.visible)return
    const pos=web.geometry.attributes.position
    for(let i=0;i<49;i++){
      const spoke=i<32,a=(spoke?Math.floor(i/4):i-32)*Math.PI/4
      const r=(spoke?[0,1,.62,.23][i%4]:(i%2?.65:1))*load*.43
      v.lerpVectors(shot.point,eye,Math.min(.15,.24/eye.distanceTo(shot.point)))
      v.addScaledVector(side,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a))
      pos.setXYZ(i,v.x,v.y,v.z)
    }
    pos.needsUpdate=true
  }
  return rig
}
