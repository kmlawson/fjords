import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js'

// The data supplies plan dimensions. Roof forms, colours and heights are
// illustrative unless the source explicitly records a roof type or floor count.
function geometry(roof){
  const section=new T.Shape()
  section.moveTo(-.5,0)
  section.lineTo(.5,0)
  if(roof==='gable')section.lineTo(0,1)
  else{section.lineTo(.5,1);section.lineTo(-.5,1)}
  section.closePath()
  const geo=new T.ExtrudeGeometry(section,{depth:1,bevelEnabled:false})
  geo.translate(0,0,-.5).rotateY(Math.PI/2)
  const normal=geo.attributes.normal
  const colors=[]
  for(let i=0;i<normal.count;i++){
    const light=.69+.27*normal.getY(i)+.19*normal.getZ(i)+.09*normal.getX(i)
    colors.push(light,light,light)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}

export function buildings(scene,draw,done){
  const toggle=document.querySelector('#buildings')
  const group=new T.Group()
  scene.add(group)
  let data,last
  const obj=new T.Object3D(),color=new T.Color()
  function build(mesh){
    const {width,height,widthSegments:w,heightSegments:h}=mesh.geometry.parameters
    const [west,north]=origin(mesh)
    const z=mesh.geometry.attributes.position
    function sample(x,y){
      const u=Math.min(w-.001,Math.max(0,x*w/width)),v=Math.min(h-.001,Math.max(0,y*h/height))
      const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*(w+1)
      const p=z.getY(k),q=z.getY(k+1),r=z.getY(k+w+1),s=z.getY(k+w+2)
      return (p+(q-p)*a+(r-p)*b+(p-q-r+s)*Math.max(0,a+b-1))*mesh.scale.y
    }
    for(const part of group.children)part.count=0
    const [walls,gables,flat]=group.children
    function add(batch,x,y,z,l,h,w,angle,paint){
      obj.position.set(x-width/2,y,z-height/2)
      obj.rotation.y=angle
      obj.scale.set(l/1000,h/1000,w/1000)
      obj.updateMatrix()
      batch.setMatrixAt(batch.count,obj.matrix)
      batch.setColorAt(batch.count++,color.set(paint))
    }
    for(const [east,south,l,d,angle,kind,floors,shape] of data){
      const x=east/1000-west,y=south/1000-north
      if(x<=0||y<=0||x>=width||y>=height)continue
      const shed=/garage|shed|boathouse|auxiliary/.test(kind)
      const commercial=/industrial|warehouse|commercial|retail|school|apartments/.test(kind)
      const pitch=shape?shape==='gabled'||shape==='hipped':!commercial&&d<21
      const wallH=floors?floors*3:shed?2.6:commercial?7:kind==='house'?4.6:3.4
      const seed=Math.abs(Math.round(east*17+south*23))
      const roof=['#4c5151','#693f35','#8d5141','#393f42','#666765','#494e4b'][seed%6]
      const paint=kind==='barn'?'#9c4936':['#ded8ca','#e3d5bd','#ae5945','#b7b2a1','#e9e6d9'][seed%5]
      const ground=sample(x,y)
      const base=Math.min(ground,sample(x-d*.0005,y),sample(x+d*.0005,y),sample(x,y-l*.0005),sample(x,y+l*.0005))-.001
      add(walls,x,base,y,l,wallH+(ground-base)*1000,d,angle,paint)
      add(pitch?gables:flat,x,ground+wallH/1000,y,l+.42,pitch?Math.min(3.8,d*.31):.45,d+.42,angle,roof)
    }
    for(const b of group.children){
      b.instanceMatrix.needsUpdate=true
      if(b.instanceColor)b.instanceColor.needsUpdate=true
      b.computeBoundingSphere()
    }
  }
  toggle.onchange=draw
  fetch('./buildings.json?v=2').then(r=>r.json()).then(json=>{
    data=json.buildings
    for(const part of ['walls','gable','flat']){
      const batch=new T.InstancedMesh(geometry(part),new T.MeshBasicMaterial({vertexColors:true}),data.length)
      batch.count=0
      group.add(batch)
    }
    draw()
  }).catch(error=>{console.warn(error);toggle.checked=false;toggle.disabled=true}).finally(done)
  return (mesh,enhanced)=>{
    group.visible=!!data&&toggle.checked&&enhanced
    toggle.disabled=!enhanced
    if(!group.visible)return
    const key=mesh.id+':'+mesh.scale.y
    if(key!==last){build(mesh);last=key}
    document.querySelector('#osm').hidden=false
  }
}
