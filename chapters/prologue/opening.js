export const openingEase=t=>(1-Math.cos(Math.PI*t))/2

// The moving ends are windows onto the original frame, in its own pixel space.
export function prepareScroll(room,mount,frame,line,closedImage,{closed,timing,frame:outer,line:paper}) {
  const half=paper.w/2
  const edge=(outer.w-paper.w)/2
  // Align the visible shafts, excluding the transparent margins of the supplied PNG.
  const ratio=(mount.offsetHeight-10)/closed.visibleHeight
  closedImage.remove()
  const handles=[-1,1].map(side=>{
    const handle=document.createElement('div')
    handle.className='roller'
    handle.setAttribute('aria-hidden','true')
    handle.style.width=edge+'px'
    handle.style.left=(side<0 ? 0 : outer.w-edge)+'px'
    const art=frame.cloneNode()
    art.style.left=(side<0 ? 0 : edge-outer.w)+'px'
    const roll=side<0 ? closedImage : closedImage.cloneNode()
    roll.hidden=false
    Object.assign(roll.style,{
      top:(3-closed.top*ratio)+'px',
      left:((side<0 ? edge : 0)-closed.split*ratio)+'px',
      width:closedImage.naturalWidth*ratio+'px',
      zIndex:3
    })
    handle.append(art,roll)
    mount.append(handle)
    return {handle,side,art,roll}
  })
  const trigger=document.createElement('button')
  trigger.id='unroll'
  trigger.type='button'
  trigger.innerHTML='<span>点击展开长卷</span><i aria-hidden="true"></i>'
  room.append(trigger)

  function align(){
    const bounds=mount.getBoundingClientRect()
    trigger.style.left=bounds.x+bounds.width/2+'px'
    trigger.style.top=bounds.top+'px'
    trigger.style.width=Math.max(55,bounds.width*2*edge/outer.w)+'px'
    trigger.style.height=bounds.height+'px'
  }
  function draw(progress){
    const travel=half*(1-progress)
    // Keep a small overlap under the rollers to prevent seams at subpixel boundaries.
    line.style.clipPath=`inset(0 ${travel}px)`
    frame.style.clipPath=`inset(0 ${travel+edge-(progress ? 2 : 0)}px)`
    // Reveal the matching frame ends underneath the moving halves.
    const t=Math.min(1,progress/.23)
    const mix=t*t*(3-2*t)
    for(const {handle,side,art,roll} of handles){
      art.style.opacity=mix*outer.opacity
      roll.style.opacity=1-mix
      handle.style.transform=`translateX(${-side*travel}px)`
      handle.style.setProperty('--gleam',50+side*32*Math.sin(progress*10*Math.PI)+'%')
      handle.style.setProperty('--strength',Math.sin(progress*Math.PI))
    }
  }
  draw(0)
  async function start({phase,sound,reduced}){
    await new Promise(resolve=>trigger.addEventListener('click',resolve,{once:true}))
    trigger.disabled=true
    phase('unrolling')
    sound('confirm')
    if(!reduced()) await trigger.animate([{opacity:1},{opacity:0}],{
      duration:timing.hint,fill:'forwards',easing:'ease-in-out'
    }).finished
    trigger.remove()
    const rustle=sound('unroll')
    if(!reduced()) await new Promise(resolve=>{
      const startTime=performance.now()
      function tick(now){
        const elapsed=Math.max(0,now-startTime)
        if(elapsed>=timing.unroll) return resolve()
        draw(openingEase(elapsed/timing.unroll))
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    rustle?.pause()
    finish()
    phase('observing')
    await new Promise(resolve=>setTimeout(resolve,timing.observe))
  }
  // The finale drives the same roller windows backwards and forwards.
  function finish(){
    trigger.remove()
    frame.style.removeProperty('clip-path')
    line.style.removeProperty('clip-path')
    handles.forEach(({handle})=>handle.remove())
  }
  return {align,start,draw,trigger,finish}
}
