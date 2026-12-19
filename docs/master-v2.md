# V2 联调说明

## 入口与存档

根目录运行 `python3 -m http.server 3100 --bind 127.0.0.1`。正常体验打开 http://127.0.0.1:3100/ ，开发跳转打开 http://127.0.0.1:3100/?dev=1 。测试菜单在右下，包含长卷、三章各节、终章盖印、采访、补充旁白、感悟、绘制完成及参考文献。开发场景只在内存中模拟进度，音量偏好在同一来源通用。

- 序章直接展示全部文案。点击展开后，拖动长卷或底部滑块，点击红色入口。绿色允许回顾，锁定项不可进入。右上角印章回到长卷，不会自动结算未完成的小节。
- 近景只用滑条移动，按住在实景依次描摹桥、锅和屋檐。画板复用原图，描摹画稿或稍候即可观察实桥。正文按每字 34 毫秒连续显示，段间停顿 250 毫秒。单击补齐当前面板并停声，下一次操作才继续。系统开启减少动态效果时直接呈现完整内容。
- 章节以 `core/journey.js` 的顺序解锁。正式进度保存在同源 localStorage 的 `jinze.v2`，包括小节、导航历史、卷面位置、已浏览照片、已连线、记忆数及盖印数。仅存可序列化的检查点。按记忆顺序重建遮挡、彩色和人物层，不保存大幅位图。刷新从节点恢复，不恢复半次笔画或动画帧。确认重新游览清除本轮进度，保留 `jinze.audio` 偏好。
- 三个章节分别有 4、4、3 个入口。每节结束后点击返回长卷才记为完成，在第 4、8、11 节领取对应印章。十一节与三枚印章齐全后，手动点击终章入口。旧六入口存档按已完成章节和中途检查点迁移。恢复时校验连续完成的小节和印章，过滤越级节点与测试标记。已有小节进度时可在序章或长卷页确认重新游览。开发菜单跳转第二、三章只在内存模拟前置进度，跳回序章清除模拟进度。

## 队友接入

在自己章节目录独立导出配置，再加入 `chapters/partners.js` 的 partners 数组。在初始化存档前注册。禁止跳过缺失的上一章。每节用 id、via、end 分别登记入口、中间场景和结束节点，结束时由玩家点击触发 finish。

|字段|约定|
|---|---|
|id、seal|water／水乡记忆，market／市井记忆|
|sections|按顺序提供 {id,name,x,y,end}。id 为入口，end 为结束节点，x、y 以 2172×724 画芯左上角为原点，name 含序号。所有节点名跨章节唯一|
|nodes、labels|nodes 列出本章所有内部节点及结束节点，labels 为测试菜单节点名到中文名的映射|
|layer|when(event) 仅接受本章 id。异步 load() 返回 draw(ctx)，在已有画芯上绘制本章不透明度蒙版、人物、物件和遮挡层，不清空已有内容。长卷和终章共用同一层|
|audio|scenes 为节点到环境名 water、market 的映射。采访原件路径、时长及 [起秒,止秒,文字] 数组可同放在此字段|
|enter|接收 {nav,typing,timing,reduced,memory,mix,audio,award,finish}。按 nav.node.name 渲染。用 nav.go 切换独立视图，nav.checkpoint 记录同一视图中的下一状态，nav.cleanup 释放监听与资源，延时用 nav.later|
|onSection、onComplete|首次结算小节、章末时的回调。仅章末实际完成后调用 award() 一次。结束页按钮调用 finish()，统一回卷；集齐三章且完成最后小节才出现终章入口|

- `core/book.js` 的 AncientBook(panel) 装饰原容器，保留整页连续文字区。narrate(panel, rows, {nav,typing,reduced,read,character,pause}) 接受段落元素数组。按钮独立渲染。
- `chapters/fair/interview.js` 的 interview(root,nav,url,finish,{label,cues,duration,onTime}) 统一控制字幕及播放，onTime 按秒更新照片，不在里面发奖励。容器应复用 fair/style.css 中的 .oral 系列样式。各章需使用已授权原声和对应时间轴。
- `core/sound.js` 统一混音。mix.effect(name) 或 observation-sound 事件接入交互声音。无需各章再次初始化 AudioContext。

## 音频清单

三首 MP3 来自本次《音乐.zip》，文件按原始字节存入 assets/audio。项目组需核实对外发布许可。比较整轨及短段 RMS 后选择循环，数值为近似 dBFS，非广播响度单位。

|文件及用途|时长／整轨 RMS|起点、前奏节点、循环区间（秒）|基础音量 × 电平校正、跨曲淡化|
|---|---|---|---|
|01.mp3 序章画室|186.70 / −14.27|1、20、93–124|8.5% × 0.44、2.4 秒|
|02.mp3 长卷与前三章|236.02 / −23.26|103、115、115–155|10% × 1、2.4 秒|
|03.mp3 终章|151.46 / −10.20|0、49、49–69|9% × 0.22、2.6 秒|

首次从起点连续播放，前奏节点用于切换电平。循环尾部 1.6 秒与循环开头做余弦混合，再从区间起点后 1.6 秒续播。同曲跨节点不重启。首次点击、触摸或按键解锁声音，直接点击展开会较快转入第二首。前奏 7%，阅读 5.5%，修复与盖印 13%，采访含暂停期间 1.2%，均再乘各自校正。总静音覆盖采访和环境。

|文件或实现|场景、设置及来源|
|---|---|
|chapters/prologue/assets/typing.mp3|项目原打字录音，11%，标点、跳段、离场停声|
|chapters/fair/assets/resident.mp3|项目原居民采访，94%，时间轴在同章 interview.js|
|chapters/restore/assets/abbot.mp3|项目原住持采访，94%，时间轴在同章 cues.js|
|chapters/finale/assets/interview.mp3|项目原老人和采访者对话，94%，时间轴在同章 cues.js，补充旁白独立展示|
|assets/audio/market.mp3|集市实录，环境总线 12%，赋彩后人物出现时及市井接入时播放，单次 18 秒。来源和处理见下|
|Web Audio 合成|环境 12%，包括微风、鸟鸣、水声、摇橹、沸腾和钟声。交互 27%，包括按钮、展开、收卷、毛笔、水墨、翻页、切换照片、连线、解锁、印章抬起与落纸、赋彩。参数为总线值，单个声源另有包络及限频|

集市录音使用 nikitralala 的 [china_market.aif](https://freesound.org/s/139951/)。[上游署名与授权记录](https://github.com/sjtaylor82/MapInABox/blob/5a5cae5ad93a73054da3529f5158a94c47432c1c/sounds/credits.txt) 标明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。取自该版本 [asia.ogg](https://github.com/sjtaylor82/MapInABox/blob/5a5cae5ad93a73054da3529f5158a94c47432c1c/sounds/regions/asia.ogg) 较轻的 10–28 秒，130 Hz 高通、4800 Hz 低通、淡入淡出、本地 MP3。仅用于生活氛围，不作为金泽原声史料。

## 终章入口

第十一节开始时，`preloadFinale` 在屏幕外合成长卷并解码画室、印章等图片。它通过 `mix.preloadFinale()` 预取音乐，沿用混音器缓存，不切换音轨。采访仅预取录音。直接读档回到已解锁终章的长卷时也会准备这些资源。点击入口后仅播放一次水墨，在覆盖时切到盖印节点，保留当前会话及返回记录。

运行 `python3 tests/finale_entry.py` 测试开启动画的桌面及触屏入口。输出单位为毫秒，feedback 表示首次检测到水墨层，ready 表示盖印界面装载，end 表示遮罩移除。

## 验收与待核

运行 `node --test`，保持端口 3100 服务并用 Python Playwright 和 /usr/bin/chromium 执行 tests 下各 .py 文件。journey.py 从全新正式入口串联至终章并重新游览。save_progress.py 检查白描、存档校验、测试隔离和重置。audio.py 检查实际创建的声源、跨节点连续性、采访压低与音量恢复、静音。各节点测试另覆盖不匹配连线、触屏描摹、重复照片、字幕空档、拖动定位、重玩与参考资料。

需人工核对历史地图原图自带红圈的位置，现保留档案原件，未在其上再猜测标记。照片沿用既有来源与说明，未新增未经证实的标题。未验证真实 iPad、Safari、长时间循环接缝听感及外放音量。现有三段采访及时间轴均在仓库内，未对原声逐字重新校勘。第二、三章素材及其采访由对应组员接入。
