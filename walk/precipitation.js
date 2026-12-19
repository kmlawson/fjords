import * as T from '../vendor/three.module.min.js'

// World coordinates are kilometres in the scene, metres inside the walk.
// The particle diameter is in pixels, independently bounded at the near plane.
export function precipitation({camera,group,state,ground,at,reduced,onQuality}){
  const time={value:0},snow={value:0},light={value:1}
  const points=new T.BufferGeometry()
  const seeds=new Float32Array(9200*3)
  for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
  points.setAttribute('position',new T.BufferAttribute(seeds,3))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time,snow,light},
    vertexShader:`
      uniform float time,snow;
      varying float opacity;
      #ifdef ULTRA_WEATHER
        varying float detail,tilt;
      #endif
      varying vec2 axis;
      void main(){
        float seed=fract(position.x*719.+position.z*161.);
        vec3 eye=cameraPosition*1000.;
        float t=time+seed*3.;
        vec3 velocity=mix(vec3(1.7,-9.8-seed*3.,.4),vec3(.65,-.65-seed*.75,.2),snow);
        vec3 motion=velocity*t;
        motion.xz+=snow*vec2(sin(t*1.6),cos(t*1.17))*.32;
        #ifdef ULTRA_WEATHER
          float phase=position.y*6.283+t*(.8+.9*seed);
          // A shared gust bends nearby trails together. Match the projected
          // streak to the derivative of the lateral displacement.
          float gust=time*1.13+position.y*.55;
          vec2 wind=vec2(.46,-.21)*(.7+.3*seed);
          motion.xz+=wind*sin(gust)+snow*.14*vec2(cos(phase),sin(phase));
          velocity.xz+=wind*1.13*cos(gust);
          if(snow>.5){
            // An eddy rolls through the column. Light flakes respond most.
            float roll=time*.74+position.y*6.283;
            motion.xz+=vec2(.54,.28)*sin(roll)*(1.-.55*seed);
            motion.y+=.19*cos(roll)+.075*sin(phase);
          }
        #endif
        vec3 size=vec3(21.,15.,21.);
        vec3 p=mod(position*size+motion-eye+size*.5,size)-size*.5;
        vec3 v=mat3(viewMatrix)*p;
        float d=max(.1,-v.z);
        gl_Position=projectionMatrix*vec4(v*.001,1.);
        vec3 flow=mat3(viewMatrix)*velocity;
        axis=normalize(flow.xy+v.xy*flow.z/d+vec2(.0001));
        opacity=smoothstep(.55,1.6,d)*(1.-smoothstep(6.,10.,length(p)))*(.48+.52*seed);
        gl_PointSize=mix(clamp((65.+45.*seed)/d,5.,32.),clamp((9.+10.*seed)/d,1.6,6.),snow);
        #ifdef ULTRA_WEATHER
          detail=0.;
          tilt=1.;
          if(snow>.5){
            axis=vec2(cos(phase),sin(phase));
            tilt=1.+.52*abs(sin(phase*.73));
            gl_PointSize=clamp((11.+18.*seed)/d,2.,10.);
            // Defocus flakes passing close to the eye and soften the
            // vertical wrap before they reappear above the camera.
            float blur=1.-smoothstep(1.,3.6,d);
            detail=smoothstep(3.,8.,gl_PointSize)*(1.-blur);
            gl_PointSize*=1.+.45*blur;
            opacity*=(1.-.5*blur)*(1.-smoothstep(6.,7.5,abs(p.y)));
            opacity*=.76+.24/tilt;
          }else{
            // Shorten trails seen end-on and soften fine, distant rain.
            float projected=length(flow.xy+v.xy*flow.z/d);
            gl_PointSize*=mix(.53,1.,smoothstep(0.,11.,projected))*(.78+.22*position.y);
            tilt=max(.078+.032*seed,1.15/gl_PointSize);
            opacity*=.72+.26*position.y;
          }
        #endif
      }`,
    fragmentShader:`
      uniform float snow,light;
      varying vec2 axis;
      varying float opacity;
      #ifdef ULTRA_WEATHER
        varying float detail,tilt;
      #endif
      void main(){
        vec2 q=(gl_PointCoord-.5)*vec2(2.,-2.);
        float s=dot(q,axis);
        float w=abs(dot(q,vec2(-axis.y,axis.x)));
        float streak=(1.-smoothstep(.0,.105,w))*(1.-s*s);
        float flake=1.-smoothstep(.02,.93,dot(q,q));
        #ifdef ULTRA_WEATHER
          if(snow<.5){
            float width=tilt*(.88+.18*s);
            streak=(1.-smoothstep(0.,width,w))*max(0.,1.-s*s)*(.88+.22*s);
          }
          // Fold into six soft tips only where the sprite can resolve them.
          if(detail>0.){
            vec2 f=vec2(abs(s),w*tilt);
            float tip=max(f.x,dot(f,vec2(.5,.8660254)));
            float side=sqrt(max(0.,dot(f,f)-tip*tip));
            float crystal=(1.-smoothstep(.04,.38,side))*(1.-smoothstep(.32,.98,tip));
            float core=1.-smoothstep(.0,.16,dot(f,f));
            flake=mix(flake,max(core,crystal),detail*.84);
          }
        #endif
        float a=mix(.39*streak,.83*flake,snow)*opacity;
        if(a<.005)discard;
        gl_FragColor=vec4(vec3(.81,.89,.97)*light,a);
        #include <colorspace_fragment>
      }`
  })
  const drops=new T.Points(points,material)
  drops.frustumCulled=false
  drops.renderOrder=4
  group.add(drops)
  // Independent short, fading impact crowns on the sampled ground.
  const geo=new T.PlaneGeometry(.13,.13)
  geo.rotateX(-Math.PI/2)
  const spray=new T.InstancedMesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time,light},
    vertexShader:`
      uniform float time;
      varying float age;
      #ifdef ULTRA_WEATHER
        varying float impact;
      #endif
      varying vec2 coord;
      void main(){
        coord=uv*2.-1.;
        age=fract(time*2.3+float(gl_InstanceID)*.618034);
        vec3 local=position;
        #ifdef ULTRA_WEATHER
          float id=float(gl_InstanceID);
          float cycle=time*(1.8+fract(id*.414214))+id*.618034;
          age=fract(cycle);
          impact=fract(id*.754878+floor(cycle)*.381966);
          local.xz*=.68+.55*impact;
          // Shift successive impacts along the local ground plane.
          local.xz+=.32*(fract(vec2(.56984,.43829)*floor(cycle)+id*.27183)-.5);
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(local,1.);
      }`,
    fragmentShader:`
      uniform float light;
      varying float age;
      #ifdef ULTRA_WEATHER
        varying float impact;
      #endif
      varying vec2 coord;
      void main(){
        float a=(1.-smoothstep(.025,.14,abs(length(coord)-age*1.7)))*max(0.,1.-age*2.);
        #ifdef ULTRA_WEATHER
          float r=length(coord);
          vec2 n=coord/max(.001,r);
          vec2 twice=vec2(n.x*n.x-n.y*n.y,2.*n.x*n.y);
          float crest=dot(twice,vec2(twice.x,-twice.y))*.5+.5;
          float bead=1.-smoothstep(.025,.105,abs(r-age*2.-.09*impact));
          a=a*(.68+.32*crest)+bead*crest*crest*max(0.,1.-age*3.);
        #endif
        gl_FragColor=vec4(vec3(.8,.87,.91)*light,a*.42);
        #include <colorspace_fragment>
      }`
  }),510)
  spray.frustumCulled=false
  group.add(spray)
  onQuality?.(tier=>{
    for(const shader of [material,spray.material]){
      if(!!shader.defines.ULTRA_WEATHER===(tier===3))continue
      if(tier===3)shader.defines.ULTRA_WEATHER=1
      else delete shader.defines.ULTRA_WEATHER
      shader.needsUpdate=true
    }
  })
  let x=-1,z=-1
  const tmp=new T.Object3D()
  // Signed density crosses zero between rain and snow. The fixed seed
  // order lets individual particles enter and leave without reshuffling.
  let prepared=0
  return (mix,brightness)=>{
    const count=Math.round(Math.abs(mix.drops))
    points.setDrawRange(0,count)
    spray.count=Math.round(Math.min(mix.spray,Math.max(0,mix.drops)*.06))
    drops.visible=!reduced&&count>0
    spray.visible=drops.visible&&spray.count>0
    if(!drops.visible)return
    time.value=state.time
    light.value=brightness
    snow.value=Number(mix.drops<0)
    if(!spray.visible)return
    const p=state.roam||at(state.d)
    if(!prepared||Math.hypot(x-p.x,z-p.z)>=2){prepared=0;x=p.x;z=p.z}
    if(spray.count<=prepared)return
    for(let i=prepared;i<spray.count;i++){
      const a=x+14*(seeds[i*3]-.5),b=z+14*(seeds[i*3+1]-.5)
      tmp.position.set(a,ground(a,b)+.023,b)
      tmp.rotation.set(Math.atan((ground(a,b-.2)-ground(a,b+.2))/.4),0,Math.atan((ground(a+.2,b)-ground(a-.2,b))/.4))
      tmp.updateMatrix()
      spray.setMatrixAt(i,tmp.matrix)
    }
    prepared=spray.count
    spray.instanceMatrix.needsUpdate=true
  }
}
