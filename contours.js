import * as T from './vendor/three.module.min.js'
// Use the ground span rather than raw camera zoom, which resets for close-ups.
function fade(camera){
  const span=(camera.right-camera.left)/camera.zoom
  return T.MathUtils.smoothstep(Math.log2(span),-3,4.5)
}

// Evaluate elevations in local metres, before the display exaggeration transform.
export function contours(draw,camera){
  const toggle=document.querySelector('#contours')
  const interval=document.querySelector('#interval')
  const spacing={value:0}
  function update(on){
    toggle.setAttribute('aria-pressed',String(on))
    spacing.value=on?Number(interval.value):0
    draw()
  }
  toggle.onclick=()=>update(!spacing.value)
  interval.onchange=()=>update(true)
  return (shader,regional)=>{
    shader.uniforms.contourStep=spacing
    shader.uniforms.contourFade={get value(){return .48+.52*fade(camera)}}
    shader.uniforms.lineScale={value:Math.min(2,devicePixelRatio)}
    shader.vertexShader='varying float elevationM;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nelevationM=position.y*1000.;')
    shader.fragmentShader='varying float elevationM; uniform float contourStep,lineScale,contourFade;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      if(contourStep>0.){
        float level=elevationM/contourStep;
        float band=floor(level+.5);
        float slope=fwidth(level);
        float major=1.-step(.5,mod(band,5.));
        float thickness=mix(.56,.94,major)*lineScale;
        float dist=abs(level-band)/max(.000001,slope);
        float line=1.-smoothstep(thickness-.48,thickness+.48,dist);
        // Fade unresolved lines instead of aliasing on steep or distant slopes.
        line*=(1.-smoothstep(.22,.53,slope*lineScale))*step(1.,band)*step(.000001,slope);
        ${regional?'line*=1.-water;':''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.86,.74),line*mix(.28,.48,major)*contourFade);
      }`)
  }
}

// Sample exact contour crossings along mesh edges and reject points hidden
// behind higher terrain. The label density is independent of pixel ratio.
export function contourLabels(camera){
  const layer=document.querySelector('#elevations')
  const toggle=document.querySelector('#contours')
  const interval=document.querySelector('#interval')
  const point=new T.Vector3(),toward=new T.Vector3()
  const view=new T.Matrix4()
  return (mesh,visible)=>{
    if(!visible||toggle.getAttribute('aria-pressed')!=='true'){
      if(layer.firstChild)layer.replaceChildren()
      return
    }
    const opacity=fade(camera)
    const step=Number(interval.value)
    const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
    const pos=mesh.geometry.attributes.position.array
    const dy=mesh.scale.y,cell=width/w
    const W=innerWidth,H=innerHeight
    const pixels=W*camera.zoom/(camera.right-camera.left)
    const stride=Math.max(1,Math.floor(34/(pixels*cell)))
    const occupied=Array.from(document.querySelectorAll('header,footer,nav,#places,#tags span:not([hidden])'),e=>e.getBoundingClientRect())
    const used=[]
    camera.getWorldDirection(toward).negate()
    // With an upright orthographic camera, screen X is independent of height.
    // Clip each row before scanning edges, especially on zoomed-in detail tiles.
    const m=view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements
    const clip=camera.isOrthographicCamera&&Math.abs(m[4])<1e-12
    const dx=m[0]*cell
    const delta=cell*.7
    function heightAt(i,j){
      const a=Math.floor(i),b=Math.floor(j),s=i-a,t=j-b
      const k=3*(b*(w+1)+a)+1,r=(w+1)*3
      const z=pos[k]
      return z+(pos[k+3]-z)*s+(pos[k+r]-z)*t+Math.max(0,s+t-1)*(z-pos[k+3]-pos[k+r]+pos[k+r+3])
    }
    function hidden(x,z,y){
      const limit=2*dy/Math.max(.01,toward.y)
      for(let d=delta;d<limit;d+=delta){
        const i=x+d*toward.x/cell,j=z+d*toward.z/cell
        if(i<0||j<0||i>=w||j>=h)return false
        if(heightAt(i,j)*dy>y+d*toward.y+.00008)return true
      }
      return false
    }
    const max=Math.min(22,Math.max(4,Math.round(W*H/60000)))
    const candidates=[]
    for(let row=0;row<h;row+=stride){
      let start=0,end=w
      if(clip){
        const left=m[12]-m[0]*width/2+m[8]*(row*cell-height/2)
        const right=left+dx*w
        if(Math.min(left,right)>1||Math.max(left,right)<-1)continue
        if(Math.abs(dx)>1e-12){
          const a=(-1-left)/dx,b=(1-left)/dx
          start=Math.max(0,Math.floor(Math.min(a,b)))
          end=Math.min(w,Math.ceil(Math.max(a,b)))
        }
      }
      for(let col=start;col<end;col++){
        const k=3*(row*(w+1)+col)+1
        const a=pos[k]*1000,b=pos[k+3]*1000
        if(a===b)continue
        const band=Math.floor(Math.min(a,b)/step)+1
        const z=band*step
        if(z>Math.max(a,b)||z<=0)continue
        const spacing=pixels*cell*step/Math.max(1,Math.abs(a-b))
        if(spacing<3)continue
        const x=col+(z-a)/(b-a)
        const y=z*dy/1000
        point.set(x*cell-width/2,y,row*cell-height/2).project(camera)
        const u=(1+point.x)*W/2,v=(1-point.y)*H/2
        if(u<42||u>W-42||v<27||v>H-40)continue
        const score=Math.min(40,spacing)+(band%5===0?12:0)-Math.hypot(u-W/2,v-H/2)/35
        candidates.push({u,v,x,y,row,z,score})
        col+=Math.max(0,Math.floor(stride*.4))
      }
    }
    candidates.sort((a,b)=>b.score-a.score)
    layer.style.opacity=String(.5+.42*opacity)
    for(const {u,v,x,y,row,z} of candidates){
      if(used.length>=max)break
      if(occupied.some(r=>u>r.left-42&&u<r.right+42&&v>r.top-16&&v<r.bottom+16))continue
      if(used.some(q=>Math.hypot(u-q.u,(v-q.v)*1.45)<(q.z===z?310:130)))continue
      if(hidden(x,row,y))continue
      const label=layer.children[used.length]||document.createElement('span')
      if(label.textContent!==z+' m')label.textContent=z+' m'
      label.style.cssText='left:'+u+'px;top:'+v+'px'
      if(!label.parentNode)layer.append(label)
      used.push({u,v,z})
    }
    while(layer.childElementCount>used.length)layer.lastElementChild.remove()
  }
}
