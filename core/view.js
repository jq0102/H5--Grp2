export const W = 2172, H = 724
export const clamp = (n, max) => Math.max(0, Math.min(n, max))

export function geometry(width, height, progress) {
  const scale = height / H
  const range = Math.max(0, W * scale - width)
  const left = Math.max(0, (width - W * scale) / 2) - progress * range
  return {scale, range, left, point: (x,y) => [(x-left)/scale, y/scale]}
}

export function mountView(view, world, update, select) {
  let progress = 0, gesture, layout
  world.style.width = W+'px'
  world.style.height = H+'px'
  function render(value) {
    progress = clamp(value, 1)
    layout = geometry(view.clientWidth, view.clientHeight, progress)
    const {left, scale, range} = layout
    world.style.transform = `translate3d(${left}px,0,0) scale(${scale})`
    update(progress, range, Math.min(1, view.clientWidth/(W*scale)))
  }
  new ResizeObserver(() => { gesture = null; render(progress) }).observe(view)
  render(0)
  view.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, progress, target:e.target.closest('.target')}
    view.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (gesture?.id !== e.pointerId) return
    const dx = e.clientX-gesture.x
    if (Math.hypot(dx,e.clientY-gesture.y)>7) gesture.drag = true
    if (gesture.drag && layout.range) render(gesture.progress-dx/layout.range)
  }
  view.onpointermove = move
  view.onpointerup = e => {
    if (gesture?.id !== e.pointerId) return
    move(e)
    const {drag,target} = gesture
    gesture = null
    const rect = view.getBoundingClientRect()
    if (!drag && target?.isConnected) select(target.dataset.id,layout.point(e.clientX-rect.left,e.clientY-rect.top))
  }
  view.onpointercancel = view.onlostpointercapture = e => {
    if (gesture?.id === e.pointerId) gesture = null
  }
  return delta => render(delta && layout.range ? progress+delta*view.clientWidth*.6/layout.range : 0)
}
