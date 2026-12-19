// The overview renderer and the walk's vegetation mask use the same OSM plans.
let request
export function buildingData(){
  return request??=fetch('./buildings.json?v=8').then(r=>r.json()).catch(error=>{
    request=null
    throw error
  })
}
