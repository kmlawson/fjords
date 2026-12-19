// Sample the rendered hardware in walk-local metres. Chain instances are
// recycled as the walker advances, while timber sections are built lazily.
export function supports({group,ground,state,at}){
  const posts=group.children.find(m=>m.isInstancedMesh &&
    m.userData.chainPosts)
  const cache=new WeakMap()
  function sleepers(frame){
    const a=frame.instanceMatrix.array, points=[]
    for(let i=0;i<frame.count*16;i+=16){
      // The local Y column gives beam depth. Skip handrails above the deck.
      if(Math.abs(Math.hypot(a[i+4],a[i+5],a[i+6])-.16)>.001)continue
      const length=Math.hypot(a[i+8],a[i+10])
      const n=Math.max(1,Math.ceil(length/.28))
      const angle=Math.atan2(a[i+10],a[i+8])
      for(let j=0;j<n;j++){
        const t=(j+.5)/n-.5
        const x=a[i+12]+t*a[i+8], z=a[i+14]+t*a[i+10]
        const gap=a[i+13]+t*a[i+9]-.08-ground(x,z)
        // Overlap along the grain so each beam reads as a continuous strip.
        if(gap<.22){
          const contact=1-Math.max(0,gap)/.22
          points.push({x,z,angle,along:length/n*.76+.05*contact,across:.055+.12*contact})
        }
      }
    }
    return points
  }
  return shadow=>{
    const p=state.roam || at(state.d)
    if(posts?.visible){
      const a=posts.instanceMatrix.array
      for(let i=0;i<posts.count*16;i+=16)shadow(a[i+12],a[i+14],.102)
    }
    for(const section of group.children){
      // A split tread adds a third child after the deck and frame.
      if(!section.isGroup || !section.visible || section.children.length<2)continue
      const [deck,frame]=section.children
      if(!deck.isInstancedMesh || !deck.material.map?.isCanvasTexture ||
         !frame.isInstancedMesh || !frame.material.isMeshLambertMaterial)continue
      if(!cache.has(frame))cache.set(frame,sleepers(frame))
      for(const {x,z,along,across,angle} of cache.get(frame)){
        if(Math.abs(x-p.x)<18 && Math.abs(z-p.z)<18)shadow(x,z,along,across,angle)
      }
    }
  }
}
