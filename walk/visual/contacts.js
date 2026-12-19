import * as T from '../../vendor/three.module.min.js'

// Follow the actual animated parts, including the stance and swing phases.
// w6 already draws broad sheep shadows, so add only close hoof occlusion.
export function mount({group,scene,state,at,ground}){
  const actors=group.children.filter(o=>o.isInstancedMesh && o.material.isMeshLambertMaterial &&
    o.geometry.type==='SphereGeometry' && o.geometry.parameters.heightSegments===7 &&
    [9,10].includes(o.geometry.parameters.widthSegments))
  if(!actors.length)return
  const sun=scene?.children.find(o=>o.isDirectionalLight)
  const capacity=576
  const geo=new T.CircleGeometry(1,16)
  geo.rotateX(-Math.PI/2)
  const alpha=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  alpha.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('strength',alpha)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute float strength;
      varying float opacity;
      varying vec2 radial;
      void main(){
        opacity=strength;
        radial=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float opacity;
      varying vec2 radial;
      void main(){
        float f=max(0.,1.-dot(radial,radial));
        gl_FragColor=vec4(.034,.03,.028,opacity*f*f);
      }`
  })
  const shadows=new T.InstancedMesh(geo,mat,capacity)
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shadows.frustumCulled=false
  shadows.renderOrder=2
  group.add(shadows)
  const m=new T.Matrix4()
  // Compare the same linear Float32 values that setColorAt writes, without
  // converting every piece of every nearby actor to sRGB each frame.
  const linear=hex=>new Float32Array(new T.Color(hex).toArray())
  const pants=linear(0x292f38),hoof=linear(0x443934),sole=linear(0x171719)
  function matches(colors,i,rgb){
    return colors[i]===rgb[0] && colors[i+1]===rgb[1] && colors[i+2]===rgb[2]
  }
  let n,limit
  function stamp(x,z,c,s,w,h,strength){
    if(n>=limit||strength<=0)return
    const y=ground(x,z)
    // Tilt both local axes independently to follow cross slopes.
    const dx=w*c,dz=-w*s,ex=h*s,ez=h*c
    const dy=(ground(x+dx,z+dz)-ground(x-dx,z-dz))*.5
    const ey=(ground(x+ex,z+ez)-ground(x-ex,z-ez))*.5
    m.set(dx,0,ex,x, dy,1,ey,y+.015, dz,0,ez,z, 0,0,0,1)
    shadows.setMatrixAt(n,m)
    alpha.setX(n++,strength)
  }
  function update(){
    const p=state.roam||at(state.d)
    limit=state.quality===3?capacity:256
    // Match the sky and weather light. Limit grazing projections on uneven rock.
    const light=state.quality===3&&sun?.position
    const horizontal=light?Math.hypot(light.x,light.z):0
    const reach=horizontal?Math.min(1.65,horizontal/Math.max(.001,light.y)):0
    const direct=horizontal?T.MathUtils.smoothstep(light.y/horizontal,0,.2)*
      T.MathUtils.smoothstep(sun.intensity,.28,2.4):0
    const ux=horizontal?-light.x/horizontal:0,uz=horizontal?-light.z/horizontal:0
    n=0
    for(const actor of actors){
      if(!actor.visible||!actor.instanceColor)continue
      const sheep=actor.userData.sheep
      const human=state.quality===3&&actor.userData.walkPerson
      const a=actor.instanceMatrix.array,colors=actor.instanceColor.array
      for(let i=0;i<actor.count&&n<limit;i++){
        const k=i*16,x=a[k+12],z=a[k+14]
        const d2=(p.x-x)**2+(p.z-z)**2
        if(d2>(sheep?196:2500))continue
        // w10 hip and sole, w6 hoof. Pants also use the hip colour.
        const hip=human?i%30===0:!sheep&&matches(colors,i*3,pants)
        if(!hip&&!matches(colors,i*3,sheep?hoof:sole))continue
        const r=Math.hypot(a[k],a[k+2])
        if(!r || (hip&&!human&&r<=.15))continue
        const c=a[k]/r,s=-a[k+2]/r
        if(human&&hip){
          // w10 uses 30 parts per person. Slot 0 is the pelvis regardless
          // of trouser colour, and slot 7 holds the pack or a shirt detail.
          const size=a[k+5]/.135
          const seated=1-T.MathUtils.smoothstep((a[k+13]-ground(x,z))/size,.17,.52)
          const near=1-T.MathUtils.smoothstep(d2,81,196)
          stamp(x,z,c,s,r*3.6,size*.69,.30*(1-T.MathUtils.smoothstep(d2,900,2500)))
          const beam=direct*(1-T.MathUtils.smoothstep(d2,225,625))
          if(beam>0){
            // Overlap two soft ellipses along the light ray. The pelvis
            // drops toward the surface for seated hikers while the head
            // still casts beyond the pack. Slot 3 is the animated head.
            const floor=ground(x,z)
            const hipDist=Math.max(0,a[k+13]-floor)*reach
            const headDist=Math.max(hipDist,a[k+3*16+13]-floor)*reach
            const mid=(hipDist+headDist)*.5
            stamp(x+ux*mid,z+uz*mid,uz,ux,.52*size,.43*size+(headDist-hipDist)*.76,.37*beam)
            const leg=hipDist*.48
            stamp(x+ux*leg,z+uz*leg,uz,ux,.42*size,.33*size+hipDist*.68,.28*beam*(1-seated))
          }
          if(seated*near>0){
            stamp(x,z,c,s,r*1.95,size*.32,.58*seated*near)
            const j=k+7*16
            if(a[j+5]>.19*size){
              stamp(a[j+12],a[j+14],c,s,r*1.8,size*.26,.32*near*seated)
            }
          }
        }else if(human&&d2<196){
          // Project the tilted sole along the trail, with a tighter core
          // that releases first as the boot swings clear.
          const length=Math.hypot(a[k+8],a[k+10])
          const dx=a[k+8]*.62,dz=a[k+10]*.62
          const base=a[k+13]-a[k+5],tilt=a[k+9]*.62
          const toe=base+tilt-ground(x+dx,z+dz)
          const heel=base-tilt-ground(x-dx,z-dz)
          const lift=(toe+heel)*.5
          const near=1-T.MathUtils.smoothstep(d2,81,196)
          const blur=T.MathUtils.smoothstep(lift,0,.19)
          stamp(x,z,c,s,r*(2.45+blur),length*(1.98+blur*.5),.39*near*(1-blur))
          // Roll the tight shadow onto the planted end of the boot.
          const front=1-T.MathUtils.smoothstep(toe,.005,.075)
          const back=1-T.MathUtils.smoothstep(heel,.005,.075)
          const shift=front-back
          stamp(x+dx*shift,z+dz*shift,c,s,r*1.55,length*(1.35-.61*Math.abs(shift)),.61*near*Math.max(front,back))
        }else if(hip){
          stamp(x+.12,z-.12,c,s,r*3.6,r*4,.36*(1-T.MathUtils.smoothstep(d2,900,2500)))
        }else if(d2<196){
          const lift=a[k+13]-ground(x,z)-.034
          const fade=(1-T.MathUtils.smoothstep(lift,.005,.155))*(1-T.MathUtils.smoothstep(d2,81,196))
          stamp(x,z,c,s,r*2.05,r*(sheep?1.8:3.35),fade*.54)
        }
      }
    }
    shadows.visible=n>0
    shadows.count=n
    if(n)shadows.instanceMatrix.needsUpdate=alpha.needsUpdate=true
  }
  update()
  return {update,dispose(){
    group.remove(shadows)
    shadows.dispose()
    geo.dispose()
    mat.dispose()
  }}
}
