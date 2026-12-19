import * as T from '../vendor/three.module.min.js'

// Illustrative waymarks. The signs give direction only, without implying surveyed distances.
function labels(site,nb,route){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=1024
  const c=canvas.getContext('2d')
  c.fillStyle='#fff'
  c.fillRect(0,0,512,256)
  const names=[site==='kjerag'?'Kjerag':'Preikestolen',nb?'Stistart':'Trailhead']
  names.forEach((name,i)=>{
    const y=64+i*128
    c.fillStyle='#185440'
    c.fillRect(0,y-54,512,108)
    c.fillStyle=c.strokeStyle='#fffbe5'
    c.font='bold 62px sans-serif'
    c.fillText(name,100,y+21,394)
    c.lineWidth=10
    c.beginPath()
    c.moveTo(53,y+32)
    c.lineTo(53,y-30)
    c.moveTo(25,y-2)
    c.lineTo(53,y-30)
    c.lineTo(81,y-2)
    c.stroke()
  })
  // Trail profile and junction fingerboards, after IMG_3344 and IMG_3339.
  c.fillStyle='#f6e7ad'
  c.fillRect(0,256,512,512)
  c.fillStyle='#38302a'
  c.font='bold 60px sans-serif'
  c.fillText('Preikestolen',40,338)
  c.fillStyle='#abe2eb'
  c.fillRect(28,360,456,350)
  c.fillStyle='#a6b456'
  c.strokeStyle='#a95630'
  c.lineWidth=6
  c.beginPath()
  for(let i=0;i<=114;i++){
    const y=route[Math.round(i*(route.length-1)/114)].y
    c.lineTo(28+i*4,630-(y-270)*.67)
  }
  c.stroke()
  c.lineTo(484,696);c.lineTo(28,696);c.fill()
  c.font='bold 24px sans-serif'
  c.fillStyle='#42392c'
  c.fillText('Krogabekkmyra',112,650)
  c.fillStyle='#c53221'
  c.beginPath();c.arc(200,530,9,0,Math.PI*2);c.fill()
  for(const [i,name] of ['Bratteli · Bakken','Lysebotn','Lammatoknuten','Troppevatnet'].entries()){
    const y=768+i*64
    c.fillStyle=i<2?'#153e32':'#be9363'
    c.fillRect(0,y,512,64)
    c.fillStyle=i<2?'#fff8e9':'#592e22'
    c.font='bold 38px sans-serif'
    c.fillText(i<2?'T   '+name+'   →':'←   '+name,28,y+45,455)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function mount({site,nb,group,route,length,at,ground}){
  const positions=[],colors=[],uv=[]
  const tint=new T.Color()
  // Use the full route to keep even closely folded switchbacks clear.
  function clear(x,z,r){
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i]
      const dx=b.x-a.x,dz=b.z-a.z
      const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
      if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<r*r)return false
    }
    return true
  }
  const preik=site==='preikestolen'
  let nextSign=0
  const markers=preik?[1634,2422]:[]
  for(let d=7,i=0;d<length-18;d+=48+11*Math.sin(++i*7.3)){
    if(preik&&[1634,2422].some(m=>Math.abs(m-d)<25))continue
    markers.push(d)
  }
  for(const [i,d] of markers.entries()){
    const special=preik&&i<2
    const sign=special||d>=nextSign
    const a=at(d-2),b=at(d+2),p=at(d)
    const span=Math.hypot(b.x-a.x,b.z-a.z)
    if(span<3.6)continue
    const fx=(b.x-a.x)/span,fz=(b.z-a.z)/span
    let x,y,z,best=special?Infinity:sign?.68:.52
    for(const side of [1,-1]){
      const offset=side*(sign?1.96:1.55)
      const X=p.x-fz*offset,Z=p.z+fx*offset,Y=ground(X,Z)
      const slope=Math.max(...[[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([u,v])=>Math.abs(ground(X+u,Z+v)-Y)))
      const score=Math.abs(Y-p.y-.1)+slope+(side===(-1)**i?0:.08)
      if((!special&&slope>.26)||score>=best||!clear(X,Z,sign?1.8:1.42))continue
      best=score
      x=X;y=Y;z=Z
    }
    if(x===undefined)continue
    // Local positive depth faces the approaching walker.
    function quad(A,B,C,D,color,row){
      tint.set(color)
      for(const j of [0,1,2,0,2,3]){
        const [u,h,v]=[A,B,C,D][j]
        positions.push(x-fz*u-fx*v,y+h,z+fx*u-fz*v)
        colors.push(tint.r,tint.g,tint.b)
        if(row===undefined)uv.push(.5,.875)
        else uv.push(j===1||j===2?1:0,1-(row===2?(j<2?.745:.255):row>2?.75+(row-3+(j<2?.95:.05))/16:(row+(j<2?.90:.10))/8))
      }
    }
    function slab(w,v,low,high,color,offset=0){
      const ring=h=>[[offset-w,h,v],[offset+w,h,v],[offset+w,h,-v],[offset-w,h,-v]]
      const bottom=ring(low),top=ring(high)
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        quad(bottom[j],bottom[k],top[k],top[j],color)
      }
      quad(...top,color)
      quad(...bottom.reverse(),color)
    }
    if(special){
      function face(w,low,high,row){
        for(const side of [1,-1]){
          const u=w*side,v=.082*side
          quad([-u,low,v],[u,low,v],[u,high,v],[-u,high,v],0xffffff,row)
        }
      }
      if(d===1634){
        for(const side of [1,-1])slab(.065,.08,-.55,2.16,0x70563e,.52*side)
        slab(.59,.075,.94,2.02,0x846950)
        face(.454,1.025,1.935,2)
      }else{
        slab(.057,.057,-.45,2.18,0x97745a)
        for(let j=0;j<4;j++){
          const top=[2,1.75,1.27,1.03][j],w=j<2?.57:.65
          slab(w,.08,top-.17,top,j<2?0x1c4539:0x956e46)
          face(w,top-.17,top,j+3)
        }
      }
      continue
    }
    if(sign){
      nextSign=d+940
      slab(.057,.057,-.3,1.37,0x8f785e)
      slab(.52,.07,1.37,1.58,0x354938)
      for(const s of [1,-1]){
        const v=s*.072
        quad([-.52*s,1.37,v],[.52*s,1.37,v],[.52*s,1.58,v],[-.52*s,1.58,v],0xffffff,s===1?0:1)
      }
      continue
    }
    const h=.48+.065*Math.cos(i)
    // Tapered granite with two sloping faces carrying the brush strokes.
    const base=[[-.36,-.4,.34],[.37,-.4,.34],[.37,-.4,-.34],[-.36,-.4,-.34]]
    const rim=[[-.21,h,.14],[.18,h,.14],[.16,h,-.14],[-.19,h,-.14]]
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      quad(base[j],base[k],rim[k],rim[j],j%2?0x736f65:0x89877e)
    }
    quad(...rim,0xa29e91)
    for(const s of [1,-1]){
      const mark=(u,v)=>[s*u,h-v,s*(.145+v*.2/(h+.4))]
      quad(mark(-.028,.297),mark(.032,.29),mark(.025,.088),mark(-.032,.09),0xd5231e)
      quad(mark(-.122,.11),mark(.126,.106),mark(.119,.048),mark(-.125,.055),0xd5231e)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  const map=labels(site,nb,route)
  group.add(new T.Mesh(geometry,new T.MeshLambertMaterial({map,vertexColors:true})))
  return {dispose(){map.dispose()}}
}
