const clamp=(x,max)=>Math.max(0,Math.min(x,max))
export const bridgeX=.604

// Use the same crop for the ink canvas and the live scene.
export function framing(w,h,image){
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale
  const limit=Math.max(0,width-w)
  return {width,height,limit,start:clamp(width*bridgeX-w/2,limit)}
}

export function explore(town,image,reduced){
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
    bar.value=offset
  }
  function stop(){
    cancelAnimationFrame(frame)
    if(drag) town.releasePointerCapture(drag.id)
    drag=null
  }
  function resize(){
    stop()
    const crop=framing(town.clientWidth,town.clientHeight,image)
    const progress=limit ? offset/limit : null
    limit=crop.limit
    bar.max=limit
    bar.hidden=limit<1
    pan(moved && progress!==null ? progress*limit : crop.start)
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
    if(locked || !limit || !e.isPrimary || e.button!==0 || drag) return
    stop()
    town.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,time:e.timeStamp,speed:0}
  }
  function move(e){
    if(drag?.id!==e.pointerId) return
    moved=true
    const delta=drag.x-e.clientX
    drag.speed=clamp(Math.abs(delta)/Math.max(8,e.timeStamp-drag.time),1.5)*Math.sign(delta)
    drag.x=e.clientX
    drag.time=e.timeStamp
    pan(offset+delta)
  }
  function up(e){
    if(drag?.id!==e.pointerId) return
    const {speed,time}=drag
    drag=null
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
      bar.disabled=true
      for(const [name,fn] of Object.entries(events)) town.removeEventListener(name,fn)
    },
    dispose(){
      observer.disconnect()
      bar.remove()
      const crop=framing(town.clientWidth,town.clientHeight,image)
      return (crop.limit ? crop.start/crop.limit*100 : 50)+'% 50%'
    }
  }
}
