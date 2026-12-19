import {chapters,memory,state,save,dev,currentSection,finaleReady} from '../../core/journey.js'
import {painting} from '../restore/painting.js'
import {explore} from '../bridge/panorama.js'

import {preloadFinale,returnToStudio} from '../finale/index.js'

export async function hub(ctx,ink){
  const {nav,line,reduced}=ctx
  const root=document.createElement('main')
  root.id='hub'
  const sections=chapters.flatMap(c=>c.sections)
  const total=sections.length
  const finale={id:'studioEnd',name:'终章 · 完成画卷',x:1940,y:165}
  if(finaleReady())sections.push(finale)
  const active=currentSection()??(finaleReady()?finale:null)
  const chapter=chapters.find(c=>c.sections.includes(active))
  root.innerHTML='<header>桥渡时光 · 金泽百态图　<b></b></header><div class="land"><canvas></canvas></div><footer><span></span><small>左右拖动画卷，点击朱砂色入口</small></footer>'
  root.querySelector('b').textContent=chapter?.seal||'终章'
  root.querySelector('span').textContent='小节进度　'+state.done.length+' / '+total
  if(!active)root.querySelector('small').textContent='可点击已完成的小节回顾'
  if(!dev&&state.done.length){
    const restart=document.createElement('button')
    restart.className='restart-journey'
    restart.textContent='重新游览'
    restart.onclick=nav.confirmRestart
    root.querySelector('footer').append(restart)
  }
  const land=root.querySelector('.land'),canvas=land.firstChild
  const draw=await painting(canvas,line,memory)
  if(nav.signal.aborted)return
  draw()
  document.body.append(root)
  const view=explore(land,canvas,reduced,'',()=>{},state)
  const bar=document.getElementById('panorama-position')
  bar.setAttribute('aria-label','长卷横向位置')
  root.querySelector('footer').append(bar)
  const overlay=land.querySelector('svg')
  const anchors=document.createElement('div')
  anchors.className='anchors'
  land.append(anchors)
  function sync(){
    anchors.style.cssText=overlay.style.cssText
    anchors.style.fontSize=Math.min(22,overlay.clientWidth*.0102)+'px'
  }
  const observer=new MutationObserver(sync)
  observer.observe(overlay,{attributes:true,attributeFilter:['style']})
  sync()
  function dispose(){
    if(!root.isConnected)return
    observer.disconnect()
    view.lock()
    view.dispose()
    root.remove()
  }
  nav.cleanup(dispose)
  if(active===finale)preloadFinale(ctx)
  if(ink){
    await ink.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-out'}).finished
    ink.hidden=true
    if(nav.signal.aborted)return
  }
  if(!state.opened){
    state.opened=true
    save()
  }
  // Warm only the unlocked map and fair entries, including section replays.
  const entryAssets={
    mapIntro:['wanan/assets/map.png','wanan/assets/history-scroll.png'],
    fair:['fair/assets/street.png','fair/assets/calendar.jpg','bridge/assets/book.png','fair/assets/resident.mp3']
  }
  for(const s of sections){
    const b=document.createElement('button')
    b.style.left=s.x/21.72+'%'
    b.style.top=s.y/7.24+'%'
    const done=state.done.includes(s.id)
    b.className=done?'done':s===active?'active':'locked'
    b.disabled=!done&&s!==active
    b.textContent=(done?'✓ ':'')+s.name
    if(!b.disabled && entryAssets[s.id]){
      for(const file of entryAssets[s.id]){
        const link=document.createElement('link')
        link.rel='preload'
        link.as=file.endsWith('.mp3')?'fetch':'image'
        if(link.as==='fetch')link.crossOrigin='anonymous'
        link.href='chapters/'+file
        root.append(link)
      }
      b.onpointerdown=()=>b.style.scale='.96'
      b.onlostpointercapture=b.onpointerleave=b.onpointerup=()=>b.style.scale=''
    }
    b.onclick=()=>{
      if(b.disabled||root.inert)return
      if(s!==finale)return nav.go(s.id)
      root.inert=true
      returnToStudio(ctx,dispose).catch(error=>{
        console.error(error)
        root.inert=false
      })
    }
    anchors.append(b)
  }
  if(active&&nav.node.data.focus){
    nav.node.data.focus=false
    const x=active.x/2172*overlay.clientWidth-Number(bar.value)
    const inset=anchors.querySelector('.active').offsetWidth/2+12
    if(x<inset||x>land.clientWidth-inset){
      const from=Number(bar.value),start=performance.now()
      let cancelled=false
      const cancel=()=>cancelled=true
      land.addEventListener('pointerdown',cancel,{once:true})
      bar.addEventListener('pointerdown',cancel,{once:true})
      function move(now){
        if(cancelled||nav.signal.aborted)return
        const t=reduced()?1:Math.min(1,(now-start)/950)
        bar.value=from+(x-land.clientWidth/2)*(.5-.5*Math.cos(t*Math.PI))
        bar.oninput()
        if(t<1)requestAnimationFrame(move)
      }
      requestAnimationFrame(move)
    }
  }
}
