import {Vector3} from './vendor/three.module.min.js'

const $=s=>document.querySelector(s)
const nb=()=>document.documentElement.lang==='nb'
const bar=$('#selection'),card=$('#story')
const photos=[
  [34,7206,13681,'Revsvatnet from above','Revsvatnet sett ovenfra'],
  [33,7375,13685,'Above the treetops','Over tretoppene'],
  [59,8521,13621,'On the trail in low cloud','På stien i lavt skydekke'],
  [41,9263,13773,'Across the plateau','Over fjellplatået'],
  [46,9505,13898,'The fjord from the ledge','Fjorden fra fjellhylla']
]
const covers={Preikestolen:51,Lysefjord:76,Røssdalen:92}
let selected,places
function title(){
  if(selected==='mountain')return nb()?'Kjerag · fjell':'Kjerag · mountain'
  return selected==='Kjerag'?'Kjerag · Nesatindane':selected
}
function picture(id,caption){
  const link=document.createElement('a'),img=new Image()
  link.href=img.src='./views/'+id+'.jpg'
  link.target='_blank'
  img.alt=caption
  link.append(img)
  card.append(link)
}
function open(heading){
  card.replaceChildren()
  const close=document.createElement('button'),h=document.createElement('h2')
  close.textContent='×'
  close.ariaLabel=nb()?'Lukk':'Close'
  close.onclick=()=>card.close()
  h.textContent=heading
  card.append(close,h)
  card.showModal()
  card.scrollTop=0
}
$('#learn').onclick=async()=>{
  open(title())
  if(covers[selected])picture(covers[selected],title())
  const p=document.createElement('p')
  p.textContent=nb()?'Laster…':'Loading…'
  card.append(p)
  try{
    places??=await fetch('./places.json').then(r=>r.json())
    const data=places[selected]
    p.textContent=data[nb()?'nb':'en']
    for(const row of data.links){
      const a=document.createElement('a')
      a.textContent=row[+nb()]+' ↗'
      a.href=row[2]
      a.target='_blank'
      p.append(a)
    }
  }catch{p.textContent=nb()?'Kunne ikke laste teksten.':'Could not load the text.'}
}
export function selectPlace(name){
  selected=name
  bar.hidden=!name
  if(name)bar.querySelector('b').textContent=title()
}
bar.lastElementChild.onclick=()=>selectPlace()
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){
      dialog.close()
      selectPlace()
      $('footer details').open=false
    }
  })
}
addEventListener('keydown',e=>{if(e.key==='Escape')selectPlace()})
for(const photo of photos){
  const pin=document.createElement('button')
  pin.className='cameraPin'
  pin.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7H7L9 4H15L17 7H22V20H2Z"/><circle cx="12" cy="13" r="4"/></svg>'
  pin.hidden=true
  pin.onclick=()=>{
    selectPlace()
    const caption=photo[3+Number(nb())]
    open(caption)
    picture(photo[0],caption)
  }
  document.body.append(pin)
  photo.push(pin)
}
export function language(){
  for(const el of document.querySelectorAll('dialog [data-nb]')){
    el.dataset.en??=el.textContent
    el.textContent=nb()?el.dataset.nb:el.dataset.en
  }
  $('#learn').textContent=nb()?'Les mer':'Learn More'
  bar.lastElementChild.ariaLabel=nb()?'Lukk':'Close'
  for(const photo of photos)photo[5].title=(nb()?'Bilde · ':'Photo · ')+photo[3+Number(nb())]
  selectPlace(selected)
}
const point=new Vector3()
export function pins(mesh,camera,span){
  const show=mesh?.userData.corner?.[0]===6.3&&span<1.8
  const taken=[]
  for(const [,east,south,,,pin] of photos){
    pin.hidden=true
    if(!show)continue
    const x=east-6300,z=south-13000
    point.set(x/1000-1.8,mesh.userData.sample(x,z)*mesh.scale.y/1000,z/1000-.8).project(camera)
    const u=(1+point.x)*innerWidth/2,v=(1-point.y)*innerHeight/2
    if(u<20||u>innerWidth-55||v<96||v>innerHeight-80||taken.some(([a,b])=>Math.hypot(a-u,b-v)<40))continue
    taken.push([u,v])
    pin.style.left=u+'px'
    pin.style.top=v+'px'
    pin.hidden=false
  }
}
