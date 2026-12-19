const storageKey='lysefjord.savedViews.v1'
const sites=['preikestolen','kjerag']
const overlooks=[
  ['rim','Preikestolen · Cliff edge','Preikestolen · Stupkanten'],
  ['picnic','Preikestolen · Plateau','Preikestolen · Platået'],
  ['bolt','Kjeragbolten','Kjeragbolten'],
  ['falls','Kjeragfossen','Kjeragfossen']
]

function valid(item){
  if(typeof item?.name!=='string'||!item.name.trim()||item.name.length>64||
    typeof item.hash!=='string'||!item.hash.startsWith('#camera=')||
    !(sites.includes(item.site)||item.site==='')||typeof item.hike!=='boolean')return false
  const v=item.hash.slice(8).split(',').map(Number)
  return v.length===7&&v.every(Number.isFinite)&&v.slice(0,3).every(x=>Math.abs(x)<1000)&&
    Math.abs(v[3])<=Math.PI+.001&&v[4]>=0&&v[4]<=Math.PI/2&&v[5]>0&&v[6]>=1&&v[6]<=5
}

export function render(root,api){
  const t=(en,nb)=>api.nb?nb:en
  function add(parent,tag,text='',click){
    const el=document.createElement(tag)
    el.textContent=text
    if(click){el.type='button';el.onclick=click}
    parent.append(el)
    return el
  }
  const panel=add(root,'div')
  panel.className='savedViews'
  add(panel,'style',`
    .savedViews h3{margin:1.2em 0 .45em}
    .savedViews p{margin:.5em 0 1em}
    .savedViews button,.savedViews input{font:inherit;border-radius:6px;min-height:42px;padding:6px 10px}
    .savedViews input{min-width:0;margin:0;border:1px solid #25493b66;box-sizing:border-box}
    .savedViews form,.savedViews .row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}
    .savedViews form input,.savedViews .row button:first-child{flex:1 1 10em;text-align:left;justify-content:start}
    .savedViews form button{background:#204e45;color:white}
    .savedViews form button:hover{background:#346d62}
    .savedViews [role=status]:not(:empty){margin:.6em 0;font-weight:600}
    .savedViews .peaks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:6px}
  `)
  const current=new URL(api.shareURL())
  const view=current.searchParams.get('view')
  const site=sites.includes(view)?view:''
  const hike=!!site&&current.searchParams.get('hike')==='1'
  function link(id,hash='',trail=false){
    const url=new URL(location.pathname,location.origin)
    if(id)url.searchParams.set('view',id)
    if(trail)url.searchParams.set('hike','1')
    url.hash=hash
    return url
  }
  function navigate(url){
    api.close()
    if(url.search===location.search){
      history.replaceState(null,'',url)
      location.reload()
    }else location.assign(url)
  }
  const here=link(site,current.hash,hike)
  add(panel,'p',t('Name this camera view to keep it in this browser. Shared links include the angle, zoom and relief.',
    'Gi utsikten et navn for å lagre den i denne nettleseren. Delte lenker tar med vinkel, zoom og høydeskala.'))
  const form=add(panel,'form')
  const input=add(form,'input')
  input.placeholder=input.ariaLabel=t('View name','Navn på utsikten')
  input.required=true
  input.maxLength=64
  add(form,'button',t('Save view','Lagre utsikt')).type='submit'
  const actions=add(panel,'div')
  actions.className='row'
  const status=add(panel,'div')
  status.setAttribute('role','status')
  const manual=add(panel,'input')
  manual.hidden=manual.readOnly=true
  manual.style.display='none'
  manual.ariaLabel=t('View link','Lenke til utsikten')
  function message(text){
    manual.style.display='none'
    manual.hidden=true
    status.textContent=text
  }
  async function copy(url){
    try{
      await navigator.clipboard.writeText(url.href)
      message(t('Link copied','Lenken er kopiert'))
    }catch{
      message(t('Copy the selected link','Kopier den markerte lenken'))
      manual.value=url.href
      manual.hidden=false
      manual.style.display='block'
      manual.focus()
      manual.select()
    }
  }
  add(actions,'button',t('Copy current link','Kopier lenke til utsikten'),()=>copy(here))
  if(navigator.share)add(actions,'button',t('Share','Del'),async()=>{
    try{await navigator.share({title:document.title,url:here.href})}
    catch(e){if(e.name!=='AbortError')await copy(here)}
  })
  add(panel,'h3',t('My views','Mine utsikter'))
  const list=add(panel,'div')
  function read(){
    const saved=JSON.parse(localStorage.getItem(storageKey)||'[]')
    return saved.filter(valid)
  }
  const unavailable=t('Cannot access saved views. You can still copy a link.','Får ikke tilgang til lagrede utsikter. Du kan fortsatt kopiere en lenke.')
  function change(update,success){
    try{
      const items=update(read())
      localStorage.setItem(storageKey,JSON.stringify(items))
      show(items)
      message(success)
      return true
    }catch{message(unavailable);return false}
  }
  function show(items){
    list.replaceChildren()
    if(!items.length)add(list,'p',t('No saved views yet.','Ingen lagrede utsikter ennå.'))
    for(const item of items){
      const row=add(list,'div')
      row.className='row'
      const url=link(item.site,item.hash,item.hike)
      add(row,'button',item.name,()=>navigate(url))
      const copyBtn=add(row,'button',t('Copy link','Kopier lenke'),()=>copy(url))
      copyBtn.ariaLabel=copyBtn.textContent+' · '+item.name
      const del=add(row,'button',t('Delete','Slett'),()=>{
        if(!confirm(t('Delete “','Slette «')+item.name+t('”?','»?')))return
        change(all=>all.filter(v=>v.name!==item.name||v.hash!==item.hash),t('View deleted','Utsikten er slettet'))
      })
      del.ariaLabel=del.textContent+' · '+item.name
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const name=input.value.trim()
    if(!name){input.focus();message(t('Enter a name','Skriv inn et navn'));return}
    const item={name,site,hike,hash:here.hash}
    if(!valid(item)){message(t('Camera unavailable','Kameraet er ikke tilgjengelig'));return}
    try{
      if(read().some(v=>v.name===name)&&!confirm(t('Replace “','Erstatte «')+name+t('”?','»?')))return
    }catch{message(unavailable);return}
    if(change(all=>[item,...all.filter(v=>v.name!==name)],t('View saved','Utsikten er lagret')))input.value=''
  }
  try{show(read())}catch{message(unavailable)}
  add(panel,'h3',t('Summit overlooks','Utsikt fra toppene'))
  const peaks=add(panel,'div')
  peaks.className='peaks'
  for(const [id,en,nb] of overlooks)add(peaks,'button',t(en,nb),()=>navigate(link(id)))
}
