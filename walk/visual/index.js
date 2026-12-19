import {scan} from '../materials.js?v=61'
import {mount as steps} from './steps.js?v=86'
import {mount as wood} from './wood.js?v=86'
import {mount as botany} from './botany.js?v=86'
import {mount as hiker} from './hiker.js?v=86'
import {mount as trail} from './trail.js?v=86'
import {mount as lichen} from './lichen.js?v=86'
import {mount as lighting} from './light.js?v=86'
import {mount as sky} from './sky.js?v=86'
import {mount as occlusion} from './occlusion.js?v=86'
import {install as turf} from './turf.js?v=86'
import {mount as contacts} from './contacts.js?v=86'
import {mount as wind} from './wind.js?v=87'
import {install as stone} from './stone.js?v=86'

// Chain after floor.js and release before it so the map regains its shader.
function terrain(ctx){
  const {patch}=ctx
  const ao=occlusion(ctx),light=lighting(ctx)
  const m=patch.material
  m.defines??={}
  ctx.onQuality(tier=>{
    if(tier===3)m.defines.WALK_ULTRA=1
    else delete m.defines.WALK_ULTRA
    m.needsUpdate=true
  })
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey
  const base=key.call(m)
  m.customProgramCacheKey=()=>base+'-walk-relief-1'
  m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    scan(shader,ctx.textures,ctx.slabNormal)
    stone(shader)
    turf(shader)
    ao.install(shader)
    light.install(shader)
  }
  m.needsUpdate=true
  return {update(){ao.update();light.update()},dispose(){
    light.dispose()
    // Drop cached programs referencing this walk's AO and grove textures.
    // The overview rebuilds the restored material on its next render.
    delete m.defines.WALK_ULTRA
    m.dispose()
    ao.dispose()
    m.onBeforeCompile=compile
    m.customProgramCacheKey=key
    m.needsUpdate=true
  }}
}

export function mount(ctx){
  const parts=[]
  function dispose(){
    while(parts.length)parts.pop()?.dispose?.()
  }
  try{
    for(const init of [terrain,contacts,wind,botany,hiker,sky,trail,lichen,steps,wood])parts.push(init(ctx))
  }catch(error){
    dispose()
    throw error
  }
  return {update(dt){
    for(const part of parts)part?.update?.(dt)
  },dispose}
}
