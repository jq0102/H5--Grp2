import {explore} from '../bridge/panorama.js?v=bridge-tap-1'
import {interview} from './interview.js'
import {gallery} from './gallery.js'

export const fairLabels={
  fair:'颐浩庙前场景',calendar:'庙会时间表',oral:'居民采访',comparison:'庙会今昔照片对照'
}
const fairCopy={
  intro:['桥和庙的关系已经找到了。','可如果画卷里只有桥和庙，桥边依然是空的。','这里曾经还有一段更热闹的生活。'],
  photo:['时间表还在。','这些日子提醒你，庙会并不是只存在于过去。','可是，今天的庙会，还是居民记忆里的那个样子吗？']
}
function fairAsset(file){return 'chapters/fair/assets/'+file}
function fairArt(file,label){
  const img=new Image()
  img.src=fairAsset(file)
  img.alt=label
  img.draggable=false
  return img
}

export function registerFair(ctx){
  const {nav}=ctx
  if(Object.hasOwn(fairLabels,nav.node.name)||nav.node.name==='notice'){
    enterFair(ctx)
    return true
  }
  document.addEventListener('next-section',event=>{
    if(event.detail!=='old-street'||nav.node.name!=='summary')return
    nav.node.data.read=true
    nav.checkpoint('fair')
    enterFair(ctx,document.getElementById('wanan'))
  },{signal:nav.signal})
  return false
}

async function enterFair({nav,typing,timing,reduced,scroll},from){
  const {node,signal,later,cleanup}=nav
  const wait=ms=>new Promise(resolve=>later(resolve,reduced()?0:ms))
  const root=document.createElement('div')
  root.id='fair'
  root.innerHTML='<div class="street"></div>'
  const street=root.firstElementChild
  const art=fairArt('street.png','颐浩禅寺与桥边老街')
  const calendar=fairArt('calendar.jpg','庙会时间表原件')
  const images=['2005-1','2005-2','2005-3','2025'].map(n=>fairArt(n+'.jpg',n.slice(0,4)+'年庙会'))
  street.append(art)
  const position={progress:node.data.progress??(['oral','comparison'].includes(node.name)?0:.5)}
  let pan,bar
  function stopPan(){
    if(!pan)return
    nav.node.data.progress=position.progress
    pan.lock()
    pan.dispose()
    pan=null
  }
  cleanup(()=>{stopPan();root.remove()})
  function next(name){
    nav.node.data.read=true
    nav.checkpoint(name,{progress:position.progress})
    root.dataset.stage=name
  }
  function motion(el,frames,duration){
    if(reduced())return Promise.resolve()
    return el.animate(frames,{duration,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'}).finished
  }
  async function leave(el){
    await motion(el,[{opacity:1},{opacity:0}],540)
    el.remove()
  }
  async function speak(panel,lines,read){
    let skip=read||reduced()
    panel.onclick=()=>{skip=true;typing.stop()}
    const rows=lines.map(line=>{
      const p=document.createElement('p')
      for(const ch of line){
        const s=document.createElement('span')
        s.className='waiting'
        s.textContent=ch
        p.append(s)
      }
      panel.append(p)
      return p
    })
    for(const row of rows){
      for(const s of row.children){
        if(signal.aborted)return
        s.className=''
        if(!skip){
          typing.key(s.textContent)
          await wait(timing.character)
        }
      }
      typing.stop()
      if(!skip)await wait(320)
    }
    panel.onclick=null
  }
  async function intro(){
    if(!node.data.read)await wait(1000)
    const panel=document.createElement('section')
    panel.className='fair-intro'
    root.append(panel)
    await speak(panel,fairCopy.intro,node.data.read)
    if(signal.aborted)return
    const hint=document.createElement('small')
    hint.textContent='点击继续'
    panel.append(hint)
    panel.onclick=async()=>{
      panel.onclick=null
      await leave(panel)
      if(signal.aborted)return
      next('notice')
      notice()
    }
  }
  function enablePan(active){
    // The schedule is printed in the source. Match the SVG to its original 2752 × 928 pixels.
    const paper='M1098 337 L1683 337 L1682 845 L1096 845 Z'
    pan=explore(street,art,reduced,active?paper:'',openCalendar,position)
    bar=document.getElementById('panorama-position')
    bar.setAttribute('aria-label','桥头老街横向位置')
    bar.className='fair-position'
    if(!active)return
    const tile=document.createElement('canvas')
    tile.height=62
    tile.width=Math.round(scroll.naturalWidth*46/scroll.naturalHeight)+16
    const ctx=tile.getContext('2d')
    ctx.shadowColor='white'
    ctx.shadowBlur=5
    ctx.drawImage(scroll,8,8,tile.width-16,46)
    street.style.setProperty('--paper-cursor','url("'+tile.toDataURL()+'") '+Math.floor(tile.width/2)+' 10,pointer')
  }
  function notice(){
    root.insertAdjacentHTML('beforeend','<p class="fair-hint">点击查看庙会时间表</p>')
    enablePan(true)
  }
  function openCalendar(){
    if(nav.node.name!=='notice')return
    const bounds=street.querySelector('path').getBoundingClientRect()
    stopPan()
    root.querySelector('.fair-hint').remove()
    next('calendar')
    showPhoto(bounds)
  }
  async function showPhoto(bounds){
    const overlay=document.createElement('div')
    overlay.className='schedule'
    overlay.innerHTML='<div class="flip"><div class="front"></div></div><div class="words" hidden></div>'
    const flip=overlay.firstElementChild
    const words=overlay.lastElementChild
    flip.firstElementChild.append(art.cloneNode())
    flip.append(calendar)
    root.append(overlay)
    if(bounds&&!reduced()){
      overlay.dispatchEvent(new CustomEvent('observation-sound',{detail:'paper-flip',bubbles:true}))
      const box=flip.getBoundingClientRect()
      const dx=bounds.x+bounds.width/2-box.x-box.width/2
      const dy=bounds.y+bounds.height/2-box.y-box.height/2
      const start=bounds.height/box.height
      await motion(flip,[
        {transform:'translate('+dx+'px,'+dy+'px) scale('+start+') rotateY(0deg)'},
        {transform:'translateY(4vh) scale(.88) rotateY(83deg)',offset:.48},
        {transform:'rotateY(180deg)'}
      ],1500)
    }
    if(signal.aborted)return
    words.hidden=false
    await speak(words,fairCopy.photo,nav.node.data.read)
    if(signal.aborted)return
    const hear=document.createElement('button')
    hear.textContent='听听桥边人的记忆'
    overlay.append(hear)
    hear.onclick=async()=>{
      hear.disabled=true
      // Look down the vacant stalls while the photograph recedes.
      position.progress=0
      art.style.transition=reduced()?'none':'object-position 1.1s ease-in-out'
      art.style.objectPosition='0% 50%'
      await leave(overlay)
      if(signal.aborted)return
      await wait(560)
      art.style.transition=''
      next('oral')
      oral()
    }
  }
  function oral(){
    enablePan(false)
    typing.stop()
    interview(root,nav,fairAsset('resident.mp3'),()=>{
      stopPan()
      next('comparison')
      showGallery()
    })
  }
  async function showGallery(){
    await Promise.all(images.map(img=>img.decode()))
    if(!signal.aborted)gallery(root,nav,images,reduced)
  }
  if(!from)document.getElementById('town').hidden=true
  await art.decode()
  if(signal.aborted)return
  document.title='庙会留下的热闹 · 金泽百态图'
  document.body.dataset.chapter='bridge'
  document.body.dataset.phase='fair'
  document.getElementById('town').hidden=true
  root.dataset.stage=node.name
  document.body.append(root)
  art.style.objectPosition=position.progress*100+'% 50%'
  if(from){
    from.style.pointerEvents='none'
    const map=from.querySelector('.relation-map')
    if(map)motion(map,[{opacity:.24},{opacity:.9,offset:.35},{transform:'translateX(-24%) scale(1.16)',opacity:.9}],1700)
    for(const child of from.querySelectorAll('.relation > :not(.relation-map)'))leave(child)
    await motion(root,[
      {transform:'translateX(38%)',opacity:0},
      {transform:'translateX(30%)',opacity:0,offset:.25},
      {transform:'none',opacity:1}
    ],1700)
    if(signal.aborted)return
    from.remove()
  }
  if(node.name==='fair')intro()
  else if(node.name==='notice')notice()
  else if(node.name==='calendar')showPhoto()
  else if(node.name==='oral')oral()
  else showGallery()
}
