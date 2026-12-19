import {mix} from '../../core/sound.js'
// Seconds measured from the supplied captioned recording. Silence keeps the line clear.
const cues=[
  [0,1.3,'一年两次庙会'],
  [2.2,3.7,'阴历三月廿八'],
  [3.8,5.4,'三月二十八'],
  [5.4,7.8,'还有九月重阳节'],
  [8.2,10.1,'哎就是两个节日'],
  [10.3,10.8,'嗯'],
  [10.9,12.5,'庙会以前呢'],
  [12.7,13.9,'人多的不得了'],
  [13.9,16,'活动嘛就是他们买东西啊'],
  [16.2,17.6,'他们烧香啊'],
  [17.6,19.3,'（特地）搭巴士来烧香不得了'],
  [19.3,22.2,'现在这个政府不许了'],
  [22.7,25.1,'大概什么时候开始不许摆摊了'],
  [25.1,26.1,'好几年了'],
  [26.6,27.1,'好几年'],
  [27.1,27.9,'哎'],
  [28.6,30.9,'那个政府领导嘛'],
  [31.9,32.6,'怕出现安全问题'],
  [32.6,35.6,'现在我们应该说就要'],
  [35.6,38.2,'这个这传统留下来'],
  [39,40.23,'对吧庙会']
]
function clockText(seconds){
  const n=Math.floor(seconds)
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
export function interview(root,nav,url,finish,options={}){
  const state=nav.node.data
  const box=document.createElement('div')
  box.className='oral'
  box.innerHTML=`<p class="subtitle"></p>
    <div class="soundbar">
      <span class="speaker"><svg viewBox="0 0 34 28" aria-hidden="true"><path d="M3 11v6M10 6v16M17 2v24M24 8v12M31 12v4"/></svg>金泽居民口述</span>
      <button class="play">播放</button>
      <progress value="0" max="1" aria-label="采访进度"></progress>
      <time></time><button class="restart">重播</button>
    </div>`
  if(options.label)box.querySelector('.speaker').lastChild.textContent=options.label
  box.querySelector('progress').outerHTML=
    '<input aria-label="采访进度" type="range" min="0" max="1" step="0.0001" value="0">'
  const seek=box.querySelector('input')
  seek.insertAdjacentHTML('beforebegin','<button class="rewind" aria-label="后退5秒">−5秒</button>')
  seek.insertAdjacentHTML('afterend','<button class="forward" aria-label="前进5秒">+5秒</button>')
  box.querySelector('.soundbar').insertAdjacentHTML('beforeend','<input class="loudness" aria-label="采访音量" type="range" min="0" max="1" value=".94" step=".01">')
  root.append(box)
  const audio=document.createElement('audio')
  const play=box.querySelector('.play'),bar=box.querySelector('progress,input')
  const text=box.querySelector('p'),time=box.querySelector('time')
  box.append(audio)
  const volume=mix.speech(audio,nav)
  const level=box.querySelector('.loudness')
  level.oninput=()=>volume(+level.value)
  let frame,started=false,completed=false
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
  function sync(){
    const t=audio.currentTime
    options.onTime?.(t)
    const caption=!started&&t===0?'':(options.cues??cues).find(([start,end])=>t>=start&&t<end)?.[2]||''
    if(text.textContent!==caption){
      text.textContent=caption
      if(motion){
        text.getAnimations().forEach(a=>a.cancel())
        text.animate([{opacity:0},{opacity:1}],{duration:145})
      }
    }
    const duration=audio.duration||options.duration||40.23
    volume(level.value*(options.fadeOut?Math.max(0,Math.min(1,(duration-t)/options.fadeOut)):1))
    bar.value=t/duration
    const stamp=clockText(t)+' / '+clockText(duration)
    if(time.textContent!==stamp)time.textContent=stamp
    if(!audio.paused)state.seconds=t
  }
  function tick(){
    sync()
    if(!audio.paused)frame=requestAnimationFrame(tick)
  }
  function stop(){
    cancelAnimationFrame(frame)
    audio.pause()
  }
  nav.cleanup(()=>{
    // Navigation may already have detached the scene. Fade its silent visual only.
    if(motion&&started&&!state.finished){
      const ghost=box.cloneNode(true)
      ghost.querySelector('audio').remove()
      ghost.inert=true
      ghost.classList.add('leaving')
      const host=root.cloneNode(false)
      host.removeAttribute('id')
      host.className='caption-exit'
      host.dataset.origin=root.id
      host.append(ghost)
      document.body.append(host)
      host.animate([{opacity:1},{opacity:0}],{duration:360}).finished.then(()=>host.remove())
    }
    audio.onerror=audio.onended=audio.onloadedmetadata=audio.onplay=audio.onpause=audio.onseeked=null
    stop()
    audio.removeAttribute('src')
    audio.load()
  })
  audio.onerror=()=>{
    if(nav.signal.aborted)return
    stop()
    audio.dispatchEvent(new Event('speech-finished'))
    box.classList.add('playing')
    text.textContent='录音未能载入，请重试。'
    play.textContent='重试'
  }
  audio.onloadedmetadata=()=>{
    if(state.seconds&&!state.finished)audio.currentTime=Math.min(state.seconds,Math.max(0,audio.duration-1))
    sync()
  }
  function seekTo(t){
    if(completed||!Number.isFinite(audio.duration))return
    started=true
    if(options.persistent)state.finished=false
    box.classList.add('playing')
    audio.currentTime=Math.max(0,Math.min(t,audio.duration))
    state.seconds=audio.currentTime
    sync()
    if(t>=audio.duration)finishOnce()
  }
  bar.oninput=()=>seekTo(+bar.value*audio.duration)
  box.querySelector('.rewind').onclick=()=>seekTo(audio.currentTime-5)
  box.querySelector('.forward').onclick=()=>seekTo(audio.currentTime+5)
  audio.onseeked=sync
  audio.onplay=()=>{
    started=true
    box.classList.add('playing')
    play.textContent='暂停'
    cancelAnimationFrame(frame)
    tick()
  }
  audio.onpause=()=>{
    cancelAnimationFrame(frame)
    play.textContent='播放'
    sync()
  }
  audio.onended=finishOnce
  function finishOnce(){
    if(nav.signal.aborted||completed)return
    completed=!options.persistent
    stop()
    audio.dispatchEvent(new Event('speech-finished'))
    state.finished=true
    if(options.persistent)return finish(box)
    box.inert=true
    if(!options.fade){
      box.classList.add('leaving')
      nav.later(()=>box.remove(),450)
    }
    finish(box)
  }
  async function start(replay){
    if(audio.error)audio.load()
    if(replay||state.finished){
      state.finished=false
      audio.currentTime=0
    }
    try{await audio.play()}catch(error){
      if(!nav.signal.aborted&&error.name!=='AbortError')play.textContent='点击播放'
    }
  }
  play.onclick=()=>audio.paused?start(false):stop()
  box.querySelector('.restart').onclick=()=>start(true)
  if(state.finished)play.textContent='再听一次'
  audio.preload='metadata'
  // Local blobs allow seeking on static servers without Range support.
  audio.src=url
  sync()
  if(options.autoplay&&!state.finished)start(false)
  return box
}
