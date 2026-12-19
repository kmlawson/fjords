import {MathUtils} from '../vendor/three.module.min.js'

export function mount({camera,group,at,state,reduced,length,site,ground}){
  let previous,heading,eye,grade,automatic=0

  function update(dt){
    const {d,direction,yaw}=state
    const step=Math.abs(d-previous)
    const snap=reduced||previous===undefined||step>2
    previous=d
    const damp=rate=>snap?1:-Math.expm1(-rate*dt)
    const here=at(d)
    const approach=direction>0?MathUtils.smoothstep(d,length-7,length):0
    // Ease onto the photographic viewpoint beside the surveyed trail end.
    if(site==='kjerag'&&approach){
      here.x+=3*approach
      here.z+=.8*approach
      here.y=ground(here.x,here.z)
    }
    // Average across small steps without letting the camera sink into a crest.
    const floor=(at(d-.8).y+at(d+.8).y+2*here.y)/4
    const target=MathUtils.clamp(floor,here.y-.18,here.y+.24)+1.64
    eye=snap?target:MathUtils.clamp(MathUtils.lerp(eye,target,damp(12)),here.y+1.38,here.y+1.97)

    // Keep a tangent at the ends and shorten the chord at switchbacks.
    let back=at(d-direction*2.4),front=at(d+direction*6)
    if(Math.hypot(front.x-back.x,front.z-back.z)<.45*Math.abs(front.d-back.d)){
      back=at(d-direction*.6)
      front=at(d+direction*1.8)
    }
    let bearing=Math.atan2(front.x-back.x,back.z-front.z)
    if(direction>0&&state.d>length-6){
      const end=at(length)
      const target=end.x<1000?Math.atan2(875.7-here.x,here.z-1606.75):Math.PI*.58
      const mix=MathUtils.smoothstep(d,end.d-6,end.d)
      bearing+=Math.atan2(Math.sin(target-bearing),Math.cos(target-bearing))*mix
    }
    if(snap)heading=bearing
    else{
      const delta=bearing-heading
      heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*damp(6)
    }
    const slope=Math.atan2(front.y-back.y,Math.abs(front.d-back.d))
    const tilt=MathUtils.lerp(MathUtils.clamp(.75*slope-.12,-.65,.55),site==='kjerag'?-.35:-.22,approach)
    grade=snap?tilt:MathUtils.lerp(grade,tilt,damp(4))
    // Manual pitch is absolute. Follow grade until the user looks up or down.
    if(state.pitch===automatic||state.pitch===0){
      automatic=grade*Math.max(0,Math.cos(yaw))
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
