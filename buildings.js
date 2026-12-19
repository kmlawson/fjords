import {shadedBuilding} from './building-light.js'
import {buildingData} from './building-data.js'
import {architecture,replaced} from './atlas/architecture.js?v=91'
import {landmarks} from './landmarks.js?v=91'
import * as T from './vendor/three.module.min.js'
import {origin} from './landscape.js?v=20'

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
  if(roof==='hip'){
    const a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],u=[-.22,1,0],v=[.22,1,0]
    const hip=new T.BufferGeometry()
    hip.setAttribute('position',new T.Float32BufferAttribute([a,u,v,a,v,b,b,v,c,c,v,u,c,u,d,d,u,a,a,b,c,a,c,d].flat(),3))
    hip.computeVertexNormals()
    return shade(hip)
  }
  return shade(geo)
}
function shade(geo){
  const normal=geo.attributes.normal
  const colors=[]
  for(let i=0;i<normal.count;i++){
    const light=.69+.27*normal.getY(i)+.19*normal.getZ(i)+.09*normal.getX(i)
    colors.push(light,light,light)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}

function material(part){
  const mat=new T.MeshBasicMaterial({vertexColors:true})
  if(part==='stack')return shadedBuilding(mat)
  mat.onBeforeCompile=shader=>{
    const vars='varying vec3 localPoint,dimensions; varying float seed;\n'
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localPoint=position;
      dimensions=1000.*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      seed=fract(dot(instanceMatrix[3].xz,vec2(311.31,127.73)));`)
    shader.fragmentShader=vars+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 metres=localPoint*dimensions;
      vec2 q=metres.xz;
      float pixel=max(length(dFdx(q)),length(dFdy(q)));
      float detail=1.-smoothstep(.35,1.6,pixel);
      float noise=fract(sin(dot(floor(q*3.),vec2(12.9898,78.233)))*43758.5453);
      ${part==='walls'?`
        float along=abs(localPoint.z)>.499?metres.x:metres.z;
        vec2 pane=abs(fract(vec2((along+seed)/3.25,(metres.y-dimensions.y)/3.1))-.5);
        if(pane.x<.22&&pane.y<.21&&localPoint.y<.99)
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.068,.079),detail*.88);
        diffuseColor.rgb*=.82+.18*localPoint.y;`:part==='flat'?`
        vec2 edge=dimensions.xz*.5-abs(q);
        float trim=1.-smoothstep(.16,.38+pixel,min(edge.x,edge.y));
        vec2 seams=abs(fract(q/vec2(2.,5.))-.5);
        diffuseColor.rgb*=1.+detail*(.11*(noise-.5)-.14*step(.46,max(seams.x,seams.y)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.43,.4),trim*.52);`:`
        float ridge=abs(q.y);
        float seam=1.-smoothstep(.015,.06+pixel*.21,abs(fract(q.x/.52)-.5)*.52);
        float tiles=sin(ridge*18.)*.046;
        diffuseColor.rgb*=1.+detail*(.15*(noise-.5)+tiles-.21*seam);
        diffuseColor.rgb*=.70+.32*smoothstep(-.03,.03,q.y);
        if(ridge<.13)diffuseColor.rgb*=1.45;
        if(seed>.52&&abs(q.x+dimensions.x*.21)<.63&&abs(q.y-dimensions.z*.22)<.78)
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.17,.22),.86*detail);`}
    `)
  }
  return shadedBuilding(mat,part)
}

export function buildings(scene,draw,paint){
  const toggle=document.querySelector('#buildings')
  const group=new T.Group()
  scene.add(group)
  const models=architecture(scene)
  let data,last,custom,skip
  const batches=[],catalogues=[],special=[]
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
    models.update(true,width,height,west,north,sample)
    for(const part of group.children)part.count=0
    function add(batch,x,y,z,l,h,w,angle,paint){
      obj.position.set(x-width/2,y,z-height/2)
      obj.rotation.y=angle
      obj.scale.set(l/1000,h/1000,w/1000)
      obj.updateMatrix()
      batch.setMatrixAt(batch.count,obj.matrix)
      batch.setColorAt(batch.count++,color.set(paint))
    }
    for(const part of special){
      scene.remove(part)
      part.geometry.dispose()
      part.material.dispose()
    }
    special.length=0
    if(height>1)for(const catalogue of catalogues){
      const part=landmarks(data,catalogue,sample,width,height,west,north,mesh.userData.walkPods)
      if(!part.geometry.attributes.position.count)continue
      special.push(part)
      scene.add(part)
    }
    for(const [index,entry] of data.entries()){
      if(mesh.userData.walkPods?.has(index)||skip.has(index)||height>1&&custom[index])continue
      const [east,south,l,d,angle,kind,floors,shape,cue]=entry
      // Walk supplies a detailed stone hut at the Kjerag shelter footprint.
      if(mesh.userData.walkShelter && east===35091.5 && south===8937.3)continue
      const x=east/1000-west,y=south/1000-north
      if(x<=0||y<=0||x>=width||y>=height)continue
      const [walls,gables,flat,hips,stacks]=batches[index]
      const shed=/garage|shed|boathouse|auxiliary/.test(kind)
      const commercial=/industrial|warehouse|commercial|retail|school|apartments/.test(kind)
      const pitch=shape?shape==='gabled'||shape==='hipped':!commercial&&d<21
      const wallH=floors?floors*3:shed?2.6:commercial?7:kind==='house'?4.6:3.4
      const seed=Math.abs(Math.round(east*17+south*23))
      const slate=['#363c48','#555965','#4a4a52','#34353b','#686260','#42444a','#595455','#76736e']
      const clay=['#924f42','#b06c55','#824e45','#a36850']
      const roof=cue===3||(!commercial&&seed%11===2)||kind==='barn'?clay[seed%4]:
        cue===2?['#928e88','#aaa79f','#858281','#989594'][seed%4]:slate[seed%8]
      const hip=shape==='hipped'||(!shape&&!shed&&pitch&&seed%4===0)
      const paint=kind==='barn'?'#9c4936':['#ded8ca','#e3d5bd','#ae5945','#b7b2a1','#e9e6d9'][seed%5]
      const ground=sample(x,y)
      const base=Math.min(ground,sample(x-d*.0005,y),sample(x+d*.0005,y),sample(x,y-l*.0005),sample(x,y+l*.0005))-.001
      add(walls,x,base,y,l,wallH+(ground-base)*1000,d,angle,paint)
      const eave=ground+wallH/1000
      const rise=pitch?Math.min(4.2,d*(.23+(seed%6)*.022)):.45
      add(pitch?(hip?hips:gables):flat,x,eave,y,l+.52,rise,d+.52,angle,roof)
      if(!shed&&l>7&&d>4){
        const dx=l*.00016,dz=d*.00009
        const sx=x+dx*Math.cos(angle)+dz*Math.sin(angle),sy=y-dx*Math.sin(angle)+dz*Math.cos(angle)
        if(pitch&&seed%5!==1)add(stacks,sx,eave,sy,.67,rise+.65,.74,angle,seed%3?'#4b4845':'#8b5143')
        if(!pitch&&seed%5!==0){
          for(const j of seed%3===0?[-1,1]:[seed%2?1:-1]){
            add(stacks,x+j*(sx-x),eave+.00043,y+j*(sy-y),Math.min(6,l*(.08+.03*(seed%5))),
              .42+(seed%3)*.14,Math.min(d*.13,2.1),angle,seed%2?'#a4a5a2':'#767e80')
          }
        }
      }
    }
    for(const b of group.children){
      b.visible=b.count>0
      if(!b.visible)continue
      b.instanceMatrix.needsUpdate=true
      if(b.instanceColor)b.instanceColor.needsUpdate=true
      b.computeBoundingSphere()
    }
  }
  toggle.onchange=draw
  buildingData().then(json=>{
    data=json.buildings
    skip=replaced(data)
    custom=json.landmarks||{}
    const cells=new Set()
    for(const index of Object.keys(custom)){
      const [x,z,,,angle]=data[index]
      const ring=custom[index][2]
      const l=2*Math.max(...ring.map(p=>Math.abs(p[0]))),d=2*Math.max(...ring.map(p=>Math.abs(p[1])))
      const c=Math.cos(angle),s=Math.sin(angle)
      const r=Math.ceil(Math.hypot(l,d)/8)+2
      for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
        const u=i*4+2-x%4,v=j*4+2-z%4
        if(Math.abs(u*c-v*s)>l/2+4||Math.abs(u*s+v*c)>d/2+4)continue
        cells.add(Math.floor(x/4)+i+12000*(Math.floor(z/4)+j))
      }
    }
    render.cells=cells
    paint.setBuildings(data)
    // Share geometry and materials, but let Three cull whole neighbourhoods.
    const parts=['walls','gable','flat','hip','stack'].map(part=>({
      geo:geometry(part),mat:material(part),capacity:part==='stack'?2:1
    }))
    function partition(indices,size){
      const tiles=new Map()
      for(const index of indices){
        const [x,y]=data[index]
        const key=Math.floor(x/size)+':'+Math.floor(y/size)
        if(!tiles.has(key))tiles.set(key,[])
        tiles.get(key).push(index)
      }
      for(const tile of tiles.values()){
        if(size>1000&&tile.length>800){
          partition(tile,1000)
          continue
        }
        const local=parts.map(({geo,mat,capacity})=>{
          const batch=new T.InstancedMesh(geo,mat,tile.length*capacity)
          batch.count=0
          group.add(batch)
          return batch
        })
        const catalogue={}
        for(const index of tile){
          batches[index]=local
          if(custom[index]&&!skip.has(index))catalogue[index]=custom[index]
        }
        if(Object.keys(catalogue).length)catalogues.push(catalogue)
      }
    }
    partition(data.keys(),3000)
    draw()
  }).catch(error=>{console.warn(error);toggle.checked=false;toggle.disabled=true})
  function render(mesh,enhanced,near){
    group.visible=!!data&&toggle.checked&&enhanced&&near
    for(const part of special)part.visible=group.visible
    toggle.disabled=!enhanced
    if(!group.visible){
      models.hide()
      last=null
      return
    }
    const key=mesh.id+":"+mesh.scale.y+":"+!!mesh.userData.walkShelter+":"+!!mesh.userData.walkPods
    if(key!==last){build(mesh);last=key}
    document.querySelector('#osm').hidden=false
  }
  return render
}
