import * as T from './vendor/three.module.min.js'

// Rasterise mapped centrelines into a regional map and a moving high-resolution
// window. The road layer follows the exact same triangles as the land.
export function roads(camera,controls,draw){
  const toggle=document.querySelector('#roads')
  const credit=document.querySelector('#osm')
  const uniforms={roadBase:{value:null},roadFine:{value:null},roadBox:{value:new T.Vector3()},roadsOn:{value:false}}
  const paths=[]
  let last=''
  function raster(x,y,span,detail,texture){
    const canvas=texture?.image||document.createElement('canvas')
    canvas.width=canvas.height=2048
    const ctx=canvas.getContext('2d')
    const scale=2048/span
    ctx.setTransform(scale,0,0,scale,-x*scale,-y*scale)
    ctx.lineJoin=ctx.lineCap='round'
    const lines=paths.filter(p=>p.right>x-15&&p.left<x+span+15&&p.top<y+span+15&&p.bottom>y-15)
    for(const edge of [true,false])for(const p of lines){
      ctx.lineWidth=Math.max(p.width,detail?3.2:p.width>5?35:17)+(edge?(detail?1.65:9):0)
      ctx.strokeStyle=edge?'#584e40':p.color
      ctx.stroke(p.path)
    }
    if(!texture){
      texture=new T.CanvasTexture(canvas)
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=4
    }
    texture.needsUpdate=true
    return texture
  }
  toggle.onchange=()=>{
    uniforms.roadsOn.value=toggle.checked&&paths.length>0
    credit.hidden=!uniforms.roadsOn.value
    draw()
  }
  fetch('./roads.json').then(r=>r.json()).then(data=>{
    for(const [kind,surface,bridge,points] of data.lines){
      const path=new Path2D()
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
      for(let i=0;i<points.length;i+=2){
        const x=points[i],y=points[i+1]
        if(i===0)path.moveTo(x,y)
        else path.lineTo(x,y)
        left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
      }
      const width=({primary:7,secondary:6,tertiary:5.5,service:3.4,track:2.8})[kind]||4.5
      const color=/^(asphalt|concrete|paved)$/.test(surface)?'#91928a':
        /^(gravel|compacted|fine_gravel|dirt|ground|unpaved)$/.test(surface)?'#bcab88':'#aaa798'
      paths.push({path,left,right,top,bottom,width,color,bridge})
    }
    paths.sort((a,b)=>Number(a.bridge)-Number(b.bridge)||a.width-b.width)
    uniforms.roadBase.value=raster(0,0,45000,false)
    toggle.onchange()
  }).catch(error=>{console.warn(error);toggle.checked=false;toggle.disabled=true})
  function update(mesh){
    if(!uniforms.roadsOn.value)return
    const span=(camera.right-camera.left)/camera.zoom
    const patch=mesh.userData.coords
    if(!patch&&span>8){uniforms.roadBox.value.z=0;last='';return}
    const extent=patch?1200:span<.85?2400:span<2.4?5000:12000
    const snap=extent/5
    const x=patch?(patch[0]<59?8800:32300):Math.round((controls.target.x+22.5)*1000/snap)*snap-extent/2
    const y=patch?(patch[0]<59?13500:9200):Math.round((controls.target.z+18)*1000/snap)*snap-extent/2
    const key=[x,y,extent].join()
    if(key===last)return
    last=key
    uniforms.roadBox.value.set(x,y,extent)
    uniforms.roadFine.value=raster(x,y,extent,true,uniforms.roadFine.value)
  }
  function apply(shader){
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader='uniform sampler2D roadBase,roadFine; uniform vec3 roadBox; uniform bool roadsOn;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      if(roadsOn){
        vec2 meters=1000.*(offsetKm+vec2(vMapUv.x,1.-vMapUv.y)*extent);
        vec4 road=texture2D(roadBase,vec2(meters.x,45000.-meters.y)/45000.);
        vec2 q=(meters-roadBox.xy)/max(1.,roadBox.z);
        if(roadBox.z>0.&&all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))
          road=texture2D(roadFine,vec2(q.x,1.-q.y));
        vec3 pavement=road.rgb*(1.+.14*field(meters/1.2)+.11*field(meters/9.));
        diffuseColor.rgb=mix(diffuseColor.rgb,enhanced?pavement:vec3(.83,.79,.67),smoothstep(.07,.78,road.a));
      }
      #include <color_fragment>`)
  }
  return {apply,update}
}
