import {shadedBuilding} from '../building-light.js'
import * as T from '../vendor/three.module.min.js'
import {sites} from './catalogue.js'

// Bake opaque architectural details into a single shaded mesh per site.
// Reuse the result as terrain detail and vertical exaggeration change.
function bake(group){
  group.updateMatrixWorld(true)
  const vertices=[],colors=[],v=new T.Vector3(),n=new T.Vector3(),color=new T.Color()
  const light=new T.Vector3(.32,.84,.43).normalize()
  group.traverseVisible(part=>{
    if(!part.isMesh)return
    const g=part.geometry,{position,normal,color:tint}=g.attributes
    const transform=new T.Matrix3().getNormalMatrix(part.matrixWorld)
    for(let i=0;i<(g.index?.count??position.count);i++){
      const k=g.index?g.index.getX(i):i
      const mat=Array.isArray(part.material)?part.material[g.groups.find(s=>s.start<=i&&i<s.start+s.count)?.materialIndex??0]:part.material
      v.fromBufferAttribute(position,k).applyMatrix4(part.matrixWorld)
      vertices.push(v.x,v.y,v.z)
      color.copy(mat.color)
      if(tint&&mat.vertexColors)color.multiply(new T.Color().fromBufferAttribute(tint,k))
      if(normal&&!mat.isMeshBasicMaterial)color.multiplyScalar(.59+.41*Math.max(0,n.fromBufferAttribute(normal,k).applyNormalMatrix(transform).dot(light)))
      colors.push(color.r,color.g,color.b)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const model=new T.Mesh(geometry,shadedBuilding(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  model.scale.setScalar(.001)
  return model
}
export function architecture(scene){
  const models=new Map()
  function update(active,width,height,west,north,sample){
    for(const site of sites){
      const x=site.x/1000-west,z=site.z/1000-north
      let model=models.get(site)
      if(!active||x<0||z<0||x>=width||z>=height){
        if(model)model.visible=false
        continue
      }
      if(!model){
        model=bake(site.build())
        models.set(site,model)
        scene.add(model)
      }
      model.position.set(x-width/2,sample(x,z),z-height/2)
      model.visible=true
    }
  }
  return {update,hide(){for(const model of models.values())model.visible=false}}
}
export function replaced(data){
  const skip=new Set()
  for(const [i,[x,z]] of data.entries()){
    if(sites.some(s=>(s.x-x)**2+(s.z-z)**2<=s.r**2))skip.add(i)
  }
  return skip
}
