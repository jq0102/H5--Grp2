import {targets} from '../../demo.js'
export default {
  id:'a', name:'章节 A',
  elements:targets.map(item => ({...item})),
  interact(id) { return '章节 A · 已点击' + targets.find(item => item.id === id).label }
}
