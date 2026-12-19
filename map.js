import {readWalk} from './walk/share.js?v=96'
import {ambience} from './ambience.js?v=93'
import {minorNames} from './atlas/minor.js'
import {downloadTrack,track} from './atlas/tracks.js?v=25'
import {explore} from './atlas/explore.js?v=25'
import {language,selectPlace,pins} from './guide.js?v=7'
import {sections,sectionMode} from './terrain-sections.js'
import {traffic} from './traffic.js?v=3'
import {structures} from './structures.js?v=9'
import {roads} from './roads.js?v=26'
import {fleet} from './boats.js?v=7'
import {inspectMap} from './inspect.js?v=7'
import {labels,places} from './layers.js?v=15'
import {surfaceGLSL,scenery,origin} from './landscape.js?v=21'
import {contours,contourLabels} from './contours.js?v=5'
import {sunlight} from './sunlight.js?v=4'
import {keyboard} from './navigation.js?v=5'
import * as T from './vendor/three.module.min.js'
import {OrbitControls} from './vendor/OrbitControls.js?v=2'
const $=s=>document.querySelector(s)
function translate(nb){
  document.documentElement.lang=nb?'nb':'en'
  language()
  const strings={
    keyhint:['WASD pan · Q/E rotate · ↑↓ tilt · +/− zoom · ? help','WASD flytt · Q/E roter · ↑↓ vipp · +/− zoom · ? hjelp'],
    guide:['Map shortcuts','Snarveier'],panKey:['Pan · hold to accelerate','Flytt · hold for å øke farten'],
    orbitKey:['Rotate around the centre','Roter rundt midtpunktet'],tiltKey:['Tilt up or down','Vipp opp eller ned'],
    zoomKey:['Zoom in or out','Zoom inn eller ut'],layerKey:['Layers & Settings','Kartlag og innstillinger'],
    showKey:['Show this guide','Vis denne veiledningen'],escKey:['Close the active dialog','Lukk dialogen'],
    closeGuide:['Close','Lukk'],mouseHelp:['Drag to rotate and tilt. Right-drag to pan. Scroll or pinch to zoom. Right-click to inspect a location or road. Click a trail for details.','Dra for å rotere og vippe. Dra med høyre museknapp for å flytte. Rull eller knip for å zoome. Høyreklikk for steds- eller veiinformasjon. Klikk på en tursti for detaljer.'],
    hike:['Full hike','Hele turen'],loadingLabel:['Loading…','Laster…'],
    walk:['Walk trail','Gå turen'],gpx:['↓ Full hike · GPX','↓ Hele turen · GPX'],measure:['Measure distance & elevation','Mål avstand og høyde'],lang:['Norsk','English'], settings:['Layers & Settings','Kartlag og innstillinger'], info:['Map data','Kartdata'],
    contourLabel:['Contours','Høydekurver'],
    plainLabel:['No Enhancement','Uten forbedring'],
    buildingLabel:['Buildings · estimated heights','Bygninger · anslåtte høyder'],
    streamLabel:['Rivers and streams · NVE','Elver og bekker · NVE'],
    windLabel:['Coastal breeze','Kystbris'],
    audioLabel:['Nature sounds','Naturlyder'],
    roadLabel:['Roads','Veier'],
    minorLabel:['Local names up close','Lokale navn ved innzooming'],placeLabel:['Place names','Stedsnavn'],trailLabel:['Walking paths','Turstier'],
    motionLabel:['Water, boats, traffic and visitors','Vann, båter, trafikk og besøkende'],
    treeLabel:['Forest canopy and trees','Skogdekke og trær'],
    tip:['Switch off enhanced surfaces and 10 m relief shading. Shorelines stay smooth. Trees, rock textures, boats and ripples are illustrative. Water colour does not measure depth.',
      'Slå av detaljert tekstur og 10 m skyggerelieff. Strandlinjene forblir glatte. Trær, steinteksturer, båter og krusninger er illustrasjoner. Vannfargen viser ikke dybde.'],
    sunTitle:['Clear sky sunlight','Sollys ved klarvær'],dateTitle:['Date','Dato'],timeTitle:['Time in Norway','Norsk tid'],
    trueScale:['1× True scale','1× Naturlig'],relief:['2× Suggested','2× Anbefalt'],
    vertical:['Vertical exaggeration','Høydeoverdrivelse'],close:['Close','Lukk'],
    model:['Regional surface model · 50 m mesh · Limited depth estimates','Regional overflatemodell · 50 m rutenett · Begrensede dybdedata'],
    help:['Drag to rotate and tilt. Scroll or pinch to zoom. Pan with two fingers or the right mouse button. WASD pans, Q/E rotates, +/− zooms and ↑/↓ tilts the camera. L toggles this panel. Right-click for coordinates and local details. Select a walking path for route information.',
      'Dra for å rotere og vippe. Rull eller knip for å zoome. Flytt kartet med to fingre eller høyre museknapp. WASD flytter, Q/E roterer, +/− zoomer og ↑/↓ vipper kameraet. L åpner og lukker panelet. Høyreklikk for koordinater og stedsinformasjon. Velg en tursti for rutedetaljer.']
  }
  for(const [id,values] of Object.entries(strings)) $('#'+id).textContent=values[+nb]
  for(const [id,en,no] of [['plus','Zoom in','Zoom inn'],['minus','Zoom out','Zoom ut'],['leftTurn','Rotate left (Q)','Roter mot venstre (Q)'],['rightTurn','Rotate right (E)','Roter mot høyre (E)'],['home','Reset view','Tilbakestill']]){
    $('#'+id).title=nb?no:en
    $('#'+id).setAttribute('aria-label',nb?no:en)
  }
  $('#contours').title=strings.contourLabel[+nb]
  $('#keys').title=strings.guide[+nb]
  $('#keys').setAttribute('aria-label',strings.guide[+nb])
  $('#spacing').title=nb?'Ekvidistanse':'Contour spacing'
  $('#interval').setAttribute('aria-label',$('#spacing').title)
  $('#lang').onclick=()=>translate(!nb)
}
translate(false)
const panel=$('footer details')
const compact=matchMedia('(max-width:700px),(max-height:520px),(max-aspect-ratio:4/5)')
function arrangeControls(){
  const small=compact.matches
  for(const button of document.querySelectorAll('[data-site]'))
    $(small?'#quick':'#places').append(button)
  $(small?'#menuLinks':'header').append($('#explore'),$('#lang'))
  $(small?'#menuLinks':'footer').append($('#keys'),$('#info'))
}
compact.addEventListener('change',arrangeControls)
arrangeControls()
addEventListener('keydown',event=>{
  if(document.body.classList.contains('walking'))return
  if(event.key.toLowerCase()!=='l'||event.repeat||event.ctrlKey||event.metaKey||event.altKey||
     document.querySelector('dialog[open]')||event.target.closest('textarea,select,[contenteditable],input[type=date],input[type=time]'))return
  event.preventDefault()
  panel.open=!panel.open
})
function dismissOnTap(canvas){
  let press
  canvas.addEventListener('pointerdown',e=>{
    selectPlace()
    press=e.isPrimary&&e.button===0?e:null
  })
  canvas.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>6)press=null
  })
  canvas.addEventListener('pointercancel',()=>{press=null})
  canvas.addEventListener('pointerup',e=>{
    if(press&&e.pointerId===press.pointerId){
      panel.open=false
      if(!$('#sunFields').hidden)$('#sun').click()
    }
    press=null
  })
}
function placeTip(){
  const box=$('#enhancement').getBoundingClientRect()
  const tip=$('#tip')
  tip.style.left=box.left+'px'
  tip.style.top=(box.top>tip.offsetHeight+10?box.top-tip.offsetHeight-5:box.bottom+5)+'px'
}
$('#enhancement').addEventListener('pointerenter',placeTip)
$('#plain').addEventListener('focus',placeTip)
$('section').addEventListener('scroll',placeTip)
addEventListener('resize',placeTip)
$('#keys').onclick=()=>$('#shortcuts').showModal()
addEventListener('keydown',event=>{
  if(document.body.classList.contains('walking'))return
  if(event.key!=='?'||event.repeat||event.ctrlKey||event.metaKey||event.altKey||
     document.querySelector('dialog[open]')||event.target.closest('textarea,select,input,[contenteditable]'))return
  event.preventDefault()
  $('#keys').click()
})
$('#info').onclick=()=>$('dialog').showModal()

function loadTile(site,hike,locator){
  const path='./detail/'+site+(hike?'-hike':'')
  return Promise.all([
    fetch(path+'.bin?v=2').then(r=>r.arrayBuffer()),
    new T.TextureLoader().loadAsync(path+'.webp?v=4'),
    new T.TextureLoader().loadAsync(path+'-exposure.webp?v=2'),
    hike?new T.TextureLoader().loadAsync(path+'-water.png'):null,
    hike?import('./hike.js?v=4'):null,locator
  ])
}

async function start(){
  const params=new URLSearchParams(location.search),view=params.get('view')
  const resume=params.get('hike')==='1'&&['preikestolen','kjerag'].includes(view)&&readWalk(location.hash)
  let opening=!!resume
  if(!opening)document.documentElement.classList.remove('opening-walk')
  // Fetch the trail, its meshes and walk code alongside the regional terrain
  // used for distant mountains. Don't draw or share either map camera first.
  const walkModule=()=>import('./walk/journey.js?v=96')
  let earlyTile,earlyWalk
  if(opening){
    earlyTile=loadTile(view,true)
    earlyWalk=walkModule().then(module=>module.prepareWalk(view))
    // The original promises are awaited by their normal error handlers below.
    earlyTile.catch(()=>{})
    earlyWalk.catch(()=>{})
  }
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  document.body.append(renderer.domElement)
  dismissOnTap(renderer.domElement)
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,250)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.target.set(-4.3723594,.4995605,-.7569022)
  camera.position.setFromSphericalCoords(100,1.1695056,-1.4183224).add(controls.target)
  camera.zoom=1.7332626
  controls.update()
  controls.saveState()
  controls.maxPolarAngle=Math.PI*.48
  controls.minZoom=.6
  controls.maxZoom=3600
  controls.zoomToCursor=true
  const bar=$('#loading progress')
  function done(){
    if(++bar.value===bar.max)$('#loading').hidden=true
  }
  const [data,map,shore]=await Promise.all([
    fetch('./height.bin?v=2').then(r=>r.arrayBuffer()),
    new T.TextureLoader().loadAsync('./overview/surface.webp?v=2'),
    new T.TextureLoader().loadAsync('./smooth-shore.png?v=5')
  ].map(p=>p.then(value=>{done();return value})))
  const h=new Uint16Array(data)
  const geo=new T.PlaneGeometry(45,38,900,760)
  if(h.length!==geo.attributes.position.count)throw Error('Invalid grid')
  geo.rotateX(-Math.PI/2)
  for(let i=0;i<h.length;i++)geo.attributes.position.setY(i,h[i]/1000)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  shore.anisotropy=4
  shore.format=T.RedFormat
  let patch,renderScenery
  function fallback(r,g,b){
    const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1)
    t.needsUpdate=true
    return {value:t}
  }
  const canopyMap=fallback(26,40,19)
  const wooded={value:true}
  const clockWater={value:0}
  // Batch camera, layer and texture changes into one frame.
  let framePending=false,cameraDirty=false
  function schedule(){
    if(framePending||document.hidden)return
    framePending=true
    requestAnimationFrame(animate)
  }
  function draw(){
    cameraDirty=true
    schedule()
  }
  let boats,drawBuildings,summit,cars
  const span=()=>2*camera.right/camera.zoom
  const buildingToggle=$('#buildings')
  buildingToggle.onchange=draw
  const requested=new Set()
  function once(key,load){
    if(requested.has(key))return
    requested.add(key)
    load().catch(error=>console.warn(key,error))
  }
  function ensureBoats(){
    return boats??=fleet(scene,camera,clockWater,draw)
  }
  const motion=$('#motion')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  motion.checked=!reduce.matches
  reduce.onchange=()=>{motion.checked=!reduce.matches;draw()}
  motion.onchange=()=>draw()
  const slopes=fallback(128,255,128)
  const vegetation=fallback(135,135,135)
  const quay=fallback(0,0,0)
  const fields=fallback(0,0,0)
  const habitat=fallback(0,0,160)
  const navigating={value:false}
  const enhanced={value:!$('#plain').checked}
  const fineRelief=fallback(128,128,128)
  // Seamless, mipmapped grain in world coordinates stays fixed while orbiting.
  const noise=new Uint8Array(256*256)
  let seed=19
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    noise[i]=seed>>>24
  }
  const grain=new T.DataTexture(noise,256,256,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.generateMipmaps=true
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.magFilter=T.LinearFilter
  grain.needsUpdate=true
  const roadLayer=roads(scene,draw,grain,enhanced,camera,controls)
  if(opening){
    $('#trails').checked=true
    $('#trails').onchange()
  }
  const minor=minorNames(camera,origin,places,draw)
  const drawLabels=labels(camera,controls.minZoom,(point,[east,up,south,span,offsetZ=0,offsetY=0],name)=>{
    if(!controls.enabled)return
    selectPlace(name)
    if(patch&&name==='Kjeragbolten'){visit("bolt");return}
    if(patch&&name==='Preikestolen'){visit("picnic");return}
    following=null
    panel.open=false
    controls.target.copy(point)
    // Frame Kjerag's kilometre-high face below its inland summit.
    if(!patch){
      controls.target.z+=offsetZ
      controls.target.y+=offsetY*land.scale.y
    }
    camera.position.set(east,up,south).setLength(100).add(point)
    const width=camera.right-camera.left
    camera.zoom=Math.min(controls.maxZoom,Math.max(camera.zoom*1.3,width/span))
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  })
  const drawHeights=contourLabels(camera)
  $('#labels').onchange=draw
  const applyContours=contours(draw,camera)
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{quay,bores:land.userData.bores,boreCount:land.userData.boreCount,shore:{value:shore},enhanced,fineRelief,grain:{value:grain}})
    // Use the continuous, terrain-checked shoreline in both modes.
    shader.vertexShader='attribute float nearBore; varying float testBore; varying vec3 terrainPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nterrainPoint=position; testBore=nearBore;')
    shader.fragmentShader='uniform vec4 bores[64]; uniform int boreCount; varying float testBore; varying vec3 terrainPoint; uniform sampler2D quay,shore, fineRelief, grain; uniform bool enhanced;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>', `
      #include <map_fragment>
      if(testBore>.5 && boreCount>0){
        vec2 metres=terrainPoint.xz*1000.+vec2(22500.,19000.);
        for(int i=0;i<boreCount;i++){
          vec4 bore=bores[i];
          vec2 delta=metres-bore.xy;
          float along=dot(delta,bore.zw);
          float side=dot(delta,vec2(bore.w,-bore.z));
          if(along>=-4.99 && along<.98 && abs(side)<4.39)discard;
        }
      }
      vec2 size=vec2(textureSize(shore,0));
      vec2 uvShore=(vMapUv*(size-1.)+.5)/size;
      float coverage=texture2D(shore,uvShore).r;
      vec2 local=(terrainPoint.xz*1000.+vec2(22500.,19000.)-vec2(35400.,6900.))/vec2(1400.,1200.);
      if(textureSize(quay,0).x>1){
        vec2 border=min(local,1.-local);
        float mask=smoothstep(0.,.12,min(border.x,border.y));
        coverage=mix(coverage,texture2D(quay,vec2(local.x,1.-local.y)).r,mask);
      }
      // Narrow landing aprons missing from the regional water raster.
      vec2 port=terrainPoint.xz*1000.+vec2(22500.,19000.);
      float quayEdge=14127.0-.37*max(0.,port.y-30505.);
      float southPort=max(abs(port.y-30511.)-83.,abs(port.x-quayEdge-14.)-15.);
      float northPort=max(abs(port.y-29876.)-41.,abs(port.x-14079.)-11.);
      float pier=max(abs(port.x-14128.)-17.,abs(port.y-30505.)-2.7);
      float landing=1.-smoothstep(-.6,.6,min(pier,min(southPort,northPort)));
      coverage*=1.-landing;
      float feather=clamp(fwidth(coverage)*.7,.055,.5);
      float water=smoothstep(.5-feather,.5+feather,coverage);
      vec3 normalRaw=cross(dFdx(terrainPoint),dFdy(terrainPoint));
      float up=abs(normalRaw.y)/max(length(normalRaw),1e-15);
      if(enhanced){
        vec2 m=terrainPoint.xz*1000.;
        float relief=texture2D(fineRelief,vMapUv).r-.502;
        vec2 rock=vec2(m.x+.57*m.y,m.y+terrainPoint.y*1000.);
        float textureDetail=(texture2D(grain,rock/1220.).r-.5)*.26
                          +(texture2D(grain,rock/355.).r-.5)*.34;
        diffuseColor.rgb*=clamp(1.+relief*1.05+textureDetail,.42,1.65);

      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0185,.091,.150),water);
      `)
    applyLandscape(shader,land,true)
    applyContours(shader,true)
  }
  const land=new T.Mesh(geo,material)
  scene.add(land)
  const showStructures=structures(land,draw,grain)
  // Trace every boundary vertex so the cut faces meet the relief exactly.
  function solid(mesh,base){
    const {widthSegments:w,heightSegments:h,width,height}=mesh.geometry.parameters
    const top=mesh.geometry.attributes.position
    const sides=new T.Group()
    for(const [start,step,n,color] of [
      [0,1,w,0x565852],[w,w+1,h,0x454943],
      [top.count-1,-1,w,0x66665d],[h*(w+1),-w-1,h,0x77756a]
    ]){
      const points=[],indices=[]
      for(let i=0;i<=n;i++){
        const j=start+i*step,k=i*2
        const x=top.getX(j),z=top.getZ(j)
        points.push(x,top.getY(j),z,x,base,z)
        if(i<n)indices.push(k,k+1,k+2,k+1,k+3,k+2)
      }
      const face=new T.BufferGeometry()
      face.setAttribute('position',new T.Float32BufferAttribute(points,3))
      face.setIndex(indices)
      sides.add(new T.Mesh(face,new T.MeshBasicMaterial({color,side:T.DoubleSide})))
    }
    const floor=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({color:0x454943,side:T.DoubleSide}))
    floor.rotation.x=Math.PI/2
    floor.position.y=base
    sides.add(floor)
    mesh.add(sides)
  }
  solid(land,-.45)
  sections(land,90)

  // Tile centres in UTM 32N, relative to the overview's centre in km.
  async function locate(site){
    controls.reset()
    const preik=site==='preikestolen'
    const centre=new T.Vector3(preik?-13.1:10.4,0,preik?-4.9:-9.6)
    const row=Math.round((centre.z+19)*20)
    const col=Math.round((centre.x+22.5)*20)
    centre.y=land.scale.y*h[row*901+col]/1000
    const origin=controls.target.clone()
    const start=camera.position.clone().sub(origin)
    const startZoom=camera.zoom
    const end=new T.Vector3(0,100,.001)
    const marker=document.createElement('div')
    marker.className='locator'
    marker.setAttribute('role','status')
    marker.dataset.name=preik?'Preikestolen':'Kjerag'
    document.body.append(marker)
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
    const begin=performance.now()
    await new Promise(resolve=>{
      function frame(now){
        if(!marker.isConnected)return resolve()
        const t=reduce?0:Math.min(1,Math.max(0,(now-begin-950)/1100))
        const ease=t*t*(3-2*t)
        controls.target.lerpVectors(origin,centre,ease)
        camera.position.copy(start).lerp(end,ease).add(controls.target)
        camera.zoom=startZoom*Math.pow(9/startZoom,ease)
        camera.updateProjectionMatrix()
        controls.update()
        camera.updateMatrixWorld()
        const point=centre.clone().project(camera)
        marker.style.left=(1+point.x)*50+'%'
        marker.style.top=(1-point.y)*50+'%'
        marker.style.setProperty('--size',Math.max(36,innerWidth*camera.zoom/(camera.right-camera.left))+'px')
        if(now-begin<(reduce?1500:2250))requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
  }
  function applyLandscape(shader,mesh,regional){
    const {width,height}=mesh.geometry.parameters
    Object.assign(shader.uniforms,roadLayer.uniforms,{navigating,clockWater,canopyMap,slopes,vegetation,wooded,exposure:regional?fineRelief:{value:mesh.userData.exposure},fields,habitat,enhanced,grain:{value:grain},extent:{value:new T.Vector2(width,height)},offsetKm:{value:new T.Vector2(...origin(mesh))}})
    if(!regional){
      shader.uniforms.hikeShore={value:mesh.userData.water||shore}
      // The 1 m grid bridges the narrow approach cleft at Kjeragbolten.
      // Open the notch visually only. Height queries retain the surveyed grid.
      shader.vertexShader='uniform bool enhanced; uniform vec2 offsetKm,extent; varying vec3 terrainPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        if(enhanced && offsetKm.x>30.){
          vec2 rel=(offsetKm+vec2(uv.x,1.-uv.y)*extent)*1000.-vec2(32875.7,9706.75);
          float side=dot(rel,vec2(.485,-.875)),along=dot(rel,vec2(.875,.485));
          float cut=(1.-smoothstep(1.2,3.5,abs(side)))*smoothstep(.4,2.8,along)*(1.-smoothstep(3.2,8.2,along));
          transformed.y-=cut*.006;
        }
        terrainPoint=transformed;`)
      shader.fragmentShader='varying vec3 terrainPoint; uniform sampler2D hikeShore,grain; uniform bool enhanced;\n'+shader.fragmentShader
    }
    shader.vertexShader='varying vec3 smoothNormal;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nsmoothNormal=normal;')
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',surfaceGLSL+'\nvoid main() {').replace(
      '#include <color_fragment>', `
      ${regional?'':`float water=1.-smoothstep(.00005,.0005,terrainPoint.y);
        vec3 raw=cross(dFdx(terrainPoint),dFdy(terrainPoint));
        float up=abs(raw.y)/max(length(raw),1e-18);
        ${mesh.userData.water?'water=texture2D(hikeShore,vMapUv).r;':''}
        if(!enhanced)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0185,.091,.15),water);`}
      if(enhanced)diffuseColor.rgb=landscape(diffuseColor.rgb,terrainPoint,water,vMapUv,up);
      ${regional?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.245,.218),landing*.55);':''}
      #include <color_fragment>`)
  }
  const sun=new T.DirectionalLight(0xfff0dc,2.24)
  sun.position.set(-4,9,4)
  scene.add(sun,new T.HemisphereLight(0xe9f3ff,0xab9d92,1.64))
  function drive(dt){
    const active=!patch&&controls.enabled&&enhanced.value&&span()<4&&roadLayer.lines
    if(active&&!cars)cars=traffic(scene,land)
    cars?.(active,dt)
  }
  function updateDetail(){
    const width=span()
    const enhancedOn=enhanced.value
    const regional=!patch&&controls.enabled
    const hike=!!patch?.userData.corner
    const near=hike||regional&&width<9
    buildingToggle.disabled=!enhancedOn
    if(!interacting&&controls.enabled){
      if(width<20||patch)upgradeTextures()
      if(near&&enhancedOn&&buildingToggle.checked)once('buildings',async()=>{
        const module=await import('./buildings.js?v=91')
        drawBuildings=module.buildings(scene,draw,roadLayer.paint)
      })
      if(enhancedOn&&(patch||width<4.8))once('scenes',async()=>{
        const module=await import('./summit.js?v=20')
        summit=module.summits(scene,land,camera,clockWater,draw,shore,roadLayer.layers[1])
        draw()
      })
      if(!patch&&moving()&&width<12)ensureBoats()
      if(!renderScenery&&enhancedOn&&$('#trees').checked&&(patch||width<7)&&fullHabitat)
        renderScenery=scenery(scene,camera,fullHabitat)
    }
    const bridge=regional&&width<8&&enhancedOn&&$('#roads').checked
    roadLayer.update(patch||land,showStructures(bridge),hike||regional&&width<16)
    drawBuildings?.(patch||land,enhancedOn,near)
  }
  function moving(){
    return motion.checked&&!document.hidden
  }
  const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0
  const fullRatio=Math.min(devicePixelRatio,touch?1.75:2)
  const story=$('#story')
  let interacting=false,lastDetail=-Infinity,settle
  function cameraChanged(){
    draw()
    if(!touch)return
    navigating.value=interacting=true
    clearTimeout(settle)
    settle=setTimeout(()=>{
      navigating.value=interacting=false
      draw()
    },180)
  }
  let following,previousFrame=0,journey
  const {footstep,impact,grunt,crunch,rockImpact,splashSound,webShot,volume}=ambience(h,()=>{
    const [west,north]=origin(patch||land)
    const {width,height}=(patch||land).geometry.parameters
    return {walk:journey,span:span(),x:(west+width/2+controls.target.x)*20,z:(north+height/2+controls.target.z)*20}
  })
  document.addEventListener('visibilitychange',draw)
  story.addEventListener('close',schedule)
  function animate(now){
    framePending=false
    if(opening||document.hidden||document.body.classList.contains("walking")&&!journey)return
    if(journey){
      schedule()
      if(now-previousFrame<1000/60-1)return
      const dt=Math.min(.08,(now-previousFrame)/1000)
      previousFrame=now
      journey.update(dt)
      if(!journey)return
      if(moving())clockWater.value+=dt
      drawBuildings?.(patch,enhanced.value,true)
      summit?.(patch,journey.length-journey.state.d<160,true,journey.state.clearSky,journey.state.quality===3,journey.state.afterSunset)
      renderer.render(scene,journey.camera)
      return
    }
    // A stationary overview needs no animation loop. A gesture wakes the
    // renderer on input and once more at full quality when it settles.
    const animateScene=!interacting&&!story.open&&!$('#atlas').open&&moving()&&(patch||span()<12||following)
    if(animateScene)schedule()
    if(cameraDirty){
      renderMap()
      previousFrame=now
      return
    }
    if(!animateScene)return
    const elapsed=now-previousFrame
    if(elapsed<1000/20)return
    previousFrame=now
    const dt=Math.min(elapsed/1000,.12)
    drive(dt)
    clockWater.value+=dt
    summit?.(patch,enhanced.value)
    boats?.(!patch&&span()<12,dt)
    if(following?.flight&&patch&&enhanced.value){
      const flyer=patch.userData.flyer
      if(flyer?.visible){
        flyer.getWorldPosition(following.position)
        camera.position.sub(controls.target).add(following.position)
        controls.target.copy(following.position)
        renderMap()
        return
      }
      if(flyer)following=null
    }
    if(following&&!patch&&!following.flight){
      camera.position.sub(controls.target).add(following.position)
      controls.target.copy(following.position)
      renderMap()
      return
    }
    renderer.render(scene,camera)
  }
  function renderMap(){
    cameraDirty=false
    const ratio=interacting?Math.min(fullRatio,1):fullRatio
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
    const width=span(),mesh=patch||land
    sectionMode(mesh,width)
    const now=performance.now()
    if(!interacting||now-lastDetail>=220){
      lastDetail=now
      patch?.userData.refine?.(width)
      updateDetail()
      drive(0)
      summit?.(patch,enhanced.value)
      const showBoats=moving()&&!patch&&width<12
      boats?.(showBoats,0)
      if(showBoats)$('#osm').hidden=false
      renderScenery?.(mesh,enhanced.value&&controls.enabled,$('#trees').checked,roadLayer.cleared,buildingToggle.checked ? drawBuildings?.cells : null)
    }
    renderer.render(scene,camera)
    measure.project()
    const occupied=drawLabels(mesh,controls.enabled&&$("#labels").checked)
    minor(mesh,controls.enabled,occupied||[])
    pins(patch,camera,width,h,land.scale.y)
    drawHeights(mesh,controls.enabled)
  }
  $('#trees').onchange=()=>{wooded.value=$('#trees').checked;draw()}
  function resize(){
    const {clientWidth,clientHeight}=document.documentElement
    const aspect=clientWidth/clientHeight
    const width=Math.max(59,30*aspect)
    camera.left=-width/2
    camera.right=width/2
    camera.top=width/2/aspect
    camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    renderer.setSize(clientWidth,clientHeight)
    draw()
  }
  controls.addEventListener('change',cameraChanged)
  addEventListener('resize',resize)
  const optional={'fields.png':fields,'lysebotn-shore.png':quay,'habitat.png':habitat,'normals.webp':slopes,'vegetation.webp':vegetation,
    'canopy.webp':canopyMap,'relief.webp':fineRelief}
  let fullHabitat
  const upgraded=new Set()
  async function texture(name,uniform,full){
    const tex=await new T.TextureLoader().loadAsync((full?'./':'./overview/')+name+(uniform===habitat?'?v=4':'?v=3'))
    if(!full&&upgraded.has(name)){tex.dispose();return}
    if(full)upgraded.add(name)
    if(uniform===canopyMap){
      tex.colorSpace=T.SRGBColorSpace
      tex.wrapS=tex.wrapT=T.RepeatWrapping
    }else if(uniform===material)tex.colorSpace=T.SRGBColorSpace
    else if(uniform===quay||uniform===fineRelief||uniform===vegetation)tex.format=T.RedFormat
    tex.anisotropy=4
    const key=uniform===material?'map':'value'
    uniform[key].dispose()
    uniform[key]=tex
    if(full&&uniform===habitat)fullHabitat=tex.image
    draw()
  }
  function upgradeTextures(){
    for(const [name,uniform] of Object.entries({...optional,'surface.webp':material})){
      if(uniform===quay||uniform===fields)continue
      if(patch&&(uniform===material||uniform===slopes||uniform===fineRelief))continue
      if(!patch&&span()>10&&uniform!==material&&uniform!==slopes)continue
      once(name,()=>texture(name,uniform,true))
    }
  }
  resize()
  for(const [name,uniform] of Object.entries(optional)){
    texture(name,uniform,uniform===quay||uniform===fields).catch(console.warn).finally(done)
  }
  $('#plain').onchange=e=>{
    $('#trees').disabled=e.target.checked
    enhanced.value=!e.target.checked
    draw()
  }
  $('#preview').remove()
  $('#message').remove()
  function setScale(value){
    $('#scale').value=value
    $('#scale').dispatchEvent(new Event('input'))
  }
  $('#trueScale').onclick=()=>setScale(1)
  $('#relief').onclick=()=>setScale(2)
  $('#scale').oninput=e=>{
    land.scale.y=Number(e.target.value)
    if(patch){
      const delta=controls.target.y*(land.scale.y/patch.scale.y-1)
      controls.target.y+=delta
      camera.position.y+=delta
      patch.scale.y=land.scale.y
      controls.update()
    }
    $('output').value=land.scale.y+'×'
    $('#settings').dataset.scale=$('output').value
    $('#trueScale').setAttribute('aria-pressed',land.scale.y===1)
    $('#relief').setAttribute('aria-pressed',land.scale.y===2)
    draw()
  }
  // Close-ups use local kilometre coordinates, with one vertex per metre.
  // Panning and cursor zoom may leave the target behind the visible terrain.
  const raycaster=new T.Raycaster()
  function anchor(){
    const mesh=patch||land
    camera.updateMatrixWorld()
    mesh.updateMatrixWorld()
    raycaster.setFromCamera(new T.Vector2(0,0),camera)
    const hit=raycaster.intersectObjects(mesh.userData.tiles,false)[0]
    if(hit)controls.target.copy(hit.point)
  }
  renderer.domElement.addEventListener('pointerdown',event=>{
    if(controls.enabled&&event.button===0)anchor()
  },true)
  keyboard(camera,controls,anchor)
  let hintTimer
  const hint=$('#keyhint')
  // Safari exposes trackpad pinches as scale gestures. Chromium and Firefox
  // already deliver control-wheel events to OrbitControls on the canvas.
  const surface=renderer.domElement
  let pinchScale=0
  function onGesture(event){
    if(event.type==='gesturestart'){
      if(event.target!==surface||(!controls.enabled&&!journey))return
      pinchScale=event.scale||1
    }
    if(!pinchScale)return
    event.preventDefault()
    if(event.type==='gestureend'){pinchScale=0;return}
    if(!(event.scale>0)||event.scale===pinchScale)return
    const deltaY=100*Math.log(event.scale/pinchScale)/Math.log(.95)
    pinchScale=event.scale
    surface.dispatchEvent(new WheelEvent('wheel',{deltaY,clientX:event.clientX,clientY:event.clientY,bubbles:true,cancelable:true}))
  }
  for(const name of ['gesturestart','gesturechange','gestureend'])
    window.addEventListener(name,onGesture,{capture:true,passive:false})
  function zoomInput(){
    if(!controls.enabled||compact.matches||panel.open||document.querySelector('dialog[open]'))return
    hint.classList.add('active')
    clearTimeout(hintTimer)
    hintTimer=setTimeout(()=>hint.classList.remove('active'),2600)
  }
  renderer.domElement.addEventListener('wheel',zoomInput,{passive:true})
  for(const id of ['plus','minus'])$('#'+id).addEventListener('click',zoomInput)
  addEventListener('keydown',e=>{if(e.defaultPrevented&&['+','=','-','−','_'].includes(e.key))zoomInput()})
  panel.addEventListener('toggle',()=>hint.classList.remove('active'))
  const measure=inspectMap(renderer.domElement,camera,controls,()=>patch||land,roadLayer,shore,quay,places,origin)
  const light=sunlight(()=>patch||land,draw,h)
  const buttons=[...document.querySelectorAll('[data-site]')]
  function releasePatch(){
    selectPlace()
    following=null
    if(patch){
      scene.remove(patch)
      patch.children[0].children.forEach(face=>{
        face.geometry.dispose()
        face.material.dispose()
      })
      patch.geometry.dispose()
      patch.userData.exposure.dispose()
      patch.userData.water?.dispose()
      patch.material.map.dispose()
      patch.material.dispose()
      patch=null
    }
  }
  function overview(){
    releasePatch()
    $('#walk').hidden=true
    $('#gpx').hidden=true
    $('#peak').hidden=true
    $('h1').textContent='Lysefjord'
    document.title='Lysefjord · Rogaland'
    if(new URLSearchParams(location.search).has('view')){
      const url=new URL(location.href)
      url.searchParams.delete('view')
      url.searchParams.delete('hike')
      history.replaceState(null,'',url)
    }
    land.visible=true
    buttons.forEach(b=>b.hidden=false)
    $('#back').hidden=true
    $('#hike').hidden=true
    controls.maxZoom=3600
    controls.reset()
    share()
    light()
  }
  $('#back').onclick=overview
  const walk=$('#walk')
  walk.addEventListener('drop-in',e=>startWalk(e.detail))
  walk.onclick=()=>startWalk()
  async function startWalk(startPoint,resume){
    if(journey||!patch?.userData.corner||!controls.enabled)return
    const mesh=patch,site=activeSite.dataset.site
    const savedScale=patch.scale.y
    const label=walk.textContent
    walk.disabled=true
    walk.textContent=document.documentElement.lang==='nb'?'Laster tur…':'Loading walk…'
    try{
      const [module,lines]=await Promise.all([walkModule(),roadLayer.layers[1].data||fetch('./trails.json?v=3').then(r=>r.json())])
      if(mesh!==patch)return
      document.body.classList.add('walking')
      following=null
      controls.enabled=false
      patch.scale.y=1
      panel.open=false
      patch.children[0].visible=false
      sectionMode(patch,.1)
      for(const l of roadLayer.layers){
        l.line.visible=false
        if(l.edge)l.edge.visible=false
      }
      renderScenery?.(patch,false,false,roadLayer.cleared,null)
      summit?.(patch,false)

      function finish(){
        journey=null
        document.body.classList.remove('walking')
        controls.enabled=true
        mesh.scale.y=savedScale
        mesh.children[0].visible=true
        history.replaceState(history.state,'',shareURL())
        draw()
      }
      try{
        journey=await module.journey({renderer,footstep,impact,grunt,crunch,rockImpact,splashSound,webShot,volume,resume,startPoint,site,scene,patch,land,canvas:renderer.domElement,lines,
          nb:document.documentElement.lang==='nb',reduced:!moving(),finish,
          switchLanguage(saved){
            translate(document.documentElement.lang!=='nb')
            startWalk(null,saved)
          }},earlyWalk)
        schedule()
      }catch(e){finish();throw e}
    }catch(err){
      console.error(err)
      alert(document.documentElement.lang==='nb'?'Kunne ikke starte turen':'Could not start walk')
    }finally{walk.disabled=false;walk.textContent=label}
  }
  const gpx=$('#gpx')
  gpx.onclick=async()=>{
    const site=activeSite.dataset.site,mesh=patch
    gpx.disabled=true
    try{
      const [lines,{grid}]=await Promise.all([roadLayer.layers[1].data||fetch('./trails.json?v=3').then(r=>r.json()),fetch('./locations.json?v=2').then(r=>r.json())])
      const [x,z]=mesh.userData.corner
      downloadTrack(site==='kjerag'?'Øygardsstølen – Kjeragbolten':'Preikestolen',track(site,lines),grid,'Kartverket · Turrutebasen / NHM DTM',(a,b)=>mesh.userData.summitHeight(a-x*1000,b-z*1000))
    }catch(error){
      console.warn(error)
      alert(document.documentElement.lang==='nb'?'Kunne ikke laste ned GPX':'Could not download GPX')
    }finally{gpx.disabled=false}
  }
  $('#hike').onclick=()=>loadSite(activeSite,true)
  $('#peak').onclick=()=>loadSite(activeSite,false)
  let activeSite
  $('#home').onclick=()=>{overview();setScale(1)}
  for(const button of buttons){
    button.onclick=()=>loadSite(button,true)
    button.disabled=false
  }
  async function loadSite(button,hike){
    const swap=!!patch
    const trigger=swap?$(hike?'#hike':'#peak'):button
    const before=trigger.textContent
    panel.open=false
    buttons.forEach(b=>b.disabled=true)
    const label=button.textContent
    following=null
    controls.enabled=false
    const lock=[...document.querySelectorAll('nav button,input,.presets button,#places button')]
    lock.forEach(el=>el.disabled=true)
    trigger.textContent=before+' …'
    try{
      const preik=button.dataset.site==='preikestolen'
      const [bytes,texture,exposure,water,terrain]=await (earlyTile||loadTile(button.dataset.site,hike,
        hike||swap||pending||initialScene?null:locate(button.dataset.site)))
      const heights=new Uint16Array(bytes)
      const [cols,rows]=hike?(preik?[3600,1600]:[4600,2000]):[preik?1000:1800,1000]
      if(heights.length!==(rows+1)*(cols+1))throw Error('Invalid 1 m tile')
      const step=hike?2:1
      const surface=new T.PlaneGeometry(cols/1000,rows/1000,cols/step,rows/step)
      surface.rotateX(-Math.PI/2)
      for(let j=0,k=0;j<=rows;j+=step)for(let i=0;i<=cols;i+=step)
        surface.attributes.position.setY(k++,heights[j*(cols+1)+i]/20000)
      surface.computeVertexNormals()
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=4
      releasePatch()
      patch=new T.Mesh(surface,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
      patch.material.onBeforeCompile=shader=>{
        applyLandscape(shader,patch,false)
        applyContours(shader,false)
      }
      patch.userData.water=water
      patch.userData.exposure=exposure
      patch.userData.coords=button.dataset.site==='preikestolen'?[58.986,6.188]:[59.034,6.594]
      if(hike)patch.userData.corner=preik?[6.3,13]:[32,8.1]
      solid(patch,-.06)
      sections(patch,100)
      if(hike){
        terrain.hikeTerrain(patch,heights,camera)
      }
      scene.add(patch)
      land.visible=false
      buttons.forEach(b=>b.hidden=true)
      activeSite=button
      document.title=$('h1').textContent=preik?'Preikestolen':'Kjerag'
      walk.hidden=!hike
      gpx.hidden=!hike
      $('#peak').hidden=!hike
      $('#peak').textContent='← '+label
      $('#back').hidden=false
      const url=new URL(location.href)
      url.searchParams.set('hike',hike?'1':'0')
      url.searchParams.set('view',button.dataset.site)
      history.replaceState(null,'',url)
      $('#hike').hidden=hike
      patch.scale.y=land.scale.y
      controls.target.set(0,(preik ? .34 : .53)*patch.scale.y,0)
      camera.position.copy(controls.target).add(preik?new T.Vector3(45,75,50):new T.Vector3(-45,85,-45))
      if(hike){
        if(!preik)setScale(1)
        controls.target.set(preik?0:.0887803,preik?.5379693*patch.scale.y:.9516359,preik?.0356345:.2669179)
        camera.position.setFromSphericalCoords(100,preik?1.0546146:1.0372577,preik?.321102:2.8595436).add(controls.target)
        if(!$('#trails').checked){$('#trails').checked=true;$('#trails').onchange()}
      }
      controls.maxZoom=15000
      camera.zoom=(camera.right-camera.left)/Math.max(preik?1.65:2.08,(2.04+.65*(patch.scale.y-1))*innerWidth/innerHeight)
      if(hike){
        camera.zoom=preik?Math.min(13.6560975,camera.right*2/Math.max(4.32,1.88*innerWidth/innerHeight)):10.8256881
      }
      camera.updateProjectionMatrix()
      controls.update()
      light()
    }catch(error){
      console.error(error)
      overview()
      alert('Unable to load 1 m terrain · Kunne ikke laste terrenget')
    }finally{
      document.querySelector('.locator')?.remove()
      controls.enabled=true
      if(patch&&pending)restore()
      else if(patch&&initialScene)visit(initialScene)
      else pending=false
      initialScene=null
      share()
      draw()
      lock.forEach(el=>el.disabled=false)
      trigger.textContent=before
      buttons.forEach(b=>b.disabled=false)
    }
  }
  const scenes={
    bolt:[475.7,981.70,406.75,11,87.5,64,48.5],
    rim:[541,602.35,477,12,25,28,90],
    picnic:[536,603,463,42,57,65,70],
    lunch:[250,905.5,396,9,-22,12,-90],
    jump:[111,840,209,24,-31,24,-90],
    falls:[-138,485,112,1850,-54,36,-90]
  }
  function visit(id){
    if(!patch||!Object.hasOwn(scenes,id))return
    following=id==='jump'?{flight:true,position:new T.Vector3()}:null
    const [x,y,z,span,east,up,south]=scenes[id]
    controls.target.set((x-500)/1000,y/1000*patch.scale.y,(z-(['picnic','rim'].includes(id)?500:100))/1000)
    if(patch.userData.corner)controls.target.add(['picnic','rim'].includes(id)?new T.Vector3(1.3,0,.3):new T.Vector3(-1.4,0,.3))
    camera.position.copy(controls.target).add(new T.Vector3(east,up,south))
    if(following?.flight&&patch.userData.flyer){
      const arm=camera.position.clone().sub(controls.target)
      patch.userData.flyer.getWorldPosition(controls.target)
      camera.position.copy(controls.target).add(arm)
    }
    camera.zoom=Math.min(controls.maxZoom,camera.right*2000/(span*Math.max(1,innerWidth/innerHeight*.69)))
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  // Shared regional cameras keep the original 36 km map's centre.
  let initialScene=Object.hasOwn(scenes,view)?view:null
  const saved=location.hash.startsWith('#camera=')?location.hash.slice(8).split(',').map(Number):[]
  const valid=saved.length===7&&saved.every(Number.isFinite)&&saved.slice(0,3).every(n=>Math.abs(n)<1000)&&
    Math.abs(saved[3])<=Math.PI+.001&&saved[4]>=0&&saved[4]<=Math.PI/2&&saved[5]>0&&saved[6]>=1&&saved[6]<=5
  let pending=valid
  function restore(){
    if(!pending)return
    pending=false
    const [x,y,z,theta,phi,zoom,scale]=saved
    setScale(scale)
    controls.target.set(x,y,z-(patch?0:1))
    camera.position.setFromSphericalCoords(100,phi,theta).add(controls.target)
    camera.zoom=T.MathUtils.clamp(zoom,controls.minZoom,controls.maxZoom)
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  function shareURL(){
      const arm=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      const values=[controls.target.x,controls.target.y,controls.target.z+(patch?0:1),arm.theta,arm.phi,camera.zoom,land.scale.y]
      const url=new URL(location.href)
      url.hash='camera='+values.map(v=>Number(v.toFixed(7))).join(',')
      return url.href
  }
  const atlas=$('#atlas')
  atlas.addEventListener('close',schedule)
  explore({camera,controls,land,mesh:()=>patch||land,draw,places,shareURL,
    go(name){
      if(!Object.hasOwn(places,name))return
      atlas.close()
      if(patch)overview()
      if(name==='Månafossen'){
        controls.target.set(-2.365,.221*land.scale.y,9.847)
        camera.position.set(-68,75,-73).add(controls.target)
        camera.zoom=(camera.right-camera.left)/Math.max(.265,.21*innerWidth/innerHeight)
        camera.updateProjectionMatrix()
        controls.update()
        selectPlace(name)
        draw()
        return
      }
      following=null
      const [x,z]=places[name]
      const i=Math.max(0,Math.round(x/50))+901*Math.round(z/50)
      const y=land.geometry.attributes.position.getY(i)*land.scale.y
      controls.target.set(Math.max(0,x)/1000-22.5,y,z/1000-19)
      camera.position.set(0,76,65).add(controls.target)
      camera.zoom=Math.min(controls.maxZoom,span()*camera.zoom/(x<0?12:3))
      camera.updateProjectionMatrix()
      controls.update()
      selectPlace(name)
      draw()
    }
  })
  let ticket
  function share(){
    if(opening||ticket||!controls.enabled||pending||following)return
    ticket=setTimeout(()=>{
      ticket=null
      if(!controls.enabled||following)return
      const url=new URL(shareURL())
      if(url.href!==location.href)history.replaceState(null,'',url)
    },125)
  }
  controls.addEventListener('change',share)
  $('#scale').addEventListener('input',share)
  addEventListener('pagehide',()=>clearTimeout(ticket))
  controls.addEventListener('start',()=>{following=null})
  addEventListener('keydown',e=>{if(/^[wasd]$/i.test(e.key))following=null})
  if(!valid&&['rib','ferry','oanes','lysebotn'].includes(view)&&motion.checked){
    ensureBoats()
    following=boats.views[view]
    boats(true,0)
    controls.target.copy(following.position)
    camera.position.copy(controls.target).add(new T.Vector3(-46,36,80))
    controls.maxZoom=3600
    camera.zoom=camera.right*2/(view==='rib' ? .032 : view==='ferry' ? .09 : .125)
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  const architecture={
    gilja:[12478,34142,1060],byrkjedal:[16065,37192,850],byrkjedalstunet:[15856,37336,210],
    goats:[9052,14871,30],seals:[11210,13343,17],florli:[23587,11891,72],kallali:[21950,12100,1450],jumps:[32579,9441,180],
    lake:[5900,2737,1550],ross:[18823,21419,93],rossdalen:[18010,21420,4300],farms:[3800,23200,880],tractor:[3605,23165,106],forsandkirke:[3836,23325,88],hengjanefossen:[11905,12805,155],kjeragfossen:[32210,9430,1920],stream:[9051,14904,88],
    songesand:[17303,10964,323],basecamp:[6527,13430,107],parking:[6531,13377,310],hytte:[6541,13525,110],
    lookout:[36302,8374,81],dirdal:[8786,31783,92],wharf:[8186,30812,132],
    frafjord:[14128,30510,210],marina:[14076,29876,115],village:[36148,7411,281],
    switchbacks:[36850,7820,980],schools:[535,9050,370],fjelltun:[463,9110,190],church:[1075,9247,83],
    steelworks:[805,10023,390],hotel:[1074,10012,105],lodge:[36130,7454,156],
    chapel:[36995,7085,87],lauvvik:[1332,23944,134],'oanes-quay':[2513,22722,128]
  }
  if(view==='rossdalen'||view==='ross'){
    $('#trails').checked=true
    $('#trails').onchange()
  }
  if(Object.hasOwn(architecture,view)){
    const [x,z,span]=architecture[view]
    const u=x/50,v=z/50,k=Math.floor(v)*901+Math.floor(u),a=u%1,b=v%1
    const y=(h[k]+a*(h[k+1]-h[k])+b*(h[k+901]-h[k])+Math.max(0,a+b-1)*(h[k]-h[k+1]-h[k+901]+h[k+902]))/1000
    controls.target.set(x/1000-22.5,y+.005,z/1000-19)
    if(view==="kjeragfossen")controls.target.y=.48
    if(view==="jumps")controls.target.y=.677
    const angles={gilja:[36,116,46],byrkjedal:[4,124,47],byrkjedalstunet:[98,85,32],goats:[85,49,47],florli:[-76,86,-40],kallali:[-24,55,-90],jumps:[-40,24,-95],ross:[95,34,12],rossdalen:[0,110,40],church:[-48,32,75],forsandkirke:[-75,34,-65],hengjanefossen:[48,33,87],stream:[90,22,-18],kjeragfossen:[-24,74,-92],songesand:[-12,37,93],basecamp:[54,39,83],parking:[10,125,37],hytte:[58,43,87],switchbacks:[16,75,-80],lookout:[-24,47,-90],dirdal:[-12,54,-90],wharf:[-36,31,-93],frafjord:[-89,90,-15],marina:[95,43,-23],village:[94,52,-23]}
    camera.position.copy(controls.target).add(new T.Vector3(...(angles[view]||[-46,58,80])))
    camera.zoom=Math.min(controls.maxZoom,camera.right*2000/Math.max(span,span*.61*innerWidth/innerHeight))
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  if(view==='bridge'){
    controls.target.set(-18.514,.045,1.881)
    camera.position.copy(controls.target).add(new T.Vector3(-65,33,50))
    camera.zoom=camera.right*2/Math.max(.96,.66*innerWidth/innerHeight)
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  const tile=initialScene?(['picnic','rim'].includes(initialScene)?'preikestolen':'kjerag'):view
  const detail=buttons.find(button=>button.dataset.site===tile)
  if(detail){
    // Legacy camera hashes without a hike flag use summit-local coordinates.
    const mode=new URLSearchParams(location.search).get('hike')
    await loadSite(detail,!initialScene&&(mode==='1'||(mode!=='0'&&!valid)))
    if(opening){
      if(patch&&activeSite===detail){
        // These scene layers normally start on the first map frame.
        interacting=navigating.value=false
        updateDetail()
        await startWalk(null,resume)
      }
      earlyTile=earlyWalk=null
      opening=false
      document.documentElement.classList.remove('opening-walk')
      draw()
    }
  }
  else restore()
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
