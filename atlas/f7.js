const featured=new Map([
  ['Preikestolen','?view=preikestolen&hike=1'],
  ['Kjerag','?view=kjerag&hike=1'],
  ['Røssdalen','?view=rossdalen']
])
const returns=new Set(['Preikestolen','Kjerag','Reinaknuten','Hatten'])
function fold(value){
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ø','o').replaceAll('æ','ae')
}

export async function render(root,api){
  const t=(en,nb)=>api.nb?nb:en
  const response=await fetch('./atlas/routes.json')
  if(!response.ok)throw Error(response.statusText)
  const routes=await response.json()
  function add(parent,tag,text=''){
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  add(root,'style',`
    .hikePicker{font-size:14px;line-height:1.5}
    .hikePicker .choices{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
    .hikePicker :is(button,select){font:inherit;color:inherit;background:transparent;border:1px solid #234e4433;border-radius:6px;padding:6px 10px;min-height:38px}
    .hikePicker button[aria-pressed=true]{background:#204e45;color:white}
    .hikePicker button:hover{box-shadow:inset 0 0 0 1px #789588}
    .hikePicker details{border-top:1px solid #234e4433;padding:8px 0}
    .hikePicker summary{display:block;padding:7px;border:none;border-radius:5px;background:transparent;list-style:none}
    .hikePicker summary::-webkit-details-marker{display:none}
    .hikePicker summary:hover,.hikePicker details[open] summary{background:#e6efe4}
    .hikePicker summary::before{content:'+';float:right;font-size:18px;margin-left:8px}
    .hikePicker details[open] summary::before{content:'−'}
    .hikePicker strong{font-size:16px}
    .hikePicker .stats{display:grid;grid-template-columns:1.35fr 1fr 1fr 1fr;gap:4px;font-variant-numeric:tabular-nums;font-weight:600;margin-top:5px}
    .hikePicker a{display:inline-block;padding:8px 7px;color:#205349;text-underline-offset:3px}
    .hikePicker p{margin:8px 7px}
    @media(max-width:480px){.hikePicker .stats{font-size:12px;grid-template-columns:1.4fr 1fr 1.1fr 1fr}}
  `)
  const search=add(root,'input')
  search.type='search'
  search.placeholder=search.ariaLabel=t('Search by hike, start or destination','Søk etter tur, startsted eller turmål')
  const body=add(root,'div')
  body.className='hikePicker'
  const controls=add(body,'div')
  controls.className='choices'
  const all=add(controls,'button',t('All hikes','Alle turer'))
  const picks=add(controls,'button',t('Top three','Tre turforslag'))
  const sort=add(controls,'select')
  sort.ariaLabel=t('Sort hikes','Sorter turer')
  for(const [key,label] of [['',t('Featured first','Utvalgte først')],['km',t('Shortest first','Kortest først')],['ascent',t('Least ascent','Minst stigning')]]){
    add(sort,'option',label).value=key
  }
  const count=add(body,'p')
  count.setAttribute('role','status')
  const list=add(body,'div')
  const number=value=>api.nb?String(value).replaceAll('.',','):String(value)
  const cards=routes.map(route=>{
    const {names,start,end,km,hours,ascent,place,url}=route
    const title=names[0]
    const scope=returns.has(title)?t('Round trip','Tur-retur'):
      start===end?t('Loop','Rundtur'):t('One way','Én vei')
    const card=document.createElement('details')
    const summary=add(card,'summary')
    add(summary,'strong',title)
    add(summary,'div',start===end?t('From ','Fra ')+start:start+' → '+end)
    const stats=add(summary,'div')
    stats.className='stats'
    for(const value of [scope,km==null?'—':number(km)+' km',hours==null?'—':number(hours)+t(' h',' t'),ascent==null?'—':'↑ '+ascent+' m']){
      add(stats,'span',value)
    }
    add(card,'p',t(route.en,route.nb))
    if(featured.has(title)){
      add(card,'a',title==='Røssdalen'?t('View valley','Vis dalen'):t('Open full hike','Åpne hele turen')).href=featured.get(title)
    }else if(Object.hasOwn(api.places,place)){
      add(card,'button',t('Show ','Vis ')+place).onclick=()=>api.go(place)
    }
    const source=add(card,'a',t('Route source ↗','Turkilde ↗'))
    source.href=url
    source.target='_blank'
    source.rel='noopener noreferrer'
    return {card,route,rank:[...featured.keys()].indexOf(title),terms:fold([...names,start,end,place].join(' '))}
  })
  let shortlist=false
  function update(){
    all.setAttribute('aria-pressed',String(!shortlist))
    picks.setAttribute('aria-pressed',String(shortlist))
    const words=fold(search.value.trim()).split(/\s+/)
    const matches=cards.filter(c=>(!shortlist||c.rank>=0)&&words.every(w=>c.terms.includes(w)))
    const score=c=>sort.value?(c.route[sort.value]??Infinity):(c.rank<0?Infinity:c.rank)
    matches.sort((a,b)=>score(a)-score(b))
    count.textContent=matches.length?matches.length+(matches.length===1?t(' hike',' tur'):t(' hikes',' turer'))+t(' · ↑ ascent · — not listed',' · ↑ stigning · — ikke oppgitt'):t('No matches. Try another name.','Ingen treff. Prøv et annet navn.')
    list.replaceChildren(...matches.map(c=>c.card))
  }
  search.oninput=sort.onchange=update
  all.onclick=()=>{shortlist=false;update()}
  picks.onclick=()=>{shortlist=true;search.value='';update()}
  update()
}
