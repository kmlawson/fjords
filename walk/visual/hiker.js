// w10 emits ten central pieces and ten per side. Work in the unit
// sphere's local frame so panel seams follow each individual joint.
export function mount(ctx){
  const {group}=ctx
  const bodies=group.children.find(o=>o.isInstancedMesh&&o.material.isMeshLambertMaterial&&
    o.geometry.type==='SphereGeometry'&&o.geometry.parameters.widthSegments===9&&
    o.geometry.parameters.heightSegments===7)
  if(!bodies)return
  const m=bodies.material,compile=m.onBeforeCompile,key=m.customProgramCacheKey
  const base=key.call(m)
  let ultra=false
  ctx.onQuality(tier=>{
    if(ultra===(tier===3))return
    ultra=tier===3
    m.needsUpdate=true
  })
  m.customProgramCacheKey=()=>base+(ultra?'-walk-gear-ultra':'-walk-gear')
  m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    const header='varying vec4 gear;\n'
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      gear=vec4(position,float(gl_InstanceID%30));
      ${ultra?`
      // Thin chest prints and reflective strips share the pack slots.
      if((gear.w==7.||gear.w==8.)&&length(instanceMatrix[2].xyz)<.04)gear.w=9.;
      `:''}
    `)
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      {
        vec3 q=normalize(gear.xyz);
        int part=int(gear.w+.5);
        float x=abs(q.x);
        float aa=max(.007,fwidth(q.x)+fwidth(q.y));
        float detail=1.-smoothstep(.12,.34,aa);
        vec3 fabric=diffuseColor.rgb;
        if(part==7||part==8){
          // Reinforced base, lid binding and twin compression straps.
          float line=abs(q.y-(part==7?.55:.32));
          float binding=1.-smoothstep(.016,.016+aa,line);
          float web=1.-smoothstep(.06,.06+aa,abs(x-.65));
          float base=1.-smoothstep(-.61-aa,-.61+aa,q.y);
          fabric*=1.-.52*max(binding,base);
          if(part==7)fabric=mix(fabric,vec3(.013,.019,.026),web*.9);
          else{
            float tab=max(abs(q.x-.44),abs(q.y-.20)*.42);
            fabric=mix(fabric,vec3(.85,.35,.045),1.-smoothstep(.04,.04+aa,tab));
          }
        }else if(part==1||part==2){
          float zip=(1.-smoothstep(.028,.028+aa,x))*step(.1,q.z);
          fabric*=1.-.85*zip;
          if(part==1)fabric*=.57+.43*smoothstep(-.68-aa,-.68+aa,q.y);
        }else if(part==14||part==24){
          fabric*=.21+.79*smoothstep(-.63-aa,-.63+aa,q.y);
        }else if(part==3){
          float mouth=max(abs(q.y+.39-.56*x*x),x-.24);
          fabric*=1.-.48*(1.-smoothstep(.018,.018+aa,mouth))*step(.5,q.z);
        }else if(part==5){
          float seam=1.-smoothstep(.012,.012+aa,abs(x-.44*q.y));
          fabric*=1.-.37*seam;
        }
        ${ultra?`
        int sidePart=part>=20?part-10:part;
        bool shell=part==1||part==2||sidePart==13||sidePart==14;
        bool packBody=part==7||part==8;
        // Local coordinates keep folds and yarn locked to the moving limb.
        // Fade each frequency independently as its footprint approaches a pixel.
        float fine=1.-smoothstep(.008,.045,aa);
        if(shell||packBody||sidePart==16){
          vec2 uv=vec2(q.x+.47*q.z,q.y+.08*q.x*q.z);
          vec2 yarn=sin(uv*vec2(184.,145.));
          fabric*=1.+.085*fine*yarn.x*yarn.y;
          if(!packBody){
            float tension=smoothstep(.12,.76,abs(q.y));
            // A narrow trough beside a broad ridge where cloth bunches.
            float fold=sin(uv.y*(23.+4.*q.z)+5.*q.x+2.*sin(7.*q.z));
            float trough=.5-.5*fold;
            fabric*=1.+(.09*fold-.29*trough*trough)*tension*(1.-smoothstep(.05,.15,aa));
          }
        }
        // Slanted pocket welts and a darker shoulder yoke.
        if(part==1){
          float welt=abs(x-.52-.32*(q.y+.29));
          float pocket=(1.-smoothstep(.016,.016+aa,welt))*
            (1.-smoothstep(.21,.21+aa,abs(q.y+.29)))*step(.1,q.z);
          fabric*=1.-.62*pocket;
          // Raised zipper tape catches light beside the recessed teeth.
          float tape=(1.-smoothstep(.009,.009+aa,abs(x-.055)))*step(.1,q.z);
          fabric+=vec3(.13,.14,.15)*tape*(.7+.3*fine*sin(q.y*114.));
          float pull=max(abs(q.x-.033)-.024,abs(q.y-.39)-.088);
          fabric=mix(fabric,vec3(.76,.79,.78),step(.7,q.z)*(1.-smoothstep(0.,aa,pull)));
        }else if(part==2||part==13||part==23){
          float yoke=q.y-.18+.22*q.x*q.x;
          fabric*=1.-.32*smoothstep(-aa,aa,yoke);
          fabric+=vec3(.13)*(1.-smoothstep(.01,.01+aa,abs(yoke+.025)));
        }else if(part==7||part==8){
          // Ripstop grid fades before individual threads become subpixel.
          vec2 grid=abs(fract(q.xy*vec2(5.,7.)+.5)-.5);
          float thread=1.-smoothstep(.035,.035+aa*6.,min(grid.x,grid.y));
          fabric*=1.-.13*thread*(1.-smoothstep(.025,.12,aa));
          // Padded front pouch with a curved piped edge and shadow under the lid.
          float edge=part==7?q.y-.55:q.y-.32+.22*x*x;
          fabric*=.68+.32*smoothstep(.0,.16,abs(edge));
          fabric+=vec3(.14)*(1.-smoothstep(.008,.008+aa,abs(edge-.04)));
          if(part==7){
            float strap=abs(x-.65);
            float stitch=1.-smoothstep(.006,.006+aa,abs(strap-.046));
            fabric+=vec3(.11)*stitch*(.55+.45*fine*sin(120.*q.y));
            float buckle=max(strap-.093,abs(q.y-.14)-.065);
            float rim=1.-smoothstep(.011,.011+aa,abs(buckle));
            fabric=mix(fabric,vec3(.27,.31,.32),rim);
          }else{
            float panel=length(vec2(q.x,q.y+.12));
            fabric*=1.-.35*smoothstep(.66-aa,.66+aa,panel);
          }
        }else if(sidePart==18){
          float randLine=q.y+.27-.19*q.z;
          fabric=mix(vec3(.018,.021,.024),fabric,smoothstep(-aa,aa,randLine));
          float lace=abs(fract((q.z+.28*x)*6.+.5)-.5);
          fabric+=vec3(.22)*(1.-smoothstep(.055,.055+aa*5.,lace))*
            step(.56,q.y)*step(.0,q.z)*(1.-smoothstep(.04,.13,aa));
        }else if(sidePart==16){
          float panel=smoothstep(.66-aa,.66+aa,x);
          fabric*=1.-.22*panel;
          // Curved double-stitched edge on the reinforced thigh panel.
          float seam=q.z+.08-.16*q.y*q.y;
          float piping=1.-smoothstep(.012,.012+aa,abs(seam));
          float stitches=1.-smoothstep(.006,.006+aa,abs(abs(seam)-.044));
          fabric*=1.+panel*(.34*stitches*(.65+.35*fine*sin(116.*q.y))-.48*piping);
        }
        `:''}
        diffuseColor.rgb=mix(diffuseColor.rgb,fabric,detail);
      }
    `)
  }
  m.needsUpdate=true
  return {dispose(){
    m.onBeforeCompile=compile
    m.customProgramCacheKey=key
    m.needsUpdate=true
  }}
}
