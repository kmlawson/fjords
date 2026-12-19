import {parking} from './basecamp.js'
import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js?v=20'

// A moving, metre-scaled road texture. Stroke each path as a whole so joins
// and terrain subdivisions cannot leave end caps across the pavement.
export function pavement(camera,controls){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1
  const ctx=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.flipY=false
  texture.anisotropy=4
  const region=new T.Vector4(0,0,1,0)
  const uniforms={roadPaint:{value:texture},roadRegion:{value:region}}
  let last='',paths=[],buildings=[],prepared
  function setBuildings(data){buildings=data;last=''}
  function prepare(lines){
    if(lines===prepared)return
    prepared=lines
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
  // The orbit target may be far behind a visible hillside. Intersect a
  // small grid of camera rays with the actual terrain to locate the paint.
  const direction=new T.Vector3(),start=new T.Vector3(),limits=new T.Box2()
  const centre=new T.Vector2(),extent=new T.Vector2()
  function footprint(mesh){
    camera.updateMatrixWorld()
    const pos=mesh.geometry.attributes.position
    const [west,north]=origin(mesh)
    const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
    camera.getWorldDirection(direction)
    limits.makeEmpty()
    for(const x of [-.85,0,.85])for(const y of [-.85,0,.85]){
      start.set(x,y,0).unproject(camera)
      const end=-start.y/direction.y
      const begin=end+1.95*mesh.scale.y/direction.y
      for(let t=begin;t<=end+.026;t+=.025){
        const u=start.x+direction.x*t+width/2,v=start.z+direction.z*t+height/2
        if(u<0||v<0||u>width||v>height)continue
        const ground=pos.getY(Math.round(v*h/height)*(w+1)+Math.round(u*w/width))
        if(start.y+direction.y*t<=ground*mesh.scale.y){
          limits.expandByPoint(centre.set((west+u)*1000,(north+v)*1000))
          break
        }
      }
    }
    return limits
  }
  function update(mesh,enabled){
    const span=(camera.right-camera.left)*1000/camera.zoom
    region.w=enabled?1-T.MathUtils.smoothstep(span,650,1550):0
    if(!region.w)return
    if(canvas.width===1){
      texture.dispose()
      canvas.width=canvas.height=navigator.maxTouchPoints?1024:2048
    }
    const [west,north]=origin(mesh)
    const {width,height}=mesh.geometry.parameters
    const bounds=footprint(mesh)
    if(bounds.isEmpty())centre.set((controls.target.x+west+width/2)*1000,(controls.target.z+north+height/2)*1000)
    else bounds.getCenter(centre)
    bounds.getSize(extent)
    const desired=Math.max(span,extent.x,extent.y)*1.6
    const size=desired>2048?4096:desired>1024?2048:desired>512?1024:512
    const step=size/4
    const x=step*Math.round(centre.x/step)-size/2
    const z=step*Math.round(centre.y/step)-size/2
    const show=document.querySelector('#buildings').checked
    const key=[x,z,size,show].join('/')
    if(key===last)return
    last=key
    region.set(x,z,size,region.w)
    const scale=canvas.width/size
    ctx.setTransform(scale,0,0,scale,-x*scale,-z*scale)
    ctx.clearRect(x,z,size,size)
    if(x<6650&&x+size>6400&&z<13560&&z+size>13250)parking(ctx)
    // Approximate paved courts within the mapped access roads.
    function court(points){
      ctx.beginPath()
      for(const [u,v] of points)ctx.lineTo(u,v)
      ctx.closePath()
      ctx.fillStyle='#938f85'
      ctx.fill()
    }
    if(x<15940&&x+size>15810&&z<37455&&z+size>37295){
      court([[15838,37301],[15859,37296],[15893,37357],[15888,37376],[15907,37404],[15887,37435],[15851,37433],[15832,37395],[15839,37355]])
      ctx.save()
      ctx.translate(15853,37410)
      ctx.rotate(-.18)
      ctx.fillStyle='#e8e3cc'
      for(let i=0;i<12;i++)ctx.fillRect(i*2.8,0,.12,5)
      ctx.restore()
    }
    if(x<12640&&x+size>12380&&z<34250&&z+size>33925){
      court([[12392,34181],[12489,33994],[12571,34035],[12537,34105],[12567,34119],[12497,34236]])
    }
    // Soft contact shade where the estimated walls meet the ground.
    if(show)for(const [a,b,l,w,angle] of buildings){
      if(a===6527&&b===13429.6)continue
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
    // Narrow, weathered wheel tracks and a lighter worn centre on gravel.
    for(const p of nearby){
      if(p.gravel){
        stroke(p,p.width*.74,'#99896e')
        stroke(p,p.width*.32,'#afa083')
      }else if(p.width>=6){
        for(const fraction of [.78,.32]){
          stroke(p,p.width*fraction,'#626366')
          stroke(p,p.width*fraction-.62,'#6c6c6c')
        }
      }
    }
    ctx.setLineDash([3,6])
    for(const p of nearby)if(!p.gravel&&p.width>=7)stroke(p,.21,'#efd07a')
    ctx.setLineDash([])
    texture.needsUpdate=true
  }
  return {prepare,update,uniforms,setBuildings}
}
