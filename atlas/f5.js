// Place keys match places.json. Dates are event labels, with uncertainty retained.
const events = [
  [1,'Landa','https://www.landapark.no/historie',
    ['c. 1500 BCE','The first farms at Landa','People settled on the plain at Fossanmoen. The traces of more than 250 houses found here span roughly two thousand years of settlement.'],
    ['Ca. 1500 f.Kr.','De første gårdene på Landa','Folk slo seg ned på sletta på Fossanmoen. Spor etter mer enn 250 hus her vitner om rundt to tusen år med bosetning.']],
  [1,'Landa','https://www.landapark.no/historie',
    ['c. 400 CE','A hall for the community','A large hearth warmed the heart of village life. The chieftain’s hall at Landa measured 40 metres from end to end and hosted gatherings and religious ceremonies.'],
    ['Ca. 400 e.Kr.','En hall for bygda','Midt i høvdingens hall på Landa lå et stort ildsted. Her i den 40 meter lange hallen møttes folk til sammenkomster og religiøse seremonier.']],
  [3,'Haukalivatnet','https://iugs-geoheritage.org/geoheritage_sites/esmark-moraine-and-otto-tanks-moraine/',
    ['1823','An ice age clue by the lake','Jens Esmark and his student Otto Tank compared the ridge by Haukalivatnet with one beside a mountain glacier. Could ice once have reached all the way down to the sea?'],
    ['1823','Et spor etter istiden','Jens Esmark og studenten Otto Tank sammenlignet ryggen ved Haukalivatnet med en rygg ved en isbre på fjellet. Kunne isen en gang ha nådd helt ned til havet?']],
  [2,'Lysebotn','https://lysefjorden365.com/cultural-heritage/lysebotn/',
    ['1909','Permission to harness the rivers','A/S Lysefjord secured a concession to develop local water resources. It took until after the Second World War for power development here to gather pace.'],
    ['1909','Tillatelse til å bygge ut vassdrag','A/S Lysefjord fikk konsesjon til å bygge ut vassdrag i området. Først etter andre verdenskrig skjøt kraftutbyggingen her fart.']],
  [2,'Flørli','https://www.florli.no/history/',
    ['1916','Power for a steel mill','Work was already underway when the Flørli power project received its concession in November. The builders planned to feed electricity to a steel mill on the fjord.'],
    ['1916','Strøm til et stålverk','Arbeidet var allerede i gang da utbyggerne i Flørli fikk konsesjon i november. Planen var å levere strøm til et stålverk ved fjorden.']],
  [1,'Flørli','https://www.florli.no/history/',
    ['1917','A summer in the workers’ camp','The workforce peaked at 142 that summer. Some workers shared their cramped quarters with their families as construction continued on the steep slope above the fjord.'],
    ['1917','En sommer i anleggsbygda','Denne sommeren var arbeidsstokken på sitt største med 142 personer. Noen av arbeiderne delte de trange boligene med familien mens arbeidet pågikk i den bratte fjellsiden.']],
  [2,'Lysevegen','https://lysefjorden365.com/cultural-heritage/lysebotn/',
    ['1984','A road over the mountain','On 18 October the road from Lysebotn to Sirdal officially opened. Built for hydropower development, it climbs away from the fjord in 27 bends.'],
    ['1984','Vei over fjellet','18. oktober åpnet veien fra Lysebotn til Sirdal offisielt. Den ble bygd i forbindelse med kraftutbyggingen og slynger seg opp fra fjorden i 27 svinger.']],
  [2,'Lysefjordbrua','https://www.aas-jakobsen.com/wp-content/uploads/2017/09/Lysefjord_referanse_eng.pdf#page=1',
    ['1997','Across the fjord by road','The suspension bridge opened in December, months ahead of its planned spring finish. Between the towers the roadway spans 446 metres.'],
    ['1997','Over fjorden på hjul','Hengebrua skulle stå ferdig våren 1998, men åpnet allerede i desember 1997. Mellom tårnene spenner veibanen over 446 meter.']],
  [3,'Preikestolen fjellstue','https://old.arkitektur-n.no/prosjekter/preikestolen-fjellstue',
    ['2008','A timber lodge for hikers','Stavanger celebrated its year as a European Capital of Culture. At Revsvatnet, architects Helen & Hard explored new ways to build with wood for the trekking association’s new lodge.'],
    ['2008','En fjellstue i tre','Stavanger feiret året som europeisk kulturhovedstad. Ved Revsvatnet prøvde arkitektene i Helen & Hard ut nye måter å bygge i tre på i turistforeningens nye fjellstue.']],
  [3,'Skåpet','https://www.schueco.com/no/knowledge/artikler/det-nye-skaapet-rogaland',
    ['2016','A cluster of cabins','Nye Skåpet opened in August. Hikers could sleep in small cabins for four and meet other walkers in a shared kitchen and living room in the main building.'],
    ['2016','Et lite hyttetun','Nye Skåpet åpnet i august. Turgåere kunne overnatte i små hytter med fire sengeplasser og møte andre på felleskjøkkenet og i stua i hovedbygningen.']]
]

export function render(root,api){
  const lang=api.nb?1:0
  const add=(parent,tag,text='')=>{
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  add(root,'style',`
    #atlas .fjordYears{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px}
    #atlas .fjordYears button,#atlas .fjordChronology button{font:inherit;font-size:.9em;color:#224a3e;border:1px solid #a1b5af;background:transparent;border-radius:18px;padding:7px 12px;cursor:pointer;white-space:normal}
    #atlas .fjordYears button[aria-pressed=true],#atlas .fjordYears button:hover,#atlas .fjordChronology button:hover{color:white;background:#204d40}
    #atlas .fjordChronology{margin:0 0 0 7px;padding:0 0 0 20px;border-left:2px solid #adc3b9}
    #atlas .fjordChronology details{position:relative;padding:0 0 16px}
    #atlas .fjordChronology details:before{content:"";position:absolute;left:-27px;top:6px;width:12px;height:12px;border-radius:50%;background:#558674}
    #atlas .fjordChronology summary{cursor:pointer;line-height:1.5}
    #atlas .fjordChronology strong{display:block;font-size:1.09em}
    #atlas .fjordChronology p{margin:6px 0 12px;line-height:1.55}
    #atlas .fjordChronology a{display:inline-block;color:#245646;margin:8px 12px;text-decoration:underline}
  `)
  const filters=add(root,'div'),list=add(root,'div')
  filters.className='fjordYears'
  filters.role='group'
  filters.ariaLabel=lang?'Tema':'Topic'
  list.className='fjordChronology'
  const topics=lang?['Alle','Bosetning','Kraft og veier','Fjell og friluftsliv']:['All','Settlements','Power and roads','Mountains and hiking']
  function show(index){
    Array.from(filters.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
    list.replaceChildren()
    for(const [topic,place,url,...translations] of events){
      if(index && topic!==index)continue
      const [year,title,story]=translations[lang]
      const item=add(list,'details')
      item.open=list.childElementCount===1
      const summary=add(item,'summary',year+' · '+place)
      add(summary,'strong',title)
      add(item,'p',story)
      const jump=add(item,'button',lang?'Vis på kartet':'Show on map')
      jump.type='button'
      jump.onclick=()=>api.go(place)
      const source=add(item,'a',lang?'Kilde ↗':'Source ↗')
      source.href=url
      source.target='_blank'
      source.rel='noopener noreferrer'
    }
  }
  topics.forEach((name,i)=>{
    const button=add(filters,'button',name)
    button.type='button'
    button.onclick=()=>show(i)
  })
  show(0)
}
