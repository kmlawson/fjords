// Project broad breaks in the cloud deck along the same light vector as sky.js.
// Coordinates are in metres except for the patch and camera, both in kilometres.
export function mount({state}){
  const drift={value:0}
  function install(shader){
    shader.uniforms.walkCloudShift=drift
    const anchor='result*=1.+nearRock'
    shader.fragmentShader='uniform float walkCloudShift;\n'+shader.fragmentShader.replace(anchor,`
      {
        #ifdef WALK_ULTRA
          // Limit shadow travel near the horizon as direct sunlight fades.
          vec2 deckSlope=1000.*walkSun.xz/max(.12,walkSun.y);
          float sunlight=smoothstep(0.,.16,walkSun.y)*(1.-walkCloud);
        #else
          vec2 deckSlope=vec2(571.,429.);
        #endif
        vec2 deckUV=(pos-p.y*deckSlope+vec2(walkCloudShift,0.))/235.;
        float opening=field(deckUV)+.41*field(deckUV*2.45)+.16*broad;
        #ifdef WALK_ULTRA
          // Smaller breaks travel with the broad shadows.
          opening+=.11*field(deckUV*5.8)+.05*field(deckUV*11.7);
        #endif
        float direct=smoothstep(-.23,.27,opening);
        #ifdef WALK_ULTRA
          direct=mix(1.,direct,smoothstep(.04,.56,walkCloud));
          float facing=max(0.,dot(n,walkSun))*sunlight;
        #else
          float facing=max(0.,dot(n,normalize(vec3(4.,7.,3.))));
        #endif
        // Fade into the unmodified regional mesh at the patch boundary.
        vec2 edge=min(uv,1.-uv)*extent;
        float blend=smoothstep(0.,.14,min(edge.x,edge.y));
        vec3 light=mix(vec3(.72,.78,.87),vec3(1.29,1.24,1.15),direct*facing);
        vec3 lit=result*light;
        // Blue skylight scattered into the middle distance, before scene fog.
        #ifdef WALK_ULTRA
          vec3 ray=p-cameraPosition;
          float rangeKm=length(ray);
          float forwardSun=max(0.,dot(ray/max(rangeKm,.0001),walkSun));
          // Sample the cloud opening halfway along the view through the air.
          vec2 halfDeck=deckUV-(ray.xz*1000.-ray.y*deckSlope)/470.;
          float shaft=smoothstep(-.23,.27,field(halfDeck)+.41*field(halfDeck*2.45));
          float scatter=sunlight*shaft*(.18+.82*pow(forwardSun,5.));
          vec3 haze=mix(vec3(.25,.34,.46),vec3(.82,.76,.65),scatter);
          float air=(.18+.06*scatter)*smoothstep(.045,1.45,rangeKm);
          result=mix(result,mix(lit,haze,air),blend);
        #else
        float air=.26*smoothstep(.035,1.45,distance(p,cameraPosition));
        result=mix(result,mix(lit,vec3(.27,.35,.46),air),blend);
        #endif
      }
      ${anchor}`)
  }
  return {install,update(){drift.value=state.time*3.5},dispose(){}}
}
