import * as T from '../vendor/three.module.min.js'

// Pivot at the pack wearer's centre of mass. Each segment stays a fixed
// length as elbows and knees flex independently during the tumble.
function hiker(group){
  const body=new T.Group(),ball=new T.SphereGeometry(1,18,12)
  group.add(body)
  const fabric=new Map()
  function part(parent,color,x,y,z,w,h,d){
    if(!fabric.has(color))fabric.set(color,new T.MeshLambertMaterial({color}))
    const mesh=new T.Mesh(ball,fabric.get(color))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    parent.add(mesh)
    return mesh
  }
  function joint(parent,x,y,z){
    const pivot=new T.Group()
    pivot.position.set(x,y,z)
    parent.add(pivot)
    return pivot
  }
  const shell=0xe85020,pants=0x223547,skin=0xc58b65,pack=0x12646a,boot=0x493631
  part(body,shell,0,.19,0,.214,.345,.15)
  part(body,pants,0,-.06,0,.19,.148,.14)
  part(body,skin,0,.578,.03,.111,.148,.116)
  part(body,skin,0,.561,.142,.022,.03,.022)
  part(body,pants,0,.67,.017,.123,.084,.132)
  part(body,pants,0,.655,.136,.109,.014,.087)
  part(body,shell,0,.443,0,.16,.079,.153)
  part(body,pack,0,.195,-.172,.19,.297,.125)
  part(body,0x184352,0,.15,-.25,.146,.176,.064)
  part(body,0xffc654,0,.387,-.217,.187,.079,.089)
  const limbs=[-1,1].map(s=>{
    part(body,pants,s*.107,.265,.106,.033,.226,.038)
    part(body,0x241d1c,s*.042,.59,.135,.012,.014,.009)
    const arm=joint(body,s*.19,.37,0),elbow=joint(arm,0,-.298,0)
    part(arm,shell,0,-.13,0,.078,.204,.084)
    part(elbow,shell,0,-.12,0,.065,.172,.067)
    part(elbow,skin,0,-.301,0,.049,.085,.052)
    const hip=joint(body,s*.093,-.074,0),knee=joint(hip,0,-.397,0)
    part(hip,pants,0,-.18,0,.093,.253,.103)
    part(knee,pants,0,-.168,0,.073,.229,.079)
    part(knee,boot,0,-.385,.046,.085,.095,.154)
    part(knee,0x211f22,0,-.451,.048,.088,.039,.158)
    return {arm,elbow,hip,knee,s}
  })
  const baseColors=new Set(fabric.keys())
  let gear,roll
  return {body,detail(enabled){
    if(enabled&&!gear){
      // Keep everything attached to its pivot through the tumble.
      gear=[joint(body,0,0,0)]
      const rack=gear[0],gold=0xffb636,rubber=0x272933
      roll=new T.CylinderGeometry(1,1,2,16)
      function tube(color,x,y,z,r,h,horizontal=false,parent=rack){
        const mesh=part(parent,color,x,y,z,r,h,r)
        mesh.geometry=roll
        if(horizontal)mesh.rotation.z=Math.PI/2
      }
      tube(0x72cabe,0,.011,-.278,.076,.245,true)
      // Jacket zip and padded waist belt under the sternum strap.
      part(rack,rubber,0,.212,.139,.009,.214,.016)
      part(rack,gold,0,.397,.14,.013,.028,.011)
      part(rack,pants,0,.022,0,.202,.046,.152)
      part(rack,rubber,0,.022,.151,.049,.032,.012)
      part(rack,gold,0,.022,.16,.023,.017,.006)
      part(rack,pants,0,.286,.132,.13,.018,.023)
      part(rack,gold,0,.286,.152,.029,.021,.009)
      for(const {arm,elbow,hip,knee,s} of limbs){
        tube(rubber,s*.135,.011,-.278,.08,.018,true)
        tube(0x267774,s*.246,.011,-.278,.048,.003,true)
        tube(0xd6e5e7,s*.183,.21,-.191,.043,.104)
        tube(gold,s*.183,.326,-.191,.032,.014)
        part(rack,pack,s*.177,.14,-.192,.058,.102,.06)
        const sleeve=joint(arm,0,0,0),cuff=joint(elbow,0,0,0)
        const thigh=joint(hip,0,0,0),shoe=joint(knee,0,0,0)
        gear.push(sleeve,cuff,thigh,shoe)
        tube(0xd6e5e7,0,-.139,0,.086,.019,false,sleeve)
        tube(rubber,0,-.247,0,.052,.026,false,cuff)
        part(thigh,0x385267,s*.077,-.185,0,.036,.103,.081)
        part(thigh,pants,s*.096,-.135,0,.023,.027,.076)
        part(shoe,rubber,0,-.044,.048,.076,.103,.042)
        part(shoe,boot,0,-.331,-.009,.088,.084,.095)
        // Padded collar, heel counter and sloping leather tongue.
        part(shoe,rubber,0,-.274,-.009,.086,.032,.09)
        part(shoe,0x342724,0,-.395,-.07,.081,.074,.049)
        part(shoe,0x724b36,0,-.321,.085,.063,.032,.084).rotation.x=.46
        part(shoe,rubber,0,-.399,.155,.074,.058,.056)
        for(let i=0;i<3;i++){
          for(const side of [-1,1]){
            const lace=part(shoe,0xe8ae57,0,-.286-i*.014,.067+i*.028,.054,.005,.005)
            lace.rotation.set(.46,side*.26,0)
          }
        }
        // Follow the curved outsole so the outer lugs meet the rubber.
        for(let i=-3;i<=3;i++)
          part(shoe,rubber,0,-.486+i*i*.002,.048+i*.042,.069-i*i*.002,.014,.016)
      }
    }else if(!enabled&&gear){
      // The ellipsoids and several fabrics are shared with the base rig.
      for(const pivot of gear)pivot.removeFromParent()
      gear=null
      roll.dispose()
      roll=null
      for(const [color,material] of fabric)if(!baseColors.has(color)){
        material.dispose()
        fabric.delete(color)
      }
    }
  },pose(t){
    for(const {arm,elbow,hip,knee,s} of limbs){
      arm.rotation.set(.5*Math.sin(t*2.3+s),0,s*(1.49+.63*Math.sin(t*2+s)))
      elbow.rotation.x=-.77+.56*Math.cos(t*2.7+s)
      hip.rotation.set(-.32+s*.53*Math.sin(t*1.9),0,s*(.36+.18*Math.sin(t+s)))
      knee.rotation.x=.87+.68*Math.sin(t*1.9+s)
    }
  }}
}

export function tumble(ctx){
  const {camera,group,ground,reduced,state}=ctx
  const target=new T.Vector3()
  let rig
  return dt=>{
    const f=state.fall
    if(rig)rig.body.visible=false
    if(!f||f.flying||f.restored)return
    if(f.landed==='water'){
      if(f.external&&rig&&f.lastEye){
        rig.body.visible=true
        rig.body.position.y=.85-4*(f.after||0)
        camera.position.copy(f.lastEye)
        camera.lookAt(group.localToWorld(target.set(f.x,.4,f.z)))
      }else if(!reduced){
        camera.position.y=.001*(1.64-1.08*T.MathUtils.smoothstep(f.after||0,0,.32))
        camera.rotation.x=-.46
      }
      camera.updateMatrixWorld()
      return
    }
    if(f.deployed||f.landed)return
    const t=f.elapsed,amount=T.MathUtils.smoothstep(t,.35,1.9)
    const spin=(f.spin??0)+dt*amount*(1.4+Math.min(1.1,Math.abs(f.down)*.025)+Math.abs(f.kick)*6)
    f.spin=spin
    const twist=.53*spin+.24*Math.sin(spin)
    if(!f.external){
      // Follow a fraction of the body's rotation, keeping the horizon legible.
      if(!reduced){
        camera.rotateX(.24*Math.sin(spin))
        camera.rotateY(.16*Math.sin(twist))
        camera.rotateZ(.34*Math.sin(twist+.38*spin)+(f.bank||0))
        camera.updateMatrixWorld()
      }
      return
    }
    if(!rig){
      rig=hiker(group)
      ctx.onQuality(tier=>rig.detail(tier===3))
    }
    const {body}=rig
    body.visible=true
    body.position.set(f.x,f.y+.94,f.z)
    body.rotation.set(spin,-f.heading+twist,.48*Math.sin(spin*.72),'YXZ')
    rig.pose(t)
    // Stay on the open side of the cliff. Prefer the previous bearing so
    // individual rocks don't whip the camera around on each impact.
    const d=(f.distance??6)/Math.min(1,camera.aspect)
    const start=f.bearing??f.heading+.64
    let best=-Infinity,bearing=start
    for(let i=0;i<12;i++){
      const a=start+i*Math.PI/6
      const score=ground(f.x,f.z)-ground(f.x+d*Math.sin(a),f.z-d*Math.cos(a))+d*2*Math.cos(a-start)
      if(score>best){best=score;bearing=a}
    }
    const delta=bearing-start
    f.bearing=start+Math.atan2(Math.sin(delta),Math.cos(delta))*(f.bearing==null?1:1-Math.exp(-dt*2))
    const dx=d*Math.sin(f.bearing),dz=-d*Math.cos(f.bearing)
    let lift=d*.27
    for(let i=1;i<=8;i++){
      const k=i/8
      lift=Math.max(lift,(ground(f.x+k*dx,f.z+k*dz)+.4-body.position.y)/k)
    }
    camera.position.set(f.x+dx,body.position.y+lift,f.z+dz)
    group.localToWorld(camera.position)
    f.lastEye??=new T.Vector3()
    f.lastEye.copy(camera.position)
    camera.lookAt(group.localToWorld(target.copy(body.position)))
    camera.updateMatrixWorld()
  }
}
