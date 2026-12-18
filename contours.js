// Evaluate elevations in local metres, before the display exaggeration transform.
export function contours(draw){
  const toggle=document.querySelector('#contours')
  const interval=document.querySelector('#interval')
  const spacing={value:0}
  function update(on){
    toggle.setAttribute('aria-pressed',String(on))
    spacing.value=on?Number(interval.value):0
    draw()
  }
  toggle.onclick=()=>update(!spacing.value)
  interval.onchange=()=>update(true)
  return (shader,regional)=>{
    shader.uniforms.contourStep=spacing
    shader.vertexShader='varying float elevationM;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nelevationM=position.y*1000.;')
    shader.fragmentShader='varying float elevationM; uniform float contourStep;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      if(contourStep>0.){
        float level=elevationM/contourStep;
        float band=floor(level+.5);
        float slope=fwidth(level);
        float thickness=mix(.52,1.,1.-step(.5,mod(band,5.)));
        float dist=abs(level-band)/max(.000001,slope);
        float line=1.-smoothstep(thickness-.48,thickness+.48,dist);
        // Fade unresolved lines instead of aliasing on steep or distant slopes.
        line*=(1.-smoothstep(.22,.53,slope))*step(1.,band)*step(.000001,slope);
        ${regional?'line*=1.-water;':''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.033,.016,.006),line*.82);
      }`)
  }
}
