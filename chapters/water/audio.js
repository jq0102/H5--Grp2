// V2 mixes the score, narration and rewards. These field recordings follow
// the same master controls without creating another Web Audio context.
export function soundscape({nav,assets}){
  const {signal,cleanup}=nav
  const mixer=document.getElementById('mixer')
  const slider=mixer.querySelector('input')
  let ambience,effect,speaking=false,level=0,frame
  function stop(audio){
    if(!audio)return
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }
  function start(audio){
    if(audio.paused&&!audio.ended&&!document.hidden&&!audio.muted){
      audio.play().catch(()=>{}) // A restored page may need a user gesture.
    }
  }
  function sync(ms=0){
    cancelAnimationFrame(frame)
    const muted=mixer.querySelector('button').textContent==='已静音'||+slider.value===0
    if(muted||speaking||document.hidden){
      stop(effect)
      effect=null
    }else if(effect)effect.volume=+slider.value*effect.level
    if(!ambience)return
    ambience.muted=muted||speaking
    if(document.hidden||ambience.muted){
      ambience.pause()
      ambience.volume=0
      return
    }
    const from=ambience.volume,to=level*slider.value,now=performance.now()
    function fade(t){
      const progress=ms?Math.min(1,Math.max(0,(t-now)/ms)):1
      ambience.volume=from+(to-from)*progress
      if(progress<1)frame=requestAnimationFrame(fade)
    }
    fade(now)
    start(ambience)
  }
  mixer.addEventListener('click',()=>sync(180),{signal})
  mixer.addEventListener('input',()=>sync(),{signal})
  document.addEventListener('visibilitychange',()=>sync(400),{signal})
  function wake(){if(ambience?.paused)sync(350)}
  for(const type of ['pointerdown','keydown'])document.addEventListener(type,wake,{signal})
  cleanup(()=>{
    cancelAnimationFrame(frame)
    stop(ambience)
    stop(effect)
  })
  return {
    bed(name,amount,fade){
      stop(ambience)
      ambience=new Audio(assets+name+'.mp3')
      ambience.loop=true
      ambience.volume=0
      level=amount*.5
      sync(fade)
    },
    effect(name,amount){
      if(signal.aborted||speaking||document.hidden||ambience?.muted)return
      stop(effect)
      effect=new Audio(assets+name+'.mp3')
      effect.level=amount*.75
      sync()
      if(effect)start(effect)
    },
    voice(audio,scope){
      function end(){
        speaking=false
        if(!signal.aborted)sync(680)
      }
      audio.addEventListener('play',()=>{
        speaking=true
        sync()
      },{signal:scope})
      // Pause keeps narration in focus until the clip ends or is dismissed.
      audio.addEventListener('speech-finished',end,{signal:scope})
      scope.addEventListener('abort',end,{once:true})
    }
  }
}
