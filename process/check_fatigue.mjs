import assert from 'node:assert/strict'
import {fatigue,walking,recoverySeconds} from '../walk/fatigue.js'

function climb(rate,slope,seconds=90,steps=true){
  const s={},advance=fatigue(s)
  for(let i=0;i<seconds*60/rate;i++){
    const dt=rate/60,distance=.6*dt*s.paceFactor
    advance(dt,distance,distance*slope,true,steps)
  }
  return {s,advance}
}
const {s,advance}=climb(1,.46)
assert(s.breath>.9 && s.paceFactor<.85)
for(const speed of [2,5,10,25,50]){
  const faster=climb(speed,.46).s
  assert(Math.abs(faster.paceFactor-s.paceFactor)<.01)
  assert(Math.abs(faster.breath-s.breath)<.01)
}
for(const slope of [0,-.4]){
  const flat=climb(1,slope).s
  assert(flat.breath===0 && flat.paceFactor>.99)
}
const slowed=s.paceFactor
for(const mode of ['superJump','fall','web','jump','airborne','swimming']){
  assert(!walking({[mode]:true}))
  advance(100,100,90,false)
  assert.equal(s.paceFactor,slowed)
  assert.equal(s.breath,0)
}
advance(10,0,0,true)
assert(s.resting && s.paceFactor>slowed && s.paceFactor<1)
advance(recoverySeconds,0,0,true)
assert.equal(s.paceFactor,1)
assert.equal(s.breath,0)
assert.equal(s.resting,false)


assert.equal(climb(1,.46,80,false).s.breath,0)
assert.equal(climb(1,.46,23).s.breath,0)
const runner={boost:true},run=fatigue(runner)
run(11,18,0,true)
assert.equal(runner.breath,0)
run(1,2,0,true)
assert(runner.breath>0)
const winded=runner.breath
runner.boost=false
run(30,30,0,true)
assert.equal(runner.breath,winded)
run(25,0,0,true)
assert.equal(runner.breath,0)

const interrupted={},move=fatigue(interrupted)
for(let i=0;i<4;i++){
  move(22,11,5,true,true)
  move(.5,0,0,true,true)
  assert.equal(interrupted.breath,0)
}
for(const dt of [1,5,10,25,50]){
  const athlete={boost:true},step=fatigue(athlete)
  for(let t=0;t<140;t+=dt){
    const elapsed=Math.min(dt,140-t)
    step(elapsed,elapsed*2,0,true)
    if(t+elapsed<=30)assert.equal(athlete.paceFactor,1)
  }
  assert(Math.abs(athlete.fatigue-.5)<1e-8)
  step(8,0,0,true)
  assert.equal(athlete.breath,0)
  assert(athlete.paceFactor<1)
  step(3,0,0,true)
  assert.equal(athlete.paceFactor,1)
}
console.log('Fatigue, breathing triggers, playback speeds, special modes and recovery passed')
