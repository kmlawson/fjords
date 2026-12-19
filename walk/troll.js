import {rocks} from './rocks.js?v=86'
import {Vector3} from '../vendor/three.module.min.js'

export function troll(ctx,{start,ball,limb,strand,glow,tooth}){
  const {site,ground,state,group,camera,root,nb,reduced}=ctx
  // Dry benches beyond the walking corridor, in local terrain metres.
  // x, z, character, optional patrol radius. Tighter loops on wooded slopes.
  const benches=site==='kjerag'
    ? [[3340,928,1,7],[1754,1197,0,7],[3970,589,2],[3654,999,3],[2985,746,0],[2935,905,1],[2511,973,1],[2058,1204,2],[1544,1307,3],[1332,1449,0],[1144,1644,2],[1086,1517,1],[880,1550,3]]
    : [[1233,682,1,7],[2765,793,0,7],[327,272,3],[792,555,1],[1009,659,2],[1692,518,0],[2161,589,1],[2567,832,2],[2805,721,3],[3212,780,0],[3035,1087,3]]
  const colors=[[0x7a8074,0x3f503b],[0x9f7955,0x473425],[0xc09773,0x766355],[0x484c46,0x303a2e]]
  const veil=document.createElement('div')
  veil.style.cssText='position:absolute;inset:0;background:black;opacity:0;z-index:110;pointer-events:none'
  root.append(veil)
  const choice=document.createElement('dialog')
  choice.className='troll-return'
  choice.innerHTML=`<style>
    dialog.troll-return{pointer-events:auto;text-align:center;color:#fffef7;background:#122825;border:1px solid #ffffff30;padding:24px;max-width:92vw}
    dialog.troll-return::backdrop{background:#000b}
    .troll-return p{font:600 18px system-ui;margin:0 0 18px}
    .troll-return button{display:flex;min-width:200px;width:100%;border-radius:10px;background:#fffef7;color:#103b33;font:600 15px system-ui}
    .troll-return button+button{margin-top:8px;background:#23443e;color:white;border-color:#ffffff45}
    .troll-return button:hover{outline:2px solid #ffcb55}
  </style><p id="caught-message">${nb?'Trollet slukte deg!':'The troll swallowed you!'}</p>
  <button>${nb?'Tilbake til stien':'Back to the trail'}</button>
  <button>${nb?'Fortsett å gå fritt':'Continue free roam'}</button>`
  choice.setAttribute('aria-labelledby','caught-message')
  root.append(choice)
  choice.querySelector('button').onclick=()=>recover(true)
  choice.lastElementChild.onclick=()=>recover(false)
  choice.oncancel=e=>{e.preventDefault();recover(true)}
  let cooldown=0,elapsed=0,caught,eye,fade=0
  const walkers=benches.map(([a,b,type,r=10])=>{
    // A disc bounded by the closest route segment leaves a 12 m buffer.
    let limit=r+6
    for(let i=1;i<ctx.route.length;i++){
      const p=ctx.route[i-1],q=ctx.route[i],dx=q.x-p.x,dz=q.z-p.z
      const t=Math.max(0,Math.min(1,((a-p.x)*dx+(b-p.z)*dz)/(dx*dx+dz*dz||1)))
      limit=Math.min(limit,Math.hypot(a-p.x-t*dx,b-p.z-t*dz)-12)
    }
    return {a,b,x:a,z:b,type,limit:Math.max(0,limit),yaw:a,wait:0}
  })
  function safe(x,z){
    return ctx.plantSite.water(x,z)<.04&&Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))<.86
  }
  // One extra patrol per daylight patrol, alternating sides of the route.
  // Search once, after all trail and building exclusions have been mounted.
  function addNightPatrols(){
    for(let i=0;i<benches.length;i++){
      const centre=ctx.length*(i+.5)/benches.length
      let home
      for(let j=0;j<90&&!home;j++){
        const d=centre+Math.ceil(j/2)*3*(j%2?1:-1)
        const p=ctx.at(d),q=ctx.at(d+3)
        const angle=Math.atan2(q.z-p.z,q.x-p.x)
        for(const radius of [9,13,17,23]){
          const side=(i+j)%2?radius:-radius
          const a=p.x-Math.sin(angle)*side,b=p.z+Math.cos(angle)*side
          if(a<5||b<5||a>ctx.width-5||b>ctx.height-5||!passable(a,b))continue
          if(walkers.some(w=>Math.hypot(w.a-a,w.b-b)<14))continue
          const w={a,b,x:a,z:b,type:(i+2)%4,limit:5,yaw:Math.atan2(p.x-a,p.z-b),wait:0,nocturnal:true}
          if(visible(w,p,radius)){home=w;break}
        }
      }
      if(home)walkers.push(home)
    }
  }
  let placed=false
  function wander(w,dt){
    if(w.wait>0){w.wait-=dt;return 0}
    if(!w.target){
      const theta=Math.random()*Math.PI*2,r=w.limit*(.45+.55*Math.random())
      const x=w.a+r*Math.cos(theta),z=w.b+r*Math.sin(theta),d=Math.hypot(x-w.x,z-w.z)
      if(d<2)return 0
      for(let i=0;i<=Math.ceil(d);i++){
        const u=i/Math.ceil(d)
        if(!(w.nocturnal?passable:safe)(w.x+(x-w.x)*u,w.z+(z-w.z)*u))return 0
      }
      w.target={x,z}
    }
    const dx=w.target.x-w.x,dz=w.target.z-w.z,d=Math.hypot(dx,dz)
    const delta=Math.atan2(dx,dz)-w.yaw
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
    w.yaw+=Math.max(-dt*1.6,Math.min(dt*1.6,turn))
    if(Math.abs(turn)>.15)return 0
    const step=Math.min(d,dt*(.84+.12*w.type))
    w.x+=dx*step/d;w.z+=dz*step/d
    if(step===d){w.target=null;w.wait=1+Math.random()*3}
    return 1
  }
  function recover(trailMode){
    choice.close()
    const {x,z}=caught
    caught.wait=5
    caught.chasing=false
    if(trailMode)ctx.toggleRoam()
    else relocate(x,z)
    caught=null
    state.caught=false
    ctx.clearInput()
    cooldown=8
    fade=.85
  }
  function relocate(x,z){
    const trail=ctx.at(state.d)
    let dest=trail
    for(let i=0;i<16;i++){
      const a=Math.atan2(trail.z-z,trail.x-x)+Math.ceil(i/2)*(i%2?1:-1)*.35
      const u=x+11*Math.cos(a),v=z+11*Math.sin(a)
      if(safe(u,v)&&Math.abs(ground(u,v)-ground(x,z))<5){dest={x:u,z:v};break}
    }
    ctx.goTo(dest.x,dest.z)
    state.yaw=Math.atan2(x-dest.x,dest.z-z)
    state.pitch=.15
  }
  function visible(w,p,d){
    const eye=ground(w.x,w.z)+5.6
    for(let i=2;i<d;i+=2){
      const t=i/d
      if(ground(w.x+(p.x-w.x)*t,w.z+(p.z-w.z)*t)>eye+(p.y+1.6-eye)*t)return false
    }
    return true
  }
  function passable(x,z){
    return safe(x,z)&&!ctx.plantSite.close(x,z,4)
  }
  function pursue(w,target,dt,speed){
    const dx=target.x-w.x,dz=target.z-w.z,heading=Math.atan2(dx,dz)
    for(const steer of w.retreat>0?[0,.48,-.48,.95,-.95,1.42,-1.42]:[0,.48,-.48,.95,-.95]){
      const a=heading+steer,u=Math.sin(a),v=Math.cos(a)
      if(!passable(w.x+u,w.z+v))continue
      const turn=Math.atan2(Math.sin(a-w.yaw),Math.cos(a-w.yaw))
      const rate=dt*(w.retreat>0?6.8:2)
      w.yaw+=Math.max(-rate,Math.min(rate,turn))
      if(Math.abs(turn)>.45)return false
      const step=Math.min(dt*speed,Math.hypot(dx,dz))
      if(!passable(w.x+step*u,w.z+step*v))return false
      w.x+=step*u;w.z+=step*v
      return true
    }
    return false
  }
  function release(w){
    if(w.prey){w.prey.flee=null;w.prey=null}
  }
  const ammo=rocks(ctx,walkers)
  function behavior(w,p,dt){
    if(w.retreat>0){
      w.retreat=Math.max(0,w.retreat-dt)
      return pursue(w,w.escape,dt,8.5)
    }
    const d=Math.hypot(p.x-w.x,p.z-w.z)
    const night=state.afterSunset
    const canChase=state.roam&&p.offset>(night?2:6)&&cooldown<=0
    const range=state.sight||78
    const facing=(p.x-w.x)*Math.sin(w.yaw)+(p.z-w.z)*Math.cos(w.yaw)
    if(w.meal>0){w.meal=Math.max(0,w.meal-dt);return false}
    if(!canChase||d>range+22||Math.hypot(w.x-w.a,w.z-w.b)>95)w.chasing=false
    else if(!w.chasing&&d<range&&(facing>0||d<(night?26:14))&&visible(w,p,d)){
      w.chasing=true
      ctx.grunt?.(67+5*w.type+Math.random()*6,d)
    }
    if(w.chasing){
      release(w)
      state.chased=true
      w.target=null
      const r=w.recoil
      const slowdown=r?r.slow*Math.sin(Math.PI*r.age/r.duration):0
      return d>3.8&&pursue(w,p,dt,2.55*(1-slowdown))
    }
    if(w.wait>0)return wander(w,dt)
    if(state.sheep&&!w.prey&&state.time>(w.huntAfter||0)){
      w.huntAfter=state.time+14+Math.random()*30
      const nearby=state.sheep.filter(q=>!q.eatenUntil&&q.flee==null&&Math.hypot(q.x-w.x,q.z-w.z)<28)
      if(nearby.length&&Math.random()<.55){
        w.prey=nearby[Math.floor(Math.random()*nearby.length)]
        w.timeout=16
        w.target=null
      }
    }
    if(w.prey){
      const q=w.prey,dx=q.x-w.x,dz=q.z-w.z,d=Math.hypot(dx,dz)
      if((w.timeout-=dt)<0){release(w);return false}
      if(d<3.8&&Math.abs(ground(q.x,q.z)-ground(w.x,w.z))<2.4){
        q.eatenUntil=state.time+120
        q.dx=q.dz=0
        w.meal=2.4
        release(w)
        return false
      }
      if(d<11&&d>.1){
        const u=dx/d,v=dz/d
        q.flee=Math.atan2(-v,u)
        if(passable(q.x+u,q.z+v)){
          q.dx=(q.dx||0)+dt*1.5*u
          q.dz=(q.dz||0)+dt*1.5*v
        }
      }
      return pursue(w,q,dt,2.7)
    }
    if(Math.hypot(w.x-w.a,w.z-w.b)>w.limit)return pursue(w,{x:w.a,z:w.b},dt,1.15)
    return wander(w,dt)
  }
  function update(dt,p){
    cooldown-=dt
    state.chased=false
    if(fade>0){
      fade=Math.max(0,fade-dt)
      veil.style.opacity=String(Math.min(1,fade/.6))
      if(!fade)veil.style.pointerEvents='none'
    }
    if(state.fall){ammo.update(dt);return}
    if(state.afterSunset&&!placed){addNightPatrols();placed=true}
    for(const w of walkers){
      if(w.nocturnal&&!state.afterSunset&&!w.chasing&&w!==caught){
        if(w.prey)release(w)
        continue
      }
      if(state.caught&&w!==caught)continue
      if(Math.hypot(p.x-w.x,p.z-w.z)>185&&!state.caught){release(w);w.chasing=false;continue}
      draw(w,p,dt)
    }
    ammo.update(dt)
  }
  // One foot remains anchored in world metres while its partner swings.
  // Turns use the same stepping rule so neither foot slides around the hips.
  function stance(w,dt,moving,p){
    const c=Math.cos(w.yaw),s=Math.sin(w.yaw)
    function target(side,forward){
      return {x:w.x+.82*side*c+forward*s,z:w.z-.82*side*s+forward*c,side,lift:0}
    }
    // Predict the hip position at touchdown plus half a support phase.
    const running=moving&&w.retreat>0
    const duration=running?.19:moving&&w.chasing?.36:.49
    const lead=running?8.5*duration*1.45:moving&&w.chasing?2.55*duration*1.45:moving?.91:0
    const feet=w.feet??=[target(-1,0),target(1,0)]
    if(!w.swing){
      let reach=moving?.52:.28
      for(const foot of feet){
        const rest=target(foot.side,0)
        const gap=Math.hypot(rest.x-foot.x,rest.z-foot.z)
        if(gap>reach){
          reach=gap
          w.swing={foot,from:{...foot},to:target(foot.side,lead),t:0}
        }
      }
    }
    if(w.swing){
      const step=w.swing,{foot,from,to}=step
      const t=step.t=Math.min(1,step.t+dt/duration),u=t*t*(3-2*t)
      foot.x=from.x+(to.x-from.x)*u
      foot.z=from.z+(to.z-from.z)*u
      foot.lift=(running?.69:.39)*Math.sin(Math.PI*t)
      if(t===1){
        w.swing=null
        const distance=Math.hypot(p.x-foot.x,p.z-foot.z,p.y-ground(foot.x,foot.z))
        if(distance<65&&!state.caught)ctx.footstep?.('troll',distance)
      }
    }
    for(const f of feet){
      // Recover from a sharp turn or interrupted stride without trailing a leg.
      const rest=target(f.side,0)
      const reach=Math.hypot(f.x-rest.x,f.z-rest.z)
      if(reach>1.34){
        f.x=rest.x+(f.x-rest.x)*1.34/reach
        f.z=rest.z+(f.z-rest.z)*1.34/reach
      }
      const dx=f.x-w.x,dz=f.z-w.z
      f.localX=(dx*c-dz*s)/4
      f.localZ=(dx*s+dz*c)/4
      f.y=ground(f.x,f.z)+f.lift
      f.toeY=ground(f.x+.81*s,f.z+.81*c)+f.lift
    }
    return feet
  }
  function draw(spot,p,dt){
    const near=Math.hypot(p.x-spot.x,p.z-spot.z)<8
    const moving=!state.caught&&!reduced&&behavior(spot,p,dt)
    if(near&&!spot.retreat&&!moving&&!reduced&&!state.caught){
      const turn=Math.atan2(p.x-spot.x,p.z-spot.z)-spot.yaw
      spot.yaw+=Math.max(-dt*2,Math.min(dt*2,Math.atan2(Math.sin(turn),Math.cos(turn))))
    }
    const {x,z,type}=spot,y=ground(x,z)
    const distance=Math.hypot(p.x-x,p.z-z)
    const yaw=spot.yaw
    const feet=stance(spot,dt,moving,p)
    const base=(feet[0].y+feet[1].y)*.5-.34*(feet[0].lift+feet[1].lift)
    if(!state.caught){
      if(!(spot.retreat>0)&&cooldown<=0&&state.roam&&p.offset>(state.afterSunset?2:4)&&!spot.meal&&distance<4.2&&Math.abs(p.y-y)<3&&!document.querySelector('dialog[open]')){
        ctx.clearInput()
        ctx.releaseMouse()
        caught=spot
        state.caught=true
        state.playing=false
        elapsed=0
        eye=group.worldToLocal(camera.position.clone())
        veil.style.pointerEvents='auto'
      }
    }
    const previous=elapsed
    const t=state.caught?Math.min(1,elapsed+=dt/2.5):0
    const bite=spot.meal>0?Math.min(1,(2.4-spot.meal)/1.95):0
    const lift=spot.meal>0?bite*bite*(3-2*bite):t*t*(3-2*t)
    const [skin,moss]=colors[type],dark=0x29251d
    // Stable proportions per patrol, even when the walker changes direction.
    const ultra=state.quality===3,detail=ultra&&distance<45
    const build=ultra?Math.sin(spot.a*7+spot.b):0
    const gait=(feet[1].localZ-feet[0].localZ)*1.75
    const reaction=spot.recoil
    if(reaction&&(reaction.age+=dt)>=reaction.duration)spot.recoil=null
    const wince=spot.recoil&&!state.caught?Math.sin(Math.PI*reaction.age/reaction.duration):0
    const h=1.33+.025*gait*gait-(wince?wince*reaction.duck:0)
    const jaw=lift+.62*wince
    // Offset the blink and breathing cycles by patrol so neighbours never move in unison.
    const phase=detail&&!reduced?state.time+spot.b:0
    const blink=phase&&!lift?Math.max(0,1-Math.abs(phase%(4.6+build)-.14)/.12):0
    const shut=Math.max(wince,blink)
    const scowl=spot.chasing||state.caught?1:0
    const glance=detail&&(spot.chasing||near)&&!reduced?
      .016*((p.x-x)*Math.cos(yaw)-(p.z-z)*Math.sin(yaw))/Math.max(1,distance):0
    start(x,base,z,yaw,4,distance<32)
    ball(skin,0,.82,0,(type===3?.55:.44)+.036*build,.57,.32+.024*build)
    if(ultra){
      // A heavy paunch on the long-nosed troll, a high rocky hump on the cyclops.
      if(type===1)ball(skin,0,.72,.112,.42+.04*build,.383,.32)
      if(type===3)ball(moss,0,1.04,-.21,.538,.43,.292)
    }
    ball(moss,0,1.14,-.16,.47,.34,.27)
    ball(skin,0,h,.17,.355,.34,.33)
    const shaggy=type===0||type===3
    if(type!==1)ball(moss,0,h+.245,.11,.34,.14,.29)
    ball(skin,0,h-.202,.306,.253,.163,.195)
    ball(0x57362e,0,h-.155,.47,.204,.063+.12*jaw,.045)
    const chin=h-.219-.1*jaw
    ball(skin,0,chin,.458,.164,.061,.063)
    if(distance<50){
      // Wisps around the temples, long mossy mantle and wiry crown.
      const tones=shaggy?[0x29352a,0x566348,0x687151,0x414735]:[0x473322,0x896749,0xb49a75,0x66523f]
      for(let i=0;i<(shaggy?127:68);i++){
        const angle=i*2.39996,dx=Math.sin(angle),dz=Math.cos(angle)
        const curl=.5+.5*Math.cos(i*31.3)
        if(type===1&&dz>-.13)continue
        const root=.16+.16*curl
        const from=[dx*root,h+.32-.11*curl,.14+dz*root]
        const fall=dz>.65?.09+.10*curl:.49+.48*curl
        const to=type===2?[dx*(.37+curl*.19),h+.26+.15*curl,.14+dz*.45]:
          [dx*(.42+curl*.09),h+.24-fall,.12+dz*.425]
        strand(tones[i%4],from,to,shaggy?.043:.023)
      }
      if(detail){
        // Gather the same 21 whiskers into bound locks. The roots ride the jaw
        // while the ends lag behind the stride, clear of the belly.
        const sway=reduced?0:.026*gait+.009*Math.sin(phase*2)
        const length=(shaggy?.40:.18)+.044*build
        for(let side=-1;side<=1;side++){
          const u=side*(type===1?.19:.122)+sway
          const v=chin-.045-length*(1-.27*side*side+.07*side*build)
          const depth=type===1?.51:.465
          for(let i=-2;i<=2;i++){
            const root=side*.092+i*.018
            strand(tones[(i+side+4)%4],[root,chin-.028,.477-.23*Math.abs(root)],
              [u+i*.009,v-.026,depth],.032)
          }
          ball(type===3?0x849385:0xb88342,u,v,depth,.05,.022,.044)
          for(const j of [-1,1])strand(tones[2+j],[u+j*.01,v-.012,depth],
            [u+sway+j*.023,v-.09-.019*j*build,depth+.016],.022)
        }
      }else for(let i=-10;i<=10;i++){
        const u=i*.015
        strand(tones[(i+12)%4],[u,h-.272,.394],[u*1.48,h-.35-(shaggy?.36:.095)*Math.cos(i*.128)+.036*Math.sin(i*5),.405],.025)
      }
    }
    ball(0x1b1010,0,h-.16,.492,.182,.032+.13*jaw,.045)
    if(spot.meal>0&&bite<1){
      const scale=1-Math.max(0,(bite-.8)*5),cy=.22+.95*lift,cz=.78-.27*lift
      ball(0xeee6d7,0,cy,cz,.17*scale,.099*scale,.09*scale)
      ball(0x47382f,.163*scale,cy+.04,cz,.06*scale,.055*scale,.061*scale)
      for(const i of [-1,1])limb(0x493b31,[i*.09*scale,cy,cz],[i*.1*scale,cy-.15*scale,cz],.022*scale)
    }
    // Crooked noses and shaggy locks give each silhouette a distinct profile.
    const nose=(type===1?.94:type===2?.75:.64)+.037*build
    const cyclops=ultra&&type===3
    if(cyclops){
      // A low bridge leaves the central eye visible from the trail below.
      limb(skin,[0,h-.013,.39],[0,h-.042,nose],.074)
      ball(skin,0,h-.025,.48,.09,.076,.107)
    }else{
      limb(skin,[0,h+.095,.39],[0,h-.042,nose],.095)
      ball(skin,0,h+.02,.48,.09,.14,.107)
    }
    if(type===0)limb(skin,[0,h-.032,nose],[0,h-.176,nose+.01],.062)
    ball(type===2?0xb86657:skin,0,h-.048,nose,.088,.091,.093)
    if(type===0||type===3){
      for(let i=0;i<22;i++){
        const theta=i*2.4,dx=Math.sin(theta),dz=Math.cos(theta)
        const fringe=cyclops&&dz>.94?.065:dz>.72?.25:.57+.25*Math.sin(i*8)
        limb(i%3?moss:0x576349,[dx*.19,h+.32,.14+dz*.18],
          [dx*.43,h+.22-fringe,.14+dz*.36],.072)
      }
      // Dwarf spruce growing on the ridge of the mountain troll's back.
      if(type===3)for(const k of [-1,0,1]){
        const u=k*.23,v=1.4+.085*Math.sin(k*4)
        limb(dark,[u,1.27,-.21],[u,v+.37,-.21],.015)
        for(let i=0;i<4;i++)ball(0x243e31,u,v+i*.095,-.21,.115-i*.025,.108,.107-i*.024)
      }
    }
    if(type===2){
      ball(0x536443,0,.6,0,.46,.26,.335)
      ball(0x513622,0,.78,0,.446,.059,.342)
      for(let i=-9;i<=9;i++)strand(i%2?moss:0x998270,[i*.032,h+.22,.12],[i*.061,h+.37+.13*Math.cos(i*5),.12],.043)
    }
    for(const s of [-1,1]){
      if(type===2){
        ball(skin,s*.396,h-.055,.18,.218,.23,.213)
        ball(moss,s*.414,h+.087,.15,.227,.147,.23)
        ball(skin,s*.44,h-.14,.29,.155,.117,.12)
        limb(0x613529,[s*.384,h-.127,.398],[s*.533,h-.112,.368],.013)
        for(const j of [-1,1]){
          const u=s*.434+j*.065
          ball(dark,u,h-.016,.379,.045,.049,.022)
          ball(0xd5b477,u,h-.016,.395,.03,.034,.013)
          ball(0x18110e,u+s*.011,h-.016,.406,.017,.023,.01)
          limb(moss,[u-.043,h+.025,.393],[u+.047,h+.032,.387],.019)
        }
        for(let i=0;i<15;i++){
          const u=s*(.33+i*.018)
          strand(moss,[u,h+.136,.21],[u+.08*s,h+.173+.087*Math.cos(i*7),.34],.029)
        }
        limb(0xb86657,[s*.41,h-.046,.34],[s*.66,h-.121,.451],.056)
      }
      if(distance<45){
        ball(skin,s*.227,h-.039,.37,.118,.094,.086)
        for(let i=0;i<4;i++){
          const u=.006*i
          limb(0x674936,[s*.092,h-.012-u*3,.469-u],[s*.226,h+.012-u*3,.43-u],.008)
          limb(skin,[s*.106,h+.176+u*3,.406-u],[s*.232,h+.154+u*3,.34-u],.016)
        }
        // Keep the inner brow hairs above the cyclops’s raised central eye.
        const browBase=cyclops?h+.063:h
        for(let i=0;i<13;i++){
          const u=i/12
          strand(moss,[s*(.047+.145*u),browBase+.134+.04*Math.sin(u*3),.45-.033*u],
            [s*(.098+.194*u),browBase+.13+.061*Math.sin(u*3.5)+.019*Math.sin(17*i),.515-.09*u],.019)
        }
        for(let i=0;i<9;i++){
          const u=.36+.04*i
          strand(moss,[s*u*.72,1.21-i*.031,-.09],[s*u,.94-i*.04,.068],.054)
        }
      }
      // Solve two equal-length leg bones with the knee bending forward.
      const f=feet[s===1?1:0],hip=new Vector3(s*.17,.63,0)
      const axis=new Vector3(f.localX,(f.y-base)/4+.1,f.localZ).sub(hip)
      const span=Math.min(.657,axis.length())
      axis.normalize()
      const bend=new Vector3(0,0,1).addScaledVector(axis,-axis.z).normalize()
      const knee=hip.clone().addScaledVector(axis,span/2)
        .addScaledVector(bend,Math.sqrt(.33**2-span**2/4)).toArray()
      const ankle=hip.clone().addScaledVector(axis,span)
      const fx=ankle.x,foot=ankle.z,level=ankle.y-.1
      const toe=level+Math.max(-.09,Math.min(.09,(f.toeY-f.y)/4))
      limb(skin,hip.toArray(),knee,.17)
      limb(skin,knee,ankle.toArray(),.135)
      ball(skin,...knee,.154,.16,.152)
      limb(skin,[fx,level+.088,foot],[fx,toe+.088,foot+.19],.133)
      ball(skin,fx,level+.07,foot,.152,.094,.14)
      const hand=spot.meal>0?[s*.177,.22+.95*lift,.72-.21*lift]:
        [s*(.52-.29*lift),.53+lift*.61,.13-s*gait*.17+.52*lift]
      const elbow=[s*.55,.81+.17*lift,-.04+.33*lift]
      if(wince){
        const guard=wince*reaction.guard*(s===reaction.side?1:.28)
        hand[0]-=s*.18*guard
        hand[1]+=.63*guard
        hand[2]+=.34*guard
        elbow[0]+=s*.08*guard
        elbow[1]+=.19*guard
      }
      limb(skin,[s*.34,1.12,0],elbow,.157)
      limb(skin,elbow,hand,.133)
      for(let i=0;i<4;i++)ball(moss,s*(.31+i*.04),1.19-i*.039,-.04,.119,.14,.158)
      if(!detail)ball(0x453329,s*.056,h-.08,nose+.048,.024,.021,.029)
      for(let i=0;i<3;i++)limb(moss,[s*.075,h+.165+i*.022,.435],[s*.202,h+.172+i*.022,.362],.009)
      ball(skin,...hand,.16,.175,.15)
      ball(skin,s*.35,h,.14,.107,.155,.065)
      if(detail){
        // Follow the planted feet and the lifting hands through the whole bite.
        ball(skin,knee[0],knee[1],knee[2]+.104,.094,.102,.065)
        ball(skin,fx+s*.104,level+.124,foot,.056,.071,.072)
        ball(skin,...elbow,.161,.154,.163)
        const [hx,hy,hz]=hand
        // Oppose the thumb as the fingers close around the staff or a meal.
        const holding=!spot.meal&&s===1&&(type===0||type===2)
        const curl=holding?1:Math.max(lift,wince,.24*scowl)
        const thumb=hx-s*(.158-.045*curl)
        limb(skin,[hx-s*.098,hy+.047,hz+.044],[thumb,hy-.061,hz+.119+.033*curl],.066)
        ball(0xb69875,thumb,hy-.062,hz+.17+.033*curl,.036,.035,.016)
        for(let j=-1;j<=1;j++){
          // Broad inner toe and shorter outer digits, mirrored across the stance.
          const tx=fx+s*j*.089,tz=foot+.228-j*.014,r=.05-j*.007
          ball(skin,tx,toe+.055,tz,r,.063-j*.005,.085-j*.006)
          ball(0xcab08a,tx,toe+.067,tz+.078,r*.72,.055,r*.49,1.94)
          const knuckle=hx+s*j*.079
          const joint=[knuckle,hy-.164+.035*curl+.013*j*j,hz+.103+.033*curl]
          const tip=[knuckle+s*j*.012*(1-curl),joint[1]-.067+.041*curl,joint[2]-.069*curl]
          limb(skin,[knuckle,hy-.064,hz+.092],joint,.05-.004*j)
          limb(skin,joint,tip,.045-.004*j)
          ball(0xbfa37d,tip[0],tip[1]-.018,tip[2]+.032,.029,.056,.02,2.95+.75*curl)
        }
        // Flared nostrils, jowls and uneven raised spots around the cheekbone.
        const flare=.004*Math.sin(phase*3)+.007*scowl
        ball(skin,s*(.071+flare),h-.057,nose-.006,.057,.053,.061)
        ball(dark,s*(.077+flare),h-.086,nose+.036,.027+flare,.016,.023)
        limb(skin,[s*.061,h-.021,nose+.041],[s*(.108+flare),h-.064,nose+.028],.016)
        // Folded ear rim, recessed concha and a fleshy lobe.
        const earX=type===1?.417:.37,earY=h+(type===1?.032:0)
        const inside=shaggy?0x494135:0x693f32
        ball(inside,s*earX,earY,.197,.062,.101,.021)
        limb(skin,[s*(earX-.034),earY+.064,.216],[s*(earX+.057),earY+.113,.187],.032)
        limb(skin,[s*(earX+.053),earY+.108,.193],[s*(earX+.043),earY-.059,.208],.024)
        ball(skin,s*earX,earY-.096,.194,.049,.058,.036)
        ball(skin,s*(earX-.028),earY-.025,.218,.025,.042,.019)
        ball(skin,s*.192,h-.039,.408,.104,.078,.061)
        limb(skin,[s*.114,h-.067,.47],[s*.193,h-.159-.034*jaw,.445],.027)
        ball(skin,s*.191,h-.132,.365,.104,.128,.087)
        for(let j=0;j<3;j++){
          const r=.014+.006*Math.sin(spot.a+j*4+s)
          ball(moss,s*(.218+j*.029),h-.037+.024*Math.sin(j*3.6+s),.451-.005*j,r,r,r)
        }
        if(shaggy){
          // Lichen shelves on the shoulders.
          for(let j=0;j<5;j++){
            const u=.35+.046*j
            ball(j%2?0x89904d:0x667345,s*u,1.25-.035*j,.097,.076,.027,.068)
          }
        }else if(type===1){
          limb(skin,[s*.409,h+.118,.141],[s*.558,h+.235,.112],.056)
          ball(skin,s*.421,h-.117,.139,.065,.076,.048)
        }else{
          tooth(0xdcc590,s*.457,h-.144,.383,.012,.054,.013)
        }
      }
      if(!detail)for(let j=-1;j<=1;j++){
        ball(skin,fx+j*.082,toe+.055,foot+.225,.047,.064,.082)
        ball(0xbba081,fx+j*.082,toe+.072,foot+.284,.033,.032,.029)
        ball(skin,hand[0]+j*.07,hand[1]-.128,hand[2]+.055,.049,.112,.064)
      }
      if(type===1){
        ball(skin,s*.408,h+.032,.12,.128,.18,.057)
        ball(0x693f32,s*.417,h+.032,.16,.078,.121,.027)
      }
      if(!spot.meal&&s===1&&(type===0||type===2)){
        const grip=[hand[0],hand[1],hand[2]+.08]
        const tip=[grip[0]+.09,1.42,grip[2]-.16]
        const u=.63,v=grip[2]+.15
        const baseY=(ground(x+4*(u*Math.cos(yaw)+v*Math.sin(yaw)),z+4*(v*Math.cos(yaw)-u*Math.sin(yaw)))-base)/4
        limb(0x553620,[u,baseY,v],grip,.055)
        limb(0x694629,grip,tip,.064)
        limb(0x553620,tip,[tip[0]-.066,1.57,tip[2]+.04],.075)
        limb(0x694629,tip,[tip[0]+.142,1.52,tip[2]],.035)
        // Keep the bindings on the shaft even when the hand rises above chest height.
        for(let i=0;i<4;i++){
          const along=.2+i*.035,offset=along*(tip[1]-grip[1])
          ball(0xc49659,grip[0]+.09*along,grip[1]+offset,grip[2]-.16*along,.072,.02,.072)
        }
      }
      if(type!==3||s===1){
        const e=type===3?0:s*.139,eyeY=h+(cyclops?.12:.073)
        if(detail){
          const size=cyclops?1.23:1,iris=e+glance-s*(cyclops?0:.005)
          const down=eyeY-.008-.008*lift
          ball(dark,e,eyeY,.459,.101*size,.083*size,.054)
          ball(skin,e,eyeY-.059*size,.481,.087*size,.03,.033)
          ball(0xe4d6b5,e,eyeY,.493,.067*size,.058*size,.038)
          ball(0x4e321b,iris,down,.521,.044*size,.044*size,.017)
          const irisColor=cyclops?0xde9231:type===0?0x819553:type===2?0x669187:0xb77425
          ball(irisColor,iris,down,.529,.038*size,.038*size,.014)
          // A warm inner ring surrounds a pupil that widens in low light.
          const pupil=(.018+.009*state.darkness)*size
          ball(0xae7736,iris,down,.536,pupil+.005,pupil*1.12+.005,.009)
          ball(0x100e09,iris,down,.54,pupil,pupil*1.12,.009)
          const lower=eyeY-(.058-.013*shut-.005*scowl)*size
          ball(0x89594a,e,lower+.004*size,.519,.072*size,.014*size,.024)
          ball(skin,e,lower-.009*size,.521,.081*size,.021*size,.027)
          if(state.darkness>.05){
            const r=.041*size*(1-shut)
            if(r>.001)glow(scowl?0xff6827:0xeaa047,iris,down,.548,r,r*.98,.009)
          }
          ball(0xfff8dc,iris-.013*size,down+.012*size,.547,.008*size,.006*size,.004)
          ball(0xe3d4af,iris+.014*size,down-.009*size,.546,.003*size,.003*size,.002)
          ball(skin,e,eyeY+(.067-.069*shut-.009*scowl)*size,.531,.079*size,(.021+.041*shut)*size,.035)
        }else{
          ball(dark,e,eyeY+.004,.457,.098,.083,.043)
          ball(type===3?0xffef9e:0xedbd6d,e,eyeY,.493,.062,.055,.035)
          if(cyclops){
            // Aim the iris slightly downward at the walker below the brow.
            ball(0x94611e,e,eyeY-.009,.522,.039,.038,.018)
            ball(0x171409,e,eyeY-.013,.537,.024,.028,.012)
          }else if(type!==3){
            ball(0x593a20,e,eyeY,.522,.044,.045,.019)
            ball(0x100e09,e,eyeY,.536,.031,.036,.013)
          }
          if(state.darkness>.05){
            const r=.041
            glow(spot.chasing?0xff5725:0xe88936,e,eyeY,type===3&&!cyclops?.525:.549,r,r*.98,.009)
          }
          ball(0xfff8dc,e-.014,eyeY+(cyclops?.003:.018),type===3&&!cyclops?.527:.547,.012,.012,.006)
        }
      }
      if(!detail&&wince>.25&&(type!==3||s===1))ball(skin,type===3?0:s*.139,h+(cyclops?.12:.073)+.07*(1-wince),.544,.095,.058*wince,.027)
      if(detail){
        const brow=h+(cyclops?.21:.139)-.024*scowl-.018*wince+.009*s*build
        const inner=cyclops?.014:.067
        limb(moss,[s*inner,brow,.516],[s*.245,h+.175,.407],.048)
        for(let i=0;i<3;i++)strand(moss,[s*(inner+i*.037),brow+.015,.545],
          [s*(.17+i*.045),brow+.056+.013*i,.473-i*.025],.022)
      }else limb(moss,[s*.05,h+(cyclops?.19:.1),.48],[s*.23,h+.16,.415],.048)
      const rootX=s*.112
      ball(0x613c31,rootX,chin+.019,.505,.043,.028,.033)
      const tusk=.095+.008*s+.008*(type===3)+(ultra?.022*s*build:0)
      tooth(0xe1d1ad,rootX,chin+.007,.511,.021,tusk,.022)
      if(!detail)for(let j=-1;j<=1;j++)ball(0xb69875,hand[0]+j*.07,hand[1]-.167,hand[2]+.105,.031,.043,.014)
    }
    if(state.caught){
      const front=d=>group.localToWorld(new Vector3(x+d*Math.sin(yaw),base+4*(h-.16),z+d*Math.cos(yaw)))
      if(!reduced){
        camera.position.copy(group.localToWorld(eye.clone())).lerp(front(2.14),lift)
        camera.lookAt(front(1.75))
        camera.updateMatrixWorld()
      }
      veil.style.opacity=String(Math.min(1,Math.max(0,(t-.58)/.32)))
      if(previous<.82&&t>=.82)ctx.crunch?.()
      if(t===1&&!choice.open)choice.showModal()
    }
  }
  return {update,dispose(){ammo.dispose();choice.remove();veil.remove()}}
}
