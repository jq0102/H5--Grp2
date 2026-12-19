import {colourLayer} from '../water/layers.js'

// Only the sign and the contents of the window use cutouts of image 71.
// The building, shutters and canopy belong to the underlying colour plate.
const street=[
  [70,1606.38,432.89,131.22,87.48,.24],
  ['sign',1584.86,275.27,359.85,235.05,.34],
  ['window',1537.34,246.68,454.36,284.07,.37],
  ['ice',1993.58,358.71,90.09,55.96,.48],
  [73,2010.61,463.06,66.37,51.28,.55],
  [74,1742.12,464.57,153.85,102.57,.7]
]
async function marketLayer(){
  const draw=await colourLayer(true,street)
  return (ctx,progress)=>{
    draw(ctx,progress)
    const t=progress?.t
    if(!t||t<=.47||t>=1)return
    // Steam stays inside the bakery window and clears before the final still.
    ctx.save()
    ctx.strokeStyle='#fff7dd'
    ctx.lineWidth=2.5
    ctx.lineCap='round'
    ctx.filter='blur(1.4px)'
    for(let i=0;i<3;i++){
      const f=(t-.47)*2.5-i*.16
      if(f<=0||f>=1)continue
      const x=1837+i*6,y=414-32*f
      ctx.globalAlpha=.7*Math.sin(Math.PI*f)
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.bezierCurveTo(x+7,y-8,x-8,y-11,x-2,y-19)
      ctx.stroke()
    }
    ctx.restore()
  }
}
export const marketRule={when:event=>event==='market',load:marketLayer}
