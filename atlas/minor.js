import {Vector3} from '../vendor/three.module.min.js'

// Kartverket SSR. Keep the close-up dataset out of the initial map download.
export function minorNames(camera,origin,places,draw){
  const toggle=document.querySelector('#minor'),layer=document.querySelector('#minorLabels')
  const pool=[],point=new Vector3()
  let loading=false,rows
  toggle.onchange=draw
  return (mesh,visible,occupied)=>{
    const span=(camera.right-camera.left)/camera.zoom
    layer.hidden=!visible||!toggle.checked||span>2.5
    if(layer.hidden)return
    if(!rows){
      if(!loading){
        loading=true
        fetch('./atlas/names.json').then(r=>r.json()).then(data=>{
          rows=data.filter(([,x,z,n])=>{
            const p=places[n]
            return !p||Math.hypot(p[0]-x,p[1]-z)>1000
          })
          draw()
        }).catch(e=>{console.warn(e);toggle.checked=false;loading=false})
      }
      return
    }
    const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
    const [west,north]=origin(mesh),pos=mesh.geometry.attributes.position
    let count=0
    camera.updateMatrixWorld()
    for(const [type,x,z,name] of rows){
      const a=x/1000-west,b=z/1000-north
      if(a<0||b<0||a>=width||b>=height)continue
      const u=a*w/width,v=b*h/height,i=Math.floor(u),j=Math.floor(v),k=i+j*(w+1)
      const p=pos.getY(k),q=pos.getY(k+1),r=pos.getY(k+w+1),s=pos.getY(k+w+2)
      const y=p+(q-p)*(u-i)+(r-p)*(v-j)+(s+p-q-r)*Math.max(0,u-i+v-j-1)
      point.set(a-width/2,y*mesh.scale.y,b-height/2).project(camera)
      const px=(point.x+1)*innerWidth/2,py=(1-point.y)*innerHeight/2-7
      const radius=name.length*3.65+6
      if(px<radius||px>innerWidth-radius||py<16||py>innerHeight-10)continue
      const box={left:px-radius,right:px+radius,top:py-12,bottom:py+12}
      if(occupied.some(o=>box.left<o.right&&box.right>o.left&&box.top<o.bottom&&box.bottom>o.top))continue
      occupied.push(box)
      if(!pool[count])pool.push(layer.appendChild(document.createElement('span')))
      const el=pool[count++]
      el.hidden=false
      if(el.textContent!==name)el.textContent=name
      el.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px) translate(-50%,-50%)'
      if(count>=(innerWidth<600?12:28))break
    }
    for(let i=count;i<pool.length;i++)pool[i].hidden=true
  }
}
