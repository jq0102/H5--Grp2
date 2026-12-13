import {W,H} from './view.js'

function layer({id,src,x=0,y=0,w=W,h=H,z,opacity=1,visible=true,mask='none',label,hit,motion}) {
  const node = document.createElement('div')
  node.className = 'layer'
  node.dataset.id = id
  Object.assign(node.style, {
    left:x+'px',top:y+'px',width:w+'px',height:h+'px',zIndex:z,opacity,
    background:src ? `url("${src}") center/contain no-repeat` : '',
    webkitMaskImage:mask,maskImage:mask
  })
  node.hidden = !visible
  if (label) {
    const area = hit ? layer({...hit,id}) : node
    if (hit) node.append(area)
    area.classList.add('target')
    const pin = document.createElement('span')
    pin.className = 'pin'
    pin.textContent = label
    area.append(pin)
  }
  if (motion && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    node.animate(motion.frames,motion.options)
  return node
}

export function switchChapter(world, chapter, layers, count) {
  world.dataset.chapter = chapter.id
  world.replaceChildren(...[...layers,...chapter.elements].map(layer))
  reveal(world,layers,count,true)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    world.animate([{opacity:.45},{opacity:1}],{duration:parseFloat(getComputedStyle(world).getPropertyValue("--chapter-ms"))})
}

export function reveal(world,layers,count,instant=false) {
  layers.filter(item=>item.when).forEach(({id,duration,opacity=1},i)=>{
    const node = world.querySelector(`[data-id="${id}"]`)
    const ms = instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration
    node.style.transition = `opacity ${ms}ms ease`
    node.style.opacity = i<count ? opacity : 0
  })
}
