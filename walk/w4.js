// Sample the same ground along the track as the walker, including between vertices.
export function mount(ctx){
  const {length,at,state,nb}=ctx
  const samples=Array.from({length:1025},(_,i)=>at(length*i/1024).y)
  const low=Math.min(...samples),span=Math.max(1,Math.max(...samples)-low)
  const top=y=>Math.min(39,Math.max(5,39-34*(y-low)/span))
  const line=samples.map((y,i)=>i+' '+top(y).toFixed(2)).join(' ')
  const km=d=>(d/1000).toFixed(2).replace('.',nb?',':'.')
  const title=nb?'Høydeprofil':'Elevation'
  const hint=nb?'Dra eller trykk for å flytte deg langs stien':'Drag or tap to move along the trail'
  const panel=document.createElement('div')
  panel.className='walkProfile'
  panel.innerHTML=`
    <style>
      #journey .profile-brief[hidden],#journey .walkProfile[hidden],#journey.roaming .profile-brief{display:none}
      #journey .profile-brief{display:flex;gap:5px;padding:0 6px;font:600 12px system-ui;border-left:1px solid #193e3930}
      @media(max-width:410px){#journey .profile-brief span{white-space:normal;width:63px}}
      @media(max-width:350px){#journey .profile-brief svg{display:none}}
      .walkProfile{position:absolute;bottom:82px;left:50%;transform:translateX(-50%);width:min(490px,94vw);pointer-events:auto;background:#fffef7f5;color:#193e39;box-shadow:0 3px 15px #132a2840;border-radius:16px;overflow:hidden;user-select:none}
      .walkProfile button{display:flex;width:100%;justify-content:space-between;gap:8px;min-height:36px;padding:0 14px;border:0;border-radius:16px;background:transparent;font:600 12px system-ui;font-variant-numeric:tabular-nums}
      .walkProfile button:hover{background:#193e3910}
      .walkProfile :focus-visible{outline:2px solid #24594d;outline-offset:-3px}
      .walkProfile span{margin-left:auto;text-align:right}
      .walkProfile button small{display:block;font:500 11px system-ui;color:#40635b;text-transform:none;letter-spacing:normal}
      .walkProfile button{padding-block:5px;white-space:normal}
      .walkProfile [aria-expanded=true] svg{transform:rotate(180deg)}
      .walkProfile:has([aria-expanded=false]){width:max-content;max-width:94vw}
      .walkProfile [role=slider]{height:44px;position:relative;margin:0 14px 2px;touch-action:none;cursor:ew-resize}
      .walkProfile [role=slider] svg{display:block;width:100%;height:100%}
      .walkProfile i{position:absolute;height:40px;width:2px;background:#193e39aa;top:2px;transform:translateX(-50%)}
      .walkProfile i:after{content:"";position:absolute;top:var(--alt);left:50%;transform:translate(-50%,-50%);width:8px;height:8px;border:2px solid #193e39;background:#ffcb55;border-radius:50%}
      @media(pointer:coarse) and (orientation:landscape){
        .walkProfile,.walkProfile:has([aria-expanded=false]){max-width:calc(100vw - 176px - env(safe-area-inset-left) - env(safe-area-inset-right))}
      }
      @media(orientation:portrait) and (max-width:370px){
        .walkProfile button{padding-inline:8px;gap:4px;font-size:11px}
        .walkProfile button small{font-size:10px}
      }
    </style>
    <button type="button">${title}<span><b></b><small></small></span>
      <svg width="12" height="8" aria-hidden="true"><path d="M1 7L6 2L11 7" stroke="currentColor" stroke-width="2" fill="none"/></svg>
    </button>
    <div role="slider" tabindex="0" title="${hint}" aria-label="${nb?'Avstand fra start':'Distance from start'}" aria-valuemin="0" aria-valuemax="${Math.round(length)}">
      <svg viewBox="0 0 1024 44" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44 L${line} L1024 44 Z" fill="#bfd7c4"/>
        <path d="M${line}" fill="none" stroke="#24594d" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
      </svg>
      <i></i>
    </div>`
  const toggle=panel.querySelector('button'),label=panel.querySelector('b'),clock=panel.querySelector('small')
  const chart=panel.querySelector('[role=slider]'),marker=panel.querySelector('i')
  const compact=matchMedia('(pointer:coarse), (max-width:760px), (max-height:540px)')
  const brief=document.createElement('button')
  brief.className='profile-brief'
  brief.title=title
  brief.innerHTML='<span></span><svg width="25" height="18" viewBox="0 0 25 18" aria-hidden="true"><path d="M1 16L8 6L12 11L18 2L24 16Z" fill="#bfd7c4" stroke="currentColor"/></svg>'
  ctx.root.querySelector('.bar').append(brief)
  function expand(open){
    panel.hidden=compact.matches&&!open
    brief.hidden=!compact.matches
    brief.setAttribute('aria-expanded',String(open))
    toggle.setAttribute('aria-expanded',String(open))
    chart.hidden=!open
  }
  let preferred=!compact.matches,chosen=false,arrived=false,dragging=false,previous
  function resize(){
    if(!chosen)preferred=!compact.matches
    expand(preferred&&!arrived)
  }
  compact.addEventListener('change',resize)
  expand(preferred)
  toggle.onclick=brief.onclick=()=>{
    chosen=true
    preferred=chart.hidden
    expand(preferred)
  }
  function update(){
    const d=state.d
    // Keep the slider available throughout a drag, even beyond the last sample.
    const atEnd=!state.roam&&!dragging&&(state.direction>0?d>=length:d<=0)
    if(atEnd!==arrived){
      arrived=atEnd
      if(arrived&&document.activeElement===chart)toggle.focus({preventScroll:true})
      expand(!arrived&&preferred)
    }
    if(state.daylight&&clock.textContent!==state.daylight)clock.textContent=state.daylight
    if(previous===d)return
    const altitude=at(d).y
    marker.style.left=100*d/length+'%'
    marker.style.setProperty('--alt',top(altitude)-2+'px')
    const value=km(d)+' / '+km(length)+' km · '+Math.round(altitude)+(nb?' moh.':' m')
    if(label.textContent!==value){
      label.textContent=value
      brief.firstChild.textContent=km(d)+' km · '+Math.round(altitude)+' m'
      brief.ariaLabel=title+' · '+value
    }
    if(Math.round(previous)!==Math.round(d))chart.setAttribute('aria-valuenow',Math.round(d))
    previous=d
    chart.setAttribute('aria-valuetext',value)
  }
  function seek(d){
    state.playing=false
    ctx.seek(d)
    update()
  }
  function scrub(e){
    const {left,width}=chart.getBoundingClientRect()
    seek(length*(e.clientX-left)/width)
  }
  chart.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    chart.setPointerCapture(e.pointerId)
    dragging=true
    scrub(e)
  }
  chart.onlostpointercapture=()=>{dragging=false;update()}
  chart.onpointermove=e=>{
    if(chart.hasPointerCapture(e.pointerId))scrub(e)
  }
  chart.onkeydown=e=>{
    const d=state.d
    const positions={Home:0,End:length,ArrowLeft:d-10,ArrowRight:d+10,ArrowUp:d+10,ArrowDown:d-10,PageUp:d+100,PageDown:d-100}
    if(!Object.hasOwn(positions,e.key))return
    e.preventDefault()
    seek(positions[e.key])
  }
  ctx.root.append(panel)
  update()
  return {update,dispose(){compact.removeEventListener("change",resize);brief.remove();panel.remove()}}
}
