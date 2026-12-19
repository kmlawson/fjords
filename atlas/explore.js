const tools=[
  ['Saved views','Lagrede utsikter'],['Terrain profile','Terrengprofil'],
  ['Photo trail','Fototur'],['Compass & scale','Kompass og målestokk'],
  ['Fjord history','Fjordhistorie'],['Read the landscape','Les landskapet'],
  ['Choose a hike','Velg en tur'],['My fjord day','Min dag ved fjorden'],
  ['Fill a lake · Espedalsvatnet','Fyll Espedalsvatnet'],['Tide at Forsand quay','Tidevann ved Forsand kai'],
  ['Where water flows','Hvor vannet renner'],['Kjerag snowline','Snøgrensen på Kjerag']
]
export function explore(api){
  const dialog=document.getElementById('atlas'),launch=document.getElementById('explore')
  let cleanup,session=0
  const nb=()=>document.documentElement.lang==='nb'
  function reset(){
    session++
    cleanup?.()
    cleanup=null
    dialog.replaceChildren()
  }
  function add(parent,tag,text,click){
    const el=document.createElement(tag)
    el.textContent=text
    if(click)el.onclick=click
    parent.append(el)
    return el
  }
  const close=()=>dialog.close()
  function show(tool=-1){
    reset()
    const id=session,no=nb(),lang=Number(no)
    const head=add(dialog,'div','')
    head.className='storyHead'
    if(tool>=0)add(head,'button','←',()=>show()).ariaLabel=no?'Tilbake':'Back'
    add(head,'h2',tool<0?launch.textContent:tools[tool][lang]).id='atlasTitle'
    add(head,'button','×',close).ariaLabel=no?'Lukk':'Close'
    const root=add(dialog,'div','')
    root.className='atlasBody'
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    if(tool>=0){
      root.textContent=no?'Laster…':'Loading…'
      import('./f'+(tool+1)+'.js?v=25').then(async m=>{
        if(id!==session)return
        root.replaceChildren()
        const fn=await m.render(root,{...api,nb:no,close})
        if(typeof fn==='function'){
          if(id===session)cleanup=fn
          else fn()
        }
      }).catch(err=>{
        console.error(err)
        root.textContent=no?'Kunne ikke laste inn.':'Could not load this tool.'
      })
      return
    }
    const search=add(root,'input','')
    search.type='search'
    search.placeholder=no?'Finn et sted…':'Find a place…'
    search.ariaLabel=search.placeholder
    const grid=add(root,'div','')
    grid.className='atlasGrid'
    tools.forEach((names,i)=>add(grid,'button',names[lang],()=>show(i)))
    const list=add(root,'div','')
    list.className='atlasList'
    const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ø','o').replaceAll('æ','ae')
    function filter(){
      const q=fold(search.value.trim())
      grid.hidden=!!q
      list.replaceChildren()
      for(const name of Object.keys(api.places).sort((a,b)=>a.localeCompare(b,'nb'))){
        const label=name==='mountain'?(no?'Kjerag · fjell':'Kjerag · mountain'):name
        if(fold(label).includes(q))add(list,'button',label,()=>api.go(name))
      }
      if(!list.childElementCount)list.textContent=no?'Ingen treff':'No matches'
    }
    search.oninput=filter
    filter()
  }
  function translate(){launch.textContent=nb()?'Utforsk':'Explore'}
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  translate()
  launch.onclick=()=>{
    document.querySelector('footer details').open=false
    show()
  }
  dialog.onclose=()=>{if(!dialog.open)reset()}
}
