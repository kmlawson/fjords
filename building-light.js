import * as T from './vendor/three.module.min.js'

// Baked map shading has no scene lights. Share the walk sky tint even with
// batches that load after sunset. White restores the ordinary map view.
export const exterior={value:new T.Color(1,1,1)}
export function shadedBuilding(mat,part='solid'){
  const compile=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'building-light-'+part
  mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    shader.uniforms.exterior=exterior
    const landmark=part==='landmark'
    if(landmark)shader.vertexShader='attribute vec3 room; varying vec3 paneInfo;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\npaneInfo=room;')
    shader.fragmentShader='uniform vec3 exterior;\n'+(landmark?'varying vec3 paneInfo;\n':'')+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight*=exterior;
        ${landmark||part==='walls'?`
          float dusk=1.-smoothstep(.04,.64,exterior.g);
          ${landmark?'vec3 windowData=paneInfo;':`
            vec2 grid=vec2((along+seed)/3.25,(metres.y-dimensions.y)/3.1);
            vec2 uvRoom=(fract(grid)-.5)/vec2(.44,.42)+.5;
            float roomSeed=fract(seed*31.+dot(floor(grid),vec2(.618,.413)));
            vec3 windowData=vec3(uvRoom,localPoint.y<.99?roomSeed:0.);
          `}
          vec2 edgeDist=abs(windowData.xy-.5);
          if(dusk>0. && windowData.z>.56 && max(edgeDist.x,edgeDist.y)<.49){
            float u=windowData.x;
            float opening=.025+.1*fract(windowData.z*71.)+.04*windowData.y;
            float gap=1.-smoothstep(opening,opening+.025,edgeDist.x);
            float folds=.5+.5*sin(78.*u+sin(23.*u)+windowData.y);
            float cloth=mix(.30+.22*folds,.94,gap);
            float spill=cloth*(1.-.7*edgeDist.y)*smoothstep(.01,.09,edgeDist.x);
            outgoingLight+=vec3(.62,.31,.104)*dusk*spill*windowData.z;
          }
        `:''}
        #include <opaque_fragment>
      `)
  }
  return mat
}
