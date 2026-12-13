import test from 'node:test'
import assert from 'node:assert/strict'
import {geometry,clamp} from '../core/view.js'
import {createMemory} from '../core/memory.js'

test('缩放、拖动后坐标可逆，右端贴边',()=>{
  const view = geometry(1024,362,1)
  assert.equal(view.left,-62)
  assert.deepEqual(view.point(138,50),[400,100])
  assert.equal(clamp(-1,100),0)
  assert.equal(clamp(150,100),100)
})
test('超宽居中',()=>{
  const view = geometry(2400,724,.5)
  assert.equal(view.range,0)
  assert.equal(view.left,114)
})
test('独立条件、顺序、重复触发和复位',()=>{
  const memory = createMemory(['a','b','c'].map(key=>({when:event=>event===key})))
  assert.equal(memory.trigger('b'),false)
  for (const key of 'abc') {
    assert.equal(memory.trigger(key),true)
    assert.equal(memory.trigger(key),false)
  }
  assert.equal(memory.count,3)
  memory.reset()
  assert.equal(memory.count,0)
})
