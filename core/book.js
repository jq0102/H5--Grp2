// Decorative edges stay independent of the text and scale with the host panel.
export function AncientBook(panel){
  // Sample only the supplied book's outer leaves, leaving the centre uninterrupted.
  const book=new Image()
  book.src='chapters/bridge/assets/book.png'
  panel.style.setProperty('--book-edge','url("'+book.src+'")')
  panel.classList.add('ancient-book')
  return panel
}

export function paragraphs(panel,lines){
  return lines.map(line=>{
    const p=document.createElement('p')
    p.textContent=line
    panel.append(p)
    return p
  })
}

// Reserve the final line breaks before revealing a single character.
export async function narrate(panel,rows,{nav,typing,reduced,read,before,character=34,pause=250}){
  const instant=read||reduced()
  const wait=ms=>new Promise(resolve=>nav.later(resolve,ms))
  const groups=Array.from(rows,p=>{
    p.classList.remove('waiting')
    p.style.whiteSpace='pre-line'
    p.hidden=false
    const chars=Array.from(p.textContent,ch=>{
      const span=document.createElement(ch==='\n'?'br':'span')
      if(ch!=='\n')span.textContent=ch
      span.className='waiting'
      return span
    })
    p.replaceChildren(...chars)
    return chars
  })
  let skip=instant
  let interrupt
  const skipped=new Promise(resolve=>interrupt=resolve)
  function finishText(e){
    if(e.target.closest('button,input'))return
    e.stopPropagation()
    skip=true
    typing.stop()
    for(const row of groups)for(const ch of row)ch.className=''
    interrupt()
  }
  panel.addEventListener('click',finishText,{signal:nav.signal})
  try{
    for(const [i,chars] of groups.entries()){
      if(nav.signal.aborted)return
      if(before)await Promise.race([before(i,skip),skipped])
      for(const char of chars){
        if(nav.signal.aborted)return
        char.className=''
        if(!skip){
          typing.key(char.textContent)
          await Promise.race([wait(character),skipped])
        }
      }
      if(nav.signal.aborted)return
      typing.stop()
      if(!skip&&i<groups.length-1)await Promise.race([wait(pause),skipped])
    }
  }finally{
    panel.removeEventListener('click',finishText)
  }
}
