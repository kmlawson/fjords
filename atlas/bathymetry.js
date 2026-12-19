// Membership in EMODnet's source polygons does not imply a direct sounding.
export const cells=826*365
export function depthIndex(lon,lat){
  const i=Math.floor((lon-6)*960),j=Math.floor((59.16041666666666-lat)*960)
  return i>=0&&j>=0&&i<826&&j<365?j*826+i:-1
}
export function footprint(flag,t){
  if(flag===3)return t('Survey and model footprints','Dekning fra måling og modell')
  if(flag===2)return t('Survey footprint','Dekning fra sjømåling')
  if(flag===1)return t('Terrain model footprint','Dekning fra terrengmodell')
  if(flag===0)return t('Outside indexed coverage · may be interpolated','Utenfor registrert dekning · kan være interpolert')
  return t('Source index unavailable','Kilderegister utilgjengelig')
}
