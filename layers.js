import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js'

// Kartverket SSR representative points in metres from the regional NW corner.
const places={
  Preikestolen:[9382,14033], Kjerag:[32096,11126], Lysebotn:[36138,7405],
  Flørli:[23212,11553], Røssdalen:[18291,21711], Forsand:[4230,23106],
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
      if(width>1&&i>=(small?4:7)&&camera.zoom<2)continue
      const x=coords[0]/1000-west,y=coords[1]/1000-north
      if(x<0||y<0||x>=width||y>=height)continue
      const u=x*w/width,v=y*h/height
      const k=Math.floor(v)*(w+1)+Math.floor(u)
      const fx=u%1,fy=v%1
      const z=j=>positions.getY(k+j)
      const elevation=z(0)+(z(1)-z(0))*fx+(z(w+1)-z(0))*fy+
        Math.max(0,fx+fy-1)*(z(0)-z(1)-z(w+1)+z(w+2))
      point.set(x-width/2,elevation*mesh.scale.y,y-height/2).project(camera)
      const px=(1+point.x)*innerWidth/2,py=(1-point.y)*innerHeight/2
      const radius=el.textContent.length*(small?3.3:3.9)+11
      if(px<radius||px>innerWidth-radius||py<35||py>innerHeight)continue
      for(const rise of small?[24,57,90]:[35,72,109]){
        const r={left:px-radius,right:px+radius,top:py-rise-26,bottom:py-rise+4}
        if(r.top<4||occupied.some(b=>b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top))continue
        occupied.push(r)
        el.style.cssText='left:'+px+'px;top:'+py+'px;--rise:'+rise+'px'
        el.hidden=false
        break
      }
    }
  }
}

export function paths(draw){
  const checkbox=document.querySelector('#trails')
  const enabled={value:false}
  const masks={}
  checkbox.onchange=async()=>{
    if(checkbox.checked&&!masks.region){
      try{
        const keys=['region','preikestolen','kjerag']
        const images=await Promise.all(keys.map(key=>new T.TextureLoader().loadAsync(key==='region'?'./trails.png':'./detail/'+key+'-trails.png')))
        images.forEach((image,i)=>{
          image.format=T.RedFormat
          image.anisotropy=4
          masks[keys[i]]=image
        })
      }catch(error){
        checkbox.checked=false
        console.error(error)
        alert('Could not load paths · Kunne ikke laste turstiene')
      }
    }
    enabled.value=checkbox.checked
    draw()
  }
  return (shader,mesh)=>{
    const key=!mesh.userData.coords?'region':mesh.userData.coords[0]<59?'preikestolen':'kjerag'
    shader.uniforms.routesOn=enabled
    shader.uniforms.routeMap={get value(){return masks[key]||null}}
    shader.fragmentShader='uniform sampler2D routeMap; uniform bool routesOn;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      if(routesOn){
        float route=texture2D(routeMap,vMapUv).r;
        float alpha=smoothstep(.02,.36,route);
        vec3 ink=mix(vec3(.18,.038,.01),vec3(1.,.43,.055),smoothstep(.3,.75,route));
        outgoingLight=mix(outgoingLight,ink,alpha);
      }
      #include <opaque_fragment>`)
  }
}
