import * as T from './vendor/three.module.min.js'

// The complete strip is cheap to navigate at 2 m. Substitute 1 m geometry
// in the visible 200 m sections when close, retaining only a small margin.
export function hikeTerrain(mesh,heights,camera){
  const geom=mesh.geometry,{width,height,widthSegments:w,heightSegments:h}=geom.parameters
  const stride=w*2+1
  const cache=new Map(),frustum=new T.Frustum(),matrix=new T.Matrix4()
  const tiles=mesh.userData.tiles
  function sample(x,z,step){
    const i=Math.max(0,Math.min(2*w-step,Math.floor(x/step)*step))
    const j=Math.max(0,Math.min(2*h-step,Math.floor(z/step)*step))
    const k=j*stride+i,a=(x-i)/step,b=(z-j)/step,row=step*stride
    const p=heights[k],q=heights[k+step],r=heights[k+row]
    return (p+(q-p)*a+(r-p)*b+Math.max(a+b-1,0)*(p-q-r+heights[k+row+step]))/20
  }
  mesh.userData.summitHeight=(x,z)=>sample(x,z,1)
  let fine=false
  mesh.userData.sample=(x,z)=>sample(x,z,fine?1:2)
  function refine(tile){
    const bounds=tile.geometry.boundingBox
    const x=Math.round(1000*(bounds.min.x+width/2)),z=Math.round(1000*(bounds.min.z+height/2))
    const g=new T.PlaneGeometry(.2,.2,200,200)
    const {position,uv}=g.attributes
    for(let j=0,k=0;j<=200;j++)for(let i=0;i<=200;i++,k++){
      const a=x+i,b=z+j
      position.setXYZ(k,a/1000-width/2,heights[b*stride+a]/20000,b/1000-height/2)
      uv.setXY(k,a/(w*2),1-b/(h*2))
    }
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return {base:tile.geometry,g,x,z}
  }
  geom.addEventListener('dispose',()=>{for(const {g,base} of cache.values()){g.dispose();base.dispose()}})
  mesh.userData.refine=(span,eye=camera,reach=.16)=>{
    fine=span<.85
    mesh.userData.fine=fine
    eye.updateMatrixWorld()
    mesh.updateMatrixWorld()
    matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(mesh.matrixWorld)
    frustum.setFromProjectionMatrix(matrix)
    for(const tile of tiles){
      let entry=cache.get(tile)
      const bounds=(entry?.base||tile.geometry).boundingSphere
      if(!fine||(eye.isPerspectiveCamera?bounds.center.distanceTo(eye.position)>bounds.radius+reach:frustum.planes.some(p=>p.distanceToPoint(bounds.center)<-bounds.radius-.025))){
        if(entry){tile.geometry=entry.base;entry.g.dispose();cache.delete(tile)}
        continue
      }
      if(!entry){entry=refine(tile);cache.set(tile,entry)}
      tile.geometry=entry.g
      const color=geom.attributes.color
      if(color&&entry.lighting!==color.version){
        const rgb=new Float32Array(201*201*3)
        for(let j=0,k=0;j<=200;j++)for(let i=0;i<=200;i++,k+=3){
          const s=3*(Math.round((j+entry.z)/2)*(w+1)+Math.round((i+entry.x)/2))
          for(let n=0;n<3;n++)rgb[k+n]=color.array[s+n]
        }
        entry.g.setAttribute('color',new T.BufferAttribute(rgb,3))
        entry.lighting=color.version
      }
    }
  }
}
