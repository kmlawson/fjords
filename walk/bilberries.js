import * as T from '../vendor/three.module.min.js'

const monthInNorway=new Intl.DateTimeFormat('en',{timeZone:'Europe/Oslo',month:'numeric'})

// Stable ground coordinates keep a patch in place when revisiting the trail.
function hash(i,j,salt){
  let n=Math.imul(i,73856093)^Math.imul(j,19349663)^salt
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}
function field(x,z,span,salt){
  const u=x/span,v=z/span,i=Math.floor(u),j=Math.floor(v)
  const a=T.MathUtils.smoothstep(u-i,0,1),b=T.MathUtils.smoothstep(v-j,0,1)
  const row=k=>T.MathUtils.lerp(hash(i,k,salt),hash(i+1,k,salt),a)
  return T.MathUtils.lerp(row(j),row(j+1),b)/4294967296
}

// A handful of angular green shoots with alternating folded leaves.
// Keep the fruit sockets in the same local coordinates as the leaf axils.
function shrub(sockets,detail=false){
  const positions=[],colors=[],twins=[]
  function triangle(a,b,c,tint){
    positions.push(...a,...b,...c)
    const color=new T.Color(tint)
    for(const p of [a,b,c])colors.push(...color.clone().multiplyScalar(.46+1.8*p[1]).toArray())
  }
  for(let i=0;i<7;i++){
    const angle=i*2.4,c=Math.cos(angle),s=Math.sin(angle)
    const h=.32-.019*i
    function point(t,w=0,y=0,out=0){
      const d=(.04+.023*i)*t+out
      return [c*d-s*w,h*t+y,s*d+c*w]
    }
    triangle(point(0,-.004,-.05),point(0,.004,-.05),point(1),0x739332)
    if(detail){
      // A second face keeps the angular shoot visible edge-on.
      const a=point(0,0,-.05,-.002),b=point(0,0,-.05,.002)
      triangle(a,b,point(1,0,0,.001),0x526e24)
      triangle(a,point(1,0,0,.001),point(1,0,0,-.001),0x9bb74a)
    }
    for(let j=0;j<8;j++){
      const t=.32+.09*j,w=(j%2?1:-1)*(.047-.001*j)
      const base=point(t),tip=point(t,w,.012,.02)
      const left=point(t,.62*w,.005,-.004),right=point(t,.46*w,.008,.024)
      if(detail){
        // New leaves stand upright while older tips curl towards the ground.
        const lift=.007*Math.sin(i*11+j*5)+.002*(j-4)
        tip[1]+=lift
        const rib=point(t,w*.53,.009+.44*lift,.010)
        const young=j>=6
        for(const side of [-1,1]){
          const a=point(t,w*.28,.002+.15*lift,.004+side*.009)
          const b=point(t,w*.58,.004+.49*lift,.011+side*.013)
          const d=point(t,w*.83,.008+.8*lift,.016+side*.007)
          const shade=side<0?(young?0x8daf39:0x587e25):(young?0xabc950:0x739d32)
          triangle(base,a,rib,shade)
          triangle(a,b,rib,shade)
          triangle(b,d,rib,young?0x9bbe43:0x80a837)
          triangle(d,tip,rib,shade)
          const edge=point(t,w*.53,.0088+.44*lift,.010+side*.0008)
          triangle(base,rib,edge,0xb4cb61)
          triangle(edge,rib,tip,0xa2c251)
        }
      }else{
        triangle(base,left,tip,0x779b32)
        triangle(base,right,tip,0x91b844)
      }
      if(j===5+i%3||j===3&&i%2){
        const socket=point(t,-.015,-.012,.009)
        triangle(base,point(t+.012),socket,0x769432)
        sockets.push(new T.Vector3(...socket))
        if(detail&&j===3){
          const twin=point(t,-.004,-.021,.016)
          triangle(base,point(t+.007),twin,0x86a33f)
          twins.push(new T.Vector3(...twin))
        }
      }
    }
  }
  // Preserve the order of shared sockets so fruit stays put at the LOD boundary.
  sockets.push(...twins)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geometry
}

// Concentric rings form the recessed blossom scar and five raised sepals.
function flowerOrBerry(flower){
  const positions=[],colors=[],indices=[],color=new T.Color()
  // Pendulous pink bells in spring, with a green calyx and a flared rim.
  // Both profiles start at the lower pole and end at the upper pole.
  const rings=flower?[
    [0,-2.4,0x773e3b],[1.7,-3.7,0xab565c],[2.3,-4,0xffdac1],
    [2,-3,0xffb4ac],[3.2,-1,0xe48483],[3.4,1.6,0xe6a196],
    [2.4,3.2,0xf2c5a1],[1.9,3.4,0x98a342],[0,4,0x647c2a]
  ]:[
    [0,-4.2,0x11142f],[2.8,-3.3,0x191e45],[4.2,-1.6,0x252e65],
    [4.5,.4,0x394882],[3.9,2.2,0x6078ae],[2.6,3.5,0x829ac8],
    [1.5,3.9,0x546492],[1.1,4.1,0x34365b],[.73,3.5,0x171632],[0,3.4,0x100f24]
  ]
  rings.forEach(([radius,y,tint],k)=>{
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,n=k*10+i,m=k*10+(i+1)%10
      const lobe=k===(flower?2:7)&&i%2
      const r=(radius+(lobe?.35:0))*.001
      positions.push(r*Math.cos(a),(y+(lobe?(flower?-.48:.55):0))*.001,r*Math.sin(a))
      const bloom=.87+.18*Math.cos(a)+.12*Math.sin(i*7+k*13)
      colors.push(...color.set(tint).multiplyScalar(bloom).toArray())
      if(k>0)indices.push(n-10,n,m,m,m-10,n-10)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geometry
}

export function mount(ctx){
  const {group,ground,at,site,width,height,state,plantSite}=ctx
  if(site!=='preikestolen')return {update(){},dispose(){}}
  const {green,water,close}=plantSite
  const sockets=[],fruitMatrix=new T.Matrix4(),matrix=new T.Matrix4(),offset=new T.Vector3(),color=new T.Color()
  function batch(geometry,capacity){
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    group.add(mesh)
    return mesh
  }
  const spacing=.31,maxRadius=5.6
  const capacity=(2*Math.ceil(maxRadius/spacing)+1)**2
  const leaves=batch(shrub(sockets),capacity)
  // Powdery bloom on top and a dark blossom scar.
  const berry=new T.SphereGeometry(.0045,6,4),tones=[]
  for(let i=0;i<berry.attributes.position.count;i++){
    const y=berry.attributes.position.getY(i)/.0045
    tones.push(...color.set(y>.95?0x151535:y>.5?0x7898e0:y>0?0x4159b2:0x202665).toArray())
  }
  berry.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  const fruit=batch(berry,capacity*sockets.length)
  const scale=new T.Vector3(),tilt=new T.Matrix4()
  const nearRadius=2.1,nearCapacity=(2*Math.ceil(nearRadius/spacing)+1)**2
  const nearSockets=[],batches=[leaves,fruit]
  let nearLeaves,nearFruit,flower=false,ultra=false
  let lastX=Infinity,lastZ,cover,hour,month,radius=maxRadius
  ctx.onQuality(tier=>{
    ultra=tier===3
    if(ultra&&!nearLeaves){
      nearLeaves=batch(shrub(nearSockets,true),nearCapacity)
      nearFruit=batch(flowerOrBerry(flower),nearCapacity*nearSockets.length)
      batches.push(nearLeaves,nearFruit)
    }else if(!ultra&&nearLeaves){
      for(const mesh of batches.splice(2)){
        group.remove(mesh)
        mesh.dispose()
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      nearLeaves=nearFruit=null
      nearSockets.length=0
    }
    radius=maxRadius-.7*(3-tier)
    lastX=Infinity
  })
  function update(){
    const p=state.roam||at(state.d),key=green(100,100)
    const nextHour=Math.floor(state.seconds/3600)
    if(hour!==nextHour){
      hour=nextHour
      const next=Number.isFinite(hour)?Number(monthInNorway.format(state.seconds*1000)):0
      if(month!==next)lastX=Infinity
      month=next
    }
    if(Math.hypot(p.x-lastX,p.z-lastZ)<.85&&cover===key)return
    lastX=p.x
    lastZ=p.z
    cover=key
    for(const mesh of batches)mesh.count=0
    if(month>=5&&month<=10&&p.x<2250+radius){
      const crop=month===7?.56:month===8?1:month===9?.38:0
      leaves.material.color.set(month===10?0xbd5032:month===9?0xffcd81:0xffffff)
      if(ultra){
        nearLeaves.material.color.copy(leaves.material.color)
        const flowering=month===5||month===6
        if(flower!==flowering){
          flower=flowering
          nearFruit.geometry.dispose()
          nearFruit.geometry=flowerOrBerry(flower)
        }
      }
      const cx=Math.floor(p.x/spacing),cz=Math.floor(p.z/spacing),reach=Math.ceil(radius/spacing)
      for(let i=cx-reach;i<=cx+reach;i++)for(let j=cz-reach;j<=cz+reach;j++){
        let seed=hash(i,j,9281)
        const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
        const x=(i+random())*spacing,z=(j+random())*spacing
        if(x<2||z<2||x>width-2||z>height-2||Math.hypot(x-p.x,z-p.z)>radius)continue
        const density=T.MathUtils.smoothstep(green(x,z),.21,.55)*(1-T.MathUtils.smoothstep(x,1750,2250))
        // Metre-scale clearings and ragged margins around broad mats of shoots.
        const patch=.72*field(x,z,4.8,71)+.28*field(x,z,1.1,205)
        if(random()>=density*T.MathUtils.smoothstep(patch,.28,.56))continue
        if(close(x,z,1.21)||water(x,z)>.035||
          Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))>.65)continue
        const size=.76+.5*random(),spread=size*(1.15+.35*random()),light=.62+.4*random()
        matrix.makeRotationY(random()*Math.PI*2).scale(offset.set(spread,size,spread)).setPosition(x,ground(x,z),z)
        const detail=ultra&&Math.hypot(x-p.x,z-p.z)<nearRadius
        const foliage=detail?nearLeaves:leaves,berries=detail?nearFruit:fruit
        foliage.setMatrixAt(foliage.count,matrix)
        foliage.setColorAt(foliage.count++,color.setScalar(light))
        const setting=detail&&flower?(month===5?.48:.8):crop
        if(!setting)continue
        // Fruit set varies independently from leaf cover, even on neighbouring stems.
        const bounty=.68*field(x,z,2.3,527)+.32*field(x,z,.63,317)
        const chance=setting*(.015+.985*T.MathUtils.smoothstep(bounty,.33,.71))*(.62+.48*random())
        for(const socket of detail?nearSockets:sockets){
          const pick=random(),r=.72+.52*random(),bloom=.69+.39*random()
          if(pick>=chance)continue
          offset.copy(socket).applyMatrix4(matrix)
          if(detail){
            // Turn each crown independently, keeping its orientation stable as the crop thins.
            fruitMatrix.makeRotationY(r*12).multiply(tilt.makeRotationX((bloom-.87)*3))
              .scale(scale.set(r,.98*r,r))
          }else fruitMatrix.makeScale(r,.92*r,r)
          berries.setMatrixAt(berries.count,fruitMatrix.setPosition(offset))
          color.setScalar(light*bloom)
          if(!(detail&&flower)){
            // Worn wax exposes a darker violet skin beneath the dusty blue bloom.
            const worn=T.MathUtils.smoothstep(.98-bloom,0,.29)
            color.g*=1-.38*worn
            color.b*=1-.22*worn
          }
          berries.setColorAt(berries.count++,color)
        }
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      // Replace pending ranges too, since culled patches may skip uploads.
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
      mesh.computeBoundingSphere()
    }
  }
  return {update,dispose(){for(const mesh of batches)mesh.dispose()}}
}
