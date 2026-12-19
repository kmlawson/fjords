import * as T from '../vendor/three.module.min.js'

// Each recipe is one indexed mesh, shared by the counter, walker and diners.
export const recipes=['cone','coffee','waffle','dog','fries','bun']
export function meal(recipe){
  const xyz=[],colors=[],faces=[],tint=new T.Color(),pt=new T.Vector3(),mat=new T.Matrix4()
  let seed=753
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pi=Math.PI,tau=2*pi
  function vertex(x,y,z,color){
    xyz.push(x,y,z)
    tint.setHex(color)
    colors.push(tint.r,tint.g,tint.b)
    return xyz.length/3-1
  }
  function add(geo,color,x,y,z,w=1,h=1,d=1,yaw=0,roll=0){
    const first=xyz.length/3
    mat.makeRotationFromEuler(new T.Euler(0,yaw,roll,'YXZ')).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    for(let i=0;i<geo.attributes.position.count;i++){
      pt.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(mat)
      vertex(pt.x,pt.y,pt.z,color)
    }
    for(const i of geo.index.array)faces.push(first+i)
  }
  const sphere=new T.SphereGeometry(1,12,8),block=new T.BoxGeometry()
  const ball=(color,...args)=>add(sphere,color,...args)
  const box=(color,...args)=>add(block,color,...args)
  function flake(color,x,y,z,r){
    const i=vertex(x-r,y,z,color)
    vertex(x+r,y+.0005,z+r*.5,color)
    vertex(x,y+r,z-r,color)
    vertex(x,y-r*.24,z+r,color)
    faces.push(i,i+1,i+2,i+3,i+1,i)
  }
  function sheet(n,m,point){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const k=vertex(...point(i/n,j/m))
      if(i&&j)faces.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
    }
  }
  if(recipe==='waffle'){
    // Five heart sections. Raised ridges and toasted recesses are real relief.
    const edge=a=>.109+.017*Math.abs(Math.sin(5*a))-.043*Math.abs(Math.sin(2.5*a))**16
    const point=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r]
    const segments=300
    const crease=a=>.003*Math.abs(Math.sin(2.5*a))**80
    sheet(segments,56,(u,v)=>{
      const a=tau*u,r=edge(a)*v,x=r*Math.sin(a),z=r*Math.cos(a)
      const grid=Math.max(Math.abs(Math.cos((x+z)*126)),Math.abs(Math.cos((x-z)*126)))
      const ridge=Math.max(T.MathUtils.smoothstep(grid,.73,.98),T.MathUtils.smoothstep(v,.93,1))
      const seam=crease(a),grain=rand()-.5
      const y=.008+.006*ridge-seam+.0007*grain*Math.sin(pi*v)
      const toast=grain*12+7*Math.sin(93*x)*Math.cos(64*z)-seam*12500
      const crust=T.MathUtils.clamp(Math.round(192+56*ridge+toast),0,255)
      const honey=Math.round(102+87*ridge+toast)
      return [x,y,z,(crust<<16)|(honey<<8)|Math.round(31+61*ridge+toast*.5)]
    })
    // Roll the browned outer edge under the waffle and close the underside.
    sheet(segments,4,(u,v)=>{
      const a=u*tau,i=Math.round(v*4)
      const scale=[1,1.008,1,.965,0][i],y=[.014-crease(a),.009,.003,0,0][i]
      return [...point(a,edge(a)*scale,y),[0xe59a39,0xc47e2c,0xa65419,0xcb7b28,0xe6a645][i]]
    })
    ball(0xa60e29,0,.017,0,.044,.011,.042)
    for(let i=0;i<20;i++){
      const a=tau*i/20,r=.019+rand()*.017
      ball(i%3?0xad1029:0x8e0f26,Math.sin(a)*r,.019,Math.cos(a)*r,.009,.004+rand()*.006,.008+rand()**3*.025,a+.4*rand())
    }
    for(let i=0;i<54;i++){
      const a=rand()*tau,r=rand()*.041
      flake(i%3?0xde3843:0xffad89,r*Math.sin(a),.028-.007*(r/.041)**2,r*Math.cos(a),.0013)
    }
  }else if(recipe==='bun'){
    ball(0xc67826,0,.025,0,.076,.031,.076)
    sheet(56,20,(u,v)=>{
      const a=u*tau,r=.051+.024*Math.cos(tau*v),y=.038+.024*Math.sin(tau*v)
      return [r*Math.sin(a),y,r*Math.cos(a),y>.043?0xfff4dc:0xda913e]
    })
    ball(0xffcc27,0,.054,0,.033,.012,.033)
    for(let i=0;i<1400;i++){
      const a=rand()*tau,b=rand()*2.83,r=.051+.024*Math.cos(b)
      flake(i%4?0xfff8e9:0xe5d5c1,r*Math.sin(a),.039+.024*Math.sin(b),r*Math.cos(a),.001+rand()*.002)
    }
  }else if(recipe==='cone'){
    sheet(48,28,(u,v)=>{
      const a=u*tau,r=.004+.044*v
      return [r*Math.sin(a),v*.159,r*Math.cos(a),Math.max(Math.cos((u*12+v*7)*tau),Math.cos((u*12-v*7)*tau))>.6?0xf4bd67:0xb96a25]
    })
    ball(0xffdfb0,0,.189,0,.057,.057,.057)
    for(let i=0;i<12;i++)ball(0xffdbac,.046*Math.sin(i*tau/12),.17,.046*Math.cos(i*tau/12),.015,.014,.015)
    ball(0xf89b9e,0,.252,0,.048,.046,.048)
  }else if(recipe==='fries'){
    const red=0xad3022
    box(red,0,.003,0,.25,.006,.153)
    for(const s of [-1,1]){
      box(red,0,.022,.075*s,.25,.044,.005)
      box(red,.123*s,.022,0,.005,.044,.149)
    }
    box(0xffeede,0,.01,0,.24,.016,.14)
    for(let i=0;i<43;i++){
      const x=rand()*.134-.065,z=rand()*.099-.05,y=.024+i*.00114,a=rand()*.98-.49
      if(x>.025&&z>.004)continue
      const w=.076+.025*rand()
      box(i%3?0xf7ba47:0xe6992e,x,y,z,w,.011,.012,a)
      for(let j=0;j<12;j++){
        const dx=(rand()-.5)*w
        flake(j%3?0xb14c18:0x773016,x+dx*Math.cos(a),y+.0059,z-dx*Math.sin(a)+(rand()-.5)*.01,.0012)
      }
    }
    for(let i=0;i<3;i++)ball(i%2?0xb21614:0xd82316,.078,.032,.021+i*.014,.031,.017,.013,i*.31)
    box(0xf6e5bf,-.076,.105,-.026,.012,.123,.004,0,.33)
    for(let j=-1;j<=1;j++)box(0xf6e5bf,-.055+j*.006,.043,-.026,.004,.034,.004,0,.33)
  }else if(recipe==='coffee'){
    add(new T.CylinderGeometry(.047,.034,.099,28),0xe9daba,0,.05,0)
    add(new T.CylinderGeometry(.044,.044,.004,28),0x432718,0,.099,0)
    add(new T.TorusGeometry(.026,.006,8,20),0xe9daba,.045,.055,0)
  }else{
    for(const s of [-1,1])ball(0xecac57,0,.033,s*.028,.097,.033,.027)
    ball(0xb64d26,0,.049,0,.115,.022,.022)
    for(let i=0;i<39;i++)ball(0xffc239,(i-19)*.004,.072-.008*((i-19)/19)**2,.009*Math.sin(i*.55),.004,.003,.004)
  }
  sphere.dispose();block.dispose()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
