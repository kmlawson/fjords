// The trail rebuilds with new geometry every sixteen metres. Its Lambert
// material survives those swaps, as do the world-aligned UVs in w11.
export function mount({group,onQuality}){
  const path=group.children.find(({geometry:g,material:m})=>
    m?.isMeshLambertMaterial && m.transparent && m.vertexColors &&
    m.polygonOffset && m.map?.isDataTexture && g.attributes.color?.itemSize===4)
  if(!path)return
  const m=path.material,compile=m.onBeforeCompile,key=m.customProgramCacheKey
  const base=key.call(m)
  let ultra=false
  onQuality(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    m.needsUpdate=true
  })
  m.customProgramCacheKey=()=>base+(ultra?'-trail-grit':'-trail-wear')
  m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${ultra?'vec2 trailSlope; float mudFilm;':''}
      {
        // Relative warmth encodes soil content. Normalize out the varying
        // wear opacity to avoid drawing dark borders over bare granite.
        float soil=clamp((.98-vColor.g/max(vColor.r,.001))/.24,0.,1.);
        float track=vColor.a/(.045+.93*soil);
        vec2 grainUV=mat2(1.7,-.83,.83,1.7)*vMapUv;
        float grain=texture2D(map,grainUV).r;
        float ridge=grain-texture2D(map,grainUV+vec2(.003,.002)).r;
        float margin=1.-smoothstep(.42,.97,track+.38*(grain-.5));
        float damp=margin*soil;
        diffuseColor.rgb*=mix(vec3(1.05,1.04,1.035),vec3(.58,.61,.66),damp);
        diffuseColor.rgb*=1.+.47*ridge+.34*(grain-.5);
        ${ultra?`
        // A texel spans roughly 6 mm. Sample along world X and Z so the
        // chips catch the scene light even as the camera turns.
        float closeUp=1.-smoothstep(2.,10.,length(vViewPosition)*1000.);
        mat2 gravelBasis=mat2(.30,.17,-.17,.30);
        vec2 gravelUV=gravelBasis*vMapUv;
        float gravel=texture2D(map,gravelUV).r;
        vec2 neighbors=vec2(texture2D(map,gravelUV+.004*gravelBasis[0]).r,
                            texture2D(map,gravelUV+.004*gravelBasis[1]).r);
        // Dark earth holds water in depressions between raised grains.
        float mud=soil*(1.-smoothstep(.31,.54,vColor.r));
        mudFilm=closeUp*mud*(1.-smoothstep(.32,.59,gravel+.16*(grain-.5)));
        trailSlope=(gravel-neighbors)*closeUp*(.46+.32*damp)*(1.-.78*mudFilm);
        float hollows=(1.-smoothstep(.23,.49,gravel))*soil;
        float quartz=smoothstep(.63,.86,gravel)*(1.-.55*damp);
        diffuseColor.rgb*=1.+closeUp*(.22*(gravel-.51)
          +vec3(.23,.30,.40)*quartz-vec3(.35,.32,.28)*hollows);
        `:''}
        // Break up the soft shoulder without changing the centre opacity.
        diffuseColor.a*=1.+damp*(grain-.5)*.88;
      }
    `)
    if(ultra)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(trailSlope.x,0.,trailSlope.y));
    `).replace('#include <opaque_fragment>',`
      // A thin film reflects more sky at grazing angles.
      float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight=mix(outgoingLight,outgoingLight*.78+
        vec3(.045,.061,.078)*clamp(reflectedLight.indirectDiffuse.r*16.,0.,1.)*(.12+grazing*grazing*grazing),mudFilm);
      #include <opaque_fragment>
    `)
  }
  m.needsUpdate=true
  return {dispose(){
    m.onBeforeCompile=compile
    m.customProgramCacheKey=key
    m.needsUpdate=true
  }}
}
