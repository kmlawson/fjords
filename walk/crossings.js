import * as T from '../vendor/three.module.min.js'

// Besøksstrategi for Kjeragstien 2025–2030, pp. 29–30. Approximate
// the bog paving and stream crossing at the two local profile minima.
export function mount({site,group,at,state,ground,ultraGeometry}){
  if(site!=='kjerag')return
  const stretches=[[1075,1098],[2010,2020]]
  const meshes=stretches.map(([start,end])=>{
    const bridge=start===2010
    let span=-1
    let seed=start
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    const xyz=[],rgb=[],indices=[]
    function vertex(x,y,z,c){
      xyz.push(x,y,z)
      rgb.push(c,c*.96,c*.87)
    }
    // Compute common cross sections so successive stones turn together.
    function section(d){
      const a=at(d-1.5),b=at(d+1.5),p=at(d)
      const len=Math.hypot(b.x-a.x,b.z-a.z)
      return s=>[p.x-(b.z-a.z)*s/len,p.z+(b.x-a.x)*s/len]
    }
    for(let d=start;d<end;){
      const next=d+(bridge ? .85:.48)+.33*rand()
      const a=section(d),b=section(next-.025)
      const p=at((d+next)/2)
      // Broad stone caps rise over the stream, then settle into each bank.
      const crown=bridge?Math.sin(Math.PI*((d+next)/2-start)/(end-start))**2:0
      const top=p.y+.095+rand()*.033+.19*crown
      const w=.54+rand()*.12
      const split=!bridge&&rand()>.57?[-w,rand()*.34-.17,w]:[-w,w]
      for(let k=1;k<split.length;k++){
        const left=split[k-1]+.014,right=split[k]-.014
        const corners=[a(left),a(right),b(right),b(left)]
        const base=xyz.length/3,c=.24+.18*rand()
        if(bridge&&d<=2015&&next>2015)span=base
        const center=(left+right)/2
        const [cx,cz]=section((d+next)/2)(center)
        vertex(cx,top+.008,cz,c*1.04)
        // Break each corner independently, with lighter worn facets above
        // the darker rock in contact with bog or stream.
        for(let j=0;j<4;j++){
          const [x,z]=corners[j]
          for(const offset of [3,1]){
            const [u,v]=corners[(j+offset)%4],t=.04+.18*rand()
            const X=x+(u-x)*t,Z=z+(v-z)*t
            const y=top-rand()*.024,inset=.04+.12*rand()
            vertex(X+(cx-X)*inset,y,Z+(cz-Z)*inset,c*(.89+.16*rand()))
            vertex(X,y-.037,Z,c*.72)
            vertex(X,Math.min(y-.24,ground(X,Z)-.03),Z,c*.31)
          }
        }
        for(let j=0;j<8;j++)for(let h=0;h<2;h++){
          const l=base+1+3*j+h,r=base+1+3*((j+1)%8)+h
          if(!h)indices.push(base,l,r)
          indices.push(l,l+1,r,r,l+1,r+1)
        }
      }
      d=next
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}))
    ultraGeometry(mesh,original=>dressStones(original,start,span,ground))
    group.add(mesh)
    return mesh
  })
  function update(){
    meshes.forEach((mesh,i)=>{mesh.visible=state.d>stretches[i][0]-95&&state.d<stretches[i][1]+95})
  }
  update()
  return {update}
}

// Keep each original slab's centre and eight rim stations (cap, lip, foot).
// Sample the long edges more often than the short broken corners.
function dressStones(original,seed,span,ground){
  const {position,color}=original.attributes
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const xyz=[],rgb=[],indices=[]
  const point=i=>new T.Vector3().fromBufferAttribute(position,i)
  function add(p,c,moss=0){
    xyz.push(p.x,p.y,p.z)
    rgb.push(c*(1-.15*moss),c*(.96+.1*moss),c*(.87-.35*moss))
  }
  // Scatter flush quartz and mica flakes within each finished cap triangle.
  // Barycentric offsets keep the grains inside even the narrow corner fans.
  function grains(i,j,k,c){
    const a=new T.Vector3().fromArray(xyz,i*3)
    const u=new T.Vector3().fromArray(xyz,j*3).sub(a)
    const v=new T.Vector3().fromArray(xyz,k*3).sub(a)
    const count=Math.floor(rand()+280*u.clone().cross(v).length())
    for(let n=0;n<count;n++){
      let x=rand(),y=rand()
      if(x+y>1){x=1-x;y=1-y}
      const size=Math.min(.09,.006/Math.max(u.length(),v.length()))
      const p=a.clone().addScaledVector(u,x*(1-size)).addScaledVector(v,y*(1-size))
      p.y+=.001
      const first=xyz.length/3,tone=c*(rand()<.35 ? .48:1.46)
      add(p,tone)
      add(p.clone().addScaledVector(u,size),tone)
      add(p.clone().addScaledVector(v,size*(.4+.6*rand())),tone)
      indices.push(first,first+1,first+2)
    }
  }
  for(let base=0;base<position.count;base+=25){
    const center=point(base),c=color.getX(base)/1.04
    const first=xyz.length/3
    add(center,c*1.04)
    const bed=.07+.06*rand()
    // Give the central lintel a level soffit. Its two ends bear on
    // inset stones, leaving the middle open across the trail.
    const underside=center.y-.188
    for(let j=0;j<8;j++){
      const a=base+1+3*j,b=base+1+3*((j+1)%8)
      const steps=Math.max(2,Math.ceil(point(a+1).distanceTo(point(b+1))/.14))
      for(let s=0;s<steps;s++){
        const t=s/steps
        const sample=h=>point(a+h).lerp(point(b+h),t)
        const cap=sample(0),lip=sample(1),foot=sample(2)
        if(base===span)foot.y=underside
        // Shallow flake scars interrupt the rounded, foot-worn edge.
        const chip=s&&rand()<.18 ? .025+.05*rand():0
        cap.lerp(center,chip)
        cap.y-=chip*.18
        const face=cap.clone().lerp(center,.38)
        face.y+=(rand()-.5)*.009
        add(face,c*(.96+.09*rand()))
        add(cap,c*(.90+.11*rand()))
        const bevel=cap.clone().lerp(lip,.56)
        bevel.y+=.009-chip*.15
        add(bevel,c*(.78+.15*rand()))
        const moss=Math.max(0,Math.sin(13*lip.x+7*lip.z)*.6+Math.sin(19*lip.z-5*lip.x)*.4)
        add(lip,c*(.66+.12*rand()),moss*.65)
        // Recess a bedding plane just below the rim, above the buried toe.
        const seam=lip.clone().lerp(center,.025+.04*rand())
        seam.y=lip.y-bed+.012*rand()
        // Keep bedding fractures above the underside of thin slabs.
        seam.y=Math.max(seam.y,foot.y+.039)
        add(seam,c*.49,moss)
        const ledge=lip.clone()
        ledge.y=seam.y-.016
        add(ledge,c*.44,moss)
        // A ragged damp margin follows the local ground under each slab.
        // The suspended lintel remains dry, with a shadow under its ledge.
        const stain=ledge.clone()
        const rise=.063+.022*Math.sin(9*lip.x+4*lip.z)+.012*Math.sin(23*lip.z)
        stain.y=Math.min(ledge.y-.006,foot.y+(base===span ? .009:rise+.03))
        add(stain,c*.39,moss*.7)
        const wet=stain.clone()
        wet.y=Math.max(foot.y+.004,stain.y-.013)
        add(wet,c*.25,moss*.35)
        add(foot,c*.17)
      }
    }
    const end=xyz.length/3
    if(base===span)add(center.clone().setY(underside),c*.25)
    for(let l=first+1;l<end;l+=9){
      const r=l+9===end?first+1:l+9
      if(base===span)indices.push(end,r+8,l+8)
      indices.push(first,l,r)
      grains(first,l,r,c)
      grains(l,l+1,r,c)
      grains(r,l+1,r+1,c)
      for(let h=0;h<8;h++){
        const u=l+h,v=r+h
        indices.push(u,u+1,v,v,u+1,v+1)
      }
    }
    if(base===span){
      // The long edges run between the lip stations 1–2 and 5–6.
      for(const j of [1,5]){
        const a=point(base+2+3*j),b=point(base+2+3*(j+1))
        const start=xyz.length/3
        for(const [t,inset] of [[.06,.05],[.94,.05],[.97,.31],[.03,.31]]){
          const p=a.clone().lerp(b,t).lerp(center,inset)
          p.y=underside
          add(p,c*.46)
          const toe=p.clone().lerp(center,-.055)
          toe.y=Math.min(underside-.08,ground(toe.x,toe.z)-.04)
          add(toe,c*.22,.6)
        }
        for(let i=0;i<4;i++){
          const u=start+2*i,v=start+2*((i+1)%4)
          indices.push(u,u+1,v,v,u+1,v+1)
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
