import * as T from '../vendor/three.module.min.js'

// Shape reference https://www.fjordnorway.com/en/see-and-do/manafossen-and-friluftsgarden-man
// Kartverket NHM DTM, with an illustrative recessed wall behind the free fall.
export async function mana(land,region,height,time,draw){
  const data=new Uint16Array(await (await fetch('./atlas/mana.bin')).arrayBuffer())
  if(data.length!==151*151)throw Error('Månafossen DTM')
  const g=new T.PlaneGeometry(.15,.15,150,150)
  const {position,uv}=g.attributes
  g.setAttribute('nearBore',new T.BufferAttribute(new Uint8Array(position.count),1))
  for(let j=0,k=0;j<=150;j++)for(let i=0;i<=150;i++,k++){
    const x=i+20050,z=j+28750
    const weight=T.MathUtils.smoothstep(Math.min(i,j,150-i,150-j),0,22)
    const ravine=1-T.MathUtils.smoothstep(Math.abs(z-28847),6,22)
    const basin=1-T.MathUtils.smoothstep(Math.hypot(x-20122,z-28847),11,22)
    let y=data[k]/20
    y=T.MathUtils.lerp(y,175+92*T.MathUtils.smoothstep(x,20143,20149),ravine*(1-T.MathUtils.smoothstep(Math.abs(x-20139),12,26)))
    // Jointed ledges broken up along the sides of the gully.
    const broken=Math.sin(x*.6+z*.51)*1.25+Math.cos(x*.36-z*.87)*.7+Math.sin(z*.23)*1.5
    y+=broken*(1-ravine)
    y=T.MathUtils.lerp(y,174.7,basin)
    position.setXYZ(k,x/1000-22.5,T.MathUtils.lerp(height(x,z),y,weight)/1000,z/1000-19)
    uv.setXY(k,x/45000,1-z/38000)
  }
  g.computeVertexNormals()
  const tile=new T.Mesh(g,land.material)
  // Both the whole-map mesh and its culling tiles share these indices.
  const index=land.geometry.index
  for(let i=0;i<index.count;i+=6){
    const a=index.array[i],x=a%901,z=Math.floor(a/901)
    if(x>=401&&x<404&&z>=575&&z<578)index.array.fill(a,i,i+6)
  }
  index.needsUpdate=true
  land.add(tile)
  land.userData.mana=tile
  const fall=new T.Group()
  fall.position.set(20135,175,28847)
  region.add(fall)
  const rand=i=>Math.sin(i*76.37)*.5+.5
  // A coherent lip accelerates into separating filaments and a broad spray foot.
  const curtain=new T.PlaneGeometry(1,1,14,80)
  const pos=curtain.attributes.position
  for(let j=0,k=0;j<=80;j++)for(let i=0;i<=14;i++,k++){
    const t=j/80,w=i/7-1
    pos.setXYZ(k,16-28*t+.9*Math.sin(w*7+t*6)+.6*rand(k),92-93*t*t,w*(3.5+t*t*6)+Math.sin(5*t)*1.4)
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:time},
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;uniform float clock;
    void main(){
      float t=1.-st.y,u=st.x*2.-1.;
      float travel=clock*1.6-t*7.;
      float w=u+.055*sin(t*18.+travel*2.)+.022*sin(74.*u+travel);
      float thread=.5+.26*sin(w*44.+sin(travel*3.))+.18*sin(89.*w+travel*6.);
      float alpha=1.-smoothstep(.32,.98,abs(w)+.31*(1.-thread));
      gl_FragColor=vec4(mix(vec3(.54,.71,.8),vec3(.99),thread+.16),alpha*(.98-.3*t*thread));
    }`})
  fall.add(new T.Mesh(curtain,mat))
  const pool=new T.Mesh(new T.CircleGeometry(11,44),new T.ShaderMaterial({
    uniforms:{clock:time},transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;uniform float clock;void main(){
      float a=atan(st.x,st.y),d=length(st)+.05*sin(7.*a)+.04*cos(13.*a);
      float foam=1.-smoothstep(.05,.76,d+.06*sin(37.*d-clock*4.+sin(a*9.)));
      gl_FragColor=vec4(mix(vec3(.14,.31,.3),vec3(.8,.92,.95),foam),1.-smoothstep(.71,1.,d));
    }`
  }))
  pool.rotation.x=-Math.PI/2
  pool.position.x=-13
  fall.add(pool)
  const seeds=new Float32Array(420*3)
  for(let i=0;i<seeds.length;i++)seeds[i]=rand(i*3.27)
  const mist=new T.BufferGeometry()
  mist.setAttribute('position',new T.BufferAttribute(seeds,3))
  const cloud=new T.Points(mist,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:time},
    vertexShader:`uniform float clock;varying float opacity;
    void main(){
      float t=fract(position.x+.48*clock),a=position.y*6.283;
      vec3 p=vec3(-12.,.4,0.)+vec3(cos(a),0.,sin(a))*(2.+9.*t)*position.z;
      p.y+=t*(1.-t)*32.*position.z;
      opacity=(1.-t)*.085;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(420.*projectionMatrix[1][1],2.,72.);
    }`,
    fragmentShader:'varying float opacity;void main(){gl_FragColor=vec4(.93,.98,1.,opacity*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}'
  }))
  cloud.frustumCulled=false
  fall.add(cloud)
  draw()
  return fall
}
