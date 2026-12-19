import {W,H} from '../../core/view.js'

export const waterArt='chapters/water/assets/'
export const bounds=t=>Math.min(1,Math.max(0,t))

function surface(){
  const tile=document.createElement('canvas')
  tile.width=W
  tile.height=H
  return tile.getContext('2d')
}

export async function image(src){
  const item=new Image()
  item.src=src
  item.draggable=false
  await item.decode()
  return item
}

// Keep the approved brush edge on both sides of the water / street division.
// The temple crowds are already painted underneath this plate.
export async function colourLayer(street,parts){
  const base=street?'chapters/market/assets/':waterArt
  const [colour,bank,...items]=await Promise.all([
    image('chapters/restore/assets/colour.png'),image(waterArt+'bank-mask.png'),
    ...parts.map(([id])=>image(base+'part-'+id+'.png'))
  ])
  const pigment=surface()
  pigment.drawImage(colour,0,0)
  pigment.globalCompositeOperation=street?'destination-out':'destination-in'
  pigment.drawImage(bank,0,0)
  if(!street){
    pigment.globalCompositeOperation='destination-out'
    // Preserve the temple and the figures behind the railing without a hard seam.
    for(const [x,y,w,h] of [[0,285,196,95],[484,287,151,82]]){
      pigment.shadowColor='black'
      pigment.shadowBlur=10
      pigment.fillRect(x,y,w,h)
    }
  }
  const wash=surface()
  const [x,y]=street?[1760,375]:[1030,532]
  return (ctx,{t=1}={})=>{
    if(!t)return
    if(t<.76){
      const radius=(street?890:1510)*t/.76
      wash.globalCompositeOperation='copy'
      wash.drawImage(pigment.canvas,0,0)
      const fade=wash.createRadialGradient(x,y,Math.max(0,radius-190),x,y,radius)
      fade.addColorStop(0,'#000')
      fade.addColorStop(1,'transparent')
      wash.globalCompositeOperation='destination-in'
      wash.fillStyle=fade
      wash.fillRect(0,0,W,H)
      ctx.drawImage(wash.canvas,0,0)
    }else ctx.drawImage(pigment.canvas,0,0)
    ctx.save()
    ctx.imageSmoothingQuality='high'
    // Travel the small difference between the boat positions in 56 and 76.
    const drift=bounds((1-t)/.68)
    items.forEach((item,i)=>{
      const [id,left,top,w,h,start]=parts[i]
      const boat=id===50||id===54
      ctx.globalAlpha=bounds((t-start)/.28)
      ctx.drawImage(item,left-(boat?17*drift:0),top-(boat?2*drift:0),w,h)
    })
    ctx.restore()
  }
}

// Coordinates include the artwork's original transparent margins. The two
// porters come from separate masks of image 52, with the grain sacks in front.
const cargo=[
  [50,844.67,524.9,321.27,159.88,.18],
  [54,959.3,354.46,209.66,105.58,.27],
  ['carrierA',1377.6,371.28,149.83,77.13,.44],
  ['carrierB',1409.95,373.11,147.61,77.39,.51],
  ['grain',1514.09,425.51,120.15,58.51,.57],
  [53,1270.02,455.52,141.78,70.89,.69]
]
export const waterRule={when:event=>event==='water',load:()=>colourLayer(false,cargo)}
