import {explore} from './panorama.js'
export const arrival={
  panorama:'chapters/bridge/assets/panorama.png',
  near:'chapters/bridge/assets/riverside.png',
  observe:1500,pause:360,approach:2200,cursorHeight:46,
  lines:[
    '你带着那幅没有完成的长卷，来到金泽古镇。',
    '桥、河道和沿岸屋舍，正如资料中所描述的那样出现在眼前。',
    '可真正走进这里，你才发现，画稿中的金泽安静得有些过分。'
  ]
}

function scrollCursor(town,scroll){
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches) return
  const tile=document.createElement('canvas')
  const pad=8,h=arrival.cursorHeight,w=Math.round(h*scroll.naturalWidth/scroll.naturalHeight)
  tile.height=h+2*pad
  tile.width=w+2*pad
  const ctx=tile.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.shadowColor='white'
  ctx.shadowBlur=5
  ctx.drawImage(scroll,pad,pad,w,h)
  ctx.shadowBlur=2
  ctx.drawImage(scroll,pad,pad,w,h)
  town.style.setProperty('--scroll-cursor','url("'+tile.toDataURL()+'") '+Math.floor(tile.width/2)+' 11, auto')
}

async function story(typing,timing,reduced){
  const panel=document.createElement('section')
  panel.id='arrival'
  panel.setAttribute('role','dialog')
  panel.setAttribute('aria-label','金泽古镇')
  const rows=arrival.lines.map(line=>{
    const p=document.createElement('p')
    panel.append(p)
    return Array.from(line,char=>{
      const span=document.createElement('span')
      span.className='waiting'
      span.textContent=char
      p.append(span)
      return span
    })
  })
  const next=document.createElement('button')
  next.textContent='继续采风'
  next.disabled=true
  next.className='waiting'
  panel.append(next)
  document.body.append(panel)
  const fit=()=>panel.style.setProperty('--panel-scale',Math.min(1,innerWidth*.94/panel.offsetWidth,innerHeight*.7/panel.offsetHeight))
  fit()
  window.addEventListener('resize',fit)
  let skip=reduced(),resume,timer
  const pause=ms=>new Promise(resolve=>{
    resume=resolve
    timer=setTimeout(resolve,ms)
  })
  function complete(){
    skip=true
    typing.stop()
    clearTimeout(timer)
    resume?.()
  }
  panel.addEventListener('click',complete)
  if(!skip) await panel.animate([{opacity:0},{opacity:1}],timing.panel).finished
  for(const [index,row] of rows.entries()){
    if(index && !skip) await pause(arrival.pause)
    for(const span of row){
      span.className=''
      if(!skip){
        typing.key(span.textContent)
        await pause(timing.character)
      }
    }
    typing.stop()
  }
  panel.removeEventListener('click',complete)
  next.disabled=false
  next.className=''
  await new Promise(resolve=>next.addEventListener('click',resolve,{once:true}))
  next.disabled=true
  if(!reduced()) await panel.animate([{opacity:1},{opacity:0}],timing.inkFade).finished
  window.removeEventListener('resize',fit)
  panel.remove()
}

export async function enterBridge({town,panorama,near,typing,timing,reduced,phase,scroll}){
  document.body.dataset.chapter='bridge'
  town.setAttribute('aria-label','金泽古镇全景')
  scrollCursor(town,scroll)
  const view=explore(town,panorama,reduced)
  await new Promise(resolve=>setTimeout(resolve,arrival.observe))
  view.lock()
  await story(typing,timing,reduced)
  const target=view.dispose()
  phase('approach')
  near.hidden=false
  if(!reduced()){
    const options={duration:arrival.approach,easing:'cubic-bezier(.42,0,.24,1)',fill:'both'}
    const far=panorama.animate([
      {transform:'none',objectPosition:panorama.style.objectPosition},
      {transform:'translateY(-16%) scale(1.48)',objectPosition:target}
    ],options)
    const close=near.animate([{opacity:0,transform:'translateY(2%) scale(1.08)'},
      {opacity:0,offset:.18},{opacity:1,offset:.85},{opacity:1,transform:'none'}],options)
    await Promise.all([far.finished,close.finished])
    panorama.hidden=true
    far.cancel()
    close.cancel()
  }
  panorama.hidden=true
  town.setAttribute('aria-label','金泽古镇桥边')
  phase('near')
}
