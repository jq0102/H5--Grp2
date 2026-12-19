import {createMemory} from './memory.js'
import {restorations} from '../chapters/restore/painting.js'

export const dev=new URLSearchParams(location.search).get('dev')==='1'||location.hash==='#dev'
const key='jinze.v2'
function fresh(){return {version:2,done:[],progress:0,opened:false,count:0,marks:0}}
function load(){
  try{
    const data=!dev&&JSON.parse(localStorage.getItem(key))
    if(data?.version===2&&Array.isArray(data.done)&&!data.preview&&!data.dev&&!data.node?.data?.preview)return {...fresh(),...data}
  }catch{}
  return fresh()
}
export const state=load()
export const chapters=[
  {id:'temple',seal:'桥庙记忆',layer:restorations[0],sections:[
    {id:'panorama',name:'一 · 桥边寻迹',x:385,y:422,end:'book'},
    {id:'mapIntro',name:'二 · 桥庙相连',x:363,y:166,end:'summary'},
    {id:'fair',name:'三 · 庙会今昔',x:146,y:314,end:'comparison'},
    {id:'damaged',name:'四 · 修复记忆',x:601,y:264,end:'unlock'}]},
  {id:'water',seal:'水乡记忆',sections:[],layer:null},
  {id:'market',seal:'市井记忆',sections:[],layer:null}
]
export const memory=createMemory(restorations)
export function registerChapter(spec){
  const i=chapters.findIndex(c=>c.id===spec.id)
  if(i<1||!spec.sections.length||!spec.layer?.when||!spec.layer.load||!spec.enter)throw Error('章节配置不完整')
  Object.assign(chapters[i],spec)
  restorations[i]=spec.layer
}
// Validate after registration: chapter adapters supply the remaining section IDs.
function sections(){
  return chapters.flatMap(c=>c.sections)
}
function allowed(node){
  if(!node?.data||typeof node.data!=='object'||node.data.preview)return false
  if(['start','hub'].includes(node.name))return true
  const index=sections().findIndex(s=>s.id===node.name||s.end===node.name)
  if(index>=0)return index<=state.done.length
  const partner=chapters.slice(1).find(c=>c.nodes?.includes(node.name))
  if(partner)return state.done.length>=sections().indexOf(partner.sections[0])
  const groups=[
    ['story','board','search','temple'],
    ['wanan','records','links','meaning'],
    ['notice','calendar','oral'],
    ['abbot','repair']
  ]
  const stage=groups.findIndex(group=>group.includes(node.name))
  if(stage>=0)return state.done.length>=stage
  return state.done.length===sections().length&&memory.count===3&&
    ['studioEnd','stamping','flow','voice','epilogue','insight','finished','references'].includes(node.name)
}

export function restoreProgress(){
  if(dev)return
  const all=sections()
  const history=Array.isArray(state.history)?state.history:[]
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
  if(!dev&&chapters[memory.count]?.sections.at(-1)!==sections()[state.done.length])return false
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
  if(section===chapter.sections.at(-1)&&!dev&&memory.count<=chapters.indexOf(chapter))return
  if(!state.done.includes(section.id)){
    if(!dev&&sections()[state.done.length]!==section)return
    state.done.push(section.id)
    chapter.onSection?.(section)
    if(section===chapter.sections.at(-1))chapter.onComplete?.()
  }
  nav.go('hub',{focus:true})
}
