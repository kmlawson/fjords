import * as T from './vendor/three.module.min.js'
import {OrbitControls} from './vendor/OrbitControls.js?v=2'
const $=s=>document.querySelector(s)
function translate(nb){
  document.documentElement.lang=nb?'nb':'en'
  const strings={
    lang:['Norsk','English'], settings:['View controls','Visning'], info:['Map data','Kartdata'],
    vertical:['Vertical scale','Høydeskala'],close:['Close','Lukk'],
    model:['Regional surface model · 50 m mesh · No seabed data','Regional overflatemodell · 50 m rutenett · Ingen dybdedata'],
    help:['Drag to rotate and tilt. Scroll or pinch to zoom. Pan with two fingers or the right mouse button.',
      'Dra for å rotere og vippe. Rull eller knip for å zoome. Flytt kartet med to fingre eller høyre museknapp.']
  }
  for(const [id,values] of Object.entries(strings)) $('#'+id).textContent=values[+nb]
  for(const [id,en,no] of [['plus','Zoom in','Zoom inn'],['minus','Zoom out','Zoom ut'],['home','Reset view','Tilbakestill']]){
    $('#'+id).title=nb?no:en
    $('#'+id).setAttribute('aria-label',nb?no:en)
  }
  $('#lang').onclick=()=>translate(!nb)
}
translate(false)
$('#info').onclick=()=>$('dialog').showModal()

async function start(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  document.body.append(renderer.domElement)
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,250)
  const portrait=innerWidth/innerHeight<.8
  if(portrait) camera.position.set(-58,82,0)
  else camera.position.set(0,65,76)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.maxPolarAngle=Math.PI*.48
  controls.minZoom=.6
  controls.maxZoom=32
  controls.zoomToCursor=true
  const [data,map,shore]=await Promise.all([
    fetch('./height.bin').then(r=>r.arrayBuffer()),
    new T.TextureLoader().loadAsync('./surface.webp'),
    new T.TextureLoader().loadAsync('./shore.png')
  ])
  const h=new Uint16Array(data)
  const geo=new T.PlaneGeometry(45,36,900,720)
  if(h.length!==geo.attributes.position.count)throw Error('Invalid grid')
  geo.rotateX(-Math.PI/2)
  for(let i=0;i<h.length;i++)geo.attributes.position.setY(i,h[i]/1000)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  shore.anisotropy=4
  shore.format=T.RedFormat
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    shader.uniforms.shore={value:shore}
    shader.fragmentShader='uniform sampler2D shore;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>', `
      #include <map_fragment>
      vec2 size=vec2(textureSize(shore,0));
      vec2 uvShore=(vMapUv*(size-1.)+.5)/size;
      float coverage=texture2D(shore,uvShore).r;
      float feather=clamp(fwidth(coverage)*.7,.055,.5);
      float water=smoothstep(.5-feather,.5+feather,coverage);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0185,.147,.205),water);
      `)
  }
  const land=new T.Mesh(geo,material)
  scene.add(land)
  function draw(){renderer.render(scene,camera)}
  function resize(){
    const aspect=innerWidth/innerHeight
    const width=portrait ? Math.max(40,65*aspect) : Math.max(54,39*aspect)
    camera.left=-width/2
    camera.right=width/2
    camera.top=width/2/aspect
    camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(innerWidth,innerHeight)
    draw()
  }
  controls.addEventListener('change',draw)
  addEventListener('resize',resize)
  resize()
  $('#preview').remove()
  $('#message').remove()
  $('input').oninput=e=>{
    land.scale.y=Number(e.target.value)
    if(patch){
      const delta=controls.target.y*(land.scale.y/patch.scale.y-1)
      controls.target.y+=delta
      camera.position.y+=delta
      patch.scale.y=land.scale.y
      controls.update()
    }
    $('output').value=land.scale.y+'×'
    draw()
  }
  // Close-ups use local kilometre coordinates, with one vertex per metre.
  let patch
  const buttons=[...document.querySelectorAll('[data-site]')]
  function overview(){
    if(patch){
      scene.remove(patch)
      patch.geometry.dispose()
      patch.material.map.dispose()
      patch.material.dispose()
      patch=null
    }
    land.visible=true
    buttons.forEach(b=>b.hidden=false)
    $('#back').hidden=true
    controls.maxZoom=32
    controls.reset()
    draw()
  }
  $('#back').onclick=overview
  $('#home').onclick=overview
  for(const button of buttons)button.onclick=async()=>{
    buttons.forEach(b=>b.disabled=true)
    const label=button.textContent
    button.textContent='…'
    try{
      const path='./detail/'+button.dataset.site
      const [bytes,texture]=await Promise.all([
        fetch(path+'.bin').then(r=>r.arrayBuffer()),
        new T.TextureLoader().loadAsync(path+'.webp')
      ])
      const heights=new Uint16Array(bytes)
      if(heights.length!==1001*1001)throw Error('Invalid 1 m tile')
      const surface=new T.PlaneGeometry(1,1,1000,1000)
      surface.rotateX(-Math.PI/2)
      for(let i=0;i<heights.length;i++)surface.attributes.position.setY(i,heights[i]/20000)
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=4
      patch=new T.Mesh(surface,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
      scene.add(patch)
      land.visible=false
      buttons.forEach(b=>b.hidden=true)
      $('#back').hidden=false
      const preik=button.dataset.site==='preikestolen'
      $('input').value=1
      $('input').dispatchEvent(new Event('input'))
      controls.target.set(0,preik ? .36 : .72,0)
      camera.position.copy(controls.target).add(preik?new T.Vector3(45,75,50):new T.Vector3(-45,85,-45))
      controls.maxZoom=600
      camera.zoom=(camera.right-camera.left)/Math.max(1.65,2.04*innerWidth/innerHeight)
      camera.updateProjectionMatrix()
      controls.update()
      draw()
    }catch(error){
      console.error(error)
      overview()
      alert('Unable to load 1 m terrain · Kunne ikke laste terrenget')
    }finally{
      button.textContent=label
      buttons.forEach(b=>b.disabled=false)
    }
  }
  for(const [id,factor] of [['plus',1.5],['minus',1/1.5]]){
    $('#'+id).onclick=()=>{
      camera.zoom=T.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom)
      camera.updateProjectionMatrix()
      controls.update()
      draw()
    }
  }
}
start().catch(err=>{
  window.showFallback()
  console.error(err)
})
