import {connect} from './connect.js'

export const mapLabels={
  mapIntro:'古镇地图 · 史料残卷',wanan:'寻找万安桥',records:'历史地图档案',
  links:'连接桥与庙',meaning:'桥挑庙',summary:'桥庙格局总结'
}
const caption='由金泽居民王建金于1992年5月根据历史记忆绘制，回溯呈现1930年前后金泽镇桥梁、街坊及寺庙的分布情况，并非1930年的原始测绘地图。'

export async function enterMap(nav,typing,timing,reduced,cursor){
  const root=document.createElement('div')
  root.id='wanan'
  const {signal,later,cleanup}=nav
  cleanup(()=>root.remove())
  document.title='一座古镇，许多座桥 · 金泽百态图'
  document.body.append(root)
  cursor(root)
  const get=s=>root.querySelector(s)
  const wait=ms=>new Promise(resolve=>later(resolve,reduced()?0:ms))
  const cue=detail=>root.dispatchEvent(new CustomEvent('observation-sound',{detail,bubbles:true}))
  function art(file,alt){
    const image=new Image()
    const path='chapters/wanan/assets/'+file
    image.src=path
    image.alt=alt
    image.draggable=false
    return image
  }
  const map=art('map.png','金泽古镇手绘地图')
  const history=art('history.jpg','王建金手绘金泽镇历史地图')
  const diagram=art('bridge-temple-connection.png','桥庙空间关系示意')
  // The three source images keep their own aspect ratios. Overlays use source coordinates.
  async function write(el,read){
    const text=el.textContent
    el.replaceChildren(...Array.from(text,c=>{
      if(c==='\n')return document.createElement('br')
      const span=document.createElement('span')
      span.className='waiting'
      span.textContent=c
      return span
    }))
    el.hidden=false
    let skip=read||reduced()
    el.onclick=()=>{skip=true;typing.stop()}
    for(const span of el.querySelectorAll('span')){
      if(signal.aborted)return
      span.className=''
      if(!skip){
        typing.key(span.textContent)
        await wait(timing.character)
      }
    }
    el.onclick=null
    typing.stop()
  }
  function advance(name,data={}){
    nav.node.data.read=true
    nav.checkpoint(name,data)
    root.dataset.scene=name
  }
  async function fade(el){
    if(!reduced())await el.animate([{opacity:1},{opacity:0}],{duration:520,fill:'forwards'}).finished
    el.remove()
  }
  function unfold(){
    root.innerHTML=`<div class="chart"><div class="atlas">
      <svg viewBox="0 0 620 465"><path class="arch" d="M261 237 Q292 213 317 236 L317 250 Q291 228 262 255Z"/></svg>
      <span class="tag">万安桥</span></div></div>`
    get('.atlas').prepend(map)
  }
  async function introduction(read){
    const scroll=art('history-scroll.png','')
    if(!read){
      cue('unfold-map')
      if(!reduced())await get('.chart').animate([{clipPath:'inset(0 49.8%)'},{clipPath:'inset(0 0)'}],{duration:1250,easing:'ease-in-out'}).finished
      await wait(1000)
    }
    await scroll.decode()
    if(signal.aborted)return
    root.insertAdjacentHTML('beforeend',`<div class="fragment">
      <div class="roll-art" aria-hidden="true"><div class="roll-paper"></div></div>
      <div class="roll-copy" hidden>
      <p>金泽的古桥，不止一座。\n河道穿过古镇，桥一座接着一座。</p>
      <div hidden><p>明代顾伯骐所撰《地藏殿记》已有“金泽多佛刹，\n四十二虹桥，桥各有庙，供散圣”的记载。</p>
      <p class="waiting">据1897年《金泽志》记载，金泽历史上曾有42座庙宇，\n最早建于东晋，大多建于宋、元、明、清时期。</p></div>
      <small class="waiting">点击继续</small></div></div>`)
    const sheet=get('.fragment')
    const paper=get('.roll-paper')
    paper.append(scroll)
    // Cover the preprinted lines with three mirrored samples of the same blank paper.
    const texture=document.createElement('div')
    texture.className='paper-texture'
    paper.append(texture)
    for(let i=0;i<3;i++){
      const strip=scroll.cloneNode()
      strip.className='paper-strip'
      texture.append(strip)
    }
    const end=scroll.cloneNode()
    end.className='roll-end'
    get('.roll-art').append(end)
    if(!read&&!reduced()){
      // Drive the moving cap and paper edge from one frame, with 1% overlap.
      const duration=1450
      await new Promise(resolve=>{
        const start=performance.now()
        function frame(now){
          if(signal.aborted)return resolve()
          const t=Math.min(1,Math.max(0,(now-start)/duration))
          const eased=t*t*(3-2*t)
          sheet.style.setProperty('--remaining',(88*(1-eased))+'%')
          if(t<1)requestAnimationFrame(frame)
          else resolve()
        }
        frame(start)
      })
      if(signal.aborted)return
    }
    const copy=get('.roll-copy')
    copy.hidden=false
    await write(copy.firstElementChild,read)
    if(!read)await wait(420)
    const source=copy.querySelector('div')
    source.hidden=false
    for(const p of source.children){
      p.classList.remove('waiting')
      await write(p,read)
    }
    sheet.querySelector('small').className=''
    root.onclick=async()=>{
      root.onclick=null
      await fade(sheet)
      if(signal.aborted)return
      advance('wanan')
      exploreMap()
    }
  }
  function exploreMap(){
    root.insertAdjacentHTML('beforeend',`<p class="question">可你刚才看到的那句话，<br>为什么偏偏总是把桥和庙放在一起？</p>
      <p class="operation">点击地图上的万安桥看看。</p>`)
    const arch=get('.arch')
    arch.onclick=()=>{
      arch.onclick=null
      get('.question').remove()
      get('.operation').remove()
      advance('records')
      records(false)
    }
  }
  async function records(read){
    root.insertAdjacentHTML('beforeend',`<figure class="source">
      <button class="photo" aria-label="放大历史地图"><i></i></button>
      <figcaption>${caption}</figcaption></figure>
      <div class="citation"><p hidden>《金泽小志》记载：万安桥东堍有佛国亭，西堍有财神阁。</p>
      <button class="waiting">看看桥与庙的关系</button></div>`)
    const photo=get('.photo')
    photo.prepend(history)
    photo.onclick=()=>{
      const viewer=document.createElement('dialog')
      viewer.className='magnify'
      viewer.innerHTML='<button>关闭</button>'
      // Keep the archival photo untouched. The gold locator is a separate overlay.
      const detail=document.createElement('div')
      detail.className='detail-photo'
      detail.append(history.cloneNode(),photo.querySelector('i').cloneNode())
      viewer.prepend(detail)
      root.append(viewer)
      viewer.onclose=()=>viewer.remove()
      viewer.onclick=()=>viewer.close()
      viewer.showModal()
    }
    const scroll=art('history-scroll.png','')
    if(!read){
      cue('history-page')
      await wait(1250)
    }
    await write(get('.citation p'),read)
    const button=get('.citation button')
    button.className=''
    button.onclick=async()=>{
      button.disabled=true
      const old=document.createElement('div')
      old.append(...root.childNodes)
      root.append(old)
      await fade(old)
      if(signal.aborted)return
      advance('links')
      connections()
    }
  }
  function connections(){
    connect({root,nav,diagram,map,advance,wait,write,reduced})
  }
  const {name,data}=nav.node
  root.dataset.scene=name
  await Promise.all([map,history,diagram].map(img=>img.decode()))
  if(signal.aborted)return
  if(['links','meaning','summary'].includes(name))return connections()
  unfold()
  if(name==='mapIntro')return introduction(data.read)
  if(name==='wanan')return exploreMap()
  return records(data.read)
}
