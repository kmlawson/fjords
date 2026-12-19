import * as T from '../vendor/three.module.min.js'

// Positions and initial velocities are in the walk group's metre coordinates.
export function splash({group,reduced,onQuality}){
  const pool=new T.Group()
  group.add(pool)
  let crown
  if(!reduced)onQuality?.(tier=>{
    if(tier===3&&!crown){
      crown=new T.Mesh(new T.PlaneGeometry(1,1,256,10),new T.ShaderMaterial({
        transparent:true,side:T.DoubleSide,depthWrite:false,
        uniforms:{age:{value:0},power:{value:1}},
        vertexShader:`uniform float age,power;
        varying vec4 sheet;
        void main(){
          float a=uv.x*6.2831853, v=uv.y;
          vec2 dir=vec2(cos(a),sin(a));
          float wave=sin(11.*a+1.4*sin(5.*a))*.5+.5;
          float crest=pow(wave,3.)*(.68+.32*cos(17.*a));
          float speed=3.6+2.1*crest+.35*sin(23.*a);
          float h=max(0.,age*(speed*power-4.905*age));
          float r=.24+power*age*(2.3+v*v*(1.2+.55*crest)+.14*sin(9.*a));
          vec4 eye=modelViewMatrix*vec4(dir.x*r,v*h,dir.y*r,1.);
          // The flared sheet reflects more sky when viewed edge-on.
          float slope=2.*v*power*age*(1.2+.55*crest);
          vec3 n=normalize(normalMatrix*vec3(dir.x*h,-slope-.0001,dir.y*h));
          float grazing=1.-abs(dot(n,normalize(eye.xyz)));
          sheet=vec4(v,h,a,grazing*grazing);
          gl_Position=projectionMatrix*eye;
        }`,
        fragmentShader:`varying vec4 sheet;
        uniform float age,power;
        void main(){
          float v=sheet.x,a=sheet.z;
          // Stretch channels into the rising water and tear holes as it falls.
          float phase=37.*a+1.6*sin(13.*a+v*4.-age*6.);
          float film=.5+.29*sin(phase)+.21*cos(63.*a-9.*v+age*4.);
          float tear=smoothstep(.21,.87,age/power)*smoothstep(.05,.75,v);
          float cover=smoothstep(.45*tear-.13,.45*tear+.04,film);
          float rim=smoothstep(.95-.13*film,1.,v);
          float foam=clamp(rim+.45*sheet.w+.28*film*film,0.,1.);
          float alpha=smoothstep(0.,.16,sheet.y)*cover*(.09+.59*foam+.18*(1.-v));
          gl_FragColor=vec4(mix(vec3(.21,.48,.56),vec3(.88,.98,1.),foam),alpha);
          #include <colorspace_fragment>
        }`
      }))
      crown.frustumCulled=false
      crown.visible=false
      pool.add(crown)
    }else if(tier!==3&&crown){
      pool.remove(crown)
      crown.geometry.dispose()
      crown.material.dispose()
      crown=null
    }
  })
  const count=580,drop=new T.Matrix4()
  const spray=new T.InstancedMesh(new T.PlaneGeometry(2,2),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 st; varying float visibility;
      void main(){
        st=uv*2.-1.;
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        visibility=smoothstep(.00023,.00075,-center.z);
        // Project the tangent of the flight path, including motion toward the eye.
        float scale=length(modelMatrix[0].xyz);
        vec3 velocity=mat3(modelViewMatrix)*instanceMatrix[2].xyz;
        vec2 tangent=velocity.xy+center.xy*velocity.z/max(-center.z,.0001);
        float speed=length(tangent);
        vec2 axis=speed>1e-8?tangent/speed:vec2(0.,1.);
        float radius=scale*instanceMatrix[0].x;
        float streak=min(3.*radius,.005*speed);
        center.xy+=vec2(axis.y,-axis.x)*position.x*radius+axis*position.y*(radius+streak);
        gl_Position=projectionMatrix*center;
      }`,
      fragmentShader:`varying vec2 st; varying float visibility;
      void main(){
        float r=length(st);
        float spec=1.-smoothstep(.02,.45,length(st-vec2(-.17,.23)));
        float alpha=(1.-smoothstep(.05,1.,r))*(.50+.42*spec);
        gl_FragColor=vec4(mix(vec3(.53,.83,.91),vec3(1.),spec),alpha*visibility);
        #include <colorspace_fragment>
      }`
    }),count)
  spray.frustumCulled=false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  pool.add(spray)
  const rings=[0,1,2].map(()=>{
    const mesh=new T.Mesh(new T.RingGeometry(.79,1,192),new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{opacity:{value:0}},
      vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        float a=atan(p.y,p.x);
        vec3 v=position*(1.+.027*sin(a*13.)+.013*cos(a*31.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
      fragmentShader:`varying vec2 p;uniform float opacity;
      void main(){
        float r=length(p);
        float edge=smoothstep(.79,.87,r)*(1.-smoothstep(.91,1.,r));
        float foam=.5+.26*sin(p.x*38.+sin(p.y*51.))+.24*sin(p.y*82.+p.x*17.);
        gl_FragColor=vec4(.72,.92,1.,opacity*edge*foam*(.62+.38*sin(r*119.+foam*3.)));
        #include <colorspace_fragment>
      }`
    }))
    mesh.rotation.x=-Math.PI/2
    pool.add(mesh)
    return mesh
  })
  const drops=Array.from({length:count},(_,i)=>{
    const a=i*2.39996
    return {x:Math.cos(a),z:Math.sin(a),speed:1.2+Math.random()*3.3,
      up:2+Math.random()*6.2,size:.006+Math.random()**3*.031,lag:Math.random()*.14}
  })
  pool.visible=false
  return (f,t)=>{
    pool.visible=f?.landed==='water'&&!f.restored&&t<1.8
    if(!pool.visible)return
    const power=.48+.52*Math.min(1,Math.abs(f.down)/32)
    if(crown){
      crown.visible=t>0&&t<1.24*power
      crown.material.uniforms.age.value=t
      crown.material.uniforms.power.value=power
    }
    pool.position.set(f.x,.06,f.z)
    rings.forEach((ring,i)=>{
      const age=t-i*.105
      ring.visible=age>0
      ring.position.y=.018*i
      ring.scale.setScalar(power*(.38+3.6*Math.max(0,age)**.75))
      ring.material.uniforms.opacity.value=.82*(1-T.MathUtils.smoothstep(age,.05,1.55))
    })
    spray.count=0
    if(!reduced)for(const d of drops){
      const age=t-d.lag
      if(age<=0)continue
      // Linear air drag slows fine spray faster than large beads.
      const drag=.009/d.size, decay=Math.exp(-drag*age)
      const travel=(1-decay)/drag, terminal=9.81/drag
      const h=(power*d.up+terminal)*travel-terminal*age
      if(h<=0)continue
      const radius=.24+power*d.speed*travel
      const radial=power*d.speed*decay, vertical=power*d.up*decay-9.81*travel
      const size=d.size*power*T.MathUtils.smoothstep(h,0,.06)
      // Pack velocity in the unused third column of the billboard transform.
      drop.set(size,0,radial*d.x,radius*d.x,
               0,size,vertical,h,
               0,0,radial*d.z,radius*d.z,
               0,0,0,1)
      spray.setMatrixAt(spray.count++,drop)
    }
    spray.instanceMatrix.needsUpdate=true
  }
}
