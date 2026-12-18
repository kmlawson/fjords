import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js'

// Subdivide the source centrelines at every grid and triangle boundary.
// Adjacent vertices then lie on one terrain plane, even on a steep incline.
function drape(mesh,lines,hiking){
  const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
  const [west,north]=origin(mesh)
  const cell=width*1000/w
  const heights=mesh.geometry.attributes.position
  const starts=[],ends=[],styles=[]
  function vertex(x,y){
    const i=Math.max(0,Math.min(w-1,Math.floor(x))),j=Math.max(0,Math.min(h-1,Math.floor(y)))
    const fx=x-i,fy=y-j,k=j*(w+1)+i
    const a=heights.getY(k),b=heights.getY(k+1),c=heights.getY(k+w+1),d=heights.getY(k+w+2)
    return [x*cell/1000-width/2,a+fx*(b-a)+fy*(c-a)+Math.max(0,fx+fy-1)*(a-b-c+d),y*cell/1000-height/2]
  }
  for(const record of lines){
    const [kind,,,points,rgb]=hiking?['path','',false,record]:record
    const stroke=hiking?1.05:({primary:1.65,secondary:1.5,tertiary:1.4,track:1.1,service:1.15})[kind]||1.3
    const color=hiking?new T.Color('#ffae48'):new T.Color().setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,T.SRGBColorSpace)
    for(let k=2;k<points.length;k+=2){
      const x=(points[k-2]-west*1000)/cell,y=(points[k-1]-north*1000)/cell
      const dx=(points[k]-points[k-2])/cell,dy=(points[k+1]-points[k-1])/cell
      if((!dx&&!dy)||Math.min(x,x+dx)>w||Math.max(x,x+dx)<0||Math.min(y,y+dy)>h||Math.max(y,y+dy)<0)continue
      const cuts=[0,1]
      function split(a,b){
        for(let n=Math.floor(Math.min(a,a+b))+1;n<Math.max(a,a+b);n++)cuts.push((n-a)/b)
      }
      split(x,dx);split(y,dy);split(x+y,dx+dy)
      cuts.sort((a,b)=>a-b)
      for(let j=1;j<cuts.length;j++){
        const t=cuts[j-1],u=cuts[j],mid=(t+u)/2
        if(u-t<1e-7||x+dx*mid<0||x+dx*mid>w||y+dy*mid<0||y+dy*mid>h)continue
        starts.push(...vertex(x+dx*t,y+dy*t))
        ends.push(...vertex(x+dx*u,y+dy*u))
        styles.push(color.r,color.g,color.b,stroke)
      }
    }
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  for(const [name,data,size] of [['startPoint',starts,3],['endPoint',ends,3],['styleInfo',styles,4]])
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),size))
  geo.instanceCount=starts.length/3
  return geo
}

function lineLayer(hiking){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{viewport:{value:new T.Vector2()},},
    vertexShader:`
    attribute vec3 startPoint,endPoint;
    attribute vec4 styleInfo;
    uniform vec2 viewport;
    varying vec4 style;
    varying vec2 distancePx;
    varying float lengthPx;
    void main(){
      vec4 a=projectionMatrix*modelViewMatrix*vec4(startPoint,1.);
      vec4 b=projectionMatrix*modelViewMatrix*vec4(endPoint,1.);
      vec2 dir=(b.xy-a.xy)*viewport*.5;
      lengthPx=length(dir);
      dir/=max(lengthPx,.00001);
      float pad=styleInfo.w*.5+.7;
      vec2 shift=vec2(position.x*2.-1.,position.y)*pad;
      distancePx=vec2(lengthPx*position.x,0.)+shift;
      gl_Position=mix(a,b,position.x);
      gl_Position.xy+=(dir*shift.x+vec2(-dir.y,dir.x)*shift.y)*2./viewport;
      gl_Position.z-=clamp(.9/(projectionMatrix[0][0]*viewport.x),.00006,.012)*.012;
      style=styleInfo;
    }`,
    fragmentShader:`
    varying vec4 style;
    varying vec2 distancePx;
    varying float lengthPx;
    void main(){
      float d=length(vec2(distancePx.x-clamp(distancePx.x,0.,lengthPx),distancePx.y));
      float alpha=1.-smoothstep(style.w*.5-.42,style.w*.5+.43,d);
      if(alpha<.01)discard;
      vec3 ink=style.rgb;
      gl_FragColor=vec4(ink,alpha*.93);
      #include <colorspace_fragment>
    }`
  })
  material.forceSinglePass=true
  const line=new T.Mesh(new T.InstancedBufferGeometry(),material)
  line.frustumCulled=false
  line.renderOrder=hiking?4:3
  line.visible=false
  return line
}

export function roads(scene,draw,done){
  const layers=['roads','trails'].map(id=>{
    const toggle=document.querySelector('#'+id),hiking=id==='trails'
    const line=lineLayer(hiking)
    scene.add(line)
    const state={line,toggle,hiking,cache:new WeakMap()}
    toggle.onchange=async()=>{
      if(toggle.checked&&!state.data&&!state.pending){
        state.pending=true
        try{
          const response=await fetch('./'+id+'.json?v=2')
          if(!response.ok)throw Error(response.status)
          const data=await response.json()
          state.data=hiking?data:data.lines
        }catch(err){
          toggle.checked=false
          console.error(err)
          alert('Could not load layer · Kunne ikke laste kartlaget')
        }finally{state.pending=false}
      }
      draw()
    }
    if(toggle.checked)queueMicrotask(()=>toggle.onchange().finally(hiking?()=>{}:done))
    else if(!hiking)done()
    return state
  })
  const modeled=new WeakMap()
  return {update(mesh,bridge){
    for(const {line,toggle,hiking,data,cache} of layers){
      line.visible=!!data&&toggle.checked
      if(!hiking)document.querySelector('#osm').hidden=!line.visible
      if(!line.visible)continue
      const useDeck=bridge&&!hiking
      const active=useDeck?modeled:cache
      if(!active.has(mesh)){
        const lines=useDeck?data.filter(([, , ,p])=>!(p[0]===3799&&p[1]===20637&&p[2]===3812)):data
        const geometry=drape(mesh,lines,hiking)
        active.set(mesh,geometry)
        mesh.geometry.addEventListener('dispose',()=>geometry.dispose())
      }
      line.geometry=active.get(mesh)
      line.scale.y=mesh.scale.y
      line.material.uniforms.viewport.value.set(innerWidth,innerHeight)
    }
  }}
}
