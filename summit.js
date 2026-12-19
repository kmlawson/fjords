import {track} from './atlas/tracks.js?v=25'
import {mount as sheep} from './walk/w6.js?v=24'
import tractors from './fields.js'
import * as T from './vendor/three.module.min.js'

const V=T.Vector3
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const palette=new Map()
const sphere=new T.SphereGeometry(1,18,14),cube=new T.BoxGeometry()
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function part(parent,tint,x,y,z,w,h,d,geometry=sphere){
  if(!palette.has(tint))palette.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.94}))
  const piece=new T.Mesh(geometry,palette.get(tint))
  piece.position.set(x,y,z)
  piece.scale.set(w,h,d)
  parent.add(piece)
  return piece
}
function box(parent,tint,x,y,z,w,h,d){return part(parent,tint,x,y,z,w,h,d,cube)}
function rod(parent,color,a,b,r){
  const u=new V(...a),v=new V(...b),mid=u.clone().lerp(v,.5)
  const mesh=part(parent,color,...mid.toArray(),r,u.distanceTo(v)/2+r*.35,r)
  mesh.quaternion.setFromUnitVectors(new V(0,1,0),v.sub(u).normalize())
  return mesh
}

// Stylised visitors, in metres. The feet are the origin of the standing pose.
function visitor(parent,jacket,pose='stand',skin){
  const root=group(parent)
  const seated=pose==='sit',jump=pose==='jump'
  const hip=seated?.18:.87
  const id=parent.userData.nextVisitor??0
  parent.userData.nextVisitor=id+1
  const child=seated&&parent.userData.picnic&&parent.userData.picnic%3===1&&id===1
  const style=parent.userData.picnic?parent.userData.picnic*2+id:id
  const hair=[0x30211a,0xc5c2ba,0x854529,0x201919,0xc49a57,0x503226,0xe0dcd8][style%7]
  const long=!jump&&style%3===1
  const build=[1,.89,1.23,1.08,.96][style%5]
  skin??=[0xcf9267,0x78412b,0xedbd96,0x9c6041,0xf2c7ad,0xb77e55][style%6]
  if(child)root.scale.setScalar(.68)
  else if(!jump)root.scale.x=build
  const pants=0x24303d,boot=0x382e28
  part(root,pants,0,hip,0,.19,.14,.136)
  part(root,jacket,0,hip+.275,0,.233,.37,.157*build)
  if(long){
    part(root,jacket,0,hip+.093,0,.217,.14,.16)
    part(root,hair,0,hip+.58,-.118,.114,.209,.076)
    for(const side of [-1,1])part(root,hair,side*.112,hip+.62,-.024,.039,.175,.083)
  }
  part(root,skin,0,hip+.695,.012,.121,.153,.124)
  part(root,hair,0,hip+.77,-.018,.134,.112,.13)
  if(jump||style%4===0){
    part(root,jump?jacket:0x233746,0,hip+.818,-.005,.143,.089,.142)
    if(!jump)part(root,0x233746,0,hip+.79,.115,.137,.018,.094)
  }
  if(!jump){
    for(const side of [-1,1])part(root,0x352724,side*.046,hip+.713,.127,.011,.011,.008)
    if(style%3===0){
      const shades=group(root,0,hip+.711,.136)
      shades.userData.shades=true
      box(shades,0x161e24,0,0,0,.19,.012,.008)
      for(const side of [-1,1]){
        part(shades,0x142531,side*.052,0,0,.048,.032,.012)
        box(shades,0x171e25,side*.102,0,-.064,.01,.012,.145)
      }
    }
  }
  part(root,skin,0,hip+.689,.13,.023,.026,.025)
  part(root,0x283541,0,hip+.27,-.15,.184,.27,.095)
  const legs=[],arms=[]
  for(const side of [-1,1]){
    const leg=group(root,side*.098,hip,0)
    const knee=seated?[0,.15,.36]:[side*.035,-.39,.026]
    const heel=seated?[0,-.09,.68]:[side*.055,-.78,-.01]
    rod(leg,pants,[0,0,0],knee,.1)
    rod(leg,pants,knee,heel,.078)
    part(leg,boot,heel[0],heel[1]-.022,heel[2]+.047,.084,.071,.145)
    const arm=group(root,side*.17,hip+.44,0)
    const elbow=[side*.102,-.264,.023]
    const hand=seated?[side*.024,-.28,.359]:[side*.127,-.525,.109]
    rod(arm,jacket,[0,0,0],elbow,.089)
    rod(arm,jacket,elbow,hand,.068)
    part(arm,skin,...hand,.055,.073,.056)
    legs.push(leg);arms.push(arm)
  }
  if(!jump)root.userData.outfit={hip,jacket,skin,hair}
  return {root,legs,arms}
}

// Keep the small rigid details in one draw per animated visitor.
const trimSphere=new T.SphereGeometry(1,10,8)
const trimMaterial=new T.MeshStandardMaterial({roughness:.87})
function outfit(root){
  const {hip,jacket,skin,hair}=root.userData.outfit
  const parts=group(root)
  const webbing=0x202a31
  for(const side of [-1,1]){
    part(parts,skin,side*.119,.684,.003,.019,.034,.023)
    part(parts,hair,side*.046,.737,.123,.028,.006,.006).rotation.z=side*-.12
    // Pack straps curve over the shoulders and meet the waist belt.
    part(parts,webbing,side*.146,.47,0,.035,.106,.146)
    rod(parts,webbing,[side*.146,.48,.102],[side*.122,.23,.145],.023)
    part(parts,0x939692,side*.13,.32,.143,.025,.013,.014)
    part(parts,webbing,side*.163,.205,-.172,.048,.094,.055)
    part(parts,0x819eaa,side*.171,.307,-.17,.032,.05,.032)
    part(parts,webbing,side*.171,.349,-.17,.022,.014,.022)
  }
  part(parts,0x884c41,0,.645,.129,.028,.005,.006)
  part(parts,jacket,0,.545,0,.152,.065,.144)
  part(parts,webbing,0,.134,0,.226,.032,.178)
  part(parts,0xa4aaa8,0,.134,.176,.035,.023,.009)
  part(parts,jacket,0,.268,-.226,.146,.159,.047)
  part(parts,webbing,0,.398,-.218,.153,.021,.037)
  part(parts,0xd8d6b6,0,.28,-.272,.055,.009,.005)
  const mesh=new T.InstancedMesh(trimSphere,trimMaterial,parts.children.length)
  parts.children.forEach((piece,i)=>{
    piece.updateMatrix()
    mesh.setMatrixAt(i,piece.matrix)
    mesh.setColorAt(i,piece.material.color)
  })
  root.remove(parts)
  mesh.position.y=hip
  root.add(mesh)
  return mesh
}

// Rounded, asymmetric granite blocks. Keep the grain in metre coordinates.
function granite(parent,x,y,z,rx,ry,rz,seed){
  const geo=new T.SphereGeometry(1,64,40),p=geo.attributes.position
  const colors=[]
  function round(t){return Math.sign(t)*Math.pow(Math.abs(t),.51)}
  for(let i=0;i<p.count;i++){
    let a=round(p.getX(i)),b=round(p.getY(i)),c=round(p.getZ(i))
    const n=.032*Math.sin(4*a+3*b+seed)*Math.cos(4*c-2*b)+.009*Math.sin(15*c-9*a)
    const cut=Math.exp(-Math.pow((b-.12+.16*a-.08*c)/.04,2))
    const r=1+n-.038*cut
    p.setXYZ(i,rx*(a*r*(1+.085*b)-.07*b),ry*(b+.46*n),rz*c*r)
    if(seed===1){
      // Squared crown, diagonal fracture, recessed and offset lower toe.
      const taper=.69+.31*smooth(b,-.86,.36)
      const seam=Math.exp(-((b-.08+.21*a+.04*c)**2)/.002)
      const width=taper*(1+.015*Math.sin(c*8)-.044*seam)
      p.setXYZ(i,rx*(width*a-.122*b+.38*n),ry*(b+.28*n-.092*a*(1-b*b)),rz*(width*c+.07*b+.31*n))
    }
    const light=(.74+.21*b-.23*cut+n)*(.93+.07*Math.sin(seed))
    colors.push(light,light,light)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 mineral;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmineral=position;')
    shader.fragmentShader=`
      varying vec3 mineral;
      float hashStone(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float rockNoise(vec3 p){
        vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(hashStone(a),hashStone(a+vec3(1,0,0)),f.x),
          mix(hashStone(a+vec3(0,1,0)),hashStone(a+vec3(1,1,0)),f.x),f.y),
          mix(mix(hashStone(a+vec3(0,0,1)),hashStone(a+vec3(1,0,1)),f.x),
          mix(hashStone(a+vec3(0,1,1)),hashStone(a+1.),f.x),f.y),f.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=mineral;
      float broad=rockNoise(q*1.8);
      float fleck=rockNoise(q*19.);
      float chip=rockNoise(q*93.);
      float seam=abs(sin(3.8*q.y+q.x+.7*q.z+1.5*broad+.16*fleck));
      vec3 stone=mix(vec3(.20,.21,.228),vec3(.49,.449,.377),broad);
      stone*=.65+.41*fleck+.32*chip;
      stone*=.58+.42*smoothstep(.0,.043,seam);
      diffuseColor.rgb*=stone;
    `)
  }
  const rock=new T.Mesh(geo,mat)
  rock.position.set(x,y,z)
  parent.add(rock)
  return rock
}

// Use the measured regional surface beyond the west edge of the detail tile.
// A sightline from the rock reaches the fjord outside the summit rectangle.
function backdrop(g,land){
  const geo=new T.BufferGeometry(),indices=[]
  geo.attributes=land.geometry.attributes
  for(let z=90;z<220;z++)for(let x=540;x<640;x++){
    const k=z*901+x
    indices.push(k,k+901,k+1,k+901,k+902,k+1)
  }
  geo.setIndex(indices)
  const view=new T.Mesh(geo,land.material)
  view.scale.setScalar(1000)
  view.position.set(-9900,0,9700)
  g.add(view)
  return view
}

// Local axes follow the vertical granite face west of the boulder.
function lunch(parent){
  const g=group(parent,250,905,396)
  g.rotation.y=-.52
  const cloth=group(g)
  const rope=0xf1cf79
  for(const sign of [-1,1]){
    const anchor=[sign*1.5,4.4,2.6]
    rod(g,rope,anchor,[sign*1.18,.6,0],.022)
    rod(g,0x283842,anchor,[sign*1.5,4.4,4.5],.035)
    for(const edge of [-1,1])rod(cloth,rope,[sign*1.18,.6,0],[sign*.79,.23,edge*.4],.017)
  }
  const vertices=[]
  function fabric(i,j){
    const x=i/10,z=j/4
    return [1.18*x,.58*x*x+.19*z*z*(1-x*x),.43*z*(1-x*x)]
  }
  for(let i=-10;i<10;i++)for(let j=-4;j<4;j++){
    for(const [u,v] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])vertices.push(...fabric(i+u,j+v))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  const sling=part(cloth,0xff6025,0,0,0,1,1,1,geo)
  sling.material.side=T.DoubleSide
  const guest=visitor(cloth,0x22a1ac,'sit')
  guest.root.position.set(.33,.09,0)
  guest.root.rotation.y=-1.96
  const arm=guest.arms[0]
  for(const [y,color] of [[-.23,0xf1bd74],[-.26,0x68a533],[-.29,0xf1bd74]])
    box(arm,color,.04,y,.37,.16,.028,.14)
  return t=>{
    cloth.rotation.x=.036*Math.sin(t*1.5)
    arm.rotation.x=-.22-1.07*smooth(Math.sin(t*1.2),.12,.91)
  }
}

function bolt(parent,sample,rug){
  const g=group(parent,475.7,982.12,406.75)
  g.rotation.y=1.065
  // Continuous shoulders buried in the cliff, with a flat approach on the
  // west and a stepped, higher lip to the east.
  granite(g,-5.49,-14.7,-.8,4.47,15.02,4.35,3)
  granite(g,-4.62,-1.16,-.58,3.66,1.46,3.05,13)
  // The east wall breaks into inclined planes above the wedged stone.
  function eastWall(x,y,z,rx,ry,rz,seed){
    const geo=granite(g,x,y,z,rx,ry,rz,seed).geometry
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const a=p.getX(i)/rx,b=p.getY(i)/ry,c=p.getZ(i)/rz
      // Square off the shoulders, then clip diagonal faces along the joints.
      const scale=(Math.hypot(a*a,b*b,c*c)**.5/Math.max(.01,Math.abs(a),Math.abs(b),Math.abs(c)))**.68
      const u=a*scale,w=c*scale
      const top=Math.min(b*scale, .93+.14*u-.08*w, 1.39+.42*u-.32*w)
      p.setXYZ(i,rx*u,ry*top,rz*Math.min(w,1.18+.52*u-.18*top))
    }
    p.needsUpdate=true
    geo.computeVertexNormals()
  }
  eastWall(6.62,-16.4,-.6,5.62,18.15,5.4,6)
  eastWall(4.55,-.73,-.35,3.56,2.33,3.1,9)
  eastWall(6.14,1.07,-1.81,2.64,2.02,2.14,8)
  granite(g,-.04,-1.42,.02,1.32,1.45,1.02,1)
  // Each visitor has a permanent seat. Their 36-second excursions never overlap.
  const guests=[0xd63c23,0x167f92].map((coat,index)=>{
    const side=index?1:-1
    const seat=new V(.91*side,.06,.21*side).applyQuaternion(rug.quaternion).add(rug.position)
    return {walker:visitor(g,coat),side,seat,offset:36*index}
  })
  const toLedge=g.quaternion.clone().invert()
  const entry=new V(-3.4,.3,.22).applyQuaternion(g.quaternion).add(g.position)
  return t=>guests.forEach(({walker,side,seat,offset})=>{
    const phase=(t+15.1+offset)%72-9
    if(phase<0||phase>=16){
      const returning=phase>=16
      const time=returning?24-phase:phase+9
      const standing=smooth(time,0,1)
      const progress=T.MathUtils.clamp((time-1)/7,0,1)
      const p=seat.clone().lerp(entry,progress)
      // Walk round the basket and converge on the flat approach ledge.
      p.x+=side*.83*Math.sin(progress*Math.PI)
      const floor=sample(p.x,p.z)
      const stride=Math.sin(time*9)*Math.min(1,progress*12,(1-progress)*12)
      p.y=T.MathUtils.lerp(seat.y-.69,T.MathUtils.lerp(floor,entry.y,smooth(progress,.81,1)),standing)+.043*Math.abs(stride)
      walker.root.position.copy(p.sub(g.position).applyQuaternion(toLedge))
      const seated=rug.rotation.y-side*1.25-g.rotation.y
      const heading=Math.atan2(entry.x-seat.x+side*2.6*Math.cos(progress*Math.PI),entry.z-seat.z)-g.rotation.y-(returning?Math.PI:0)
      const facing=T.MathUtils.lerp(heading,returning?-Math.PI/2:Math.PI/2,smooth(progress,.91,1))
      walker.root.rotation.order='YXZ'
      walker.root.rotation.y=seated+Math.atan2(Math.sin(facing-seated),Math.cos(facing-seated))*standing
      walker.root.rotation.x=.38*Math.sin(standing*Math.PI)
      walker.legs.forEach((leg,i)=>{
        const swing=(i?1:-1)*stride*.51
        leg.rotation.x=-1.52*(1-standing)+swing
        walker.arms[i].rotation.x=-swing-.33*(1-standing)
        walker.arms[i].rotation.z=(i?1:-1)*.18
      })
      return
    }
    const approach=smooth(phase,0,2.75)-smooth(phase,12.4,15.9)
    const out=T.MathUtils.clamp((phase-3.1)/.52,0,1)
    const back=T.MathUtils.clamp((phase-11.35)/.54,0,1)
    const air=4*(out*(1-out)+back*(1-back))
    const cross=out-back
    const dip=(a,b,c)=>smooth(phase,a,b)-smooth(phase,b,c)
    const crouch=dip(2.72,3.04,3.28)+dip(3.55,3.71,4.1)+dip(10.95,11.32,11.55)+dip(11.82,11.97,12.34)
    const settle=smooth(phase,3.8,4.45)-smooth(phase,10.4,11)
    const stride=Math.sin(phase*8)*Math.min(1,approach*5,(1-approach)*5)
    walker.root.position.set(-3.4+1.49*approach+1.48*cross+.43*settle,
      .30-.265*cross+.39*air-.12*crouch+.04*Math.abs(stride),.22*(1-cross))
    walker.root.rotation.order='YXZ'
    walker.root.rotation.y=Math.PI/2-Math.PI/2*smooth(phase,4.4,5.1)-Math.PI/2*smooth(phase,9.6,10.4)
    walker.root.rotation.x=.29*crouch+.13*air
    walker.legs.forEach((leg,i)=>{
      leg.rotation.x=(i?1:-1)*(stride*.45+.46*air)-.53*crouch
      walker.arms[i].rotation.x=-leg.rotation.x-.81*air
      walker.arms[i].rotation.z=(i?1:-1)*(.18+.85*air+1.96*(smooth(phase,5.3,5.9)-smooth(phase,8,9)))
    })
  })
}
// Visitors on the southern shelf.
// Shoulders stay fixed. Solve both elbows from grips in device space,
// so short seated arms and standing arms follow the same camera motion.
function photoGrip(person,seated){
  const {root,arms}=person
  const device=group(root),hip=seated?.18:.87
  box(device,0x1a2022,0,0,0,.164,.083,.012)
  box(device,0x739aab,0,0,-.007,.152,.072,.003)
  box(device,0x283d34,0,-.019,-.009,.151,.028,.002)
  for(const x of [-.057,-.037]){
    part(device,0x67777d,x,.021,.007,.011,.011,.004)
    part(device,0x09101a,x,.021,.011,.008,.008,.003)
  }
  const joints=arms.map((arm,i)=>{
    const side=i?1:-1
    const [upper,lower,hand]=arm.children
    const grip=group(device,side*.083,-.006,0)
    const skin=hand.material.color
    for(let j=0;j<3;j++)part(grip,skin,-side*.007,.018-j*.015,.013,.018,.008,.007)
    part(grip,skin,-side*.015,-.014,-.013,.023,.011,.008)
    const elbow=part(arm,upper.material.color,0,0,0,.074,.075,.074)
    return {arm,side,upper,lower,hand,elbow}
  })
  const axis=new V(0,1,0),delta=new V()
  function sleeve(mesh,a,b){
    delta.subVectors(b,a)
    mesh.position.lerpVectors(a,b,.5)
    mesh.scale.y=delta.length()*.5+.035
    mesh.quaternion.setFromUnitVectors(axis,delta.normalize())
  }
  const zero=new V()
  return lift=>{
    device.visible=lift>.06
    device.position.set(0,hip+(seated?.32:.105)+lift*(seated?.34:.555),.31+.087*lift)
    device.rotation.x=-.64*(1-lift)
    for(const {arm,side,upper,lower,hand,elbow} of joints){
      const wrist=hand.position
      wrist.set(side*.096,-.018,0).applyQuaternion(device.quaternion).add(device.position).sub(arm.position)
      hand.scale.set(.036,.046,.038)
      const bend=Math.sqrt(Math.max(.001,.277**2-wrist.lengthSq()*.25))
      const pole=delta.set(side*.59,-1,.05)
      pole.addScaledVector(wrist,-pole.dot(wrist)/wrist.lengthSq()).normalize()
      elbow.position.copy(wrist).multiplyScalar(.5).addScaledVector(pole,bend)
      sleeve(upper,zero,elbow.position)
      sleeve(lower,elbow.position,wrist)
    }
  }
}

function cliffVisitors(g,sample,update){
  function cameraPose(person,seed,seated){
    const pose=photoGrip(person,seated)
    pose(0)
    const period=13+seed*2.1
    update.push(t=>{
      const clock=t+seed*3.17
      const round=Math.floor(clock/period)
      const random=.5+.5*Math.sin(472*seed+round*141.35)
      const s=clock%period-(period-5.2)*random
      const lift=smooth(s,0,.85)-smooth(s,3.1+random,4.1+random)
      pose(lift)
    })
  }
  // Check a full metre of rock around the seat, including the boots.
  // Use the local slope under the legs instead of hanging them over a lip.
  const occupied=[]
  for(const [i,[x,z,yaw,color]] of [
    [534,470,-.63,0x366991],[540,474,-.22,0xdf762e],
    [542,475,-.07,0x2e8884],[544,475,.15,0xa34062]
  ].entries()){
    let seat
    for(let back=0;back<=4;back+=.25){
      const row=z-back,y=sample(x,row)
      if(occupied.some(p=>Math.hypot(x-p.x,row-p.row)<1.55))continue
      let stable=true
      for(let a=-1.25;a<=1.25;a+=.25)for(let b=-1.25;b<=1.25;b+=.25){
        if(Math.abs(sample(x+a,row+b)-y)>.59)stable=false
      }
      if(stable){seat={x,row,y};break}
    }
    if(!seat)continue
    occupied.push(seat)
    const person=visitor(g,color,'sit',i%2?0xca936b:0xe9b287)
    const {root,legs}=person
    root.position.set(x,seat.y-.039,seat.row)
    root.rotation.y=yaw
    for(const leg of legs){
      const u=leg.position.x*root.scale.x
      const toe=sample(x+u*Math.cos(yaw)+.73*Math.sin(yaw),seat.row-u*Math.sin(yaw)+.73*Math.cos(yaw))
      leg.rotation.x=-Math.atan2(toe-seat.y+.04,.73)
    }
    if(i!==2)cameraPose(person,i+1,true)
  }
  for(const [i,[x,z,yaw,color]] of [[535,456,.25,0xbe4533],[544,470,-.2,0x447958],[534,466,.74,0xc79a31]].entries()){
    const person=visitor(g,color)
    person.root.position.set(x,sample(x,z),z)
    person.root.rotation.y=yaw
    cameraPose(person,5+i,false)
  }
}

function lantern(rug){
  const lamp=group(rug,-.08,.027,-.12)
  const metal=0x253335
  box(lamp,metal,0,.026,0,.17,.052,.17)
  const glass=part(lamp,0xffdfa0,0,.134,0,.073,.114,.073)
  glass.material=new T.MeshBasicMaterial({color:0xffe3ad})
  box(lamp,metal,0,.23,0,.17,.034,.17)
  for(const side of [-1,1]){
    box(lamp,metal,side*.074,.134,0,.009,.19,.009)
    rod(lamp,metal,[side*.074,.23,0],[side*.038,.305,0],.006)
  }
  rod(lamp,metal,[-.038,.305,0],[.038,.305,0],.006)
  const light=new T.PointLight(0xffba70,1.6,.0026,0)
  light.position.y=.21
  lamp.add(light)
  lamp.visible=false
  return lamp
}

function picnic(g,sample,x,z,angle,color,occupied=true){
  const y=sample(x,z)
  const rug=group(g,x,y+.046,z)
  g.userData.rugs=(g.userData.rugs||0)+1
  rug.userData.picnic=g.userData.rugs
  rug.rotation.order='YXZ'
  rug.rotation.y=angle
  const slope=(u,v)=>sample(x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle))
  rug.rotation.z=Math.atan((slope(1,0)-slope(-1,0))/2)
  rug.rotation.x=-Math.atan((slope(0,1)-slope(0,-1))/2)
  box(rug,color,0,0,0,2.45,.04,1.72)
  for(let i=-4;i<=4;i++)box(rug,0xeee1bc,i*.264,.023,0,.034,.008,1.7)
  if(occupied)for(const side of [-1,1]){
    const guest=visitor(rug,side<0?0xe2a42d:0x24777e,'sit',side<0?0x925439:0xe4af87)
    guest.root.position.set(side*.91,.06,side*.21)
    guest.root.rotation.y=-side*1.25
  }
  box(rug,0xa47546,.25,.18,-.52,.4,.3,.28)
  part(rug,0xe8e3ce,0,.05,.35,.22,.025,.22)
  part(rug,0xb9321d,0,.13,.35,.08,.08,.08)
  part(rug,0x295985,-.32,.19,-.46,.075,.17,.075)
  return rug
}

// Animation keyframes in seconds and local metres, relative to the lip.
// The wingsuit sweeps west, banks across the apron and turns out to the fjord.
const glide=[
  [0,0,0,0],[1,0,-10,4],[3,-14,-57,38],[6,-83,-161,127],
  [10,-248,-241,222],[13,-363,-317,290],[15,-377,-393,337],
  [17,-316,-462,383],[21,-143,-513,466],[25,41,-554,543],
  [28,164,-599,603],[30,216,-644,648],[32,232,-685,694],
  [34,233,-707,720],[39,206,-742,763],[46,142,-766,819]
]
const freefall=[
  [0,0,0,0],[1,0,-8,4],[3,-8,-49,41],[6,-34,-150,147],
  [10,-71,-309,340],[14,-110,-477,555],[16,-126,-554,651],
  [18,-137,-605,712],[20,-142,-628,735],[26,-172,-679,786],[33,-219,-725,843]
]
function trajectory(frames){
  const track=new T.CubicInterpolant(frames.map(p=>p[0]),frames.flatMap(p=>p.slice(1)),3)
  return t=>{const [x,z,drop]=track.evaluate(t);return new V(x,-drop,z)}
}
function jumper(g,x,y,z,offset,color,flight=false,reach=1){
  const {root,arms,legs}=visitor(g,color,'jump')
  if(flight)g.userData.flyer=root
  const chute=group(g)
  if(flight){
    const fabric=new T.BufferGeometry()
    fabric.setAttribute('position',new T.Float32BufferAttribute([-.75,1.2,0,.75,1.2,0,.29,.14,0,-.29,.14,0],3))
    fabric.setIndex([0,1,2,0,2,3])
    root.add(new T.Mesh(fabric,new T.MeshStandardMaterial({color,side:T.DoubleSide})))
  }
  for(let i=-5;i<=5;i++){
    const cell=part(chute,Math.abs(i)===4?0xf6efe2:color,i*.57,5.95-i*i*.05,0,.41,.45,1.34)
    cell.rotation.z=-i*.17
    if(i%2)rod(chute,0x41464c,[Math.sign(i)*.24,1.33,0],[i*.57,5.8-i*i*.05,0],.012)
  }
  const path=trajectory((flight?glide:freefall).map(([t,x,z,d])=>[t,x,z*reach,d]))
  const end=flight?46:33,deploy=flight?31:16
  return t=>{
    const a=(t+offset)%(end+17)
    root.visible=a<end
    if(!root.visible){chute.visible=false;return}
    const open=smooth(a,deploy,deploy+2.1)
    const pos=path(a),before=path(a-.35),after=path(a+.35)
    const velocity=after.clone().sub(before)
    const turn=pos.clone().sub(before).cross(after.clone().sub(pos)).y
    const bank=flight?T.MathUtils.clamp(turn*.009,-.82,.82):0
    const pitch=Math.atan2(-velocity.y,Math.hypot(velocity.x,velocity.z))
    const flying=smooth(a,0,1.6)*(1-open)
    root.position.set(x+pos.x,y+pos.y+.24*Math.sin(Math.PI*Math.min(a,1)),z+pos.z)
    root.rotation.order='YXZ'
    root.rotation.y=Math.atan2(velocity.x,velocity.z)
    root.rotation.x=(Math.PI/2+pitch*(flight?.86:.29))*flying
    root.rotation.z=-bank*flying
    chute.visible=open>0
    chute.position.copy(root.position)
    chute.rotation.y=root.rotation.y
    chute.scale.set(open,Math.sqrt(open),open)
    arms.forEach((arm,i)=>{
      arm.rotation.z=(i?1:-1)*(1.28+1.34*open)
      legs[i].rotation.z=(i?1:-1)*.25
    })
  }
}

// A narrow, two-sided ribbon sampled against the same triangles as the
// relief. Use distance along the stream for the travelling strands.
function cascade(parent,sample,points,width,time,shore,density=4){
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)))
  let count=Math.ceil(path.getLength()*density)
  const steps=count
  const xyz=[],uv=[],indices=[],drops=[],seeds=[]
  const line=[],dist=[0]
  let seed=721
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<=count;i++){
    const p=path.getPoint(i/count)
    p.y=sample(p.x,p.z)
    if(!shore&&i&&p.y<=.05){count=i; p.y=0}
    if(i)dist.push(dist[i-1]+p.distanceTo(line[i-1]))
    line.push(p)
  }
  const length=dist[count],major=length>180
  const scale=major?1:.25
  // Detect breaks of slope and spread the water into a fan below each impact.
  let last=-100,impact=0,spacing=62
  for(let i=0;i<=count;i++){
    const p=line[i],d=dist[i],dir=path.getTangent(i/steps)
    const slope=(line[Math.max(0,i-4)].y-p.y)/Math.max(.01,d-dist[Math.max(0,i-4)])
    const next=(p.y-line[Math.min(count,i+4)].y)/Math.max(.01,dist[Math.min(count,i+4)]-d)
    if((slope-next>.055||d-last>scale*spacing)&&d-last>scale*14&&d>3&&d<length-2){
      impact=.52+random()*.48
      last=d
      spacing=38+54*random()
      for(let j=0;j<56;j++){
        drops.push(p.x,p.y+.3,p.z)
        seeds.push(random(),random(),random(),random())
      }
    }
    const splash=impact*Math.exp(-Math.max(0,d-last)/(scale*9))
    const r=width*(major?3.7:2.1)*(1+.16*Math.sin(d*.31)+.22*Math.sin(d*.093)+.66*splash)
    // A curved sheet with a narrow centre and room for transparent spray.
    for(let j=0;j<=8;j++){
      const side=j/4-1
      const lateral=side*r+width*(.45*Math.sin(d*.13)+.15*Math.sin(d*.54))
      const x=p.x+dir.z*lateral,z=p.z-dir.x*lateral
      xyz.push(x,Math.max(p.y,sample(x,z))+.18+splash*.3,z)
      uv.push(side,d)
      if(i&&j){
        const k=i*9+j
        indices.push(k-10,k-9,k-1,k-1,k-9,k)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const mat=new T.ShaderMaterial({
    uniforms:{shoreMask:{value:shore},time,total:{value:length},scale:{value:scale}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 site,stream;
      void main(){site=position.xz;stream=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 site,stream; uniform sampler2D shoreMask; uniform float time,total,scale;
      float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){
        vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main(){
        ${shore?`vec2 size=vec2(textureSize(shoreMask,0));
        vec2 uv=(vec2(site.x/45000.,1.-site.y/38000.)*(size-1.)+.5)/size;
        float dry=1.-smoothstep(.40,.50,texture2D(shoreMask,uv).r);`:'float dry=1.;'}
        float d=stream.y/scale;
        float v=d-time*14.;
        float x=stream.x+.31*(noise(vec2(d*.15,time*.7))-.5)+.08*sin(v*.46);
        float wide=.30+.36*noise(vec2(d*.19,.25*time));
        float f=d*scale/total;
        float fork=1.-smoothstep(.008,.047,abs(f-.136));
        fork+=1.-smoothstep(.012,.064,abs(f-.354));
        fork+=1.-smoothstep(.007,.038,abs(f-.531));
        fork+=1.-smoothstep(.012,.055,abs(f-.807));
        float gap=fork*(.44+.07*sin(d*.19));
        float veil=1.-smoothstep(.04,wide*(1.-.36*fork),abs(x-gap));
        veil=max(veil,.82*fork*(1.-smoothstep(.02,wide*.54,abs(x+gap))));
        float plume=1.-smoothstep(.1,.96,abs(x));
        float thread=noise(vec2(x*16.,v*.13));
        float burst=noise(vec2(x*5.,v*.34));
        float spray=noise(vec2(x*27.,v*.91));
        float second=1.-smoothstep(0.,.19,abs(x+.44+.18*sin(d*.063)));
        float fade=smoothstep(0.,5.,min(d,total/scale-d));
        float alpha=veil*(.24+.63*thread+.31*burst)+plume*spray*burst*.55*(1.-fork*.78)+second*thread*.29;
        gl_FragColor=vec4(mix(vec3(.45,.69,.75),vec3(1.),.38+.6*spray),min(.93,alpha*fade*dry));
        #include <colorspace_fragment>
      }`
  })
  parent.add(new T.Mesh(geo,mat))
  const mist=new T.BufferGeometry()
  mist.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  mist.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  const spray=new T.Points(mist,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,scale:{value:scale}},
    vertexShader:`attribute vec4 seed;uniform float time,scale; varying float opacity;
      void main(){
        float t=fract(time*(.47+.53*seed.w)+seed.y);
        vec3 p=position;
        p+=scale*vec3((seed.x-.45)*t*18.,t*(4.*seed.z-10.*t),-t*(2.+seed.w*5.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((.8+seed.z*6.8)*scale*projectionMatrix[1][1]*.6,1.,24.);
        opacity=sin(t*3.14159)*.115;
      }`,
    fragmentShader:`varying float opacity;
      void main(){
        gl_FragColor=vec4(.88,.96,1.,opacity*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));
      }`
  }))
  if(drops.length)parent.add(spray)
}
function sampler(mesh){
  const g=mesh.geometry,w=g.parameters.widthSegments+1,cell=g.parameters.width*1000/(w-1)
  const p=g.attributes.position
  return (x,z)=>{
    const u=(x+(g.parameters.width===1.8?400:0))/cell,v=(z+(g.parameters.width===1.8?400:0))/cell,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+w*j
    const y=p.getY(k),r=p.getY(k+1),s=p.getY(k+w),t=p.getY(k+w+1)
    return 1000*(y+a*(r-y)+b*(s-y)+Math.max(a+b-1,0)*(y-r-s+t))
  }
}

// Illustrative drainage paths inferred from elevation and Sentinel-2 vegetation.
const gullies=[[[8150,15250],[8150,15300],[8158,15350],[8198,15398],[8194,15450],[8200,15500],[8194,15550],[8200,15600],[8194,15643],[8200,15657]],
[[10250,13300],[10253,13353],[10298,13402],[10345,13448],[10358,13500],[10398,13552],[10450,13595],[10459,13640],[10494,13650]],
[[12200,11850],[12188,11900],[12203,11950],[12203,12000],[12188,12050],[12200,12100],[12208,12150],[12234,12204],[12244,12250],[12250,12294]],
[[20500,12700],[20500,12650],[20492,12600],[20461,12549],[20450,12500],[20444,12450],[20444,12400],[20444,12350],[20435,12305],[20450,12293]],
[[21000,12650],[20958,12600],[20950,12550],[20950,12500],[20950,12450],[20956,12400],[20950,12350],[20942,12300],[20908,12255],[20900,12231]],
[[22100,12350],[22100,12300],[22103,12245],[22056,12193],[21994,12157],[21950,12100],[21900,12050],[21854,11996],[21806,11955],[21800,11918]],
[[22350,12200],[22292,12158],[22252,12098],[22200,12050],[22155,12002],[22142,11950],[22100,11900],[22050,11850],[21997,11818],[21968,11800]],
[[22450,12100],[22408,12050],[22406,12000],[22406,11950],[22400,11900],[22400,11850],[22391,11800],[22400,11750],[22391,11707],[22400,11693]],
[[24650,9150],[24656,9200],[24650,9250],[24641,9301],[24658,9350],[24692,9400],[24716,9455],[24744,9550]],
[[24850,11400],[24834,11353],[24808,11300],[24803,11250],[24803,11200],[24800,11150],[24812,11100],[24803,11050],[24803,11003],[24800,10968]],
[[26600,10950],[26542,10909],[26539,10851],[26493,10806],[26452,10748],[26410,10689],[26350,10650],[26308,10600],[26300,10553],[26300,10518]],
[[25950,8600],[26000,8645],[26008,8700],[26037,8762],[26096,8805],[26138,8863],[26196,8905],[26250,8950],[26289,8997],[26307,9000]],
[[27200,8350],[27239,8411],[27300,8450],[27342,8508],[27400,8550],[27450,8600],[27489,8651],[27503,8700],[27486,8747],[27519,8750]],
[[30750,9850],[30753,9800],[30750,9750],[30750,9700],[30753,9650],[30750,9600],[30753,9550],[30739,9501],[30710,9455],[30700,9443]],
[[32200,7650],[32223,7709],[32250,7750],[32260,7833],[32294,8050]],
[[33300,7500],[33306,7550],[33318,7601],[33306,7651],[33300,7700],[33318,7750],[33294,7799],[33300,7849],[33300,7894]],
[[33450,9150],[33453,9100],[33450,9050],[33450,9000],[33428,8956],[33394,8905],[33384,8853],[33352,8798],[33305,8755],[33300,8718]],
[[35750,8500],[35731,8455],[35702,8398],[35644,8356],[35600,8300],[35550,8250],[35498,8202],[35442,8158],[35441,8104],[35450,8081]]]
const stairs=[[23448,11463],[23444,11474],[23443,11476],[23441,11483],[23440,11487],[23439,11490],[23439,11494],[23440,11499],[23440,11502],[23441,11506],[23442,11509],[23445,11517],[23452,11540],[23450,11541],[23452,11547],[23454,11547],[23459,11563],[23463,11577],[23468,11595],[23469,11596],[23474,11611],[23478,11625],[23484,11647],[23491,11667],[23494,11679],[23500,11698],[23510,11734],[23524,11773],[23537,11811],[23560,11853],[23569,11868],[23571,11873],[23573,11875],[23576,11879],[23587,11891],[23600,11905],[23611,11917],[23625,11933],[23624,11934],[23644,11955],[23645,11955],[23658,11969],[23678,11990],[23684,11998],[23683,11999],[23690,12007],[23692,12006],[23694,12008],[23697,12011],[23706,12022],[23714,12030],[23720,12036],[23727,12044],[23732,12048],[23754,12063],[23768,12070],[23782,12079],[23794,12087],[23809,12097],[23820,12103],[23865,12130],[23898,12149],[23931,12168],[23963,12188],[23995,12207],[24026,12225],[24055,12242],[24085,12259],[24113,12277],[24145,12295],[24154,12296],[24179,12293],[24227,12287],[24260,12283],[24291,12278],[24320,12278],[24368,12277],[24379,12277],[24389,12274],[24410,12268],[24437,12257]]
// Flørlitrappene centreline from the local Kartverket trail segments.
// Timber and steel are batched separately from the animated walkers.
function florli(parent,height){
  const g=group(parent)
  const curve=new T.CatmullRomCurve3(stairs.map(([x,z])=>new V(x,0,z)))
  const points=curve.getSpacedPoints(4444)
  const frame=new T.Object3D(),up=new V(0,1,0),metal=new T.CylinderGeometry(1,1,1,12)
  function batch(geometry,count){
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.81}),count)
    mesh.count=0
    g.add(mesh)
    return (pos,rotation,w,h,d,color)=>{
      frame.position.copy(pos);frame.quaternion.copy(rotation);frame.scale.set(w,h,d)
      frame.updateMatrix()
      mesh.setMatrixAt(mesh.count,frame.matrix)
      mesh.setColorAt(mesh.count++,new T.Color(color))
    }
  }
  const timber=batch(cube,8000),steel=batch(metal,2200)
  const offsets=[],rotations=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],v=points[Math.min(4444,i+6)].clone().sub(points[Math.max(0,i-6)])
    v.y=0;v.normalize()
    const side=new V(v.z,0,-v.x)
    offsets.push(side)
    const q=new T.Quaternion().setFromAxisAngle(up,Math.atan2(v.x,v.z))
    rotations.push(q)
    p.y=height(p.x,p.z)+.64
    timber(p,q,1.24,.15,.37,i%5?0x977859:0x82664c)
  }
  function beam(draw,a,b,w,d,c){
    const dir=b.clone().sub(a)
    draw(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize()),w,dir.length()+.04,d,c)
  }
  function pos(i,s,y){
    const p=points[i].clone().addScaledVector(offsets[i],s)
    p.y+=y
    if(s>1)p.y=Math.max(p.y,height(p.x,p.z)+y+.45)
    return p
  }
  for(let i=0;i<4444;i+=12){
    const j=Math.min(4444,i+12)
    for(const s of [-.58,.58]){
      beam(timber,pos(i,s,-.21),pos(j,s,-.21),.15,.15,0x473b32)
      beam(timber,pos(i,s,-1.1),pos(i,s,.93),.08,.08,0x52463b)
      beam(timber,pos(i,s,.93),pos(j,s,.93),.075,.075,0xc3aa88)
    }
    for(const s of [1.65,3.18]){
      const r=s<2?.69:.56,a=pos(i,s,r),b=pos(j,s,r)
      beam(steel,a,b,r,r,s<2?0x80999a:0x697f79)
      if(i%24===0){
        beam(steel,a,a.clone().lerp(b,.05),r+.07,r+.07,0x534e45)
        timber(pos(i,s,-.48),rotations[i],1.36,1.12,.56,0x827f75)
      }
    }
  }
  const hikers=[0xe65e28,0x28abbf,0xe9b537,0xc43643,0x4c70ad].map(c=>visitor(g,c))
  return (t,span)=>{
    hikers.forEach(({root,arms,legs},k)=>{
      root.visible=span<650
      if(!root.visible)return
      const phase=(t*1.48+Math.round(4444*510/curve.getLength())+k*871)%8888,dir=phase<4444?1:-1
      const n=Math.min(4443,4444-Math.abs(phase-4444)),i=Math.floor(n)
      root.position.copy(points[i]).lerp(points[i+1],n-i).addScaledVector(offsets[i],.21*dir)
      root.position.y+=.09+.05*Math.abs(Math.sin(n*Math.PI))
      root.quaternion.copy(rotations[i])
      if(dir<0)root.rotateY(Math.PI)
      legs.forEach((leg,j)=>{leg.rotation.x=.43*Math.sin((n+j)*Math.PI);arms[j].rotation.x=-leg.rotation.x})
    })
  }
}

function wildlife(region,height){
  const sites=[]
  // Sightline from the boat to the rock shelves beside the little stream.
  for(const [i,[x,z,yaw]] of [[9052,14869,1.2],[9048,14872,2.4],[9056,14868,-1.1],[9053,14874,.6]].entries()){
    const g=group(region,x,height(x,z),z)
    sites.push({g,x,z})
    g.rotation.y=yaw
    const dark=0x342e2b,coat=[0xf2eee1,0xad8662,0x50483c,0xe6dec8][i]
    part(g,coat,0,.53,0,.21,.24,.42)
    part(g,i===0?dark:coat,0,.72,.31,.15,.24,.16).rotation.x=.38
    part(g,dark,0,.87,.44,.135,.145,.185)
    part(g,coat,0,.81,.58,.092,.078,.096)
    part(g,coat,0,.67,-.4,.06,.11,.045).rotation.x=-.72
    for(const s of [-1,1]){
      part(g,coat,s*.145,.92,.4,.109,.046,.051).rotation.z=s*.42
      part(g,0xbab09a,s*.069,1.04,.37,.032,.15,.03).rotation.x=-.55
      for(const t of [-1,1]){
        const dx=s*.134,dz=t*.245
        const foot=new V(dx,0,dz).applyEuler(g.rotation).add(g.position)
        const floor=height(foot.x,foot.z)-g.position.y
        rod(g,coat,[dx,.49,dz],[dx,floor+.03,dz],.05)
        part(g,dark,dx,floor+.025,dz,.047,.05,.065)
      }
    }
  }
  // Sparse, stable sightings just offshore.
  for(const [x,z] of [[11210,13343],[12870,12104],[16780,11082],[20120,10468],[25310,9350],[29840,8703]]){
    const g=group(region,x,height(x,z),z)
    sites.push({g,x,z})
    g.rotation.y=x%6
    part(g,0x535859,0,-.07,0,.29,.21,.78)
    part(g,0x555c60,0,.13,.61,.19,.19,.21)
    part(g,0xa9aaa2,0,.09,.78,.14,.09,.086)
    part(g,0x191d20,0,.13,.854,.052,.032,.023)
    for(const s of [-1,1]){
      part(g,0x10171b,s*.105,.193,.759,.024,.024,.025)
      part(g,0x394043,s*.21,.015,-.65,.085,.044,.26).rotation.y=-s*.46
    }
  }
  return (nearby,span,t)=>{
    for(const {g,x,z} of sites){
      g.visible=span<440&&nearby(x,z,5,span)
      if(g.visible&&x>10000)g.position.y=height(x,z)+.037*Math.sin(t*1.4+x)
    }
  }
}

// Chain Kartverket trail records from the car parks to the viewpoints.
function walkers(patch,groupRoot,lines,preik,camera){
  const route=[],distance=[]
  let length=0
  const [west,north]=patch.userData.corner
  const {width,height}=patch.geometry.parameters
  for(const [x,z] of track(preik?'preikestolen':'kjerag',lines)){
    const point=new V(x-west*1000,0,z-north*1000)
    const d=route.length?point.distanceTo(route.at(-1)):0
    if(!d&&route.length)continue
    length+=d
    distance.push(length);route.push(point)
  }
  const colors=[0xcc4934,0x2466ac,0x268471,0xf7bc39,0x6e467a,0xd76027]
  const pool=[],p=new V(),clip=new V()
  const sample=patch.userData.sample
  const state={time:0}
  let flock
  return (t,span)=>{
    if(!preik&&span<850){
      if(!flock){
        const pasture=group(groupRoot,-width*500,0,-height*500)
        flock=sheep({site:'kjerag',group:pasture,ground:sample,state,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches})
      }
      state.time=t
      flock.update()
    }
    if(flock)flock.group.visible=span<850
    if(span<800)for(let id=0;id<72;id++){
      const speed=.68+.33*Math.abs(Math.sin(id*12))
      const phase=((id%4===1?id-1:id)*length/36+(id%4===1?2:12*Math.sin(id*13))+speed*t)%(2*length)
      const dir=phase<length?1:-1,d=length-Math.abs(length-phase)
      let lo=0,hi=distance.length-1
      while(hi>lo+1){const mid=(lo+hi)>>1;if(distance[mid]<d)lo=mid;else hi=mid}
      const a=route[lo],b=route[hi]
      p.lerpVectors(a,b,(d-distance[lo])/(distance[hi]-distance[lo]))
      const yaw=Math.atan2(b.x-a.x,b.z-a.z)+(dir<0?Math.PI:0)
      p.x+=.24*Math.cos(yaw);p.z-=.24*Math.sin(yaw)
      const y=sample(p.x,p.z)
      clip.set(p.x*.001-width/2,y*.001*patch.scale.y,p.z*.001-height/2).project(camera)
      if(Math.abs(clip.x)>1.08||Math.abs(clip.y)>1.08)continue
      let h=pool[id]
      if(!h){
        const large=id%3===1
        h=pool[id]=visitor(groupRoot,colors[id%colors.length],'stand',id%3?0xc9926b:0x97684d)
        part(h.root,large?0x364844:0x242e42,0,1.17,-.26,.22,large?.47:.245,large?.21:.13)
        if(large)part(h.root,0xa7b6af,0,1.57,-.34,.31,.094,.094)
      }
      h.active=true
      h.root.position.set(p.x-width*500,y+.035*Math.abs(Math.sin(d*5)),p.z-height*500)
      h.root.rotation.y=yaw
      h.legs.forEach((leg,j)=>{leg.rotation.x=.43*Math.sin(d*5+j*Math.PI);h.arms[j].rotation.x=-leg.rotation.x})
    }
    for(const h of pool)if(h){h.root.visible=!!h.active;h.active=false}
  }
}

export function summits(scene,land,camera,time,refresh,shore,trails){
  const region=group(scene,-22.5,0,-19),height=sampler(land)
  let rocks,requested=false,mana,loadingMana=false
  const valley=new V()
  const machines=tractors.map(([x,z,angle],i)=>{
    const tractor=group(region,x,height(x,z)+.07,z)
    tractor.rotation.order='YXZ'
    tractor.rotation.y=-angle
    const dx=Math.cos(angle),dz=Math.sin(angle)
    tractor.rotation.z=Math.atan((height(x+dx,z+dz)-height(x-dx,z-dz))/2)
    tractor.rotation.x=-Math.atan((height(x-dz,z+dx)-height(x+dz,z-dx))/2)
    const accent=i%3===0?0xc33923:0x497839
    box(tractor,0x292a28,0,.72,0,4,.44,1.27)
    box(tractor,accent,.87,1.3,0,2.28,.93,1.31)
    box(tractor,0x3b5661,-.8,2.02,0,1.65,1.63,1.49)
    box(tractor,accent,-.8,2.91,0,1.92,.2,1.8)
    box(tractor,0x303130,2,1.28,0,.1,.65,1.1)
    box(tractor,0x363634,.42,2.1,.45,.14,1.52,.14)
    for(const side of [-1,1]){
      box(tractor,accent,-1.1,1.77,side*.99,1.96,.12,.6)
      for(const u of [-1.58,-.05])box(tractor,0x30342b,u,2.1,side*.75,.09,1.5,.09)
      for(const [u,r] of [[-1.15,.85],[1.39,.58]]){
        part(tractor,0x222220,u,r,side*.98,r,r,.39)
        part(tractor,0xd3ae58,u,r,side*1.29,r*.47,r*.47,.12)
      }
    }
    return tractor
  })
  // Local metres relative to the original Kjerag tile. The lower run
  // bends west across the apron before entering the fjord.
  const runout=[[-25,214],[-42,186],[-69,159],[-82,139],[-123,120],[-160,96],[-210,88],[-226,75],[-289,54],[-305,34],[-330,26],[-349,-12],[-368,-32],[-361,-65],[-376,-121],[-366,-171],[-355,-213]]
  const regional=[[-53,360],[-46,325],[-51,306],[-44,283],[-45,261],[-34,242],...runout.slice(0,-1),[-364,-178]]
  cascade(region,height,regional.map(([x,z])=>[32400+x,9300+z]),2.65,time,shore)
  cascade(region,height,[[11890,12753],[11891,12762],[11894,12769],[11892,12778],[11899,12792],[11905,12802],[11912,12813]],1.29,time,shore)
  cascade(region,height,[[9044,14895],[9046,14898],[9049,14900],[9049.7,14899]],.38,time,shore)
  const cache={}
  const sites=gullies.map(path=>({path}))
  const stairsGroup=group(region),air=group(region)
  let walk,jumps,animals,walking
  const probe=new V()
  function nearby(x,z,margin,span){
    probe.set(x/1000-22.5,height(x,z)*land.scale.y/1000,z/1000-19).project(camera)
    return Math.abs(probe.x)<1+2*margin/span&&Math.abs(probe.y)<1+2*margin/span*camera.right/camera.top
  }
  return (patch,on,firstPerson=false,clearSky=false,ultra=false,night=false)=>{
    const span=2000*camera.right/camera.zoom
    for(const machine of machines)machine.visible=span<1400
    let visible=false
    if(!patch&&on&&span<2700){
      valley.set(-3.85,.19*land.scale.y,2.4).project(camera)
      visible=Math.abs(valley.x)<1+1600/span&&Math.abs(valley.y)<1+1600/span*camera.right/camera.top
      if(visible&&!requested){
        requested=true
        import('./ross.js').then(({scree})=>{rocks=scree(region,height);refresh()}).catch(console.warn)
      }
    }
    if(rocks)rocks.visible=visible
    region.visible=on&&!patch&&span<4800
    if(region.visible){
      const gorge=nearby(20135,28847,270,span)
      if(gorge&&!loadingMana){
        loadingMana=true
        import('./atlas/mana.js').then(m=>m.mana(land,region,height,time,refresh))
          .then(fall=>{mana=fall;refresh()}).catch(console.warn)
      }
      if(mana)mana.visible=gorge
      if(span<440)animals??=wildlife(region,height)
      animals?.(nearby,span,time.value)
      for(const site of sites){
        const [x,z]=site.path[4]
        const show=nearby(x,z,650,span)
        if(show&&!site.g){
          site.g=group(region)
          cascade(site.g,height,site.path,.91+(x%71)/105,time,shore,1)
        }
        if(site.g)site.g.visible=show
      }
      stairsGroup.visible=nearby(23706,12022,950,span)
      if(stairsGroup.visible){
        walk??=florli(stairsGroup,height)
        walk(time.value,span)
      }
      air.visible=nearby(32650,9650,1200,span)
      if(air.visible){
        jumps??=[false,true].map((flight,i)=>{
          const g=group(air),x=32650+i*27
          const move=jumper(g,x,height(x,9750),9750,0,i?0xffcb35:0xe74421,flight,flight?1.18:1)
          return t=>{const a=(t+10+i*51)%106;g.visible=a<(flight?46:33);if(g.visible)move(a)}
        })
        jumps.forEach(fn=>fn(time.value))
      }
    }
    region.scale.set(.001,.001*land.scale.y,.001)
    if(walking&&walking.patch!==patch){
      scene.remove(walking.g)
      walking=null
    }
    if(walking){
      walking.g.visible=on&&!firstPerson&&patch===walking.patch
      if(walking.g.visible){
        walking.g.scale.set(.001,.001*patch.scale.y,.001)
        walking.update(time.value,span)
      }
    }
    for(const item of Object.values(cache))item.g.visible=false
    if(!on||!patch)return
    const name=patch.userData.coords[0]<59?'preik':'kjerag'
    const wide=patch.userData.corner,preik=name==='preik'
    if(!firstPerson&&wide&&trails.data&&walking?.patch!==patch){
      const g=group(scene)
      g.scale.set(.001,.001*patch.scale.y,.001)
      walking={patch,g,update:walkers(patch,g,trails.data,preik,camera)}
      walking.update(time.value,span)
    }
    const key=name+(wide?'Hike':'')
    if(!cache[key]){
      const g=group(scene,-.5,0,name==="kjerag"?-.1:-.5)
      if(wide){g.position.x+=preik?1.3:-1.4;g.position.z+=.3}
      const sample=wide?(x,z)=>patch.userData.summitHeight(x+(preik?2600:400),z+(preik?600:1200)):sampler(patch)
      const update=[]
      let daylight,rug,lamp
      if(name==='kjerag'){
        const distant=backdrop(g,land)
        update.push(()=>{distant.visible=2000*camera.right/camera.zoom<160})
        const blanket=picnic(g,sample,468,418,.3,0x833f37,false)
        update.push(bolt(g,sample,blanket),lunch(g))
        picnic(g,sample,480,425,-.28,0x31565c)
        const photographer=visitor(g,0xcb9a32)
        photographer.root.position.set(484.2,sample(484.2,411.45),411.45)
        photographer.root.rotation.y=Math.PI+1.065
        photoGrip(photographer,false)(1)
        for(const [x,z,t,col] of [[250,403,1.2,0xff5028],[255,406,7.6,0x23bdd2],[260,411,19,0xeebd23]])
          update.push(jumper(g,x,sample(x,z),z,t,col,t===7.6))
        cascade(g,sample,[[-56,326],[-54,313],[-51,300],[-48,292],[-43,282],[-40,273],[-37,256],[-35,238],[-28,225],...runout],2.35,time)
      }else{
        daylight=group(g)
        picnic(g,sample,531,460,.34,0x9d3829)
        picnic(g,sample,541,466,-.61,0x326789)
        rug=picnic(g,sample,530,463,-.22,0x375d88)
        picnic(g,sample,539,457,.2,0xc08a45)
        for(const [x,z,angle,color] of [[538,473,.16,0x277796],[536,472,-.08,0xd9862e],[532,468,-.65,0x68639c]]){
          // Walk a ray out from the plateau until the rock falls away.
          const dx=Math.sin(angle),dz=Math.cos(angle)
          const height=d=>sample(x+dx*d,z+dz*d)
          let lip=0
          while(lip<9&&height(lip)-height(lip+.1)<.45)lip+=.025
          if(lip>=9)continue
          const prone=visitor(g,color)
          const feet=lip-1.39
          const tilt=Math.atan((height(lip-.18)-height(feet))/1.21)
          const floor=Math.max(...[0,.45,.88,1.23].map(d=>height(feet+d)-d*Math.tan(tilt)))
          prone.root.position.set(x+dx*feet,floor+.164,z+dz*feet)
          prone.root.rotation.set(Math.PI/2-tilt,angle,0,'YXZ')
          prone.arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*2.83)
        }
        cliffVisitors(g,sample,update)
        lamp=lantern(rug)
        for(const child of [...g.children])if(child!==rug&&child!==daylight)daylight.add(child)
      }
      const glasses=[]
      g.traverse(o=>{if(o.userData.shades)glasses.push(o)})
      const details=[]
      cache[key]={g,update,glasses,details,daylight,lamp}
      patch.geometry.addEventListener('dispose',()=>{
        scene.remove(g)
        delete cache[key]
        for(const mesh of details)mesh.dispose()
        g.traverse(obj=>{
          if(obj.geometry!==cube&&obj.geometry!==sphere&&obj.geometry!==trimSphere)obj.geometry?.dispose()
          if(obj.material?.isShaderMaterial||obj.material?.isMeshBasicMaterial&&obj.parent===lamp)obj.material.dispose()
        })
      })
    }
    const {g,update,glasses,details,daylight,lamp}=cache[key]
    if(firstPerson&&ultra&&!details.length){
      const visitors=[]
      g.traverse(o=>{if(o.userData.outfit)visitors.push(o)})
      for(const root of visitors)details.push(outfit(root))
    }
    for(const mesh of details)mesh.visible=firstPerson&&ultra
    // The walk supplies rotating picnic groups on this part of the shelf.
    if(preik){
      daylight.visible=!(firstPerson&&night)
      lamp.visible=firstPerson&&night
      for(const child of daylight.children)
        if(child.userData.picnic===2)child.visible=!firstPerson
    }
    for(const pair of glasses)pair.visible=clearSky
    g.visible=true
    patch.userData.flyer=g.userData.flyer
    g.scale.set(.001,.001*patch.scale.y,.001)
    for(const fn of update)fn(time.value)
  }
}
