// The controls stay mounted so opening the menu never resets a selection.
export function mount(ctx){
  const {root,state,nb}=ctx
  const find=q=>root.querySelector(q)
  const menu=document.createElement('div')
  menu.className='walk-menu'
  menu.innerHTML=`<style>
    .walk-menu{position:absolute;right:max(14px,env(safe-area-inset-right));top:100px;pointer-events:auto;z-index:12;font:600 13px system-ui;color:#193e39}
    .walk-menu-toggle,.walk-options{background:#fffef7f7;box-shadow:0 4px 16px #102f3033}
    .walk-menu-toggle{display:grid;place-items:center;padding:0;width:44px;height:44px;border:none;color:inherit;cursor:pointer}
    .walk-options{position:absolute;right:0;top:50px;width:228px;max-height:calc(100dvh - 164px - env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;padding:8px}
    .walk-menu [hidden]{display:none!important}
    #journey .walk-options :is(.walk-tools,.weather-actions,.walk-volume){position:static;background:none;box-shadow:none}
    .walk-options .walk-tools{display:flex;flex-direction:column;gap:0}
    .walk-options :is(.weather-button,.walk-quality,.walk-actions button,.pin-controls){min-height:44px;box-shadow:none;justify-content:space-between}
    #journey .walk-options .weather-button{width:100%;justify-content:flex-start;gap:10px;border:0}
    .walk-options :is(.weather-button,.walk-quality) span{display:inline}
    #journey .walk-options .walk-actions button{flex:1;justify-content:center}
    .walk-options .walk-volume input{min-width:0;width:0;flex:1}
    .pin-controls{display:flex;align-items:center;padding:0 10px;cursor:pointer}
    .pin-controls input{width:19px;height:19px;accent-color:#193e39}
    #journey .walk-map{right:max(14px,env(safe-area-inset-right))}
    #journey .walk-controls .top{left:max(14px,env(safe-area-inset-left))}
    #journey .bar{bottom:max(14px,env(safe-area-inset-bottom))}
    #journey .walkProfile{bottom:calc(68px + max(14px,env(safe-area-inset-bottom)))}
    @media(max-width:600px),(max-height:460px){.walk-menu{top:76px}.walk-options{max-height:calc(100dvh - 140px - env(safe-area-inset-bottom))}}
    #journey .walk-menu-toggle[aria-expanded=true]{background:#193e39;color:white}
    #journey.guided-touch .thumb{display:none}
    #journey.quiet .walk-compass{top:14px;left:max(14px,env(safe-area-inset-left))}
    #journey.quiet :is(.walk-controls .top,.tips,.thumb,.roam-hint,.walkStories,.walkProfile,.speed,.profile-brief,.roam-info:not(.important)),
    #journey.quiet:not(.auto-walk) .bar,#journey.quiet .walk-controls:after{visibility:hidden;opacity:0;pointer-events:none}
    #journey.quiet :is(.top,.walkStories,.walkProfile,.speed) *,
    #journey.quiet:not(.auto-walk) .bar *{pointer-events:none}
    #journey.quiet.auto-walk .bar{background:none;box-shadow:none;border-color:transparent;pointer-events:none}
    @media(prefers-reduced-motion:no-preference){
      #journey :is(.walk-controls .top,.thumb,.roam-hint,.walkStories,.walkProfile,.speed,.profile-brief,.roam-info,.bar){transition:opacity .18s}
      #journey.quiet :is(.walk-controls .top,.tips,.thumb,.roam-hint,.walkStories,.walkProfile,.speed,.profile-brief,.roam-info:not(.important)),
      #journey.quiet:not(.auto-walk) .bar{transition:opacity .18s,visibility 0s .18s}
    }
  </style>
  <button type="button" class="walk-menu-toggle" aria-label="${nb?'Turmeny':'Walk menu'}" aria-expanded="false" aria-controls="walk-options">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
  </button>
  <div id="walk-options" class="walk-options" hidden>
    <label class="pin-controls">${nb?'Vis alltid kontroller':'Always show controls'}<input type="checkbox"></label>
  </div>`
  const toggle=menu.querySelector('button'),panel=menu.querySelector('.walk-options'),pin=menu.querySelector('input')
  const weather=find('.weather-sheet'),stories=find('.walkStories'),bar=find('.bar')
  panel.prepend(find('.weather-actions'),find('.walk-tools'),find('.walk-volume'))
  root.append(menu)
  const key='fjords.walk.alwaysShowControls'
  try{pin.checked=localStorage.getItem(key)==='1'}catch{}
  pin.onchange=()=>{try{localStorage.setItem(key,pin.checked?'1':'0')}catch{}}
  let moving=0,idle=0,quiet=false
  function show(){
    moving=idle=0
    quiet=false
    root.classList.remove('quiet')
  }
  function open(value){
    show()
    panel.hidden=!value
    toggle.setAttribute('aria-expanded',String(value))
    if(value){
      if(stories)stories.open=false
      panel.scrollTop=0
    }
  }
  toggle.onclick=()=>open(panel.hidden)
  ctx.closeWalkMenu=()=>{
    if(panel.hidden)return false
    open(false)
    toggle.focus()
    return true
  }
  const events=new AbortController(),options={capture:true,signal:events.signal}
  let pressed=false
  document.addEventListener('pointerdown',e=>{
    pressed=root.contains(e.target)
    if(!panel.hidden&&!menu.contains(e.target))open(false)
  },options)
  for(const name of ['pointerup','pointercancel'])document.addEventListener(name,()=>{pressed=false},options)
  window.addEventListener('blur',()=>{pressed=false},options)
  window.addEventListener('keydown',e=>{if(e.key==='Tab')show()},options)
  panel.addEventListener('click',e=>{
    if(e.target.closest('.weather-button,.walk-help'))open(false)
  })
  const dialogs=[...root.querySelectorAll('dialog')]
  const play=bar.querySelector('.play')
  play.addEventListener('click',()=>{if(!state.playing)show()})
  let playing=false
  return {update(dt){
    if(playing!==state.playing){
      playing=state.playing
      root.classList.toggle('auto-walk',!!playing)
      if(!playing)show()
    }
    const active=state.walkMoving||playing
    if(active){idle=0;moving+=dt}
    else{moving=0;idle+=dt}
    if(!quiet&&(moving<.45||pin.checked))return
    const focus=document.activeElement
    if(pin.checked||pressed||!panel.hidden||!weather.hidden||stories?.open||idle>=.8||
      (root.contains(focus)&&focus!==play&&focus!==toggle)||dialogs.some(d=>d.open)){
      if(quiet)show()
      return
    }
    if(!quiet){
      quiet=true
      root.classList.add('quiet')
    }
  },dispose(){events.abort();menu.remove()}}
}
