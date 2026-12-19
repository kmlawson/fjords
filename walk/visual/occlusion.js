import {supports} from './supports.js?v=86'
import * as T from '../../vendor/three.module.min.js'

// w8 packs crown triangle fans interleaved with side quads. Fracture
// strips have ascending first triangles, so never form a fan here.
function granite(geometry){
  const indices=geometry.index.array, p=geometry.attributes.position
  const feet=[]
  for(let i=0;i<indices.length;){
    const start=indices[i], rings=indices[i+1]-indices[i+2]
    if(indices[i+2]!==start+1 || ![2,3,4,6,8].includes(rings)){i+=3;continue}
    const stride=3+6*(rings-1)
    let count=0,xx=0,xz=0,zz=0
    const x=p.getX(start),z=p.getZ(start)
    while(indices[i]===start){
      const j=indices[i+2]+rings-2 // widest ring immediately above ground
      const u=p.getX(j)-x,v=p.getZ(j)-z
      xx+=u*u; xz+=u*v; zz+=v*v
      count++
      i+=stride
    }
    // Fit the actual orientation and aspect of each irregular footprint.
    const size=(xx+zz)/count, difference=Math.hypot(xx-zz,2*xz)/count
    if(size<.0064)continue
    feet.push({x,z,angle:.5*Math.atan2(2*xz,xx-zz),
      a:Math.sqrt(size+difference),b:Math.sqrt(Math.max(.001,size-difference))})
  }
  return feet
}

export function mount(ctx){
  const {group,state,at}=ctx
  const hardware=supports(ctx)
  const cache=new WeakMap(), signs=group.children.flatMap(m=>m.geometry?.userData.waymarkFeet||[])
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.flipY=false
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  const center=new T.Vector2(Infinity,Infinity)
  ctx.onQuality(()=>center.set(Infinity,Infinity))
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=96
  const brush=stamp.getContext('2d')
  const falloff=brush.createRadialGradient(48,48,0,48,48,48)
  falloff.addColorStop(0,'rgba(0,0,0,.79)')
  falloff.addColorStop(.48,'rgba(0,0,0,.55)')
  falloff.addColorStop(.72,'rgba(0,0,0,.18)')
  falloff.addColorStop(1,'rgba(0,0,0,0)')
  brush.fillStyle=falloff
  brush.fillRect(0,0,96,96)

  function shadow(x,z,a,b=a,angle=0){
    const u=x-center.x,v=z-center.y
    if(Math.abs(u)>16+a*1.8 || Math.abs(v)>16+a*1.8)return
    const cos=Math.cos(angle),sin=Math.sin(angle)
    c.setTransform(cos*a,sin*a,-sin*b,cos*b,256+16*u,256+16*v)
    c.drawImage(stamp,-28,-28,56,56)
  }
  function paint(feet){
    for(const {x,z,a,b,angle} of feet)shadow(x,z,a,b,angle)
  }
  function update(){
    const p=state.roam || at(state.d)
    if(Math.abs(p.x-center.x)<3 && Math.abs(p.z-center.y)<3)return
    center.set(Math.round(p.x),Math.round(p.z))
    c.resetTransform()
    c.fillStyle='white'
    c.fillRect(0,0,512,512)
    paint(signs)
    hardware(shadow)
    for(const m of group.children){
      if(m.name!=='Trailside granite')continue
      if(!cache.has(m.geometry))cache.set(m.geometry,granite(m.geometry))
      paint(cache.get(m.geometry))
    }
    map.needsUpdate=true
  }
  function install(shader){
    shader.uniforms.walkAO={value:map}
    shader.uniforms.walkAOCenter={value:center}
    const anchor='result*=1.+nearRock'
    shader.fragmentShader='uniform sampler2D walkAO; uniform vec2 walkAOCenter;\n'+
      shader.fragmentShader.replace(anchor,`
        vec2 walkDelta=(pos-offsetKm*1000.-walkAOCenter)/32.;
        float walkShade=texture2D(walkAO,walkDelta+.5).r;
        #ifdef WALK_ULTRA
          // Keep the footprint sharp while letting nearby obstacles
          // occlude a little of the sky beyond the contact edge.
          vec2 walkUV=walkDelta+.5;
          vec2 walkTap=vec2(1.5,.5)/512.;
          float walkSurround=.25*(
            texture2D(walkAO,walkUV+walkTap).r+
            texture2D(walkAO,walkUV-walkTap).r+
            texture2D(walkAO,walkUV+vec2(-walkTap.y,walkTap.x)).r+
            texture2D(walkAO,walkUV-vec2(-walkTap.y,walkTap.x)).r);
          float walkContact=1.-walkShade;
          float walkBlocked=walkContact+.22*(1.-walkSurround)*walkShade;
          walkBlocked*=1.-smoothstep(.31,.49,length(walkDelta));
          // Cool skylight still reaches the deepest overlaps.
          result*=1.-min(vec3(.79,.76,.71),walkBlocked*vec3(1.06,1.,.91));
        #else
        result*=mix(max(.24,walkShade),1.,smoothstep(.31,.49,length(walkDelta)));
        #endif
        ${anchor}`)
  }
  update()
  return {install,update,dispose(){map.dispose()}}
}
