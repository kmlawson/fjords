import * as T from '../vendor/three.module.min.js'

function generator(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Periodic value noise keeps the mineral grain and lichen seamless across facets.
function granite() {
  const size = 512, rand = generator(8273)
  const pixels = new Uint8Array(size * size * 4)
  const noise = new Float32Array(size * size)
  for (let n = 4; n <= size; n *= 2) {
    const grid = Float32Array.from({length:n*n}, () => rand() - .5)
    const weight = (4/n) ** .49
    for (let y = 0; y < size; y++) {
      const v = y*n/size, row = Math.floor(v), f = v-row
      const a = row*n, b = ((row+1)%n)*n
      for (let x = 0; x < size; x++) {
        const u = x*n/size, i = Math.floor(u), j = (i+1)%n, t = u-i
        noise[y*size+x] += weight * ((1-f)*(grid[a+i]*(1-t)+grid[a+j]*t)
          + f*(grid[b+i]*(1-t)+grid[b+j]*t))
      }
    }
  }
  for (let i = 0; i < noise.length; i++) {
    // IMG_6877 shows pale crustose lichen in patches, weathered dark
    // edges and long transverse seams cutting through the smoother stone.
    const v = noise[i], grain = rand()-.5
    const x = i%size, y = Math.floor(i/size)
    const stain = noise[(size-1-x)*size+y]
    const vein = Math.abs(Math.sin((x+2*y)*Math.PI/size + .29*v + .12*stain))
    const fracture = Math.max(0,1-vein*53)
    const quartz = Math.max(0,1-Math.abs(vein-.039)*69)
    const crust = stain + grain*.16 + v*.2
    const lichen = T.MathUtils.clamp((crust-.31)*18,0,1)
    const rim = Math.max(0,1-Math.abs(crust-.31)*38)
    const fleck = grain<-.43 ? -58 : grain>.456 ? 55 : 0
    const tone = 157+grain*103+v*70+fleck+quartz*49-fracture*121+lichen*27-rim*54
    pixels[4*i] = T.MathUtils.clamp(tone+6,12,255)
    pixels[4*i+1] = T.MathUtils.clamp(tone+lichen*10,12,255)
    pixels[4*i+2] = T.MathUtils.clamp(tone-5-lichen*34,12,255)
    pixels[4*i+3] = 255
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 2
  map.needsUpdate = true
  return map
}

export function mount(ctx) {
  const {at, ground, length, group, state} = ctx
  const high = ctx.site === 'kjerag'
  const map = granite()
  const material = new T.MeshLambertMaterial({map, vertexColors:true})
  // Blend three projections in metres. The texture wraps the chamfers
  // continuously and mineral grains stay the same size on vertical faces.
  material.onBeforeCompile = shader => {
    const vars = 'varying vec3 granitePoint, graniteNormal;\n'
    shader.vertexShader = vars+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      granitePoint = position;
      graniteNormal = normal;`)
    shader.fragmentShader = vars+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 w = abs(graniteNormal);
      w *= w;
      w *= w;
      w /= max(dot(w,vec3(1.)),.0001);
      vec3 q = granitePoint*.51;
      vec3 stone = texture2D(map,q.xz).rgb*w.y + texture2D(map,q.xy).rgb*w.z
        + texture2D(map,q.zy).rgb*w.x;
      float fleck = texture2D(map,vec2(q.x+.49*q.y,q.z-.71*q.y)*5.71).r;
      diffuseColor.rgb *= stone*(.51+.79*fleck);`)
  }
  const palette = [0xb4b1ac, 0x99989a, 0xa5a39c, 0x888885, 0xb9ada0].map(c => new T.Color(c))
  const span = 64, batches = new Map()

  function build(k) {
    const rand = generator(Math.imul(k+1, 2654435761) ^ (high ? 64883 : 3175))
    const positions = [], colors = [], uv = [], indices = []
    function rock(x,z,r,angle,slab) {
      const y = ground(x,z), h = r * (slab ? .13 + .16*rand() : .39 + .63*rand())
      const dx = (ground(x+r,z)-ground(x-r,z))/(2*r)
      const dz = (ground(x,z+r)-ground(x,z-r))/(2*r)
      if (dx*dx + dz*dz > 1.55) return
      const c = palette[Math.floor(rand()*(slab ? 4 : palette.length))]
      const aspect = .48 + rand()*.46, skew = (rand()-.5)*.28
      const tilt = (rand()-.5)*(slab?.89:.38)
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const start = positions.length/3, n = r < .15 ? 5 : r < .48 ? 9 : 16
      function vertex(a,b,e,light,base = false) {
        const X = cos*a - sin*b, Z = sin*a + cos*b
        const slope = (dx*X + dz*Z)*.82
        if (base) e = Math.min(e,ground(x+X,z+Z)-y-slope-.1*r)
        positions.push(x+X,y+slope+e,z+Z)
        colors.push(c.r*light,c.g*light,c.b*light)
        uv.push(x+X,z+Z)
      }
      // A chipped block with a slightly pitched crown and a dark foot.
      // Rounded corners share normals, planar shoulders stay broad.
      const power = slab ? .59 : .62+rand()*.36
      const edge = t=>Math.sign(t)*Math.abs(t)**power
      const rings = r<.15 ? 2 : 4
      vertex(0,0,h,1.06)
      for (let i = 0; i < n; i++) {
        const theta = (i+.28*rand())*2*Math.PI/n
        const radius = r*(.78+.18*rand()+.11*Math.cos(3*theta+angle))
        const b = edge(Math.sin(theta))*radius*aspect
        const a = edge(Math.cos(theta))*radius*.91+skew*b
        const inset = slab ? .69+.13*Math.cos(2*theta+angle) : .55+.15*rand()
        const crown = h*(.88+.18*rand()+tilt*a/r)
        if(rings===4){
          vertex(a*inset,b*inset,crown*(slab?.97:.88),.97+.11*rand())
          vertex(a*.92,b*.92,crown*(slab?.78:.61)+h*(rand()-.5)*.18,.81+.16*rand())
        }
        vertex(a,b,h*(.08+.22*rand()),.38+.28*rand())
        vertex(a*.92,b*.92,-.18*r,.14,true)
        const p = start+1+rings*i, q = start+1+rings*((i+1)%n)
        indices.push(start,q,p)
        for(let j=0;j<rings-1;j++)indices.push(p+j,q+j,q+j+1,p+j,q+j+1,p+j+1)
      }
    }

    // Fractures run in two joint families across the exposed granite.
    // Taper the ends and sample the ground independently on both lips.
    function joint(x,z) {
      let angle = (high ? .83 : -.49) + (rand()<.34 ? 1.37 : 0) + .3*rand()
      const n = 9+Math.floor(rand()*49), width = .008+.026*rand()
      for(let i=0;i<=n;i++){
        if(rand()<.12)angle += (rand()-.5)*.62
        const a = angle+(rand()-.5)*.32, dx=Math.cos(a), dz=Math.sin(a)
        const w = width*Math.sin(Math.PI*i/n)*(.6+.7*rand())
        const base=positions.length/3
        for(const side of [-1,0,1]){
          const X=x-side*dz*w, Z=z+side*dx*w
          positions.push(X,ground(X,Z)+.009,Z)
          const tone=side===0?.095:side>0?.49:.31
          colors.push(tone,tone*.94,tone*.88)
          uv.push(X,Z)
        }
        if(i)for(const j of [base-3,base-2])indices.push(j,j+1,j+3,j+1,j+4,j+3)
        x+=dx*.122
        z+=dz*.122
      }
    }

    const end = Math.min(length,(k+1)*span)
    // Include neighbouring bends in the clearance check at switchbacks.
    const path = []
    for (let d = k*span-22; d < end+22; d += .6) path.push(at(d))
    for (let d = k*span+rand()*2; d < end; d += .8+rand()*(high ? 3.1 : 4.6)) {
      const p = at(d), a = at(d-1), b = at(d+1)
      const heading = Math.atan2(b.z-a.z,b.x-a.x)
      const side = (rand()<.5 ? -1 : 1)*(1.25+rand()**2*7)
      const cx = p.x - Math.sin(heading)*side, cz = p.z + Math.cos(heading)*side
      const bare = high ? (d>2130 || (d>160 && d<720)) : d>2660
      if(bare){
        if(rand()<.72)joint(p.x+(rand()-.5)*7,p.z+(rand()-.5)*7)
        if(rand()<.72)continue
      }
      const slab = rand() < (bare ? .83 : high ? .42 : .22)
      const radius = bare ? .13+.65*rand() : slab ? .63+rand()*1.47 : .12+rand()**2*1.08
      const strike = rand()*Math.PI, count = bare ? 3 : 4+Math.floor(rand()*12)
      for (let i = 0; i < count; i++) {
        const theta = rand()*2*Math.PI, distance = i ? (radius+2)*rand() : 0
        const x = cx + Math.cos(theta)*distance, z = cz + Math.sin(theta)*distance
        const r = i ? .035 + (.13+.28*radius)*rand()**3 : radius
        const clearance = (.88+r)**2
        if (path.some(t => (x-t.x)**2+(z-t.z)**2 < clearance)) continue
        rock(x,z,r,strike+(rand()-.5)*(i ? 2 : .4),slab && i<3)
      }
    }
    // On the Preikestolen ascent the steps wind through a field of
    // angular blocks (IMG_3258). Above it, IMG_6877 shows wide, lower
    // granite shoulders divided by narrow seams of earth.
    if(!high)for(const [from,to,slabs] of [[1900,2180,false],[2650,2780,true]]){
      for(let d=Math.max(k*span,from);d<Math.min(end,to);d+=.85+rand()*1.8){
        const p=at(d), a=at(d-1), b=at(d+1)
        const heading=Math.atan2(b.z-a.z,b.x-a.x)
        for(const sign of [-1,1]){
          if(rand()<.22)continue
          const r=slabs?.62+1.6*rand():.26+.92*rand()
          const side=sign*(.98+r+rand()**2*2)
          const x=p.x-Math.sin(heading)*side, z=p.z+Math.cos(heading)*side
          if(path.some(t=>(x-t.x)**2+(z-t.z)**2<(.89+r)**2))continue
          rock(x,z,r,heading+.55*(rand()-.5),slabs)
        }
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry,material)
    mesh.name = 'Trailside granite'
    group.add(mesh)
    return mesh
  }

  let current = -1
  function update() {
    const k = Math.floor(state.d/span)
    if (k === current) return
    current = k
    for (const [i,mesh] of batches) if (Math.abs(k-i)>2) {
      group.remove(mesh)
      mesh.geometry.dispose()
      batches.delete(i)
    }
    for (let i = Math.max(0,k-2); i <= k+2 && i*span < length; i++) {
      if (!batches.has(i)) batches.set(i,build(i))
    }
  }
  update()
  return {update,dispose(){ map.dispose() }}
}
