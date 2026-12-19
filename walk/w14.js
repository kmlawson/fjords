// The three photo-only stops cite the same local image as the comparison.
const heritage=['Lysefjorden 365','https://lysefjorden365.com/cultural-heritage/preikestolen/']
const works=['Preikestolstien 2025–2030 · 56','https://lysefjordportalen.no/wp-content/uploads/2025/12/Besoksstrategi-for-Preikestolstien-2025-2030_versjon-1.0.pdf#page=56']
const ura=['Preikestolstien 2025–2030 · 42',works[1].replace('#page=56','#page=42')]
export function stops(ctx) {
  const near = (x,z) => {
    const gap = p => Math.hypot(p.x-x,p.z-z)
    return ctx.route.reduce((a,b) => gap(a) <= gap(b) ? a : b).d
  }
  return [
    {
      d:0, title:'Preikestolen fjellstue',
      source:heritage,
      en:'The first Preikestolhytta opened in 1949 with 44 beds. A road reached the cabin in the 1960s, making it easier to climb Preikestolen in a day.',
      nb:'Preikestolhytta åpnet i 1949 med 44 sengeplasser. På 1960-tallet kom det vei til hytta, og det ble lettere å gå til Preikestolen på dagstur.'
    },
    {
      d:near(906,681), photo:34, title:'Revsvatnet',
      source:['Lysefjorden 365','https://lysefjorden365.com/cultural-heritage/vatne-og-torsnes/'],
      en:'Look back over the lake. The families at Vatne and Torsnes shared the work of putting up hikers. A few minutes at the oars linked the two farms.',
      nb:'Se tilbake over vannet. Familiene på Vatne og Torsnes samarbeidet om å gi turgåere husrom. Det tok bare noen minutter å ro mellom gårdene.'
    },
    {
      d:near(1075,685), photo:33, title:ctx.nb?'Over tretoppene':'Above the treetops',
      source:[ctx.nb?'Foto 33':'Photo 33','./views/33.jpg'],
      en:'Look over the treetops. Compare how much of the lake you can see here with the view from the previous bend.',
      nb:'Se utover tretoppene. Hvor mye av vannet ser du her sammenlignet med utsikten fra forrige sving?'
    },
    {
      d:near(1311,612), title:'Krogabekkmyrå',
      source:works,
      en:'Autumn rain used to flood the old sleepers across the bog. A new boardwalk and bridge now carry walkers over the wet ground.',
      nb:'Om høsten kunne vannet dekke de gamle svillene på myra. Nå går stien over en ny gangbane og bru.'
    },
    {
      d:1930, title:ctx.nb?'Sherpaene i Urå':'The Sherpa steps at Urå',
      source:ura,
      photoLink:['Pål Christensen · Stavanger Aftenblad','https://www.aftenbladet.no/lokalt/i/7lv0zo/bygging-av-sherpa-stier-til-kjerag-er-god-butikk'],
      en:'Look at the edges of a step. Some treads are a single slab, others a pair of stones fitted together. In 2012, Sherpa trail builders from Nepal began improving the Preikestolen trail here on the climb up Urå.',
      nb:'Se på kantene av trinnene. Noen består av én stor helle, andre av to steiner som er tilpasset hverandre. Da sherpaer fra Nepal begynte å utbedre Preikestolstien i 2012, startet de her i Urå.'
    },
    {
      d:near(1714,538), title:'Neverdalsskaret',
      source:ura,
      en:'Look up to the notch in the ridge. By the time you reach it, you’ll be halfway to Preikestolen. Just beyond the junction with Hestastien, the path narrows and turns sharply beside the chains.',
      nb:'Se opp mot skaret i fjellryggen. Når du kommer dit, er du halvveis til Preikestolen. Like etter krysset med Hestastien smalner stien og tar et par skarpe svinger langs kjettingene.'
    },
    {
      d:near(2221,621), photo:59, title:ctx.nb?'Lavt skydekke':'Low cloud',
      source:[ctx.nb?'Foto 59':'Photo 59','./views/59.jpg'],
      en:'Compare the trail in low cloud with the open view here. How far along the rock can you follow the trail?',
      nb:'Sammenlign stien i lavt skydekke med utsikten her. Hvor langt kan du følge stien over berget?'
    },
    {
      d:near(2275,686), title:'Tjødnane',
      source:works,
      en:'Look for the smooth slabs beside the water. At one spot where walkers often got hurt, trail builders sawed steps straight into the rock.',
      nb:'Se etter svabergene ved vannet. Der mange turgåere hadde skadet seg, saget stibyggerne trinn rett inn i berget.'
    },
    {
      d:near(2963,773), photo:41, title:ctx.nb?'Over fjellplatået':'Across the plateau',
      source:[ctx.nb?'Foto 41':'Photo 41','./views/41.jpg'],
      en:'Follow the contours of the rock as the trail crosses the plateau towards the fjord.',
      nb:'Følg formene i berget der stien går over platået mot fjorden.'
    },
    {
      d:near(3205,898), photo:46, look:[4370,2640], title:'Lysefjorden',
      source:heritage,
      en:'Trace the fjord walls into the distance. In 2017 Tom Cruise hung from the edge of Preikestolen while filming Mission: Impossible – Fallout.',
      nb:'Følg fjellveggene med blikket innover fjorden. I 2017 hang Tom Cruise utfor kanten av Preikestolen under innspillingen av Mission: Impossible – Fallout.'
    },
    {
      d:ctx.length, title:'Preikestolen',
      source:heritage,
      en:'Notice how straight the sides of the plateau are. As the ice retreated, rock fell away along fractures on three sides, leaving this square ledge 604 metres above the fjord. Open “Time & weather” and switch from “Clear” to “Dense fog”. How much of Lysefjorden can you still see?',
      nb:'Legg merke til de rette kantene på platået. Da isen trakk seg tilbake, raste fjell ut langs sprekker på tre sider. Igjen sto denne firkantede hylla 604 meter over fjorden. Åpne «Tid og vær» og bytt fra «Klart» til «Tett tåke». Hvor mye av Lysefjorden ser du fortsatt?'
    }
  ]
}
