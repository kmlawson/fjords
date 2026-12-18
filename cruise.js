import * as T from './vendor/three.module.min.js'

// Illustrative in-map section of Rødne's Stavanger–Lysefjord cruise.
// Travel in from the western boundary, under Lysefjordbrua, along the
// north shore via Fantahålå and Preikestolen, then turn by Hengjanefossen.
// No published GPS track. Coordinates in metres from the regional NW corner.
const points=[
  [175,21960],[920,22600],[1750,23220],[2220,23460],[2670,23410],[3010,22970],
  [3290,22060],[3690,21240],[3980,20870],[4170,20400],[4230,19680],
  [4490,19200],[5210,18540],[5770,18070],[6480,17480],[7040,16890],
  [7260,16520],[7530,16450],[8300,15900],[9040,15300],[9780,14480],
  [10380,14140],[11120,13570],[11720,13120],[12060,12945],[12300,12800],
  [12500,12850],[12560,13060],[12300,13380],[11150,14150],[10020,15080],
  [9130,15800],[7980,16630],[6890,17290],[5820,18190],[5210,18730],
  [4510,19250],[4280,19650],[4300,20280],[4080,20800],[3840,21270],
  [3500,22090],[3190,23080],[2770,23580],[2240,23660],[1560,23320],
  [620,22530],[150,22190],[90,22070]
]
export const cruise=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x-22500,.28,z-18000)),true)
cruise.arcLengthDivisions=2400

// RIB visit to the mouth of Fantahålå. The regional mesh closes the
// innermost slot, so turn in the channel just outside the photo point.
export const ribRoute=new T.CatmullRomCurve3([
  ...points.slice(0,15),[6880,17090],[7100,16838],[7190,16650],
  [7200,16537],[7175,16510],[7161,16547],[7157,16618],[7050,16769],
  [6870,17040],...points.slice(points.findIndex(([x])=>x===6890))
].map(([x,z])=>new T.Vector3(x-22500,.12,z-18000)),true)
ribRoute.arcLengthDivisions=1600
