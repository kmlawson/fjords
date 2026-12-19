import * as T from '../vendor/three.module.min.js'

// Register during mount. Apply once after every model and material hook exists,
// then only when the user changes tiers, never in the frame loop.
export function modelQuality(ctx){
  const listeners=[]
  ctx.onQuality=fn=>{
    listeners.push(fn)
    // Boardwalk sections may first enter range after the walk has started.
    if(ctx.state.quality!==undefined)fn(ctx.state.quality)
  }
  ctx.applyQuality=tier=>{
    listeners.forEach(fn=>fn(tier))
  }
  // Use for meshes with their own geometry. Keep the light original for
  // switching back and release the high resolution buffers on downgrade.
  ctx.ultraGeometry=(mesh,build)=>{
    const original=mesh.geometry
    ctx.onQuality(tier=>{
      if(tier===3){
        if(mesh.geometry===original){
          mesh.geometry=build(original)
          // Release the previous GPU allocation. Three reuploads the original
          // vertex data if the walker returns to a lighter tier.
          original.dispose()
        }
      }else if(mesh.geometry!==original){
        mesh.geometry.dispose()
        mesh.geometry=original
      }
    })
  }
}

export function mount({root,renderer,state,nb,group,textures,applyQuality}){
  const key='fjords.walk.quality'
  const control=document.createElement('label')
  const title=nb?'Kvalitet':'Quality'
  control.innerHTML=`<style>
  .walk-quality{position:absolute;right:14px;top:151px;pointer-events:auto;border-radius:18px;background:#fffef7f7;color:#193e39;box-shadow:0 4px 16px #102f3033;padding:0 10px;font:600 13px system-ui;display:flex;gap:5px;align-items:center}
  .walk-quality select{color:inherit;background:transparent;border:0;font:inherit;height:40px;cursor:pointer}
  @media(max-width:600px),(max-height:460px){.walk-quality{top:114px}.walk-quality span{display:none}}
  </style><span>${title}</span><select aria-label="${title}"></select>`
  control.className='walk-quality'
  root.append(control)
  const menu=control.querySelector('select')
  const labels=nb?['Lav','Middels','Høy','Ultrahøy']:['Low','Medium','High','Ultra High']
  labels.forEach((label,i)=>menu.add(new Option(label,i)))
  menu.value=matchMedia('(pointer:coarse)').matches?'1':'2'
  try{
    const saved=localStorage.getItem(key)
    if(saved&&/^[0-3]$/.test(saved))menu.value=saved
  }catch{}
  const original=renderer.getPixelRatio()
  const actors=[]
  group.traverse(o=>{if(o.userData.walkPerson)actors.push(o)})
  function resize(){
    const i=state.quality
    const ratio=[.75,1,Math.max(1.5,Math.min(devicePixelRatio,2)),Math.max(2.25,Math.min(devicePixelRatio*1.5,3))][i]
    const budget=[5,9,17,28][i]*1e6
    renderer.setPixelRatio(Math.min(ratio,Math.sqrt(budget/(innerWidth*innerHeight)),renderer.capabilities.maxTextureSize/Math.max(innerWidth,innerHeight)))
  }
  function apply(){
    const i=state.quality=Number(menu.value)
    resize()
    for(const texture of Object.values(textures)){
      texture.anisotropy=Math.min([1,4,8,16][i],renderer.capabilities.getMaxAnisotropy())
      texture.needsUpdate=true
    }
    applyQuality(i)
    for(const actor of actors){
      actor.geometry.dispose()
      actor.geometry=new T.SphereGeometry(1,[8,12,18,32][i],[6,9,14,24][i])
    }
  }
  menu.onchange=()=>{
    apply()
    menu.blur()
    try{localStorage.setItem(key,menu.value)}catch{}
  }
  apply()
  window.addEventListener('resize',resize)
  return {dispose(){
    window.removeEventListener('resize',resize)
    renderer.setPixelRatio(original)
  }}
}
