import * as T from '../vendor/three.module.min.js'

// Keep regional coordinates in the geometry so the overview shader can
// reuse its shoreline, water, relief and vegetation samplers unchanged.
function backdrop({land,patch,ground,width,height}){
  const [west,north]=patch.userData.corner
  const {position}=land.geometry.attributes
  const {width:W,height:H,widthSegments:cols,heightSegments:rows}=land.geometry.parameters
  const step=Math.round(1000*W/cols)
  const left=Math.round(1000*west/step),top=Math.round(1000*north/step)
  const right=left+width/step,bottom=top+height/step
  const reach=Math.ceil(8500/step)
  const x0=Math.max(0,left-reach),x1=Math.min(cols,right+reach)
  const z0=Math.max(0,top-reach),z1=Math.min(rows,bottom+reach)
  const stride=x1-x0+1,count=stride*(z1-z0+1)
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
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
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
  for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
    const across=i>=left&&i<right,along=j>=top&&j<bottom
    if(across&&along)continue
    const a=(j-z0)*stride+i-x0,b=a+stride,c=a+1,d=b+1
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
  geometry.setIndex(new T.BufferAttribute(indices.subarray(0,k),1))
  geometry.computeVertexNormals()
  const material=land.material.clone()
  material.vertexColors=false
  material.onBeforeCompile=land.material.onBeforeCompile
  const mesh=new T.Mesh(geometry,material)
  mesh.scale.setScalar(1000)
  mesh.position.set((W/2-west)*1000,0,(H/2-north)*1000)
  return mesh
}

export function mount(ctx){
  const {group,scene,camera,state}=ctx
  const terrain=backdrop(ctx)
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
  scene.fog=new T.FogExp2(haze,.34)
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
