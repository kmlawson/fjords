import * as T from '../vendor/three.module.min.js'
import {troll} from './troll.js?v=93'

const V=T.Vector3,up=new V(0,1,0)
const coats=[0xb64129,0x158890,0xe9a13b,0x30486d,0x713858]
const denim=0x243340,boot=0x47392e
export function mount(ctx){
  const {group,state,site,at,ground,plantSite}=ctx
  const make=(geometry,capacity=800)=>{
    const m=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),capacity)
    m.count=0
    m.frustumCulled=false
    group.add(m)
    return m
  }
  const round=make(new T.SphereGeometry(1,10,8),3072),square=make(new T.BoxGeometry())
  // Keep the same poses and accessories at distance with fewer sphere segments.
  const distant=make(new T.SphereGeometry(1,12,9),3072)
  const flasks=make(new T.CylinderGeometry(1,1,1,14),128)
  ctx.ultraGeometry(flasks,()=>new T.CylinderGeometry(1,1,1,36))
  round.userData.walkPerson=true
  // Quilted shell in torso coordinates, with a cinched hem and sloped shoulders.
  const profile=[[0,.012],[.187,.012],[.19,.036]]
  for(let i=0;i<5;i++){
    const y=.036+i*.09,r=[.201,.195,.201,.213,.219][i]
    profile.push([r,y+.012],[r+.005,y+.05],[r,y+.08],[r-.009,y+.09])
  }
  profile.push([.203,.501],[.14,.54],[0,.553])
  const jackets=make(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28),128)
  // Separate batch so weathered rock grain only affects the folklore figures.
  // Up to 26 patrols can converge, including four tusks on each three-headed troll.
  const patrols=26,patrolCapacity=patrols*256
  const giants=make(new T.SphereGeometry(1,16,12),patrolCapacity)
  ctx.ultraGeometry(giants,()=>new T.SphereGeometry(1,28,20))
  giants.material.map=ctx.textures.mossy_rock||null
  if(giants.material.map){
    giants.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 grain=texture2D(map,vMapUv*vec2(2.,1.)).rgb;
        vec3 flecks=texture2D(map,vMapUv*vec2(7.,4.)).rgb;
        diffuseColor.rgb*=clamp(.43+grain*3.2+flecks*.85,.42,1.7);
      `)
    }
  }
  // Higher-density close mesh with irregular contours and textured relief.
  function sculptGeometry(...segments){
    const sculpt=new T.SphereGeometry(1,...segments)
    const pos=sculpt.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const k=1+.039*Math.sin(x*7+y*3)*Math.sin(z*6-y*5)+.013*Math.cos(17*y+z*8)*Math.cos(12*x-z*4)
      pos.setXYZ(i,x*k,y*k,z*k)
    }
    sculpt.computeVertexNormals()
    return sculpt
  }
  const close=make(sculptGeometry(40,28),patrolCapacity)
  ctx.ultraGeometry(close,()=>sculptGeometry(72,52))
  close.material.map=giants.material.map
  close.material.onBeforeCompile=giants.material.onBeforeCompile
  close.material.bumpMap=ctx.textures.rock_face_03||null
  close.material.bumpScale=.000028
  function lockGeometry(...segments){
    const lock=new T.ConeGeometry(1,...segments)
    const strands=lock.attributes.position
    for(let i=0;i<strands.count;i++){
      const t=strands.getY(i)+.5
      const width=1+.5*Math.sin(3.14*t)
      strands.setX(i,strands.getX(i)*width+1.25*Math.sin(t*4.8)*t)
      strands.setZ(i,strands.getZ(i)*width+.75*t*t)
    }
    lock.computeVertexNormals()
    return lock
  }
  // A closed crown with a broad root, rounded point and forward curve.
  function toothGeometry(n){
    const g=new T.SphereGeometry(1,n,n)
    const pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=(pos.getY(i)+1)/2,r=1.36-1.14*t
      pos.setXYZ(i,pos.getX(i)*r,t,pos.getZ(i)*r+2.05*t-.75*t*t)
    }
    g.computeVertexNormals()
    return g
  }
  const teeth=make(toothGeometry(12),patrols*4)
  ctx.ultraGeometry(teeth,()=>toothGeometry(24))
  const tooth=(...args)=>shape(teeth,...args)
  const hair=make(lockGeometry(1,8,7),patrolCapacity)
  ctx.ultraGeometry(hair,()=>lockGeometry(1,16,15))
  hair.material.map=giants.material.map
  hair.material.onBeforeCompile=giants.material.onBeforeCompile
  for(const mesh of [giants,close,hair]){
    const material=mesh.material,original=material.onBeforeCompile
    if(!material.map)continue
    const detail=mesh===hair?`
      vec3 fibers=texture2D(map,vMapUv*vec2(13.,.75)).rgb;
      float strandPhase=vMapUv.x*150.79645+fibers.g*3.;
      float strands=cos(strandPhase)*(1.-smoothstep(.7,3.,fwidth(strandPhase)));
      diffuseColor.rgb*=clamp(.66+grain*1.4+fibers*1.25+.09*strands,.55,1.55);
    `:`
      vec3 pores=texture2D(map,vMapUv*vec2(16.,9.)).rgb;
      float phase=vMapUv.y*94.+grain.r*8.+flecks.g*2.;
      float crease=pow(.5+.5*cos(phase),5.)*(1.-smoothstep(.6,2.,fwidth(phase)));
      float moss=smoothstep(.005,.075,grain.g-grain.r);
      diffuseColor.rgb*=clamp(.48+grain*2.8+flecks*.75+pores*.55,.5,1.65)
        *(1.-.13*crease)*mix(vec3(1.),vec3(.84,1.06,.76),moss);
    `
    const enhanced=shader=>{
      original(shader)
      shader.fragmentShader=shader.fragmentShader.replace(
        'diffuseColor.rgb*=clamp(.43+grain*3.2+flecks*.85,.42,1.7);',detail)
    }
    const cacheKey=material.customProgramCacheKey
    ctx.onQuality(tier=>{
      const hook=tier===3?enhanced:original
      if(material.onBeforeCompile===hook)return
      material.onBeforeCompile=hook
      material.customProgramCacheKey=tier===3?()=>detail:cacheKey
      material.needsUpdate=true
    })
  }
  let detailed=false
  let batch=round
  const part=new T.Object3D(),base=new T.Object3D(),world=new T.Matrix4(),tint=new T.Color()
  function start(x,y,z,yaw,size=1,near=false){
    detailed=near
    base.position.set(x,y,z)
    base.rotation.y=yaw
    base.scale.setScalar(size)
    base.updateMatrix()
  }
  function shape(mesh,color,x,y,z,w,h,d,rotation=0){
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    if(typeof rotation==='number')part.rotation.set(rotation,0,0)
    else part.quaternion.copy(rotation)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count,world.multiplyMatrices(base.matrix,part.matrix))
    mesh.setColorAt(mesh.count++,tint.setHex(color))
  }
  const ball=(...args)=>shape(detailed&&Math.max(args[4],args[5],args[6])>.11?close:batch,...args),box=(...args)=>shape(square,...args)
  function limb(color,a,b,r){
    const axis=new V(...b).sub(new V(...a))
    const mid=new V(...a).addScaledVector(axis,.5)
    ball(color,...mid.toArray(),r,axis.length()*.5+r*.48,r,new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  }
  function strand(color,a,b,r){
    const axis=new V(...b).sub(new V(...a)),mid=new V(...a).addScaledVector(axis,.5)
    shape(hair,color,...mid.toArray(),r,axis.length(),r,new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  }
  // Pick the kit once per walk. The pair trade places between visits.
  const cameraId=Math.random()<.5?1:2
  const model=Math.floor(Math.random()*3)
  const phones=[1,2,4].map(()=>({
    color:[0x455c6c,0xaac0af,0x823c37,0xbba181,0x272a33][Math.floor(Math.random()*5)],
    lenses:Math.random()<.5?2:3,wide:Math.random()<.5
  }))
  function disc(color,x,y,z,r,d){
    shape(flasks,color,x,y,z,r,d,r,Math.PI/2)
  }
  function phone({color,lenses,wide},x,y,z){
    const w=wide?.166:.082,h=wide?.082:.166
    // Radiused case, inset screen, camera island and separate glass elements.
    box(color,x,y,z,w-.018,h,.012)
    box(color,x,y,z,w,h-.018,.012)
    for(const a of [-1,1])for(const b of [-1,1])
      disc(color,x+a*(w/2-.009),y+b*(h/2-.009),z,.009,.012)
    box(0x10171b,x,y,z-.006,w-.006,h-.006,.002)
    box(0x78a8be,x,y,z-.0075,w-.012,h-.013,.001)
    box(0x26383e,x,y-h*.34,z-.0085,w-.012,h*.23,.001)
    disc(0xf1f1eb,x,y-h*.34,z-.009,.007,.001)
    const u=x-w/2+.024,v=y+h/2-.024
    box(0x394349,u,v,z+.007,.039,.039,.004)
    for(let j=0;j<lenses;j++){
      const a=u+(j===2?.009:-.009),b=v+(j===2?0:j?.009:-.009)
      disc(0x81868a,a,b,z+.01,.0088,.004)
      disc(0x091521,a,b,z+.012,.007,.002)
      ball(0x779eb7,a-.002,b+.002,z+.013,.002,.002,.0008)
    }
    disc(0xffefc5,u+.009,v+.013,z+.01,.003,.002)
  }
  function cameraBody(y){
    const silver=model===1,compact=model===2
    const metal=silver?0xc2bbaa:0x353839
    const r=compact?.032:.046,length=[.144,.075,.039][model]
    box(0x202326,0,y,.227,.166,.095,.064)
    box(metal,0,y+.044,.227,.168,.017,.066)
    box(metal,0,y-.045,.227,.166,.007,.065)
    box(0x101417,0,y,.194,.114,.073,.006)
    box(0x455863,0,y,.19,.103,.063,.003)
    ball(0x17191b,-.068,y-.003,.257,.025,.051,.028)
    if(!compact){
      box(metal,0,y+.058,.223,.067,.028,.056)
      box(0x111518,0,y+.058,.19,.043,.024,.016)
      box(0x909597,0,y+.074,.221,.031,.004,.025)
    }
    for(const side of [-1,1])shape(flasks,metal,side*.059,y+.059,.223,.016,.014,.016)
    shape(flasks,0xbec4c5,-.062,y+.055,.261,.009,.007,.009)
    disc(0x989797,0,y,.264,r+.005,.012)
    disc(0x212529,0,y,.27+length/2,r,length)
    for(let i=0;i<8;i++)disc(0x101316,0,y,.27+length*(.22+i*.071),r+.0015,length*.038)
    const end=.27+length
    disc(silver?metal:0x893925,0,y,end-.008,r+.001,.003)
    disc(0x101214,0,y,end,r+.002,.009)
    disc(0x354d59,0,y,end+.005,r*.81,.003)
    disc(0x101f2d,0,y,end+.007,r*.69,.002)
    disc(0x080e15,0,y,end+.008,r*.39,.002)
    ball(0x87baba,-r*.32,y+r*.34,end+.01,r*.19,r*.095,.001)
    ball(0x515387,r*.32,y-r*.31,end+.01,r*.13,r*.065,.001)
  }
  let viewer
  function person(x,z,yaw,id,pose,size=1,food="cheese",posture=0,seat){
    batch=state.quality===3&&Math.hypot(x-viewer.x,z-viewer.z)>32?distant:round
    start(x,seat??ground(x,z),z,yaw,size)
    const lunch=pose==='lunch'
    const bite=lunch?T.MathUtils.smoothstep(Math.sin(state.time*(.68+id*.071)+id*2.4+posture),-.1,.94):0
    const drink=food==='water'||food==='coffee',single=drink||food==='apple'||food==='cone'
    const sit=lunch||pose==='shoe',shoe=pose==='shoe',selfie=pose==='selfie'
    const camera=pose==='photo'&&id===cameraId
    const device=phones[id===4?2:id-1]
    const grip=device?.wide?.096:.055
    const skin=[0xcb8c63,0x905c44,0xe9b698][id%3],coat=coats[id%5]
    const t=state.time+id,hip=sit?.21:.86,lean=shoe?.82+.09*Math.sin(t):lunch?[.09,-.09,.17,.02][posture]+.04*bite:.05
    const ultra=state.quality===3,cos=Math.cos(lean),sin=Math.sin(lean)
    const h=hip+cos*.69,f=sin*.69
    const cameraY=h-(model===2?.008:.052)
    const tilt=drink?-bite*(food==='water'?1.69:1.02):0
    const lip=food==='cone'?.16:food==='water'?.14:food==='coffee'?.053:0
    const snackX=single?.13*(1-bite):0
    // Aim at the tilted lower lip. A cup meets it at the near rim,
    // while the bottle meets it at the center of the narrow opening.
    const rim=ultra&&food==='coffee'?.05:0
    const mouthY=ultra?hip+.62*cos-.116*sin:h-.066
    const mouthZ=ultra?.62*sin+.116*cos+(drink?0:single?.046:.069):f+(drink?.134:.18)
    const snackY=.57+(ultra?mouthY-.57-rim*Math.sin(tilt):h-.636)*bite-lip*Math.cos(tilt)*bite
    const snackZ=.34+(mouthZ-.34+rim*Math.cos(tilt))*bite-lip*Math.sin(tilt)
    const trim=[0xe4c780,0x233954,0x644133,0xe48247,0x86b4ab][id%5]
    // Torso-local coordinates keep the pack and collar attached as the hiker bends.
    function layer(color,x,y,z,w,height,depth){
      ball(color,x,hip+y*cos-z*sin,y*sin+z*cos,w,height,depth,lean)
    }
    if(lunch){
      ball(0x534f45,0,.032,0,.245,.082,.204)
      layer(trim,0,.526,0,.162,.065,.14)
    }
    ball(denim,0,hip,0,.19,.146,.15)
    if(ultra&&batch===round)shape(jackets,coat,0,hip,0,1,1,.77,lean)
    else ball(coat,0,hip+(h-hip)*.43,f*.43,.229,.355,.167,lean)
    ball(skin,0,h,f,.118,.15,.124,lean)
    if(ultra){
      const point=(x,y,z)=>[x,hip+y*cos-z*sin,y*sin+z*cos]
      if(batch===round){
        const seam=[point(0,.025,.148),point(0,.177,.155),point(0,.435,.174),point(0,.51,.156)]
        for(let i=1;i<seam.length;i++)limb(denim,seam[i-1],seam[i],.007)
        layer(0xc6bc9d,0,.47,.175,.01,.023,.007)
        layer(trim,0,.026,0,.196,.024,.151)
        for(const s of [-1,1])limb(denim,point(s*.135,.102,.12),point(s*.085,.224,.144),.008)
      }
      if(lunch&&id===2){
        for(const s of [-1,1])for(let j=0;j<7;j++)layer(j%2?0xd6cfc2:0xbeb8ad,s*(.009+.011*j),.581+j*.006,.124-j*.004,.017,.056,.024)
      }
      layer(trim,0,.537,0,.165,.079,.146)
      layer(skin,0,.663,.12,.021,.03,.026)
      // Keep facial contours and locks in the same tilted frame as the skull.
      const silver=id===2&&!state.raining,longHair=id===0||id===3
      const root=silver?0xaaa49d:0x39271f,highlight=silver?0xe3dfd5:0x674634
      layer(skin,0,.686,.119,.014,.035,.014)
      layer(0x833f39,0,.625,.111,.025,.005,.008)
      layer(0xb66759,0,.618,.109,.021,.005,.007)
      const shades=state.clearSky&&id===3
      if(shades)layer(0x202020,0,.696,.124,.019,.005,.007)
      for(const side of [-1,1]){
        const x=side*.047
        layer(skin,side*.115,.687,0,.022,.039,.025)
        layer(0x984f40,side*.128,.686,.014,.009,.022,.01)
        layer(skin,side*.058,.661,.094,.033,.027,.018)
        layer(0x713d31,side*.011,.648,.139,.005,.003,.004)
        limb(0x833f39,point(side*.019,.625,.112),point(side*.034,.631,.108),.004)
        if(shades){
          layer(0x212323,x,.696,.116,.049,.029,.012)
          limb(0x242829,point(side*.085,.7,.119),point(side*.117,.71,0),.007)
          layer(0x95acaf,x,.705,.128,.019,.004,.002)
        }else{
          layer(0xf6e8d5,x,.696,.111,.023,.012,.011)
          layer(id%2?0x355456:0x583626,x,.696,.12,.011,.011,.005)
          layer(0x17181b,x,.696,.124,.006,.007,.003)
          layer(0xfff9e7,x+.003,.7,.127,.0025,.0025,.002)
          limb(root,point(side*.024,.724,.119),point(side*.055,.73,.106),.006)
          limb(root,point(side*.055,.73,.106),point(side*.078,.722,.088),.005)
        }
        if(state.raining)continue
        limb(root,point(side*.097,.767,.048),point(side*.111,.692,.036),.017)
        for(let j=0;j<4;j++){
          const tone=j%2?highlight:root
          if(longHair){
            limb(tone,point(side*(.11-.02*j),.76,-.076-.016*j),
              point(side*(.088-.023*j),.494+.012*j,-.117-.016*j),.023)
          }
          if(silver){
            limb(tone,point(side*(.024+.019*j),.613,.129-.009*j),
              point(side*(.012+.016*j),.51+.012*j,.094),.016)
          }
          if(longHair||silver){
            limb(tone,point(side*(.014+.022*j),.842-.009*j,.051),
              point(side*(.039+.021*j),.769-.009*j,.099-.013*j),.016)
          }
        }
      }
      if(!sit||id===2){
        layer(trim,0,.305,-.188,.198,.261,.122)
        layer(denim,0,.25,-.269,.157,.144,.061)
        layer(trim,0,.452,-.225,.193,.084,.108)
      }
      if(!state.raining){
        if(id===1||id===4)layer(id===1?0x213f50:coat,0,.791,.124,.129,.017,.09)
        if(id===3)layer(trim,0,.779,0,.137,.023,.14)
        if(id===2)layer(0xd2cdc5,0,.61,.066,.098,.104,.069)
      }
    }
    if(state.raining){
      ball(coat,0,h-.025,f-.066,.166,.224,.149,lean)
      ball(coat,0,h+.125,f+.045,.151,.062,.145,lean)
      ball(coat,0,h-.143,f-.03,.17,.089,.151,lean)
    }else if(ultra){
      layer(id===2?0xd2cdc5:0x48352a,0,.764,-.031,.13,.119,.125)
      if(id===3||id===0)layer(0x48352a,0,.603,-.108,.114,.21,.079)
      else if(id!==2)layer(id%2?0x213f50:coat,0,.812,0,.135,.088,.133)
    }else{
      ball(id===2?0xd2cdc5:0x48352a,0,h+.074,f-.031,.13,.119,.125,lean)
      if(id===3||id===0)ball(0x48352a,0,h-.087,f-.108,.114,.21,.079,.2)
      else if(id!==2)ball(id%2?0x213f50:coat,0,h+.122,f,.135,.088,.133,lean)
    }
    for(const s of [-1,1]){
      const shades=state.clearSky&&id===3
      if(ultra){
        if(!sit||id===2)layer(trim,s*.138,.36,.11,.03,.179,.035)
      }else ball(0x212323,s*.047,h+.006,f+.116,shades?.049:.014,shades?.029:.012,.012)
      const knee=[s*.126,sit?.39:.48,sit?.33:.04],foot=[s*.145,.098,sit?.61:0]
      if(lunch){
        if(posture===1||posture===2&&s<0){
          foot[2]=.77
          knee[2]=.39
          knee[1]=.215
        }else if(posture===3||posture===2){
          foot[2]=.41
          foot[0]=s*.19
          knee[1]=.495
          knee[2]=.235
          knee[0]=s*.17
        }
        const [u,,v]=foot
        const dy=(ground(x+size*(u*Math.cos(yaw)+v*Math.sin(yaw)),z+size*(v*Math.cos(yaw)-u*Math.sin(yaw)))-base.position.y)/size
        if(seat!==undefined){
          foot[1]=.098-.38/size
          foot[2]=.43
          knee[1]=.18
          knee[2]=.39
        }else foot[1]+=T.MathUtils.clamp(dy,-.23,.23)
        if(seat===undefined)knee[1]+=(foot[1]-.098)*.54
        ball(denim,...knee,.097,.096,.098)
        if(ultra){
          ball(0x344754,foot[0],foot[1]+.075,foot[2]-.027,.084,.063,.086)
          ball(0x241f1d,foot[0],foot[1]-.02,foot[2]+.137,.081,.049,.068)
        }
      }
      const sole=foot[1]-.098
      limb(denim,[s*.1,hip,0],knee,.099)
      limb(denim,knee,foot,.077)
      if(!shoe||s<0)ball(boot,foot[0],sole+.082,foot[2]+.043,.091,.078,.151)
      else ball(0xccc8aa,foot[0],.069,foot[2]+.035,.075,.059,.13)
      if(ultra&&(!shoe||s<0)){
        ball(0x252524,foot[0],sole+.035,foot[2]+.044,.093,.032,.154)
        for(let j=0;j<3;j++)ball(0xd2b789,foot[0],sole+.152-j*.009,foot[2]+.093+j*.023,.051,.009,.008)
      }
      const arm=[s*.183,hip+.43*Math.cos(lean),f*.59]
      let hand=[s*.25,hip-.085,.08],elbow=[s*.26,hip+.18,.022]
      if(shoe){hand=[.12+s*.105,.32+.04*Math.sin(t*5),.66];elbow=[s*.28,.33,.48]}
      if(lunch){
        if(single&&s<0){
          hand=[knee[0]-.015,knee[1]+.078,knee[2]]
          elbow=[-.266,.37,.1]
        }else{
          const gripOffset=ultra&&single?(food==='water'?.065:.073):single?.044:.085
          hand=food==='cone'?[snackX+.029,snackY-.047,snackZ]:[snackX+s*gripOffset,snackY-.01,snackZ]
          elbow=[s*.231,.407+.148*bite,.139+.08*bite+f*.4]
        }
      }
      if(pose==='photo'){
        hand=camera?(s<0?[-.098,cameraY-.007,.237]:[.036,cameraY-.071,[.328,.302,.279][model]]):
          [s*grip,h-.066,.46]
        elbow=[s*.237,h-.31,camera?.173:.246]
      }
      if(selfie&&s>0){hand=[.083+grip,h+.18+.04*Math.sin(t),.64];elbow=[.215,h-.025,.32]}
      limb(coat,arm,elbow,.081)
      limb(coat,elbow,hand,.062)
      if(ultra){
        ball(coat,...elbow,.073,.074,.074)
        const wrist=hand.map((v,i)=>v+(elbow[i]-v)*.23)
        limb(trim,wrist,hand,.058)
      }
      if(lunch){
        ball(skin,...hand,.043,.044,.043)
        if(ultra){
          for(let j=0;j<4;j++)ball(skin,hand[0]-s*.004*j,hand[1]+.022-j*.015,hand[2]+.038,.028,.009,.014)
          ball(skin,hand[0]-s*.019,hand[1]+.042,hand[2]-.014,.016,.014,.034)
        }
      }else if(pose==='photo'||(selfie&&s>0)){
        ball(skin,...hand,.034,.043,.031)
        for(let j=0;j<4;j++){
          const under=camera&&s>0
          ball(skin,hand[0]-s*.018,hand[1]+.024-j*.013,hand[2]+.023,under?.023:.018,.008,.011)
        }
      }else ball(skin,...hand,.052,.068,.052)
    }
    if(selfie)phone(device,.083,h+.214+.04*Math.sin(t),.64)
    if(camera)cameraBody(cameraY)
    else if(pose==='photo')phone(device,0,h-.036,.46)
    if(lunch){
      if(drink){
        const tube=(color,along,r,length)=>{
          shape(flasks,color,snackX,snackY+along*Math.cos(tilt),snackZ+along*Math.sin(tilt),r,length,r,tilt)
        }
        if(food==='water'){
          tube(0x367890,0,.042,.172)
          tube(0x85b9c2,-.055,.043,.041)
          ball(0x367890,snackX,snackY+.085*Math.cos(tilt),snackZ+.085*Math.sin(tilt),.042,.029,.042,tilt)
          tube(0xb7c5cd,.118,.021,.043)
          tube(0x243748,.14,.021,.005)
          if(ultra){
            tube(0x22465c,-.084,.044,.009)
            for(const y of [.048,.061,.074])tube(0x5394aa,y,.0435,.004)
            tube(0x24465b,.111,.024,.006)
            tube(0xe1e6e5,.132,.022,.003)
          }
        }else{
          tube(0x7b2f23,0,.051,.091)
          tube(0xd3d5d4,.046,.053,.012)
          tube(0x422619,.053,.046,.004)
          if(ultra){
            tube(0x48241d,-.043,.052,.008)
            tube(0xe3bb88,.031,.0515,.004)
            tube(0xb27c4a,.055,.045,.001)
            tube(0x422619,.056,.042,.001)
          }
          const groundY=(ground(x-.33*size*Math.cos(yaw),z+.33*size*Math.sin(yaw))-base.position.y)/size
          shape(flasks,0x50645a,-.33,groundY+.148,0,.054,.296,.054)
          shape(flasks,0xb9bcb8,-.33,groundY+.292,0,.055,.026,.055)
          if(ultra){
            for(const y of [.012,.263])shape(flasks,0x293932,-.33,groundY+y,0,.056,.021,.056)
            shape(flasks,0xdce0df,-.33,groundY+.032,0,.055,.006,.055)
            shape(flasks,0x434945,-.33,groundY+.326,0,.041,.006,.041)
          }
          shape(flasks,0x242827,-.33,groundY+.319,0,.039,.03,.039)
        }
      }else if(seat!==undefined){
        ctx.dinerItem(food,base.matrix,snackX,snackY-(food==='cone'?.13:.023),snackZ)
      }else if(food==='apple'){
        if(ultra){
          // Five rounded shoulders leave a hollow around the stalk.
          ball(0xaf2822,snackX,snackY-.007,snackZ,.047,.038,.047)
          for(let j=0;j<5;j++){
            const a=j*Math.PI*2/5
            ball([0xcd3924,0xdb4724,0xc12c21,0xb3281a,0xc9311e][j],
              snackX+.019*Math.sin(a),snackY+.009,snackZ+.019*Math.cos(a),.032,.036,.032)
          }
          ball(0x772519,snackX,snackY+.037,snackZ,.009,.003,.009)
          ball(0xaac858,snackX+.013,snackY+.058,snackZ,.015,.0015,.0015)
        }else ball(0xc13927,snackX,snackY,snackZ,.049,.047,.049)
        ball(0x57351b,snackX,snackY+.048,snackZ,.004,.014,.004,-.3)
        ball(0x648439,snackX+.012,snackY+.055,snackZ,.017,.004,.009)
      }else{
        for(const s of [-1,1]){
          ball(0xac6531,0,snackY+s*.021,snackZ,.105,.018,.077)
          ball(0xe4b877,0,snackY+s*.025,snackZ,.099,.017,.071)
        }
        // Slightly overhanging cheese, cucumber and folded foil.
        box(food==='brunost'?0xb36a35:0xffce54,0,snackY+.002,snackZ,.162,.012,.134)
        ball(0x759943,0,snackY-.007,snackZ+.011,.092,.008,.072)
        ball(0xa4a7a3,0,snackY-.039,snackZ+.018,.102,.012,.073)
        if(ultra){
          for(let j=-2;j<=2;j++){
            const x=j*.031,z=snackZ+.059-.005*j*j
            ball(0x41672a,x,snackY-.006,z,.024,.005,.026)
            ball(0xc1d87c,x,snackY-.004,z,.021,.004,.023)
          }
        }
        for(let j=-4;j<=4;j++){
          const a=j*.32
          box([0xd8dad7,0x91989e,0xe0ded5][(j+4)%3],.095*Math.sin(a),snackY-.027+.007*Math.sin(j*6.9),
            snackZ+.079*Math.cos(a),.033,.031,.012,a*.6)
          if(ultra){
            const fold=new T.Quaternion().setFromEuler(new T.Euler(.4*Math.sin(j*4),a,.48*Math.cos(j*5)))
            box(j%2?0xf4f5ed:0x747f86,.099*Math.sin(a),snackY-.025+.007*Math.sin(j*6.9),
              snackZ+.086*Math.cos(a),.026,.024,.004,fold)
          }
          if(ultra){
            // Scatter flax and oat flakes on the curved surface of the bread.
            for(const s of [-1,1]){
              const x=j*.018+.005*s,z=s*(.024+.015*Math.sin(j*4+s))
              const y=.025+.017*Math.sqrt(1-(x/.099)**2-(z/.071)**2)
              const turn=new T.Quaternion().setFromAxisAngle(up,j*2.4+s)
              ball(s===1?0x885629:0xffdfa0,x,snackY+y,snackZ+z,.0026,.0018,.005,turn)
            }
          }
        }
      }
    }
    if(shoe){
      const angle=1.1+.7*Math.sin(t*5)
      ball(boot,.12,.32+.04*Math.sin(t*5),.66,.102,.1,.17,angle)
      for(let i=0;i<3;i++)ball(0x767271,.14+i*.025,.27-.23*((t*2+i*.31)%1),.74,.015,.017,.012)
    }
  }

  // Find a locally level verge so seated visitors avoid the walking line.
  function verge(d,side){
    let best
    for(let i=d-13;i<=d+13;i+=2){
      const a=at(i-1),b=at(i+1),p=at(i),yaw=Math.atan2(b.x-a.x,b.z-a.z)
      for(const w of [1.85,2.45,3.2]){
        const x=p.x+side*w*Math.cos(yaw),z=p.z-side*w*Math.sin(yaw)
        if(plantSite.water(x,z)>.02||plantSite.close(x,z,1.35))continue
        const y=ground(x,z)
        const cost=Math.max(...[[-1,0],[1,0],[0,-1],[0,1]].map(([u,v])=>Math.abs(ground(x+u,z+v)-y)))+.02*w
        if(!best||best.cost>cost)best={x,z,yaw:yaw-side*Math.PI/2,cost}
      }
    }
    return best
  }
  const west=site==='preikestolen'
  const scenes=(west?[485,944,1770,2440,3210,3720]:[520,1120,1680,2020,3090,3900])
    .map((d,i)=>({...verge(d+Math.round(Math.random()*12)-6,i%2?1:-1),i})).filter(o=>o.cost<.65)
  // Plan each stop once per walk so companions keep their seats and food.
  function shuffle(items){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      const value=items[i]
      items[i]=items[j]
      items[j]=value
    }
    return items
  }
  const picnicSites=[]
  for(const stop of scenes.filter(o=>o.i%4===1)){
    const count=2+Math.floor(Math.random()*3)
    const poses=shuffle([0,1,2,3]),people=shuffle([0,1,2,3,4])
    const menu=shuffle([Math.random()<.72?'cheese':'brunost',Math.random()<.5?'coffee':'water','apple','cheese'].slice(0,count))
    stop.party=menu.map((food,j)=>{
      const offset=(j-(count-1)/2)*.76,forward=.14*offset*offset
      const x=stop.x+offset*Math.cos(stop.yaw)+forward*Math.sin(stop.yaw)
      const z=stop.z-offset*Math.sin(stop.yaw)+forward*Math.cos(stop.yaw)
      picnicSites.push({x,z})
      return [x,z,stop.yaw-.43*offset,people[j],'lunch',people[j]===4?.78:.92+Math.random()*.11,food,poses[j]]
    })
  }
  plantSite.picnics=picnicSites
  const style=Math.floor(Math.random()*3)
  const camp=west?[[2298,714,0xd97323],[2307,690,0x28796c],[2304,745,0x37618f]]:[]
  for(const [i,[x,z,color]] of camp.entries()){
    const tent=new T.Group()
    tent.position.set(x,ground(x,z)-.08,z)
    tent.rotation.y=Math.atan2(-1,i===2?-.6:.75)+(Math.random()-.5)*.46
    group.add(tent)
    // Sew longitudinal panels over hoops. Each type has its own ridge line.
    const type=(i+style)%3
    const panels=[],rings=[]
    const fabric=new T.MeshLambertMaterial({color,side:T.DoubleSide,flatShading:true})
    const seams=new T.MeshLambertMaterial({color:0x242e31})
    for(let j=0;j<=6;j++){
      const t=j/6,ring=[]
      for(let k=0;k<=12;k++){
        const u=k/12,angle=Math.PI*u
        const arch=type===1?1-Math.abs(u*2-1):Math.sin(angle)
        const peak=type===0?1.42-.76*(2*t-1)**2:type===1?1.48:1.16+.22*t
        ring.push(new V(type===1?2*u-1:-Math.cos(angle),arch*peak,2.48*t-1.24))
      }
      rings.push(ring)
      if(j%3===0){
        tent.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ring),24,.016,5),seams))
      }
      if(j)for(let k=0;k<12;k++){
        const prev=rings[j-1]
        panels.push(prev[k],ring[k],ring[k+1],prev[k],ring[k+1],prev[k+1])
      }
    }
    for(const r of [rings[0],rings[6]]){
      const front=r===rings[6]
      const face=[]
      for(let k=0;k<12;k++)face.push(r[k],r[k+1],new V(0,0,r[0].z))
      tent.add(new T.Mesh(new T.BufferGeometry().setFromPoints(face),front?seams:fabric))
    }
    const fly=new T.Mesh(new T.BufferGeometry().setFromPoints(panels),fabric)
    tent.add(fly)
    // Tension falls off between pole sleeves. Keep the end profiles aligned
    // with the caps, and draw the fabric inward between stitched sections.
    function canopy(u,t){
      const angle=Math.PI*u,arch=type===1?1-Math.abs(u*2-1):Math.sin(angle)
      const height=type===0?1.42-.76*(2*t-1)**2:type===1?1.48:1.16+.22*t
      const slack=Math.sin(2*Math.PI*t)**2
      const fold=.009*Math.sin(88*u+5*t)*Math.cos(24*u-12*t)
      const scale=1-slack*(.046+.014*Math.sin(6*angle)**2+fold)
      return new V((type===1?2*u-1:-Math.cos(angle))*scale,arch*height*scale,2.48*t-1.24)
    }
    ctx.ultraGeometry(fly,()=>{
      const cloth=new T.PlaneGeometry(1,1,60,36)
      const pos=cloth.attributes.position,tones=[]
      for(let j=0;j<=36;j++)for(let k=0;k<=60;k++){
        const p=canopy(k/60,j/36)
        pos.setXYZ(j*61+k,p.x,p.y,p.z)
        // Darken the coated hem and the folds beside each sewn panel.
        const seam=Math.exp(-(Math.min(k%10,10-k%10)**2)/2)
        const shade=(1-.16*seam)*(.58+.42*Math.min(1,p.y/.32))
          *(1-.045*(Math.floor(k/10)%2)+.018*Math.sin(2*k+.38*j))
        tones.push(shade,shade,shade)
      }
      cloth.setAttribute('color',new T.Float32BufferAttribute(tones,3))
      cloth.computeVertexNormals()
      return cloth
    })
    // Batch the binding, entrance, lines and pegs into one draw per tent.
    function rigging(){
      const points=[],colors=[]
      const trim=0x303c40,cord=0xffbb43
      function triangle(a,b,c,tint){
        points.push(a,b,c)
        const rgb=new T.Color(tint)
        for(let n=0;n<3;n++)colors.push(rgb.r,rgb.g,rgb.b)
      }
      function tube(path,r,tint){
        const g=new T.TubeGeometry(new T.CatmullRomCurve3(path),path.length-1,r,6)
        const v=g.attributes.position,idx=g.index.array
        const vertices=Array.from({length:v.count},(_,k)=>new V().fromBufferAttribute(v,k))
        for(let k=0;k<idx.length;k+=3)triangle(vertices[idx[k]],vertices[idx[k+1]],vertices[idx[k+2]],tint)
        g.dispose()
      }
      // Close the front around the door and add a reinforced bathtub floor lip.
      for(let k=0;k<48;k++){
        triangle(new V(0,0,1.242),canopy(k/48,1).setZ(1.242),canopy((k+1)/48,1).setZ(1.242),trim)
      }
      for(const side of [-1,1]){
        for(let j=0;j<36;j++){
          const hem=t=>canopy(side<0?0:1,t).add(new V(.004*side,0,0))
          const a=hem(j/36),b=hem((j+1)/36)
          const c=a.clone().add(new V(0,-.22,0)),d=b.clone().add(new V(0,-.22,0))
          triangle(a,b,c,trim)
          triangle(c,b,d,trim)
        }
      }
      for(const u of [0,1/6,1/3,.5,2/3,5/6,1]){
        tube(Array.from({length:37},(_,j)=>canopy(u,j/36)),.008,trim)
      }
      for(const side of [-1,1]){
        for(const t of [0,.5,1]){
          const anchor=canopy(side<0?.25:.75,t)
          const peg=new V(1.65*side,.11,anchor.z*1.3)
          peg.y+=ground(x+peg.x*Math.cos(tent.rotation.y)+peg.z*Math.sin(tent.rotation.y),
            z-peg.x*Math.sin(tent.rotation.y)+peg.z*Math.cos(tent.rotation.y))-tent.position.y
          tube([anchor,peg],.005,cord)
          tube([peg.clone().add(new V(-.08*side,-.35,0)),peg,peg.clone().add(new V(.06*side,-.02,0))],.018,0x909698)
          tube([peg.clone().lerp(anchor,.11),peg.clone().lerp(anchor,.18)],.021,trim)
        }
        // Inset contrasting door with a bound arch and central zipper.
        const door=Array.from({length:25},(_,k)=>{
          const p=canopy(.5+side*k/48,1)
          return new V(.73*p.x,.1+.72*p.y,1.253)
        })
        const base=new V(0,.1,1.253)
        for(let k=1;k<door.length;k++)triangle(base,door[k-1],door[k],new T.Color(color).multiplyScalar(.63))
        tube(door,.016,0xd4ceae)
        if(side===1){
          tube([base,door[0]],.013,trim)
          tube([door[0],door[0].clone().add(new V(.03,-.11,.03))],.012,cord)
        }
      }
      const geometry=new T.BufferGeometry().setFromPoints(points)
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geometry.computeVertexNormals()
      return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    }
    let clothMaterial
    ctx.onQuality(tier=>{
      if(tier===3){
        clothMaterial??=new T.MeshLambertMaterial({color,vertexColors:true,side:T.DoubleSide})
        fly.material=clothMaterial
      }else{
        fly.material=fabric
        clothMaterial?.dispose()
        clothMaterial=undefined
      }
      if(tier===3&&!fly.children.length)fly.add(rigging())
      if(tier!==3&&fly.children.length){
        const gear=fly.children[0]
        fly.remove(gear)
        gear.geometry.dispose()
        gear.material.dispose()
      }
    })
    tent.userData.camp=true
  }
  const eyes=make(new T.SphereGeometry(1,10,8),patrols*2)
  ctx.ultraGeometry(eyes,()=>new T.SphereGeometry(1,28,20))
  eyes.material.dispose()
  eyes.material=new T.MeshBasicMaterial()
  // Use the curved front of each iris as the sampling plane. Preserve the
  // pupil, limbal rim and eyelid shadow even under a bright headlamp.
  const dark={value:0}
  eyes.material.onBeforeCompile=shader=>{
    shader.uniforms.nightEye=dark
    shader.vertexShader='varying vec2 irisXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nirisXY=position.xy;')
    shader.fragmentShader='varying vec2 irisXY; uniform float nightEye;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=irisXY;
      float r=length(p), a=atan(p.y,p.x+.00001);
      float aa=max(.018,fwidth(r));
      float fibres=.5+.25*sin(47.*a+3.*sin(11.*a)+r*4.)+.25*sin(93.*a-7.*r);
      fibres=mix(fibres,.5,smoothstep(.02,.12,aa));
      float pupil=.43+.16*nightEye+.035*sin(9.*a);
      float ring=smoothstep(pupil-aa,pupil+aa,r)*(1.-smoothstep(.80-aa,1.,r));
      float shade=1.-.84*smoothstep(.02,.86,p.y);
      float glint=1.-smoothstep(.065,.12+aa,length(p-vec2(-.29,.31)));
      glint+=.55*(1.-smoothstep(.025,.065+aa,length(p-vec2(-.09,.41))));
      vec3 amber=diffuseColor.rgb*(.23+.52*fibres)*shade;
      amber+=vec3(.36,.115,.016)*exp(-26.*abs(r-pupil-.08));
      diffuseColor.rgb=vec3(.002,.001,.001)+ring*amber*(.19+.81*nightEye)
        +vec3(.86,.93,1.)*glint*.76;
      `)
  }
  const glow=(...args)=>shape(eyes,...args)
  const tents=group.children.filter(o=>o.userData.camp)
  const monster=troll(ctx,{start,ball,limb,strand,glow,tooth})
  function update(dt){
    jackets.count=round.count=distant.count=square.count=flasks.count=0
    const p=state.roam||at(state.d)
    viewer=p
    if(!state.afterSunset&&!state.night)for(const {x,z,yaw,i,party} of scenes){
      if(Math.hypot(p.x-x,p.z-z)>85)continue
      const c=Math.cos(yaw),s=Math.sin(yaw)
      switch(i%4){
        case 0:person(x,z,yaw,1,'shoe');break
        case 1:
          for(const guest of party)person(...guest)
          break
        case 2:
          person(x,z,yaw,4,'selfie')
          person(x+.49*c,z-.49*s,yaw-.43,0,'stand',.94)
          break
        case 3:
          person(x,z,yaw+.62,1,'photo')
          person(x+.85*c,z-.85*s,yaw-.4,2,'photo',.97)
      }
    }
    if(!state.afterSunset&&!state.night)for(const [i,[x,z]] of camp.entries()){
      if(Math.hypot(p.x-x,p.z-z)>95)continue
      person(x-1.75,z,i?-.85:-1.5,i,'lunch',1,['coffee','cheese','water'][i],i)
      person(x-1.6,z+.85,-1.8,i+2,'stand')
    }
    ctx.resetDishes?.()
    if(ctx.cafeGuests)for(const guest of ctx.cafeGuests)person(...guest)
    for(const tent of tents)tent.children.at(-1).material.emissive.setHex(0xff9a41).multiplyScalar(.23*state.darkness)
    teeth.count=eyes.count=hair.count=close.count=giants.count=0
    batch=giants
    dark.value=state.darkness||0
    monster.update(dt,p)
    batch=round
    for(const m of [jackets,round,distant,square,flasks,giants,close,hair,teeth,eyes]){
      m.visible=!!m.count
      if(m.count)for(const attribute of [m.instanceMatrix,m.instanceColor]){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,m.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  }
  return {update,dispose(){monster.dispose();jackets.dispose();flasks.dispose();eyes.dispose();close.dispose();hair.dispose();teeth.dispose();giants.dispose();round.dispose();distant.dispose();square.dispose()}}
}
