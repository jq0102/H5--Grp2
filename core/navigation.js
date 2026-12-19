import {dev,state,save,reset,complete,memory,chapters,sectionIndex} from './journey.js'
import {mix} from './sound.js'

export function navigation(labels,render,stopAudio){
  const history=state.history||[]
  let controller,current
  const back=document.createElement('button')
  back.id='step-back'
  back.textContent='← 返回上一步'
  const stamps=document.createElement('button')
  stamps.id='collection'
  stamps.setAttribute('aria-label','回到长卷')
  for(const id of ['temple','water','market']){
    const img=new Image()
    img.src='chapters/prologue/assets/stamp-'+id+'.png'
    stamps.append(img)
  }
  document.body.append(back,stamps)
  function refresh(){
    const test=dev&&current.data.preview&&['studioEnd','stamping','flow','voice','epilogue','insight','finished','references'].includes(current.name)
    const count=test?3:memory.count
    Array.from(stamps.children).forEach((img,i)=>img.classList.toggle('locked',i>=count))
    stamps.dataset.count=count+'/3'
    stamps.hidden=current.name==='start'
    back.hidden=!history.length||current.name==='start'
    const team=chapters.slice(1).find(c=>c.nodes?.includes(current.name)||c.sections.some(s=>s.id===current.name))
    mix.scene(team?.audio?.scenes?.[current.name]||team?.id||current.name)
    state.node=current
    state.history=history
    save()
  }
  document.addEventListener('memory-change',refresh)
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  function checkpoint(name,data={}){
    if(current)history.push(current)
    if(history.length>80)history.shift()
    current={name,data}
    refresh()
    return data
  }
  function mount(node){
    controller?.abort()
    stopAudio()
    controller=new AbortController()
    current=node
    refresh()
    const signal=controller.signal
    const cleanup=fn=>signal.addEventListener('abort',fn,{once:true})
    const later=(fn,ms)=>{
      if(signal.aborted)return
      const timer=setTimeout(fn,ms)
      cleanup(()=>clearTimeout(timer))
    }
    function go(name,data={}){
      if(signal.aborted)return
      checkpoint(name,data)
      mount(current)
    }
    function restart(){
      history.length=0
      reset()
      mount({name:'start',data:{}})
    }
    function confirmRestart(){
      if(!signal.aborted&&confirm('确定重新游览？本轮探索与记忆进度将清空。'))restart()
    }
    const nav={go,restart,confirmRestart,get node(){return current},checkpoint,signal,cleanup,later}
    stamps.onclick=()=>{if(current.name!=='hub')go('hub')}
    document.addEventListener('section-finished',()=>complete(nav),{signal})
    render(nav)
  }
  back.onclick=()=>{if(history.length)mount(history.pop())}
  if(dev){
    const menu=document.createElement('select')
    menu.id='jump'
    menu.setAttribute('aria-label','测试场景')
    menu.add(new Option('场景跳转',''))
    for(const [id,label] of Object.entries(labels))menu.add(new Option(label,id))
    menu.onchange=()=>{
      if(!menu.value)return
      history.length=0
      if(menu.value!=='start')history.push({name:'start',data:{}})
      // Simulated prerequisites live only in the dev page, never in jinze.v2.
      const index=sectionIndex(menu.value)
      if(menu.value==='start'||index>=4)reset()
      if(index>=0){
        const previous=chapters.flatMap(c=>c.sections).slice(0,index)
        for(const section of previous){
          if(!state.done.includes(section.id))state.done.push(section.id)
          const chapter=chapters.find(c=>c.sections.at(-1)===section)
          if(chapter)memory.trigger(chapter.id)
        }
        state.count=memory.count
      }
      mount({name:menu.value,data:{preview:true}})
      menu.value=''
    }
    document.body.append(menu)
  }
  mount(state.node||{name:'start',data:{}})
}
