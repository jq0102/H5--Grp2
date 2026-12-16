// A short, filtered rustle with a single source and a smooth release.
export function brushSound(nav){
  let context,source,gain,timer
  function stop(){
    clearTimeout(timer)
    if(!source)return
    const t=context.currentTime
    gain.gain.setTargetAtTime(0,t,.025)
    source.stop(t+.12)
    source=null
  }
  nav.cleanup(()=>{stop();context?.close()})
  return ()=>{
    const Engine=window.AudioContext||window.webkitAudioContext
    if(!Engine)return
    context??=new Engine()
    if(context.state==='suspended')context.resume()
    if(!source){
      const noise=context.createBuffer(1,context.sampleRate,context.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      source=context.createBufferSource()
      source.buffer=noise
      source.loop=true
      const filter=context.createBiquadFilter()
      filter.type='bandpass'
      filter.frequency.value=1450
      gain=context.createGain()
      gain.gain.value=0
      gain.gain.setTargetAtTime(.032,context.currentTime,.02)
      source.connect(filter).connect(gain).connect(context.destination)
      source.start()
    }
    clearTimeout(timer)
    timer=setTimeout(stop,85)
  }
}

export function highlight(shape,mode){
  shape.classList.remove('seeking','seen')
  if(mode) shape.classList.add(mode)
}
