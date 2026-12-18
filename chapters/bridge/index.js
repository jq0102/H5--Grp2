import {mapLabels,enterMap} from '../wanan/index.js'
import {approach,observe,loadBrush} from './closeup.js'
import {explore} from './panorama.js?v=bridge-tap-1'
export const arrival={
  panorama:'chapters/bridge/assets/panorama.png',
  near:'chapters/bridge/assets/riverside.png',
  observe:1000,pause:360,approach:2200,cursorHeight:46,
  outline:'M1203 488 L1274 459 L1345 459 L1456 499 L1457 534 L1469 540 L1469 584 L1398 587 C1397 489 1240 489 1248 590 L1201 590 Q1214 538 1203 488 Z',
  clue:['河水将古镇分为两岸，人们却从未因此隔绝。','仔细看看，是什么让两岸的生活有了交集？','左右滑动画面，寻找采风线索。'],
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

async function story(typing,timing,reduced,ready,nav){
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
  nav.cleanup(()=>{panel.remove();window.removeEventListener("resize",fit)})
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
      if(nav.signal.aborted) return
      span.className=''
      if(!skip){
        typing.key(span.textContent)
        await pause(timing.character)
      }
    }
    if(nav.signal.aborted) return
    typing.stop()
  }
  panel.removeEventListener('click',complete)
  ready()
  next.disabled=false
  next.className=''
  await new Promise(resolve=>next.addEventListener('click',resolve,{once:true}))
  next.disabled=true
  if(!reduced()) await panel.animate([{opacity:1},{opacity:0}],timing.inkFade).finished
  window.removeEventListener('resize',fit)
  panel.remove()
}

function showClue(reduced){
  const hint=document.createElement('aside')
  hint.id='explore-clue'
  for(const line of arrival.clue){
    const p=document.createElement('p')
    p.textContent=line
    hint.append(p)
  }
  const timer=setTimeout(()=>{
    document.body.append(hint)
    if(!reduced()) hint.animate([{opacity:0},{opacity:1}],{duration:550,easing:'ease-in-out'})
  },arrival.observe)
  return async function dismiss(){
    clearTimeout(timer)
    if(hint.isConnected && !reduced()){
      await hint.animate([{opacity:getComputedStyle(hint).opacity},{opacity:0}],
        {duration:420,easing:'ease-in-out'}).finished
    }
    hint.remove()
  }
}

export async function enterBridge({town,panorama,near,typing,timing,reduced,phase,scroll,nav}){
  const {signal,cleanup,node,checkpoint}=nav
  document.body.dataset.chapter='bridge'
  const startMap=()=>enterMap(nav,typing,timing,reduced,el=>scrollCursor(el,scroll))
  if(Object.hasOwn(mapLabels,node.name))return startMap()
  document.addEventListener('next-section',async e=>{
    if(e.detail!=='bridge-map' || nav.node.name!=='book')return
    const book=e.target
    book.querySelector('button').disabled=true
    nav.node.data.read=true
    if(!reduced())await book.animate([{opacity:1},{opacity:0}],{duration:600,fill:'forwards'}).finished
    if(signal.aborted)return
    book.remove()
    town.hidden=true
    nav.checkpoint('mapIntro')
    startMap()
  },{signal})
  const brush=loadBrush()
  let target
  if(['panorama','story'].includes(node.name)){
    town.dataset.state='EXPLORING'
    town.setAttribute('aria-label','金泽古镇全景')
    scrollCursor(town,scroll)
    const restoring=node.name==='story'
    const dismiss=restoring ? null : showClue(reduced)
    const view=explore(town,panorama,reduced,arrival.outline,found,node.data)
    cleanup(()=>{view.lock();view.dispose();dismiss?.()})
    let proceed
    function found(){
      if(town.dataset.state!=='EXPLORING' || signal.aborted)return
      town.dataset.state='NARRATING'
      view.lock()
      if(!restoring) checkpoint('story',{...node.data})
      proceed()
    }
    await new Promise(resolve=>{
      proceed=resolve
      if(restoring)found()
    })
    await dismiss?.()
    if(signal.aborted)return
    await story(typing,timing,()=>restoring||reduced(),()=>{
      town.dataset.state='READY_TO_CONTINUE'
    },nav)
    if(signal.aborted)return
    target=view.dispose()
    checkpoint('board')
  }
  phase('approach')
  const scene=await approach(town,panorama,near,target,target&&!reduced()?arrival.approach:0)
  if(signal.aborted)return
  town.setAttribute('aria-label','金泽古镇桥边')
  town.dataset.state='BRIDGE_CLOSEUP'
  phase('near')
  observe(town,scene,brush,reduced,nav,typing,timing)
}
