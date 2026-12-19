import * as T from '../vendor/three.module.min.js'

// Illustrative waymarks. The signs give direction only, without implying surveyed distances.
function labels(site,nb,at,length){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=1280
  const c=canvas.getContext('2d')
  c.fillStyle='#fff'
  c.fillRect(0,0,512,256)
  const names=[site==='kjerag'?'Kjerag':'Preikestolen',nb?'Stistart':'Trailhead']
  names.forEach((name,i)=>{
    const y=64+i*128
    c.fillStyle='#185440'
    c.fillRect(0,y-54,512,108)
    c.fillStyle=c.strokeStyle='#fffbe5'
    c.font='bold 62px sans-serif'
    c.fillText(name,100,y+21,394)
    c.lineWidth=10
    c.beginPath()
    c.moveTo(53,y+32)
    c.lineTo(53,y-30)
    c.moveTo(25,y-2)
    c.lineTo(53,y-30)
    c.lineTo(81,y-2)
    c.stroke()
  })
  // Trail profile and junction fingerboards, after IMG_3344 and IMG_3339.
  c.fillStyle='#f6e7ad'
  c.fillRect(0,256,512,512)
  c.fillStyle='#38302a'
  c.font='bold 60px sans-serif'
  c.fillText('Preikestolen',40,338)
  c.fillStyle='#abe2eb'
  c.fillRect(28,360,456,350)
  c.fillStyle='#a6b456'
  c.strokeStyle='#a95630'
  c.lineWidth=6
  c.beginPath()
  for(let i=0;i<=114;i++){
    const y=at(i*length/114).y
    c.lineTo(28+i*4,630-(y-270)*.67)
  }
  c.stroke()
  c.lineTo(484,696);c.lineTo(28,696);c.fill()
  c.font='bold 24px sans-serif'
  c.fillStyle='#42392c'
  c.fillText('Krogabekkmyra',112,650)
  c.fillStyle='#c53221'
  c.beginPath();c.arc(28+456*1634/length,630-(at(1634).y-270)*.67,9,0,Math.PI*2);c.fill()
  // Opposite approaches see the same destinations on opposite sides.
  const destinations=['Bratteli · Bakken','Lysebotn','Lammatoknuten','Troppevatnet']
  for(const reverse of [false,true])for(const [i,name] of destinations.entries()){
    const y=(reverse?1024:768)+i*64
    c.fillStyle=i<2?'#153e32':'#be9363'
    c.fillRect(0,y,512,64)
    c.fillStyle=i<2?'#fff8e9':'#592e22'
    c.font='bold 38px sans-serif'
    const label=i<2?'T   '+name:name
    c.fillText((i<2)!==reverse?label+'   →':'←   '+label,28,y+45,455)
  }
  // Thin streaks follow the wood fibres beneath the paint. Keep the map
  // and the white strip sampled by unprinted geometry clear.
  let seed=311
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(const [y,h] of [[12,104],[140,104],...destinations.flatMap((_,i)=>[[771+i*64,58],[1027+i*64,58]])]){
    const shade=c.createLinearGradient(0,y,0,y+h)
    shade.addColorStop(0,'rgba(255,242,208,.26)')
    shade.addColorStop(.045,'rgba(255,242,208,.04)')
    shade.addColorStop(.9,'rgba(26,18,12,.02)')
    shade.addColorStop(1,'rgba(26,18,12,.38)')
    c.fillStyle=shade
    c.fillRect(0,y,512,h)
    for(let i=0;i<h*4;i++){
      c.fillStyle=rand()<.5?'rgba(255,229,188,.065)':'rgba(34,21,10,.09)'
      c.fillRect(rand()*560-48,y+rand()*(h-1),3+rand()**3*125,1)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}

function waymarks({site,route,length,at,ground},ultra){
  const positions=[],colors=[],uv=[],feet=[]
  const tint=new T.Color()
  // Use the full route to keep even closely folded switchbacks clear.
  function clear(x,z,r){
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i]
      const dx=b.x-a.x,dz=b.z-a.z
      const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
      if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<r*r)return false
    }
    return true
  }
  const preik=site==='preikestolen'
  let nextSign=0
  const markers=preik?[1634,2422]:[]
  for(let d=7,i=0;d<length-18;d+=48+11*Math.sin(++i*7.3)){
    if(preik&&[1634,2422].some(m=>Math.abs(m-d)<25))continue
    markers.push(d)
  }
  for(const [i,d] of markers.entries()){
    const special=preik&&i<2
    const sign=special||d>=nextSign
    const a=at(d-2),b=at(d+2),p=at(d)
    const span=Math.hypot(b.x-a.x,b.z-a.z)
    if(span<3.6)continue
    const fx=(b.x-a.x)/span,fz=(b.z-a.z)/span
    let x,y,z,best=special?Infinity:sign?.68:.52
    for(const side of [1,-1]){
      const offset=side*(sign?1.96:1.55)
      const X=p.x-fz*offset,Z=p.z+fx*offset,Y=ground(X,Z)
      const slope=Math.max(...[[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([u,v])=>Math.abs(ground(X+u,Z+v)-Y)))
      const score=Math.abs(Y-p.y-.1)+slope+(side===(-1)**i?0:.08)
      if((!special&&slope>.26)||score>=best||!clear(X,Z,sign?1.8:1.42))continue
      best=score
      x=X;y=Y;z=Z
    }
    if(x===undefined)continue
    // Local positive depth faces the approaching walker.
    function quad(A,B,C,D,color,row){
      tint.set(color)
      for(const j of [0,1,2,0,2,3]){
        const [u,h,v]=[A,B,C,D][j]
        positions.push(x-fz*u-fx*v,y+h,z+fx*u-fz*v)
        colors.push(tint.r,tint.g,tint.b)
        if(row===undefined)uv.push(ultra&&!sign?(tint.r>1.5*tint.g?.8:.65):.5,.9)
        else uv.push(j===1||j===2?1:0,1-.8*(row===2?(j<2?.745:.255):row>2?.75+(row-3+(j<2?.95:.05))/16:(row+(j<2?.90:.10))/8))
      }
    }
    // Recess the corners of sawn timber and darken the buried end.
    function slab(w,v,low,high,color,offset=0){
      if(low<0)feet.push({x:x-fz*offset,z:z+fx*offset,a:.124,b:.124,angle:0})
      if(ultra){
        const bevel=.009
        const ring=(h,a,b)=>[[-a+bevel,b],[a-bevel,b],[a,b-bevel],[a,-b+bevel],
          [a-bevel,-b],[-a+bevel,-b],[-a,-b+bevel],[-a,b-bevel]].map(([u,v])=>[offset+u,h,v])
        const rings=[ring(low,w-bevel,v-bevel),ring(low+bevel,w,v)]
        if(low<0)rings.push(ring(.13,w,v))
        rings.push(ring(high-bevel,w,v),ring(high,w-bevel,v-bevel))
        for(let r=1;r<rings.length;r++){
          const a=rings[r-1],b=rings[r]
          for(let j=0;j<8;j++){
            const k=(j+1)%8
            const shade=low<0&&r<=2?.61:j%2?1.12:1
            quad(a[j],a[k],b[k],b[j],tint.set(color).multiplyScalar(shade))
          }
        }
        for(const ring of [rings[0].reverse(),rings.at(-1)]){
          for(let j=1;j<7;j+=2)quad(ring[0],ring[j],ring[j+1],ring[j+2],color)
        }
        return
      }
      const ring=h=>[[offset-w,h,v],[offset+w,h,v],[offset+w,h,-v],[offset-w,h,-v]]
      const bottom=ring(low),top=ring(high)
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        quad(bottom[j],bottom[k],top[k],top[j],color)
      }
      quad(...top,color)
      quad(...bottom.reverse(),color)
    }
    // Galvanized hex heads with a wider washer on each side of the board.
    function bolt(u,h,depth){
      for(const side of [-1,1]){
        const point=(j,r,v)=>[u+side*r*Math.cos(j*Math.PI/3),h+r*Math.sin(j*Math.PI/3),side*(depth+v)]
        for(let j=0;j<6;j++){
          quad(point(j,.014,.001),point(j+1,.014,.001),point(j+1,.009,.003),point(j,.009,.003),0x514c42)
          quad(point(j,.009,.003),point(j+1,.009,.003),point(j+1,.008,.01),point(j,.008,.01),0x827d71)
        }
        for(const j of [0,3])quad(...[0,1,2,3].map(k=>point(j+k,.008,.01)),0xbcb8aa)
      }
    }
    if(special){
      function face(w,low,high,row){
        for(const side of [1,-1]){
          const u=(w-.01)*side,v=(row===2?.076:.081)*side
          quad([-u,low,v],[u,low,v],[u,high,v],[-u,high,v],0xffffff,row>2&&side<0?row+4:row)
        }
      }
      if(d===1634){
        for(const side of [1,-1])slab(.065,.08,-.55,2.16,0x70563e,.52*side)
        slab(.59,.075,.94,2.02,0x846950)
        if(ultra){
          slab(.64,.12,2.16,2.215,0x584736)
          for(const u of [-.52,.52])for(const h of [1,1.96])bolt(u,h,.08)
        }
        face(.454,1.025,1.935,2)
      }else{
        slab(.057,.057,-.45,2.18,0x97745a)
        for(let j=0;j<4;j++){
          const top=[2,1.75,1.27,1.03][j],w=j<2?.57:.65
          slab(w,.08,top-.17,top,j<2?0x1c4539:0x956e46)
          if(ultra)for(const u of [-.036,.036])bolt(u,top-.027,.081)
          face(w,top-.16,top-.01,j+3)
        }
      }
      continue
    }
    if(sign){
      nextSign=d+940
      slab(.057,.057,-.3,1.63,0x8f785e)
      slab(.52,.07,1.37,1.58,0x354938)
      if(ultra)for(const u of [-.036,.036])bolt(u,1.397,.071)
      for(const s of [1,-1]){
        const v=s*.071
        quad([-.51*s,1.38,v],[.51*s,1.38,v],[.51*s,1.57,v],[-.51*s,1.57,v],0xffffff,s===1?0:1)
      }
      continue
    }
    // Kjeragstien management plan 2025–30, p. 32, fig. 20.
    // Taller dry-stone cairns stand out on the plateau in poor visibility.
    feet.push({x,z,a:.355,b:.355,angle:0})
    const plateau=!preik&&d>length-1350&&p.y>930
    const h=.48+.065*Math.cos(i)+(plateau?.17:0)
    // DNT summer marking convention: red T on a small cairn.
    // https://www.dnt.no/turtips/turvett/artikler/ruter
    // Prefer exposed rock around bends. Keep the same choices across detail levels.
    let state=(i+1)*2654435761>>>0
    const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
    const before=at(Math.max(0,d-8)),after=at(Math.min(length,d+8))
    const bend=Math.abs((before.x+after.x-2*p.x)*fz-(before.z+after.z-2*p.z)*fx)
    const pile=plateau||random()>(bend>2?.68:.16)
    let crown=h,depth=.14,taper=.2/(h+.4),center=0
    if(pile){
      // Split rubble. Embed the first stones and overlap neighbours on each course.
      function shard(u,y,v,w,rise,thick,angle){
        const n=5+Math.floor(random()*4),lean=(random()-.5)*rise*.7
        const shade=[0x807f77,0x777571,0x676963,0x99968e,0x878279][Math.floor(random()*5)]
        const c=Math.cos(angle),s=Math.sin(angle)
        const rings=[[],[],[]]
        for(let j=0;j<n;j++){
          const a=(j+random()*.48)*Math.PI*2/n
          const dx=Math.cos(a)*w*(.8+random()*.35),dz=Math.sin(a)*thick
          for(let l=0;l<3;l++){
            const f=l===1?1:.46+random()*.44
            rings[l].push([u+f*(c*dx-s*dz),y+rise*(l*.5-.5+random()*.24)+lean*dx/w,v+f*(s*dx+c*dz)])
          }
        }
        const peak=[u,y+rise*.69,v],foot=[u,y-rise*.54,v]
        for(let j=0;j<n;j++){
          const k=(j+1)%n
          for(let l=0;l<2;l++){
            const a=rings[l],b=rings[l+1]
            quad(a[k],a[j],b[j],b[k],tint.set(shade).multiplyScalar(.65+l*.29+random()*.2))
          }
          quad(rings[2][k],rings[2][j],peak,peak,shade)
          quad(rings[0][j],rings[0][k],foot,foot,0x504f48)
        }
      }
      let low=-.09
      const count=(plateau?5:3)+Math.floor(random()*3)
      for(let l=0;l<count;l++){
        const w=.43-.22*l/count,rise=.13+random()*.085,a=random()*6.28
        const n=l===count-1?1:Math.ceil(w*9)
        for(let j=0;j<n;j++){
          const b=a+j*6.28/n,r=n===1?0:w*(.39+.24*random())
          shard(r*Math.cos(b),low+rise*.42,r*Math.sin(b),w*(n===1?1.14:.72),rise,w*.62,b+1.35+random()*.55)
        }
        low+=rise*.78
      }
      crown=low+.3+.06*random()
    }
    {
      const height=pile?.37:crown+.22

      center=.09*(random()-.5)
      depth=pile?.085+.025*random():.16
      taper=.13+.12*random()
      // Chipped silhouette around a planar patch for each painted face.
      const outline=[[-.22,.09],[-.162,.005],[.06,-.042],[.175,.003],[.25,height*.61],[.13,height],[-.12,height+.025],[-.25,height*.72]]
      const faces=[1,-1].map(s=>outline.map(([u,d])=>{
        const drop=d+.04*(random()-.5)
        return [center+u*(pile?.95+random()*.18:1.35+.5*random()),crown-drop,s*(depth+taper*drop)]
      }))
      const rim=outline.map(([u,d])=>[center+u*(pile?1.22:2),crown-d*1.1+(random()-.5)*.08,(random()-.5)*.09])
      for(let j=0;j<8;j++){
        const k=(j+1)%8
        const [a,b]=faces
        quad(a[j],a[k],rim[k],rim[j],j%2?0x77736b:0x918d83)
        quad(b[k],b[j],rim[j],rim[k],j%2?0x908b82:0x787871)
        if(j>0&&j<7){
          quad(a[0],a[k],a[j],a[j],0x83827c)
          quad(b[0],b[j],b[k],b[k],0x83827c)
        }
      }
    }
    // Follow the face plane on each side, varying brush pressure and tilt.
    const paired=random()<.43
    for(const s of paired?[1,-1]:[1]){
      const tilt=.26*(random()-.5),scale=.84+.17*random()
      const shift=.038*(random()-.5),drop=pile?.166:.23+.095*random()
      function stroke(horizontal){
        const steps=14
        const thickness=.023+.009*random()
        const phase=random()*6.28
        let last
        for(let j=0;j<=steps;j++){
          const t=j/steps
          const along=horizontal?.25*t-.125:.12-.21*t
          const wobble=.004*Math.sin(phase+7*t)
          const edge=[-1,1].map(side=>{
            const across=wobble+side*(thickness+.01*(random()-.5))
            const run=along+(j===0||j===steps?.014*(random()-.5):0)
            const u=horizontal?run:across,v=horizontal?across-.092:run
            const down=drop+scale*(v+tilt*u)
            return [center+s*(shift+scale*(u-tilt*v)),crown-down,
              s*(depth+taper*down+(horizontal?.005:.003))]
          })
          if(last){
            const red=tint.set(0xd5231e).multiplyScalar(.84+.21*random())
            if(ultra){
              // Split each pass into bristle tracks. Leave small bare patches
              // along the edges without changing the route's random sequence.
              const point=(pair,t)=>pair[0].map((a,k)=>a+(pair[1][k]-a)*t)
              const tracks=[0,.07,.19,.44,.68,.91,1]
              const pigment=red.clone()
              for(let k=0;k<6;k++){
                const dry=Math.sin(phase+17*j+39*k)
                if((k===0||k===5)&&dry>.54)continue
                const a=tracks[k],b=tracks[k+1]
                const shade=tint.copy(pigment).multiplyScalar(.92+.09*dry+.08*Math.cos(phase+8*k))
                // The stem runs upward and the crossbar runs right. Both need
                // the same edge order here for outward-facing triangles.
                const lo=b,hi=a
                quad(point(last,lo),point(edge,lo),point(edge,hi),point(last,hi),shade)
              }
            }else if(horizontal)quad(last[1],edge[1],edge[0],last[0],red)
            else quad(last[0],last[1],edge[1],edge[0],red)
          }
          last=edge
        }
      }
      stroke(false)
      stroke(true)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.userData.waymarkFeet=feet
  geometry.computeVertexNormals()
  return geometry
}

export function mount(ctx){
  const {site,nb,group,at,length,ultraGeometry}=ctx
  const map=labels(site,nb,at,length)
  const mesh=new T.Mesh(waymarks(ctx,false),new T.MeshLambertMaterial({map,vertexColors:true}))
  // Project the same granite scan as the nearby slabs across fractured faces.
  // Printed signs occupy separate atlas rows and keep their original colours.
  if(ctx.textures.rock_face_03)mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.granite={value:ctx.textures.rock_face_03}
    shader.vertexShader='varying vec2 mineralUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mineralUV=vec2(position.x-.63*position.z,position.y+.53*position.z)*.73;`)
    shader.fragmentShader='varying vec2 mineralUV; uniform sampler2D granite;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Ultra cairns use two reserved coordinates on the white atlas strip.
      if(abs(vMapUv.y-.9)<.00001 && vMapUv.x>.6 && vMapUv.x<.81){
        vec3 stone=texture2D(granite,mineralUV).rgb;
        vec3 flecks=texture2D(granite,mineralUV*5.7).rgb;
        vec3 surface=clamp(.26+4.2*stone,.36,1.85)*clamp(.69+1.8*flecks,.78,1.35);
        if(vMapUv.x>.75){
          float wear=smoothstep(.23,.48,flecks.g+.25*stone.g);
          diffuseColor.rgb=mix(diffuseColor.rgb*(.76+.24*surface),vec3(.22,.215,.20)*surface,.68*wear);
        }else{
          float lichen=smoothstep(.24,.36,stone.g+.35*flecks.g);
          diffuseColor.rgb*=surface*mix(vec3(1.),vec3(.84,.93,.57),lichen);
        }
      }else if(abs(vMapUv.y-.9)<.00001 && vColor.r<1.5*vColor.g){
        vec3 grain=texture2D(granite,mineralUV).rgb;
        diffuseColor.rgb*=clamp(.26+4.2*grain,.36,1.85);
      }`)
  }
  group.add(mesh)
  ultraGeometry(mesh,()=>waymarks(ctx,true))
  return {dispose(){map.dispose()}}
}
