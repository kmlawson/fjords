import * as T from './vendor/three.module.min.js'

// Preserve one position/normal/UV buffer and the exact triangle diagonals.
// Reorder only indices, so each section occupies a contiguous draw range.
export function sections(mesh,size){
  const g=mesh.geometry,{widthSegments:w,heightSegments:h}=g.parameters
  const indices=g.index.array,pos=g.attributes.position
  const tiles=[]
  let n=0
  for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size){
    const right=Math.min(w,x+size),bottom=Math.min(h,y+size),start=n
    let lo=Infinity,hi=-Infinity
    for(let j=y;j<=bottom;j++){
      let a=j*(w+1)+x
      for(let i=x;i<=right;i++,a++){
        const z=pos.getY(a)
        lo=Math.min(lo,z);hi=Math.max(hi,z)
        if(i===right||j===bottom)continue
        indices[n++]=a;indices[n++]=a+w+1;indices[n++]=a+1
        indices[n++]=a+w+1;indices[n++]=a+w+2;indices[n++]=a+1
      }
    }
    const part=new T.BufferGeometry()
    part.attributes=g.attributes
    part.index=g.index
    part.setDrawRange(start,n-start)
    const pad=mesh.userData.coords?.length?0:.1
    part.boundingBox=new T.Box3(new T.Vector3(pos.getX(x),lo-pad,pos.getZ(y*(w+1))),
      new T.Vector3(pos.getX(right),hi+pad,pos.getZ(bottom*(w+1))))
    part.boundingSphere=part.boundingBox.getBoundingSphere(new T.Sphere())
    const tile=new T.Mesh(part,mesh.material)
    tiles.push(tile)
    mesh.add(tile)
  }
  mesh.userData.tiles=tiles
  g.setDrawRange(0,0)
  g.addEventListener('dispose',()=>tiles.forEach(t=>t.geometry.dispose()))
}

// At the overview, a single draw call costs less than culling every tile.
export function sectionMode(mesh,span){
  const split=span<mesh.geometry.parameters.width*.55
  if(mesh.userData.split===split)return
  mesh.userData.split=split
  mesh.geometry.setDrawRange(0,split?0:Infinity)
  for(const tile of mesh.userData.tiles)tile.visible=split
}
