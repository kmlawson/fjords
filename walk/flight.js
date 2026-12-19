import {splash} from './splash.js?v=86'
import {tumble} from './tumble.js?v=86'
import * as T from '../vendor/three.module.min.js'

const clamp=T.MathUtils.clamp
export function northFace(ctx,p){
  // Only high, fjord-facing ledges above the north wall of the Kjerag tile.
  return ctx.site==='kjerag'&&p.y>590&&p.z>500&&p.z<1770&&p.v<.25&&
    ctx.ground(p.x,p.z-420)<p.y-215&&ctx.ground(p.x,15)<2
}

// Velocity is in local metres per second. Resolve impacts in the terrain's
// normal/tangent frame so a grazing strike carries on down the cliff.
function launchArea(ctx,p){
  const end=ctx.at(ctx.length)
  return northFace(ctx,p)||p.y>350&&Math.hypot(end.x-p.x,end.z-p.z)<95
}
function ballistic(ctx,f,step){
  const {ground,width,height}=ctx
  const drag=1/(1+step*9.81*Math.hypot(f.vx,f.vz,f.down)/54**2)
  f.down=(f.down+9.81*step)*drag
  f.vx*=drag
  f.vz*=drag
  f.x=clamp(f.x+f.vx*step,1,width-1)
  f.z=clamp(f.z+f.vz*step,1,height-1)
  f.y-=f.down*step
  f.peak=Math.max(f.peak,f.y)
  f.kick*=Math.exp(-step*6)
  const {x,z}=f,floor=ground(x,z)
  f.clearance=f.y-floor
  if(f.clearance>0){
    // Count uninterrupted descent, excluding the upward part of a jump.
    f.freeSeconds=f.down>0?(f.freeSeconds||0)+step:0
    if(!f.eligible&&!f.impacts&&f.freeSeconds>1){
      f.eligible=true
      f.openCourse=true
    }
    return
  }
  f.freeSeconds=0
  f.y=floor
  f.clearance=0
  const drop=f.peak-floor
  if(drop>5)f.fatal=true
  if(floor<.5){f.landed='water';return}
  const dx=ground(x-.5,z)-ground(x+.5,z)
  const dz=ground(x,z-.5)-ground(x,z+.5)
  const norm=Math.hypot(dx,1,dz)
  if(norm>2.7)f.hitCliff=true
  const speed=Math.max(0,(f.down-dx*f.vx-dz*f.vz)/norm)
  if(f.fromFlight&&!f.fatal&&norm<2.7){f.landed='safe';return}
  // Let the walker clear the sampled lip before testing for rest.
  if(!f.fromFlight&&drop<1.5&&f.elapsed<1.5){f.down=0;return}
  const bounce=speed>3?.23:0
  const impulse=(1+bounce)*speed/norm
  const friction=speed>3?.74:Math.exp(-step*.72)
  f.vx=(f.vx+dx*impulse)*friction
  f.vz=(f.vz+dz*impulse)*friction
  f.down=(f.down-impulse)*friction
  if(bounce){
    f.kick=Math.min(.17,speed*.006)*Math.sign(dx*f.vz-dz*f.vx||1)
    f.eligible=false
    f.impacts++
    if(f.elapsed-(f.lastGrunt??-1)>.55){
      ctx.landingGrunt?.()
      f.lastGrunt=f.elapsed
    }
    if(f.elapsed-(f.lastSound??-1)>.16){
      ctx.rockImpact?.(speed)
      f.lastSound=f.elapsed
    }
  }
  if(Math.hypot(f.vx,f.vz,f.down)<1.15&&norm<1.16){
    // Probe across metre-grid terraces for a continuation of the slope.
    let lowest=floor-1.6,leave=false
    const probes=f.fromFlight&&!f.hitCliff?0:12
    for(let i=0;i<probes;i++){
      const a=i*Math.PI/6,u=Math.sin(a),v=Math.cos(a)
      const y=ground(x+3*u,z+3*v)
      if(y>=lowest)continue
      lowest=y;leave=true
      f.vx=u*3;f.vz=v*3
    }
    if(!leave)f.landed=f.fatal?'rock':'safe'
  }
}

function fly(ctx,f,dt){
  const {state,ground,width,height}=ctx
  const s=Math.sin(state.yaw),c=Math.cos(state.yaw)
  const move=state.move||Number(state.playing)
  const rate=state.flyRate||1
  const scale=36*rate/Math.max(1,Math.hypot(move,state.strafe))
  const forward=move*scale*Math.cos(state.pitch)
  const gain=1-Math.exp(-dt*8)
  f.vx+=gain*(forward*s+state.strafe*scale*c-f.vx)
  f.vz+=gain*(-forward*c+state.strafe*scale*s-f.vz)
  f.down+=gain*(-move*scale*Math.sin(state.pitch)-state.vertical*24*rate-f.down)
  f.x=clamp(f.x+dt*f.vx,1,width-1)
  f.z=clamp(f.z+dt*f.vz,1,height-1)
  const floor=ground(f.x,f.z)
  f.y=clamp(f.y-dt*f.down,floor+1,2500)
  f.clearance=f.y-floor
}

// Integrate in metres. Bound the distance between terrain samples even
// at terminal velocity and when a slow frame spans several simulation steps.
export function descend(ctx,f,dt,turn,drive){
  const {ground,width,height}=ctx
  while(dt>0&&!f.landed){
    const step=Math.min(dt,f.preview?.04:.008)
    dt-=step
    f.elapsed+=step
    if(!f.deployed&&f.vx!==undefined){ballistic(ctx,f,step);continue}
    f.open=clamp(f.open+(f.deployed?step/.95:0),0,1)
    const wing=T.MathUtils.smootherstep(f.open,0,1)
    if(wing>.9)f.fatal=false
    f.heading+=turn*step*(.28+wing*.82)
    const speed=T.MathUtils.lerp(f.speed,11+drive*5,wing)
    const overSea=ground(f.x,f.z)<.5
    // Glide over the fjord at trim speed. Allow a turn back toward shore
    // instead of stopping when crossing water or flying through the tile edge.
    const brake=overSea&&f.deployed&&drive===0?1-.5*T.MathUtils.smoothstep(f.seaTime,0,5):1
    if(f.deployed&&f.z<85&&Math.cos(f.heading)>0&&turn===0){
      f.heading+=Math.sign(Math.sin(f.heading)||1)*step*.44
    }
    if(overSea)f.seaTime+=step
    else f.seaTime=0
    const dx=Math.sin(f.heading)*speed*step*brake,dz=-Math.cos(f.heading)*speed*step*brake
    f.x=clamp(f.x+dx,1,width-1)
    f.z=clamp(f.z+dz,1,height-1)
    f.down+=step*(9.81*(1-(f.down/54)**2)*(1-wing)+wing*3*(7-f.down))
    f.y-=f.down*step
    const floor=ground(f.x,f.z)
    f.clearance=f.y-floor
    if(f.clearance<=0){
      f.y=floor
      if(f.preview){f.landed=floor>.5?'rock':'water';return}
      if(floor>.5&&wing<.8){
        // A canopy striking the wall before inflation cannot arrest the fall.
        f.deployed=f.eligible=false
        f.vx=Math.sin(f.heading)*speed
        f.vz=-Math.cos(f.heading)*speed
        ballistic(ctx,f,step)
        continue
      }
      if(floor>.5)ctx.rockImpact?.(Math.abs(f.down))
      f.landed=floor<.5?'water':'rock'
    }
  }
}

function canopy(group,ultra=false){
  const rig=new T.Group()
  group.add(rig)
  const fabric=ultra?new T.SphereGeometry(1,64,36):new T.SphereGeometry(1,14,10)
  const anchors=[-1.58,-.75,.12,.93]
  if(ultra){
    // Round intake, tapered trailing edge and reinforced chordwise seams.
    const pos=fabric.attributes.position, tint=[]
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
      const seam=Math.exp(-280*x*x)
      const width=Math.pow(Math.max(.018,1-z*z),-.34)
      const u=x*width
      const distance=Math.min(...anchors.map(a=>Math.abs(z*1.65-.32-a)))
      const patch=Math.exp(-95*distance**2-14*u*u)*Math.max(0,-y)
      // Tension puckers radiate from each stitched suspension tab.
      const fold=Math.sin(36*u+12*z)*Math.cos(48*z)*Math.exp(-8*distance**2-4*u*u)
      pos.setXYZ(j,u,y*(1-.43*z)*(1-.055*seam+.025*fold)+.21*(1-z*z)-.12*patch,z)
      // Dark folded hems and paired reinforcement bands around the line anchors.
      const band=Math.exp(-950*distance**2)
      const c=1-.22*patch+.08*fold-.32*seam-.24*band-.23*(Math.abs(z)>.975?1:0)
      tint.push(c,c,c)
    }
    fabric.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    fabric.computeVertexNormals()
  }
  const rope=new T.CylinderGeometry(.002,.002,1,6)
  const colors=[0xf05a2b,0xffc449,0x123e53,0xffefd1].map(color=>ultra?new T.MeshStandardMaterial({color,vertexColors:true,roughness:.82,emissive:color,emissiveIntensity:.12}):new T.MeshLambertMaterial({color}))
  // Only the fabric supplies vertex colors. Keep the hardware independently tinted.
  const trim=ultra?colors.slice(0,3).map(({color})=>new T.MeshStandardMaterial({color,roughness:.86})):colors
  const line=new T.MeshBasicMaterial({color:0x453f38})
  const webbing=ultra?new T.MeshStandardMaterial({color:0x202f38,roughness:.91}):null
  const metal=ultra?new T.MeshStandardMaterial({color:0xcbd4da,metalness:.42,roughness:.34}):colors[1]
  const panels=[0,0,1,3,2,2]
  for(let i=-5;i<=5;i++){
    const cell=new T.Mesh(fabric,colors[panels[Math.abs(i)]])
    cell.position.set(i*.63,3.85-.044*i*i,-.32)
    cell.scale.set(.435,.255,1.65)
    cell.rotation.z=-.135*i
    rig.add(cell)
    if(i===0)continue
    const side=Math.sign(i)
    for(const z of ultra?anchors:[-1.46,.73]){
      // Split the upper lines in pairs from a shared lower suspension line.
      const low=new T.Vector3(side*.285,-.19,-.32)
      const pair=side*(Math.ceil(Math.abs(i)/2)*2-1)
      const junction=new T.Vector3((pair+(Math.abs(i)<5?side*.5:0))*.63,3.85-.044*pair*pair,z)
      junction.lerp(low,.42)
      if(ultra){
        const branch=new T.Mesh(rope,line)
        const anchor=new T.Vector3(cell.position.x,cell.position.y,z)
        branch.position.lerpVectors(junction,anchor,.5)
        branch.scale.y=anchor.distanceTo(junction)
        branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),anchor.sub(junction).normalize())
        rig.add(branch)
        if(i%2===0)continue
      }
      const high=ultra?junction:new T.Vector3(cell.position.x,cell.position.y,z)
      const chord=new T.Mesh(rope,line)
      chord.position.lerpVectors(low,high,.5)
      chord.scale.y=high.distanceTo(low)
      chord.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),high.sub(low).normalize())
      rig.add(chord)
      if(ultra){
        const sleeve=new T.Mesh(rope,webbing)
        sleeve.position.lerpVectors(low,chord.position,.15)
        sleeve.quaternion.copy(chord.quaternion)
        sleeve.scale.set(3,.15*chord.scale.y,3)
        rig.add(sleeve)
      }
    }
  }
  for(const side of [-1,1]){
    const riser=new T.Mesh(new T.BoxGeometry(.026,.44,.018),webbing||colors[2])
    riser.position.set(side*.285,-.38,-.32)
    const buckle=new T.Mesh(new T.TorusGeometry(.023,.005,6,12),metal)
    buckle.position.set(side*.285,-.21,-.307)
    rig.add(riser,buckle)
    if(ultra){
      // The brake handle folds back through a keeper on the inner riser.
      const keeper=new T.Mesh(new T.BoxGeometry(.034,.018,.024),trim[2])
      keeper.position.set(side*.285,-.248,-.32)
      const handle=new T.Mesh(new T.TorusGeometry(.024,.004,8,28),trim[1])
      handle.scale.set(.7,1.85,1)
      handle.rotation.z=-side*.32
      handle.position.set(side*.27,-.286,-.305)
      const binding=new T.Mesh(new T.BoxGeometry(.003,.33,.002),trim[0])
      binding.position.set(side*.275,-.426,-.31)
      rig.add(keeper,handle,binding)
    }
  }
  rig.visible=false
  return rig
}

export function flight(ctx,shade){
  const {root,state,nb,group,camera,reduced}=ctx
  const wing=new T.Group()
  group.add(wing)
  const standard=canopy(wing)
  let detailed
  const hud=document.createElement('div')
  hud.hidden=true
  hud.className='flight-panel'
  hud.innerHTML=`<style>
    #journey:has(.flight-panel:not([hidden])) :is(.bar,.roam-hint,.roam-info){display:none!important}
    #journey.airborne :is(.bar,.roam-info,.roam-toggle,.roam-hint,.walk-map){display:none!important}
    #journey.airborne .weather-sheet{top:8px;max-height:calc(100dvh - 150px);box-sizing:border-box}
    .flight-panel{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:95vw;padding:8px 12px;color:white;background:#102b2be8;border-radius:16px;text-align:center;pointer-events:auto;font:600 13px/1.5 system-ui;font-variant-numeric:tabular-nums}
    .flight-panel button{border-radius:10px;background:#ffca63;color:#142d29;font-weight:700;margin:4px;touch-action:none}
    .flight-panel .fall-actions button{border-radius:0;min-height:44px;padding:0 10px;border:0}
    .flight-panel .fall-actions button+button{background:#fffef7}
    .flight-panel [hidden]{display:none}
    .flight-panel [data-dir]{padding:0 12px;min-width:44px;background:#fffef7}
    .flight-panel [data-dir]:active{background:#ffca63}
  </style><div></div><button class="deploy">${nb?'Åpne fallskjerm':'Deploy parachute'}</button>
    <div class="fall-actions" hidden><button>${nb?'Tilbake til kanten':'Back to Cliff'}</button><button></button></div>
    <section>${nb?'A/D sving · W/S fart':'A/D steer · W/S speed'}<br>
    ${['←','−','+','→'].map((icon,i)=>'<button data-dir="'+i+'" aria-label="'+(nb?['Venstre','Brems','Øk fart','Høyre']:['Left','Brake','Accelerate','Right'])[i]+'">'+icon+'</button>').join('')}</section>`
  root.append(hud)
  const deploy=hud.querySelector('.deploy'),controls=hud.querySelector('section'),readout=hud.querySelector('div')
  ctx.tumble=tumble(ctx)
  let waterEffect
  const actions=hud.querySelector('.fall-actions')
  const [back,view]=actions.children
  back.onclick=()=>{
    const f=state.fall
    if(!f||f.landed)return
    ctx.clearInput()
    state.fall=null
    state.pitch=f.pitch
    state.yaw=f.yaw
    ctx.goTo(f.origin.x,f.origin.z)
    root.classList.remove('airborne')
    hud.hidden=true
  }
  view.onclick=()=>{
    const f=state.fall
    if(!f||f.landed)return
    f.external=!f.external
    ctx.resetZoom()
    view.blur()
  }
  const touch=new Set()
  for(const b of controls.querySelectorAll('button')){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touch.add(+b.dataset.dir)}
    b.onlostpointercapture=()=>touch.delete(+b.dataset.dir)
  }
  function launch(f){
    const p=state.roam
    const eligible=!f.flying&&launchArea(ctx,{...p,u:f.u,v:f.v})
    const heading=Math.atan2(f.u,-f.v)
    Object.assign(f,{...p,origin:f.takeoff||{...p},eligible,heading,down:0,open:0,seaTime:0,
      speed:eligible?10:5,clearance:0,pitch:state.pitch,yaw:state.yaw})
    const launchSpeed=f.entrySpeed??f.speed
    Object.assign(f,{vx:f.u*launchSpeed,vz:f.v*launchSpeed,kick:0,impacts:0,peak:p.y})
    f.y+=f.lift||0
    f.down=-(f.up||0)
    f.peak=f.y
    state.edgeWarning=null
    state.playing=false
    ctx.clearInput()
    if(!f.flying){ctx.releaseMouse();ctx.resetZoom()}
    root.classList.toggle('airborne',!f.flying)
  }
  // Switching away from flight or a web pull resumes free roam directly
  // below the player. Only a second F deliberately starts a drop.
  ctx.selectSkill=skill=>{
    if(!state.roam)ctx.toggleRoam()
    if(state.fall){
      state.fall=null
      root.classList.remove('airborne')
      hud.hidden=actions.hidden=true
      touch.clear()
      ctx.clearInput()
      ctx.resetZoom()
      ctx.goTo(state.roam.x,state.roam.z)
    }else if(state.web?.pull&&skill!=='fly')ctx.goTo(state.roam.x,state.roam.z)
    ctx.resetJump()
    state.edgeWarning=null
    state.web=skill==='web'?{}:null
    state.superJump=skill==='jump'
  }
  ctx.toggleFlight=()=>{
    const f=state.fall
    if(f?.flying){
      f.flying=false
      state.playing=false
      root.classList.add('airborne')
      f.fromFlight=true
      f.eligible=launchArea(ctx,{...f,v:-Math.cos(state.yaw)})
      ctx.releaseMouse()
      ctx.resetZoom()
      f.peak=f.y
      f.heading=Math.atan2(f.vx,-f.vz)
      f.elapsed=0
      ctx.clearInput()
    }else if(!f){
      ctx.selectSkill('fly')
      state.climbing=false
      launch(state.fall={elapsed:0,flying:true,u:0,v:0})
    }
  }
  ctx.canDeploy=()=>state.edgeWarning&&launchArea(ctx,{...state.roam,u:state.edgeWarning.u,v:state.edgeWarning.v})
  ctx.deploy=deploy.onclick=()=>{
    if(!state.fall&&state.edgeWarning){
      const {u,v}=state.edgeWarning
      if(!launchArea(ctx,{...state.roam,u,v}))return
      launch(state.fall={elapsed:0,u,v})
    }
    const f=state.fall
    if(!f?.eligible||f.impacts||f.landed||f.deployed)return
    f.external=false
    f.deployed=true
    if(f.openCourse){
      // Away from the two launch sites there is no prescribed exit corridor.
      if(Math.hypot(f.vx,f.vz)<.5)f.heading=state.yaw
      else f.heading=Math.atan2(f.vx,-f.vz)
      state.yaw=f.heading
      deploy.blur()
      return
    }
    // The Pulpit opens to the southeast. At Kjeragbolten the cleft
    // runs west-northwest before opening onto the main north wall.
    const end=ctx.at(ctx.length)
    const cleft=ctx.site==='kjerag'&&Math.hypot(f.x-end.x,f.z-end.z)<100
    const bearing=ctx.site==='preikestolen'?2.28:cleft?-1.05:0
    const offset=Math.atan2(Math.sin(f.heading-bearing),Math.cos(f.heading-bearing))
    let course=bearing+clamp(offset,cleft?-.04:-.26,cleft?.04:.26)
    // Check the initial glide once on deployment. Prefer an unobstructed
    // opening through the cleft, leaving subsequent steering to the player.
    let best=-1
    for(const degrees of [0,2,-2,4,-4,8,-8,12,-12,18,-18,25,-25]){
      const heading=degrees?bearing+degrees*Math.PI/180:course
      const trial={...f,heading,preview:true}
      descend(ctx,trial,45,0,0)
      if(trial.elapsed>best){course=heading;best=trial.elapsed}
      if(trial.landed!=='rock')break
    }
    state.yaw+=course-f.heading
    f.heading=course
    deploy.blur()
  }
  ctx.flightStep=dt=>{
    const f=state.fall
    if(!f)return
    if(!f.origin)launch(f)
    if(f.landed)return
    const turn=clamp(state.strafe+Number(touch.has(3))-Number(touch.has(0)),-1,1)
    const drive=clamp(state.move+Number(touch.has(2))-Number(touch.has(1)),-1,1)
    const old=f.heading
    if(f.flying)fly(ctx,f,dt)
    else descend(ctx,f,dt,turn,drive)
    const p=state.roam
    state.travel+=Math.hypot(f.x-p.x,f.z-p.z,f.y-p.y)
    p.x=f.x;p.z=f.z;p.y=f.y
    if(f.flying)return
    if(f.landed==='safe'){
      if(f.peak-f.y>=1.45)ctx.landingGrunt()
      state.fall=null
      root.classList.remove('airborne')
      ctx.goTo(f.x,f.z)
      return
    }
    state.yaw+=f.heading-old
    if(!reduced){
      const target=f.deployed?-.32:-.75
      if(!f.fromFlight&&f.elapsed<1)state.pitch=T.MathUtils.lerp(state.pitch,target,1-Math.exp(-dt*3))
      f.bank=T.MathUtils.lerp(f.bank||0,f.deployed?-turn*.18:f.kick,1-Math.exp(-dt*4))
    }
  }
  return {
    update(dt){
      if(wing)wing.visible=false
      const f=state.fall
      if(f?.landed==='water'&&!f.after){
        waterEffect??=splash(ctx)
        ctx.splashSound?.(Math.abs(f.down))
      }
      waterEffect?.(f,f?.after||0)
      actions.hidden=!f||f.flying||f.deployed||!!f.landed||f.elapsed<=.5
      if(!actions.hidden){
        const label=f.external?(nb?'Førsteperson':'1st Person'):(nb?'Tredjeperson':'3rd Person')
        if(view.textContent!==label)view.textContent=label
      }
      hud.hidden=!!f?.flying||(!f&&!ctx.canDeploy())
      deploy.hidden=!!f&&(!f.eligible||f.deployed||f.landed)
      controls.hidden=!f?.deployed||!!f.landed
      if(!f){readout.textContent='';return false}
      if(!f.origin)launch(f)
      if(f.flying){
        root.querySelector('.roam-info').classList.add('important')
        root.querySelector('.roam-info').textContent=(nb?'Fly · Mellomrom opp · Shift ned · F slipp':'Fly · Space up · Shift down · F drop')+' · '+Math.round(f.clearance)+' m'
        return true
      }
      if(f.landed){
        readout.textContent=f.fatal?(nb?'Fallet var for høyt':'Fatal fall'):f.landed==='water'?(nb?'I fjorden':'Splashdown'):(nb?'På bakken':'Landed')
        if(f.deployed&&f.open>.8&&!f.fatal){
          f.after=(f.after||0)+dt
          if(f.after<(f.landed==='water'?.85:.22))return true
          state.fall=null
          ctx.clearInput()
          touch.clear()
          root.classList.remove('airborne')
          hud.hidden=true
          ctx.goTo(f.x,f.z)
          ctx.unlockWeb(f.origin)
          return true
        }
        const delay=f.landed==='water'?1.1:.24
        const t=f.after=(f.after||0)+dt
        shade.style.opacity=Math.min(T.MathUtils.smoothstep(t,delay,delay+.45),1-T.MathUtils.smoothstep(t,delay+.65,delay+1.12))
        shade.style.pointerEvents='auto'
        if(t>=delay+.46&&!f.restored){
          Object.assign(state.roam,f.origin)
          state.pitch=f.pitch;state.yaw=f.yaw;state.travel+=100
          f.restored=true
        }
        if(t>=delay+1.12){
          state.fall=null
          ctx.clearInput()
          touch.clear()
          root.classList.remove('airborne')
          hud.hidden=true
        }
        return true
      }
      readout.textContent=Math.round(f.clearance)+' m '+(nb?'over bakken':'above surface')+(f.down<0?' · ↑ ':' · ↓ ')+Math.round(Math.abs(f.down))+' m/s'
      if(f.deployed&&f.bank){camera.rotation.z=f.bank;camera.updateMatrixWorld()}
      if(f.deployed){
        if(state.quality===3&&!detailed)detailed=canopy(wing,true)
        standard.visible=state.quality!==3
        if(detailed)detailed.visible=!standard.visible
        wing.visible=true
        wing.position.copy(group.worldToLocal(camera.position.clone()))
        wing.rotation.set(0,-f.heading,f.bank||0,'YXZ')
        wing.scale.set(Math.max(.01,f.open),1,Math.max(.01,f.open))
      }
      return true
    },
    dispose(){hud.remove()}
  }
}
