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
  const warmth=Math.max(0,1-sy*3)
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
      const beam=sy>0&&z>=horizon?Math.max(0,incident)*Math.min(1,sy*14):0
      rgb[k]=.055+.32*day+beam*(1.17+.28*warmth)
      rgb[k+1]=.08+.35*day+beam*(1.13-.24*warmth)
      rgb[k+2]=.16+.36*day+beam*(1.02-.56*warmth)
    }
  }
  g.attributes.color.needsUpdate=true
}

export function sunlight(active,draw){
  const $=s=>document.querySelector(s)
  const toggle=$('#sun'),date=$('#day'),time=$('#hour'),status=$('#sunStatus')
  date.value=clock.format(new Date()).slice(0,10)
  let frame
  function update(){
    const mesh=active()
    const nb=document.documentElement.lang==='nb'
    const instant=oslo(date.value,time.value)
    const enabled=toggle.checked&&!!instant
    if(mesh.material.vertexColors!==enabled){
      mesh.material.vertexColors=enabled
      mesh.material.needsUpdate=true
    }
    if(enabled){
      const [lat,lon]=mesh.userData.coords||[58.96,6.42]
      const sun=SunCalc.getPosition(instant,lat,lon)
      const deg=Math.PI/180
      const convergence=(lon-9)*Math.sin(lat*deg)*deg
      illuminate(mesh,sun.altitude,sun.azimuth+Math.PI-convergence)
      status.textContent=sun.altitude<=0?(nb?'Solen er under horisonten':'Sun below horizon'):
        (nb?'Solhøyde ':'Sun altitude ')+(sun.altitude/deg).toFixed(1)+'°'
    }else status.textContent=nb?'Velg gyldig lokal tid':'Choose a valid local time'
    draw()
  }
  function schedule(){
    $('#sunFields').hidden=!toggle.checked
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(update)
  }
  toggle.onchange=date.oninput=time.oninput=schedule
  $('#hours').oninput=e=>{
    const minutes=Number(e.target.value)
    time.value=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
    schedule()
  }
  time.oninput=()=>{
    if(time.value)$('#hours').value=time.valueAsNumber/60000
    schedule()
  }
  $('#lang').addEventListener('click',schedule)
  return update
}
