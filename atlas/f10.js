import {cm,deck,terrain,prediction} from './tide.js'

export function render(root,{nb}){
  const t=(en,no)=>nb?no:en
  const fmt=v=>v.toFixed(1).replace('.',nb?',':'.')
  const time=i=>[Math.floor(i/6),i%6*10].map(v=>String(v).padStart(2,'0')).join(':')
  const low=Math.min(...cm), high=Math.max(...cm)
  const y=v=>164-v
  const points=cm.map((v,i)=>[8+i*2,20-v]).join(' ')
  root.innerHTML=`
    <div style="max-width:460px;margin:auto;font-variant-numeric:tabular-nums">
    <strong>Forsand kai · ${t('21 June','21. juni')} 2025 · CEST</strong>
    <svg viewBox="0 0 304 212" aria-hidden="true" style="display:block;width:100%;margin-top:8px;border-radius:8px;background:#e1ebe6;font:12px system-ui;fill:#153c37">
      <path fill="#b5afa1" d="M0 36H118V212H0Z"/>
      <path fill="#424e49" d="M25 36V20H18V14H49V20H42V36Z"/>
      <path stroke="#807969" d="M0 37H118M0 52H118M0 100H118M0 148H118M56 52V100M29 100V148"/>
      <path stroke="#45514e" stroke-width="4" d="M75 212V28Q75 16 82 16T89 28V36M104 212V28Q104 16 111 16T118 28V36"/>
      <path stroke="#45514e" stroke-width="3" d="${Array.from({length:6},(_,i)=>'M75 '+(53+i*28)+'h29').join('')}"/>
      <text x="132" y="28">${t('Quay','Kai')} ≈ +${deck} cm</text>
      <path stroke="#36544d" d="M118 36H304"/>
      <path stroke="#36544d" stroke-dasharray="3 4" d="M118 164H304"/>
      <text x="294" y="154" text-anchor="end">0 · NN2000</text>
      <g data-water><rect width="304" height="80" fill="#0c7886" opacity=".84"/><path stroke="#fff" stroke-width="2" d="M0 0H304"/></g>
      <path data-gap stroke="#164a48"/>
      <text data-label x="153" font-weight="600"/>
    </svg>
    <div style="display:flex;justify-content:space-between;margin-top:10px"><b data-clock></b><span data-value></span></div>
    <svg viewBox="0 0 304 62" style="display:block;width:100%" aria-hidden="true">
      <polyline points="${points}" fill="none" stroke="#087688" stroke-width="2"/>
      <circle r="5" fill="#bb532a"/>
    </svg>
    <input type="range" min="0" max="144" value="0" aria-label="${t('Local time','Lokal tid')}" style="width:100%;margin:0;accent-color:#15594d">
    <div style="display:flex;justify-content:space-between;font-size:12px"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <button></button><button>${t('Low','Fjære')} ${time(cm.indexOf(low))}</button><button>${t('High','Flo')} ${time(cm.indexOf(high))}</button>
    </div>
    <p>${t('The predicted tide spans','Beregnet forskjell mellom flo og fjære er')} ${fmt(high-low)} cm. ${t('At the scale of a 1 m tall drawing of Preikestolen (604 m), that shift would be just 0.6 mm.','På en én meter høy tegning av Preikestolen (604 m) ville endringen bare vært 0,6 mm.')}</p>
    <details><summary>${t('Prediction & quay height','Tidevann og kaihøyde')} · Kartverket</summary>
    <p><a href="${prediction}">${t('Tide prediction','Tidevannsprognose')}</a> · Stavanger × 1.04, +0 min. ${t('Every 10 minutes, excluding weather. Actual water levels can differ.','Hvert tiende minutt uten værbidrag. Faktisk vannstand kan avvike.')}</p>
    <p><a href="${terrain}">NHM DTM 1 m</a> · ${t('Approximate quay surface from the median of nine terrain survey cells. Both heights use NN2000. Schematic view.','Omtrentlig kaihøyde fra medianen av ni ruter i terrengmodellen. Begge høyder bruker NN2000. Skjematisk visning.')} 58.901522° N, 6.087929° E.</p></details></div>`
  const find=s=>root.querySelector(s)
  const slider=find('input'), [play,ebb,flood]=root.querySelectorAll('button')
  let timer
  function show(i){
    slider.value=i
    slider.ariaValueText=find('[data-clock]').textContent=time(i)
    const v=cm[i], bottom=y(v)
    find('[data-value]').textContent=(v>0?'+':'')+fmt(v)+' cm · NN2000'
    find('[data-water]').setAttribute('transform',`translate(0 ${bottom})`)
    find('[data-gap]').setAttribute('d',`M143 36V${bottom}m-5 0h10`)
    const label=find('[data-label]')
    label.setAttribute('y',(36+bottom)/2)
    label.textContent='≈ '+Math.round(deck-v)+' cm'
    find('circle').setAttribute('cx',8+i*2)
    find('circle').setAttribute('cy',20-v)
  }
  function stop(){
    clearInterval(timer)
    timer=null
    play.textContent=t('Play','Spill av')
  }
  function seek(i){ stop(); show(i) }
  slider.oninput=()=>seek(+slider.value)
  ebb.onclick=()=>seek(cm.indexOf(low))
  flood.onclick=()=>seek(cm.indexOf(high))
  play.onclick=()=>{
    if(timer)return stop()
    if(+slider.value===144)show(0)
    play.textContent='Pause'
    timer=setInterval(()=>{
      show(+slider.value+1)
      if(+slider.value===144)stop()
    },140)
  }
  seek(0)
  return stop
}
