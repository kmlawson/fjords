import * as T from '../vendor/three.module.min.js'

function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}

// Seamless crushed granite with darker pockets and fine quartz flecks.
function grit(fine=false){
  const n=fine?1024:512,r=random(791),pixels=new Uint8Array(n*n*4)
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
  {
    // Embedded quartz and slate grains with a bright fracture and dark rim.
    // Wrap the stamps at tile boundaries just like the noise field.
    const r=random(9183)
    for(let i=0;i<(fine?8800:3700);i++){
      const x=r()*n,y=r()*n,a=r()*Math.PI,c=Math.cos(a),s=Math.sin(a)
      const w=(1.4+5.6*r()**3)*n/1024,h=w*(.36+.55*r())
      const mineral=r(),tint=mineral<.28?-9:mineral<.63?13:2
      const tone=(mineral<.28?102:mineral<.63?164:208)+42*r()
      const cut=.56+.32*r(),ridge=r()*.7-.35,extent=Math.ceil(w*1.2)
      for(let j=Math.ceil(y-extent);j<=y+extent;j++)for(let k=Math.ceil(x-extent);k<=x+extent;k++){
        const u=((k-x)*c+(j-y)*s)/w,v=((j-y)*c-(k-x)*s)/h
        const radius=Math.max(Math.abs(u),Math.abs(v+.16*u),cut*Math.abs(u+v),.72*Math.abs(u-v))
        if(radius>1)continue
        const index=4*(((j+n)%n)*n+(k+n)%n)
        const facet=v+.38*u>ridge?15:-12
        const value=radius>.83?pixels[index]*.74:.24*pixels[index]+.76*tone+facet-13*radius
        pixels[index]=Math.min(255,value+tint)
        pixels[index+1]=Math.min(255,value)
        pixels[index+2]=Math.min(255,value-tint)
      }
    }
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

export function mount(ctx){
  const {textures,group,at,ground,length,state,site,onQuality}=ctx
  let ultra=false,fineMap
  const map=grit(),kjerag=site==='kjerag'
  const surface=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  const stones=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true})
  const path=new T.Mesh(new T.BufferGeometry(),surface),rocks=new T.Mesh(new T.BufferGeometry(),stones)
  for(const [material,tex] of [[surface,textures.forest_ground_04],[stones,textures.mossy_rock]]){
    if(!tex)continue
    material.onBeforeCompile=shader=>{
      shader.uniforms.trailScan={value:tex}
      shader.fragmentShader='uniform sampler2D trailScan;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 scan=texture2D(trailScan,vMapUv*.71).rgb;
        diffuseColor.rgb*=.23+min(1.6,scan.g*${material===surface?'5.8':'3.7'});
      `)
    }
  }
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
  ctx.onSteps=(d,offset=0)=>inFlight(d)&&offset<width(d)
  const blend=(d,lo,hi,r)=>T.MathUtils.smoothstep(Math.min(d-lo,hi-d),-r,r)
  function finish(d){
    const mud=kjerag?Math.max(blend(d,1010,1194,32),blend(d,1995,2090,24)):
      Math.max(blend(d,1410,1875,32),blend(d,3240,3340,20))
    const soil=kjerag?Math.max(blend(d,-50,140,30),blend(d,790,1680,90),blend(d,1780,2140,60)):
      Math.max(blend(d,-50,2510,100),blend(d,2800,3010,26)*.47)
    return {mud,wear:Math.max(mud,soil,inFlight(d)?.55:0)}
  }
  // Seed small irregular hollows along the route. Sound and geometry use
  // the same metre coordinates and exclude stone flights and timber.
  const patches=new Map()
  for(let i=0;i*3<length;i++){
    const r=random(Math.imul(i+1,735781)),d=i*3+r()*3,{wear,mud}=finish(d)
    if(r()>.09*wear+.41*mud||inFlight(d)||wear<.5)continue
    const p=at(d),a=at(d-.5),b=at(d+.5)
    if(Math.abs(b.y-a.y)>.32)continue
    patches.set(i,{x:p.x+r()*.7-.35,z:p.z+r()*.7-.35,r:.39+.48*r()})
  }
  // Fixed drainage patterns keep the same hollows wet as rain intensifies.
  const rainLevel=()=>Math.round((state.weatherMix?.mud??0)*8)/8
  let rain=rainLevel()
  function puddle(x,z,d,lateral){
    if(inFlight(d)||ctx.onBoards?.(d,0))return 0
    const k=Math.floor(d/3)
    let depth=0
    for(let i=k-1;i<=k+1;i++){
      const p=patches.get(i)
      if(!p)continue
      const edge=Math.hypot(x-p.x,z-p.z)/p.r+.12*Math.sin(x*15+z*3)+.13*Math.cos(z*12-x*6)
      depth=Math.max(depth,1-T.MathUtils.smoothstep(edge,.52,1.05))
    }
    if(rain){
      const {mud,wear}=finish(d)
      const basin=.48+.29*Math.sin(d*.146)+.21*Math.sin(d*.063+2)+.12*Math.cos(d*.38)
      const rim=.09*Math.sin(x*9+z*4)+.07*Math.cos(z*12-x*6)
      const fill=basin+.28*mud+.58*rain-.43-lateral*.48+rim
      const soaked=wear*T.MathUtils.smoothstep(fill,.18,.64)*(.42+.58*rain)
      depth=Math.max(depth,soaked)
    }
    return depth
  }
  ctx.footing=(p,d)=>{
    const offset=p.offset||0
    if(ctx.onBoards?.(d,offset))return 'wood'
    if(offset<width(d)&&puddle(p.x,p.z,d,offset/width(d))>.4)return 'mud'
  }
  // Index only the tread and bevel triangles in half-metre cells.
  const treads=new Map()
  function indexFace(vertices,i,j,k){
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2]
    const ax=vertices[j]-x,az=vertices[j+2]-z,bx=vertices[k]-x,bz=vertices[k+2]-z
    const det=ax*bz-az*bx
    if(Math.abs(det)<1e-8)return
    const face={x,y,z,ux:bz/det,uz:-bx/det,vx:-az/det,vz:ax/det,dy:vertices[j+1]-y,ey:vertices[k+1]-y}
    const right=Math.floor(2*Math.max(x,vertices[j],vertices[k]))
    const bottom=Math.floor(2*Math.max(z,vertices[j+2],vertices[k+2]))
    for(let a=Math.floor(2*Math.min(x,vertices[j],vertices[k]));a<=right;a++)
      for(let b=Math.floor(2*Math.min(z,vertices[j+2],vertices[k+2]));b<=bottom;b++){
        const key=a*65536+b
        if(!treads.has(key))treads.set(key,[])
        treads.get(key).push(face)
      }
  }
  ctx.stepHeight=(x,z)=>{
    const faces=treads.get(Math.floor(2*x)*65536+Math.floor(2*z))
    let top=-Infinity
    if(faces)for(const f of faces){
      const dx=x-f.x,dz=z-f.z
      const u=dx*f.ux+dz*f.uz,v=dx*f.vx+dz*f.vz
      if(u>=0&&v>=0&&u+v<=1)top=Math.max(top,f.y+u*f.dy+v*f.ey)
    }
    return top
  }
  function rebuild(center){
    treads.clear()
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
      const wet=puddle(x,z,v.d,f)
      const tone=light*(.8-mud*(.35+.07*Math.sin(x*3+z*5)))*(1-.67*wet)
      const sheen=.055*wet**4*(.5+.5*Math.sin(21*z-6*x))
      // Worn granite catches the light in broken patches. Keep the
      // lookout slab bare and leave gravel density independent of polish.
      const polish=kjerag?0:blend(v.d,3370,length-45,30)*(1-wear)*
        (1-T.MathUtils.smoothstep(f,.24,.86))*(.105+.05*Math.sin(x*.7+z)+.04*Math.sin(z*2-x))
      rgba.push(tone+sheen,tone*(.98-.24*wear-.17*wet)+sheen,tone*(.94-.43*wear-.21*wet)+sheen,
        fade*(1-edge)*Math.min(1,.045+.93*wear+polish+.3*wet))
    }
    // A shallow crown per soil facet leaves its shared DEM edges intact.
    function triangle(a,b,c){
      if(!ultra){idx.push(a,b,c);return}
      const mid=xyz.length/3
      for(let k=0;k<3;k++)xyz.push((xyz[a*3+k]+xyz[b*3+k]+xyz[c*3+k])/3)
      const x=xyz[mid*3],z=xyz[mid*3+2]
      const r=random(Math.imul(Math.round(x*15),735781)^Math.imul(Math.round(z*15),82491))
      const tone=.91+.18*r()
      for(let k=0;k<4;k++)rgba.push((rgba[a*4+k]+rgba[b*4+k]+rgba[c*4+k])*(k===3?1:tone)/3)
      xyz[mid*3+1]+=.007*r()*rgba[mid*4+3]
      uv.push(x*.45,z*.45)
      idx.push(a,b,mid,b,c,mid,c,a,mid)
    }
    for(const [key,v] of grid){
      const right=grid.get(key+1),down=grid.get(key+stride)
      if(!right||!down)continue
      triangle(v.index,down.index,right.index)
      const end=grid.get(key+stride+1)
      if(end)triangle(right.index,down.index,end.index)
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
      }
      // Preserve the five-triangle wedge layout consumed by visual/steps.
      function wedge(l,m){
        if(step){
          indexFace(xyz,3*base,3*l,3*m)
          indexFace(xyz,3*l,3*(l+1),3*m)
          indexFace(xyz,3*m,3*(l+1),3*(m+1))
        }
        idx.push(base,l,m)
        for(let k=0;k<2;k++)idx.push(l+k,l+k+1,m+k,m+k,l+k+1,m+k+1)
      }
      // Split the rim with chipped lips and uneven risers. A separate
      // seed keeps the following stones in place across quality changes.
      const detail=ultra&&(step||w>.025)&&random(Math.imul(Math.round(x*1000),9173)^Math.round(z*1000))
      for(let i=0;i<count;i++){
        const l=base+1+i*3,m=base+1+((i+1)%count)*3
        if(!detail){wedge(l,m);continue}
        const mid=xyz.length/3,t=.32+.36*detail()
        const scale=step?.024:w*.22
        const inset=scale*(detail()-.35),drop=scale*detail()
        for(let k=0;k<3;k++){
          const a=(l+k)*3,b=(m+k)*3
          const X=xyz[a]+t*(xyz[b]-xyz[a]),Z=xyz[a+2]+t*(xyz[b+2]-xyz[a+2])
          const Y=xyz[a+1]+t*(xyz[b+1]-xyz[a+1])
          const factor=(k?inset*.48:inset)/Math.max(.001,Math.hypot(X-x,Z-z))
          const u=X+(x-X)*factor,v=Z+(z-Z)*factor
          xyz.push(u,k===2?Math.min(Y,ground(u,v)-.04):Y-drop*(k?.5:1),v)
          const tone=.84+.25*detail()
          for(let j=0;j<3;j++)rgba.push(tone*(rgba[a+j]+t*(rgba[b+j]-rgba[a+j])))
        }
        wedge(l,mid)
        wedge(mid,m)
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
      // Short scatter fans of splinters where gravel gathers along the margins.
      if(ultra&&wear>0){
        const chip=random(Math.imul(n,173357)^38971)
        if(chip()<wear*(1-.8*mud)){
          const side=chip()<.5?-1:1,offset=side*width(d)*((step?.97:.46)+chip()*(step?.12:.53))
          const anchor=d+.43*chip()
          for(let j=0;j<4;j++){
            const w=.012+.012*chip()
            stone(at(anchor+.21*(chip()-.5)),dx,dz,offset+.16*(chip()-.5),w,w*(.38+.48*chip()),chip,false)
          }
        }
      }
      const chips=Math.round(6*wear*(1-.72*mud))
      for(let i=0;i<chips;i++){
        const f=(r()-.5)*2.45,w=.012+r()**3*(.026+.09*Math.abs(f))
        if(step&&Math.abs(f)<.85)continue
        stone(at(d+.43*r()),dx,dz,width(d)*f,w,w*(.6+.7*r()),r,false)
      }
    }
    commit(rocks)
  }
  let center,boards
  function update(){
    const next=16*Math.round(state.d/16)
    const intensity=rainLevel()
    if(next!==center||boards!==ctx.onBoards||rain!==intensity){
      rain=intensity
      boards=ctx.onBoards
      center=next
      rebuild(center)
    }
  }
  update()
  onQuality?.(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    if(ultra&&!fineMap)fineMap=grit(true)
    surface.map=stones.map=ultra?fineMap:map
    // Keep the generated pixels for reuse, but release inactive GPU mipmaps.
    if(ultra)map.dispose()
    else fineMap.dispose()
    rebuild(center)
  })
  return {update,dispose(){map.dispose();fineMap?.dispose()}}
}
