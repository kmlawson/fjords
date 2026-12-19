import * as T from '../vendor/three.module.min.js'

// Hikers' Camp at Refsvatnet. OSM supplies the plans. The curved metal
// shells, recessed timber porches and portholes follow the operator's photos
// at https://preikestolenbasecamp.com/hikers-camp/ . Elevations are estimated.
export function mount(ctx){
  const {plans,site,patch,width,height,group,ground,state,at}=ctx
  if(!plans)return
  const [west,north]=patch.userData.corner
  const cells=new Map(),pods=[],ids=new Set(),outbuildings=[]
  const key=(x,z)=>Math.floor(x/16)*4096+Math.floor(z/16)
  for(const [id,[east,south,l,d,a]] of plans.buildings.entries()){
    const x=east-west*1000,z=south-north*1000
    if(x < -20||z < -20||x>width+20||z>height+20)continue
    const b={x,z,l,d,a,c:Math.cos(a),s:Math.sin(a)}
    // Include branch spread as well as the trunk. Keep the check local to
    // a single cell even near the larger, angled lodge footprints.
    const r=Math.hypot(l,d)*.5+10
    for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++){
      for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++){
        const k=i*4096+j
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(b)
      }
    }
    if(site==='preikestolen'&&plans.landmarks[id]?.[0]===199826627){
      ctx.cafePlan=b
      ids.add(id)
    }else if(site==='preikestolen'&&east>6610&&east<6670&&south>13580&&south<13622&&l<3.5){
      pods.push(b)
      ids.add(id)
    }else if(site==='preikestolen'&&((east===6649.9&&south===13577.8)||(east===6664.8&&south===13582.6))){
      outbuildings.push(b)
      ids.add(id)
    }
  }
  const cx=6640-west*1000,cz=13600-north*1000
  ctx.nearBuilding=(x,z,margin)=>{
    if(ctx.cafePlan&&Math.hypot(x-ctx.cafePlan.x,z-ctx.cafePlan.z)<12+margin)return true
    if(pods.length&&((x-(cx-95))/(22+margin))**2+((z-(cz-83))/(30+margin))**2<1)return true
    if(pods.length&&((x-cx)/25)**2+((z-cz)/17)**2<1)return true
    const near=cells.get(key(x,z))
    if(!near)return false
    for(const b of near){
      const u=x-b.x,v=z-b.z
      if(Math.abs(u*b.c-v*b.s)<b.l*.5+margin+.55&&Math.abs(u*b.s+v*b.c)<b.d*.5+margin+.55)return true
    }
    return false
  }
  if(!pods.length)return
  patch.userData.walkPods=ids
  const camp=new T.Group()
  camp.name='Hikers’ Camp'
  group.add(camp)
  const toggle=document.querySelector('#buildings')
  ctx.paintCamp=(c,origin,scale)=>{
    if(!toggle.checked||Math.abs(origin.x-cx+48)>156||Math.abs(origin.y-cz+40)>152)return
    c.save()
    c.setTransform(scale,0,0,scale,(64+cx-origin.x)*scale,(64+cz-origin.y)*scale)
    // Use the spare green channel for paths. Multiply preserves the existing shadows.
    c.globalCompositeOperation='multiply'
    c.strokeStyle='#ff00ff'
    c.lineCap=c.lineJoin='round'
    c.fillStyle='#ff00ff'
    for(const radius of [4.1,3.6,3.2]){
      c.globalAlpha=.58
      c.beginPath()
      c.ellipse(1,-3,radius,radius*.84,.28,0,Math.PI*2)
      c.fill()
    }
    const paths=[[[-117,-144],[-105,-120],[-97,-112],[-92,-94],[-95,-81],[-93,-75],[-78,-70]],
      [[-95,-81],[-106,-79],[-114,-70],[-112,-58]],
      [[33,-30],[18,-20],[10,-17],[3,-10],[-2,-3],[-6,4],[-3,8]],
      [[-2,-3],[-8,-5],[-14,-1],[-15,6],[-10,11],[-6,10]],
      [[-2,-3],[4,-5],[10,-4],[15,-5],[21,-10]],
      [[3,-10],[7,-14],[15,-13],[21,-10]]]
    for(const path of paths){
      c.beginPath()
      for(const [x,z] of path)c.lineTo(x,z)
      for(const w of [2.8,2.2,1.6]){
        c.globalAlpha=.48
        c.lineWidth=w
        c.stroke()
      }
    }
    c.globalAlpha=1
    for(const {x,z,a,l,d} of [...pods,...outbuildings]){
      c.save()
      c.translate(x-cx,z-cz)
      c.rotate(-a)
      for(const r of [.68,.38,.14,0]){
        c.fillStyle='rgba(0,0,0,'+(r===0?.8:.28)+')'
        c.fillRect(-l/2-r,-d/2-r,l+r*2,d+r*2)
      }
      c.restore()
    }
    c.restore()
  }
  for(const b of outbuildings)camp.add(facility(b,ground))
  // Stone fire ring and split plank seating in the central gravel clearing.
  const fire=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial(),15)
  const seats=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x896d50}),8)
  camp.add(fire,seats)
  const obj=new T.Object3D()
  const pitX=cx+1,pitZ=cz-3
  for(let i=0;i<15;i++){
    const a=i*Math.PI/7,x=pitX+.71*Math.cos(a),z=pitZ+.71*Math.sin(a)
    obj.position.set(x,ground(x,z)+.1,z)
    obj.rotation.set(i,i*.33,i*.92)
    obj.scale.set(.23,.18+.05*Math.cos(i),.22)
    if(i===14){
      obj.position.set(pitX,ground(pitX,pitZ)+.054,pitZ)
      obj.rotation.set(0,0,0)
      obj.scale.set(.73,.076,.73)
    }
    obj.updateMatrix()
    fire.setMatrixAt(i,obj.matrix)
    fire.setColorAt(i,new T.Color(i===14?0x292420:[0x736c65,0x90867b,0x564d47][i%3]))
  }
  for(let i=0;i<8;i++){
    const side=i<4?1:-1,top=i%4<2,z=pitZ+side*1.76
    obj.position.set(pitX+(i%2?1:-1)*(top?0:.83),ground(pitX,z)+(top?.43:.12),z+(top?(i%2?.106:-.106):0))
    obj.scale.set(top?2.34:.15,top?.083:.58,top?.2:.4)
    obj.updateMatrix()
    seats.setMatrixAt(i,obj.matrix)
  }
  const huts=new T.InstancedMesh(pod(false),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74}),pods.length)
  huts.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 grainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPoint=position;')
    shader.fragmentShader='varying vec3 grainPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float arch=length(grainPoint.xy-vec2(0.,.055));
      float porch=smoothstep(.89,.95,grainPoint.z)*(1.-smoothstep(1.,1.56,grainPoint.z));
      diffuseColor.rgb*=1.-porch*(.22+.36*smoothstep(.91,1.26,arch));
      if(diffuseColor.r>diffuseColor.b*1.45){
        bool deck=grainPoint.z>.95 && grainPoint.y<.025;
        vec2 wood=deck?grainPoint.zx:grainPoint.xy;
        float x=wood.x+.003*sin(wood.y*8.+wood.x*30.)+.001*sin(wood.y*21.);
        float grain=sin(x*457.)+.56*sin(x*960.+wood.y*3.);
        diffuseColor.rgb*=.95+.092*grain*(1.-smoothstep(.002,.014,fwidth(x)));
        if(!deck) diffuseColor.rgb*=.68+.32*smoothstep(0.,.55,wood.y);
      }else if(arch>1.25){
        diffuseColor.rgb*=.63+.37*smoothstep(.04,.45,grainPoint.y);
      }
      bool glass=abs(grainPoint.z-.977)<.0005 && length(grainPoint.xy-vec2(0.,.762))<.255;
      if(glass){
        vec3 reflected=reflect(-normalize(vViewPosition),normalize(vNormal));
        diffuseColor.rgb+=vec3(.085,.14,.17)*smoothstep(-.12,.18,reflected.y);
      }`)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(glass) roughnessFactor=.16;
        else if(arch>1.25) roughnessFactor=.47;`)
  }
  camp.add(huts)
  pods.forEach(({x,z,l,d,a,c,s},i)=>{
    let base=ground(x,z)
    for(const u of [-l/2,l/2])for(const v of [-d/2,d/2])base=Math.max(base,ground(x+c*u+s*v,z-s*u+c*v))
    // Open the short end toward the shared clearing.
    const sign=(cx-x)*c-(cz-z)*s>0?1:-1
    obj.rotation.y=a+sign*Math.PI/2
    obj.position.set(x,base+.16,z)
    obj.scale.set(d/2.5,1,l/3)
    obj.updateMatrix()
    huts.setMatrixAt(i,obj.matrix)
    huts.setColorAt(i,new T.Color().setScalar(.89+.11*Math.sin(74*i)**2))
  })
  ctx.ultraGeometry(huts,()=>pod(true))
  function update(){
    const p=state.roam||at(state.d)
    camp.visible=toggle.checked&&Math.hypot(p.x-cx,p.z-cz)<550
  }
  update()
  return {update,dispose(){delete patch.userData.walkPods;huts.dispose();seats.dispose();fire.dispose()}}
}

// A single shared mesh for all cabins. Local +Z looks out of the porch.
function pod(ultra){
  const vertices=[],colors=[],normals=[]
  const tint=new T.Color(),p=new T.Vector3(),normal=new T.Vector3(),m=new T.Matrix4()
  function add(g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    m.makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z)
    const {position,normal:n}=g.attributes
    tint.setHex(color)
    for(let i=0;i<(g.index?.count??position.count);i++){
      const j=g.index?g.index.getX(i):i
      p.fromBufferAttribute(position,j).applyMatrix4(m)
      normal.fromBufferAttribute(n,j).transformDirection(m)
      vertices.push(p.x,p.y,p.z)
      normals.push(normal.x,normal.y,normal.z)
      colors.push(tint.r,tint.g,tint.b)
    }
    g.dispose()
  }
  function box(color,x,y,z,w,h,d){add(new T.BoxGeometry(w,h,d),color,x,y,z)}
  const pi=Math.PI,r=1.25,segments=ultra?48:24
  // Corrugations run around the arch. Index each cross section separately
  // so the galvanized edges catch highlights even at grazing angles.
  const shell=new T.BufferGeometry(),v=[],indices=[]
  // Four samples per ripple retain the flank normals in both detail levels.
  const rows=144
  for(let i=0;i<=rows;i++){
    const radius=r+.018+.009*Math.cos(i*pi/2)
    for(let j=0;j<=segments;j++){
      const a=j*pi/segments
      v.push(radius*Math.cos(a),.055+radius*Math.sin(a),3.12*i/rows-1.56)
      if(i&&j){
        const k=i*(segments+1)+j,b=k-segments-1
        indices.push(b-1,b,k,b-1,k,k-1)
      }
    }
  }
  shell.setAttribute('position',new T.Float32BufferAttribute(v,3))
  shell.setIndex(indices)
  shell.computeVertexNormals()
  add(shell,0x708788)
  for(const side of [-1,1])box(0x394b4a,side*1.248,.007,0,.052,.109,3.12)
  for(const z of [-1.56,1.56])add(new T.TorusGeometry(r+.012,.025,6,segments,pi),0x394b4a,0,.055,z)
  box(0x453930,0,-.08,0,2.45,.15,3.02)
  for(const x of [-1,1])box(0x403832,x,-.24,0,.145,.33,2.94)
  const wood=[0xa46540,0xb87951,0xb47a50,0xa66e49,0xc0875e,0xb07549]
  for(const side of [-1,1]){
    const z=side===1?.94:-1.45
    add(new T.CircleGeometry(r,segments,0,pi),0x452e21,0,.05,z)
    for(let i=0;i<20;i++){
      const x0=-r+i*.125+.002,x1=x0+.121
      const h=x=>.05+Math.sqrt(r*r-x*x)
      const plank=new T.BufferGeometry()
      plank.setAttribute('position',new T.Float32BufferAttribute([x0,0,0,x1,0,0,x1,h(x1),0,x0,h(x0),0],3))
      plank.setIndex([0,1,2,0,2,3])
      plank.computeVertexNormals()
      add(plank,wood[(i*17+i*i+Math.floor(i/3))%wood.length],0,0,z+side*.012)
    }
  }
  for(let i=0;i<6;i++)box(wood[i],0,.004,1.005+.1*i,2.47,.038,.095)
  for(const x of [-.46,.46])box(0x553829,x,.57,.969,.022,1.14,.024)
  box(0x553829,0,1.135,.97,.94,.025,.025)
  add(new T.CircleGeometry(.255,segments),0x172e35,0,.762,.977)
  add(new T.TorusGeometry(.258,.024,8,segments),0x222425,0,.762,.988)
  add(new T.TorusGeometry(.223,.006,4,16,1.45),0x91aeac,0,.762,.985,0,0,.78)
  box(0x292727,.354,.397,.984,.053,.123,.032)
  box(0x4f514d,.305,.43,1.018,.13,.023,.036)
  for(const y of [.19,.91])box(0x302d28,-.435,y,.978,.116,.042,.02)
  if(ultra){
    // Leave the dark door reveal visible inside the raised timber casing.
    for(const x of [-.493,.493])box(0xc08a62,x,.573,.973,.048,1.1,.038)
    box(0xcd9670,0,1.145,.973,1.034,.044,.038)
    box(0x79604a,0,.041,1.003,1.034,.036,.104)
    // A brushed mounting flange sits behind the rubber window seal.
    add(new T.RingGeometry(.268,.308,segments),0x667577,0,.762,.974)
    for(let i=0;i<10;i++){
      const a=i*pi/5
      add(new T.CircleGeometry(.008,6),0xc1c7bf,.294*Math.cos(a),.762+.294*Math.sin(a),.976)
    }
    for(const y of [.19,.91]){
      add(new T.CylinderGeometry(.012,.012,.071,8),0x595954,-.46,y,.998)
      for(const x of [-.487,-.397])add(new T.CircleGeometry(.005,6),0xa29f91,x,y,.994)
    }
    add(new T.CylinderGeometry(.019,.019,.032,8),0x858882,.354,.43,1.011,pi/2)
    add(new T.CircleGeometry(.016,12),0xb4a17a,.354,.369,1.001)
    box(0x252323,.354,.369,1.003,.004,.017,.002)
    for(const x of [-.695,.695]){
      add(new T.CircleGeometry(.064,16),0x302c29,x,.797,.979)
      for(let j=-2;j<=2;j++)box(0x79665a,x,.797+j*.018,.983,.096,.007,.006)
    }
    for(let i=0;i<20;i++){
      const x=-1.19+i*.125
      for(const y of [.095,.05+Math.sqrt(r*r-x*x)-.12])
        add(new T.CircleGeometry(.006,6),0x4a3528,x,y,.967)
    }
  }
  const result=new T.BufferGeometry()
  for(const [key,a] of Object.entries({position:vertices,color:colors,normal:normals}))result.setAttribute(key,new T.Float32BufferAttribute(a,3))
  return result
}

// Approximate the communal wind shelter and three-door service block from
// the northern aerial view. Batch the static timbers into one mesh per plan.
function facility({x,z,l,d,a},ground){
  const boards=[],color=[],tone=new T.Color(),box=new T.BoxGeometry().toNonIndexed()
  const v=new T.Vector3(),mat=new T.Matrix4()
  function board(tint,x,y,z,w,h,d,angle=0,tilt=0){
    mat.makeRotationFromEuler(new T.Euler(tilt,angle,0,'YXZ')).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    tone.setHex(tint)
    for(let i=0;i<36;i++){
      v.fromBufferAttribute(box.attributes.position,i).applyMatrix4(mat)
      boards.push(v.x,v.y,v.z)
      color.push(tone.r,tone.g,tone.b)
    }
  }
  if(l<5){
    board(0x373e3a,0,.96,0,l,2.65,d)
    for(let i=0;i<38;i++)board(0x4d544f,(i-18.5)*.12,1.12,d/2,.025,2.32,.05)
    for(const u of [-1.48,0,1.48]){
      board(0x252523,u,1.06,1.54,1.03,2.23,.1)
      board(0xd0c7ae,u,1.04,1.60,.91,2.12,.04)
      board(0x253439,u,1.85,1.63,.47,.22,.03)
      board(0x373c38,u+.32,1.01,1.65,.16,.038,.06)
      board(0x575955,u,1.52,1.65,.13,.15,.025)
      board(0x222a29,u,.025,1.71,1.12,.12,.35)
    }
    board(0x394544,0,2.35,0,l+.32,.18,d+.42)
    for(let i=-8;i<=8;i++)board(0x66706c,i*.29,2.45,0,.028,.036,3.4)
  }else{
    const timber=0x977655
    // The roof fans out from the high point over the open front.
    // Follow its clipped corners with the horizontal timber walls below.
    const outline=[[-4.55,1.98],[-4.55,-.84],[-2.64,-2.24],[0,-2.24],
      [2.64,-2.24],[4.55,-.84],[4.55,1.98]]
    function face(tint,...points){
      tone.setHex(tint)
      for(const point of points){
        boards.push(...point)
        color.push(tone.r,tone.g,tone.b)
      }
    }
    function beam(tint,p,q,w,h=w){
      const [dx,dy,dz]=q.map((n,i)=>n-p[i])
      board(tint,p[0]+dx/2,p[1]+dy/2,p[2]+dz/2,w,h,Math.hypot(dx,dy,dz),
        Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)))
    }
    const peak=[0,3.69,1.98]
    for(let i=1;i<outline.length;i++){
      const [ax,az]=outline[i-1],[bx,bz]=outline[i]
      const p=[ax,2.55,az],q=[bx,2.55,bz]
      face(0x495353,peak,p,q)
      face(0x604a34,[0,3.54,1.98],[ax,2.4,az],[bx,2.4,bz])
      beam(0x303939,p,q,.09,.22)
      beam(0x755738,[0,3.49,1.98],[ax,2.35,az],.12,.15)
      for(let k=0;k<2;k++){
        beam(0x84908c,peak,[ax+(bx-ax)*k/2,2.55,az+(bz-az)*k/2],.036,.068)
      }
      const wall=(x,y,z)=>[x*.91,y,Math.min(.55,z*.81)]
      for(let n=0;n<20;n++){
        const y=n*.14-.3
        beam(n%3?timber:0x886544,wall(ax,y,az),wall(bx,y,bz),.12,.133)
      }
      board(0x644c35,...wall(ax,1.04,az),.16,2.88,.16)
    }
    for(const side of [-1,1]){
      const corner=[side*4.55,2.55,1.98]
      beam(0x778684,peak,corner,.12,.21)
      board(0x644c35,side*4.11,1.08,1.62,.18,2.97,.18)
      beam(0x725234,[0,3.42,1.62],[side*4.11,2.42,1.62],.18,.19)
    }
    board(0x644c35,0,1.54,1.62,.2,3.85,.2)
    for(const u of [-2,2]){
      for(const w of [-.87,.67]){
        board(timber,u,.46,w,2.94,.1,.34)
        for(const side of [-1,1])board(0x57412e,u+side*1.15,.17,w,.12,.54,.3)
      }
      board(timber,u,.79,-.1,2.98,.11,.85)
      for(const side of [-1,1])board(0x57412e,u+side*1.15,.33,-.1,.16,.87,.63)
    }
    // A tapered sail ties the front ridge to two freestanding poles.
    // Bow the free edges inward under tension and dip the fabric midspan.
    const point=(i,j)=>{
      const u=i/12-1,t=j/16,bow=4*t*(1-t),middle=1-u*u
      return [u*(4.1-2.64*t-.38*bow),
        (2.66+1.02*(1-Math.abs(u)))*(1-t)+t*(2.83-.19*middle)-.38*bow,
        1.99+5.64*t-.38*t*middle]
    }
    for(const i of [0,24]){
      const [u,,w]=point(i,16)
      board(timber,u,1.4,w,.18,3.66,.18)
      board(0x424842,u,2.83,w,.2,.13,.2)
    }
    for(let i=0;i<24;i++)for(let j=0;j<16;j++){
      const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j)
      face(0xf3efe3,a,b,c,a,c,d)
      if(i===0||i===12)beam(0xcac4ae,a,b,.026)
      if(i===23)beam(0xcac4ae,d,c,.026)
      if(j===15)beam(0xcac4ae,b,c,.026)
    }
  }
  box.dispose()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(boards,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.position.set(x,ground(x,z)+.06,z)
  mesh.rotation.y=a+(Math.cos(a)<0?Math.PI:0)
  return mesh
}
