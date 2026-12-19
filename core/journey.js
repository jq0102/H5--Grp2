import {createMemory} from './memory.js'
import {restorations} from '../chapters/restore/painting.js'

export const dev=new URLSearchParams(location.search).get('dev')==='1'||location.hash==='#dev'
const key='jinze.v2'
function fresh(){return {version:2,sectionCount:11,done:[],progress:0,opened:false,count:0,marks:0}}
function load(){
  try{
    const data=!dev&&JSON.parse(localStorage.getItem(key))
    if(data?.version===2&&Array.isArray(data.done)&&!data.preview&&!data.dev&&!data.node?.data?.preview)return {...fresh(),...data,sectionCount:data.sectionCount??6}
  }catch{}
  return fresh()
}
export const state=load()
export const chapters=[
  {id:'temple',seal:'桥庙记忆',layer:restorations[0],sections:[
    {id:'panorama',name:'一 · 桥边寻迹',x:385,y:422,via:['story','board','search','temple'],end:'book'},
    {id:'mapIntro',name:'二 · 桥庙相连',x:363,y:166,via:['wanan','records','links','meaning'],end:'summary'},
    {id:'fair',name:'三 · 庙会今昔',x:146,y:314,via:['notice','calendar','oral'],end:'comparison'},
    {id:'damaged',name:'四 · 修复记忆',x:601,y:264,via:['abbot','repair'],end:'unlock'}]},
  {id:'water',seal:'水乡记忆',sections:[],layer:null},
  {id:'market',seal:'市井记忆',sections:[],layer:null}
]
export const memory=createMemory(restorations)
export function registerChapter(spec){
  const i=chapters.findIndex(c=>c.id===spec.id)
  if(i<1||!spec.sections.length||!spec.layer?.when||!spec.layer.load||!spec.enter)throw Error('章节配置不完整')
  const ids=new Set(sections().map(s=>s.id))
  for(const s of spec.sections){
    if(ids.has(s.id))throw Error('重复的小节入口：'+s.id)
    ids.add(s.id)
  }
  Object.assign(chapters[i],spec)
  restorations[i]=spec.layer
}
// Validate after registration: chapter adapters supply the remaining section IDs.
function sections(){
  return chapters.flatMap(c=>c.sections)
}
export function sectionIndex(name){
  return sections().findIndex(s=>s.id===name||s.end===name||s.via?.includes(name))
}
export function currentSection(){
  return sections()[state.done.length]
}
export function finaleReady(){
  return !currentSection()&&memory.count===chapters.length
}
function allowed(node){
  if(!node?.data||typeof node.data!=='object'||node.data.preview)return false
  if(['start','hub'].includes(node.name))return true
  const index=sectionIndex(node.name)
  if(index>=0)return index<=state.done.length
  return finaleReady()&&
    ['studioEnd','stamping','flow','voice','epilogue','insight','finished','references'].includes(node.name)
}

// In six-entry saves, river and people meant entire chapters. Translate only
// a contiguous old route, including checkpoints inside an unfinished chapter.
function migrate(all,history){
  if(state.sectionCount!==6)return
  state.sectionCount=all.length
  const old=state.done
  if(!chapters[0].sections.every((s,i)=>old[i]===s.id)||state.count<1){
    state.done=old.slice(0,4)
    return
  }
  let n=4
  if(old[4]==='river'&&state.count>=2){
    n=8
    if(old[5]==='people'&&state.count>=3)n=11
  }
  const boundary=n===4?8:n===8?11:n
  for(const node of [...history,state.node]){
    if(!node?.data||node.data.preview)continue
    const index=sectionIndex(node.name)
    if(index>n&&index<boundary)n=index
  }
  state.done=all.slice(0,n).map(s=>s.id)
}

export function restoreProgress(){
  if(dev)return
  const all=sections()
  const history=Array.isArray(state.history)?state.history:[]
  migrate(all,history)
  // Only contiguous completions unlock the next entry. A seal can already be
  // earned on the reward screen before the player presses "return to scroll".
  const savedCount=Number.isInteger(state.count)?state.count:0
  const done=[]
  let count=0
  for(const section of all){
    const last=chapters[count]?.sections.at(-1)===section
    if(last&&savedCount<=count)break
    if(state.done[done.length]!==section.id){
      if(last&&[...history,state.node].some(n=>n?.name===section.end&&n.data&&!n.data.preview))count++
      break
    }
    done.push(section.id)
    if(last)count++
  }
  state.done=done
  state.count=count
  if(count!==3||!Number.isInteger(state.marks)||state.marks<0||state.marks>3)state.marks=0
  if(!Number.isFinite(state.progress)||state.progress<0||state.progress>1)state.progress=0
  for(const chapter of chapters.slice(0,count))memory.trigger(chapter.id)
  state.history=history.filter(allowed)
  if(!allowed(state.node))state.node={name:done.length?'hub':'start',data:{}}
}
export function save(){
  if(dev)return
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
}
export function reset(){
  memory.reset()
  for(const k of Object.keys(state))delete state[k]
  Object.assign(state,fresh())
  save()
}
export function award(id){
  if(chapters[memory.count]?.sections.at(-1)!==currentSection())return false
  if(!memory.trigger(id))return false
  state.count=memory.count
  save()
  document.dispatchEvent(new Event('memory-change'))
  return true
}
export function complete(nav){
  const chapter=chapters.find(c=>c.sections.some(s=>s.end===nav.node.name))
  if(!chapter||nav.signal.aborted)return
  const section=chapter.sections.find(s=>s.end===nav.node.name)
  if(section.id==='people'&&!nav.node.data.found)return
  if(section.id==='alley'&&nav.node.data.visited!==3)return
  if(section===chapter.sections.at(-1)&&memory.count<=chapters.indexOf(chapter))return
  if(!state.done.includes(section.id)){
    if(currentSection()!==section)return
    state.done.push(section.id)
    chapter.onSection?.(section)
    if(section===chapter.sections.at(-1))chapter.onComplete?.()
  }
  nav.go('hub',{focus:true})
}
