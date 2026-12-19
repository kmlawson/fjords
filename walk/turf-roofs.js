import * as T from '../vendor/three.module.min.js'
import {turfWings,turfSurface} from '../turf-house.js?v=4'

const calendar=new Intl.DateTimeFormat('en',{timeZone:'Europe/Oslo',month:'numeric'})
const colonySize=7,indicesPerColony=colonySize*6*3
const moss=[0x465429,0x56622c,0x737932,0x858438,0x968945,0xa89859]

// Match buildings.js and landmarks.js. The walk's finer terrain sample can
// differ by several decimetres from the mesh used to seat a timber frame.
function foundation(patch,x,z,angle,ring){
  const {width,height,widthSegments:w,heightSegments:h}=patch.geometry.parameters
  const pos=patch.geometry.attributes.position,c=Math.cos(angle),s=Math.sin(angle)
  const levels=ring.map(([a,b])=>{
    const u=Math.max(0,Math.min(w-.001,(x+c*a+s*b)*w/(1000*width)))
    const v=Math.max(0,Math.min(h-.001,(z-s*a+c*b)*h/(1000*height)))
    const i=Math.floor(u),j=Math.floor(v),k=i+j*(w+1)
    const p=pos.getY(k),q=pos.getY(k+1),r=pos.getY(k+w+1),t=pos.getY(k+w+2)
    return 1000*patch.scale.y*(p+(q-p)*(u-i)+(r-p)*(v-j)+(p-q-r+t)*Math.max(0,u-i+v-j-1))
  })
  return levels.sort((a,b)=>a-b)[Math.floor(levels.length*.65)]
}

function batch(){
  const points=[],colors=[],indices=[],color=new T.Color()
  function vertex(p,tint,light=1){
    points.push(...p)
    color.setHex(tint).multiplyScalar(light)
    colors.push(color.r,color.g,color.b)
    return points.length/3-1
  }
  function mesh(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  }
  return {vertex,indices,mesh}
}

function grow(id,wings){
  const sod=batch(),flowers=batch()
  let seed=id
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const wing of wings){
    const {P,H,A,D}=turfSurface(...wing)
    // Damp eaves stay greener than the exposed ridge. Vary the pattern
    // across wings while keeping the undergrowth and tufts in register.
    const [cx,,cz]=P(0,0,0),phaseX=id%31+cx,phaseZ=id%17+cz
    function growth(x,z){
      const u=x+phaseX,v=z+phaseZ
      return .95*Math.sin(1.4*u+Math.sin(2*v))+.8*Math.cos(2*v-u*.6)
        +.46*Math.sin(5*u+4*v+Math.cos(6*u-v))+.8*(.5-Math.abs(z)/D)
    }
    const shade=value=>moss[Math.max(0,Math.min(moss.length-1,Math.floor(value)))]
    // Continuous moss backing hides the overview mesh between clumps.
    const nx=Math.ceil(15*A),nz=Math.ceil(15*D)
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=A*(2*i/nx-1),z=D*(2*j/nz-1)
      const patch=growth(x,z)
      const k=sod.vertex(P(x,H(x,z)+.029,z),shade(2.6+patch),.78+.07*patch)
      if(i&&j)sod.indices.push(k,k-1,k-nz-2,k,k-nz-2,k-nz-1)
    }
    for(let i=0;i<4*A*D*23;i++){
      const x=(rand()*2-1)*A,z=(rand()*2-1)*D,y=H(x,z)
      const field=growth(x,z)
      const tint=shade(2.25+field+rand()*1.5)
      const radius=.085+rand()*.13,light=.8+rand()*.42
      const top=sod.vertex(P(x,y+.035+radius*.3,z),tint,light*1.22)
      // Irregular cushions with shaded edges. Extend over the retaining
      // timber in small tufts, with a few trailing blades along the eaves.
      const phase=rand()*6.28
      for(let j=0;j<6;j++){
        const a=phase+j*Math.PI/3,r=radius*(.69+rand()*.5)
        const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
        sod.vertex(P(u,H(u,v)-.026-rand()*.025,v),tint,light*(.34+rand()*.36))
        sod.indices.push(top,top+1+j,top+1+(j+1)%6)
      }
      const size=Math.max(.045,.07+rand()**2*.18+.025*field)
      for(let j=0;j<5;j++){
        const a=rand()*6.28,dx=Math.cos(a),dz=Math.sin(a)
        const u=x+dx*.05,v=z+dz*.05,h=H(u,v)+.012
        const trailing=Math.abs(v)>D-.08&&rand()<.5
        const length=size*(.64+.67*rand()),w=.005+rand()*.009
        const k=sod.vertex(P(u-dz*w,h,v+dx*w),tint,.43)
        sod.vertex(P(u+dz*w,h,v-dx*w),tint,.47)
        sod.vertex(P(u+dx*length*.46+.03,h+(trailing?-1:1)*length,
          v+(trailing?Math.sign(v)*.13:dz*length*.5)),rand()<.14+.045*field?0xd5b875:tint,light*1.52)
        sod.indices.push(k,k+1,k+2)
      }
    }
    // Small colonies, each with one petal colour.
    for(let i=0;i<4*A*D*.32;i++){
      const cx=(rand()*2-1)*(A-.22),cz=(rand()*2-1)*(D-.22)
      const tint=[0xffdf54,0xfffbe4,0xf29eba,0xc0a8ef][Math.floor(rand()*4)]
      for(let j=0;j<colonySize;j++){
        const x=cx+rand()*.44-.22,z=cz+rand()*.44-.22,y=H(x,z)
        const h=y+.16+rand()*.16,u=x+rand()*.1-.05,r=.025+rand()*.021
        const k=flowers.vertex(P(x-.005,y,z),0x465226)
        flowers.vertex(P(x+.005,y,z+.005),0x465226)
        flowers.vertex(P(u,h,z),0xffb22b)
        flowers.indices.push(k,k+1,k+2)
        for(let p=0;p<5;p++){
          const a=p*Math.PI*.4+j
          for(const d of [-.44,.44]){
            const v=r*Math.sin(a+d)
            flowers.vertex(P(u+r*Math.cos(a+d),h+r*.29+v*.66,z+v),tint)
          }
          flowers.indices.push(k+2,k+3+p*2,k+4+p*2)
        }
      }
    }
  }
  return [sod.mesh(),flowers.mesh()]
}

export function mount({patch,plans,group,camera,state,width,height,textures}){
  if(!plans)return
  const [west,north]=patch.userData.corner,roofs=[]
  const toggle=document.querySelector('#buildings'),eye=new T.Vector3()
  for(const [index,[id,,ring]] of Object.entries(plans.landmarks||{})){
    const wings=turfWings(id)
    if(!wings.length||patch.userData.walkPods?.has(+index))continue
    const [east,south,,,angle]=plans.buildings[index]
    const x=east-west*1000,z=south-north*1000
    if(x<0||x>width||z<0||z>height)continue
    roofs.push({id,wings,x,z,angle,y:foundation(patch,x,z,angle,ring)})
  }
  let hour,month
  return {update(){
    group.worldToLocal(eye.copy(camera.position))
    const next=Math.floor(state.seconds/3600)
    if(Number.isFinite(next)&&next!==hour){
      hour=next
      month=Number(calendar.format(state.seconds*1000))
    }
    for(const roof of roofs){
      const {x,y,z,angle}=roof
      const distance=Math.hypot(eye.x-x,eye.y-y-4,eye.z-z)
      const visible=toggle.checked&&distance<85
      if(!visible&&!roof.meshes)continue
      if(!roof.meshes){
        roof.meshes=grow(roof.id,roof.wings)
        // Keep the scanned moss in roof space so blades and cushions
        // share continuous fine grain, without loading another image.
        if(textures?.mossy_rock)roof.meshes[0].material.onBeforeCompile=shader=>{
          shader.uniforms.sodGrain={value:textures.mossy_rock}
          shader.vertexShader='varying vec2 sodUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            sodUV=position.xz*.82+position.y*vec2(.19,.31);`)
          shader.fragmentShader='uniform sampler2D sodGrain; varying vec2 sodUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec3 grain=texture2D(sodGrain,sodUV).rgb;
            diffuseColor.rgb*=clamp(.58+grain*2.7,.62,1.55);`)
        }
        for(const mesh of roof.meshes){
          mesh.position.set(x,y,z)
          mesh.rotation.y=angle
          group.add(mesh)
        }
      }
      const [sod,flowers]=roof.meshes
      sod.visible=visible
      sod.material.color.setHex(month>=5&&month<=8?0xffffff:month===9||month===4?0xffe3bd:0xedc6a8)
      const bloom=[0,0,0,0,0,.39,.88,1,.68,.18,0,0,0][month]||0
      flowers.visible=visible&&distance<50&&bloom>0
      flowers.geometry.setDrawRange(0,Math.floor(flowers.geometry.index.count*bloom/indicesPerColony)*indicesPerColony)
    }
  }}
}
