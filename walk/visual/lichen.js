// w8 shares one triplanar map across all streaming batches. Its channels
// encode crust colour, and the existing vertex tints shade embedded feet.
export function mount({group}){
  const m=group.children.find(o=>o.name==='Trailside granite')?.material
  if(!m?.vertexColors || !m.map)return
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey
  const base=key.call(m)
  m.customProgramCacheKey=()=>base+'-weathered'
  m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    const anchor='diffuseColor.rgb *= stone*(.51+.79*fleck);'
    shader.fragmentShader=shader.fragmentShader.replace(anchor,`
      ${anchor}
      // G-B varies from 5/255 on granite to 49/255 on crust.
      float crust=smoothstep(.048,.159,stone.g-stone.b);
      float foot=1.-smoothstep(.044,.166,vColor.g+.034*(fleck-.61));
      float exposure=smoothstep(-.35,.87,graniteNormal.y-.31*graniteNormal.x);
      float growth=crust*(.29+.71*exposure)*(1.-foot);
      #ifdef GRANITE_ULTRA
        growth*=(1.-cover)*(1.-fissure);
      #endif
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.421,.267)*(.53+.72*fleck),growth*.72);
      #ifdef GRANITE_ULTRA
        // Pale lobes with a charcoal margin. Fade as the lobes shrink below a pixel.
        float lobeNoise=texture2D(map,plane*8.3+vec2(pits,wash)*.047).a;
        float colony=lobeNoise+.31*(pits-.5)+.12*(fleck-.61);
        float blur=min(.09,.5*fwidth(colony));
        float margin=1.-smoothstep(.008,.054+blur,abs(colony-.47));
        float lobes=smoothstep(.47-blur,.54+blur,colony);
        float resolved=1.-smoothstep(.001,.006,fwidth(plane.x)+fwidth(plane.y));
        float crustDetail=resolved*growth;
        // Dry shelves carry ochre colonies. Damp pockets favour silvery sage.
        float dry=smoothstep(.56,.88,1.-wash+.22*exposure-.36*damp);
        vec3 chalk=mix(vec3(.46,.53,.41),vec3(.63,.46,.16),dry);
        // Pale growing tips around deeper, older centres.
        float mature=smoothstep(.54,.76,colony);
        chalk=mix(chalk+vec3(.10,.10,.09),chalk*.72,mature);
        // Scattered fruiting discs with raised pale rims on older crust.
        // Keep each disc inside its cell and fade before it becomes subpixel.
        vec2 cups=plane*154.;
        float pixel=max(length(dFdx(cups)),length(dFdy(cups)));
        vec3 seed=fract(floor(cups).xyx*vec3(.1031,.1030,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        seed=fract((seed.xxy+seed.yzz)*seed.zyx);
        float radius=.09+.085*seed.z;
        float dist=length(fract(cups)-.5-(seed.xy-.5)*.54)-radius;
        float feather=.012+.5*pixel;
        float discs=mature*smoothstep(.38,.58,seed.z)*(1.-smoothstep(.08,.28,pixel));
        chalk+=vec3(.16,.15,.11)*discs*(1.-smoothstep(.0,.04+feather,abs(dist)));
        chalk=mix(chalk,vec3(.107,.071,.043),discs*(1.-smoothstep(-feather,feather,dist)));
        diffuseColor.rgb=mix(diffuseColor.rgb,chalk*(.68+.52*fleck),crustDetail*lobes*.64);
        diffuseColor.rgb*=1.-.42*margin*crustDetail;
      #endif
      // Narrow dark tide line around damp lower faces and weathered seams.
      float stain=1.-smoothstep(.22,.54,stone.r+.13*(fleck-.61));
      diffuseColor.rgb*=1.-foot*vec3(.32,.28,.24)-stain*.22;
    `)
  }
  m.needsUpdate=true
  return {dispose(){
    m.onBeforeCompile=compile
    m.customProgramCacheKey=key
    m.needsUpdate=true
  }}
}
