// First-person controls. Keep native keyboard navigation on overlay controls.
export function mount(ctx){
  const {canvas,state}=ctx
  const controller=new AbortController()
  const options={signal:controller.signal,capture:true}
  const keys=new Set(),pointers=new Map()
  const {cursor,touchAction}=canvas.style
  canvas.style.touchAction='none'
  canvas.style.cursor='grab'
  const optics=document.createElement('div')
  optics.style.cssText='position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse closest-side at 50% 50%,transparent 84%,#020a0dd9 109%)'
  const label=document.createElement('span')
  label.style.cssText='position:absolute;left:50%;top:12%;transform:translateX(-50%);color:white;background:#091f22ac;padding:5px 9px;white-space:nowrap;font:600 13px system-ui'
  optics.append(label)
  ctx.root.prepend(optics)
  const camera=ctx.camera
  function magnify(value){
    camera.zoom=Math.min(10,value<=1.00001?1:value)
    camera.updateProjectionMatrix()
    optics.hidden=camera.zoom===1
    label.textContent=(ctx.nb?'Kikkert':'Binoculars')+' · '+camera.zoom.toFixed(1)+'×'
  }
  ctx.resetZoom=()=>magnify(1)
  function zoomBy(factor){
    const f=state.fall
    if(f?.external)f.distance=Math.max(2.4,Math.min(30,(f.distance??6)/factor))
    else magnify(camera.zoom*factor)
  }
  magnify(ctx.resume?.zoom||1)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    e.stopImmediatePropagation()
    // Safari can also send a scale gesture (translated to wheel by map.js)
    // for the very same fingers. Only pointer events own touchscreen zoom.
    for(const p of pointers.values())if(p.touch)return
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1)
    zoomBy(Math.pow(.95,pixels*(e.ctrlKey ? .1 : .01)))
  },{...options,passive:false})
  ctx.resetView=()=>{magnify(1);if(!state.roam)state.yaw=0;state.pitch=0}

  function look(dx,dy){
    const angle=state.yaw+dx/camera.zoom
    state.yaw=Math.atan2(Math.sin(angle),Math.cos(angle))
    state.pitch=Math.max(-1.45,Math.min(1.45,state.pitch+dy/camera.zoom))
  }
  function held(letter,arrow){
    return Number(keys.has(letter)||keys.has(arrow))
  }
  const atSummit=()=>!state.roam&&state.d>=ctx.length-.001
  function move(){
    let value=held('w','arrowup')-held('s','arrowdown')
    let side=held('d')-held('a')+(state.fall?held('arrowright')-held('arrowleft'):0)
    if(locked())side+=held('e')-held('q')
    for(const p of pointers.values()){
      value+=p.walk
      side+=p.side
    }
    state.vertical=held(' ')-held('shift')
    state.move=Math.max(-1,Math.min(1,value))
    state.strafe=state.roam?Math.max(-1,Math.min(1,side)):0
    if(state.move||state.strafe)state.playing=false
  }
  const locked=()=>document.pointerLockElement===canvas
  function unlock(){
    if(locked())document.exitPointerLock()
  }
  function capture(){
    if(document.activeElement?.closest?.('#journey'))document.activeElement.blur()
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
  }
  ctx.releaseMouse=unlock
  ctx.clearInput=clear
  function lockChanged(){
    ctx.root.classList.toggle('mouse-look',locked())
    // Keep held movement keys active while switching mouse modes.
    move()
  }
  const help=ctx.walkHelp=document.createElement('dialog')
  const tr=(en,no)=>ctx.nb?no:en
  const notice=document.createElement('div')
  notice.style.cssText=label.style.cssText+';top:22%;z-index:6;pointer-events:none'
  notice.setAttribute('role','status')
  notice.hidden=true
  ctx.root.append(notice)
  let noticeTimer
  const shortcuts=[
    ['Shift / Space',tr('Swim · dive or rise in water','Svøm · dykk eller stig i vannet')],
    ['L',tr('Toggle headlamp','Hodelykt av/på')],
    ['\\',tr('Toggle web shooter','Spinnkaster av/på')],
    ['/',tr('Toggle super jump · 12× height, steer with WASD, no falls','Superhopp av/på · 12× høyde, styr med WASD, ingen fall')],
    ['W / S · ↑ / ↓',tr('Walk forward or back','Gå frem eller tilbake')],
    ['Shift',tr('Hold for triple speed','Hold for tredobbel fart')],
    ['A / D',tr('Turn on trail · sidestep in free roam','Snu på stien · gå sidelengs i fri gange')],
    [tr('Pinch on one side / scroll','Knip på én side / rull'),tr('Binoculars · zoom out or press R to exit','Kikkert · zoom ut eller trykk R for å avslutte')],
    ['F',tr('Fly or drop · Space rises, Shift descends','Fly eller slipp · Mellomrom opp, Shift ned')],
    ['C',tr('Capture or release the mouse','Lås eller frigjør musepekeren')],
    ['Q / E',tr('Turn · sidestep with mouse captured in free roam','Snu · gå sidelengs i fri gange med låst mus')],
    [tr('Space','Mellomrom'),tr('Start or pause on trail · jump in free roam · deploy at launch sites or after 1 s falling','Start eller stopp på stien · hopp i fri gange · åpne fallskjerm ved utsprang eller etter 1 s fall')],
    [tr('Click','Klikk'),tr('Throw a rock during a chase with mouse captured','Kast stein under jakt med låst mus')],
    [tr('Click after landing','Klikk etter landing'),tr('With mouse captured, fire a web at rock after a parachute landing','Med låst mus, skyt spinn mot fjellet etter landing med fallskjerm')],
    ['R',tr('Reset view','Tilbakestill visning')],
    ['N',tr('Toggle nature sounds','Naturlyder av/på')],
    ['P',tr('Open nearby photo','Vis bilde i nærheten')],
    ...(ctx.site==='preikestolen'?[['1–6 / G',tr('Order at the café / pick up, eat or drink','Bestill på kafeen / hent, spis eller drikk')]]:[]),
    ['? / Esc',tr('Close help','Lukk hjelp')]
  ]
  help.setAttribute('aria-labelledby','walkHelpTitle')
  help.style.cssText='pointer-events:auto;color:#193e39;max-height:90dvh;overflow:auto;font:14px/1.4 system-ui'
  help.innerHTML=`<h2 tabindex="-1" autofocus id="walkHelpTitle" style="margin:0">${tr('Walk controls','Tastatursnarveier på tur')}</h2>
    <p style="max-width:38ch">${tr('Long climbs slow your pace. Stop to catch your breath. The speed menu also speeds up the clock and recovery.','Lange stigninger senker farten. Stopp for å hente deg inn. Fartsmenyen øker også tempoet på klokka og restitusjonen.')}</p>
    <dl style="display:grid;grid-template-columns:auto 1fr;gap:10px 18px">${shortcuts.map(([key,label])=>
      `<dt><b>${key}</b></dt><dd style="margin:0">${label}</dd>`).join('')}</dl>
    <form method="dialog"><button>${tr('Close','Lukk')}</button></form>`
  help.onclick=e=>{
    if(e.target!==help)return
    const {left,right,top,bottom}=help.getBoundingClientRect()
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)help.close()
  }
  ctx.root.append(help)
  ctx.openWalkHelp=()=>{
    if(state.caught||document.querySelector('dialog[open]'))return
    clear()
    unlock()
    help.showModal()
    help.scrollTop=0
  }
  function mouse(e){
    if(help.open)return
    if(locked())look(e.movementX*.0026,-e.movementY*.0026)
  }
  function keyboard(e){
    const key=e.key.toLowerCase()
    if(e.type==='keyup'){
      if(key==='shift')state.boost=false
      if(keys.delete(key))move()
      return
    }
    if(help.open||key==='?'){
      if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
      if(!help.open&&(state.caught||document.querySelector('dialog[open]')||
        e.target.closest?.('input,textarea,select,[contenteditable]')))return
      if(key==='?'||key==='escape'){
        e.preventDefault()
        e.stopImmediatePropagation()
        if(e.repeat)return
        if(help.open)help.close()
        else ctx.openWalkHelp()
      }
      return
    }
    if(state.caught||ctx.root.querySelector('dialog[open]'))return
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(e.target.isContentEditable||e.target.closest?.('input,textarea'))return
    if(key==='\\'||key==='/'||key==='l'){
      e.preventDefault()
      if(e.repeat)return
      const web=key==='\\'
      const lamp=key==='l'
      if(lamp)state.headlamp=!state.headlamp
      else if(web)ctx.selectSkill(state.web?null:'web')
      else ctx.selectSkill(state.superJump?null:'jump')
      const active=lamp?state.headlamp:web?state.web:state.superJump
      notice.textContent=(lamp?tr('Headlamp','Hodelykt'):web?tr('Web shooter','Spinnkaster'):tr('Super jump ×12','Superhopp ×12'))+' · '+(active?tr('On','På'):tr('Off','Av'))
      notice.hidden=false
      clearTimeout(noticeTimer)
      noticeTimer=setTimeout(()=>notice.hidden=true,1800)
      return
    }
    if(key==='f'){
      e.preventDefault()
      if(!e.repeat){notice.hidden=true;ctx.toggleFlight()}
      return
    }
    if((state.swimming||state.fall?.flying)&&[' ','shift'].includes(key)){
      e.preventDefault()
      keys.add(key)
      move()
      return
    }
    if((state.fall||state.edgeWarning&&ctx.site==='kjerag'&&ctx.canDeploy())&&key===' '&&!e.repeat){
      e.preventDefault()
      ctx.deploy()
      return
    }
    if(state.fall&&!state.fall.flying){
      if(['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
        e.preventDefault()
        keys.add(key)
        move()
      }
      return
    }
    if(key==='shift'){
      state.boost=true
      return
    }
    if(key==='escape'&&ctx.closeWalkMenu?.()){
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    if(key==='escape'&&ctx.root.querySelector('.weather-sheet:not([hidden])')){
      e.preventDefault()
      e.stopImmediatePropagation()
      ctx.root.querySelector('.weather-sheet .close').click()
      return
    }
    if(key!=='escape'){
      if(e.target.isContentEditable||e.target.closest?.('input,textarea'))return
      if(e.target.closest?.('select,[role="slider"]')&&!['w','a','s','d','q','e','r','p'].includes(key))return
      if(key===' '&&e.target.closest?.('button,summary,[role="button"]'))return
    }
    if(key==='n'){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)ctx.root.querySelector('.walkSound')?.click()
      return
    }
    if(key==='c'&&canvas.requestPointerLock){
      e.preventDefault()
      if(!e.repeat){
        if(locked())unlock()
        else capture()
      }
      return
    }
    if(!['w','a','s','d','q','e','p','arrowup','arrowdown','arrowleft','arrowright',' ','r','escape'].includes(key))return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(key==='p')return ctx.openPhoto?.()
    if(key==='escape'&&locked())return unlock()
    if(key==='escape'&&state.fall)return
    if(key==='escape')return state.roam?ctx.toggleRoam():ctx.exit()
    if(key==='r')return ctx.resetView()
    if(key===' '){
      if(state.roam){
        const edge=state.edgeWarning
        if(edge){
          state.edgeWarning=null
          state.fall={elapsed:0,u:edge.u,v:edge.v,entrySpeed:ctx.walkSpeed,up:3.73}
        }else if(!state.web?.pull)ctx.requestJump()
        return
      }
      if(!state.playing)state.playCourse=state.facing||state.direction
      state.playing=!state.playing
      return
    }
    const strafe=locked()&&(key==='q'||key==='e')
    if(!state.roam&&(strafe||(atSummit()&&['a','d','arrowleft','arrowright'].includes(key))))ctx.toggleRoam()
    keys.add(key)
    move()
  }
  function start(e){
    if(help.open){help.close();return}
    if(e.button!==0)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(locked()){
      if(state.chased&&!ctx.wallWeb())return ctx.throwRock?.()
      if(state.web&&!state.fall)return ctx.shootWeb()
      return
    }
    if(document.activeElement?.closest?.('#journey'))document.activeElement.blur()
    canvas.setPointerCapture(e.pointerId)
    const {left,width}=canvas.getBoundingClientRect()
    const touch=e.pointerType==='touch',leftHalf=e.clientX<left+width/2
    const mode=touch&&leftHalf?'pending':'look'
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,mode,touch,leftHalf,click:e.pointerType==='mouse',walk:0,side:0})
    if(touch&&pointers.size===2){
      const [a,b]=pointers.values()
      // Use the starting halves, even when a thumb crosses the centre.
      if(a.touch&&a.leftHalf===b.leftHalf&&a.mode!=='walk'){
        a.mode=b.mode='pinch'
        gap=Math.hypot(a.x-b.x,a.y-b.y)
        zooming=false
      }
    }
    canvas.style.cursor='grabbing'
  }
  let gap=0,zooming=false
  const sideDeadZone=16
  function drag(e){
    const p=pointers.get(e.pointerId)
    if(!p)return
    e.stopImmediatePropagation()
    if(p.mode==='pinch'){
      p.x=e.clientX;p.y=e.clientY
      if(pointers.size===2){
        const [a,b]=pointers.values()
        if(a.mode!=='pinch'||b.mode!=='pinch')return
        const distance=Math.hypot(a.x-b.x,a.y-b.y)
        if(!zooming&&Math.abs(distance-gap)<8)return
        zooming=true
        if(gap>4&&distance>4)zoomBy(distance/gap)
        gap=distance
      }
      return
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(dx||dy)p.click=false
    if(p.touch&&!state.touchGuided&&(dx||dy)){
      state.touchGuided=true
      ctx.root.classList.add('guided-touch')
    }
    // At the summit, wait for a real sidestep before leaving the trail.
    if(p.mode==='pending'){
      if(Math.hypot(dx,dy)<8)return
      if(atSummit()&&Math.abs(dx)>=Math.abs(dy)){
        if(Math.abs(dx)<=sideDeadZone)return
        ctx.toggleRoam()
      }
      p.mode=state.roam||Math.abs(dy)>Math.abs(dx)?'walk':'look'
    }
    if(p.mode==='walk'){
      p.walk=-Math.sign(dy)*Math.min(1,Math.max(0,(Math.abs(dy)-6)/48))
      // Once walking, steer sideways without turning the camera. Leave room for thumb drift.
      p.side=state.roam?Math.sign(dx)*Math.min(1,Math.max(0,(Math.abs(dx)-sideDeadZone)/48)):0
      move()
    }else{
      const scale=2.4/Math.max(320,canvas.clientHeight)
      look(dx*scale,-dy*scale)
      p.x=e.clientX
      p.y=e.clientY
    }
  }
  function end(e){
    const ended=pointers.get(e.pointerId)
    if(!pointers.delete(e.pointerId))return
    if(ended.mode==='pinch'){
      for(const p of pointers.values())if(p.mode==='pinch')p.mode=p.leftHalf?'pending':'look'
    }
    if(ended.click&&!state.fall&&e.type==='pointerup'&&canvas.requestPointerLock){
      capture()
    }
    e.stopImmediatePropagation()
    if(!pointers.size)canvas.style.cursor='grab'
    move()
  }
  function clear(){
    state.boost=false
    keys.clear()
    for(const id of pointers.keys()){
      if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    }
    pointers.clear()
    canvas.style.cursor='grab'
    move()
  }
  document.addEventListener('mousemove',mouse,options)
  document.addEventListener('pointerlockchange',lockChanged,options)
  window.addEventListener('keydown',keyboard,options)
  window.addEventListener('keyup',keyboard,options)
  window.addEventListener('blur',clear,{signal:controller.signal})
  document.addEventListener('visibilitychange',clear,options)
  canvas.addEventListener('pointerdown',start,options)
  canvas.addEventListener('pointermove',drag,options)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end,options)
  return {
    update(dt){
      const turn=(locked()?0:held('e')-held('q'))+(state.roam?held('arrowright')-held('arrowleft'):held('d','arrowright')-held('a','arrowleft'))
      if(turn&&(!state.fall||state.fall.flying))look(turn*1.6*dt,0)
    },
    dispose(){
      clearTimeout(noticeTimer)
      notice.remove()
      unlock()
      help.remove()
      controller.abort()
      clear()
      canvas.style.touchAction=touchAction
      canvas.style.cursor=cursor
      delete ctx.resetView
    }
  }
}
