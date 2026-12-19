import {visits} from './summit-visits.js?v=83'
import * as T from '../vendor/three.module.min.js'

// Jacket, pack, skin and cap.
const outfits=[
  [0xc94926,0x294659,0xd79870,0x253544],
  [0x167777,0x7f332d,0x93573b,0xe1ac44],
  [0x2e5586,0x33383a,0xefba93,0xb83829],
  [0xc38b28,0x344841,0xbf8056,0x253345],
  [0xabc9ce,0x55304a,0x995335,0x354a64],
  [0x764795,0xda7335,0xb26e47,0xede0d9],
  [0x657c42,0x343434,0xedb387,0x96331f],
  [0xe05c79,0x314475,0x784431,0xe9ac31],
  [0x22475c,0x85ac50,0xdca279,0xc1d1cc],
  [0xd9cdac,0x943333,0x663920,0x395562],
  [0x833949,0x244465,0xf3bb99,0xced2c0]
]

// Upper, laces and protective toe cap.
const hikingBoots=[
  [0x744629,0xe8b448,0x302a26],
  [0x37454b,0xe46e39,0x22292c],
  [0x62543f,0xebe0c4,0x332f28],
  [0x48322d,0xb94738,0x272321]
]

export function mount(ctx){
  const {group,at,state,length,site,reduced,onQuality}=ctx
  const summit=visits(ctx,draw)
  const near=new T.InstancedMesh(new T.SphereGeometry(1,9,7),new T.MeshLambertMaterial(),48*30)
  let bodies=near,far,viewer
  bodies.userData.walkPerson=true
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage)
  bodies.frustumCulled=false
  group.add(bodies)
  const pose=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),paint=new T.Color()
  // Separate batch keeps the gear shader's 30 body slots and contact indices intact.
  const gear=new T.InstancedMesh(new T.BoxGeometry(2,2,2),new T.MeshLambertMaterial(),48*21)
  gear.instanceMatrix.setUsage(T.DynamicDrawUsage)
  gear.frustumCulled=false
  group.add(gear)
  const up=new T.Vector3(0,1,0),axis=new T.Vector3()
  function segment(batch,color,a,b,r){
    axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length=axis.length()
    part.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
    part.quaternion.setFromUnitVectors(up,axis.normalize())
    part.scale.set(r,length*.5+(batch===bodies?r*.56:0),r)
    part.updateMatrix()
    batch.setMatrixAt(batch.count,matrix.multiplyMatrices(pose.matrix,part.matrix))
    batch.setColorAt(batch.count++,paint.setHex(color))
  }
  function wafer(x,y,z,bite){
    // Open yellow wrapper, red and green bands and four chocolate fingers.
    const tilt=.22-bite*.55
    function wrap(color,h,w,l,r,dx=0){
      piece(color,x+dx,y+h*Math.cos(tilt),z+h*Math.sin(tilt),w,l,r,tilt,0,gear)
    }
    wrap(0xfccd2c,.008,.048,.048,.014)
    wrap(0xb6231e,.021,.049,.016,.015)
    wrap(0x287344,-.017,.049,.009,.015)
    wrap(0xe8dfc7,.057,.049,.005,.016)
    for(let i=0;i<4;i++)wrap(0x573023,.081,.0095,.023,.011,(i-1.5)*.022)
  }
  // Night traffic is spaced farther apart than the visible trail window.
  // Use a luminous lens and a terrain-following patch instead of scene lights.
  const lens=new T.InstancedMesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial(),1)
  lens.frustumCulled=false
  const poolGeo=new T.PlaneGeometry(2,2,12,18)
  const poolPos=poolGeo.attributes.position
  const intensity=new Float32Array(poolPos.count*3)
  const pool=new T.Mesh(poolGeo,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
  }))
  pool.frustumCulled=false
  for(let i=0;i<poolPos.count;i++){
    const u=poolPos.getX(i),v=poolPos.getY(i)
    const strength=.33*Math.max(0,1-u*u-v*v)**2
    intensity.set([strength,strength*.94,strength*.73],i*3)
  }
  poolGeo.setAttribute('color',new T.BufferAttribute(intensity,3))
  group.add(lens,pool)
  function headlamp(top,x,z,cos,sin){
    piece(0x212527,0,top+.788,.061,.133,.024,.153,0,0,gear)
    piece(0x333432,0,top+.786,.217,.049,.033,.039,.21,0,gear)
    piece(0xfff6d9,0,top+.779,.26,.033,.025,.014,.21,0,lens)
    pool.visible=true
    for(let i=0;i<poolPos.count;i++){
      const v=poolGeo.attributes.uv.getY(i)
      const along=.65+3.6*v,across=(poolGeo.attributes.uv.getX(i)-.5)*(.86+1.9*v)
      const u=x+cos*across+sin*along,w=z-sin*across+cos*along
      poolPos.setXYZ(i,u,Math.max(ctx.walkHeight(u,w),ctx.stepHeight?.(u,w)??-Infinity)+.028,w)
    }
    poolPos.needsUpdate=true
  }
  let detail
  onQuality?.(quality=>{
    if(quality===3&&!detail){
      detail=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshLambertMaterial(),48*56)
      detail.instanceMatrix.setUsage(T.DynamicDrawUsage)
      detail.frustumCulled=false
      detail.count=0
      group.add(detail)
      far=new T.InstancedMesh(new T.SphereGeometry(1,12,9),near.material,48*30)
      far.instanceMatrix.setUsage(T.DynamicDrawUsage)
      far.frustumCulled=false
      group.add(far)
    }else if(quality!==3)releaseDetail()
    update()
  })
  function piece(color,x,y,z,w,h,r,angle=0,roll=0,batch=bodies){
    part.position.set(x,y,z)
    part.rotation.set(angle,0,roll)
    part.scale.set(w,h,r)
    part.updateMatrix()
    batch.setMatrixAt(batch.count,matrix.multiplyMatrices(pose.matrix,part.matrix))
    batch.setColorAt(batch.count++,paint.setHex(color))
  }

  function extra(color,x,y,z,w,h,r,angle=0,roll=0){
    piece(color,x,y,z,w,h,r,angle,roll,detail)
  }

  function draw(id,x,z,yaw,travel=null,runner=0,rest={}){
    // Keep complete 30-slot poses even if two large parties overlap.
    if(near.count+(far?.count||0)+30>near.instanceMatrix.count)return
    bodies=far&&Math.hypot(viewer.x-x,viewer.z-z)>50?far:near
    const {sit=0,camera=0,blanket=false,fold=0,stow=0}=rest
    const ultra=bodies===near&&state.quality===3&&detail
    const tourist=!runner&&id%11===5
    const [jacket,pack,skin,hat]=outfits[id%outfits.length]
    const trekking=travel!==null&&!runner&&!tourist
    const poles=trekking&&id%5===1
    const snack=!state.afterSunset&&trekking&&!poles&&id%6===2
    const shades=state.clearSky&&id%3===0
    const hair=[0x36261c,0xbf874f,0x221913,0xc9c7bf,0x873c25,0x524137,0xdddcd7][id%7]
    const coat=tourist?0xf7e9cc:jacket
    const cycle=(state.time+id*3.7)%19
    const slip=travel!==null&&tourist&&!reduced?Math.sin(Math.PI*T.MathUtils.clamp((cycle-13)/.78,0,1)):0
    const shiver=tourist&&!reduced&&cycle<(state.raining?6:3)?Math.sin(state.time*36)*.022:0
    const size=runner===2?.68+.03*(id%3):.94+.035*(id%4),pants=[0x292f38,0x414b38,0x443034,0x283750,0x766650][id%5]
    const leather=hikingBoots[id%hikingBoots.length]
    const boot=runner?0xea6934:ultra?leather[0]:0x392f28
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    const width=.85+.097*(id%5)
    const tread=(a,b)=>ctx.stepHeight?ctx.stepHeight(x+size*(a*cos+b*sin),z+size*(b*cos-a*sin)):-Infinity
    const floor=(a,b)=>Math.max(ctx.walkHeight(x+size*(a*cos+b*sin),z+size*(b*cos-a*sin)),tread(a,b))
    const y=floor(0,0)
    pose.position.set(x,y,z)
    pose.rotation.y=yaw
    pose.scale.set(size*width,size,size)
    pose.updateMatrix()
    const walking=travel!==null&&!reduced
    const phase=walking?travel/((runner?1.83:1.16)*size)+id*.21:0
    const sway=Math.sin(phase*Math.PI*2)
    const stride=Math.cos(phase*Math.PI*2)
    // Lower the pelvis to keep the supporting leg within reach on slopes.
    let hip=ultra?(walking?.874-.13*slip+.038*sway*sway:.911):.846-.13*slip+.037*sway*sway
    const feet=[]
    for(const side of [-1,1]){
      const t=(phase+(side===1?.5:0))%1
      const f=sit*(.595+.045*side)+(1-sit)*(side*.21*slip+(walking?.29-1.16*t+1.16*T.MathUtils.smoothstep(t,.5,1):side*.065))
      const swing=Math.max(0,(t-.5)*2)
      const a=side*.109
      const lateral=a*width
      const heel=floor(lateral,f-.082),toe=floor(lateral,f+.164)
      // A boot spanning two steps rests on the upper lip. Sampling the
      // centre and sides also catches narrow stones between heel and toe.
      const support=Math.max(tread(lateral,f+.041),tread(lateral-.054,f+.041),
        tread(lateral+.054,f+.041),tread(lateral,f-.082),tread(lateral,f+.164))
      const stairs=Number.isFinite(support)
      const incline=stairs?0:T.MathUtils.clamp(Math.atan2(heel-toe,size*.246),-.85,.85)
      const lift=((runner?.31:.136)+(stairs?.095:0))*Math.sin(Math.PI*swing)**2
      const sole=(stairs?(Math.max(support,heel,toe)-y)/size+.008:
        T.MathUtils.clamp(((heel+toe)*.5-y)/size,-.32,.32))+lift
      // A tilted sole needs extra vertical clearance to stay tangent to the trail.
      const clearance=ultra?1/Math.cos(incline):1
      const ankle=sole+.098*clearance+.041*Math.tan(incline)
      hip=Math.min(hip,ankle+Math.sqrt(.819**2-f*f))
      feet.push({side,a,f,ankle,incline,sole,clearance})
    }
    hip=T.MathUtils.lerp(Math.max(.66,hip),.157,sit)
    const idle=Math.sin(state.time*1.4+id)
    const top=hip+shiver+.006*idle+(runner?.08*sway*sway:0)
    piece(pants,0,hip,0,.185,.135,.139)
    piece(coat,0,top+.28,.025,.223,.347,.157,.12)
    piece(coat,0,top+.51,.05,.235,.126,.155)
    piece(skin,0,top+.704,.075,.107,.145,.116)
    piece(skin,0,top+.682,.184,.023,.029,.028)
    // Keep the two headwear slots in the gear shader for hood and peak.
    if(state.raining&&!tourist){
      piece(coat,0,top+.688,.007,.158,.214,.14,.13)
      piece(coat,0,top+.812,.112,.146,.054,.137,.09)
    }else{
      const style=id%9
      if(ultra){
        if(style===2||style===6){
          extra(0x343433,0,top+.798,.062,.143,.018,.154)
          extra(hat,0,top+.766,.09,style===2?.178:.222,.014,style===2?.193:.231,.11)
        }else if(style===1)extra(hat,0,top+.927,.032,.042,.04,.042)
        else if(style===0||style===7)extra(hat,0,top+.883,.063,.018,.012,.018)
      }
      if(style===1||style===4){
        // Brushed wool beanie with a rolled cuff.
        piece(hat,0,top+.793,.055,.129,.132,.147)
        piece(style===4?pack:hat,0,top+.752,.056,.137,.04,.151)
      }else if(style===2||style===6){
        // Bucket hat and broad sun hat.
        piece(hat,0,top+.808,.062,.139,.091,.15)
        piece(hat,0,top+.773,.068,style===2?.184:.231,.024,style===2?.19:.229,.06)
      }else if(style===3){
        piece(hair,0,top+.791,.052,.122,.085,.132)
        piece(hat,0,top+.743,.059,.129,.033,.141)
      }else if(style===0||style===7){
        piece(hat,0,top+.79,.063,.121,.094,.134)
        piece(hat,0,top+.757,style===7?-.052:.153,.113,.015,.103)
      }else{
        piece(hair,0,top+.786,.049,.12,.088,.124)
        if(id%4===1)piece(hair,0,top+.592,-.067,.08,.201,.072,.34)
        else if(id%4===2)piece(hair,0,top+.646,-.007,.14,.189,.092)
        else piece(hair,0,top+.724,.009,.116,.105,.076)
      }
    }
    if(state.afterSunset||state.night)headlamp(top,x,z,cos,sin)
    // Pack rebounds just after each rise and shifts toward the planted foot.
    const packY=top+(walking?.012*Math.sin(phase*Math.PI*4-.85):0)
    const shift=-.021*sway
    if(tourist){
      // Retain the three gear shader slots for tee trim and a chest print.
      piece(0x2b5259,0,top+.34,.185,.106,.061,.01)
      piece(0xe39831,0,top+.365,.194,.027,.027,.006)
      piece(0x2b5259,0,top+.565,.067,.148,.034,.134)
    }else if(runner!==1){
      const capacity=id%3===1?.69:1
      const pocketY=packY+.32-.07*capacity
      piece(pack,shift,packY+.32,-.173,.196*capacity,.321*capacity,.139,.12,shift*1.5)
      piece(pack,shift,pocketY,-.276,.152*capacity,.174*capacity,.07,.12)
      piece(0xb8b8ab,shift,pocketY+.056*capacity,-.336,.078*capacity,.009,.009)
      if(ultra){
        // Two compression straps flank the reflective strip on the outer pocket.
        for(const side of [-1,1]){
          const x=shift+side*.096*capacity
          piece(0x232c32,x,pocketY,-.322,.012,.124*capacity,.009,.12,0,gear)
          piece(0x525b5d,x,pocketY+.021*capacity,-.33,.018,.018,.009,.12,0,gear)
        }
        piece(0xe69d36,shift+.058*capacity,pocketY+.034*capacity,-.346,.006,.023,.005,.12,.24,gear)
      }
    }else{
      piece(0xa5cf36,0,top+.32,-.13,.2,.21,.074)
      piece(0xfbfdcd,0,top+.27,-.207,.17,.018,.01)
      piece(0x262c35,0,hip-.04,0,.209,.149,.155)
    }
    const beard=!runner&&id%5===3
    if(ultra){
      extra(skin,0,top+.605,.071,.072,.101,.076)
      extra(beard?hair:skin,0,top+.628,.116,.084,beard?.078:.064,.072)
      extra(skin,0,top+.702,.182,.015,.036,.016,-.35)
      extra(0xb96f60,0,top+.634,.187,.021,.005,.004)
      if(shades)extra(0x191f29,0,top+.711,.193,.026,.006,.006)
      if(!tourist){
        extra(id%2?hat:coat,0,top+.586,.054,.143,.052,.139)
        extra(0x252e36,0,top+.415,.175,.146,.013,.013)
        extra(0x82878b,.032,top+.415,.189,.023,.017,.008)
      }
      if(!runner&&!tourist&&id%3!==1){
        // Loose hair uses four more instances, so leave those packs unladen.
        if(state.raining||![3,5,8].includes(id%9)){
          extra(id%2?0xc88539:0x527a76,shift,packY+.525,-.266,.215,.078,.079)
          for(const side of [-1,1]){
            extra(0x252e36,shift+side*.098,packY+.525,-.266,.016,.074,.076)
          }
        }else extra(0x252e36,shift,packY+.44,-.283,.151,.019,.024)
        // Flask travels with the rebounding side pocket.
        extra(id%2?0x83b5be:0xe39031,shift+.177,packY+.307,-.188,.048,.132,.05,.12)
        extra(0x242a30,shift+.177,packY+.427,-.173,.032,.025,.031)
        extra(pack,shift+.169,packY+.217,-.197,.066,.095,.076,.12)
      }
    }
    const box=(color,x,y,z,w,h,d)=>piece(color,x,y,z,w,h,d,0,0,gear)
    if(camera){
      const py=top+.23+.46*camera
      box(0x212529,0,py,.38,.093,.047,.013)
      box(0x86b9cb,0,py,.365,.084,.039,.003)
      if(!ultra)box(0x111418,.066,py+.019,.396,.017,.016,.005)
      else{
        // Keep the optics clear of both hands during the lift.
        if(id%3===0){
          box(0x343a41,0,py,.41,.085,.052,.023)
          box(0x24282c,0,py+.058,.405,.028,.012,.019)
          box(0xc3c5c3,-.057,py+.056,.411,.012,.005,.01)
          extra(0x15191e,0,py,.449,.046,.046,.048)
          extra(0x90989d,0,py,.484,.036,.036,.016)
          extra(0x162839,0,py,.491,.03,.03,.014)
          extra(0x76a8bb,-.009,py+.01,.503,.009,.006,.003)
        }else{
          box(0x404957,.04,py+.019,.396,.029,.017,.004)
          for(const x of [.028,.052])extra(0x101723,x,py+.019,.401,.01,.01,.004)
          box(0xffefd0,.006,py+.019,.395,.005,.005,.002)
        }
        box(0x42696c,0,py-.019,.361,.082,.018,.002)
        box(0xf7f7eb,-.046,py,.359,.006,.006,.002)
      }
    }
    const bundle=blanket
    const bx=.32*Math.sin(stow*Math.PI),by=.027+.75*fold+(.51+hip-.85)*stow+.18*Math.sin(stow*Math.PI)
    const bz=.07+.26*fold-.54*stow
    if(bundle&&stow<1){
      const w=(.44-.30*fold)*(1-stow),d=(.49-.41*fold)*(1-stow)
      const h=(.014+.063*fold)*(1-stow)
      box(id%2?0x2e7772:0x9c4437,bx,by,bz,w,h,d)
      for(const sign of [-1,1])box(0xf4ddad,bx+sign*w*.76,by+h,bz,.025*(1-stow),.003,d)
    }
    for(const {side,a,f,ankle,incline,sole,clearance} of feet){
      piece(tourist?coat:0x222b33,side*.138,top+.422,.136,.032,.159,.028,-.3)
      piece(tourist?coat:0x222b33,side*.134,top+.548,.014,.036,.053,.139)
      piece(0x15191e,side*.046,top+.707,.181,shades?.047:.012,shades?.027:.011,shades?.016:.009)
      // Keep facial features independent of hand poses and equipment.
      if(ultra){
        extra(skin,side*.104,top+.69,.062,.021,.037,.025)
        extra(0xaf6654,side*.12,top+.69,.067,.006,.021,.013)
        extra(skin,side*.056,top+.67,.151,.037,.033,.028)
        extra(hair,side*.046,top+.734,.178,.028,.006,.009,0,-side*.12)
        if(shades){
          extra(0x202832,side*.096,top+.71,.124,.006,.007,.065)
          extra(0x678899,side*.05,top+.716,.196,.021,.003,.002,0,.22)
        }else{
          extra(0xfff4e7,side*.046,top+.707,.178,.018,.011,.009)
          extra([0x416567,0x63402b,0x506039][id%3],side*.046,top+.707,.187,.009,.01,.005)
          extra(0x15191e,side*.046,top+.707,.191,.005,.007,.003)
          extra(0xffffff,side*.046-.003,top+.711,.194,.0025,.0025,.002)
        }
        extra(0x743e36,side*.014,top+.641,.186,.016,.0035,.004,0,side*.17)
        if(beard)extra(hair,side*.078,top+.647,.111,.023,.055,.045,.41)
        if(!state.raining||tourist){
          extra(hair,side*.099,top+.733,.073,.019,.052,.053,.35)
          if([3,5,8].includes(id%9)){
            extra(hair,side*.063,top+.795,.133,.051,.067,.049,.32,side*.52)
            extra(hair,side*.076,top+.76,.002,.048,.087,.061,-.32)
          }
        }
      }
      const swing=walking?-stride*side*(runner?.24:.17):idle*.016
      if(camera||sit||bundle&&(fold||stow)){
        const hand=camera?[side*.10,top+.23+.46*camera,.38]:
          bundle&&fold?[bx+side*.12,Math.max(top+.02,by),bz]:[side*.16,top+.23,.29]
        const elbow=[side*.29,top+.24+.19*camera,bundle&&stow?.14-.28*stow:.14]
        segment(bodies,coat,[side*.214,top+.51,.056],elbow,.079)
        segment(bodies,coat,elbow,hand,.062)
        piece(skin,...hand,.048,.057,.048)
      }else if(poles||(snack&&side===1)){
        const bite=snack&&!reduced?T.MathUtils.smoothstep(cycle,4,5.15)*(1-T.MathUtils.smoothstep(cycle,6,7.3)):0
        const t=(phase+(side===1?0:.5))%1
        const f=.32-1.16*t+1.16*T.MathUtils.smoothstep(t,.55,1)
        const hand=poles?[side*.32,top+.28+.05*side*stride,.21+f*.47]:
          [.21-.17*bite,top+.23+.34*bite,.33-.087*bite]
        const elbow=poles?[side*.29,top+.245,-.048+f*.48]:
          [.265-.068*bite,top+.22+.074*bite,.091+.09*bite]
        segment(bodies,coat,[side*.214,top+.51,.056],elbow,.079)
        segment(bodies,coat,elbow,hand,.062)
        piece(skin,...hand,.051,.062,.05)
        if(poles){
          const tip=[side*.36,(floor(side*.36*width,f)-y)/size+.14*Math.sin(Math.PI*Math.max(0,(t-.55)/.45)),f]
          const along=k=>tip.map((v,i)=>v+k*(hand[i]-v))
          segment(gear,0x3a4041,tip,hand,.009)
          segment(gear,hat,along(.5),along(.89),.012)
          segment(gear,0x272422,along(.919),along(1.09),.018)
          segment(gear,0x282525,along(.03),along(.046),.031)
        }else wafer(...hand,bite)
      }else if(ultra){
        // Anchor each sleeve to its elbow. Runners carry their hands higher.
        const ex=side*(.264+slip*.26),ey=top+.226+slip*.10,ez=.035-swing
        const flex=(runner?1.31:.48)-swing*2+slip*.45
        const dy=-.263*Math.cos(flex),dz=.263*Math.sin(flex)
        const cuff=tourist?skin:coat
        piece(coat,(side*.21+ex)/2,(top+.514+ey)/2,(.05+ez)/2,.078,
          Math.hypot(ex-side*.21,top+.514-ey,ez-.05)/2+.055,
          .084,Math.atan2(.05-ez,top+.514-ey),Math.atan2(ex-side*.21,Math.hypot(top+.514-ey,.05-ez)))
        piece(cuff,ex,ey+dy*.5,ez+dz*.5,.062,.168,.067,-flex)
        piece(skin,ex,ey+dy,ez+dz,.045,.066,.046,-flex)
        extra(coat,ex,ey,ez,.066,.067,.069)
        extra(skin,ex-side*.036,ey+dy+.011,ez+dz+.02,.019,.035,.022,-flex)
        if(side===-1)extra(0x202732,ex,ey+dy*.79,ez+dz*.79,.057,.021,.059,-flex)
      }else{
        piece(coat,side*.238,top+.383,.027-swing*.5,.075,.193,.082,swing*3,side*(.12+slip*.91))
        piece(tourist?skin:coat,side*(.258+slip*.26),top+.105+slip*.2,.083-swing,.062,.162,.067,swing*2-.47)
        piece(skin,side*(.26+slip*.35),top-.031+slip*.21,.154-swing*1.3,.047,.079,.05)
      }
      // Equal length thigh and shin meet on the perpendicular bisector.
      const span=hip-ankle
      const reach=Math.max(1e-6,Math.hypot(span,f))
      const bend=Math.sqrt(Math.max(0,.412**2-reach**2/4))/reach
      const knee=f*.5+span*bend
      const mid=(hip+ankle)*.5+f*bend
      piece(pants,a,(hip+mid)/2,knee/2,.09,Math.hypot(hip-mid,knee)/2+.055,.095,-Math.atan2(knee,hip-mid))
      piece(runner===1||tourist?skin:pants,a,(mid+ankle)/2,(knee+f)/2,.068,Math.hypot(mid-ankle,knee-f)/2+.051,.074,Math.atan2(knee-f,mid-ankle))
      if(ultra){
        const bare=runner===1||tourist
        const shin=Math.atan2(knee-f,mid-ankle)
        extra(pants,a,mid,knee,.075,.08,.082)
        extra(bare?skin:pants,a,mid*.68+ankle*.32,knee*.68+f*.32,.07,.128,.079,shin)
        extra(bare?0xbfc2b4:pants,a,ankle+.054*Math.cos(shin),f+.054*Math.sin(shin),.057,.095,.059,shin)
        extra(boot,a,ankle,f,.075,.082,.086,shin)
        extra(runner?0x29292a:leather[2],a,sole+.077*clearance-.128*Math.sin(incline),f+.041+.128*Math.cos(incline),.061,.052,.037,incline)
        // Three flat laces follow the curved upper in the tilted sole frame.
        // Six lace slots and five pack slots leave ten for camera and blanket.
        const sn=Math.sin(incline),cs=Math.cos(incline)
        for(let i=0;i<3;i++){
          const forward=.045+.023*i
          const rise=.085*Math.sqrt(1-(forward/.148)**2)-.003
          piece(runner?0xfff4dc:leather[1],a,sole+.076*clearance+rise*cs-forward*sn,
            f+.041+forward*cs+rise*sn,.034-.002*i,.004,.005,incline+.18+.12*i,0,gear)
        }
      }
      piece(boot,a,sole+.076*clearance,f+.041,.078,.085,.148,incline)
      piece(0x171719,a,sole+.031*clearance,f+.041,.081,.031,.154,incline)
    }
  }
  function update(){
    const here=state.roam||at(state.d)
    viewer=here
    pool.visible=false
    lens.count=near.count=gear.count=0
    if(far)far.count=0
    if(detail)detail.count=0
    if(!state.night&&!state.afterSunset)summit(here)
    else{
      // Retain the sparse stream of hikers heading home after dark.
      const travel=state.time*1.08,start=416-travel,gap=site==='kjerag'?1650:970
      for(let i=Math.ceil((state.d-105-start)/gap);i*gap+start<=state.d+105;i++){
        const d=start+i*gap
        if(d<0||d>length-3)continue
        const p=at(d),a=at(d+.85),b=at(d-.85),yaw=Math.atan2(b.x-a.x,b.z-a.z)
        draw(Math.abs(i*2),p.x+Math.cos(yaw)*.81,p.z-Math.sin(yaw)*.81,yaw,travel)
      }
    }
    for(const batch of [near,far,detail,gear,lens]){
      if(!batch)continue
      batch.visible=batch.count>0
      if(batch.visible){
        // Only the packed prefix is drawn. Replace any pending pre-render range.
        for(const attribute of [batch.instanceMatrix,batch.instanceColor]){
          attribute.clearUpdateRanges()
          attribute.addUpdateRange(0,batch.count*attribute.itemSize)
          attribute.needsUpdate=true
        }
      }
    }
  }
  update()
  function releaseDetail(){
    if(detail){
      group.remove(detail,far)
      far.geometry.dispose()
      far.dispose()
      far=null
      bodies=near
      detail.geometry.dispose()
      detail.material.dispose()
      detail.dispose()
      detail=null
    }
  }
  return {update,dispose(){near.dispose();gear.dispose();lens.dispose();releaseDetail()}}
}
