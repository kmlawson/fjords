import {shadedBuilding} from './building-light.js'
import {turfHouse} from './turf-house.js?v=4'
import {basecamp} from './basecamp.js?v=3'
import lookout from './lookout.js'
import * as T from './vendor/three.module.min.js'

// One draw call. Work in the footprint's local metre frame until emitting vertices.
export function landmarks(data,catalogue,sample,width,height,west,north,hidden){
  const glazing=new Set(['344551','50616a','47606a','314950','273b43','25373a','354f54','55757c','446166'])
  const rooms=[],positions=[],colors=[],color=new T.Color()
  for(const [index,[id,[kind,wall,roof,h,rise,levels],ring]] of Object.entries(catalogue)){
    if(hidden?.has(+index))continue
    const [east,south,length,depth,angle]=data[index]
    if(east/1000<west||south/1000<north||east/1000>west+width||south/1000>north+height)continue
    const c=Math.cos(angle),s=Math.sin(angle)
    const X=(x,z)=>(east+c*x+s*z)/1000-west,Z=(x,z)=>(south-s*x+c*z)/1000-north
    const ground=ring.map(([x,z])=>1000*sample(X(x,z),Z(x,z)))
    const base=kind==='lookout'&&west>0?Math.max(...ground):ground.slice().sort((a,b)=>a-b)[Math.floor(ground.length*.65)]+(kind==='wharf'?1.3:0)
    const radius=Math.max(...ring.map(p=>Math.abs(p[1])))
    const top=z=>h+rise*(1-Math.abs(z)/radius)
    function face(tint,light,...points){
      const pane=points.length===4&&glazing.has(tint)
      const seed=pane?Math.abs(Math.sin(id+points[0][0]*13+points[0][1]*17+points[0][2]*7)*43758.5453)%1:0
      color.set('#'+tint).multiplyScalar(light)
      for(let j=2;j<points.length;j++)for(const [x,y,z] of [points[0],points[j-1],points[j]]){
        if(pane){
          const k=points.findIndex(p=>p[0]===x&&p[1]===y&&p[2]===z)
          rooms.push(k===1||k===2?1:0,k>=2?1:0,seed)
        }else rooms.push(0,0,0)
        positions.push(X(x,z)-width/2,(base+y)/1000,Z(x,z)-height/2)
        colors.push(color.r,color.g,color.b)
      }
    }
    function block(x,y,z,w,b,d,tint,scale=1){
      const a=w/2*scale,r=d/2*scale
      const lower=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u/2,y,z+v/2])
      const upper=[[x-a,y+b,z-r],[x+a,y+b,z-r],[x+a,y+b,z+r],[x-a,y+b,z+r]]
      lower.forEach((p,i)=>face(tint,[.55,.76,.91,.63][i],p,lower[(i+1)%4],upper[(i+1)%4],upper[i]))
      face(tint,1,...upper)
    }
    if([199822617,199822618,199822620].includes(id)){
      turfHouse(id,face,block)
      continue
    }
    if(kind==='church'){
      const concrete='c4bfb3',glass='43515a',slate='505961'
      // Stepped concrete shells with glazing recessed under the roof edges.
      for(let band=-3;band<=3;band++){
        const i=Math.abs(band),sign=Math.sign(band)
        const x=sign*(3.4+i*3.55-1.775),half=i?1.775:3.4
        const z=12.4-i*2.35,back=-12.1+i*.2
        const peak=15-i*2.52,eave=peak-1.12
        block(x,-2,(z+back)/2,half*2,eave+1.99,z-back,concrete)
        const left=x-half,right=x+half
        const a=[left,eave,back],b=[right,eave,back],c=[right,eave,z],d=[left,eave,z]
        const ridge=i?x-sign*half:x
        const r=[ridge,peak,z],s=[ridge,peak,back]
        face(concrete,.9,d,c,r)
        face(concrete,.66,a,b,s)
        if(band>=0)face(slate,.98,r,c,b,s)
        if(band<=0)face(slate,.69,d,r,s,a)
        if(i){
          const outside=x+sign*(half+.055)
          block(outside,eave-1.3,(z+back)/2,.11,1.15,z-back-.53,glass)
          block(outside,.2,z-.48,.16,eave-1.5,.69,glass)
          for(let u=back+.6;u<z;u+=2.65)block(outside+sign*.075,eave-1.32,u,.12,1.22,.09,'afa99e')
          block(outside,eave-.17,(z+back)/2,.26,.28,z-back+.2,concrete)
          if(i===3)for(let k=0;k<12;k++)block(outside,.54+k*.34,(z+back)/2,.17,.28,z-back-.43,'83694e')
        }
        for(let u=left+.17;u<right;u+=.35)block(u,.16,z+.017,.024,eave-.23,.04,'9b978f')
      }
      block(1.87,9.75,12.51,.15,2.27,.16,'47433e')
      block(1.87,11.25,12.51,1.27,.15,.16,'47433e')
      block(0,.3,13.22,5.1,3.15,1.67,wall)
      block(0,.38,14.12,2.4,2.5,.15,'403933')
      block(0,3.5,13.98,7,.38,3.56,concrete)
      for(let j=0;j<5;j++)block(0,-1.5,14.45+j*.4,6+j*.24,1.93-j*.15,.48,'77736e')
      for(const u of [-1,1])for(const v of [-1,1])
        block(-7+u*1.48,-3,18+v*1.48,.82,25,1.09,wall,.52)
      for(const y of [5,11,16])block(-7,y,18,3.3,.26,3.34,'4e4b43')
      for(let j=0;j<3;j++)block(-7,11.6+j*1.42,18,1.45-j*.18,.94,1.36-j*.16,'66553c',.46)
      continue
    }
    if(kind==='forsand'){
      const white='f9f8f1',slate='555856',pane='293842'
      block(-2,-1.6,1,21.7,8.6,11.5,wall)
      for(const side of [-1,1]){
        const z=1+side*6.04
        face(roof,side>0?.65:1,[-13.23,12,1],[9.12,12,1],[9.12,7,z],[-13.23,7,z])
        face(wall,.89,[side>0?8.85:-12.85,7,-4.75],[side>0?8.85:-12.85,12,1],[side>0?8.85:-12.85,7,6.75])
        block(-2,6.84,z,22.35,.19,.17,white)
        for(let y=.5;y<6.9;y+=.24)block(-2,y,1+side*5.76,21.7,.024,.036,'c8c6bb')
        for(const x of [-10,-5,0,5]){
          block(x,1.05,1+side*5.8,1.72,4.63,.14,white)
          block(x,1.22,1+side*5.9,1.43,4.28,.1,pane)
          for(let y=1.61;y<5.5;y+=.39)block(x,y,1+side*5.97,1.47,.05,.05,white)
          for(const offset of [-.38,0,.38])block(x+offset,1.21,1+side*5.97,.06,4.3,.05,white)
        }
      }
      block(10.78,-1,1.1,4.3,14.4,4.58,white)
      for(let y=.4;y<13.35;y+=.24)block(10.78,y,1.1,4.34,.025,4.62,'ccc9bd')
      for(const [y,w] of [[13.4,5.1],[16.42,3.94]]){
        block(10.78,y-.22,1.1,w,.22,w,white)
        block(10.78,y,1.1,w,1.12,w,slate,y<15?.62:.03)
      }
      block(10.78,14.1,1.1,3.19,2.16,3.19,white)
      for(const s of [-1,1]){
        block(10.78+s*1.61,14.74,1.1,.06,.95,.67,pane)
        block(10.78,14.74,1.1+s*1.61,.67,.95,.06,pane)
      }
      block(10.78,17.51,1.1,.08,2.12,.08,slate)
      block(10.78,18.88,1.1,1.64,.09,.08,slate)
      block(10.06,18.88,1.1,.34,.34,.06,slate)
      for(const y of [4.95,8]){
        block(13,y,1.1,.14,1.67,.96,pane)
        block(13.09,y,1.1,.07,1.67,.07,white)
        for(let i=1;i<4;i++)block(13.09,y+i*.41,1.1,.07,.07,.96,white)
      }
      block(13,.22,1.1,.17,3,2.28,'d6d5cb')
      block(13.24,3.22,1.1,.8,.16,2.6,slate)
      for(let j=0;j<4;j++)block(13.2+j*.42,-1.5,1.1,.46,1.82-j*.15,4.3,'8e8d84')
      continue
    }
    if(kind==='basecamp'){
      basecamp(face,block)
      // Picnic benches sit on the local terrain rather than the lodge floor.
      for(const [x,z] of [[10,-10],[14,-9],[18,-8],[22,-7],[10,-14],[14,-13],[18,-12],[22,-11]]){
        const y=1000*sample(X(x,z),Z(x,z))-base
        block(x,y+.72,z,2,.12,.8,'9b7957')
        for(const side of [-1,1]){
          block(x,y+.39,z+side*.73,2,.1,.31,'a7855c')
          block(x+side*.7,y-.24,z,.14,.97,1.2,'564837')
        }
      }
      continue
    }
    if(kind==='lookout'){
      for(const triangle of lookout)face(...triangle)
      continue
    }
    const wharf=kind==='wharf'
    const coastal=kind==='marina'||kind==='naust'
    const trim=coastal?['3069a1','733328','335446','f0ebdd'][id%4]:'fffaf0'
    // Clip roof triangles at the ridge so concave wings retain their courtyards.
    const outline=ring.map(([x,z])=>new T.Vector2(x,z))
    const winding=Math.sign(T.ShapeUtils.area(outline))
    function crossing([x,z],[u,v]){return [x+(u-x)*z/(z-v),0]}
    const triangles=T.ShapeUtils.triangulateShape(outline,[])
    for(const tri of triangles){
      for(const side of [-1,1]){
        const half=[]
        tri.forEach((i,k)=>{
          const a=ring[i],b=ring[tri[(k+1)%3]]
          if(a[1]*side>=0)half.push(a)
          if(a[1]*b[1]<0)half.push(crossing(a,b))
        })
        face(roof,rise?(.87+.21*side):.92,...half.map(([x,z])=>[x,top(z),z]))
      }
    }
    const industrial=/steel|works|plant|hall|barn/.test(kind)
    const wide=/fjelltun|classroom|council|lookout|retail/.test(kind)
    ring.forEach((a,i)=>{
      const j=(i+1)%ring.length,b=ring[j],dx=b[0]-a[0],dz=b[1]-a[1]
      const len=Math.hypot(dx,dz)
      if(!len)return
      const nx=winding*dz/len,nz=-winding*dx/len
      const shade=.75+.18*(nz*c-nx*s)+.12*(nx*c+nz*s)
      const point=(t,y,p=0)=>[a[0]+dx*t/len+nx*p,y,a[1]+dz*t/len+nz*p]
      function panel(t,w,y,b,tint,p=.05){
        face(tint,shade,point(t,y,p),point(t+w,y,p),point(t+w,y+b,p),point(t,y+b,p))
      }
      const floor=Math.min(-.8,ground[i]-base-1,ground[j]-base-1)
      if(wharf){
        for(let k=0;k<len;k+=2.5){
          const [x,,z]=point(k,0,-.18)
          block(x,floor-1,z,.34,1.3-floor,.34,'59483b')
        }
        panel(0,len,0,.29,'544332',0)
      }else panel(0,len,floor,.28-floor,'87847b',0)
      panel(0,len,.28,h-.28,wall,0)
      if(rise&&a[1]*b[1]<0){
        const [x]=crossing(a,b)
        face(wall,shade,[a[0],top(a[1]),a[1]],[x,h+rise,0],[b[0],top(b[1]),b[1]])
      }
      if(rise)face(wall,shade,point(0,h),point(len,h),point(len,top(b[1])),point(0,top(a[1])))
      panel(0,len,h-.22,.22,rise?'403d38':'b9b8ae')
      if(len<2.4)return
      if(coastal||wharf||kind==='village'||kind==='dirdal'||kind==='wing'){
        for(let y=.55;y<h-.25;y+=.29)panel(0,len,y,.027,'6e5a4c',.022)
        panel(0,.14,.28,h-.28,trim)
        panel(len-.14,.14,.28,h-.28,trim)
      }
      if(kind==='annex'){
        if(len>16)for(let t=1;t<9;t+=1.5)panel(t,.69,1.7,3.6,'42515a')
        return
      }
      if(kind==='dirdal'&&len>12){
        for(let i=0;i<5;i++){
          const t=(i+.5)*len/5
          panel(t-.79,1.58,1.4,3.75,'dfdfd9')
          panel(t-.55,1.1,1.6,3.35,'53636c',.09)
          panel(t-.05,.1,1.6,3.35,trim,.13)
          panel(t-.55,1.1,4,.09,trim,.13)
        }
        return
      }
      if(kind==='garage'){
        if(Math.abs(nx)>.8)panel(.25,len-.5,.3,2.1,'e8e3d9',.09)
        return
      }
      if((coastal||wharf||kind==='village')&&Math.abs(nx)>.85&&len>3.4&&a[1]*b[1]<0){
        const t=len/2
        panel(t-.58,1.16,h+.1,1.18,trim,.1)
        panel(t-.41,.82,h+.2,.95,'253440',.15)
        for(const sign of [-1,1]){
          const e=sign===1?len:0
          const start=point(e,top(sign===1?b[1]:a[1]),.12)
          const peak=point(len*a[1]/(a[1]-b[1]),h+rise,.12)
          face(trim,shade,start,peak,[peak[0],peak[1]-.18,peak[2]],[start[0],start[1]-.18,start[2]])
        }
        if(coastal||wharf){
          for(let row=0;row<levels;row++){
            const y=row*h/levels+.29
            panel(t-.86,1.72,y,2.32,trim,.12)
            panel(t-.7,1.4,y,2.16,wharf?wall:'302d29',.16)
            panel(t-.035,.07,y,2.16,trim,.2)
          }
          if(coastal&&nx*c>0){
            const [x,,z]=point(t,0,.68)
            block(x,2.68,z,1.65,.17,2.42,roof)
            for(const side of [-1,1])block(x+nx*.65,0,z+side*1.05,.11,2.7,.11,trim)
          }
          return
        }
      }
      if(kind==='arena'||kind==='fjelltun'){
        for(let x=.35;x<len-.1;x+=.65)panel(x,.085,.3,h-.56,'725332',.025)
        if(kind==='arena')panel(0,len,h-3.4,3.3,'505961')
      }
      const count=Math.max(1,Math.floor(len/(industrial?5:3.2)))
      const step=len/count
      for(let row=0;row<levels;row++)for(let k=0;k<count;k++){
        const centre=(k+.5)*step
        const door=!row&&k===Math.floor(count/2)&&len>5
        const w=door?(industrial?3.5:1.5):kind==='chapel' ? .46 : step*((wide||industrial) ? .82 : .45)
        const y=door ? .28 : row*h/levels+(industrial||kind==='arena'?h*.62:.94)
        const size=door?(industrial?Math.min(h-.6,4):2.15):Math.min(h-y-.38,wide?2:1.36)
        if(size<.3||w>step)continue
        panel(centre-w/2-.07,w+.14,y-.07,size+.14,wide?'343d40':'e5ded0',.08)
        panel(centre-w/2,w,y,size,door?'453932':(k+row)%3?'344551':'50616a',.12)
        if(!door&&w>1)panel(centre-.04,.08,y,size,wide?'222f36':'c5c5bd',.16)
        if(door&&kind==='lodge'){
          panel(centre-.16,.32,3,1.45,'bb201c',.18)
          panel(centre-.64,1.28,4.2,.32,'bb201c',.19)
        }
      }
    })
    // Fit rooftop features to uninterrupted interior spans.
    function fits(x,z,w,d){
      return [-1,1].every(u=>[-1,1].every(v=>triangles.some(t=>
        T.Triangle.containsPoint(new T.Vector3(x+u*w/2,z+v*d/2,0),...t.map(i=>new T.Vector3(...ring[i],0))))))
    }
    if(kind==='works'){
      // Separate low factory roof bays, clerestories and exhaust housings.
      for(const [x,z,l,d,y,tint] of [
        [18,2,85,16,1.2,'6e7073'],[18,20,85,17,.72,'55595b'],
        [21,-14,78,15,1.8,'77797d'],[33,-30,54,16,.6,'848383'],
        [-36,46,56,25,.96,'5e6064'],[48,-55,29,17,.74,'bbbcb9']
      ]){
        block(x,h-.1,z,l,y,d,tint)
        for(let j=-l/2+2;j<l/2;j+=3.4)block(x+j,h+y-.1,z,.11,.07,d,'999a99')
        for(let j=-l/2+7;j<l/2-4;j+=14)block(x+j,h+y-.1,z+2,6,.24,1.3,'b3bfbf')
      }
      for(const x of [-16,12,48])block(x,h+1,-14,3,2.4,3.8,'41474b')
    }else if(kind==='dairy'){
      // Oval northern hall and the shorter pitched wings facing the yard.
      const rim=a=>[23+16.4*Math.cos(a),h+rise+.42,11.4*Math.sin(a)]
      for(let i=0;i<36;i++){
        const a=rim(i*Math.PI/18),b=rim((i+1)*Math.PI/18)
        face('777570',.96,[23,h+rise+.54,0],a,b)
        face('615a51',.84,a,b,[b[0],h,b[2]],[a[0],h,a[2]])
      }
      for(const x of [-12,-5,2])block(x,h+rise-.12,0,3,.42,1.25,'949da1')
      for(const x of [-10,-2,5])block(x,h+1,2,.74,2.4,.78,'724d40')
    }else if(kind==='inn'){
      for(const x of [-5,0,5])for(const side of [-1,1]){
        block(x,top(4)-.1,side*4,2,.76,2.4,'90735f')
        block(x,top(4)+.66,side*4,2.34,.21,2.64,'454343')
      }
    }else if(id===199822617){
      // Raised sleeping wing behind the low lakeside dining room.
      block(7,2.98,0,7.12,2.8,16.9,wall)
      for(const sign of [-1,1]){
        face(roof,sign>0?.76:1,[7,7.75,-8.8],[7,7.75,8.8],[7+sign*4,5.72,8.8],[7+sign*4,5.72,-8.8])
        face(wall,.95,[3,5.72,sign*8.5],[11,5.72,sign*8.5],[7,7.75,sign*8.5])
        for(const z of [-6,-2,2,6]){
          block(7+sign*3.6,3.82,z,.15,1.35,1.65,trim)
          block(7+sign*3.7,3.94,z,.1,1.11,1.38,'33434a')
          block(7+sign*3.78,3.94,z,.09,1.11,.09,trim)
        }
      }
      block(7,7.1,-4,.6,1.5,.72,'554d41')
    }
    if(kind==='turf'){
      for(let j=0;j<160;j++){
        const x=length*((j*.618)%1-.5),z=depth*((j*.437)%1-.5)
        if(fits(x,z,.2,.2))block(x,top(z)-.08,z,.44,.12+(j%4)*.037,.34,['857545','6a6a38','928553'][j%3])
      }
      block(0,h+rise-.45,0,.68,1.35,.72,'524e42')
    }else if(kind==='dirdal'){
      block(8,-1,0,5,12,6.35,wall)
      block(8,7.3,0,5.17,.2,6.53,'dfddd7')
      for(const z of [-.84,.84])block(10.54,8,z,.14,2,1.03,'252929')
      block(10.56,3.45,0,.16,2.85,1.5,'30404a')
      block(10.68,3.45,0,.12,2.85,.1,trim)
      block(10.68,5.4,0,.12,.1,1.55,trim)
      block(10.72,.25,0,.22,2.45,1.55,'d6d7d0')
      block(11.12,2.82,0,1.3,.24,2.4,'797b71')
      for(const side of [-1,1]){
        face('848477',side>0?.96:.7,[8,14,-3.6],[8,14,3.6],[8+side*3,11,3.6],[8+side*3,11,-3.6])
        face(wall,.91,[5,11,side*3.6],[11,11,side*3.6],[8,14,side*3.6])
      }
      block(8,12,0,3.32,10,3.32,'364b43',.022)
      block(8,22,0,.085,2,.085,'222728')
      block(8,23,0,.1,.09,1.1,'222728')
    }else if(kind==='village'){
      block(0,0,radius+.74,3.4,.38,1.7,'88705a')
      block(0,2.8,radius+.74,3.64,.19,1.9,roof)
      for(const x of [-1.5,1.5])block(x,.36,radius+1.46,.15,2.45,.15,trim)
    }else if(kind==='shelter'){
      const z=radius+.9
      block(0,2.44,z,length,.24,2.2,roof)
      for(const x of [-1,1])block(x*(length/2-.23),-.65,z+.8,.21,3.1,.21,wall)
    }else if(id===563275216){
      // Roofed passage along the south ends of the north cabin row.
      block(11.7,2.55,-6,2.8,.35,83,'7b5142')
      for(let z=-46;z<=34;z+=4)for(const x of [10.5,12.9])
        block(x,-1,z,.17,3.55,.17,'b17a39')
    }else if(kind==='chapel'){
      block(-8,3,7.8,4,5,4,wall)
      block(-8,8,7.8,4.1,1,4.1,'ede4d2')
      block(-8,9,7.8,4.8,10,4.8,'457c70',.04)
      block(-8,19,7.8,.14,1.7,.14,'42382f')
      block(-8.5,20,7.8,1.1,.14,.14,'42382f')
    }else if(kind==='steel'){
      for(let x=-length*.35;x<length*.43;x+=18)if(fits(x,0,12,4)){
        block(x,h,0,12,rise+1.1,4,'89989b')
        block(x,h+rise+1.1,0,12.5,.28,4.5,'adb1ae')
      }
    }else if(!rise){
      for(let x=-length*.33;x<length*.4;x+=13)if(fits(x,-4,5,2)){
        block(x,h,-4,5,.54,2,'45494a')
        block(x,h+.54,-4,4.8,.23,1.9,'b1b6b4')
      }
    }else if(!coastal&&!wharf&&kind!=='shelter'&&length>8&&fits(0,0,1,1)){
      block(0,h+rise-.6,0,.85,1.65,.8,'644a3f')
      block(0,h+rise+1,0,1,.15,1,'383538')
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('room',new T.Float32BufferAttribute(rooms,3))
  return new T.Mesh(geo,shadedBuilding(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),'landmark'))
}
