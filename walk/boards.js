import * as T from '../vendor/three.module.min.js'

// Approximate chainages on the mapped trail. Transverse planks and bowed
// handrails follow Besøksstrategi for Preikestolstien 2025–2030, figs 49–53.
const spans=[[1354,1381],[1530,1625],[1667,1719],[1810,1855]]
export function mount({site,group,state,at,ground}){
  if(site!=='preikestolen')return
  const sections=[]
  function build(start,end){
    const wide=start===1530
    const half=wide?.96:.73
    const n=Math.ceil((end-start)/.144)
    const deck=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),n+2*Math.ceil(n/10)+100)
    const dummy=new T.Object3D()
    let count=0
    function beam(a,b,width,depth,tone){
      const delta=new T.Vector3().subVectors(b,a)
      dummy.position.lerpVectors(a,b,.5)
      dummy.scale.set(width,depth,delta.length())
      dummy.rotation.set(-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),Math.atan2(delta.x,delta.z),0,'YXZ')
      dummy.updateMatrix()
      deck.setMatrixAt(count,dummy.matrix)
      deck.setColorAt(count++,new T.Color(tone))
    }
    function sample(i,side=0){
      const d=start+(end-start)*i/n
      const p=at(d),a=at(d-2),b=at(d+2)
      const dir=new T.Vector3(b.x-a.x,0,b.z-a.z).normalize()
      const lift=Math.min(1,(d-start)/2,(end-d)/2)
      let y=p.y
      for(const w of [-half,half])y=Math.max(y,ground(p.x+w*dir.z,p.z-w*dir.x))
      return new T.Vector3(p.x+side*dir.z,y+.025+.12*lift,p.z-side*dir.x)
    }
    // Smooth the deck line over bumps in the marsh.
    const line=Array.from({length:n+1},(_,i)=>sample(i))
    function point(i,side=0,dy=0){
      const p=sample(i,side)
      let sum=0
      for(let j=-8;j<=8;j++)sum+=line[Math.max(0,Math.min(n,i+j))].y
      p.y=Math.max(line[i].y-.05,sum/17)+dy
      return p
    }
    const timber=[0xaf9780,0xb6a594,0xc6b9a5,0xb1a393,0xc9bdaf]
    for(let i=0;i<n;i++){
      const a=point(i),b=point(i+1)
      a.lerp(b,.036)
      beam(a,b,2*half,.078,timber[Math.floor(1000*Math.abs(Math.sin(i*75.33)))%5])
    }
    for(const s of [-1,1]){
      const x=s*(half-.11)
      for(let i=0;i<n;i+=10)beam(point(i,x,-.105),point(Math.min(n,i+10),x,-.105),.13,.16,0x69533f)
      if(wide){
        const rail=(i,h)=>point(n-43+i*2,x,h+.28*Math.sin(Math.PI*i/20))
        for(let i=0;i<=20;i++){
          if(i%5===0)beam(point(n-43+i*2,x),rail(i,.81),.12,.12,0x897863)
          if(i<20)for(const h of [.81,.43])beam(rail(i,h),rail(i+1,h),.1,.095,0xb6a592)
        }
      }
    }
    deck.count=count
    group.add(deck)
    return deck
  }
  function update(){
    spans.forEach(([a,b],i)=>{
      const visible=state.d>=a-115&&state.d<=b+115
      if(visible&&!sections[i])sections[i]=build(a,b)
      if(sections[i])sections[i].visible=visible
    })
  }
  update()
  return {update,dispose(){for(const mesh of sections)mesh?.dispose()}}
}
