import {walking} from './fatigue.js?v=83'
export function mount({root,camera,nb,state,faceNorth}){
  const compass=document.createElement('button')
  compass.type='button'
  compass.title=nb?'Vend mot nord':'Face north'
  compass.onclick=()=>{faceNorth();compass.blur()}
  compass.className='walk-compass'
  compass.innerHTML=`
    <style>
      .walk-compass{pointer-events:auto;cursor:pointer;border:0;position:absolute;left:14px;top:72px;display:flex;align-items:center;gap:6px;
        padding:4px 10px 4px 5px;background:#fffef7f5;color:#193e39;border-radius:20px;
        box-shadow:0 3px 15px #102f3026;font:650 12px system-ui;font-variant-numeric:tabular-nums}
      .airborne .walk-compass{display:none}
      @media(max-width:760px) and (min-height:521px){
        .walk-compass{top:116px}
        #journey .walkStories{top:156px}
      }
      @media(max-height:470px){.walk-compass{left:155px;top:68px}}
      @media(max-width:370px) and (max-height:520px){.walk-compass{left:140px;top:68px}}
    </style>
    <svg width="24" height="24" viewBox="-12 -12 24 24" aria-hidden="true">
      <circle r="11.5" fill="none" stroke="#193e3955"/>
      <g><path d="M0 -11L4 0H-4Z" fill="#c64324"/><path d="M0 11L4 0H-4Z" fill="#193e39"/></g>
    </svg><span></span>`
  root.append(compass)
  const needle=compass.querySelector('g'),label=compass.querySelector('span')
  const points=nb?['N','NØ','Ø','SØ','S','SV','V','NV']:['N','NE','E','SE','S','SW','W','NW']
  const pace=document.createElement('span')
  pace.style.cssText='border-left:1px solid #193e3940;padding-left:6px;white-space:nowrap;font-size:11px'
  compass.append(pace)
  let previous,lastText
  function update(){
    const text=!walking(state)||state.fatigue<.12?'':(state.resting?
      (nb?'Hviler':'Resting'):(nb?'Fart':'Pace'))+' '+Math.round(100*state.paceFactor)+'%'
    if(text!==lastText){
      pace.hidden=!text
      pace.textContent=lastText=text
      pace.style.color=state.resting?'#16654b':state.fatigue>.6?'#a1371b':'#193e39'
      pace.title=nb?'Stopp for å hente deg inn':'Stop walking to recover your pace'
    }
    // YXZ camera yaw is negative clockwise from map north (-Z).
    const heading=(Math.round(-camera.rotation.y*180/Math.PI)%360+360)%360
    if(heading===previous)return
    previous=heading
    needle.setAttribute('transform',`rotate(${-heading})`)
    label.textContent=points[Math.round(heading/45)%8]+' '+String(heading).padStart(3,'0')+'°'
    compass.ariaLabel=compass.title+' · '+label.textContent
  }
  update()
  return {update,dispose(){compass.remove()}}
}
