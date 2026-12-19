import {trailPhotos,media} from './photo-data.js?v=21'
export function mount(ctx){
  const {root,site,nb,state,at}=ctx
  const photos=site==='preikestolen'
    ?trailPhotos.map(([id,x,z,en,no])=>[id,x-6300,z-13000,en,no])
    :ctx.stops.filter(stop=>stop.photo&&stop.photoCaption).map(stop=>{
      const {x,z}=at(stop.d)
      return [stop.photo,x,z,...stop.photoCaption,stop.source]
    })
  if(!photos.length)return
  const box=document.createElement('div')
  box.innerHTML=`<style>
    .nearPhoto{position:absolute;pointer-events:auto;right:14px;top:max(246px,46%);padding:8px 11px;display:flex;align-items:center;gap:7px;background:#fffef7eb;color:#193e39;box-shadow:0 3px 14px #162c3040;border-radius:24px;font:600 13px system-ui}
    .nearPhoto.left{right:auto;left:14px;top:max(46%,var(--story-bottom,0px))}
    .nearPhoto.left .bearing{order:-1}
    .nearPhoto .bearing{color:#bd4526}
    @media(max-width:600px){.nearPhoto:not(.left){top:max(220px,46%)}}
    @media(orientation:landscape) and (max-height:460px){
      .nearPhoto:not(.left){top:68px;right:116px;min-height:40px}
      .nearPhoto.left{top:max(116px,var(--story-bottom,0px))}
    }
    @media(orientation:landscape) and (max-height:365px){
      .nearPhoto{padding:6px;gap:4px}
      .nearPhoto span{display:none}
    }
    .nearPhoto.left.no-room{visibility:hidden}
    .nearPhoto[hidden]{display:none}
    .walkPhoto{pointer-events:auto;max-width:94vw;max-height:90dvh;padding:12px;text-align:center;color:#193e39;font:600 14px system-ui}
    .walkPhoto img,.walkPhoto video{max-height:68dvh;max-width:85vw;display:block;margin:auto;border-radius:12px}
    .walkPhoto button{padding:9px 14px}
    </style>
    <button class="nearPhoto" hidden><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7H7L9 4H15L17 7H22V20H2Z"/><circle cx="12" cy="13" r="4"/></svg><span></span><svg class="bearing" aria-hidden="true" width="20" height="20" viewBox="-10 -10 20 20"><path fill="currentColor" d="M0 -10L8 8L0 4L-8 8Z"/></svg></button>
    <dialog class="walkPhoto"><div></div><p></p><button class="next"></button> <button class="close">${nb?'Lukk':'Close'}</button></dialog>`
  root.append(box)
  const button=box.querySelector('button'),dialog=box.querySelector('dialog'),viewer=dialog.querySelector('div'),next=box.querySelector('.next')
  const arrow=button.querySelector('.bearing'),text=button.querySelector('span')
  let nearby=[],index=0,lastX,lastZ,lastAngle,left=false
  function display(){
    const photo=nearby[index].photo
    const caption=photo[nb?4:3]
    viewer.replaceChildren(media(photo[0],caption))
    const description=dialog.querySelector('p')
    description.textContent=caption
    if(photo[5]){
      const link=document.createElement('a')
      link.href=photo[5][1]
      link.textContent=photo[5][0]+' ↗'
      link.target='_blank'
      link.rel='noopener noreferrer'
      description.append(document.createElement('br'),link)
    }
    next.hidden=nearby.length<2
    next.textContent=(nb?'Neste':'Next')+' · '+(index+1)+' / '+nearby.length
  }
  button.onclick=ctx.openPhoto=()=>{
    if(!nearby.length)return
    ctx.releaseMouse()
    ctx.clearInput()
    state.playing=false
    index=0
    display()
    dialog.showModal()
  }
  dialog.onclose=()=>viewer.replaceChildren()
  next.onclick=()=>{index=(index+1)%nearby.length;display()}
  box.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  // Reflow only when the story panel or viewport changes size.
  const stories=root.querySelector('.walkStories')
  const layout=new ResizeObserver(()=>{
    const bounds=root.getBoundingClientRect()
    const rect=stories?.getBoundingClientRect()
    const bottom=rect?.height?rect.bottom-bounds.top+10:0
    button.style.setProperty('--story-bottom',bottom+'px')
    button.classList.toggle('no-room',bottom+60>bounds.height)
  })
  layout.observe(root)
  if(stories)layout.observe(stories)
  return {dispose(){layout.disconnect()},update(){
    const p=state.roam||at(state.d)
    if(dialog.open)return
    if(lastX===undefined||Math.hypot(lastX-p.x,lastZ-p.z)>=.5){
      lastX=p.x;lastZ=p.z
      nearby=photos.map(photo=>({photo,d:Math.hypot(p.x-photo[1],p.z-photo[2])})).filter(x=>x.d<150).sort((a,b)=>a.d-b.d)
      button.hidden=!nearby.length
    }
    if(!nearby.length)return
    // Use camera yaw so turning in place updates the bearing on and off trail.
    const {photo}=nearby[0],dx=photo[1]-p.x,dz=photo[2]-p.z
    const distance=Math.round(Math.hypot(dx,dz))
    const angle=Math.atan2(dx,-dz)+ctx.camera.rotation.y
    const degrees=(Math.round(angle*180/Math.PI)%360+360)%360
    const side=Math.sin(angle)
    // Avoid flickering between edges when walking directly toward the shot.
    if(Math.abs(side)>.05&&left!==(side<0)){
      left=side<0
      button.classList.toggle('left',left)
    }
    if(degrees!==lastAngle){
      arrow.style.transform='rotate('+degrees+'deg)'
      lastAngle=degrees
    }
    arrow.style.display=distance?'':'none'
    const label=distance+' m',video=photo[0]===3207
    const value=(video?"Video · ":"")+label+(root.classList.contains('mouse-look')?' · P':'')
    if(text.textContent!==value)text.textContent=value
    const directions=nb?['rett frem','foran til høyre','til høyre','bak til høyre','bak deg','bak til venstre','til venstre','foran til venstre']:
      ['ahead','ahead right','right','behind right','behind','behind left','left','ahead left']
    const title=(video?(nb?'Video i nærheten':'Nearby video'):(nb?'Bilde i nærheten':'Nearby photo'))+' · '+label+(distance?' · '+directions[Math.round(degrees/45)%8]:'')+' (P)'
    if(button.title!==title)button.title=button.ariaLabel=title
  }}
}
