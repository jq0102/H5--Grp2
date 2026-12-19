const credits=[
  '新浪新闻《苏浙沪百姓雨中赶庙会》','项目组提供','青浦档案','看青浦《金泽重阳庙会掠影》'
]
export function gallery(root,nav,images,reduced){
  const state=nav.node.data
  const viewed=new Set(state.viewed)
  const compare=document.createElement('div')
  compare.className='comparison'
  compare.innerHTML=`
    <p class="browse-tip">翻阅昔日的庙会照片，看看二十年来发生了怎样的变化。</p><div class="pair">
      <figure>
        <h2>2005年</h2>
        <div class="frame"><div class="strip"></div>
          <button class="prev" aria-label="上一张">‹</button>
          <button class="next" aria-label="下一张">›</button>
        </div>
        <div class="credits"><small></small><div class="dots"><span></span>
          ${[1,2,3].map(n=>'<button aria-label="第'+n+'张"></button>').join('')}
        </div></div>
        <figcaption>过去的金泽庙会曾吸引周边地区的香客和商贩。每逢传统节日，街道两旁摊位密集，人们前来进香、赶集，形成热闹的街市景象。</figcaption>
      </figure>
      <figure>
        <h2>2025年</h2>
        <div class="frame"><div class="today"></div></div>
        <div class="credits"><small>来源：${credits[3]}</small></div>
        <figcaption>金泽庙会至今仍在延续，但活动规模、街市形式和参与方式已发生变化。2021年重阳庙会曾因疫情防控暂停相关集市与设摊活动。根据受访居民的回忆，如今的庙会氛围已与过去有所不同。</figcaption>
      </figure>
    </div>
    <div class="ending"><p class="waiting">热闹没有完全消失，只是留下了另一种样子。</p>
    <button disabled>返回长卷 →</button></div>`
  root.append(compare)
  const get=s=>compare.querySelector(s)
  const dots=[...compare.querySelectorAll('.dots button')]
  const strip=get('.strip')
  const enlarge=i=>enlargePhoto(compare,images[i])
  get('.today').append(images[3])
  get('.today').onclick=()=>enlarge(3)
  function show(index){
    const i=(index+3)%3
    const old=state.index
    if(i===old&&strip.childElementCount)return
    if(old!==undefined&&old!==i)document.dispatchEvent(new CustomEvent('observation-sound',{detail:'photo'}))
    state.index=i
    strip.replaceChildren(images[i])
    if(!reduced()&&old!==undefined&&old!==i){
      const direction=(i-old+3)%3===1?1:-1
      const previous=images[old]
      strip.append(previous)
      const options={duration:480,easing:'cubic-bezier(.22,.64,.26,1)'}
      const shift=n=>'translateX('+n*102+'%) rotate('+n*.8+'deg)'
      previous.animate([{transform:'none'},{transform:shift(-direction)}],options).finished.then(()=>{
        if(previous!==strip.firstElementChild)previous.remove()
      })
      images[i].animate([{transform:shift(direction)},{transform:'none'}],options)
    }
    dots.forEach((dot,n)=>dot.setAttribute('aria-pressed',String(n===i)))
    get('.credits small').textContent='来源：'+credits[i]
    get('.dots span').textContent='已查看历史照片：'+viewed.size+'/3'
    const seen=()=>{
      if(state.index!==i||nav.signal.aborted)return
      viewed.add(i)
      state.viewed=[...viewed]
      get('.dots span').textContent='已查看历史照片：'+viewed.size+'/3'
      if(viewed.size===3&&get('.ending button').disabled){
        get('.ending p').className=''
        const next=get('.ending button')
        nav.later(()=>{next.disabled=false},reduced()?0:1350)
        next.onclick=()=>document.dispatchEvent(new Event('section-finished'))
      }
    }
    if(reduced()||old===undefined)seen()
    else nav.later(seen,480)
  }
  dots.forEach((dot,i)=>dot.onclick=()=>show(i))
  get('.prev').onclick=()=>show(state.index-1)
  get('.next').onclick=()=>show(state.index+1)
  let drag
  strip.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    strip.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  strip.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag=null
    if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))show(state.index-Math.sign(dx))
    else if(Math.hypot(dx,dy)<8)enlarge(state.index)
  }
  strip.onpointercancel=()=>{drag=null}
  show(state.index??0)
}

export function enlargePhoto(compare,image){
  const dialog=document.createElement('dialog')
  dialog.className='fair-zoom'
  dialog.innerHTML='<button>关闭</button>'
  dialog.prepend(image.cloneNode())
  compare.append(dialog)
  // A delayed touch click from the thumbnail must not dismiss the dialog.
  let pressedInside=false
  dialog.onpointerdown=()=>{pressedInside=true}
  dialog.onclick=e=>{if(pressedInside||e.detail===0)dialog.close()}
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
}
