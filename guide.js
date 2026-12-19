import {Vector3} from './vendor/three.module.min.js'

const $=s=>document.querySelector(s)
const nb=()=>document.documentElement.lang==='nb'
const bar=$('#selection'),card=$('#story')
import {trailPhotos,fieldViews,media} from './walk/photo-data.js?v=21'
const photos=[
  ...trailPhotos.map(p=>p.slice()),
  [8905,14178,21799,'Meadow on the way to Røssdalen','Eng på vei til Røssdalen'],
  [8913,15849,21576,'Gravel track into Røssdalen','Grusveien inn i Røssdalen'],
  [87,16954,21364,'Shallows beneath the cliffs','Grunt vann under fjellveggene'],
  [88,17868,21458,'Rocky riverbed among the birches','Steinete elveleie i bjørkeskogen'],
  [92,18883,21401,'Boulder field in Røssdalen','Steinura i Røssdalen']
]
// Only load a photo when its article is opened. Keep the originals private.
const galleries={
  Preikestolen:[
    ['pulpit3','The approach to the cliff','På vei ut mot stupet'],
    ['pulpit0','The cliff above Lysefjorden','Preikestolen over Lysefjorden'],
    ['pulpit5','The view along the fjord','Utsikten innover fjorden']
  ],
  Lysefjord:[
    [76,'Lysefjorden from the water','Lysefjorden fra båten'],
    [79,'A waterfall on the north shore','En foss på nordsiden av fjorden']
  ],
  Røssdalen:[
    [87,'Where the valley opens up','Der dalen åpner seg'],
    [92,'Among the boulders in Røssdalen','Mellom steinblokkene i Røssdalen'],
    [88,'Below the valley walls','Under fjellsidene']
  ]
}
const credits=[
  ['Stefan Krause, Germany','Preikestolen_Norge','by-sa/3.0'],
  ['Svein-Magne Tunli','Preikestolen_-_Pulpit_Rock','by-sa/3.0'],
  ['Maarten Heerlien','Preikestolen_6_(52606699320)','by/2.0']
]
function creditPhotos(article){
  const box=element('div',article,nb()?'Bilder i redusert størrelse · ':'Photos resized · ')
  box.className='photoCredits'
  for(const [i,[author,file,license]] of credits.entries()){
    if(i)box.append(' · ')
    const source=element('a',box,author)
    source.href='https://commons.wikimedia.org/wiki/File:'+file+'.jpg'
    box.append(' ')
    const terms=element('a',box,'CC '+license.toUpperCase().replace('/',' '))
    terms.href='https://creativecommons.org/licenses/'+license+'/'
    for(const link of [source,terms]){
      link.target='_blank'
      link.rel='noopener'
    }
  }
}
card.addEventListener('close',()=>card.querySelector('video')?.pause())
function fieldGallery(article){
  const details=element('details',article)
  element('summary',details,nb()?'Fra turen · 10 bilder og 1 video':'From the hike · 10 photos and 1 video')
  details.ontoggle=()=>{
    if(!details.open){details.querySelector('video')?.pause();return}
    if(details.childElementCount>1)return
    for(const photo of fieldViews){
      const caption=photo[nb()?4:3]
      picture(photo[0],caption,details)
      element('p',details,caption)
    }
  }
}
let selected,places
function title(){
  if(selected==='mountain')return nb()?'Kjerag · fjell':'Kjerag · mountain'
  return selected==='Kjerag'?'Kjerag · Nesatindane':selected
}
function element(tag,parent,text){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  parent.append(el)
  return el
}
function picture(id,caption,parent=card){
  if(id===3207){
    parent.append(media(id,caption))
    return
  }
  const link=element('a',parent),img=new Image()
  img.loading='lazy'
  link.href=img.src='./views/'+id+'.jpg'
  link.target='_blank'
  link.rel='noopener'
  img.alt=caption
  link.title=caption
  img.decoding='async'
  link.append(img)
}
function open(heading,story=false){
  card.replaceChildren()
  const head=element('div',card)
  head.className='storyHead'
  const h=element('h2',head,heading)
  h.id='storyTitle'
  if(story){
    const lang=element('button',head,nb()?'English':'Norsk')
    lang.lang=nb()?'en':'nb'
    lang.onclick=()=>{
      $('#lang').click()
      readPlace()
    }
  }
  const close=element('button',head,'×')
  close.className='storyClose'
  close.ariaLabel=nb()?'Lukk':'Close'
  close.onclick=()=>card.close()
  if(!card.open)card.showModal()
  card.scrollTop=0
}
async function readPlace(){
  open(title(),true)
  const article=element('article',card)
  const status=element('p',article,nb()?'Laster…':'Loading…')
  try{
    places??=fetch('./places.json?v=4').then(r=>{
      if(!r.ok)throw Error(r.status)
      return r.json()
    }).catch(e=>{places=null;throw e})
    const records=await places
    if(!article.isConnected||!card.open)return
    const data=records[selected],gallery=galleries[selected]||[]
    const paragraphs=data[nb()?'nb':'en'].split(/\n\s*\n/)
    status.remove()
    for(const [i,text] of paragraphs.entries()){
      const paragraph=element('p',article,text)
      if(i===paragraphs.length-1&&data.links[data.episodeSource]){
        const row=data.links[data.episodeSource]
        const note=element('a',element('sup',paragraph),' ['+(data.episodeSource+1)+']')
        note.href=row[2]
        note.title=row[+nb()]
        note.setAttribute('aria-label',(nb()?'Kilde · ':'Source · ')+note.title)
        note.target='_blank'
        note.rel='noopener noreferrer'
      }
      if(i===0&&gallery.length){
        const figure=element('figure',article)
        figure.className='gallery'+gallery.length
        for(const [id,en,no] of gallery)picture(id,nb()?no:en,figure)
        if(selected==='Preikestolen'){creditPhotos(article);fieldGallery(article)}
      }
    }
    element('h3',article,nb()?'Kilder og videre lesning':'Sources and further reading')
    const list=element('ul',article)
    for(const [index,row] of data.links.entries()){
      const a=element('a',element('li',list),'['+(index+1)+'] '+row[+nb()]+' ↗')
      a.href=row[2]
      a.target='_blank'
      a.rel='noopener noreferrer'
    }
  }catch{
    status.textContent=nb()?'Kunne ikke laste teksten.':'Could not load the text.'
    element('button',article,nb()?'Prøv igjen':'Try again').onclick=readPlace
  }
}
$('#learn').onclick=readPlace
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
  if(photo[0]===3207)pin.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor"><path d="M5 2L18 10 5 18Z"/></svg>'
  pin.hidden=true
  pin.onclick=()=>{
    selectPlace()
    const caption=photo[3+Number(nb())]
    open(caption)
    picture(photo[0],caption)
    for(const other of photos){
      if(other===photo||Math.hypot(other[1]-photo[1],other[2]-photo[2])>45)continue
      const text=other[nb()?4:3]
      element('h3',card,text)
      picture(other[0],text)
    }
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
  for(const photo of photos)photo[5].title=photo[0]===3207?photo[3+Number(nb())]:(nb()?'Bilde · ':'Photo · ')+photo[3+Number(nb())]
  selectPlace(selected)
}
const point=new Vector3()
export function pins(mesh,camera,span,h,scale){
  const show=mesh ? mesh.userData.corner?.[0]===6.3&&span<1.8 : span<3
  const taken=[]
  for(const [,east,south,,,pin] of photos){
    pin.hidden=true
    if(!show)continue
    if(mesh){
      const x=east-6300,z=south-13000
      if(x<0||x>3600||z<0||z>1600)continue
      point.set(x/1000-1.8,mesh.userData.sample(x,z)*mesh.scale.y/1000,z/1000-.8)
    }else{
      const x=east/50,z=south/50,k=Math.floor(z)*901+Math.floor(x),a=x%1,b=z%1
      const y=h[k]+a*(h[k+1]-h[k])+b*(h[k+901]-h[k])+Math.max(0,a+b-1)*(h[k]-h[k+1]-h[k+901]+h[k+902])
      point.set(east/1000-22.5,y*scale/1000,south/1000-19)
    }
    point.project(camera)
    const u=(1+point.x)*innerWidth/2,v=(1-point.y)*innerHeight/2
    if(u<20||u>innerWidth-55||v<96||v>innerHeight-80||taken.some(([a,b])=>Math.hypot(a-u,b-v)<40))continue
    taken.push([u,v])
    pin.style.left=u+'px'
    pin.style.top=v+'px'
    pin.hidden=false
  }
}
