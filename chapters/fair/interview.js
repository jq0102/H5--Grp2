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
  if(options.seekable)box.querySelector('progress').outerHTML=
    '<input aria-label="采访进度" type="range" min="0" max="1" step="0.0001" value="0">'
  root.append(box)
  const audio=document.createElement('audio')
  const play=box.querySelector('.play'),bar=box.querySelector('progress,input')
  const text=box.querySelector('p'),time=box.querySelector('time')
  box.append(audio)
  let frame
  function sync(){
    const t=audio.currentTime
    options.onTime?.(t)
    const caption=options.seekable&&audio.paused&&t===0?'':(options.cues??cues).find(([start,end])=>t>=start&&t<end)?.[2]||''
    if(text.textContent!==caption)text.textContent=caption
    const duration=audio.duration||options.duration||40.23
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
    audio.onended=audio.onloadedmetadata=audio.onplay=audio.onpause=audio.onseeked=null
    stop()
    audio.removeAttribute('src')
    audio.load()
  })
  audio.onloadedmetadata=()=>{
    if(state.seconds&&!state.finished)audio.currentTime=state.seconds
    sync()
  }
  if(options.seekable)bar.oninput=()=>{
    if(!Number.isFinite(audio.duration))return
    audio.currentTime=bar.value*audio.duration
    state.seconds=audio.currentTime
    sync()
  }
  audio.onseeked=sync
  audio.onplay=()=>{
    play.textContent='暂停'
    cancelAnimationFrame(frame)
    tick()
  }
  audio.onpause=()=>{
    cancelAnimationFrame(frame)
    play.textContent='播放'
    sync()
  }
  audio.onended=()=>{
    if(nav.signal.aborted||state.finished)return
    state.finished=true
    if(!options.fade)box.remove()
    else box.inert=true
    finish(box)
  }
  async function start(replay){
    if(replay||state.finished){
      state.finished=false
      audio.currentTime=0
    }
    try{await audio.play()}catch(error){
      if(!nav.signal.aborted&&error.name!=='AbortError')text.textContent='录音未能播放，请点击重试。'
    }
  }
  play.onclick=()=>audio.paused?start(false):stop()
  box.querySelector('.restart').onclick=()=>start(true)
  if(state.finished)play.textContent='再听一次'
  audio.preload='metadata'
  audio.src=url
  sync()
}
