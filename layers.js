import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js'

// Kartverket SSR representative points in metres from the regional NW corner.
const places={
  Preikestolen:[9382,14033], Kjerag:[32096,11126], Lysebotn:[36138,7405],
  Jørpeland:[1135,9680], Flørli:[23212,11553], Røssdalen:[18291,21711], Forsand:[4230,23106],
  Dirdal:[8301,30998], Frafjord:[15573,30298], Helle:[6591,27693],
  Lauvvik:[1375,24186], Høle:[-1308,23724],
  Songesand:[17319,10934], Kjeragbolten:[32881,9702], Øygardsstølen:[36394,8501],
  Hatten:[5711,16932], Jenafjell:[39034,5772], Bratteli:[13861,10892],
  Håheller:[28372,8765], Oanes:[2442,22797], Høllesli:[3955,19449],
  Fossmork:[12728,15359], Kallali:[21359,12104]
}
export function labels(camera){
  const layer=document.querySelector('#tags')
  const tags=Object.entries(places).map(([name,coords])=>{
    const el=document.createElement('span')
    el.textContent=name
    if(coords[0]<0){
      el.className='beyond'
      el.textContent+=' · 1.3 km'
    }
    layer.append(el)
    return {el,coords}
  })
  return (mesh,visible)=>{
    layer.hidden=!visible
    if(!visible)return
    const occupied=Array.from(document.querySelectorAll('header,#places,nav,footer'),el=>el.getBoundingClientRect())
    const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
    const [west,north]=origin(mesh)
    const positions=mesh.geometry.attributes.position
    const point=new T.Vector3()
    const small=innerWidth<600
    camera.updateMatrixWorld()
    for(const [i,{el,coords}] of tags.entries()){
      el.hidden=true
      if(width>1&&i>=(small?5:8)&&camera.zoom<(i<13?(small?1.65:1.2):2))continue
      const beyond=coords[0]<0
      const x=Math.max(0,coords[0])/1000-west,y=coords[1]/1000-north
      if(x<0||y<0||x>=width||y>=height)continue
      const u=x*w/width,v=y*h/height
      const k=Math.floor(v)*(w+1)+Math.floor(u)
      const fx=u%1,fy=v%1
      const z=j=>positions.getY(k+j)
      const elevation=z(0)+(z(1)-z(0))*fx+(z(w+1)-z(0))*fy+
        Math.max(0,fx+fy-1)*(z(0)-z(1)-z(w+1)+z(w+2))
      point.set(x-width/2,elevation*mesh.scale.y,y-height/2).project(camera)
      const px=(1+point.x)*innerWidth/2,py=(1-point.y)*innerHeight/2
      let angle=0
      if(beyond){
        point.set(-width/2-1,elevation*mesh.scale.y,y-height/2).project(camera)
        angle=Math.atan2((1-point.y)*innerHeight/2-py,(1+point.x)*innerWidth/2-px)
      }
      const radius=el.textContent.length*(small?3.3:3.9)+(beyond?22:11)
      if(px<radius||px>innerWidth-radius||py<35||py>innerHeight)continue
      for(const rise of small?[24,57,90]:[35,72,109]){
        const r={left:px-radius,right:px+radius,top:py-rise-26,bottom:py-rise+4}
        if(r.top<4||occupied.some(b=>b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top))continue
        occupied.push(r)
        el.style.cssText='left:'+px+'px;top:'+py+'px;--rise:'+rise+'px;--angle:'+angle+'rad'
        el.hidden=false
        break
      }
    }
  }
}
