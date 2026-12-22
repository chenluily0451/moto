# Moto Rush · 越野摩托

使用 Three.js 和 WebGL 2 的横版 3D 竞速游戏。海岸环线共两圈，红色 1P 与三名电脑车手同场比赛。

## 本地运行

使用 Node.js 22.22 或同版本系列更新版本。

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点。用浏览器直接打开 `dist/moto-rush.html` 可以离线游玩。

## 自动部署

Cloudflare Pages 项目 `moto-rush-game` 跟踪 GitHub 的 `main` 分支。每次推送后执行 `npm test && npm run build`，成功后发布 `dist`。其他分支不生成预览站点。

[在线试玩](https://moto-rush-game.pages.dev/) · [查看线上提交号](https://moto-rush-game.pages.dev/version.txt)

## 操作

起跑后自动前进。按住 S 涡轮加速，松开恢复正常速度，↑ ↓ 换道，Esc 暂停。触屏支持多指同时按键。

- 坡前短按 ← 抬头，飞跃后用 → 压低前轮，贴合落地坡度可以提速。持续后仰或着地角度过大容易翻车。
- 手机左侧上下键换道，抬头和压头键调整车身。按住右侧火焰图标加速，松开后继续前进。
- 蓝色箭头给引擎降温。泥地会拖慢车速，黄黑矮栏可以抬前轮越过，红白高墙必须换道。空中点换道会在落地时执行。
- 领先约一个车身时切入对手车道，用后轮碰对手前轮可以将其绊倒。追尾也会摔车。
- 电脑对手共用相同的车辆物理，领先较多时会收油，末段重新冲刺。

## 渲染与素材

- `src/scene.ts` 使用正交相机、方向光、阴影贴图和自适应分辨率。设备不支持 WebGL 2 时使用原有的 Canvas 2D 视图。
- `src/fall.ts` 根据撞击速度、俯仰角和坡度分别计算摩托和车手的滑行、反弹与复位。3D 车手松把后独立运动，2D 兼容模式保留整车精灵。摔车后 1.1 秒恢复控制。
- `src/model.ts` 和 `src/rider.ts` 在本地生成车辆和车手网格，车轮、俯身和手臂按比赛状态运动。`src/course.ts` 从物理赛道的坡度数据生成网格。`src/dust.ts` 绘制扬尘和碰撞火花。
- 赛道使用 Rob Tuytel 的 [Dirt Aerial 02](https://polyhaven.com/a/dirt_aerial_02) 材质（Poly Haven，CC0），包含 1K 颜色、OpenGL 法线和粗糙度贴图。海岸远景由图像生成工具制作，近景树木、护栏和路障为程序化模型。
- 纹理随站点一起发布。离线版还会将纹理嵌入 HTML，无需访问外部资源。

## 代码与测试

- `src/race.ts` 只处理赛道、对手、碰撞和固定步长模拟。每次调用 `Race.tick` 推进 1/120 秒。玩家的普通油门由输入层自动保持。
- `src/main.ts` 处理网页按键、触控、界面、音频与本地纪录。移植小游戏时需适配画布创建、界面、事件、计时、声音与存储。
- `npm test` 运行物理和比赛测试。`node --experimental-strip-types tests/sim.mjs` 比较不同操作的完赛表现。
- 安装 Playwright 浏览器后，先构建并启动开发服务器，再运行 `npm run test:browser`。默认连接本地 5173 端口，并验收离线页面。
- 在安装了 Chrome 的 macOS 上可以使用 `MOTO_BROWSER=chrome npm run test:browser` 测试硬件加速。运行 `node tests/preview.mjs` 采样当前设备的渲染帧率。
