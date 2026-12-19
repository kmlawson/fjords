// Synthesized outdoor ambience. One graph for map and walk, started by a
// user gesture. Spatial and weather envelopes run independently of WebGL.
export function ambience(h,view){
  const toggle=document.querySelector('#audio'),wind=document.querySelector('#breeze')
  let ac,noise,master,waterFilter,submerged,lastStroke,gust,rush,rain,surf,foam,timer,nextCall=0
  const clamp=x=>Math.min(1,Math.max(0,x))
  let level=60
  try{
    const saved=localStorage.getItem('fjord.volume')
    if(saved!==null&&Number.isFinite(+saved))level=Math.round(100*clamp(+saved/100))
  }catch{}
  function volume(value){
    if(value===undefined)return level
    level=value
    if(ac&&toggle.checked&&!document.hidden)master.gain.setTargetAtTime(level*.0075,ac.currentTime,.025)
    try{localStorage.setItem('fjord.volume',String(level))}catch{}
  }
  function init(){
    ac=new AudioContext()
    master=ac.createGain()
    master.gain.value=0
    waterFilter=ac.createBiquadFilter()
    waterFilter.frequency.value=20000
    master.connect(waterFilter).connect(ac.destination)
    noise=ac.createBuffer(2,ac.sampleRate*6,ac.sampleRate)
    for(let i=0;i<2;i++){
      const a=noise.getChannelData(i)
      for(let j=0;j<a.length;j++)a[j]=2*Math.random()-1
    }
    function band(hz,q){
      const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),level=ac.createGain()
      source.buffer=noise
      source.loop=true
      filter.type='bandpass'
      filter.frequency.value=hz
      filter.Q.value=q
      level.gain.value=0
      source.connect(filter).connect(level).connect(master)
      source.start(0,Math.random()*5)
      return level.gain
    }
    submerged=band(140,.8)
    gust=band(310,.72)
    rush=band(1200,.55)
    rain=band(3300,.56)
    surf=band(590,.83)
    foam=band(1830,.94)
  }
  const clips=new Map()
  const playing=new Map()
  const recent=[]
  async function song(month){
    const birds=['tit','blackbird','robin','blue-tit','wren']
    if(month>=3&&month<=9)birds.push('thrush','chaffinch')
    if(month>=5&&month<=8)birds.push('willow','blackcap')
    const choices=birds.filter(name=>!recent.includes(name)&&!playing.has(name))
    if(!choices.length)return
    const species=choices[Math.floor(Math.random()*choices.length)]
    const name=species==='robin'&&Math.random()<.5?'robin2':species
    recent.push(species)
    if(recent.length>3)recent.shift()
    try{
      if(!clips.has(name))clips.set(name,fetch('./birds/'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>ac.decodeAudioData(data)))
      const buffer=await clips.get(name)
      if(!toggle.checked||document.hidden||!view().walk||playing.size>=3||playing.has(species))return
      const source=ac.createBufferSource(),pan=ac.createStereoPanner(),level=ac.createGain(),air=ac.createBiquadFilter()
      const distance=playing.size&&![...playing.values()].some(v=>v.distance>.6)?.72+.28*Math.random():Math.random()*.66
      source.buffer=buffer
      pan.pan.value=Math.random()*1.7-.85
      air.type='lowpass'
      air.frequency.value=11000-8000*distance
      level.gain.value=0
      playing.set(species,{level,distance})
      source.connect(air).connect(level).connect(pan).connect(master)
      source.onended=()=>{pan.disconnect();playing.delete(species)}
      source.start()
    }catch{clips.delete(name)}
  }
  // A soft sole impact followed by either resonant planks or wet suction.
  let lastStep=-1
  function footstep(surface,distance=0){
    if(!surface||!toggle.checked||ac?.state!=='running'||document.hidden)return
    const now=ac.currentTime
    const troll=surface==='troll'
    if(!troll){
      if(now-lastStep<.27)return
      lastStep=now
    }
    const wood=surface==='wood',pitch=.92+Math.random()*.16
    function pulse(source,delay,duration,volume,filter){
      const env=ac.createGain(),start=now+delay
      env.gain.setValueAtTime(0,start)
      env.gain.linearRampToValueAtTime(volume,start+.008)
      env.gain.exponentialRampToValueAtTime(.00001,start+duration)
      ;(filter?source.connect(filter):source).connect(env).connect(master)
      source.start(start)
      source.stop(start+duration)
    }
    if(troll){
      const strength=clamp(1-distance/65)/(1+(distance/18)**2)
      if(strength<.01)return
      const rumble=ac.createOscillator(),body=ac.createOscillator()
      rumble.frequency.setValueAtTime(92*pitch,now)
      rumble.frequency.exponentialRampToValueAtTime(42*pitch,now+.23)
      body.frequency.value=121*pitch
      pulse(rumble,0,.58,.29*strength)
      pulse(body,.009,.29,.093*strength)
      const crush=ac.createBufferSource(),filter=ac.createBiquadFilter()
      crush.buffer=noise
      filter.type='lowpass'
      filter.frequency.value=460
      pulse(crush,0,.33,.35*strength,filter)
      return
    }
    const impact=ac.createOscillator()
    impact.frequency.setValueAtTime((wood?191:103)*pitch,now)
    impact.frequency.exponentialRampToValueAtTime((wood?142:55)*pitch,now+.09)
    pulse(impact,0,.19,.036)
    function scrape(delay,duration,low,high){
      const source=ac.createBufferSource(),filter=ac.createBiquadFilter()
      source.buffer=noise
      source.playbackRate.value=pitch
      filter.type='bandpass'
      filter.Q.value=wood?.85:3.3
      filter.frequency.setValueAtTime(low*pitch,now+delay)
      filter.frequency.exponentialRampToValueAtTime(high*pitch,now+delay+duration*.53)
      pulse(source,delay,duration,wood?.056:.083,filter)
    }
    if(wood){
      scrape(0,.115,1480,410)
      const ring=ac.createOscillator()
      ring.frequency.value=384*pitch
      pulse(ring,.012,.165,.012)
    }else{
      scrape(.01,.27,650,210)
      scrape(.09,.24,320,1250)
      scrape(.14+Math.random()*.04,.12,800,1730)
    }
  }
  function coast(x,z,span){
    if(span>=3)return 0
    let min=6
    // Look for the nearest transition between sea level and dry terrain.
    // Inland lakes sit above zero, and open water has no shore break.
    for(let j=Math.max(1,Math.floor(z)-5);j<Math.min(760,z+6);j++)
      for(let i=Math.max(1,Math.floor(x)-5);i<Math.min(900,x+6);i++){
        const k=j*901+i
        if(h[k]===0&&(h[k+1]||h[k-1]||h[k-901]||h[k+901]))min=Math.min(min,Math.hypot(x-i,z-j))
      }
    return clamp((3-span)/2)*clamp((5.5-min)/4)
  }
  const effects=new Map()
  function loadEffect(name){
    if(effects.has(name))return
    effects.set(name,null)
    fetch('./sounds/'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>ac.decodeAudioData(data))
      .then(buffer=>effects.set(name,buffer)).catch(()=>effects.delete(name))
  }
  // Six one-second slots from the supplied H9cIf_S-w4Y clip. Each
  // sample includes a short silent tail, so adjacent shots never bleed.
  let lastShot=-1
  function webShot(){
    if(!toggle.checked||ac?.state!=='running'||document.hidden)return
    const index=lastShot<0?Math.floor(Math.random()*6):(lastShot+1+Math.floor(Math.random()*5))%6
    if(playEffect('web',.47,0,1,null,index))lastShot=index
  }
  function playEffect(name,gain,pan,rate,pass,slot){
    const buffer=effects.get(name)
    if(!buffer)return false
    const source=ac.createBufferSource(),level=ac.createGain(),stereo=ac.createStereoPanner()
    source.buffer=buffer
    source.playbackRate.value=rate
    level.gain.value=gain
    stereo.pan.value=pan
    source.connect(level).connect(stereo).connect(master)
    if(pass){
      const [,offset,length]=pass
      const now=ac.currentTime,end=now+length/rate
      stereo.pan.setValueAtTime(pan,now)
      stereo.pan.linearRampToValueAtTime(-pan*.65,end)
      level.gain.setValueAtTime(0,now)
      level.gain.linearRampToValueAtTime(gain,now+.048)
      level.gain.setValueAtTime(gain,end-.1)
      level.gain.linearRampToValueAtTime(0,end)
      source.start(now,offset,length)
    }else if(slot!==undefined)source.start(0,slot,.98)
    else source.start()
    return true
  }
  let nextBleat=0,voice=0
  function flock(walk,p,t){
    const state=walk.state
    if(!state.sheep||state.fall||state.caught||t<nextBleat)return
    let nearest,distance=26
    for(const animal of state.sheep){
      if(animal.eatenUntil>state.time)continue
      const d=Math.hypot(animal.x-p.x,animal.z-p.z)
      if(d<distance){nearest=animal;distance=d}
    }
    if(!nearest)return
    loadEffect('sheep'+voice)
    const yaw=-walk.camera.rotation.y
    const right=(nearest.x-p.x)*Math.cos(yaw)+(nearest.z-p.z)*Math.sin(yaw)
    const gain=.72*(1-distance/42)**1.5
    const rate=(nearest.home[2]<.85?1.09:.93)+Math.random()*.08
    if(playEffect('sheep'+voice,gain,.85*right/Math.max(distance,1),rate)){
      nextBleat=t+3.5+Math.random()*5
      voice=(voice+1+Math.floor(Math.random()*2))%3
    }
  }
  // Single notes and short pairs, cut in the gaps between syllables.
  // Offsets are relative to the two trimmed gull buffers, in seconds.
  const passes=[[1,.10,.55],[0,1.02,.32],[0,1.35,.64],[0,2.30,.64],
    [0,3.60,.36],[1,4.61,.67],[1,5.28,.44],[1,5.72,.89]]
  let nextGull=0,lastPass=-1,nextLong=0
  function swimStroke(t,under){
    for(const [delay,hz,power] of [[0,430,.24],[.09,under?660:2100,.12]]){
      const src=ac.createBufferSource(),band=ac.createBiquadFilter(),env=ac.createGain()
      src.buffer=noise
      band.type='bandpass'
      band.frequency.setValueAtTime(hz*(.85+.3*Math.random()),t+delay)
      band.frequency.exponentialRampToValueAtTime(hz*.29,t+delay+.38)
      env.gain.setValueAtTime(0,t+delay)
      env.gain.linearRampToValueAtTime(power,t+delay+.065)
      env.gain.exponentialRampToValueAtTime(.0001,t+delay+.55)
      src.connect(band).connect(env).connect(master)
      src.start(t+delay,Math.random()*4,.56)
    }
    if(under)for(let i=0;i<4;i++){
      const src=ac.createOscillator(),env=ac.createGain(),start=t+Math.random()*.32
      src.frequency.setValueAtTime(240+Math.random()*320,start)
      src.frequency.exponentialRampToValueAtTime(810,start+.09)
      env.gain.setValueAtTime(0,start)
      env.gain.linearRampToValueAtTime(.024,start+.01)
      env.gain.exponentialRampToValueAtTime(.0001,start+.11)
      src.connect(env).connect(master)
      src.start(start)
      src.stop(start+.12)
    }
  }
  // Speedenza, Out of breath breathing - 88 (binaural), Freesound 434947.
  // Noncommercial attribution and source links are also in walk help.
  let breathSource,breathGain
  function breathing(t,effort){
    if(!effort){
      if(breathSource){
        breathGain.gain.setTargetAtTime(0,t,.08)
        breathSource.stop(t+.45)
        breathSource=null
      }
      return
    }
    const name='speedenza-434947'
    loadEffect(name)
    const buffer=effects.get(name)
    if(!buffer)return
    if(!breathSource){
      breathSource=ac.createBufferSource()
      breathSource.buffer=buffer
      breathSource.loop=true
      breathGain=ac.createGain()
      breathGain.gain.value=0
      breathSource.connect(breathGain).connect(master)
      breathSource.start(t)
    }
    breathGain.gain.setTargetAtTime(.68*effort,t,.23)
  }
  function mix(){
    if(!ac||!toggle.checked||document.hidden)return
    const {walk,x,z,span}=view(),t=ac.currentTime
    breathing(t,walk?.state.breath||0)
    let birds=0,air=0,wet=0,bank=0,shore=0
    if(walk){
      const s=walk.state,p=s.roam||walk.at(s.d)
      if(!s.night&&p.y<180){
        shore=coast((walk.corner[0]*1000+p.x)/50,(walk.corner[1]*1000+p.z)/50,0)*clamp(1-p.y/180)
        bank=shore*Number(wind.value)/100
      }
      if(s.roam)loadEffect('bite')
      if(s.fall?.deployed||s.web)loadEffect('web')
      flock(walk,p,t)
      air=s.weatherMix?.wind??.1
      if(s.fall&&!s.fall.landed)air=Math.max(air,.32+.65*clamp(Math.abs(s.fall.down)/38))
      wet=s.weatherMix?.rainSound??0
      if(walk.site==='preikestolen'&&!s.night&&!s.fall&&p.x<2240&&wet<.5){
        const cover=walk.forest(p.x,p.z)
        if(cover>.22){
          const month=new Date(s.seconds*1000).getUTCMonth()+1
          const spring=month>=3&&month<=7
          birds=clamp(cover*1.6)*(1-wet)*(spring?1:.55)
          if(playing.size<3&&t>nextCall){
            nextCall=t+(spring?2.6:4)+Math.random()*(spring?4:7)
            song(month)
          }
        }
      }
    }else{
      shore=coast(x,z,span)
      bank=shore*Number(wind.value)/100
      air=bank*.4
    }
    const swimmer=walk?.state.swimming?walk.state:null
    const under=swimmer?.diveDepth>0
    waterFilter.frequency.setTargetAtTime(under?780:20000,t,.065)
    submerged.setTargetAtTime(under?.21+.045*Math.sin(t*2):0,t,.1)
    if(swimmer){
      if(lastStroke!==swimmer.stroke)swimStroke(t,under)
      bank=under?0:Math.max(.23,bank)
      if(under)air=wet=birds=shore=0
    }
    lastStroke=swimmer?.stroke
    if(shore>.04){
      loadEffect('gull0')
      loadEffect('gull1')
      if(t>=nextGull){
        const perched=lastPass>=0&&t>=nextLong&&shore>.55&&Math.random()<.16
        const index=lastPass<0?Math.floor(Math.random()*passes.length):
          (lastPass+1+Math.floor(Math.random()*(passes.length-1)))%passes.length
        const pass=perched?null:passes[index]
        const clip=pass?pass[0]:Math.floor(2*Math.random())
        const pan=perched?Math.random()*1.5-.75:(Math.random()<.5?-1:1)*(.24+.48*Math.random())
        if(playEffect('gull'+clip,shore*(.10+.11*Math.random()),pan,.9+.21*Math.random(),pass)){
          if(perched)nextLong=t+90
          else lastPass=index
          nextGull=t+(perched?24:9)+Math.random()*19
        }
      }
    }
    for(const {level,distance} of playing.values())level.gain.setTargetAtTime((.34-.27*distance)*birds,t,.13)
    const wave=Math.pow(.5+.5*Math.sin(1.42*t+.8*Math.sin(.72*t)),2)
    const fall=walk?.state.fall
    const speed=fall&&!fall.landed&&!fall.flying?Math.hypot(fall.down,fall.deployed?fall.speed:fall.vx,fall.deployed?0:fall.vz):0
    rush.setTargetAtTime(clamp(speed/46)**1.35*(.34+.05*Math.sin(5*t)+.035*Math.sin(9*t)),t,.095)
    gust.setTargetAtTime(air*(.31+.06*Math.sin(.75*t)+.043*Math.sin(1.17*t)),t,.42)
    rain.setTargetAtTime(wet*.19,t,.28)
    surf.setTargetAtTime(bank*(.08+.42*wave),t,.21)
    foam.setTargetAtTime(bank*.16*wave*wave,t,.34)
  }
  // A low body thud, a sharp stone strike and a scattering of grit.
  function rockImpact(speed){
    if(!toggle.checked||ac?.state!=='running'||document.hidden)return
    const now=ac.currentTime,gain=.1+.26*clamp(speed/23)
    function hit(src,filter,delay,volume,duration){
      const env=ac.createGain(),t=now+delay
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(volume,t+.004)
      env.gain.exponentialRampToValueAtTime(.0001,t+duration)
      if(filter){
        src.buffer=noise
        src.connect(filter).connect(env)
        src.start(t,Math.random()*4)
      }else{src.connect(env);src.start(t)}
      env.connect(master)
      src.stop(t+duration)
    }
    const body=ac.createOscillator()
    body.frequency.setValueAtTime(139+Math.random()*46,now)
    body.frequency.exponentialRampToValueAtTime(44,now+.16)
    hit(body,null,0,gain,.29)
    for(let i=0;i<4;i++){
      const filter=ac.createBiquadFilter()
      filter.type=i?'bandpass':'lowpass'
      filter.frequency.value=i?900+Math.random()*2500:680
      hit(ac.createBufferSource(),filter,i*(.024+Math.random()*.03),gain/(1+i*1.8),i?.095:.22)
    }
  }
  function splashSound(speed){
    if(!toggle.checked||ac?.state!=='running'||document.hidden)return
    const power=.32+.68*clamp(speed/33)
    // Initial displacement, spray, then droplets falling back.
    for(const [hz,delay,attack,duration,gain] of [[240,0,.016,.48,.87],[1450,.018,.06,.81,.42],[3700,.14,.18,1.44,.19]]){
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),env=ac.createGain()
      src.buffer=noise
      filter.type='bandpass'
      filter.Q.value=.64
      const t=ac.currentTime+delay
      filter.frequency.setValueAtTime(hz,t)
      filter.frequency.exponentialRampToValueAtTime(hz*.36,t+duration)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(power*gain,t+attack)
      env.gain.exponentialRampToValueAtTime(.0001,t+duration)
      src.connect(filter).connect(env).connect(master)
      src.start(t,Math.random()*4,duration)
    }
  }
  function crunch(){
    if(!toggle.checked||ac?.state!=='running'||document.hidden)return
    const t=ac.currentTime
    if(playEffect('bite',.86,0,.92+Math.random()*.11))return
    // A short, low crunch if the recording is still loading.
    const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),env=ac.createGain()
    src.buffer=noise
    filter.frequency.setValueAtTime(1700,t)
    filter.frequency.exponentialRampToValueAtTime(120,t+.27)
    env.gain.setValueAtTime(.36,t)
    env.gain.exponentialRampToValueAtTime(.001,t+.32)
    src.connect(filter).connect(env).connect(master)
    src.start(t,0,.32)
  }
  function grunt(hz,distance){
    if(!toggle.checked||ac?.state!=='running'||document.hidden)return
    const troll=distance!==undefined
    const gain=troll?1.5/(1+(distance/36)**2):1
    const t=ac.currentTime,d=(troll?.57:.25)+.06*Math.random()
    const voice=ac.createOscillator(),env=ac.createGain()
    voice.type='sawtooth'
    voice.frequency.setValueAtTime(hz*.91,t)
    voice.frequency.linearRampToValueAtTime(hz*1.1,t+.05)
    voice.frequency.exponentialRampToValueAtTime(hz*.61,t+d)
    // Short rounded vowel with two vocal resonances.
    for(const f of (troll?[210,460,860]:[485,1020])){
      const band=ac.createBiquadFilter()
      band.type='bandpass'
      band.frequency.value=f*(hz>150?1.14:1)
      band.Q.value=4
      voice.connect(band).connect(env)
    }
    env.connect(master)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(.31*gain,t+.028)
    env.gain.linearRampToValueAtTime(.19*gain,t+d*.56)
    env.gain.exponentialRampToValueAtTime(.0001,t+d)
    voice.start(t)
    voice.stop(t+d)
  }
  // Short pitched growl with a falling fundamental and a breathy upper band.
  let lastCry=-1
  function impact(distance,final){
    if(!toggle.checked||ac?.state!=='running'||document.hidden)return
    const t=ac.currentTime
    if(t-lastCry<.28&&!final)return
    lastCry=t
    const duration=final?.74:.35+.22*Math.random(),base=74+Math.random()*26
    const env=ac.createGain(),throat=ac.createBiquadFilter()
    throat.type='lowpass'
    throat.frequency.setValueAtTime(940,t)
    throat.frequency.exponentialRampToValueAtTime(235,t+duration)
    throat.connect(env).connect(master)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(.115/(1+(distance/20)**2),t+.046)
    env.gain.exponentialRampToValueAtTime(.0001,t+duration)
    for(const ratio of [1,1.046]){
      const voice=ac.createOscillator()
      voice.type='sawtooth'
      for(let j=0;j<=16;j++){
        const f=j/16
        voice.frequency.linearRampToValueAtTime(base*ratio*(1+.35*Math.sin(5*f)+.067*Math.sin(j*2.8)),t+duration*f)
      }
      voice.connect(throat)
      voice.start(t)
      voice.stop(t+duration)
    }
    const breath=ac.createBufferSource()
    breath.buffer=noise
    breath.connect(throat)
    breath.start(t,Math.random()*4,duration)
  }
  async function change(){
    clearInterval(timer)
    wind.parentElement.hidden=!toggle.checked
    if(toggle.checked&&!ac)init()
    if(!ac)return
    const active=toggle.checked&&!document.hidden
    if(active){
      await ac.resume()
      if(!toggle.checked||document.hidden)return
      clearInterval(timer)
      mix()
      timer=setInterval(mix,250)
    }
    master.gain.setTargetAtTime(active?level*.0075:0,ac.currentTime,.045)
    if(!active)breathing(ac.currentTime,0)
    if(!active)setTimeout(()=>{if(!toggle.checked||document.hidden)ac.suspend()},300)
  }
  // On a fresh page browsers can defer a remembered audio choice until interaction.
  function resume(){
    if(toggle.checked&&ac?.state==='suspended')ac.resume()
  }
  document.addEventListener('pointerdown',resume,true)
  document.addEventListener('keydown',resume,true)
  toggle.onchange=change
  document.addEventListener('visibilitychange',()=>{if(ac)change()})
  return {footstep,impact,grunt,crunch,rockImpact,splashSound,webShot,volume}
}
