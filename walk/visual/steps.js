// w11 expands each wedge into five consecutive triangles, shared by
// both stairs and chips. Interpolate the same weathering along each rim
// even as the moving trail replaces its geometry.
export function mount(ctx){
  const {group}=ctx
  const path=group.children.find(({material:m})=>m?.isMeshLambertMaterial &&
    m.polygonOffset && m.transparent && m.map?.isDataTexture)
  if(!path)return
  const m=group.children.find(({geometry:g,material:s})=>s?.map===path.material.map &&
    s.isMeshLambertMaterial && s.flatShading && s.vertexColors && !g.index)?.material
  if(!m)return
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey,base=key.call(m)
  let ultra=false
  ctx.onQuality(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    m.needsUpdate=true
  })
  m.customProgramCacheKey=()=>base+(ultra?'-step-granite':'-step-rims')
  m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    const header='varying float stepDepth;\n'
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      int corner=gl_VertexID%15;
      // 0 tread centre, 1 rolled edge, 2 riser, 3 buried skirt
      stepDepth=corner==0 ? 0. :
        (corner<=3 || corner==5 || corner==6) ? 1. :
        (corner==10 || corner==13 || corner==14) ? 3. : 2.;
    `)
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${ultra?'float stepHeight;':''}
      {
        float grain=texture2D(map,mat2(2.8,.48,-.48,2.8)*vMapUv).r-.5;
        float damp=smoothstep(2.02,2.94,stepDepth+.28*grain);
        float worn=1.-smoothstep(.0,.46,abs(stepDepth-1.12+.23*grain));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.51,.43),damp);
        diffuseColor.rgb*=1.+.33*grain+.20*worn;
        ${ultra?`
        // Broken mineral bands and salt-and-pepper inclusions fade at distance.
        float nearStone=1.-smoothstep(2.,8.,length(vViewPosition)*1000.);
        vec2 strata=mat2(.93,.37,-.37,.93)*vMapUv;
        float seam=texture2D(map,strata*vec2(1.6,12.)+vec2(.31,.042*grain)).r;
        float fleck=texture2D(map,strata*19.).r;
        float quartz=smoothstep(.57,.76,seam)*smoothstep(.34,.61,fleck);
        float pits=1.-smoothstep(.24,.43,fleck+.07*worn);
        diffuseColor.rgb*=1.+nearStone*(vec3(.36,.32,.28)*quartz
          -vec3(.38)*pits+.24*(fleck-.5))*(1.-.6*damp);
        // Crustose lichen collects on the damp riser below the worn lip.
        // Reuse the filtered grain for patch boundaries and a pale margin.
        float crust=grain+.25*(seam-.5)+.13*(fleck-.5);
        float colony=nearStone*smoothstep(1.65,2.32,stepDepth)*(1.-.8*damp);
        float cover=smoothstep(.105,.16,crust)*colony;
        float core=smoothstep(.16,.21,crust);
        vec3 lichen=mix(vec3(1.28,1.31,1.01),vec3(.69,.82,.48),core);
        diffuseColor.rgb*=mix(vec3(1.),lichen,cover);
        // Raised quartz and pitted grain in metres. The worn lip is smoother.
        stepHeight=(.0018*grain+.0012*seam+.0007*quartz-.0006*pits)
          *nearStone*(1.-.68*worn)+.0008*cover;
        `:''}
      }
    `)
    if(ultra)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      {
        // Convert filtered height differences to a surface gradient in view
        // space. Limit its slope on tiny chips and near grazing angles.
        vec3 dx=-1000.*dFdx(vViewPosition),dy=-1000.*dFdy(vViewPosition);
        vec3 across=cross(dy,normal),along=cross(normal,dx);
        float area=dot(dx,across);
        vec3 slope=across*dFdx(stepHeight)+along*dFdy(stepHeight);
        normal=normalize(normal-sign(area)*slope/max(abs(area)+4.*length(slope),1.e-10));
      }
    `)
  }
  m.needsUpdate=true
  return {dispose(){
    m.onBeforeCompile=compile
    m.customProgramCacheKey=key
    m.needsUpdate=true
  }}
}
