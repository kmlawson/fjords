import * as T from '../vendor/three.module.min.js'

// Approximate chainages on the mapped trail. Transverse planks and bowed
// handrails follow Besøksstrategi for Preikestolstien 2025–2030, figs 49–53.
const spans=[[1354,1381],[1530,1625],[1667,1719],[1810,1855]]
// The broad faces run across the path. Bake a sun-bleached centre,
// fine fibres, checks at the cut ends and a dark bevel along both edges.
function boardFinish(variant=0){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=96
  const c=canvas.getContext('2d')
  c.fillStyle='#f9f8f6'
  c.fillRect(0,0,1024,96)
  let seed=912+variant*7351
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(let i=0;i<310;i++){
    const x=rand()*1140-260,y=rand()*96
    c.strokeStyle=i%3?'rgba(72,52,34,.13)':'rgba(255,255,255,.45)'
    c.lineWidth=.4+rand()*1.6
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x+100,y+rand()*7-3,x+200+rand()*180,y+rand()*3-1.5)
    c.stroke()
  }
  if(variant){
    // Damp ends, polished walking line and growth rings around small knots.
    const wash=c.createLinearGradient(0,0,1024,0)
    wash.addColorStop(0,'rgba(47,54,35,.42)')
    wash.addColorStop(.24,'rgba(97,75,54,.08)')
    wash.addColorStop(.5,'rgba(255,255,255,.29)')
    wash.addColorStop(.76,'rgba(97,75,54,.08)')
    wash.addColorStop(1,'rgba(47,54,35,.37)')
    c.fillStyle=wash
    c.fillRect(0,0,1024,96)
    for(let j=0;j<variant%3;j++){
      const x=100+rand()*824,y=24+rand()*48
      for(let r=1;r<14;r++){
        c.beginPath()
        c.ellipse(x+r,y,r*(1.4+r*.24),r,.025,0,Math.PI*2)
        c.strokeStyle=r<5?'rgba(69,44,25,.47)':'rgba(94,66,39,.17)'
        c.lineWidth=r<5?2:rand()+.3
        c.stroke()
      }
    }
  }
  for(const x of [0,1024]){
    const sign=x?-1:1
    for(let i=0;i<6;i++){
      const y=rand()*96
      c.fillStyle='rgba(45,35,24,.46)'
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x+sign*(12+rand()*66),y+rand()*4-2)
      c.lineTo(x,y+1.6)
      c.fill()
    }
    for(const y of [22,74]){
      if(variant){
        const stain=c.createRadialGradient(x+sign*59,y,2,x+sign*59,y,8+rand()*6)
        stain.addColorStop(0,'rgba(53,30,18,.65)')
        stain.addColorStop(1,'rgba(111,61,32,0)')
        c.fillStyle=stain
        c.fillRect(x+sign*59-14,y-14,28,28)
        // Crushed fibres around the seated head. Keep the centre registered
        // with the metal instance, even on the wider span.
        c.beginPath()
        c.ellipse(x+sign*59,y,4.3,4,0,0,Math.PI*2)
        c.fillStyle='rgba(47,33,22,.66)'
        c.fill()
        c.beginPath()
        c.ellipse(x+sign*59,y,4.6,4.3,0,.28,2.6)
        c.strokeStyle='rgba(255,235,190,.58)'
        c.lineWidth=.85
        c.stroke()
      }
      c.fillStyle='#69645d'
      c.beginPath()
      c.arc(x+sign*59,y,2.6,0,2*Math.PI)
      c.fill()
    }
  }
  c.fillStyle='rgba(50,36,24,.56)'
  c.fillRect(0,0,1024,2)
  c.fillRect(0,94,1024,2)
  if(variant){
    // Shallow chips run with the grain. A pale exposed lip borders
    // the darker torn wood, mostly along the walking line.
    for(const edge of [0,96]){
      const inward=edge?-1:1
      for(let i=0;i<12;i++){
        const x=24+(rand()+rand())*460,length=9+rand()*58
        const depth=inward*(2+rand()**3*6)
        c.beginPath()
        c.moveTo(x,edge+inward)
        c.lineTo(x+length*.36,edge+depth*.7)
        c.lineTo(x+length*.42,edge+depth)
        c.lineTo(x+length,edge+inward)
        c.fillStyle='rgba(77,50,29,.54)'
        c.fill()
        c.lineWidth=1.2
        c.strokeStyle='rgba(255,244,214,.78)'
        c.stroke()
      }
    }
    // Grit dragged under a boot leaves short parallel scuffs across the grain.
    for(let j=0;j<2+variant%4;j++){
      c.save()
      c.translate(512+(rand()-rand())*330,rand()*96)
      c.rotate((rand()-.5)*.95)
      for(let i=0;i<9;i++){
        const x=rand()*36-18,y=rand()*16-8,length=4+rand()*27
        c.fillStyle='rgba(88,73,55,.17)'
        c.fillRect(x,y,1.3,length)
        c.fillStyle='rgba(255,252,233,.55)'
        c.fillRect(x+1.3,y,.9,length*.8)
      }
      c.restore()
    }
    return canvas
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Keep the entire deck in one draw call, including the different grain patterns.
function weatheredDeck(){
  const atlas=document.createElement('canvas')
  atlas.width=1024
  atlas.height=96*16
  const c=atlas.getContext('2d')
  for(let i=0;i<16;i++)c.drawImage(boardFinish(i+1),0,i*96)
  const map=new T.CanvasTexture(atlas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const material=new T.MeshLambertMaterial({map})
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv.y=(clamp(vMapUv.y,.005,.995)+mod(float(gl_InstanceID)*7.,16.))/16.;
    `)
  }
  return material
}

// Round the arrises in physical units, then return to the unit box
// used by the timber shader and the existing instance transforms.
function easedTimber(width,height,length){
  const g=new T.BoxGeometry(1,1,1,3,3,3)
  const {position,normal,uv}=g.attributes
  const size=new T.Vector3(width,height,length)
  const v=new T.Vector3(),out=new T.Vector3()
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i)
    out.set(Math.abs(v.x)>.4?Math.sign(v.x):0,
            Math.abs(v.y)>.4?Math.sign(v.y):0,
            Math.abs(v.z)>.4?Math.sign(v.z):0).normalize()
    const faceX=normal.getX(i),faceY=normal.getY(i),faceZ=normal.getZ(i)
    v.set(Math.sign(v.x)*.5,Math.sign(v.y)*.5,Math.sign(v.z)*.5)
    const inset=v.clone().multiplyScalar(-2).add(out).multiplyScalar(.004).divide(size)
    v.add(inset)
    position.setXYZ(i,v.x,v.y,v.z)
    out.multiply(size).normalize()
    normal.setXYZ(i,out.x,out.y,out.z)
    // Preserve the nail and grain registration across the top chamfers.
    if(faceY)uv.setXY(i,.5+v.x,.5-faceY*v.z)
    else uv.setXY(i,.5+faceZ*v.x-faceX*v.z,.5+v.y)
  }
  return g
}

function fasteners(planks){
  const heads=new T.InstancedMesh(new T.CylinderGeometry(.004,.005,.002,10),
    new T.MeshStandardMaterial({color:0x68645c,roughness:.65,metalness:.3}),4*planks.count)
  const matrix=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3()
  let k=0
  for(let i=0;i<planks.count;i++){
    planks.getMatrixAt(i,matrix)
    scale.setFromMatrixScale(matrix)
    scale.set(1/scale.x,1/scale.y,1/scale.z)
    for(const x of [-1,1])for(const z of [-1,1]){
      local.makeTranslation(x*(.5-59/1024),.5,z*26/96).premultiply(matrix)
      local.scale(scale)
      const patina=Math.sin(137.51*k)
      local.elements[13]+=.0005*patina
      heads.setColorAt(k,new T.Color().setRGB(1+.32*patina,.91+.42*patina,.83+.51*patina))
      heads.setMatrixAt(k++,local)
    }
  }
  return heads
}

// A longitudinal check widens on the unsupported part of the tread.
// The two slivers retain the original plank transform and grain alignment.
function splitTread(matrix,map,seed){
  const worn=new T.Group()
  matrix.decompose(worn.position,worn.quaternion,worn.scale)
  for(const side of [-1,1]){
    const g=new T.BoxGeometry(1,1,1,48,1,3)
    const {position:p,uv}=g.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
      const sag=Math.max(0,1-5*x*x)
      const splinter=Math.sin(seed+314*x)*.036+Math.sin(x*52)*.027
      const middle=.09*Math.sin(seed+x*8)+splinter
      const crack=.004+sag*(.029+.04*Math.cos(x*11)**2)
      const edge=.484-.22*Math.exp(-((x-.12*side)**2)*800)+splinter*.52
      const v=T.MathUtils.lerp(middle+side*crack,side*edge,.5+side*z)
      p.setXYZ(i,x,y-sag*(.26+side*.09+.17*v)+splinter,v)
      if(y>0)uv.setXY(i,x+.5,.5-v)
    }
    g.computeVertexNormals()
    worn.add(new T.Mesh(g,new T.MeshLambertMaterial({map,color:side>0?0x867660:0x988674})))
  }
  return worn
}

export function mount(ctx){
  const {site,group,state,at,ground,onQuality}=ctx
  ctx.onBoards=(d,offset)=>spans.some(([a,b])=>d>=a&&d<=b&&offset<=(a===1530?.96:.73))
  if(site!=='preikestolen')return
  // The plank profile also supports feet. Prepare it before the first
  // camera update, even when arriving by a link far from the trailhead.
  const profiles=new Map(),cells=new Map()
  const key=(x,z)=>Math.floor(x)*65536+Math.floor(z)
  for(const [start,end] of spans){
    const half=start===1530?.96:.73,n=Math.ceil((end-start)/.144)
    const line=Array.from({length:n+1},(_,i)=>{
      const d=start+(end-start)*i/n
      const p=at(d),a=at(d-2),b=at(d+2)
      const len=Math.hypot(b.x-a.x,b.z-a.z)||1
      const nx=(b.z-a.z)/len,nz=(a.x-b.x)/len
      let y=p.y
      for(const w of [-half,half])y=Math.max(y,ground(p.x+w*nx,p.z+w*nz))
      return {x:p.x,z:p.z,nx,nz,y:y+.025+.12*Math.min(1,(d-start)/2,(end-d)/2)}
    })
    // Spread sharp ridges under either edge into a continuous ramp.
    const rise=.34*(end-start)/n
    for(let i=1;i<=n;i++)line[i].y=Math.max(line[i].y,line[i-1].y-rise)
    for(let i=n-1;i>=0;i--)line[i].y=Math.max(line[i].y,line[i+1].y-rise)
    profiles.set(start,line)
    for(let i=0;i<n;i++){
      const a=line[i],b=line[i+1],dx=b.x-a.x,dz=b.z-a.z
      const segment={a,b,dx,dz,len2:dx*dx+dz*dz,half}
      for(let x=Math.floor(a.x-half-.2);x<=a.x+half+.2;x++){
        for(let z=Math.floor(a.z-half-.2);z<=a.z+half+.2;z++){
          const k=key(x,z)
          if(!cells.has(k))cells.set(k,[])
          cells.get(k).push(segment)
        }
      }
    }
  }
  ctx.deckHeight=(x,z)=>{
    const nearby=cells.get(key(x,z))
    if(!nearby)return -Infinity
    let top=-Infinity,closest=Infinity
    for(const {a,b,dx,dz,len2,half} of nearby){
      const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(len2||1),0,1)
      const ex=x-a.x-t*dx,ez=z-a.z-t*dz
      const dist2=ex*ex+ez*ez
      if(dist2<=half*half&&dist2<closest){
        closest=dist2
        top=a.y+t*(b.y-a.y)+.041
      }
    }
    return top
  }
  const sections=[]
  let finish,ultra=state.quality===3
  const upgrades=[]
  onQuality?.(tier=>{
    ultra=tier===3
    for(const apply of upgrades)apply(ultra)
  })
  function build(start,end){
    const wide=start===1530
    const half=wide?.96:.73
    const n=Math.ceil((end-start)/.144)
    const planks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({map:finish??=boardFinish()}),n)
    const frame=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2*Math.ceil(n/10)+100)
    let deck=planks
    const dummy=new T.Object3D()
    let count=0
    function beam(a,b,width,depth,tone){
      const delta=new T.Vector3().subVectors(b,a)
      dummy.position.lerpVectors(a,b,.5)
      dummy.scale.set(width,depth,delta.length())
      dummy.rotation.set(-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),Math.atan2(delta.x,delta.z),0,'YXZ')
      dummy.updateMatrix()
      deck.setMatrixAt(count,dummy.matrix)
      deck.setColorAt(count++,new T.Color(tone))
    }
    const line=profiles.get(start)
    function point(i,side=0,dy=0){
      const p=line[i]
      return new T.Vector3(p.x+side*p.nx,p.y+dy,p.z+side*p.nz)
    }
    let worn
    const timber=[0xbfae98,0xc4b6a4,0xd1c4b0,0xbfb3a3,0xd0c5b9]
    for(let i=0;i<n;i++){
      const a=point(i),b=point(i+1)
      a.lerp(b,.045)
      beam(i%2?a:b,i%2?b:a,2*half,.078,timber[Math.floor(1000*Math.abs(Math.sin(i*75.33)))%5])
      if((wide&&i===247)||(start===1667&&i===97)){
        worn=splitTread(dummy.matrix,finish,i)
        count--
      }
    }
    planks.count=count
    deck=frame
    count=0
    for(const s of [-1,1]){
      const x=s*(half-.11)
      for(let i=0;i<n;i+=10)beam(point(i,x,-.105),point(Math.min(n,i+10),x,-.105),.13,.16,0x69533f)
      if(wide){
        const rail=(i,h)=>point(n-43+i*2,x,h+.28*Math.sin(Math.PI*i/20))
        for(let i=0;i<=20;i++){
          if(i%5===0)beam(point(n-43+i*2,x),rail(i,.81),.12,.12,0x897863)
          if(i<20)for(const h of [.81,.43])beam(rail(i,h),rail(i+1,h),.1,.095,0xb6a592)
        }
      }
    }
    deck.count=count
    const section=new T.Group()
    section.add(planks,frame)
    group.add(section)
    if(worn)section.add(worn)
    const plain=planks.geometry,straight=frame.geometry,original=planks.material
    let heads
    function apply(enabled){
      if(enabled===!!heads)return
      if(enabled){
        planks.geometry=easedTimber(2*half,.078,.138)
        frame.geometry=easedTimber(.11,.12,.7)
        planks.material=weatheredDeck()
        plain.dispose()
        straight.dispose()
        heads=fasteners(planks)
        planks.add(heads)
      }else{
        planks.remove(heads)
        heads.geometry.dispose()
        heads.material.dispose()
        heads.dispose()
        heads=null
        planks.geometry.dispose()
        frame.geometry.dispose()
        planks.material.map.dispose()
        planks.material.dispose()
        planks.material=original
        planks.geometry=plain
        frame.geometry=straight
      }
    }
    upgrades.push(apply)
    apply(ultra)
    return section
  }
  function update(){
    spans.forEach(([a,b],i)=>{
      const visible=state.d>=a-115&&state.d<=b+115
      if(visible&&!sections[i])sections[i]=build(a,b)
      if(sections[i])sections[i].visible=visible
    })
  }
  update()
  return {update,dispose(){for(const apply of upgrades)apply(false);finish?.dispose();for(const section of sections)section?.children.forEach(mesh=>mesh.dispose?.())}}
}
