import * as T from '../vendor/three.module.min.js'

const tau=2*Math.PI
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}

// One seeded, alpha-tested branch texture per species, shared across the
// corridor. Midribs begin at bottom centre so boughs meet their trunks.
function bough(pine){
  const c=document.createElement('canvas'),g=c.getContext('2d'),r=random(pine?724:113)
  c.width=c.height=256
  g.lineCap='round'
  function line(x,y,a,b,w,color){
    g.strokeStyle=color
    g.lineWidth=w
    g.beginPath()
    g.moveTo(x,y)
    g.lineTo(a,b)
    g.stroke()
  }
  const bark=pine?'#685640':'#726453'
  line(128,256,128,13,4,bark)
  for(let i=0;i<31;i++){
    const q=i/31,y=249-q*223,sign=i%2?1:-1
    const d=sign*(.55+r()*.45)*(pine?115*(1-q)**.63:95*Math.sin(.5+q*2.4))
    const h=Math.min(16+r()*50,y-16)
    line(128,y,128+d,y-h,1.6,bark)
    for(let k=0;k<21;k++){
      const t=r(),x=128+t*d,z=y-t*h
      const l=(.45+.55*r())*(.65+t*.35)*(.7+.3*q)
      if(pine){
        const a=x+sign*(9+r()*14),b=z-19+r()*28
        line(x,z,a,b,2,'#2b4126')
        for(let j=0;j<5;j++){
          const u=r()
          line(x+(a-x)*u,z+(b-z)*u,a+sign*r()*9,b-13+r()*24,1.45,
            'rgb('+[115*l,151*l,98*l].join(',')+')')
        }
      }else{
        const a=x-19+38*r(),b=z-r()*24
        line(x,z,a,b,1,bark)
        g.fillStyle='rgb('+[158*l,186*l,103*l].join(',')+')'
        g.beginPath()
        g.ellipse(a,b,3+r()*3,5+r()*4,tau*r(),0,tau)
        g.fill()
      }
    }
  }
  g.fillStyle='white'
  g.fillRect(0,248,8,8)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

function plant(kind){
  const positions=[],colors=[],uv=[],r=random(732+kind),pine=kind===0,shrub=kind>=2
  function point(x,y,z,u,v,color){
    positions.push(x,y,z)
    uv.push(u,v)
    colors.push(color.r,color.g,color.b)
  }
  function stem(x,y,z,w,color){
    const n=6
    for(let i=0;i<n;i++){
      const tint=new T.Color(color).multiplyScalar(.56+r()*.49)
      for(const j of [0,1,2,1,3,2]){
        const a=(i+(j%2))*tau/n,top=j>1,k=w*(top?.19:1)
        point(k*Math.cos(a)+(top?x:0),top?y:-.09,k*Math.sin(a)+(top?z:0),.015,.015,tint)
      }
    }
  }
  if(pine)stem(0,.99,0,.015,0x695243)
  else if(!shrub){
    stem(.048,.87,0,.015,0xbbb298)
    stem(-.115,.62,.05,.011,0x9e9784)
  }
  const count=shrub?13:pine?72:41
  for(let i=0;i<count;i++){
    const t=i/count,a=i*2.4+r()*.45,dx=Math.cos(a),dz=Math.sin(a)
    const y=shrub?-.05:pine?.16+t*.81:.19+t*.59
    const d=(.72+r()*.47)*(shrub?.99-t*.77:pine?.25*(1-t)**.69:.26*(1-.54*t))
    const rise=shrub?.4+t*.6:pine?(t-.39)*.13+.12*(r()-.5):.16+r()*.12
    const w=shrub?.41:pine?.45*d:.119
    const alt=!pine&&!shrub&&i%3===1&&y<.62
    const x=shrub||pine?0:alt?-.115*y/.62:.048*y/.87,z=alt?.05*y/.62:0
    const tint=new T.Color(kind===2?0xdbad91:0xffffff).multiplyScalar((.8+r()*.77)*(.67+.73*t))
    for(const angle of [r()*.8-.4,1.05+r()*.65]){
      for(const j of [0,1,2,1,3,2]){
        const u=j%2,v=j>1?1:0,side=(2*u-1)*w*(v?1:.72)
        const f=d*v-(pine?0:side*Math.sin(angle)*.72)
        point(x+dx*f-dz*side*Math.cos(angle),y+rise*v+side*Math.sin(angle)*(pine?1:.62),
          z+dz*f+dx*side*Math.cos(angle),.04+.92*u,v,tint)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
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

export function mount(ctx){
  const {group,patch,route,ground,state,at,width,height,site}=ctx
  const close=corridor(route),matrix=new T.Matrix4(),color=new T.Color()
  const maps=site==='preikestolen'?[bough(true),bough(false)]:[null,bough(false)]
  const pulpit=site==='preikestolen'
  const batches=[600,600,450,...(pulpit?[560]:[])].map((size,i)=>{
    const map=maps[i===0?0:1]
    const material=new T.MeshLambertMaterial({map,alphaTest:.44,vertexColors:true,side:T.DoubleSide})
    const mesh=new T.InstancedMesh(plant(i),material,size)
    mesh.userData.crown=i<2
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
  ctx.plantSite={close,water,green:(x,z)=>green(x,z)}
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
      // IMG_3339 (x 1997) has low birch and scrub. By IMG_6877 (x 2196)
      // the granite opens up. By x 2684 only sheltered pockets stay green.
      const upland=pulpit?T.MathUtils.smoothstep(x,1850,2250):0
      const slab=pulpit?T.MathUtils.smoothstep(x,2260,2700):0
      const patchiness=pulpit?(Math.sin(x*.43+z*.24)+Math.sin(z*.85-x*.15)+2)*.25:1
      let kind,h
      if(trees){
        const cover=Math.max(forest(x,z),.32*patchiness)
        if(y>655||rand()>cover*Math.min(1,(growth-.2)*3)*(1-.72*upland)*(1-slab))continue
        kind=y>480||rand()<.36?1:0
        h=(4+rand()*6)*(kind?.78:1)*(1-.46*upland)*T.MathUtils.clamp((705-y)/260,.28,1)
      }else{
        const density=pulpit?(1-.96*slab)*(.28+1.85*patchiness):1
        if(rand()>(growth-.19)*1.42*density)continue
        kind=rand()<.145?2:-1
        if(pulpit&&patchiness>.44&&rand()<.42)kind=3
        if(kind===-1)continue
        h=(kind===3?.31:kind===2?.22:.095)*(1+rand()*1.4)*(y>760?.66:1)
      }
      const mesh=batches[kind]
      if(mesh.count>=mesh.instanceMatrix.count||close(x,z,trees?1.55+h*.21:1.02+h))continue
      const slope=Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
      if(slope>(trees?.82:.94))continue
      const w=h*(.71+.56*rand())*(kind===3?1.3:1)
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
    if(pulpit&&center.x<2773)scatter(center,4.6,73,3951,true)
    scatter(center,.69,21,9134,false)
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  return {update,dispose(){
    for(const map of maps)map?.dispose()
    for(const img of images)img.onload=null
    for(const mesh of batches)mesh.dispose()
  }}
}
