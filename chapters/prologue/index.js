import {waterLabels,registerWater} from '../water/index.js'
import {marketLabels,registerMarket} from '../market/index.js'
import {finaleLabels,registerFinale} from '../finale/index.js'
import {restoreLabels,registerRestore} from '../restore/index.js'
import {restorations} from '../restore/painting.js'
import {fairLabels,registerFair} from '../fair/index.js'
import {mapLabels} from '../wanan/index.js'
import {navigation} from '../../core/navigation.js'
import {arrival,enterBridge} from '../bridge/index.js?v=bridge-tap-1'
import {createTyping} from './typing.js'
import {prepareScroll} from './opening.js'
import {narrate} from './guide.js'
import {layout} from './layout.js'
import {createMemory} from '../../core/memory.js'
import {config} from './config.js'
import {wash} from './ink.js'

const memory=createMemory(restorations)
const assets='chapters/prologue/assets/'
const typing=createTyping(assets+config.audio.typing.file,config.audio.typing)

const template=[...document.body.children].filter(e=>e.tagName!=='SCRIPT')
const title=document.title
const labels={start:'序章',panorama:'金泽古镇全景',board:'桥边近景',search:'桥边探索',book:'古书资料页',...mapLabels,...fairLabels,...restoreLabels,...waterLabels,...marketLabels,...finaleLabels}
document.addEventListener('pointerdown',typing.unlock,{once:true})
navigation(labels,mountChapter,typing.stop)

function mountChapter(nav){
  const {node,signal,cleanup,checkpoint}=nav
  document.title=title
  document.body.dataset.chapter='prologue'
  document.body.dataset.phase='loading'
  document.body.style.background=''
  const nodes=template.map(e=>e.cloneNode(true))
  for(const el of template) el.remove()
  document.body.append(...nodes)
  cleanup(()=>nodes.forEach(el=>el.remove()))
  const get = selector=>document.querySelector(selector)
  const room=get('#room'), mount=get('#mount'), town=get('#town')
  const ink=get('#ink'), panel=get('section'), button=get('#guide button')
  const timing=config.timing
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
  const phase=value=>{if(!signal.aborted) document.body.dataset.phase=value}
  const pending=[]
  function place(parent,path,alt='') {
    const image=new Image()
    image.alt=alt
    image.src=path
    parent.append(image)
    if(parent===document.body) cleanup(()=>image.remove())
    pending.push(image.decode())
    return image
  }
  function sound(key) {
    if (!config.audio[key]) return
    const audio=new Audio(config.audio[key])
    audio.loop=key==='wind'
    audio.play().catch(()=>{})
    return audio
  }
  function paper() {
    const tile=document.createElement('canvas')
    tile.width=tile.height=192
    const ctx=tile.getContext('2d')
    const pixels=ctx.createImageData(192,192)
    for(let i=0;i<pixels.data.length;i+=4){
      const v=Math.random()*255
      pixels.data.set([v,v,v,255],i)
    }
    ctx.putImageData(pixels,0,0)
    document.body.style.setProperty('--grain','url('+tile.toDataURL()+')')
  }
  const background=place(document.body,assets+config.background,'古风画室')
  background.id='studio-background'
  document.body.prepend(background)
  const stamps=get('#memories')
  function layer(parent,item,label) {
    const img=place(parent,assets+item.file,label)
    Object.assign(img.style,{left:item.x+'px',top:item.y+'px',width:item.w+'px',
      opacity:item.opacity,zIndex:item.z})
    return img
  }
  const frame=layer(mount,config.frame,'装裱框')
  const line=layer(mount,config.line,'金泽白描长卷')
  const closedImage=place(mount,assets+config.closed.file)
  closedImage.hidden=true
  const {locked,seals}=config
  stamps.style.setProperty('--locked-filter',`grayscale(${locked.grayscale}) saturate(${locked.saturation})`)
  seals.forEach((item,i)=>{
    const li=document.createElement('li')
    const collected=i<memory.count
    li.classList.toggle('locked',!collected)
    li.tabIndex=0
    li.setAttribute('aria-label',item.label+(collected?'已收集':'未收集'))
    const img=place(li,assets+item.file)
    img.draggable=false
    img.style.setProperty('--seal-size',item.w/14+'em')
    img.style.setProperty('--opacity',item.opacity)
    img.style.setProperty('--locked-opacity',item.opacity*locked.opacity)
    Object.assign(img.style,{left:item.x+'px',top:item.y+'px',zIndex:item.z})
    li.append(item.label)
    stamps.querySelector('ul').append(li)
    li.onpointerdown=e=>{
      if(e.pointerType==='mouse') return
      li.setPointerCapture(e.pointerId)
      li.classList.add('pressed')
    }
    li.onlostpointercapture=()=>li.classList.remove('pressed')
  })
  get('output').textContent=memory.count+'/'+seals.length
  let opening
  function resize(){
    layout(room,mount,panel,config.desk)
    opening?.align()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(room)
  cleanup(()=>observer.disconnect())

  paper()
  const panorama=place(town,arrival.panorama)
  const near=place(town,arrival.near)
  near.hidden=true
  const atlas=place(document.body,assets+config.ink.file)
  atlas.hidden=true

  // Run synchronously in the first user gesture, before the opening animation.
  room.addEventListener('click',typing.unlock,{capture:true,once:true})

  async function transition(){
    await panel.animate([{opacity:1},{opacity:0}],{
      duration:timing.inkFade,fill:'forwards',easing:'ease-in-out'
    }).finished
    panel.hidden=true
    await wash(ink,line,town,timing,sound,atlas,config.ink)
  }
  async function open(){
    await Promise.all(pending)
    if(signal.aborted) return
    if(!['start','guide'].includes(node.name)) return bridge()
    panel.hidden=false
    if(node.name==='start'){
      opening=prepareScroll(room,mount,frame,line,closedImage,config)
      phase('rolled')
      resize()
      await opening.start({phase,sound,reduced})
      if(signal.aborted) return
      opening=null
      checkpoint('guide')
    }
    phase('typing')
    resize()
    sound('panel')
    const wind=sound('wind')
    cleanup(()=>wind?.pause())
    await narrate(panel,button,timing,typing,reduced() || node.name==='guide',signal)
    if(signal.aborted) return
    phase('intro')
    button.addEventListener('click',async()=>{
      button.disabled=true
      typing.stop()
      phase('transition')
      try {
        if(!reduced()) await transition()
      } finally {
        if(signal.aborted) return
        wind?.pause()
        checkpoint('panorama')
        await bridge()
      }
    },{once:true})
  }
  async function bridge(){
    observer.disconnect()
    background.hidden=room.hidden=panel.hidden=ink.hidden=true
    town.hidden=false
    document.body.style.background='#efe5cb'
    phase('bridge')
    document.title='桥渡时光：金泽百态图 · 金泽古镇'
    if(registerFinale({nav,typing,reduced,memory,line,closedImage,frame,background,atlas,config}))return
    if(registerWater({nav,typing,reduced,memory,line,config}))return
    if(registerMarket({nav,typing,reduced,memory,line,config}))return
    if(registerRestore({nav,typing,timing,reduced,memory,line,scroll:closedImage,atlas,ink:config.ink,
      seal:stamps.querySelector('img')}))return
    if(registerFair({nav,typing,timing,reduced,scroll:closedImage}))return
    await enterBridge({town,panorama,near,typing,timing,reduced,phase,scroll:closedImage,nav})
  }
  open().catch(error=>{
    if(signal.aborted) return
    console.error(error)
    room.textContent='画面加载失败，请刷新重试。'
    room.style.color='white'
  })
}
