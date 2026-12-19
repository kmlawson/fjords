import * as T from './vendor/three.module.min.js'

// Coordinates in kilometres from the NW corner of the regional map.
export function origin(mesh){
  if(mesh.userData.corner)return mesh.userData.corner
  if(!mesh.userData.coords)return [0,0]
  return mesh.userData.coords[0]<59?[8.9,13.6]:[32,8.9]
}

// Multiscale surface variation in metres. The coastal colour ramp depicts
// distance from shore, not measured depths.
export const surfaceGLSL=`
uniform sampler2D fields,habitat,exposure,canopyMap,vegetation,slopes;
varying vec3 smoothNormal;
uniform bool wooded,navigating;
uniform sampler2D roadPaint;
uniform vec4 roadRegion;
uniform float clockWater;
uniform vec2 offsetKm;
uniform vec2 extent;
float field(vec2 p){return texture2D(grain,p/256.).r-.5;}
// March through the synthetic crown envelope in the camera direction.
// Only resolve parallax at close zoom, using explicit gradients so that
// neighbouring rays hitting different crown heights do not blur together.
vec4 crownSample(vec2 uv,vec2 shift,float strength){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec4 sampleC=textureGrad(canopyMap,uv,dx,dy);
  if(navigating||strength<.005)return sampleC;
  vec2 start=uv+shift*.43;
  vec4 prev=textureGrad(canopyMap,start,dx,dy);
  float gap=1.-prev.a;
  for(int i=1;i<=9;i++){
    float t=float(i)/9.;
    vec4 nextC=textureGrad(canopyMap,start-shift*t,dx,dy);
    float remaining=1.-t-nextC.a;
    if(remaining<=0.){
      float blend=clamp(gap/max(.0001,gap-remaining),0.,1.);
      return mix(prev,nextC,blend);
    }
    gap=remaining;
    prev=nextC;
  }
  return prev;
}
vec3 landscape(vec3 base,vec3 p,float water,vec2 uv,float faceUp){
  vec3 n=extent.y>10.?normalize(texture2D(slopes,uv).rgb*2.-1.):normalize(smoothNormal);
  float up=clamp(n.y,0.,1.);
  vec2 pos=(offsetKm+vec2(uv.x,1.-uv.y)*extent)*1000.;
  vec3 cover=texture2D(habitat,vec2(pos.x/45000.,1.-pos.y/38000.)).rgb;
  float green=texture2D(vegetation,vec2(pos.x/45000.,1.-pos.y/38000.)).r;
  vec2 regionalUV=vec2(pos.x/45000.,1.-pos.y/38000.);
  float greenness=mix(green,texture2D(vegetation,regionalUV,1.5).r,.45);
  float forest=cover.r*smoothstep(.28,.78,up)*smoothstep(.15,.51,greenness);
  float stone=max(cover.g,1.-smoothstep(.35,.87,up));
  float broad=field(pos/34.);
  vec2 face=vec2(pos.x+.53*pos.y,pos.y*.7-pos.x*.31+p.y*1030.);
  float layers=field(face/vec2(7.,1.1)+broad*2.);
  float cracks=field(face/vec2(2.6,.48)+layers*.6);
  float canopy=field(pos/4.1)+.5*field(pos/1.4);
  float value=dot(base,vec3(.2126,.7152,.0722));
  vec3 land=max(vec3(.005),mix(vec3(value),base,1.24));
  land*=vec3(1.045,1.055,1.025);
  land=mix(land,land*vec3(.82,.91,.87)+vec3(.002,.006,.004),forest);
  land*=clamp(1.+.20*broad+.23*field(face/1.3)+.20*field(face/.26)
    +stone*(.54*layers+.36*cracks)+forest*.22*canopy,.44,1.64);
  // Sample the exposed rock in vertical planes. Projecting a photo down
  // onto a near-vertical wall would stretch a single pixel across the face.
  float cliff=1.-smoothstep(.35,.86,up);
  // Cross-fade two fixed vertical projections as the rock face turns.
  // Interpolating the UVs themselves would smear the pattern on bends.
  float blend=smoothstep(.18,.82,abs(n.z)/(abs(n.x)+abs(n.z)+.00001));
  float height=p.y*1000.;
  vec2 eastWall=vec2(pos.y,height),northWall=vec2(pos.x,height);
  float fold=mix(field(eastWall/vec2(54.,31.)),field(northWall/vec2(54.,31.)),blend);
  float bedding=height+.13*pos.x-.06*pos.y+fold*10.+2.*layers;
  float strata=mix(field(vec2(pos.y/12.,bedding/2.4)),field(vec2(pos.x/12.,bedding/2.4)),blend);
  float fissure=mix(field(vec2((pos.y+height*.22)/2.3,height/16.)+fold),
                    field(vec2((pos.x+height*.22)/2.3,height/16.)+fold),blend);
  float shade=.82+.36*dot(n,normalize(vec3(.5,1.,.65)));
  vec3 granite=mix(vec3(.163,.169,.182),vec3(.415,.366,.303),clamp(.52+fold+strata*.4,0.,1.));
  granite*=shade*clamp(.92+.32*strata+.37*fissure+.22*cracks+.10*field(face/.35),.35,1.5);
  float localLight=texture2D(exposure,uv).r;
  granite*=clamp(1.+(localLight-.5)*1.65,.33,1.65);
  // Broken bedrock, heath and open pasture follow the local vegetation
  // signal. Fine mottling and seams are illustrative, never mesh displacement.
  float detail=field(pos/6.)*.11+field(pos/1.65)*.068+cracks*.042;
  float growth=green+detail;
  float bare=1.-smoothstep(.20,.48,growth);
  float heath=smoothstep(.28,.52,growth)*(1.-smoothstep(.59,.78,growth));
  float highland=smoothstep(.11,.55,p.y);
  vec3 earth=mix(vec3(.28,.141,.055),vec3(.21,.23,.078),
    smoothstep(.37,.64,growth+.16*broad));
  float luminosity=clamp(.45+2.25*value,.52,1.4);
  land=mix(land,earth*luminosity*(1.+.44*canopy),heath*(.13+.38*highland));
  vec3 slab=mix(vec3(.21,.226,.234),vec3(.42,.39,.34),
    smoothstep(-.36,.4,broad+.5*layers));
  float joint=1.-smoothstep(.01,.085,abs(field(face/vec2(17.,6.))+.19*layers));
  slab*=luminosity*(1.+.23*layers-.26*joint+.18*cracks);
  land=mix(land,slab,bare*.56);
  float ledge=smoothstep(.32,.73,growth)*smoothstep(.08,.54,up);
  // Long split columns and darker seams on the fjord face, seen in 6928 and 6931.
  float pulpit=cliff*(1.-smoothstep(180.,580.,distance(pos,vec2(9435.,14075.))));
  if(pulpit>0.){
    vec2 drift=vec2(height*.08+fold*4.+layers*.35,0.);
    float columns=mix(field((eastWall+drift)/vec2(12.,62.)),
                      field((northWall+drift)/vec2(12.,62.)),blend);
    float seam=1.-smoothstep(.004,.035,abs(columns+.035*fissure));
    vec3 stone=mix(granite,granite.bgr,.39);
    granite=mix(granite,stone*(1.+.57*columns-.37*seam+.14*cracks),pulpit);
    ledge+=pulpit*(1.-ledge)*smoothstep(.14,.38,up)*smoothstep(.12,.42,broad+strata);
  }
  granite=mix(granite,land*.79,ledge*.73);
  land=mix(land,granite,cliff*.98);
  if(wooded){
    vec2 canopyUV=(pos+vec2(broad,field(pos/69.))*7.)/340.;
    vec3 eye=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    float strength=(1.-smoothstep(.42,2.4,max(length(dFdx(pos)),length(dFdy(pos)))))*
      smoothstep(.22,.67,forest);
    vec2 shift=eye.xz*strength*(3.6/340.)/max(.52,dot(n,eye));
    mat2 turn=mat2(.8,-.6,.6,.8);
    vec2 turned=turn*canopyUV;
    vec4 surface=crownSample(canopyUV,shift,strength);
    vec4 stand=crownSample(turned*1.29+.47,turn*shift*1.29,strength);
    vec4 thicket=crownSample(turned.yx*.86+.31,(turn*shift).yx*.86,strength);
    surface=mix(surface,stand,smoothstep(-.16,.12,field(pos/63.)));
    surface=mix(surface,thicket,smoothstep(.04,.27,field(pos/113.)));
    // Use the surrounding stand for colour. Limit bright rock and road
    // pixels bleeding into the canopy, and light individual crowns separately.
    vec3 standColour=texture2D(map,uv,1.6).rgb;
    vec3 source=mix(standColour,base,.24);
    vec3 weights=vec3(.2126,.7152,.0722);
    float lum=dot(source,weights);
    vec3 hue=clamp(source/max(.025,lum),vec3(.56,.88,.39),vec3(1.13,1.27,1.));
    vec3 palette=mix(vec3(.79,1.12,.68),hue,.42)*(.028+.161*lum/(lum+.17));
    float crown=dot(surface.rgb,weights)/.14;
    float relief=mix(1.,.83+.33*surface.a,strength);
    float shade=clamp(1.+.19*n.x+.16*n.z,.72,1.25);
    vec3 bed=palette*shade*relief*clamp(.22+.78*crown,.29,1.72);
    land=mix(land,bed,smoothstep(.08,.68,forest));
  }
  vec2 debris=(pos-vec2(18754.,21411.))/vec2(207.,91.);
  if(dot(debris,debris)<1.8){
    float rubble=1.-smoothstep(.36,1.04,length(debris)+.29*field(pos/31.)+.16*canopy);
    land=mix(land,vec3(.082,.078,.062)*(.98+.55*canopy+.36*field(pos/.33)),rubble*.71);
  }
  vec2 wave=mat2(.88,.475,-.475,.88)*pos;
  float t=clockWater;
  float wind=field((wave+vec2(1.4,.42)*t)/vec2(260.,65.))+.55*field(wave/vec2(110.,22.));
  wave.y+=t*.44;
  float ripple=field(wave/vec2(18.,2.5)+wind)+.72*field(wave/vec2(5.,.72));
  float depthTone=clamp(cover.b+.13*wind+.09*broad,0.,1.);
  vec3 sea=mix(vec3(.042,.218,.229),vec3(.011,.056,.116),sqrt(depthTone));
  sea*=1.+.32*wind+.23*ripple;
  sea+=vec3(.17,.24,.26)*smoothstep(.38,.82,ripple+.13*wind);
  // Irregular bands of reflected sky and small wind-driven capillary ripples.
  float sky=field(pos/vec2(550.,220.)+vec2(0.,t*.002));
  float streak=field(wave/vec2(62.,6.)+wind);
  float glint=field(wave/vec2(3.2,.43)+vec2(t*.11,wind));
  sea+=vec3(.021,.043,.061)*(.56+sky+streak*.48);
  sea+=vec3(.45,.52,.5)*smoothstep(.42,.76,glint+.38*ripple+.18*wind);
  // Distance from the mapped bank in metres, with an irregular gentle wash.
  float bank=-210.*log(max(.01,1.-cover.b));
  float nearEdge=1.-smoothstep(1.,17.,bank);
  float phase=bank*1.12+t*1.35+2.6*wind+1.5*ripple;
  float crest=smoothstep(.54,1.,sin(phase));
  float resolve=1.-smoothstep(.9,3.1,fwidth(phase));
  float wash=nearEdge*(.12+crest*.42*resolve)*smoothstep(-.31,.36,wind+ripple);
  sea=mix(sea,vec3(.58,.81,.78),wash);
  vec4 crops=texture2D(fields,regionalUV);
  if(crops.r>.02 && extent.y>10. && water<.5){
    vec2 attr=crops.gb/max(.01,crops.r);
    float bearing=attr.y*3.141593;
    vec2 across=vec2(-sin(bearing),cos(bearing));
    float ripe=smoothstep(.18,.78,attr.x);
    float pixel=max(length(dFdx(pos)),length(dFdy(pos)));
    float swath=dot(pos,across)+.38*field(pos/51.);
    float furrow=cos(swath*.87)*.063+cos(swath*1.74)*.025;
    float row=sin(swath*8.)*(1.-smoothstep(.13,.56,pixel));
    float wheel=abs(fract(swath/14.)-.5)*14.;
    float track=1.-smoothstep(.07,.24+pixel*.55,abs(wheel-.86));
    float breeze=sin(dot(pos,vec2(.31,.16))-1.33*clockWater+2.4*field(pos/24.));
    float heads=field(pos/.46+vec2(breeze*.11,0.));
    vec3 grass=mix(land,vec3(.105,.253,.055)*luminosity,.4);
    vec3 grainGold=mix(land,vec3(.598,.369,.091)*luminosity,.68);
    vec3 crop=mix(grass,grainGold,ripe);
    crop*=1.+(furrow+.055*row-.14*track+.14*heads+ripe*(.065*breeze+.03*row*breeze))*(1.-smoothstep(1.,6.,pixel));
    land=mix(land,crop,smoothstep(.08,.87,crops.r));
  }
  vec3 result=mix(land,sea,water);
  if(extent.y<10. && water<.5){
    // Fine granite grain and joints in metre space, including vertical faces.
    vec2 plane=vec2(p.x+.38*p.z,p.z-.35*p.x+p.y)*1000.;
    float grit=field(plane/.075);
    float mottling=field(plane/1.84)+.55*field(plane/.43);
    float jointLine=abs(field(plane/vec2(9.,4.))+.047*mottling);
    float dark=1.-smoothstep(.001,.009,jointLine);
    float nearRock=1.-smoothstep(.06,.68,max(length(dFdx(plane)),length(dFdy(plane))));
    vec3 grey=mix(vec3(.33,.31,.29),vec3(.46,.44,.413),mottling+.5);
    result=mix(result,grey*(.73+.23*n.y+.13*n.z),nearRock*.49);
    result*=1.+nearRock*(.64*grit+.39*mottling-.36*dark);
  }
  if(roadRegion.w>0.){
    vec2 q=(pos-roadRegion.xy)/roadRegion.z;
    float fade=1.-smoothstep(.42,.49,max(abs(q.x-.5),abs(q.y-.5)));
    vec4 road=texture2D(roadPaint,q);
    float grit=field(pos/.16)*.44+field(pos/.46)*.19;
    float fleck=grit+field(pos/1.8)*.16+field(pos/12.)*.19;
    // Irregular aggregate and occasional narrow seams in weathered asphalt.
    float seam=abs(field(pos/vec2(3.7,6.3))+.12*field(pos/1.3));
    float nearView=1.-smoothstep(.25,.9,max(length(dFdx(pos)),length(dFdy(pos))));
    fleck-=.18*nearView*(1.-smoothstep(.001,.017,seam));
    vec3 paving=pow(road.rgb,vec3(2.2))*(1.+fleck)*clamp(.91+.17*n.x+.14*n.z,.65,1.12);
    float bank=1.-smoothstep(.18,.34,road.r);
    result=mix(result,paving,road.a*fade*roadRegion.w*(1.-bank*.48));
  }
  return result;
}
`

// Low-poly models with baked face lighting, drawn as three instanced batches.
function model(type){
  const vertices=[],colors=[]
  function add(g,c){
    if(g.index)g=g.toNonIndexed()
    const a=g.attributes.position
    const v=i=>new T.Vector3().fromBufferAttribute(a,i)
    for(let i=0;i<a.count;i+=3){
      const normal=T.Triangle.getNormal(v(i),v(i+1),v(i+2),new T.Vector3())
      const light=.77+.33*normal.y-.16*normal.x-.1*normal.z
      const color=new T.Color(c).multiplyScalar(light)
      for(let j=0;j<3;j++){
        vertices.push(...v(i+j).toArray())
        colors.push(...color.toArray())
      }
    }
  }
  if(type===2){
    add(new T.IcosahedronGeometry(.28).scale(.92,1.12,.9).translate(0,.26,0),0x405637)
    add(new T.IcosahedronGeometry(.22).scale(.89,1.12,1).translate(.045,.46,0),0x5c7049)
  }else{
    add(new T.CylinderGeometry(.014,.025,.75,4).translate(0,.25,0),type?0x755944:0xe2dccc)
    if(type){
      for(let j=0;j<3;j++)add(new T.ConeGeometry(.235-j*.045,.51,6).translate(0,.39+j*.16,0),[0x234c39,0x30583d,0x406849][j])
    }else{
      add(new T.IcosahedronGeometry(.29).scale(1,1.12,.9).translate(.04,.56,0),0x4a6039)
      add(new T.IcosahedronGeometry(.22).scale(.95,1.17,1).translate(-.06,.75,.03),0x718458)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}

export function scenery(scene,camera,image){
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,image.width,image.height).data
  const batches=[0,1,2].map(type=>{
    const mesh=new T.InstancedMesh(model(type),new T.MeshBasicMaterial({vertexColors:true}),8500)
    mesh.frustumCulled=false
    scene.add(mesh)
    return mesh
  })
  const obj=new T.Object3D(),point=new T.Vector3(),tint=new T.Color()
  let previous=''
  return (mesh,on,trees,cleared,buildings)=>{
    const close=!!mesh.userData.coords
    const span=(camera.right-camera.left)/camera.zoom
    const show=on&&trees&&(close||span<7)
    batches.forEach(b=>b.visible=show)
    if(!show)return
    const {width,height,widthSegments:n,heightSegments:m}=mesh.geometry.parameters
    const pos=mesh.geometry.attributes.position.array
    const scale=mesh.scale.y
    const [left,top]=origin(mesh)
    const cells=[]
    camera.updateMatrixWorld()
    const margin=1.3+scale*1.3
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      point.set(x+.5-width/2,.6*scale,y+.5-height/2).project(camera)
      if(close||(Math.abs(point.x)<1+1.5/span&&Math.abs(point.y)<1+margin*camera.zoom/(camera.top-camera.bottom)))cells.push(y*Math.ceil(width)+x)
    }
    const detail=span<1.8
    const key=[mesh.id,scale,trees,!!cleared,!!buildings,detail,mesh.material.vertexColors,mesh.geometry.attributes.color?.version,...cells].join('/')
    if(previous===key)return
    previous=key
    for(const b of batches)b.count=0
    for(const cell of cells){
      let seed=(cell+1)*165667
      const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      for(let i=0;i<(mesh.userData.corner?3100:close?23500:detail?6800:1500);i++){
        const x=cell%Math.ceil(width)+rand(),y=Math.floor(cell/Math.ceil(width))+rand()
        if(x>=width||y>=height)continue
        const index=(Math.floor((top+y)*50)*2250+Math.floor((left+x)*50))*4
        const u=x*n/width,v=y*m/height,a=Math.floor(u),b=Math.floor(v)
        const k=3*(b*(n+1)+a),row=3*(n+1)
        const h=pos[k+1],dx=pos[k+4]-h,dz=pos[k+row+1]-h
        const fx=u-a,fy=v-b
        const z=h+fx*dx+fy*dz+Math.max(0,fx+fy-1)*(pos[k+row+4]-h-dx-dz)
        const slope=Math.hypot(dx,dz)*n/width
        if(z<.002||pixels[index+2]>1||slope>1.2)continue
        const cover=pixels[index]/255
        if(cover<=rand())continue
        // Fill the interior with the canopy material. Concentrate silhouettes
        // in transition cells where the mapped forest opens into clearings.
        const inside=cover>.88
        if(inside&&!detail)continue
        if(inside&&close&&rand()>.32)continue
        const type=inside?2:rand()<.32?1:0
        const batch=batches[type]
        if(batch.count>=8500)continue
        const size=type===2?3.6+rand()*4.8:(3+rand()*6)*(close?1:1.08)
        obj.position.set(x-width/2,z*scale,y-height/2)
        obj.rotation.set(0,rand()*6.28,0)
        obj.scale.set(.68+rand()*.54,1,.74+rand()*.49).multiplyScalar(size*.001)
        obj.updateMatrix()
        const brightness=.68+.59*rand()
        const clearanceCell=Math.floor((left+x)*250)+12000*Math.floor((top+y)*250)
        if(cleared?.has(clearanceCell)||buildings?.has(clearanceCell))continue
        batch.setMatrixAt(batch.count,obj.matrix)
        if(mesh.material.vertexColors)tint.fromBufferAttribute(mesh.geometry.attributes.color,k/3)
        else tint.setRGB(1,1,1)
        batch.setColorAt(batch.count++,tint.multiplyScalar(brightness))
      }
    }
    for(const batch of batches){
      batch.instanceMatrix.needsUpdate=true
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true
    }
  }
}
