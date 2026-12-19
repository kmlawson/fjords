import * as T from '../vendor/three.module.min.js'

// One shared section for the posts, rails and thin caps. Round the arrises
// and cut a few shallow checks along the grain on each face.
function dressedTimber(){
  const rim=[]
  for(let face=0;face<4;face++){
    const a=face*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
    function add(x,z,check=-1,depth=0){rim.push([c*x-s*z,s*x+c*z,c,s,check,depth])}
    // Keep narrow bands of latewood between the checks.
    let left=-.45
    function bands(right){
      const count=Math.ceil((right-left)/.055)
      for(let j=1;j<count;j++)add(left+(right-left)*j/count,-.5)
    }
    for(const x of [-.28+.027*face,.13+.049*face]){
      bands(x-.012)
      left=x+.012
      const check=2*face+(x>0?1:0)
      add(x-.012,-.5,check)
      add(x,-.5,check,.014)
      add(x+.012,-.5,check)
    }
    bands(.45)
    for(let j=0;j<=4;j++){
      const t=j*Math.PI/8
      add(.45+.05*Math.sin(t),-.45-.05*Math.cos(t))
    }
  }
  const vertices=[],colors=[]
  function emit(...points){
    for(const [x,y,z,shade] of points){
      vertices.push(x,y,z)
      colors.push(shade,shade,shade)
    }
  }
  function ring(i,y,r){
    let [x,z,c,s,check,depth]=rim[i%rim.length]
    // Follow each split down the beam. Only its recessed centre
    // darkens, so the stain fades out where the split closes.
    const grain=x*c+z*s
    // Fibres bend around a dark knot at a different height on each face.
    const u=grain-.06*s,v=y-.19*c+.08*s
    const knot=Math.exp(-85*u*u-110*v*v)
    const fibre=grain-.85*u*knot+.014*Math.sin(7*y+s)
    let shade=(.99+.09*Math.sin(36*fibre+s)+.045*Math.cos(57*fibre+c))*(1-.56*knot)
    if(check>=0){
      // Splits open at alternate ends and fade into the face.
      const t=.5+(check%2?y:-y)
      const opening=Math.max(0,1-t/(.47+.06*check))
      const drift=.018*Math.sin(11*y+check)+.006*Math.sin(27*y-check)
      if(depth)shade*=1-.68*opening
      x+=c*drift-s*depth*opening
      z+=s*drift+c*depth*opening
    }
    return [x*r,y,z*r,shade]
  }
  const sections=[[-.5,.95]]
  for(let j=0;j<=16;j++)sections.push([.992*(j/16-.5),1])
  sections.push([.5,.95])
  for(let i=0;i<rim.length;i++){
    for(let j=1;j<sections.length;j++){
      const [y,r]=sections[j-1],[h,k]=sections[j]
      const a=ring(i,y,r),b=ring(i+1,y,r),c=ring(i+1,h,k),d=ring(i,h,k)
      emit(a,d,c,a,c,b)
    }
    // Offset the heartwood and taper the growth rings towards
    // the corners. Share the exact bevel boundary with the sides.
    for(const y of [-.5,.5]){
      function end(j,t,shade){
        const [x,,z]=ring(j,y,.95)
        const r=t+(1-t)*t*(1-2*Math.hypot(x,z))
        return [.07+(x-.07)*r,y,-.04+(z+.04)*r,shade]
      }
      const j=y<0?i:i+1,k=y<0?i+1:i
      let a=end(j,.19,.86),b=end(k,.19,.86)
      emit(end(j,0,.62),a,b)
      let dark=true
      for(const t of [.23,.39,.43,.63,.66,.81,.84,1]){
        const shade=dark ? .74 : 1.09
        const c=end(j,t,shade),d=end(k,t,shade)
        emit(a,c,d,a,d,b)
        dark=!dark
        a=c
        b=d
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  return geometry
}

// The first Kartverket segment runs along the P1 edge in basecamp.js.
// Illustrative timber edging on the pedestrian side, clear of the sign.
// Keep the car park, stripes and lodge in their existing map layers.
export function mount({site,at,ground,group,ultraGeometry}){
  if(site!=='preikestolen')return
  const a=at(0),b=at(40)
  const dx=(b.x-a.x)/40,dz=(b.z-a.z)/40
  function point(d,r){
    const x=a.x+d*dx+r*dz,z=a.z+d*dz-r*dx
    return new T.Vector3(x,ground(x,z),z)
  }
  const parts=[]
  const up=new T.Vector3(0,1,0)
  function timber(start,end,w,colour){
    const v=end.clone().sub(start)
    const obj=new T.Object3D()
    obj.position.lerpVectors(start,end,.5)
    obj.scale.set(w,v.length(),w)
    obj.quaternion.setFromUnitVectors(up,v.normalize())
    // Quarter turns vary the exposed grain without moving the square edges.
    obj.rotateY((parts.length*3%4)*Math.PI/2)
    obj.updateMatrix()
    parts.push([obj.matrix,new T.Color(colour)])
  }
  function lift(p,y){return p.clone().addScaledVector(up,y)}
  for(const [start,n] of [[7,5],[21,6]]){
    let last
    for(let i=0;i<n;i++){
      const p=point(start+i*2.45,1.88)
      timber(lift(p,-.25),lift(p,.76),.155,i%2?0x79644a:0x826f56)
      timber(lift(p,.76),lift(p,.773),.156,0xb6a489)
      if(last)timber(lift(last,.55),lift(p,.55),.115,0x907d63)
      if(i===0||i===n-1)timber(lift(p,.63),lift(p,.69),.158,0xe6dfc3)
      last=p
    }
  }
  const edge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:1,vertexColors:true}),parts.length)
  const white=new Float32Array(edge.geometry.attributes.position.count*3).fill(1)
  edge.geometry.setAttribute('color',new T.BufferAttribute(white,3))
  parts.forEach(([matrix,color],i)=>{edge.setMatrixAt(i,matrix);edge.setColorAt(i,color)})
  ultraGeometry(edge,dressedTimber)
  group.add(edge)
  return {dispose(){edge.dispose()}}
}
