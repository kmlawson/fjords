export const trailPhotos=[
  [34,7206,13681,'Revsvatnet from above','Revsvatnet sett ovenfra'],
  [33,7375,13685,'Above the treetops','Over tretoppene'],
  [3339,8296,13453,'The trail junction','Stikrysset'],
  [6877,8495,13591,'Across the rock slabs','Over svabergene'],
  [51,9456,14018,'Above Lysefjorden','Over Lysefjorden'],
  [59,8521,13621,'On the trail in low cloud','På stien i lavt skydekke'],
  [41,9263,13773,'Across the plateau','Over fjellplatået'],
  [46,9505,13898,'The fjord from the ledge','Fjorden fra fjellhylla']
]

// Metres east and south from the regional grid origin, including off-route views.
export const fieldViews=[
  [6928,9686,14496,'Preikestolen from Lysefjorden','Preikestolen sett fra Lysefjorden'],
  [6931,9807,14428,'Below the cliff face','Under fjellveggen'],
  [3207,9497,13922,'Video · From the ledge east of Preikestolen','Video · Fra fjellhylla øst for Preikestolen'],
  [3249,9367,13732,'Waterfall in the wooded valley','Foss i den skogkledde dalen'],
  [3260,8458,13253,'Looking down the valley towards Lysefjorden','Utsikt ned dalen mot Lysefjorden'],
  [3261,8495,13044,'Lakes among the birches','Tjern i bjørkeskogen'],
  [3272,8656,12728,'Mist over the lake','Tåke over vannet'],
  [3327,8488,13090,'Low clouds over the fjord','Lave skyer over fjorden'],
  [3338,8296,13455,'Signpost for Bratteli, Bakken and Lysebotn','Skilt mot Bratteli, Bakken og Lysebotn'],
  [3344,7641,13611,'The old Preikestolen trail profile','Den gamle høydeprofilen for turen til Preikestolen'],
  [6784,8974,13734,'Lysefjorden between the granite ridges','Lysefjorden mellom granittryggene']
]
trailPhotos.unshift(...fieldViews)

export function media(id,caption){
  const video=id===3207
  const el=document.createElement(video?'video':'img')
  if(video){
    el.controls=true
    el.playsInline=true
    el.preload='none'
    el.poster='./views/'+id+'.jpg'
    el.ariaLabel=caption
  }else{
    el.alt=caption
    el.loading='lazy'
  }
  el.src='./views/'+id+(video?'.mp4':'.jpg')
  return el
}
