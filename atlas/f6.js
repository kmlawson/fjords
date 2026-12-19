import {depthIndex,cells,footprint} from './bathymetry.js'
import {coordinates} from './tracks.js'
// North–south profiles on the regional 50 m terrain grid.
export function render(root,{nb,land}){
  const t=(en,no)=>nb?no:en
  const box=document.createElement('section')
  box.className='fjordDepth'
  root.replaceChildren(box)
  box.innerHTML=`<style>
    .fjordDepth{display:grid;gap:10px;font-size:14px;line-height:1.45;min-width:0}
    .fjordDepth canvas{display:block;width:100%;border-radius:8px}
    .fjordDepth label,.fjordDepth .key{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .fjordDepth input[type=range]{width:100%;margin:0;height:24px;accent-color:#32938f;cursor:pointer}
    .fjordDepth output{font-variant-numeric:tabular-nums}
    .fjordDepth .key{font-size:12px}
    .fjordDepth .key i{height:8px;flex:1;background:linear-gradient(90deg,#84e4d2,#168fb3,#102d61);border-radius:4px}
    .fjordDepth small{font-size:12px;line-height:1.5}
    .fjordDepth a{color:inherit;text-decoration:underline}
  </style>
  <strong>${t('Beneath Lysefjorden','Under overflaten i Lysefjorden')}</strong>
  <div>${t('Move the line along the fjord. Compare the narrow channel near Lysebotn with the basin west of Flørli.','Flytt linjen langs fjorden. Sammenlign det smale løpet ved Lysebotn med bassenget vest for Flørli.')}</div>
  <canvas width="1320" height="780" style="touch-action:pan-y;cursor:crosshair" aria-label="${t('Depth map, north up','Dybdekart med nord opp')}"></canvas>
  <div class="key">0 m <i></i> 450 m</div>
  <label><span>${t('Show only indexed survey areas','Vis bare registrerte måleområder')}</span><input type="checkbox" disabled></label>
  <small>${t('Grey marks missing or filtered cells. Survey boundaries indicate source coverage. Individual values may be interpolated.','Grått viser manglende eller filtrerte data. Måleområdene viser kildedekning. Enkeltverdier kan være interpolert.')}</small>
  <label for="f6cut">${t('Section location','Plassering av snitt')} <output></output></label>
  <input id="f6cut" type="range" min="80" max="710" value="300" disabled>
  <canvas width="1200" height="500" role="img"></canvas>
  <strong aria-live="polite">${t('Loading depths…','Henter dybder…')}</strong>
  <label for="f6level">${t('Simulated water level','Simulert vannstand')} <output></output></label>
  <input id="f6level" type="range" min="-450" max="0" step="5" value="0" disabled>
  <small>${t('Lower the water to expose the seabed. Each section spans 4 km from north to south. Dashed line at sea level. Blank strips mark missing depths. The simulation ignores connections between basins.','Senk vannstanden for å se fjordbunnen. Hvert snitt viser 4 km fra nord til sør. Den stiplede linjen viser havnivået. Blanke felt mangler dybdedata. Simuleringen ser bort fra forbindelser mellom bassengene.')}</small>
  <small><a target="_blank" rel="noopener noreferrer" href="https://emodnet.ec.europa.eu/en/bathymetry">EMODnet Bathymetry ↗</a> · ${t('Estimated depths on a coarse grid. Unsuitable for navigation.','Anslåtte dybder fra et grovt rutenett. Uegnet til navigasjon.')}</small>`
  const [map,chart]=box.querySelectorAll('canvas'),[survey,cut,level]=box.querySelectorAll('input')
  const [position,water]=box.querySelectorAll('output'),summary=box.querySelectorAll('strong')[1]
  const abort=new AbortController()
  const read=async path=>{
    const r=await fetch(path,{signal:abort.signal})
    if(!r.ok)throw Error(path)
    if(path==='depth-source.bin')return new Uint8Array(await r.arrayBuffer())
    return path.endsWith('bin')?new Uint16Array(await r.arrayBuffer()):r.json()
  }
  Promise.all([read('depth.bin'),read('locations.json?v=2'),read('depth-source.bin').catch(()=>[])]).then(([depth,{grid},flags])=>{
    if(abort.signal.aborted)return
    if(depth.length!==cells)throw Error('depth grid')
    const heights=land.geometry.attributes.position
    const base=document.createElement('canvas')
    base.width=660;base.height=390
    const b=base.getContext('2d'),m=map.getContext('2d'),c=chart.getContext('2d')
    const profile=new Float32Array(660*390)
    function colour(d){
      const f=Math.min(1,d/450)*2
      const a=f<1?[132,228,210]:[22,143,179],z=f<1?[22,143,179]:[16,45,97]
      return 'rgb('+a.map((n,i)=>Math.round(n+(z[i]-n)*(f<1?f:f-1))).join(',')+')'
    }
    const source=new Uint8Array(profile.length)
    const basin=new Uint8Array(profile.length)
    function rebuild(){
      for(let y=100;y<490;y++)for(let x=70;x<730;x++){
        let h=Math.round(1000*heights.getY(y*901+x))
        if(h<2){
          const index=depthIndex(...coordinates(grid,x*50,y*50))
          const flag=flags.length===cells?flags[index]:255
          basin[(y-100)*660+x-70]=depth[index]>0
          source[(y-100)*660+x-70]=flag
          h=survey.checked&&!(flag&2)?NaN:-depth[index]||NaN
        }
        profile[(y-100)*660+x-70]=h
        b.fillStyle=isNaN(h)?'#a6b5b4':h<0?colour(-h):'hsl(151 13% '+(25+Math.round(h/32))+'%)'
        b.fillRect(x-70,y-100,1,1)
      }
    }
    function paint(){
      const x=+cut.value,surface=+level.value
      let first,last
      for(let y=0;y<390;y++)if(basin[y*660+x-70]){first??=y;last=y}
      const mid=Math.max(40,Math.min(350,Math.round((first+last)/2)||170))
      const line=(x-70)*2+1
      m.imageSmoothingEnabled=false
      m.drawImage(base,0,0,1320,780)
      m.strokeStyle='#ffdb86';m.lineWidth=5
      m.beginPath();m.moveTo(line,mid*2-80);m.lineTo(line,mid*2+80);m.stroke()
      m.font='bold 30px system-ui';m.fillStyle='white';m.strokeStyle='#263d3e'
      for(const [a,s,r] of [['Forsand',16,755],['Preikestolen',160,334],['Flørli',764,309],['Lysebotn',1150,65]]){
        m.strokeText(a,s,r);m.fillText(a,s,r)
      }
      position.value=(329000+x*50)+' m '+t('E','Ø')
      water.value=surface+' m'
      cut.setAttribute('aria-valuetext',position.value)
      level.setAttribute('aria-valuetext',water.value)
      c.fillStyle='#e8f0ef';c.fillRect(0,0,1200,500)
      const py=h=>370-h*.21
      const ramp=c.createLinearGradient(0,py(surface),0,py(surface-450))
      ramp.addColorStop(0,colour(0));ramp.addColorStop(.5,colour(225));ramp.addColorStop(1,colour(450))
      let deepest=0,kind
      for(let i=0;i<80;i++){
        const h=profile[(mid-40+i)*660+x-70],px=120+i*13
        if(isNaN(h))continue
        if(-h>deepest){deepest=-h;kind=source[(mid-40+i)*660+x-70]}
        c.fillStyle=h<0?'#906c4c':'#405d51'
        c.fillRect(px,py(h),13,500-py(h))
        if(h<surface){c.fillStyle=ramp;c.fillRect(px,py(surface),13,py(h)-py(surface))}
      }
      c.setLineDash([10,8]);c.strokeStyle='#d39b30';c.lineWidth=3
      c.beginPath();c.moveTo(120,370);c.lineTo(1160,370);c.stroke()
      c.fillStyle='#233e42';c.font='30px system-ui';c.textAlign='right'
      for(const h of [1500,1000,500,0,-500])c.fillText(h+' m',110,py(h)+10)
      c.fillText('N',155,38);c.fillText('S',1155,38)
      summary.textContent=deepest?t('Deepest sample ≈ ','Største anslåtte dybde ≈ ')+deepest+' m · '+t('Remaining depth ≈ ','Gjenværende dybde ≈ ')+Math.max(0,deepest+surface)+' m':t('No depth estimates','Ingen dybdeanslag')
      if(deepest)summary.textContent+=' · '+footprint(kind,t)
      chart.setAttribute('aria-label',position.value+' · '+summary.textContent)
    }
    survey.disabled=flags.length!==cells
    survey.onchange=()=>{rebuild();paint()}
    rebuild()
    level.disabled=cut.disabled=false
    cut.oninput=level.oninput=paint
    map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);move(e)}
    map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))move(e)}
    function move(e){
      const r=map.getBoundingClientRect()
      cut.value=Math.floor(70+660*(e.clientX-r.left)/r.width)
      paint()
    }
    paint()
  }).catch(()=>{summary.textContent=t('Depth data unavailable','Dybdedata er utilgjengelige')})
  return ()=>abort.abort()
}
