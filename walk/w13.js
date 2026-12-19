const descriptions={
  34:['Revsvatnet framed by treetops and low hills','Revsvatnet mellom tretopper og lave åser'],
  33:['Forested slopes descending to the sea, with islands in the distance','Skogkledde skråninger ned mot sjøen, med øyer i det fjerne'],
  59:['A rocky trail between trees under low grey clouds','En steinete sti mellom trær under lave, grå skyer'],
  41:['Bare rock overlooking a wooded valley with small ponds','Svaberg med utsikt over en skogkledd dal med små tjern'],
  46:['A sheer cliff above Lysefjorden and wooded slopes across the water','Et bratt stup over Lysefjorden og skogkledde lier på motsatt side']
}

export function mount(ctx){
  const {root,stops,state,nb}=ctx
  if(!stops?.length)return
  const card=document.createElement('details')
  card.className='walkStories'
  card.innerHTML=`
    <style>
      .walkStories{position:absolute;left:14px;top:45%;transform:translateY(-50%);pointer-events:auto;color:#193e39;background:#fffef7f5;box-shadow:0 3px 15px #102f3030;border-radius:22px;font:600 13px system-ui}
      .walkStories[open]{width:min(304px,100vw - 28px);border-radius:18px;z-index:2}
      .walkStories summary,.walkStories button{display:flex;align-items:center;gap:8px;min-height:44px;background:transparent;border:0;border-radius:22px;font:inherit;padding:0 14px}
      .walkStories summary::-webkit-details-marker{display:none}
      .walkStories summary:after{content:'+';font:20px system-ui;margin-left:auto}
      .walkStories[open]>summary:after,.walkStories details[open] summary:after{content:'−'}
      .walkStories summary:hover,.walkStories button:enabled:hover{background:#dae5d9}
      .walkStories :focus-visible{outline:2px solid #c9751c;outline-offset:-3px}
      .walkStories article a{display:block;font:12px/1.4 system-ui;color:#315d54;text-underline-offset:3px;padding:6px 0 10px}
      .walkStories article{overflow:auto;max-height:calc(100dvh - 370px);padding:4px 17px;overscroll-behavior:contain}
      .walkStories span{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#47665b}
      .walkStories h2{font:24px/1.12 Georgia;margin:7px 0}
      .walkStories p{margin:0 0 8px;font:14px/1.5 system-ui}
      .walkStories details{background:#e5eee5;border-radius:14px;margin:6px 0}
      .walkStories img{display:block;width:100%;max-height:26dvh;object-fit:contain}
      .walkStories div{display:flex;justify-content:space-between;padding:5px;border-top:1px solid #193e3926}
      .walkStories button{padding:0 10px}
      .walkStories button:disabled{opacity:.35;cursor:default}
      .walkStories button:nth-child(2){background:#193e39;color:#fffef7}
      .walkStories button:nth-child(2):hover{background:#2d5951}
      @media(max-width:760px),(max-height:600px){
        .walkStories{top:120px;transform:none}
        .walkStories article{max-height:max(110px,100dvh - 390px)}
      }
      @media(max-height:470px){
        .walkStories{top:66px}
        .walkStories article{max-height:calc(100dvh - 181px)}
      }
    </style>
    <summary>${nb?'Langs stien':'Trail stories'}</summary>
    <article aria-live="polite" tabindex="0"><span></span><h2></h2><p></p></article>
    <div>
      <button type="button">${nb?'Forrige':'Previous'}</button>
      <button type="button">${nb?'Gå hit':'Go here'}</button>
      <button type="button">${nb?'Neste':'Next'}</button>
    </div>`
  root.append(card)
  const [prev,here,next]=card.querySelectorAll('button')
  const article=card.querySelector('article')
  let index=-1,focused=false
  function update(){
    if(focused&&(state.playing||state.move||state.d!==stops[index]?.d)){
      ctx.resetView?.()
      focused=false
    }
    if(!card.open)return
    let i=0
    while(i+1<stops.length && state.d>(stops[i].d+stops[i+1].d)/2)i++
    if(index===i)return
    index=i
    const stop=stops[i]
    const km=(stop.d/1000).toFixed(2).replace('.',nb?',':'.')
    article.querySelector('span').textContent=`${nb?'Stopp':'Stop'} ${i+1} / ${stops.length} · ${km} km`
    article.querySelector('h2').textContent=stop.title
    article.querySelector('p').textContent=nb?stop.nb:stop.en
    // Keep keyboard focus inside the story when playback replaces a link or photo.
    if(article.contains(document.activeElement))article.focus({preventScroll:true})
    article.querySelector('details')?.remove()
    if(stop.photo){
      const comparison=document.createElement('details')
      const summary=document.createElement('summary')
      summary.textContent=nb?'Foto fra stien':'Trail photo'
      summary.setAttribute('aria-label',summary.textContent+' · '+stop.title)
      comparison.append(summary)
      comparison.ontoggle=()=>{
        if(!comparison.open||comparison.childElementCount>1)return
        const image=new Image()
        image.alt=(stop.photoCaption||descriptions[stop.photo])?.[+!!nb]||stop.title
        image.src='./views/'+stop.photo+'.jpg'
        comparison.append(image)
      }
      article.append(comparison)
    }
    article.querySelectorAll('a').forEach(link=>link.remove())
    if(stop.photoLink){
      const link=document.createElement('a')
      link.href=stop.photoLink[1]
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.textContent=(nb?'Se sherpaene i arbeid':'See the builders at work')+' ↗'
      link.append(document.createElement('br'),(nb?'Foto':'Photo')+' · '+stop.photoLink[0])
      article.append(link)
    }
    if(stop.source){
      const citation=document.createElement('a')
      citation.href=stop.source[1]
      citation.target='_blank'
      citation.rel='noopener noreferrer'
      citation.textContent=(nb?'Kilde · ':'Source · ')+stop.source[0]+' ↗'
      article.append(citation)
    }
    article.scrollTop=0
    prev.disabled=i===0
    next.disabled=i===stops.length-1
  }
  function jump(offset){
    update()
    if(index<0||!stops[index+offset])return
    state.playing=false
    ctx.seek(stops[index+offset].d)
    ctx.resetView?.()
    const target=stops[index+offset].look
    if(target){
      const p=ctx.at(state.d),a=ctx.at(state.d-state.direction*2.4),b=ctx.at(state.d+state.direction*6)
      state.yaw=Math.atan2(target[0]-p.x,p.z-target[1])-Math.atan2(b.x-a.x,a.z-b.z)
      state.pitch=Math.atan2(ctx.ground(...target)-p.y,Math.hypot(target[0]-p.x,target[1]-p.z))
    }
    focused=false
    update()
    focused=!!stops[index]?.look
  }
  card.ontoggle=update
  prev.onclick=()=>jump(-1)
  here.onclick=()=>jump(0)
  next.onclick=()=>jump(1)
  return {update,dispose(){card.remove()}}
}
