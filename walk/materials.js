import * as T from '../vendor/three.module.min.js'

// CC0 diffuse scans from https://polyhaven.com/a/{name}. Only fetched in Walk.
export async function loadMaterials(){
  const textures={}
  await Promise.all(['mossy_rock','leafy_grass','forest_ground_04','rock_face_03'].map(async name=>{
    try{
      const t=await new T.TextureLoader().loadAsync(new URL('./textures/'+name+'.jpg',import.meta.url).href)
      t.wrapS=t.wrapT=T.RepeatWrapping
      t.anisotropy=4
      t.colorSpace=T.SRGBColorSpace
      textures[name]=t
    }catch(e){console.warn('Using procedural fallback',name,e)}
  }))
  return textures
}

export function scan(shader,textures,normal){
  if(!textures.mossy_rock||!textures.leafy_grass||!textures.rock_face_03)return
  shader.uniforms.walkRelief=normal
  shader.fragmentShader='#ifdef WALK_RELIEF\nuniform sampler2D walkRelief;\n#endif\n'+shader.fragmentShader
  shader.uniforms.walkSlab={value:textures.rock_face_03}
  shader.uniforms.walkMoss={value:textures.mossy_rock}
  shader.uniforms.walkGrass={value:textures.leafy_grass}
  const anchor='result*=mix(.41,1.,shade'
  shader.fragmentShader='uniform sampler2D walkSlab,walkMoss,walkGrass;\n'+shader.fragmentShader.replace(anchor,`
    if(rangeToWalker<260.){
      vec3 coords=p*1000.;
      vec3 weights=pow(abs(n),vec3(5.));
      weights/=max(.001,dot(weights,vec3(1.)));
      vec3 mineral=texture2D(walkSlab,coords.xz/6.8).rgb*weights.y+
        texture2D(walkSlab,coords.xy/7.7).rgb*weights.z+
        texture2D(walkSlab,coords.zy/7.7).rgb*weights.x;
      float mica=dot(mineral,vec3(.28,.6,.12));
      vec2 detailUV=coords.xz+coords.y*vec2(.28,.51);
      vec3 lichens=texture2D(walkMoss,mat2(.71,.42,-.42,.71)*detailUV/2.9).rgb;
      vec3 graniteScan=vec3(.94,.97,1.)*(.021+mica*1.38);
      graniteScan*=.58+min(1.25,lichens.g*2.8);
      graniteScan=mix(graniteScan,lichens,.49*smoothstep(-.3,.48,canopy));
      vec3 leaves=texture2D(walkGrass,groundXY/2.65).rgb;
      float grassMix=smoothstep(.18,.79,moss+.38*(leaves.g-.22)+.22*canopy);
      #ifdef WALK_RELIEF
        if(rangeToWalker<85. && grassMix<.99){
          vec2 ry=texture2D(walkRelief,coords.xz/6.8).rg*2.-1.;
          vec2 rz=texture2D(walkRelief,coords.xy/7.7).rg*2.-1.;
          vec2 rx=texture2D(walkRelief,coords.zy/7.7).rg*2.-1.;
          vec3 relief=vec3(ry.x,0.,ry.y)*weights.y+vec3(rz,0.)*weights.z+vec3(0.,rx.y,rx.x)*weights.x;
          vec3 raised=normalize(n+.74*relief);
          float gain=dot(raised-n,walkSun);
          graniteScan*=1.+gain*(1.-smoothstep(18.,85.,rangeToWalker))*(1.-.63*walkCloud)*smoothstep(-.05,.23,walkSun.y);
        }
      #endif
      vec3 floorScan=mix(graniteScan,leaves*vec3(.53,.72,.46)*(.73+.41*mottling),grassMix);
      result=mix(result,floorScan*(.66+.24*up+.21*n.z),.81*(1.-smoothstep(22.,260.,rangeToWalker)));
    }
    `+anchor)
}

// Keep the texture objects shared by the terrain, path, steps and actors.
// Swap source images only after decoding and discard superseded GPU storage.
export function highResolutionScans(ctx){
  const originals=new Map(Object.entries(ctx.textures).map(([name,t])=>[name,t.image]))
  const normal=ctx.slabNormal={value:null}
  const mat=ctx.patch.material
  function reset(){
    if(!normal.value)return
    normal.value.dispose()
    normal.value=null
    delete mat.defines.WALK_RELIEF
    mat.needsUpdate=true
  }
  let generation=0
  function replace(texture,image){
    if(texture.image===image)return
    texture.dispose()
    texture.image=image
    texture.needsUpdate=true
  }
  ctx.onQuality(tier=>{
    const token=++generation
    if(tier!==3)reset()
    else if(!normal.value&&ctx.renderer.capabilities.maxTextures>=16){
      const image=new Image()
      image.src=new URL('./textures/ultra/rock_normal.webp',import.meta.url).href
      image.decode().then(()=>{
        if(token!==generation)return
        const t=normal.value=new T.Texture(image)
        t.wrapS=t.wrapT=T.RepeatWrapping
        t.anisotropy=4
        t.needsUpdate=true
        mat.defines??={}
        mat.defines.WALK_RELIEF=1
        mat.needsUpdate=true
      }).catch(()=>{if(token===generation)console.warn('Keeping base rock shading')})
    }
    for(const [name,image] of originals){
      const texture=ctx.textures[name]
      if(tier!==3){replace(texture,image);continue}
      if(texture.image!==image)continue
      const scan=new Image()
      scan.decoding='async'
      scan.src=new URL('./textures/ultra/'+name+'.webp',import.meta.url).href
      scan.decode().then(()=>{
        if(token===generation)replace(texture,scan)
      }).catch(()=>{if(token===generation)console.warn('Keeping base scan for',name)})
    }
  })
  return ()=>{generation++;reset();originals.clear()}
}
