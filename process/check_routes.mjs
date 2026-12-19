import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {track} from '../atlas/tracks.js'

const load=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)))
const lines=load('trails')
assert.equal(lines.length,load('trail-info').length)
for(const [site,metres] of [['preikestolen',4304],['kjerag',4713]]){
  const points=track(site,lines)
  let length=0
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1]
    length+=Math.hypot(points[i][0]-x,points[i][1]-y)
  }
  assert.equal(Math.round(length),metres)
  console.log(site,metres,'m')
}
const broken=lines.slice()
broken[166]=lines[166].map(x=>x+1)
assert.throws(()=>track('kjerag',broken),/Disconnected/)
