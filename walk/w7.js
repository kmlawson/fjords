import * as T from '../vendor/three.module.min.js'

const tau=2*Math.PI
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}

// Unit-height templates with baked light variation across leaves and shoots.
function plant(kind){
  const positions=[],colors=[],r=random(732+kind)
  function face(a,b,c,tint,light){
    positions.push(...a,...b,...c)
    const color=new T.Color(tint).multiplyScalar(light)
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b)
  }
  function ring(x,y,z,w,n,offset,jitter){
    return Array.from({length:n},(_,i)=>{
      const a=i*tau/n+offset,d=w*(1-jitter*r())
      return [x+Math.cos(a)*d,y+w*jitter*(r()-.5),z+Math.sin(a)*d]
    })
  }
  function crown(x,y,z,w,h,n,color,spire=false){
    const edge=ring(x,y,z,w,n,r()*tau,.38)
    for(let i=0;i<n;i++){
      const a=edge[i],b=edge[(i+1)%n]
      face(a,b,[x,y+h,z],color,.74+r()*.52)
      face(b,a,[x,y-h*(spire?.14:.72),z],color,.48+r()*.21)
    }
  }
  function stem(x,y,z,w,color){
    const base=ring(0,-.09,0,w,5,0,.13),tip=ring(x,y,z,w*.24,5,0,0)
    for(let i=0;i<5;i++){
      const j=(i+1)%5
      face(base[i],base[j],tip[i],color,.64+i*.09)
      face(tip[i],base[j],tip[j],color,.64+i*.09)
    }
  }
  if(kind===0){
    stem(0,.94,0,.019,0x695243)
    for(let i=0;i<7;i++){
      const y=.23+i*.106,w=(1-i*.116)*.235
      crown(0,y,0,w,.22-i*.014,11,[0x294333,0x32503d,0x416049][i%3],true)
    }
  }else if(kind===1){
    stem(.048,.88,0,.021,0xbbb298)
    stem(-.115,.62,.05,.012,0x9e9784)
    for(let i=0;i<12;i++){
      const a=i*2.4,y=.41+i*.043,d=.17*(1-i/14)
      const x=.035+d*Math.cos(a),z=d*Math.sin(a)
      face([0,y-.21,0],[.026,y-.21,.013],[x,y,z],0x776f55,1)
      crown(x,y,z,.125+r()*.074,.15,6,[0x62743a,0x748447,0x82914c][i%3])
    }
  }else if(kind===2){
    for(let i=0;i<6;i++){
      const x=r()-.5,z=r()-.5,y=.29+r()*.31
      crown(x,y,z,.47,.48,4,i%2?0x646631:0x50532b)
      if(i%2) crown(x,y+.35,z,.16,.26,3,0xad6881)
    }
  }else{
    for(let i=0;i<16;i++){
      const x=r()-.5,z=r()-.5
      face([x-.067,-.24,z],[x+.067,-.24,z+.06],[1.65*x,.36+r()*.69,z*1.68],
        i%3?0x959447:0xb7a365,.6+r()*.6)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  return geometry
}

// Index the full corridor so folded sections of the route remain clear.
function corridor(route){
  const grid=new Map()
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z
    const segment={a,dx,dz,len:dx*dx+dz*dz||1}
    for(let j=Math.floor((Math.min(a.z,b.z)-4)/8);j<=(Math.max(a.z,b.z)+4)/8;j++)
      for(let k=Math.floor((Math.min(a.x,b.x)-4)/8);k<=(Math.max(a.x,b.x)+4)/8;k++){
        const key=j*1024+k
        if(!grid.has(key))grid.set(key,[])
        grid.get(key).push(segment)
      }
  }
  return (x,z,w)=>{
    const list=grid.get(Math.floor(z/8)*1024+Math.floor(x/8))
    if(!list)return false
    for(const {a,dx,dz,len} of list){
      const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/len,0,1)
      if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<w*w)return true
    }
    return false
  }
}

export function mount({group,patch,route,ground,state,at,width,height,site}){
  const close=corridor(route),matrix=new T.Matrix4(),color=new T.Color()
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const batches=[600,600,450,2100].map((size,i)=>{
    const mesh=new T.InstancedMesh(plant(i),material,size)
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  })
  const [west,north]=patch.userData.corner
  // Crop regional cover to this tile once. Retain only the red channel.
  function raster(img,regional,step){
    const c=document.createElement('canvas')
    c.width=width/step
    c.height=height/step
    const g=c.getContext('2d')
    if(regional)g.drawImage(img,west*img.width/45,north*img.height/38,width*img.width/45000,height*img.height/38000,0,0,c.width,c.height)
    else g.drawImage(img,0,0,c.width,c.height)
    const data=g.getImageData(0,0,c.width,c.height).data
    const stride=c.width,red=new Uint8Array(data.length/4)
    for(let i=0;i<red.length;i++)red[i]=data[i*4]
    c.width=c.height=0
    return (x,z)=>red[Math.floor(z/step)*stride+Math.floor(x/step)]/255
  }
  const water=raster(patch.userData.water.image,false,2)
  let last=-Infinity,green=()=>.42,forest=()=>0
  const images=['habitat.png','vegetation.webp'].map((file,i)=>{
    const img=new Image()
    img.onload=()=>{
      if(i)green=raster(img,true,4)
      else forest=raster(img,true,5)
      last=-Infinity
    }
    img.src=new URL('../'+file+(i?'':'?v=4'),import.meta.url).href
    return img
  })
  function scatter(center,step,radius,salt,trees){
    const cx=Math.floor(center.x/step),cz=Math.floor(center.z/step),span=Math.ceil(radius/step)
    for(let j=cz-span;j<=cz+span;j++)for(let i=cx-span;i<=cx+span;i++){
      const rand=random(Math.imul(i,73856093)^Math.imul(j,19349663)^salt)
      const x=(i+.12+.76*rand())*step,z=(j+.12+.76*rand())*step
      if(x<1||z<1||x>=width-1||z>=height-1||water(x,z)>.08)continue
      const distance=(x-center.x)**2+(z-center.z)**2
      if(distance>radius*radius)continue
      const growth=green(x,z),y=ground(x,z)
      if(y<4||growth<.22)continue
      let kind,h
      if(trees){
        if(y>655||rand()>forest(x,z)*Math.min(1,(growth-.2)*3))continue
        kind=y>480||rand()<.36?1:0
        h=(4+rand()*6)*(kind?.78:1)*T.MathUtils.clamp((705-y)/260,.28,1)
      }else{
        if(rand()>(growth-.19)*1.42)continue
        kind=rand()<.145?2:3
        h=(kind===2?.22:.095)*(1+rand()*1.4)*(y>760?.66:1)
      }
      const mesh=batches[kind]
      if(mesh.count>=mesh.instanceMatrix.count||close(x,z,trees?1.55+h*.21:1.02+h))continue
      const slope=Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
      if(slope>(trees?.82:.94))continue
      const w=h*(.77+.4*rand())
      matrix.makeRotationY(tau*rand()).scale(new T.Vector3(w,h,w)).setPosition(x,y-.025,z)
      mesh.setMatrixAt(mesh.count,matrix)
      mesh.setColorAt(mesh.count++,color.setScalar(.72+.48*rand()))
    }
  }
  function update(){
    if(Math.abs(last-state.d)<3)return
    last=state.d
    const center=at(last)
    for(const mesh of batches)mesh.count=0
    if(site==='preikestolen')scatter(center,4.6,73,3951,true)
    scatter(center,.69,21,9134,false)
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  return {update,dispose(){
    for(const img of images)img.onload=null
    for(const mesh of batches)mesh.dispose()
  }}
}
