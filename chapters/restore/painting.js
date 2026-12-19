import {waterRule} from '../water/layers.js'
import {marketRule} from '../market/layers.js'

export const temple='M145 152 Q165 201 205 100 L400 118 Q450 210 505 165 Q495 215 457 220 V326 L212 334 V218 Q150 209 145 152Z M65 208 L144 222 L182 228 L213 260 V340 L129 351 L44 350 L44 270 L4 265 Z M465 228 L572 222 L600 260 L590 330 L466 326Z'
const precinct=new Path2D(`M0 0 H530 V45 L383 45 L284 73 L230 51 L142 96 L141 171
 L198 92 L403 112 L506 160 L506 205 L532 118 H542 V207
 Q593 214 617 140 L570 120 L680 40 L810 65 L806 132 L755 158 L689 179 L652 216 L635 270 L626 321 L633 367 L650 400
 L678 440 L678 504 L652 520 L603 512 L603 535 L556 539 L528 532 L528 506 L537 505
 Q530 428 461 400 L436 415 L436 445 L344 460 L339 498 L340 523
 L273 536 L228 532 L228 541 L217 544 L216 510 L211 510 L211 546 L198 547 L198 531 L0 562 Z`)
// Only the masonry and banks, never the water visible under the arch.
const railing=new Path2D(`M133 427 L141 421 L141 376 Q147 366 155 376 L155 389
 L200 373 V359 Q210 350 216 361 L216 368 L259 356 V343 Q267 333 275 342
 L275 352 L319 340 V327 Q326 319 334 328 V338 L384 328 V317 Q391 310 398 318
 V327 L463 332 V322 Q472 312 480 323 V333 L536 346 V335 Q544 326 552 337
 V351 L613 370 V358 Q620 348 629 360 V374 L700 397 V468 L134 468Z`)
function surface(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}
export async function art(file){
  const img=new Image()
  img.src='chapters/restore/assets/'+file
  await img.decode()
  return img
}
const clamp=v=>Math.min(1,Math.max(0,v))
// Cache the paper grain and irregular arrival front once per scene.
function field(w,h){
  const ctx=surface(w,h)
  const data=ctx.createImageData(w,h)
  const distance=new Float32Array(w*h)
  const wear=new Float32Array(w*h)
  for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w)
    const ripple=Math.sin(x*.05+Math.cos(y*.1))+Math.cos(y*.12+x*.04)+
      Math.sin(x*.32+y*.17)*.45+Math.sin(x*12.81+y*78.23)*.3
    distance[i]=Math.hypot(x-340,(y-167)*1.12)+ripple*10
    wear[i]=clamp(.58+ripple*.27+.29*Math.sin(x*.03-y*.06))
  }
  return (radius,damage)=>{
    for(let i=0;i<distance.length;i++){
      const v=clamp((radius-distance[i])/90)
      data.data[i*4+3]=255*(damage?wear[i]*(1-v):v)
    }
    ctx.putImageData(data,0,0)
    return ctx.canvas
  }
}
async function templeLayer(){
  const [colour,market,people]=await Promise.all(['colour.png','market.png','visitors.png'].map(art))
  const mask=field(760,580), work=surface(760,580)
  const gate=new Path2D(temple)
  // Soften the pigment at the canopy and outer bank; exclude foreground flowers.
  const wash=surface(760,580)
  wash.clip(precinct)
  wash.drawImage(colour,0,0)
  const fringe=wash.getImageData(0,0,760,580)
  for(let i=0;i<760*580;i++){
    const x=i%760,y=Math.floor(i/760)
    const edge=Math.sin(x*.28)+Math.cos(y*.17)
    const bank=y>485?clamp((x+490-y+edge*4)/42):1
    const trees=x<560?clamp((530-x+y)/65):clamp((760-x-y*.24+edge*5)/65)
    // Smooth the sky near the roof without tinting blank paper.
    if(y<200 && x>125 && x<570 && fringe.data[i*4+2]>172){
      fringe.data[i*4+3]*=clamp((225-fringe.data[i*4+2])/53)
    }
    fringe.data[i*4+3]*=bank*trees
  }
  wash.putImageData(fringe,0,0)
  // Clip the single transparent group at the counter, then bring in the customers.
  const counter=new Path2D('M0 0 H500 V106 L426 110 L392 128 L360 190 L342 224 L390 260 L401 370 H0Z')
  function crowd(ctx,t){
    ctx.save()
    ctx.translate(22,291)
    ctx.scale(170/740,170/740)
    ctx.globalAlpha=clamp((t-.28)*2.4)
    ctx.drawImage(market,0,0,740,370)
    ctx.clip(counter)
    ctx.globalAlpha=clamp(t*3)
    ctx.drawImage(market,0,0,740,370)
    ctx.restore()
    ctx.save()
    ctx.globalAlpha=clamp((t-.55)*2.25)
    ctx.drawImage(people,489,293,141,70.5)
    ctx.restore()
    ctx.clip(railing)
    ctx.drawImage(wash.canvas,0,0)
  }
  return (ctx,{repair=1,colouring=1,life=1,gleam=0}={})=>{
    work.clearRect(0,0,760,580)
    work.save()
    if(repair<1){
      work.clip(gate)
      work.fillStyle='#fff9ed'
      work.fillRect(0,0,760,580)
      work.globalCompositeOperation='destination-in'
      work.drawImage(mask(repair*720,true),0,0)
      work.globalCompositeOperation='source-atop'
      work.fillStyle='rgba(244,190,75,'+Math.sin(Math.PI*repair)*.55+')'
      work.fillRect(0,0,760,580)
    }else if(colouring>0){
      work.clip(precinct)
      work.drawImage(wash.canvas,0,0)
      if(colouring<1){
        work.globalCompositeOperation='destination-in'
        work.drawImage(mask(colouring*740,false),0,0)
      }
      if(life>0){
        work.save()
        crowd(work,life)
        work.restore()
      }
      if(gleam>0){
        const x=1050*gleam-150
        const light=work.createLinearGradient(x-110,0,x+110,70)
        light.addColorStop(0,'#fff4ac00')
        light.addColorStop(.5,'#ffea9170')
        light.addColorStop(1,'#fff4ac00')
        work.globalCompositeOperation='source-atop'
        work.fillStyle=light
        work.fillRect(0,0,760,580)
      }
    }
    work.restore()
    ctx.drawImage(work.canvas,0,0)
  }
}

export const restorations=[{when:event=>event==='temple',load:templeLayer},waterRule,marketRule]
// Replay previews only the chapter being restored. Normal renders compose all earned layers.
export async function painting(canvas,line,memory,preview=-1){
  canvas.width=canvas.naturalWidth=2172
  canvas.height=canvas.naturalHeight=724
  const ctx=canvas.getContext('2d')
  const layers=await Promise.all(restorations.slice(0,Math.max(memory.count,preview+1)).map(rule=>rule.load()))
  return progress=>{
    ctx.drawImage(line,0,0)
    layers.forEach((draw,i)=>draw(ctx,i===preview?progress:undefined))
  }
}
