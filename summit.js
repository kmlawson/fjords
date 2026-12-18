import tractors from './fields.js'
import * as T from './vendor/three.module.min.js'

const V=T.Vector3
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const palette=new Map()
const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry()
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
function visitor(parent,jacket,pose='stand',skin=0xc9926b){
  const root=group(parent)
  const seated=pose==='sit',jump=pose==='jump'
  const hip=seated?.18:.87
  const pants=0x24303d,boot=0x382e28
  part(root,pants,0,hip,0,.19,.14,.136)
  part(root,jacket,0,hip+.275,0,.233,.37,.157)
  part(root,skin,0,hip+.695,.012,.121,.153,.124)
  part(root,0x362820,0,hip+.77,-.018,.134,.112,.13)
  part(root,jump?jacket:0x233746,0,hip+.818,-.005,.143,.089,.142)
  if(!jump)part(root,0x233746,0,hip+.79,.115,.137,.018,.094)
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
  return {root,legs,arms}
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

function bolt(parent){
  const g=group(parent,475.7,981.55,406.75)
  granite(g,-4.24,-6.65,.68,3.24,7.24,2.53,3)
  granite(g,4.17,-7.05,.02,3.1,8.41,3.34,6)
  granite(g,0,-1.43,0,1.22,1.48,.96,1)
  const walker=visitor(g,0xd63c23)
  return t=>{
    const phase=(t+5.7)%22
    walker.root.visible=phase<16
    const travel=smooth(phase,0,4)-smooth(phase,10,15)
    const stride=Math.sin(phase*8)*Math.min(1,travel*5,(1-travel)*5)
    walker.root.position.set(-3.1+3.1*travel,.58-.52*smooth(travel,.52,.84)+.05*Math.abs(stride),.25*(1-travel))
    walker.root.rotation.y=Math.PI/2+Math.PI/2*smooth(phase,4,5.5)+Math.PI/2*smooth(phase,9,10.3)
    walker.legs.forEach((leg,i)=>{
      leg.rotation.x=(i?1:-1)*stride*.45
      walker.arms[i].rotation.x=-leg.rotation.x
      walker.arms[i].rotation.z=(i?1:-1)*(.18+1.8*(smooth(phase,6,7)-smooth(phase,8,9)))
    })
  }
}

function picnic(g,sample,x,z,angle,color){
  const y=sample(x,z)
  const rug=group(g,x,y+.046,z)
  rug.rotation.order='YXZ'
  rug.rotation.y=angle
  const slope=(u,v)=>sample(x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle))
  rug.rotation.z=Math.atan((slope(1,0)-slope(-1,0))/2)
  rug.rotation.x=-Math.atan((slope(0,1)-slope(0,-1))/2)
  box(rug,color,0,0,0,2.45,.04,1.72)
  for(let i=-4;i<=4;i++)box(rug,0xeee1bc,i*.264,.023,0,.034,.008,1.7)
  for(const side of [-1,1]){
    const guest=visitor(rug,side<0?0xe2a42d:0x24777e,'sit',side<0?0x925439:0xe4af87)
    guest.root.position.set(side*.91,.06,side*.21)
    guest.root.rotation.y=-side*1.25
  }
  box(rug,0xa47546,.25,.18,-.52,.4,.3,.28)
  part(rug,0xe8e3ce,0,.05,.35,.22,.025,.22)
  part(rug,0xb9321d,0,.13,.35,.08,.08,.08)
  part(rug,0x295985,-.32,.19,-.46,.075,.17,.075)
}

function jumper(g,x,y,z,offset,color){
  const {root,arms,legs}=visitor(g,color,'jump')
  const chute=group(g)
  for(let i=-5;i<=5;i++){
    const cell=part(chute,Math.abs(i)===4?0xf6efe2:color,i*.57,5.95-i*i*.05,0,.41,.45,1.34)
    cell.rotation.z=-i*.17
    if(i%2)rod(chute,0x41464c,[Math.sign(i)*.24,1.33,0],[i*.57,5.8-i*i*.05,0],.012)
  }
  return t=>{
    const a=(t+offset)%29
    const open=smooth(a,5.9,7.3)
    const drop=4.5*Math.min(a,6.6)**2+Math.max(0,a-6.6)*8
    root.visible=a<25
    root.position.set(x-1.8*a,y-drop,z-8*a)
    root.rotation.order='YXZ'
    root.rotation.y=Math.PI+.2
    root.rotation.x=1.3*smooth(a,0,1)*(1-open)
    chute.visible=root.visible&&open>0
    chute.position.copy(root.position)
    chute.rotation.y=root.rotation.y
    chute.scale.setScalar(open)
    arms.forEach((arm,i)=>{
      arm.rotation.z=(i?1:-1)*(1.28+1.34*open)
      legs[i].rotation.z=(i?1:-1)*.25
    })
  }
}

// A narrow, two-sided ribbon sampled against the same triangles as the
// relief. Use distance along the stream for the travelling strands.
function cascade(parent,sample,points,width,time){
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)))
  const count=Math.ceil(path.getLength()*4)
  const xyz=[],uv=[],indices=[],drops=[],seeds=[]
  const line=[],dist=[0]
  let seed=721
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<=count;i++){
    const p=path.getPoint(i/count)
    p.y=sample(p.x,p.z)
    if(i)dist.push(dist[i-1]+p.distanceTo(line[i-1]))
    line.push(p)
  }
  const length=dist[count],major=length>180
  const scale=major?1:.25
  // Detect breaks of slope and spread the water into a fan below each impact.
  let last=-100,impact=0,spacing=62
  for(let i=0;i<=count;i++){
    const p=line[i],d=dist[i],dir=path.getTangent(i/count)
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
    uniforms:{time,total:{value:length},scale:{value:scale}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 stream;
      void main(){stream=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 stream; uniform float time,total,scale;
      float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){
        vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main(){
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
        gl_FragColor=vec4(mix(vec3(.45,.69,.75),vec3(1.),.38+.6*spray),min(.93,alpha*fade));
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
        gl_PointSize=clamp((.8+seed.z*6.8)*scale*projectionMatrix[1][1]*.6,1.,66.);
        opacity=sin(t*3.14159)*.31;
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

export function summits(scene,land,camera,time,refresh){
  const region=group(scene,-22.5,0,-18),height=sampler(land)
  let rocks,requested=false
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
  cascade(region,height,regional.map(([x,z])=>[32400+x,9300+z]),2.65,time)
  cascade(region,height,[[11891,12762],[11894,12769],[11892,12778],[11899,12792],[11907,12803],[11913,12811]],1.04,time)
  cascade(region,height,[[9044,14895],[9046,14898],[9049,14900],[9049.7,14899]],.38,time)
  const cache={}
  return (patch,on)=>{
    const span=2000*camera.right/camera.zoom
    for(const machine of machines)machine.visible=span<1400
    let visible=false
    if(!patch&&on&&span<2700){
      valley.set(-3.85,.19*land.scale.y,3.4).project(camera)
      visible=Math.abs(valley.x)<1+1600/span&&Math.abs(valley.y)<1+1600/span*camera.right/camera.top
      if(visible&&!requested){
        requested=true
        import('./ross.js').then(({scree})=>{rocks=scree(region,height);refresh()}).catch(console.warn)
      }
    }
    if(rocks)rocks.visible=visible
    region.visible=on&&!patch&&span<4800
    region.scale.set(.001,.001*land.scale.y,.001)
    for(const item of Object.values(cache))item.g.visible=false
    if(!on||!patch)return
    const name=patch.userData.coords[0]<59?'preik':'kjerag'
    if(!cache[name]){
      const g=group(scene,-.5,0,name==="kjerag"?-.1:-.5)
      const sample=sampler(patch)
      const update=[]
      if(name==='kjerag'){
        update.push(bolt(g))
        for(const [x,z,t,col] of [[250,403,1.2,0xff5028],[255,406,7.6,0x23bdd2],[260,410,19,0xeebd23]])
          update.push(jumper(g,x,sample(x,z),z,t,col))
        cascade(g,sample,[[-56,326],[-54,313],[-51,300],[-48,292],[-43,282],[-40,273],[-37,256],[-35,238],[-28,225],...runout],2.35,time)
      }else{
        picnic(g,sample,531,460,.34,0x9d3829)
        picnic(g,sample,541,466,-.61,0x326789)
        const hiker=visitor(g,0xbe4533)
        hiker.root.position.set(535,sample(535,456),456)
      }
      cache[name]={g,update}
    }
    const {g,update}=cache[name]
    g.visible=true
    g.scale.set(.001,.001*patch.scale.y,.001)
    for(const fn of update)fn(time.value)
  }
}
