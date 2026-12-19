import {meal,recipes} from './food.js?v=86'
import * as T from '../vendor/three.module.min.js'

// Local +Z faces the parking area. Dimensions in metres.
export function mount(ctx){
  if(!ctx.cafePlan)return
  const {state,root,nb,cafePlan:b,ground}=ctx
  const cafe=new T.Group(),toggle=document.querySelector('#buildings')
  const floor=ground(b.x,b.z)+.31
  cafe.position.set(b.x,floor,b.z)
  cafe.rotation.y=b.a-Math.PI/2
  ctx.group.add(cafe)
  const local=(x,z)=>[b.s*(x-b.x)+b.c*(z-b.z),-b.c*(x-b.x)+b.s*(z-b.z)]
  const previous=ctx.walkHeight
  ctx.walkHeight=(x,z)=>{
    const y=previous(x,z)
    if(!toggle.checked||Math.abs(x-b.x)>12)return y
    const [u,v]=local(x,z)
    const edge=Math.max(Math.abs(u)-4,Math.abs(v)-7.7)
    return Math.max(y,floor-Math.max(0,edge)*.55)
  }
  const pos=[],rgb=[],tone=new T.Color(),vec=new T.Vector3(),matrix=new T.Matrix4()
  function emit(g,color,x,y,z,rx=0,rz=0){
    matrix.makeRotationFromEuler(new T.Euler(rx,0,rz)).setPosition(x,y,z)
    tone.setHex(color)
    for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
      vec.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(matrix)
      pos.push(vec.x,vec.y,vec.z)
      rgb.push(tone.r,tone.g,tone.b)
    }
    g.dispose()
  }
  function box(color,x,y,z,w,h,d,rz=0){emit(new T.BoxGeometry(w,h,d),color,x,y,z,0,rz)}
  const dark=0x29282b,wood=0xb98252,trim=0x70452d,cream=0xf2ddae
  const maps=[]
  function sign(x,y,z,w,h,lines,bg='',ink='#fff'){
    const canvas=document.createElement('canvas')
    canvas.width=1024
    canvas.height=Math.round(1024*h/w)
    const g=canvas.getContext('2d')
    if(bg){g.fillStyle=bg;g.fillRect(0,0,1024,canvas.height)}
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillStyle=ink
    const step=canvas.height/lines.length
    lines.forEach((line,i)=>{
      g.font='bold '+Math.min(step*.76,1800/Math.max(...lines.map(line=>line.length)))+'px Arial'
      g.fillText(line,512,(i+.5)*step,985)
    })
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    maps.push(map)
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    m.position.set(x,y,z)
    cafe.add(m)
    return m
  }
  box(trim,0,-.41,0,8,.72,15.4)
  for(let i=-25;i<=25;i++)box([wood,0xc58c59,0xbf895e][Math.abs(i)%3],i*.157,-.028,0,.153,.055,15.4)
  box(0xe7ceb0,0,1.5,-7.58,8,3,.15)
  for(const z of [-7.57,7.57]){
    for(let i=0;i<21;i++)box(z>0?dark:wood,0,2.78+i*.13,z,8.2-i*.386,.126,.15)
  }
  for(const side of [-1,1]){
    const angle=-side*.52
    box(dark,side*2.12,4.12,0,5,.23,15.85,angle)
    box(0x7d803b,side*2.12,4.32,0,4.94,.21,15.66,angle)
    for(let i=0;i<32;i++)box(i%3?wood:0xc18950,side*(.03+i*.132),5.21-i*.0756,0,.15,.07,15.4,angle)
    box(dark,side*2.12,4.14,7.94,5,.21,.12,angle)
    box(dark,side*4.23,2.98,0,.15,.26,15.85)
    // Timber turf stop, flashing and exposed rafter tails.
    box(trim,side*4.305,3.105,0,.096,.23,15.83)
    box(0x454447,side*4.31,3.225,0,.13,.026,15.88)
    for(let j=-8;j<=8;j++)box(wood,side*4.12,2.79,j*.94,.48,.115,.105,angle)
    box(dark,side*3.92,.32,-1.4,.16,.64,12.35)
    for(let i=0;i<7;i++)box(dark,side*3.91,1.48,-7.5+2*i,.17,3,.16)
    for(const x of [1.03,3.88])box(dark,side*x,1.43,4.7,.14,2.9,.18)
    box(dark,side*3.88,1.46,7.42,.18,2.94,.18)
  }
  let seed=431
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const blooms=[]
  const turf=[0x939942,0xbfab5e,0x778237,0xa99a53,0x627332]
  const petals=[0xffd447,0xfff5d9,0xc09bea]
  // Roots follow the upper plane of the rotated sod slab.
  const roofY=x=>4.32+.105/Math.cos(.52)+(2.12-Math.abs(x))*Math.tan(.52)
  for(let i=0;i<900;i++){
    const u=rand()*8.28-4.14,v=rand()*15.38-7.69
    const height=.09+rand()*.22
    tone.setHex(turf[Math.floor(rand()*turf.length)])
    for(let j=0;j<5;j++){
      const a=j*2.4+rand(),dx=Math.cos(a),dz=Math.sin(a)
      const x=u+dx*.09,z=v+dz*.09,y=roofY(x)-.028
      const h=height*(.65+.48*rand())
      pos.push(x-dz*.036,y,z+dx*.036,x+dz*.036,y,z-dx*.036,x+dx*h*.49+.04,y+h,z+dz*h*.49)
      for(const k of [.46,.46,1.22])rgb.push(tone.r*k,tone.g*k,tone.b*k)
    }
    if(i%19===0)blooms.push([u,v,height,petals[i%3]])
  }
  box(cream,0,6.5,7.62,.035,3,.035)
  box(cream,0,4.92,7.72,.23,.16,.18)
  sign(0,3.78,7.68,4.28,.72,['HIKERS’ CAFÉ'])
  sign(0,3.16,7.68,3.12,.31,['ℹ    ⚑    ♡    ☕    ♨    ♿    ⚿'])
  const glass=new T.MeshStandardMaterial({color:0x9bbac3,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})
  function pane(x,y,z,w,h,d){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),glass)
    m.position.set(x,y,z)
    cafe.add(m)
    return m
  }
  for(const s of [-1,1]){
    pane(3.92*s,1.78,-1.39,.025,2.32,12.25)
    pane(2.48*s,1.42,4.7,2.88,2.84,.025)
  }
  const door=pane(0,1.4,4.71,2,2.8,.045)
  const hours=sign(0,1.64,4.75,.84,.48,['Hikers’ Café','May – September','Mon – Sun   10.00 – 19.00'],'#f5f1e8','#222')
  const closed=sign(0,1.2,4.76,.93,.23,nb?['Vinterstengt','Åpner i mai']:['Closed for winter','Reopens in May'],'#743626')
  function table(x,z){
    for(let j=-2;j<=2;j++)box(j%2?wood:0xc3966c,x,.78,z+j*.166,1.86,.08,.16)
    for(const s of [-1,1]){
      const end=x+s*.64
      box(wood,x,.46,z+s*.635,1.86,.075,.16)
      box(0xc3966c,x,.46,z+s*.805,1.86,.075,.16)
      box(trim,end,.693,z,.095,.094,.77)
      box(trim,end,.37,z,.095,.105,1.73)
      for(const side of [-1,1]){
        // Splayed trestle legs and carriage bolts through the bench rail.
        emit(new T.BoxGeometry(.09,.74,.105),0x90613e,end-s*.09,.36,z+side*.34,-side*.36)
        emit(new T.CylinderGeometry(.019,.019,.012,8),dark,end+s*.05,.37,z+side*.34,0,Math.PI/2)
        emit(new T.CylinderGeometry(.009,.009,.003,8),dark,end,.821,z+side*.332)
      }
    }
    for(const side of [-1,1])box(trim,x,.592,z+side*.252,1.08,.11,.085)
    // Glazed stoneware vase with a small wildflower arrangement.
    const vase=x+Math.sign(x)*.7
    emit(new T.CylinderGeometry(.052,.075,.14,12),0x516f69,vase,.89,z)
    for(let i=-1;i<=1;i++){
      emit(new T.CylinderGeometry(.003,.003,.16,5),0x64703b,vase+i*.025,1.024,z,0,-i*.33)
      emit(new T.IcosahedronGeometry(.032),petals[i+1],vase+i*.05,1.1,z)
    }
  }
  for(const x of [-2.55,2.55])for(const z of [-1.65,1.1,3.45,6.13])table(x,z)
  for(const z of [-5,-1,3]){
    box(trim,0,3.08,z,8,.2,.19)
    box(trim,0,2.94,z,.036,.69,.036)
    emit(new T.SphereGeometry(.22,16,10),0xfff1bd,0,2.65,z)
  }
  box(0x47352e,0,.5,-4.59,7.7,1,1)
  for(let i=-31;i<=31;i++)box(i%3?trim:0x805237,i*.122,.515,-4.072,.114,.86,.042)
  box(wood,0,.923,-4.054,7.7,.048,.058)
  box(0x241d19,0,1,-4.59,7.88,.09,1.17)
  box(0x333333,-2.5,1.32,-4.55,1,.56,.53)
  for(let i=0;i<10;i++)emit(new T.CylinderGeometry(.064,.047,.135,12),cream,-1.78+i*.15,1.12,-4.5)
  pane(1.63,1.39,-4.55,2.8,.66,.84)
  for(const y of [1.07,1.38,1.72]){
    box(0xbbbab3,1.63,y,-4.55,2.84,.035,.88)
    if(y<1.7)for(let j=0;j<9;j++)emit(new T.SphereGeometry(.125,10,6),j%2?0xc37a32:0xe0a756,.46+j*.29,y+.05,-4.43)
  }
  sign(0,2.36,-7.46,6.6,.95,['HENNIG-OLSEN IS   •   KAFFE   •   VAFLER','PØLSER   •   POMMES FRITES   •   SKOLEBOLLER'],'#29251f','#ffefcf')
  // Keep flowers last so the season changes without rebuilding the mesh.
  const bareCount=pos.length/3
  for(const [u,v,height,color] of blooms)for(let j=0;j<3;j++){
    const x=u+rand()*.23-.115,z=v+rand()*.23-.115,y=roofY(x)
    const top=y+height+.04+rand()*.07
    pos.push(x-.013,y-.02,z,x+.013,y-.02,z,x,top,z)
    tone.setHex(0x778237)
    for(let k=0;k<3;k++)rgb.push(tone.r,tone.g,tone.b)
    emit(new T.OctahedronGeometry(.04),color,x,top,z)
  }
  const geo=new T.BufferGeometry()
  geo.setDrawRange(0,bareCount)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  cafe.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
  const oslo=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Oslo',month:'numeric',hour:'2-digit',hourCycle:'h23'})
  const diners=[]
  for(const side of [-1,1])for(const z of [6.13,3.45,1.1,-1.65])for(const row of [-1,1]){
    const i=diners.length,u=side*2.55+.33*(i%3-1),v=z+.72*row
    diners.push([b.x+b.s*u-b.c*v,b.z+b.c*u+b.s*v,cafe.rotation.y+(row>0?Math.PI:0),
      (i*3)%5,'lunch',.92+.1*rand(),['dog','cone','fries','waffle'][i%4],i%4,floor+.39])
  }
  let minute,open=false,serving=false
  const menu=document.createElement('section')
  menu.style.cssText='position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:min(310px,80vw);background:#fffbee;color:#173e37;padding:14px;pointer-events:auto;text-align:center;font:600 15px system-ui;z-index:12'
  menu.hidden=true
  root.append(menu)
  const items=nb?['Hennig-Olsen is','Kaffe','Vaffel med syltetøy','Pølse i brød','Pommes frites','Skolebolle']:['Hennig-Olsen ice cream','Coffee','Norwegian waffle with jam','Hot dog','French fries','Skolebolle · custard bun']
  const title=document.createElement('div')
  title.setAttribute('aria-live','polite')
  menu.append(title)
  const prompt=nb?'Hikers’ Café · Velg fra menyen':'Hikers’ Café · Place an order'
  title.textContent=prompt
  const buttons=document.createElement('div')
  buttons.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:10px'
  menu.append(buttons)
  items.forEach((name,i)=>{
    const button=document.createElement('button')
    button.style.cssText='padding:7px;background:#163e37;color:white;font:500 14px system-ui;border:0;cursor:pointer'
    button.textContent=(i+1)+' · '+name
    buttons.append(button)
    button.onclick=()=>order(i)
  })
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
  const dishes=new Map(),batches=new Map()
  function geometry(name){
    if(!dishes.has(name))dishes.set(name,meal(name))
    return dishes.get(name)
  }
  const offset=new T.Matrix4()
  ctx.dinerItem=(name,base,x,y,z)=>{
    let batch=batches.get(name)
    if(!batch){
      batch=new T.InstancedMesh(geometry(name),material,16)
      batch.count=0
      batch.frustumCulled=false
      batches.set(name,batch)
      ctx.group.add(batch)
    }
    offset.makeTranslation(x,y,z).premultiply(base)
    batch.setMatrixAt(batch.count++,offset)
    batch.instanceMatrix.needsUpdate=true
  }
  ctx.resetDishes=()=>{for(const batch of batches.values())batch.count=0}
  const tray=new T.Group(),hand=new T.Group()
  ctx.group.add(tray)
  tray.add(hand)
  const palm=new T.MeshLambertMaterial({color:0xbb805b})
  function finger(x,y,z,w,h,d){
    const m=new T.Mesh(new T.SphereGeometry(1,14,10),palm)
    m.position.set(x,y,z);m.scale.set(w,h,d)
    hand.add(m)
  }
  finger(.039,-.023,.015,.054,.044,.075)
  for(let j=0;j<4;j++)finger(.003,-.027,.044-j*.025,.054,.016,.014)
  finger(.037,.006,.052,.02,.02,.048)
  const mealButton=document.createElement('button')
  mealButton.style.cssText='padding:10px;margin-top:6px;background:#163e37;color:white;border:0;cursor:pointer;font:600 15px system-ui'
  menu.append(mealButton)
  const food=new T.Mesh(geometry('coffee'),material)
  tray.add(food)
  let current=ctx.resume?.order||null,biteStart=-Infinity
  function show(){
    state.order=current
    menu.style.width=current?'max-content':'min(310px,80vw)'
    menu.style.padding=current?'5px':'14px'
    menu.style.top=current?'34%':'45%'
    menu.style.left=current?'min(29%, 185px)':'50%'
    title.hidden=!!current
    mealButton.style.marginTop='0'
    tray.visible=!!current
    tray.scale.setScalar(1)
    buttons.style.display=current?'none':'grid'
    mealButton.hidden=!current
    title.textContent=current?items[current.i]:prompt
    if(!current)return
    food.geometry=geometry(recipes[current.i])
    const cone=current.i===0,cup=current.i===1
    hand.visible=current.held
    hand.position.set(cone?.004:cup?.024:.035,cone?.085:cup?.039:-.016,0)
    mealButton.textContent=(current.held?(cup?(nb?'Drikk':'Drink'):(nb?'Spis':'Eat')):(nb?'Ta med':'Pick up'))+' · G'
    if(!current.held){
      tray.position.set(0,1.05,-4.22)
      cafe.localToWorld(tray.position)
      ctx.group.worldToLocal(tray.position)
      tray.rotation.y=cafe.rotation.y
    }
  }
  function order(i){
    if(!serving||current)return
    current={i,held:false,bites:0}
    show()
  }
  function take(){
    if(!current||menu.hidden||performance.now()-biteStart<650)return
    if(!current.held){
      if(!serving)return
      current.held=true
      show()
    }else biteStart=performance.now()
  }
  mealButton.onclick=take
  const hint=root.querySelector('.roam-hint')
  const eye=new T.Vector3()
  function updateMeal(){
    const held=current?.held
    if(held&&hint)hint.hidden=true
    if(!held&&!open&&current&&Number.isFinite(minute)){current=null;show()}
    menu.hidden=held?!!(state.fall||state.swimming||state.caught||state.chased):!serving
    if(!current)return
    tray.visible=held?!menu.hidden:cafe.visible
    if(!held)return
    const ms=performance.now()-biteStart
    if(ms>=650&&Number.isFinite(biteStart)){
      biteStart=-Infinity
      if(++current.bites===3){current=null;show();return}
    }
    const lift=ms<650?Math.sin(ms*Math.PI/650):0
    const size=1-current.bites*.19
    const cone=current.i===0
    tray.scale.setScalar(size)
    eye.set(Math.min(.26,.14*ctx.camera.aspect)*(1-lift),-(cone?.245:.115)+lift*.08,-.56+lift*.34)
    eye.multiplyScalar(1/ctx.camera.zoom).applyQuaternion(ctx.camera.quaternion)
    tray.position.copy(ctx.camera.position)
    ctx.group.worldToLocal(tray.position).add(eye)
    tray.quaternion.copy(ctx.camera.quaternion)
    tray.rotateX(cone?-.04:.51+lift*.35)
    tray.scale.multiplyScalar(Math.min(1,1.8*ctx.camera.aspect)/ctx.camera.zoom)
  }
  show()
  function key(e){
    if(menu.hidden||e.repeat||e.altKey||e.metaKey||e.ctrlKey||ctx.walkHelp?.open||e.target.closest?.('input,select,textarea'))return
    if(current&&e.key.toLowerCase()==='g')take()
    else if(!current&&/^[1-6]$/.test(e.key))order(+e.key-1)
    else return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  window.addEventListener('keydown',key,true)
  const leave=document.createElement('button')
  leave.textContent=nb?'Forlat stengt kafé':'Leave closed café'
  leave.style.cssText='position:absolute;top:40%;left:50%;transform:translateX(-50%);pointer-events:auto;padding:12px;background:#fffbee;color:#173e37'
  leave.onclick=()=>ctx.goTo(b.x-b.c*6,b.z+b.s*6)
  root.append(leave)
  const inside=(u,v)=>Math.abs(u)<3.9&&v<4.7&&v>-7.6
  ctx.cafeStep=(p,x,z,walking)=>{
    if(!toggle.checked||walking&&(Math.min(x,p.x)>b.x+11||Math.max(x,p.x)<b.x-11||
       Math.min(z,p.z)>b.z+11||Math.max(z,p.z)<b.z-11))return [x,z]
    const [u,v]=local(x,z)
    if(!walking)return (!open||v<-3.8||Math.abs(u)>1.35)&&inside(u,v)?[b.x-b.c*5.9,b.z+b.s*5.9]:[x,z]
    const [a,d]=local(p.x,p.z)
    const n=Math.ceil(Math.hypot(a-u,d-v)/.12)
    for(let j=1;j<=n;j++){
      const t=j/n,r=Math.abs(a+(u-a)*t),q=d+(v-d)*t
      if((Math.abs(r-3.9)<.22&&q<4.9&&q>-7.8)||
        (r<4.1&&(Math.abs(q+7.6)<.22||Math.abs(q-4.7)<.22&&(r>.8||!open)))||
        (r<3.91&&q<-3.8&&q>-7.6)||
        (r>1.42&&r<3.66&&[-1.65,1.1,3.45,6.13].some(y=>Math.abs(q-y)<.98))){
        const f=(j-1)/n
        return [p.x+(x-p.x)*f,p.z+(z-p.z)*f]
      }
    }
    return [x,z]
  }
  function update(dt=.016){
    if(Number.isFinite(state.seconds)&&minute!==state.seconds){
      minute=state.seconds
      const parts=oslo.formatToParts(minute*1000)
      const number=k=>+parts.find(p=>p.type===k).value
      const month=number('month'),hour=number('hour')
      geo.setDrawRange(0,month>=6&&month<=8?geo.attributes.position.count:bareCount)
      closed.visible=month<5||month>9
      open=!closed.visible&&hour>=10&&hour<19
    }
    const p=state.roam||ctx.at(state.d)
    cafe.visible=toggle.checked&&Math.hypot(p.x-b.x,p.z-b.z)<600
    ctx.cafeGuests=open&&cafe.visible&&Math.hypot(p.x-b.x,p.z-b.z)<58?diners:null
    const [u,v]=local(p.x,p.z)
    leave.hidden=!(state.roam&&cafe.visible&&!open&&inside(u,v))
    const slide=open&&Math.abs(u)<1.65&&Math.abs(v-4.7)<1.55
    door.position.x=hours.position.x=closed.position.x=T.MathUtils.damp(door.position.x,slide?2.04:0,15,dt)
    serving=!!(cafe.visible&&state.roam&&open&&Math.abs(u)<1.5&&v<-.98&&v>-4&&!state.fall)
    updateMeal()
  }
  update()
  return {update,dispose(){
    window.removeEventListener('keydown',key,true)
    for(const batch of batches.values())batch.dispose()
    for(const g of dishes.values())g.dispose()
    maps.forEach(m=>m.dispose())
  }}
}
