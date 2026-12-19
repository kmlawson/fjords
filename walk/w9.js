import * as T from '../vendor/three.module.min.js'

// Illustrative waymarks. The signs give direction only, without implying surveyed distances.
function labels(site,nb){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=256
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
  let nextSign=0
  for(let d=7,i=0;d<length-18;d+=48+11*Math.sin(++i*7.3)){
    const sign=d>=nextSign
    const a=at(d-2),b=at(d+2),p=at(d)
    const span=Math.hypot(b.x-a.x,b.z-a.z)
    if(span<3.6)continue
    const fx=(b.x-a.x)/span,fz=(b.z-a.z)/span
    let x,y,z,best=sign?.68:.52
    for(const side of [1,-1]){
      const offset=side*(sign?1.96:1.55)
      const X=p.x-fz*offset,Z=p.z+fx*offset,Y=ground(X,Z)
      const slope=Math.max(...[[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([u,v])=>Math.abs(ground(X+u,Z+v)-Y)))
      const score=Math.abs(Y-p.y-.1)+slope+(side===(-1)**i?0:.08)
      if(slope>.26||score>=best||!clear(X,Z,sign?1.8:1.42))continue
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
        if(row===undefined)uv.push(.5,.5)
        else uv.push(j===1||j===2?1:0,1-row*.5-(j<2?.45:.05))
      }
    }
    function slab(w,v,low,high,color){
      const ring=h=>[[-w,h,v],[w,h,v],[w,h,-v],[-w,h,-v]]
      const bottom=ring(low),top=ring(high)
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        quad(bottom[j],bottom[k],top[k],top[j],color)
      }
      quad(...top,color)
      quad(...bottom.reverse(),color)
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
  const map=labels(site,nb)
  group.add(new T.Mesh(geometry,new T.MeshLambertMaterial({map,vertexColors:true})))
  return {dispose(){map.dispose()}}
}
