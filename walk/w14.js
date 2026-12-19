// Local metre coordinates on the Kartverket track. Two views correspond to
// photo pins 34 and 46 in atlas/f3.js. Local history sources in places.json
// under Revsvatnet and Preikestolen. Trail sequence and glacial polish:
// https://www.aftenbladet.no/magasin/i/7lOrb4/preikestolen-full-reiseguide-tips-og-inspirasjon
export function stops(ctx) {
  const near = (x,z) => {
    const gap = p => Math.hypot(p.x-x,p.z-z)
    return ctx.route.reduce((a,b) => gap(a) <= gap(b) ? a : b).d
  }
  return [
    {
      d:0, title:'Preikestolen fjellstue',
      en:'Look for the first sharp bend uphill. By the time the road reached the lodge in 1961, hikers had been following a marked trail to Preikestolen for forty years.',
      nb:'Se etter den første krappe svingen i bakken. Da veien nådde fram til hytta i 1961, hadde folk fulgt merket sti til Preikestolen i førti år.'
    },
    {
      d:near(906,681), title:'Revsvatnet',
      en:'Look back over the lake. The families at Vatne and Torsnes shared the work of putting up hikers. A few minutes at the oars linked the two farms.',
      nb:'Se tilbake over vannet. Familiene på Vatne og Torsnes samarbeidet om å gi turgåere husrom. Det tok bare noen minutter å ro mellom gårdene.'
    },
    {
      d:near(1311,612), title:'Krogabekkmyra',
      en:'Follow the almost level stretch across the bog with your eye. Hikers once crossed the wet ground on old railway sleepers.',
      nb:'Følg den nesten flate stien over myra med blikket. Her gikk turgåerne tørrskodd over den våte bakken på gamle jernbanesviller.'
    },
    {
      d:near(1714,538), title:'Neverdalsskaret',
      en:'Look up the steep slope to the notch in the ridge. Sherpa trail builders from Nepal shifted boulders and fitted stone steps into the steepest stretches of this trail.',
      nb:'Se opp den bratte bakken mot søkket i fjellryggen. Sherpaer fra Nepal flyttet store steinblokker og la steintrinn i de bratteste partiene av stien.'
    },
    {
      d:near(2275,686), title:'Tjødnane',
      en:'Look to the right where smooth rock slopes into the water. Ice once slid over these slabs, grinding the surface with stones caught in its base.',
      nb:'Se mot høyre der blanke svaberg skrår ned i vannet. Da breen gled over berget, virket stein som satt fast under isen som slipepapir.'
    },
    {
      d:near(3205,898), title:'Lysefjorden',
      en:'Trace the fjord walls into the distance. In 2017 this view stood in for Kashmir in the cliff fight in Mission Impossible – Fallout.',
      nb:'Følg fjellveggene med blikket innover fjorden. I 2017 fikk Lysefjorden spille rollen som Kashmir da filmskaperne tok opp slåsskampen i Mission Impossible – Fallout.'
    },
    {
      d:ctx.length, title:'Preikestolen',
      en:'Notice how straight the sides of the plateau are. As the ice retreated, rock fell away along fractures on three sides, leaving this square ledge 604 metres above the fjord.',
      nb:'Legg merke til de rette kantene på platået. Da isen trakk seg tilbake, raste fjell ut langs sprekker på tre sider. Igjen sto denne firkantede hylla 604 meter over fjorden.'
    }
  ]
}
