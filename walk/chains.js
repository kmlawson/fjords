import * as T from '../vendor/three.module.min.js'

// Approximate runs on Nonsbakken and Smellryggen. See Kjeragstien
// visitor strategy 2025–2030, pp. 27–32. Distances are plan metres.
const runs=[[230,327,1],[452,526,-1],[575,629,1],
  [2170,2239,-1],[2260,2372,1],[2460,2527,1]]

export function mount({site,group,at,ground,state}){
  if(site!=='kjerag')return
  const V=T.Vector3,up=new V(0,1,0),axis=new V(1,0,0)
  const dummy=new T.Object3D()
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.023,.027,1,8),
    new T.MeshLambertMaterial({color:0x545354}),64)
  const links=new T.InstancedMesh(new T.TorusGeometry(.022,.0065,5,10),
    new T.MeshPhongMaterial({color:0x898986,specular:0x63615c}),3200)
  group.add(posts,links)
  posts.frustumCulled=links.frustumCulled=false
  function anchor(d,side){
    const a=at(d-1.5),b=at(d+1.5),p=at(d)
    const k=side*.85/Math.max(.2,Math.hypot(a.x-b.x,a.z-b.z))
    const x=p.x+(a.z-b.z)*k,z=p.z+(b.x-a.x)*k
    return new V(x,ground(x,z)+.91,z)
  }
  function add(mesh){
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }
  let last=-Infinity
  function update(){
    if(Math.abs(state.d-last)<6)return
    last=state.d
    posts.count=links.count=0
    for(const [start,end,side] of runs){
      if(last<start-60||last>end+60)continue
      const n=Math.ceil((end-start)/3.4)
      let previous
      for(let i=0;i<=n;i++){
        const d=start+(end-start)*i/n
        if(Math.abs(d-last)>60)continue
        const current=anchor(d,side)
        dummy.position.copy(current)
        dummy.position.y-=.45
        dummy.scale.set(1,1.03,1)
        dummy.quaternion.identity()
        add(posts)
        if(previous){
          const tangent=new V().subVectors(current,previous)
          const steps=Math.ceil(tangent.length()/.059)
          for(let j=0;j<steps;j++){
            const t=(j+.5)/steps
            dummy.position.lerpVectors(previous,current,t)
            dummy.position.y-=.6*t*(1-t)
            const dir=tangent.clone().addScaledVector(up,1.2*t-.6)
            dummy.scale.set(dir.length()/steps/.033,1,1)
            dummy.quaternion.setFromUnitVectors(axis,dir.normalize())
            dummy.rotateX(j%2?.57:2.14)
            add(links)
          }
        }
        previous=current
      }
    }
    for(const mesh of [posts,links]){
      mesh.visible=mesh.count>0
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
    }
  }
  update()
  return {update,dispose(){posts.dispose();links.dispose()}}
}
