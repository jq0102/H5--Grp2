// Reserve each character's final position before the panel becomes visible.
export async function narrate(panel,button,timing,typing,reduced,signal) {
  const pace=timing.guide
  const articles=[...panel.querySelectorAll('article')]
  for(const p of panel.querySelectorAll('p')){
    p.replaceChildren(...Array.from(p.textContent,char=>{
      const span=document.createElement('span')
      span.textContent=char
      return span
    }))
  }
  const items=panel.querySelectorAll('h1, p span, #memories, button')
  for(const item of items) item.classList.add('waiting')

  let skip=reduced, timer, resume, animation
  const pause=ms=>new Promise(resolve=>{
    resume=resolve
    timer=setTimeout(resolve,ms)
  })
  function finish(){
    skip=true
    typing.stop()
    clearTimeout(timer)
    resume?.()
    animation?.finish()
  }
  function reveal(node,ms){
    animation=node.animate([{opacity:0},{opacity:1}],{duration:ms,easing:'ease-in-out'})
    return animation.finished
  }
  signal.addEventListener('abort',finish,{once:true})
  document.addEventListener('click',finish,{once:true})
  if(!skip) await reveal(panel,timing.panel)
  for(const [index,article] of articles.entries()){
    // At section boundaries the longer pause includes the final punctuation.
    const end=article.querySelector('p:last-child span:last-child')
    for(const item of article.querySelectorAll('h1, p span, #memories')){
      item.classList.remove('waiting')
      if(skip) continue
      if(item.tagName==='SPAN'){
        const char=item.textContent
        typing.key(char)
        if(item===end && index<articles.length-1) await pause(pace.section)
        else if(char==='，') await pause(pace.comma)
        else if(char==='。' || char==='？') await pause(pace.sentence)
        else await pause(pace.character)
      } else if(item.tagName==='H1'){
        await reveal(item,pace.heading)
        if(!skip) await pause(pace.lead)
      } else if(item.id==='memories'){
        typing.stop()
        await reveal(item,pace.fade)
      }
    }
    typing.stop()
  }
  button.classList.remove('waiting')
  if(!skip) await reveal(button,pace.fade)
  document.removeEventListener('click',finish)
  button.disabled=false
}
