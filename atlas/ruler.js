import {Vector3} from '../vendor/three.module.min.js'

export function ruler(camera,controls,active){
  const bar=document.createElement('aside')
  bar.id='ruler'
  bar.hidden=true
  bar.innerHTML='<output aria-live="polite"></output><button type="button">×</button>'
  const line=document.createElementNS('http://www.w3.org/2000/svg','svg')
  line.id='rulerLine'
  line.setAttribute('aria-hidden','true')
  line.innerHTML='<line stroke="#123c35" stroke-width="5"/><line stroke="#fff5ba" stroke-width="2.5" stroke-dasharray="7 4"/><circle r="6"/><circle r="6"/>'
  document.body.append(line,bar)
  const output=bar.firstChild
  const t=(a,b)=>document.documentElement.lang==='nb'?b:a
  let points=[],mesh,profile
  function close(){
    bar.hidden=true
    points=[]
    line.style.display='none'
    profile?.remove()
    document.body.classList.remove('measuring')
  }
  bar.lastChild.onclick=close
  addEventListener('keydown',e=>{if(e.key==='Escape')close()})
  function project(){
    if(bar.hidden)return
    if(mesh!==active())return close()
    camera.updateMatrixWorld()
    const p=points.map(({x,y,z})=>{
      const v=new Vector3(x,y*mesh.scale.y,z).project(camera)
      return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
    })
    for(let i=0;i<2;i++){
      const [x,y]=p[i]||[0,0]
      const circle=line.children[i+2]
      circle.style.display=p[i]?'':'none'
      circle.setAttribute('cx',x)
      circle.setAttribute('cy',y)
      for(const l of [line.children[0],line.children[1]]){
        l.style.display=p[1]?'':'none'
        l.setAttribute('x'+(i+1),x)
        l.setAttribute('y'+(i+1),y)
      }
    }
  }
  controls.addEventListener('change',project)
  addEventListener('resize',project)
  function start(a){
    close()
    mesh=active()
    bar.hidden=false
    line.style.display='block'
    bar.querySelector('button').ariaLabel=t('Close ruler','Lukk måling')
    document.body.classList.add('measuring')
    output.textContent=t('Select a start point','Velg startpunkt')
    if(a)pick(a)
  }
  function pick(p){
    if(mesh!==active())return close()
    if(points.length===2){
      points=[]
      profile?.remove()
    }
    points.push({x:p.x,y:p.y/mesh.scale.y,z:p.z})
    const [a,b]=points
    output.textContent=t('Select end point','Velg sluttpunkt')+' · '+Math.round(a.y*1000)+' m'
    project()
    if(!b)return
    const d=1000*Math.hypot(a.x-b.x,a.z-b.z),dy=Math.round(b.y*1000)-Math.round(a.y*1000)
    const format=n=>n>=1000?(n/1000).toFixed(2)+' km':Math.round(n)+' m'
    output.textContent=t('Distance ','Avstand ')+format(d)+' · '+t('Elevation change ','Høydeforskjell ')+(dy>0?'+':'')+dy+' m'
    const dest=profile=document.createElement('div')
    bar.append(dest)
    import('./f2.js').then(m=>{if(dest.isConnected)m.profile(dest,mesh,a,b,document.documentElement.lang==='nb')}).catch(console.warn)
  }
  document.querySelector('#measure').onclick=()=>{
    document.querySelector('footer details').open=false
    if(bar.hidden)start()
    else close()
  }
  return {start,pick,project,get enabled(){return !bar.hidden}}
}
