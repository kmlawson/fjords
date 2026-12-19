// Keep legacy links with numeric time and weather readable.
const conditions=['clear','partly-cloudy','overcast','rain','snow','fog','light-rain','heavy-rain','whiteout']
// Trail distance is in metres. Free roam uses tile-local metres instead.
export function readWalk(hash){
  if(!hash.startsWith('#walk=')||hash.length>160)return
  const [pose,...options]=hash.slice(6).split('&')
  const [mode,...fields]=pose.split(',')
  const params=new URLSearchParams(options.join('&'))
  if(fields.length===7){
    const date=params.get('date')
    if(!date?.endsWith('Z'))return
    // A stray letter copied after the final option shouldn't discard the pose.
    const weather=params.get('weather')||''
    const preset=conditions.findIndex(name=>weather.startsWith(name)&&/^[a-z]?$/i.test(weather.slice(name.length)))
    fields.push(String(Date.parse(date)/1000),String(Math.max(0,preset)))
  }
  if(!['trail','roam'].includes(mode)||fields.length!==9||fields.some(v=>!v.trim()||!Number.isFinite(+v)))return
  const [d,x,z,direction,yaw,pitch,pace,seconds,weather]=fields.map(Number)
  if(d<0||d>50000||x<0||z<0||x>10000||z>10000||Math.abs(direction)!==1||
    Math.abs(yaw)>3.142||Math.abs(pitch)>1.571||![1,2,5,10,25,50].includes(pace)||
    seconds<0||seconds>253402214400||!Number.isInteger(weather)||weather<0||weather>8)return
  const zoom=Number(params.get('zoom'))
  return {mode,d,x,z,direction,yaw,pitch,pace,seconds,weather,seasonal:weather<8&&/^1[a-z]?$/i.test(params.get('mix')),zoom:zoom>=1&&zoom<=10?zoom:1}
}

export function shareWalk(ctx){
  const {state:s,root}=ctx
  const speed=root.querySelector('.speed select')
  let previous,lastWrite=-Infinity
  function sample(force=false){
    if(s.fall||s.caught||s.web?.pull)return
    const p=s.roam
    const yaw=Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw))
    const hash='#walk='+[p?'roam':'trail',p?0:s.d.toFixed(3),p?p.x.toFixed(3):0,p?p.z.toFixed(3):0,
      s.direction,yaw.toFixed(5),!p&&s.pitch===s.autoPitch?0:s.pitch.toFixed(5),
      speed.value].join(',')+'&date='+new Date(s.seconds*1000).toISOString().replace('.000Z','Z')+'&weather='+conditions[s.weather]+
      (s.seasonal?'&mix=1':'')+(ctx.camera.zoom>1?'&zoom='+ctx.camera.zoom.toFixed(3):'')
    const settled=hash===previous
    previous=hash
    if(hash===location.hash||(!force&&!settled&&performance.now()-lastWrite<5000))return
    history.replaceState(history.state,'',hash)
    lastWrite=performance.now()
  }
  const flush=()=>sample(true)
  flush()
  const timer=setInterval(sample,400)
  window.addEventListener('blur',flush)
  window.addEventListener('pagehide',flush)
  return {dispose(){
    clearInterval(timer)
    window.removeEventListener('blur',flush)
    window.removeEventListener('pagehide',flush)
  }}
}
