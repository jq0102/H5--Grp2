import {openBook} from './book.js'
import {highlight,brushSound} from './brush.js'
// Coordinates are fractions of the source width, expressed in thousandths.
// The painting already contains the sketch, shop and pan.
const details={
  bridge:{
    path:'M448 153 Q562 82 670 80 Q760 80 902 143 L816 218 L772 233 C758 95 544 107 545 229 L456 244Z',
    text:'这是一座供人通行的桥。\n人们从这里经过，走向河的另一岸。',x:647,y:56
  },
  sketch:{path:'M35 219 C68 204 103 182 144 182 Q190 182 242 210 L252 276 L211 275 L197 266 C196 190 123 183 118 266 L93 277 L42 276Z'},
  shop:{
    path:'M293 254 Q296 230 308 201 Q334 178 342 210 L347 267 Q319 290 291 266Z',
    text:'发现遗漏的生活痕迹',x:326,y:76
  },
  temple:{
    path:'M923 0 Q950 23 1000 17 L1000 92 Q942 110 892 101 L939 67 Q886 63 879 25 Q907 48 953 41 Q925 25 923 0Z',
    text:'可除了通行之外，\n这座桥似乎还连接着什么。',x:886,y:149
  }
}

export function loadBrush(){
  const image=new Image()
  const path='chapters/bridge/assets/brush.jpg'
  image.src=path
  return image
}

function brushCursor(town,image){
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches) return
  // Clip the baked-in checkerboard of the supplied 800px JPEG at render time.
  const tile=document.createElement('canvas')
  tile.width=tile.height=88
  const ctx=tile.getContext('2d')
  ctx.scale(.22,.22)
  ctx.imageSmoothingQuality='high'
  const outline=new Path2D('M72 361 Q87 358 94 335 Q102 312 116 304 Q118 292 149 257 L241 123 L290 54 L302 35 L314 40 C326 38 317 20 327 23 Q338 42 314 41 L317 54 L302 69 L160 272 Q141 314 129 319 Q115 365 72 361 M322 37 Q325 19 329 30 Q331 36 322 37')
  ctx.save()
  ctx.clip(outline,'evenodd')
  ctx.drawImage(image,0,0,400,400)
  ctx.restore()
  ctx.globalCompositeOperation='destination-over'
  ctx.shadowBlur=5
  ctx.shadowColor='white'
  ctx.fillStyle='white'
  ctx.fill(outline,'evenodd')
  town.style.setProperty('--brush','url("'+tile.toDataURL()+'") 16 79, auto')
}

export async function approach(town,far,near,focus,duration){
  const scene=document.createElement('div')
  scene.id='riverside'
  town.append(scene)
  scene.append(near)
  near.hidden=false
  const ratio=near.naturalHeight/near.naturalWidth
  const width=Math.max(town.clientWidth,town.clientHeight/ratio)
  const height=width*ratio
  const offset=0
  const progress=width>town.clientWidth?offset/(width-town.clientWidth):.5
  scene.style.setProperty('--position',progress)
  if(duration){
    // Keep the selected arch anchored, then carry its centre to the near arch.
    const x=town.clientWidth*.7,y=town.clientHeight/2-height*.08
    const zoom=3.2
    const dx=Math.min(0,Math.max(town.clientWidth*(1-zoom),x-focus.x*zoom))
    const dy=Math.min(0,Math.max(town.clientHeight*(1-zoom),y-focus.y*zoom))
    const opts={duration,easing:'cubic-bezier(.42,0,.24,1)',fill:'both'}
    far.style.transformOrigin='0 0'
    const push=far.animate([{transform:'none'},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+zoom+')'}],opts)
    const reveal=scene.animate([{opacity:0,offset:0},{opacity:0,offset:.63},{opacity:1}],opts)
    await Promise.all([push.finished,reveal.finished])
    far.hidden=true
    push.cancel()
    reveal.cancel()
  }
  far.hidden=true
  return scene
}

// Optional chapter audio hooks. No synthesized fallback or extra playback.
function cue(town,name){
  town.dispatchEvent(new CustomEvent('observation-sound',{detail:name,bubbles:true}))
}

export function observe(town,scene,brush,reduced,nav,typing,timing){
  const art=scene.querySelector('img')
  const height=1000*art.naturalHeight/art.naturalWidth
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 1000 '+height)
  scene.append(svg)
  const shapes={}
  for(const [id,item] of Object.entries(details)){
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',item.path)
    path.id='detail-'+id
    svg.append(path)
    shapes[id]=path
  }
  const bar=document.createElement('input')
  bar.id='near-position'
  bar.type='range'
  bar.min=0
  bar.max=1
  bar.step='any'
  bar.value=scene.style.getPropertyValue('--position')
  bar.setAttribute('aria-label','桥边近景横向位置')
  const hint=document.createElement('aside')
  hint.id='compare-hint'
  hint.setAttribute('aria-live','polite')
  const {cleanup,later,node,checkpoint}=nav
  const rustle=brushSound(nav)
  const snapshot=node.data
  bar.value=snapshot.position??(node.name==='search'?.4:0)
  scene.style.setProperty('--position',bar.value)
  cleanup(()=>{bar.remove();hint.remove()})
  document.body.append(bar,hint)
  let stroke
  function fit(){
    end()
    bar.hidden=scene.offsetWidth<=town.clientWidth
  }
  const watcher=new ResizeObserver(fit)
  watcher.observe(town)
  cleanup(()=>watcher.disconnect())
  bar.oninput=()=>{
    end()
    nav.node.data.position=Number(bar.value)
    scene.style.setProperty('--position',bar.value)
  }
  brush.decode().then(()=>brushCursor(town,brush)).catch(()=>console.warn('毛笔素材加载失败'))
  cue(town,'water')
  const found=new Set(snapshot.found||[])
  let traced=snapshot.traced||0
  const count=document.createElement('span')
  function message(id){
    const {x,y,text}=details[id]
    const note=document.createElement('p')
    note.className='observation-note'
    note.style.left=x/10+'%'
    note.style.top=y/height*100+'%'
    note.textContent=text
    scene.append(note)
    if(id!=='temple') later(()=>note.remove(),5200)
  }
  function position(){
    return {position:Number(bar.value),found:[...found]}
  }
  function book(){
    end()
    bar.disabled=true
    town.dataset.state='BOOK'
    town.style.cursor='auto'
    hint.hidden=true
    openBook(nav,typing,timing,reduced)
  }
  function search(){
    town.dataset.state='FIND_DIFFERENCES'
    highlight(shapes.sketch,'seen')
    for(const id of ['shop','temple'])highlight(shapes[id],found.has(id)?'seen':'seeking')
    scene.classList.toggle('simmer',!found.has('shop'))
    hint.textContent='再仔细看看眼前的景象，找出那些尚未被画进画稿的事物，并用毛笔描摹它们。'
    count.textContent='已发现遗漏景物：'+found.size+'/2'
    hint.append(count)
  }
  function review(){
    town.dataset.state='OBSERVE_BRIDGE'
    highlight(shapes.sketch,'seen')
    hint.textContent=''
    hint.hidden=true
    bar.disabled=true
    const from=Number(bar.value)
    const distance=scene.clientWidth-town.clientWidth
    const target=distance>0?Math.min(1,Math.max(0,(.65*scene.clientWidth-town.clientWidth/2)/distance)):0
    const start=performance.now()
    function focus(now){
      if(nav.signal.aborted)return
      const t=reduced()?1:Math.min(1,Math.max(0,(now-start)/1400))
      bar.value=from+(target-from)*(.5-.5*Math.cos(Math.PI*t))
      scene.style.setProperty('--position',bar.value)
      if(t<1)return requestAnimationFrame(focus)
      message('bridge')
      later(()=>{
        hint.hidden=false
        bar.disabled=false
        checkpoint('search',position())
        search()
      },3600)
    }
    requestAnimationFrame(focus)
  }
  function mark(id){
    cue(town,'confirm')
    if(id==='sketch'){
      checkpoint('review',position())
      review()
      return
    }
    found.add(id)
    checkpoint(found.size===2?'complete':'search',position())
    message(id)
    search()
    if(found.size===2){
      town.dataset.state='OBSERVATION_COMPLETE'
      later(()=>hint.classList.add('finished'),3100)
      later(()=>{
        checkpoint('book',position())
        book()
      },4000)
    }
  }
  if(node.name==='book')book()
  else if(node.name==='review')review()
  else if(node.name==='complete'){
    search()
    town.dataset.state='OBSERVATION_COMPLETE'
    const reopen=document.createElement('button')
    reopen.textContent='翻开古书'
    reopen.onclick=()=>{checkpoint('book',position());book()}
    hint.replaceChildren(count,reopen)
    message('temple')
  }else if(node.name==='search'){
    search()
    if(found.has('temple'))message('temple')
  }else{
    town.dataset.state='TRACE_SKETCH'
    highlight(shapes.sketch,'seeking')
    hint.textContent='看看你的画稿，用笔描摹画中已有的景物。'
  }
  function targets(){
    return town.dataset.state==='TRACE_SKETCH'?['sketch']:
      town.dataset.state==='FIND_DIFFERENCES'?['shop','temple'].filter(id=>!found.has(id)):[]
  }
  function end(){
    if(!stroke) return
    if(stroke.started) cue(town,'brush-stop')
    stroke=null
  }
  function draw(a,b){
    const line=document.createElementNS(svg.namespaceURI,'path')
    line.setAttribute('d','M'+a.x+' '+a.y+' L'+b.x+' '+b.y)
    line.classList.add('trace')
    svg.append(line)
    line.animate([{opacity:.58},{opacity:0}],reduced()?120:650).finished.then(()=>line.remove())
  }
  function point(e){
    const r=scene.getBoundingClientRect()
    return new DOMPoint((e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*1000/r.width)
  }
  town.onpointerdown=e=>{
    if(!targets().length || !e.isPrimary || e.button!==0 || stroke) return
    town.setPointerCapture(e.pointerId)
    stroke={id:e.pointerId,last:point(e),started:false,done:false}
  }
  town.onpointermove=e=>{
    const cursor=point(e)
    for(const id of targets()){
      shapes[id].classList.toggle('warm',shapes[id].isPointInFill(cursor))
    }
    if(stroke?.id!==e.pointerId || stroke.done) return
    const a=stroke.last,b=point(e)
    const distance=Math.hypot(b.x-a.x,b.y-a.y)
    if(!stroke.started){
      if(distance*scene.clientWidth/1000<10) return
      stroke.started=true
      cue(town,'brush-start')
    }
    stroke.last=b
    rustle()
    draw(a,b)
    if(!distance || stroke.done || town.dataset.state==='OBSERVATION_COMPLETE') return
    const ids=targets()
    // Sample segments as well as endpoints so fast strokes cannot miss a target.
    const steps=Math.ceil(distance/4)
    for(let i=0;i<=steps;i++){
      const p=new DOMPoint(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps)
      const hit=ids.find(id=>!found.has(id) && shapes[id].isPointInFill(p))
      if(hit==='sketch'){
        traced+=distance/(steps+1)
        nav.node.data.traced=traced
        shapes.sketch.style.strokeWidth=1.6+Math.min(1,traced/38)
        if(traced<38)continue
      }
      if(hit){
        stroke.done=true
        mark(hit)
        break
      }
    }
  }
  town.onpointerup=town.onpointercancel=town.onlostpointercapture=e=>{
    if(stroke?.id===e.pointerId) end()
  }
  town.onpointerleave=()=>Object.values(shapes).forEach(s=>s.classList.remove('warm'))
}
