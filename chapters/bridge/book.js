import {AncientBook,narrate} from '../../core/book.js'
export async function openBook(nav,typing,timing,reduced,content){
  const dialog=document.createElement('div')
  dialog.id='archive'
  dialog.setAttribute('role','dialog')
  dialog.setAttribute('aria-label','古书资料')
  dialog.innerHTML=`<div class="volume">
    <div class="book-copy">
      <p>你在为绘制古镇做准备时，
从资料里见过一句话，也在不同人的
讲述中听到过类似的说法：</p>
      <strong class="waiting">桥桥有庙　庙庙有桥</strong>
      <p>这句话，你已经听到过好几次。</p>
      <p>可它究竟是什么意思？</p>
      <p>每一座桥，都有一座对应的庙吗？</p>
      <p>还是说，桥和庙之间存在另一种联系？</p>
    </div>
  </div><button type="button" class="waiting">返回长卷 →</button>`
  const volume=dialog.firstElementChild
  if(content){
    const copy=volume.querySelector('.book-copy')
    copy.replaceChildren(...content.paragraphs.map(text=>{
      const p=document.createElement('p')
      p.textContent=text
      return p
    }))
    dialog.querySelector('button').textContent=content.button
  }
  AncientBook(volume)
  const core=dialog.querySelector('strong')
  const read=nav.node.data.read
  nav.cleanup(()=>dialog.remove())
  document.body.append(dialog)
  if(!read)dialog.dispatchEvent(new CustomEvent('observation-sound',{detail:'page-turn',bubbles:true}))
  await narrate(volume,dialog.querySelectorAll('p'),{nav,typing,timing,reduced,read,before:async (i,skip)=>{
    if(core&&i===1){
      core.className=''
      if(!skip)await core.animate([{opacity:0,filter:'blur(9px)'},{opacity:1,filter:'blur(0)'}],1500).finished
    }
  }})
  if(nav.signal.aborted)return
  core?.getAnimations().forEach(a=>a.finish())
  const next=dialog.querySelector('button')
  next.className=''
  function finish(){
    if(nav.signal.aborted||next.disabled)return
    next.disabled=true
    document.dispatchEvent(new Event('section-finished'))
  }
  next.onclick=finish
  next.onpointerup=e=>{
    if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===next)finish()
  }
}
