import * as T from './vendor/three.module.min.js'

export function keyboard(camera,controls){
  const held=new Set()
  const up=new T.Vector3(0,1,0)
  let last
  const stop=()=>held.clear()
  function move(now){
    if(!held.size)return
    if(!controls.enabled||document.querySelector('dialog[open]'))return stop()
    const dt=Math.min(.06,(now-last)/1000)
    last=now
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
    const turn=axis('q','e')*dt*1.1
    const arm=camera.position.clone().sub(controls.target).applyAxisAngle(up,turn)
    const forward=arm.clone().setY(0).normalize().negate()
    const right=forward.clone().cross(up)
    const delta=forward.multiplyScalar(axis('w','s')).addScaledVector(right,axis('d','a'))
    const span=Math.min(camera.right-camera.left,camera.top-camera.bottom)/camera.zoom
    controls.target.addScaledVector(delta.normalize(),dt*span*.48)
    camera.position.copy(controls.target).add(arm)
    controls.update()
    requestAnimationFrame(move)
  }
  addEventListener('keydown',event=>{
    const key=event.key.toLowerCase()
    if(!/^[wasdqe]$/.test(key)||event.ctrlKey||event.metaKey||event.altKey||
      !controls.enabled||document.querySelector('dialog[open]')||
      event.target.closest('input,textarea,select,[contenteditable]'))return
    event.preventDefault()
    if(!held.size){
      last=performance.now()-16
      moveFirst(key)
    }else held.add(key)
  })
  function moveFirst(key){
    held.add(key)
    move(performance.now())
  }
  addEventListener('keyup',event=>held.delete(event.key.toLowerCase()))
  addEventListener('blur',stop)
  document.addEventListener('visibilitychange',stop)
  document.addEventListener('focusin',stop)
}
