import {AncientBook,narrate,paragraphs} from '../../core/book.js'
import {explore} from '../bridge/panorama.js?v=bridge-tap-1'
import {interview} from './interview.js'
import {gallery,enlargePhoto} from './gallery.js'

export const fairLabels={
  fair:'颐浩庙前场景',calendar:'庙会时间表',oral:'居民采访',comparison:'庙会今昔照片对照'
}
const fairCopy={
  intro:['桥和庙的关系已经找到了。','可如果画卷里只有桥和庙，桥边依然是空的。','这里曾经还有一段更热闹的生活。'],
  photo:['时间表还在。\n这些日子提醒你，庙会并不是只存在于过去。','可是，今天的庙会，\n还是居民记忆里的那个样子吗？']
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
  return false
}

async function enterFair({nav,typing,timing,reduced,scroll},from){
  const {node,signal,cleanup}=nav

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
  function speak(panel,lines,read){
    if(panel.matches('.fair-intro,.discovery'))AncientBook(panel)
    return narrate(panel,paragraphs(panel,lines),{nav,typing,timing,reduced,read})
  }
  async function intro(){
    if(!node.data.read&&!reduced()){
      await motion(street,[{opacity:.5,transform:'translateX(2%) scale(1.05)'},{opacity:1,transform:'none'}],530)
      if(signal.aborted)return
    }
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
    overlay.innerHTML=`<figure><div class="print"><div class="flip"><div class="front"></div></div></div>
      <figcaption>颐浩禅寺 · 2026年法会时间安排表</figcaption></figure>
      <div class="account"><div class="words"></div><div class="recording"></div></div>`
    const flip=overlay.querySelector('.flip')
    const words=overlay.querySelector('.words')
    const recording=overlay.querySelector('.recording')
    const file=fairAsset('resident.mp3')
    const load=fetch(file,{signal}).then(r=>r.ok?r.blob():null).catch(()=>null)
    flip.firstElementChild.append(art.cloneNode())
    flip.append(calendar)
    // Reserve the final geometry before the photo flip and narration.
    const rows=paragraphs(words,fairCopy.photo)
    words.style.visibility='hidden'
    words.style.whiteSpace='pre-line'
    recording.innerHTML='<h2>听听桥边人的记忆</h2>'
    const box=interview(root,nav,null,ready,{persistent:true})
    recording.append(box)
    const heading=recording.querySelector('h2')
    heading.prepend(box.querySelector('.speaker svg'))
    box.querySelector('.speaker').remove()
    box.querySelector('.loudness').remove()
    const seek=box.querySelector('input')
    const wave=document.createElement('div')
    wave.className='wave'
    seek.before(wave)
    wave.append(seek)
    // Relative RMS amplitude of 64 equal intervals of resident.mp3.
    const levels=[80, 55, 24, 85, 95, 56, 82, 52, 77, 73, 68, 72, 32, 54, 62, 57, 29, 67, 34, 60, 30, 41, 84, 72, 59, 56, 65, 49, 64, 61, 52, 50, 34, 31, 39, 27, 44, 51, 33, 31, 61, 49, 34, 57, 28, 51, 67, 52, 78, 50, 62, 60, 53, 24, 44, 70, 57, 64, 45, 51, 56, 37, 52, 63]
    for(const level of levels){
      const bar=document.createElement('i')
      bar.style.height=level+'%'
      wave.append(bar)
    }
    const audio=box.querySelector('audio')
    const syncWave=()=>{
      const index=Math.floor(+seek.value*levels.length)
      wave.querySelectorAll('i').forEach((bar,i)=>{
        bar.classList.toggle('heard',i<index)
        bar.classList.toggle('current',i===index)
      })
      box.classList.toggle('running',!audio.paused)
    }
    for(const event of ['play','pause','seeked','timeupdate','ended'])audio.addEventListener(event,syncWave)
    seek.addEventListener('input',syncWave)
    syncWave()
    const controls=box.querySelector('.soundbar')
    heading.style.visibility=controls.style.visibility='hidden'
    root.append(overlay)
    // Frame the temple gate behind the photo without changing the saved pan position.
    if(bounds&&!reduced())art.style.transition='object-position 1.1s ease-in-out'
    art.style.objectPosition='50% 50%'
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
    calendar.onclick=()=>enlargePhoto(root,calendar)
    words.style.visibility=''
    await narrate(words,rows,{nav,typing,timing,reduced,read:nav.node.data.read||node.name==='oral'})
    if(signal.aborted)return
    typing.stop()
    const blob=await load
    if(signal.aborted)return
    const url=blob?URL.createObjectURL(blob):file
    if(blob)cleanup(()=>URL.revokeObjectURL(url))
    audio.src=url
    heading.style.visibility=controls.style.visibility=''
    if(nav.node.data.finished||nav.node.data.heard)ready()
    function ready(){
      nav.node.data.heard=true
      if(recording.querySelector('.compare-next'))return
      const button=document.createElement('button')
      button.className='compare-next'
      button.textContent='查看庙会今昔照片'
      recording.append(button)
      button.onclick=async()=>{
        button.disabled=true
        box.querySelector('audio').pause()
        overlay.inert=true
        await leave(overlay)
        if(signal.aborted)return
        next('comparison')
        showGallery()
      }
    }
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
  else if(node.name==='calendar'||node.name==='oral')showPhoto()
  else showGallery()
}
