// Audio lives for one visit. Only the two chapter preferences survive a back step.
let muted=false
let engine
const buffers=new Map()
function unlock(){
  const Engine=window.AudioContext||window.webkitAudioContext
  if(!Engine)return
  engine??=new Engine()
  if(engine.state!=='running')engine.resume().catch(()=>{})
}
export function enableSound(){if(!muted)unlock()}

export function soundscape({nav,root,assets,typing}){
  const {signal,cleanup}=nav
  let ambience,effect,speech,speaking=false,called=false,level=0
  const toggle=document.createElement('button')
  toggle.className='ear'
  root.append(toggle)
  function reflect(){
    toggle.textContent=muted?'声音已关':'声音已开'
    toggle.setAttribute('aria-pressed',String(!muted))
    toggle.setAttribute('aria-label',muted?'开启声音':'关闭声音')
    if(speech)speech.muted=muted
  }
  reflect()
  function volume(ms){
    if(!ambience?.gain)return
    const gain=ambience.gain.gain
    const time=engine.currentTime
    gain.cancelScheduledValues(time)
    gain.setValueAtTime(gain.value,time)
    gain.linearRampToValueAtTime(muted?0:level*(speaking?.25:1),time+ms/1000)
  }
  function stop(track){
    if(!track)return
    track.stopped=true
    track.source?.stop()
    track.gain?.disconnect()
  }
  async function play(track,repeat,fade){
    if(!engine||!track||track.started||track.stopped||muted||signal.aborted)return
    track.started=true
    const url=assets+track.name+'.mp3'
    try{
      if(!buffers.has(url))buffers.set(url,fetch(url).then(r=>r.arrayBuffer()).then(b=>engine.decodeAudioData(b)))
      const buffer=await buffers.get(url)
      if(signal.aborted||track.stopped||muted){track.started=false;return}
      track.source=engine.createBufferSource()
      track.gain=engine.createGain()
      track.gain.gain.value=repeat?0:track.volume
      track.source.loop=repeat
      track.source.buffer=buffer
      track.source.connect(track.gain).connect(engine.destination)
      track.source.start()
      if(repeat)volume(fade)
    }catch{
      buffers.delete(url)
      track.started=false
    }
  }
  function wake(){
    if(muted)return
    unlock()
    play(ambience,true,520)
  }
  root.addEventListener('pointerdown',wake,{signal})
  toggle.onclick=()=>{
    muted=!muted
    reflect()
    if(muted){
      called=true
      stop(effect)
      typing.stop()
    }else wake()
    volume(muted?30:400)
  }
  cleanup(()=>{stop(ambience);stop(effect)})
  return {
    get quiet(){return muted||speaking},
    bed(name,amount,fade){
      if(name!==ambience?.name){
        stop(ambience)
        ambience={name}
      }
      level=amount
      play(ambience,true,fade)
      volume(fade)
    },
    effect(name,amount){
      if(name==='call'&&called)return
      if(name==='call')called=true
      if(muted||speaking||!engine||engine.state!=='running')return
      stop(effect)
      effect={name,volume:amount}
      play(effect,false)
    },
    voice(audio){
      speech=audio
      reflect()
      function mix(){
        if(signal.aborted)return
        speaking=!audio.paused&&!audio.ended
        if(speaking){
          called=true
          stop(effect)
          typing.stop()
        }
        volume(speaking?360:680)
      }
      for(const type of ['play','pause','ended'])audio.addEventListener(type,mix,{signal})
    },
    reward(){
      root.dispatchEvent(new CustomEvent('observation-sound',{detail:'memory-unlock',bubbles:true}))
      if(muted||!engine||engine.state!=='running')return
      for(const [hz,delay] of [[784,0],[1175,.11]]){
        const note=engine.createOscillator(),amp=engine.createGain()
        const at=engine.currentTime+delay
        note.frequency.value=hz
        amp.gain.setValueAtTime(0,at)
        amp.gain.linearRampToValueAtTime(.044,at+.025)
        amp.gain.exponentialRampToValueAtTime(.0001,at+1.3)
        note.connect(amp).connect(engine.destination)
        note.start(at)
        note.stop(at+1.32)
        cleanup(()=>amp.disconnect())
      }
    }
  }
}
