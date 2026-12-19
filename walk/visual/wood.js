// Preikestolen's deck already has a fibre and nail map. Add age at
// exposed ends and a worn strip underfoot. Kjerag crossings are stone.
export function mount({site,group,state,onQuality}){
  if(site!=='preikestolen')return
  const restore=[],frames=[]
  let ultra=state?.quality===3
  onQuality?.(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    for(const m of frames)m.needsUpdate=true
  })
  function finish(m,deck){
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey
    const cache=key.call(m)+'-timber-'+deck
    if(!deck)frames.push(m)
    m.customProgramCacheKey=()=>cache+(ultra&&!deck?'-heartwood':'')
    m.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      const header='varying vec4 timber;\n'
      shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        timber=vec4(position,fract(float(gl_InstanceID)*.618034));
      `)
      shader.fragmentShader=header+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        ${deck?`
          // Water wicks unevenly along the fibres at each exposed end.
          float wick=timber.z*37.+timber.w*43.+timber.x*3.;
          float fringe=(.016*sin(wick)+.009*sin(2.7*wick))*
                       (1.-smoothstep(.5,2.,fwidth(wick)));
          float endWet=smoothstep(.31,.51,abs(timber.x)+.045*timber.w+fringe);
          float tread=1.-smoothstep(.04,.27,abs(abs(timber.x)-.10)+.03*timber.w);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.70,.64),endWet);
          diffuseColor.rgb+=vec3(.034,.035,.036)*tread;
        `:ultra?`
          // Offset the pith per beam and let narrow latewood bands follow its taper.
          float seed=timber.w*31.;
          vec2 pith=vec2(.32*sin(seed),.43*cos(2.*seed));
          vec2 radial=timber.xy-pith+.035*sin(vec2(5.,8.)*timber.z+seed);
          // A branch crossing the beam deflects the grain around its dark core.
          // Keep the branch clear of the side faces to avoid a stripe there.
          float hasBranch=step(.66,fract(seed));
          vec2 branch=vec2(timber.x-.25*sin(1.73*seed),
                           (timber.z-.34*cos(seed))*4.);
          float radius=length(branch);
          float knot=hasBranch*(1.-smoothstep(.045,.105,radius));
          float bend=hasBranch*(1.-smoothstep(.06,.24,radius));
          radial.x-=branch.x*bend*.72;
          float phase=length(radial)*(83.+32.*timber.w);
          phase+=.77*sin(.32*phase+seed);
          float band=.5+.5*cos(phase);
          float detail=1.-smoothstep(.45,2.6,fwidth(phase));
          float latewood=band*band*band;
          float cut=smoothstep(.46,.50,abs(timber.z));
          diffuseColor.rgb*=1.04-.10*cut+.08*(timber.w-.5);
          diffuseColor.rgb+=diffuseColor.rgb*detail*(.31-latewood)*vec3(.23,.29,.34);
          float visibleKnot=1.-smoothstep(.04,.15,fwidth(radius));
          diffuseColor.rgb*=1.-visibleKnot*knot*vec3(.36,.45,.52);
          // Drying checks run radially across the cut, tapering near the pith.
          float angle=seed+step(0.,timber.z)*2.4;
          vec2 ray=vec2(cos(angle),sin(angle));
          float along=dot(radial,ray);
          float across=dot(radial,vec2(-ray.y,ray.x))+.005*sin(phase*.43);
          float width=.009*smoothstep(.07,.48,along);
          float pixel=max(.001,fwidth(across));
          float checkMark=1.-smoothstep(width,width+pixel,abs(across));
          diffuseColor.rgb*=1.-.46*cut*checkMark*width/(width+pixel);
        `:`
          float ring=length(timber.xy+vec2(.61,.69))*94.+1.7*sin(timber.z*4.+timber.w*7.);
          float grain=sin(ring)*(1.-smoothstep(.6,3.,fwidth(ring)));
          diffuseColor.rgb*=.92+.11*grain+.11*timber.w;
        `}
      `)
    }
    m.needsUpdate=true
    restore.push(()=>{
      m.onBeforeCompile=compile
      m.customProgramCacheKey=key
      m.needsUpdate=true
    })
  }
  // boards.js appends each section once when it first enters range.
  function inspect(section){
    if(!section.isGroup||section.children.length<2)return
    const [planks,frame]=section.children
    if(![planks,frame].every(o=>o.isInstancedMesh&&o.geometry.type==='BoxGeometry'&&o.material.isMeshLambertMaterial))return
    const image=planks.material.map?.image
    if(image?.width!==1024||(image.height!==96&&image.height!==96*16)||frame.material.map)return
    if(image.height===96)finish(planks.material,true)
    finish(frame.material,false)
  }
  const added=e=>inspect(e.child)
  group.children.forEach(inspect)
  group.addEventListener('childadded',added)
  return {dispose(){
    group.removeEventListener('childadded',added)
    for(const undo of restore)undo()
  }}
}
