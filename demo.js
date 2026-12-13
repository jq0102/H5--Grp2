// 仅供测试。前两次用渐变遮罩检查局部对齐，最后一次覆盖全幅。
export const rules = [
  {when: event => event === 'test', mask:'linear-gradient(90deg,black 29%,transparent 42%)', duration:700},
  {when: event => event === 'test', mask:'linear-gradient(90deg,black 62%,transparent 77%)', duration:850},
  {when: event => event === 'test', mask:'none', duration:1000}
]
export const layers = [
  {id:'line', src:'assets/line.svg', z:0},
  ...rules.map((rule,i) => ({...rule,id:'color'+i,src:'assets/color.svg',z:i+1}))
]
export const targets = [
  {id:'person', label:'人物', src:'assets/person.png', x:266,y:260,w:128,h:176,z:6},
  {id:'object', label:'物件', src:'assets/object.png', x:986,y:246,w:128,h:176,z:6},
  {id:'area', label:'区域', x:1716,y:337,w:124,h:110,z:5}
]
