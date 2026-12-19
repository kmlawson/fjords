// Render the north-up base once. Only the camera marker moves during a walk.
function drawMap(canvas,{width,height,ground,route}){
  const w=canvas.width=330,h=canvas.height=Math.round(w*height/width)
  const c=canvas.getContext('2d'),image=c.createImageData(w,h)
  const dx=width/w,dz=height/h
  const grid=new Float32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)
    grid[j*w+i]=ground((i+.5)*dx,(j+.5)*dz)

  for(let k=0;k<grid.length;k++){
    // Northwest illumination from central differences.
    const x=(grid[k+(k%w<w-1?1:0)]-grid[k-(k%w?1:0)])/(2*dx)
    const z=(grid[k+w<grid.length?k+w:k]-grid[k>=w?k-w:k])/(2*dz)
    const light=(.6+.55*x+.55*z)/Math.hypot(1,x,z)
    const tone=78*(light-.6)+Math.min(grid[k]/18,50)
    const water=grid[k]<=0
    image.data[4*k]=water?105:164+tone
    image.data[4*k+1]=water?162:181+tone*.86
    image.data[4*k+2]=water?171:142+tone
    image.data[4*k+3]=255
  }
  c.putImageData(image,0,0)
  c.lineJoin=c.lineCap='round'
  c.beginPath()
  for(const p of route)c.lineTo(p.x/dx,p.z/dz)
  c.lineWidth=10
  c.strokeStyle='#fffef7'
  c.stroke()
  c.lineWidth=5
  c.strokeStyle='#af4125'
  c.stroke()
  for(const p of [route[0],route.at(-1)]){
    c.beginPath()
    c.arc(p.x/dx,p.z/dz,6,0,Math.PI*2)
    c.fillStyle='#fffef7'
    c.fill()
    c.stroke()
  }
}

export function mount(ctx){
  const {root,route,state,width,height,camera,nb,seek,length}=ctx
  const box=document.createElement('div')
  box.className='walk-map'
  box.innerHTML=`
    <style>
      .walk-map{box-sizing:border-box;position:absolute;top:14px;right:14px;width:165px;pointer-events:auto;cursor:crosshair;
        border:2px solid #fffef7;border-radius:13px;box-shadow:0 3px 15px #102f3033}
      .walk-map:focus-visible{outline:3px solid #c9751c;outline-offset:2px}
      .walk-map canvas{display:block;width:100%;border-radius:11px}
      .walk-map svg{position:absolute;pointer-events:none;filter:drop-shadow(0 1px 2px #102f30a0)}
      @media(max-width:600px){.walk-map{width:116px}}
      @media(max-height:460px){.walk-map{width:${Math.min(116,4+Math.floor(44*width/height))}px}}
    </style>
    <canvas aria-hidden="true"></canvas>
    <svg aria-hidden="true" width="36" height="36" viewBox="-18 -18 36 36">
      <path d="M0 0L-11 -13Q0 -21 11 -13Z" fill="#103f4355"/>
      <circle r="4.5" stroke="#fffef7" stroke-width="2" fill="#103f43"/>
    </svg>`
  const canvas=box.querySelector('canvas'),marker=box.querySelector('svg')
  drawMap(canvas,ctx)
  box.title=nb?'Trykk på kartet for å gå til et punkt på stien':'Tap the map to jump along the trail'
  box.tabIndex=0
  box.setAttribute('role','slider')
  box.setAttribute('aria-label',nb?'Posisjon på turkartet':'Trail map position')
  box.setAttribute('aria-valuemax',Math.round(length))
  box.onkeydown=e=>{
    const d=state.d
    const keys={ArrowLeft:d-25,ArrowDown:d-25,ArrowRight:d+25,ArrowUp:d+25,Home:0,End:length}
    if(!Object.hasOwn(keys,e.key))return
    e.preventDefault()
    if(state.roam)ctx.toggleRoam()
    seek(keys[e.key])
  }
  box.onclick=e=>{
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)*width/rect.width,z=(e.clientY-rect.top)*height/rect.height
    if(state.fall?.flying){
      const f=state.fall
      f.x=Math.max(1,Math.min(x,width-1))
      f.z=Math.max(1,Math.min(z,height-1))
      f.y=Math.max(f.y,ctx.ground(f.x,f.z)+1)
      f.vx=f.vz=f.down=0
      return
    }
    if(state.roam)return ctx.goTo(x,z)
    let best=Infinity,d=0
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
      const error=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2
      if(error<best){best=error;d=a.d+t*(b.d-a.d)}
    }
    seek(d)
  }
  root.append(box)
  let previous,angle,free=false
  function update(){
    if(state.roam||free||previous!==state.d){
      if(free!==!!state.roam)box.title=state.roam
        ?(nb?'Trykk på kartet for å flytte deg':'Tap the map to move freely')
        :(nb?'Trykk på kartet for å gå til et punkt på stien':'Tap the map to jump along the trail')
      free=!!state.roam
      const p=state.roam||ctx.at(state.d)
      marker.style.left=100*p.x/width+'%'
      marker.style.top=100*p.z/height+'%'
      if(Math.round(previous)!==Math.round(state.d)){
        box.setAttribute('aria-valuenow',Math.round(state.d))
        box.setAttribute('aria-valuetext',Math.round(state.d)+' m')
      }
      previous=state.d
    }
    if(angle!==camera.rotation.y){
      angle=camera.rotation.y
      marker.style.transform=`translate(-50%,-50%) rotate(${-angle}rad)`
    }
  }
  update()
  return {update,dispose(){box.remove()}}
}
