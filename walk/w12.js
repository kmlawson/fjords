import * as T from '../vendor/three.module.min.js'

// Keep regional coordinates in the geometry so the overview shader can
// reuse its shoreline, water, relief and vegetation samplers unchanged.
function backdrop({horizon,land,patch,ground,width,height,onQuality}){
  const [west,north]=patch.userData.corner
  const {position}=land.geometry.attributes
  const {width:W,height:H,widthSegments:cols,heightSegments:rows}=land.geometry.parameters
  const step=Math.round(1000*W/cols)
  const left=Math.round(1000*west/step),top=Math.round(1000*north/step)
  const right=left+width/step,bottom=top+height/step
  // Continuous axes retain every local sample and thin the distant grid.
  // Include the exact regional boundary so the outer relief shares its vertices.
  const stride250=250/step
  function axis(lo,hi,end){
    const out=[]
    for(let i=0;i<=end;i++){
      const distance=Math.max(lo-i,i-hi)*step
      if(distance<4500||i%(distance<9500?2:stride250)===0||i===end)out.push(i)
    }
    if(horizon){
      for(let i=stride250;i<=40000/step;i+=stride250){
        out.unshift(-i)
        out.push(end+i)
      }
    }
    return out
  }
  const xs=axis(left,right,cols),zs=axis(top,bottom,rows)
  const stride=xs.length,count=stride*zs.length
  const outer=[]
  const capacity=count+width+height
  const xyz=new Float32Array(capacity*3),uv=new Float32Array(capacity*2)
  const indices=new Uint32Array(count*6+3*(width+height))
  let n=0,k=0
  function vertex(x,y,z){
    xyz[3*n]=x-W/2
    xyz[3*n+1]=y
    xyz[3*n+2]=z-H/2
    uv[2*n]=x/W
    uv[2*n+1]=1-z/H
    return n++
  }
  for(const j of zs)for(const i of xs){
    if(i<0||j<0||i>cols||j>rows){
      const y=horizon[(172+Math.round(j/stride250))*501+160+Math.round(i/stride250)]
      vertex(i*step/1000,y/1000,j*step/1000)
      continue
    }
    const edge=((i===left||i===right)&&j>=top&&j<=bottom)||
      ((j===top||j===bottom)&&i>=left&&i<=right)
    const y=edge?ground((i-left)*step,(j-top)*step)/1000:position.getY(j*(cols+1)+i)
    vertex(i*step/1000,y,j*step/1000)
  }
  function triangle(a,b,c){
    indices[k++]=a
    indices[k++]=b
    indices[k++]=c
  }
  // Replace each long edge facing the hole with the 2 m patch profile.
  function stitch(a,b,c,i,j,dx,dz){
    for(let m=2;m<step;m+=2){
      const x=(i-left)*step+dx*m,z=(j-top)*step+dz*m
      const next=vertex(west+x/1000,ground(x,z)/1000,north+z/1000)
      triangle(a,next,c)
      a=next
    }
    triangle(a,b,c)
  }
  for(let row=0;row<zs.length-1;row++)for(let col=0;col<stride-1;col++){
    const i=xs[col],j=zs[row]
    const a=row*stride+col,b=a+stride,c=a+1,d=b+1
    if(i<0||j<0||i>=cols||j>=rows){
      outer.push(a,b,c,b,d,c)
      continue
    }
    const across=i>=left&&i<right,along=j>=top&&j<bottom
    if(across&&along)continue
    if(along&&i===right)stitch(a,b,c,i,j,0,1)
    else if(across&&j===bottom)stitch(c,a,b,i+1,j,-1,0)
    else triangle(a,b,c)
    if(along&&i===left-1)stitch(d,c,b,i+1,j+1,0,-1)
    else if(across&&j===top-1)stitch(b,d,c,i,j+1,1,0)
    else triangle(b,d,c)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(xyz.subarray(0,n*3),3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv.subarray(0,n*2),2))
  geometry.setAttribute('nearBore',new T.BufferAttribute(new Float32Array(n),1))
  geometry.addGroup(0,k,0)
  geometry.addGroup(k,outer.length,1)
  indices.set(outer,k)
  k+=outer.length
  geometry.setIndex(new T.BufferAttribute(indices.subarray(0,k),1))
  geometry.computeVertexNormals()
  const material=land.material.clone()
  material.vertexColors=false
  material.onBeforeCompile=land.material.onBeforeCompile
  const materials=[material,new T.MeshLambertMaterial({color:0x62716a})]
  const mesh=new T.Group()
  const whole=new T.Mesh(geometry,materials)
  mesh.add(whole)
  // Split only the index stream. Shared positions, UVs and the normals
  // computed across tile boundaries keep long ridgelines continuous.
  const tiled=new T.Group()
  mesh.add(tiled)
  onQuality(tier=>{
    whole.visible=tier!==3
    tiled.visible=tier===3
    if(!tiled.visible||tiled.children.length)return
    const bins=new Map(),point=new T.Vector3()
    const {position:vertices}=geometry.attributes
    const columns=Math.ceil(stride/100)
    for(const range of geometry.groups){
      for(let offset=range.start;offset<range.start+range.count;offset+=3){
        let v=indices[offset]
        if(v>=count)v=indices[offset+2]
        const id=range.materialIndex*count+Math.floor(v/(100*stride))*columns+Math.floor((v%stride)/100)
        let tile=bins.get(id)
        if(!tile){
          tile={material:materials[range.materialIndex],index:[],bounds:new T.Box3()}
          bins.set(id,tile)
        }
        for(let j=0;j<3;j++){
          const index=indices[offset+j]
          tile.index.push(index)
          tile.bounds.expandByPoint(point.fromBufferAttribute(vertices,index))
        }
      }
    }
    for(const {material,index,bounds} of bins.values()){
      const section=new T.BufferGeometry()
      for(const [key,attribute] of Object.entries(geometry.attributes))section.setAttribute(key,attribute)
      section.setIndex(new T.Uint32BufferAttribute(index,1))
      section.boundingBox=bounds
      section.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
      tiled.add(new T.Mesh(section,material))
    }
  })
  mesh.scale.setScalar(1000)
  mesh.position.set((W/2-west)*1000,0,(H/2-north)*1000)
  return {mesh,material}
}

export function mount(ctx){
  const {group,scene,camera,state}=ctx
  const {mesh:terrain,material}=backdrop(ctx)
  ctx.backdrop=material
  const previousFog=scene.fog,previousBackground=scene.background
  const haze=new T.Color(0xd2dae1)
  const data=new Uint8Array(128*128)
  let seed=122
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed>>>24
  }
  const noise=new T.DataTexture(data,128,128,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=T.LinearFilter
  noise.minFilter=T.LinearMipmapLinearFilter
  noise.generateMipmaps=true
  noise.needsUpdate=true
  const drift={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(55000,24,12),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{noiseMap:{value:noise},haze:{value:haze},drift},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap;
      uniform vec3 haze;
      uniform float drift;
      varying vec3 ray;
      float cloud(vec2 p){
        return texture2D(noiseMap,p).r*.47+
               texture2D(noiseMap,p*2.17).r*.29+
               texture2D(noiseMap,p*4.45).r*.15+
               texture2D(noiseMap,p*9.1).r*.09;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        float light=max(0.,dot(d,normalize(vec3(4.,7.,3.))));
        // Long high streaks above broken, darker banks, as in IMG_6877.
        vec3 blue=mix(haze,vec3(.095,.235,.41),1.-exp(-3.1*h));
        vec2 plane=d.xz/max(h,.055);
        vec2 p=plane*vec2(.008,.013)+vec2(drift,.37);
        float veil=cloud(plane*vec2(.006,.039)+vec2(.28,drift*.36));
        blue=mix(blue,vec3(.79,.825,.86),smoothstep(.31,.76,veil)*.55);
        float w=cloud(p+.003*vec2(veil,veil-.5));
        float bank=smoothstep(.34,.55,w);
        float thickness=smoothstep(.43,.77,w);
        vec3 base=mix(vec3(.87,.89,.92),vec3(.21,.249,.297),thickness);
        float glow=pow(light,9.)*(1.-.79*thickness);
        vec3 sky=mix(blue,base,bank)+vec3(1.,.94,.85)*(.42*glow+.47*pow(light,250.)*(1.-bank));
        sky=mix(haze,sky,smoothstep(.0,.205,h));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=1000
  scene.fog=new T.FogExp2(haze,ctx.site==="preikestolen" ? .19 : .34)
  scene.background=haze
  group.add(terrain,sky)
  return {
    update(){
      sky.position.copy(camera.position).sub(group.position).multiplyScalar(1000)
      drift.value=state.time*.000075
    },
    dispose(){
      scene.fog=previousFog
      scene.background=previousBackground
      noise.dispose()
    }
  }
}
