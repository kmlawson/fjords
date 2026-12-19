// PlaneGeometry splits each grid square along the u + v = constant diagonal.
// The surface is linear between successive crossings of these three line families.
function section(mesh,a,b){
  const {parameters:p,attributes:{position}}=mesh.geometry
  const {widthSegments:w,heightSegments:h}=p
  const clamp=(n,max)=>Math.max(0,Math.min(max,n))
  const u=point=>clamp((point.x/p.width+.5)*w,w)
  const v=point=>clamp((point.z/p.height+.5)*h,h)
  const x=u(a),z=v(a),dx=u(b)-x,dz=v(b)-z
  const times=[0,1]
  function crossings(start,delta){
    const end=start+delta
    for(let k=Math.floor(Math.min(start,end))+1;k<Math.max(start,end);k++)
      times.push((k-start)/delta)
  }
  crossings(x,dx)
  crossings(z,dz)
  crossings(x+z,dx+dz)
  const metres=i=>position.getY(i)*1000
  return times.sort((a,b)=>a-b).map(t=>{
    const X=x+t*dx,Z=z+t*dz
    const col=Math.min(w-1,Math.floor(X)),row=Math.min(h-1,Math.floor(Z))
    const i=row*(w+1)+col,s=X-col,r=Z-row
    const y=s+r<=1
      ? (1-s-r)*metres(i)+s*metres(i+1)+r*metres(i+w+1)
      : (s+r-1)*metres(i+w+2)+(1-r)*metres(i+1)+(1-s)*metres(i+w+1)
    return [t,y]
  })
}

export function profile(dest,mesh,a,b,nb){
  const points=section(mesh,a,b)
  const heights=points.map(p=>p[1])
  const min=Math.min(...heights),max=Math.max(...heights)
  const low=Math.round(min),high=Math.round(max)
  const label=nb?'Terrengprofil':'Terrain profile'
  const range=low===high?low:low+'–'+high
  const y=n=>high===low?44:12+64*(max-n)/(max-min)
  const path=points.map(([t,n])=>(6+308*t).toFixed(2)+','+y(n).toFixed(2)).join(' ')
  const ticks=low===high?[min]:[min,max]
  dest.innerHTML=`
    <svg viewBox="0 0 374 92" role="img" aria-label="${label} · ${range} m"
      style="display:block;width:min(374px,calc(92vw - 62px));margin-top:4px;color:#154b40">
      ${ticks.map(n=>`<path d="M6 ${y(n)}H321" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 3"/>
        <text x="374" y="${y(n)+4}" text-anchor="end" fill="currentColor">${Math.round(n)} m</text>`).join('')}
      <polygon points="6,86 ${path} 314,86" fill="#c4dfcd"/>
      <polyline points="${path}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/>
      ${[0,1].map(i=>`<circle cx="${6+i*308}" cy="${y(i?heights.at(-1):heights[0])}" r="4" fill="#fff5ba" stroke="currentColor" stroke-width="2"/>`).join('')}
    </svg>
    <div style="display:flex;justify-content:space-between;margin-right:16%;font-size:13px">
      <span>Start · ${Math.round(heights[0])} m</span>
      <span>${nb?'Slutt':'End'} · ${Math.round(heights.at(-1))} m</span>
    </div>`
}

export function render(root,api){
  const text=document.createElement('p'),button=document.createElement('button')
  text.textContent=api.nb
    ? 'Velg to punkter på kartet for å se terrenget i en rett linje mellom dem. Prøv å måle fra den ene fjordsiden til den andre. Profilen viser vannflaten, ikke bunnen. Velg et nytt startpunkt for å måle igjen.'
    : 'Pick two points on the map to see the terrain along a straight line between them. Try measuring from one side of the fjord to the other. The profile shows the water surface. Pick a new starting point to measure again.'
  button.type='button'
  button.textContent=api.nb?'Velg punkter på kartet':'Pick points on the map'
  button.onclick=()=>{
    api.close()
    const measure=document.querySelector('#measure')
    if(document.body.classList.contains('measuring'))measure.click()
    measure.click()
  }
  root.append(text,button)
}
