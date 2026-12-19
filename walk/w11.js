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
    const tone=T.MathUtils.clamp(191+field[i]*39+(r()-.5)*81+(r()<.045?52:0),48,255)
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
      rgba.push(light,light*(kjerag?.88:.78),light*(kjerag?.73:.56),fade*(1-edge)*.97)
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
      function point(a,b,Y,c){
        xyz.push(a,Y,b)
        rgba.push(c,c*.95,c*.86)
      }
      point(x,z,top+(step?.009:w*.15),shade)
      for(let i=0;i<count;i++){
        const t=(i+.5)*2*Math.PI/count
        const shape=a=>step?T.MathUtils.clamp(a*1.37,-1,1):a
        const u=w*shape(Math.cos(t))*(.8+.22*r()),v=h*shape(Math.sin(t))*(.88+.15*r())
        const a=x-dz*u+dx*v,b=z+dx*u+dz*v
        const Y=top+tilt*u-r()*(step?.018:w*.37)
        point(x+(a-x)*.9,z+(b-z)*.9,Y,shade)
        point(a,b,Y-(step?.042:w*.24),shade*.75)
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
      const step=slope>.29&&slope<.92&&Math.abs(ground(p.x-dz*.45,p.z+dx*.45)-ground(p.x+dz*.45,p.z-dx*.45))<.45
      if(step)stone(p,dx,dz,(r()-.5)*.13,width(d)*(.62+.21*r()),.244,r,true)
      for(let i=0;i<6;i++){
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
