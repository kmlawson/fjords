import * as T from '../vendor/three.module.min.js'

// The map bakes canopy into the terrain. Replace it near the walking camera
// with patchy ground cover and shadows beneath the actual tree instances.
export function mount({patch,group,at,state,onQuality,paintCamp}){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.flipY=false
  const origin=new T.Vector2()
  // Follow the long timber crossing at Krogabekkmyrå (see boards.js).
  const crossing=[1530,1554,1578,1602,1625].map(d=>{
    const {x,y,z}=at(d)
    return new T.Vector3(x,y*5,z)
  })
  const material=patch.material
  const original=material.onBeforeCompile
  material.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer)
    shader.uniforms.grove={value:texture}
    shader.uniforms.groveOrigin={value:origin}
    shader.uniforms.crossing={value:crossing}
    shader.fragmentShader='uniform vec3 crossing[5]; uniform sampler2D grove; uniform vec2 groveOrigin;\n'+shader.fragmentShader.replace(
      'result*=1.+nearRock',`
      vec2 groundXY=pos-offsetKm*1000.;
      vec2 local=(groundXY-groveOrigin)/128.;
      float rangeToWalker=length(local)*128.;
      float nearWalk=1.-smoothstep(34.,63.,rangeToWalker);
      vec2 groundMask=texture2D(grove,local+.5).rg;
      float shade=groundMask.r;
      bool west=offsetKm.x<20.;
      float hollow=min(length((groundXY-vec2(3700.,950.))/vec2(130.,160.)),
                       length((groundXY-vec2(2940.,931.))/vec2(115.,188.)));
      float growthZone=west ? 1.-smoothstep(1920.,2780.,groundXY.x) :
         1.-smoothstep(.45,1.1,hollow+.18*broad);
      float moss=smoothstep(.17,.65,growthZone*.66+.45*greenness+
        broad*.38+canopy*.32+.42*mottling+.13*grit-.14)*smoothstep(.63,.96,up);
      vec3 turf=mix(vec3(.055,.042,.022),vec3(.148,.164,.055),
        smoothstep(-.47,.36,mottling+.28*canopy+.34*grit));
      vec3 stoneBed=mix(vec3(.109,.108,.101),vec3(.32,.309,.28),
        smoothstep(-.5,.46,mottling+.45*broad+.3*layers));
      float fissure=1.-smoothstep(.002,.024,abs(field(plane/vec2(5.,1.8))+.065*mottling));
      stoneBed*=1.-.48*fissure;
      vec3 bedColour=mix(stoneBed,turf,moss);
      if(west && length(groundXY-crossing[2].xz)<95.){
        // Weight elevation to keep peat below the rocky banks, as in w7.
        vec3 samplePos=vec3(groundXY.x,p.y*5000.,groundXY.y);
        float distanceToBog=100.;
        for(int i=0;i<4;i++){
          vec3 v=crossing[i+1]-crossing[i],u=samplePos-crossing[i];
          distanceToBog=min(distanceToBog,length(u-v*clamp(dot(u,v)/max(.01,dot(v,v)),0.,1.)));
        }
        float edge=4.*sin(dot(groundXY,vec2(.19,.09)))+3.*sin(.31*groundXY.y);
        float bog=(1.-smoothstep(14.,34.,distanceToBog+edge))*smoothstep(.77,.97,up);
        float hummocks=field(groundXY/4.)+.55*mottling+.22*grit;
        vec3 sedge=mix(vec3(.092,.045,.023),vec3(.34,.164,.046),smoothstep(-.46,.41,hummocks));
        bedColour=mix(bedColour,sedge,bog*.89);
        nearWalk=max(nearWalk,bog);
      }else if(!west){
        // Carry low vegetation into the distant valley sides beyond the trees.
        float valley=1.-smoothstep(38.,181.,rangeToWalker+14.*broad);
        nearWalk=max(nearWalk,valley*(.38+.43*moss));
      }
      result=mix(result,bedColour*(.82+.28*n.y+.16*n.z),nearWalk*.92);
      result*=mix(.41,1.,shade+(1.-shade)*smoothstep(58.,64.,rangeToWalker));
      float gravel=max(0.,groundMask.r-groundMask.g)*nearWalk;
      result=mix(result,vec3(.27,.24,.195)*(.76+.48*grit+.18*mottling),smoothstep(.14,.83,gravel+.09*grit));
      result*=1.+nearRock`)
  }
  material.needsUpdate=true
  let last=-Infinity,version=-1
  let ultra=false
  const profiles=new Map()
  onQuality(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    texture.dispose()
    canvas.width=canvas.height=ultra?1024:512
    profiles.clear()
    version=-1
  })
  // Bake two slices of each crown once. Their separation on the ground
  // follows the light while each footprint turns with the tree.
  function profile(geometry){
    if(profiles.has(geometry))return profiles.get(geometry)
    const p=geometry.attributes.position
    const slices=[.32,.76].map(height=>{
      const stamp=document.createElement('canvas')
      stamp.width=stamp.height=96
      const brush=stamp.getContext('2d')
      for(let j=0;j<192;j++){
        const i=Math.floor((j+.5)*p.count/192),y=p.getY(i)
        if(y<.1||(y<.54)!==(height<.54))continue
        const x=48+p.getX(i)*96,z=48+p.getZ(i)*96
        const g=brush.createRadialGradient(x,z,0,x,z,11)
        g.addColorStop(0,'rgba(0,0,0,.32)')
        g.addColorStop(1,'rgba(0,0,0,0)')
        brush.fillStyle=g
        brush.fillRect(x-11,z-11,22,22)
      }
      return {stamp,height}
    })
    profiles.set(geometry,slices)
    return slices
  }
  function update(){
    const crowns=group.children.filter(mesh=>mesh.userData.crown)
    const revision=crowns.reduce((v,m)=>v+m.instanceMatrix.version,0)
    if(version===revision&&Math.abs((state.roam?-100-state.travel:state.d)-last)<5)return
    version=revision
    last=state.roam?-100-state.travel:state.d
    const p=state.roam||at(last)
    origin.set(Math.round(p.x),Math.round(p.z))
    c.fillStyle='white'
    const scale=canvas.width/128
    c.fillRect(0,0,canvas.width,canvas.height)
    function shadow(x,z,r,alpha){
      const g=c.createRadialGradient(x,z,0,x,z,r)
      g.addColorStop(0,'rgba(0,0,0,'+alpha+')')
      g.addColorStop(1,'rgba(0,0,0,0)')
      c.fillStyle=g
      c.fillRect(x-r,z-r,r*2,r*2)
    }
    for(const mesh of crowns){
      const a=mesh.instanceMatrix.array
      const slices=ultra&&mesh.count?profile(mesh.geometry):null
      for(let i=0;i<mesh.count*16;i+=16){
        const x=scale*(64+a[i+12]-origin.x),z=scale*(64+a[i+14]-origin.y),h=scale*a[i+5]
        if(slices){
          if(x<-h||z<-h||x>canvas.width+h||z>canvas.height+h)continue
          shadow(x,z,h*.21,.96)
          shadow(x+h*.2,z-h*.2,h*.44,.44)
          for(const {stamp,height} of slices){
            const offset=h*.4*height
            c.setTransform(scale*a[i],scale*a[i+2],scale*a[i+8],scale*a[i+10],x+offset,z-offset)
            c.drawImage(stamp,-.5,-.5,1,1)
          }
          c.resetTransform()
          continue
        }
        shadow(x,z,h*.24,.98)
        shadow(x+h*.22,z-h*.22,h*.45,.85)
      }
    }
    paintCamp?.(c,origin,scale)
    texture.needsUpdate=true
  }
  return {update,dispose(){
    material.onBeforeCompile=original
    material.needsUpdate=true
    texture.dispose()
  }}
}
