// Reserve each character's final position before the panel becomes visible.
export async function narrate(panel,button,timing,typing,reduced) {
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
    animation=node.animate([{opacity:0},{opacity:1}],ms)
    return animation.finished
  }
  document.addEventListener('click',finish,{once:true})
  if(!skip) await reveal(panel,timing.panel)
  for(const [index,article] of articles.entries()){
    if(index && !skip) await pause(timing.paragraph)
    for(const item of article.querySelectorAll('h1, p span, #memories')){
      item.classList.remove('waiting')
      if(skip) continue
      if(item.tagName==='SPAN'){
        typing.key(item.textContent)
        await pause(timing.character)
      } else if(item.id==='memories'){
        typing.stop()
        await reveal(item,timing.fade)
      }
    }
    typing.stop()
  }
  document.removeEventListener('click',finish)
  button.classList.remove('waiting')
  button.disabled=false
}
