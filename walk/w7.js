import {parking} from '../basecamp.js'
import * as T from '../vendor/three.module.min.js'

const tau=2*Math.PI
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}

// One seeded, alpha-tested branch texture per species, shared across the
// corridor. Midribs begin at bottom centre so boughs meet their trunks.
function bough(pine,scale=1){
  const c=document.createElement('canvas'),g=c.getContext('2d'),r=random(pine?724:113)
  c.width=c.height=256*scale
  g.scale(scale,scale)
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
          const sx=x+(a-x)*u,sy=z+(b-z)*u,ex=a+sign*r()*9,ey=b-13+r()*24
          const green='rgb('+[115*l,151*l,98*l].join(',')+')'
          line(sx,sy,ex,ey,scale>1?1.1:1.45,green)
          if(scale>1){
            // Paired needles spread from a common sheath, catching light at the tips.
            line(sx,sy,ex-(ey-sy)*.18,ey+(ex-sx)*.18,.68,green)
            line((sx+ex)*.5,(sy+ey)*.5,ex,ey,.37,'#bfce8366')
          }
        }
      }else{
        const a=x-19+38*r(),b=z-r()*24
        line(x,z,a,b,1,bark)
        g.fillStyle='rgb('+[158*l,186*l,103*l].join(',')+')'
        const w=3+r()*3,h=5+r()*4,angle=tau*r()
        if(scale===1){
          g.beginPath()
          g.ellipse(a,b,w,h,angle,0,tau)
          g.fill()
          continue
        }
        // Toothed birch blades with a paler folded half and a fine central vein.
        g.save()
        g.translate(a,b)
        g.rotate(angle)
        for(const sign of [-1,1]){
          g.beginPath()
          g.moveTo(0,h)
          g.quadraticCurveTo(sign*w,h*.78,sign*w,h*.26)
          for(let j=1;j<=5;j++){
            const t=j/5
            g.lineTo(sign*w*(1.17-t),h*(.26-1.52*t))
            g.lineTo(sign*w*(1-t),h*(.32-1.52*t))
          }
          g.lineTo(0,-h*1.35)
          g.fill()
          if(sign===1){
            g.fillStyle='#efeb991f'
            g.fill()
          }
        }
        line(0,h,0,-h,.42,'#e9e69780')
        g.restore()
      }
    }
  }
  g.fillStyle='white'
  g.fillRect(0,248,8,8)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

// A forked shoot of mountain willow. Keep the bottom-left white texels
// for solid, vertex-coloured wood in the same instanced draw.
function willow(scale){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),r=random(851)
  canvas.width=canvas.height=256*scale
  g.scale(scale,scale)
  g.lineCap='round'
  function leaf(x,y,a,len){
    g.save()
    g.translate(x,y)
    g.rotate(a)
    const w=len*(.21+.12*r()),light=.65+.38*r()-.21*y/256
    for(const sign of [-1,1]){
      g.beginPath()
      g.moveTo(0,0)
      g.bezierCurveTo(sign*w,-len*.21,sign*w*1.5,-len*.86,0,-len)
      const l=light*(sign===1?.82:1)
      g.fillStyle='rgb('+[141*l,169*l,86*l]+')'
      g.fill()
    }
    g.strokeStyle='#e4e6a183'
    g.lineWidth=.85
    g.beginPath()
    g.moveTo(0,0)
    g.lineTo(0,-len*.86)
    if(scale>1)for(let j=1;j<5;j++)for(const sign of [-1,1]){
      g.moveTo(0,-len*j*.14)
      g.lineTo(sign*w*.72,-len*(j*.14+.16))
    }
    g.stroke()
    g.restore()
  }
  function shoot(x,y,dx,dy,n,size){
    g.strokeStyle='#69513a'
    g.lineWidth=n>10?3:1.7
    g.beginPath()
    g.moveTo(x,y)
    g.lineTo(x+dx,y+dy)
    g.stroke()
    const a=Math.atan2(dx,-dy)
    for(let j=0;j<n;j++){
      const t=.15+.85*j/n
      leaf(x+t*dx,y+t*dy,a+(j%2?1:-1)*(.55+r()*.88),size*(.7+.45*r()))
    }
    leaf(x+dx,y+dy,a,size*.78)
  }
  for(let i=0;i<9;i++){
    const t=.09+i*.085
    shoot(128,256-220*t,(i%2?1:-1)*(69+r()*20)*(1-.42*t),-46-r()*28,8,25)
  }
  shoot(128,256,0,-220,15,28)
  g.fillStyle='white'
  g.fillRect(0,248,8,8)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// White papery bark with horizontal lenticels, lifting edges and branch scars.
function barkTexture(scale){
  const canvas=document.createElement('canvas')
  canvas.width=512*scale
  canvas.height=1024*scale
  const c=canvas.getContext('2d'),r=random(337)
  c.scale(scale,scale)
  c.fillStyle='#e7e1cd'
  c.fillRect(0,0,512,1024)
  for(let i=0;i<3600;i++){
    const x=r()*512,y=r()*1024,w=2+Math.pow(r(),5)*70
    c.fillStyle=i%3?'#6d5e4120':'#ffffff5a'
    c.fillRect(x,y,w,1+4*r())
  }
  for(let i=0;i<430;i++){
    const x=r()*512,y=r()*1024,w=3+Math.pow(r(),3)*40,h=1+3*r()
    c.fillStyle=i%3?'#463f36':'#847566'
    c.beginPath()
    c.ellipse(x,y,w,h,.09*r()-.045,0,tau)
    c.fill()
    c.fillStyle='#fffbee'
    c.fillRect(x-w,y+h,w*1.7,1.8)
  }
  for(let i=0;i<12;i++){
    const x=30+r()*450,y=30+r()*960
    for(let j=0;j<35;j++){
      const t=j/35
      c.fillStyle=r()<.68?'#312c27':'#665643'
      c.fillRect(x-23*t*t-r()*7,y+j,10+46*t*t+9*r(),2+r()*4)
    }
  }
  if(scale>1){
    // Fine fibres follow the grain. Wrap long strips across the UV seam.
    for(let i=0;i<14000;i++){
      const x=r()*512,y=r()*1024,w=1+r()**4*37
      c.fillStyle=r()<.55?'#64523b30':'#fffdf599'
      c.fillRect(x,y,w,.5)
      if(x+w>512)c.fillRect(x-512,y,w,.5)
    }
    // Narrow curls of lifted bark cast a shadow below their pale rim.
    for(let i=0;i<90;i++){
      const x=r()*420,y=5+r()*1014,w=12+r()*76,h=1+r()*5
      for(const offset of [1,0]){
        c.strokeStyle=offset?'#59422a88':'#fffdf5'
        c.lineWidth=offset?1.5:1
        c.beginPath()
        c.moveTo(x,y+offset)
        c.quadraticCurveTo(x+w*.65,y+h+offset,x+w,y+offset)
        c.stroke()
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  if(scale>1)map.anisotropy=4
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

function birchBark(material){
  const base=barkTexture(1),paper={value:base}
  let ultra
  material.customProgramCacheKey=()=> 'birch-paper-1'
  material.onBeforeCompile=shader=>{
    shader.uniforms.paper=paper
    shader.vertexShader='varying vec2 paperOffset;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      paperOffset=fract(instanceMatrix[3].xz*.377);
      float bend=position.y*position.y;
      transformed.xz+=bend*(paperOffset-.5)*.26;
      transformed.y*=1.+.19*position.x*(paperOffset.y-.5);
    `)
    shader.fragmentShader='uniform sampler2D paper; varying vec2 paperOffset;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      if(vMapUv.x<0.)diffuseColor*=texture2D(paper,vMapUv+paperOffset);
      else {
        #include <map_fragment>
      }
    `)
  }
  return {
    quality(i){
      if(i===3&&!ultra)ultra=barkTexture(2)
      paper.value=i===3?ultra:base
      if(i!==3&&ultra){
        ultra.dispose()
        ultra=null
      }
    },
    dispose(){
      base.dispose()
      ultra?.dispose()
    }
  }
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
        point(k*Math.cos(a)+(top?x:0),top?y:-.09,k*Math.sin(a)+(top?z:0),
          pine?.015:-2+a/tau,pine?.015:(top?y:-.09)*3.7,tint)
      }
    }
  }
  if(pine)stem(0,.99,0,.015,0x695243)
  else if(!shrub){
    stem(.048,.87,0,.015,0xf7f6ef)
    stem(-.115,.62,.05,.011,0xcac2ad)
  }
  const count=shrub?13:pine?72:41
  for(let i=0;i<count;i++){
    const t=i/count,a=i*2.4+r()*.45,dx=Math.cos(a),dz=Math.sin(a)
    const y=shrub?-.05:pine?.16+t*.81:.27+t*.51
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

// Close trees share the original branch maps and wind shader. Use the white
// corner of the atlas for bark, including the exposed roots and bare limbs.
function detailedPlant(kind,variant){
  const pine=kind===0,shrub=kind>=2
  const r=random(9327+variant+(pine?347:shrub?kind*53:0)),positions=[],colors=[],uv=[]
  const bark=new T.Color(shrub?0x79553a:pine?0x725441:0xcac3ad)
  function point(p,c,u=.015,v=.015){
    positions.push(p.x,p.y,p.z)
    colors.push(c.r,c.g,c.b)
    uv.push(u,v)
  }
  function offset(p,a,d,h){
    return p.clone().add(new T.Vector3(d*Math.cos(a),h,d*Math.sin(a)))
  }
  function wood(start,end,base,tip,n=4){
    const axis=end.clone().sub(start).normalize()
    const across=new T.Vector3(0,0,1).cross(axis).normalize()
    const up=axis.clone().cross(across)
    function ring(i){
      const a=i*tau/n
      const dir=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
      return [start.clone().addScaledVector(dir,base),end.clone().addScaledVector(dir,tip)]
    }
    let [a,b]=ring(0)
    for(let i=1;i<=n;i++){
      const [c,d]=ring(i)
      const tint=bark.clone().multiplyScalar((.62+.48*r())*(pine||r()>.14?1:.32))
      if(kind===1&&n>=8){
        const paper=new T.Color(0xfffdfa).multiplyScalar(.88+.12*r())
        for(const p of [a,c,b,b,c,d])point(p,paper,-2+(p===a||p===b?i-1:i)/n,p.y*3.7)
      }else{
        if(kind===1)tint.multiplyScalar(.44)
        for(const p of [a,c,b,b,c,d])point(p,tint)
      }
      a=c
      b=d
    }
  }
  function spray(start,end,a,w,tint,joint){
    const side=new T.Vector3(-Math.sin(a),0,Math.cos(a))
    const middle=joint||start.clone().lerp(end,.48)
    if(!joint)middle.y+=w*(pine?-.29:.37)
    // Fold each spray along the midrib and arch it along its length.
    for(const sign of [-1,1]){
      const edge=(p,k)=>p.clone().addScaledVector(side,sign*w*k)
        .add(new T.Vector3(0,-w*k*(.24+r()*.65),0))
      const spine=[start,middle,end],rim=[edge(start,.52),edge(middle,1),edge(end,.82)]
      for(let j=0;j<2;j++)for(const k of [0,1,2,1,3,2]){
        const row=j+(k>>1),outer=k%2
        point((outer?rim:spine)[row],tint,.5+sign*.46*outer,row*.5)
      }
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.computeVertexNormals()
    return geometry
  }
  const foot=new T.Vector3()
  if(shrub){
    // Low, bronze heath sprawls outwards. Taller green scrub forks upwards.
    const heath=kind===2,count=heath?12:10
    const root=offset(foot,0,0,-.04)
    wood(offset(foot,0,0,-.17),root,.06,.043,6)
    for(let i=0;i<count;i++){
      const t=i/(count-1),a=2.4*i+.5*r()
      const reach=(.95-.75*t)*(.8+.38*r())*[.91,1,1.09][variant]
      const height=(.37+.62*t)*(.74+.52*r())
      const fork=offset(foot,a,reach*(heath?.22:.16),height*(heath?.22:.26))
      wood(root,fork,.013,.007,3)
      const tint=new T.Color(heath?0xdbad91:0xffffff).multiplyScalar((.8+.64*r())*(.67+.73*t))
      for(const side of [-1,0,1]){
        const angle=a+side*(.57+.46*r())
        const tip=offset(fork,angle,reach*(heath?.76:.82),height*(heath?.79:.74)*(.7+.53*r()))
        wood(fork,tip,.005,.001,3)
        const w=.145+.095*r()
        const joint=fork.clone().lerp(tip,.48)
        joint.y+=w*.32
        spray(fork,tip,angle,w,tint,joint)
        // Turn a lateral shoot out of the main plane to fill the crown.
        const az=angle+(r()<.5?-1:1)*1.15
        spray(side?fork.clone().lerp(tip,.36):root,offset(joint,az,w*1.34,w*(side?1.1:.34)),az,w*.84,tint)
      }
    }
    return finish()
  }
  wood(offset(foot,0,0,-.09),foot,.028,.022,10)
  for(let i=0;i<6;i++)wood(offset(foot,0,0,.024),offset(foot,i*2.4,.06+r()*.045,-.025),.013,.002,5)
  const spread=[.86,1,1.13][variant]
  const trunk=[foot]
  for(let i=1;i<=16;i++){
    const t=i/16
    const next=offset(foot,0,t*(pine?.017:[-.082,.026,.119][variant]),t*(pine?1:.88))
    next.z=Math.sin(t*7)*t*(pine?.009:.031)
    const radius=j=>(pine?.016:[.021,.014,.019][variant])*(1-j/17)+(j===0?.006:0)
    wood(trunk[i-1],next,radius(i-1),radius(i),10)
    trunk.push(next)
  }
  // Birch limbs share crooked rising leaders. Leave air between their fans.
  const leaders=[]
  if(!pine)for(let i=0;i<4;i++){
    const a=i*2.4+.38*r(),base=trunk[[5,3,4][variant]+i*2]
    const bend=offset(base,a,.1*spread,.16+.07*r())
    const top=offset(bend,a+.7*r()-.35,.074*spread,.14+.08*r())
    wood(base,bend,.009,.005,6)
    wood(bend,top,.005,.0015,5)
    leaders.push({a,bend,top})
  }
  const count=pine?60:[32,45,37][variant]
  for(let i=0;i<count;i++){
    // Stagger conifer whorls and sweep the older limbs down at the shoulder.
    const tier=Math.floor(i/5),t=pine?(tier+.5)/12:i/count
    let a=pine?tier*2.4+i%5*tau/5+.48*r():i*2.4+.65*r()
    const level=pine?1.8+t*13.7+.38*r():[6,3,5][variant]+t*[9,12,10][variant]
    let start=trunk[Math.floor(level)].clone().lerp(trunk[Math.ceil(level)],level%1)
    const leader=!pine&&i%3&&leaders[Math.floor(i/3)%4]
    if(leader){
      a=leader.a+(i%3===1?-1:1)*(.35+1.15*r())
      start=leader.bend.clone().lerp(leader.top,t)
    }
    const length=(.69+.46*r())*spread*(pine?.26*(1-t)**.67:
      leader?.09+.08*(1-t):.265*Math.sin(.54+t*2.39))
    const rise=pine?.12*(t-.43)+.046*(r()-.5):
      leader?.04+.12*r():[.19,.11,.16][variant]+.14*r()-.1*t
    const elbow=offset(start,a,length*.44,rise*.41+(pine?-.1*length:.03))
    const end=offset(start,a+.24*(r()-.5),length,rise)
    wood(start,elbow,pine?.004:.006,.0026)
    wood(elbow,end,.0026,.0005)
    if(t<.15&&r()<.52)continue
    const tint=new T.Color(0xffffff).multiplyScalar((.71+.7*r())*(.69+.67*t))
    const w=pine?.36*length:[.064,.077,.07][variant]
    spray(start,end,a,w,tint,elbow)
    for(const sign of [-1,1]){
      const angle=a+sign*(.55+.47*r())
      const tip=offset(elbow,angle,length*.54,pine?.06*(r()-.43):rise*(r()-(variant===1?.67:.24)))
      spray(elbow,tip,angle,w*.78,tint)
      // Pendant twigs break up the outer edge of the birch canopy.
      if(leader&&sign===1){
        const drop=offset(tip,angle,.035,.01-.13*r())
        spray(tip,drop,angle,w*.46,tint)
      }
    }
  }
  if(pine)for(let i=0;i<5;i++){
    const a=i*2.4
    spray(trunk[15],offset(trunk[16],a,.016+.024*r(),.038*r()),a,.018,new T.Color(0xffffff))
  }
  return finish()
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
  const nearTrail=corridor(route),matrix=new T.Matrix4(),color=new T.Color()
  const maps=[bough(true),bough(false),willow(1)]
  const pulpit=site==='preikestolen'
  const batches=[1300,1500,1100,...(pulpit?[1550]:[])].map((size,i)=>{
    const map=maps[Math.min(i,2)]
    const material=new T.MeshLambertMaterial({map,alphaTest:.44,vertexColors:true,side:T.DoubleSide})
    const mesh=new T.InstancedMesh(plant(i),material,size)
    mesh.userData.crown=i<2
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  })
  const paper=pulpit?birchBark(batches[1].material):null
  // Thin sprays at eye distance as the walker moves through a crown.
  // The white atlas corner and negative birch UVs belong to solid wood.
  for(const {material,userData} of batches){
    const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-near-leaves'+userData.crown
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
        #ifdef WALK_NEAR_LEAVES
          if(vMapUv.x>.03){
            float coverage=smoothstep(${userData.crown?".85,2.35":".15,.55"},length(vViewPosition)*1000.);
            float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if(coverage<=noise)discard;
          }
        #endif
        #include <alphatest_fragment>
      `)
    }
  }
  let fineMaps
  const detailed=[],baseCount=batches.length
  let last=-Infinity
  ctx.onQuality(i=>{
    paper?.quality(i)
    // Keep the same seeded silhouettes and share each atlas across all variants.
    if(i===3&&!fineMaps)fineMaps=[bough(true,3),bough(false,3),willow(4)]
    if(i!==3&&fineMaps){
      for(const map of fineMaps)map.dispose()
      fineMaps=null
    }
    for(let j=0;j<baseCount;j++)batches[j].material.map=(fineMaps||maps)[Math.min(j,2)]
    for(let j=0;j<baseCount;j++){
      const m=batches[j].material
      m.defines??={}
      if((i===3)===!!m.defines.WALK_NEAR_LEAVES)continue
      if(i===3)m.defines.WALK_NEAR_LEAVES=1
      else delete m.defines.WALK_NEAR_LEAVES
      m.needsUpdate=true
    }
    if(i!==3){
      // Only the instance buffers and geometry are unique to these meshes.
      for(const mesh of batches.splice(baseCount)){
        group.remove(mesh)
        mesh.dispose()
        mesh.geometry.dispose()
      }
      detailed.length=0
      return
    }
    if(detailed.length)return
    last=-Infinity
    const kinds=pulpit?[0,1,2,3]:[0,2]
    for(const kind of kinds)for(let variant=0;variant<3;variant++){
      const mesh=new T.InstancedMesh(detailedPlant(kind,variant),batches[kind].material,256)
      mesh.userData.crown=kind<2
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      group.add(mesh)
      detailed[3*kind+variant]=mesh
      batches.push(mesh)
    }
  })
  const [west,north]=patch.userData.corner
  // Use the same parking footprint as pavement.js for both trees and understory.
  // At Øygardsstøl approximate the paved apron inside the roads.json service loop.
  const mask=document.createElement('canvas')
  mask.width=mask.height=300
  const g=mask.getContext('2d')
  const left=pulpit?6400:36100,top=pulpit?13250:8300
  g.translate(-left,-top)
  if(pulpit)parking(g)
  else{
    g.beginPath()
    for(const [x,z] of [[36258,8471],[36270,8462],[36288,8439],[36300,8434],[36316,8440],[36347,8464],[36355,8474],[36354,8483],[36345,8492],[36333,8495],[36307,8485],[36295,8478],[36260,8481],[36258,8502],[36257,8516],[36253,8500]])g.lineTo(x,z)
    g.closePath()
    g.lineWidth=4
    g.fill()
    g.stroke()
  }
  const pavement=g.getImageData(0,0,300,300).data
  mask.width=mask.height=0
  function close(x,z,w){
    if(ctx.nearBuilding?.(x,z,w))return true
    if(ctx.plantSite?.picnics?.some(p=>(p.x-x)**2+(p.z-z)**2<(w+.38)**2))return true
    const i=Math.floor(x+west*1000-left),j=Math.floor(z+north*1000-top)
    return (i>=0&&j>=0&&i<300&&j<300&&pavement[4*(300*j+i)+3]>0)||nearTrail(x,z,w)
  }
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
  let green=()=>.42,forest=()=>0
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
  // Krogabekkmyrå, trail management plan figs. 51–52. Approximate
  // the open bog along the long crossing, leaving the banks wooded.
  const bog=pulpit?Array.from({length:20},(_,i)=>at(1530+i*5)):[]
  function marsh(x,y,z){
    let d2=Infinity
    for(const p of bog){
      const dx=x-p.x,dz=z-p.z,dy=y-p.y
      d2=Math.min(d2,dx*dx+dz*dz+25*dy*dy)
    }
    const edge=4*Math.sin(.19*x+.09*z)+3*Math.sin(.31*z)
    return 1-T.MathUtils.smoothstep(Math.sqrt(d2)+edge,14,34)
  }
  // Preserve low growth in small glades where the forest walkers pass.
  const glades=pulpit?[[280,327,272],[855,792,555],[1205,1009,659],[2000,1692,518]].map(([d,x,z])=>{
    const a=ctx.at(d),dx=x-a.x,dz=z-a.z
    return (u,v)=>{
      const t=T.MathUtils.clamp(((u-a.x)*dx+(v-a.z)*dz)/(dx*dx+dz*dz),0,1)
      return (u-a.x-t*dx)**2+(v-a.z-t*dz)**2<(2.8+3.5*t)**2
    }
  }):[]
  function scatter(center,step,radius,salt,trees){
    const cx=Math.floor(center.x/step),cz=Math.floor(center.z/step),span=Math.ceil(radius/step)
    for(let j=cz-span;j<=cz+span;j++)for(let i=cx-span;i<=cx+span;i++){
      const rand=random(Math.imul(i,73856093)^Math.imul(j,19349663)^salt)
      const x=(i+.12+.76*rand())*step,z=(j+.12+.76*rand())*step
      if(x<1||z<1||x>=width-1||z>=height-1||water(x,z)>.08)continue
      const distance=(x-center.x)**2+(z-center.z)**2
      if(distance>radius*radius)continue
      if(!pulpit&&Math.hypot(x-875.7,z-1606.75)<14)continue
      const growth=green(x,z),y=ground(x,z)
      if(y<4||growth<.22)continue
      // IMG_3339 (x 1997) has low birch and scrub. By IMG_6877 (x 2196)
      // the granite opens up. By x 2684 only sheltered pockets stay green.
      const upland=pulpit?T.MathUtils.smoothstep(x,1850,2250):0
      const slab=pulpit?T.MathUtils.smoothstep(x,2260,2700):0
      const patchiness=pulpit?(Math.sin(x*.43+z*.24)+Math.sin(z*.85-x*.15)+2)*.25:1
      const wet=pulpit&&Math.abs(center.d-1580)<200?marsh(x,y,z):0
      let kind,h
      if(trees){
        const cover=Math.max(forest(x,z),.56*patchiness)*(1-wet)
        if(y>655||rand()>cover*Math.min(1,(growth-.2)*3)*(1-.48*upland)*(1-slab))continue
        kind=y>480||rand()<.36?1:0
        h=(1-.48*wet)*(4+rand()*6)*(kind?.78:1)*(1-.46*upland)*T.MathUtils.clamp((705-y)/260,.28,1)
      }else{
        const density=pulpit?(1-.96*slab)*(.28+1.85*patchiness):1
        if(rand()>(growth-.19)*1.42*density)continue
        kind=rand()<.25?2:-1
        if(pulpit&&patchiness>.33&&rand()<.68)kind=3
        if(kind===-1)continue
        if(wet>.45&&rand()<.65)kind=2
        h=(1-.38*wet)*(kind===3?.44:kind===2?.22:.095)*(1+rand()*1.4)*(y>760?.66:1)
      }
      if(trees&&glades.some(inside=>inside(x,z)))continue
      // A spatial hash keeps the same silhouette when revisiting a plant.
      const variant=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0
      const form=variant%3
      const mesh=quality===3&&distance<(trees?42:9)**2?detailed[3*kind+form]:batches[kind]
      if(mesh.count>=mesh.instanceMatrix.count||close(x,z,trees?1.55+h*.21:1.02+h))continue
      if(trees&&ctx.nearBuilding?.(x,z,1+h*.55))continue
      const slope=Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
      if(slope>(trees?.82:.94))continue
      const w=h*(.71+.56*rand())*(kind===3?1.3:1)
      matrix.makeRotationY(tau*rand()).scale(new T.Vector3(w,h,kind===1?w*(.73+.54*rand()):w)).setPosition(x,y-.025,z)
      mesh.setMatrixAt(mesh.count,matrix)
      const shade=.72+.48*rand()
      color.setRGB(shade*(1+.26*wet),shade*(1-.24*wet),shade*(1-.35*wet))
      mesh.setColorAt(mesh.count++,color)
    }
  }
  // Wind-pruned crowns share the needle atlas. Keep one prevailing lean
  // across the ridge while varying branch orientation within each clump.
  function ridge(center){
    const end=route.at(-1)
    for(let i=Math.floor(center.x/4)-11;i<=Math.floor(center.x/4)+11;i++)
      for(let j=Math.floor(center.z/4)-11;j<=Math.floor(center.z/4)+11;j++){
        const r=random(Math.imul(i,73856093)^Math.imul(j,19349663)^81245)
        if(r()>.23)continue
        const x=4*(i+r()),z=4*(j+r())
        if(x<2||z<2||x>width-2||z>height-2||Math.hypot(x-center.x,z-center.z)>42)continue
        if(Math.hypot(x-end.x,z-end.z)<26||close(x,z,2.6)||water(x,z)>.04||green(x,z)<.16)continue
        const y=ground(x,z)
        if(y<(pulpit?445:680)||Math.abs(y-ground(x-1,z))>.56||Math.abs(y-ground(x,z+1))>.56)continue
        const pine=pulpit&&x>1970&&y<605&&r()<.18
        const count=pine?1:2+Math.floor(r()*3)
        for(let k=0;k<count;k++){
          const dx=k?r()*1.2-.6:0,dz=k?r()-.5:0
          const h=pine?1.2+r()*1.5:.24+r()*.32,w=pine?h*.97:.95+r()*.85
          const mesh=quality===3?detailed[Math.floor(r()*3)]:batches[0]
          if(mesh.count>=mesh.instanceMatrix.count)continue
          matrix.makeRotationY(tau*r()).scale(new T.Vector3(w,h,w*.76))
          matrix.elements[4]+=h*(.37+.47*r())
          matrix.elements[6]+=h*.16
          matrix.setPosition(x+dx,ground(x+dx,z+dz)-.04,z+dz)
          mesh.setMatrixAt(mesh.count,matrix)
          mesh.setColorAt(mesh.count++,color.setRGB(.78,.92,pine?.84:1.22).multiplyScalar(.76+r()*.36))
        }
      }
  }
  let quality
  function update(){
    if(quality!==state.quality){quality=state.quality;last=-Infinity}
    if(Math.abs(last-(state.roam?-100-state.travel:state.d))<3)return
    last=state.roam?-100-state.travel:state.d
    const center=state.roam||at(last)
    for(const mesh of batches)mesh.count=0
    ridge(center)
    if(pulpit&&center.x<2773)scatter(center,3.2,[48,68,90,99][quality]??90,3951,true)
    scatter(center,.49,[14,20,26,29][quality]??26,9134,false)
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  return {update,dispose(){
    paper?.dispose()
    for(const map of fineMaps||[])map.dispose()
    for(const map of maps)map?.dispose()
    for(const img of images)img.onload=null
    for(const mesh of batches)mesh.dispose()
  }}
}
