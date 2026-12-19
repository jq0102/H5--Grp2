import {finaleLabels,registerFinale,preloadFinale} from '../finale/index.js'
import {restoreLabels,registerRestore} from '../restore/index.js'

import {fairLabels,registerFair} from '../fair/index.js'
import {mapLabels} from '../wanan/index.js'
import {navigation} from '../../core/navigation.js'
import {arrival,enterBridge} from '../bridge/index.js?v=bridge-tap-1'

import {hub} from '../hub/index.js'
import {partners} from '../partners.js'
import {state,dev,memory,restoreProgress,chapters,registerChapter,award,complete} from '../../core/journey.js'
import {mix} from '../../core/sound.js'

import {config} from './config.js'
import {wash} from './ink.js'

// Team-owned chapter adapters register before hydration.
for(const chapter of partners)registerChapter(chapter)
restoreProgress()
const assets='chapters/prologue/assets/'
const typing=mix.typing

const template=[...document.body.children].filter(e=>e.tagName!=='SCRIPT')
const title=document.title
const labels={start:'序章',hub:'长卷探索',panorama:'金泽古镇全景',board:'桥边近景',search:'寻访烟火',temple:'发现庙宇',book:'古书资料页',...mapLabels,...fairLabels,...restoreLabels,...finaleLabels}
for(const chapter of partners){
  for(const section of chapter.sections)labels[section.id]=section.name
  Object.assign(labels,chapter.labels)
}
mix.install()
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
  paper()
  const panorama=place(town,arrival.panorama)
  const near=place(town,arrival.near)
  near.hidden=true
  const atlas=place(document.body,assets+config.ink.file)
  atlas.hidden=true

  const finaleContext={nav,typing,reduced,memory,line,closedImage,frame,background,atlas,config}

  // Run synchronously in the first user gesture, before the opening animation.
  room.addEventListener('click',typing.unlock,{capture:true,once:true})

  async function open(){
    await Promise.all(pending)
    if(signal.aborted)return
    if(node.name!=='start')return bridge()
    phase('intro')
    room.hidden=true
    panel.hidden=false
    button.disabled=false
    if(!dev&&state.done.length){
      button.textContent='继续采风 →'
      get('#guide small').textContent='已保存进度 · 记忆 '+memory.count+'/3'
      const restart=document.createElement('button')
      restart.textContent='重新游览'
      restart.onclick=nav.confirmRestart
      button.after(restart)
    }
    button.onclick=async()=>{
      for(const action of panel.querySelectorAll('button'))action.disabled=true
      if(reduced())return nav.go('hub')
      ink.style.zIndex=55
      document.body.classList.add('opening-hub')
      cleanup(()=>document.body.classList.remove('opening-hub'))
      await wash(ink,panel,null,timing,id=>{if(id==='spread')mix.effect('ink')},atlas,config.ink)
      if(signal.aborted)return
      checkpoint('hub')
      background.hidden=panel.hidden=true
      document.body.style.background='#f7ead4'
      phase('hub')
      await hub(finaleContext,ink)
      document.body.classList.remove('opening-hub')
    }
  }
  async function bridge(){

    background.hidden=room.hidden=panel.hidden=ink.hidden=true
    town.hidden=false
    document.body.style.background='#efe5cb'
    phase('bridge')
    document.title='桥渡时光：金泽百态图 · 金泽古镇'
    if(node.name==='hub'){
      town.hidden=true
      phase('hub')
      return hub(finaleContext)
    }
    const partner=chapters.slice(1).find(ch=>ch.sections.some(s=>s.id===node.name)||ch.nodes?.includes(node.name))
    if(node.name==='marketSeal')preloadFinale(finaleContext)
    if(partner){
      town.hidden=true
      return partner.enter({nav,typing,timing,reduced,memory,mix,audio:partner.audio,
        award:()=>award(partner.id),finish:()=>complete(nav)})
    }
    if(registerFinale(finaleContext))return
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
