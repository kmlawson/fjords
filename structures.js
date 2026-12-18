import * as T from './vendor/three.module.min.js'

function model({parts}){
  const xyz=[],rgb=[]
  for(const {positions,color} of parts){
    const c=new T.Color(color)
    for(let i=0;i<positions.length;i+=3){
      xyz.push(positions[i],positions[i+1],positions[i+2])
      rgb.push(c.r,c.g,c.b)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  return geometry
}

export function structures(land,draw,done){
  const group=new T.Group()
  group.scale.setScalar(.001)
  group.position.set(-22.5,0,-18)
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const heights=land.geometry.attributes.position
  function ground(x,z){
    const u=x/50,v=z/50,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    const k=i+j*901
    const [p,q,r,s]=[0,1,901,902].map(n=>heights.getY(k+n)*1000)
    return p+a*(q-p)+b*(r-p)+Math.max(0,a+b-1)*(p-q-r+s)
  }
  Promise.all(['models/bridge','models/portal','portals'].map(async name=>{
    const response=await fetch('./'+name+'.json')
    if(!response.ok)throw Error(name)
    return response.json()
  })).then(([deck,arch,{portals}])=>{
    const bridge=new T.Mesh(model(deck),material)
    bridge.position.set(3985.889,0,20880.512)
    bridge.rotation.y=-Math.atan2(487.963,373.112)
    group.add(bridge)
    // Tie the northwest deck end into the approach on the coarse regional mesh.
    const end=new T.Vector3(3799.333,44,20636.53)
    const start=new T.Vector3(3785,ground(3785,20609),20609)
    const ramp=new T.Mesh(new T.BoxGeometry(12.3,3,start.distanceTo(end)+1),new T.MeshBasicMaterial({color:0x696d70}))
    ramp.position.lerpVectors(start,end,.5)
    ramp.lookAt(end)
    ramp.position.y-=1.45
    group.add(ramp)
    const mouths=new T.InstancedMesh(model(arch),material,portals.length)
    portals.forEach(([x,z,yaw],i)=>{
      const y=Math.abs(x-4172.44)<.1&&Math.abs(z-21124.49)<.1?44:ground(x,z)
      mouths.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    })
    group.add(mouths)
    land.add(group)
    draw()
  }).catch(console.warn).finally(done)
  return enabled=>group.visible=!!group.parent&&enabled
}
