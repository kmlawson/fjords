import * as T from '../vendor/three.module.min.js'

// Water masks contain shorelines, not soundings. Estimate shallows from bank distance.
export function mount(ctx){
  const {state:s,root,nb,group,camera,reduced,width,height}=ctx
  const ui=document.createElement('button')
  ui.style.cssText='position:absolute;top:16%;left:50%;transform:translateX(-50%);background:#102f37de;color:white;border:1px solid #ffffff70;padding:10px 14px;pointer-events:auto;font:600 14px system-ui'
  ui.hidden=true
  root.append(ui)
  let phase=0,clock=0,sink=0,depth=0,immersion=0,view
  ui.onclick=()=>{ui.blur();sink=sink===1||depth>.35?-1:1}
  function wet(x,z){
    return x>=1&&x<width&&z>=1&&z<height&&ctx.plantSite.water(x,z)>.55
  }
  function basin(p){
    for(let r=1;r<24;r+=2){
      if(!wet(p.x+r,p.z)||!wet(p.x-r,p.z)||!wet(p.x,p.z+r)||!wet(p.x,p.z-r))return .9+r*.4
    }
    return 11
  }
  return {update(dt){
    const p=s.roam
    const active=p&&!s.fall&&!s.caught&&!s.web?.pull&&!s.web?.anchor&&!s.airborne&&
      wet(p.x,p.z)&&ctx.footing(p,s.d)!=='wood'
    ui.hidden=!active
    if(!active){
      if(view)view.visible=false
      s.swimming=false
      s.diveDepth=s.swimRoll=depth=immersion=0
      sink=0
      return
    }
    if(!s.swimming){s.swimming=true;s.boost=false;phase=0}
    const moving=Math.min(1,Math.hypot(s.move,s.strafe))
    const floor=basin(p)
    if(s.vertical)sink=0
    const vertical=s.vertical||-sink
    depth=T.MathUtils.clamp(depth-vertical*dt*1.85,0,floor-.55)
    if(!depth&&sink<0)sink=0
    immersion=Math.min(1,immersion+dt*3)
    clock+=dt
    const old=phase
    phase+=moving*dt*4.5
    if(Math.floor(phase/Math.PI)!==Math.floor(old/Math.PI))s.stroke=(s.stroke||0)+1
    const bob=reduced?0:.03*Math.sin(clock*2.5)+.046*Math.sin(phase*2)*moving
    s.swimRoll=reduced?0:.038*Math.sin(phase)*moving
    s.swimEye=T.MathUtils.lerp(1.64,.27+bob-depth,immersion)
    s.diveDepth=Math.max(0,-s.swimEye)
    if(!sink&&depth>0&&depth<.38&&!vertical)depth=Math.max(0,depth-dt)
    const text=(s.diveDepth>0?s.diveDepth.toFixed(1)+' m · ':'')+
      (sink===1||depth>.35?(nb?'Til overflaten':'Surface'):(nb?'Dykk':'Dive'))+
      (matchMedia('(pointer:fine)').matches?' · Shift ↓ / Space ↑':'')
    if(ui.textContent!==text)ui.textContent=text
    if(s.diveDepth>0){
      view??=underwater(ctx)
      view.visible=true
      const u=view.material.uniforms
      u.time.value=reduced?0:clock
      u.eye.value.set(p.x,-s.diveDepth,p.z)
      u.floorDepth.value=floor
      u.day.value=1-.96*(s.darkness||0)
      u.lamp.value=Number(!!s.headlamp)
      u.lens.value.set(camera.aspect,Math.tan(camera.fov*Math.PI/360)/camera.zoom)
    }else if(view)view.visible=false
  },dispose(){
    ui.remove()
    if(view){group.remove(view);view.geometry.dispose();view.material.dispose()}
  }}
}

// Reconstruct camera rays so the surface and gravel stay world-locked as the swimmer turns.
function underwater({group,textures}){
  const material=new T.ShaderMaterial({
    uniforms:{eye:{value:new T.Vector3()},lens:{value:new T.Vector2()},time:{value:0},
      day:{value:1},lamp:{value:0},floorDepth:{value:1},bed:{value:textures.mossy_rock||null}},
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 screen;
      void main(){screen=position.xy;gl_Position=vec4(screen,0.,1.);}`,
    fragmentShader:`varying vec2 screen;
      uniform vec2 lens;
      uniform vec3 eye;
      uniform float time,day,lamp,floorDepth;
      uniform sampler2D bed;
      float ripple(vec2 p){
        vec2 swell=sin(p.yx*vec2(1.7,2.3)+time*vec2(.54,-.38));
        p+=.32*swell;
        return sin(dot(p,vec2(4.2,1.6))+time)+sin(dot(p,vec2(-1.3,5.1))-time*.83)
          +.48*sin(dot(p,vec2(7.2,-4.7))+time*1.22);
      }
      void main(){
        vec3 local=normalize(vec3(screen*vec2(lens.x,1.)*lens.y,-1.));
        vec3 ray=local*mat3(viewMatrix);
        bool up=ray.y>0.;
        float travel=(up?-eye.y:floorDepth+eye.y)/max(.001,abs(ray.y));
        vec2 q=eye.xz+ray.xz*min(45.,travel);
        float a=ripple(q);
        float b=ripple(q.yx*1.17+vec2(3.7,-1.8));
        float web=exp(-5.*abs(a))+.62*exp(-6.*abs(b));
        // Red light falls away first on the way down and back to the eye.
        vec3 loss=vec3(.32,.135,.117);
        vec3 deep=vec3(.006,.065,.083)*day*exp(.095*eye.y);
        float beam=lamp*smoothstep(.87,.995,-local.z);
        vec3 sun=normalize(vec3(.38,1.,-.28));
        float facing=max(0.,dot(ray,sun));
        vec3 color;
        if(up){
          vec3 normal=normalize(vec3(.065*a,1.,.055*b));
          float windowLight=smoothstep(.64,.69,dot(ray,normal));
          float glint=pow(max(0.,dot(sun,normalize(ray+.63*(normal-vec3(0.,1.,0.))))),160.);
          vec3 sky=vec3(.45,.78,.88)*(.84+.08*a+.16*web)+vec3(1.,.94,.72)*glint;
          color=mix(vec3(.02,.14,.15)*(.88+.14*b),sky,windowLight)*day;
        }else{
          vec3 rock=texture2D(bed,q/2.8).rgb;
          rock*=.74+texture2D(bed,vec2(q.y,-q.x)/.81).rgb;
          vec3 ambient=vec3(.69,.94,.84)*day*exp(-loss*floorDepth)*(.85+.95*web);
          color=(rock+.027)*(ambient+vec3(1.,.88,.6)*beam/(1.+.065*travel*travel));
        }
        vec3 transmission=exp(-loss*travel);
        color=mix(deep*(1.+.85*pow(facing,8.)),color,transmission);
        color+=vec3(.018,.05,.057)*beam;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.frustumCulled=false
  mesh.renderOrder=9999
  group.add(mesh)
  return mesh
}
