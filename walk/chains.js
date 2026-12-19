import * as T from '../vendor/three.module.min.js'

// Approximate runs on Nonsbakken and Smellryggen. See Kjeragstien
// visitor strategy 2025–2030, pp. 27–32. Distances are plan metres.
// Slim steel uprights and dark alternating links on the first ascent:
// https://www.earthtrekkers.com/kjeragbolten-hike-complete-guide/
const runs=[[230,327,1],[452,526,-1],[575,629,1],
  [2170,2239,-1],[2260,2372,1],[2460,2527,1]]

// Bake wear into the shared mesh so each run stays a single draw call.
function steel(geometry,finish){
  const p=geometry.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const v=finish(x,y,z)*(1+.045*Math.sin(423*x+736*y+251*z))
    colors.push(v,v,v)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geometry
}

// Form the link from round stock with two straight sides. Precompensate
// for the nominal pitch scale used by the shared instance matrices.
function forgedLink(){
  const path=new T.Curve()
  path.getPoint=(t,p=new T.Vector3())=>{
    const q=t*4,i=Math.min(3,Math.floor(q)),u=q-i
    const side=i<2?1:-1
    if(i%2)return p.set(side*.014*(1-2*u),side*.014,0)
    const angle=(u-.5)*Math.PI
    return p.set(side*.014*(1+Math.cos(angle)),side*.014*Math.sin(angle),0)
  }
  path.getPointAt=path.getPoint
  // Match the tangent to the same quarter segments as the tube centres.
  path.getTangentAt=path.getTangent
  // Contact with neighbouring links burnishes the inside of each bend.
  // Raised flash from butt welding on one straight leg. Concentrate
  // samples at the join without increasing the cost of every link.
  const tube=new T.TubeGeometry(path,32,.005,10,true)
  const {position:pos,normal}=tube.attributes
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i)
    if(y<.008||Math.abs(x)>.012)continue
    const r=1+.15*Math.exp(-x*x/.000009)
    pos.setXYZ(i,x*.76,.014+(y-.014)*r,pos.getZ(i)*r)
    // Analytic slope keeps the highlights continuous across the UV seam.
    const nx=.01*x*(r-1)/(.76*.000009),scale=1/Math.hypot(1,nx)
    normal.setXYZ(i,nx*scale,normal.getY(i)*scale,normal.getZ(i)*scale)
  }
  return steel(tube,(x,y)=>
    y>.008&&Math.abs(x)<.001?1.23:
    Math.abs(x)>.018 && Math.hypot(Math.abs(x)-.014,y)<.013?1.55:.88
  ).scale(.025/.045,1,1)
}

export function mount({site,group,at,ground,state,ultraGeometry,onQuality}){
  if(site!=='kjerag')return
  const V=T.Vector3,up=new V(0,1,0),axis=new V(1,0,0)
  const dummy=new T.Object3D(),patina=new T.Color()
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.017,.019,1,8),
    new T.MeshLambertMaterial({color:0x818585}),64)
  const links=new T.InstancedMesh(new T.TorusGeometry(.016,.005,5,10),
    new T.MeshPhongMaterial({color:0x626564,specular:0x63615c}),4800)
  const eyes=new T.InstancedMesh(new T.TorusGeometry(.04,.009,6,12),posts.material,64)
  // At a distance the links merge into a single dark strand.
  const strands=new T.InstancedMesh(new T.CylinderGeometry(.013,.013,1,5,1,true),links.material,512)
  // Turn the shaft, flared socket and weld collar as one continuous profile.
  ultraGeometry(posts,()=>steel(new T.LatheGeometry([
    [0,-.5],[.028,-.5],[.028,-.322],[.03,-.32],[.03,-.314],
    [.028,-.312],[.028,-.309],[.026,-.307],[.021,-.306],[.019,-.302],
    [.017,.469],[.019,.472],[.021,.474],[.021,.479],[.019,.481],
    [.019,.484],[.022,.487],[.023,.493],[.021,.497],[.018,.5],[0,.5]
  ].map(([r,y])=>new T.Vector2(r,y)),32),(_,y)=>y<-.32?.52:y<-.302||y>.469?
    (Math.abs(y-.481)<.001||Math.abs(y+.312)<.001?.48:1.17):.94))
  ultraGeometry(eyes,()=>steel(new T.TorusGeometry(.04,.009,16,48),
    (x,y)=>y<-.033?.65:Math.hypot(x,y)<.036?1.35:1))
  ultraGeometry(links,forgedLink)
  ultraGeometry(strands,()=>new T.CylinderGeometry(.013,.013,1,10,1,true))
  const shaft=posts.material,chain=links.material
  let last=-Infinity,detail=false
  onQuality(tier=>{
    detail=tier===3
    last=-Infinity
    if(tier===3 && posts.material===shaft){
      posts.material=eyes.material=new T.MeshPhongMaterial({
        color:0x888e90,specular:0x858784,shininess:48,vertexColors:true})
      links.material=chain.clone()
      links.material.vertexColors=true
      links.material.shininess=56
    }else if(tier!==3 && posts.material!==shaft){
      posts.material.dispose()
      links.material.dispose()
      posts.material=eyes.material=shaft
      links.material=chain
    }
  })
  posts.userData.chainPosts=true
  const meshes=[posts,eyes,links,strands]
  group.add(...meshes)
  for(const mesh of meshes)mesh.frustumCulled=false
  function anchor(d,side){
    const a=at(d-1.5),b=at(d+1.5),p=at(d)
    const k=side*.85/Math.max(.2,Math.hypot(a.x-b.x,a.z-b.z))
    const x=p.x+(a.z-b.z)*k,z=p.z+(b.x-a.x)*k
    return new V(x,ground(x,z)+.88+.045*Math.sin(d),z)
  }
  function add(mesh){
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }
  // Sample the drape by arc length. A uniform horizontal step stretches
  // the uphill links and packs the downhill links into one another.
  const distances=new Float64Array(33)
  function update(){
    if(Math.abs(state.d-last)<6)return
    last=state.d
    for(const mesh of meshes)mesh.count=0
    for(const [start,end,side] of runs){
      if(last<start-60||last>end+60)continue
      const n=Math.ceil((end-start)/3.4)
      let previous
      for(let i=0;i<=n;i++){
        const d=start+(end-start)*i/n
        if(Math.abs(d-last)>60)continue
        const current=anchor(d,side)
        dummy.position.copy(current)
        dummy.position.y-=.54
        dummy.scale.set(1,1.01,1)
        dummy.quaternion.identity()
        add(posts)
        const a=at(d-1),b=at(d+1)
        dummy.position.copy(current)
        dummy.scale.setScalar(1)
        dummy.rotation.set(0,Math.atan2(b.x-a.x,b.z-a.z),0)
        add(eyes)
        if(previous){
          const tangent=new V().subVectors(current,previous)
          // Keep the drape above convex granite between adjacent anchors.
          let sag=.68+.16*Math.sin(d)
          for(let k=1;k<12;k++){
            const t=k/12,p=dummy.position.lerpVectors(previous,current,t)
            sag=Math.min(sag,(p.y-ground(p.x,p.z)-.18)/(t*(1-t)))
          }
          const close=Math.abs(d-last)<18
          let steps=close?Math.ceil(tangent.length()/.045):10
          let segment=1
          if(close&&detail){
            const horizontal=Math.hypot(tangent.x,tangent.z)
            for(let k=1;k<=32;k++){
              const slope=tangent.y+sag*((2*k-1)/32-1)
              distances[k]=distances[k-1]+Math.hypot(horizontal,slope)/32
            }
            steps=Math.max(1,Math.round(distances[32]/.045))
          }
          for(let j=0;j<steps;j++){
            let t=(j+.5)/steps
            if(close&&detail){
              const length=t*distances[32]
              while(segment<32&&distances[segment]<length)segment++
              const left=distances[segment-1]
              t=(segment-1+(length-left)/(distances[segment]-left))/32
            }
            dummy.position.lerpVectors(previous,current,t)
            dummy.position.y-=sag*t*(1-t)
            const dir=tangent.clone().addScaledVector(up,sag*(2*t-1))
            if(!close){
              // Each chord follows the same parabola as the detailed links.
              dummy.position.y+=sag/(4*steps*steps)
              dummy.scale.set(1,dir.length()/steps+.003,1)
              dummy.quaternion.setFromUnitVectors(up,dir.normalize())
              add(strands)
              continue
            }
            dummy.scale.set((detail?distances[32]:dir.length())/steps/.025,1,1)
            dummy.quaternion.setFromUnitVectors(axis,dir.normalize())
            // A slack chain twists slowly between the eyes.
            const twist=detail?.32*Math.sin(d+5*t)+.05*Math.sin(j*1.37+d):0
            dummy.rotateX((j%2?.57:2.14)+twist)
            // Adjacent links weather together. Damp low spots collect
            // more oxide, while frequently handled steel stays bright.
            if(detail){
              const wear=.94+.09*Math.sin(j*2.17+d)+.06*Math.sin(9*t+d)
              const oxide=Math.max(0,Math.sin(14*t+d)+.35*Math.sin(j*3.9)-.52)*t*(1-t)
              links.setColorAt(links.count,patina.setRGB(wear+.32*oxide,wear-.65*oxide,wear-1.3*oxide))
            }else if(links.instanceColor)links.setColorAt(links.count,patina.setScalar(1))
            add(links)
          }
        }
        previous=current
      }
    }
    for(const mesh of meshes){
      mesh.visible=mesh.count>0
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
      if(mesh.visible&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  update()
  return {update,dispose(){for(const mesh of meshes)mesh.dispose()}}
}
