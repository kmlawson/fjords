import assert from 'node:assert/strict'
import {visits} from '../walk/summit-visits.js'

// Straight synthetic trails make the sign of the travel heading unambiguous.
// Sample non-overlapping 210 m windows over the whole route.
for(const [site,length] of [['preikestolen',4304],['kjerag',4713]]){
  const state={time:0,seconds:0,d:0}
  const at=d=>({x:0,z:d,y:0})
  let out,back
  const update=visits({site,state,length,at,ground:()=>0},(id,x,z,yaw,travel)=>{
    if(travel!==null&&z<=length-3){
      if(Math.cos(yaw)>0)out++
      else back++
    }
  })
  for(const share of [.7,.5,.3]){
    out=back=0
    for(let j=0;j<12;j++){
      state.seconds+=1200
      state.time+=181
      state.outboundShare=share
      for(state.d=105;state.d<length+105;state.d+=210)update(at(state.d))
    }
    console.log(site,share,out,back,out/(out+back))
    assert(Math.abs(out/(out+back)-share)<.025)
  }
}
