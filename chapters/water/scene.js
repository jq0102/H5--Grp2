import {explore} from '../bridge/panorama.js?v=bridge-tap-1'
import {painting} from '../restore/painting.js'
import {interview} from '../fair/interview.js'
import {soundscape} from './audio.js'
import {AncientBook,narrate,paragraphs} from '../../core/book.js'
import {config} from '../prologue/config.js'
import {image} from './layers.js'

export function add(host,tag,cls,text=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  host.append(el)
  return el
}

const styles=new Map()
function style(chapter){
  if(!styles.has(chapter))styles.set(chapter,new Promise((resolve,reject)=>{
    const link=document.createElement('link')
    link.rel='stylesheet'
    link.href='chapters/'+chapter+'/style.css'
    link.onload=resolve
    link.onerror=()=>{
      styles.delete(chapter)
      link.remove()
      reject(Error(link.href))
    }
    document.head.append(link)
  }))
  return styles.get(chapter)
}

export function scene(ctx,chapter,title,render){
  const {nav,typing,reduced}=ctx
  const {node,cleanup,signal}=nav
  const ready=Promise.all([style('water'),style(chapter)])
  document.body.dataset.chapter='bridge'
  document.body.dataset.phase=chapter
  document.title=title+' · 金泽百态图'
  document.getElementById('town').hidden=true
  const root=add(document.body,'div','journey')
  root.hidden=true
  root.id=chapter
  root.dataset.chapter=chapter
  root.dataset.stage=node.name
  const assets='chapters/'+chapter+'/assets/'
  cleanup(()=>root.remove())
  const sound=soundscape({nav,assets})
  const wait=ms=>new Promise(resolve=>nav.later(resolve,reduced()?0:ms))
  const play=(ms,draw)=>new Promise(resolve=>{
    const start=performance.now()
    let id
    function tick(now){
      if(signal.aborted)return
      const t=reduced()?1:Math.max(0,Math.min(1,(now-start)/ms))
      draw(.5-.5*Math.cos(Math.PI*t))
      if(t===1)resolve()
      else id=requestAnimationFrame(tick)
    }
    cleanup(()=>cancelAnimationFrame(id))
    tick(start)
  })
  function write(panel,lines,done){
    panel.classList.add('typing')
    narrate(panel,paragraphs(panel,lines),{nav,typing,reduced}).then(()=>{
      if(signal.aborted)return
      panel.classList.remove('typing')
      done?.()
    }).catch(fail)
    return ()=>{if(panel.classList.contains('typing'))panel.click()}
  }
  function panel(lines,action,click,cls=''){
    const paper=AncientBook(add(root,'section','note '+cls))
    const button=action?document.createElement('button'):null
    if(button){
      button.textContent=action
      button.className='advance waiting'
      button.disabled=true
      button.onclick=click
    }
    write(paper,lines,()=>{
      if(button){
        button.disabled=false
        button.classList.remove('waiting')
      }
    })
    if(button)paper.append(button)
    return paper
  }
  function fail(error){
    if(signal.aborted)return
    root.hidden=false
    console.error(error)
    const notice=add(root,'section','notice','素材加载失败，请重试。')
    add(notice,'button','','重试').onclick=()=>nav.go(nav.node.name,nav.node.data)
  }
  const state={...ctx,assets,root,chapter,node,sound,play,wait,write,panel,fail}
  ready.then(()=>{
    if(signal.aborted)return
    root.hidden=false
    return render(state)
  }).catch(fail)
}

// One SVG in native image coordinates. The existing panorama controller handles
// capture, drag threshold, resize and inertia for canvas and illustration alike.
export function browse(ctx,view,plate,progress,target,action){
  const {nav,reduced,node}=ctx
  node.data.progress??=progress
  let pan
  function stop(){
    pan?.lock()
    pan?.dispose()
    pan=null
  }
  function tap(){
    if(!pan||!target||nav.signal.aborted)return
    stop()
    ctx.typing.stop()
    Promise.resolve(action()).catch(ctx.fail)
  }
  pan=explore(view,plate,reduced,target?.path||'',tap,node.data)
  nav.cleanup(stop)
  const bar=document.getElementById('panorama-position')
  bar.setAttribute('aria-label','横向浏览画面')
  if(!target)return
  const svg=view.querySelector('svg')
  svg.removeAttribute('aria-hidden')
  const path=svg.firstChild
  path.setAttribute('tabindex','0')
  path.setAttribute('role','button')
  path.setAttribute('aria-label',target.label)
  path.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();tap()}
  }
  const beacon=document.createElementNS(svg.namespaceURI,'g')
  beacon.setAttribute('transform','translate('+target.at.join(' ')+')')
  beacon.innerHTML='<circle r="23"/><circle r="12"/><circle r="5"/>'
  svg.append(beacon)
}

export async function roll(ctx,position,target,tap,preview=-1){
  const view=add(ctx.root,'div','land')
  const canvas=add(view,'canvas','plate')
  canvas.setAttribute('aria-label','金泽百态图长卷')
  const line=await image('chapters/prologue/assets/'+config.line.file)
  if(ctx.nav.signal.aborted)return
  const draw=await painting(canvas,line,ctx.memory,preview)
  if(ctx.nav.signal.aborted)return
  draw(preview<0?undefined:{t:0})
  if(preview<0)browse(ctx,view,canvas,position,target,tap)
  else canvas.style.objectPosition=position*100+'% 50%'
  return {view,canvas,draw}
}

export async function restore(ctx,index,next){
  const {nav,node,play,root,memory,mix}=ctx
  const position=index===1?.52:.98
  // A developer jump can miss a prerequisite. Never grant a seal out of order.
  if(memory.count<index){
    ctx.panel(['请先收集'+config.seals[memory.count].label+'，再补全画卷。'],
      '回到长卷',()=>nav.go('hub',{focus:true}))
    return
  }
  const complete=memory.count>index
  const scroll=await roll(ctx,position,null,null,complete?-1:index)
  if(nav.signal.aborted)return
  if(!complete){
    if(index===1)add(root,'div','ripples')
    await play(4200,t=>scroll.draw({t}))
    if(nav.signal.aborted)return
    if(ctx.award()){
      const stamp=document.querySelectorAll('#memories li')[index]
      stamp.classList.remove('locked')
      stamp.setAttribute('aria-label',config.seals[index].label+'已收集')
      document.querySelector('#memories output').textContent=memory.count+'/3'
      mix.effect('memory-unlock')
    }
    browse(ctx,scroll.view,scroll.canvas,position)
    await ctx.wait(1000)
  }
  if(nav.signal.aborted)return
  const button=add(root,'button','review','查看'+config.seals[index].label)
  function reveal(){
    button.hidden=true
    const award=ctx.panel(next.lines,next.action,ctx.finish,'prize')
    const heading=document.createElement('strong')
    heading.textContent='【'+config.seals[index].label+'已解锁】'
    const mark=document.querySelectorAll('#memories img')[index].cloneNode()
    mark.alt=config.seals[index].label
    const count=document.createElement('p')
    count.textContent='记忆进度：'+memory.count+'/3'
    award.prepend(mark,heading,count)
    add(award,'button','inspect','再看看画卷').onclick=e=>{
      e.stopPropagation()
      award.click()
      award.remove()
      button.hidden=false
    }
    if(next.photos)next.photos(award)
  }
  button.onclick=reveal
  if(!node.data.reviewed)reveal()
  node.data.reviewed=true
}

export function gallery(ctx,parent,photos){
  const box=add(parent,'figure','photos')
  const frame=add(box,'div','print')
  const img=add(frame,'img','')
  const caption=add(box,'figcaption','')
  const prev=add(caption,'button','plain','‹')
  prev.setAttribute('aria-label','上一张照片')
  const name=add(caption,'span','')
  const next=add(caption,'button','plain','›')
  next.setAttribute('aria-label','下一张照片')
  const {data}=ctx.nav.node
  let current
  function show(i){
    if(current===i)return
    current=data.photo=i
    const [n,title]=photos[i]
    img.alt=title
    img.src=ctx.assets+n+'.jpg'
    name.textContent=title+'　'+(i+1)+' / '+photos.length
    if(!ctx.reduced())img.animate([{opacity:.15},{opacity:1}],{duration:460})
  }
  box.onclick=e=>e.stopPropagation()
  function move(delta){
    ctx.mix.effect('photo')
    show((current+delta+photos.length)%photos.length)
  }
  prev.onclick=()=>move(-1)
  next.onclick=()=>move(1)
  img.onclick=next.onclick
  show(photos[data.photo]?data.photo:0)
  return {box,show}
}

export async function recording(ctx,name){
  const {nav,assets}=ctx
  const src=assets+name+'.mp3'
  // A blob keeps seeking available even on simple static hosts without ranges.
  const r=await fetch(src,{signal:nav.signal})
  if(!r.ok)throw Error(src)
  const blob=await r.blob()
  if(nav.signal.aborted)return
  const url=URL.createObjectURL(blob)
  nav.cleanup(()=>URL.revokeObjectURL(url))
  return url
}

// The shared player completes once. Give each replay its own cleanup scope,
// retaining the scene, the recorded URL and the same navigation checkpoint.
export function player(ctx,url,{onPlay,...options},done){
  const {nav,root,sound}=ctx
  const {data}=nav.node
  let controller,box
  nav.cleanup(()=>controller.abort())
  function finish(){
    data.finished=true
    data.seconds=0
    controller.abort()
    box.remove()
    mount()
    done?.()
  }
  function mount(){
    controller=new AbortController()
    const {signal}=controller
    const cleanup=fn=>signal.addEventListener('abort',fn,{once:true})
    box=interview(root,{node:nav.node,signal,cleanup},url,finish,{...options,fade:true})
    const audio=box.querySelector('audio')
    sound.voice(audio,signal)
    if(onPlay)audio.addEventListener('play',onPlay,{signal})
  }
  mount()
  return finish
}
