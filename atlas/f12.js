export async function render(root,{nb}){
  const t=(en,no)=>nb?no:en
  const frames=await (await fetch('./snow/index.json')).json()
  const format=new Intl.DateTimeFormat(nb?'nb-NO':'en-GB',{dateStyle:'medium',timeZone:'UTC'})
  const years=[...new Set(frames.map(f=>f.date.slice(0,4)))]
  for(const f of frames){
    const [unknown,bare,water,snow]=f.counts
    f.year=f.date.slice(0,4)
    f.coverage=(bare+water+snow)/(unknown+bare+water+snow)
    f.share=f.coverage>=.7 && bare+snow ? 100*snow/(bare+snow) : null
  }
  const months=t(['Apr','May','Jun','Jul'],['Apr','Mai','Jun','Jul'])
  const period=i=>months[i>>1]+' '+(i%2?'16–'+[30,31,30,31][i>>1]:'1–15')
  root.innerHTML=`<section class="thaw">
  <style>
    .thaw{display:grid;gap:10px;font:14px/1.45 system-ui;font-variant-numeric:tabular-nums}
    .thaw>div{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .thaw button,.thaw select{font:inherit;padding:6px 10px;border:1px solid #204e4550;border-radius:6px;background:transparent;color:inherit;cursor:pointer}
    .thaw button:disabled{opacity:.45}
    .thaw button.play{background:#204e45;color:white;min-width:80px}
    .thaw time{flex-basis:100%;font-weight:bold;font-size:16px}
    .thaw .scene{position:relative;background:#868b8e;color:white;font-size:11px;border-radius:8px;overflow:hidden}
    .thaw img{width:100%;aspect-ratio:1.5;image-rendering:pixelated}
    .thaw .scene span{position:absolute;background:#102920df;padding:2px 4px;border-radius:3px}
    .thaw .pin{left:31.35%;top:42.55%;transform:translateY(-50%)}
    .thaw .pin:before{content:'';position:absolute;left:-5px;top:50%;transform:translateY(-50%);width:7px;height:7px;background:#ffba44;border:1px solid black;border-radius:50%}
    .thaw small,.thaw details{font-size:12px}
    .thaw small:before{content:'';display:inline-block;background:var(--ink);width:11px;height:11px;border:1px solid #10292044;border-radius:3px;vertical-align:-2px;margin-right:4px}
    .thaw .plot{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}
    .thaw .plot button{height:68px;background:#16483f0a;position:relative;padding:0}
    .thaw .plot button[aria-pressed=true]{outline:2px solid #16483f;outline-offset:-1px}
    .thaw .plot i,.thaw .plot b{position:absolute;left:12%;width:76%;background:#317a70;bottom:0}
    .thaw .plot b{background:#b45717;height:3px;transform:translateY(50%)}
    .thaw .plot span{grid-column:span 2;text-align:center;font-size:12px}
    .thaw summary{cursor:pointer;font-weight:bold}
    .thaw a{color:#17685e}
  </style>
  <div><time></time><select aria-label="${t('Spring','Vår')}">${years.map(y=>`<option>${y}</option>`).join('')}</select>
  <button class="prev" aria-label="${t('Previous','Forrige')}">‹</button>
  <button class="play"></button><button class="next" aria-label="${t('Next','Neste')}">›</button></div>
  <div class="scene"><img alt="${t('Snow cover at Kjerag','Snødekke på Kjerag')}">
    <span class="pin"> Kjeragbolten</span><span style="right:2%;top:3%">↑ N</span>
    <span style="left:3%;bottom:5%;width:16.6667%;box-sizing:border-box;text-align:center;border-bottom:2px solid white">1 km</span>
  </div>
  <div>${t(['Snow / ice','Snow-free land','Water','Unknown'],['Snø / is','Snøfritt','Vann','Ukjent']).map((s,i)=>`<small style="--ink:#${['e7f9ff','7d6541','246e94','868b8e'][i]}">${s}</small>`).join('')}</div>
  <output aria-live="polite"></output>
  <div><small style="--ink:#317a70">${t('Snow on visible land','Snø på synlig land')} (0–100 %)</small>
  <small style="--ink:#b45717">${t('Median of other years','Median for andre år')}</small></div>
  <div class="plot"></div>
  <details><summary>${t('How to read the comparison','Slik leser du sammenligningen')}</summary>
  <p>${t('Each bar shows one image from the first or second half of a month. Select a bar to see its date. Snow and ice are divided by visible land including snow, excluding water. Below 70% classified area, the bar is blank. The line shows the median for the same half-month across the other six years with at least two usable images.','Hver stolpe viser ett bilde fra første eller andre halvdel av måneden. Velg en stolpe for å se datoen. Andelen snø og is beregnes av synlig land inkludert snø, uten vann. Stolpen er tom når under 70 % av området er klassifisert. Streken viser medianen for samme halve måned i de seks andre årene når minst to bilder kan brukes.')}</p>
  <p>${t('Grey includes clouds, shadows, uncertain pixels and a 20 m margin. Dates and visible areas vary. Clouds can resemble snow. These snapshots show the edge of snow cover, not snow depth, a climate normal or trail conditions.','Grått omfatter skyer, skygger, usikre piksler og en buffersone på 20 m. Datoer og synlige områder varierer. Skyer kan ligne snø. Bildene viser snøgrensen, ikke snødybde, klimanormal eller føreforhold.')}</p>
  <a href="https://sentiwiki.copernicus.eu/web/s2-processing" target="_blank" rel="noopener">Sentinel-2 L2A SCL</a> · 20 m · 6 × 4 km · <a href="https://earth-search.aws.element84.com/v1/" target="_blank" rel="noopener">Earth Search</a><br>
  ${t('Contains modified Copernicus Sentinel data','Inneholder bearbeidede Copernicus Sentinel-data')} (2020–2026)<br><code></code>
  </details></section>`
  const get=s=>root.querySelector(s),year=get('select'),play=get('.play'),plot=get('.plot')
  let slot=3,timer,series
  year.value='2025'
  function show(i){
    slot=i
    const {f,median,n}=series[i]
    get('img').src='./snow/'+f.id+'.png'
    get('code').textContent=f.id
    get('time').textContent=format.format(new Date(f.date))
    get('.prev').disabled=i===0
    get('.next').disabled=i===7
    plot.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    const diff=Math.round(f.share)-Math.round(median)
    const comparison=median==null?t('Too few comparisons','For få sammenligninger'):
      `${t('Median','Median')} ${Math.round(median)} % (${n} ${t('years','år')})`+
      (f.share==null?'':` · ${diff>0?'+':''}${diff} ${t('percentage points','prosentpoeng')}`)
    get('output').innerHTML=`<strong>${f.share==null?t('Too little visible area','For lite synlig areal'):Math.round(f.share)+' % '+t('snow / ice','snø / is')}</strong> · ${Math.floor(f.coverage*100)} % ${t('classified','klassifisert')}<br>${comparison}`
  }
  function stop(){
    clearInterval(timer)
    timer=null
    play.textContent='▶ '+t('Play','Spill')
  }
  function build(){
    stop()
    series=Array.from({length:8},(_,i)=>{
      const rows=frames.filter(f=>f.slot===i)
      const f=rows.find(f=>f.year===year.value)
      const peers=rows.filter(r=>r!==f&&r.share!=null).map(r=>r.share).sort((a,b)=>a-b)
      const n=peers.length,median=n<2?null:(peers[Math.floor(n/2)]+peers[Math.floor((n-1)/2)])/2
      return {f,n,median}
    })
    plot.replaceChildren()
    series.forEach(({f,median},i)=>{
      const b=document.createElement('button')
      b.title=period(i)+' · '+(f.share==null?t('Unknown','Ukjent'):Math.round(f.share)+' %')
      b.setAttribute('aria-label',b.title)
      b.innerHTML=(f.share==null?'–':`<i style="height:${f.share}%"></i>`)+(median==null?'':`<b style="bottom:${median}%"></b>`)
      b.onclick=()=>{stop();show(i)}
      plot.append(b)
    })
    for(const m of months)plot.append(Object.assign(document.createElement('span'),{textContent:m}))
    show(slot)
  }
  year.onchange=build
  get('.prev').onclick=()=>{stop();show(slot-1)}
  get('.next').onclick=()=>{stop();show(slot+1)}
  play.onclick=()=>{
    if(timer)return stop()
    if(slot===7)show(0)
    play.textContent='Ⅱ '+t('Pause','Pause')
    timer=setInterval(()=>{show(slot+1);if(slot===7)stop()},1450)
  }
  build()
  return stop
}
