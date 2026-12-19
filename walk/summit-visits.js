// Keep the same trail traveller through arrival, rest and the return trip.
// Build the timetable ahead of the camera, including people who arrived
// before the walk opened, so jumping to a viewpoint needs no warm-up.
export function visits(ctx,draw){
  const {state,site,at,length,ground}=ctx
  const west=site==='preikestolen',end=at(length),gate=length-3
  const regular=west?3:2
  const spots=west?
    [[-5,2],[-7,2],[-3,2],[-1,2],[-9,2],[-4,4],[-6,4],[-8,4],[-2,4],[0,4],
      [-5,6],[-7,6],[-3,6],[-1,6],[-9,6],[1,6]]:
    [[2,5],[4,6],[2,7],[4,8],[2,9],[4,10],[2,11],[4,12],[2,13],[4,14]]
  const seats=spots.map(([x,z],i)=>({
    x:end.x+x,z:end.z+z,yaw:(west?1.02:3.04)+.19*Math.sin(i*4),free:-Infinity
  })).filter(({x,z})=>{
    const y=ground(x,z)
    for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5){
      if(Math.abs(ground(x+i,z+j)-y)>.75)return false
    }
    return true
  })
  const people=[]
  let built=-Math.ceil(length/1.08)-1200
  function trail(d,sign,lane){
    const p=at(d),a=at(d-sign*.85),b=at(d+sign*.85)
    const yaw=Math.atan2(b.x-a.x,b.z-a.z)
    let dx=Math.cos(yaw)*lane,dz=-Math.sin(yaw)*lane
    if(Math.abs(ground(p.x+dx,p.z+dz)-p.y)>.66){dx*=.62;dz*=.62}
    return {x:p.x+dx,z:p.z+dz,yaw}
  }
  const exit=trail(gate,-1,.81)
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  function leave(person,t){
    person.rise=t
    person.leave=t+3.6
    person.down=person.leave+distance(person.seat,exit)
  }
  function reserve(person){
    const {arrival:t,id,lane}=person
    // The longest-resting visitor gives up their place. A group arriving
    // together can use the outer rows without displacing new arrivals.
    let seat
    for(const s of seats){
      if(s.free<=t&&(!seat||s.free<seat.free))seat=s
      if(s===seats[regular-1]&&seat)break
    }
    // If every place is reserved, extend the photo stop until one frees up.
    seat??=seats.reduce((a,b)=>a.free<b.free?a:b)
    const ready=Math.max(t,seat.free)
    if(seat.guest)leave(seat.guest,ready+.45)
    const i=seats.indexOf(seat)
    const entry=trail(gate,1,lane)
    const photo={x:seat.x+Math.sin(seat.yaw)*1.12,z:seat.z+Math.cos(seat.yaw)*1.12,yaw:seat.yaw}
    const snap=t+distance(entry,photo)
    const settle=Math.max(ready+7,snap+3.2+id%3)
    Object.assign(person,{seat,entry,photo,snap,settle,down:Infinity,rise:Infinity,leave:Infinity})
    seat.free=settle+22
    if(i<regular)seat.guest=person
    else{
      leave(person,settle+40+id%27)
      seat.free=person.leave+3
    }
    people.push(person)
  }
  function extend(until){
    const incoming=[]
    function stream(offset,spacing,pace,runner){
      const gap=runner?(west?spacing:spacing*2):west?115:255
      for(let i=Math.floor((gate-offset-pace*until-32)/gap);i<=(gate-offset-pace*built)/gap;i++){
        const party=!runner&&(i-2)%11===0
        const count=party?(west?8+Math.abs(i)%5:4+Math.abs(i)%3):1
        let d=offset+i*gap
        for(let j=0;j<count;j++){
          if(j)d-=1.91+.44*Math.sin(i+3.8*j)
          const arrival=(gate-d)/pace
          if(arrival<built||arrival>=until)continue
          const id=runner?offset:party?100+Math.abs(i)*19+j:Math.abs(i*2+1)
          const lane=runner?(offset===568?-.43:.44):party?.68+.12*Math.sin(j*7.6):.81
          // Give companions the same priority so most groups stay together.
          const rank=(Math.imul(i,1640531527)+(runner?1729345*offset:0))>>>0
          incoming.push({arrival,id,lane,runner,pace,rank})
        }
      }
    }
    stream(39,0,.91,0)
    stream(190,830,2.95,1)
    stream(565,1050,2.2,2)
    stream(568,1050,2.2,2)
    incoming.sort((a,b)=>a.arrival-b.arrival).forEach(reserve)
    built=until
  }
  function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
  function turn(a,b,k){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k}
  // Sample the actual timetable, including runners and large parties.
  // Keep slow changes outside the visible stretch so nobody vanishes
  // while posing, packing up or walking past the camera.
  let lastMix,lastTime=-Infinity,lastClock
  function traffic(now){
    const mix=Math.round(100*(state.outboundShare??.5))/100
    const jump=lastClock===undefined||Math.abs(state.seconds-lastClock)>120
    if(!jump&&mix===lastMix&&now-lastTime<30){
      lastClock=state.seconds
      return
    }
    const up=[],back=[]
    for(const p of people){
      if(p.arrival>now&&p.arrival-now<=gate/p.pace)up.push(p)
      if(p.down<=now&&now-p.down<=gate/1.08)back.push(p)
    }
    const total=Math.floor(Math.min(up.length/mix,back.length/(1-mix),(up.length+back.length)*.75))
    const outbound=Math.round(total*mix)
    for(const list of [up,back]){
      const target=list===up?outbound:total-outbound
      list.sort((a,b)=>a.rank-b.rank)
      for(let i=0;i<list.length;i++){
        const p=list[i]
        const d=gate-(list===up?(p.arrival-now)*p.pace:(now-p.down)*1.08)
        if(!jump&&lastMix!==undefined&&Math.abs(d-state.d)<110&&p.show!==undefined)continue
        p.show=i<target
      }
    }
    lastMix=mix
    lastClock=state.seconds
    lastTime=now
  }
  return here=>{
    const now=state.time
    if(built<now+length/.91+2){
      extend(Math.ceil(now+length/.91)+900)
      while(people[0]?.down<now-length/1.08-10)people.shift()
    }
    traffic(now)
    for(const p of people){
      if(p.show===false)continue
      const {id,arrival,down,runner,seat,entry,photo,snap,settle,rise,leave}=p
      if(now<arrival||now>=down){
        const up=now<arrival,pace=up?p.pace:1.08
        const d=gate-(up?arrival-now:now-down)*pace
        if(d<0||Math.abs(d-state.d)>105)continue
        const a=trail(d,up?1:-1,up?p.lane:.81)
        draw(id,a.x,a.z,a.yaw,now*pace,runner)
        continue
      }
      if(distance(end,here)>120)continue
      const walk=(a,b,t,duration)=>{
        const k=Math.min(1,t/duration),yaw=Math.atan2(b.x-a.x,b.z-a.z)
        const facing=turn(turn(a.yaw,yaw,smooth(t/.45)),b.yaw,smooth((t-duration+.5)/.5))
        draw(id,a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k,facing,now,runner)
      }
      if(now<snap)walk(entry,photo,now-arrival,snap-arrival)
      else if(now<settle){
        const camera=smooth((now-snap)/.65)*smooth((settle-now)/.65)
        draw(id,photo.x,photo.z,photo.yaw,null,runner,{camera})
      }else if(now<settle+1.2)walk(photo,seat,now-settle,1.2)
      else if(now<leave){
        const blanket=!runner&&id%3!==0&&id%11!==5
        const elapsed=now-settle-1.2
        const sit=smooth((elapsed-(blanket?1.55:0))/1.35)*(1-smooth((now-rise)/1.5))
        // Reverse the packing motion on arrival so the rug comes out of the bag.
        const fold=1-smooth((elapsed-.8)/.95)+smooth((now-rise-.85)/1.35)
        const stow=1-smooth(elapsed/.8)+smooth((now-rise-2.2)/1.22)
        draw(id,seat.x,seat.z,seat.yaw,null,runner,{sit,fold,stow,blanket})
      }else walk(seat,exit,now-leave,down-leave)
    }
  }
}
