import * as T from './vendor/three.module.min.js'

export function keyboard(camera,controls,anchor){
  const held=new Set()
  const up=new T.Vector3(0,1,0)
  let last,frame,panTime=0
  function stop(){
    held.clear()
    panTime=0
    cancelAnimationFrame(frame)
  }
  const enabled=()=>controls.enabled&&!document.querySelector('dialog[open]')
  for(const [id,sign] of [['leftTurn',1],['rightTurn',-1]]){
    document.getElementById(id).onclick=()=>{
      if(!enabled())return
      anchor()
      camera.position.sub(controls.target).applyAxisAngle(up,sign*Math.PI/12).add(controls.target)
      controls.update()
    }
  }
  function move(now){
    if(!held.size||!enabled())return stop()
    const dt=Math.min(.06,(now-last)/1000)
    last=now
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
    const arm=camera.position.clone().sub(controls.target)
    const orbit=new T.Spherical().setFromVector3(arm)
    orbit.theta+=axis('q','e')*dt*.92
    orbit.phi=T.MathUtils.clamp(orbit.phi+axis('arrowdown','arrowup')*dt*.72,
      Math.max(.001,controls.minPolarAngle),controls.maxPolarAngle)
    arm.setFromSpherical(orbit)
    const forward=arm.clone().setY(0).normalize().negate()
    const right=forward.clone().cross(up)
    const delta=forward.multiplyScalar(axis('w','s')).addScaledVector(right,axis('d','a'))
    const span=Math.min(camera.right-camera.left,camera.top-camera.bottom)/camera.zoom
    panTime=delta.lengthSq()?Math.min(3,panTime+dt):0
    const speed=.82+.98*T.MathUtils.smoothstep(panTime,0,3)
    controls.target.addScaledVector(delta.normalize(),dt*span*speed)
    camera.position.copy(controls.target).add(arm)
    const zoom=T.MathUtils.clamp(camera.zoom*Math.exp(axis('+','-')*dt*1.35),controls.minZoom,controls.maxZoom)
    const changed=zoom!==camera.zoom
    if(changed){
      camera.zoom=zoom
      camera.updateProjectionMatrix()
    }
    if(!controls.update()&&changed)controls.dispatchEvent({type:'change'})
    frame=requestAnimationFrame(move)
  }
  function keyName(event){
    const key=event.key.toLowerCase()
    if(key==='=')return '+'
    if(key==='−'||key==='_')return '-'
    return key
  }
  addEventListener('keydown',event=>{
    const key=keyName(event)
    if(!/^([wasdqe+-]|arrowup|arrowdown)$/.test(key)||event.ctrlKey||event.metaKey||event.altKey||
      !enabled()||event.target.closest('input,textarea,select,[contenteditable]'))return
    event.preventDefault()
    if(event.repeat)return
    if(['q','e','arrowup','arrowdown'].includes(key))anchor()
    held.add(key)
    if(held.size===1){
      last=performance.now()-16
      move(performance.now())
    }
  })
  addEventListener('keyup',event=>{
    held.delete(keyName(event))
    if(![...held].some(k=>/^[wasd]$/.test(k)))panTime=0
    if(!held.size)stop()
  })
  addEventListener('blur',stop)
  document.addEventListener('visibilitychange',stop)
  document.addEventListener('focusin',stop)
}
