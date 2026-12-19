import * as T from '../vendor/three.module.min.js'

// Øygardstøl, https://kjerag.info/parking-at-kjerag/
// OSM service lane [36266,8470]–[36260,8481]. The short gravel
// connection and granite edging are illustrative, outside the lane.
export function mount({site,group,ground,at,ultraGeometry}){
  if(site!=='kjerag')return
  const start=at(0)
  const ux=.878,uz=.479
  const point=(d,s)=>[start.x+ux*d-uz*s,start.z+uz*d+ux*s]
  let seed=421
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const positions=[],colors=[],indices=[]
  const color=new T.Color(0x988d7a)
  for(let i=0;i<=28;i++){
    const d=i*.19
    const width=1.1+.092*d+.13*rand()
    for(let j=0;j<=16;j++){
      const [x,z]=point(d,width*(j/8-1))
      positions.push(x,ground(x,z)+.035,z)
      const tint=(.72+.44*rand())*(.78+.22*Math.min(1,j/2,(16-j)/2))
      colors.push(color.r*tint,color.g*tint,color.b*tint)
      const k=i*17+j
      if(i&&j)indices.push(k-18,k-17,k,k-18,k,k-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const lane=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}))
  const edging=[]
  group.add(lane)
  const stone=new T.DodecahedronGeometry(1)
  // White leaves the original instance tints intact on lighter tiers.
  stone.setAttribute('color',new T.BufferAttribute(new Float32Array(stone.attributes.position.count*3).fill(1),3))
  const rocks=new T.InstancedMesh(stone,new T.MeshStandardMaterial({vertexColors:true}),240)
  const o=new T.Object3D()
  for(let i=0;i<240;i++){
    const edge=i<10,d=edge?1.25+.85*(i%5)+.17*rand():5.25*rand()
    const s=edge?(i<5?-1:1)*(1.34+.09*d+.23*rand()):(rand()*2-1)*(1.1+.09*d)
    const [x,z]=point(d,s)
    const r=edge?.23+.19*rand():.012+.047*rand()
    if(edge)edging.push({x,z,r})
    o.position.set(x,ground(x,z)+(edge?-.04:.035),z)
    o.rotation.set(rand()*.3,edge?-.8+.8*rand():rand()*6,rand()*.4)
    o.scale.set(r,r*(.55+.47*rand()),r*.8)
    o.updateMatrix()
    rocks.setMatrixAt(i,o.matrix)
    rocks.setColorAt(i,color.setHex(edge?0x817e78:0xa49b89).multiplyScalar(.52+.74*rand()))
  }
  ultraGeometry(lane,()=>gravel(positions,colors,indices,edging))
  ultraGeometry(rocks,granite)
  group.add(rocks)
  return {dispose(){rocks.dispose()}}
}

// Cut sloping faces into the stone and flatten the exposed crown.
// Derive displacement from position so adjacent facets stay joined.
function granite(){
  const geo=new T.DodecahedronGeometry(1,2)
  const p=geo.attributes.position
  const rgb=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    // A recessed, darker seam follows the same tilted bed around the sides.
    const bed=y+.22*x-.14*z+.045*Math.sin(8*z+3*x)
    const seam=Math.max(0,1-Math.abs(bed-.19)/.14)
    const r=1+.07*Math.sin(6*x+4*z-2*y)+.045*Math.cos(9*y+5*z)-.065*seam
    const grain=.11*Math.sin(53*x+27*y)*Math.cos(49*z-37*y)
    const quartz=.23*Math.max(0,1-Math.abs(bed-.42)/.12)
    const tint=.79+.27*y+grain+quartz-.22*seam
    rgb.push(tint,tint,tint+.05*y)
    // A diagonal fracture clips one corner across both bedding planes.
    const cut=Math.max(0,(x*r+y*r-z*r-1.26)/3)
    p.setXYZ(i,Math.min(.86+.18*z,x*r-cut),Math.min(.79-.15*x+.08*z,y*r-cut),Math.max(-.87+.19*y,z*r+cut))
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

// Scatter small angular chips directly on the existing triangles. Batch
// them with the lane so the added detail costs no extra draw calls.
function gravel(positions,colors,indices,edging){
  const xyz=positions.slice(),rgb=colors.slice(),faces=indices.slice()
  let seed=827
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const ab=new T.Vector3(),ac=new T.Vector3(),origin=new T.Vector3()
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
    origin.fromArray(positions,a)
    ab.fromArray(positions,b).sub(origin)
    ac.fromArray(positions,c).sub(origin)
    const normal=ab.cross(ac)
    const sx=-normal.x/normal.y,sz=-normal.z/normal.y
    // The compacted walking line wanders slightly. Loose chips collect
    // along its shoulders, where fewer boots press them into the fines.
    const row=Math.floor(i/96),column=Math.floor(i/6)%16
    const offset=column-7.5-.85*Math.sin(row*.24)
    const wear=Math.exp(-offset*offset/10)
    const count=Math.floor(1.35+1.65*(1-wear)+rand())
    for(let j=0;j<count;j++){
      const u=Math.sqrt(rand()),v=rand()*u
      const sample=k=>(1-u)*positions[a+k]+(u-v)*positions[b+k]+v*positions[c+k]
      const x=sample(0),y=sample(1),z=sample(2)
      const r=.005+.021*rand()**1.6*(1-.43*wear),angle=2*Math.PI*rand()
      // Mix pale quartz and dark slate into the weathered tan gravel.
      const mineral=rand()
      const shade=mineral<.09?.45+.24*rand():mineral<.26?.055+.07*rand():.14+.23*rand()
      const warm=mineral<.09?.18:mineral<.26?-.4:rand(),width=.42+.46*rand()
      const cos=Math.cos(angle),sin=Math.sin(angle)
      // Seat each shard in its triangle, with a chipped ridge and flat facets.
      function chip(dx,h,dz,t){
        const ox=r*(cos*dx-sin*dz*width),oz=r*(sin*dx+cos*dz*width)
        return [x+ox,y+sx*ox+sz*oz+r*(h-.12*wear),z+oz,shade*t]
      }
      function facet(...corners){
        for(const [px,py,pz,t] of corners){
          faces.push(xyz.length/3)
          xyz.push(px,py,pz)
          rgb.push(t,t*(1-.14*warm),t*(1-.32*warm))
        }
      }
      const left=chip(-.39,.21+.24*rand(),.08,1.04)
      const right=chip(.27,.32+.31*rand(),-.09,1.2)
      const rim=[]
      for(let k=0;k<6;k++){
        const theta=-k*Math.PI/3
        rim.push(chip(Math.cos(theta)*(.72+.45*rand()),-.12,Math.sin(theta),.56+.32*rand()))
      }
      for(let k=0;k<6;k++)facet(k===0||k===5?right:left,rim[k],rim[(k+1)%6])
      facet(right,rim[1],left)
      facet(left,rim[5],right)
    }
  }
  // Bake contact shade into both the lane and its loose chips.
  for(let i=0;i<xyz.length;i+=3){
    for(const {x,z,r} of edging){
      const d2=((xyz[i]-x)**2+(xyz[i+2]-z)**2)/(r*r)
      if(d2>=2.56)continue
      const shade=1-.59*(1-d2/2.56)**2
      for(let k=0;k<3;k++)rgb[i+k]*=shade
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
