const clamp=(x,max)=>Math.max(0,Math.min(x,max))
export const bridgeX=.604

// Use the same crop for the ink canvas and the live scene.
export function framing(w,h,image){
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale
  const limit=Math.max(0,width-w)
  return {width,height,limit,start:limit*.08}
}

// The SVG follows the image's rendered pixels, including both cover offsets.
function region(town,image,outline){
  const ns='http://www.w3.org/2000/svg'
  const layer=document.createElementNS(ns,'svg')
  const path=document.createElementNS(ns,'path')
  layer.setAttribute('viewBox','0 0 '+image.naturalWidth+' '+image.naturalHeight)
  layer.setAttribute('aria-hidden','true')
  layer.classList.add('explore-layer')
  path.setAttribute('d',outline)
  layer.append(path)
  town.append(layer)
  return {layer,path}
}

export function explore(town,image,reduced,outline,onBridgeTap,snapshot={}){
  const {layer,path}=region(town,image,outline)
  const bar=document.createElement('input')
  bar.type='range'
  bar.id='panorama-position'
  bar.setAttribute('aria-label','古镇全景横向位置')
  bar.step='any'
  document.body.append(bar)
  let limit=0,offset=0,frame,drag,locked=false,moved=false
  function pan(value){
    offset=clamp(value,limit)
    image.style.objectPosition=(limit ? offset/limit*100 : 50)+'% 50%'
    layer.style.transform='translateX('+(-offset)+'px)'
    bar.value=offset
    if(limit) snapshot.progress=offset/limit
  }
  function stop(){
    path.classList.remove('pressed')
    cancelAnimationFrame(frame)
    if(drag) town.releasePointerCapture(drag.id)
    drag=null
  }
  function resize(){
    stop()
    const crop=framing(town.clientWidth,town.clientHeight,image)
    const progress=limit ? offset/limit : null
    layer.style.width=crop.width+'px'
    layer.style.height=crop.height+'px'
    layer.style.top=(town.clientHeight-crop.height)/2+'px'
    limit=crop.limit
    bar.max=limit
    bar.hidden=limit<1
    pan(moved && progress!==null ? progress*limit : (snapshot.progress??.08)*limit)
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(town)
  bar.oninput=()=>{
    stop()
    moved=true
    pan(Number(bar.value))
  }
  function down(e){
    if(locked || !e.isPrimary || e.button!==0 || drag) return
    stop()
    if(!e.target.closest('button'))town.setPointerCapture(e.pointerId)
    if(e.target===path) path.classList.add('pressed')
    drag={hit:e.target===path,originX:e.clientX,originY:e.clientY,id:e.pointerId,x:e.clientX,time:e.timeStamp,speed:0}
  }
  function withinTap(e){
    return Math.hypot(e.clientX-drag.originX,e.clientY-drag.originY)<=7
  }
  function move(e){
    if(drag?.id!==e.pointerId) return
    if(!drag.sliding && withinTap(e)) return
    if(!drag.sliding)town.setPointerCapture(e.pointerId)
    drag.sliding=true
    path.classList.remove('pressed')
    moved=true
    const delta=drag.x-e.clientX
    drag.speed=clamp(Math.abs(delta)/Math.max(8,e.timeStamp-drag.time),1.5)*Math.sign(delta)
    drag.x=e.clientX
    drag.time=e.timeStamp
    pan(offset+delta)
  }
  function up(e){
    if(drag?.id!==e.pointerId) return
    const {speed,time,hit,sliding}=drag
    const tapped=hit && !sliding && withinTap(e) && document.elementFromPoint(e.clientX,e.clientY)===path
    if(sliding)town.addEventListener('click',block,{capture:true,once:true})
    function block(event){event.stopPropagation()}
    setTimeout(()=>town.removeEventListener('click',block,true),0)
    drag=null
    path.classList.remove('pressed')
    if(tapped) onBridgeTap()
    if(!sliding) return
    if(reduced() || e.timeStamp-time>90 || Math.abs(speed)<.03) return
    const start=performance.now(),origin=offset
    function glide(now){
      const elapsed=Math.max(0,now-start)
      pan(origin+speed*120*(1-Math.exp(-elapsed/120)))
      if(elapsed<540 && offset>0 && offset<limit) frame=requestAnimationFrame(glide)
    }
    frame=requestAnimationFrame(glide)
  }
  function cancel(e){
    if(drag?.id===e.pointerId) stop()
  }
  const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel,lostpointercapture:cancel}
  for(const [name,fn] of Object.entries(events)) town.addEventListener(name,fn)
  return {
    lock(){
      locked=true
      stop()
      layer.remove()
      bar.disabled=true
      for(const [name,fn] of Object.entries(events)) town.removeEventListener(name,fn)
    },
    dispose(){
      observer.disconnect()
      bar.remove()
      const crop=framing(town.clientWidth,town.clientHeight,image)
      return {x:crop.width*bridgeX-offset,y:town.clientHeight/2+crop.height*.18}
    }
  }
}
