import {morePlaces} from './atlas/points.js'
import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js?v=20'

// Kartverket SSR representative points in metres from the regional NW corner.
export const places={
  Lysefjord:[15500,12050],
  Preikestolen:[9436,14063], Kjerag:[32837,9430], Lysebotn:[36138,7405],
  Jørpeland:[1135,9680], Flørli:[23212,11553], Røssdalen:[18291,21711], Forsand:[4230,23106],
  Dirdal:[8301,30998], Frafjord:[15573,30298], Helle:[6591,27693],
  Lauvvik:[1375,24186], Høle:[-1308,23724],
  Gilja:[12670,34200],Byrkjedal:[16244,37184],
  Songesand:[17319,10934], Kjeragbolten:[32881,9702], Øygardsstølen:[36394,8501],
  Hatten:[5711,16932], Jenafjell:[39034,5772], Bratteli:[13861,10892],
  Håheller:[28372,8765], Oanes:[2442,22797], Høllesli:[3955,19449],
  Fossmork:[12728,15359], Kallali:[21359,12104],mountain:[32096,11126],Tau:[-5437,4665],Stavanger:[-16812,14698],...morePlaces
}
// View from the water or valley entrance. X east, Z south, span in km.
const angles={
  Månafossen:[-1,1.07,-1.07,.26,0,.047],
  Tau:[1,.84,0,8],Stavanger:[1,.84,0,8],
  Lysefjord:[-1,.52,.19,14],
  Preikestolen:[.14, .53,1,3.1],Kjerag:[-.23,.55,-1,2.85,.15,-.12],mountain:[-.2,.62,-1,4.4,-.75,-.18],Lysebotn:[-1,.61,.28,2.3],
  Jørpeland:[-.95,.86,.34,3.6],Flørli:[-.2,.62,-1,2.4],Røssdalen:[-1,.84,.15,4],
  Forsand:[-1,.68,-.36,3],Dirdal:[-.6,.7,-1,3],Frafjord:[-1,.63,.1,3.2],
  Helle:[-.45,.65,1,2.6],Lauvvik:[.8,.7,-1,2.2],Høle:[-1,.9,.18,4],
  Gilja:[.3,1,.42,1.65],Byrkjedal:[.04,1,.45,1.15],
  Songesand:[.13,.68,1,2.8],Kjeragbolten:[-.5,.48,-1,2.7],Øygardsstølen:[-.8,.72,-1,3],
  Hatten:[.45,.62,1,3],Jenafjell:[-.96,.72,.4,3.6],Bratteli:[.2,.66,1,3],
  Håheller:[.35,.56,1,2.8],Oanes:[-.3,.6,1,2.4],Høllesli:[.8,.55,1,2.8],
  Fossmork:[-.65,.65,-1,3],Kallali:[.15,.68,-1,3]
}
// Use the visible ground span so town details arrive at comparable scales on phones.
const detailNames=new Set(['Lyse kapell','Tjodan kraftverk','Lysebotn II','Gamle Flørli kraftstasjon',
  'Kjerag nødbu','Songesand skule','Jørpeland kirke','Forsand kyrkje','Dirdal kyrkje','Dirdalstraen',
  'Byrkjedalstunet','Preikestolen fjellstue','Landa','Bakken gard','Lysefjordbrua','Levik','Flørlistølen'])
export function labels(camera,minZoom,focus){
  const layer=document.querySelector('#tags')
  const tags=Object.entries(places).map(([name,coords])=>{
    const el=document.createElement('span')
    el.textContent=name
    if(name==='Lysefjord')el.className='fjord'
    const tier=detailNames.has(name)?3:Object.hasOwn(morePlaces,name)?2:1
    el.dataset.tier=tier
    el.dataset.place=name
    el.tabIndex=0
    el.setAttribute('role','button')
    const point=new T.Vector3()
    el.onclick=()=>focus(point,angles[name]||[.1,.8,1,1.6],name)
    el.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}
    }
    if(coords[0]<0){
      el.className='beyond'
      el.textContent+=' · '+(-coords[0]/1000).toFixed(1)+' km'
    }
    layer.append(el)
    return {el,coords,point,name,tier}
  }).sort((a,b)=>priority(a)-priority(b))
  function priority(tag){return /kyrkje|kirke|kapell/.test(tag.name)?1.5:tag.tier}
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
    const span=(camera.right-camera.left)/camera.zoom
    for(const [i,{el,coords,point:anchor,name,tier}] of tags.entries()){
      el.hidden=true
      if(tier===2&&span>(small?6:9)||tier===3&&span>(small?3.8:4.4))continue
      if(name==='Lysefjord'&&(mesh.userData.coords||camera.zoom>minZoom+1e-6))continue
      if(mesh.userData.coords&&camera.zoom>400)continue
      if(name==='Kjerag')el.textContent=camera.zoom>12?'Nesatindane':'Kjerag'
      if(name==='mountain'){
        if(camera.zoom<=12)continue
        el.textContent=document.documentElement.lang==='nb'?'Kjerag · fjell':'Kjerag · mountain'
      }
      if(!['Gilja','Byrkjedal'].includes(name)&&coords[0]>=0&&!mesh.userData.coords&&i>=(small?6:9)&&camera.zoom<(i<14?(small?1.65:1.2):2))continue
      const beyond=coords[0]<0
      const x=Math.max(0,coords[0])/1000-west,y=coords[1]/1000-north
      if(x<0||y<0||x>=width||y>=height)continue
      const u=x*w/width,v=y*h/height
      const k=Math.floor(v)*(w+1)+Math.floor(u)
      const fx=u%1,fy=v%1
      const z=j=>positions.getY(k+j)
      const elevation=z(0)+(z(1)-z(0))*fx+(z(w+1)-z(0))*fy+
        Math.max(0,fx+fy-1)*(z(0)-z(1)-z(w+1)+z(w+2))
      anchor.set(x-width/2,elevation*mesh.scale.y,y-height/2)
      point.copy(anchor).project(camera)
      const px=(1+point.x)*innerWidth/2
      // Keep the click target on the lodge, but clear its projected roofline.
      if(name==='Preikestolen fjellstue')point.copy(anchor).add(new T.Vector3(0,.012*mesh.scale.y,0)).project(camera)
      const py=(1-point.y)*innerHeight/2
      let angle=0
      if(beyond){
        point.set(-width/2-1,elevation*mesh.scale.y,y-height/2).project(camera)
        angle=Math.atan2((1-point.y)*innerHeight/2-py,(1+point.x)*innerWidth/2-px)
      }
      const radius=el.textContent.length*(small?3.3:3.9)+(beyond?22:11)
      if(px<0||px>innerWidth||py<35||py>innerHeight)continue
      const left=beyond?Math.max(radius,Math.min(innerWidth-radius,px)):px
      if(left<radius||left>innerWidth-radius)continue
      for(const rise of tier===3?[10,23]:tier===2?[17,31]:small?[24,57,90,123,156]:[35,72,109]){
        const r={left:left-radius,right:left+radius,top:py-rise-26,bottom:py-rise+4}
        // Reserve the leader and its anchor in both collision directions.
        const stem={left:px-6,right:px+6,top:py-rise,bottom:py+6}
        const overlaps=q=>occupied.some(b=>b.left<q.right&&b.right>q.left&&b.top<q.bottom&&b.bottom>q.top)
        if(r.top<4||overlaps(r)||overlaps(stem))continue
        occupied.push(r,stem)
        el.style.cssText='--stem:'+(px-left)+'px;left:'+left+'px;top:'+py+'px;--rise:'+rise+'px;--angle:'+angle+'rad'
        el.hidden=false
        break
      }
    }
    return occupied
  }
}
