// Each branch card runs outward from v=0. Let exposed tips catch warm light
// while sheltered foliage picks up diffuse light from the cloud deck.
export function mount({group,scene,onQuality}){
  // Weather moves the key light and tints the hemisphere through twilight.
  // Project its horizontal component once per frame for all plant batches.
  const sun=scene.children.find(o=>o.isDirectionalLight)
  const sky=scene.children.find(o=>o.isHemisphereLight)
  const beam={value:[.8,.6]},ambient={value:sky?.color??[1,1,1]}
  function update(){
    if(!sun)return
    const {x,y,z}=sun.position
    const strength=Math.min(1,sun.intensity/2.5)/Math.max(.001,Math.hypot(x,y,z))
    beam.value[0]=x*strength
    beam.value[1]=z*strength
  }
  update()
  let ultra=false
  const restore=new Map()
  for(const mesh of group.children){
    if(!mesh.isInstancedMesh)continue
    const m=mesh.material,crown=mesh.userData.crown
    const woody=typeof crown==='boolean'
    if(!woody && !(m.isMeshBasicMaterial && m.vertexColors && !m.map &&
      !mesh.geometry.index && !mesh.geometry.attributes.normal))continue
    if(restore.has(m))continue
    const original=m.onBeforeCompile,cache=m.customProgramCacheKey
    const key=cache.call(m)+'-foliage-'+(woody?crown?'tree':'scrub':'grass')
    m.customProgramCacheKey=()=>key+(ultra?'-canopy':'')
    m.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer)
      if(ultra){
        shader.uniforms.plantBeam=beam
        shader.uniforms.plantSky=ambient
        shader.vertexShader='uniform vec2 plantBeam;\n'+shader.vertexShader
        shader.fragmentShader='uniform vec3 plantSky;\n'+shader.fragmentShader
      }
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        vec2 bough=(mat3(instanceMatrix)*vec3(position.x,0.,position.z)).xz;
        float sideLight=dot(bough,${ultra?'plantBeam':'vec2(.8,.6)'})*inversesqrt(.0025+dot(bough,bough));
        float tip=${woody?'(uv.x<0.?0.:uv.y)':'clamp(position.y,0.,1.)'};
        float exposureLeaf=tip*(.66+.34*sideLight);
        vColor.rgb*=mix(vec3(.85,.92,1.13),vec3(1.32,1.22,1.),exposureLeaf);
        ${!woody&&ultra?`
          // Only heather petals have rose pigment before instance tinting.
          // Each unindexed bell face starts at its throat or attachment.
          if(color.r>color.b && color.b>color.g){
            float rim=gl_VertexID%3==0?0.:1.;
            float blush=fract(dot(instanceMatrix[3].xz,vec2(.81,.57)));
            vColor.rgb*=mix(vec3(.72,.44,.62),vec3(1.13,1.32,1.24),rim);
            vColor.rgb*=mix(vec3(.98,.91,1.12),vec3(1.08,1.05,.9),blush);
          }
        ` : ''}
      `)
      if(!woody&&ultra)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight*=plantSky;
        #include <opaque_fragment>
      `)
      if(woody)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*vec3(.11,.145,.19)*${ultra?'plantSky*':''}${crown?'1.':'.52'};
        #include <opaque_fragment>
      `)
    }
    if(woody){
      // Wind wraps projection, so keep wood grain in unbent local space.
      const base=m.onBeforeCompile
      m.onBeforeCompile=function(shader,renderer){
        base.call(this,shader,renderer)
        if(!ultra)return
        const varying='varying vec4 vPlant;\n'
        shader.vertexShader=varying+shader.vertexShader.replace('#include <color_vertex>',`
          #include <color_vertex>
          // w7 reserves the white atlas corner for stems and roots.
          float wood=1.-step(.03,uv.x);
          float warmth=fract(dot(instanceMatrix[3].xz,vec2(.73,.39)))-.5;
          vPlant=vec4(position,wood*(1.+step(.25,color.r)));
          vColor.rgb*=1.+warmth*vec3(.26,.09,-.17);
          // Interior twigs receive less sky than the top of the crown.
          float openSky=smoothstep(.14,.88,position.y);
          vColor.rgb*=mix(.74+.17*openSky+.22*uv.y, .66+.34*smoothstep(.0,.14,position.y),wood);
        `)
        shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if(vPlant.w>.5){
            // Short horizontal scars on pale birch, vertical fissures on pine.
            float birch=vPlant.w-1.;
            vec2 p=vec2(dot(vPlant.xz,vec2(.77,.64)),vPlant.y);
            p*=mix(vec2(840.,66.),vec2(170.,890.),birch);
            float detail=1.-smoothstep(.32,1.3,length(fwidth(p)));
            p.x+=.45*sin(p.y);
            vec2 cell=floor(p);
            vec3 h=fract(cell.xyx*vec3(.1031,.103,.0973));
            h+=dot(h,h.yzx+33.33);
            float grain=fract((h.x+h.y)*h.z);
            vec2 edge=abs(fract(p)-.5);
            float mark=1.-smoothstep(.24,.5,max(edge.x,edge.y));
            diffuseColor.rgb*=1.+detail*mark*(.21-.69*smoothstep(.53,.94,grain));
          }else{
            // The folded spray shades its own spine. Fade the crease as
            // the twig approaches a pixel across.
            float span=abs(vMapUv.x-.5);
            float resolved=1.-smoothstep(.008,.055,fwidth(vMapUv.x));
            float crease=1.-smoothstep(.012,.12,span);
            diffuseColor.rgb*=1.+resolved*(.16*span-.24*crease*(1.-.65*vMapUv.y));
          }
        `).replace('#include <opaque_fragment>',`
          #if NUM_DIR_LIGHTS > 0
            // Lambert's normal faces the viewer on both sides of a card.
            // Let backlit foliage transmit warm light near exposed tips.
            float nearPlant=1.-smoothstep(5.,22.,length(vViewPosition)*1000.);
            vec3 keyDir=directionalLights[0].direction;
            float through=max(0.,-dot(normal,keyDir));
            float forwardScatter=max(0.,-dot(normalize(vViewPosition),keyDir));
            float thin=(1.-step(.5,vPlant.w))*(.42+.58*vMapUv.y);
            outgoingLight+=nearPlant*thin*through*(.07+.15*forwardScatter*forwardScatter)
              *diffuseColor.rgb*directionalLights[0].color*vec3(1.,.88,.43);
          #endif
          #include <opaque_fragment>
        `)
      }
    }
    m.needsUpdate=true
    restore.set(m,()=>{
      m.onBeforeCompile=original
      m.customProgramCacheKey=cache
      m.needsUpdate=true
    })
  }
  onQuality(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    for(const m of restore.keys())m.needsUpdate=true
  })
  return {update,dispose(){for(const reset of restore.values())reset()}}
}
