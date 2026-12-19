import {cruise,ribRoute} from './cruise.js?v=2'
import {routes} from './ferries.js'
import * as T from './vendor/three.module.min.js'

// Illustrative loops in the open channel, in km from the map's NW corner.
// No timetable, navigational or live vessel information is represented.
const courses=[
  [11.4,14.02,2.7,-.61,.125,6,0.61],
  [19,11.57,3.15,-.19,.16,8,2.45],
  [26.45,9.96,2.85,-.245,.14,4,1.76],
  [31.3,8.88,1.9,-.26,.092,5,3.95]
]
function vessel(index,time){
  const craft=new T.Group()
  const ferry=index===1,sail=index===2
  const white=0xfff6df,teal=0x183a47
  // All rigid parts share a single draw call. Keep the wake independent.
  const positions=[],colors=[],indices=[]
  const point=new T.Vector3(),tint=new T.Color()
  function part(geo,color,x,y,z,height=1){
    const offset=positions.length/3,vertices=geo.attributes.position
    tint.setHex(color)
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i)
      positions.push(point.x+x,point.y*height+y,point.z+z)
      colors.push(tint.r,tint.g,tint.b)
    }
    if(geo.index){
      for(const i of geo.index.array)indices.push(offset+i)
    }else{
      for(let i=0;i<vertices.count;i++)indices.push(offset+i)
    }
  }
  const box=(x,y,z,w,h,d,c)=>part(new T.BoxGeometry(w,h,d),c,x,y,z)
  // Bow points along local +X. Dimensions in metres.
  const shape=new T.Shape()
  shape.moveTo(-6,-1.8)
  shape.lineTo(2,-1.8)
  shape.quadraticCurveTo(5,-1,6.6,0)
  shape.quadraticCurveTo(5,1,2,1.8)
  shape.lineTo(-6,1.8)
  shape.closePath()
  const hull=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:4})
  hull.rotateX(-Math.PI/2)
  part(hull,index===3?0x943c28:teal,0,0,0)
  part(hull,white,0,.52,0,.72)
  box(-.6,1.65,0,5,.85,2.8,white)
  box(-.6,2.25,0,4.7,.65,2.66,teal)
  box(-.6,2.67,0,5.16,.22,2.98,white)
  if(sail){
    box(1,7,0,.13,12,.13,teal)
    const cloth=new T.BufferGeometry()
    cloth.setAttribute('position',new T.Float32BufferAttribute([1,12.9,0,-5,3,1.9,1,3,0,1.5,11,0,1.5,3,0,5.6,2,-1.2],3))
    part(cloth,white,0,0,0)
  }else{
    box(-1,3.4,0,.16,1.4,.16,teal)
    box(-1,4.1,0,1,.25,.21,white)
    box(-3.7,1.56,0,1.3,.6,2,index?0xdf683a:0x406684)
  }
  const body=new T.BufferGeometry()
  body.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  body.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  body.setIndex(indices)
  craft.add(new T.Mesh(body,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  const wake=makeWake(time)
  if(ferry){
    wake.scale.set(1.85,1,1.85)
    wake.position.x=-100
    wake.material.fragmentShader=wake.material.fragmentShader.replace('1.3+d','2.15+d')
      .replace('exp(-side/','exp(-abs(side-2.15)/')
  }
  craft.add(wake)
  craft.userData.size=ferry?2.1:sail?1.05:.9
  return craft
}

function makeWake(time){
  const wake=new T.Mesh(new T.PlaneGeometry(88,50).rotateX(-Math.PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float time;
      void main(){
        float d=(1.-v.x)*88.,side=abs(v.y-.5)*50.;
        float noise=sin(d*2.-time*4.+sin(side*3.))*.28+sin(d*.74-time*2.)*.27;
        float arm=abs(side-(1.3+d*.24+noise));
        float foam=exp(-arm/(.42+d*.019))*.72+exp(-side/(1.4+.045*d)-d*.047)*.74;
        gl_FragColor=vec4(.76,.92,.92,foam*pow(v.x,1.65)*(.8+.18*noise));
      }`
  }))
  wake.position.set(-47,.08,0)
  return wake
}

async function loadFerry(craft,name){
  const response=await fetch('./models/'+name.toLowerCase()+'.json')
  if(!response.ok)throw Error(response.status)
  const {vertices,colors,indices}=await response.json()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  const rgb=new Float32Array(colors.length*3),tint=new T.Color()
  colors.forEach((c,i)=>tint.setHex(c).toArray(rgb,i*3))
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  geo.setIndex(indices)
  const ferry=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  ferry.name=name
  const wake=craft.children.at(-1)
  for(const part of [...craft.children]){
    if(part===wake)continue
    craft.remove(part)
    part.geometry.dispose()
    part.material.dispose()
  }
  craft.add(ferry)
  craft.userData.size=1
}

// Rigid inflatable with paired seats, flotation collars and twin outboards.
function rib(time){
  const boat=new T.Group(),wake=makeWake(time)
  boat.userData.size=.9
  const ball=new T.SphereGeometry(1,10,7),cube=new T.BoxGeometry()
  const parts=[]
  function add(x,y,z,w,h,d,c,round=false){
    const m=new T.Object3D()
    m.position.set(x,y,z)
    m.scale.set(w,h,d)
    parts.push({m,c,round})
    return m
  }
  const rubber=0x222e36,yellow=0xfadc24
  add(0,.14,0,5.4,.45,1.42,rubber,true)
  add(-.5,.42,0,7.8,.15,2.3,0x667477)
  for(const s of [-1,1]){
    add(-.42,.43,s*1.28,4.7,.38,.35,0x37434a,true)
    add(3.95,.51,s*.76,1.71,.35,.32,rubber,true).rotation.y=s*.47
    add(-5,.47,s*.6,.76,1.08,.58,rubber)
    add(-5,.79,s*.6,.79,.09,.62,0xbdbfc2)
    add(-3.9,1.32,s*.94,.07,1.8,.07,0x9caaae)
    for(let i=0;i<6;i++){
      const x=2.72-1.11*i,z=.55*s
      add(x,.78,z,.46,.67,.39,rubber)
      add(x,1.16,z,.25,.385,.245,0x1c272b,true)
      add(x,1.34,z,.235,.265,.29,i===5?0xff5814:yellow,true)
      add(x,1.29,z,.242,.042,.294,0x333739,true)
      add(x,1.7,z,.143,.17,.14,i%2?0xb07c58:0xe1ad86,true)
      add(x,1.8,z,.17,.121,.16,rubber,true)
      for(const a of [-1,1])add(x+.19,1.18,z+a*.25,.44,.14,.135,rubber).rotation.z=-.35
    }
  }
  add(-3.9,2.2,0,.09,.09,2.02,0xb7c8cb)
  add(-3.9,2.65,.5,.04,.9,.04,rubber)
  for(const round of [true,false]){
    const batch=new T.InstancedMesh(round?ball:cube,new T.MeshBasicMaterial(),parts.length)
    batch.count=0
    for(const p of parts)if(p.round===round){
      p.m.updateMatrix()
      batch.setMatrixAt(batch.count,p.m.matrix)
      batch.setColorAt(batch.count++,new T.Color(p.c))
    }
    boat.add(batch)
  }
  boat.add(wake)
  boat.scale.setScalar(.001)
  const length=ribRoute.getLength()
  const p=new T.Vector3(),v=new T.Vector3()
  let distance=0,best=Infinity
  for(let i=0;i<800;i++){
    ribRoute.getPointAt(i/800,p)
    const d=Math.hypot(p.x+15325,p.z+1490)
    if(d<best){best=d;distance=i*length/800}
  }
  return {boat,move(dt){
    const u=distance/length
    ribRoute.getPointAt(u,p)
    ribRoute.getTangentAt(u,v)
    const pace=T.MathUtils.smoothstep(Math.hypot(p.x+15325,p.z+1490),36,320)
    boat.position.copy(p).multiplyScalar(.001)
    boat.position.z-=1
    boat.rotation.y=-Math.atan2(v.z,v.x)
    wake.scale.x=.14+.86*pace
    wake.position.x=-4.9-44*wake.scale.x
    distance=(distance+dt*(2.2+14*pace))%length
  }}
}

export function fleet(scene,camera,time,done){
  const group=new T.Group()
  courses.forEach((_,i)=>group.add(vessel(i,time)))
  const crossings=routes.map((points,i)=>{
    const boat=vessel(1,time)
    group.add(boat)
    const path=new T.CurvePath()
    const vertices=points.map(([x,z])=>new T.Vector3(x-22500,.28,z-19000))
    for(let j=1;j<vertices.length;j++)path.add(new T.LineCurve3(vertices[j-1],vertices[j]))
    const wake=boat.children.at(-1)
    wake.position.x=-108
    return {path,total:path.getLength(),wake,distance:i?13400:850,direction:1,speed:i?7.5:5.4}
  })
  const tour=rib(time)
  group.add(tour.boat)
  scene.add(group)
  for(const [id,name] of [[1,'Rygerelektra'],[4,'Ryfylke'],[5,'Sveio']])
    loadFerry(group.children[id],name).catch(error=>console.warn('Ferry model unavailable',error)).finally(done)
  const cruiseLength=cruise.getLength()
  const point=new T.Vector3(),tangent=new T.Vector3()
  let travelled=14875
  const angles=courses.map(c=>c[6])
  const update=(visible,dt)=>{
    group.visible=visible
    if(!visible)return

    const metresPerPixel=1000*(camera.right-camera.left)/camera.zoom/innerWidth
    group.children.forEach((boat,i)=>{
      if(boat===tour.boat)return tour.move(dt)
      if(i===1){
        cruise.getPointAt(travelled/cruiseLength,point)
        const nearFalls=Math.hypot(point.x+10605,point.z+5220)
        const speed=3.2+6.1*T.MathUtils.smoothstep(nearFalls,250,1100)
        cruise.getTangentAt(travelled/cruiseLength,tangent)
        boat.position.copy(point).multiplyScalar(.001)
        boat.position.z-=1
        boat.rotation.y=-Math.atan2(tangent.z,tangent.x)
        boat.scale.setScalar(.001*boat.userData.size)
        travelled=(travelled+speed*dt)%cruiseLength
        return
      }
      if(i>=courses.length){
        const trip=crossings[i-courses.length]
        const {path,total,direction,wake}=trip
        const end=direction>0?total-85:150
        const remaining=Math.abs(end-trip.distance)
        trip.distance+=direction*Math.min(remaining,dt*trip.speed*Math.min(1,.14+remaining/90))
        if(remaining<.05)trip.direction=-direction
        const t=trip.distance/total
        path.getPoint(t+35/total,tangent).sub(path.getPoint(t-35/total,point))
        boat.rotation.y=-Math.atan2(tangent.z,tangent.x)
        path.getPoint(t,boat.position).multiplyScalar(.001)
        wake.position.x=-108*direction
        wake.rotation.y=direction<0?Math.PI:0
        wake.visible=remaining>30
        boat.scale.setScalar(.001*boat.userData.size)
        return
      }
      const [x,y,r,s,b,speed]=courses[i]
      const a=angles[i],dx=-r*Math.sin(a),dz=dx*s+b*Math.cos(a)
      // Ease round turns at a constant speed along the course.
      angles[i]+=dt*speed*.001/Math.hypot(dx,dz)
      boat.position.set(x+r*Math.cos(a)-22.5,.00024,y+s*r*Math.cos(a)+b*Math.sin(a)-19)
      boat.rotation.y=-Math.atan2(dz,dx)
      boat.rotation.x=.022*Math.sin(time.value*1.3+i)
      boat.scale.setScalar(.001*boat.userData.size*Math.min(5,Math.max(1,metresPerPixel*.27)))
    })
  }
  update.views={rib:tour.boat,ferry:group.children[1],oanes:group.children[4],lysebotn:group.children[5]}
  return update
}
