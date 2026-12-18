import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js'

// A moving, metre-scaled road texture. Stroke each path as a whole so joins
// and terrain subdivisions cannot leave end caps across the pavement.
export function pavement(camera,controls){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.flipY=false
  texture.anisotropy=4
  const region=new T.Vector4(0,0,1,0)
  const uniforms={roadPaint:{value:texture},roadRegion:{value:region}}
  let last='',paths=[],buildings=[]
  function setBuildings(data){buildings=data;last=''}
  function prepare(lines){
    paths=lines.map(([kind,surface,,p])=>{
      const width=({primary:7.5,secondary:7,tertiary:6,track:3,service:3.6,residential:5})[kind]||4.5
      const gravel=/gravel|compacted|unpaved|ground|sand|grass|pebble/.test(surface)||kind==='track'
      const path=new Path2D()
      path.moveTo(p[0],p[1])
      let l=p[0],r=l,t=p[1],b=t
      for(let i=2;i<p.length;i+=2){
        const x=p[i],y=p[i+1]
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
        if(i+2===p.length)path.lineTo(x,y)
        else{
          const d=Math.min(.45,6/Math.max(1,Math.hypot(x-p[i+2],y-p[i+3])))
          const back=Math.min(.45,6/Math.max(1,Math.hypot(x-p[i-2],y-p[i-1])))
          path.lineTo(x+(p[i-2]-x)*back,y+(p[i-1]-y)*back)
          path.quadraticCurveTo(x,y,x+(p[i+2]-x)*d,y+(p[i+3]-y)*d)
        }
      }
      return {path,width,gravel,l,r,t,b}
    })
    last=''
  }
  function update(mesh,enabled){
    const span=(camera.right-camera.left)*1000/camera.zoom
    region.w=enabled?1-T.MathUtils.smoothstep(span,650,1550):0
    if(!region.w)return
    const [west,north]=origin(mesh)
    const {width,height}=mesh.geometry.parameters
    const size=span>600?2048:1024
    const step=size/4
    const x=step*Math.round((controls.target.x+west+width/2)*1000/step)-size/2
    const z=step*Math.round((controls.target.z+north+height/2)*1000/step)-size/2
    const show=document.querySelector('#buildings').checked
    const key=[x,z,size,show].join('/')
    if(key===last)return
    last=key
    region.set(x,z,size,region.w)
    const scale=canvas.width/size
    ctx.setTransform(scale,0,0,scale,-x*scale,-z*scale)
    ctx.clearRect(x,z,size,size)
    // Soft contact shade where the estimated walls meet the ground.
    if(show)for(const [a,b,l,w,angle] of buildings){
      if(a<x-l||a>x+size+l||b<z-l||b>z+size+l)continue
      ctx.save()
      ctx.translate(a,b)
      ctx.rotate(-angle)
      ctx.fillStyle='rgba(12,18,29,.28)'
      for(const pad of [3,1.7,.75])ctx.fillRect(-l/2-pad,-w/2-pad,l+2*pad,w+2*pad)
      ctx.restore()
    }
    ctx.lineJoin='round'
    ctx.lineCap='round'
    const nearby=paths.filter(p=>p.l<x+size+12&&p.r>x-12&&p.t<z+size+12&&p.b>z-12)
    function stroke(p,width,color){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(p.path)
    }
    for(const p of nearby)stroke(p,p.width+4,'#363c28')
    for(const p of nearby)stroke(p,p.width+1.45,'#8c897e')
    for(const p of nearby)stroke(p,p.width,p.gravel?'#a59679':p.width<6?'#888585':'#69696a')
    for(const p of nearby)if(!p.gravel&&p.width>=6)stroke(p,p.width-.5,'#c5c1af')
    for(const p of nearby)if(!p.gravel&&p.width>=6)stroke(p,p.width-.87,'#69696a')
    ctx.setLineDash([3,6])
    for(const p of nearby)if(!p.gravel&&p.width>=7)stroke(p,.21,'#efd07a')
    ctx.setLineDash([])
    texture.needsUpdate=true
  }
  return {prepare,update,uniforms,setBuildings}
}
