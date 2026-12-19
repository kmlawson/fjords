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
    .walk-controls button:hover,.walk-controls select:hover{background:#dae5d9}
    .walk-controls .play{background:#193e39;color:#fffef7;min-width:100px}
    .walk-controls .play:hover{background:#2d5951}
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
  </style>
  <div class="top">
    <button type="button" class="leave" title="Esc">${icon('M20 12H4M11 5L4 12L11 19')}${nb?'Avslutt tur':'Exit walk'}</button>
    <div class="tips">
      <div class="keys">${nb?'W/S for å gå · Dra for å se deg rundt<br>Mellomrom for pause · R for å se frem':'W/S to walk · Drag to look around<br>Space to pause · R to face forward'}</div>
      <div class="touch">${nb?'Venstre side · Sveip opp og hold<br>Høyre side · Dra for å se':'Left · Swipe up and hold to walk<br>Right · Drag to look around'}</div>
    </div>
  </div>
  <div class="bar" role="group" aria-label="${nb?'Turkontroller':'Walk controls'}">
    <button type="button" class="play"></button>
    <button type="button" class="turn">${icon('M19 20V11a6 6 0 0 0-12 0v5m-5-5 5 5 5-5')}${nb?'Snu':'Turn around'}</button>
    <div class="speed"><select aria-label="${nb?'Gangfart':'Walking speed'}">
      ${[1,2,5,10,25,50].map(n=>`<option value="${n}">${n}×</option>`).join('')}
    </select></div>
  </div>`
  root.append(ui)
  const toggle=ui.querySelector('.play')
  const tips=ui.querySelector('.tips')
  const speed=ui.querySelector('select')
  const start=state.d
  let playing,atEnd
  function update(){
    if(!tips.hidden && (state.playing || Math.abs(state.d-start)>1))tips.hidden=true
    const blocked=state.direction===1?state.d>=ctx.length:state.d<=0
    if(playing===state.playing && atEnd===blocked)return
    playing=state.playing
    atEnd=blocked
    toggle.innerHTML=playing?pause+'Pause':play+(blocked?(nb?'Tilbake':'Return'):(nb?'Gå':'Walk'))
  }
  function turn(){
    state.direction*=-1
    ctx.resetView()
    update()
  }
  toggle.onclick=()=>{
    if(!state.playing && atEnd)turn()
    state.playing=!state.playing
    update()
  }
  ui.querySelector('.turn').onclick=turn
  ui.querySelector('.leave').onclick=ctx.exit
  speed.onchange=()=>{state.speed=normalSpeed*Number(speed.value)}
  update()
  return {update,dispose(){ui.remove()}}
}
