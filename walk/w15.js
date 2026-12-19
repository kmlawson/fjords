// Kartverket SSR reference points in metres from the NW corner of the hike tile.
// Use the nearest point on the mapped trail even when a summit lies off it.
export function stops({route,length}){
  function near(x,z){
    const distance=p=>(p.x-x)**2+(p.z-z)**2
    return route.reduce((a,b)=>distance(a)<distance(b)?a:b).d
  }
  return [
    {d:0,title:'Øygardsstølen',
      en:'The road has already done much of the climbing. The trail starts about 640 metres above the fjord. Look west for the first of three steep rises.',
      nb:'Veien har allerede tatt unna mange høydemeter. Stien begynner rundt 640 meter over fjorden. Mot vest ser du den første av tre bratte bakker.'},
    {d:near(3999,420),title:'Nonsbakken',
      en:'Watch how the trail bends south across the slabs. Over the next 300 metres it gains nearly 100 metres in height.',
      nb:'Legg merke til hvordan stien svinger sørover over svabergene. På de neste 300 meterne stiger den nesten 100 høydemeter.'},
    {d:near(3890,701),title:'Nonsnuten',
      en:'Look down the far side of the ridge. The trail gives up about 75 metres of height here, a climb that comes late on the way home.',
      nb:'Se ned på den andre siden av ryggen. Her går stien omtrent 75 høydemeter ned. På hjemveien kommer denne motbakken helt på tampen.'},
    {d:near(3536,884),title:'Salomonsbakken',
      en:'Look back across the hollow to trace the descent from Nonsnuten. The slope underfoot now rises westward towards a much broader ridge.',
      nb:'Se tilbake over søkket og følg stien med blikket ned fra Nonsnuten. Nå stiger terrenget vestover mot en mye bredere rygg.'},
    {d:near(3089,831),title:'Kjerag nødbu',
      en:'The emergency shelter stands just north of the trail. Look ahead for a short dip where the path turns sharply north before the last long climb.',
      nb:'Nødbua ligger like nord for stien. Se etter det vesle søkket der stien dreier brått nordover før den siste lange motbakken.'},
    {d:near(2826,742),title:'Smellryggen',
      en:'This stretch also goes by the name Kjeragbakken. Follow the curve of the ridge from west to southwest as the steep slabs gradually level out.',
      nb:'Denne delen av turen kalles også Kjeragbakken. Følg ryggen med blikket fra vest mot sørvest og se hvordan de bratte svaene gradvis flater ut.'},
    {d:route.reduce((a,b)=>a.y>b.y?a:b).d,title:'Kjerag',
      en:'This is the highest point on the marked route. Look across the rolling rock ahead. The boulder lies lower down, hidden in a cleft.',
      nb:'Her er du på det høyeste punktet på den merkede ruta. Se utover de bølgende svabergene. Bolten ligger lenger nede, skjult i en kløft.'},
    {d:length,title:'Kjeragbolten',
      en:'Look at the two places where the rounded boulder meets the walls of the cleft. Those narrow points of contact hold the stone high above Lysefjorden.',
      nb:'Se hvor den runde steinen kiler seg fast mot fjellveggen på hver side av kløfta. De smale kontaktflatene holder steinen på plass høyt over Lysefjorden.'}
  ]
}
