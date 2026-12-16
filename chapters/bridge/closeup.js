// Coordinates are fractions of the source width, expressed in thousandths.
// The painting already contains the sketch, shop and pan.
const details={
  bridge:{
    path:'M448 153 Q562 82 670 80 Q760 80 902 143 L816 218 L772 233 C758 95 544 107 545 229 L456 244Z',
    text:'这是一座供人通行的桥。\n人们从这里经过，走向河的另一岸。',x:647,y:56
  },
  sketch:{path:'M35 219 C68 204 103 182 144 182 Q190 182 242 210 L252 276 L211 275 L197 266 C196 190 123 183 118 266 L93 277 L42 276Z'},
  shop:{
    path:'M238 137 L298 137 Q288 98 316 102 Q342 98 344 139 L417 145 L401 166 L390 286 L367 299 L341 292 L338 313 L287 308 L263 292Z',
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
  const offset=Math.max(0,Math.min(width-town.clientWidth,width*.65-town.clientWidth*.61))
  const progress=width>town.clientWidth?offset/(width-town.clientWidth):.5
  scene.style.setProperty('--position',progress)
  if(duration){
    // Keep the selected arch anchored, then carry its centre to the near arch.
    const x=width*.65-offset,y=town.clientHeight/2-height*.08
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

export function observe(town,scene,brush,reduced){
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
  hint.textContent='对照你的画稿，仔细看看眼前的景象。'
  document.body.append(bar,hint)
  let stroke
  function fit(){
    end()
    bar.hidden=scene.offsetWidth<=town.clientWidth
  }
  new ResizeObserver(fit).observe(town)
  bar.oninput=()=>{
    end()
    scene.style.setProperty('--position',bar.value)
  }
  brush.decode().then(()=>brushCursor(town,brush)).catch(()=>console.warn('毛笔素材加载失败'))
  cue(town,'water')
  const found=new Set()
  const count=document.createElement('span')
  function message(id){
    const {x,y,text}=details[id]
    const note=document.createElement('p')
    note.className='observation-note'
    note.style.left=x/10+'%'
    note.style.top=y/height*100+'%'
    note.textContent=text
    scene.append(note)
    if(id!=='temple') setTimeout(()=>note.remove(),5200)
  }
  function mark(id){
    shapes[id].classList.add('seen')
    message(id)
    cue(town,'confirm')
    if(id==='bridge'){
      shapes.sketch.classList.add('seen')
      town.dataset.state='FIND_DIFFERENCES'
      hint.textContent='找找看，眼前还有哪些没有被画进画稿的景物？'
      hint.append(count)
    }else{
      found.add(id)
      if(id==='shop') scene.classList.add('simmer')
    }
    count.textContent='已发现 '+found.size+'/2'
    if(found.size===2){
      town.dataset.state='OBSERVATION_COMPLETE'
      setTimeout(()=>{
        hint.classList.add('finished')
        town.dispatchEvent(new CustomEvent('observation-complete',{bubbles:true}))
      },4200)
    }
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
    if(!e.isPrimary || e.button!==0 || stroke) return
    town.setPointerCapture(e.pointerId)
    stroke={id:e.pointerId,last:point(e),started:false,done:false}
  }
  town.onpointermove=e=>{
    if(stroke?.id!==e.pointerId) return
    const a=stroke.last,b=point(e)
    const distance=Math.hypot(b.x-a.x,b.y-a.y)
    if(!stroke.started){
      if(distance*scene.clientWidth/1000<10) return
      stroke.started=true
      cue(town,'brush-start')
    }
    stroke.last=b
    draw(a,b)
    if(!distance || stroke.done || town.dataset.state==='OBSERVATION_COMPLETE') return
    const ids=town.dataset.state==='OBSERVE_BRIDGE'?['bridge']:['shop','temple']
    // Sample segments as well as endpoints so fast strokes cannot miss a target.
    const steps=Math.ceil(distance/4)
    for(let i=0;i<=steps;i++){
      const p=new DOMPoint(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps)
      const hit=ids.find(id=>!found.has(id) && shapes[id].isPointInFill(p))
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
  town.dataset.state='OBSERVE_BRIDGE'
}
