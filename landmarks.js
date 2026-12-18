import * as T from './vendor/three.module.min.js'

// One draw call. Work in the footprint's local metre frame until emitting vertices.
export function landmarks(data,catalogue,sample,width,height){
  const positions=[],colors=[],color=new T.Color()
  for(const [index,[id,[kind,wall,roof,h,rise,levels],ring]] of Object.entries(catalogue)){
    const [east,south,length,depth,angle]=data[index]
    const c=Math.cos(angle),s=Math.sin(angle)
    const X=(x,z)=>(east+c*x+s*z)/1000,Z=(x,z)=>(south-s*x+c*z)/1000
    const ground=ring.map(([x,z])=>1000*sample(X(x,z),Z(x,z)))
    const base=ground.slice().sort((a,b)=>a-b)[Math.floor(ground.length*.65)]
    const radius=Math.max(...ring.map(p=>Math.abs(p[1])))
    const top=z=>h+rise*(1-Math.abs(z)/radius)
    function face(tint,light,...points){
      color.set('#'+tint).multiplyScalar(light)
      for(let j=2;j<points.length;j++)for(const [x,y,z] of [points[0],points[j-1],points[j]]){
        positions.push(X(x,z)-width/2,(base+y)/1000,Z(x,z)-height/2)
        colors.push(color.r,color.g,color.b)
      }
    }
    function block(x,y,z,w,b,d,tint,scale=1){
      const a=w/2*scale,r=d/2*scale
      const lower=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u/2,y,z+v/2])
      const upper=[[x-a,y+b,z-r],[x+a,y+b,z-r],[x+a,y+b,z+r],[x-a,y+b,z+r]]
      lower.forEach((p,i)=>face(tint,[.55,.76,.91,.63][i],p,lower[(i+1)%4],upper[(i+1)%4],upper[i]))
      face(tint,1,...upper)
    }
    // Clip roof triangles at the ridge so concave wings retain their courtyards.
    const outline=ring.map(([x,z])=>new T.Vector2(x,z))
    const winding=Math.sign(T.ShapeUtils.area(outline))
    function crossing([x,z],[u,v]){return [x+(u-x)*z/(z-v),0]}
    const triangles=T.ShapeUtils.triangulateShape(outline,[])
    for(const tri of triangles){
      for(const side of [-1,1]){
        const half=[]
        tri.forEach((i,k)=>{
          const a=ring[i],b=ring[tri[(k+1)%3]]
          if(a[1]*side>=0)half.push(a)
          if(a[1]*b[1]<0)half.push(crossing(a,b))
        })
        face(roof,rise?(.87+.21*side):.92,...half.map(([x,z])=>[x,top(z),z]))
      }
    }
    const industrial=/steel|works|plant|hall|barn/.test(kind)
    const wide=/fjelltun|classroom|council|lookout|retail/.test(kind)
    ring.forEach((a,i)=>{
      const j=(i+1)%ring.length,b=ring[j],dx=b[0]-a[0],dz=b[1]-a[1]
      const len=Math.hypot(dx,dz)
      if(!len)return
      const nx=winding*dz/len,nz=-winding*dx/len
      const shade=.75+.18*(nz*c-nx*s)+.12*(nx*c+nz*s)
      const point=(t,y,p=0)=>[a[0]+dx*t/len+nx*p,y,a[1]+dz*t/len+nz*p]
      function panel(t,w,y,b,tint,p=.05){
        face(tint,shade,point(t,y,p),point(t+w,y,p),point(t+w,y+b,p),point(t,y+b,p))
      }
      const floor=Math.min(-.8,ground[i]-base-1,ground[j]-base-1)
      panel(0,len,floor,.28-floor,'87847b',0)
      panel(0,len,.28,h-.28,wall,0)
      if(rise&&a[1]*b[1]<0){
        const [x]=crossing(a,b)
        face(wall,shade,[a[0],top(a[1]),a[1]],[x,h+rise,0],[b[0],top(b[1]),b[1]])
      }
      if(rise)face(wall,shade,point(0,h),point(len,h),point(len,top(b[1])),point(0,top(a[1])))
      panel(0,len,h-.22,.22,rise?'403d38':'b9b8ae')
      if(len<2.4)return
      if(kind==='arena'||kind==='fjelltun'){
        for(let x=.35;x<len-.1;x+=.65)panel(x,.085,.3,h-.56,'725332',.025)
        if(kind==='arena')panel(0,len,h-3.4,3.3,'505961')
      }
      const count=Math.max(1,Math.floor(len/(industrial?5:3.2)))
      const step=len/count
      for(let row=0;row<levels;row++)for(let k=0;k<count;k++){
        const centre=(k+.5)*step
        const door=!row&&k===Math.floor(count/2)&&len>5
        const w=door?(industrial?3.5:1.5):kind==='chapel' ? .46 : step*((wide||industrial) ? .82 : .45)
        const y=door ? .28 : row*h/levels+(industrial||kind==='arena'?h*.62:.94)
        const size=door?(industrial?Math.min(h-.6,4):2.15):Math.min(h-y-.38,wide?2:1.36)
        if(size<.3||w>step)continue
        panel(centre-w/2-.07,w+.14,y-.07,size+.14,wide?'343d40':'e5ded0',.08)
        panel(centre-w/2,w,y,size,door?'453932':(k+row)%3?'344551':'50616a',.12)
        if(!door&&w>1)panel(centre-.04,.08,y,size,wide?'222f36':'c5c5bd',.16)
        if(door&&kind==='lodge'){
          panel(centre-.16,.32,3,1.45,'bb201c',.18)
          panel(centre-.64,1.28,4.2,.32,'bb201c',.19)
        }
      }
    })
    // Fit rooftop features to uninterrupted interior spans.
    function fits(x,z,w,d){
      return [-1,1].every(u=>[-1,1].every(v=>triangles.some(t=>
        T.Triangle.containsPoint(new T.Vector3(x+u*w/2,z+v*d/2,0),...t.map(i=>new T.Vector3(...ring[i],0))))))
    }
    if(kind==='shelter'){
      const z=radius+.9
      block(0,2.44,z,length,.24,2.2,roof)
      for(const x of [-1,1])block(x*(length/2-.23),-.65,z+.8,.21,3.1,.21,wall)
    }else if(id===563275216){
      // Roofed passage along the south ends of the north cabin row.
      block(11.7,2.55,-6,2.8,.35,83,'7b5142')
      for(let z=-46;z<=34;z+=4)for(const x of [10.5,12.9])
        block(x,-1,z,.17,3.55,.17,'b17a39')
    }else if(kind==='chapel'){
      block(-8,3,7.8,4,5,4,wall)
      block(-8,8,7.8,4.1,1,4.1,'ede4d2')
      block(-8,9,7.8,4.8,10,4.8,'457c70',.04)
      block(-8,19,7.8,.14,1.7,.14,'42382f')
      block(-8.5,20,7.8,1.1,.14,.14,'42382f')
    }else if(kind==='church'){
      for(const x of [-12,-9])for(const z of [15,18])block(x,-2,z,.65,18,.65,wall)
      block(-10.5,16,16.5,4,.6,4,wall)
      for(const y of [10,13])block(-10.5,y,16.5,1.7,1.7,1.7,'50493f',.48)
    }else if(kind==='steel'){
      for(let x=-length*.35;x<length*.43;x+=18)if(fits(x,0,12,4)){
        block(x,h,0,12,rise+1.1,4,'89989b')
        block(x,h+rise+1.1,0,12.5,.28,4.5,'adb1ae')
      }
    }else if(!rise){
      for(let x=-length*.33;x<length*.4;x+=13)if(fits(x,-4,5,2)){
        block(x,h,-4,5,.54,2,'45494a')
        block(x,h+.54,-4,4.8,.23,1.9,'b1b6b4')
      }
    }else if(kind!=='shelter'&&length>8&&fits(0,0,1,1)){
      block(0,h+rise-.6,0,.85,1.65,.8,'644a3f')
      block(0,h+rise+1,0,1,.15,1,'383538')
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
}
