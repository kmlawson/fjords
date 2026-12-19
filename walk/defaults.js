// Save the initial preference separately from temporary changes during a walk.
const key='fjord.walk.defaults.v1'
let saved
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
let first=true

export function defaults(ctx,mode,audio,apply){
  const {root,nb,resume,qualityMenu}=ctx
  const t=(en,no)=>nb?no:en
  const dialog=document.createElement('dialog')
  dialog.className='walk-defaults'
  dialog.setAttribute('aria-labelledby','defaults-title')
  dialog.innerHTML=`<style>
    .walk-defaults{pointer-events:auto;width:min(360px,92vw);max-height:92dvh;overflow:auto;overscroll-behavior:contain;color:#193e39;background:#fffef7;border-radius:4px;font:15px/1.4 system-ui;padding:20px}
    .walk-defaults h2{font:26px Georgia;margin:0 0 12px}
    .walk-defaults label,.walk-defaults section{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0}
    .walk-defaults input{width:21px;height:21px;accent-color:#193e39}
    .walk-defaults select,.walk-defaults button{min-height:42px;padding:6px 10px;font:inherit;color:inherit;border:1px solid #193e3938;background:transparent}
    .walk-defaults small{display:block;opacity:.8;font:13px/1.45 system-ui;letter-spacing:normal;text-transform:none}.walk-defaults small[hidden]{display:none}
    .walk-defaults section{margin:18px 0 0}
    .walk-defaults button[type=submit]{background:#193e39;color:white}
    @media(max-width:320px){.walk-defaults{padding:14px}.walk-defaults select{min-width:0}}
    @media(max-height:420px){.walk-defaults{padding:12px 18px}.walk-defaults h2{font-size:21px;margin:0}.walk-defaults section{margin-top:8px}}
  </style><form>
    <h2 id="defaults-title">${t('Walk preferences','Turinnstillinger')}</h2>
    <label>${t('Nature sounds','Naturlyder')} · N<input type="checkbox"></label>
    <label>${t('Weather','Vær')}<select>${mode.innerHTML}</select></label>
    <label>${t('Quality','Kvalitet')}<select name="quality">${qualityMenu.innerHTML}</select></label>
    <small>${t('Saved on this device. Change anytime in Time & weather.','Lagres på enheten. Endre under Tid og vær.')}</small>
    <small class="shared">${t('This shared walk keeps its original weather.','Denne delte turen beholder sitt opprinnelige vær.')}</small>
    <section><button type="button">${t('Skip','Hopp over')}</button><button type="submit">${t('Save','Lagre')}</button></section>
  </form>`
  root.append(dialog)
  const check=dialog.querySelector('input'),weather=dialog.querySelector('select')
  const quality=dialog.querySelector('[name=quality]')
  const valid=value=>Array.from(mode.options).some(o=>o.value===value)
  if(saved&&valid(saved.weather)&&!resume)mode.value=saved.weather
  if(first&&saved?.sound&&!audio.checked)audio.click()
  const prompt=first&&!saved
  first=false
  let shared=false
  function open(initial=false){
    shared=initial&&!!resume
    ctx.releaseMouse()
    ctx.clearInput()
    ctx.state.playing=false
    dialog.querySelector('.shared').hidden=!shared
    quality.value=qualityMenu.value
    check.checked=audio.checked
    weather.value=valid(saved?.weather)?saved.weather:shared?'-1':mode.value
    dialog.showModal()
  }
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    saved={weather:weather.value,sound:check.checked}
    try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
    qualityMenu.value=quality.value
    qualityMenu.dispatchEvent(new Event('change'))
    if(audio.checked!==check.checked)audio.click()
    if(!shared){mode.value=weather.value;apply()}
    dialog.close()
  }
  if(prompt)open(true)
  return open
}
