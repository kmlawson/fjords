import {MathUtils} from '../vendor/three.module.min.js'

export function mount(ctx){
  const {camera,group,at,state,reduced,length,site,ground}=ctx
  let previous,heading,eye,grade,automatic=0

  // Trail yaw is relative to the route, while roaming yaw is absolute.
  let northRequested=false
  ctx.faceNorth=()=>{northRequested=true}

  // Advance the same ballistic arc faster without changing its apex.
  ctx.jumpRate=()=>state.superJump?3:1
  let jumpDuration=.76,elapsed=0,buffer=0,lookingBack=false
  ctx.resetJump=()=>{
    elapsed=buffer=0
    state.airborne=state.jump=false
    state.jumpVelocity=state.jumpHeight=0
    state.takeoff=null
  }
  ctx.requestJump=()=>{buffer=.16}
  // Resolve takeoff before movement so the climbing speed limit cannot
  // consume a jump. The rising arc sets the highest reachable foothold.
  ctx.beginJump=dt=>{
    if(state.swimming||state.web?.pull||state.caught||state.fall)return ctx.resetJump()
    if(buffer>0&&!state.airborne){
      buffer=0
      state.takeoff={...state.roam}
      state.jump=true
      state.slip=0
      jumpDuration=.76*(state.superJump?Math.sqrt(12):1)
      elapsed=0
    }
    buffer=Math.max(0,buffer-dt)
    if(!state.jump&&!state.airborne)return
    elapsed+=dt*ctx.jumpRate()
    // The parabola continues below takeoff elevation on a downhill leap.
    // Terrain limits foot placement but never moves the arc itself.
    return state.takeoff.y+4.905*elapsed*(jumpDuration-elapsed)
  }
  ctx.finishJump=height=>{
    if(height===undefined||state.fall)return
    state.jumpVelocity=9.81*(jumpDuration/2-elapsed)*ctx.jumpRate()
    state.jumpHeight=Math.max(0,height-state.roam.y)
    state.airborne=state.jumpVelocity>0||state.jumpHeight>.002
    if(!state.airborne)state.jumpVelocity=state.jumpHeight=0
  }
  function update(dt){
    if(state.swimming||!state.roam||state.fall||state.caught||state.web?.pull)ctx.resetJump()
    state.jump=false
    const {d,direction}=state
    const north=northRequested
    northRequested=false
    if(north&&state.roam)state.yaw=0
    if(state.roam){
      const p=state.roam
      camera.position.set(p.x,p.y+(state.swimming?state.swimEye:1.64)+state.jumpHeight,p.z)
      ctx.webEye?.(camera.position)
      group.localToWorld(camera.position)
      camera.rotation.set(state.pitch,-state.yaw,state.swimRoll||0,'YXZ')
      camera.updateMatrixWorld()
      ctx.tumble?.(dt)
      previous=undefined
      return
    }
    const step=Math.abs(d-previous)
    // A frame at 50× can cover several metres. Keep smoothing during
    // continuous travel and snap only on larger jumps such as profile seeks.
    const stride=(state.playing||state.move||d===length||d===0)?state.speed*(state.boost?3:1)*dt:0
    const snap=reduced||previous===undefined||step>Math.max(2,stride+.001)
    previous=d
    const damp=rate=>snap?1:-Math.expm1(-rate*dt)
    const here=at(d)
    here.y=ctx.walkHeight(here.x,here.z)
    const approach=direction>0?MathUtils.smoothstep(d,length-7,length):0
    // Ease onto the photographic viewpoint beside the surveyed trail end.
    if(site==='kjerag'&&approach){
      here.x+=3*approach
      here.z+=.8*approach
      here.y=ground(here.x,here.z)
    }
    // Average across small steps without letting the camera sink into a crest.
    const deck=ctx.deckHeight?.(here.x,here.z)??-Infinity
    const floor=Math.max(deck,(at(d-.8).y+at(d+.8).y+2*here.y)/4)
    const target=MathUtils.clamp(floor,here.y-.18,here.y+.24)+1.64
    eye=snap?target:MathUtils.clamp(MathUtils.lerp(eye,target,damp(12)),here.y+1.38,here.y+1.97)

    // Keep a tangent at the ends and shorten the chord at switchbacks.
    let back=at(d-direction*2.4),front=at(d+direction*6)
    if(Math.hypot(front.x-back.x,front.z-back.z)<.45*Math.abs(front.d-back.d)){
      back=at(d-direction*.6)
      front=at(d+direction*1.8)
    }
    let bearing=Math.atan2(front.x-back.x,back.z-front.z)
    const tangent=bearing
    if(direction>0&&state.d>length-6){
      const end=at(length)
      const target=end.x<1000?Math.atan2(875.7-here.x,here.z-1606.75):Math.PI*.58
      const mix=MathUtils.smoothstep(d,end.d-6,end.d)
      bearing+=Math.atan2(Math.sin(target-bearing),Math.cos(target-bearing))*mix
    }
    if(snap||north)heading=bearing
    else{
      const delta=bearing-heading
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta))*damp(6)
      heading+=MathUtils.clamp(turn,-6*dt,6*dt)
    }
    if(north)state.yaw=Math.atan2(-Math.sin(heading),Math.cos(heading))
    const yaw=state.yaw
    // Compare the actual view with the route, including the summit panorama.
    // Keep the previous sense within a small dead band around sideways.
    const alignment=Math.cos(heading+yaw-tangent)
    if(Math.abs(alignment)>.14)lookingBack=alignment<0
    state.facing=lookingBack?-direction:direction
    const slope=Math.atan2(front.y-back.y,Math.abs(front.d-back.d))
    const tilt=MathUtils.lerp(MathUtils.clamp(.75*slope-.12,-.65,.55),site==='kjerag'?-.35:-.22,approach)
    grade=snap?tilt:grade+MathUtils.clamp((tilt-grade)*damp(4),-1.6*dt,1.6*dt)
    // Manual pitch is absolute. Follow grade until the user looks up or down.
    if(state.pitch===automatic||state.pitch===0){
      automatic=grade*Math.max(0,Math.cos(yaw))
      state.autoPitch=automatic
      state.pitch=automatic
    }
    camera.position.set(here.x,eye,here.z)
    group.localToWorld(camera.position)
    camera.rotation.set(state.pitch,-heading-yaw,0,'YXZ')
    camera.updateMatrixWorld()
  }
  update(0)
  return {update}
}
