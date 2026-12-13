// Compute the ink's arrival time once per pixel. Layered noise breaks up the wet edge.
export function wash(canvas, mount) {
  const w = canvas.width = 620
  const h = canvas.height = Math.round(w * innerHeight / innerWidth)
  const ctx = canvas.getContext('2d')
  const frame = ctx.createImageData(w,h)
  const arrival = new Float32Array(w*h)
  const random = Float32Array.from(arrival,()=>Math.random()-.5)
  const lerp = (a,b,t)=>a+(b-a)*t
  function noise(x,y,size) {
    const u=x/size,v=y/size
    const i=Math.floor(v)*w+Math.floor(u)
    const row = j=>lerp(random[j],random[j+1],u%1)
    return lerp(row(i),row(i+w),v%1)
  }
  const bounds = mount.getBoundingClientRect()
  const top = bounds.top/innerHeight*h
  const side = bounds.left/innerWidth*w
  let peak = 0
  for(let i=0;i<arrival.length;i++) {
    const x=i%w,y=Math.floor(i/w)
    const distance = Math.min(...[side,w-side,w*.32,w*.68].map(cx=>Math.hypot(x-cx,y-top)))
    const ripple = noise(x,y,47)*82+noise(x,y,17)*33+noise(x,y,6)*14+random[i]*7
    arrival[i]=Math.max(0,distance+ripple)
    peak=Math.max(peak,arrival[i])
    const shade=42+ripple*.48+random[i]*19
    frame.data.set([shade,shade+6,shade+3,0],i*4)
  }
  return progress=>{
    for(let i=0;i<arrival.length;i++){
      const depth=progress*(peak+50)-arrival[i]
      frame.data[i*4+3]=depth>40?255:Math.max(0,depth*5+(depth>10?55:0))
    }
    ctx.putImageData(frame,0,0)
  }
}
