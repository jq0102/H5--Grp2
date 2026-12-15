import {prepareScroll} from './opening.js'
import {narrate} from './guide.js'
import {layout} from './layout.js'
import {createMemory} from '../../core/memory.js'
import {config} from './config.js'
import {wash} from './ink.js'

const get = selector=>document.querySelector(selector)
const room=get('#room'), mount=get('#mount'), town=get('#town')
const ink=get('#ink'), panel=get('section'), button=get('button')
const memory=createMemory([])
const assets='chapters/prologue/assets/'
const timing=config.timing
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const phase=value=>document.body.dataset.phase=value
const pending=[]
function place(parent,path,alt='') {
  const image=new Image()
  image.alt=alt
  image.src=path
  parent.append(image)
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

paper()
place(town,config.town)

// Optional short sample. Browsers can block playback before a user gesture.
const keySample=config.audio.typing ? new Audio(config.audio.typing) : null
function onKey(){
  if(!keySample || !keySample.paused) return
  keySample.volume=.13
  keySample.play().catch(()=>{})
}

const play=(node,frames,duration,delay=0)=>node.animate(frames,{
  duration,delay,fill:'both',easing:'ease-in-out'
}).finished

async function transition(){
  const draw=wash(ink,mount)
  ink.hidden=false
  play(panel,[{opacity:1},{opacity:0}],timing.panel)
  const bounds=line.getBoundingClientRect()
  const shift=(innerHeight/2-bounds.top-bounds.height/2)*2172/bounds.width
  play(line,[{transform:'none'},{transform:`translateY(${shift}px) scale(2.8)`}],
    timing.advance)
  play(mount.firstChild,[{opacity:config.frame.opacity},{opacity:0}],timing.panel)
  await new Promise(resolve=>{
    const start=performance.now()+timing.panel+240
    function step(now){
      const progress=Math.min(1,(now-start)/timing.bloom)
      if(progress>=0) draw(progress)
      if(progress<1) requestAnimationFrame(step)
      else resolve()
    }
    requestAnimationFrame(step)
  })
  background.hidden=room.hidden=panel.hidden=true
  town.hidden=false
  document.body.style.background='#efe5cb'
  await Promise.all([
    play(ink,[{opacity:1},{opacity:0}],timing.clear),
    play(town.firstChild,[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],timing.clear)
  ])
}
async function open(){
  await Promise.all(pending)
  panel.hidden=false
  opening=prepareScroll(room,mount,frame,line,closedImage,config)
  phase('rolled')
  resize()
  await opening.start({phase,sound,reduced})
  opening=null
  phase('typing')
  resize()
  sound('panel')
  const wind=sound('wind')
  await narrate(panel,button,timing,onKey,reduced())
  phase('intro')
  button.addEventListener('click',async()=>{
    button.disabled=true
    observer.disconnect()
    phase('transition')
    try {
      if(!reduced()) await transition()
    } finally {
      wind?.pause()
      background.hidden=room.hidden=panel.hidden=ink.hidden=true
      town.hidden=false
      document.body.style.background='#efe5cb'
      phase('bridge')
      document.title='桥渡时光：金泽百态图 · 金泽古镇'
    }
  },{once:true})
}
open().catch(error=>{
  console.error(error)
  room.textContent='画面加载失败，请刷新重试。'
  room.style.color='white'
})
