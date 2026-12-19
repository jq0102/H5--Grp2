import {createMemory} from './memory.js'
import {restorations} from '../chapters/restore/painting.js'

export const dev=new URLSearchParams(location.search).get('dev')==='1'||location.hash==='#dev'
const key='jinze.v2'
function fresh(){return {version:2,done:[],progress:0,opened:false,count:0,marks:0}}
function load(){
  try{
    const data=!dev&&JSON.parse(localStorage.getItem(key))
    if(data?.version===2&&Array.isArray(data.done))return data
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
export function restoreProgress(){
  for(const chapter of chapters.slice(0,state.count))memory.trigger(chapter.id)
  if(!dev&&state.count>memory.count)state.node={name:'hub',data:{}}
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
    state.done.push(section.id)
    chapter.onSection?.(section)
    if(section===chapter.sections.at(-1))chapter.onComplete?.()
  }
  nav.go('hub',{focus:true})
}
