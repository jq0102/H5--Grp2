import a from './chapters/a/index.js'
import b from './chapters/b/index.js'
import {mountView,W,H} from './core/view.js'
import {createMemory} from './core/memory.js'
import {switchChapter,reveal} from './core/scene.js'
import {layers,rules} from './demo.js'

const $ = selector => document.querySelector(selector)
const memory = createMemory(rules)
const world = $('#world')
let current
const pan = mountView($('main'), world, (progress,range,fraction)=>{
  $('#left').disabled = !range || progress===0
  $('#right').disabled = !range || progress===1
  Object.assign($('#track div').style,{width:fraction*100+'%',marginLeft:progress*(1-fraction)*100+'%'})
  $('output').textContent = 'X '+Math.round(progress*(1-fraction)*W)+'　·　'+Math.round($('main').clientHeight/H*100)+'%'
}, (id,point)=>{
  $('#notice').textContent = current.interact(id,point,trigger)
})
$('#left').onclick = ()=>pan(-1)
$('#right').onclick = ()=>pan(1)

function openChapter(chapter) {
  current = chapter
  switchChapter(world,chapter,layers,memory.count)
  for (const button of $('nav').children)
    button.setAttribute('aria-pressed',button.textContent===chapter.name)
  $('#notice').textContent = $('#right').disabled && $('#left').disabled ?
    '点击标记探索' : '↔　左右拖动长卷，点击标记探索'
}
for (const chapter of [a,b]) {
  const button = document.createElement('button')
  button.textContent = chapter.name
  button.onclick = ()=>openChapter(chapter)
  $('nav').append(button)
}
function update() {
  $('strong').textContent = memory.count+' / '+rules.length
  $('#steps').replaceChildren(...rules.map((_,i)=>{
    const segment = document.createElement('i')
    segment.classList.toggle('done',i<memory.count)
    return segment
  }))
  $('#unlock').disabled = memory.count===rules.length
}
function trigger(event) {
  if (!memory.trigger(event)) return
  reveal(world,layers,memory.count)
  update()
  $('#notice').textContent = memory.count===rules.length ? '长卷已全部显色' : '记忆 '+memory.count+' 已解锁'
}
$('#unlock').onclick = ()=>trigger('test')
function reset() {
  memory.reset()
  pan(0)
  openChapter(a)
  update()
}
$('#reset').onclick = reset
reset()
