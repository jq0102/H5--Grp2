import {explore} from '../bridge/panorama.js'
import {wash} from '../prologue/ink.js'
import {interview} from '../fair/interview.js'
import {art,painting,temple} from './painting.js'
import {cues} from './cues.js'

export const restoreLabels={damaged:'破损长卷',abbot:'住持采访',repair:'局部赋彩',unlock:'桥庙记忆解锁'}
const duration={repair:1900,colouring:3000,life:2200,gleam:1100}
const discovery=['画卷上的桥连着庙，但庙宇的轮廓却残缺不全。','你发现，变化的不只是庙会的热闹程度。','那些曾与古桥相连的庙宇，也经历了漫长的变化。']
const reflection=['看着眼前的画卷，你忽然明白了金泽的“桥庙双生”。','在这里，桥是过河的路，庙是祈福的去处。','而古桥连着的庙，把往日的香客、集市和念想，全都聚在了桥头。','桥不再只是石头，庙也不再只是建筑。']

export function registerRestore(ctx){
  const {nav}=ctx
  if(Object.hasOwn(restoreLabels,nav.node.name)){
    enter(ctx)
    return true
  }
  document.addEventListener('next-section',event=>{
    if(event.detail!=='restore-scroll'||nav.node.name!=='comparison')return
    nav.checkpoint('damaged')
    enter(ctx,document.getElementById('fair'))
  },{signal:nav.signal})
  return false
}

// Use a viewport crop as the destination of the existing prologue ink effect.
async function returnToScroll(root,canvas,{atlas,ink,timing}){
  const preview=document.createElement('canvas')
  preview.naturalWidth=preview.width=innerWidth
  preview.naturalHeight=preview.height=innerHeight
  const h=Math.max(innerHeight,innerWidth/3)
  preview.getContext('2d').drawImage(canvas,0,(innerHeight-h)/2,h*3,h)
  const overlay=document.createElement('canvas')
  overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:9'
  root.append(overlay)
  await wash(overlay,overlay,{firstElementChild:preview},{...timing,drop:0,bloom:1700},()=>{},atlas,ink)
  overlay.remove()
}

async function enter(ctx,from){
  const {nav,line,memory,scroll,reduced,seal,typing,timing}=ctx
  const {signal,node,cleanup}=nav
  const wait=ms=>new Promise(resolve=>nav.later(resolve,reduced()?0:ms))
  const root=document.createElement('div')
  root.id='restore'
  root.innerHTML='<div class="roll"><canvas aria-label="金泽长卷"></canvas></div>'
  const roll=root.firstChild,canvas=roll.firstChild
  const position={progress:node.data.progress??0}
  let pan,frame
  function lock(){
    pan?.lock()
    pan?.dispose()
    pan=null
  }
  cleanup(()=>{lock();cancelAnimationFrame(frame);root.remove()})
  function next(name){
    nav.node.data.progress=position.progress
    nav.checkpoint(name,{progress:position.progress})
    root.dataset.stage=name
  }
  function add(tag,cls,text=''){
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    root.append(el)
    return el
  }
  async function fade(el){
    if(!reduced())await el.animate([{opacity:1},{opacity:0}],{duration:650,fill:'forwards'}).finished
    el.remove()
  }
  async function speak(panel,lines){
    let skip=reduced()
    panel.onclick=()=>{skip=true;typing.stop()}
    const rows=lines.map(text=>{
      const row=document.createElement('p')
      for(const char of text){
        const span=document.createElement('span')
        span.className='waiting'
        span.textContent=char
        row.append(span)
      }
      panel.append(row)
      return row
    })
    for(const row of rows){
      for(const ch of row.children){
        if(signal.aborted)return
        ch.className=''
        if(!skip){
          typing.key(ch.textContent)
          await wait(timing.character)
        }
      }
      typing.stop()
      if(!skip)await wait(320)
    }
    panel.onclick=null
  }
  function browse(active=false){
    lock()
    pan=explore(roll,canvas,reduced,active?temple:'',inspect,position)
    document.getElementById('panorama-position').setAttribute('aria-label','长卷横向位置')
  }
  async function exploreDamage(){
    const cursor=document.createElement('canvas')
    cursor.height=62
    cursor.width=Math.round(scroll.naturalWidth*46/scroll.naturalHeight)+16
    const c=cursor.getContext('2d')
    c.shadowColor='white'
    c.shadowBlur=5
    c.drawImage(scroll,8,8,cursor.width-16,46)
    roll.style.setProperty('--cursor','url("'+cursor.toDataURL()+'") '+Math.floor(cursor.width/2)+' 10,pointer')
    browse(true)
    await wait(1000)
    if(nav.node.name!=='damaged'||signal.aborted||!pan)return
    roll.classList.add('seeking')
    add('p','hint','仔细看看长卷，那些与桥相连的庙宇似乎还有未完成的地方。')
  }
  async function inspect(){
    if(!pan||nav.node.name!=='damaged')return
    lock()
    roll.classList.remove('seeking')
    root.querySelector('.hint')?.remove()
    const panel=add('section','discovery')
    await speak(panel,discovery)
    await wait(1450)
    await fade(panel)
    if(signal.aborted)return
    next('abbot')
    listen()
  }
  async function listen(){
    typing.stop()
    // A local blob also permits seeking on static servers without byte ranges.
    const source='chapters/restore/assets/abbot.mp3'
    const [recording,...photos]=await Promise.all([
      fetch(source,{signal}).then(r=>r.ok?r.blob():null).catch(()=>null),
      ...['old.jpg','rebuilt.jpg','festival.jpg'].map(art)
    ])
    if(signal.aborted)return
    roll.classList.add('dim')
    const frames=photos.map((img,i)=>{
      const figure=add('figure','record')
      const caption=document.createElement('figcaption')
      caption.textContent=(i?'重建后的颐浩禅寺':'昔日颐浩禅寺')+'　图片来源：青浦档案'
      figure.append(img,caption)
      return figure
    })
    let current=-1
    function onTime(t){
      const index=t<22?-1:t<33.8?0:t<42.1?1:2
      if(index===current)return
      current=index
      frames.forEach((el,i)=>el.classList.toggle('shown',i===index))
    }
    const url=recording?URL.createObjectURL(recording):source
    if(recording)cleanup(()=>URL.revokeObjectURL(url))
    interview(root,nav,url,async box=>{
      await Promise.all([box,...frames].map(el=>el===box||el.classList.contains('shown')?fade(el):el.remove()))
      if(signal.aborted)return
      roll.classList.remove('dim')
      next('repair')
      repair()
    },{label:'颐浩庙住持口述',cues,duration:48.51,seekable:true,onTime,fade:true})
  }
  function animate(ms,draw){
    return new Promise(resolve=>{
      const start=performance.now()
      function tick(now){
        if(signal.aborted)return
        const t=reduced()?1:Math.min(1,(now-start)/ms)
        draw(t*t*(3-2*t))
        if(t===1)resolve()
        else frame=requestAnimationFrame(tick)
      }
      tick(start)
    })
  }
  async function repair(){
    if(nav.node.data.done){
      browse()
      const resume=add('button','resume','点击继续')
      resume.onclick=()=>{resume.remove();finish()}
      return
    }
    const initial=position.progress
    await animate(800,t=>{
      position.progress=initial*(1-t)
      canvas.style.objectPosition=position.progress*100+'% 50%'
    })
    const progress={repair:0,colouring:0,life:0,gleam:0}
    for(const key of Object.keys(progress)){
      await animate(duration[key],t=>{
        progress[key]=t
        paint(progress)
      })
      if(key==='repair')await wait(500)
    }
    nav.node.data.done=true
    browse()
    await wait(2000)
    if(!signal.aborted)finish()
  }
  function finish(){
    next('unlock')
    unlock()
  }
  async function unlock(){
    if(!pan)browse()
    const panel=add('section','reward')
    const badge=document.createElement('div')
    badge.className='award waiting'
    badge.innerHTML='<strong>【桥庙记忆已解锁】</strong><p></p><p>你找到了桥和庙的关系，也看见了桥边曾经聚集的生活。</p><button>继续采风</button>'
    const stamp=new Image()
    stamp.src=seal.src
    stamp.alt='桥庙记忆'
    badge.prepend(stamp)
    const reading=speak(panel,reflection)
    panel.append(badge)
    await reading
    if(signal.aborted)return
    if(memory.trigger('temple')){
      seal.parentElement.classList.remove('locked')
      seal.parentElement.setAttribute('aria-label','桥庙记忆已收集')
      document.querySelector('#memories output').textContent=memory.count+'/3'
      root.dispatchEvent(new CustomEvent('observation-sound',{detail:'memory-unlock',bubbles:true}))
    }
    badge.querySelector('p').textContent='记忆进度：'+memory.count+'/3'
    badge.classList.remove('waiting')
    const button=badge.querySelector('button')
    button.disabled=true
    await wait(1900)
    button.disabled=false
    button.onclick=()=>button.dispatchEvent(new CustomEvent('next-section',{detail:'chapter-two',bubbles:true}))
  }

  if(from)from.inert=true
  const paint=await painting(canvas,line,memory,0)
  if(signal.aborted)return
  const restored=node.name==='unlock'||node.data.done
  paint(restored?undefined:{repair:0})
  canvas.style.objectPosition=position.progress*100+'% 50%'
  document.body.dataset.chapter='bridge'
  document.body.dataset.phase='restore'
  document.title='解锁桥庙记忆 · 金泽百态图'
  document.getElementById('town').hidden=true
  root.dataset.stage=node.name
  document.body.append(root)
  if(from){
    roll.hidden=true
    if(!reduced())await Promise.all([fade(from.querySelector('.comparison')),returnToScroll(root,canvas,ctx)])
    if(signal.aborted)return
    from.remove()
    roll.hidden=false
  }
  const stages={damaged:exploreDamage,abbot:listen,repair,unlock}
  stages[node.name]()
}
