export function mount(ctx){
  const {root,nb,state}=ctx
  const normalSpeed=state.speed
  const ui=document.createElement('div')
  ui.className='walk-controls'
  const icon=(path,fill='none')=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"><path d="${path}"/></svg>`
  const play=icon('M6 4L19 12L6 20Z','currentColor')
  const pause=icon('M6 5H9V19H6ZM15 5H18V19H15Z','currentColor')
  ui.innerHTML=`
  <style>
    .walk-controls{color:#193e39;font:600 14px system-ui;user-select:none}
    .walk-controls .bar,.walk-controls .leave,.walk-controls .tips{
      background:#fffef7f5;border:1px solid #193e3926;box-shadow:0 3px 15px #102f3026}
    .walk-controls .bar,.walk-controls .top{position:absolute;display:flex;align-items:center;gap:6px}
    .walk-controls .top{top:14px;left:14px}
    .walk-controls .tips{font:500 12px/1.5 system-ui;padding:6px 12px;border-radius:14px}
    .walk-controls .touch{display:none}
    .walk-controls .bar{bottom:14px;left:50%;transform:translateX(-50%);border-radius:30px;padding:6px;pointer-events:auto}
    .walk-controls button,.walk-controls select{background:transparent;border:0;color:inherit;font:inherit;
      gap:7px;white-space:nowrap;border-radius:24px;padding:0 14px;min-height:44px;pointer-events:auto;touch-action:manipulation}
    .walk-controls select{padding:0 6px;cursor:pointer;font-variant-numeric:tabular-nums}
    .walk-controls .speed{border-left:1px solid #193e3930;padding-left:4px}
    .roaming .walk-controls .speed{border:0;padding:0}
    .walk-controls button:hover,.walk-controls select:hover{background:#dae5d9}
    .walk-controls .play{background:#193e39;color:#fffef7;min-width:100px}
    .walk-controls .play:hover{background:#2d5951}
    .roaming .walk-controls .play{display:none}
    .walk-controls :focus-visible{outline:3px solid #c9751c;outline-offset:1px}
    @media(pointer:coarse){
      .walk-controls .touch{display:block}
      .walk-controls .keys{display:none}
    }
    @media(max-width:760px){
      .walk-controls .top{align-items:flex-start;flex-direction:column;max-width:calc(100% - 195px)}
      .walk-controls .tips{padding:5px 9px;line-height:1.25}
    }
    @media(max-width:540px){
      .walk-controls .top{max-width:calc(100% - 136px)}
      .walk-controls .bar{gap:2px;font-size:13px}
      .walk-controls .play{min-width:88px}
      .walk-controls .bar button{padding:0 10px}
    }
    @media(max-width:350px){
      .walk-controls .bar button{padding:0 6px}
      .walk-controls .play{min-width:78px}
    }
    @media(max-width:350px){.walk-controls .tips{font-size:11px}}
    @media(max-height:400px){.walk-controls .tips{display:none}}
    .walk-controls .roam-toggle,.walk-controls .roam-info{background:#fffef7f5;box-shadow:0 2px 10px #102f3026;border:1px solid #193e3926}
    .roam-hint,.walk-controls .roam-info{display:none}
    .roaming .roam-hint:not([hidden]){display:block;position:absolute;bottom:144px;left:50%;transform:translateX(-50%);background:#193e39e8;color:#fffef7;border-radius:12px;padding:7px 12px;font:500 13px/1.4 system-ui;width:max-content;max-width:85vw;text-align:center}
    @media(max-height:380px){.roaming .roam-hint:not([hidden]){display:none}}
    .roaming .walk-controls .roam-info{display:block;position:absolute;bottom:84px;left:50%;transform:translateX(-50%);border-radius:12px;padding:7px 13px;font-size:12px;white-space:pre-line;text-align:center;line-height:1.45;width:max-content;max-width:94vw}
    #journey .speed select[hidden]{display:none}
    .roaming .walkProfile,.roaming .walkStories,.roaming .tips{display:none!important}
    .roaming .walk-controls .roam-toggle{background:#193e39;color:white}
    @media(max-height:520px),(max-width:760px){.walk-controls .tips{display:none}}
    @media(max-height:520px){.walk-controls .top{flex-direction:row}}
    @media(max-width:370px) and (max-height:520px){
      .walk-controls .top{flex-direction:column}
      #journey .walkStories{top:116px}
    }
    @media(max-height:520px){
      #journey:has(.walkStories[open]) .walkProfile{visibility:hidden}
      #journey .walkStories article{max-height:calc(100dvh - 304px)}
    }
    @media(min-width:371px) and (max-height:470px){
      #journey .walkStories article{max-height:calc(100dvh - 250px)}
    }
    .mouse-look .walk-controls .tips{display:none}
    .mouse-look .walk-controls:after{content:"${nb?'Q/E sidelengs · C frigjør':'Q/E sidestep · C release'}";position:absolute;top:16px;left:50%;transform:translateX(-50%);font-size:12px;color:white;background:#163833bb;padding:6px 10px;border-radius:16px}
    .aiming.mouse-look .walk-controls:after{content:"${nb?'Klikk for å kaste · C frigjør':'Click to throw · C release'}"}
    .thumb{display:none}
    @media(pointer:coarse) and (orientation:landscape) and (max-width:660px){
      .aiming .walk-controls .bar{display:none}
    }
    @media(pointer:coarse){
      .thumb{display:grid;place-items:center;position:absolute;bottom:176px;background:#102f3055;border:1px solid #fff8;color:white;width:60px;height:60px;pointer-events:none;font:30px system-ui}
      .move-pad{left:max(14px,env(safe-area-inset-left))}
      .look-pad{right:max(14px,env(safe-area-inset-right))}
      .aiming .look-pad{display:none}
    }
    @media(pointer:coarse) and (orientation:landscape){
      .thumb{bottom:72px}
      .aiming .throw-rock:not([hidden]){bottom:16px}
      .aiming .look-pad{display:grid}
    }
    .troll-health:not([hidden]){position:absolute;top:76px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:9px;padding:7px 11px;color:#fffef7;background:#102f30ec;font:650 13px system-ui;pointer-events:none}
    .troll-health div{width:clamp(92px,16vw,180px);height:9px;background:#071b1d}
    .troll-health i{display:block;height:100%;background:#f4c361;transform-origin:left;transition:transform .16s ease-out}
    @media(max-width:600px){.troll-health:not([hidden]){top:115px}}
    @media(prefers-reduced-motion:reduce){.troll-health i{transition:none}}
    .throw-rock:not([hidden]){position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(86px,env(safe-area-inset-bottom));z-index:18;pointer-events:auto;touch-action:manipulation;background:#f4c361;color:#142d2a;padding:14px;font:700 14px system-ui;border:1px solid #193e39;cursor:pointer}
    .aiming .roam-hint,.aiming .walk-controls .tips{display:none!important}
    @media(max-width:600px){.throw-rock:not([hidden]){bottom:165px}}
    @media(orientation:portrait) and (max-width:600px){
      #journey .weather-actions{top:76px}
      #journey .walk-quality{top:124px}
    }
    @media(orientation:portrait) and (max-width:760px){
      .troll-health:not([hidden]){top:174px}
      .aiming .walkStories{display:none}
    }
    @media(pointer:coarse) and (orientation:portrait){
      .roaming:has(.roam-hint:not([hidden])) .thumb{bottom:202px}
      .roaming .roam-hint:not([hidden]){bottom:142px;max-width:94vw;box-sizing:border-box;font-size:12px}
      .aiming .throw-rock:not([hidden]){bottom:176px}
    }
    .aiming:after,.mouse-look:after{content:"";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:4px;height:4px;border-radius:50%;background:white;box-shadow:0 0 3px #000}
  </style>
  <div class="top">
    <button type="button" class="leave" title="Esc">${icon('M20 12H4M11 5L4 12L11 19')}${nb?'Avslutt tur':'Exit walk'}</button>
    <button type="button" class="roam-toggle" aria-pressed="false">${nb?'Gå fritt':'Free roam'}</button>
    <div class="tips">
      <div class="keys">${nb?'W/S gå · Shift 3× · Q/E snu · R se frem<br>Klikk i terrenget for å styre med musen':'W/S walk · Shift 3× · Q/E turn · R face forward<br>C or click terrain for mouse look'}</div>
      <div class="touch">${nb?'Venstre side · Sveip opp og hold<br>Høyre side · Dra for å se':'Left · Swipe up and hold to walk<br>Right · Drag to look around'}</div>
    </div>
  </div>
  <div aria-hidden="true" class="thumb move-pad">✥</div>
  <div aria-hidden="true" class="thumb look-pad">◎</div>
  <div class="roam-info"></div>
  <div class="bar" role="group" aria-label="${nb?'Turkontroller':'Walk controls'}">
    <button type="button" class="play"></button>
    <div class="speed"><select aria-label="${nb?'Gangfart':'Walking speed'}">
      ${[1,2,5,10,25,50].map(n=>`<option value="${n}">${n}×</option>`).join('')}
    </select></div>
  </div>`
  root.append(ui)
  ui.querySelector('.roam-toggle').onclick=e=>{e.currentTarget.blur();ctx.toggleRoam()}
  const toggle=ui.querySelector('.play')
  const tips=ui.querySelector('.tips')
  const speed=ui.querySelector('select')
  const flySpeed=document.createElement('select')
  flySpeed.setAttribute('aria-label',nb?'Flyfart':'Flight speed')
  for(const n of [.5,1,2,3])flySpeed.add(new Option(n+'×',n))
  flySpeed.value='1'
  flySpeed.hidden=true
  flySpeed.onchange=()=>{state.flyRate=Number(flySpeed.value);flySpeed.blur()}
  speed.after(flySpeed)
  const start=state.d
  let playing,atEnd,flying
  function update(){
    if(!tips.hidden && (state.playing || Math.abs(state.d-start)>1))tips.hidden=true
    const blocked=!state.roam&&((state.facing||state.direction)===1?state.d>=ctx.length:state.d<=0)
    const fly=!!state.fall?.flying
    if(playing===state.playing && atEnd===blocked&&fly===flying)return
    flying=fly
    speed.hidden=fly
    flySpeed.hidden=!fly
    playing=state.playing
    atEnd=blocked
    toggle.innerHTML=playing?pause+'Pause':play+(fly?'Fly':blocked?(nb?'Tilbake':'Return'):(nb?'Gå':'Walk'))
  }
  function turn(){
    state.direction=-(state.facing||state.direction)
    state.facing=state.playCourse=state.direction
    ctx.resetView()
    update()
  }
  toggle.onclick=()=>{
    if(!state.playing && atEnd)turn()
    if(!state.playing)state.playCourse=state.facing||state.direction
    state.playing=!state.playing
    update()
  }
  ui.querySelector('.leave').onclick=ctx.exit
  speed.onchange=()=>{state.speed=normalSpeed*Number(speed.value);speed.blur()}
  update()
  return {update,dispose(){ui.remove()}}
}
