import {parkedCars} from './basecamp.js'
import * as T from './vendor/three.module.min.js'

// Follow the visible centreline only. Tunnel interiors and bridge decks
// are separate from the terrain and never receive surface traffic.
function routes(lines){
  const result=[]
  for(const [kind,,bridge,p] of lines){
    if(bridge||!['primary','secondary','tertiary'].includes(kind)||p.length<4)continue
    const mountain=p[0]>35800&&p[0]<39400&&p[1]>7000&&p[1]<10500
    const path=new T.CurvePath()
    let last=new T.Vector2(p[0],p[1])
    function line(end){
      if(last.distanceTo(end)>.001)path.add(new T.LineCurve(last,end))
      last=end
    }
    // Match the quadratic corners in pavement.js.
    for(let i=2;i<p.length-2;i+=2){
      const bend=new T.Vector2(p[i],p[i+1])
      function trim(j){
        const other=new T.Vector2(p[j],p[j+1])
        return bend.clone().lerp(other,Math.min(.45,6/Math.max(1,bend.distanceTo(other))))
      }
      line(trim(i-2))
      const next=trim(i+2)
      if(last.distanceTo(next)>.001)path.add(new T.QuadraticBezierCurve(last,bend,next))
      last=next
    }
    line(new T.Vector2(...p.slice(-2)))
    const length=path.getLength()
    if(length<(mountain?210:760))continue
    const count=mountain?Math.max(2,Math.ceil(length/390)):Math.ceil(length/1350)
    for(let i=0;i<count;i++){
      const seed=Math.abs(p[0]*17+p[1]*31+i*73)
      const direction=(i+p[0])%2?1:-1
      result.push({path,length,direction,seed,offset:((i+.25+seed%37/74)/count)*length,
        speed:mountain?6.6:10+seed%4})
    }
  }
  return result
}

export function traffic(scene,land){
  const paint=['ece9df','9aa9b3','b43a2c','334e6e','526258','eeeae2','34373a','b0b4b5']
  const shape=new T.BoxGeometry()
  const normals=shape.attributes.normal
  const shades=[]
  for(let i=0;i<normals.count;i++){
    const v=.71+.29*normals.getY(i)+.15*normals.getZ(i)
    shades.push(v,v,v)
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const batch=new T.InstancedMesh(shape,new T.MeshBasicMaterial({vertexColors:true}),4096)
  batch.count=0
  batch.frustumCulled=false
  scene.add(batch)
  const body=new T.Object3D(),part=new T.Object3D(),world=new T.Matrix4(),color=new T.Color()
  const pos=land.geometry.attributes.position
  function elevation(x,z){
    const u=x/50,v=z/50,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+901*j
    const h=pos.getY(k),r=pos.getY(k+1),s=pos.getY(k+901),t=pos.getY(k+902)
    return (h+a*(r-h)+b*(s-h)+Math.max(0,a+b-1)*(h-r-s+t))*land.scale.y
  }
  function box(x,y,z,l,h,w,hex){
    part.position.set(x,y,z)
    part.scale.set(l,h,w)
    part.updateMatrix()
    batch.setMatrixAt(batch.count,world.multiplyMatrices(body.matrix,part.matrix))
    batch.setColorAt(batch.count++,color.set('#'+hex))
  }
  function vehicle(x,z,dx,dz,seed,fade){
      const front=elevation(x+2*dx,z+2*dz),rear=elevation(x-2*dx,z-2*dz)
      body.position.set(x/1000-22.5,Math.max(elevation(x,z),(front+rear)/2)+.00009,z/1000-18)
      body.rotation.set(0,-Math.atan2(dz,dx),Math.atan2(front-rear,.004),'YXZ')
      body.scale.setScalar(.001*fade)
      body.updateMatrix()
      const tint=paint[seed%paint.length]
      box(0,.62,0,4.38,.74,1.84,tint)
      box(-.26,1.19,0,2.64,.53,1.64,'203743')
      box(-.31,1.51,0,2.34,.13,1.61,tint)
      box(-.46,1.2,0,.12,.54,1.68,tint)
      for(const side of [-1,1]){
        for(const end of [-1,1])box(end*1.38,.31,side*.88,.65,.6,.21,'222329')
        box(2.2,.76,side*.61,.06,.21,.43,'fff6d6')
        box(-2.2,.77,side*.62,.06,.24,.4,'dc3824')
      }
  }
  let cars,seconds=0
  return (lines,dt)=>{
    seconds+=dt
    batch.visible=!!lines
    if(!lines)return
    cars??=routes(lines)
    batch.count=0
    parkedCars((x,z,angle,seed)=>vehicle(x,z,Math.cos(angle),Math.sin(angle),seed,1))
    for(const {path,length,direction,offset,speed,seed} of cars){
      const distance=(offset+seconds*speed)%length
      const along=direction===1?distance:length-distance
      const fade=T.MathUtils.smoothstep(Math.min(distance,length-distance),1,9)
      if(!fade||batch.count+12>batch.instanceMatrix.count)continue
      const a=path.getPoint(Math.max(0,along-2)/length)
      const b=path.getPoint(Math.min(length,along+2)/length)
      const tangent=b.sub(a).normalize().multiplyScalar(direction)
      const centre=path.getPoint(along/length)
      const dx=tangent.x,dz=tangent.y
      const x=centre.x-1.43*dz,z=centre.y+1.43*dx
      if(x<4||x>44996||z<4||z>35996)continue
      vehicle(x,z,dx,dz,seed,fade)
    }
    batch.instanceMatrix.needsUpdate=true
    if(batch.instanceColor)batch.instanceColor.needsUpdate=true
  }
}
