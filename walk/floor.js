import * as T from '../vendor/three.module.min.js'

// The map bakes canopy into the terrain. Replace it near the walking camera
// with patchy ground cover and shadows beneath the actual tree instances.
export function mount({patch,group,at,state}){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.flipY=false
  const origin=new T.Vector2()
  const material=patch.material
  const original=material.onBeforeCompile
  material.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer)
    shader.uniforms.grove={value:texture}
    shader.uniforms.groveOrigin={value:origin}
    shader.fragmentShader='uniform sampler2D grove; uniform vec2 groveOrigin;\n'+shader.fragmentShader.replace(
      'result*=1.+nearRock',`
      vec2 groundXY=pos-offsetKm*1000.;
      vec2 local=(groundXY-groveOrigin)/128.;
      float nearWalk=1.-smoothstep(.27,.49,length(local));
      float shade=texture2D(grove,local+.5).r;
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
      result=mix(result,bedColour*(.82+.28*n.y+.16*n.z),nearWalk*.92);
      result*=mix(.41,1.,shade);
      result*=1.+nearRock`)
  }
  material.needsUpdate=true
  let last=-Infinity,version=-1
  function update(){
    const crowns=group.children.filter(mesh=>mesh.userData.crown)
    const revision=crowns.reduce((v,m)=>v+m.instanceMatrix.version,0)
    if(version===revision&&Math.abs(state.d-last)<5)return
    version=revision
    last=state.d
    const p=at(last)
    origin.set(Math.round(p.x),Math.round(p.z))
    c.fillStyle='white'
    c.fillRect(0,0,512,512)
    function shadow(x,z,r,alpha){
      const g=c.createRadialGradient(x,z,0,x,z,r)
      g.addColorStop(0,'rgba(0,0,0,'+alpha+')')
      g.addColorStop(1,'rgba(0,0,0,0)')
      c.fillStyle=g
      c.fillRect(x-r,z-r,r*2,r*2)
    }
    for(const mesh of crowns){
      const a=mesh.instanceMatrix.array
      for(let i=0;i<mesh.count*16;i+=16){
        const x=256+4*(a[i+12]-origin.x),z=256+4*(a[i+14]-origin.y),h=4*a[i+5]
        shadow(x,z,h*.24,.98)
        shadow(x+h*.22,z-h*.22,h*.45,.85)
      }
    }
    texture.needsUpdate=true
  }
  return {update,dispose(){
    material.onBeforeCompile=original
    material.needsUpdate=true
    texture.dispose()
  }}
}
