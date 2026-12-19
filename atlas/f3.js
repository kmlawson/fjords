// Camera pins from guide.js, with ground heights sampled at the same grid
// points in detail/preikestolen-hike.bin (1 m cells, 20 units per metre).
import {trailPhotos,media} from '../walk/photo-data.js?v=21'
const elevations={34:369.55,33:420.9,3344:418.7,3338:536.15,3339:536.2,
  3260:554.85,3261:580.6,3327:597.55,6877:554.95,59:544.3,6784:547.9,
  41:549.75,3249:542.8,46:583.5,6928:0,6931:0,3207:583.5,51:598.3}
const stops=trailPhotos.slice().sort((a,b)=>a[1]-b[1])
let current=0

export function render(root,{nb,camera,controls,land,mesh,draw,close,shareURL}){
  root.innerHTML=`
    <style>
      .photoTrail{display:grid;gap:12px}
      .photoTrail video,.photoTrail img{display:block;width:100%;height:clamp(145px,42dvh,460px);object-fit:contain;background:#102f32;border-radius:7px}
      .photoTrail div{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .photoTrail output{font-variant-numeric:tabular-nums}
      .photoTrail button:disabled{opacity:.45;cursor:default}
      .photoTrail a:last-child{background:#204e45;color:#fff;padding:10px 14px;border-radius:6px;text-align:center}
    </style>
    <section class="photoTrail">
      <div><b>Preikestolen</b><output></output></div>
      <a target="_blank" rel="noopener"><img></a>
      <strong aria-live="polite"></strong>
      <div>
        <button type="button">← ${nb?'Forrige':'Previous'}</button>
        <button type="button">${nb?'Neste':'Next'} →</button>
      </div>
      <a>${nb?'Vis fotostedet på turkartet':'Show photo location on the trail map'} →</a>
    </section>`
  const [full,location]=root.querySelectorAll('a')
  const [prev,next]=root.querySelectorAll('button')
  const video=media(3207,nb?"Video fra fjellhylla":"Ledge video")
  full.after(video)
  function show(index){
    current=index
    const [id,east,south,en,no]=stops[index]
    const height=elevations[id]
    const caption=root.querySelector('strong').textContent=nb?no:en
    video.pause()
    video.hidden=id!==3207
    full.hidden=!video.hidden
    if(video.hidden){
      full.replaceChildren(media(id,caption))
      full.href='./views/'+id+'.jpg'
    }
    root.querySelector('output').textContent=(index+1)+(nb?' av ':' of ')+stops.length
    prev.disabled=index===0
    next.disabled=index===stops.length-1
    location.hidden=height===undefined
    if(location.hidden)return
    // Centre the matching pin in the 3.6 × 1.6 km hike mesh.
    const scale=land.scale.y
    const target=[(east-8100)/1000,height/1000*scale,(south-13800)/1000]
    const zoom=(camera.right-camera.left)/.32
    const url=new URL(shareURL())
    url.searchParams.set('view','preikestolen')
    url.searchParams.set('hike','1')
    url.hash='camera='+[...target,0,.55,zoom,scale].join(',')
    location.href=url.href
    location.onclick=e=>{
      if(mesh().userData.corner?.[0]!==6.3||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      close()
      controls.target.set(...target)
      camera.position.setFromSphericalCoords(100,.55,0).add(controls.target)
      camera.zoom=zoom
      camera.updateProjectionMatrix()
      controls.update()
      draw()
    }
  }
  prev.onclick=()=>show(current-1)
  next.onclick=()=>show(current+1)
  show(current)
  return ()=>video.pause()
}
