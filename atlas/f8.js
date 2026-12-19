// Keep the plan in this browser. Separate entries allow a return to the same quay.
const storageKey='lysefjord.day.v1'
let sessionPlan

export function render(root,{nb,places,go}){
  const t=(en,no)=>nb?no:en
  const label=name=>name==='mountain'?t('Kjerag · mountain','Kjerag · fjell'):name
  const add=(parent,tag,text='',cls='')=>{
    const el=parent.ownerDocument.createElement(tag)
    el.className=cls
    el.textContent=text
    parent.append(el)
    return el
  }
  function button(parent,text,click,description){
    const el=add(parent,'button',text)
    el.type='button'
    el.onclick=click
    if(description)el.title=el.ariaLabel=description
    return el
  }
  const day=add(root,'div','','fjordDay')
  add(day,'style',`
    .fjordDay .dayRow{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
    .fjordDay :is(button,select,textarea){padding:8px;border:1px solid #193e3938;border-radius:6px;font:inherit;color:inherit}
    .fjordDay select{flex:1;min-width:0;min-height:44px;background:white}
    .fjordDay button{min-width:40px}
    .fjordDay button:disabled{opacity:.4;cursor:default}
    .fjordDay .dayAdd{background:#204e45;color:white;padding-inline:14px}
    .fjordDay .dayAdd:hover{background:#346d62}
    .fjordDay ol{padding:0;list-style:none;margin:0}
    .fjordDay li{padding:14px 0;border-top:1px solid #193e3929}
    .fjordDay .dayPlace{justify-content:start;text-align:left;flex:1 1 100px;font:20px Georgia;border:none;padding-left:0}
    .fjordDay textarea{width:100%;display:block;resize:vertical;margin-top:6px}
    .fjordDay .dayStatus{flex:1 1 120px;font-size:13px}
    .fjordDay .dayTools{margin:12px 0}
  `)
  const picker=add(day,'div','','dayRow')
  const select=add(picker,'select')
  select.ariaLabel=t('Place','Sted')
  add(select,'option',t('Choose a place…','Velg et sted…')).value=''
  for(const name of Object.keys(places).sort((a,b)=>label(a).localeCompare(label(b),'nb'))){
    add(select,'option',label(name)).value=name
  }
  const plus=button(picker,t('Add stop','Legg til stopp'),()=>{
    if(!select.value)return
    stops.push({name:select.value,note:''})
    select.value=''
    plus.disabled=true
    update()
    list.lastChild.querySelector('textarea').focus()
  })
  plus.className='dayAdd'
  plus.disabled=true
  select.onchange=()=>plus.disabled=!select.value
  const tools=add(day,'div','','dayRow dayTools')
  const status=add(tools,'div','','dayStatus')
  status.role='status'
  const print=button(tools,t('Print day','Skriv ut planen'),printPlan)
  const list=add(day,'ol')
  let stops=sessionPlan
  let local=!stops
  if(!stops){
    try{
      const data=JSON.parse(localStorage.getItem(storageKey)||'[]')
      stops=data.filter(s=>s&&typeof s.name==='string'&&Object.hasOwn(places,s.name)&&typeof s.note==='string')
    }catch{stops=[];local=false}
  }
  function report(){
    const count=stops.length
    const message=count?t(count===1?'1 stop':count+' stops',count+' stopp'):t('Choose your first stop','Velg første stopp')
    status.textContent=message+' · '+(local?t('Saved in this browser','Lagres i denne nettleseren'):t('Only kept until reload','Forsvinner når siden lastes på nytt'))
  }
  function save(){
    try{
      localStorage.setItem(storageKey,JSON.stringify(stops))
      local=true
      sessionPlan=undefined
    }catch{sessionPlan=stops;local=false}
    report()
  }
  function update(focus){
    save()
    draw()
    if(focus!==undefined)(list.children[focus]?.firstChild.firstChild||select).focus()
  }
  function draw(){
    list.replaceChildren()
    print.disabled=!stops.length
    stops.forEach((stop,i)=>{
      const item=add(list,'li')
      const row=add(item,'div','','dayRow')
      const title=(i+1)+'. '+label(stop.name)
      button(row,title,()=>go(stop.name),t('Show on map','Vis på kartet')+' · '+title).className='dayPlace'
      function move(j){
        stops.splice(j,0,...stops.splice(i,1))
        update(j)
      }
      button(row,'↑',()=>move(i-1),t('Move up','Flytt opp')+' · '+title).disabled=i===0
      button(row,'↓',()=>move(i+1),t('Move down','Flytt ned')+' · '+title).disabled=i===stops.length-1
      button(row,'×',()=>{
        stops.splice(i,1)
        update(Math.min(i,stops.length-1))
      },t('Remove','Fjern')+' · '+title)
      const note=add(item,'textarea')
      note.rows=2
      note.placeholder=t('Time, tickets or other notes…','Tid, billetter eller andre notater…')
      note.ariaLabel=t('Notes','Notater')+' · '+title
      note.value=stop.note
      note.oninput=()=>{stop.note=note.value;save()}
    })
  }
  report()
  draw()

  // Use the same geographic grid as the trail exporter for printable map pins.
  const grid=fetch('./locations.json?v=2').then(r=>r.json()).then(data=>data.grid).catch(()=>null)
  let frame
  async function printPlan(){
    const points=await grid
    if(!day.isConnected)return
    frame?.remove()
    frame=add(day,'iframe')
    frame.style.cssText='position:absolute;width:0;height:0;border:none'
    frame.tabIndex=-1
    const doc=frame.contentDocument
    doc.documentElement.lang=nb?'nb':'en'
    doc.title=t('My fjord day','Min dag ved fjorden')
    add(doc.head,'style','body{font:12pt/1.5 system-ui;color:#193e39;overflow-wrap:anywhere}h1,h2{font-family:Georgia;margin-bottom:4pt}article{break-inside:avoid;border-top:1px solid #aaa;padding-bottom:14pt}p{white-space:pre-wrap}a{color:inherit;font-size:10pt}')
    add(doc.body,'h1',doc.title)
    stops.forEach(({name,note},i)=>{
      const item=add(doc.body,'article')
      add(item,'h2',(i+1)+'. '+label(name))
      if(note)add(item,'p',note)
      if(points){
        const [x,z]=places[name].map(v=>v/2000)
        const col=Math.max(0,Math.min(points[0].length-2,Math.floor(x)))
        const row=Math.max(0,Math.min(points.length-2,Math.floor(z)))
        const [lon,lat]=[0,1].map(k=>{
          const at=r=>points[r][col][k]*(1-x+col)+points[r][col+1][k]*(x-col)
          return (at(row)*(1-z+row)+at(row+1)*(z-row)).toFixed(5)
        })
        add(item,'a','OpenStreetMap · '+lat+', '+lon).href='https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=15/'+lat+'/'+lon
      }else{
        add(item,'a',t('Search map','Søk i kartet')+' · '+label(name)).href='https://www.openstreetmap.org/search?query='+encodeURIComponent((name==='mountain'?'Kjerag':name)+', Rogaland')
      }
    })
    frame.contentWindow.print()
  }
  return ()=>frame?.remove()
}
