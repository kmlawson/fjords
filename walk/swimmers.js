import * as T from '../vendor/three.module.min.js'

export function mount(ctx){
  const {site,group,state,at,ground}=ctx
  if(site!=='preikestolen')return {update(){}}

  // Two swimmers, each with 8 core shapes and 13 per side at ultra.
  const bodies=new T.InstancedMesh(new T.SphereGeometry(1,12,8),new T.MeshLambertMaterial(),68)
  bodies.frustumCulled=false
  bodies.visible=false
  group.add(bodies)
  ctx.ultraGeometry(bodies,()=>new T.SphereGeometry(1,20,14))
  const ring=new T.RingGeometry(.965,1,48).rotateX(-Math.PI/2)
  const wakes=Array.from({length:6},()=>{
    const mesh=new T.Mesh(ring,new T.MeshBasicMaterial({
      color:0xe1f5f2,transparent:true,depthWrite:false
    }))
    mesh.visible=false
    group.add(mesh)
    return mesh
  })

  // Shared paired crests with soft edges and broken reflections.
  ctx.onQuality(tier=>{
    if((tier===3)===wakes[0].material.vertexColors)return
    let geometry=ring
    if(tier===3){
      geometry=new T.RingGeometry(.8,1,80,5).rotateX(-Math.PI/2)
      const pos=geometry.attributes.position,rgba=[]
      const radii=[.8,.82,.84,.945,.975,1],alpha=[0,.42,0,0,1,0]
      for(let n=0;n<pos.count;n++){
        const row=Math.floor(n/81),a=n%81*Math.PI/40
        const r=radii[row]+.016*Math.sin(7*a)+.009*Math.cos(13*a+row*.2)
        pos.setXYZ(n,r*Math.cos(a),0,-r*Math.sin(a))
        rgba.push(1,1,1,alpha[row]*(.72+.27*Math.sin(9*a+Math.sin(5*a))))
      }
      geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
    }
    wakes[0].geometry.dispose()
    for(const wake of wakes){
      wake.geometry=geometry
      wake.material.vertexColors=tier===3
      wake.material.needsUpdate=true
    }
  })

  const frame=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
  function oval(tint,x,y,z,w,h,d,tilt=0){
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.rotation.set(tilt,0,0)
    part.updateMatrix()
    bodies.setMatrixAt(bodies.count,part.matrix.premultiply(frame.matrix))
    bodies.setColorAt(bodies.count++,color.setHex(tint))
  }

  let time=0
  function swim(i){
    // Two offset circuits inside the flat southern basin. Face along the tangent.
    const a=time*(i?.081:.095)+i*2.4
    const x=2262+4*Math.cos(a)-i*3,z=727+8*Math.sin(a)
    const y=ground(x,z),yaw=Math.atan2(-4*Math.sin(a),8*Math.cos(a))
    const stroke=time*(i?3.3:3.8)+i
    const skin=i?0xab6746:0xd59670,suit=i?0x132e36:0x1c2332
    const trim=i?0x00b8bb:0xff5b19
    frame.position.set(x,y+.024*Math.cos(stroke*2),z)
    frame.rotation.set(0,yaw,.18*Math.sin(stroke))
    frame.updateMatrix()
    oval(suit,0,-.047,-.27,.224,.14,.41,.14)
    oval(skin,0,.059,.11,.095,.128,.113,.48)
    oval(trim,0,.116,.088,.102,.092,.116,.45)
    oval(0x192733,0,.06,.197,.085,.028,.032)
    if(state.quality===3){
      oval(skin,0,.018,.222,.016,.025,.017,.32)
      oval(skin,0,.012,.002,.073,.08,.086)
      oval(suit,0,-.097,-.557,.159,.112,.173)
      oval(0xe6eaee,0,.209,.094,.011,.008,.044,.2)
    }
    for(const side of [-1,1]){
      if(state.quality===3){
        oval(0x78cddd,side*.041,.063,.219,.033,.019,.013)
        oval(0x192733,side*.091,.076,.132,.011,.012,.078,.21)
        // Recess the contrasting panels into the back of the short wetsuit.
        oval(trim,side*.123,.076,-.186,.024,.014,.153,-.05)
        oval(suit,side*.17,-.006,-.041,.105,.083,.117)

        // Six-beat kick. The lower leg trails the thigh, flexing at the knee.
        const kick=3*stroke+(side<0?Math.PI:0)
        const thigh=.15*Math.sin(kick)-.09,shin=thigh+.3*(.5+.5*Math.cos(kick))
        const kneeY=-.1+.404*Math.sin(thigh),kneeZ=-.593-.404*Math.cos(thigh)
        const ankleY=kneeY+.39*Math.sin(shin),ankleZ=kneeZ-.39*Math.cos(shin)
        const legX=side*.085
        oval(suit,legX,(kneeY-.1)/2,(kneeZ-.593)/2,.078,.091,.247,thigh)
        // Cuffs follow the limb axes, just above the knees and elbows.
        oval(trim,legX,-.1+.343*Math.sin(thigh),-.593-.343*Math.cos(thigh),
          .069,.08,.015,thigh)
        oval(skin,legX,(ankleY+kneeY)/2,(ankleZ+kneeZ)/2,.052,.061,.232,shin)
        const toe=shin-.32
        // Cuffs follow the limb axes, just above the knees and elbows.
        oval(trim,legX,-.1+.343*Math.sin(thigh),-.593-.343*Math.cos(thigh),
          .069,.08,.015,thigh)
        oval(skin,legX,ankleY+.075*Math.sin(toe),ankleZ-.075*Math.cos(toe),
          .049,.036,.127,toe)
      }
      // Alternating bent elbows clear the surface during crawl recovery.
      const phase=stroke+(side<0?Math.PI:0)
      const lift=Math.sin(phase),reach=-Math.cos(phase)
      const elbowY=.25*lift,elbowZ=.25*reach
      oval(suit,side*.226,elbowY/2,elbowZ/2,.068,.068,.165,-Math.atan2(lift,reach))
      if(state.quality===3){
        oval(trim,side*.226,.208*lift,.208*reach,.062,.062,.013,-Math.atan2(lift,reach))
      }
      const bend=phase+1.36*Math.max(0,lift)
      oval(skin,side*.251,elbowY+.166*Math.sin(bend),elbowZ-.166*Math.cos(bend),
        .044,.047,.193,bend)
      if(state.quality===3){
        oval(skin,side*.251,elbowY+.365*Math.sin(bend),
          elbowZ-.365*Math.cos(bend),.042,.022,.087,bend)
        oval(skin,side*.212,elbowY+.354*Math.sin(bend),
          elbowZ-.354*Math.cos(bend),.014,.015,.042,bend)
      }
    }
    for(let j=0;j<3;j++){
      const wake=wakes[3*i+j],age=(time*.53+j/3+i*.2)%1
      const past=a-age*(i?.081:.095)*1.9
      wake.visible=true
      wake.position.set(2262+4*Math.cos(past)-i*3,y+.026,727+8*Math.sin(past))
      wake.rotation.y=yaw
      wake.scale.set(.22+.79*age,1,.34+.8*age)
      wake.material.opacity=.43*(1-age)*Math.min(1,age*10)
    }
  }

  return {update(dt){
    bodies.visible=false
    for(const wake of wakes)wake.visible=false
    if(state.weather>1||state.night||!state.seconds)return
    const p=state.roam||at(state.d)
    if(Math.hypot(p.x-2261,p.z-727)>100)return
    // Oslo observes UTC+2 throughout June–August. Stable visits on every third day.
    const local=new Date((state.seconds+7200)*1000)
    if(local.getUTCMonth()<5||local.getUTCMonth()>7||local.getUTCHours()<11||
      local.getUTCHours()>=17||Math.floor(+local/86400000)%3)return
    time+=dt
    bodies.visible=true
    bodies.count=0
    swim(0)
    swim(1)
    bodies.instanceMatrix.needsUpdate=bodies.instanceColor.needsUpdate=true
  },dispose(){bodies.dispose()}}
}
