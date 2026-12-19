import {pavement} from './pavement.js?v=9'
import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js?v=20'

// Subdivide the source centrelines at every grid and triangle boundary.
// Adjacent vertices then lie on one terrain plane, even on a steep incline.
// Round bends without moving confluences or cutting more than two metres
// off a surveyed line. Preserve short straight reaches.
function roundedChannel(points){
  const path=points.slice(0,2)
  for(let i=2;i<points.length-2;i+=2){
    const x=points[i],z=points[i+1]
    const ax=points[i-2]-x,az=points[i-1]-z,bx=points[i+2]-x,bz=points[i+3]-z
    const f=Math.min(.22,4/Math.max(1,Math.hypot(ax+bx,az+bz)))
    if(Math.hypot(ax+bx,az+bz)*f<.8)path.push(x,z)
    else path.push(x+ax*f,z+az*f,x+bx*f,z+bz*f)
  }
  return path.concat(points.slice(-2))
}

function drape(mesh,lines,hiking,stream){
  const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
  const [west,north]=origin(mesh)
  const fine=mesh.userData.fine
  const cell=width*1000/w
  const heights=mesh.geometry.attributes.position
  const starts=[],ends=[],styles=[],surfaces=[],caps=[]
  const portals=new Set()
  if(!hiking)for(const b of mesh.userData.bores?.value||[]){
    if(b.x||b.y)portals.add(Math.round(b.x)+50000*Math.round(b.y))
  }
  function vertex(x,y){
    if(fine)return [x*cell/1000-width/2,mesh.userData.sample(x*cell,y*cell)/1000,y*cell/1000-height/2]
    const i=Math.max(0,Math.min(w-1,Math.floor(x))),j=Math.max(0,Math.min(h-1,Math.floor(y)))
    const fx=x-i,fy=y-j,k=j*(w+1)+i
    const a=heights.getY(k),b=heights.getY(k+1),c=heights.getY(k+w+1),d=heights.getY(k+w+2)
    return [x*cell/1000-width/2,a+fx*(b-a)+fy*(c-a)+Math.max(0,fx+fy-1)*(a-b-c+d),y*cell/1000-height/2]
  }
  const feature=[]
  for(const [id,record] of lines.entries()){
    const [kind,surface,,points]=stream?['stream','',false,record.channel??=roundedChannel(record[2])]:hiking?['path','',false,record]:record
    const finish=hiking?0:({asphalt:1,paved:1,concrete:2,'concrete:plates':2,gravel:3,fine_gravel:3,
      compacted:3,pebblestone:3,unpaved:4,sand:4,ground:4,grass:4,bare_rock:4,wood:4})[surface]||(kind==='track'?4:0)
    const stroke=stream?Math.min(6,Math.max(1,record[0])):hiking?1.05:({primary:1.65,secondary:1.5,tertiary:1.4,track:1.1,service:1.15})[kind]||1.3
    const color=stream?new T.Color(record[0]>2?'#327e92':'#73b9c9'):hiking?new T.Color('#ffae48'):new T.Color(['#a69e90','#777777','#bcb7a9','#b7a383','#9f875f'][finish])
    for(let k=2;k<points.length;k+=2){
      const x=(points[k-2]-west*1000)/cell,y=(points[k-1]-north*1000)/cell
      const dx=(points[k]-points[k-2])/cell,dy=(points[k+1]-points[k-1])/cell
      if((!dx&&!dy)||Math.min(x,x+dx)>w||Math.max(x,x+dx)<0||Math.min(y,y+dy)>h||Math.max(y,y+dy)<0)continue
      const cuts=[0,1]
      function split(a,b){
        for(let n=Math.floor(Math.min(a,a+b))+1;n<Math.max(a,a+b);n++)cuts.push((n-a)/b)
      }
      if(fine){split(2*x,2*dx);split(2*y,2*dy);split(2*(x+y),2*(dx+dy))}
      else {split(x,dx);split(y,dy);split(x+y,dx+dy)}
      cuts.sort((a,b)=>a-b)
      const length=cell*Math.hypot(dx,dy)
      const fromPortal=portals.has(points[k-2]+50000*points[k-1])
      const toPortal=portals.has(points[k]+50000*points[k+1])
      let previous,last
      for(let j=1;j<cuts.length;j++){
        const t=cuts[j-1],u=cuts[j],mid=(t+u)/2
        if(u-t<1e-7||x+dx*mid<0||x+dx*mid>w||y+dy*mid<0||y+dy*mid>h)continue
        starts.push(...(last===t?previous:vertex(x+dx*t,y+dy*t)))
        previous=vertex(x+dx*u,y+dy*u)
        last=u
        ends.push(...previous)
        feature.push(record.sourceIndex??id)
        surfaces.push(finish)
        caps.push(fromPortal?t*length:100,toPortal?(1-u)*length:100)
        styles.push(color.r,color.g,color.b,stroke)
      }
    }
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  for(const [name,data,size] of [['cap',caps,2],['finish',surfaces,1],['startPoint',starts,3],['endPoint',ends,3],['styleInfo',styles,4]])
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),size))
  geo.userData.feature=new Uint32Array(feature)
  geo.instanceCount=starts.length/3
  return geo
}

// Keep source order for blending and retain the complete geometry for picking.
// A block covers consecutive segments, usually a short stretch of one route.
function visibleSegments(source){
  const block=64,n=source.instanceCount
  if(n<2048)return ()=>source
  const boxes=[],point=new T.Vector3()
  const {startPoint,endPoint}=source.attributes
  for(let i=0;i<n;i+=block){
    const box=new T.Box3()
    for(let j=i;j<Math.min(n,i+block);j++){
      box.expandByPoint(point.fromBufferAttribute(startPoint,j))
      box.expandByPoint(point.fromBufferAttribute(endPoint,j))
    }
    boxes.push(box)
  }
  const clip=new T.Matrix4(),previous=new T.Matrix4(),frustum=new T.Frustum()
  const visible=new Uint8Array(boxes.length)
  const subset=new T.InstancedBufferGeometry()
  subset.setIndex(source.index)
  subset.setAttribute('position',source.attributes.position)
  source.addEventListener('dispose',()=>subset.dispose())
  const inputs=Object.entries(source.attributes).filter(([,a])=>a.isInstancedBufferAttribute)
  subset.instanceCount=0
  let count=-1
  return (camera,scale,viewport)=>{
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    clip.scale(point.set(1,scale,1))
    // Allow for round caps, casing and the screen-space depth bias.
    for(let i=0;i<16;i+=4){
      clip.elements[i]/=1+10/viewport.x
      clip.elements[i+1]/=1+10/viewport.y
      clip.elements[i+2]/=1.001
    }
    if(count>=0&&previous.equals(clip))return count>n*.6?source:subset
    previous.copy(clip)
    frustum.setFromProjectionMatrix(clip)
    let changed=count<0
    for(let i=0;i<boxes.length;i++){
      const hit=+frustum.intersectsBox(boxes[i])
      if(hit!==visible[i]){visible[i]=hit;changed=true}
    }
    if(!changed)return count>n*.6?source:subset
    // Merge adjacent visible blocks before copying attribute ranges.
    const ranges=[]
    count=0
    for(let i=0;i<visible.length;){
      if(!visible[i]){i++;continue}
      const start=i*block
      while(visible[i])i++
      const end=Math.min(i*block,n)
      ranges.push([start,end])
      count+=end-start
    }
    if(count>n*.6)return source
    subset.instanceCount=count
    for(const [name,input] of inputs){
      const size=input.itemSize
      if(!subset.attributes[name]){
        const output=new T.InstancedBufferAttribute(new Float32Array(Math.ceil(n*.6)*size),size)
        subset.setAttribute(name,output.setUsage(T.DynamicDrawUsage))
      }
      const output=subset.attributes[name]
      let offset=0
      for(const [start,end] of ranges){
        output.array.set(input.array.subarray(start*size,end*size),offset)
        offset+=(end-start)*size
      }
      output.clearUpdateRanges()
      if(offset)output.addUpdateRange(0,offset)
      output.needsUpdate=true
    }
    return subset
  }
}

// Mark 4 m cells near mapped roads for the instanced tree pass.
function clearance(lines){
  const cleared=new Set()
  for(const [kind,,bridge,p] of lines){
    if(bridge)continue
    const radius=['primary','secondary','tertiary'].includes(kind)?7:5
    for(let i=2;i<p.length;i+=2){
      const dx=p[i]-p[i-2],dy=p[i+1]-p[i-1]
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3))
      for(let j=0;j<=steps;j++){
        const x=p[i-2]+dx*j/steps,y=p[i-1]+dy*j/steps
        if(x<0||y<0||x>45000||y>38000)continue
        for(let u=Math.floor((x-radius)/4);u<=(x+radius)/4;u++)
          for(let v=Math.floor((y-radius)/4);v<=(y+radius)/4;v++)
            if((4*u+2-x)**2+(4*v+2-y)**2<=radius**2)cleared.add(u+v*12000)
      }
    }
  }
  for(let x=6420;x<6640;x+=4)for(let z=13268;z<13448;z+=4){
    if((x<6480&&z>=13380)||(x>=6480&&z<=13380))cleared.add(x/4+12000*z/4)
  }
  return cleared
}
function lineLayer(hiking,grain,enhanced,casing=false,stream=false){
  const material=new T.ShaderMaterial({
    defines:{CHANNEL:stream?1:0,IS_TRAIL:hiking?1:0,CASING:casing?1:0},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{enhanced,grain:{value:grain},viewport:{value:new T.Vector2()},centre:{value:new T.Vector2()},},
    vertexShader:`
    uniform bool enhanced;
    attribute vec2 cap;
    attribute float finish;
    attribute vec3 startPoint,endPoint;
    attribute vec4 styleInfo;
    uniform vec2 viewport;
    varying vec4 style;
    varying vec3 sampleAt;
    varying vec2 roadVector,trim;
    varying vec2 distancePx;
    varying float lengthPx;
    void main(){
      vec4 a=projectionMatrix*modelViewMatrix*vec4(startPoint,1.);
      vec4 b=projectionMatrix*modelViewMatrix*vec4(endPoint,1.);
      vec2 dir=(b.xy-a.xy)*viewport*.5;
      lengthPx=length(dir);
      dir/=max(lengthPx,.00001);
      float pixelsPerMetre=projectionMatrix[0][0]*viewport.x*.0005;

      trim=enhanced?cap*pixelsPerMetre:vec2(1000.);
      style=styleInfo;
      #if CHANNEL
        // Illustrative width by Strahler order. Retain a thin map symbol at distance.
        float metres=.63*pow(1.85,style.w-1.);
        style.w=max(.7+.28*style.w,min(32.,metres*pixelsPerMetre));
        style.rgb=mix(style.rgb,vec3(.022,.147,.164),smoothstep(1.,6.,style.w));
      #endif
      // Only the terrain texture supplies metre-scale width. The fallback
      // stays thin, including when a cliff occludes the centre of the view.
      float pad=style.w*.5+.7+float(CASING)*.55;
      vec2 shift=vec2(position.x*2.-1.,position.y)*pad;
      distancePx=vec2(lengthPx*position.x,0.)+shift;
      gl_Position=mix(a,b,position.x);
      gl_Position.xy+=(dir*shift.x+vec2(-dir.y,dir.x)*shift.y)*2./viewport;
      gl_Position.z-=clamp(.9/(projectionMatrix[0][0]*viewport.x),.00006,.012)*.012;
      // Keep the screen-space shoulders from sinking into the uphill face.
      gl_Position.z-=min(6.,(IS_TRAIL==0?max(2.4,style.w*.75):0.)/pixelsPerMetre)*.000008;
      sampleAt=vec3(startPoint.xz*1000.,finish);
      roadVector=(endPoint-startPoint).xz*1000.;
    }`,
    fragmentShader:`

    uniform sampler2D grain;
    uniform vec4 roadRegion;
    uniform vec2 centre;
    uniform bool enhanced;
    varying vec4 style;
    varying vec3 sampleAt;
    varying vec2 roadVector,trim;
    varying vec2 distancePx;
    varying float lengthPx;
    void main(){
      if(distancePx.x< -trim.x || distancePx.x>lengthPx+trim.y)discard;
      float d=length(vec2(distancePx.x-clamp(distancePx.x,0.,lengthPx),distancePx.y));
      float radius=style.w*.5+float(CASING)*.55;
      float alpha=1.-smoothstep(radius-.42,radius+.43,d);
      if(alpha<.01)discard;
      vec3 ink=style.rgb;
      #if CASING
        ink=vec3(.054,.048,.038);
        alpha*=.82;
      #elif CHANNEL
        float reach=clamp(distancePx.x/max(.001,lengthPx),0.,1.);
        vec2 p=sampleAt.xy+roadVector*reach;
        float ripple=.5+.25*sin(p.x*2.+p.y)+.25*sin(p.y*3.7-p.x*.62);
        float detail=smoothstep(1.,4.,style.w);
        float bank=smoothstep(.55,1.,d/radius);
        ink*=1.-.48*bank*detail;
        ink+=vec3(.24,.37,.38)*detail*pow(ripple,5.)*(1.-bank);
        alpha*=.83+.14*detail;
      #elif IS_TRAIL
        alpha*=.93;
      #else
        if(enhanced){
          // Anchor grain to the actual centreline, excluding the round caps.
          float t=clamp(distancePx.x/max(.001,lengthPx),0.,1.);
          vec2 p=sampleAt.xy+roadVector*t;
          float wear=texture2D(grain,p/2400.).r-.5;
          float grit=texture2D(grain,p/450.).r-.5;
          ink*=1.+(.46*wear+.32*grit)*(sampleAt.z>2.5?1.45:1.);
        }
      #endif
      #if !IS_TRAIL
        vec2 coord=(sampleAt.xy+roadVector*clamp(distancePx.x/max(.001,lengthPx),0.,1.)+centre-roadRegion.xy)/roadRegion.z-.5;
        alpha*=1.-roadRegion.w*(1.-smoothstep(.42,.49,max(abs(coord.x),abs(coord.y))));
      #endif
      gl_FragColor=vec4(ink,alpha);
      #include <colorspace_fragment>
    }`
  })
  material.forceSinglePass=true
  const line=new T.Mesh(new T.InstancedBufferGeometry(),material)
  line.frustumCulled=false
  line.renderOrder=hiking?4:casing?2:3
  line.visible=false
  return line
}

export function roads(scene,draw,grain,enhanced,camera,controls){
  const paint=pavement(camera,controls)
  const layers=['roads','trails','streams'].map(id=>{
    const toggle=document.querySelector('#'+id),stream=id==='streams',hiking=id!=='roads'
    const line=lineLayer(hiking,grain,enhanced,false,stream)
    // Draw all outlines first, so no cap can cover the neighbouring pavement.
    const edge=hiking?null:lineLayer(false,grain,enhanced,true)
    if(edge)scene.add(edge)
    if(edge)for(const item of [line,edge])item.material.uniforms.roadRegion=paint.uniforms.roadRegion
    if(stream)line.renderOrder=1
    const display=line.clone()
    scene.add(display)
    const state={line,display,edge,toggle,hiking,stream,fine:new WeakMap(),cache:new WeakMap()}
    toggle.onchange=async()=>{
      if(toggle.checked&&(hiking||state.near)&&!state.data&&!state.pending){
        state.pending=true
        try{
          const response=await fetch('./'+id+'.json?v=3')
          if(!response.ok)throw Error(response.status)
          const data=await response.json()
          if(id==='trails'){
            const valley=await fetch('./ross-paths.json')
            if(valley.ok)data.push(...await valley.json())
          }
          state.data=hiking?data:data.lines
          if(!hiking)state.cleared=clearance(data.lines)
        }catch(err){
          toggle.checked=false
          console.error(err)
          alert('Could not load layer · Kunne ikke laste kartlaget')
        }finally{state.pending=false}
      }
      draw()
    }
    if(hiking&&toggle.checked)queueMicrotask(toggle.onchange)
    return state
  })
  const before=scene.onBeforeRender
  scene.onBeforeRender=function(renderer,scene,camera,...args){
    before.call(this,renderer,scene,camera,...args)
    for(const {line,display,edge} of layers){
      if(camera.isPerspectiveCamera){display.visible=false;if(edge)edge.visible=false;continue}
      display.visible=line.visible
      if(!line.visible)continue
      const geometry=line.geometry.userData.select(camera,line.scale.y,line.material.uniforms.viewport.value)
      display.scale.y=line.scale.y
      display.geometry=geometry
      display.visible=geometry.instanceCount>0
      if(edge)edge.geometry=geometry
    }
  }

  const modeled=new WeakMap()
  let deckLines
  return {paint,layers,get lines(){return layers[0].toggle.checked?layers[0].data:null},uniforms:paint.uniforms,get cleared(){return layers[0].toggle.checked?layers[0].cleared:null},update(mesh,bridge,near){
    const road=layers[0]
    if(near&&!road.near&&road.toggle.checked&&!road.data&&!road.pending)queueMicrotask(road.toggle.onchange)
    road.near=near
    paint.uniforms.roadRegion.value.w=0
    for(const {line,edge,toggle,hiking,stream,fine,data,cache} of layers){
      line.visible=!!data&&toggle.checked&&(hiking||near)
      document.querySelector('#osm').hidden=!layers.some(l=>!l.stream&&l.toggle.checked&&l.data&&(l.hiking||near))
      if(edge)edge.visible=line.visible&&enhanced.value
      if(!line.visible)continue
      const useDeck=!hiking&&(bridge||mesh.userData.corner&&enhanced.value)
      const active=useDeck?modeled:hiking&&mesh.userData.fine?fine:cache
      if(!active.has(mesh)){
        const lines=useDeck?(deckLines??=data.flatMap((record,id)=>{
          record.sourceIndex=id
          const p=record[3]
          // Replace the bridge and junction only up to the two merge points.
          if(p[0]===3721&&p[1]===20635)return [Object.assign([...record.slice(0,3),p.slice(-6),record[4]],{sourceIndex:id})]
          if(p.some((x,i)=>i%2===0&&((x===3799&&p[i+1]===20637)||(x===3772&&p[i+1]===20601))))return []
          return [record]
        })):data
        if(useDeck)paint.prepare(lines)
        const geometry=drape(mesh,lines,hiking,stream)
        geometry.userData.select=visibleSegments(geometry)
        active.set(mesh,geometry)
        mesh.geometry.addEventListener('dispose',()=>geometry.dispose())
      }
      if(useDeck)paint.update(mesh,true)
      if(edge){
        const [west,north]=origin(mesh)
        const {width,height}=mesh.geometry.parameters
        for(const item of [line,edge])item.material.uniforms.centre.value.set((west+width/2)*1000,(north+height/2)*1000)
      }
      line.geometry=active.get(mesh)
      if(edge?.visible){
        edge.geometry=line.geometry
        edge.scale.y=mesh.scale.y
        edge.material.uniforms.viewport.value.set(innerWidth,innerHeight)
      }
      line.scale.y=mesh.scale.y
      line.material.uniforms.viewport.value.set(innerWidth,innerHeight)
    }
  }}
}
