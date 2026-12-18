import * as T from './vendor/three.module.min.js'
import peaks from './ross-rocks.js'

// Positive relief in the DTM suggests a block, not an exact rock outline.
export function scree(parent,height){
  let seed=1057
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const bed=new T.Group()
  const dummy=new T.Object3D(),c=new T.Color()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 stonePos;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      stonePos=(instanceMatrix*vec4(position,1.)).xyz;`)
    s.fragmentShader='varying vec3 stonePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=stonePos;
      float seam=sin(dot(p,vec3(.9,4.8,1.3))+.6*sin(p.z*4.)+.25*sin(p.x*10.));
      float speck=fract(sin(dot(floor(p*14.),vec3(.135,.21,.49)))*1173.);
      diffuseColor.rgb*=.92+.15*speck-.19*smoothstep(.88,.995,seam);
      float moss=sin(p.x*1.4)+sin(p.z*2.6)+.6*sin(p.y*3.)+.7*speck;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.143,.046),smoothstep(1.4,2.6,moss)*.76);`)
  }
  // Broken fragments collect around the measured high spots.
  const blocks=[...peaks]
  for(const [x,z,r] of peaks){
    if(Math.hypot((x-18754)/203,(z-21411)/95)>1)continue
    for(let j=0;j<4;j++){
      const a=rand()*Math.PI*2,d=r*(1.1+rand()*1.75)
      blocks.push([x+d*Math.cos(a),z+d*Math.sin(a),Math.min(2.6,.38+r*rand()*.95)])
    }
  }
  for(let k=0;k<10;k++){
    const geo=new T.IcosahedronGeometry(1,k%2)
    const pos=geo.attributes.position,colors=[]
    const power=.39+rand()*.44
    const cut=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
    for(let i=0;i<pos.count;i++){
      const x=cut(pos.getX(i)),y=cut(pos.getY(i)),z=cut(pos.getZ(i))
      pos.setXYZ(i,x+y*.22,z*.14+y,z-x*.16)
      const light=.56+.39*y
      colors.push(light,light,light)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const mesh=new T.InstancedMesh(geo,material,Math.ceil(blocks.length/10))
    let n=0
    for(let i=k;i<blocks.length;i+=10){
      const [x,z,r]=blocks[i]
      dummy.position.set(x,height(x,z)+r*.12,z)
      dummy.rotation.set(rand()-.5,rand()*6.28,rand()-.5)
      dummy.scale.set(r*(.99+rand()*.64),r*(.84+rand()*.79),r*(.95+rand()*.59))
      dummy.updateMatrix()
      mesh.setMatrixAt(n,dummy.matrix)
      mesh.setColorAt(n++,c.setHex([0x77746b,0x565656,0x979386,0x706e62,0x77787c,0x54514a][Math.floor(rand()*6)]))
    }
    mesh.count=n
    bed.add(mesh)
  }
  parent.add(bed)
  return bed
}
