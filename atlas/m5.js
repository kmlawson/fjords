import * as T from '../vendor/three.module.min.js'

// Landa reconstructed houses. Photo references for the clay, roof profile and fence
// https://snl.no/Forsand_-_tettsted
// https://commons.wikimedia.org/wiki/File:Landa_-_Viking_house_2.JPG
// Hall dimensions from the museum. Building identities inferred from plans.
// Three adjoining civic polygons aligned at 0.398 form the larger hall.
const source='https://www.landapark.no/historie'
export const sites=[
  {x:6043.5,z:23859.2,r:12,source,build:()=>house(40,7.5,.398,true)},
  {x:5933.2,z:23807,r:3,source,build:()=>house(22,8,2.803,false)}
]

function house(length,width,angle,hall){
  const group=new T.Group(),cube=new T.BoxGeometry(),paints=new Map()
  group.rotation.y=angle
  function mesh(geometry,color){
    if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
    const m=new T.Mesh(geometry,paints.get(color))
    group.add(m)
    return m
  }
  function block(x,y,z,l,h,w,color){
    const m=mesh(cube,color)
    m.scale.set(l,h,w)
    m.position.set(x,y,z)
    return m
  }
  const wood=0x61412c,beam=0x493326,clay=hall?0x947253:0xeadbb9
  const a=length/2,b=width/2,e=hall?2.48:2.04,top=hall?6.78:6.12
  const ridge=a-(hall?1.3:3.2),over=b+.63
  block(0,(e-1.45)/2,0,length,e+1.85,width,clay)
  block(0,-.48,0,length+.16,1.43,width+.16,0x726353)

  // Triangulated turf with continuous seams, varying sod thickness and exposed edges.
  const turf=hall?[0x777841,0x86854b,0x83834a,0x858146]:[0x978451,0x928052,0x9e8b59,0x918155]
  let seed=172
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const vertices=[],colors=[]
  function tri(p,q,r,color){
    vertices.push(...p,...q,...r)
    const c=new T.Color(color).toArray()
    colors.push(...c,...c,...c)
  }
  function quad(p,q,r,s,color){
    tri(p,q,r,color)
    tri(p,r,s,color)
  }
  for(const sign of [-1,1]){
    const bays=hall?16:10
    for(let i=0;i<=bays;i++){
      const x=-a+length*i/bays
      block(x,e/2-.16,sign*b,.19,e+.77,.19,wood)
      if(hall) block(x,1.03,sign*(b+.52),.19,3.07,.19,beam).rotation.x=-sign*.37
    }
    block(0,e-.08,sign*b,length+.35,.25,.24,beam)
    for(const x of hall?[-12.5,10]:[0]){
      block(x,.82,sign*(b+.12),1.41,2.04,.22,beam)
      block(x,.78,sign*(b+.25),1.09,1.85,.08,0x251c14)
      block(x,1.83,sign*(b+.16),1.74,.16,.34,wood)
      block(x,.08,sign*(b+.52),1.64,.18,.78,0xa19680)
    }
    const faces=[
      [[-ridge,top,0],[ridge,top,0],[-a-.6,e,sign*over],[a+.6,e,sign*over],Math.ceil(length)],
      [[sign*ridge,top,0],[sign*ridge,top,0],[sign*(a+.6),e,-over],[sign*(a+.6),e,over],9]
    ]
    for(const [p,q,u,v,n] of faces){
      let prev=[]
      for(let j=0;j<=7;j++){
        const row=[],s=j/7
        for(let i=0;i<=n;i++){
          const t=i/n
          const point=p.map((x,k)=>(1-s)*(x*(1-t)+q[k]*t)+s*(u[k]*(1-t)+v[k]*t))
          if(j&&i&&i<n)point[1]+=(random()-.5)*.14
          row.push(point)
          if(i&&j){
            const c=turf[Math.floor(random()*4)]
            if(sign===(p[0]===q[0]?-1:1))tri(prev[i-1],row[i-1],point,c)
            else tri(prev[i-1],point,row[i-1],c)
            if(j>1||p[0]!==q[0]){
              if(sign===(p[0]===q[0]?-1:1))tri(prev[i-1],point,prev[i],c)
              else tri(prev[i-1],prev[i],point,c)
            }
            if(j===7){
              const [x,y,z]=row[i-1]
              quad(row[i-1],point,[point[0],e-.36,point[2]],[x,e-.36,z],0x685032)
            }
          }
        }
        prev=row
      }
      quad([u[0],e-.36,u[2]],[v[0],e-.36,v[2]],[v[0]*.92,e-.36,v[2]*.84],[u[0]*.92,e-.36,u[2]*.84],beam)
    }
  }
  const roof=new T.BufferGeometry()
  roof.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  roof.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  roof.computeVertexNormals()
  mesh(roof,0xffffff).material.vertexColors=true
  block(0,top,0,ridge*2+.15,.16,.28,0x747039)
  if(hall){
    for(const x of [-8,6]){
      block(x,top-.1,0,1.38,1,.82,beam)
      block(x,top+.44,0,1.7,.15,1.12,wood)
      for(const s of [-1,1])block(x,top+.19,s*.42,1.12,.22,.06,0x20180e)
    }
  }else{
    for(const s of [-1,1]){
      for(let i=-13;i<=13;i++)block(i,.31,s*6.4,.1,1.35+random()*.17,.11,wood)
      for(let i=-6;i<=6;i++)block(s*13,.31,i,.1,1.39,.11,wood)
      for(let i=0;i<6;i++){
        const y=.16+i*.12
        block(s*13,y,0,.08,.083,12.8,wood)
        for(const t of [-1,1])block(t*7,y,s*6.4,12,.083,.08,wood)
      }
    }
  }
  return group
}
