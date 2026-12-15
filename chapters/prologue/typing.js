// One continuous recording. Resume at the previous sample after punctuation.
export function createTyping(url,{volume,rate,ramp}){
  let context, buffer, current, offset=0
  function unlock(){
    const AudioEngine=window.AudioContext || window.webkitAudioContext
    if(!AudioEngine) return
    if(!context){
      context=new AudioEngine()
      fetch(url).then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
        .then(decoded=>{buffer=decoded}).catch(error=>console.warn('打字音效加载失败',error))
    }
    if(context.state!=='running') context.resume().catch(()=>{})
  }
  function stop(){
    if(!current) return
    const {source,level,start}=current
    const now=context.currentTime
    offset=(offset+Math.max(0,now-start)*rate)%buffer.duration
    level.gain.cancelScheduledValues(now)
    level.gain.setValueAtTime(level.gain.value,now)
    level.gain.linearRampToValueAtTime(0,now+ramp)
    source.stop(now+ramp)
    current=null
  }
  function key(char){
    if(!/[\u3400-\u9fffA-Za-z0-9]/.test(char)) return stop()
    if(!buffer || current || context.state!=='running') return
    const source=context.createBufferSource()
    const level=context.createGain()
    const start=context.currentTime
    source.buffer=buffer
    source.loop=true
    source.playbackRate.value=rate
    level.gain.setValueAtTime(0,start)
    level.gain.linearRampToValueAtTime(volume,start+ramp)
    source.connect(level).connect(context.destination)
    source.start(start,offset)
    current={source,level,start}
  }
  return {unlock,key,stop}
}
