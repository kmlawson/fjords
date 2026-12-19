import * as T from '../vendor/three.module.min.js'

function generator(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Periodic value noise keeps the mineral grain and lichen seamless across facets.
function granite() {
  const size = 256, rand = generator(8273)
  const pixels = new Uint8Array(size * size * 4)
  const noise = new Float32Array(size * size)
  for (let n = 4; n <= size; n *= 2) {
    const grid = Float32Array.from({length:n*n}, () => rand() - .5)
    const weight = (4/n) ** .36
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
    const v = noise[i], grain = rand()-.5
    const lichen = Math.min(1, Math.max(0, (v + grain*.17 - .35)*15))
    const tone = 171 + grain*101 + v*54 + 13*Math.sin(v*26)
    pixels[4*i] = Math.min(255, tone - 24*lichen)
    pixels[4*i+1] = Math.min(255, tone - 9*lichen)
    pixels[4*i+2] = Math.min(255, tone - 100*lichen)
    pixels[4*i+3] = 255
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function mount(ctx) {
  const {at, ground, length, group, state} = ctx
  const high = ctx.site === 'kjerag'
  const map = granite()
  const material = new T.MeshLambertMaterial({map, vertexColors:true, flatShading:true})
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
      const c = palette[Math.floor(rand()*palette.length)]
      const u = rand(), v = rand(), aspect = .48 + rand()*.46
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const start = positions.length/3, n = r < .15 ? 4 : 6 + Math.floor(rand()*3)
      function vertex(a,b,e,light,base = false) {
        const X = cos*a - sin*b, Z = sin*a + cos*b
        const slope = (dx*X + dz*Z)*.82
        if (base) e = Math.min(e,ground(x+X,z+Z)-y-slope-.1*r)
        positions.push(x+X,y+slope+e,z+Z)
        colors.push(c.r*light,c.g*light,c.b*light)
        uv.push(u + (a + .36*e)*.83, v + (b - .45*e)*.83)
      }
      vertex(0,0,h,1.08)
      for (let i = 0; i < n; i++) {
        const theta = (i + .36*rand())*2*Math.PI/n
        const radius = r*(.76+.24*rand())
        const a = Math.cos(theta)*radius, b = Math.sin(theta)*radius*aspect
        const inset = slab ? .74+.22*rand() : .36+.43*rand()
        vertex(a*inset,b*inset,h*(slab ? .76+.25*rand() : .42+.46*rand()),.82+.22*rand())
        vertex(a,b,-.22*r,.23,true)
        const p = start+1+2*i, q = start+1+2*((i+1)%n)
        indices.push(start,q,p, p,q,q+1, p,q+1,p+1)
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
      const slab = rand() < (high ? .42 : .22)
      const radius = slab ? .63+rand()*1.47 : .12+rand()**2*1.08
      const strike = rand()*Math.PI, count = 4+Math.floor(rand()*12)
      for (let i = 0; i < count; i++) {
        const theta = rand()*2*Math.PI, distance = i ? (radius+2)*rand() : 0
        const x = cx + Math.cos(theta)*distance, z = cz + Math.sin(theta)*distance
        const r = i ? .035 + (.13+.28*radius)*rand()**3 : radius
        const clearance = (.88+r)**2
        if (path.some(t => (x-t.x)**2+(z-t.z)**2 < clearance)) continue
        rock(x,z,r,strike+(rand()-.5)*(i ? 2 : .4),slab && i<3)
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
