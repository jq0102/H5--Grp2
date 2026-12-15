const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))

// Keep the paper stationary. Each character occupies its final space before reveal.
export async function narrate(panel,button,timing,onKey,reduced) {
  const title=panel.querySelector('h1')
  const articles=[...panel.querySelectorAll('article')]
  const fade=async (nodes,from,to,ms)=>{
    if(reduced) return
    await Promise.all(nodes.map(node=>node.animate(
      [{opacity:from},{opacity:to}],{duration:ms,easing:'ease-in-out'}
    ).finished))
  }

  for(const [index,article] of articles.entries()){
    const previous=articles[index-1]
    if(previous) previous.hidden=true
    title.textContent=article.dataset.title
    article.hidden=false
    panel.dataset.stage=String(index+1)
    const content=[title,article]
    const queue=[]
    for(const block of article.children){
      if(block.tagName==='P'){
        const chars=Array.from(block.textContent,char=>{
          const span=document.createElement('span')
          span.textContent=char
          queue.push(span)
          return span
        })
        block.replaceChildren(...chars)
      } else queue.push(block)
    }
    for(const node of queue) node.classList.add('waiting')
    let skip=reduced
    const finish=()=>{skip=true}
    panel.addEventListener('click',finish)
    await fade(previous ? content : [panel],0,1,timing.panel)
    for(const node of queue){
      node.classList.remove('waiting')
      if(!skip && node.tagName==='SPAN'){
        onKey()
        await wait(timing.character)
      }
    }
    panel.removeEventListener('click',finish)
    if(index===articles.length-1){
      button.disabled=false
      return
    }
    await wait(timing.reading[index])
    await fade(content,1,0,timing.fade)
  }
}
