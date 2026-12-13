// Reserve each character's space from the outset, so the panel never pushes the scroll.
export async function narrate(panel,button,timing,onKey,reduced) {
  const article=panel.querySelector('article')
  const steps=[]
  const queue=(node,delay,typing=false)=>{
    node.classList.add('waiting')
    steps.push({node,delay,typing})
  }
  for(const block of article.children) {
    if(block.id==='memories') {
      for(const part of block.querySelectorAll('li,output')) queue(part,timing.pause)
    } else {
      const nodes=[]
      const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT)
      while(walker.nextNode()) nodes.push(walker.currentNode)
      for(const text of nodes) {
        const chars=Array.from(text.data,char=>{
          const span=document.createElement('span')
          span.textContent=char
          queue(span,timing.character,true)
          return span
        })
        text.replaceWith(...chars)
      }
      steps.at(-1).delay+=timing.pause
    }
  }
  queue(button,0)
  let follow=true
  const stop=()=>{follow=false}
  article.addEventListener('wheel',stop,{once:true})
  article.addEventListener('touchmove',stop,{once:true})
  let next=performance.now()+timing.panel
  for(const {node,delay,typing} of steps) {
    if(!reduced) {
      const wait=next-performance.now()
      if(wait>0) await new Promise(resolve=>setTimeout(resolve,wait))
      next=Math.max(next,performance.now()-timing.character)+delay
    }
    node.classList.remove('waiting')
    if(typing && !reduced) onKey()
    if(follow && node!==button && article.scrollHeight>article.clientHeight){
      const delta=node.getBoundingClientRect().bottom-article.getBoundingClientRect().bottom
      if(delta>0) article.scrollTop+=Math.ceil(delta)+3
    }
  }
  button.disabled=false
}
