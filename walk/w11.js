import * as T from '../vendor/three.module.min.js'

function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}

// Seamless crushed granite with darker pockets and fine quartz flecks.
function grit(){
  const n=512,r=random(791),pixels=new Uint8Array(n*n*4)
  const field=new Float32Array(n*n)
  for(let size=4;size<=256;size*=2){
    const g=Float32Array.from({length:size*size},()=>r()-.5)
    for(let j=0;j<n;j++){
      const y=j*size/n,a=Math.floor(y),b=(a+1)%size,v=y-a
      for(let i=0;i<n;i++){
        const x=i*size/n,l=Math.floor(x),h=(l+1)%size,u=x-l
        field[j*n+i]+=(1-v)*((1-u)*g[a*size+l]+u*g[a*size+h])+v*((1-u)*g[b*size+l]+u*g[b*size+h])
      }
    }
  }
  for(let i=0;i<n*n;i++){
    const tone=T.MathUtils.clamp(188+field[i]*41+(r()-.5)*70+(r()<.047?54:r()<.036?-66:0)+23*Math.exp(-Math.abs(field[i]-.51)*29),48,255)
    pixels[4*i]=pixels[4*i+1]=pixels[4*i+2]=tone
    pixels[4*i+3]=255
  }
  const t=new T.DataTexture(pixels,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.anisotropy=4
  t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true
  return t
}

export function mount({group,at,ground,length,state,site}){
  const map=grit(),kjerag=site==='kjerag'
  const surface=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  const stones=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true})
  const path=new T.Mesh(new T.BufferGeometry(),surface),rocks=new T.Mesh(new T.BufferGeometry(),stones)
  group.add(path,rocks)
  const width=d=>(kjerag?.73:.91)+.12*Math.sin(d*.39)+.065*Math.sin(d*1.63)
  // Approximate plan metres from the trailheads, matched to the two
  // 2025 visitor strategies and the elevation profile. Grade alone cannot
  // distinguish a constructed flight from a steep stretch of bare granite.
  const flights=kjerag?
    [[30,47],[147,166],[373,396],[824,865],[895,923],[962,1000],
     [1206,1229],[1280,1310],[1422,1453],[1530,1552],[1915,1936],
     [1962,1992],[2106,2120],[2391,2407],[2540,2554]]:
    [[303,321],[437,460],[1098,1125],[1220,1253],[1280,1304],
     [1900,1984],[1992,2090],[2098,2195],[2611,2628],[2640,2656],[3180,3193]]
  const inFlight=d=>flights.some(([lo,hi])=>d>=lo&&d<=hi)
  const blend=(d,lo,hi,r)=>T.MathUtils.smoothstep(Math.min(d-lo,hi-d),-r,r)
  function finish(d){
    const mud=kjerag?Math.max(blend(d,1010,1194,32),blend(d,1995,2090,24)):
      Math.max(blend(d,1410,1875,32),blend(d,3240,3340,20))
    const soil=kjerag?Math.max(blend(d,-50,140,30),blend(d,790,1680,90),blend(d,1780,2140,60)):
      Math.max(blend(d,-50,2510,100),blend(d,2800,3010,26)*.47)
    return {mud,wear:Math.max(mud,soil,inFlight(d)?.55:0)}
  }
  function rebuild(center){
    const start=Math.max(0,center-64),end=Math.min(length,center+64)
    let xyz=[],rgba=[],uv=[],idx=[]
    function commit(mesh){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgba,mesh===path?4:3))
      if(mesh===path)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(idx)
      if(mesh===rocks){
        // Project each facet along its dominant normal so the vertical
        // risers keep the same mineral grain as the tread above.
        const facets=g.toNonIndexed()
        g.dispose()
        const {position}=facets.attributes
        const coords=new T.BufferAttribute(new Float32Array(position.count*2),2)
        facets.setAttribute('uv',coords)
        facets.computeVertexNormals()
        const normal=facets.attributes.normal
        for(let i=0;i<position.count;i++){
          const x=Math.abs(normal.getX(i)),y=Math.abs(normal.getY(i)),z=Math.abs(normal.getZ(i))
          const a=x>y&&x>z?position.getZ(i):position.getX(i)
          const b=y>=x&&y>=z?position.getZ(i):position.getY(i)
          coords.setXY(i,a*.76,b*.76)
        }
        mesh.geometry.dispose()
        mesh.geometry=facets
      }else{
        g.computeVertexNormals()
        mesh.geometry.dispose()
        mesh.geometry=g
      }
      xyz=[];rgba=[];uv=[];idx=[]
    }
    // Subdivide the DEM on its original diagonal. Each grid point is
    // shared even where trail segments overlap in a tight turn.
    const grid=new Map(),stride=65536
    for(let n=start*4;n<=end*4;n++){
      const p=at(n/4),x=p.x*5,z=p.z*5,w=width(p.d)*5
      for(let i=Math.floor(x)-7;i<=x+7;i++)for(let j=Math.floor(z)-7;j<=z+7;j++){
        const key=j*stride+i,f=((i-x)**2+(j-z)**2)/(w*w)
        if(f>2)continue
        const old=grid.get(key)
        if(!old)grid.set(key,{f,d:p.d})
        else if(f<old.f){old.f=f;old.d=p.d}
      }
    }
    for(const [key,v] of grid){
      const i=key%stride,j=(key-i)/stride,x=i/5,z=j/5
      const r=random(Math.imul(i,735781)^Math.imul(j,82491))
      const f=Math.sqrt(v.f),edge=T.MathUtils.smoothstep(f+r()*.25,.68,1.24)
      const light=(.81+.23*r()-.31*f+.06*Math.sin(v.d*1.1))
      const fade=T.MathUtils.smoothstep(64-Math.abs(v.d-center),0,16)
      v.index=xyz.length/3
      xyz.push(x,ground(x,z)+.006,z)
      uv.push(x*.45,z*.45)
      const {mud,wear}=finish(v.d)
      const tone=light*(.8-mud*(.46+.07*Math.sin(x*3+z*5)))
      rgba.push(tone,tone*(.98-.24*wear),tone*(.94-.43*wear),fade*(1-edge)*(.045+.93*wear))
    }
    for(const [key,v] of grid){
      const right=grid.get(key+1),down=grid.get(key+stride)
      if(!right||!down)continue
      idx.push(v.index,down.index,right.index)
      const end=grid.get(key+stride+1)
      if(end)idx.push(right.index,down.index,end.index)
    }
    commit(path)

    // Rounded chips and chamfered slabs. Skirts extend into the
    // actual ground at every corner, including on cross slopes.
    function stone(p,dx,dz,offset,w,h,r,step){
      const x=p.x-dz*offset,z=p.z+dx*offset,y=ground(x,z)
      const top=y+(step?.13+r()*.045:w*(.33+r()*.5))
      const shade=.44+r()*.48,base=xyz.length/3,count=step?8:5
      const tilt=(r()-.5)*.12
      const warmth=r()-.45,skew=(r()-.5)*(step?.23:.6)
      const corners=step?1.19+r()*.45:1
      function point(a,b,Y,c){
        xyz.push(a,Y,b)
        rgba.push(c*(.97+.13*warmth),c*.952,c*(.903-.19*warmth))
      }
      point(x,z,top+(step?.009:w*.15),shade)
      for(let i=0;i<count;i++){
        const t=(i+.5)*2*Math.PI/count
        const shape=a=>step?T.MathUtils.clamp(a*corners,-1,1):a
        const u=w*shape(Math.cos(t))*(.8+.22*r()),v=h*shape(Math.sin(t))*(.82+.24*r())+skew*u
        const a=x-dz*u+dx*v,b=z+dx*u+dz*v
        const Y=top+tilt*u-r()*(step?.018:w*.37)
        const lip=step?.82+.16*r():.68+.28*r()
        const stain=shade*(.69+.3*r())
        point(x+(a-x)*lip,z+(b-z)*lip,Y,stain)
        point(a,b,Y-(step?.019+.046*r():w*.24),stain*.72)
        point(a,b,Math.min(Y-(step?.2:w),ground(a,b)-.04),shade*.22)
        const l=base+1+i*3,m=base+1+((i+1)%count)*3
        idx.push(base,l,m)
        for(let k=0;k<2;k++)idx.push(l+k,l+k+1,m+k,m+k,l+k+1,m+k+1)
      }
    }
    for(let n=Math.ceil(start/.43);n*.43<end;n++){
      const d=n*.43,p=at(d),a=at(d-.65),b=at(d+.65),r=random(Math.imul(n,135731))
      const span=Math.hypot(b.x-a.x,b.z-a.z)
      if(span<.5)continue
      const dx=(b.x-a.x)/span,dz=(b.z-a.z)/span,slope=Math.abs(b.y-a.y)/span
      const step=inFlight(d)&&slope>.135&&slope<.92&&Math.abs(ground(p.x-dz*.45,p.z+dx*.45)-ground(p.x+dz*.45,p.z-dx*.45))<.45
      if(step){
        // Offset individual courses and occasionally fit two narrower
        // stones together, keeping the same centreline and flight limits.
        const tread=at(d+(r()-.5)*.095),off=(r()-.5)*.2
        const half=width(d)*(.54+.35*r()),depth=.222+.074*r()
        if(r()<.31){
          const split=half*(r()-.5)*.68
          const left=(half+split)/2,right=half-left
          stone(tread,dx,dz,off-right,left,depth,r,true)
          stone(tread,dx,dz,off+left,right,depth*.94,r,true)
        }else stone(tread,dx,dz,off,half,depth,r,true)
      }
      const {mud,wear}=finish(d)
      const chips=Math.round(6*wear*(1-.72*mud))
      for(let i=0;i<chips;i++){
        const f=(r()-.5)*2.45,w=.012+r()**3*(.026+.09*Math.abs(f))
        if(step&&Math.abs(f)<.85)continue
        stone(at(d+.43*r()),dx,dz,width(d)*f,w,w*(.6+.7*r()),r,false)
      }
    }
    commit(rocks)
  }
  let center
  function update(){
    const next=16*Math.round(state.d/16)
    if(next!==center){center=next;rebuild(center)}
  }
  update()
  return {update,dispose(){map.dispose()}}
}
