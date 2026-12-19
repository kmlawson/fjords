// Kartverket SSR reference points in metres from the NW corner of the hike tile.
// Use the nearest point on the mapped trail even when a summit lies off it.
export function stops({route,length}){
  function near(x,z){
    const distance=p=>(p.x-x)**2+(p.z-z)**2
    return route.reduce((a,b)=>distance(a)<distance(b)?a:b).d
  }
  // Crossing positions follow the two modelled approaches in crossings.js.
  // Valley sequence https://visitforsand.com/turar-i-forsand/
  // Paving, vegetation recovery and bridge, pp. 29–30
  // https://lysefjordportalen.no/wp-content/uploads/2025/12/Besoksstrategi-for-Kjeragstien-2025-2030_versjon-1.0.pdf#page=29
  const plan=page=>['Lysefjorden Utvikling · '+page,'https://lysefjordportalen.no/wp-content/uploads/2025/12/Besoksstrategi-for-Kjeragstien-2025-2030_versjon-1.0.pdf#page='+page]
  const guide=['Lysefjorden 365','https://lysefjorden365.com/kjerag-4/']
  return [
    {d:0,title:'Øygardsstølen',source:guide,
      en:'The road winds up from Lysebotn to the trailhead. From here, two valleys break the climb to Kjerag into three steep hills. A round trip crosses each valley twice.',
      nb:'Veien slynger seg opp fra Lysebotn til stistarten. Herfra deler to daler turen opp til Kjerag i tre bratte bakker. På turen fram og tilbake krysser du hver dal to ganger.'},
    {d:near(3999,420),title:'Nonsbakken',source:plan(28),
      en:'Thousands of boots have polished the rock beside the chains. Where walkers have stepped off the slabs for a better grip, the turf has worn away.',
      nb:'Tusenvis av fjellstøvler har polert berget langs kjettingene. Der folk har gått utenom svabergene for å få bedre feste, er vegetasjonen slitt ned.'},
    {d:near(3890,701),title:'Nonsnuten',source:plan(29),
      en:'Stone steps link the ridge to Litle Stordal below. On the return trip the ascent from the valley is the last big climb.',
      nb:'Fra ryggen går det steintrapper ned mot Litle Stordal. På hjemveien er bakken opp fra dalen den siste store motbakken.'},
    {d:1072,title:'Litle Stordal',source:plan(29),photo:'litle-stordal-sherpa',
      photoCaption:['Sherpa trail builders beside the stone paving in Litle Stordal','Sherpaene ved steinleggingen i Litle Stordal'],
      en:'Look at the line of flat stones across the bog. The paving and a bridge keep boots on one narrow route, giving the plants on either side a chance to grow back.',
      nb:'Se på rekka av steinheller over myra. Hellene og ei bru samler ferdselen på en smal sti. På begge sider har plantene fått tid til å vokse tilbake.'},
    {d:near(3536,884),title:'Salomonsbakken',source:plan(29),
      en:'Across the bog, the trail climbs towards Nonsnuten. On this side of the valley, Sherpa builders laid stretches of stone steps on the climb to the emergency shelter.',
      nb:'På den andre siden av myra stiger stien mot Nonsnuten. På denne siden av dalen har sherpaer lagt steintrapper flere steder på vei opp til nødbua.'},
    {d:near(3089,831)-12,look:[3091.5,837.3],title:'Kjerag nødbu',source:['DNT · UT.no','https://ut.no/hytte/101322/kjerag-ndbu'],
      en:'The stone hut gives walkers shelter if the weather turns. Stordalen separates the hut from the long climb to the plateau.',
      nb:'I steinbua kan turgåere søke ly hvis været slår om. Mellom bua og den lange bakken opp til platået ligger Stordalen.'},
    {d:2007,title:'Stordalen',source:plan(30),
      en:'A stone bridge spans the stream below Smellryggen. Its raised deck carries walkers across even when the water runs high. From here the trail follows a steep ridge towards Kjerag.',
      nb:'Steinbrua krysser bekken nedenfor Smellryggen. Brua gjør det mulig å komme over også når vannet står høyt. Herfra følger stien en bratt rygg opp mot Kjerag.'},
    {d:near(2826,742),title:'Smellryggen',source:plan(31),
      en:'The slope here erodes easily. Stone paving has drawn walkers back onto one path, but where people leave it on the descent, smaller tracks still branch out across the hillside.',
      nb:'Her er jorda lett å slite bort. Steinlegging har samlet ferdselen på én sti, men der folk går utenfor stien på vei ned, brer småstier seg fortsatt utover lia.'},
    {d:route.reduce((a,b)=>a.y>b.y?a:b).d,title:'Kjerag',source:guide,
      en:'This is the highest point in the walk’s elevation profile. The boulder lies lower down, hidden in a cleft in the plateau.',
      nb:'Her er du på det høyeste punktet i turens høydeprofil. Bolten ligger lenger nede, skjult i en kløft på platået.'},
    {d:length,title:'Kjeragbolten',source:guide,
      en:'As glaciers carved out the fjords around 10,000 years ago, this boulder became wedged in a cleft. Look for the points where the rounded stone meets the rock walls.',
      nb:'Da isbreene formet fjordene for rundt 10 000 år siden, kilte denne steinen seg fast i en kløft. Se hvor den runde steinen møter fjellveggene.'}
  ]
}
