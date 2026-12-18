import './vendor/suncalc.js'
import * as T from './vendor/three.module.min.js'

const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
function oslo(date,time){
  // Test summer time first for the repeated hour when clocks go back.
  for(const hours of [2,1]){
    const instant=new Date(date+'T'+time+'+0'+hours+':00')
    if(Number.isFinite(+instant)&&clock.format(instant)===date+' '+time)return instant
  }
}

// Sweep parallel rays from the sunward edge. Each ray carries the height
// of the highest obstruction after accounting for the solar elevation.
// All calculations use the original terrain, independent of display scale.
export function illuminate(mesh,altitude,azimuth){
  const g=mesh.geometry
  const {width,widthSegments,heightSegments}=g.parameters
  const w=widthSegments+1,h=heightSegments+1,step=width/widthSegments
  const pos=g.attributes.position.array
  if(!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(w*h*3),3))
  const rgb=g.attributes.color.array
  const east=Math.sin(azimuth),south=-Math.cos(azimuth)
  const sx=east*Math.cos(altitude),sz=south*Math.cos(altitude),sy=Math.sin(altitude)
  const alongX=Math.abs(east)>Math.abs(south)
  const major=alongX?w:h,minor=alongX?h:w
  const forward=(alongX?east:south)<0
  const ratio=-(alongX?south:east)/Math.max(Math.abs(east),Math.abs(south))
  const drop=step*Math.hypot(1,ratio)*Math.tan(Math.max(0,altitude))
  const rays=new Float32Array(2*major+minor).fill(-Infinity)
  const day=Math.min(1,Math.max(0,(sy+.13)/.26))
  const warmth=Math.max(0,1-Math.abs(sy)*3.6)
  const glow=warmth*day
  const amber=glow*(east>0?.78:1)
  for(let i=0;i<major;i++){
    const a=forward?i:major-1-i
    const shift=major-Math.round(i*ratio)
    for(let j=0;j<minor;j++){
      const x=alongX?a:j,y=alongX?j:a,k=3*(y*w+x)
      const z=pos[k+1]
      const horizon=rays[j+shift]-drop
      rays[j+shift]=Math.max(z,horizon)
      const dx=(pos[k+1+(x<w-1?3:0)]-pos[k+1-(x?3:0)])/(2*step)
      const dz=(pos[k+1+(y<h-1?3*w:0)]-pos[k+1-(y?3*w:0)])/(2*step)
      const incident=(sy-sx*dx-sz*dz)/Math.sqrt(1+dx*dx+dz*dz)
      const beam=sy>0&&z>=horizon?Math.max(0,incident)*Math.min(1,sy*26):0
      rgb[k]=.045+.33*day+.23*amber+beam*(1.17+1.25*warmth)
      rgb[k+1]=.073+.35*day-.06*glow+beam*(1.13-.46*warmth)
      rgb[k+2]=.17+.35*day+.026*glow+beam*(1.02-.87*warmth)
    }
  }
  g.attributes.color.needsUpdate=true
}

export function sunlight(active,draw){
  const $=s=>document.querySelector(s)
  const toggle=$('#sun'),date=$('#day'),time=$('#hour'),status=$('#sunStatus')
  date.value=clock.format(new Date()).slice(0,10)
  const fields=$('#sunFields'),play=$('#playDay'),slider=$('#hours')
  let enabled=false,timer,frame,instant,events,eventKey
  const nb=()=>document.documentElement.lang==='nb'
  const local=d=>clock.format(d).slice(-5)
  function showPlay(){
    play.textContent=timer?'Ⅱ Pause':nb()?'▶ Spill':'▶ Play'
    play.setAttribute('aria-pressed',String(!!timer))
  }
  function pause(){
    clearInterval(timer)
    timer=null
    showPlay()
  }
  function setTime(value){
    instant=value
    time.value=local(value)
    slider.value=time.valueAsNumber/60000
    update()
  }
  function update(){
    const mesh=active()
    const [lat,lon]=mesh.userData.coords||[58.96,6.42]
    const key=[date.value,lat,lon].join('/')
    if(eventKey!==key){
      eventKey=key
      const noon=oslo(date.value,'12:00')
      events=noon&&SunCalc.getTimes(noon,lat,lon)
    }
    toggle.title=nb()?'Tid og sollys':'Time and sunlight'
    toggle.setAttribute('aria-label',toggle.title)
    $('#offSun').textContent=nb()?'Av':'Off'
    for(const [id,label,value] of [['rise',nb()?'Soloppgang':'Sunrise',events?.sunrise],['set',nb()?'Solnedgang':'Sunset',events?.sunset]]){
      const valid=Number.isFinite(+value)
      $('#'+id).disabled=!valid
      $('#'+id).textContent=label+(valid?' '+local(value):'')
    }
    showPlay()
    play.disabled=!instant
    const lit=enabled&&!!instant
    if(mesh.material.vertexColors!==lit){
      mesh.material.vertexColors=lit
      mesh.material.needsUpdate=true
    }
    if(lit){
      const sun=SunCalc.getPosition(instant,lat,lon)
      const deg=Math.PI/180
      const convergence=(lon-9)*Math.sin(lat*deg)*deg
      illuminate(mesh,sun.altitude,sun.azimuth+Math.PI-convergence)
      const elevation=sun.altitude/deg
      const daylight=T.MathUtils.smoothstep(elevation,-10,12)
      const gold=1-T.MathUtils.smoothstep(Math.abs(elevation),0,12)
      const sky=new T.Color(0x182540).lerp(new T.Color(0xe5e9df),daylight)
      const horizon=sky.clone().lerp(new T.Color(sun.azimuth<0?0xffcb98:0xff9264),gold)
      sky.lerp(new T.Color(0x916884),gold*.42)
      document.body.style.background='linear-gradient(#'+sky.getHexString()+', #'+horizon.getHexString()+' 68%, #'+sky.getHexString()+') fixed'
      status.textContent=elevation< -6?(nb()?'Natt':'Night'):elevation<0?(nb()?'Skumring':'Twilight'):
        (nb()?'Solhøyde ':'Sun altitude ')+elevation.toFixed(1)+'°'
    }else{
      document.body.style.background=''
      status.textContent=nb()?'Velg gyldig lokal tid':'Choose a valid local time'
    }
    draw()
  }
  function open(show){
    fields.hidden=!show
    toggle.setAttribute('aria-expanded',String(show))
    if(show)$('footer details').open=false
  }
  function switchLight(on){
    enabled=on
    if(!on)pause()
    toggle.setAttribute('aria-pressed',String(on))
    open(on)
    update()
  }
  toggle.onclick=()=>enabled ? open(fields.hidden) : switchLight(true)
  $('#offSun').onclick=()=>switchLight(false)
  $('footer details').addEventListener('toggle',e=>{if(e.target.open)open(false)})
  document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)})
  function manual(){
    pause()
    instant=oslo(date.value,time.value)
    if(time.value)slider.value=time.valueAsNumber/60000
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(update)
  }
  date.oninput=time.oninput=manual
  slider.oninput=()=>{
    time.valueAsNumber=Number(slider.value)*60000
    manual()
  }
  for(const [id,key] of [['rise','sunrise'],['set','sunset']]){
    $('#'+id).onclick=()=>{
      pause()
      setTime(new Date(Math.round(+events[key]/60000)*60000))
    }
  }
  play.onclick=()=>{
    if(timer)return pause()
    // Advance on the UTC timeline across Norway's skipped or repeated hour.
    let previous=performance.now(),carry=0
    timer=setInterval(()=>{
      const now=performance.now()
      carry+=Math.min(500,now-previous)/50
      previous=now
      if(document.hidden){carry=0;return}
      const minutes=Math.floor(carry)
      carry-=minutes
      let next=new Date(+instant+minutes*60000)
      if(clock.format(next).slice(0,10)!==date.value)next=oslo(date.value,'00:00')
      setTime(next)
    },125)
    showPlay()
  }
  instant=oslo(date.value,time.value)
  $('#lang').addEventListener('click',update)
  return update
}
