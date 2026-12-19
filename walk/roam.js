import {traverse,maxLandingDrop} from './climb.js?v=79'
// All coordinates here are ground metres measured from the tile's NW corner.
export function roaming(ctx){
  const {state,root,camera,group,route,width,height,nb}=ctx
  const hint=document.createElement('div')
  hint.className='roam-hint'
  const touch=matchMedia('(pointer:coarse)').matches
  hint.textContent=nb
    ?(touch?'Dra for å se deg rundt':'Shift for 3× · WASD for å gå · Mellomrom for å hoppe · C for å sikte · Dra for å se deg rundt')+' · Trykk på minikartet for å flytte deg'
    :(touch?'Drag to look around':'Shift for 3× · WASD to move · Space to jump · C to aim · Drag to look around')+' · Tap the mini-map to jump'
  root.append(hint)
  const needle=document.createElement('span')
  needle.setAttribute('aria-hidden','true')
  needle.style.cssText='display:inline-flex;vertical-align:middle;color:#ffda84;pointer-events:none'
  needle.innerHTML='<svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor"><path d="M10 1 18 18 10 14 2 18Z"/></svg>'
  let bearing=0,lastAngle
  const voiceHz=Math.random()<.5?116:198
  ctx.landingGrunt=()=>ctx.grunt?.(voiceHz)
  let descent=0,quiet=0,airX=0,airZ=0
  let show=0
  // Match shelter.js orientation and leave clearance around the stonework.
  const c=Math.cos(.139),s=Math.sin(.139)
  function place(x,z,walking=false){
    const p=state.roam
    if(ctx.site==='kjerag'){
      const u=c*(x-3091.5)-s*(z-837.3),v=s*(x-3091.5)+c*(z-837.3)
      if(walking){
        // Intersect the whole step with the local rectangle, even at 50×.
        const a=c*(p.x-3091.5)-s*(p.z-837.3),b=s*(p.x-3091.5)+c*(p.z-837.3)
        let enter=0,exit=1
        for(const [start,delta,r] of [[a,u-a,3.65],[b,v-b,3.1]]){
          if(Math.abs(delta)<1e-10){
            if(Math.abs(start)>=r)exit=0
            continue
          }
          const t=(-r-start)/delta,w=(r-start)/delta
          enter=Math.max(enter,Math.min(t,w))
          exit=Math.min(exit,Math.max(t,w))
        }
        if(enter<exit){
          const t=Math.max(0,enter-1e-6)
          x=p.x+(x-p.x)*t
          z=p.z+(z-p.z)*t
        }
      }else if(Math.abs(u)<3.65&&Math.abs(v)<3.1){
        // A map jump inside the shelter lands outside the nearest wall.
        const along=3.65-Math.abs(u)<3.1-Math.abs(v)
        const a=along?Math.sign(u||1)*3.66:u,b=along?v:Math.sign(v||1)*3.11
        x=3091.5+c*a+s*b
        z=837.3-s*a+c*b
      }
    }
    if(ctx.cafeStep)[x,z]=ctx.cafeStep(p,x,z,walking)
    p.x=Math.max(1,Math.min(width-1,x))
    p.z=Math.max(1,Math.min(height-1,z))
    p.y=ctx.walkHeight(p.x,p.z)
    nearest(p)
  }
  function nearest(p){
    let error=Infinity
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z
      const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)))
      const e=(p.x-a.x-t*dx)**2+(p.z-a.z-t*dz)**2
      if(e<error){
        error=e
        state.d=a.d+t*(b.d-a.d)
      }
    }
    p.offset=Math.sqrt(error)
    const target=ctx.at(state.d)
    bearing=Math.atan2(target.x-p.x,p.z-target.z)
  }
  ctx.goTo=(x,z)=>{ctx.resetJump();ctx.resetWebPull?.();descent=quiet=0;state.edgeWarning=null;state.climbing=false;state.playing=false;place(x,z);state.travel+=100}
  ctx.toggleRoam=()=>{
    ctx.resetJump()
    descent=quiet=0
    state.edgeWarning=null
    state.playing=false
    state.move=state.strafe=0
    if(state.roam){
      ctx.selectSkill(null)
      nearest(state.roam)
      ctx.clearInput()
      state.roam=null
      state.yaw=state.pitch=0
      state.direction=1
    }else{
      const p=group.worldToLocal(camera.position.clone())
      state.roam={x:p.x,z:p.z}
      state.yaw=-camera.rotation.y
      state.pitch=camera.rotation.x
      state.travel=0
      place(p.x,p.z)
      root.querySelector('.walkStories').open=false
    }
    show=7
    hint.hidden=false
    root.classList.toggle('roaming',!!state.roam)
    const toggle=root.querySelector('.roam-toggle')
    toggle.textContent=state.roam?(nb?'Tilbake til stien':'Rejoin trail'):(nb?'Gå fritt':'Free roam')
    if(state.roam)toggle.append(needle)
    toggle.setAttribute('aria-pressed',String(!!state.roam))
    const mini=root.querySelector('.walk-map')
    if(state.roam)mini.dataset.trailTitle=mini.title
    mini.title=state.roam?(nb?'Trykk for å gå hit':'Tap to explore here'):mini.dataset.trailTitle
  }
  return (dt,move,paceFactor=1)=>{
    show-=dt
    hint.hidden=show<0||state.swimming||!!state.fall
    const p=state.roam,side=state.strafe||0
    if(state.web?.pull||state.fall?.flying)nearest(p)
    const angle=Math.round((bearing-state.yaw)*180/Math.PI)
    if(angle!==lastAngle){
      needle.style.transform='rotate('+angle+'deg)'
      lastAngle=angle
    }
    const display=p.offset>5?'inline-flex':'none'
    if(needle.style.display!==display)needle.style.display=display
    if(state.web?.pull||state.fall||state.caught){descent=quiet=0;return}
    const ceiling=ctx.beginJump(dt)
    const before=p.y,oldX=p.x,oldZ=p.z
    const pace=state.swimming?1.45:state.speed*paceFactor*(state.boost?3:1)
    const steering=state.superJump&&ceiling!==undefined
    const motionDt=steering?dt*ctx.jumpRate():dt
    const speed=(steering?Math.min(8,Math.max(3.6,pace)):pace)/Math.max(1,Math.hypot(move,side))
    const c=Math.cos(state.yaw),s=Math.sin(state.yaw)
    let vx=(move*s+side*c)*speed,vz=(side*s-move*c)*speed
    if(steering){
      // Keep momentum in world space as the camera turns. Active input
      // redirects it quickly, while releasing the controls lets it coast.
      const response=state.jump?1:1-Math.exp(-(move||side?8:2.6)*motionDt)
      airX+=(vx-airX)*response
      airZ+=(vz-airZ)*response
      vx=airX
      vz=airZ
    }
    const dx=vx*motionDt,dz=vz*motionDt
    if(dx||dz){
      const [mx,mz]=traverse(ctx,dx,dz,dt,ceiling)
      place(oldX+mx,oldZ+mz,true)
      state.travel+=Math.hypot(p.x-oldX,p.z-oldZ)
      if(p.x!==oldX+mx||p.z!==oldZ+mz)state.playing=false
    }else state.climbing=false
    ctx.finishJump(ceiling)
    // Accumulate actual steep descent across frames, including boosted steps.
    const drop=before-p.y
    if(state.superJump)descent=quiet=0
    else if(drop>0&&drop>1.15*Math.hypot(p.x-oldX,p.z-oldZ)){
      descent+=drop
      quiet=0
    }else if((quiet+=dt)>.09&&!state.airborne){
      if(descent>=1.45&&descent<=maxLandingDrop&&!state.edgeWarning)ctx.grunt?.(voiceHz)
      descent=0
    }
    if(!state.climbing)state.slip=0
    const label=root.querySelector('.roam-info')
    const edge=p.x<=1||p.z<=1||p.x>=width-1||p.z>=height-1
    const important=!!(edge||state.climbing||state.chased||state.swimming||state.fall)
    if(label.classList.contains('important')!==important)label.classList.toggle('important',important)
    const text=state.climbing?(nb?'Klatring · ':'Climbing · ')+Math.round(p.y)+' m':edge?(nb?'Kartgrense · Snu':'Map edge · Turn around'):Math.round(p.y+state.jumpHeight)+' m · '+Math.round(p.offset)+(nb?' m fra stien':' m from trail')
    const summary=(state.chased?(nb?'Troll på jakt · ':'Troll chasing · '):'')+text+'\n'+state.daylight
    if(label.textContent!==summary)label.textContent=summary
  }
}
