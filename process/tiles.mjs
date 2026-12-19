// Pass the URL of the tile directory (including its trailing slash) and a
// record from index.json. Units are metres. Rows run from north to south.
export async function loadTerrainTile(base, tile, signal) {
  const response = await fetch(new URL(tile.file, base), {signal})
  if (!response.ok) throw Error('Terrain HTTP ' + response.status)
  const packed = response.body.pipeThrough(new DecompressionStream('gzip'))
  const view = new DataView(await new Response(packed).arrayBuffer())
  const count = tile.width * tile.height
  if (view.byteLength !== count * 2) throw Error('Invalid terrain size')
  const metres = new Float32Array(count)
  let value = 0
  for (let i = 0; i < count; ++i) {
    if (i % tile.width === 0) value = 0
    value += view.getInt16(i * 2, true)
    metres[i] = value * .25
  }
  return {...tile, metres}
}
