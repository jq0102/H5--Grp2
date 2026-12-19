import {openBook} from './book.js'
import {mix} from '../../core/sound.js'
import {highlight} from './brush.js'
// Coordinates are fractions of the source width, expressed in thousandths.
// The painting already contains the sketch, shop and pan.
const details={
  sketch:{path:'M35 219 C68 204 103 182 144 182 Q190 182 242 210 L252 276 L211 275 L197 266 C196 190 123 183 118 266 L93 277 L42 276Z'},
  bridge:{
    path:'M465.0 138.3 C535.0 110.0 590.8 79.2 665.0 80.0 C745.0 77.5 829.2 110.0 900.0 136.7 L874.2 160.0 L810.8 185.8 L815.8 204.2 L789.2 215.0 Q789.2 138.3 702.5 131.7 C630.0 120.0 562.5 146.7 545.8 229.2 L545.8 245.8 L520.8 243.3 L520.8 214.2 L492.5 213.3 L465.8 202.5 Z',
    contour:'M464.2 137.5 Q527.5 109.2 570.0 96.7 Q668.3 55.8 822.5 111.7 L897.5 136.7 M467.5 170.8 C595.0 110.8 675.8 71.7 870.0 159.2 M525.8 216.7 C535.0 159.2 598.3 120.8 660.8 127.5 C747.5 123.3 782.5 171.7 787.5 229.2 M545.8 228.3 Q572.5 133.3 698.3 130.8 M546.7 229.2 L609.2 215.0',
    text:'这是一座供人通行的桥。\n人们从这里经过，走向河的另一岸。',x:647,y:56
  },
  shop:{
    path:'M293 254 Q296 230 308 201 Q334 178 342 210 L347 267 Q319 290 291 266Z',
    text:'发现遗漏的生活痕迹',x:350,y:76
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
  const shapes={},hits={}
  for(const [id,item] of Object.entries(details)){
    const path=document.createElementNS(svg.namespaceURI,'path')
    hits[id]=new Path2D(item.path)
    path.setAttribute('d',item.contour||item.path)
    path.id='detail-'+id
    svg.append(path)
    shapes[id]=path
  }
  const probe=document.createElement('canvas').getContext('2d')
  const contains=(id,p)=>probe.isPointInPath(hits[id],p.x,p.y)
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
  const rustle=()=>mix.effect('brush')
  const snapshot=node.data
  bar.value=snapshot.position??bar.value
  scene.style.setProperty('--position',bar.value)
  cleanup(()=>{bar.remove();hint.remove()})
  document.body.append(bar,hint)
  let stroke
  function fit(){
    end()
    const distance=scene.offsetWidth-town.clientWidth
    bar.min=0
    bar.hidden=distance<=0||Number(bar.min)>=1||town.dataset.state==='BOOK'
    scene.style.setProperty('--position',bar.value)
  }
  const watcher=new ResizeObserver(fit)
  watcher.observe(town)
  cleanup(()=>watcher.disconnect())
  bar.oninput=()=>{
    end()
    if(sketch)review(true)
    nav.node.data.position=Number(bar.value)
    nav.node.data.adjusted=true
    scene.style.setProperty('--position',bar.value)
  }
  brush.decode().then(()=>brushCursor(town,brush)).catch(()=>console.warn('毛笔素材加载失败'))
  cue(town,'water')
  const order=['bridge','shop','temple']
  const prompts=['沿着古桥的轮廓描摹，观察这座连接两岸的桥。','桥边似乎还有些生活的痕迹，循着烟火气找找看。','抬眼望去，桥边的庙宇似乎还藏着另一段故事。']
  const steps=document.createElement('div')
  steps.id='trace-steps'
  for(const text of ['描摹古桥','寻访烟火','发现庙宇']){
    const label=document.createElement('span')
    label.textContent=text
    steps.append(label)
  }
  document.body.append(steps)
  cleanup(()=>steps.remove())
  let index=({board:0,search:1,temple:2,complete:3,book:3})[node.name]??0
  let busy=false,traced=0
  // The original sketch is a preview of the first target, never a fourth task.
  let sketch=index===0&&!snapshot.reviewed&&!snapshot.adjusted
  function targets(){return busy||index>=3?[]:[sketch?'sketch':order[index]]}
  function review(manual=false){
    if(!sketch)return
    end()
    sketch=false
    snapshot.reviewed=true
    if(manual)snapshot.adjusted=true
    highlight(shapes.sketch,'seen')
    stage()
  }
  function stage(){
    busy=false
    traced=0
    for(const [i,id] of order.entries()){
      highlight(shapes[id],!sketch&&i===index?'seeking':null)
      steps.children[i].className=i===index?'now':i<index?'past':''
    }
    scene.classList.toggle('simmer',index===1)
    if(index===3){
      hint.hidden=steps.hidden=bar.hidden=true
      town.dataset.state='BOOK'
      town.style.cursor='auto'
      openBook(nav,typing,timing,reduced)
      return
    }
    town.dataset.state=sketch?'TRACE_SKETCH':order[index]
    hint.textContent=sketch?'看看你的画稿，用笔描摹画中已有的景物。':prompts[index]
    const tip=document.createElement('span')
    tip.textContent='拖动滑条移动画面，按住鼠标或用手指描摹。'
    hint.append(tip)
    if(sketch){
      highlight(shapes.sketch,'seeking')
      later(()=>{if(!stroke)review()},reduced()?900:4200)
      return
    }
    const distance=scene.clientWidth-town.clientWidth
    if(distance<=0)return
    const from=Number(bar.value)
    const center=[.65,.32,.945][index]*scene.clientWidth
    const target=Math.min(1,Math.max(Number(bar.min),(center-town.clientWidth/2)/distance))
    if(node===nav.node&&snapshot.adjusted)return
    const start=performance.now()
    function focus(now){
      if(nav.signal.aborted)return
      const t=reduced()?1:Math.min(1,Math.max(0,(now-start)/950))
      bar.value=from+(target-from)*(.5-.5*Math.cos(Math.PI*t))
      scene.style.setProperty('--position',bar.value)
      if(t<1)requestAnimationFrame(focus)
      else {busy=false;bar.disabled=false}
    }
    busy=true
    bar.disabled=true
    focus(start)
  }
  function mark(id){
    if(id==='sketch')return review()
    busy=true
    end()
    cue(town,id==='temple'?'bell':'confirm')
    highlight(shapes[id],'seen')
    if(id==='bridge')highlight(shapes.sketch,'seen')
    const {x,y,text}=details[id]
    const note=document.createElement('p')
    note.className='observation-note'
    note.style.left=x/10+'%'
    note.style.top=Math.max(82,y)/height*100+'%'
    note.textContent=text
    scene.append(note)
    later(()=>{
      note.remove()
      checkpoint(['search','temple','book'][index++],{position:Number(bar.value)})
      stage()
    },reduced()?20:id==='shop'?1700:3200)
  }
  stage()
  function end(){
    if(!stroke) return
    if(stroke.started) cue(town,'brush-stop')
    stroke=null
    if(sketch)later(()=>{if(!stroke)review()},1800)
  }
  function draw(a,b){
    const line=document.createElementNS(svg.namespaceURI,'path')
    line.setAttribute('d','M'+a.x+' '+a.y+' L'+b.x+' '+b.y)
    line.classList.add('trace')
    svg.append(line)
    line.animate([{opacity:.36},{opacity:0}],reduced()?120:650).finished.then(()=>line.remove())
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
      shapes[id].classList.toggle('warm',contains(id,cursor))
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
      const hit=ids.find(id=>contains(id,p))
      if(hit){
        if(index===1)cue(town,'boil')
        traced+=distance/(steps+1)
        if(hit==='sketch')shapes.sketch.style.strokeWidth=.9+Math.min(1,traced/38)
        if(traced<(hit==='sketch'?38:index===0?30:12))continue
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
