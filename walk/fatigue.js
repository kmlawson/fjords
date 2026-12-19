// A gameplay model. One unit of work is a sustained steep climb of roughly
// 160 simulated seconds. Short slope changes are filtered over several steps.
export const recoverySeconds=65/3
export const breathingRecovery=8
const runGrace=30

export function walking(s){
  return !(s.fall||s.superJump||s.web||s.jump||s.airborne||s.swimming||s.caught||s.edgeWarning)
}

export function fatigue(s){
  let load=s.fatigue||0,effort=0,breath=s.breath||0,run=0,stairs=0
  s.breath=breath
  s.fatigue=load
  s.paceFactor=1-.54*load**1.45
  s.resting=false
  return (seconds,distance,rise,enabled,onSteps=false)=>{
    if(!enabled){
      s.resting=false
      run=stairs=0
      s.breath=0
      return
    }
    const moving=distance>.00001
    const slope=moving?Math.min(1,Math.max(0,rise/distance)):0
    effort+=(slope-effort)*-Math.expm1(-seconds/7)
    if(moving){
      // Count only the part of this frame past the running grace period.
      // Preserve fatigue from earlier climbs while the runner is fresh.
      const work=s.boost?Math.max(0,seconds-Math.max(0,runGrace-run))*.5:seconds
      load=Math.min(1,load+work*((s.boost?1/110:1/5400)+Math.min(1,effort/.44)**2/165))
    }else{
      load=Math.max(0,load-seconds/recoverySeconds)
    }
    if(!moving&&load<1e-8){load=0;effort=0}
    run=moving&&s.boost?run+seconds:0
    stairs=moving&&onSteps&&rise>0?stairs+seconds:0
    // Once winded, slowing to a walk or reaching the landing isn't a rest.
    if(run>=12||stairs>=24){
      breath=Math.max(breath,Math.min(1,.32+Math.max(run-12,stairs-24)/35))
    }else if(!moving)breath=Math.max(0,breath-seconds/breathingRecovery)
    s.resting=!moving&&(load>0||breath>0)
    s.fatigue=load
    s.breath=breath
    s.paceFactor=1-.54*load**1.45
  }
}
