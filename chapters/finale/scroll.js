import {restorations,art} from '../restore/painting.js'
import {prepareScroll} from '../prologue/opening.js'
import {mix} from '../../core/sound.js'
import {layout} from '../prologue/layout.js'

// Registered chapters own their masks, occlusion and subjects. In development only,
// fill unregistered stretches with the approved colour plate, leaving paper seams.
export const companionLayers={water:null,market:null}
export const mountSpec={width:2492,height:1040,x:160,y:100,w:2172,h:724,first:1670,top:846,step:185,size:148}

export async function compose(ctx){
  const {line,memory,preview}=ctx
  const [colour,...layers]=await Promise.all([art('colour.png'),
    ...restorations.slice(0,preview?3:memory.count).map(rule=>rule.load()),
    ...Object.values(companionLayers).filter(Boolean).map(load=>load())])
  const roll=document.createElement('div')
  roll.className='painting'
  for(const complete of [false,true]){
    const canvas=document.createElement('canvas')
    canvas.width=mountSpec.w
    canvas.height=mountSpec.h
    const c=canvas.getContext('2d')
    c.drawImage(complete?colour:line,0,0)
    if(!complete&&preview&&layers.length<3){
      const patch=document.createElement('canvas')
      patch.width=canvas.width
      patch.height=canvas.height
      const p=patch.getContext('2d')
      p.drawImage(colour,0,0)
      p.globalCompositeOperation='destination-in'
      const g=p.createLinearGradient(0,0,2172,0)
      for(const [x,a] of [[0,0],[570,0],[815,.97],[1130,1],[1290,.25],[1460,.97],[2172,1]])
        g.addColorStop(x/2172,'rgba(0,0,0,'+a+')')
      p.fillStyle=g
      p.fillRect(0,0,2172,724)
      c.drawImage(patch,0,0)
    }
    layers.forEach(draw=>draw(c))
    roll.append(canvas)
  }
  return roll
}

export function scrollView(ctx,root,panel,painting,marks){
  const {config,nav,closedImage,reduced}=ctx
  const mount=document.createElement('div')
  mount.className='mounted'
  const frame=ctx.frame.cloneNode()
  const m=mountSpec
  Object.assign(mount.style,{width:m.width+'px',height:m.height+'px'})
  Object.assign(painting.style,{left:m.x+'px',top:m.y+'px',width:m.w+'px',height:m.h+'px'})
  marks.forEach((el,i)=>Object.assign(el.style,{left:m.first+i*m.step+'px',top:m.top+'px',width:m.size+'px'}))
  mount.append(painting,frame,...marks)
  root.append(mount)
  const bar=document.createElement('input')
  bar.type='range'
  bar.min=0
  bar.max=1
  bar.step='any'
  bar.value=.5
  bar.id='panorama-position'
  bar.setAttribute('aria-label','浏览画卷细节')
  bar.hidden=true
  root.append(bar)
  const full=painting.lastChild
  // Sweep a feathered, undulating front across the composited high-resolution plate.
  const plate=document.createElement('canvas')
  plate.width=full.width
  plate.height=full.height
  plate.getContext('2d').drawImage(full,0,0)
  const paint=full.getContext('2d')
  const mask=plate.cloneNode().getContext('2d')
  function reveal(t){
    paint.clearRect(0,0,m.w,m.h)
    if(t===0)return
    paint.drawImage(plate,0,0)
    if(t===1)return
    const x=t*(m.w+640)-320
    mask.clearRect(0,0,m.w,m.h)
    for(let y=0;y<m.h;y+=4){
      const edge=x+42*Math.sin(y*.013+t*15)+20*Math.sin(y*.029-t*17)
      const g=mask.createLinearGradient(edge-190,0,edge+190,0)
      g.addColorStop(0,'black')
      g.addColorStop(1,'transparent')
      mask.fillStyle=g
      mask.fillRect(0,y,m.w,4)
    }
    paint.save()
    paint.globalCompositeOperation='destination-in'
    paint.drawImage(mask.canvas,0,0)
    paint.restore()
  }
  let mode='desk',detail=false,drag
  function resize(){
    if(mode==='desk'){
      layout(root,mount,panel,config.desk)
      return
    }
    const w=root.clientWidth,h=root.clientHeight
    const reading=mode==='reading'
    const insight=mode==='insight',final=mode==='final'
    // Leave room above both shafts for the fixed back and stamp controls on 4:3.
    const narrow=w/h<1.55
    const scale=detail?Math.max(1.35*w/m.width,h*.74/m.height):
      Math.min(w*.94/m.width,h*(reading?.51:insight?(narrow?.47:.495):final?.54:.61)/m.height)
    const range=Math.max(0,m.width*scale-w)
    mount.style.left=((w-m.width)/2+range*(.5-bar.value))+'px'
    mount.style.top=(h*(reading?.317:insight?(narrow?.31:.296):final?.43:.407)-m.height/2)+'px'
    mount.style.transform='perspective(2400px) rotateX(0rad) scale('+scale+')'
  }
  const observer=new ResizeObserver(resize)
  observer.observe(root)
  nav.cleanup(()=>observer.disconnect())
  function show(next){
    mode=next
    detail=next==='view'&&!!nav.node.data.detail
    bar.value=detail?nav.node.data.position:.5
    bar.hidden=mode!=='view'
    resize()
  }
  function remember(){
    nav.node.data.detail=detail
    nav.node.data.position=Number(bar.value)
    resize()
  }
  bar.oninput=()=>{detail=true;remember()}
  mount.onpointerdown=e=>{
    if(mode!=='view'||e.button!==0||!e.isPrimary)return
    mount.setPointerCapture(e.pointerId)
    drag={x:e.clientX,value:Number(bar.value)}
  }
  mount.onpointermove=e=>{
    if(!drag||!mount.hasPointerCapture(e.pointerId))return
    const dx=drag.x-e.clientX
    if(!drag.moved&&Math.abs(dx)<5)return
    drag.moved=detail=true
    resize()
    bar.value=drag.value+dx/(mount.getBoundingClientRect().width-root.clientWidth)
    remember()
  }
  mount.onpointerup=()=>{
    if(drag&&!drag.moved){
      detail=!detail
      if(!detail)bar.value=.5
      remember()
    }
    drag=null
  }
  mount.onpointercancel=()=>drag=null
  async function roll(animate,wait){
    const closed=closedImage.cloneNode()
    await closed.decode()
    if(nav.signal.aborted)return
    const animation=prepareScroll(root,mount,frame,painting,closed,config)
    animation.trigger.remove()
    function draw(t){
      animation.draw(t)
      const inset=mountSpec.w*(1-t)/2+mountSpec.x
      marks.forEach(mark=>mark.style.clipPath='inset(0 '+Math.max(0,mark.offsetLeft+mark.offsetWidth+inset-m.width)+'px 0 0)')
    }
    mix.effect('roll')
    await animate(config.timing.unroll,t=>draw(1-t))
    await wait(1000)
    mix.effect('unroll')
    await animate(config.timing.unroll,draw)
    animation.finish()
  }
  function transition(on){
    mount.style.transition=on&&!reduced()?'transform 1.7s ease,top 1.7s ease,left 1.7s ease':''
  }
  resize()
  return {show,reveal,roll,transition}
}
