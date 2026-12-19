// Work in horizontal metres on the vegetated part of the walking surface.
// Reuse the terrain noise so the detail filters with the rest of the floor.
export function install(shader){
  const anchor='result*=1.+nearRock'
  if(!shader.fragmentShader.includes('float moss='))return
  shader.fragmentShader=shader.fragmentShader.replace(anchor,`
    {
      float tuftPixel=max(length(dFdx(groundXY)),length(dFdy(groundXY)));
      float cover=moss*nearWalk*(1.-smoothstep(.012,.06,tuftPixel));
      // Keep the tread bare and soften centimetre detail before it shimmers.
      cover*=1.-smoothstep(.14,.83,gravel+.09*grit);
      float leafWeight=1.-smoothstep(.006,.019,tuftPixel);
      vec2 tips=groundXY/.013+vec2(grit,mottling)*.41;
      float leaf=field(tips);
      float relief=leaf-field(tips+vec2(.46,.35));
      float fresh=smoothstep(-.08,.34,leaf+.37*grit);
      result*=1.+cover*leafWeight*(.51*relief+mix(vec3(-.08,-.06,-.01),
                                         vec3(.24,.31,.07),fresh));

      #ifdef WALK_ULTRA
      // Rounded moss cushions with darker seams and fine, leaning sedge
      // fibres in the gaps. Fade the narrow fibres before the larger forms.
      {
        vec2 cushionUV=groundXY/.105+vec2(mottling,grit)*.32;
        float heightSample=field(cushionUV);
        float mound=smoothstep(-.23,.18,heightSample+.19*leaf*leafWeight);
        float lip=heightSample-field(cushionUV+vec2(.31,.24));
        vec2 strands=mat2(.8,.6,-.6,.8)*groundXY/vec2(.006,.043);
        strands.x+=2.3*heightSample+.6*mottling;
        float fibre=field(strands)*(1.-smoothstep(.003,.012,tuftPixel));
        vec3 tint=mix(vec3(-.13,-.19,-.15),vec3(.08,.12,.035),mound);
        result*=1.+cover*(tint+.43*lip+
          fibre*(1.-.68*mound)*vec3(.84,.68,.34));
      }
      #endif

      // A short straw-coloured needle in occasional cells beneath crowns.
      // Keep each segment inside its cell, including the antialiased rim.
      if(cover>.01 && shade<.99 && tuftPixel<.012){
        vec2 cell=mat2(.8,.6,-.6,.8)*groundXY/.093;
        vec3 seed=fract(floor(cell).xyx*vec3(.1031,.1030,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        vec3 rnd=fract((seed.xxy+seed.yzz)*seed.zyx);
        vec2 axis=rnd.xy-.5;
        axis*=inversesqrt(max(.0001,dot(axis,axis)));
        vec2 q=(fract(cell)-.5)*.093-(rnd.yz-.5)*.023;
        float halfLen=.012+.014*rnd.z;
        float along=clamp(dot(axis,q),-halfLen,halfLen);
        float radius=length(q-axis*along);
        float width=.0013-.0006*along/halfLen;
        float blur=max(.0014,tuftPixel*.65);
        float straw=(1.-smoothstep(0.,blur+width,radius))*min(1.,width/blur);
        float litter=smoothstep(.01,.46,1.-shade)*(1.-smoothstep(.005,.012,tuftPixel));
        vec3 needle=mix(vec3(.13,.054,.015),vec3(.36,.19,.062),rnd.x);
        result=mix(result,needle*(.55+.45*shade),cover*litter*straw);
      }
    }
    ${anchor}`)
}
