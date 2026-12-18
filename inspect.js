import * as T from './vendor/three.module.min.js'

const cache=new Map()
function load(name){
  if(!cache.has(name))cache.set(name,fetch('./'+name).then(async r=>{
    if(!r.ok)throw Error(name)
    return name.endsWith('.bin')?new Uint16Array(await r.arrayBuffer()):r.json()
  }).catch(err=>{cache.delete(name);throw err}))
  return cache.get(name)
}

// Bilinear interpolation of a 2 km grid transformed from ETRS89 / UTM 32N.
function coordinates(grid,x,y){
  const i=Math.min(22,Math.max(0,Math.floor(x/2000))),j=Math.min(18,Math.max(0,Math.floor(y/2000)))
  const u=x/2000-i,v=y/2000-j
  return [0,1].map(k=>{
    const row=n=>grid[n][i][k]*(1-u)+grid[n][i+1][k]*u
    return row(j)*(1-v)+row(j+1)*v
  })
}
function inside(ring,x,y){
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j]
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
  }
  return hit
}
function locality(towns,places,x,y,nb){
  for(const [name,parts] of Object.entries(towns)){
    if(parts.some(([rim,...holes])=>inside(rim,x,y)&&!holes.some(h=>inside(h,x,y))))return (nb?'i ':'in ')+name
  }
  let nearest='',distance=1600
  for(const name of ['Gilja','Byrkjedal','Jørpeland','Lysebotn','Forsand','Flørli','Dirdal','Frafjord','Helle','Lauvvik','Høle','Songesand','Bratteli','Håheller','Oanes','Høllesli','Fossmork','Kallali']){
    const [a,b]=places[name],d=Math.hypot(x-a,y-b)
    if(d<distance){nearest=name;distance=d}
  }
  return nearest?(nb?'nær ':'near ')+nearest:''
}

// Pick the same split, terrain-draped segments the line renderer submitted.
function nearest(layer,point,camera,px,py,radius){
  if(!layer.line.visible)return null
  const {attributes:g,userData}=layer.line.geometry
  const a=new T.Vector3(),b=new T.Vector3()
  const metres=2000*camera.right/camera.zoom/innerWidth
  const limit=Math.max(12,metres*radius*4)
  const s=layer.line.scale.y
  let best=radius,id=-1
  for(let i=0;i<g.startPoint.count;i++){
    a.fromBufferAttribute(g.startPoint,i)
    b.fromBufferAttribute(g.endPoint,i)
    if(Math.abs(point.x-a.x)>limit/1000+Math.abs(a.x-b.x)||Math.abs(point.z-a.z)>limit/1000+Math.abs(a.z-b.z))continue
    a.y*=s;b.y*=s
    a.project(camera);b.project(camera)
    const dx=(b.x-a.x)*innerWidth/2,dy=(a.y-b.y)*innerHeight/2
    const x=px-(a.x+1)*innerWidth/2,y=py-(1-a.y)*innerHeight/2
    const t=T.MathUtils.clamp((x*dx+y*dy)/(dx*dx+dy*dy||1),0,1)
    const d=Math.hypot(x-dx*t,y-dy*t)
    if(d<best){best=d;id=userData.feature[i]}
  }
  return id<0?null:{id,d:best,record:layer.data[id]}
}

const sample=document.createElement('canvas')
sample.width=sample.height=1
const ctx=sample.getContext('2d',{willReadFrequently:true})
function waterAt(shore,quay,x,y){
  const quayArea=x>35400&&x<36800&&y>6900&&y<8100&&quay.value.image.width>1
  if(Math.abs(x-14079)<11&&Math.abs(y-29876)<41||
     Math.abs(x-14128)<17&&Math.abs(y-30505)<2.7||
     Math.abs(x-14141+.37*Math.max(0,y-30505))<15&&Math.abs(y-30511)<83)return false
  const image=quayArea?quay.value.image:shore.image
  const u=quayArea?x-35400:x/12.5,v=quayArea?y-6900:y/12.5
  ctx.drawImage(image,Math.round(u),Math.round(v),1,1,0,0,1,1)
  return ctx.getImageData(0,0,1,1).data[0]>=128
}

export function inspectMap(canvas,camera,controls,active,roads,shore,quay,places,origin){
  const pane=document.querySelector('#inspect'),content=pane.querySelector('div')
  let press,version=0
  function close(){pane.hidden=true;version++}
  pane.querySelector('button').onclick=close
  controls.addEventListener('change',close)
  addEventListener('keydown',e=>{if(e.key==='Escape')close()})
  addEventListener('resize',close)
  document.addEventListener('pointerdown',e=>{if(!pane.contains(e.target))close()},true)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{press=e.isPrimary?e:null},true)
  canvas.addEventListener('pointercancel',()=>{press=null})
  canvas.addEventListener('pointermove',e=>{if(press&&Math.hypot(press.clientX-e.clientX,press.clientY-e.clientY)>5)press=null})
  canvas.addEventListener('pointerup',e=>{
    if(!press||press.pointerId!==e.pointerId||!controls.enabled)return
    const right=press.button===2||press.ctrlKey
    press=null
    if(!right&&!roads.layers[1].line.visible)return
    show(e.clientX,e.clientY,right,e.pointerType==='touch').catch(console.warn)
  })
  async function show(px,py,right,touch){
    const request=++version,mesh=active(),detail=!!mesh.userData.coords
    const ray=new T.Raycaster()
    camera.updateMatrixWorld()
    mesh.updateMatrixWorld()
    ray.setFromCamera(new T.Vector2(2*px/innerWidth-1,1-2*py/innerHeight),camera)
    const objects=mesh.userData.tiles
    const hit=ray.intersectObjects(objects,false)[0]
    if(!hit)return
    const {point}=hit,{width,height}=mesh.geometry.parameters
    const [west,north]=origin(mesh)
    const bridge=mesh.userData.bridge
    const deck=right&&bridge?.parent.visible&&ray.intersectObject(bridge,false)[0]
    const onBridge=deck&&deck.distance<hit.distance
    const location=onBridge?deck.point:point
    const x=(west+location.x+width/2)*1000,y=(north+location.z+height/2)*1000
    let elevation=point.y*1000/mesh.scale.y
    if(onBridge){
      ray.set(new T.Vector3(location.x,10,location.z),new T.Vector3(0,-1,0))
      const ground=ray.intersectObjects(objects,false)[0]
      if(ground)elevation=ground.point.y*1000/mesh.scale.y
    }
    let water=detail?elevation<.3:waterAt(shore,quay,x,y)
    if(mesh.userData.water){
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.drawImage(mesh.userData.water.image,Math.floor(x-west*1000),Math.floor(y-north*1000),1,1,0,0,1,1)
      water=ctx.getImageData(0,0,1,1).data[0]>=128
    }
    const trail=nearest(roads.layers[1],point,camera,px,py,touch?11:6)
    if(!right&&!trail)return
    let road=right&&nearest(roads.layers[0],point,camera,px,py,7)
    if(onBridge&&roads.layers[0].data){
      const id=roads.layers[0].data.findIndex(r=>r[2]&&r[3][0]===3799&&r[3][1]===20637)
      if(id>=0)road={id,d:0,record:roads.layers[0].data[id]}
    }
    const nb=document.documentElement.lang==='nb',t=(en,no)=>nb?no:en
    pane.querySelector('button').setAttribute('aria-label',t('Close','Lukk'))
    const rows=[]
    let title=t('Map location','Kartpunkt')
    const data=await load('locations.json?v=2')
    const [lon,lat]=coordinates(data.grid,x,y)
    const place=locality(data.towns,places,x,y,nb)
    if(trail&&(!road||trail.d<=road.d)){
      const routes=await load('trail-info.json')
      const [names,ids,operators,mark]=routes[trail.id]||[[],[],[]]
      title=names.join(' · ')||(trail.id>=routes.length?'Røssdalen':t('Walking path','Tursti'))
      if(ids.length)rows.push(ids.join(' · '))
      if(operators.length)rows.push(operators.join(' · '))
      if(mark==='JA'||mark==='NEI')rows.push(mark==='JA'?t('Marked trail','Merket sti'):t('Unmarked trail','Umerket sti'))
      const p=trail.record
      let length=0
      for(let i=2;i<p.length;i+=2)length+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
      rows.push(t('Mapped segment','Kartlagt strekning')+' · '+(length<1000?Math.round(length)+' m':(length/1000).toFixed(2)+' km'))
      rows.push(trail.id<routes.length?'Kartverket · Turrutebasen':'© OpenStreetMap')
    }else if(road){
      const [name,ref,id]=(await load('road-info.json?v=2'))[road.id]
      title=[name,ref].filter(Boolean).join(' · ')||t('Unnamed road','Vei uten navn')
      const [kind,surface,bridge]=road.record
      const types={primary:'Hovedvei',secondary:'Sekundærvei',tertiary:'Lokalvei',residential:'Boligvei',unclassified:'Lokalvei',service:'Adkomstvei',track:'Traktorvei',living_street:'Gatetun'}
      const surfaces={gravel:'grus',asphalt:'asfalt',paved:'fast dekke',dirt:'jord',unpaved:'uten fast dekke'}
      rows.push([nb?types[kind]||kind:kind.replaceAll('_',' '),surface==='unknown'?'':nb?surfaces[surface]||surface:surface,bridge?t('Bridge','Bru'):''].filter(Boolean).join(' · '))
      rows.push('© OpenStreetMap · '+id)
    }
    if(water){
      const i=Math.floor((lon-6)*960),j=Math.floor((59.16041666666666-lat)*960)
      let metres=0,source=''
      if(elevation<2&&i>=0&&j>=0&&i<826&&j<365){
        metres=(await load('depth.bin'))[j*826+i]
        source='EMODnet'
      }else{
        for(const [name,left,top,grid] of await load('lake-depths.json')){
          metres=grid[Math.floor((y-top)/10)]?.[Math.floor((x-left)/10)]
          if(metres){source=name+' · NVE';break}
        }
      }
      rows.push(metres?t('Estimated depth','Anslått dybde')+' · ≈ '+metres+' m':t('Water depth unavailable','Vanndybde ikke tilgjengelig'))
      if(metres)rows.push(source+t(' · Not for navigation',' · Ikke til navigasjon'))
    }else rows.push(t('Elevation','Høyde')+' · '+Math.round(elevation)+t(' m above sea level',' moh.'))
    if(request!==version)return
    content.replaceChildren()
    function add(tag,text){
      const el=document.createElement(tag)
      el.textContent=text
      content.append(el)
    }
    add('strong',title)
    if(place)add('em',place)
    for(const row of rows)add('p',row)
    add('code',lat.toFixed(5)+'° N  '+lon.toFixed(5)+(nb?'° Ø':'° E'))
    if(right){
      const link=document.createElement('a')
      link.href='https://www.google.com/maps/search/?api=1&query='+lat.toFixed(7)+','+lon.toFixed(7)
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.textContent=t('Open in Google Maps','Åpne i Google Maps')+' ↗'
      content.append(link)
    }
    pane.hidden=false
    pane.style.left=Math.max(8,Math.min(px+12,innerWidth-pane.offsetWidth-8))+'px'
    pane.style.top=Math.max(8,py+pane.offsetHeight+18>innerHeight?py-pane.offsetHeight-10:py+10)+'px'
  }
}
