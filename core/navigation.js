// A checkpoint holds only scene data. Re-entering mounts fresh listeners and timers.
export function navigation(labels,render,stopAudio){
  const history=[]
  let controller,current
  const back=document.createElement('button')
  back.id='step-back'
  back.textContent='← 返回上一步'
  back.hidden=true
  document.body.append(back)
  function checkpoint(name,data={}){
    if(current) history.push(current)
    current={name,data}
    back.hidden=!history.length
    return data
  }
  function mount(node){
    controller?.abort()
    stopAudio()
    controller=new AbortController()
    current=node
    back.hidden=!history.length
    const signal=controller.signal
    const cleanup=fn=>signal.addEventListener('abort',fn,{once:true})
    const later=(fn,ms)=>{
      const timer=setTimeout(fn,ms)
      cleanup(()=>clearTimeout(timer))
    }
    function go(name,data={}){
      checkpoint(name,data)
      mount(current)
    }
    function restart(){
      history.length=0
      mount({name:'start',data:{}})
    }
    render({go,restart,get node(){return current},checkpoint,signal,cleanup,later})
  }
  back.onclick=e=>{
    e.stopPropagation()
    if(history.length) mount(history.pop())
  }
  if(new URLSearchParams(location.search).get('dev')==='1' || location.hash==='#dev'){
    const menu=document.createElement('select')
    menu.id='jump'
    menu.setAttribute('aria-label','测试场景')
    menu.add(new Option('场景跳转',''))
    for(const [id,label] of Object.entries(labels)) menu.add(new Option(label,id))
    menu.onclick=e=>e.stopPropagation()
    menu.onchange=()=>{
      if(!menu.value)return
      history.length=0
      if(menu.value!=='start') history.push({name:'start',data:{}})
      mount({name:menu.value,data:{preview:true}})
      menu.value=''
    }
    document.body.append(menu)
  }
  mount({name:'start',data:{}})
}
