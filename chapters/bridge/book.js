export async function openBook(nav,typing,timing,reduced,content){
  const dialog=document.createElement('div')
  dialog.id='archive'
  dialog.setAttribute('role','dialog')
  dialog.setAttribute('aria-label','古书资料')
  const image=new Image()
  const path='chapters/bridge/assets/book.png'
  image.src=path
  image.alt=''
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
  </div><button type="button" class="waiting">找一座桥，看看这句话说的是什么</button>`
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
  volume.prepend(image)
  const paragraphs=[...dialog.querySelectorAll('p')]
  for(const p of paragraphs){
    p.replaceChildren(...Array.from(p.textContent,c=>{
      if(c==='\n')return document.createElement('br')
      const span=document.createElement('span')
      span.textContent=c
      span.className='waiting'
      return span
    }))
  }
  const core=dialog.querySelector('strong')
  let skip=reduced() || nav.node.data.read
  volume.onclick=()=>{skip=true;typing.stop()}
  nav.cleanup(()=>dialog.remove())
  await image.decode()
  if(nav.signal.aborted)return
  document.body.append(dialog)
  if(!nav.node.data.read) dialog.dispatchEvent(new CustomEvent('observation-sound',{detail:'page-turn',bubbles:true}))
  const wait=ms=>new Promise(resolve=>nav.later(resolve,ms))
  if(!skip) await wait(760)
  for(const [i,p] of paragraphs.entries()){
    if(core && i===1){
      core.className=''
      if(!skip)core.animate([{opacity:0,filter:'blur(9px)'},{opacity:1,filter:'blur(0)'}],1500)
      if(!skip)await wait(1650)
    }
    for(const span of p.querySelectorAll('span')){
      span.className=''
      if(!skip){
        typing.key(span.textContent)
        await wait(timing.character)
      }
    }
    typing.stop()
    if(!skip)await wait(320)
  }
  const next=dialog.querySelector('button')
  next.className=''
  next.onclick=()=>dialog.dispatchEvent(new CustomEvent('next-section',{bubbles:true,detail:content?.target??'bridge-map'}))
}
