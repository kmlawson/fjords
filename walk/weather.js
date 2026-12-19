import {defaults} from './defaults.js?v=45'
import {stars} from './stars.js?v=23'
import {precipitation} from './precipitation.js?v=86'
import * as T from '../vendor/three.module.min.js'
import {oslo} from '../sunlight.js?v=3'
import {climate} from './climate.js?v=11'

const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo'})
const names=[['Clear','Klart'],['Partly cloudy','Lettskyet'],['Overcast','Overskyet'],['Medium rain','Moderat regn'],['Snow','Snø'],['Dense fog','Tett tåke'],['Light rain','Lett regn'],['Heavy rain','Kraftig regn'],['Whiteout','Null sikt']]
export function mount(ctx){
  const {root,scene,site,group,nb,state,camera,patch}=ctx
  const t=(en,no)=>nb?no:en
  const ui=document.createElement('div')
  const title=t('Time & weather','Tid og vær')
  ui.innerHTML=`<style>
    .walk-volume{display:none}
    @media (hover:hover) and (pointer:fine){
      .walk-volume:not([hidden]){position:absolute;bottom:14px;left:14px;display:flex;gap:8px;align-items:center;
        padding:8px 12px;color:#193e39;background:#fffef7f5;box-shadow:0 4px 16px #102f3033;
        pointer-events:auto;font:600 12px system-ui;font-variant-numeric:tabular-nums}
      .walk-volume input{width:96px;height:26px;margin:0;accent-color:#193e39;cursor:pointer}
      .walk-volume output{width:4ch;text-align:right}
    }
    @media(max-width:850px){.walk-volume:not([hidden]){bottom:146px}}
    .weather-actions,.weather-sheet{pointer-events:auto;position:absolute;right:14px;top:104px;color:#193e39;font:600 13px system-ui;box-shadow:0 4px 16px #102f3033;background:#fffef7f7;border-radius:18px}
    .weather-actions{display:flex;gap:6px;background:transparent;box-shadow:none}
    .weather-button{color:inherit;background:#fffef7f7;font:inherit;box-shadow:0 4px 16px #102f3033;display:flex;align-items:center;gap:6px;min-height:40px;padding:0 12px}
    .weather-sheet{padding:12px;width:min(292px,92vw);max-height:calc(100dvh - 122px);overflow:auto;overscroll-behavior:contain;z-index:20}
    .weather-sheet label,.weather-sheet small{display:block;margin-top:6px}
    .weather-sheet input,.weather-sheet select{display:block;background:white;color:inherit;font:inherit;width:100%;box-sizing:border-box;padding:6px;border:1px solid #193e3933;border-radius:8px;margin-top:4px}
    .weather-sheet button{padding:6px 10px;min-height:34px}
    .weather-sheet .close{float:right}
    .weather-sheet .shuffle{background:#193e39;color:white;margin-top:7px}
    .weather-sheet small,.weather-sheet summary{font:12px/1.35 system-ui;text-transform:none;letter-spacing:normal}
    .weather-sheet summary{display:list-item;min-height:0;border:none;background:none;padding:7px 0 0;font-weight:600}
    .weather-sheet .dates{display:grid;grid-template-columns:1.22fr 1fr;gap:6px;clear:both}
    .weather-sheet .dates>*{min-width:0}
    .weather-sheet .dates input{min-width:0;padding:5px 2px}
    .weather-sheet input[type=range]{padding:0;margin:7px 0 0}
    .weather-sheet .report{display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-variant-numeric:tabular-nums}
    .weather-sheet .close{min-height:26px;border-radius:8px}
    .weather-sheet .shuffle{border-radius:8px;margin-right:8px}
    .weather-sheet .condition{font-weight:500}
    @media(pointer:coarse){
      .weather-sheet button,.weather-sheet select,.weather-sheet .dates input{min-height:40px}
      .weather-sheet .close{min-height:40px;min-width:40px;font-size:18px}
      .weather-sheet input[type=range]{height:32px;margin:0}
      .weather-sheet summary{min-height:40px;padding-top:12px}
    }
    @media(max-width:300px){.weather-sheet .dates{grid-template-columns:1fr}}
    @media(max-width:600px),(max-height:460px){.weather-actions{top:68px}.weather-button span{display:none}.weather-sheet{top:8px;max-height:calc(100dvh - 16px)}}
  </style>
  <div class="weather-actions"><button class="weather-button" aria-label="${title}" title="${title}" aria-expanded="false"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><circle cx="12" cy="12" r="10"/><path d="M12 5v7l5 3"/></svg><span>${title}</span></button></div>
  <section class="weather-sheet" hidden>
    <button class="close" aria-label="${t('Close','Lukk')}">×</button><b>${title}</b>
    <div class="dates"><label>${t('Date','Dato')}<input type="date"></label>
    <label>${t('Time in Norway','Norsk tid')}<input type="time" value="12:00"></label></div>
    <input type="range" min="0" max="1439" value="720" aria-label="${t('Time','Tid')}">
    <label>${t('Weather','Vær')}<select><option value="-1">${t('Seasonal mix','Årstidsbasert')}</option>${[0,1,2,6,3,7,4,5,8].map(i=>'<option value="'+i+'">'+t(...names[i])+'</option>').join('')}</select></label>
    <button class="shuffle">${t('Randomize','Trekk på nytt')}</button>
    <span class="condition"></span>
    <details><summary>${t('Monthly mix and data','Månedsfordeling og data')}</summary>
    <small class="report"></small>
    <small>${t('Simulated from 2015–24 daytime hours. Fog estimated from low cloud and humidity.','Simulert ut fra dagtimer i 2015–24. Tåke anslått fra lave skyer og luftfuktighet.')} <a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noopener">ERA5 · Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small></details>
  </section>`
  const sound=document.createElement('button'),audio=document.querySelector('#audio')
  const volume=document.createElement('label')
  volume.className='walk-volume'
  volume.innerHTML=`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M15 8q4 4 0 8M18 5q7 7 0 14" fill="none" stroke="currentColor" stroke-width="2"/></svg>
    <input type="range" min="0" max="100" aria-label="${t('Volume','Volum')}"><output></output>`
  const slider=volume.querySelector('input')
  slider.value=ctx.volume()
  const readout=volume.querySelector('output')
  readout.value=slider.value+'%'
  slider.oninput=()=>{
    readout.value=slider.value+'%'
    ctx.volume(slider.valueAsNumber)
  }
  slider.onpointerup=()=>slider.blur()
  root.append(volume)
  sound.type='button'
  sound.className='walkSound'
  function showSound(){
    volume.hidden=!audio.checked
    sound.textContent=t('Nature sounds','Naturlyder')+' (N)'+' · '+(audio.checked?t('On','På'):t('Off','Av'))
    sound.setAttribute('aria-pressed',String(audio.checked))
  }
  const notice=document.createElement('output')
  notice.style.cssText='position:absolute;top:28%;left:50%;transform:translateX(-50%);background:#193e39ed;color:white;font:600 14px system-ui;padding:10px 16px;white-space:nowrap'
  notice.hidden=true
  ui.append(notice)
  let hideNotice
  sound.onclick=()=>{
    audio.click()
    if(panel.hidden){
      notice.textContent=sound.textContent
      notice.hidden=false
      clearTimeout(hideNotice)
      hideNotice=setTimeout(()=>notice.hidden=true,1500)
    }
  }
  showSound()
  ui.querySelector('.weather-sheet details').before(sound)
  root.append(ui)
  const $=q=>ui.querySelector(q)
  const button=$('.weather-button'),panel=$('section'),date=$('[type=date]'),time=$('[type=time]'),range=$('[type=range]'),mode=$('select')
  date.value=local.format(new Date())
  const events=new AbortController()
  function toggle(open){
    panel.hidden=!open
    button.setAttribute('aria-expanded',String(open))
    if(open){panel.scrollTop=0;ctx.clearInput();state.playing=false}
    else document.activeElement?.blur()
  }
  const language=document.createElement('button')
  language.type='button'
  language.className='walk-language'
  language.title=language.ariaLabel=nb?'Switch to English':'Bytt til norsk'
  language.textContent=nb?'EN':'NO'
  language.style.cssText='pointer-events:auto;cursor:pointer;background:#193e39;color:white;font:inherit;border:0;padding:6px 8px;min-width:40px'
  language.onclick=ctx.changeLanguage
  button.before(language)
  button.onclick=()=>toggle(panel.hidden)
  $('.close').onclick=()=>toggle(false)
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!ui.contains(e.target))toggle(false)},{capture:true,signal:events.signal})
  const sky=group.children.find(o=>o.material?.uniforms?.noiseMap).material
  const sun=scene.children.find(o=>o.isDirectionalLight)
  const hemi=scene.children.find(o=>o.isHemisphereLight)
  const originalGround=hemi.groundColor.clone()
  const original=[sun,hemi].map(o=>[o,o.color.clone(),o.position.clone(),o.intensity])
  const fog=scene.fog
  // The map surface is unlit. Match its beam to a shadowless spot on the 3D props.
  const lamp=new T.SpotLight(0xffefce,0, .036,.52,.77,0)
  const axis=new T.Vector3()
  const uniforms={walkLamp:{value:0},driftSize:{value:0},walkWet:{value:0},walkSun:{value:new T.Vector3()},walkTint:{value:new T.Color()},walkCloud:{value:0},walkMist:{value:0}}
  const driftMist=fjordMist(ctx,sky.uniforms.noiseMap,{value:fog.color},uniforms.walkMist)
  const starlight=stars(group,group.children.find(o=>o.material===sky),patch.userData.coords,state)
  const distant=ctx.backdrop,regional=distant.onBeforeCompile
  distant.customProgramCacheKey=()=> 'walk-distant-light'
  distant.onBeforeCompile=function(shader,renderer){
    regional.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader='uniform vec3 walkTint;uniform float walkCloud;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=walkTint*(1.-.18*walkCloud);')
  }
  Object.assign(sky.uniforms,uniforms)
  sky.fragmentShader='uniform vec3 walkSun,walkTint;uniform float walkCloud,walkMist;\n'+sky.fragmentShader
    .replace('normalize(vec3(4.,7.,3.))','walkSun')
    .replace('gl_FragColor=vec4(sky,1.);',`
      vec3 clearSky=mix(vec3(.46,.69,.95),vec3(.048,.217,.48),smoothstep(0.,.84,h));
      sky=mix(clearSky,sky,walkCloud);
      sky=mix(haze,sky*walkTint,smoothstep(0.,.23,h));
      // Chord distance remains stable for the small angular radius of the sun.
      float radius=length(d-walkSun);
      float edge=clamp(fwidth(radius)*.58,.00018,.003);
      float disc=1.-smoothstep(.0076-edge,.0076+edge,radius);
      float dusk=(1.-smoothstep(.025,.27,abs(walkSun.y)))*smoothstep(-.17,-.025,walkSun.y);
      float facing=pow(light,4.);
      float clear=1.-smoothstep(.58,.99,walkCloud);
      float clouds=smoothstep(.31,.7,bank+.17*(veil-.5))*walkCloud;
      vec3 horizon=mix(vec3(.58,.092,.13),vec3(1.6,.34,.038),facing);
      vec3 sunset=mix(horizon,vec3(.23,.083,.255),smoothstep(.01,.29,h));
      sunset=mix(sunset,vec3(.022,.045,.16),smoothstep(.22,.68,h));
      float rim=smoothstep(.27,.47,bank)*(1.-smoothstep(.47,.62,bank));
      sunset=mix(sunset,vec3(.068,.035,.105),clouds);
      sunset+=vec3(1.,.24,.052)*facing*(rim*.86*walkCloud+.28*veil)*exp(-h*4.);
      sky=mix(sky,sunset,dusk*clear*smoothstep(-.1,.008,d.y));
      vec3 solar=mix(vec3(1.,.92,.74),vec3(1.,.46,.09),dusk);
      float transmission=clear*(1.-smoothstep(.12,.51,clouds))*smoothstep(-.009,.001,walkSun.y);
      sky+=solar*transmission*(.39*exp(-radius*7.)+.88*exp(-radius*40.));
      sky=mix(sky,vec3(3.,2.45,1.36),disc*transmission);
      sky=mix(sky,haze,walkMist);
      float night=1.-smoothstep(-.21,-.045,walkSun.y);
      vec3 midnight=mix(vec3(.006,.012,.029),vec3(.0008,.0016,.006),smoothstep(0.,.68,h));
      sky=mix(sky,midnight+vec3(.002,.003,.004)*clouds,night*(1.-walkMist));
      gl_FragColor=vec4(sky,1.);`)
  const mat=patch.material,compile=mat.onBeforeCompile,key=mat.customProgramCacheKey
  const base=key.call(mat)
  mat.customProgramCacheKey=()=>base+'-weather'
  mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader='uniform vec3 walkTint,walkSun;uniform float walkCloud,walkWet,driftSize,walkLamp;\n'+shader.fragmentShader
      .replace('normalize(vec3(4.,7.,3.))','walkSun')
      .replace('result*=1.+nearRock',`
       if(walkWet>.5){
         vec3 viewDir=normalize(cameraPosition-p);
         float grazing=pow(1.-clamp(dot(n,viewDir),0.,1.),4.);
         float wet=smoothstep(-.44,.32,mottling+.4*canopy+.4*up);
         result=result*(.9-walkWet*(.12+.29*wet))+vec3(.16,.19,.22)*wet*grazing;
       }
       // Sheltered hollows behind Kjeragbolten, in regional ground metres.
       if(driftSize>0.){
         vec2 q=pos-vec2(32880.,9711.);
         if(q.y>0. && q.y<54. && abs(q.x)<23.){
           float rim=.14*sin(q.y*1.8+q.x)+.12*cos(q.x*3.2-q.y)+.05*sin(q.x*8.+q.y*5.);
           float channel=q.x+1.7*sin(q.y*.28);
           float bank=length(vec2((channel-1.2)/1.42,(q.y-5.9)/3.7));
           bank=min(bank,length(vec2((channel+3.6)/1.8,(q.y-16.)/4.1)));
           bank=min(bank,length(vec2((channel+4.)/3.7,(q.y-29.)/9.5)));
           bank=min(bank,length(vec2((q.x+2.-.53*(q.y-40.))/3.4,(q.y-41.)/7.6)));
           bank=min(bank,length((q-vec2(9.,45.))/vec2(2.7,3.6)));
           float drift=(1.-smoothstep(driftSize-.12,driftSize+.06,bank+rim+.35*mottling))*smoothstep(.45,.82,up);
           vec3 snow=mix(vec3(.48,.59,.67),vec3(.74,.81,.87),smoothstep(.27,.93,up))*(.95+.055*rim+.035*mottling);
           result=mix(result,snow,drift);
         }
       }
       result*=1.+nearRock`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 illumination=walkTint*(1.-.18*walkCloud);
        if(walkLamp>.5){
          vec3 ray=mat3(viewMatrix)*(terrainPoint-cameraPosition);
          float metres=length(ray)*1000.;
          float aim=dot(ray,vec3(0.,-.1,-.995))/max(length(ray),.00001);
          float cone=.42*smoothstep(.868,.988,aim)+.58*smoothstep(.96,.998,aim);
          illumination+=vec3(1.,.89,.70)*cone*1.25/(1.+.004*metres*metres)*(1.-smoothstep(21.,36.,metres));
        }
        diffuseColor.rgb*=illumination;`)
  }
  mat.needsUpdate=true
  const rain=precipitation(ctx)
  let kind=0,roll=Math.random(),nextChange=0
  // Independent draws preserve the monthly frequencies. Drawing the same
  // condition again gives settled weather a chance to last longer.
  function schedule(){
    nextChange=clock+60000*(15+Math.floor(21*Math.random()))
  }
  // Lysefjord 365 round trips. Use the midpoint of Kjerag's 5–6 hour range.
  const hours=site==='kjerag'?5.5:4
  const roamPace=(site==='kjerag'?11000:8000)/(hours*3600)
  const osloClock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo',hour:'2-digit',minute:'2-digit'})
  let clock=0,shownMinute,eventsForDay,dayKey
  function daylight(instant){
    if(dayKey!==date.value){
      dayKey=date.value
      const noon=oslo(dayKey,'12:00')
      eventsForDay=[0,86400000].flatMap(offset=>{
        const {sunrise,sunset}=SunCalc.getTimes(new Date(+noon+offset),...patch.userData.coords)
        return [[sunrise,t('Time to sunrise','Tid til soloppgang')],[sunset,t('Time to sunset','Tid til solnedgang')]]
      })
    }
    const sunrise=+eventsForDay[0][0],sunset=+eventsForDay[1][0]
    const phase=(+instant-sunrise)/(sunset-sunrise)
    // Keep the early and late parts of the day at 70/30. Solar midday
    // falls halfway between today's local sunrise and sunset.
    state.afterSunset=phase<0||phase>=1
    state.outboundShare=.7-.4*T.MathUtils.smoothstep(phase,.25,.75)
    const [next,title]=eventsForDay.find(([when])=>when>instant)
    const minutes=Math.ceil((next-instant)/60000)
    state.daylight=time.value+' · '+title+' '+Math.floor(minutes/60)+(nb?' t ':'h ')+String(minutes%60).padStart(2,'0')+' min'
  }
  ctx.clockSeconds=()=>clock/1000
  ctx.secondsPerMetre=()=>state.roam?1/roamPace:hours*1800/ctx.length
  ctx.advanceClock=seconds=>{
    // Normalize trail progress to the published duration despite GPX length differences.
    clock+=seconds*1000
    if(Math.floor(clock/60000)===shownMinute)return
    const instant=new Date(clock)
    date.value=local.format(instant)
    time.value=osloClock.format(instant)
    range.value=time.valueAsNumber/60000
    apply(instant)
  }
  // Keep the selected preset for sharing. Retarget from the visible mix,
  // using real seconds even when walking at 50x or standing still.
  let current,from,target,elapsed,duration,skyTime
  function profile(k){
    return {
      gold:k>1?.06:1,stars:Number(k===0),
      cloud:[.04,.56,1,1,1,1,.85,1,1][k],mist:[0,.12,.52,.72,.84,.99,.42,.9,1][k],
      sight:[78,74,69,51,38,24,62,33,12][k],
      logFog:Math.log([.039,.13,.56,1.7,3.6,31,.74,4.8,115][k]),
      wet:k===6?.52:k===7?1.35:k===3?1:0,
      drops:[0,0,0,4200,-4200,0,1250,9200,0][k],
      spray:[0,0,0,230,0,0,65,510,0][k],
      wind:[.11,.22,.32,.49,.35,.16,.31,.68,.66][k],
      rainSound:k===7?.85:k===3?.55:k===6?.24:0,
      mud:k===7?1:k===3?.72:k===6?.36:0
    }
  }
  function paint(instant){
    const {azimuth,altitude}=SunCalc.getPosition(instant,...patch.userData.coords)
    const y=Math.sin(altitude),day=T.MathUtils.smoothstep(y,-.15,.12)
    const gold=current.gold*(1-T.MathUtils.smoothstep(Math.abs(y),.01,.22))*day
    const {cloud,mist}=current
    uniforms.walkCloud.value=cloud
    uniforms.walkMist.value=mist
    uniforms.walkSun.value.set(-Math.sin(azimuth)*Math.cos(altitude),y,Math.cos(azimuth)*Math.cos(altitude))
    // Fade through civil and nautical twilight using actual solar elevation.
    state.darkness=1-T.MathUtils.smoothstep(y,-.21,-.045)
    state.night=y<-.105
    state.sight=current.sight
    starlight(state.darkness*current.stars,instant)
    const tint=uniforms.walkTint.value.setRGB(.009+1.026*day+.43*gold,.017998+1.*day-.25*gold,.042+.962*day-.42*gold)
    sun.position.copy(uniforms.walkSun.value).multiplyScalar(9)
    sun.color.copy(tint)
    sun.intensity=2.5*day*(1-.84*cloud)
    hemi.color.copy(tint)
    hemi.intensity=1.52+.55*cloud
    hemi.groundColor.copy(originalGround).multiply(tint)
    fog.density=Math.exp(current.logFog)
    fog.color.setRGB(.52+.15*mist,.66+.04*mist,.82-.1*mist).multiply(tint)
    sky.uniforms.haze.value.copy(fog.color)
    state.clearSky=current.stars>.5&&y>0
    state.raining=current.drops>0
    uniforms.walkWet.value=current.wet
    state.weatherMix=current
  }
  function apply(tick){
    if(!date.value||!time.value)return
    const instant=tick instanceof Date?tick:oslo(date.value,time.value)
    if(!instant){$('.report').textContent=t('Choose a valid local time.','Velg en gyldig lokal tid.');return}
    if(!(tick instanceof Date)&&(!clock||date.value!==local.format(clock)||time.value!==osloClock.format(clock)))clock=+instant
    shownMinute=Math.floor(clock/60000)
    daylight(new Date(clock))
    state.seconds=Math.floor(clock/1000)
    const month=Number(date.value.slice(5,7))-1
    uniforms.driftSize.value=site==='kjerag'?[1,1.1,1.12,.96,.72,0,0,0,0,.56,.74,.91][month]:0
    const counts=climate[site][month],total=counts.reduce((a,b)=>a+b)
    state.seasonal=mode.value==='-1'
    if(!state.seasonal)nextChange=0
    else if(!nextChange||clock>=nextChange||clock<nextChange-36*60000){
      if(nextChange)roll=Math.random()
      schedule()
    }
    let pick=roll*total
    kind=state.seasonal?counts.findIndex(n=>(pick-=n)<0):+mode.value
    skyTime=instant
    if(!target||kind!==state.weather){
      target=profile(kind)
      from=current?{...current}:target
      duration=!current?0:state.seasonal&&tick instanceof Date?12:3.5
      elapsed=0
      current??={...target}
    }
    state.weather=kind
    paint(skyTime)
    $('.condition').textContent=state.seasonal?t(...names[kind])+t(' · Changes over time',' · Skifter over tid'):''
    if($('.report').dataset.month!==date.value.slice(5,7)){
      $('.report').dataset.month=date.value.slice(5,7)
      $('.report').innerHTML=[0,1,2,6,3,7,4,5].map(i=>'<span>'+t(...names[i])+'</span><span>'+(100*counts[i]/total).toFixed(1)+'%</span>').join('')
    }
    button.title=title+' · '+time.value+' · '+t(...names[kind])
  }
  date.onchange=()=>{nextChange=0;roll=Math.random();apply()}
  mode.onchange=apply
  $('.shuffle').onclick=()=>{mode.value='-1';nextChange=0;roll=Math.random();apply()}
  range.oninput=()=>{time.value=[Math.floor(range.value/60),range.value%60].map(n=>String(n).padStart(2,'0')).join(':');apply()}
  time.oninput=()=>{if(time.value)range.value=time.valueAsNumber/60000;apply()}
  audio.addEventListener('change',showSound,{signal:events.signal})
  const openDefaults=defaults(ctx,mode,audio,apply)
  const prefs=document.createElement('button')
  prefs.textContent=t('Walk preferences','Turinnstillinger')
  prefs.onclick=()=>{toggle(false);openDefaults()}
  sound.after(prefs)
  if(ctx.resume){
    clock=ctx.resume.seconds*1000
    mode.value=ctx.resume.seasonal?'-1':String(ctx.resume.weather)
    date.value=local.format(clock)
    if(ctx.resume.seasonal){
      const counts=climate[site][Number(date.value.slice(5,7))-1]
      const k=ctx.resume.weather
      roll=(counts.slice(0,k).reduce((a,b)=>a+b,0)+counts[k]/2)/counts.reduce((a,b)=>a+b)
    }
    time.value=osloClock.format(clock)
    range.value=time.valueAsNumber/60000
    apply(new Date(clock))
  }else apply()
  return {update(dt){
    if(elapsed<duration){
      elapsed=Math.min(duration,elapsed+dt)
      const t=T.MathUtils.smoothstep(elapsed,0,duration)
      for(const key in target)current[key]=T.MathUtils.lerp(from[key],target[key],t)
      paint(skyTime)
    }
    language.disabled=!!(state.fall||state.caught||state.web?.pull||state.airborne)
    if(state.headlamp){
      if(!lamp.parent)scene.add(lamp,lamp.target)
      lamp.position.copy(camera.position)
      lamp.target.position.copy(camera.position).add(axis.set(0,-.1,-1).applyQuaternion(camera.quaternion))
      lamp.intensity=3.4
      uniforms.walkLamp.value=1
    }else if(lamp.parent){
      scene.remove(lamp,lamp.target)
      uniforms.walkLamp.value=0
    }
    driftMist()
    rain(current,uniforms.walkTint.value.g)
  },dispose(){
    scene.remove(lamp,lamp.target)
    lamp.dispose()
    clearTimeout(hideNotice)
    events.abort()
    hemi.groundColor.copy(originalGround)
    mat.customProgramCacheKey=key
    mat.onBeforeCompile=compile
    for(const [o,c,p,i] of original){o.color.copy(c);o.position.copy(p);o.intensity=i}
  }}
}

// Thin banks at different heights intersect the terrain behind the cliff lip.
function fjordMist(ctx,noiseMap,haze,mist){
  const kjerag=ctx.site==='kjerag',wind=document.querySelector('#breeze')
  const offset={value:0},ultraMist={value:false},layers=[]
  for(let i=0;i<3;i++){
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{noiseMap,haze,mist,offset,ultraMist,layer:{value:i}},
      vertexShader:`
        varying vec2 st;
        varying float altitude;
        void main(){
          st=uv;
          vec4 world=modelMatrix*vec4(position,1.);
          altitude=abs(cameraPosition.y-world.y);
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:`
        varying vec2 st;
        varying float altitude;
        uniform sampler2D noiseMap;
        uniform vec3 haze;
        uniform float mist,offset,layer;
        uniform bool ultraMist;
        void main(){
          float fade=(1.-smoothstep(.24,.5,length(st-.5)))*smoothstep(.004,.065,altitude);
          vec2 p=(st-vec2(offset*(1.+layer*.16),offset*.24))*vec2(.105,.145)+layer*.32;
          float n=.54*texture2D(noiseMap,p).r+.28*texture2D(noiseMap,p*2.3).r
                 +.13*texture2D(noiseMap,p*5.2).r+.05*texture2D(noiseMap,p*11.).r;
          float density=smoothstep(.44,.76,n);
          if(ultraMist){
            // Shear fine strands across the banks, opening gaps without adding opacity.
            vec2 q=p*vec2(6.,22.)+vec2(-offset*.18,offset*.07);
            q.y+=(texture2D(noiseMap,p*3.7+offset*.04).r-.5)*.035;
            float strand=.7*texture2D(noiseMap,q).r+.3*texture2D(noiseMap,q*2.1).r;
            density*=mix(.62,1.,smoothstep(.22,.68,strand+.18*density));
          }
          gl_FragColor=vec4(haze*1.12,fade*mist*.64*density);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(new T.PlaneGeometry(3600,1900),material)
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(kjerag?1180:3150,(kjerag?440:235)+i*(kjerag?125:89),kjerag?710:1520)
    ctx.group.add(mesh)
    layers.push(mesh)
  }
  let last=ctx.state.time
  return ()=>{
    ultraMist.value=ctx.state.quality===3
    offset.value+=(ctx.state.time-last)*Number(wind.value)*.000025
    last=ctx.state.time
    for(const mesh of layers)mesh.visible=mist.value>0&&mist.value<.98
  }
}
