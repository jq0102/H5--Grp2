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
export async function narrate(panel,rows,{nav,typing,timing,reduced,read,before}){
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
  let fill=false,advance,last=-Infinity
  function click(e){
    if(e.target.closest('button,input'))return
    e.stopPropagation()
    if(performance.now()-last<200)return
    last=performance.now()
    if(advance)advance()
    else {fill=true;typing.stop()}
  }
  panel.addEventListener('click',click,{signal:nav.signal})
  for(const [i,chars] of groups.entries()){
    if(nav.signal.aborted)return
    if(before)await before(i)
    for(const char of chars){
      if(nav.signal.aborted)return
      char.className=''
      if(!instant&&!fill){
        typing.key(char.textContent)
        await wait(timing.character)
      }
    }
    if(nav.signal.aborted)return
    typing.stop()
    if(!instant&&i<groups.length-1){
      rows[i].classList.add('paragraph-ready')
      panel.classList.add('await-paragraph')
      await new Promise(resolve=>advance=resolve)
      rows[i].classList.remove('paragraph-ready')
      panel.classList.remove('await-paragraph')
      advance=null
      fill=false
    }
  }
  panel.removeEventListener('click',click)
}
