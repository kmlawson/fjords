let removeOverlay

// The orthographic camera uses kilometres. Horizontal scale is independent of pitch.
function scale(camera,width){
  const metresPerPixel=1000*(camera.right-camera.left)/(camera.zoom*width)
  const limit=96*metresPerPixel
  const unit=10**Math.floor(Math.log10(limit))
  const metres=[5,2,1].find(n=>n*unit<=limit)*unit
  return {pixels:metres/metresPerPixel,label:metres>=1000?metres/1000+' km':metres+' m'}
}

function northUp({controls,camera,draw}){
  const p=camera.position,t=controls.target
  p.z=t.z+Math.hypot(p.x-t.x,p.z-t.z)
  p.x=t.x
  controls.update()
  draw()
}

function show(api){
  const {camera,controls}=api
  const overlay=document.createElement('div')
  overlay.id='mapCompass'
  overlay.innerHTML=`
    <style>
      #mapCompass{position:fixed;right:4%;top:calc(4% + clamp(84px,4.6vw + 38px,106px));display:flex;align-items:center;gap:6px;pointer-events:none;z-index:1}
      #mapCompass button{pointer-events:auto;padding:0;width:44px;height:44px;border-radius:50%;box-shadow:0 2px 8px #142c2833}
      #mapCompass span{display:grid;justify-items:center;padding:3px 7px 6px;background:#fffef7e6;font:600 11px system-ui;border-radius:4px}
      #mapCompass i{height:5px;border:solid currentColor;border-width:0 1.5px 1.5px}
      @media(max-width:700px),(max-height:520px),(max-aspect-ratio:4/5){
        #mapCompass{right:12px;top:var(--below-places)}
      }
    </style>
    <span><b></b><i></i></span>
    <button type="button"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <text x="20" y="10" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">N</text>
      <path d="M20 12L15 22H25Z" fill="#b5442d"/>
      <path d="M20 34L15 22H25Z" fill="currentColor"/>
    </svg></button>`
  const button=overlay.querySelector('button'),needle=overlay.querySelector('svg')
  const label=overlay.querySelector('b'),bar=overlay.querySelector('i')
  button.onclick=()=>northUp(api)
  function translate(){
    button.ariaLabel=button.title=document.documentElement.lang==='nb'?'Nord opp':'North up'
  }
  const language=new MutationObserver(translate)
  language.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  translate()
  function update(){
    const angle=controls.getAzimuthalAngle()
    needle.style.transform='rotate('+angle+'rad)'
    const {pixels,label:text}=scale(camera,document.documentElement.clientWidth)
    if(label.textContent!==text)label.textContent=text
    bar.style.width=pixels+'px'
  }
  const places=document.getElementById('places')
  function resize(){
    overlay.style.setProperty('--below-places',(places.getBoundingClientRect().bottom+8)+'px')
    update()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(places)
  observer.observe(document.querySelector('header'))
  document.body.append(overlay)
  resize()
  controls.addEventListener('change',update)
  window.addEventListener('resize',resize)
  removeOverlay=()=>{
    observer.disconnect()
    language.disconnect()
    controls.removeEventListener('change',update)
    window.removeEventListener('resize',resize)
    overlay.remove()
    removeOverlay=null
  }
}

export function render(root,api){
  const {nb,close}=api
  const explanation=document.createElement('p')
  explanation.textContent=nb
    ?'Den røde spissen viser nord. Trykk på kompasset for å vende kartet mot nord. Målestokken viser vannrett avstand fra venstre til høyre. Når kartet er på skrå, ser avstander i dybden kortere ut.'
    :'The red tip points north. Tap the compass to turn the map north up. The scale measures horizontal distance from left to right. Tilting the map makes distances into the scene appear shorter.'
  const actions=document.createElement('div')
  actions.className='atlasGrid'
  const toggle=document.createElement('button'),north=document.createElement('button')
  toggle.textContent=removeOverlay
    ?(nb?'Skjul kompass og målestokk':'Hide compass and scale')
    :(nb?'Vis kompass og målestokk':'Show compass and scale')
  toggle.onclick=()=>{
    if(removeOverlay)removeOverlay()
    else show(api)
    close()
  }
  north.textContent=nb?'Nord opp':'North up'
  north.onclick=()=>{northUp(api);close()}
  actions.append(toggle,north)
  root.append(explanation,actions)
}
