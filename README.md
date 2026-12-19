# 桥渡时光：金泽百态图

H5 Group 2 · Collaborative interactive H5 project.

横屏点击探索原型。A、B 用于测试章节隔离，图形、配色、显色分布均为占位。使用原生 HTML、CSS、JavaScript ES 模块，无构建步骤或运行时第三方依赖。

## 运行

在仓库根目录执行 `python3 -m http.server 3100 --bind 127.0.0.1`，在同一台电脑打开 http://127.0.0.1:3100/ 。不要双击 HTML，模块需要 HTTP。按 Ctrl+C 停止。iPad 可访问部署了同一目录的静态站点。

默认进入 V2 采风任务。点击「展开长卷」，按红色小节入口依次探索。右上角印章返回长卷，左下角控制声音。打开 http://127.0.0.1:3100/?dev=1 可使用右下角测试菜单，不写正式游戏进度。详见 [V2 联调、队友接口与音频清单](docs/master-v2.md)。

原框架测试页打开 /demo.html。左右拖动或按底部箭头，点击人物、物件、虚线区域查看反馈。点三次「解锁记忆」观察局部到全幅的变化。切换章节会交换两个元素的位置，保留进度。重置回到 A 章起点，刷新也会清空进度。

## 目录与修改入口

|路径|用途|
|---|---|
|index.html、chapters/prologue/、chapters/bridge/|序章入口、引导与桥边落点|
|demo.html、app.js、ui.css|固定界面、章节注册、全局样式与参数|
|core/view.js|缩放、坐标反算、边界、指针手势|
|core/scene.js、core/memory.js|图层、转场、显色、状态|
|demo.js、assets/|共用测试配置、两张 SVG 长卷和两张透明 PNG|
|chapters/a/、chapters/b/|每章的 index.js、style.css 和 assets/|
|docs/、tests/|视觉与交互说明、回归测试|

以下 A、B 示例仅用于 demo.html。修改单章时在该章 elements 中覆盖对应字段，例如把人物横坐标改为 300 可写成
`targets.map(item => item.id === 'person' ? {...item, x:300} : {...item})`。
增加章节时复制一个章节目录，修改 id、name、交互及样式选择器，在 app.js 导入并加入章节数组，在 demo.html 引入样式。

## 测试

V2 连续流程运行 `python3 tests/journey.py`，声音检查运行 `python3 tests/audio.py`，均需要下述服务与浏览器。

- Node.js 24 在根目录运行 `node --test`，验证坐标、边界、记忆规则。
- 保持上述服务器运行。在本云环境另开终端执行 `python3 tests/prologue.py` 测试序章，执行 `python3 tests/browser.py` 测试原框架。脚本需要 Python Playwright、Pillow 和 /usr/bin/chromium。其他 Linux 环境可用虚拟环境安装 `python3 -m pip install playwright Pillow`，并安装 Chromium 或调整脚本中的浏览器路径。
- 手工复核桌面和 iPad Safari 横竖屏、两端边界、从人物开始拖动再返回、三次解锁中途切章和重置。模拟触摸无法代替真机测试。

## GitHub 协作

从更新后的 main 用 `git switch -c feat/chapter-a-topic` 创建个人分支。按章节分工，提交前检查 `git status`、差异和测试。用 `git push -u origin HEAD` 发布分支，向 main 提交 PR，写明范围、验证结果、占位内容和待确认项。请相关组员评审后合并。避免直接推送 main 或覆盖他人分支。

先读 [AGENTS.md](AGENTS.md)、[视觉规范](docs/visual-spec.md) 和 [交互规范](docs/interaction-spec.md)。
