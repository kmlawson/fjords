import * as T from '../vendor/three.module.min.js'

// Kjerag nødbu. OSM footprint from buildings.json, facade and materials
// from Per Henriksen and Stavanger Turistforening at ut.no/hytte/101322.
// The entrance is assumed to face the approach from Øygardsstøl.
export function mount({site,group,ground,onQuality,textures}){
  if(site!=='kjerag')return
  const parts=[]
  let seed=821
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function box(x,y,z,w,h,d,color,roll=0){
    const obj=new T.Object3D()
    obj.position.set(x,y,z)
    obj.rotation.z=roll
    obj.scale.set(w,h,d)
    obj.updateMatrix()
    parts.push([obj.matrix,new T.Color(color)])
  }
  // Recessed core and staggered split-stone courses.
  box(0,.55,0,4.78,3.50,5.86,0x595951)
  const pitch=.4
  for(let i=-2;i<15;i++){
    const y=-.575+i*.26
    const half=Math.min(2.45,(3.28-y)/pitch)
    if(half<=0)break
    if(y>2.3)box(0,y,0,2*half,.26,5.86,0x565450)
    for(const side of [-1,1]){
      for(const end of [true,false]){
        if(!end&&y>2.3)continue
        const limit=end?half:2.9
        let a=-limit
        while(a<limit){
          const b=Math.min(limit,a+.36+random()*.65)
          const c=(a+b)/2,l=b-a-.012
          if(l>.02){
            const tint=new T.Color(0x969590).multiplyScalar(.6+random()*.7)
            const depth=.14+random()*.08
            if(end)box(c,y,side*2.94,l,.247,depth,tint,(random()-.5)*.046)
            else box(side*2.39,y,c,depth,.247,l,tint)
          }
          a=b
        }
      }
    }
  }
  const masonryCount=parts.length
  const timber=0xa27a50,trim=0x513a29
  for(const s of [-1,1]){
    const angle=-s*Math.atan(pitch)
    box(s*1.49,2.74,0,3.23,.18,6.85,0x494848,angle)
    for(const end of [-1,1]){
      box(s*1.49,2.64,end*3.43,3.23,.22,.12,timber,angle)
      box(s*.97,2.74,end*3.16,.22,.22,.5,timber)
    }
    // Slate courses lap along the roof slope.
    for(let i=0;i<10;i++){
      const x=(i+.5)*.298
      box(s*x,3.435-pitch*x,0,.33,.032,6.84,i%2?0x555454:0x605e5b,angle)
    }
  }
  box(.55,3.49,-1,.52,1.12,.52,0xa6abae)
  box(.55,4.08,-1,.65,.1,.65,0x626263)
  // Entrance, timber braces, hinges and shovel.
  box(-.94,1.05,3.06,1.04,2.16,.12,trim)
  const firstBoard=parts.length
  for(let i=0;i<6;i++)box(-1.29+i*.14,1.04,3.13,.135,1.95,.05,i%2?0x925f37:0x855533)
  const afterBoards=parts.length
  for(const y of [.54,1.55]){
    box(-.94,y,3.18,.82,.095,.06,trim)
    box(-.61,y,3.22,.19,.044,.024,0xb6b5ae)
  }
  box(-.94,1.88,3.17,.58,.11,.025,0x23392f)
  box(-1.9,1.48,3.13,.035,.94,.035,0xbaa894)
  box(-1.9,1.02,3.15,.31,.34,.05,0xaf3326)
  box(-.94,-.12,3.37,1.3,.48,.69,0x777672)
  box(.87,1.52,3.08,.86,1,.11,trim)
  for(const x of [.7,1.04])box(x,1.52,3.15,.29,.8,.03,0x232c31)
  box(2.52,1.52,.1,.11,.93,.8,trim)
  box(2.59,1.52,.1,.04,.78,.65,0x242b30)

  // Sign dimensions and spacing estimated from the approach photograph.
  // All plates share one texture and one draw call.
  const atlas=document.createElement('canvas')
  atlas.width=1024
  atlas.height=1536
  const ink=atlas.getContext('2d'),faces=[],uv=[]
  const green='#074539',red='#c4263d',white='#fffdf0',black='#191f21'
  function rect(x,y,w,h,color){
    ink.fillStyle=color
    ink.fillRect(x,y,w,h)
  }
  function text(label,x,y,size,color=white,align='center'){
    ink.fillStyle=color
    ink.font='600 '+size+'px system-ui'
    ink.textAlign=align
    ink.textBaseline='middle'
    ink.fillText(label,x,y)
  }
  function disc(x,y,r,color){
    ink.fillStyle=color
    ink.beginPath()
    ink.arc(x,y,r,0,Math.PI*2)
    ink.fill()
  }
  function plate(x,y,z,w,h,color,u,v,a,b){
    box(x,y,z,w,h,.026,color)
    const corners=[[0,0],[1,0],[1,1],[0,1]]
    for(const i of [0,1,2,0,2,3]){
      const [s,t]=corners[i]
      faces.push(x+(s-.5)*w,y+(t-.5)*h,z+.014)
      uv.push((u+2+s*(a-4))/atlas.width,1-(v+2+(1-t)*(b-4))/atlas.height)
    }
  }
  const angle=Math.PI/2+.139,px=-3.35,pz=5.1
  const baseY=ground(3091.5+px*Math.cos(angle)+pz*Math.sin(angle),
    837.3-px*Math.sin(angle)+pz*Math.cos(angle))-ground(3091.5,837.3)-.27
  box(px,baseY+.96,pz,.124,2.42,.124,0x987551)
  const routes=[
    ['Øygardstøl','2,0','Lysebotn','9,0'],
    ['Kjerag','2,5','Kjeragbolten','2,8'],
    ['Langavatn','7,9','Flørli','19,9']
  ]
  routes.forEach((row,i)=>{
    const y=i*270,right=i===0
    rect(0,y,1000,256,green)
    text(right?'❯':'❮',right?936:64,y+126,118)
    for(let j=0;j<2;j++){
      const cy=y+72+j*112
      text(row[j*2],right?189:814,cy,59,white,right?'left':'right')
      text(row[j*2+1]+' km',right?857:132,cy,56,white,right?'right':'left')
      const cx=right?62:938
      rect(cx-36,cy-46,72,92,red)
      disc(cx,cy-29,8,white)
      ink.strokeStyle=white
      ink.lineWidth=7
      ink.stroke(new Path2D(`M${cx+1} ${cy-19}l-7 26 -15 26m15 -26 15 24m-12 -46 18 13 6 36`))
    }
    const tx=right?137:863
    disc(tx,y+77,39,white)
    text('T',tx,y+76,63,red)
    for(const dy of [17,239])disc(500,y+dy,9,'#b6b8aa')
    plate(px,baseY+1.39-i*.326,pz+.078,1.16,.294,0x104439,0,y,1000,256)
  })
  rect(0,810,380,620,red)
  rect(24,839,332,345,white)
  rect(74,914,232,30,black)
  rect(99,944,182,153,black)
  rect(163,990,62,65,white)
  rect(48,1097,284,17,black)
  text('Emergency shelter',190,1225,34)
  text('Nødbu',190,1273,36)
  text('113',294,1362,42)
  for(const y of [828,1410])disc(190,y,11,'#aaa79e')
  plate(px,baseY+1.88,pz+.078,.337,.553,0xb32333,0,810,380,620)
  // Small lower plaque and the door badges.
  rect(404,812,190,400,green)
  disc(499,924,78,red)
  disc(499,924,64,green)
  disc(499,886,11,white)
  ink.strokeStyle=white
  ink.lineWidth=9
  ink.stroke(new Path2D('M499 902L495 932L479 962M495 932L516 961M499 908L520 921L525 960'))
  ink.strokeStyle=red
  ink.lineWidth=14
  ink.stroke(new Path2D('M446 870L552 978'))
  text('NØDBU',499,1070,33)
  text('113',499,1153,39)
  plate(px,baseY+.43,pz+.078,.174,.365,0x154839,404,812,190,400)
  rect(616,812,400,79,green)
  text('Kjerag nødbu',816,850,49)
  plate(-.94,1.88,3.184,.58,.11,0x23392f,616,812,400,79)
  rect(616,910,400,76,red)
  text('Emergency shelter',816,948,37)
  plate(-.94,1.715,3.17,.47,.088,0x982331,616,910,400,76)
  rect(616,1004,183,183,white)
  text('T',708,1095,148,red)
  plate(-1.05,1.345,3.201,.176,.176,0xe9e5d8,616,1004,183,183)
  rect(819,1004,183,183,'#382f25')
  disc(910,1095,77,'#ceaf80')
  disc(910,1095,70,'#392f29')
  text('DNT',910,1095,51,'#e2c796')
  plate(-.827,1.345,3.201,.176,.176,0x392f29,819,1004,183,183)
  const paint=new T.CanvasTexture(atlas)
  paint.colorSpace=T.SRGBColorSpace
  paint.anisotropy=4
  const labels=new T.BufferGeometry()
  labels.setAttribute('position',new T.Float32BufferAttribute(faces,3))
  labels.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  labels.computeVertexNormals()
  const geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial({roughness:.94})
  function batch(){
    const mesh=new T.InstancedMesh(geometry,material,parts.length)
    parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    parts.length=0
    return mesh
  }
  const hut=batch()
  hut.position.set(3091.5,ground(3091.5,837.3)+.27,837.3)
  hut.rotation.y=angle
  hut.add(new T.Mesh(labels,new T.MeshLambertMaterial({map:paint})))
  group.add(hut)

  function fittings(){
    seed=1607
    const steel=0x777c7e,oak=0xbd9464
    for(const side of [-1,1]){
      const angle=-side*Math.atan(pitch)
      // Individual slates break joints on alternate courses.
      for(let i=0;i<10;i++){
        const x=(i+.5)*.298
        for(let a=-3.42;a<3.419;){
          const b=Math.min(3.42,a+(a===-3.42&&i%2 ? .19 : .38))
          const tint=new T.Color(0x57585a).multiplyScalar(.76+random()*.48)
          box(side*x,3.462-pitch*x,(a+b)/2,.317,.026+random()*.009,b-a-.008,tint,angle)
          a=b
        }
      }
      box(side*.065,3.472,0,.16,.04,6.9,steel,angle)
      // Rafter tails under the projecting eaves and timber verge boards.
      for(let i=0;i<=10;i++)box(side*2.7,2.11,-3.14+i*.628,.64,.14,.094,timber,angle)
      for(const end of [-1,1]){
        box(side*1.49,2.79,end*3.48,3.25,.075,.09,oak,angle)
        for(let i=0;i<6;i++){
          const x=.18+i*.53
          box(side*x,3.24-pitch*x,end*3.498,.027,.027,.023,steel)
        }
      }
    }
    // Flashing at the stack and open rain hood.
    box(.55,3.25,-1,.79,.055,.74,steel,-Math.atan(pitch))
    for(const x of [.34,.76])for(const z of [-1.21,-.79])box(x,4.21,z,.04,.18,.04,steel)
    box(.55,4.31,-1,.74,.042,.74,0x464748)
    // Projecting sills, sash rails and glazing beads.
    for(const y of [1.1,1.94]){
      box(.87,y,3.174,.78,.063,.078,oak)
      box(2.61,y,.1,.08,.063,.76,oak)
    }
    for(const x of [.53,.87,1.21])box(x,1.52,3.18,.045,.8,.06,timber)
    for(const z of [-.24,.1,.44])box(2.62,1.52,z,.052,.8,.04,timber)
    box(.87,1.045,3.19,.99,.06,.27,timber)
    box(2.63,1.045,.1,.24,.06,.94,timber)
    // Diagonal door brace rises from the lower hinge to the latch.
    box(-.94,1.045,3.177,.087,1.12,.044,trim,.59)
    for(const y of [.54,1.55]){
      // Offset hinge leaves bridge the step between the jamb and the rails.
      box(-.466,y,3.194,.067,.078,.032,steel)
      box(-.497,y,3.218,.041,.125,.05,steel)
      for(const dy of [-.059,.059])box(-.497,y+dy,3.218,.048,.012,.056,0x484b49)
      for(const x of [-1.29,-1.15,-1.01,-.87,-.73]){
        box(x,y,3.212,.015,.015,.009,0x403832,.21)
        box(x,y+.003,3.217,.009,.006,.002,0xa29c8d,.21)
      }
      for(const x of [-.68,-.55])box(x,y,3.24,.018,.018,.018,trim)
    }
    box(-1.235,1.08,3.18,.062,.163,.052,steel)
    for(const y of [1.014,1.146])box(-1.235,y,3.208,.009,.009,.005,0x343634)
    box(-1.235,1.105,3.211,.048,.048,.016,0x454947)
    box(-1.235,1.105,3.228,.033,.033,.065,steel)
    box(-1.18,1.105,3.264,.145,.033,.033,steel)
    box(-1.119,1.105,3.238,.023,.033,.048,steel)
    box(-1.9,1.955,3.13,.17,.04,.047,trim)
    box(-1.9,.865,3.181,.315,.035,.018,steel)
    // Baffled gable vents and folded drip caps under the ridge.
    for(const end of [-1,1]){
      box(0,2.66,end*3.055,.52,.32,.048,0x272726)
      for(const side of [-1,1])box(side*.28,2.66,end*3.09,.05,.36,.104,trim)
      for(let i=0;i<5;i++){
        box(0,2.526+i*.065,end*3.093,.515,.041,.09,i%2?timber:0x916d48)
      }
      box(0,2.854,end*3.11,.67,.035,.19,steel)
      box(0,2.832,end*3.199,.67,.036,.016,0x53585a)
    }
    // Recessed jambs, worn threshold and a zinc cap over the lintel.
    for(const x of [-1.414,-.466]){
      box(x,1.076,3.137,.084,1.918,.086,timber)
      box(x-.025,1.076,3.183,.01,1.918,.009,oak)
    }
    box(-.94,2.08,3.14,1.1,.098,.121,timber)
    box(-.94,2.147,3.155,1.18,.036,.246,steel)
    box(-.94,2.122,3.277,1.18,.035,.017,0x53585a)
    box(-.94,.138,3.208,.882,.036,.186,0x97958c)
    for(let i=0;i<4;i++)box(-.94,.159,3.2+i*.027,.842,.008,.009,steel)
    // Split grain and pale checks following the door boards.
    for(let i=0;i<6;i++)for(let j=0;j<14;j++){
      const x=-1.29+i*.14+(random()-.5)*.12
      box(x,.3+random()*1.57,3.1555,.002+random()*.004,.035+random()*.236,.002,
        random()<.6?0x64442e:0xab784a,(random()-.5)*.024)
    }
    for(const x of [.7,1.04])box(x,1.54,3.177,.30,.035,.036,timber)
    box(2.625,1.54,.1,.036,.035,.68,timber)
    for(const x of [-2,-1.95,-1.85,-1.8])box(x,1.018,3.179,.014,.252,.011,0xd14c37)
    return batch()
  }
  // Reuse the trail's rock scan. Project in metres so short corner stones
  // have the same grain size as long blocks, with a fresh cut on each.
  function granite(){
    const stone=material.clone()
    stone.customProgramCacheKey=()=>`shelter-granite-${masonryCount}-${firstBoard}-${afterBoards}`
    stone.onBeforeCompile=shader=>{
      shader.uniforms.slab={value:textures.rock_face_03}
      const vars='varying vec3 hutLocal; varying vec2 cutUV; varying vec4 cutFace; varying float surfaceKind;\n'
      shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        hutLocal=(instanceMatrix*vec4(position,1.)).xyz;
        surfaceKind=gl_InstanceID<${masonryCount} ? 1. : 0.;
        if(gl_InstanceID>=${firstBoard} && gl_InstanceID<${afterBoards})surfaceKind=2.;
        vec3 blockSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 faceSize=abs(normal.x)>.5 ? blockSize.zy : (abs(normal.y)>.5 ? blockSize.xz : blockSize.xy);
        cutUV=uv*faceSize*.64+fract(float(gl_InstanceID)*vec2(.413,.739));
        cutFace=vec4(uv,faceSize);
      `)
      shader.fragmentShader=vars+'uniform sampler2D slab;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        // Measure edge distances after interpolation. Every corner has zero distance.
        vec2 cutEdge=min(cutFace.xy,1.-cutFace.xy)*cutFace.zw;
        if(surfaceKind>1.5){
          // Bow the fibres around a different knot on each plank.
          vec2 board=cutFace.xy*cutFace.zw;
          vec2 seed=fract((cutUV-board*.64)*vec2(13.,17.));
          vec2 delta=(board-vec2(.03+.075*seed.x,.28+1.36*seed.y))*vec2(1.,.52);
          float radius=length(delta);
          float fibre=board.x+.004*sin(9.*board.y+seed.x*23.)+delta.x*exp(-radius*38.)*1.8;
          float phase=1100.*fibre+2.*sin(fibre*219.+seed.y*15.);
          float rings=sin(phase)*(1.-smoothstep(1.,3.,fwidth(phase)));
          float streak=texture2D(slab,seed+vec2(fibre*2.4,board.y*.12)).g;
          float knot=1.-smoothstep(.006,.018,radius+.003*rings);
          float bevel=1.-smoothstep(.0005,.004,cutEdge.x);
          diffuseColor.rgb*=clamp(.89+.56*streak+.085*rings-.46*knot,.46,1.32);
          diffuseColor.rgb*=1.+bevel*(cutFace.x<.5 ? .22 : -.27);
        }else if(surfaceKind>.5){
          float grain=texture2D(slab,cutUV).g;
          float fleck=texture2D(slab,cutUV.yx*3.7).g;
          float tone=clamp(.53+1.76*grain+.86*fleck,.58,1.58);
          float lip=1.-smoothstep(.002,.028,min(cutEdge.x,cutEdge.y)+.038*(grain-.18));
          // Rain-darkened plinth and scattered yellow-green crustose lichen.
          float exposure=texture2D(slab,(hutLocal.xz+hutLocal.y*vec2(.73,-.83))*.27).g;
          float damp=1.-smoothstep(.08,.85,hutLocal.y+.65*(exposure-.2));
          float crust=smoothstep(.36,.52,exposure+.38*fleck+.16*grain);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.324,.156),.62*crust);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.57,.51),damp);
          diffuseColor.rgb*=tone*(1.+lip*(cutEdge.x<cutEdge.y ? -.16 : (cutFace.y>.5 ? .14 : -.27)));
        }
      `)
    }
    return stone
  }
  let detail
  onQuality(tier=>{
    if(tier===3&&!detail){
      detail=fittings()
      hut.add(detail)
      if(textures?.rock_face_03)hut.material=granite()
    }else if(tier!==3&&detail){
      hut.remove(detail)
      detail.dispose()
      detail=null
      if(hut.material!==material)hut.material.dispose()
      hut.material=material
    }
  })
  return {dispose(){
    if(hut.material!==material)hut.material.dispose()
    hut.material=material
    paint.dispose()
    detail?.dispose()
    hut.dispose()
  }}
}
