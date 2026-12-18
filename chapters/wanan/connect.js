// Each adjacent pair is one link, in the illustration's 2172 × 724 coordinate space.
const anchors=[365,650,1522,1807]
const height=448
const temples=['西堍 · 财神阁','东堍 · 佛国亭']
const outlines=[
 'M32 260 Q124 283 210 172 Q283 263 387 257 L355 320 L329 324 V466 H368 V517 H55 V467 H88 V325 L56 310Z',
 'M638 482 L656 432 L994 267 H1178 L1516 432 L1534 482 V511 H1262 C1214 301 958 301 910 511 H638Z',
 'M1785 257 Q1883 274 1961 175 Q2039 264 2140 260 L2110 315 L2080 325 V467 H2114 V517 H1809 V467 H1845 V325 L1810 311Z'
]
function chimes(nav){
  let audio
  nav.cleanup(()=>audio?.close())
  return complete=>{
    const Engine=window.AudioContext||window.webkitAudioContext
    if(!Engine)return
    audio??=new Engine()
    if(audio.state==='suspended')audio.resume()
    const notes=complete?[523,659,784]:[523]
    notes.forEach((hz,i)=>{
      const tone=audio.createOscillator(),level=audio.createGain()
      const start=audio.currentTime+.14*i
      tone.frequency.value=hz
      level.gain.setValueAtTime(0,start)
      level.gain.linearRampToValueAtTime(.031,start+.018)
      level.gain.exponentialRampToValueAtTime(.0001,start+.38)
      tone.connect(level).connect(audio.destination)
      tone.start(start)
      tone.stop(start+.4)
    })
  }
}
export function connect({root,nav,diagram,advance,wait,write,reduced,map}){
  const {name,data}=nav.node
  const linked=new Set(name==='links'?data.linked:[0,1])
  const sound=chimes(nav)
  root.innerHTML=`<div class="relation">
    <p class="instructions">一座桥，两座庙。<br>试着将它们连接起来，看看其中的联系。</p>
    <div class="drawing">
      <svg viewBox="0 0 2172 724">${outlines.map(d=>'<path d="'+d+'"/>').join('')}</svg>
      <span style="left:9.8%">财神阁</span><span style="left:50%">万安桥</span><span style="left:90.2%">佛国亭</span>
    </div>
    <div class="operation">按住发光节点，拖动连线，连接万安桥与两侧的庙宇。<br><small></small></div>
    <small class="disclaimer">桥庙空间关系示意</small>
  </div>`
  const get=s=>root.querySelector(s)
  const drawing=get('.drawing'),svg=get('svg')
  map.className='relation-map'
  map.alt=''
  get('.relation').prepend(map)
  drawing.prepend(diagram)
  const shapes=svg.querySelectorAll('path')
  const labels=drawing.querySelectorAll('span')
  const nodes=anchors.map((x,i)=>{
    const node=document.createElement('div')
    node.className='pin'
    node.style.left=x/2172*100+'%'
    node.style.top=height/724*100+'%'
    node.onpointerdown=e=>start(e,i)
    drawing.append(node)
    return node
  })
  let drag
  function line(i){
    const el=document.createElementNS(svg.namespaceURI,'line')
    for(const [k,v] of Object.entries({x1:anchors[i],x2:anchors[i],y1:height,y2:height}))el.setAttribute(k,v)
    svg.append(el)
    return el
  }
  function progress(){
    get('.operation small').textContent='已连接：'+linked.size+'/2'
  }
  function seal(side,animate,from){
    const i=side*2
    line(i).setAttribute('x2',anchors[i+1])
    nodes[i].classList.add('fixed')
    nodes[i+1].classList.add('fixed')
    labels[i].textContent=temples[side]
    if(animate){
      if(!reduced()){
        const light=line(from)
        light.setAttribute('x2',anchors[from^1])
        light.classList.add('glint')
        light.animate([{strokeDashoffset:70},{strokeDashoffset:-285}],850)
          .finished.then(()=>light.remove())
      }
      labels[i].classList.add('confirmed')
      shapes[i].classList.add('lit')
    }
    progress()
  }
  function start(e,i){
    if(drag||!e.isPrimary||e.button!==0||linked.has(i>>1))return
    e.preventDefault()
    drawing.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,i,el:line(i)}
  }
  function cancel(e){
    if(drag?.id!==e.pointerId)return
    const {el}=drag
    drag=null
    el.animate([{opacity:1},{opacity:0}],{duration:reduced()?0:420,fill:'forwards'}).finished.then(()=>el.remove())
  }
  function move(e){
    if(drag?.id!==e.pointerId)return
    const {el,i}=drag
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    el.setAttribute('x2',pt.x)
    el.setAttribute('y2',pt.y)
    const scale=svg.getBoundingClientRect().width/2172
    if(Math.hypot(pt.x-anchors[i^1],pt.y-height)*scale>Math.max(26,scale*70))return
    el.setAttribute("x2",anchors[i^1])
    el.setAttribute("y2",height)
    if(e.type!=="pointerup")return
    drag=null
    el.remove()
    linked.add(i>>1)
    seal(i>>1,true,i)
    sound(linked.size===2)
    if(linked.size===1)advance('links',{linked:[...linked]})
    else{
      advance('meaning')
      reveal(false)
    }
  }
  drawing.onpointermove=move
  drawing.onpointerup=e=>{move(e);cancel(e)}
  drawing.onlostpointercapture=drawing.onpointercancel=cancel
  progress()
  linked.forEach(side=>seal(side,false))
  if(name!=='links')reveal(data.read||name==='summary')
  async function reveal(read){
    if(!read){
      await wait(550)
      svg.querySelectorAll('line:not(.glint)').forEach((el,i)=>el.classList.add('pulse'+i))
      await wait(850)
      svg.classList.add('together')
      drawing.classList.add('raised')
      get('.operation').classList.add('leaving')
      get('.instructions').classList.add('leaving')
      await wait(900)
    }
    drawing.classList.add('raised')
    get('.operation').remove()
    get('.instructions').remove()
    get('.relation').insertAdjacentHTML('beforeend','<strong>桥挑庙</strong><div class="meaning"></div>')
    if(!read&&!reduced())await get('strong').animate([{opacity:0,filter:'blur(10px)'},{opacity:1,filter:'blur(0)'}],1300).finished
    if(nav.signal.aborted)return
    await showText(name==='summary',data.read)
  }

  async function showText(summary,read){
    const area=get('.meaning')
    const paragraphs=summary?[
      '金泽地处江南水网地区，历史上是重要的水运及商业市镇。',
      '古桥承担交通功能，庙宇承担祭祀、祈福等信仰功能，\n两者又与沿河街市相连，逐渐形成独特的桥庙空间格局。'
    ]:[
      '这种一座桥连接两座庙宇的空间格局，被当地称为“桥挑庙”。',
      '两座建筑原貌今已不存，但在当地人的记忆中，“桥桥有庙”的格局依然清晰。'
    ]
    area.replaceChildren(...paragraphs.map(text=>{
      const p=document.createElement('p')
      p.className='waiting'
      p.textContent=text
      return p
    }))
    if(!read&&!reduced())area.animate([{opacity:0},{opacity:1}],600)
    for(const p of area.children){
      if(nav.signal.aborted)return
      p.className=''
      await write(p,read)
    }
    if(nav.signal.aborted)return
    const action=document.createElement(summary?'button':'small')
    action.className='relation-action'
    get('.relation').append(action)
    if(summary){
      action.textContent='顺着桥头老街去看看'
      action.onclick=()=>action.dispatchEvent(new CustomEvent('next-section',{bubbles:true,detail:'old-street'}))
      return
    }
    action.textContent='点击继续'
    root.onpointerup=e=>{if(e.pointerType==='touch')root.onclick?.()}
    root.onclick=async()=>{
      root.onclick=root.onpointerup=null
      action.remove()
      if(!reduced())await area.animate([{opacity:1},{opacity:0}],480).finished
      if(nav.signal.aborted)return
      advance('summary')
      await showText(true,false)
    }
  }
}
