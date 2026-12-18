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

export function structures(land,draw,done,grain){
  // Pass nearby tunnel coordinates to the terrain shader. Restrict per-pixel
  // bore tests to the small set of grid cells intersecting a tunnel mouth.
  const mask=new T.BufferAttribute(new Uint8Array(land.geometry.attributes.position.count),1)
  land.geometry.setAttribute('nearBore',mask)
  const bores=Array.from({length:40},()=>new T.Vector4())
  land.userData.bores={value:bores}
  land.userData.boreCount={value:0}
  const group=new T.Group()
  group.scale.setScalar(.001)
  group.position.set(-22.5,0,-18)
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const heights=land.geometry.attributes.position
  const cut=[[3700,20600,62],[3700,20650,49],[3750,20600,41],[3750,20650,40],
    [3800,20600,39],[3800,20650,20],[3800,20550,44]].map(([x,z,y])=>{
    const i=x/50+901*z/50
    return [i,heights.getY(i),y/1000]
  })
  function ground(x,z){
    const u=x/50,v=z/50,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    const k=i+j*901
    const [p,q,r,s]=[0,1,901,902].map(n=>(cut.find(([index])=>index===k+n)?.[2]??heights.getY(k+n))*1000)
    return p+a*(q-p)+b*(r-p)+Math.max(0,a+b-1)*(p-q-r+s)
  }
  Promise.all(['models/bridge','models/portal','portals'].map(async name=>{
    const response=await fetch('./'+name+'.json?v=2')
    if(!response.ok)throw Error(name)
    return response.json()
  })).then(([deck,arch,{portals}])=>{
    const bridge=new T.Mesh(model(deck),material)
    bridge.position.set(3985.889,0,20880.512)
    bridge.rotation.y=-Math.atan2(487.963,373.112)
    group.add(bridge)
    // Approximate the road cut only while the model is visible. Preserve the
    // original samples for the plain map and when the roads are switched off.
    const junction=new T.BufferGeometry(),vertices=[],colors=[]
    function quad(a,b,c,d,tint){
      const color=new T.Color(tint)
      for(const p of [a,b,c,a,c,d]){
        vertices.push(...p)
        colors.push(color.r,color.g,color.b)
      }
    }
    // The two single-lane mouths share a face perpendicular to the approach.
    // Use the mapped midpoint and transverse separation, removing the stagger.
    const pair=portals.filter(([x,z])=>Math.hypot(x-3722,z-20631)<7).sort((a,b)=>a[1]-b[1])
    const yaw=Math.atan2(13,-4.3)
    const across=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    const centre=new T.Vector3((pair[0][0]+pair[1][0])/2,49,(pair[0][1]+pair[1][1])/2)
    const halfGap=((pair[0][0]-pair[1][0])*across.x+(pair[0][1]-pair[1][1])*across.z)/2
    const entrances=pair.map((_,i)=>centre.clone().addScaledVector(across,i?-halfGap:halfGap))
    const boreScale=halfGap/5.2
    function paired(i,x,y,z,w,angle){
      const side=i?1:-1
      return [x-side*w*Math.sin(angle),y,z+side*w*Math.cos(angle),w,angle]
    }
    function approach(i){
      return [paired(i,...centre.toArray(),halfGap,Math.PI/2-yaw),
        paired(i,3735,48.2,20626.8,3.65,-.41),
        paired(i,3756,47,20616,3.7,-.52),
        paired(i,3772,46,20605,3.7,-.66)]
    }
    function lane(points){
      let prev
      points.forEach(([x,y,z,w],i)=>{
        const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
        const angle=points[i][4]??Math.atan2(b[2]-a[2],b[0]-a[0])
        const edge=(s,h=0)=>[x-s*Math.sin(angle),y+h,z+s*Math.cos(angle)]
        const stripe=points[i][4]===undefined?w-.43:4.15*boreScale
        const next=[edge(-w),edge(w),edge(-w,-45),edge(w,-45),
          edge(-stripe-.07,.035),edge(-stripe+.07,.035),edge(stripe+.07,.035),edge(stripe-.07,.035)]
        if(prev){
          for(const [j,k,col] of [[0,1,0x696d70],[0,2,0x79766c],[1,3,0x858277],[4,5,0xd4cfbb],[6,7,0xd4cfbb]])
            quad(prev[j],prev[k],next[k],next[j],col)
        }
        prev=next
      })
    }
    // Two branches of Fossanvegen meet the divided Nibetunnelen approach.
    lane([[3800,44,20637.3,6.15],[3793,44.4,20628,6],[3786,45,20614,5],[3782,45.3,20607,5],[3772,46,20601,4]])
    lane([[3797,44.2,20634,4],[3780,45.4,20619,4],[3772,46,20609,4],[3772,46,20601,4]])
    lane([...approach(0),[3792,46,20582,4],[3808,46,20562,4],[3821,ground(3821,20541)+.2,20541,1]])
    lane([...approach(1),[3795,46,20589,4],[3811,46,20570,4],[3822,44,20552,4],[3831,ground(3831,20534)+.3,20534,2],[3835,ground(3835,20524)+.2,20524,1]])
    // Blend the exposed backs of Nibetunnelen into a rocky cutting.
    function cutting(x,y,z,angle,width){
      function ring(depth,spread,top){
        return Array.from({length:25},(_,i)=>{
          const a=Math.PI*i/24
          const side=(width+spread)*Math.cos(a)
          const h=i===0||i===24?-14:1+top*Math.sin(a)
          const d=depth+.4*Math.sin(i*1.7)
          return [x+side*Math.cos(angle)-d*Math.sin(angle),y+h,z-side*Math.sin(angle)-d*Math.cos(angle)]
        })
      }
      const rings=[ring(2,0,7.4),ring(5,3,9.6),ring(11,9,12),ring(23,19,8),ring(33,20,-10)]
      for(let i=1;i<rings.length;i++){
        const a=rings[i-1],b=rings[i]
        for(let j=0;j<24;j++)quad(a[j],a[j+1],b[j+1],b[j],[0x78776b,0x737365,0x828074,0x7b7c6c][(i+j)%4])
      }
    }
    cutting(centre.x,49,centre.z,yaw,7.4)
    const west=portals.find(([x,z])=>Math.hypot(x-3618,z-20649)<3)
    if(west)cutting(west[0],ground(west[0],west[1]),west[1],west[2],5.4)
    junction.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    junction.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const paving=material.clone()
    paving.onBeforeCompile=shader=>{
      shader.uniforms.grain={value:grain}
      shader.vertexShader='varying vec3 roadPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nroadPoint=position;')
      shader.fragmentShader='uniform sampler2D grain; varying vec3 roadPoint;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
        #include <color_fragment>
        vec2 coord=roadPoint.xz+roadPoint.y*vec2(.57,.92);
        diffuseColor.rgb*=.96+.23*(texture2D(grain,coord/118.).r-.5)
                             +.17*(texture2D(grain,coord/760.).r-.5);`)
    }
    group.add(new T.Mesh(junction,paving))
    const mouths=new T.InstancedMesh(model(arch),material,portals.length)
    let count=0
    portals.forEach((portal,i)=>{
      const index=pair.indexOf(portal)
      if(index>=0){
        const transform=new T.Matrix4().makeRotationY(yaw)
        transform.scale(new T.Vector3(boreScale,.85,1))
        mouths.setMatrixAt(i,transform.setPosition(entrances[index]))
        return
      }
      const [x,z,angle]=portal
      const y=Math.abs(x-4172.44)<.1&&Math.abs(z-21124.49)<.1?44:ground(x,z)
      if(count<bores.length){
        bores[count++].set(x,z,Math.sin(angle),Math.cos(angle))
        const k=Math.floor(x/50)+901*Math.floor(z/50)
        for(let u=-1;u<=2;u++)for(let v=-1;v<=2;v++)mask.setX(k+u+v*901,1)
      }
      mouths.setMatrixAt(i,new T.Matrix4().makeRotationY(angle).setPosition(x,y,z))
    })
    mask.needsUpdate=true
    group.userData.count=count
    group.add(mouths)
    land.add(group)
    draw()
  }).catch(console.warn).finally(done)
  group.visible=false
  return enabled=>{
    const visible=!!group.parent&&enabled
    if(group.visible!==visible){
      for(const [i,original,graded] of cut)heights.setY(i,visible?graded:original)
      heights.needsUpdate=true
      land.userData.boreCount.value=visible?group.userData.count:0
      group.visible=visible
    }
    return visible
  }
}
