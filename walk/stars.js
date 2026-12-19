import * as T from '../vendor/three.module.min.js'

import {catalog} from './star-data.js'

const rad=Math.PI/180
// J2000 equatorial unit vectors to the walk's east, up, south axes.
// https://aa.usno.navy.mil/faq/alt_az and https://aa.usno.navy.mil/faq/GAST
export function horizon(instant,lat,lon){
  const days=instant.getTime()/86400000-10957.5
  const t=days/36525,arc=t*rad/3600
  const lst=(280.46061837+360.98564736629*days+.000387933*t*t+lon)*rad
  const a=Math.sin(lst),b=Math.cos(lst),s=Math.sin(lat*rad),c=Math.cos(lat*rad)
  const local=new T.Matrix3().set(-a,b,0,c*b,c*a,s,s*b,s*a,-c)
  // Precess the catalogue to the selected year before rotating with Earth.
  const zeta=(2306.2181+.30188*t+.017998*t*t)*arc
  const z=(2306.2181+1.09468*t+.018203*t*t)*arc
  const theta=(2004.3109-.42665*t-.041833*t*t)*arc
  const precession=new T.Matrix4().makeRotationZ(z)
    .multiply(new T.Matrix4().makeRotationY(-theta))
    .multiply(new T.Matrix4().makeRotationZ(zeta))
  return local.multiply(new T.Matrix3().setFromMatrix4(precession))
}

export function stars(group,sky,coords,state){
  const directions=[],photometry=[]
  for(const [ra,dec,mag,bv] of catalog){
    const r=Math.cos(dec*rad)
    directions.push(r*Math.cos(ra*rad),r*Math.sin(ra*rad),Math.sin(dec*rad))
    photometry.push(mag,bv)
  }
  const rotation={value:new T.Matrix3()}
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(directions,3))
  geometry.setAttribute('photometry',new T.Float32BufferAttribute(photometry,2))
  const strength={value:0}
  const field=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{strength,rotation,seconds:{value:0}},
    vertexShader:`
      uniform mat3 rotation;
      uniform float seconds;
      attribute vec2 photometry;
      varying vec3 tint;
      void main(){
        vec3 local=rotation*position;
        vec3 d=mat3(viewMatrix)*local;
        gl_Position=projectionMatrix*vec4(d*48.,1.);
        float b=clamp(exp2((1.5-photometry.x)*.65),.045,1.4);
        float scale=clamp(projectionMatrix[1][1],1.,2.);
        gl_PointSize=scale*(1.38+2.18*b);
        // Stable phases per catalogue direction, with more shimmer low in the sky.
        float seed=fract(dot(position,vec3(127.1,311.7,74.7)));
        float phase=seed*6.283185;
        float wave=.65*sin(phase+seconds*(2.2+seed*3.1))
                  +.35*sin(phase*13.+seconds*(7.8-seed*2.5));
        float sparkle=1.+wave*mix(.18,.075,smoothstep(.05,.8,local.y));
        float bv=photometry.y;
        vec3 color=mix(vec3(.66,.81,1.),vec3(1.),smoothstep(-.3,.42,bv));
        color=mix(color,vec3(1.,.76,.55),smoothstep(.42,1.7,bv));
        tint=color*(.16+1.08*b)*sparkle*smoothstep(0.,.18,local.y);
      }`,
    fragmentShader:`
      varying vec3 tint;
      uniform float strength;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(tint,strength*exp(-3.6*dot(p,p)));
      }`
  }))
  // The walk clock stays still with reduced motion enabled.
  field.onBeforeRender=()=>{field.material.uniforms.seconds.value=state.time}
  field.frustumCulled=false
  field.renderOrder=sky.renderOrder+1
  group.add(field)
  return (value,instant)=>{
    field.visible=value>.001
    strength.value=value
    if(field.visible)rotation.value=horizon(instant,...coords)
  }
}
