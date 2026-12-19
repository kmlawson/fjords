// Camera pins from guide.js, with ground heights sampled at the same grid
// points in detail/preikestolen-hike.bin (1 m cells, 20 units per metre).
const stops=[
  [34,7206,13681,369.55,'Revsvatnet from above','Revsvatnet sett ovenfra'],
  [33,7375,13685,420.9,'Above the treetops','Over tretoppene'],
  [59,8521,13621,544.3,'On the trail in low cloud','På stien i lavt skydekke'],
  [41,9263,13773,549.75,'Across the plateau','Over fjellplatået'],
  [46,9505,13898,583.5,'The fjord from the ledge','Fjorden fra fjellhylla']
]
let current=0

export function render(root,{nb,camera,controls,land,mesh,draw,close,shareURL}){
  root.innerHTML=`
    <style>
      .photoTrail{display:grid;gap:12px}
      .photoTrail img{display:block;width:100%;height:clamp(145px,42dvh,460px);object-fit:contain;background:#102f32;border-radius:7px}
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
  const img=root.querySelector('img')
  function show(index){
    current=index
    const [id,east,south,height,en,no]=stops[index]
    img.alt=root.querySelector('strong').textContent=nb?no:en
    full.href=img.src='./views/'+id+'.jpg'
    root.querySelector('output').textContent=(nb?'Bilde ':'Photo ')+(index+1)+(nb?' av ':' of ')+stops.length
    prev.disabled=index===0
    next.disabled=index===stops.length-1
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
}
