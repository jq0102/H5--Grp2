import {AncientBook} from '../../core/book.js'
import {scene,add,roll,restore,gallery,player,recording} from '../water/scene.js'
import {image} from '../water/layers.js'
import {marketRule} from './layers.js'
import {seller} from './cues.js'

export const marketLabels={
  people:'桥与人 · 岸上的空卷',alley:'街巷里的烟火',vendor:'街边小菜摊',
  bakery:'桥头糕点铺',house:'临街老宅门',marketSeal:'市井记忆解锁'
}
const shop={
  label:'走进空白的街巷',at:[1832,390],
  path:'M1594 266 H1971 L2140 306 V496 L2062 543 L1918 550 L1585 502 Z'
}
// Image 58, including its original margins. Each overlay has its own source box.
const places=[
  {id:'vendor',layer:59,at:[.678,.721],box:[.575,.574,.196],pin:[.666,.55],
    photos:[[62,'街边摆摊'],[63,'街边卖菜'],[64,'街头摆摊']],
    lines:['古镇的街边，依然有原住民在摆摊。售卖的丝瓜精和便宜糕饼，维系着最质朴的买卖。','只是面对旅游人流的起伏，这样的小本生意也显得有些吃力。']},
  {id:'bakery',layer:60,at:[.234,.795],box:[.151,.614,.176],pin:[.244,.593],
    photos:[[65,'金泽点心店'],[66,'街边食物贩卖']],
    lines:['桥头的糕点铺里，刚出炉的松糕标价3块钱一块。','据老板说，现在买糕的大多是游客和年轻人，本地老人极少买了。','而刚才在菜摊上，阿婆卖的一板糕只要15块钱。','同样在桥边，不同摊位售卖着不同价格与形式的糕点，也呈现出古镇传统买卖与游客消费并存的日常。']},
  {id:'house',layer:61,at:[.876,.577],box:[.518,.068,.52],pin:[.868,.347],
    photos:[[67,'诚信自助卖东西'],[68,'金泽王氏民宅'],[69,'郭家厅']],
    lines:['街角放着一个小摊，没有摊主，只有二维码和写着“诚信自助”的纸板。','虽然有些旧厂房变成了不对外开放的会所，但在这些无人看管的角落，现代商业里依然保留着最朴素的信任。']}
]
const town=[[77,'普济桥头聊天'],[78,'游船靠岸'],[79,'棉花被小店'],[80,'镇上餐馆']]
export const market={
  id:'market',seal:'市井记忆',layer:marketRule,
  sections:[
    {id:'people',name:'九 · 空巷寻访',x:1992,y:348,end:'people'},
    {id:'alley',name:'十 · 街巷烟火',x:1680,y:314,via:places.map(p=>p.id),end:'alley'},
    {id:'marketSeal',name:'十一 · 重拾烟火',x:1790,y:530,end:'marketSeal'}
  ],
  labels:marketLabels,nodes:Object.keys(marketLabels),
  audio:{scenes:Object.fromEntries(Object.keys(marketLabels).map(name=>[name,'market']))},
  enter:ctx=>scene(ctx,'market',marketLabels[ctx.nav.node.name],enter)
}

async function enter(ctx){
  const {node,nav,panel,root,assets,wait,sound}=ctx
  if(node.name==='people'){
    // The street hotspot reveals the exit. Merely opening this view earns nothing.
    let note
    function found(){
      node.data.found=true
      note.click()
      const button=add(note,'button','advance','返回长卷 →')
      button.onclick=ctx.finish
    }
    await roll(ctx,.98,node.data.found?null:shop,found)
    if(nav.signal.aborted)return
    note=panel(['桥画好了，水也画好了。可是，一座只有桥和水的镇子，依然像一座静止的模型。','今天住在这里的人，究竟过着怎样的生活？'],null,null,'high')
    if(node.data.found)found()
    return
  }
  if(node.name==='marketSeal'){
    return restore(ctx,2,{
      lines:['你终于明白，金泽的魂不在图纸里。','它不在那些被圈起来的会所里，也不在宏大的历史中。','它就在阿婆1块钱的丝瓜精里，在热气腾腾的松糕里，在无人值守摊位上的一份信任里。'],
      photos:award=>gallery(ctx,award,town),
      action:'返回长卷，前往终章'
    })
  }
  const index=places.findIndex(p=>p.id===node.name)
  const visited=node.data.visited??Math.max(0,index)
  const lane=add(root,'div','lane')
  const base=await image(assets+'58.webp')
  if(nav.signal.aborted)return
  base.alt='金泽街巷'
  lane.append(base)
  sound.bed('street',.31,440)
  function layer(p,animate){
    const overlay=add(lane,'img','cutout'+(animate?' appear':''))
    overlay.src=assets+'layer-'+p.layer+'.png'
    overlay.alt=marketLabels[p.id]
    const [x,y,w]=p.box
    Object.assign(overlay.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%'})
  }
  places.slice(0,visited).forEach(p=>layer(p,false))
  async function visit(i,fromStreet){
    const p=places[i]
    if(fromStreet){
      lane.querySelectorAll('button').forEach(b=>b.remove())
      root.querySelector('.note')?.click()
      root.querySelector('.note')?.remove()
      ctx.typing.stop()
      nav.checkpoint(p.id,{visited})
      root.dataset.stage=p.id
    }
    if(i>=visited)layer(p,true)
    const [x,y]=p.at
    // Clamp the zoom around each stop so the edge of the drawing stays in view.
    const zoom=2.1
    const offset=v=>Math.min(zoom-1,Math.max(1-zoom,(1-2*v)*zoom))*50
    lane.style.transform='translate('+offset(x)+'%,'+offset(y)+'%) scale('+zoom+')'
    const source=i===0?recording(ctx,'seller').catch(()=>null):null
    await wait(850)
    if(nav.signal.aborted)return
    const paper=AncientBook(add(root,'section','visit'))
    add(paper,'h1','',marketLabels[p.id])
    gallery(ctx,paper,p.photos)
    const body=add(paper,'div','account')
    const close=add(paper,'button','advance','回到街巷')
    close.onclick=()=>{
      close.disabled=true
      nav.go('alley',{visited:Math.max(visited,i+1),called:true})
    }
    const finish=ctx.write(body,p.lines)
    if(i===0){
      const url=await source
      if(nav.signal.aborted)return
      if(url){
        player(ctx,url,{...seller,label:'卖菜阿婆 · AI 生成',onPlay:finish})
      }else add(body,'p','',seller.cues.map(c=>c[2]).join('')+'（AI 生成）')
    }
  }
  if(index>=0)return visit(index,false)
  if(!node.data.called){
    node.data.called=true
    nav.later(()=>{if(nav.node.name==='alley')sound.effect('call',.27)},1400)
  }
  if(visited===3){
    panel(['有人卖菜，有人做糕点，有人在无人摊位前留下买水钱。','今天的金泽，没有宏大的喧闹，只有细水长流的日常。','把今天看见的人，补回画里。'],
      '返回长卷 →',ctx.finish,'high')
    return
  }
  panel(['去街边走走，看看今天的人在哪里。'],null,null,'high')
  places.forEach((p,i)=>{
    const [x,y]=p.pin
    const pin=add(lane,'button','spot',marketLabels[p.id])
    pin.disabled=i>visited
    pin.classList.toggle('seen',i<visited)
    pin.style.left=x*100+'%'
    pin.style.top=y*100+'%'
    pin.setAttribute('aria-label',marketLabels[p.id])
    pin.onclick=()=>visit(i,true).catch(ctx.fail)
  })
}
