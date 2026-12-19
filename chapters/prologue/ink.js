import {framing} from '../bridge/panorama.js'
// ink.mp4 → ink-mask.jpg: ffmpeg -i ink.mp4 -vf 'scale=400:300,format=gray,tile=10x9' -frames:v 1 -q:v 2 ink-mask.jpg
// Decode once so the offline file needs neither video seeking nor autoplay.
function prepare(canvas,line,town,atlas,spec){
  const w=canvas.width=Math.min(1600,innerWidth*devicePixelRatio)
  const h=canvas.height=Math.round(w*innerHeight/innerWidth)
  const ctx=canvas.getContext('2d')
  const rect=line.getBoundingClientRect()
  const x=(rect.left+rect.width/2)*w/innerWidth
  const y=(rect.top+rect.height/2)*h/innerHeight
  const scene=document.createElement('canvas')
  scene.width=w
  scene.height=h
  const s=scene.getContext('2d')
  s.fillStyle='#efe5cb'
  s.fillRect(0,0,w,h)

  if(town){
    const view=town.firstElementChild
    const crop=framing(w,h,view)
    const left=town.focusY?(w-crop.width)/2:-crop.start
    const top=(h-crop.height)*(town.focusY?.()??.5)
    s.drawImage(view,left,top,crop.width,crop.height)
  }else{
    // Wet paper beneath the scroll before the shaft moves across it.
    const paper=s.createLinearGradient(0,0,0,h)
    paper.addColorStop(0,'#fff6e3')
    paper.addColorStop(1,'#f7ead4')
    s.fillStyle=paper
    s.fillRect(0,0,w,h)
  }

  const mask=document.createElement('canvas')
  const mw=mask.width=town?.maskWidth??560
  const mh=mask.height=Math.round(mw*h/w)
  const m=mask.getContext('2d',{willReadFrequently:true})
  const fw=atlas.naturalWidth/spec.columns, fh=atlas.naturalHeight/spec.rows
  const cx=x*mw/w, cy=y*mh/h
  const reach=Math.hypot(Math.max(cx,mw-cx),Math.max(cy,mh-cy))
  const distances=Float32Array.from({length:mw*mh},(_,i)=>
    Math.hypot(i%mw-cx,Math.floor(i/mw)-cy)/reach)
  const wet=new Uint8ClampedArray(mw*mh)
  const radius=h*.012
  function drop(t){
    ctx.clearRect(0,0,w,h)
    ctx.fillStyle=`rgba(31,33,29,${Math.min(1,t*5)})`
    ctx.beginPath()
    ctx.ellipse(x,y-h*.18*(1-t*t),radius,radius*(1+t*.7),0,0,Math.PI*2)
    ctx.fill()
  }
  function spread(t){
    const frame=Math.floor(t*(spec.frames-1))
    // Scale only the mask around the film's first blot, never the scroll.
    const width=reach*(.14+3.1*t)
    const height=width*fh/fw
    m.fillStyle='#fff'
    m.fillRect(0,0,mw,mh)
    m.drawImage(atlas,frame%spec.columns*fw,Math.floor(frame/spec.columns)*fh,fw,fh,
      cx-width*spec.originX,cy-height*spec.originY,width,height)
    const image=m.getImageData(0,0,mw,mh)
    const pixels=image.data
    const finish=Math.max(0,(t-.84)/.16)
    for(let i=0;i<wet.length;i++){
      // Feather peripheral splashes and let the scene follow the wet front.
      const d=distances[i]
      const edge=Math.max(0,Math.min(1,(1.55*t+.032-d)/(.022+.28*t)))
      const density=Math.max(0,1-pixels[4*i]/248)*edge
      wet[i]=255*Math.max(finish,density)
      const reveal=Math.min(1,Math.max(0,(t-.11-d*.51)/.24))
      pixels[i*4]=36
      pixels[i*4+1]=39
      pixels[i*4+2]=35
      pixels[i*4+3]=wet[i]*reveal
    }
    m.putImageData(image,0,0)
    ctx.globalCompositeOperation='copy'
    // A second, trailing front reveals the town only inside the wet area.
    ctx.drawImage(mask,0,0,w,h)
    ctx.globalCompositeOperation='source-in'
    ctx.drawImage(scene,0,0)
    ctx.globalCompositeOperation='destination-over'
    for(let i=0;i<wet.length;i++) pixels[i*4+3]=wet[i]*(town ? .83 : 1)
    m.putImageData(image,0,0)
    ctx.drawImage(mask,0,0,w,h)
    ctx.globalCompositeOperation='source-over'
  }
  return {drop,spread}
}

export async function wash(canvas,line,town,timing,sound,atlas,spec){
  canvas.hidden=false
  let effect=prepare(canvas,line,town,atlas,spec)
  let started=false
  const resize=()=>{effect=prepare(canvas,line,town,atlas,spec)}
  window.addEventListener('resize',resize)
  sound('drop')
  try{
    await new Promise(resolve=>{
      const start=performance.now()
      function tick(now){
        const elapsed=Math.max(0,now-start)
        if(elapsed<timing.drop) effect.drop(elapsed/timing.drop)
        else {
          if(!started){sound('spread');started=true}
          const t=Math.min(1,(elapsed-timing.drop)/timing.bloom)
          effect.spread(t)
          if(t===1) return resolve()
        }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
  } finally {
    window.removeEventListener('resize',resize)
  }
}
