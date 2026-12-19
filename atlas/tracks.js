// Ordered Kartverket Turrutebasen records. Coordinates in metres from map NW.
// Local metre coordinates pin both ends even if the source rows are reordered.
const endpoints={
  preikestolen:[[6486,13315],[9448,14059]],
  kjerag:[[36258,8471],[32880,9711]]
}
const ids={
  preikestolen:[454,342,456,453,372,371,369,370,384,383,368,366,365,379,382,364,363,361,362,360,359,358,381,356,355,354,353,352,351,349,350,348,347,380,346,345],
  kjerag:[178,177,176,179,175,155,171,166,181]
}
export function track(site,lines){
  const [start,finish]=endpoints[site],out=[]
  for(const id of ids[site]){
    const line=lines[id],part=[]
    for(let j=0;j<line.length;j+=2)part.push([line[j],line[j+1]])
    const end=out.at(-1)??start
    const gap=p=>Math.hypot(end[0]-p[0],end[1]-p[1])
    if(gap(part.at(-1))<gap(part[0]))part.reverse()
    if(gap(part[0])!==0)throw Error('Disconnected '+site+' segment '+id)
    if(out.length)part.shift()
    out.push(...part)
  }
  if(out.at(-1).some((v,i)=>v!==finish[i]))throw Error('Unexpected destination for '+site)
  return out
}
// Bilinear interpolation of a 2 km grid transformed from ETRS89 / UTM 32N.
export function coordinates(grid,x,y){
  const i=Math.min(22,Math.max(0,Math.floor(x/2000))),j=Math.min(18,Math.max(0,Math.floor(y/2000)))
  const u=x/2000-i,v=y/2000-j
  return [0,1].map(k=>{
    const row=n=>grid[n][i][k]*(1-u)+grid[n][i+1][k]*u
    return row(j)*(1-v)+row(j+1)*v
  })
}
export function downloadTrack(title,pairs,grid,source,sample){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const xml=pairs.map(([x,z])=>{
    const [lon,lat]=coordinates(grid,x,z)
    const ele=sample?.(x,z)
    return '<trkpt lat="'+lat.toFixed(7)+'" lon="'+lon.toFixed(7)+'">'+(Number.isFinite(ele)?'<ele>'+ele.toFixed(1)+'</ele>':'')+'</trkpt>'
  })
  const data='<?xml version="1.0" encoding="UTF-8"?>\n<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="Lysefjord"><trk><name>'+escape(title)+'</name><desc>Mapped track · No live conditions / Kartlagt spor · Ingen sanntidsdata</desc><src>'+escape(source+(source.includes('Kartverket')?' · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/':' · ODbL · https://www.openstreetmap.org/copyright'))+'</src><trkseg>\n'+xml.join('\n')+'\n</trkseg></trk></gpx>'
  const link=document.createElement('a')
  link.download=title.replace(/[^\p{L}\d -]/gu,'_')+'.gpx'
  link.href=URL.createObjectURL(new Blob([data],{type:'application/gpx+xml'}))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
