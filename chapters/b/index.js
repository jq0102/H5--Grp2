import {targets} from '../../demo.js'
export default {
  id:'b', name:'章节 B',
  elements:targets.map(item => ({...item, x: item.id === 'person' ? 986 : item.id === 'object' ? 266 : item.x})),
  interact(id) { return '章节 B · 已点击' + targets.find(item => item.id === id).label }
}
