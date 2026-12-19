// Priority flood with FIFO height buckets (whole metres). Discovery order
// breaks ties across flats so that every path reaches an open boundary.
export function drainage(h,w){
  const n=h.length, flow=new Int32Array(n).fill(-2), sea=new Uint8Array(n)
  const order=new Int32Array(n), buckets=[], offsets=[1,-1,w,-w,w+1,w-1,1-w,-w-1]
  function adjacent(i,j){
    return j>=0 && j<n && Math.abs(i%w-j%w)<=1
  }
  function enqueue(i,z,parent){
    flow[i]=parent
    ;(buckets[z]??=[]).push(i)
  }
  for(let i=0;i<n;i++){
    if(i<w||i>=n-w||i%w===0||i%w===w-1)enqueue(i,h[i],-1)
  }
  let count=0
  for(let z=0;z<buckets.length;z++){
    if(!buckets[z])continue
    for(const i of buckets[z]){
      order[count++]=i
      if(!z)sea[i]=1
      for(const d of offsets){
        const j=i+d
        if(flow[j]===-2 && adjacent(i,j))enqueue(j,Math.max(z,h[j]),i)
      }
    }
  }
  // Prefer steepest descent on the filled surface over discovery order.
  const level=new Uint16Array(h), area=new Uint32Array(n).fill(1)
  for(const i of order){
    if(flow[i]>=0)level[i]=Math.max(h[i],level[flow[i]])
  }
  for(let k=n-1;k>=0;k--){
    const i=order[k]
    if(flow[i]<0)continue
    let best=0
    for(const d of offsets){
      const j=i+d
      const slope=(level[i]-level[j])/(Math.abs(d)===1||Math.abs(d)===w?1:Math.SQRT2)
      if(slope>best&&adjacent(i,j)){best=slope;flow[i]=j}
    }
    area[flow[i]]+=area[i]
  }
  function trace(start){
    const path=[start], basin=[]
    let distance=0,end=start
    while(!sea[end]&&flow[end]>=0){
      const next=flow[end],delta=Math.abs(next-end)
      distance+=delta===1||delta===w?50:50*Math.SQRT2
      path.push(next)
      if(sea[next])break
      end=next
    }
    if(!sea[end])basin.push(end)
    for(const i of basin)for(const d of offsets)if(flow[i+d]===i)basin.push(i+d)
    return {path,basin,distance}
  }
  return {trace,sea,area}
}

export function render(root,{nb,land}){
  const t=(en,no)=>nb?no:en,w=901,height=761
  const pos=land.geometry.attributes.position
  const h=Uint16Array.from({length:w*height},(_,i)=>Math.round(1000*pos.getY(i)))
  const {trace,sea,area}=drainage(h,w)
  root.innerHTML=`<section class="runoff">
  <style>
    .runoff{display:grid;gap:9px;line-height:1.45;font-size:14px}
    .runoff canvas{width:100%;border-radius:9px;cursor:crosshair}
    .runoff output{display:grid;font-variant-numeric:tabular-nums}
    .runoff label{display:flex;align-items:center;gap:7px}
    .runoff input{accent-color:#157471}
  </style>
  <strong>${t('Where does the rain go?','Hvor renner regnet?')}</strong>
  <div>${t('Tap the terrain or use arrow keys to move the white dot. Follow the orange line to its outlet.','Trykk på terrenget eller bruk piltastene for å flytte den hvite prikken. Følg den oransje linjen til utløpet.')}</div>
  <canvas tabindex="0" width="901" height="761" aria-label="${t('Drainage map, north up','Avrenningskart med nord opp')}"></canvas>
  <output aria-live="polite"></output>
  <label><input type="checkbox" checked>${t('Shade the catchment for this outlet','Vis nedbørfeltet til dette utløpet')}</label>
  <small>${t('Terrain model · 50 m grid. Blue lines suggest drainage channels. Sea means zero elevation connected to the map edge. Depressions fill to their spill level. Routes across flats and lakes are uncertain. Diversions and tunnels are ignored. Catchments stop at the map edge.','Terrengmodell · 50 m rutenett. Blå linjer viser mulige vannløp. Hav er områder på null meter med forbindelse til kartkanten. Søkk fylles til vannet renner over. Løpet over flater og innsjøer er usikkert. Tunneler og overføringer er utelatt. Nedbørfelt er avgrenset av kartkanten.')}</small>
  </section>`
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
  const shade=root.querySelector('input'),output=root.querySelector('output')
  const base=ctx.createImageData(w,height)
  for(let i=0;i<h.length;i++){
    const light=Math.min(44,Math.max(-65,((h[i+1]-h[i-1]+h[i+w]-h[i-w])||0)*1.1))
    const a=h[i]/14
    base.data.set(sea[i]?[21,65,90,255]:area[i]>400?[27,122,161,255]:
      [143+a+light,174+a*.55+light,144+a*.85+light,255],4*i)
  }
  const fmt=x=>x.toLocaleString(nb?'nb-NO':'en',{maximumFractionDigits:2})
  let x=450,y=380
  function draw(){
    const start=y*w+x,{path,basin,distance}=trace(start),last=path.at(-1)
    ctx.putImageData(base,0,0)
    if(shade.checked){
      ctx.fillStyle='rgba(0,235,213,.55)'
      for(const i of basin)ctx.fillRect(i%w,Math.floor(i/w),1,1)
    }
    ctx.beginPath()
    for(const i of path)ctx.lineTo(i%w,Math.floor(i/w))
    ctx.lineJoin='round'
    ctx.strokeStyle='#482f26';ctx.lineWidth=11;ctx.stroke()
    ctx.strokeStyle='#ff883c';ctx.lineWidth=6;ctx.stroke()
    for(const i of [last,start]){
      ctx.beginPath()
      ctx.arc(i%w,Math.floor(i/w),i===start?10:13,0,2*Math.PI)
      ctx.fillStyle=i===start?'white':'#ff883c';ctx.fill()
      ctx.strokeStyle='#132f40';ctx.lineWidth=4;ctx.stroke()
    }
    ctx.save()
    if(x<175&&y>670||last%w<175&&Math.floor(last/w)>670)ctx.translate(0,-672)
    ctx.fillStyle='#143446';ctx.fillRect(18,692,134,52)
    ctx.fillStyle='white';ctx.font='26px sans-serif';ctx.fillText('5 km',36,722)
    ctx.fillRect(35,730,100,5)
    ctx.restore()
    if(sea[start]){output.textContent=t('At sea. Select land.','I sjøen. Velg land.');return}
    const end=sea[last]?t('Sea','Havet'):t('Map edge · destination unknown','Kartkant · ukjent mål')
    output.innerHTML=`<strong>${h[start]} m → ${end}</strong>
      ${fmt(distance/1000)} km · ${t('Mapped catchment','Kartlagt nedbørfelt')} ${basin.length<4?'&lt; '+fmt(.01):fmt(basin.length/400)} km²`
  }
  function move(a,b){
    x=Math.min(w-1,Math.max(0,Math.floor(a)))
    y=Math.min(height-1,Math.max(0,Math.floor(b)))
    draw()
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect()
    move((e.clientX-r.left)*w/r.width,(e.clientY-r.top)*height/r.height)
  }
  canvas.onkeydown=e=>{
    const delta={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
    if(!delta)return
    e.preventDefault()
    const step=e.shiftKey?10:1
    move(x+delta[0]*step,y+delta[1]*step)
  }
  shade.onchange=draw
  draw()
}
