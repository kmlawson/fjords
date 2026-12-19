import {ShaderChunk} from '../../vendor/three.module.min.js'

// Bend in metre space after each plant's random rotation. The moving pressure
// wave crosses all species together, with faster eddies on the low foliage.
function projection(crown){
  return ShaderChunk.project_vertex.replace('mvPosition = instanceMatrix * mvPosition;',`
    mvPosition = instanceMatrix * mvPosition;
    vec2 stemXZ = instanceMatrix[3].xz;
    float blade = clamp(position.y, 0., 1.);
    // A slower front breaks up the regular wave train and veers the wind.
    float front = sin(walkWindTime * .53 - dot(stemXZ, vec2(.11, -.13)));
    float gust = .72 * sin(walkWindTime * 1.45 - dot(stemXZ, vec2(.36, -.18))
                           + .8 * front) + .28 * front;
    float ripple = sin(walkWindTime * ${crown?'2.7':'5.6'} -
                       dot(stemXZ, vec2(.83, -.57)) + position.x * 2.);
    float lean = .32 + .49 * gust + (.23 + .12 * gust) * ripple;
    float walkWindBend = blade * blade * lean * ${crown?'.018':'.095'};
    vec2 breeze = vec2(.89, -.45) + vec2(.45, .89) * (.22 * front + .09 * ripple);
    mvPosition.xz += breeze * (instanceMatrix[1].y * walkWindBend);
    // Lower bending tips slightly to keep stems from stretching.
    mvPosition.y -= .5 * instanceMatrix[1].y * walkWindBend * walkWindBend;
    #ifdef WALK_TIP_WIND
      // Pin each spray at its twig and let gusts lift the exposed end.
      float freeTip = step(.03, uv.x) * clamp(uv.y, 0., 1.);
      float flutter = sin(walkWindTime * 7.1 - dot(mvPosition.xz, vec2(2.2, -1.1))
                          + position.y * 5. + ripple);
      float flex = freeTip * freeTip * blade * (.68 + .32 * gust)
                   * min(.042, instanceMatrix[1].y * ${crown?'.004':'.025'});
      mvPosition.y += flex * (.65 * flutter + .35 * lean);
      mvPosition.xz += vec2(.45, .89) * flex * ripple;
    #endif
  `)
}

export function mount({group,state,reduced,onQuality}){
  if(reduced)return
  const time={value:state.time}
  const restore=new Map()
  for(const mesh of group.children){
    if(!mesh.isInstancedMesh)continue
    const m=mesh.material,crown=mesh.userData.crown
    // w7 tags both canopy and shrubs. Understory species share one
    // unlit vertex-colour material on non-indexed leaf triangles.
    if(typeof crown!=='boolean' && !(m.isMeshBasicMaterial && m.vertexColors &&
       !m.map && !mesh.geometry.index && !mesh.geometry.attributes.normal))continue
    if(restore.has(m))continue
    const original=m.onBeforeCompile,cache=m.customProgramCacheKey
    const key=cache.call(m)+'-walkWind-'+(crown?'high':'low')
    const project=projection(crown)
    m.customProgramCacheKey=()=>key
    m.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer)
      shader.uniforms.walkWindTime=time
      shader.vertexShader='uniform float walkWindTime;\n'+
        shader.vertexShader.replace('#include <project_vertex>',project)
    }
    m.needsUpdate=true
    m.defines ??= {}
    if(typeof crown==='boolean')onQuality(tier=>{
      if((tier===3)===!!m.defines.WALK_TIP_WIND)return
      if(tier===3)m.defines.WALK_TIP_WIND=1
      else delete m.defines.WALK_TIP_WIND
      m.needsUpdate=true
    })
    restore.set(m,()=>{
      if(typeof crown==='boolean')delete m.defines.WALK_TIP_WIND
      m.onBeforeCompile=original
      m.customProgramCacheKey=cache
      m.needsUpdate=true
    })
  }
  return {
    update(){time.value=state.time},
    dispose(){for(const reset of restore.values())reset()}
  }
}
