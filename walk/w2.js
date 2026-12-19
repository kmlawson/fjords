// First-person controls. Keep native keyboard navigation on overlay controls.
export function mount(ctx){
  const {canvas,state}=ctx
  const controller=new AbortController()
  const options={signal:controller.signal,capture:true}
  const keys=new Set(),pointers=new Map()
  const cursor=canvas.style.cursor
  canvas.style.cursor='grab'
  ctx.resetView=()=>{state.yaw=state.pitch=0}

  function look(dx,dy){
    const angle=state.yaw+dx
    state.yaw=Math.atan2(Math.sin(angle),Math.cos(angle))
    state.pitch=Math.max(-1.45,Math.min(1.45,state.pitch+dy))
  }
  function held(letter,arrow){
    return Number(keys.has(letter)||keys.has(arrow))
  }
  function move(){
    let value=held('w','arrowup')-held('s','arrowdown')
    for(const p of pointers.values())value+=p.walk
    state.move=Math.max(-1,Math.min(1,value))
    if(state.move)state.playing=false
  }
  function keyboard(e){
    const key=e.key.toLowerCase()
    if(e.type==='keyup'){
      if(keys.delete(key))move()
      return
    }
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(key!=='escape'){
      if(e.target.isContentEditable||e.target.closest?.('input,textarea,select,[role="slider"]'))return
      if(key===' '&&e.target.closest?.('button,summary,[role="button"]'))return
    }
    if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','r','escape'].includes(key))return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(key==='escape')return ctx.exit()
    if(key==='r')return ctx.resetView()
    if(key===' '){
      state.playing=!state.playing
      return
    }
    keys.add(key)
    move()
  }
  function start(e){
    if(e.button!==0)return
    e.preventDefault()
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    const {left,width}=canvas.getBoundingClientRect()
    const mode=e.pointerType==='touch'&&e.clientX<left+width/2?'pending':'look'
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,mode,walk:0})
    canvas.style.cursor='grabbing'
  }
  function drag(e){
    const p=pointers.get(e.pointerId)
    if(!p)return
    e.stopImmediatePropagation()
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    // Lock the left thumb to walking only after a deliberate vertical swipe.
    if(p.mode==='pending'){
      if(Math.hypot(dx,dy)<8)return
      p.mode=Math.abs(dy)>Math.abs(dx)?'walk':'look'
    }
    if(p.mode==='walk'){
      p.walk=-Math.sign(dy)*Math.max(0,(Math.abs(dy)-6)/48)
      move()
    }else{
      const scale=2.4/Math.max(320,canvas.clientHeight)
      look(dx*scale,-dy*scale)
      p.x=e.clientX
      p.y=e.clientY
    }
  }
  function end(e){
    if(!pointers.delete(e.pointerId))return
    e.stopImmediatePropagation()
    if(!pointers.size)canvas.style.cursor='grab'
    move()
  }
  function clear(){
    keys.clear()
    for(const id of pointers.keys()){
      if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    }
    pointers.clear()
    canvas.style.cursor='grab'
    move()
  }
  window.addEventListener('keydown',keyboard,options)
  window.addEventListener('keyup',keyboard,options)
  window.addEventListener('blur',clear,{signal:controller.signal})
  document.addEventListener('visibilitychange',clear,options)
  canvas.addEventListener('pointerdown',start,options)
  canvas.addEventListener('pointermove',drag,options)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end,options)
  return {
    update(dt){
      const turn=held('d','arrowright')-held('a','arrowleft')
      if(turn)look(turn*1.6*dt,0)
    },
    dispose(){
      controller.abort()
      clear()
      canvas.style.cursor=cursor
      delete ctx.resetView
    }
  }
}
