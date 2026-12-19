// NVE lake 1661. process/inspect_map.py rounds interpolated depths to metres.
export function basin(grid){
  const cells=grid.flat(),max=Math.max(...grid.map(row=>Math.max(...row)))
  const slices=Array(max+1).fill(0)
  for(const depth of cells)if(depth>0)slices[max-depth+1]+=100
  const volume=[0]
  for(let h=1;h<=max;h++){
    slices[h]+=slices[h-1]
    volume.push(volume[h-1]+slices[h])
  }
  return {max,slices,volume}
}

export async function render(root,{nb}){
  const response=await fetch(new URL('../lake-depths.json',import.meta.url))
  if(!response.ok)throw Error(response.status)
  const [name,,,grid]=(await response.json()).find(([n])=>n==='Espedalsvatnet')
  const {max,slices,volume}=basin(grid)
  const fmt=n=>n.toLocaleString(nb?'nb-NO':'en-US')+' m³'
  root.innerHTML=`
    <style>
      .basin{display:grid;gap:10px;font-variant-numeric:tabular-nums}
      .basin canvas{width:100%;max-height:28dvh;object-fit:contain;background:#f4f0e6;border-radius:8px}
      .basin div{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .basin input{min-width:0;flex:1;accent-color:#166569}
      .basin output{display:grid;gap:5px}
      .basin svg{width:100%;height:60px}
      .basin small{line-height:1.45}
    </style>
    <section class="basin">
      <div><strong>${name}</strong><span></span></div>
      <canvas width="${grid[0].length}" height="${grid.length}" role="img"
        aria-label="${nb?'Blått vann og tørr innsjøbunn i brunt':'Blue water and brown exposed lake bed'}"></canvas>
      <div><button>−1 m</button><input type="range" min="0" max="${max}" value="${Math.floor(max/2)}"
        aria-label="${nb?'Meter over bunnen':'Metres above the bottom'}"><button>+1 m</button></div>
      <output aria-live="polite"></output>
      <small>${nb?'Vannmengde per meter fra bunnen til målt vannstand':'Water added per metre from the bottom to the survey level'}</small>
      <svg viewBox="0 0 ${max*5} 60" preserveAspectRatio="none" aria-hidden="true">${slices.slice(1).map((v,i)=>{
        const h=59*v/slices[max]
        return `<rect x="${5*i}" width="4" y="${60-h}" height="${h}"/>`
      }).join('')}</svg>
      <div><small>0 m</small><small>${max} m</small></div>
      <small><a href="https://kart.nve.no/enterprise/rest/services/Innsjodatabase2/MapServer" target="_blank" rel="noopener">NVE · Innsjødatabasen · 1661</a>
      ${nb?'Dybdene er interpolert fra målinger og koter og avrundet til hele meter. Hver oversvømt rute på 10 × 10 m gir 100 m³ per meter. Områder uten dybdedata er utelatt.':'Depths are interpolated from soundings and contours and rounded to metres. Each submerged 10 × 10 m cell adds 100 m³ per metre. Areas without depth data are excluded.'}</small>
    </section>`
  const input=root.querySelector('input'),[minus,plus]=root.querySelectorAll('button')
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
  const bars=root.querySelectorAll('rect')
  function show(){
    const h=input.valueAsNumber
    minus.disabled=h===0
    plus.disabled=h===max
    root.querySelector('span').textContent=h+(nb?' m over bunnen':' m above bottom')
    root.querySelector('output').innerHTML=`<strong>≈ ${fmt(volume[h])} (${Math.round(100*volume[h]/volume[max])} %)</strong>
      ${h===max?(nb?'Målt vannstand':'Survey level'):(nb?'Neste meter':'Next metre')+' +'+fmt(slices[h+1])}`
    bars.forEach((bar,i)=>bar.setAttribute('fill',i===h?'#c55b22':i<h?'#156771':'#c4d4cf'))
    grid.forEach((row,y)=>row.forEach((depth,x)=>{
      if(!depth)return
      const water=h+depth-max
      ctx.fillStyle=water>0?`hsl(190 62% ${58-water*0.55}%)`:`hsl(34 32% ${78-depth*.45}%)`
      ctx.fillRect(x,y,1,1)
    }))
  }
  input.oninput=show
  minus.onclick=()=>{input.stepDown();show()}
  plus.onclick=()=>{input.stepUp();show()}
  show()
}
