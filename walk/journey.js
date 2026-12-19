import * as T from '../vendor/three.module.min.js'
import {track} from '../atlas/tracks.js'

export async function journey({site,scene,patch,land,canvas,lines,nb,reduced,finish,startPoint}){
  const extras=site==='kjerag'?['chains','crossings']:['boards']
  const names=[...Array.from({length:13},(_,i)=>'w'+(i+1)),...extras,'understory','floor']
  const modules=await Promise.all(names.map(name=>import('./'+name+'.js?v=4')))
  const guide=await import(site==='kjerag'?'./w15.js':'./w14.js')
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
    for(const p of parts.reverse())p?.dispose?.()
    scene.remove(group)
    group.traverse(o=>{
      o.geometry?.dispose()
      for(const m of Array.isArray(o.material)?o.material:[o.material])m!==land.material&&m!==patch.material&&m?.dispose()
    })
    root.remove()
    finish()
  }
  const ctx={site,scene,patch,land,canvas,nb,reduced,group,root,camera,width,height,route,length,ground,at,state,seek,exit}
  try{
    ctx.stops=guide.stops(ctx)
    for(const mod of modules)parts.push(mod.mount(ctx))
  }catch(e){exit();throw e}
  let last=-Infinity
  function update(dt){
    if(ended)return
    const aspect=innerWidth/innerHeight
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
    const direction=state.move||Number(state.playing)
    if(direction){
      seek(state.d+direction*state.speed*state.direction*dt)
      if(state.d===length||state.d===0)state.playing=false
    }
    if(!reduced)state.time+=dt
    for(const p of parts)p?.update?.(dt)
    if(Math.abs(last-state.d)>30){
      patch.userData.refine(.1,camera)
      last=state.d
    }
  }
  return {update,exit,camera,state,length}
}
