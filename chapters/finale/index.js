import {FinaleLayout} from './layout.js'
import {AncientBook,narrate} from '../../core/book.js'
import {compose,scrollView} from './scroll.js'
import {interview} from '../fair/interview.js'
import {voice} from './cues.js'
import {references} from './references.js'
import {studioFocus} from '../prologue/layout.js'
import {wash} from '../prologue/ink.js'

export const finaleLabels={
  studioEnd:'终章画室',stamping:'三枚印章盖印',flow:'全卷色彩贯通',voice:'最终长卷及采访',
  epilogue:'采访后旁白',insight:'终章感悟',finished:'绘制完成',references:'参考文献'
}
const narration=[
  '农历三月廿八、九月重阳，至今仍有本地老人前往烧香。',
  '对他们而言，桥不仅是通行的场所，也承载着与庙宇、民俗信仰相连的情感记忆。'
]
const thoughts=[
  '此时的你终于明白，画卷最初为什么会显得空洞。',
  '因为画桥容易，画出桥所连接的生活，却很难。',
  '游客看的是桥的“形”，而金泽人守的，是桥庙文化里的“魂”。',
  '古桥本身只是静默的建筑，真正赋予它温度的，是桥边的香火，是水上的航船，是一代代在这里生活、坚守的人。',
  '金泽的魂，不在图纸里，而在这片绵延不绝的人间烟火中。'
]

export function registerFinale(ctx){
  const {nav,memory}=ctx
  const preview=nav.node.data.preview===true&&!!document.getElementById('jump')
  if(Object.hasOwn(finaleLabels,nav.node.name)){
    if(!preview&&memory.count!==3)return false
    enter({...ctx,preview})
    return true
  }
  document.addEventListener('next-section',e=>{
    if(e.detail==='chapter-three-complete'&&memory.count===3)nav.go('hub',{focus:true})
  },{signal:nav.signal})
  return false
}

import {mix} from '../../core/sound.js'
import {state,save} from '../../core/journey.js'

// Detached, single-use plates. Preparing all three layers never awards a memory.
let pendingStudio,recording
function loadRecording(){
  return recording??=fetch(voice.url).then(r=>r.ok?r.blob():null).catch(()=>null)
}
async function prepareStudio(ctx){
  function image(src){
    const img=new Image()
    img.src=src
    return img
  }
  const marks=['temple','water','market'].map(name=>image('chapters/finale/assets/'+name+'.png'))
  const seals=ctx.config.seals.map(item=>image('chapters/prologue/assets/'+item.file))
  const studio=ctx.background.cloneNode()
  const paper=image('chapters/bridge/assets/book.png')
  const [painting]=await Promise.all([compose(ctx,3),
    ...[studio,ctx.frame,paper,...marks,...seals].map(img=>img.decode())])
  return {painting,marks,seals,studio,paper}
}
export function preloadFinale(ctx){
  mix.preloadFinale()
  if(voice.url)loadRecording()
  if(!pendingStudio){
    pendingStudio=prepareStudio(ctx)
    // Failed speculative loads must not prevent retrying on entry.
    pendingStudio.catch(()=>{pendingStudio=null})
  }
  return pendingStudio
}

export async function returnToStudio(ctx,dispose){
  const {nav,reduced,background,atlas,config}=ctx
  const start=performance.now()
  const ink=document.createElement('canvas')
  ink.className='finale-ink'
  document.body.append(ink)
  nav.cleanup(()=>ink.remove())
  try{
    const ready=preloadFinale(ctx)
    if(!reduced()){
      mix.effect('ink')
      const room={firstElementChild:background,maskWidth:400,focusY:()=>studioFocus(innerWidth,innerHeight,config.desk)}
      await wash(ink,ink,room,{drop:0,bloom:320},()=>{},atlas,config.ink)
    }
    const prepared=await ready
    if(nav.signal.aborted)return
    pendingStudio=null
    // Retain the decoded room and the same music session across the checkpoint.
    dispose()
    nav.checkpoint('stamping')
    await enter(ctx,prepared)
    if(!nav.signal.aborted&&!reduced()){
      // Include mask preparation and layout in the same transition budget.
      const duration=Math.max(150,620-(performance.now()-start))
      await ink.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out'}).finished
    }
  }finally{
    ink.remove()
  }
}

async function enter(ctx,prepared){
  const {nav,typing,config,reduced,closedImage,preview,memory}=ctx
  const {signal,node,cleanup}=nav
  const root=document.createElement('div')
  root.id='finale'
  const wait=ms=>new Promise(resolve=>nav.later(resolve,reduced()?0:ms))
  let frame
  cleanup(()=>{cancelAnimationFrame(frame);root.remove()})
  function animate(ms,draw){
    return new Promise(resolve=>{
      const start=performance.now()
      function tick(now){
        if(signal.aborted)return
        const t=reduced()?1:Math.max(0,Math.min(1,(now-start)/ms))
        draw((1-Math.cos(t*Math.PI))/2)
        if(t===1)resolve()
        else frame=requestAnimationFrame(tick)
      }
      tick(start)
    })
  }
  function add(tag,cls,parent=root,text=''){
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    parent.append(el)
    return el
  }
  async function fade(el){
    if(!reduced())await el.animate([{opacity:1},{opacity:0}],{duration:660,fill:'forwards'}).finished
    el.remove()
  }
  function next(name,data={}){
    nav.checkpoint(name,{preview,...data})
    root.dataset.stage=name
  }
  const {studio,painting,marks,seals}=prepared??await prepareStudio(ctx)
  if(signal.aborted)return
  studio.removeAttribute('id')
  studio.hidden=false
  studio.className='studio'
  root.append(studio)
  const panel=AncientBook(add('section','instructions'))
  const copy=['你带着三份记忆，回到了画案前。','将收集到的印章，盖回画卷的留白处。']
  copy.forEach(s=>add('p','',panel,s))
  const tray=add('div','tray',panel)
  const status=add('small','',panel)
  for(const mark of marks)mark.className='imprint'
  const buttons=config.seals.map((item,i)=>{
    const b=add('button','stone',tray)
    b.disabled=true
    const img=seals[i]
    b.append(img)
    img.draggable=false
    add('span','',b,item.label)
    return b
  })
  document.body.dataset.chapter='bridge'
  document.body.dataset.phase='finale'
  document.getElementById('town').hidden=true
  document.title='完成《金泽百态图》'
  root.dataset.stage=node.name
  document.body.append(root)
  const view=scrollView(ctx,root,panel,painting,marks)
  const exhibition=FinaleLayout(root,view,add)
  const cur=document.createElement('canvas')
  cur.width=16+Math.round(46*closedImage.naturalWidth/closedImage.naturalHeight)
  cur.height=62
  const c=cur.getContext('2d')
  c.shadowColor='white'
  c.shadowBlur=6
  c.drawImage(closedImage,8,8,cur.width-16,46)
  tray.style.setProperty('--cursor','url("'+cur.toDataURL()+'") '+Math.floor(cur.width/2)+' 10,pointer')

  let count=(!preview&&['studioEnd','stamping'].includes(node.name)?state.marks:null)??node.data.count??(['studioEnd','stamping'].includes(node.name)?0:3)
  function update(){
    status.textContent='记忆收集 '+(preview?3:memory.count)+'/3　　盖印进度：'+count+'/3'
    marks.forEach((m,i)=>m.hidden=i>=count)
    buttons.forEach((b,i)=>b.disabled=i!==count)
  }
  update()
  buttons.forEach((b,i)=>b.onclick=async()=>{
    if(i!==count||b.disabled)return
    buttons.forEach(item=>item.disabled=true)
    mix.effect('lift')
    const img=b.firstChild,mark=marks[i]
    mark.style.visibility='hidden'
    mark.hidden=false
    const start=img.getBoundingClientRect()
    const target=mark.getBoundingClientRect()
    const x=target.x-start.x+(target.width-start.width)/2
    const y=target.y-start.y+(target.height-start.height)/2
    const k=target.width/start.width
    const over='translate('+x+'px,'+(y-18)+'px) scale('+k*1.14+')'
    const press='translate('+x+'px,'+y+'px) scale('+k+')'
    const lift='translateY(-16px) scale(1.1)'
    const shadow='drop-shadow(0 11px 7px #48250b66)'
    const fly=add('img','flying')
    fly.src=img.src
    Object.assign(fly.style,{left:start.x+'px',top:start.y+'px',width:start.width+'px'})
    img.style.visibility='hidden'
    if(!reduced())await fly.animate([
      {transform:'none'},{transform:lift,filter:shadow,offset:.24},
      {transform:over,filter:shadow,offset:.78},{transform:over,offset:.89},{transform:press}
    ],{duration:1400,easing:'ease-in-out',fill:'forwards'}).finished
    if(signal.aborted)return
    mix.effect('stamp')
    mark.style.visibility=''
    mark.classList.add('appear')
    await wait(190)
    if(!reduced())await fly.animate([{transform:press},{transform:over,filter:shadow,offset:.22},
      {transform:lift,filter:shadow,offset:.8},{transform:'none'}],{duration:990,easing:'ease-in-out',fill:'forwards'}).finished
    if(signal.aborted)return
    fly.remove()
    img.style.visibility=''
    nav.node.data.count=++count
    if(!preview){state.marks=count;save()}
    update()
    if(count===3){
      await wait(500)
      nav.node.data.count=3
      next('flow')
      flow()
    }
  })
  async function flow(){
    for(const mark of marks){
      mark.className='imprint shine'
      await wait(300)
    }
    await fade(panel)
    if(signal.aborted)return
    mix.effect('colour')
    await animate(4500,t=>{
      view.reveal(t)
      if(t>.54&&!root.classList.contains('gallery')){
        root.classList.add('gallery')
        view.transition(true)
        view.show('view')
      }
    })
    view.transition(false)
    next('voice')
    listen()
  }
  async function listen(){
    await wait(1250)
    if(signal.aborted)return
    if(!voice.url)return afterVoice()
    const blob=await loadRecording()
    if(signal.aborted)return
    const url=blob?URL.createObjectURL(blob):voice.url
    if(blob)cleanup(()=>URL.revokeObjectURL(url))
    interview(root,nav,url,async box=>{
      await fade(box)
      if(!signal.aborted)afterVoice()
    },{...voice,label:'金泽居民口述',autoplay:true,fade:true,fadeOut:.32})
  }
  async function afterVoice(){
    await wait(1000)
    if(signal.aborted)return
    next('epilogue')
    reading(false)
  }
  async function reading(last){
    exhibition()
    const paper=add('div','reflection')
    if(!reduced())paper.animate([{opacity:0},{opacity:1}],500)
    const lines=(last?thoughts:narration).map(text=>add('p','waiting',paper,text))
    const button=add('button','waiting',paper,'继续')
    function reveal(){
      lines.forEach(p=>p.className='appear')
      button.className='appear'
      paper.onclick=null
    }
    if(!last)paper.onclick=reveal
    button.onclick=async e=>{
      e.stopPropagation()
      button.disabled=true
      await fade(paper)
      if(signal.aborted)return
      if(!last){
        next('insight')
        return reading(true)
      }
      await wait(450)
      await view.roll(animate,wait)
      if(signal.aborted)return
      next('finished')
      complete()
    }
    if(last){
      await narrate(paper,lines,{nav,typing,reduced})
      if(!signal.aborted)button.className='appear'
      return
    }
    for(const p of lines){
      if(!paper.onclick)return
      p.className='appear'
      await wait(1300)
    }
    reveal()
  }
  function complete(){
    exhibition()
    const footer=add('footer','appear')
    add('p','maxim',footer,'长卷至此绘成，桥上的故事仍在继续。')
    add('button','again',footer,'重新游览').onclick=()=>{
      const dialog=add('dialog','confirm')
      add('p','',dialog,'确定重新游览？本轮探索与记忆进度将清空。')
      add('button','',dialog,'取消').onclick=()=>dialog.close()
      add('button','',dialog,'确认').onclick=()=>{
        memory.reset()
        nav.restart()
      }
      dialog.onclose=()=>dialog.remove()
      dialog.showModal()
    }
    add('button','sources',footer,'参考文献').onclick=()=>bibliography()
    add('small','ai-credit',footer,'本作品部分视觉素材与内容制作借助人工智能工具辅助完成。')
  }
  function bibliography(){
    const dialog=add('dialog','bibliography')
    const close=add('button','dismiss',dialog,'关闭')
    add('h2','',dialog,'参考文献')
    const list=add('div','list',dialog)
    for(const [category,items] of Object.entries(references)){
      add('h3','',list,category)
      if(!items.length)add('p','',list,'待补充')
      for(const [name,url] of items){
        const a=add('a','',list,name)
        a.href=url
        a.target='_blank'
        a.rel='noopener noreferrer'
      }
    }
    close.onclick=add('button','',dialog,'返回').onclick=()=>dialog.close()
    dialog.onclose=()=>{dialog.remove();root.dataset.stage='finished'}
    dialog.showModal()
  }
  if(['studioEnd','stamping','flow'].includes(node.name)){
    view.reveal(0)
    if(node.name==='studioEnd'&&count<3)next('stamping',{count})
    if(node.name==='flow'||count===3)flow()
    return
  }
  panel.remove()
  root.classList.add('gallery')
  view.show(node.name==='voice'?'view':'final')
  if(node.name==='voice')listen()
  else if(['epilogue','insight'].includes(node.name))reading(node.name==='insight')
  else{
    complete()
    if(node.name==='references')bibliography()
  }
}
