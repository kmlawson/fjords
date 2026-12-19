// Keep w12's sphere, fog colour, seeded noise, and reduced-motion clock.
// A shallow curved cloud deck limits foreshortening at the horizon.
const cloudDeck=`
  uniform bool ultraClouds;
  float skySample(vec2 uv){
    vec2 pixel=uv*128.-.5;
    return texture2D(noiseMap,(floor(pixel)+smoothstep(0.,1.,fract(pixel))+.5)/128.).r;
  }
  float skyLayer(vec2 p){
    mat2 turn=mat2(1.68,1.26,-1.26,1.68);
    float density=.50*skySample(p);
    p=turn*p;
    density+=.27*skySample(p);
    p=turn*p;
    density+=.15*skySample(p);
    return density+.08*skySample(turn*p);
  }
  void main(){
    vec3 d=normalize(ray);
    float h=max(0.,d.y);
    vec2 deck=2.*d.xz/(h+sqrt(h*h+.12));
    vec2 p=deck*.005+vec2(.19+drift,.37);
    float veil=skyLayer(p*1.63+vec2(.28-drift,.11));
    vec2 warped=p+vec2(.004,-.005)*(veil-.5);
    float bank=skyLayer(warped);
    vec3 sunDir=normalize(vec3(4.,7.,3.));
    float relief=0.;
    float wisps=0.;
    if(ultraClouds){
      vec2 fine=warped*19.45;
      bank+=.084*(skySample(fine)-.5)+.042*(skySample(fine*2.1)-.5);
      // Compare density toward the sun to reveal illuminated edges.
      relief=bank-skyLayer(warped+.0025*sunDir.xz);
      vec2 streak=p*vec2(4.,24.)+vec2(-drift,veil*.08);
      wisps=smoothstep(.49,.81,skySample(streak)*.68+.32*skySample(streak*2.3));
    }
    float depth=smoothstep(.29,.74,bank+.12*(veil-.5));
    float light=max(0.,dot(d,sunDir));
    vec3 thin=mix(vec3(.33,.47,.64),vec3(.82,.855,.90),smoothstep(.16,.63,veil));
    vec3 base=mix(vec3(.515,.57,.64),vec3(.155,.19,.245),depth);
    vec3 sky=mix(thin,base,smoothstep(.31,.64,bank));
    sky+=vec3(1.,.91,.79)*pow(light,7.)*(.37-.31*depth);
    if(ultraClouds){
      // Use the sunward density already sampled for relief to shade
      // sheltered folds. Thin edges transmit more light than thick cores.
      float cover=smoothstep(.29,.56,bank);
      float shelter=smoothstep(.36,.72,bank-relief);
      float transmission=exp2(-3.6*depth/max(.46,h));
      float rim=cover*transmission*(1.-shelter);
      sky*=1.-vec3(.18,.14,.09)*shelter*cover;
      sky+=vec3(1.,.94,.84)*(.52*relief*cover+rim*(.25+.68*pow(light,12.)));
      sky=mix(sky,vec3(.88,.91,.96),.16*wisps*transmission);
    }
    sky=mix(haze,sky,smoothstep(0.,.29,h));
  `

export function mount(ctx){
  const {group}=ctx
  const m=group.children.find(({material:m})=>m?.uniforms?.noiseMap && m.uniforms.drift)?.material
  if(!m)return
  const original=m.fragmentShader
  const start=original.indexOf('float cloud(')
  const end=original.indexOf('gl_FragColor=vec4(sky,1.);',start)
  if(start<0||end<0)return
  const detail=m.uniforms.ultraClouds={value:ctx.state?.quality===3}
  ctx.onQuality?.(tier=>{detail.value=tier===3})
  m.fragmentShader=original.slice(0,start)+cloudDeck+original.slice(end)
  m.needsUpdate=true
  return {dispose(){
    delete m.uniforms.ultraClouds
    m.fragmentShader=original
    m.needsUpdate=true
  }}
}
