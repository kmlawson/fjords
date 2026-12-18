import * as T from 'three'
import {OrbitControls} from './vendor/OrbitControls.js'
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
  const [data,map]=await Promise.all([
    fetch('./height.bin').then(r=>r.arrayBuffer()),
    new T.TextureLoader().loadAsync('./land.webp')
  ])
  const h=new Uint16Array(data)
  const geo=new T.PlaneGeometry(45,36,900,720)
  if(h.length!==geo.attributes.position.count)throw Error('Invalid grid')
  geo.rotateX(-Math.PI/2)
  for(let i=0;i<h.length;i++)geo.attributes.position.setY(i,h[i]/1000)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const land=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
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
  $('#message').remove()
  $('input').oninput=e=>{
    land.scale.y=Number(e.target.value)
    $('output').value=land.scale.y+'×'
    draw()
  }
  $('#home').onclick=()=>controls.reset()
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
  $('#message').textContent='Unable to load terrain · Kunne ikke laste terrenget'
  console.error(err)
})
