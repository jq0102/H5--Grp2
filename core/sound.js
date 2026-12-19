// Seconds from the supplied tracks. The last 1.6 seconds blend into the loop head.
export const tracks=[
  {file:'01',scene:'studio',start:1,intro:20,loop:93,end:124,volume:.085,trim:.44,fade:2.4},
  {file:'02',scene:'explore',start:103,intro:115,loop:115,end:155,volume:.1,trim:1,fade:2.4},
  {file:'03',scene:'finale',start:0,intro:49,loop:49,end:69,volume:.09,trim:.22,fade:2.6}
]
const finale=['studioEnd','stamping','flow','voice','epilogue','insight','finished','references']
const reading=['book','mapIntro','records','meaning','summary','comparison','insight','epilogue']
const levels={bg:.09,intro:.07,reading:.055,reward:.13,duck:.012,fx:.27,amb:.12,type:.11}
const clips=new Map(),last=new Map()
let fading,ac,master,fx,amb,type,noise,track,scene,voice,desired,environment=[],timer,settings
try{settings=JSON.parse(localStorage.getItem('jinze.audio'))}catch{}
settings??={volume:1,muted:false}
function gain(parent,value){
  const node=ac.createGain()
  node.gain.value=value
  node.connect(parent)
  return node
}
function ramp(node,value,time=.2){
  if(!node)return
  node.gain.setTargetAtTime(value,ac.currentTime,time/3)
}
function sample(name){
  if(!clips.has(name)){
    const url=name==='typing'?'chapters/prologue/assets/typing.mp3':'assets/audio/'+name+'.mp3'
    clips.set(name,fetch(url).then(r=>{
      if(!r.ok)throw Error(url)
      return r.arrayBuffer()
    }).then(bytes=>ac.decodeAudioData(bytes)).catch(()=>{clips.delete(name);return null}))
  }
  return clips.get(name)
}
function source(buffer,parent,loop=false){
  const src=ac.createBufferSource()
  src.buffer=buffer
  src.loop=loop
  src.connect(parent)
  return src
}
function sync(){
  if(!ac)return
  ramp(master,settings.muted?0:settings.volume,.1)
  ramp(amb,voice?0:levels.amb,.7)
  ramp(fx,voice?.02:levels.fx)
  ramp(type,voice?0:levels.type)
  if(track){
    const {spec}=track
    const intro=ac.currentTime-track.start<spec.intro-spec.start
    const target=voice?levels.duck:reading.includes(scene)?levels.reading:
      ['repair','flow','stamping'].includes(scene)?levels.reward:intro?levels.intro:spec.volume
    ramp(track.channel,target*spec.trim,voice?.45:1.4)

  }
}
async function music(spec){
  if(!ac||track?.spec===spec)return
  const buf=await sample(spec.file)
  if(!buf||desired!==spec||track?.spec===spec)return
  if(!spec.blended){
    const n=Math.floor(1.6*buf.sampleRate)
    for(let c=0;c<buf.numberOfChannels;c++){
      const a=buf.getChannelData(c)
      for(let i=0;i<n;i++){
        const t=.5-.5*Math.cos(Math.PI*i/n),j=spec.end*buf.sampleRate-n+i
        a[j]=a[j]*(1-t)+a[spec.loop*buf.sampleRate+i]*t
      }
    }
    spec.blended=true
  }
  if(track){
    // Discard an older, already fading tail on a rapid back/jump.
    if(fading){
      ramp(fading.channel,0,.04)
      fading.src.stop(ac.currentTime+.06)
    }
    fading=track
    track.src.onended=e=>{if(fading?.src===e.target)fading=null}
    ramp(track.channel,0,spec.fade)
    track.src.stop(ac.currentTime+spec.fade)
    clearTimeout(track.timer)
  }
  const channel=gain(master,0),src=source(buf,channel,true)
  src.loopStart=spec.loop+1.6
  src.loopEnd=spec.end
  src.start(0,spec.start)
  track={spec,src,channel,start:ac.currentTime,timer:setTimeout(sync,1000*(spec.intro-spec.start))}
  sync()
  ramp(channel,voice?levels.duck*spec.trim:levels.intro*spec.trim,spec.fade)
  if(spec===tracks[0])sample('02')
}
function rustle(parent,hz,level,duration){
  const g=gain(parent,0),filter=ac.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=hz
  filter.Q.value=.72
  filter.connect(g)
  const src=source(noise,filter,true)
  src.start(0,Math.random())
  ramp(g,level,duration?duration*.3:1.3)
  if(duration){
    g.gain.setTargetAtTime(0,ac.currentTime+duration*.32,duration*.2)
    src.stop(ac.currentTime+duration*1.6)
  }
  return ()=>{ramp(g,0,.65);src.stop(ac.currentTime+.75)}
}
function note(parent,hz,end,level,duration,delay=0){
  const osc=ac.createOscillator(),g=gain(parent,0),t=ac.currentTime+delay
  osc.frequency.setValueAtTime(hz,t)
  osc.frequency.exponentialRampToValueAtTime(end,t+duration*.75)
  g.gain.setValueAtTime(0,t)
  g.gain.linearRampToValueAtTime(level,t+.013)
  g.gain.exponentialRampToValueAtTime(.00001,t+duration)
  osc.connect(g)
  osc.start(t)
  osc.stop(t+duration)
}
function ambience(){
  if(!ac)return
  environment.forEach(stop=>stop())
  environment=[]
  clearInterval(timer)
  if(finale.includes(scene))return
  if(['start','board','search','temple'].includes(scene))environment.push(rustle(amb,320,.2))
  if(['hub','panorama','board','search','temple','water'].includes(scene)){
    environment.push(rustle(amb,1350,.08),rustle(amb,470,.13))
    timer=setInterval(()=>{
      if(scene==='water')rustle(amb,850,.23,1.15)
      note(amb,410+Math.random()*100,780,.027,.23)
    },scene==='water'?2150:2700)
  }
  if(scene==='start'){
    const bird=()=>{note(amb,2300,3400,.074,.28);note(amb,3150,1900,.052,.32,.25)}
    bird()
    timer=setInterval(bird,17500)
  }
  if(scene==='repair'||scene==='market')sample('market')
  if(scene==='market')effect('market')
}
function effect(name){
  if(!ac||voice)return
  const now=ac.currentTime
  if(now-(last.get(name)??-100)<(name==='boil'?.19:name==='brush'?.085:.14))return
  last.set(name,now)
  if(name==='market'){
    const origin=scene
    sample('market').then(buf=>{
      if(!buf||origin!==scene)return
      const g=gain(amb,1),src=source(buf,g)
      src.start()
      environment.push(()=>{ramp(g,0,1);src.stop(ac.currentTime+1.2)})
    })
  }else if(name==='bell'){
    for(const hz of [148,294,438])note(amb,hz,hz*.997,.14,3.5)
  }else if(name==='boil'){
    rustle(amb,830,.35,.84)
    for(let i=0;i<6;i++)note(amb,335+i*30,610+i*60,.085,.12,i*.095)
  }else if(name==='memory-unlock'||name==='link'){
    note(fx,391,391,.115,1.2)
    note(fx,586,586,.062,1.2,.15)
  }else if(name==='stamp'){
    note(fx,142,85,.48,.29)
    note(fx,375,345,.15,.82)
  }else if(name==='click'||name==='confirm'){
    note(fx,420,224,.09,.105)
  }else if(name==='colour'||name==='ink'){
    rustle(fx,600,.16,1.6)
    note(fx,302,690,.064,.31)
  }else if(name==='brush')rustle(fx,1430,.09,.16)
  else if(['photo','lift','paper-flip','page-turn','history-page','unroll','unfold-map','roll'].includes(name)){
    const length=['unroll','roll','unfold-map'].includes(name)?1.95:.39
    rustle(fx,890,.19,length)
    rustle(fx,2850,.075,length*.68)
  }
}
function change(name){
  if(scene===name)return
  scene=name
  desired=tracks[name==='start'?0:finale.includes(name)?2:1]
  music(desired)
  ambience()
  sync()
}
function unlock(){
  if(!ac){
    const Engine=window.AudioContext||window.webkitAudioContext
    if(!Engine)return
    try{ac=new Engine({sampleRate:24000})}catch{ac=new Engine()}
    master=gain(ac.destination,settings.muted?0:settings.volume)
    fx=gain(master,levels.fx)
    amb=gain(master,levels.amb)
    type=gain(master,levels.type)
    noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    sample('typing')
    music(desired)
    ambience()
  }
  if(['suspended','interrupted'].includes(ac.state))ac.resume().catch(()=>{})
}
function install(){
  const panel=document.createElement('div')
  panel.id='mixer'
  panel.innerHTML='<button aria-label="切换静音"></button><input aria-label="全局音量" type="range" min="0" max="1" step=".01">'
  const btn=panel.firstChild,slider=panel.lastChild
  function update(){
    btn.textContent=settings.muted?'已静音':'声音'
    slider.value=settings.volume
    sync()
    try{localStorage.setItem('jinze.audio',JSON.stringify(settings))}catch{}
  }
  btn.onclick=()=>{settings.muted=!settings.muted;update()}
  slider.oninput=()=>{settings.volume=+slider.value;settings.muted=false;update()}
  document.body.append(panel)
  update()
  for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,unlock,true)
  document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#mixer'))effect('click')},true)
  document.addEventListener('observation-sound',e=>effect(e.detail))
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{})})
}
function speech(audio,nav){
  let channel,level=.94
  function attach(){
    if(ac&&!channel){
      channel=gain(master,level)
      audio.volume=1
      ac.createMediaElementSource(audio).connect(channel)
    }
  }
  // A restored interview can precede the first audio permission gesture.
  document.addEventListener('pointerdown',attach,{once:true,signal:nav.signal})
  audio.addEventListener('play',()=>{attach();voice=audio;sync()})
  const done=()=>{if(voice===audio){voice=null;sync()}}
  audio.addEventListener('ended',done)
  audio.addEventListener('speech-finished',done)
  nav.cleanup(done)
  return value=>{
    if(channel&&value===level)return
    level=value
    if(channel)ramp(channel,value,.05)
    else audio.volume=settings.muted?0:value*settings.volume
  }
}
let current,typing=false
function stop(){
  typing=false
  if(!current)return
  ramp(current.g,0,.02)
  current.src.stop(ac.currentTime+.04)
  current=null
}
async function key(ch){
  if(!/[\u3400-\u9fffA-Za-z0-9]/.test(ch))return stop()
  if(!ac||typing)return
  typing=true
  const buf=await sample('typing')
  if(!typing||!buf||current)return
  const g=gain(type,0),src=source(buf,g,true)
  ramp(g,1,.02)
  src.start()
  current={g,src}
}
export const mix={scene:change,preloadFinale:()=>ac&&sample(tracks[2].file),effect,install,speech,typing:{key,stop,unlock}}
