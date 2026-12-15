export const arrival={
  panorama:'chapters/bridge/assets/panorama.png',
  near:'chapters/bridge/assets/riverside.png',
  observe:1500,pause:360,approach:2200,cursorHeight:40,
  focus:[.604,.69],
  lines:[
    '你带着那幅没有完成的长卷，来到金泽古镇。',
    '桥、河道和沿岸屋舍，正如资料中所描述的那样出现在眼前。',
    '可真正走进这里，你才发现，画稿中的金泽安静得有些过分。'
  ]
}

function scrollCursor(town,scroll){
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches) return
  const tile=document.createElement('canvas')
  tile.height=arrival.cursorHeight
  tile.width=Math.round(tile.height*scroll.naturalWidth/scroll.naturalHeight)
  const ctx=tile.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(scroll,0,0,tile.width,tile.height)
  town.style.setProperty('--scroll-cursor','url("'+tile.toDataURL()+'") '+Math.floor(tile.width/2)+' 3, auto')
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
  await new Promise(resolve=>setTimeout(resolve,arrival.observe))
  await story(typing,timing,reduced)
  phase('approach')
  near.hidden=false
  if(!reduced()){
    // Move the foreground bridge towards the centre while the near view resolves.
    const [x,y]=arrival.focus
    const scale=Math.min(innerWidth/panorama.naturalWidth,innerHeight/panorama.naturalHeight)
    const dx=(.5-x)*scale*panorama.naturalWidth
    const dy=(.5-y)*scale*panorama.naturalHeight
    const options={duration:arrival.approach,easing:'cubic-bezier(.42,0,.24,1)',fill:'both'}
    const far=panorama.animate([{transform:'none'},
      {transform:'translate('+dx+'px,'+dy+'px) scale(1.48)'}],options)
    const close=near.animate([{opacity:0,transform:'translateY(2%) scale(1.08)'},
      {opacity:0,offset:.18},{opacity:1,offset:.85},{opacity:1,transform:'none'}],options)
    await Promise.all([far.finished,close.finished])
    panorama.hidden=true
    far.cancel()
    close.cancel()
  }
  panorama.hidden=true
  town.setAttribute('aria-label','金泽古镇桥边')
  scrollCursor(town,scroll)
  phase('near')
}
