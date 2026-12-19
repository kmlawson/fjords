// Share the map's mipmapped noise and rock coordinates. Work in metres so
// the exposed grain stays locked to the slab when the walker turns.
export function install(shader){
  // Broad mineral bands survive after the smaller bedding and cracks
  // fall below pixel size. Apply before vegetation and atmospheric haze.
  const ledges='granite=mix(granite,land*.79,ledge*.73);'
  shader.fragmentShader=shader.fragmentShader.replace(ledges,`
    #ifdef WALK_ULTRA
      float stRange=smoothstep(.08,.65,1000.*max(length(dFdx(p)),length(dFdy(p))));
      float stDip=height+.13*pos.x-.06*pos.y+fold*10.+broad*5.;
      float stBeds=mix(field(vec2(pos.y/83.,stDip/13.)),
                       field(vec2(pos.x/83.,stDip/13.)),blend);
      // Darker recesses break up where joints cross the bands.
      float stCut=smoothstep(.09,.34,-stBeds+.25*fissure);
      granite*=1.+stRange*(vec3(.36,.32,.27)*stBeds
                           -.15*stCut*(.7+strata));
    #endif
    ${ledges}`)
  // The map projects along (.38, 1.133, -1). On faces nearly parallel
  // to that axis, crossfade the samples to a second projection. Blending
  // coordinates instead would drag the grain as the slope changes.
  const grit='float grit=field(plane/.075);'
  const crossfade=shader.fragmentShader.includes(grit)
  if(crossfade){
    shader.fragmentShader=shader.fragmentShader.replace(grit,`
      vec2 stAlt=plane-vec2(0.,2.*p.y*1000.);
      float stWeak=1.-smoothstep(.16,.54,abs(dot(n,normalize(vec3(.38,1.133,-1.)))));
      float grit=mix(field(plane/.075),field(stAlt/.075),stWeak);
    `)
    for(const scale of ['1.84','.43','vec2(9.,4.)','vec2(5.,1.8)']){
      const sample=`field(plane/${scale})`
      shader.fragmentShader=shader.fragmentShader.replace(sample,
        `mix(${sample},field(stAlt/${scale}),stWeak)`)
    }
  }
  const anchor='result*=1.+nearRock'
  const exposed=shader.fragmentShader.includes('float moss=')?'(1.-moss)':'1.'
  shader.fragmentShader=shader.fragmentShader.replace(anchor,`
    {
      vec3 stPoint=p*1000.;
      float stPixel=max(length(dFdx(stPoint)),length(dFdy(stPoint)));
      float stFace=${exposed}*(1.-smoothstep(.025,.105,stPixel));
      // Cross-cutting quartz veins, edged by thin dark weathering.
      vec2 stAxis=mat2(.96,.28,-.28,.96)*plane;
      stAxis.y+=.085*mottling+.19*layers;
      float stBand=field(stAxis/vec2(1.37,.32))+.085*grit;
      // Let the vein pinch out along its length. Preserve coverage as
      // fine edges fall below a pixel, including on oblique surfaces.
      float stWidth=.007+.018*smoothstep(-.28,.34,mottling+.32*layers);
      float stFilter=max(.004,.5*fwidth(stBand));
      float stEdge=stWidth+stFilter;
      float stSeam=(stWidth/stEdge)*(1.-smoothstep(0.,stEdge,abs(stBand)));
      float stRind=(.012/(.012+stFilter))*
                   (1.-smoothstep(0.,.012+stFilter,abs(stBand-stWidth-.014)));
      // Patchy iron staining follows the weathered side of the quartz.
      float stOxide=smoothstep(-.14,.31,layers-.5*mottling);
      float stVein=stFace*${crossfade?'(1.-stWeak)':'1.'};
      result*=1.+stVein*(.24*stBand+vec3(.49,.48,.46)*stSeam
                         -mix(vec3(.19),vec3(.055,.24,.36),stOxide)*stRind);
      // Pale, clustered feldspar flecks on the exposed slab in photo 46.
      // Bridge the gap between individual crystals and broad mottling.
      float stSlab=stFace*smoothstep(.68,.95,n.y)*(1.-smoothstep(.013,.041,stPixel));
      float stCluster=field(stPoint.xz/vec2(.032,.025))+.26*grit+.13*mottling;
      result*=1.+stSlab*(vec3(.29,.22,.185)*smoothstep(.09,.36,stCluster)
                         -.18*smoothstep(.10,.35,-stCluster));
      // Project crystals onto all axes to avoid stretching on rock walls.
      vec3 stWeight=n*n;
      stWeight*=stWeight;
      stWeight/=max(.001,dot(stWeight,vec3(1.)));
      vec3 stUV=stPoint/.010;
      float stChip=dot(stWeight,vec3(field(stUV.yz),field(stUV.zx),field(stUV.xy)));
      float stFine=stFace*(1.-smoothstep(.005,.022,stPixel));
      float stQuartz=smoothstep(.19,.39,stChip+.12*stBand);
      float stMica=smoothstep(.16,.38,-stChip-.12*stBand);
      result*=1.+stFine*(.44*stChip+vec3(.36,.39,.43)*stQuartz-vec3(.29,.28,.245)*stMica);
    }
    ${anchor}`)
}
