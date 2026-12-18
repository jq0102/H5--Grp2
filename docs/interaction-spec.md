# 全局交互机制

## 视口

可用高度扣除固定栏。缩放 s = 可用高度 / 724，拖动范围 R = max(0, 2172s − 可用宽度)。超宽时长卷居中，禁用拖动。否则左偏移为 −进度 × R，进度限制在 0 到 1。ResizeObserver 在尺寸变化时保留相对进度，取消当前手势。竖屏显示旋转提示。

view.js 的 point 接收相对 main 左上角的屏幕坐标，先减长卷偏移再除以 s。整个 #world 共用一次变换。右上显示视口左侧对应的逻辑 X 和缩放率，底部框表示可见范围。

## 输入和扩展

main 禁用默认触屏平移。Pointer Events 捕获主指针，记录按下目标。移动距离超过 7 CSS 像素即锁定拖动，水平位移改变进度，松开不触发点击。取消或丢失捕获时清理。点击交给章节 interact(id, point, trigger)，返回提示文本。point 为逻辑 [x,y]。

有 label 的元素默认整个外框可点。可选 hit 例如 {x:10,y:12,w:80,h:90} 相对元素左上角。省略 src 可创建纯区域。motion 可传 Web Animations 的 frames、options。后续长按可在按下时计时，移动、取消、松开时清理；物件拖动应在手势开始时指定唯一处理方，按比例换算位移并阻止卷面同时移动。局部探索可用 point 命中检测。这些为扩展说明。

## 记忆与章节

app.js 只创建一次 createMemory。按 rules 顺序检查下一项的 when(event)，成功才推进。测试按钮发送 test，章节也可通过 trigger 发送独立事件。每项 mask 使用 CSS 渐变或 url 引用透明蒙版，duration 单位为毫秒。前两层累计显示，最后一层 mask 为 none，确保全卷补齐。当前渐变不代表正式划区。

切章时替换场景节点，按当前进度即时还原显色，再淡入。减少动态效果偏好下跳过动画。进度只在本页内保留，重置或重新加载后回到白描。章节逻辑不要重建全局状态。

## 正式入口的返回与测试跳转

`core/navigation.js` 的 `navigation(labels, render, stopAudio)` 管理当前页面的节点历史。新增章节时在入口登记测试菜单名称及渲染分支，用 `nav.checkpoint(name, data)` 保存新节点，位置变化写入 `nav.node.data`。仅保存场景数据，避免保存 DOM 或重复发放印章。返回或跳转会停止打字声并取消旧场景。计时使用 `nav.later`，监听、音频和节点清理由 `nav.cleanup` 注册，异步渲染前检查 `nav.signal.aborted`。

默认隐藏测试菜单。地址加 `?dev=1` 或 `#dev` 可直接选择场景。测试跳转清空旧路径，返回起点为序章。历史仅保留到页面刷新。

桥边仅用底栏移动画面。画面内滑动依次完成画稿描摹、观察实桥和寻找两处遗漏。局部进度独立于印章。古书返回后停在 2/2，可手动重开。翻书音效预留 `observation-sound` 事件（detail 为 `page-turn`），书下按钮发送 `next-section` 事件（detail 为 `bridge-map`），待下一小节接入。

### 第一章第四小节 · 长卷恢复

- 第三小节的 `next-section` 事件携带 `restore-scroll` 后进入破损长卷。测试入口 `?dev=1` 增加 `damaged`、`abbot`、`repair`、`unlock`。已恢复的卷面返回时可停留浏览，点击继续回看解锁。
- `chapters/restore/painting.js` 按 2172 × 724 坐标叠加各层。后续章节使用 `const draw = await painting(canvas,line,memory)`，调用 `draw()` 重建所有已解锁图层。新增记忆按顺序注册到 `restorations`，每项由触发条件和加载绘制函数组成。第四个参数仅供回顾或预演指定层。页面内沿用 `createMemory`，刷新重置，回顾不重置。首次解锁发出 `observation-sound` 的 `memory-unlock` 事件，继续采风预留 `next-section` 的 `chapter-two` 事件。
- 采访组件的可选第五参数支持讲述者、字幕时间表、预计时长、拖动、时间回调和结束淡出。住持采访以原片字幕时间和正式文字稿为准，照片按录音位置切换。原件均来自青浦档案。地图、前几节及居民录音继续沿用原配置。
- 启动 README 中的静态服务后运行 `python3 tests/restore.py`，回归上一节运行 `python3 tests/fair.py`。

### 终章 · 完成《金泽百态图》

- 第三章收集完市井记忆后发送 `document.dispatchEvent(new CustomEvent('next-section',{detail:'chapter-three-complete'}))`。入口仅在共享 memory.count 等于 3 时通过 nav.go 进入终章。第一章的 chapter-two 出口不变。nav.go 建立历史节点并清理旧场景，nav.restart 清空浏览历史。页面内各章节应使用同一个 memory 实例。
- 第二、三章合入时，按顺序将各章的 when 和 load 注册在 restorations。load 返回绘制函数，以 2172 × 724 逻辑坐标在已有画芯上叠加局部色彩和独立元素，不清空已有图层。暂未注册的额外物件可在 finale/scroll.js 的 companionLayers 接入，已经由 restorations 绘制的图层无需重复接入。正式模式不创建模拟进度。
- ?dev=1 菜单选择终章节点后，preview 标记只保存在该节点内。预览在缺少正式图层时以高清彩卷模拟区域之间的隔阂。盖印次数保存在导航节点，与记忆计数独立。点击展示中的画面切换全貌和细节，横拖或移动进度条观察局部。
- 采访继续复用 fair/interview.js，字幕时间轴和参考资料分别在 finale/cues.js 和 finale/references.js。所有章节复用播放器时保持 .oral、.subtitle、.soundbar 的结构和固定字幕高度。空档只更新文字，暂停不撤销 playing。结束或退出淡出，退出立即停止音频。后续模拟对白也应复用这一字幕生命周期。
- 在本地 3100 服务运行 python3 tests/finale.py。可额外传入已打包的终章测试 HTML 路径以断网验证。回归运行 tests/fair.py、tests/restore.py、tests/prologue.py 及 node --test。
