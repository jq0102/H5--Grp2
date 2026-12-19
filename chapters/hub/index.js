import {chapters,memory,state,save} from '../../core/journey.js'
import {painting} from '../restore/painting.js'
import {explore} from '../bridge/panorama.js'
import {openingEase} from '../prologue/opening.js'
import {config} from '../prologue/config.js'
import {mix} from '../../core/sound.js'

export async function hub(nav,line,reduced,ink){
  const root=document.createElement('main')
  root.id='hub'
  const chapter=chapters.find(c=>!c.sections.length||c.sections.some(s=>!state.done.includes(s.id)))
  const sections=chapters.flatMap(c=>c.sections)
  if(!chapter&&memory.count===3)sections.push({id:'studioEnd',name:'终章 · 完成画卷',x:1940,y:390})
  const active=chapter?chapter.sections.find(s=>!state.done.includes(s.id)):sections.find(s=>s.id==='studioEnd')
  root.innerHTML='<header>桥渡时光 · 金泽百态图　<b></b></header><div class="land"><canvas></canvas></div><footer><span></span><small>左右拖动画卷，点击朱砂色入口</small></footer>'
  root.querySelector('b').textContent=chapter?.seal||'终章'
  root.querySelector('span').textContent='小节进度　'+state.done.length+' / '+chapters.flatMap(c=>c.sections).length
  if(!active)root.querySelector('small').textContent='可点击已完成的小节回顾'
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
  nav.cleanup(()=>{observer.disconnect();view.lock();view.dispose();root.remove()})
  if(ink){
    if(!state.opened)land.style.clipPath='inset(0 100% 0 0)'
    await ink.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-out'}).finished
    ink.hidden=true
    if(nav.signal.aborted)return
  }
  if(!state.opened){
    state.opened=true
    save()
    if(!reduced()){
      mix.effect('unroll')
      const edge=document.createElement('i')
      land.append(edge)
      const shaft=new Image()
      shaft.src='chapters/prologue/assets/'+config.frame.file
      edge.append(shaft)
      bar.disabled=true
      land.inert=true
      root.querySelector('footer').style.visibility='hidden'
      const start=performance.now()
      await new Promise(resolve=>{
        function reveal(now){
          if(nav.signal.aborted)return resolve()
          const t=Math.min(1,Math.max(0,(now-start)/config.timing.unroll))
          const width=openingEase(t)*100
          edge.style.left=width+'%'
          land.style.clipPath='inset(0 '+(100-width)+'% 0 0)'
          if(t<1)requestAnimationFrame(reveal)
          else resolve()
        }
        reveal(start)
      })
      land.style.clipPath=''
      root.querySelector('footer').style.visibility=''
      if(nav.signal.aborted)return
      edge.remove()
      bar.disabled=false
      land.inert=false
    }
  }
  for(const s of sections){
    const b=document.createElement('button')
    b.style.left=s.x/21.72+'%'
    b.style.top=s.y/7.24+'%'
    const done=state.done.includes(s.id)
    b.className=done?'done':s===active?'active':'locked'
    b.disabled=!done&&s!==active
    b.textContent=(done?'✓ ':'')+s.name
    b.onclick=()=>{if(!b.disabled)nav.go(s.id)}
    anchors.append(b)
  }
  if(active&&nav.node.data.focus){
    nav.node.data.focus=false
    const x=active.x/2172*overlay.clientWidth-Number(bar.value)
    if(x<100||x>land.clientWidth-100){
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
