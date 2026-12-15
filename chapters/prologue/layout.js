// Anchor the scroll independently of the current dialogue height.
export function layout(room,mount,panel,desk) {
  const w=room.clientWidth, h=room.clientHeight
  const top=h*(h<=560 ? .627 : h<=680 ? .602 : .5451)
  // One scale for all three stages, even on short landscape screens.
  const em=parseFloat(getComputedStyle(panel).fontSize)
  const scaleLimit=h<=680 ? 20.8 : 21.5
  const panelScale=Math.min(1,w*.94/panel.offsetWidth,(top-h*desk.gap)/(scaleLimit*em))
  panel.style.setProperty('--panel-scale',panelScale)
  const bottom=Math.min(h*(1-desk.bottom),Math.max(h*.86,w*.65))
  const available=bottom-top
  const width=Math.min(w*desk.width,available*2.15/.72)
  const scale=width/mount.offsetWidth
  const height=mount.offsetHeight*scale
  // Perspective causes the near edge to expand by ~8%. Keep it inside the viewport.
  const tilt=Math.acos(Math.min(1,available*.992/height))
  const depth=height*Math.sin(tilt)/2
  const distance=Math.max(width*1.38,depth*12)
  const near=height*Math.cos(tilt)/2/(1-depth/distance)
  const center=bottom-near
  mount.style.left=(w-mount.offsetWidth)/2+'px'
  mount.style.top=(center-mount.offsetHeight/2)+'px'
  mount.style.transform=`perspective(${distance}px) rotateX(${tilt}rad) scale(${scale})`
  // Keep the near edge on the table when cover crops the 4:3 source.
  const crop=Math.max(0,w*1086/1448-h)
  const offset=941*w/1448-bottom
  document.body.style.setProperty('--focus',crop ? Math.min(1,Math.max(0,offset/crop))*100+'%' : '50%')
}
