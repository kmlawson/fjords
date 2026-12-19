import * as T from '../vendor/three.module.min.js'

// Besøksstrategi for Kjeragstien 2025–2030, pp. 29–30. Approximate
// the bog paving and stream crossing at the two local profile minima.
export function mount({site,group,at,state,ground}){
  if(site!=='kjerag')return
  const stretches=[[1075,1098],[2010,2020]]
  const meshes=stretches.map(([start,end])=>{
    let seed=start
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    const xyz=[],rgb=[],indices=[]
    function vertex(x,y,z,c){
      xyz.push(x,y,z)
      rgb.push(c,c*.96,c*.87)
    }
    // Compute common cross sections so successive stones turn together.
    function section(d){
      const a=at(d-1.5),b=at(d+1.5),p=at(d)
      const len=Math.hypot(b.x-a.x,b.z-a.z)
      return s=>[p.x-(b.z-a.z)*s/len,p.z+(b.x-a.x)*s/len]
    }
    for(let d=start;d<end;){
      const next=d+.48+.33*rand()
      const a=section(d),b=section(next-.025)
      const p=at((d+next)/2)
      const top=p.y+.095+rand()*.033
      const split=rand()>.57?[ -.56,rand()*.34-.17,.56 ]:[-.56,.56]
      for(let k=1;k<split.length;k++){
        const left=split[k-1]+.014,right=split[k]-.014
        const ring=[a(left),a(right),b(right),b(left)]
        const base=xyz.length/3,c=.24+.18*rand()
        for(const [x,z] of ring){
          const y=top-rand()*.019
          const inset=.06+.1*rand()
          vertex(x+(p.x-x)*inset,y,z+(p.z-z)*inset,c)
          vertex(x,y-.037,z,c*.72)
          vertex(x,Math.min(y-.24,ground(x,z)-.03),z,c*.31)
        }
        indices.push(base,base+3,base+6,base,base+6,base+9)
        for(let j=0;j<4;j++)for(let h=0;h<2;h++){
          const l=base+3*j+h,r=base+3*((j+1)%4)+h
          indices.push(l,l+1,r,r,l+1,r+1)
        }
      }
      d=next
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}))
    group.add(mesh)
    return mesh
  })
  function update(){
    meshes.forEach((mesh,i)=>{mesh.visible=state.d>stretches[i][0]-95&&state.d<stretches[i][1]+95})
  }
  update()
  return {update}
}
