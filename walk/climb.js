import {flight} from './flight.js?v=86'
import * as T from '../vendor/three.module.min.js'

export const maxLandingDrop=5

// Sample along the intended step so fast travel cannot skip over a lip.
export function traverse(ctx,dx,dz,dt,ceiling){
  const {walkHeight:ground,state,clearInput}=ctx
  const p=state.roam,length=Math.hypot(dx,dz)
  const u=dx/length,v=dz/length
  let distance=0,budget=length
  while(budget>1e-6){
    const x=p.x+u*distance,z=p.z+v*distance,y=ground(x,z)
    const rise=ground(x+u,z+v)-y
    if(!state.superJump && rise < -1.45 && y-ground(x+2*u,z+2*v)>maxLandingDrop){
      const warned=ctx.warnedEdges??=[]
      const jump=state.jump||state.airborne
      if(jump||warned.some(edge=>Math.hypot(x-edge.x,z-edge.z)<=2)){
        state.edgeWarning=null
        // Playback speed accelerates the approach, not the launch velocity.
        state.fall={elapsed:0,u,v,entrySpeed:length/dt*(ctx.walkSpeed??state.speed)/state.speed,
          takeoff:jump?state.takeoff:null,lift:jump?state.jumpHeight||0:0,up:state.jump?3.73:state.jumpVelocity||0}
      }else{
        warned.push({x,z})
        state.edgeWarning={elapsed:0,x,z,u,v}
      }
      state.playing=false
      state.climbing=false
      clearInput()
      break
    }
    if(state.edgeWarning)state.edgeWarning=null
    if(ceiling!==undefined){
      state.climbing=false
      const stride=Math.min(.25,budget)
      // Stop at the face until the jump clears it. Leave downhill motion
      // free so jumping away from the wall still works.
      const limit=Math.max(ceiling,y)
      if(ground(x+stride*u,z+stride*v)>limit){
        let lo=0,hi=stride
        for(let i=0;i<10;i++){
          const m=(lo+hi)/2
          if(ground(x+m*u,z+m*v)<=limit)lo=m
          else hi=m
        }
        distance+=lo
        break
      }
      distance+=stride
      budget-=stride
      continue
    }
    // Limit climbing by vertical speed, even on near-vertical terrain.
    // Enter near 70°, release near 66° to avoid flicker on uneven cliffs.
    state.climbing=rise>(state.climbing?2.25:2.75)
    const cost=state.climbing?Math.max(1,length*rise/(dt*(state.boost?1.65:.65))):1
    const step=Math.min(.35,budget/cost)
    if(state.climbing){
      state.pull=(state.pull||0)+step*rise
      if(!state.slip&&Math.random()<step*rise*.065)state.slip=.48
    }
    distance+=step
    budget-=step*cost
  }
  return [u*distance,v*distance]
}

export function mount(ctx){
  const {state,root,camera,group,reduced,nb}=ctx
  const warning=document.createElement('div')
  warning.hidden=true
  warning.setAttribute('role','alert')
  warning.style.cssText='position:absolute;top:26%;left:50%;transform:translateX(-50%);width:max-content;max-width:88vw;padding:12px 18px;border-radius:14px;background:#291d14f5;border:1px solid #ffc86b;color:white;text-align:center;font:500 14px/1.4 system-ui;box-shadow:0 4px 15px #0004;z-index:90'
  warning.innerHTML='<strong style="color:#ffcd79">'+(nb?'Bratt stup!':'Cliff edge!')+'</strong><br>'+
    (nb?'Stopp. Går du videre nå, faller du.':'Stop. Move forward again and you’ll fall.')
  root.append(warning)
  const shade=document.createElement('div')
  shade.style.cssText='position:absolute;inset:0;background:black;opacity:0;z-index:100;pointer-events:none'
  root.append(shade)
  const descent=flight(ctx,shade)
  const rig=new T.Group()
  group.add(rig)
  const shape=new T.SphereGeometry(1,12,9)
  const coat=new T.MeshLambertMaterial({color:0xb84822})
  const cuff=new T.MeshLambertMaterial({color:0x233338})
  const skin=new T.MeshLambertMaterial({color:0xd19870})
  function part(parent,m,x,y,z,w,h,d){
    const o=new T.Mesh(shape,m)
    o.position.set(x,y,z)
    o.scale.set(w,h,d)
    parent.add(o)
    return o
  }
  const leather=new T.MeshLambertMaterial({color:0x754532})
  const trim=new T.MeshLambertMaterial({color:0xe5af64})
  const nail=new T.MeshLambertMaterial({color:0xe6b498})
  const arms=[-1,1].map(side=>{
    const palm=new T.Group()
    rig.add(palm)
    part(palm,skin,0,0,0,.048,.067,.024)
    part(palm,cuff,0,-.063,0,.053,.034,.04)
    const thumb=new T.Group()
    palm.add(thumb)
    thumb.position.set(-side*.043,.005,-.014)
    thumb.rotation.z=side*.53
    part(thumb,skin,0,0,0,.017,.046,.016)
    // Fingerless gloves with a reinforced back and contrasting wrist tab.
    const glove=new T.Group()
    palm.add(glove)
    part(glove,cuff,0,0,0,.051,.069,.027)
    part(glove,leather,0,.006,.012,.042,.046,.017)
    part(glove,cuff,-side*.039,-.005,-.009,.023,.035,.021).rotation.z=side*.53
    part(glove,leather,0,-.061,0,.055,.019,.044)
    part(glove,trim,side*.023,-.061,.037,.013,.007,.005)
    const fingers=[]
    for(let i=0;i<4;i++){
      const x=side*(i-1.5)*.021
      const joint=new T.Group()
      joint.position.set(x,.042,0)
      palm.add(joint)
      part(joint,skin,0,.02,0,.011,.033,.012)
      // Pivot the exposed fingertip around the last knuckle as the grip closes.
      const tip=new T.Group()
      joint.add(tip)
      tip.position.set(0,.041,0)
      part(tip,skin,0,.018,0,.01,.023,.01)
      const plate=part(tip,nail,0,.028,.008,.0066,.009,.0018)
      const guard=new T.Group()
      joint.add(guard)
      part(guard,cuff,0,.009,0,.0118,.022,.013)
      part(guard,leather,0,.012,.008,.009,.014,.007)
      fingers.push({joint,guard,tip,plate})
    }
    const sleeve=part(rig,coat,0,0,0,.067,1,.062)
    return {palm,sleeve,side,fingers,glove,thumb}
  })
  const up=new T.Vector3(0,1,0),axis=new T.Vector3()
  function update(dt){
    rig.visible=false
    if(!state.roam||state.caught){state.fall=null;state.climbing=false;state.slip=0}
    const edge=state.edgeWarning
    if(edge){
      edge.elapsed+=dt
      if(!state.roam||state.caught||edge.elapsed>4)state.edgeWarning=null
      else if(!reduced&&edge.elapsed<.42){
        const t=edge.elapsed/.42
        camera.rotation.z+=.042*(1-t)*Math.sin(t*19)
        camera.rotation.x+=.03*(1-t)*Math.sin(t*26)
        camera.updateMatrixWorld()
      }
    }
    warning.hidden=!state.edgeWarning
    if(descent.update(dt))return
    shade.style.opacity=0
    shade.style.pointerEvents='none'
    if(!state.climbing||!state.roam)return
    // Keep the aiming ray aligned with the view and clear the hands during a leap.
    if(state.web||state.airborne){
      state.slip=0
      return
    }
    rig.visible=true
    const phase=(state.pull||0)*6
    const slip=state.slip?Math.sin(Math.PI*state.slip/.48):0
    state.slip=Math.max(0,(state.slip||0)-dt)
    if(!reduced){
      camera.position.y+=(.024*Math.sin(phase*2)-.19*slip)*.001
      camera.rotation.x+=.32
      camera.updateMatrixWorld()
    }
    rig.position.copy(group.worldToLocal(camera.position.clone()))
    rig.quaternion.copy(camera.quaternion)
    for(const {palm,sleeve,side,fingers,glove,thumb} of arms){
      const reach=reduced?.5:.5+.5*side*Math.sin(phase)
      const grip=reduced?.6:.5-.5*side*Math.cos(phase)
      const x=side*Math.min(.235,.156*camera.aspect)
      palm.position.set(x*(1.08-.25*reach),-.29+.4*reach+.08*slip,-.49-.13*reach+.09*(1-grip))
      palm.rotation.set(-.2*grip,side*.18,side*.18)
      glove.visible=state.quality===3
      thumb.rotation.x=glove.visible?-.1-.58*grip:0
      for(const [i,{joint,guard,tip,plate}] of fingers.entries()){
        joint.rotation.x=-grip*(glove.visible?.65:.95)
        tip.rotation.x=glove.visible?-.14-grip*(.95+i*.06):-.75
        plate.visible=glove.visible
        guard.visible=glove.visible
        joint.scale.y=glove.visible?[.95,1.05,.98,.78][i]:1
        joint.rotation.z=glove.visible?side*(1.5-i)*.065*(1-grip):0
      }
      sleeve.position.set(x*1.32,-.46,-.14)
      axis.copy(palm.position).sub(sleeve.position)
      sleeve.position.addScaledVector(axis,.45)
      sleeve.scale.y=.5*axis.length()
      sleeve.quaternion.setFromUnitVectors(up,axis.normalize())
    }
  }
  return {update,dispose(){descent.dispose();warning.remove();shade.remove()}}
}
