import {arrival} from '../bridge/index.js?v=bridge-tap-1'
import {enableSound} from './audio.js'
import {add,browse,scene,roll,restore,gallery,player,recording} from './scene.js'
import {image} from './layers.js'
import {cargo,steps} from './cues.js'

export const waterLabels={
  river:'桥与水 · 死水与活路',waterMap:'金泽水网',dock:'陈家码头',route:'水运路线图解',
  boatStory:'码头居民口述',waterside:'水桥头的日常',stepsStory:'河边居民口述',
  riverReturn:'水流向何方',waterSeal:'水乡记忆解锁'
}
const river={
  label:'点击长卷中央的河道',at:[1040,482],
  path:'M912 372 L1239 321 L1284 372 L1222 456 L1224 528 L1450 587 L1830 636 L1810 708 H375 L398 585 L926 533 Z'
}
const berth={
  label:'查看码头和旧船',at:[1390,728],
  path:'M766 624 L906 646 L1120 616 L1348 690 L1480 556 L1780 600 L1720 749 L1940 802 Q1877 950 1570 1012 Q824 953 766 624 Z'
}
const stairs={
  label:'点击水桥头石阶，听居民口述',at:[1074,509],
  path:'M683 416 L804 403 L1304 396 L1414 426 V578 H674 Z'
}
const stories={
  boatStory:{
    name:'cargo',speech:cargo,backdrop:34,times:[0,25,37,44,58,82],
    photos:[[39,'昔日金泽水运的繁忙景象 · 青浦档案'],[40,'陈家仓库前的陈家码头 · 美篇'],[41,'陈家仓库'],[42,'古镇游船'],[43,'游船运行中'],[44,'游船过桥洞']],
    text:'陈家码头建于清代，为米行装卸专用码头。水运不仅连接了买卖，也维持着古镇的生机。',
    action:'看看河边的人家',to:'waterside'
  },
  stepsStory:{
    name:'steps',speech:steps,backdrop:45,times:[0,19,40,70],
    photos:[[46,'水桥头 河埠头 · 青浦档案'],[47,'水桥头 · 青浦档案'],[48,'西井街106号水桥顶面石 · 青浦档案'],[49,'河边垂钓']],
    text:'原来，过去的河水不仅能行船，更能直接养活一家人。同一条河，连接着不同的生活。',
    action:'把这段记忆补回画卷',to:'riverReturn'
  }
}
export function registerWater(ctx){
  const {nav,memory}=ctx
  if(Object.hasOwn(waterLabels,nav.node.name)){
    scene(ctx,'water',waterLabels[nav.node.name],enter)
    return true
  }
  document.addEventListener('next-section',e=>{
    if(e.detail!=='chapter-two'||nav.node.name!=='unlock'||memory.count<1)return
    enableSound()
    nav.go('river')
  },{signal:nav.signal})
  return false
}

async function enter(ctx){
  const {nav,root,node,sound,panel,assets,wait,reduced}=ctx
  const {name,data}=node
  if(name==='waterSeal')return restore(ctx,1,'water',{
    lines:['你发现了金泽河水曾经承载的内容：出行、运输、交易，以及喝水、洗衣的日常。','水网的痕迹，留在了画里。'],
    action:'继续寻找金泽的人',click:()=>nav.go('people')
  })
  sound.bed('river',name==='river'?.256:.4,520)
  if(name==='river'||name==='riverReturn'){
    const returning=name==='riverReturn'
    if(returning&&!reduced()&&!data.seen){
      const town=add(root,'img','return')
      town.src=arrival.panorama
      await wait(1350)
      town.remove()
    }
    data.seen=true
    await roll(ctx,.49,river,()=>nav.go(returning?'waterSeal':'waterMap'))
    if(nav.signal.aborted)return
    panel(returning?[
      '后来，时代变了。随着水闸建起、公路修通，加上自来水的普及，挑水、行船的日子渐渐成了回忆。',
      '点击画卷，把水乡的记忆补全。'
    ]:[
      '你站在桥上，看着眼前的河水。',
      '现在的河面上，偶尔有游船划过。可是在很久以前，这条河仅仅是用来观光的吗？'
    ],null,null,'high')
    return
  }
  if(name==='waterMap'){
    if(!data.seen)sound.effect('row',.63)
    data.seen=true
    const map=add(root,'div','map')
    const art=add(map,'img','plate')
    art.src=assets+'33.webp'
    art.alt='金泽水网图'
    add(map,'span','north','北胜浜')
    add(map,'span','east','金泽塘')
    add(map,'div','ripples')
    panel(['金泽古镇以金泽塘和北胜浜为主干。河道不仅是风景，更是水乡的交通与商业网络。','顺着水流，去看看过去那些忙碌的船和人。'],
      '顺水而下，去码头看看',()=>nav.go('dock'),'low')
    return
  }
  if(name==='route')return route(ctx)
  if(stories[name])return listen(ctx,stories[name])
  const dock=name==='dock'
  const view=add(root,'div','land')
  const plate=await image(assets+(dock?34:45)+'.webp')
  if(nav.signal.aborted)return
  plate.className='plate'
  plate.alt=dock?'陈家码头':'水桥头的日常'
  view.append(plate)
  if(dock&&!data.seen){
    if(!reduced())await view.animate([{transform:'scale(1.18) translateX(7%)'},{transform:'none'}],{duration:1250,easing:'ease-out'}).finished
    if(nav.signal.aborted)return
    sound.effect('dock',.45)
  }
  data.seen=true
  const source=dock?null:recording(ctx,'steps').catch(()=>null)
  browse(ctx,view,plate,dock?.83:.5,dock?berth:stairs,async()=>{
    if(dock)return nav.go('route')
    const url=await source
    if(nav.signal.aborted)return
    root.querySelector('.note')?.click()
    root.querySelector('.note')?.remove()
    nav.checkpoint('stepsStory')
    root.dataset.stage='stepsStory'
    await listen(ctx,stories.stepsStory,url)
  })
  panel([dock?'这里曾是将货物送入古镇的“大门”。点击岸边，看看水运是怎么运作的。':
    '除了运货，这条河对住在这里的人来说，还意味着什么？'],null,null,'high')
}

async function route(ctx){
  const {nav,root,panel,assets,node}=ctx
  const slides=add(root,'div','diagram')
  const tabs=add(root,'div','route')
  const source=recording(ctx,'cargo').catch(()=>null)
  const labels=['水运路线','船','石阶','仓库 / 商铺']
  const scenes=await Promise.all(labels.map((_,i)=>image(assets+(35+i)+'.webp')))
  if(nav.signal.aborted)return
  let timer
  function select(index,auto){
    if(nav.signal.aborted||!slides.isConnected)return
    clearTimeout(timer)
    node.data.step=index
    scenes.forEach((img,i)=>img.classList.toggle('shown',index===i))
    Array.from(tabs.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(index===i+1)))
    if(auto&&index<3)timer=setTimeout(()=>select(index+1,true),index===0?850:1550)
  }
  nav.cleanup(()=>clearTimeout(timer))
  scenes.forEach((img,i)=>{
    img.alt=labels[i]
    slides.append(img)
    if(i)add(tabs,'button','plain',labels[i]).onclick=()=>select(i,false)
  })
  select(node.data.step??(ctx.reduced()?1:0),!ctx.reduced())
  panel(['水运不只是船到了就结束，它连着岸上的买卖。','点击听听当年这里的声音。'],
    '听听当年水运的记忆',async e=>{
      e.currentTarget.disabled=true
      const url=await source
      if(nav.signal.aborted)return
      clearTimeout(timer)
      slides.remove()
      tabs.remove()
      root.querySelector('.note').remove()
      nav.checkpoint('boatStory')
      root.dataset.stage='boatStory'
      listen(ctx,stories.boatStory,url).catch(ctx.fail)
    },'low')
}

async function listen(ctx,story,source){
  const {nav,root,assets,panel}=ctx
  const {node}=nav
  if(!root.querySelector('.land')){
    const plate=add(root,'img','plate')
    plate.src=assets+story.backdrop+'.webp'
  }
  const audio=source||await recording(ctx,story.name)
  if(nav.signal.aborted)return
  const record=gallery(ctx,root,story.photos)
  let last=-1
  const onTime=t=>{
    let i=0
    while(i+1<story.times.length&&t>=story.times[i+1])i++
    if(i!==last)record.show(i)
    last=i
  }
  let summary
  function end(){
    if(summary)return
    record.box.hidden=true
    summary=panel([story.text],story.action,()=>nav.go(story.to),'conclusion')
  }
  const control=player(ctx,audio,{...story.speech,onTime,autoplay:!!source,label:'金泽居民口述'},end)
  if(node.data.finished)end()
  const audioElement=control.querySelector('audio')
  audioElement.addEventListener('pause',()=>{
    if(node.data.finished)control.querySelector('.play').textContent='再听一次'
  },{signal:nav.signal})
  audioElement.addEventListener('play',()=>{
    if(summary){
      summary.click()
      summary.remove()
      summary=null
    }
    record.box.hidden=false
  },{signal:nav.signal})
  const skip=add(root,'button','skip','继续')
  skip.onclick=()=>{
    audioElement.pause()
    node.data.finished=true
    control.classList.remove('playing')
    control.querySelector('.play').textContent='再听一次'
    end()
  }
}
