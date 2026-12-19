import {walking,fatigue} from './fatigue.js?v=83'
import {buildingData} from '../building-data.js'
import {modelQuality} from './quality.js?v=91'
import {shareWalk} from './share.js?v=96'
import {loadMaterials,highResolutionScans} from './materials.js?v=68'
import {roaming} from './roam.js?v=95'
import * as T from '../vendor/three.module.min.js'
import {track} from '../atlas/tracks.js?v=25'

export function prepareWalk(site){
  const extras=site==='kjerag'?['chains','crossings','shelter','kstart']:['boards','prestart','turf-roofs']
  const names=['camp','swim',...Array.from({length:13},(_,i)=>'w'+(i+1)),...extras,'understory','compass','floor','visual/index','photos','weather','cafe','bilberries','swimmers','encounters','climb','web','quality','hud']
  return Promise.all([
    import(site==='kjerag'?'./w15.js?v=9':'./w14.js?v=10'),loadMaterials(),
    buildingData().catch(()=>null),
    fetch('./horizon.bin').then(r=>r.arrayBuffer()).then(b=>b.byteLength===501*497*2?new Uint16Array(b):null).catch(()=>null),...names.map(name=>import('./'+name+'.js?v=95'))])
}

export async function journey({renderer,footstep,impact,grunt,crunch,rockImpact,splashSound,webShot,volume,site,scene,patch,land,canvas,lines,nb,reduced,finish,resume,startPoint,switchLanguage},assets){
  const [guide,textures,plans,horizon,...modules]=await (assets||prepareWalk(site))
  const [west,north]=patch.userData.corner
  const width=Math.round(patch.geometry.parameters.width*1000)
  const height=Math.round(patch.geometry.parameters.height*1000)
  const ground=(x,z)=>patch.userData.summitHeight(Math.max(0,Math.min(width,x)),Math.max(0,Math.min(height,z)))
  const route=[]
  let length=0
  for(const [east,south] of track(site,lines)){
    const x=east-1000*west,z=south-1000*north,prev=route.at(-1)
    if(prev)length+=Math.hypot(x-prev.x,z-prev.z)
    route.push({x,y:ground(x,z),z,d:length})
  }
  function at(distance){
    const d=Math.min(length,Math.max(0,distance))
    let i=0,j=route.length-1
    while(j-i>1){
      const mid=(i+j)>>1
      if(route[mid].d<=d)i=mid
      else j=mid
    }
    const a=route[i],b=route[j],t=(d-a.d)/(b.d-a.d)
    const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
    return {x,y:ground(x,z),z,d}
  }
  const state={d:0,playing:false,speed:1.45,direction:1,yaw:0,pitch:0,move:0,time:0}
  function seek(d){state.d=Math.max(0,Math.min(length,d))}
  if(resume){
    if(resume.languageState)Object.assign(state,resume.languageState)
    if(resume.mode==='trail')seek(resume.d)
    Object.assign(state,{direction:resume.direction,yaw:resume.yaw,pitch:resume.pitch})
  }
  if(startPoint){
    const nearest=route.reduce((best,p)=>{
      const distance=Math.hypot(p.x-startPoint.x,p.z-startPoint.z)
      return distance<best.distance?{distance,d:p.d}:best
    },{distance:Infinity,d:0})
    seek(nearest.d)
  }
  const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.00008,65)
  const root=document.createElement('div')
  root.id='journey'
  root.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:30'
  document.body.append(root)
  const group=new T.Group()
  group.scale.setScalar(.001)
  group.position.set(-width/2000,0,-height/2000)
  scene.add(group)
  const parts=[]
  let ended=false
  function exit(){
    if(ended)return
    ended=true
    delete patch.userData.walkShelter
    for(const p of parts.reverse())p?.dispose?.()
    for(const texture of Object.values(textures))texture.dispose()
    scene.remove(group)
    group.traverse(o=>{
      o.geometry?.dispose()
      for(const m of Array.isArray(o.material)?o.material:[o.material])m!==land.material&&m!==patch.material&&m?.dispose()
    })
    root.remove()
    finish()
  }
  const ctx={plans,footstep,impact,grunt,crunch,rockImpact,splashSound,webShot,volume,horizon,resume,renderer,textures,site,scene,patch,land,canvas,nb,reduced,group,root,camera,width,height,route,length,ground,at,state,seek,exit}
  ctx.walkHeight=(x,z)=>Math.max(ground(x,z),ctx.deckHeight?.(x,z)??-Infinity)
  ctx.changeLanguage=()=>{
    if(state.fall||state.caught||state.web?.pull||state.airborne)return
    const {d,roam,direction,yaw,pitch,seconds,weather,seasonal,fatigue,breath,headlamp,superJump,web,order}=state
    const saved={mode:roam?'roam':'trail',x:roam?.x,z:roam?.z,d,direction,yaw,pitch,
      seconds:ctx.clockSeconds(),weather,seasonal,zoom:camera.zoom,order,
      pace:Number(root.querySelector('.speed select').value),languageState:{fatigue,breath,headlamp},
      skill:superJump?'jump':web?'web':null}
    exit()
    switchLanguage(saved)
  }
  ctx.walkSpeed=state.speed
  modelQuality(ctx)
  parts.push({dispose:highResolutionScans(ctx)})
  const exert=fatigue(state)
  const roam=roaming(ctx)
  try{
    if(site==='kjerag')patch.userData.walkShelter=true
    ctx.stops=guide.stops(ctx)
    for(const mod of modules)parts.push(mod.mount(ctx))
    if(resume){
      const speed=root.querySelector('.speed select')
      speed.value=String(resume.pace)
      speed.onchange()
      if(resume.mode==='roam'){
        ctx.toggleRoam()
        ctx.goTo(resume.x,resume.z)
        if(resume.skill)ctx.selectSkill(resume.skill)
        state.yaw=resume.yaw
        state.pitch=resume.pitch
      }
    }
    parts.push(shareWalk(ctx))
  }catch(e){exit();throw e}
  let last=-Infinity,lastTier,stepDistance=0
  function update(dt){
    if(ended)return
    const aspect=innerWidth/innerHeight
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
    if(ctx.walkHelp?.open)return
    const before=state.roam?{...state.roam}:at(state.d)
    const beforeLift=state.jumpHeight||0
    const onFoot=walking(state)
    const pace=onFoot?state.paceFactor:1
    const direction=state.move||Number(state.playing)
    if(state.caught)state.playing=false
    else if(state.roam)roam(dt,direction,pace)
    else if(direction){
      // Manual input follows the view. Keep automatic playback on the
      // chosen course while looking around or rounding a sharp switchback.
      const course=state.playing?state.playCourse:state.facing
      seek(state.d+direction*(state.boost?3:1)*state.speed*pace*(course||state.direction)*dt)
      if(state.d===length||state.d===0)state.playing=false
    }
    // Count movement only. Profile seeks, map jumps and respawns happen outside this step.
    const p=state.roam
    const metres=p?Math.hypot(p.x-before.x,p.z-before.z,p.y-before.y+(state.jumpHeight||0)-beforeLift):Math.abs(state.d-before.d)
    const active=onFoot&&walking(state)
    const distance=p?Math.hypot(p.x-before.x,p.z-before.z):metres
    // The route clock keeps the selected pace even after full recovery.
    const secondsPerMetre=ctx.secondsPerMetre()
    const seconds=active||!metres?dt*state.speed*secondsPerMetre:
      metres*secondsPerMetre/(state.boost?3:1)
    if(seconds)ctx.advanceClock(seconds)
    exert(seconds,distance,distance?(p||at(state.d)).y-before.y:0,active,ctx.onSteps(state.d,p?.offset))
    if(metres&&!state.jump&&!state.swimming&&!state.fall&&!state.caught&&!state.climbing&&!state.airborne){
      stepDistance+=metres
      if(stepDistance>=.73){
        stepDistance%=.73
        const pos=p||at(state.d)
        footstep?.(ctx.footing(pos,state.d))
      }
    }
    state.walkMoving=metres>0
    ctx.flightStep(dt)
    ctx.webStep(dt)
    if(!reduced)state.time+=dt
    for(const p of parts)p?.update?.(dt)
    const position=state.roam?-100-state.travel:state.d
    if(Math.abs(last-position)>30||lastTier!==state.quality){
      // Carry the measured 1 m relief farther across the valley on Ultra High.
      patch.userData.refine(.1,camera,state.quality===3?.28:.16)
      lastTier=state.quality
      last=position
    }
  }
  return {update,exit,camera,state,length,site,at,corner:[west,north],forest:ctx.plantSite.green}
}
